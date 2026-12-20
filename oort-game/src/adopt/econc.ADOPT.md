# ADOPT note: econc (issues #20, #22, #23, #24, #25), 3 Dec 2026

Group file: `oort-game/src/adopt/econc.py` (one file, runs in build.py through the adopt loop). Test: `oort-game/qa/econc.test.js`.

## What changed
- **#25 Pilgrims are real visitors.** `payday` now asks `__ECP.count(pop)` for the day's pilgrims. Season (winter 0.6, summer 0.9, autumn 1.1), weather (snow 0.45, heavy rain 0.7, rain 0.9) and any open festival (adds up to half its visitors, capped at half the town) change the count. A seeded 10 percent wobble per day. Each pilgrim's spend and stall come from a hash of WORLD_SEED, the day and the visitor index. No `Math.random` on that path any more. The reason (snow, rain, festival, season) goes into the payday ledger line.
- **#20, #22, #23** were already in the repo before this group (adopt/economy.py, econ.js Hearth float, wire-rescue.js, the arrival gate that lets settlers in while farmers are short). This group adds nothing to them. Their tests (economy.test.js E1 to E5) still run and pass, except E4 (see below).
- **#24 is not changed here.** adopt/tolls.py already sets the playtest midpoints (beam 2.25, brick 1.15) from Forest's 27 Nov QoL decision. Spec (caravans.js BASE: cypress plank 4, cut stone 2) vs midpoint is a decision for Forest.

## Known
- E4 in economy.test.js: illness (`sickMul`) stacks under the mood floor on purpose. Mood alone floors work speed at 0.8; an ill worker on top reads about 0.77. Illness is rare and elders-only, so this is accepted (coordinator, 3 Dec). E4 now allows 0.75 to 0.85.

## Rules kept
- Coin moves only through pay() and mint(); ecSum() stays conserved (test C6).
- No day-number triggers added. Pilgrim seeds use the day number only as a key into the hash, never as a trigger.

## Update, 20 Dec 2026 (pacing and balance pass): #24 resolved toward the playtest midpoints
- Forest's 27 Nov decision stands: playtest midpoints. tolls.py already runs beam 2.25 and brick 1.15, so the trader price list in modules/caravans.js BASE now matches: cypress_plank 4 -> 2.25 and cut_stone 2 -> 1.15 (caravans.test.js: all 9800 checks pass). This keeps a trader's plank and stone prices in line with what the town pays its own sawpit and yard, so there is no arbitrage between the two.
- Left alone on purpose, as the code already sits on sensible values and a blind change cannot be checked without the licensed pack: day length (Relaxed 40 min default, zclock.py), the arrival gate (pop < 8 + buildings x 4, so growth follows building), famine thresholds (setbacks famineDays 0.5 with a 3-day streak, lean under 3 food-days, families need 3 food-days, city mood strain under 4 days). They agree with each other.
- Open for a playtest rather than a guess: econ/REPORT.md items 3 to 5 (idle crew pay 25 percent, Crown Chest start, SITES_MAX 12) are sim recommendations not yet in the game; Court size (300 in design vs about 48 in code) is Forest's decision.
