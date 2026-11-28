# ADOPT: wire-divine2.js (binds divine2.js to the live game)

27 Nov 2026. One new file, `src/wire-divine2.js`. No existing file in `src/` or `modules/` was edited. Tested headless on a scratch build (`/tmp/dv2`), 0 page errors.

## build.py: two changes (both exact-one-match safe)
1. Inline the wire file straight after divine2.js. In the long `rep("// ---------- seed the city ----------", ...)` line, change
   `...modules/divine2.js',encoding='utf8').read()+`
   to
   `...modules/divine2.js',encoding='utf8').read()+open('wire-divine2.js',encoding='utf8').read()+`
   (same pattern as `wire-fishing.js`, `wire-weather.js`). It must come after divine.js and divine2.js; the other modules do not matter.
2. One inline hook, placed anywhere after the carry code is in `s` (for example just before `open('kingdom-of-oort.html','w')...`):
```python
rep("a.t=(p.ph===2?.36:p.ph===4?.45:1)/(mul*(hungry?.6:1))","a.t=(p.ph===2?.36:p.ph===4?.45:1)/(mul*(window.__divWM?window.__divWM():1)*(hungry?.6:1))")
```
It makes builders place bricks slower in an exposed Torrent (`DIV.workMul()`: 0.75 untold, 0.8125 with the public bell, 0.875 told to Workers, 1 for the first Torrent). Skipping this rep only drops the workMul effect; the wire file is safe without it.

## Positions
- **`DIV.DESK_POS`** is a live getter, not a fixed number.
  - The Great Diviner Tower is lot kind `'great'` at (0,-196) on the Crown shelf (ground y 40). It is a solid shell (collider 4.6 m, painted door at local +z, no interior), built when the Queen arrives.
  - Desk = 0.9 m outside the door, `{x:0, z:-190.5, y:40, r:2.4}`, once that lot is `done`.
  - Until then it falls back to the Seers' Lodge door (lot kind `'tower'`, (70,-17), r 2.8) at `{x:70,z:-13.3,y:0,r:2.4}` once the Lodge is `done`, so a Reader can sell readings before the Crown is built. With neither built the desk is hidden (acts stay at 1e9).
- **`DIV.TOME_POS`**: the loft writing desk of the Town Hall home. The home group is at (10,0,-16) rotation 0; slot `loft.desk` is house-local (2.7,3.3,3.25). Tome sits at the desk's east end, `{x:13.45, z:-13.25, y:3.3, r:1.2}`, computed from `home.group` and the slot, so it follows the house if moved. HOUSE_04 (the writing desk act) is at (12.7,-13.25); the Tome is 0.75 m east of it. Standing 0.7 m south of the Tome picks the Tome; at the HOUSE_04 spot HOUSE_04 still wins.

## Hooks (all wrappers except the pace rep)
- `goodPrice` wrapped: bakery bread (`SHP-01`, bread or loaf) times `DIV.price('bread')`; any good named oil times `DIV.price('oil')`, but not on a Torrent day, because `econ.js` already prices oil at 5 then (no double count).
- Dawn log line from `DIV.priceBoard().line` (the steward chalks the boards) on the days it has one.
- `payday` wrapped: during a Slow Day the `TITHE` rates are scaled by `DIV.marketTithe()` for that payday only, then restored. During a Torrent levy each non-child, non-`common`/`guide` agent at station `minStation` or above pays `perHead x DR` to the Crown Chest, added to `EC.last.tithe`, with one log line.
- Not wired: `DIV.ENV.vividBy` and `DIV.ENV.npcCaves` (default to the player alone), named omen triggers, the Seers' Fair cue.
- Debug handles: `window.__divine` (the DIV object), `DIV.__goodPrice`, `window.__divWM`.

## Test results (Playwright, scratch build, seed 20261126)
- 0 page errors, 0 console errors, no "wire-divine2: ... skipped".
- Acts before any tower: Tower desk and Tome at 1e9 only for the desk (hidden); Tome present at home.
- Lodge built: desk at (70,-13.3). Great Tower built: desk at (0,-190.5,y40). Under construction: desk hidden.
- Standing at each position, the nearest act is "Tower desk" (d 0.00) and "Ripple Tome" (d 0.70); pressing E opens the `#divine2` panel for both ("Tower desk, Reader, the clerk has 1 request" and "Ripple Tome").
- After a flood Torrent yesterday: bread x1.08 and oil x1.2 (loaf 10 to 11, lamp oil 32 to 38), board line shown.
- Real paydays: tithe x0 gives tithe 0; a forced levy raises the Chest take and log; both restore afterwards.
- `__divWM` follows `DIV.workMul` (override test); the pace rep builds and the sim runs without errors.
