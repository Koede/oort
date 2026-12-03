# pausemenu: Esc pause menu, save now, load, autosave timer, control options (thread A, 3 Dec 2026)

One adopt file: `src/adopt/pausemenu.py` (one JS block, `const PMN` plus `pmn*` functions, and five reps). Test: `qa/pausemenu.js` (47 real-input checks, all pass). No change to build.py or base.html by hand.

## Already in the build before this (checked, not rebuilt)
Colour-blind modes (protan, deutan, tritan, greyscale), subtitles, read-aloud, reduced motion, high contrast, text size, key remap and the Download/Load save file buttons all live in Settings (O). The reviewers who filed #155/#156 did not find them. The caption box already escapes `& < >` (#54 is closed by access.js line 54).

## What it adds
- **Esc opens the pause menu** (#145): Resume, Save now, Load a save, Settings, Keys and controls, quick buttons for colour-blind assist, reduced motion, high contrast, text size and subtitles, and Download/Load save file. Opening it frees the mouse, pauses the town clock (OORT.clock.paused), freezes the player and swallows game keys. Closing restores the clock and the time speed. Losing the pointer lock (browser Esc, alt-tab) opens it too. It never opens over another panel (it snapshots "a panel is open" in the capture phase before the panel closes itself). Pad Start and the touch Menu button send Escape (two reps in pads.js text). Pad D-pad/stick and A/B work inside the menu.
- **Save now** writes the `manual` slot. **Load** lists manual, auto1-3 and import with day, people, buildings and age, asks to confirm, switches page-hide autosave off first (so the slot is not rotated away), then reloads with `?resume=<slot>`.
- **Autosave** every 5 real minutes (Off, 3, 5, 10 in Settings), besides dawn and page hide. A small corner note says "Autosaved" or "Saved", and a full browser store now shows "Could not save ... Use Download save" instead of failing silently.
- **Settings > Controls and saving**: mouse look speed (50 to 200 percent, one rep in base.html mousemove), inverted vertical look, run as hold or tap-to-toggle (a chip shows while running), arrow keys that turn the view (keyboard-only play), autosave interval, save note on/off. Saved in `localStorage['oort.controls1']`.
- A polite live region for screen readers (menu open/close, saves, toasts).
- `OORT.pause` (show, hide, toggle, open) for other modules.

## Reps (each matches once)
`let cur=null,hudT=0,...` (module injected before it), the frame line `player(dt)` (gated by `!PMN.open`), the mousemove line, `[B.START,'KeyO','tap']` and the touch `Menu` entry in pads.js.

## Notes for the core thread
- `qa/input-travel.js` was updated: pad Start now opens the pause menu, not Settings.
- `qa/check.js` fails one lint, `R2 e4-tsave.js:21`, which this change does not touch.
- Not done: day length default Relaxed and engine clock (thread K), screen-reader reach into the 3D world, key remap for 1 to 7, [ ] and +/-. Real controller and real touch hardware not tried.
