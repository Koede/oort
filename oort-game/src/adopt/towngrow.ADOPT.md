# ADOPT note: towngrow (issues #118, #119, #120, #170 stall part, #177, builder side of #151), 3 Dec 2026

Adoption file: `src/adopt/towngrow.py` (one file, runs after `tall.py` because the files run in name order). Prefix `TGW`, global `window.__TGW` (QA only).
Needs `tall.py` (rep on its dawn check) and the inlined `routines.js` (rep on the rest-day line). No module file is edited.

## Root causes (debug build, seed 20261126, before the fix)

1. **Builders rested a whole week.** `routines.js` used `hash(seed, id, week) < 1/7`, so one person in seven rested all 7 days of a week. With one builder, the house stood still from day 7 to day 14.
2. **A new storey took the house's beds away.** `tall.py`'s `growLot` sets `done=false` and `built--`. The bed cap (`8 + EF.bl()*4`) fell from 20 to 16 on day 11, so "Waiting for homes" showed from day 12 and nobody new arrived. Nobody was sent to the storey either.
3. **Newcomers became quarriers.** Rough stone is always near 0 (masons dress it at once), so `hmWorker` kept hiring quarriers (up to 5) while 3,000+ dressed stone sat in the yard. Builders only come last in that list.
4. **Builders stayed on towers.** Builders keep their site until it is finished, so the Seers' Lodge held 2 to 3 of 3 builders while the house had 1.
5. **Porters stocked sites nobody worked on** (2,245 stone on a site with 0 builders).
6. **The Hearth Fund gate.** `ecCanFund()` blocked new sites for 20 to 40 days at a time while 2,800 to 4,400 dr sat in townsfolk purses.

## What it changes

- Rest day: one seeded weekday per person per week (`floor(hash*7) === day % 7`). Same one-in-seven rate.
- A house gaining a storey keeps its beds (`EF.bl` counts it). No storey starts while people wait for beds or a home site is short of builders.
- "Short of beds" is the HUD's own test: `pop >= 8 + EF.bl()*(4+...) + overflow`.
- While short: newcomers join the builders when a home site needs hands (after food and timber needs); quarriers are not hired while dressed stone is 2,400 or more.
- While short, at dawn: one spare quarrier (stone rich), cutter (beams rich) or porter (more than half the builders) becomes a builder; a builder on a tower or other civic site is told to move to an understaffed home and switches at his next safe moment (nothing in hand). Each civic site keeps one builder.
- While short: builders pick homes first, new random sites are homes, porters favour homes. Porters always favour sites with builders (weight 0.2 for an empty site).
- Any time: when no dressed stone is in the yard or on any site and a crew is waiting for stone, a spare porter (or a builder when there are 4 or more) becomes a quarrier or mason.
- Hearth Fund (Forest's card, recommended option): while short and the Hearth is below the gate, adults give half of their savings above 40 dr, scaled to what is needed (1.5 times the gate), through `pay()`. Never the player's purse. Set `__TGW.CFG.subscribe=false` to turn off.
- (#170) Trades follow demand: the fallback trade for a newcomer is the shortest chain (timber, then bread, then stone; never more stone hands while 2,400+ dressed stone sits in the yard). A sawyer is hired while beams are low and sawyers are fewer than half the cutters.
- (#170) When timber is short and a crew waits for beams, a spare quarrier (stone plentiful) or porter becomes a cutter or sawyer. When 2,400+ dressed stone sits idle, one spare quarrier a dawn joins the builders.
- (#170) `ecCanFund()` also passes while 2,400+ dressed stone and 150+ beams sit in the yards (wages are paid by IOU when the Hearth is short, as before; FISCAL pause still stops it).
- (#177, Forest's card, recommended option) Founder's share: each dawn the Crown pays the player 0.04 dr per adult, and 10 dr when each home or storey is finished, scaled by the difficulty valve (Gentle 1, Standard 0.9, Hard 0.8 from econtune). Paid only while the Chest stays above 3 days of payroll, so it never triggers relief minting. Seed 20261126: purse 119 dr at day 25, 258 at day 75, 430 at day 150 (before: 86 to 161). `__TGW.CFG.share=false` turns it off.
- Every change logs a plain line ("every bed in town is taken, so ... joins the builders").
- No day-number triggers. `rnd()` call counts unchanged.

## Results (debug build, qa probe, base = same build without towngrow)

| seed | day 25 pop base / new | day 50 done base / new | day 150 pop base / new | day 150 buildings done base / new |
|---|---|---|---|---|
| 20261126 | 22 / 26 | 2 / 3 | 49 / 95 | 7 / 15 |
| 1001 | 22 / 24 | 3 / 4 | 36 / 56 | 5 / 8 |
| 2002 | 21 / 24 | 2 / 3 | 65 / 74 | 10 / 13 |
| 3003 | 22 / 27 | 2 / 3 | 35 / 68 | 5 / 12 |

The first days stay quiet (the hamlet is unchanged until people wait for beds). Builders at day 150: base 6 to 20, new 15 to 28.

## Tests

- `OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js` on the player build.
- `OORT_DEBUG=1` build: `node qa/fastsim.js --days 200 --seed 20261126` and `--seed 3003`, no page errors.
- `window.__TGW.S` counts retasks, moves, subscriptions and stone hands; `__TGW.S.log` has the last 40 lines.

Late game (same build, before the founder's share): seed 20261126 day 250 pop 109, day 300 pop 178, 34 buildings; seed 3003 day 200 pop 100, day 250 pop 186. Workers spend much of the work day on routines (meals, market, prayer); that is the next limit on build speed and is left to the routines owners.

## Not in this file

- #170's title question (Goals promise 500 and 1,000 people, popSoft caps near 300) is a design and performance choice, not touched here.
- #147 / #177: covered by the founder's share above; quests, errands, festivals and the Fence still pay as before.
