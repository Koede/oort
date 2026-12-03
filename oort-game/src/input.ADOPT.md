# ADOPT: input (#56 gamepad and touch) and travel (#11 teleport)

Thread "Fix travel and input", 3 Dec 2026. Adopt group file: `src/adopt/input.py` (build.py runs it through `exec`, using `rep`). Test: `qa/input-travel.js`. No change to `src/base.html` or `build.py`.

## What it changes
1. **Teleport landings (#11).** `tp(i)` now only accepts a spot that is clear of blocks and solid cells with 1.4 m of room around it, sits on the ground (no roof, wall top or slab edge), and is level (under 0.6 m of relief within 1.5 m). If the named point fails, it searches outward (1.5 m steps to 30 m, 16 directions). After landing it faces a point of interest (`TPLOOK`): the plaza for most keys, the crown for the plaza, the mason's yard for key 6.
   - Before: key 5 (crown) landed at the foot of the striped rock slab; key 6 (mason's yard) landed at the edge of a paving slab.
   - After (screenshots in the thread, checked by eye): key 5 stands on the crown plateau, 40 m up, level ground; key 6 stands on open yard paving facing the stalls and people.
2. **Minimap key (#56).** Nothing ever called `MMAP.toggle()`, so M, the controller's Select and the touch Map button did nothing. Now a keydown listener for M (outside text fields, ignoring repeats) toggles the minimap. The pad and touch buttons send M, so they work too.
3. Test hook `window.__tpCheck(x,z)` returns ground, height, blocked and solid at a spot. It is harmless in play.

## Checked, no change needed
- Gamepad (fake pad through `navigator.getGamepads`, real `pads.js` wiring): stick walks (1.3 m in 2 s), A jumps, RT and RB/LB change time speed, B pauses, LS runs at about twice the walking distance, Start opens settings, Y opens the ledger, Select opens the minimap, idle pad does not drift.
- Touch (mobile context): six buttons shown on a coarse pointer, Run toggles, holding Jump jumps, Map opens the minimap, no page errors.
- Keyboard W still walks with a pad connected.
- `qa/check.js` passes on the built game (compile, smoke, real frame loop, W moves, three saves migrate).

## Not checked (needs a real device)
- Real controller mapping (only the W3C standard layout is tested; non-standard pads may differ).
- Real touch hardware: finger drag feel, the bottom-left button row against the HUD, and the toast position.
- RS (next quest trail) needs a quest to exist; it was not exercised.
- The teleport views are single still frames. Walking, jumping and any crowd near the landing are not checked over time.

## Notes for the core thread
- `qol.js` already owns Minus, Equal and KeyP (time speed and pause). I did not add a second binding for them.
- Walking in headless Chromium is frame-bound (about 0.65 m/s at software WebGL), so the tests use 2 s windows.
