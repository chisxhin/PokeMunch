(() => {
  // Remove a leftover pet from a previous copy of the extension (after a reload/update).
  document.getElementById("snack-buddy-host")?.remove();
  window.__snackBuddyStop?.();

  const SIZE = 64;
  const SPEED = 70; // idle walking speed, pixels per second

  const host = document.createElement("div");
  host.id = "snack-buddy-host";
  host.style.cssText =
    "all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483647;visibility:hidden";
  const root = host.attachShadow({ mode: "open" });
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = chrome.runtime.getURL("content.css");
  const stage = document.createElement("div");
  stage.className = "stage";
  stage.innerHTML = `
    <div class="pet">
      <div class="bubble">!</div>
      <div class="sprite"></div>
    </div>`;
  root.append(css, stage);
  const pet = stage.querySelector(".pet");
  const sprite = stage.querySelector(".sprite");

  let settings = { ...SB.DEFAULTS };
  let mode = "idle"; // "idle" | "eating"
  let x = 40, dir = 1, last = 0, frame = 0;
  let biteTimer = 0, climbTimer = 0, trip = null, target = null;
  let cssReady = false, stopped = false;

  css.onload = () => { cssReady = true; updateVisibility(); };

  function updateVisibility() {
    const show = cssReady && settings.enabled && settings.starter;
    host.style.visibility = show ? "visible" : "hidden";
  }

  const draw = (state) => SB.renderSprite(sprite, settings.starter, state);
  const face = () => { sprite.style.transform = `scaleX(${dir})`; };
  const place = () => { pet.style.transform = `translateX(${x}px)`; };

  function walk(now) {
    if (stopped) return;
    if (!host.isConnected && document.documentElement) document.documentElement.append(host);
    const dt = Math.min(now - (last || now), 50) / 1000;
    last = now;
    const max = Math.max(0, innerWidth - SIZE);
    if (mode === "idle") {
      x += dir * SPEED * dt;
      if (x >= max) { x = max; dir = -1; face(); }
      else if (x <= 0) { x = 0; dir = 1; face(); }
      place();
    }
    frame = requestAnimationFrame(walk);
  }

  function calm() {
    if (mode === "idle") return;
    mode = "idle";
    clearInterval(biteTimer);
    clearTimeout(climbTimer);
    trip?.cancel();
    trip = null;
    target?.remove();
    target = null;
    pet.classList.remove("alert", "chomp");
    pet.classList.add("walking");
    draw("idle");
    face();
    place();
  }

  // Walk along the bottom to below the tab, then climb up to its X.
  function goToTab(closeX, ms) {
    if (mode === "eating") return;
    mode = "eating";
    const tx = Math.min(Math.max(closeX - SIZE / 2, 0), Math.max(0, innerWidth - SIZE));
    const up = -Math.max(0, innerHeight - SIZE - 34);
    dir = tx >= x ? 1 : -1;
    face();

    target = document.createElement("div");
    target.className = "target";
    target.textContent = "\u2715";
    target.style.left = `${tx + SIZE / 2 - 13}px`;
    stage.append(target);

    pet.classList.add("alert", "walking");
    const at = (px, py) => `translate(${px}px, ${py}px)`;
    trip = pet.animate(
      [
        { transform: at(x, 0), offset: 0 },
        { transform: at(x, 0), offset: 0.15 }, // notice it
        { transform: at(tx, 0), offset: 0.65 }, // walk over
        { transform: at(tx, up), offset: 1 }, // climb up
      ],
      { duration: Math.max(ms, 1), fill: "forwards" }
    );
    climbTimer = setTimeout(() => pet.classList.remove("alert"), ms * 0.65);
    x = tx;
  }

  function chomp(closeX) {
    goToTab(closeX, 0);
    if (pet.classList.contains("chomp")) return;
    clearTimeout(climbTimer);
    trip.finish();
    pet.classList.remove("alert", "walking");
    pet.classList.add("chomp");
    target.classList.add("eaten");
    let open = true;
    draw("eating");
    biteTimer = setInterval(() => { open = !open; draw(open ? "eating" : "idle"); }, 180);
  }

  function handle(msg) {
    if (msg?.type === "PET_ALERT") goToTab(msg.closeX, msg.msLeft);
    else if (msg?.type === "PET_CHOMP") chomp(msg.closeX);
    else if (msg?.type === "PET_CALM") calm();
  }

  function apply(next) {
    const changed = next.starter !== settings.starter;
    settings = next;
    if (changed && settings.starter) draw("idle");
    if (!settings.enabled) calm();
    updateVisibility();
  }

  const onStorage = async (_c, area) => { if (area === "local") apply(await SB.getState()); };

  chrome.runtime.onMessage.addListener(handle);
  chrome.storage.onChanged.addListener(onStorage);

  window.__snackBuddyStop = () => {
    stopped = true;
    cancelAnimationFrame(frame);
    clearInterval(biteTimer);
    try {
      chrome.runtime.onMessage.removeListener(handle);
      chrome.storage.onChanged.removeListener(onStorage);
    } catch { /* old extension context is gone */ }
  };

  (async () => {
    apply(await SB.getState());
    document.documentElement.append(host);
    pet.classList.add("walking");
    face();
    place();
    frame = requestAnimationFrame(walk);
    handle(await chrome.runtime.sendMessage({ type: "PET_HELLO" }).catch(() => null));
  })();
})();