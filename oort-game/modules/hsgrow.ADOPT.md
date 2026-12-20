# ADOPT: Hanging Streets growth ported from the top-down sim (`modules/hsgrow.js` + `src/adopt/zhsgrow.py`)

5 Dec 2026. Forest: "overhaul the mechanics to replicate what we made in the top down sim", then "over time, second floor walkways that get dense enough merge into one platform" (his card pick: 4 linked decks within 12 m). Source of truth: the sim, `/mnt/project-files/oort-sim/src-2026-12-05/index.html` (`hangingDawn`, `exMaybe`, `platformDawn`).

Files: `modules/hsgrow.js` (pure rules, `modules/hsgrow.test.js` 197 node checks), `src/adopt/zhsgrow.py` (glue, sorts after uwopen and uwpier), `qa/hs-orbit.js` (visual review). Nothing in `build.py`, `base.html` or another group's file. Needs the balcony, tall, upperwalk and uwlinks groups in the build; with any missing it prints a line and changes nothing.

## Adopting
`OORT_ADOPT=./adopt python3 build.py`, `node qa/check.js`. `HSG_JS` overrides the module path. All wiring is lazy at the first dawn, so file order among groups does not matter. No save section: platforms are recomputed from finished balconies and links (also on `save.resumed`).

## What changed, against the sim

| sim rule | game before | now |
|---|---|---|
| storeys: a house adds one at a time toward 1 + half the finished houses within 20 m, max 5 | tall.js: seeded ambition 2 to 5, 16 m neighbours, population gates 18/30/55/90 | `TALL.desire` replaced by `HSG.desire`: target = min(5, 1 + floor(neighbours within 20 m / 2)); no ambition roll. Pop gates lowered to 18/22/30/42, stand time 2 days, wait 1.5 to 4 days, up to 2 growing at once. Real stone, beams and money still apply (tall.js builds it) |
| level k only where 2+ neighbours already reach k-1 | storey 3+ needed 1 neighbour (2 for 4 and 5) within 16 m | storey 3+ needs 2 neighbours within 20 m with at least k-1 storeys (the hill rule of tall.js still counts) |
| deck level k needs 2 neighbours' decks at k-1 within 20 m | balcony.js denseN 3 within 24 m; uwlinks 3 links and more than 4 lots within 40 m | `BALC.CFG` denseN 2, denseR 20, levelPop 18/22/30/42/55; `UWL.CFG` tierLinks 2, tierR 20, tierBld 2 |
| houses within 20 m are joined at every level they both reach | links only within 6 m between deck edges | `UWL.CFG.maxGap` 12 (long spans are galleries, short are planks, as `classify` decides), `maxSites` 2 |
| residents stroll or visit neighbours along galleries in the evening | none | `wTick` wrapper: a covered civilian in a free slot (social, browse, rest at home) between 17:30 and 22:00, 40 % chance per slot, picks the nearest finished deck within 22 m that has a finished link, visits one linked neighbour's deck (stays 25 to 70 s) or walks up to four linked decks and back, then hands back to routines (`R.go=1`). Needs a route that really climbs (deck waypoints), else nothing happens. Gated links (night) are skipped. Seeded by world seed, resident id and slot |
| (Forest, new) second-floor walkways that get dense merge into one platform | none | see below |

## Platforms
`HSG.groups`: level 1 (the second floor, +3.4 m) decks joined by finished links not longer than 12 m (deck edge to deck edge, as `len` in the link record), every link at least 10 game days old; a deck needs 2 such links, leaves pruned until stable (the sim's rule, so dense blocks merge and long chains stay separate galleries); a group needs 4 decks. `HSG.raster` fills the lane gaps with a morphological closing on a 0.6 m grid (up to 3.6 m wide), never into a building footprint. The fill is planks at deck height with joists, one rail round the whole edge and posts to the ground; walk decks (rows and columns every 1.2 m) go into UPW so people walk it. The member balconies and links keep their planks and lose their own rails (`r.merged`, `k.merged`, via wrappers on `BALC.pieces` and `UWL.pieces`). A group grows or shrinks when its members change; it disappears if the group falls apart. Event `hanging.merged {id, decks, level}`. Tuning in `HSG.CFG`: `mergeLevel`, `minDecks`, `mergeR`, `mergeDays`, `close`.

## Contract
`window.__HSG = {HSG, HS, tune, mergeDawn, strollStart, strollTick, adjacency, platforms, stats}`; `stats = {started, visits, strolls, merged}`. Per-lot `a.hsw` is the stroll state (not saved: a loaded game just resumes the routine).

## Honest notes
- The game town is sparse next to the sim (the sim runs arrivals at twice the pace). In a 110-day natural run the density rule gave 2 storeys on most houses and few links, so platforms need a bigger town. The sim's numbers are kept as they are; widening `neighbourR` is one config line if Forest wants faster climbing.
- Stairs and ladders to a merged platform come from the existing connector planner (uwconn); the platform adds no connector of its own.
- Merged platform art is simple boards and rails in the balcony palette, no merge animation.

## Reliable growth (catch-up floors)
A seeded per-house threshold meant some seeds got no balconies or links for 50+ days (issues #150 and #152): a deck needs a seeded roll under a desire of about .15 on a quiet lane, and a link needs foot traffic under both decks, which a young town barely wears. Two state-based floors now back the rolls (no day numbers): `BALC.CFG.quotaPer` (4) keeps at least one deck per four finished eligible houses at each level, and `UWL.CFG.quotaPerDeck` (.5) keeps at least one link per two finished decks at each level. The best-scoring candidate that already passes every real gate (fit, clearance, pop, density, money) is taken when a floor is short; rolls and traffic still decide everything above the floor. Issue #151 (population) is hamlet arrival pace, not a Hanging Streets rule, and is untouched.
