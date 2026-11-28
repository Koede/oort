# QA: modules and pipelines written by the Sonnet threads (26 Nov 2026)

Audit thread (Opus), for Forest's item 3: "check all pipelines and functions to assure everything done by Sonnet was done proper".

## How it was checked

- Read every module in `oort-game/modules/` against its spec in `oort-design/`, plus the build thread's wiring (`src/found.js`, `src/wire-fishing.js`, `src/quiet.js`, `src/townhall.py`, `src/hallup.py`).
- Built the game headless in a scratch copy twice: (a) today's `src/build.py` output with all modules inlined by me (seasons, temple, fishing, grain, ore), and (b) the build thread's own current build (19:04, which now inlines the modules and `found.js`), with the fixed modules.
- Ran it in headless Chromium for 60 to 160 game days on seeds 11, 222, 3333 and 20261126, logging stocks, coin, module state and page errors each day. Compared with the unmodified game over 81 to 160 days.
- Save and resume: saved at day 100, ran 4 more days, reloaded from the save, ran the same 4 days, compared.
- Walked the Quiet House cellar ramp and spiral stair with the game's own `ground()` and `blocked()` functions.
- Ran `castle.test.js` (21 checks pass) and a 3,000-dawn Node test of the shared foundational roll (8 seeds).

Not checked: the private pack paths (the pack cannot load from a file page headless), frame rate on a real GPU, and any visual look. Those are the other Opus threads' items 1, 2 and 4.

## Result in one paragraph

No module throws an error in any run. The modules do not unbalance the economy: coin and minted totals track the unmodified game (day 81, seed 20261126: 207k coin and 183k minted with modules, 219k and 195k without). The grain chain fixes the known bread pile (about 750 loaves for 160 people instead of 8,500 by day 81). But four real bugs stopped whole features from working, and two pipeline bugs break seeded variation and save and resume. The module bugs are fixed in the module files. The two pipeline bugs are in the build and engine adopt files, and are handed to the build thread below.

## Bugs found and fixed in the module files

| # | Module | Bug | Effect in the game | Fix |
| --- | --- | --- | --- | --- |
| 1 | ore.js | Miners, smelters, stokers and colliers were driven only through the E2 `agent.job` hook, and tool wear only through `work.time`. Base.html has neither (E2 is not adopted). | Ore was never mined. The Bloomery stood but smelted nothing; tool wear did nothing. | When E2 is absent (no `simTime`), ore.js wraps `jTick` the way grain.js does. It switches itself off once E2 is adopted. Verified: bars are smelted, tools wear and break, scrap comes back. |
| 2 | ore.js | The smelter flag took any mason, including the only one. | Once bug 1 was fixed, the town stopped building on day 49: nobody dressed stone, dressed stone fell to 0, population froze at 40. | A sub-role only takes a worker when the trade has 2 or more plain workers, and is dropped if none would be left. Town grows normally (71 people on day 81). |
| 3 | grain.js | Once the masons' banker shed stands, grain's `jTick` wrapper took every quarrier and mason, including ore's miners and smelters. | Miners would stop mining as soon as the banker shed is built. | The wrapper skips `a.miner` and `a.smelter`. |
| 4 | ore.js, grain.js | Each module ran its own 16.2b foundational roll; ore counted every eligible dawn instead of every new site. Then found.js switched ore's roll off (`setExternal`), and nothing offered the Bloomery to found.js. | With found.js: the Bloomery could never appear, and grain kept a second roll on the same stream. | Both now offer candidates to the shared roll in `src/found.js` (`foundational.eligible` / `foundational.start`) and keep their own stall guards as `forced`. Without a shared roll they behave as before. Verified in the build thread's build: Bloomery, windmill, Quay and Temple all arrive. |
| 5 | ore.js | Stream states for `ore` and `orewalk` were assumed saved by the engine. They are not (pipeline bug B below). | After a resume a different vein appeared than in the original game. | ore.js saves its own stream states. Save test: veins and rng now match after resume. |
| 6 | fishing.js | `FI.seed` stayed 0 unless the wiring set it; the save dropped `levLast`. | Same sea in every game without the wiring line; the 36-hour gap between leviathan sightings was lost on resume. | Defaults to `WORLD_SEED`; `levLast` is saved. (wire-fishing.js also sets the seed now.) |
| 8 | ore.js | Sub-role flags stayed on workers who changed job, and the clamp ran if anyone carried the collier flag. The 4-day dry rule flagged the smelter and stoker as miners, but the job hook only let quarriers mine. | By day 160, 19 farmers carried the collier flag and 3 farmers the miner flag; charcoal burned with no real collier; the dry rule did nothing. | Flags are cleared each dawn when the job no longer matches; the clamp needs a cutter collier; dry-rule helpers now mine. Re-probe on day 160: only the 1 smelter and 1 stoker carry flags. |
| 7 | seasons.js | Snow keyframes did not match the spec table (Stillwane 0.85, Ashtide 0.3). More than 600 rocks would draw past the instance buffer. | Wrong snow depth in two months; a possible WebGL error with many rocks. | Stillwane 0.7, Rimefall 0.4, Ashtide 0.2 per Living World 3.1. Draw count clamped to the buffer. |

