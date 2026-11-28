# ADOPT: toasts, gamepad and touch, north-up minimap, one-time hints (for the core thread, "Build Quiet House and core features")

27 Nov 2026. Forest's Set 6 answers: small corner toasts (all in the ledger, only important ones pop); gamepad and touch in addition to WASD and mouse; minimap hidden by default with a toggle key; parchment and ink style; one-time contextual hints. The Settings panel for remapping keys already exists in `settings.js` (14 actions, see settings.ADOPT.md), so it is not repeated here.

Files (all in `oort-game/modules/`, nothing in `src/` or `build.py` edited):
- `toasts.js` + `toasts.test.js` (26 checks). Global `TOAST`.
- `pads.js` + `pads.test.js` (40 checks). Global `PADS`.
- `minimap.js` + `minimap.test.js` (16 checks). Global `MMAP`.
- `hints.js` + `hints.test.js` (49 checks). Global `HINT`.
Run all: `for f in toasts pads minimap hints; do node oort-game/modules/$f.test.js; done`. All pass on 27 Nov.

## Wiring (one edit)
Inline the four files in this order, in the same place as `settings.js` and `access.js` (just before the LAST `// ---------- seed the city ----------` marker, inside the game closure, after `base.html`'s `keys`, `joy`, `yaw`, `pitch` and `PL` are declared):

`toasts.js`, `minimap.js`, `pads.js`, `hints.js`

Each file guards its browser wiring with `typeof OORT`, so it is inert under node. Each sets only its own global and `OORT.toast`, `OORT.minimap`, `OORT.hint`. Save section `hints` (version 1, order 98). Toasts and the minimap are not saved.

## What each does
- **Toasts.** `OORT.toast(text, {prio, kind, ref})`. `prio` is `quiet` (ledger only), `info` (corner toast, fades after 5 s) or `important` (pops for 1.2 s and calls `TOAST.S.onPop(item)`; hook the bell there if wanted). Every toast is also written to the cause log (`OORT.cause.log`), which is the ledger's source. Same text within 6 s counts up (×2) instead of stacking. Max 3 on screen, click to dismiss. Parchment and ink CSS is inside the file. Reduced motion turns the animations off.
- **Gamepad.** Standard mapping. Left stick walks (writes `joy`, which base.html already reads). Right stick looks. A jump (hold), X interact, Y ledger, B pause, Start settings, Select minimap, LB and RB slower and faster time, LS run (hold), RS next quest trail, LT chronicle and keys, RT time speed. D-pad walks when the stick is still. Buttons send the game's own key codes, so the Settings remap still applies to the keyboard and no game code changes. A "Controller connected" toast shows once. Without a pad, `joy` is left to the touch drag.
- **Touch.** On a coarse pointer, a row of six buttons at bottom-left: Jump (hold), Use, Run (toggle), Map, Book, Menu. Walking and look stay on the canvas drag that base.html already has. Nothing shows on a mouse-only screen.
- **Minimap.** Hidden at start. M (or Select) toggles it. North-up, centred on the player, round, 168 px, bottom-left, range 160 m to the edge. Points come from `OORT.mapPoints()` if the core thread defines it, returning `[{x,z,kind}]` with kind `house`, `person`, `road`, `shore` or `dot`. Without it, only the player dot shows. North is -z (the forward direction at yaw 0), which the adopter should check once in the browser.
- **Hints.** `HINT.show(id)` shows one card, once per save. Ids: walk, look, use, time, ledger, map, settings, toast, trail. Hints are not in the ledger. Automatic timing: walk after 4 s of play, look at 10 s, time at 90 s, map at 600 s, ledger at 900 s, settings at 1200 s, trail when a quest exists, toast when a toast is on screen, use when someone is near. Never more than one per 3 s. Text is plain English, no dashes.

## Things the core thread must check (not done here)
1. **`HINT.near`**: the 'use' hint needs the number of people within 6 m of the player, set each frame (`HINT.near = n`). Until then it never fires automatically; `HINT.show('use')` still works from code.
2. **`OORT.mapPoints`**: define it to feed the minimap (houses, people, roads, shore). Keep it cheap: it is called every frame while the map is on. Sample it or cache it per second if the city is large.
3. **Position**: the toast stack sits bottom-right, the minimap and touch buttons bottom-left. Check against the light HUD and the needs overlay in a real browser. No headed-browser look has been done (same caveat as barks.ADOPT.md).
4. **Synthetic keys**: pad taps and touch buttons fire keydown/keyup on window. The Settings remap listens in capture phase, so if a player remaps a key onto `KeyE` (say) the pad's interact is remapped too. Acceptable, but say so if it matters.
5. **Gamepad needs a real controller**: the mapping is the W3C standard layout; it is untested on hardware. Non-standard pads may need their own table.
6. **Settings toggles**: no on/off switch for toasts or hints in the Settings page yet. `TOAST.CFG.on` and `HINT.CFG.on` exist for that; the Settings thread can bind them (hints and toasts are both off-by-config, not saved).

## Not done
- No headed-browser or touch-device test. Node only.
- Minimap points, the 'use' count and the toast position against the HUD are the three things to look at first.
- Hint texts are first drafts for Forest to read; the 'toast' and 'map' hints describe features that are in this module only.
