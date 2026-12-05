# ADOPT: castlesim (port of the top-down sim's castle and growth findings), 5 Dec 2026

One file: `src/adopt/castlesim.py` (one `rep`, no new top-level names). Build and test: `OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js` (all pass on seed 3).

## Audit: sim findings against the game
- **Castle module**: `modules/castle.js`, routines, weather and festivals are byte-identical to the sim's copies. Game gates unchanged (Forest, 5 Dec: "Keep game gates, fix stalls only"); SIM_PACE, CASTLE_EASE, WORK_PACE stay sim-only.
- **Fields stop spreading: real in the game, fixed here.** `grain.js gnSite()` drops every candidate without a worn path (tread >= 6) 10 to 14 m away (`bt<6&&!o.free`). Headless at 300 people (seed 3): 0 of 20 siting tries succeed; with `free:1` 20 of 20. 8 plots feed 288 people, so past about 290 the town cannot add farmland and bread runs out well before castle stage C2 (pop 450). Fix: if the path-hugging pass returns null, retry the same box and slope with `free:1` (same seeded `gnR` stream). With `GN.fq=4` forced: base build sited 0 fields, fixed build sited one at (147,-17). The field then draws its own path.
- **Lots whose beams arrive after the last brick**: not applicable. The game finishes a lot when every piece is placed (`L.placed>=L.ps.length`), not on a stone/beam counter, so late beams just delay the last pieces.
- **Worn paths wear less in the sim (1,300 vs 3,570 cells at day 150)**: left alone. Game runs (seeds 3 and 1001) show 2,178 and 1,130 worn cells at day 106; wear tuning belongs to the wornpath group.
- **Slow growth**: full natural runs are slow. Seed 3: pop 37 day 46, 43 day 61, 64 day 106; seed 1001: 46 at day 116; dressed stone sat at 0 for long stretches on seed 3. The sim reaches the castle sooner mainly because its arrivals run twice as fast. Not changed (needs Forest's call on arrivals; the pacing card said keep game gates).

## Not done
Full 300+ day comparison runs were too slow in this container (about 13 s a game day, reached day 116). No code change beyond the field fix.