Each module's ADOPT note has a "QA pass" section with the same list.

## Pipeline bugs for the build thread (not fixed here, they live in src and the engine adopt files)

- **B1. Every game uses the same named random streams.** `OORT.init({THREE,renderer:R,scene,camera:cam})` is never given `worldSeed`, so `OORT.rng` always uses 20261126. Everything on named streams is identical in every game: ore richness and veins (seen: R = 0.587 on seeds 11 and 222), the foundational order, the temple variant, the castle plan (castle.js seeds from `OORT.rng.seed`). One-line fix: `OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED})`. Tested in scratch: R became 1.54, 0.571 and 0.645 on three seeds, with no errors, and save and resume still match.
- **B2. Named streams restart on every resume.** `oort-engine/adopt/e4-game.js` registers a save section called `rng` (the legacy `rnd()` seed). The engine writes its own named-stream state under the same key first, so it is overwritten, and on load the engine gets a number instead of its streams. After any resume, every `OORT.rng(name)` stream starts again from the beginning. Seen in the save test: the `foundational` stream reset to its first state. Fix in one place: rename the game section (for example `rnd`, and keep reading `rng` when it holds a number, for old saves), or have the engine write its streams under its own key. Until then grain and ore save their own stream states; `src/found.js` does not, so it should add `OORT.rng('foundational').getState()` to its `found` section.
- **B3. found.js and the temple.** `fdState().waited` is a function (`id => days`), but `TEMPLE.candidate()` reads `s.waited` as a number, so the temple's need is NaN. It still gets picked (the weighted pick falls through to the last entry), but the weighting is meaningless. Pass a number for the temple, for example `waited: S.waited('temple')` in a temple-specific filter.
- **B4. found.js Quay threshold.** The Fishers' Quay is eligible at population 40; fishing.md says 100.
- **B5. Fishing is drawn at the wrong height.** fishing.js uses the terrain v1.2 sea (y = -12, cove at z 12 to 53). Today's game sea plane is at y = -64 and there is no cove notch. In the build thread's build the Quay is raised and boats land 150 to 340 fish a day, but the pier, boats and shoals sit at -12 in thin air or inside the cliff. Either hold the fishing visuals until the terrain bake moves the sea, or set `FI_SEA` and `FI_PAD_Y` to the live values.
- **B6. Wind and weather for fishing are fixed.** wire-fishing.js passes `wx:'clear', wind:.2` every day. Grain already has seeded wind (`gnWindAt(T)`); passing `wind: GN.wind` would make calm and gale days line up between the mill and the boats.

## Module by module

**seasons.js** (Living World 2, 3, 8.10). Calendar, month names and spring start match the spec. Tree variants per month match the 8.10 table. Spring tint, the ±5 day swap shift, rock snow caps at 0.3 and 0.1, and the tree LOD at 60 m are built. Not built: the 3-day tint crossfade, evergreen families (the art thread never named them), mushrooms and winter props. View only, so no save is needed and determinism is not at risk. No day-number trigger. Fine to adopt.

