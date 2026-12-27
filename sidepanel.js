function say(text, bad = false) {
  const el = $("#message");
  el.textContent = text;
  el.classList.toggle("bad", bad);
}

async function render() {
  const { blocklist } = await renderCommon();
  const list = $("#list");
  list.replaceChildren();
  if (!blocklist.length) {
    const li = document.createElement("li");
    li.textContent = "Nothing yet. Your buddy is peckish.";
    list.append(li);
  }
  for (const domain of blocklist) {
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = domain;
    const del = document.createElement("button");
    del.className = "small";
    del.textContent = "X";
    del.setAttribute("aria-label", `Remove ${domain}`);
    del.addEventListener("click", async () => {
      const state = await SB.getState();
      await chrome.storage.local.set({ blocklist: state.blocklist.filter((d) => d !== domain) });
      say(`Removed ${domain}.`);
    });
    li.append(name, del);
    list.append(li);
  }
}

async function addDomain(raw) {
  const domain = SB.normalizeDomain(raw);
  if (!domain) { say("That doesn't look like a domain. Try youtube.com", true); return false; }
  const { blocklist } = await SB.getState();
  if (blocklist.includes(domain)) { say(`${domain} is already listed.`, true); return false; }
  await chrome.storage.local.set({ blocklist: [...blocklist, domain].sort() });
  say(`Added ${domain}.`);
  return true;
}

$("#add-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (await addDomain($("#domain").value)) $("#domain").value = "";
});
document.querySelectorAll("[data-quick]").forEach((b) =>
  b.addEventListener("click", () => addDomain(b.dataset.quick)));

chrome.storage.onChanged.addListener(render);
document.addEventListener("sb-render", render);
render();
