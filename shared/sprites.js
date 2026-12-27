// Sprites are loaded from assets/sprites/<starter>_<state>.png
globalThis.SB = globalThis.SB || {};

SB.renderSprite = function (el, id, state = "idle") {
  const file = `${id}_${state}.png`;
  const img = document.createElement("img");
  img.alt = "";
  img.style.cssText = "width:100%;height:100%;object-fit:contain;image-rendering:pixelated";
  img.onerror = () => {
    const note = document.createElement("span");
    note.textContent = `Missing ${file}`;
    note.style.cssText = "display:block;font:bold 10px monospace;color:#c62828;background:#fff;overflow-wrap:anywhere";
    el.replaceChildren(note);
  };
  img.src = chrome.runtime.getURL(`assets/sprites/${file}`);
  el.replaceChildren(img);
};