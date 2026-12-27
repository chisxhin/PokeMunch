let windowId, currentDomain;

async function render() {
  const state = await renderCommon();
  const btn = $("#block-current");
  const already = currentDomain && SB.matchBlocked("https://" + currentDomain, state.blocklist);
  btn.disabled = !currentDomain || !!already;
  btn.textContent = !currentDomain ? "Can't block this page"
    : already ? `${currentDomain} is on the list` : `Block ${currentDomain}`;
}

$("#block-current").addEventListener("click", async () => {
  const { blocklist } = await SB.getState();
  await chrome.storage.local.set({ blocklist: [...blocklist, currentDomain].sort() });
});

// sidePanel.open() must run directly inside the click, so windowId is fetched ahead of time.
$("#open-panel").addEventListener("click", () => {
  chrome.sidePanel.open({ windowId }).then(() => window.close());
});

chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
  windowId = tab.windowId;
  if (/^https?:/.test(tab.url || "")) currentDomain = SB.normalizeDomain(tab.url);
  render();
});

chrome.storage.onChanged.addListener(render);
document.addEventListener("sb-render", render);
