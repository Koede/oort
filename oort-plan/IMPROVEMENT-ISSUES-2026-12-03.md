# Kingdom of Oort: improvement issues (3 Dec 2026)

Plan from the Plan-improvements thread. 50 open issues in koede/oort (labels: area, priority, kind). Sources: REVIEW-R1-2026-11-27, PERF-2026-11-27, AUDIT-SOFTGOALS-CHAINS-RANDOM, PLAYTEST-2026-11-27, Todoist backlog (Kingdom of Oort), visual review 27 Nov.

## Waves

- **Wave 1, start now, all in parallel:** A (core, one thread), B, C, E, F, G, H, L, M, N, O, D. None of these share a file except where noted below.
- **Wave 2, after A lands:** I (character base touches base.html and chars.js), J (travel targets touch base.html), P (input touches base.html). Also #49 (cause log) waits for D, since it writes into the ledger.
- **Model rule:** Fable only for the core and game-code thread and for the character models (#31, #32). Sonnet for judgment work. Haiku for bulk lore lines (M), lint and test writing (N), and copying. Opus for the review pass after waves 1 and 2.
- **Rule for src/ files:** only the core thread edits src/ and build.py. Other threads write modules/ plus an ADOPT note and the core thread wires them.

## Batches (non-overlapping files)

- **A Core build (core thread only):** #5, #9, #10, #18, #57, #58
- **B Sim fixes:** #6, #7, #17, #26
- **C Economy and rescue:** #20, #22, #23, #24, #25, #49
- **D UI and QoL:** #13, #14, #15, #50, #53, #54, #55
- **E Dialogue and opening:** #8, #42, #44
- **F Divination:** #19, #43
- **G Look and ground:** #16, #33, #35, #37, #38
- **H Performance:** #27, #29, #30
- **I People and characters:** #12, #28, #31, #32, #46
- **J World and layout:** #11, #34
- **K Interiors:** #36
- **L Content:** #52
- **M Lore:** #51
- **N Tests and tooling:** #59, #60
- **O Street and carts:** #45
- **P Input and travel (after A):** #56

## Issues

| # | Issue | Area | Priority | Size | Batch | Files likely touched |
|---|---|---|---|---|---|---|
| #5 | Settings day length does not change the engine day | core | P1 | S | A Core build (core thread only) | oort-game/modules/settings.js; oort-engine/src/core/clock.js; oort-game/src/build.py |
| #6 | Routine ids repeat after a resume (duplicate townsfolk traits) | people | P1 | S | B Sim fixes | oort-game/modules/routines.js |
| #7 | Smithy and Steel Shed hidden after resume until next dawn | visuals | P1 | S | B Sim fixes | oort-game/modules/smith2.js |
| #8 | Haggling rerolls on every reload (Math.random) | economy | P1 | S | E Dialogue and opening | oort-game/src/dlg-b4.js |
| #9 | Grain workers skip their routine schedule (inline order) | core | P1 | S | A Core build (core thread only) | oort-game/src/build.py |
| #10 | Boats sail at midnight: dawn fires before the day rolls | gameplay | P1 | S | A Core build (core thread only) | oort-game/src/wire-fishing.js (and fishcrew.js) |
| #11 | Teleport keys land inside walls and clip rock slabs | world | P0 | M | J World and layout | travel and teleport code in oort-game/src (base.html); modules/hill.js |
| #12 | NPC collision: player can walk into people | gameplay | P0 | M | I People and characters | oort-game/src/chars.js; player controller in oort-game/src/base.html |
| #13 | Ledger text is near-invisible on parchment | ui | P1 | S | D UI and QoL | oort-game/modules/ledger.js |
| #14 | Goals tab runs off the book; Close button pushed out of view | ui | P1 | S | D UI and QoL | oort-game/modules/ledger.js; oort-game/modules/milestones.js |
| #15 | Location strip at Mason's yard hidden under the hint card | ui | P1 | S | D UI and QoL | oort-game/modules/hud.js; oort-game/modules/hints.js |
| #16 | Plank texture lost on Tidewrack | visuals | P2 | S | G Look and ground | oort-game/modules/shantytown.js |
| #17 | Dead code and wrong names left by earlier edits | core | P3 | XS | B Sim fixes | oort-game/modules/ore.js (line 51); oort-game/modules/festivals.js (line 70) |
| #18 | Save version label still says v25 | core | P2 | XS | A Core build (core thread only) | oort-game/src/build.py; oort-game/src/savefile.js |
| #19 | Divination effects are not wired into the sim | gameplay | P1 | M | F Divination | oort-game/modules/divine2.js; divine3.js; weather.js; grain.js; wire-divine2.js |
| #20 | Mood, weather and harvest feed nothing in the economy | economy | P1 | M | C Economy and rescue | oort-game/modules/setbacks.js; grain.js; oort-game/src/econ.js |
| #22 | Famine trap: no new farmers while bread is short | economy | P0 | M | C Economy and rescue | oort-game/modules/setbacks.js; oort-game/src/hamlet.js; build.py line 73 |
| #23 | Hearth Fund dead zone stops growth between 3 and 8 days of pay | economy | P1 | M | C Economy and rescue | oort-game/src/econ.js |
| #24 | Cypress plank and cut stone prices disagree with the spec | economy | P2 | S | C Economy and rescue | oort-game/src/econ.js (or the econ/ data folder) |
| #51 | Write the lore bible and 30 dialogue and reading lines | content | P2 | S | M Lore | oort-lore/; oort-game/dialogue.json |
| #25 | Pilgrims become real visitors (weather, season, festivals) | gameplay | P2 | L | C Economy and rescue | oort-game/src/econ.js (pil); oort-game/modules/festivals.js; weather.js |
| #31 | One rigged character base to replace the primitive people | visuals | P0 | L | I People and characters | oort-game/src/chars.js; oort-game/modules/lodperson.js; animation code |
| #32 | Rebuild Selvari (guide) and Queen Ysmeine on the new base | visuals | P1 | L | I People and characters | oort-game/src/chars.js; NPC builder files in oort-characters/ |
| #33 | Ground close-up detail: pebbles, detail map, soft plaza edges | visuals | P1 | M | G Look and ground | oort-game/modules/ground.js; ground.ADOPT.md; paths.js |
| #34 | Densify the hill: meandering paths, retaining walls, terraces | world | P1 | L | J World and layout | oort-game/modules/hill.js; hill.ADOPT.md; hill.py |
| #35 | Vegetation variety: trunks, canopies, sway, groves, wildflowers | visuals | P2 | M | G Look and ground | oort-game/modules/nature.js; nature.py; nature.ADOPT.md |
| #36 | Interiors: clutter, rugs, lighting, and every business furnished | visuals | P1 | M | K Interiors | oort-game/modules/interiors2.js; wire-interiors.js; interiors.js |
| #37 | Dress placeholder props: stone piles, tarps, crates, tools | visuals | P2 | M | G Look and ground | oort-game/modules/polish.js; props.js; props.ADOPT.md |
| #38 | Lighting and fog closer to the Figma paintings | visuals | P2 | M | G Look and ground | oort-game/modules/look.js |
| #42 | Class dialogue reacts to state (hungry, shortage, flow step) | gameplay | P1 | M | E Dialogue and opening | oort-game/src/dlg.js; modules/barks.js; dialogue.json |
| #43 | Omen text for all four flow steps, no back-to-back repeats | gameplay | P1 | S | F Divination | oort-game/modules/divine.js; divine2.js; Content Bible section 2 |
| #44 | Selvari's eight-stop tour with reactive lines | gameplay | P1 | M | E Dialogue and opening | oort-game/modules/opening.js; wire-opening.js |
| #45 | Shortages legible on the street (empty carts, idle crews) | gameplay | P1 | M | O Street and carts | oort-game/modules/carts.js; carry.js; porters.js |
| #46 | Builders: avoid idle clumping and improve site reassignment | people | P3 | M | I People and characters | oort-game/modules/worksite.js; routines2.js |
| #49 | Cause log: host OORT.cause.log and show causes in the ledger and NPC talk | gameplay | P2 | M | C Economy and rescue | oort-game/src/wire-cause.js; modules/ledger.js; modules/setbacks.js |
| #50 | Wire milestones into the game and confirm the state names | gameplay | P2 | S | D UI and QoL | oort-game/modules/milestones.js; milestones.ADOPT.md |
| #52 | More building types: workshop, inn, shrine, market | content | P2 | M | L Content | new modules (one per building type); ADOPT notes |
| #53 | Settings: day length and build pace sliders, slow default | ui | P1 | S | D UI and QoL | oort-game/modules/settings.js; settings.ADOPT.md |
| #54 | Accessibility: colour-blind modes, subtitles, reduced motion | qol | P2 | M | D UI and QoL | oort-game/modules/access.js; settings.js; access.test.js |
| #55 | HUD: stock levels and shortages (stone, timber, bread) | ui | P2 | S | D UI and QoL | oort-game/modules/hud.js |
| #56 | Touch and gamepad controls pass on tablet and gamepad | qol | P2 | L | P Input and travel (after A) | oort-game/modules/access.js; base.html input code |
| #57 | Save: file download and load, house save hooks | core | P2 | M | A Core build (core thread only) | oort-game/modules/savefile.js (src/savefile.js); house save hooks |
| #26 | Dawn path-finding spike freezes about 20 frames at 600 people | perf | P1 | M | B Sim fixes | oort-game/modules/pathq.js (PQ.cap); oort-game/modules/routines.js |
| #27 | Per-person frame cost of about 13 microseconds even when far away | perf | P1 | M | H Performance | oort-game/modules/lodperson.js; oort-game/modules/lodbudget.js |
| #28 | Geometry and texture budgets exceeded at 600 people | perf | P2 | M | I People and characters | oort-game/modules/lodperson.js; oort-game/src/chars.js |
| #29 | Frame hitch when a building finishes (mesh bake) | perf | P1 | M | H Performance | oort-game/modules/houseadd.js; oort-game/modules/finish1.js |
| #30 | Frame budget on a GPU browser and a mid-range laptop | perf | P2 | S | H Performance | oort-game/qa/perf.js; oort-game/qa/perf-growth/ |
| #58 | Randomness: per-module streams for growth, hamlet, arrivals, bazaar | core | P3 | M | A Core build (core thread only) | oort-game/src/base.html (rnd); growth, hamlet, bazaar |
| #59 | Randomness and day-trigger lint in check.js | tests | P2 | S | N Tests and tooling | oort-game/qa/check.js |
| #60 | Soak and round-trip tests: 1,000 days, 20 seeds, drought and raid | tests | P2 | M | N Tests and tooling | oort-game/qa/; test/ |

## Decisions for Forest

1. Order: fix bugs and P0 playtest items first (recommended), or start the character base first, or economy rescue first.
2. Sky: the Todoist item 'match Figma sky' conflicts with the 26 Nov decision to drop the sky rework. #38 covers light and fog only, unless he wants the sky back.
3. Prices: align cypress plank and cut stone to the spec (#24), or keep the code values.
4. Tower position for the castle (open since 27 Nov) still blocks castle work.
5. Sound is out of scope (dropped 26 Nov). Music stays instrumental only.

## Visual review

Every issue that changes what is modelled, built or shown gets a qa/shots.js spot and an orbit burst (about 20 s game time, daytime plus one dusk frame). Open every frame, keep one clean hero frame, report a short verdict. Not reported done until that passes.

## Closed as not planned (kept the list at 50)

Smoke test SM-08 (folded into the next test pass), roof variety, river polish, bridges, divining pool (its readings are folded into #43), town reacts to flow, visual-review-spot item (now a rule above), docs sync (Todoist keeps it).

