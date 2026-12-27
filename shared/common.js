// Shared by the service worker, content script, popup and side panel.
globalThis.SB = globalThis.SB || {};

SB.DEFAULTS = { starter: null, enabled: true, blocklist: [] };
SB.GRACE_MS = 3000; // alert phase before the bite
SB.CHOMP_MS = 1200; // bite animation before the tab closes

SB.STARTERS = {
  sprigatito: { name: "Sprigatito", type: "Grass", color: "#4f9d4a", blurb: "Your Grass starter." },
  fuecoco:    { name: "Fuecoco",    type: "Fire",  color: "#e2673a", blurb: "Your Fire starter." },
  quaxly:     { name: "Quaxly",     type: "Water", color: "#3f8fd2", blurb: "Your Water starter." },
};

/** "https://www.Instagram.com/reels/" -> "instagram.com". Returns null if invalid. */
SB.normalizeDomain = function (input) {
  let s = String(input || "").trim().toLowerCase();
  if (!s || /\s/.test(s)) return null;
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/^\/+/, "").replace(/^\*\./, "");
  s = s.split(/[/?#]/)[0];
  let host;
  try { host = new URL("http://" + s).hostname; } catch { return null; }
  host = host.replace(/\.+$/, "").replace(/^www\./, "");
  const label = "[a-z0-9_]([a-z0-9_-]*[a-z0-9_])?";
  const valid = host === "localhost" || new RegExp(`^(${label}\\.)+${label}$`).test(host);
  return valid ? host : null;
};

/** Returns the blocklist entry matching this URL (exact host or any subdomain), else null. */
SB.matchBlocked = function (url, blocklist) {
  let u;
  try { u = new URL(url); } catch { return null; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  const host = u.hostname.replace(/\.+$/, "");
  return blocklist.find((d) => host === d || host.endsWith("." + d)) || null;
};

SB.getState = async () => {
  const state = await chrome.storage.local.get(SB.DEFAULTS);
  if (!SB.STARTERS[state.starter]) state.starter = null; // e.g. a saved old name
  return state;
};