**fishing.js** (Fishing 2 to 5, 8; Living World 7A). Stock model, trips, catch and the leviathan roll follow the spec and are seeded by name and day (the day is a seed, not a trigger). Landings are posted as `fish.landed` and nothing buys them yet, so fish do not reach the economy (no econ risk, no econ value). Blocked on B5. Crew are drawn stand-ins, not townsfolk.

**temple.js** (procedural architecture 9.11). Deterministic from the game `rnd`, pieces in stage order, sits within the triangle budget by hiding inner skins. Upgrades are about 50 pieces instead of the 3,040 the spec costs. The build thread has wired it (blueprint hook, found.js). See B1 and B3.

**ore.js** (blacksmith 13). After fixes 1, 2, 4 and 5: veins, Bloomery, charcoal clamp, smelting, forge draw, wear, breakage and scrap all run, coin is conserved between tills (imports are the only sink). The Red Seam uses a state gate instead of "day 60": correct under the no-day-number rule. After fix 8 the 4-day dry rule works as written.

**grain.js** (Living World 11A.3a, layout producer adjacency). Wind is a pure function of `WORLD_SEED` and time, so it needs no save and varies per game. Mill, quern, granary, ovens and fields are sited by adjacency and built in stages from real stock. Save and resume match. It fixes the bread pile. Open: the granary never appeared in 160 days (it needs a bread shortfall seen twice, and the town was never short); `GN.sg`, `GN.sf` and `GN.qa` fractions are not saved (under one unit of loss).

**castle.js** (castle.md v1.0). All 21 checks pass. Stages open from city state and a seeded pause, never a day number. It needs the terrain bake (no 40 m shelf in today's grid), B1 (seed), and a `foundational.eligible` state that carries villas, market, wardens' hall, steward, chest and crown road tier, which found.js does not pass yet, so the Pale Lodge can never be eligible through the shared roll.

**src/found.js** (build thread, 16.2b). Rolls per ordinary site through a `startLot` wrapper, which is closer to the spec than a dawn roll; stall-guard candidates start at dawn. In the 3,000-dawn Node test of the same rule the mean gap was 4.4 ordinary buildings and the longest 15 (spec: mean 4 to 6, never over 16), and the order differs between seeds. In the live runs every foundational building so far arrived by its stall guard, because the early town starts few ordinary sites. That matches the rule, but it means early foundational order is driven by state, not luck. See B2 to B4.

**Quiet House (src/quiet.js).** Saved (`quiet` section: quest step, wall, nudge). The cellar ramp falls smoothly from 0 to -3.3, the passage through the false wall is open below ground (wall colliders only apply above y = -2), and the spiral stair descends continuously from -3.3 to -20 with no gap and no blocked step. Seer visits use the day only as a once-per-slot key, not as a trigger. Small: dead code `if(a.t<a.t0&&false){}` in `qhSeer`; `QH.inside` (seers in the cellar) is not saved, which is harmless because it is clamped at 0.

**Town Hall (src/townhall.py, src/hallup.py).** Wiring only reviewed (the layout belongs to the house thread). Level-aware colliders and the floor hook are sound. Still true from the earlier audit: OortHouse has no save hooks, so any furniture the player moves is lost on resume.

## Files changed by this audit

- `oort-game/modules/ore.js`, `grain.js`, `fishing.js`, `seasons.js` (fixes 1 to 8)
- `oort-game/modules/*.ADOPT.md` ("QA pass" sections)
- This file.

Test scripts: `oort-game/qa/pipelines/` (run.js: N-day run with a daily state line; save.js: save, resume and compare; quiet-stair.js; fd.mjs: the 16.2b roll over 3,000 dawns). Run from the folder holding the built page and three.min.js. run.js and save.js read `window.__mods`, so add `window.__mods={SZ,FI,GN,TEMPLE,get OR(){return OR},OREX,ecSum:()=>ecSum(),get FOUND(){return FOUND}};` in front of `window.__oort={` in a scratch copy of the page.
