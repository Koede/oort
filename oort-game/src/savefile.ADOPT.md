# Adopting savefile.js (task A2)

One new file: `src/savefile.js`. It touches no existing file. Written 27 Nov 2026.

## 1. The one line to add to build.py

Add it right after the existing `WORLD_SEED` rep (the one at line ~132, `rep("const WORLD_SEED=(()=>{try{", ...bootResume...)`), because its anchor is the text that rep produces:

```python
rep("const WORLD_SEED=(()=>{const r=OORT.save.bootResume();",open('savefile.js',encoding='utf8').read()+"\nconst WORLD_SEED=(()=>{const r=OORT.save.bootResume();")
```

Why there: savefile.js must be inside the game closure (it wraps `stgHtml`, reads `home` and `log`), and it must run BEFORE `bootResume()` is read so a save from a newer game is refused before the world is seeded from it. It is one self-contained IIFE; its only globals are `window.OORT_GAME_VERSION` and `window.OORT_SAVEFILE`. It needs the settings.js build (it wraps `stgHtml`; if that is missing it falls back to wrapping the old `qsHtml`). Every anchor was found; none missing.

## 2. Optional but recommended
- `GAME_VERSION` is already defined before the engine reads it (same closure line as `WORLD_SEED`, ahead of `OORT.save.setGame(...)`), so no ordering fix was needed; a test snapshot reports `game: 'v25'`. savefile.js keeps its own copy (`window.OORT_GAME_VERSION`, default `'v25'`) because it runs before that const exists. To avoid two places to bump, change build.py line 121 to `rep("let seed=WORLD_SEED;","let seed=WORLD_SEED;const GAME_VERSION=window.OORT_GAME_VERSION;")`. Then bump the version only at the top of savefile.js. If you skip this, bump both.
- Bump to a new major (e.g. `v26`) to make older builds refuse your new saves; same major with a different number only warns.

## 3. What it does
- **Settings (O) panel**: a "Save file" block with `Download save` and `Load save`, inserted above the Close row of the settings.js dialog (message line `#sf-msg`, also echoed to the game log).
- **Download**: `OORT.save.snapshot()` then `encode()` (gzip+base64, same text the slots hold), named `oort-day<N>-<seed>.oort`. Uses `window.claude.downloads.save` (or `await window.claude.use('downloads')`) when present. The claude.ai viewer only allows a few extensions and rejects `.oort`; on `rejected_extension` it retries as `<name>.oort.txt`, and Load accepts that as is. The page needs `capabilities:{downloads:true}` when published. Otherwise a Blob anchor download.
- **Load**: picks a file, `decode()`s it (bad magic, bad JSON or a newer save format gives a message), checks it has world and clock sections and a world seed, checks the game version, writes it to slot `import`, calls `resumeNext('import')` and reloads the page. A reload is needed because terrain, trees and caves come from the saved world seed at boot. Nothing changes if validation fails.
- **GAME_VERSION**: written into every snapshot (`env.game`, `env.gameVersion`, `env.meta.gameVersion`). Checked in `OORT.save.apply` (covers autosave resume and file load) and in `bootResume`. Different version: warns (log line) and still loads. Newer major (number after the `v`): refused with a message; for a boot resume it starts a new game, and autosave is switched off for the session so the newer save is not rotated away. An unparseable version loads with a warning.
- **House**: registers section `house` (order 49): `home.ext()` stages (floor2, turret, garden, tower, h1..h3) and `OORT_WATER.get()` (rim, lilies, koi, bridge, lanterns, fountain, garden), re-applied on load with `home.setExt` and `OORT_WATER.set`. `hall` (hallup.py, order 47) already saved `HU`; this is a second source so a built house comes back even if `HU` and the house disagree.

## 4. Known gaps
- Furniture is fixed (pack models fitted to `home.slots`); nothing is player-placed, so nothing there to save.
- Door open/closed, the hall sign and bed dent are local to `oort-house.js` (`door.open`, `hall.closed`; only `home.hall.isOpen()` is exposed) and reset by time of day, so they are not saved. To save them, `oort-house.js` would have to return a getter and setter for them.
- Found while testing the scratch build of today's src (not part of this change): `modules/divine.js` line `typeof acts==='undefined'` throws a TDZ error ("Cannot access 'acts' before initialization") and stops the whole game script. Wrap it in try/catch or run it after `const acts`. I patched the scratch HTML only.
