# ADOPT: greenlife (issues #167 plaza, #168 Selvari), group file src/adopt/greenlife.py

String replacements on the built page. No save data, no `rnd()`, no `Math.random`. Seeded streams: `OORT.rng('greenlife')` (the dressing, drawn once) and `OORT.rng('greenbirds')` (pigeons, animals only). Top-level names: none (one IIFE, handle `window.__GL`).

## #168 Selvari swaps model (cause and fix)
- Cause: `hiPose` in chars.js shows the near procedural figure `hiElf()` inside 40 m (a guide is a "hero") and its child loop sets `c.visible = (c===C.root ? near : !near)` on every child of her group, including the private pack figure `pk.w`. With the pack, she was the pack model far away and the procedural blue-skinned elf up close, which is the swap seen after pressing 1 (travel) because that moves you in or out of the 40 m range. Headless runs of the public page never had the pack, so only one look showed there.
- Fix 1: with the pack loaded (`PK.ok`) `hiPose` returns at once for the guide. The pack Selvari (Forest, 26 Nov, canon) is then shown at every distance and the near/far loop no longer touches her pack figure.
- Fix 2: the two procedural fallbacks (`hiElf` near, `elf()` far; used with no pack, and for the first moments before the pack figure loads) are recoloured to the canon look: pale skin, pink hair, black dress with gold. A swap between them is now invisible in colour.
- Not touched: the title "Night elf" (#142), the model files, the dialogue close-up (it uses the same figure).

## #167 plaza is an empty lawn
Dressing placed once at the first frame, in the Green (centre 0, -66), kept off the three approach spokes (south, east, west), off the travel spot (8, -52) and inside r 17 so the Market Ring (stalls from r 18) is untouched:
- 4 to 6 benches round the basin (r about 8.4), turned to face it; 5 to 7 stone planters with flowers behind them (r about 12.4); a notice post on a north quarter; a corner of crates, sacks and barrels; four lamp posts with a night glow (`HN` halos).
- Pigeons (5 to 8): peck, hop short distances inside the Green, fly off when you come within 3.5 m, return after 14 s or more once you are 9 m away; hidden at night.
- Small solid marks (`mark(x,z,r,1)`, r .5 to 1.4) so people walk round them; the plaza's reserved ground (`mark` value 2) is unchanged.
- No day-number triggers; counts, angles and flower colours are seeded. All procedural (merged vertex-colour mesh, one draw call, plus one small mesh per pigeon).
- Not done: idle seated townsfolk. At day 4 the 7 to 11 people are all workers at their jobs and the sim has no leisure state; seating them would need a new job-less behaviour in the sim, which is core's call. The pigeons carry the "something lives here" feel for now. Private-pack props (pack benches, planters) can replace the procedural ones later without changing positions.

## Tests
`OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js` (passes, except a baseline lint hit in `e4-tsave.js` that exists without this module). Spots added to qa/shots.config.js: green-day4, green-side, green-birds, green-dusk, selvari-near, selvari-far. Headless has no private pack, so the pack Selvari is not seen in these frames; the recoloured fallback is. Verify the pack path in the private build (walk toward and away from her, press 1 and 2).
