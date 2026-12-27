importScripts("shared/common.js");

// tabId -> { domain, deadline, phase, timer }
const pending = new Map();

const send = (tabId, msg) => chrome.tabs.sendMessage(tabId, msg).catch(() => {});

function petMessage(job) {
  return job.phase === "chomp"
    ? { type: "PET_CHOMP", closeX: job.closeX }
    : { type: "PET_ALERT", msLeft: Math.max(0, job.deadline - Date.now()), closeX: job.closeX };
}

/** Estimates where this tab's X button is, in page pixels from the left. Chrome doesn't expose it. */
async function estimateCloseX(tabId) {
  const tab = await chrome.tabs.get(tabId);
  const win = await chrome.windows.get(tab.windowId);
  const tabs = await chrome.tabs.query({ windowId: tab.windowId });
  const { os } = await chrome.runtime.getPlatformInfo();
  const zoom = await chrome.tabs.getZoom(tabId);
  const left = os === "mac" ? 80 : 44; // tune these if the pet lands off target
  const right = os === "mac" ? 90 : 180;
  const pinned = tabs.filter((t) => t.pinned).length;
  const width = Math.min(240, (win.width - left - right - pinned * 40) / Math.max(1, tabs.length - pinned));
  const x = tab.pinned
    ? left + tab.index * 40 + 20
    : left + pinned * 40 + (tab.index - pinned + 1) * width - 18;
  return x / zoom;
}

function cancel(tabId) {
  const job = pending.get(tabId);
  if (!job) return;
  clearTimeout(job.timer);
  pending.delete(tabId);
  send(tabId, { type: "PET_CALM" });
}

/** Start, keep, or cancel the countdown for a tab, based on its current URL. */
async function evaluate(tabId, url) {
  const { enabled, starter, blocklist } = await SB.getState();
  const domain = enabled && starter ? SB.matchBlocked(url, blocklist) : null;
  if (!domain) return cancel(tabId);

  const closeX = await estimateCloseX(tabId).catch(() => 200);
  let job = pending.get(tabId);
  if (job && job.domain === domain) return send(tabId, petMessage(job)); // don't restart the clock
  if (job) clearTimeout(job.timer);

  job = { domain, closeX, phase: "alert", deadline: Date.now() + SB.GRACE_MS };
  job.timer = setTimeout(() => chomp(tabId, job), SB.GRACE_MS);
  pending.set(tabId, job);
  send(tabId, petMessage(job));
}

function chomp(tabId, job) {
  if (pending.get(tabId) !== job) return;
  job.phase = "chomp";
  send(tabId, petMessage(job));
  job.timer = setTimeout(() => eat(tabId, job), SB.CHOMP_MS);
}

async function eat(tabId, job) {
  try {
    // Re-check everything right before closing.
    const tab = await chrome.tabs.get(tabId);
    const { enabled, blocklist } = await SB.getState();
    if (pending.get(tabId) !== job) return;
    if (!enabled || !SB.matchBlocked(tab.url, blocklist)) return cancel(tabId);
    pending.delete(tabId);
    // Don't let eating the only tab close the whole window.
    const siblings = await chrome.tabs.query({ windowId: tab.windowId });
    if (siblings.length === 1) await chrome.tabs.create({ windowId: tab.windowId });
    await chrome.tabs.remove(tabId);
  } catch {
    pending.delete(tabId); // tab already gone
  }
}

// ---- Navigation ----
const onNavigate = (d) => {
  if (d.frameId !== 0) return;
  if (d.documentLifecycle && d.documentLifecycle !== "active") return; // skip prerenders
  evaluate(d.tabId, d.url);
};
chrome.webNavigation.onCommitted.addListener(onNavigate);
chrome.webNavigation.onHistoryStateUpdated.addListener(onNavigate); // single-page apps
chrome.webNavigation.onReferenceFragmentUpdated.addListener(onNavigate);

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (tab?.url) evaluate(tabId, tab.url);
});
chrome.tabs.onRemoved.addListener(cancel);

// A freshly loaded content script asks whether a countdown is already running.
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg?.type !== "PET_HELLO" || !sender.tab) return;
  const job = pending.get(sender.tab.id);
  reply(job ? petMessage(job) : null);
});

// ---- Settings changes ----
async function refreshBadge() {
  const { enabled } = await SB.getState();
  await chrome.action.setBadgeText({ text: enabled ? "" : "OFF" });
  await chrome.action.setBadgeBackgroundColor({ color: "#777777" });
}

chrome.storage.onChanged.addListener(async (_changes, area) => {
  if (area !== "local") return;
  refreshBadge();
  // Re-check running countdowns and the tab you're looking at. Other background
  // tabs are left alone until you switch to them.
  const active = await chrome.tabs.query({ active: true });
  const ids = new Set([...pending.keys(), ...active.map((t) => t.id)]);
  for (const id of ids) {
    const tab = await chrome.tabs.get(id).catch(() => null);
    if (tab?.url) evaluate(id, tab.url);
  }
});

chrome.runtime.onStartup.addListener(refreshBadge);

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  refreshBadge();
  // Put the pet into tabs that were already open.
  const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
  for (const tab of tabs) {
    chrome.scripting
      .executeScript({ target: { tabId: tab.id }, files: ["shared/common.js", "shared/sprites.js", "content.js"] })
      .catch(() => {}); // restricted pages (e.g. Web Store)
  }
  const { starter } = await SB.getState();
  if (reason === "install" && !starter) chrome.tabs.create({ url: "sidepanel.html" });
});
