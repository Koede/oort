# Adopting the settings module (for the "Build Quiet House and core features" thread)

Module: `oort-game/modules/settings.js`. Plan item F1 (NEXT-WORK-2026-11-27). Written 27 Nov 2026. Touches no file in `src/`.

## What it does
- **O opens one Settings dialog** (a real `role=dialog`, focus trapped, Esc closes, every control a labelled button or checkbox). It swallows the O key before `qsOpen`, so the old small panel never shows, and it carries every old option (preset not included: the three presets only wrote difficulty, hints and auto-slow, which are all editable now).
- **Time and pace:** day length (240, 480, 960, 1920 s), build pace (the same value as the `#bs` slider, saved and re-applied on load), fastest time speed (x4, x8, x16), pause while open, the auto-slow toggles from `QL.auto`.
- **Reading:** text size (`QO.text`), easy-read font, high contrast (CSS variables), hints, money display.
- **Comfort:** reduced motion (head bob off by zeroing `bobT` each frame, time speed capped at x4 so the day cycle cannot strobe, CSS transitions off). It starts on when the browser asks for reduced motion or more contrast, if nothing is saved yet. Sets `QO.rm` so the old flag agrees.
- **Key remap:** 14 actions (WASD, run, jump, interact, time, pause, settings, ledger, needs, quest, chronicle). A capture-phase listener turns a physical key into the canonical code and re-dispatches it, so no other file changes. A key already in use swaps places. Arrows, 1 to 7, Esc and Tab are fixed. Typing in inputs is never remapped.
- A **Settings button** is added to `#ctl` on touch screens only (Forest's choice); desktop uses O.
- Saved in `localStorage['oort.settings2']`, separate from `oort.settings`. Nothing goes into the save file or the seed.

## Wiring (one edit, then inline)
1. In `base.html` change `const DAY=480;` to `let DAY=480;`. Without this, day length silently stays 480 (everything else still works).
2. Inline `settings.js` in the game closure after `qol.js`, before `// ---------- seed the city ----------` (the LAST occurrence; an earlier one sits inside a comment). It declares only `STG` and `stg*` names, and registers `OORT.on('frame','settings',...)` and `OORT.settings` itself. Do not copy those lines elsewhere.
3. `DAY`, `setBS` and the other game consts are declared after the seed marker, so the module applies saved values on its first frame, not at load.

## Needs from the closure (all guarded)
`$`, `started`, `DAY`, `BSV`/`setBS`, `spI`, `qlSpeed`, `bobT`, `keys`, `QO`, `QL`, `qsSave`, `qsApply`, `OORT.clock.paused`.

## Tested
Headless Chromium against `src/kingdom-of-oort.html` plus the module: opened with O, remapped forward to I (W stopped, I walked), day length 960 reached `DAY`, reduced motion set the class and capped speed 16 to 4, all of it survived a reload, no page errors. The only console error was the offline `pack/index.json` fetch of the test setup.

## Known gaps and tuning guesses
1. **Determinism:** day length changes game time per real second, so a game run at 960 does not match a game run at 480 tick for tick. The layout seed is unaffected. Offline catch-up (`awResumed`) uses `DAY`, so it follows the setting.
2. **Screen readers** cannot see into the 3D world. The dialog is accessible; the HUD is not yet an HTML live region (a11y spec v1.1 open question).
3. **Fixed keys:** 1 to 7 travel, [ ] build pace and - + time speed are not remappable yet.
4. **Easy-read font** uses Atkinson Hyperlegible only if installed; no font file is bundled.
5. The day length presets, the x4 reduced-motion cap and the first-visit preference defaults are my guesses.
6. The `qol.js` O handler and panel stay in place as dead code; remove them when convenient.
