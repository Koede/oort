# Adopting festsite.js (seasonal festival sites, 3 Dec 2026)

Forest: "each season brings a gathering that changes how villagers walk and use the roads ... perhaps not always in the town square."

Files: `modules/festsite.js`, `modules/festsite.test.js` (13 checks, `node modules/festsite.test.js`), `src/adopt/festsite.py`. Adoption is the one adopt file: it inlines the module just before `OORT.init(` (after seed-city, so FS, CE, `__RT`, DRS, `walk`, `tread` exist) and makes two text patches (the festival opening toast and the dressing centre). No module file is edited. Test: `OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js` (the lint step currently flags `e4-tsave.js:21`, not this change).

## What it does
- festivals.js still decides WHEN. festsite decides WHERE, once, when the festival opens, kept for the day and saved.
- Each festival has a fit table of place kinds (`FST.FIT`): plaza, quay (also the pier pad), open meadow, cliff terrace, Tower foot, castle gate, Still Pool, cave mouth, gorge rail, Wardens post, windmill ledge, sawpit, largest wall, Archive steps. One-place festivals (sawpit, Mirror Pool, boats) list one kind; gatherings (New Reading, Night of Lamps, Bread Blessing, Dye Day, Rope-and-Lantern Fair, Last Bell) list several and are the ones that travel.
- Score = fit x reach (adults near enough to walk) x room (crowd fits) x weather (rain shuns open ground, snow the quay) x freshness (a place used by the last 4 gatherings, by this festival last time, or by this season this year is worn out) x trail (small bonus where worn footpaths already reach). Ties break on place id. No random numbers and no day numbers; the same town and history always give the same site.
- Meadow and terrace are found by scanning free ground (no lots, yards, plots, market ring or river within the crowd radius). A place that does not exist yet (no quay, no castle) is simply not a candidate.
- While the festival is open the crowdevents gather ring (`CE.cfg.plaza` becomes a getter), routines' `where.Z` (festival, market and social rows), the bunting ring (own ring when off-plaza), the dressing centre and the opening toast ("Meet at the open meadow") all follow the site. Villagers get there by their normal least-cost routing, so traffic shifts for the day. When the site is the plaza or the old quay ring nothing is overridden.
- Props (Forest chose "small stage and stalls", 3 Dec): off-plaza sites also get box-built props by kind: a stage (castle gate, Tower, terrace, Archive), long tables (meadow, mill, quay, pool, wall), or canopied stalls (cave, gorge, post, sawpit). Same group is cleared at the close.
- Wear: while a festival is open every footstep counts half and a ground cell gains at most `WEAR_CAP` = 3 tread from the day (a path shows at 6), so a festival can start or deepen a track but never pave a road.
- API: `OORT.festsite {cur, centre(), venues(), history, wear}`; event `festival.site`; save section `festsite` (history and the day's site).

## Known limits
- Reach uses straight-line distance, not the real least-cost route (cheap, deterministic).
- Quay and pier are one place (the fishing pad); the new pier tier is not a separate venue yet.
- The tower venue needs a done lot of kind `tower` or `great`; the castle gate uses `CE.cfg.raidGate`.
- Tuning numbers (`FST.C`, `FST.FIT`) are guesses.
