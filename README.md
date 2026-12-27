# PokeMunch: Focus Critter

A Manifest V3 extension: a pixel pet that eats distracting tabs. No build step.

## Load it
1. Unzip this folder somewhere permanent.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the `snack-buddy` folder (the one with `manifest.json`).
4. A setup tab opens. Choose a starter, then add sites to the snack list.
5. Pin the icon (puzzle-piece menu) for the popup toggle. "Edit blocklist" opens the side panel.

Optional: for Incognito windows, open the extension's **Details** and enable **Allow in Incognito**.

## Sprites
Images live in `assets/sprites/`, named `<starter>_idle.png` and `<starter>_eating.png`.
Use 64×64 transparent PNGs facing right. Names and colors are in `SB.STARTERS` (`shared/common.js`).

Names and type colors are in `SB.STARTERS` (`shared/common.js`). See `assets/sprites/README.md` for sizing tips.

## Behavior to know
- A blocked page gets a 3 second alert, a short chomp, then the tab closes. **Unsaved work on it is lost.**
- Leaving the page or switching the pet off during that time cancels it.
- Adding a site you are currently viewing eats that tab. Other background tabs are eaten only once you switch to them.
- If it was the only tab in the window, a new tab opens first so the window stays.
- The pet can't appear on `chrome://` pages or the Chrome Web Store.

## Files
    manifest.json      background.js       content.js / content.css
    popup.html / .js   sidepanel.html / .js
    ui.js (shared popup + panel logic)     styles.css
    shared/common.js (settings, domain matching)   shared/sprites.js (pixel art)
    assets/icons/      assets/sprites/
