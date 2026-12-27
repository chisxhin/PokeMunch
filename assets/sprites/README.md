# Custom sprites

Drop your `.png` or `.gif` files here, then point to them in `shared/sprites.js` (`SB.CUSTOM_SPRITES`).

| Starter id | Type  | Suggested file names                         |
|------------|-------|----------------------------------------------|
| `mosspin`  | Grass | `mosspin-idle.gif`, `mosspin-eating.gif`     |
| `embun`    | Fire  | `embun-idle.gif`, `embun-eating.gif`         |
| `axopop`   | Water | `axopop-idle.gif`, `axopop-eating.gif`       |

Tips
- Square images with transparent backgrounds work best (32x32 or 64x64). They are scaled with `image-rendering: pixelated`.
- The pet is mirrored when it walks left, so draw it facing right or facing front.
- `idle` is used while wandering and during the alert; `eating` alternates with `idle` during the bite.
- To rename a starter, edit `SB.STARTERS` in `shared/common.js`. Keep the ids unchanged.
- After any change, click the reload arrow on the extension's card in `chrome://extensions`, then refresh open pages.
