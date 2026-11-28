# waterguard.js: adopt notes (27 Nov 2026, "Make paths form dynamically, avoiding water")

Forest: walkways should be real paths that form from where people walk, NPCs must avoid water so no path forms in it, and the same for where houses are built.

## What the audit found (built from current src/, headless)
- Day 1 already has worn and paved ground in the river: the seeded old streets walk the Bend ford at (34,-32) and paved it (tier 2 at (35,-35), (37,-33)), and trails cross the river head near (81..89,-221..-219).
- river.js only blocks the middle 60% of the river width and no cell of the Bend pool, so walkers wade the banks and the pool, and `walk()` wears and `pvDawn` paves them.
- `findSite` only refuses `solid` cells inside the footprint, and fords and river banks are not solid, so a house can be sited on a ford or a wet bank.
- Fixed-site lots (`startLot(..., at)`: castle, temple fallback, quay, hall spots) are never checked against water at all.
- The sea (y -12) and the Bend pool were never in any mask.
See the before and after numbers at the bottom.

## What the module does
- `wgMask(env)` builds one wet mask from the real water: water.js `OORT_WATER.level(x,z)` against ground height (river, Bend pool, pond) plus the sea (ground under y -12), or the river.js polyline if water.js is absent. `near` adds one cell (2 m) around it.
- `wgInstall()` applies it: wet cells (not fords) become `solid&1` so A* never wades; every near cell gets `solid&4` so every existing "truthy solid" check (findSite, pioneer trails, Founder's Stake, pavers) refuses it. Bit 2 is already used by hill terraces, so this uses bit 4.
- `walk()` is redeclared (a later function declaration in the same script wins, the same trick pathq.js uses): same body as paths.js, but wet cells get no wear. Ford crossings are counted in `OORT_WG.WG.cross` and `OORT.emit('wg.crossing',{ford,x,z,n})` fires once a ford has carried 400 wear points.
- `wgPurge()` clears tread, tiers, paved, hold counters and queued PAVE jobs on wet cells, repainting grass where a dab was already laid.
- `OORT_WG.nudge(kind, at, rad)` returns a dry copy of a fixed site (spiral search to 40 m, deterministic) and leaves waterside kinds alone (quay, shanty, dock, fishing, pond, boat, lantern, pier).
- `OORT_WG.report()` for QA: worn and paved cells in water, lots on water.
- No day numbers; thresholds live in `WG.T`.

## Adopt (core thread only)
1. Inline `modules/waterguard.js` in the game script just before the LAST `// ---------- seed the city ----------` marker (the real one; two earlier hits are comments inside modules), then add `wgInstall();` right after it. That is before the seeded routes and `pvSeed()`, and after `water.js` and `river.js`, which it reads.
   `build.py`: `_m='// ---------- seed the city ----------';_i=s.rindex(_m);s=s[:_i]+open('/mnt/project-files/oort-game/modules/waterguard.js',encoding='utf8').read()+'\nwgInstall();\n'+s[_i:]`
2. In `startLot(quiet,kind,at)`, first line: `if(at&&window.OORT_WG){at=OORT_WG.nudge(kind,at,KR[kind]||4);if(!at)return null}` (null means no dry ground within 40 m; the caller treats it as "no site").
3. After a save resume (the block after `world.seeded`), call `OORT_WG&&OORT_WG.purge()` once, in case an older save holds worn ground in water. The wet mask itself is derived from the terrain, so nothing new needs saving.
4. Do not copy `walk` into paths.js; the redeclaration in waterguard.js replaces it. If paths.js `walk` changes later, change both.

## Footbridges (Forest chose "Builders raise a footbridge", 27 Nov)
A ford that has carried 400 wear points emits `wg.crossing`; the next dawn, if there is a builder and 40 beams, one timber footbridge (11 m long, 2.4 m deck, rails) goes up at that ford, beams are deducted and the log says so. The deck cells become dry: solid cleared, wear and paving allowed, so the path continues over it. Tested in the real build (ford 1 bridged, 21 cells, 40 beams spent, no errors).
5. In `ground()` after the HF line: `if(typeof wgFloor==='function'){const b=wgFloor(x,z);if(b!=null)t(b)}` (same shape as the wtFloor hook; lifts walkers onto the deck).
6. Save: add a section `bridges` with `OORT_WG.bridgeSave()` and on load `OORT_WG.bridgeLoad(list)` (after wgInstall).

## Tests
`node modules/waterguard.test.js` (14 checks on a synthetic river, pond and sea) and the headless comparison in `oort-game/qa/waterguard-audit.js` (before and after).

## Before and after (headless, 9 game days, qa/waterguard-audit.js)
| | before | after |
|---|---|---|
| paved ground in water (day 1 to 9) | 4 cells, never cleared | 0 |
| worn ground in water | 9 cells for 6 days, 4 afterwards | 0 to 3 cells, swept each dawn (something else writes a little tread at the ford directly) |
| lots on water | 0 | 0 |
Wet mask: 534 wet cells and 818 near cells. Unit tests: `node modules/waterguard.test.js`. Bridge check: `qa/waterguard-bridge.js`.
Not verified in the live game: the `startLot` nudge (unit tested only, awaiting step 2) and the deck height hook (step 5).

## Detour bridges, "pinch of thread" (27 Nov, thread "Let builders bridge long path detours")
Forest: when a path winds a long way round the water (out to the back and all the way back) while its two ends sit close across it, builders should realise and bridge it.
- `wgDetour(env)` (pure, tested in node): bank cells are worn path cells (tread 6+) within 3 cells of water. It casts 16 rays to the worn cell on the far shore (span 3 to 22 m), runs Dijkstra over worn cells (fords and bridges count as walkable) to get the walking distance, and qualifies a pair when walking/straight ratio >= 3 (jittered 0.8x to 1.3x per pair by WORLD_SEED hash), at least 120 m saved, and both ends carry tread 20+ (traffic weight). Pairs not joined within 600 m count as 600 (two dead-end trails facing each other). Best score is saved x sqrt(traffic) / (span+10).
- Geometry check: landings dry, banks within 1.6 m height, no house, terrace, lot, ford or other bridge under the deck, no ridge above it. Deck overhangs 1 m each end, so builders never overlap houses and paths stay out of the water.
- Each dawn (inside the existing dawn hook, no day numbers) one scan runs when the queue is empty, 3 dawns since the last, under 8 detour bridges. Cost max(40, 3.6 beams per m); needs an idle builder and the beams, else it waits a dawn. Emits `wg.detour`, logs the metres saved.
- Tuning in `WG.T`: ratio, saved, traffic, maxSpan, maxBridges, cooldown, perM; `WG.cfg.detour=false` turns it off.
- **Wiring needed from core: none beyond the existing waterguard steps (dawn hook, `wgFloor` in ground(), bridge save/load).** `bridgeSave()` now returns ford numbers for ford bridges and `{x,z,nx,nz,y,L}` objects for detour bridges; `bridgeLoad` accepts both, so old saves still load. Ford bridges are unchanged (11 m).
- Tests: `node modules/waterguard.detour.test.js` (14 checks: pinch found, ford link suppresses, low traffic ignored, house and lot never overlapped, seed determinism and variation, dead ends). Real build: `qa/waterguard-detour.js` ran 14 days with no errors; no pinch had formed yet in that time, which is expected because worn paths keep out of the water.
