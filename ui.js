// Starter picker, power toggle and pet card, shared by the popup and side panel.
const $ = (sel) => document.querySelector(sel);
let picking = false;

async function renderCommon() {
  const state = await SB.getState();
  const needPick = picking || !state.starter;
  $("#picker").hidden = !needPick;
  $("#main").hidden = needPick;
  $("#cancel-pick").hidden = !state.starter;
  $("#enabled").checked = state.enabled;
  if (state.starter) {
    const s = SB.STARTERS[state.starter];
    SB.renderSprite($("#pet-art"), state.starter);
    $("#pet-name").textContent = `${s.name} (${s.type})`;
    $("#pet-status").textContent = state.enabled ? "On patrol and hungry!" : "Resting. Nothing gets eaten.";
  }
  return state;
}

for (const [id, s] of Object.entries(SB.STARTERS)) {
  const btn = document.createElement("button");
  btn.className = "starter";
  btn.style.setProperty("--type", s.color);
  btn.innerHTML = `<div class="pet-art"></div><strong></strong><span class="type"></span><small></small>`;
  btn.querySelector("strong").textContent = s.name;
  btn.querySelector(".type").textContent = s.type;
  btn.querySelector("small").textContent = s.blurb;
  SB.renderSprite(btn.querySelector(".pet-art"), id);
  btn.addEventListener("click", async () => {
    picking = false;
    await chrome.storage.local.set({ starter: id });
    document.dispatchEvent(new Event("sb-render"));
  });
  $("#starters").append(btn);
}

$("#enabled").addEventListener("change", (e) => chrome.storage.local.set({ enabled: e.target.checked }));
$("#switch").addEventListener("click", () => { picking = true; document.dispatchEvent(new Event("sb-render")); });
$("#cancel-pick").addEventListener("click", () => { picking = false; document.dispatchEvent(new Event("sb-render")); });
