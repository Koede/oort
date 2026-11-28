# Adopting engine E4: save and resume (for the game code thread)

Engine 0.3.0, 26 Nov 2026. Independent of E2: it was built and tested on a scratch copy of today's sources (version 19 plus the QoL, bazaar and river work, called v20 below). Contract: `/mnt/project-files/oort-game/ENGINE.md` section 6.

## What you get

- **Autosave** after each dawn (a background job, so dawn stays fast) and when the tab is hidden. Three rotating auto slots plus `manual` and `import`.
- **Resume** on page load: the newest save, or `?resume=manual`, or none with `?new`. The world seed comes from the save, so terrain, trees and caves match.
- **Away summary data** without loading anything: `OORT.save.resuming.meta` (set at boot) holds `savedAt`, `day`, `tod`, `pop`, `built`, `rising`, `stores`, `purse`, `chest`, `smith`, `bazaar`. After the restore the game emits `save.resumed` with `{env, meta}`; hang the summary and the offline catch-up (8 game day cap) on it.
- **Size**: about 15 KB on day 3 and 24 KB on day 12 (gzip). Taking the snapshot costs 4 ms. Compression runs async.

## How the town comes back

The save holds data, not meshes. On resume the seeding block is skipped, and each building is rebuilt from its kind, site and the random state its blueprint was drawn with (`L.bseed`), then its placed pieces are put back. Each person is remade from the random state they were drawn with (`a.aseed`), so faces and names match, then their saved fields are merged in. Footpath wear is repainted from the saved tiers. A save stays valid when seeding code changes; only `blueprint()` or `person()` changes would alter how old saves look.

Sections, in load order: `world` (calendar globals, omen, stores, player), `lots`, `agents`, `paths` (tread, tiers, paved, hold, paving queue), `nature` (felled trees, plots), `econ` (all purses), `inventory`, `smith`, `hamlet`, `bazaar`, `qol`, `options`, `quests`, `dialogue`, `views` (forge, festival floor, gates and stalls rebuilt), then the game's own `rnd()` state last.

## How to adopt

1. Paste `adopt/e4-build-patch.py` before the final `open('kingdom-of-oort.html','w')`. It:
   - takes `WORLD_SEED` from the save being resumed;
   - wraps the seeding block (from `// the old trails` to `const el=addAgent(elf()`) in `if(!OORT.save.resuming)`;
   - inlines `adopt/e4-game.js` just before `// ---------- seed the city ----------` (it wraps `blueprint`, `person` and `queen` to record their random state, so it must come before seeding);
   - at start, restores with the clock paused, else logs the usual line; then turns on autosave;
   - adds `save` to `window.__oort`.
2. The dist bundle is already 0.3.0 and backward compatible, so nothing else changes.
3. When you add a module with state, add one line to `e4-game.js`: `svMod('name', order, () => STATE, v => { STATE = v; })`. If it builds meshes once, rebuild them in the `views` section.

## Checked on the scratch copy (seed 20261126)

`adopt/e4-tsave.js` (copy to `test/`): plays to a day, saves to `manual`, plays one more day, then reloads with `?resume=manual` and plays the same day.

- Restored town against the town at save time, on days 3, 6 and 12: same day, buildings, site names and progress (pieces placed), stores, people (classes, jobs, names), path tiers, coin total and module flags.
- One day on, the day 3 and day 12 runs matched on buildings, progress, people and coin; only wheat and flour (off by 1 or 2) and total path wear (off by about 1 in 17,000) differed. The day 6 run drifted a little more (one newcomer took a different job). The cause is the few real-time frames the test page runs during the restore; real-time frames already make two plain v19 runs differ.

## Known gaps (left to module owners)

- **Your house** (`OortHouse`) has no save hooks: furniture and customization come back as new. It needs `save()`/`load()` in the house module, then one `svMod` line.
- Smith and bazaar sections are wired but untested in a live state, because the smith never arrives and the bazaar never opens within 12 days on this build (the same stale state that breaks `tsm.js`).
- Felled trees in the worksite fall animation and in-flight piece animations are not saved; they finish instantly.
- `GAME_VERSION` is not defined in the game yet; the save records `v20`. Define it so later migrations know which build wrote a save.
