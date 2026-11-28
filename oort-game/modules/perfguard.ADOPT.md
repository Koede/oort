# ADOPT: perfguard.js (27 Nov 2026, "Add performance cap and detail scaling")

Forest's choice (card, 27 Nov): a soft population cap starting at about 300 people AND automatic detail scaling for far people and buildings. The land is open-ended, so the guard works from measured counts (frame ms, draw calls, triangles, people, lots, pool fill), not from a map size. It never removes anyone; the cap only slows arrivals and new lots. Only the core thread edits `build.py` and `src/`; these are the steps.

## What the module does
- Detail: `PG.d` (1 = full, `PG.minD` = 0.4 floor) falls when load `PG.p` is over 1.05 and recovers below 0.85. It sets `PP.far` (people full-detail radius) from 24 m to 70 m, and resolution steps down to 75% at the floor and never below `PG.resMin` (60%) of the start.
- Soft cap: `PG.capK` (1 down to 0.6) shrinks only after 20 s of overload even at the lowest detail. Arrivals use a seeded hash of (WORLD_SEED, people count, day), so a given seed plays out the same everywhere, and the acceptance falls from 1 at `popSoft` (300) to `PG.floor` at `popHard` (450). Lots use the same rule with 90 and 140.
- Pools: `H`, `B`, `G` instanced pools grow 1.6x when 70% full, up to 150,000 (no fixed brick ceiling).
- Knobs: `OORT_PG.set(key, value)` (saved to localStorage 'oort.pg'), read with `OORT_PG.report()`; `OORT_PG.line()` gives the one-line readout.

## Steps (exact strings, core thread)
1. Inline `modules/perfguard.js` just before the LAST `// ---------- seed the city ----------` marker (same place as waterguard). It must come before the city seed because seeding calls `startLot`. Use `s.rindex(m)`.
2. `hmArrive` loop in `dawn()`: `Math.min(160,b)` becomes `Math.min(pgPopCap(),b)` (2 hits: the loop condition and the `b` bound); `pop<160&&` becomes `pop<pgPopCap()&&`; `;k--)hmArrive()}` becomes `;k--)if(pgArrive(k))hmArrive()}`.
3. `function startLot(quiet,kind,at){` gets `if(!at&&typeof pgLotOK==="function"&&!pgLotOK())return null;` as the first statement.
4. In `frame()`, after `lodTick();` add `pgStep(dt);` (exact string `lodTick();qrTick();` becomes `lodTick();pgStep(dt);qrTick();`). Do NOT use OORT.on for this; the engine's frame event does not pass dt.
5. Optional for QA: add `PG,` to `window.__oort`.

## Tested (headless, SwiftShader, game-g.html built from src/ on this date)
- Gate curve: acceptance 1.0 up to 300, 0.69 at 350, 0.39 at 400, 0.08 at 450+. Same seed and count give identical decisions (718/1000 both runs).
- Overload (forced p = 1.8): detail 1.0 to 0.4, far radius 70 to 24, resolution 1.0 to 0.75; cap 0.85 after the hot window.
- Recovery (forced p = 0.4): detail back to 1.0, far radius 70.
- Pool growth: H at 75% filled moved from 30,000 to 48,000 with consistent buffer sizes.
- Not tested: real arrivals (the run stayed at 7 people, so the gate count stayed 0) and the real frame loop on a GPU. The 300-person load test needs `qa/perf-growth/crowd.js` with `perfguard`.

## Open, for later
- Lamp glow (`HN` halos, night) is not scaled yet; Forest's note says night is truly dark with lanterns, so the halo cap should be tested with the night pass.
- The performance overlay text is not wired (`OORT_PG.line()` is available for the F3 overlay).
- Seasons and open land: the guard does not read the map size, so new land adds no cost beyond its people and lots.
