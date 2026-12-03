# ADOPT note: towngrow (issues #118, #119, #120, #170, #177, builder side of #151), 3 Dec 2026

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
- Hearth Fund (Forest's card: "Crown mints extra relief"): while short and the Hearth is below the gate, the Crown mints relief into the Hearth Fund up to 1.2 times the gate, at most 1% of all coin in town a day (at least 20 dr) times the difficulty valve, through `mint()`. No purse is touched. Logged as "Relief minted by the Crown for new homes". Set `__TGW.CFG.subscribe=false` to turn off. Seeds 20261126 and 3003: 1,860 and 2,970 dr minted this way by day 150 (about 5 to 8% of all relief).
- (#170) Trades follow demand: the fallback trade for a newcomer is the shortest chain (timber, then bread, then stone; never more stone hands while 2,400+ dressed stone sits in the yard). A sawyer is hired while beams are low and sawyers are fewer than half the cutters.
- (#170) When timber is short and a crew waits for beams, a spare quarrier (stone plentiful) or porter becomes a cutter or sawyer. When 2,400+ dressed stone sits idle, one spare quarrier a dawn joins the builders.
- (#170) `ecCanFund()` also passes while 2,400+ dressed stone and 150+ beams sit in the yards (wages are paid by IOU when the Hearth is short, as before; FISCAL pause still stops it).
- (#177, Forest's card, recommended option) Founder's share: each dawn the Crown pays the player 0.04 dr per adult, and 10 dr when each home or storey is finished, scaled by the difficulty valve (Gentle 1, Standard 0.9, Hard 0.8 from econtune). Paid only while the Chest stays above 3 days of payroll, so it never triggers relief minting. Seed 20261126: purse 119 dr at day 25, 258 at day 75, 430 at day 150 (before: 86 to 161). `__TGW.CFG.share=false` turns it off.
- Every change logs a plain line ("every bed in town is taken, so ... joins the builders").
- No day-number triggers. `rnd()` call counts unchanged.

## Population cap by PC speed (#170, Forest's card "Cap by PC speed")

Reps on the inlined `perfguard.js` (towngrow runs after it):

- `PG.capMax` 3.7 and `PG.capBest` 1 added. When frames stay smooth (load under 0.7 for 30 s) **and** the town presses the cap (people at 85% of `popSoft*capK` or more), `capK` grows 4% (was capped at 1). So the soft cap of 300 can rise to about 1,100 people, the hard cap and the building caps rise with it. The existing shrink under sustained overload is unchanged.
- `capK` and `capBest` are saved in `localStorage 'oort.pg'`, so each machine keeps what it has learned.
- Goals: "A thousand people" becomes the soft cap at the best cap this machine reached (rounded to 50, at least 300, at most 1,000); "Five hundred" sits a third of the way from 250 to it (rounded to 10, at most 500). Titles and story lines use the number in words ("Three hundred and fifty people walk Oort..."); the original text returns at 500 and 1,000. Goals never move down and a reached goal stays reached.
- Test (debug build, faked load): small town + smooth frames: cap stays 1. Town at the cap: 1.04 per window, reaches 3.7; goals read "Five hundred" / "A thousand people". Overload afterwards: cap shrinks to 2.88, goals stay.
- Headless (swiftshader) runs shrink the cap to 0.78 by day 150, as before.
- For the performance owners: the cap only grows while the measured load stays low, so any new per-person cost slows it by itself. `OORT_PG.set('capMax',1)` restores the old ceiling.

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
- `window.__TGW.S` counts retasks, moves, Crown relief top-ups (`subs`, `subDr`) and stone hands; `__TGW.gT` holds the current goal numbers; `__TGW.S.log` has the last 40 lines.

Late game (same build, before the founder's share): seed 20261126 day 250 pop 109, day 300 pop 178, 34 buildings; seed 3003 day 200 pop 100, day 250 pop 186. Workers spend much of the work day on routines (meals, market, prayer); that is the next limit on build speed and is left to the routines owners.

## Not in this file

- #147 / #177: covered by the founder's share above; quests, errands, festivals and the Fence still pay as before.
