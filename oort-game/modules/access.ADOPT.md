# Adopting access.js (for the core thread, "Build Quiet House and core features")

Module: `oort-game/modules/access.js`. Written 27 Nov 2026 for Forest's "core plus extras" accessibility choice. Touches nothing in `build.py` or `src/`.

## What already existed (settings.js) and what this adds
Already in Settings (O): text size, high contrast, easy-read font, reduced motion, 14-action key remapping, hints, low-spec. See settings.ADOPT.md. This module adds the missing pieces as one more section, "Colour, sound and speech", placed just above Keys in the same dialog:
- **Colour-blind assist:** Off, Red-weak (protan), Green-weak (deutan), Blue-weak (tritan), Greyscale, with strength 40, 70 or 100 percent. Implemented as an SVG `feColorMatrix` filter on the `<html>` element (daltonisation: the colour difference a viewer loses is shifted into channels they can see). Affects the canvas and the HUD together. No change to the world, seed or save.
- **Subtitles for sounds:** captions in a bottom-centre `role=log` box (up to 3 lines, 5.5 s each, scaled with the text-size setting). Every game sound goes through the global `tone(f,d,v,t0)`, so the module wraps `tone`, groups calls made within 90 ms into one sound and names it: river bell, new-building chime, news chime, coin clink, hoist bell and clank, dull thud (demolish), high ping, tool tapping (limited to once per 20 s), plus fallback chimes by pitch.
- **Read-aloud:** browser speech (`speechSynthesis`). Modes Off, Conversations and cards (the `#say` box), Conversations plus the town log (`#log`). Rate 75 to 150 percent, voice picker (Next voice, Test voice). **R** repeats the last thing spoken. Nothing is fetched online.
- Saved inside settings.js's storage: `STG.o.ax` in `localStorage['oort.settings2']` (falls back to `oort.access1` if settings.js is absent). "Reset this section" button; settings.js's "Reset everything" does not clear it.

## Wiring (one edit)
Inline `modules/access.js` right after `modules/settings.js` in the big `rep("// ---------- seed the city ----------", ...)` line in `src/build.py`:
`...open('/mnt/project-files/oort-game/modules/settings.js').read()+open('/mnt/project-files/oort-game/modules/access.js').read()+...`
It declares only `AX*` names, registers `OORT.on('frame','access',...)` and sets `OORT.access` and `window.__access`. The `module.exports` guard at the bottom means the same file is loaded by `node access.test.js`; in the browser `module` is undefined so it self-initialises.

## Needs from the closure (all guarded)
`tone` (reassigned in place, so modules inlined later also see the wrapped one; interiors' `home` hooks captured the original `tone` at creation, so tones made inside the Town Hall are not captioned), `STG`/`stgSave`, `QO.text`, `OORT.on`, and the DOM ids `#say`, `#log`, `#stg`.

## Tested
- `node modules/access.test.js`: 39 checks (matrix maths, grey-preserving rows, sound classifier, caption limits, speech filtering, saving and bad-value recovery). All pass.
- `node modules/access.browser-check.js modules/access.stub-page.html` (headless Chromium, stub page with settings.js plus access.js and a fake `tone`, `say`, `log`): section appears above Keys, filter toggles on and off, survives a settings re-render, subtitles appear for a tone, dialogue and log are spoken, R repeats, persists across reload, no page errors. Not yet run in the full game build, so please run a smoke test after adopting.

## Known gaps and tuning guesses
1. Caption wording, the 90 ms grouping window, 5.5 s lifetime and the 20 s tapping limit are guesses. The ambient wind/water bed (`NG`) is not captioned.
2. The colour filter uses the whole page; on low-end GPUs it may cost frame rate (turn it off by choosing Off). Greyscale is offered because some players want it.
3. Read-aloud does not read the 3D world or the HUD stats (screen-reader reach into the world is still an open question in the a11y spec).
4. R is a fixed key and is not in the remap list; it only acts when read-aloud is on.
5. Voices depend on the browser and operating system; the list may load a moment after the page.
