# ADOPT: F2 performance modules (27 Nov 2026)

Two modules, both tested against `src/kingdom-of-oort.html` (v30+). Only the core code thread edits `build.py` and `src/`; these are exact-string steps for it. Numbers are in `oort-game/PERF-2026-11-27.md`. `qa/perf-growth/mkinstr.py` already builds a copy with every edit below, so you can diff against it.

## 1. pathq.js (do this first: it removes the 06:00 hitch)

Inject the file's text into the main script AFTER the original `function astar` and before it is first called. The simplest place is directly before `function route(a,tx,tz){RB=` (a second `function astar` in one classic script replaces the first, so the old one can stay or be deleted). Three small hooks in `simStep`:

1. `function simStep(dt){T=OORT.clock.T;` becomes `function simStep(dt){pqStep();T=OORT.clock.T;`
2. `(a.job?jTick:bTick)(a,wd);moveA(a,wd);continue}` becomes `if(!pqGate(a))(a.job?jTick:bTick)(a,wd);moveA(a,wd);continue}`
3. `if(a.cls==='seer')sTick(a,dt);else wTick(a,dt);moveA(a,dt)}}` becomes `if(!pqGate(a)){if(a.cls==='seer')sTick(a,dt);else wTick(a,dt)}moveA(a,dt)}}`

Knobs: `PQ.cap` is the expansions allowed per sim step before idle agents wait a step (default 6000, about 6 ms of search; a typical path is 1,500). It counts expansions, not milliseconds, so a given seed plays out the same on any machine. `PQ.calls`, `PQ.exp`, `PQ.deferred`, `PQ.peak` are counters for the F3 overlay. The guide tour calls `route()` directly and is never gated. Not in the module: save/load (nothing to save), and no new globals besides `PQ`, `PQH_N`, `PQH_F`, `PQ_OFF`, `PQ_L`, `pqStep`, `pqGate`.

Result at 600 people over 6 game days: steps over 16 ms 29 -> 0, worst step 326 ms -> 9.8 ms; economy within noise (dressed stone 41,202 vs 41,291).

## 2. lodbudget.js (view only; do after 1)

Inject the file anywhere before `function lodTick(){`. One replacement inside `lodTick`: `R1=QO.low?20:32` becomes `R1=lbR1()`. `R1` never exceeds the old value, so a quiet street looks the same. Knobs: `LB.calls` (340), `LB.tris` (2.0e6), `LB.min` (9 m). Result with N people standing within view: 100 people 585 -> 330 calls, 200 people 1,343 -> 292, 400 people 2,790 -> 307.

## Not built, ranked (see the report)

3. Cheaper low-LOD person (about 14k triangles, 9.8 meshes, 8.8 own geometries each): share limb geometry or merge to 1 or 2 draw calls. Biggest remaining crowd cost.
4. Sleep far people: they still cost about 13 microseconds each per frame (19 scene objects) even when the cylinder impostor stands in.
5. Texture count creeps with detailed figures (about 1.2 each, not freed when the figure is removed); needs a look inside `oort-npc.js`.
