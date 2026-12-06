# ADOPT note: econtune (issues #25 and #68 balance pass), 3 Dec 2026

Group file: `oort-game/src/adopt/econtune.py`. It sorts after `econc.py` and `economy.py` and edits lines they leave in the build. Test: `oort-game/qa/econtune.test.js`. Soak: `oort-game/qa/econ-soak.js` then `qa/econ-soak-analyze.js`. Results: `oort-game/econ/soak-2026-12-03/`.

## What changed
1. **Festival pilgrims now count.** `econc.py` read `OORT.festival.visitors` as a head count. `festivals.js` sets it as a 0.5 to 1.5 pull, so a festival added under one pilgrim. The festival bonus is now `festK x pop x visitors x crowd`, with festK 0.15. Snow multiplies it by 0.7, and it is capped at half the town. A 1.3 fair in a town of 100 brings about 20 extra pilgrims, roughly 3 to 4 times a normal day.
2. **Difficulty presets move the economy.** `QO.diff` was saved but read by nothing. Forest chose these values on 3 Dec. Gentle multiplies reading fees and pilgrims by 1 and keeps relief at 3 days of payroll. Standard uses 0.9 and 2.5 days. Hard uses 0.8 and 2 days. Every preset keeps every rescue: relief mint, Crown grant, Fund rescue, famine rescue and the overdraft.
3. **Quiet start.** No festival crowd comes while the town is under 20 people (`quietPop`), so the first hour stays slow.

The tunables live in `window.__EBAL.cfg`. You can sweep them without a rebuild with `CFG='{"festK":.2}' node qa/econ-soak.js`. Tests and soaks can set the preset with `__EBAL.setDiff(name)`, because `QO` is not on `window`.

## Soak results (300 game days from Greenledge: the end of spring, summer, autumn, winter, then spring again)
Baseline: 4 seeds, Gentle. Tuned: 3 seeds x 3 presets. Means over seeds:

| | spring relief days | summer relief days | winter relief days | festival-day pilgrims (spring) | end pop |
|---|---|---|---|---|---|
| Baseline (presets identical) | 6.3 | 12.8 | 21.5 | 18 (vs 11 on a normal day) | 117 |
| Gentle | 1.7 | 10.7 | 15 | 43 | 124 |
| Standard | 7.7 | 11 | 13.3 | 34 | 112 |
| Hard | 7.7 | 23.3 | 9.7 | 21 | 87 |

**Never lose.** On every seed and every preset there were 0 overdraft-paused days, at most 2 famine days, and no population below the 9-person hamlet. The lowest Crown Chest was -69 dr on Hard, inside the overdraft limit of about -220 dr. There were 0 page errors and coin stayed conserved.

**First hour.** Days 0 to 3: at most 2 pilgrims a day, no festivals, and relief on 1 day in one seed (the same in the baseline).

## Observed, not changed
- Summer is the thin season on every preset: few pilgrims (0.9 season factor), no festival meets its population gate, and relief runs on about 1 day in 8. It is the town's slow build-up season after the opening, and the Crown carries it. No change.
- Alms loaves rise in autumn and winter, about 2.5 a day at 80 to 110 people. That is the designed floor (L19), not a loss, and it is outside this group's scope.
