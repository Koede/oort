# look-ground.py: adoption note (issues #16, #33, #35, #37, #38)

Adopt file: `oort-game/src/adopt/look-ground.py` (build.py runs it before the final write; no other wiring).
Test: `node qa/look-ground.test.js <built.html>` and `node qa/check.js <built.html>`.

## What it changes
- #37 Props: the CC0 prop GLBs (38 files, about 1.8 MB base64) are read from the project folders and embedded as `window.__PRB64`. `prBytes` in props.js reads the inline copy first. Before this, a single-file page never had `cc0/props/*.glb` beside it, so every prop was skipped ("no cc0 prop files found"). After: 38 prop types, 25 draw calls, about 61k triangles at start.
- #33 Ground: pebble densities on trodden, gravel and kicked-out path cells raised (gqPebbles). Hash streams unchanged.
- #16 Tidewrack plank: the texture helpers are present in modules/shantytown.js and in the build; the structural test pins them so they cannot be lost again.

- #38 Sky, light and fog (Forest, 3 Dec: full sky rework, graded by hour): the sky dome, horizon and fog now follow the hour table in oort-design/art/visual-bible.md section 5 (`lgSkyAt`), replacing the two-colour day/night lerp. The horizon colour is the fog colour. Sun disc colour unchanged.
  Limits: the Figma paintings could not be fetched from this sandbox (asset host blocked by the egress proxy), so the table is the bible's, not sampled from the board. Golden hour (18:12) and dawn are the first things to grade by eye.

## Not done in this group
- #35 Trees: nature.js is active when it initialises (the headless page only starts it after `__nt.force()`, because game time runs slowly under swiftshader). Trunk and canopy variety exists in the code; groves, vines and wildflowers are not added.
