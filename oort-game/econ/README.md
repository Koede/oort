# Economy simulator

Run: `python3 run_scenarios.py --seeds 10` (about 3 minutes, writes `out/results.json`, `out/baseline.csv`, `charts/01 to 08`), then `python3 run_seasons.py` (charts 09 and 10). `python3 econ_sim.py` runs one 10-year game. Needs numpy and matplotlib. Setting names are in `DEF` at the top of `econ_sim.py`. `econ_sim_v1_backup.py` is the version before the seasons model.

## Assumptions the specs do not state (all TG)

- Population mix: 12 percent children, public jobs 17.8 percent (so payroll is 764 dr at 300 people), 7 percent merchants and stallkeepers, food crew 18 percent, the rest build and pave.
- Idle brick-chain workers are paid 50 percent by the Crown Chest (spec says "guild chest", which has no income).
- Till surplus above 800 dr returns 25 percent a day to the Crown, and a till in debt is lent to by the Crown (this is in `econ.js`, not in the spec).
- The shop till passes coin through: 10 percent market tithe, imports at share i, 25 percent margin to merchants capped at 30 dr each, the rest to local suppliers.
- Hamlet start funds: Hearth 2,600, Tower 3,200, Chest 600 (from `econ.js`). Hamlet: 12 people, 12 beds, 3 buildings.
- Great Tower is a 40,000-brick standing site from 60 people. Bazaar stage 2 is 24,000 bricks, stage 3 27,000 (summed from the catalogue).
- Seasons: the year starts at Ashtide, the game opens at Greenledge 1, months are 30 days, winter is Ashtide, Rimefall and Stillwane. Weather probabilities by season are mine. A farmer works 4.5 plots.
- Players are absent: the Steward pays tool pattern fees 20 days after a tier unlocks. The player's own purse and shopping are not modelled.
