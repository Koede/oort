# Economy Simulation and Balance Report (v1.0, 26 Nov 2026)

Simulator: `oort-game/econ/econ_sim.py` (model), `run_scenarios.py` and `run_seasons.py` (scenario runners). Ten game years run in under a second, so each scenario below is the median of 10 random seeds (8 for seasons). Coin is conserved and checked every simulated day (largest error 0.000002 dr). Charts are in `oort-game/econ/charts/`. Every number is a tuning guess (TG). The model is a daily aggregate of Sim Core Spec v1.2 (6, 7.5, 10A), the blacksmith page, the artificer page, the bazaar page and the seasons spec (living-world 11A). It does not simulate individual people, paths or the 3D world.

## 1. What I did and how far to trust it

The simulator plays the game from a hamlet of 12 people (the start the brief asked for) forward, with wages by Station, tithes and rent, bread and brick prices, the Crown Chest, Hearth Fund and Tower Fund, funded site admission, tool tiers, the artificer, the bazaar projects and the four coin valves.

Check against the spec's own worked budget (10A.14, 300 people, steady):

| Line (dr per day) | Spec | Simulator |
| --- | --- | --- |
| Public payroll | 764 | 754 |
| Tithes | 180 | 208 |
| Rent | 405 | 343 |
| Reading fees to the Crown (70 percent) | 630 | 630 |
| Crown income, all lines | about 1,335 | about 1,760 |
| Share of full building capacity that is funded | about one third | about 80 percent |

The extra Crown income is almost all the till-surplus rule that the live code has (a till above 800 dr returns 25 percent a day to the Crown, about 470 dr a day at 300 people). The spec does not list that line. So the simulator is slightly more generous than the spec's coarse check. Treat the early-game timings as optimistic.

Things I had to assume because the specs are silent are listed in `README.md` (idle crews are paid 50 percent by the Crown, the shop till passes coin through, farms need 4.5 plots per farmer, and others).

## 2. Findings, ranked

1. **The food model in the seasons spec stalls the city.** One grain plot feeds 2.7 people. A city of 300 needs about 110 plots and a city of 2,000 about 740 plots. Farms as written (3 start plots, two more plots per two hungry seasons) leave the town at 32 people after 2 years and 40 after 3, with bread short on 1,215 of 2,200 days and imports at 1.6 times base price. Imports for a city of 1,000 cost about 3,000 dr a day, more than the whole Crown income. Fix options, tested: faster farm growth alone is not enough (SE3, 742 people at year 6). Making a plot three times as productive (larger plot or two crops) gets the city to 2,000 by year 6 (SE4). Cutting the import price to 1.2 times base is the other big lever (SE7: 950 people at year 3 against 507). Also the granary at 1,200 loaf-equivalents is about 2 days of bread at 300 people, so the sim built 67 granaries. It should be about 12,000.
2. **The hamlet start is the fragile part, not the late game.** With the spec as written the hamlet has 63 people after one year, 394 after two, and the Crown mints relief on 114 days. Money is tight only in the first two years. After about 1,000 people growth is capped by the 4 newcomers a day rule, not by coin: fee income from 1.5 to 6 dr a head changes the population at year 2 from 184 to 1,108 but not at year 5.
3. **The Queen's 120 dr stipend from day 1 breaks the hamlet.** Paid from day 1 the town has 46 people after a year and the Crown mints relief on 570 days of ten years. Phase the Court in at 300 people.
4. **A fixed Tower Fund floor of 250 dr a day is larger than a hamlet's whole income** (about 36 dr a day at 12 people). I tested the scaled floor only inside the bundle D, so its own effect is not isolated. Scale it by population up to 300.
5. **Idle labour is huge from about 300 people.** The construction share of 47 percent of workers, against a cap of 8 sites, leaves about 80 percent of the brick chain idle. At the spec's 50 percent idle pay that costs about 1,900 dr a day (more than the works budget). The 12 and 16 site caps add only about 5 percent more buildings, because newcomers and beds, not sites, then limit growth. The better fix is fewer construction workers and a real craft and service sector.
6. **Gating newcomers on a funded crew vacancy (spec 5.5) stalls the city at about 510 people.** Count food, craft and service vacancies, or drop the rule.
7. **The relief valve is a hidden permanent income.** The "no minting in the baseline" claim holds only after the hamlet phase. When fees are low (1 dr a head or less) relief fires every day and the fee barely matters.
8. **Bread cover and price disagree.** Newcomers need 1.5 days of cover but the price formula is neutral at 1.0 day. Bread price therefore sits near the 0.75 floor and the wage index near its 0.9 floor for years. The wage index averaged 0.91 after year 2. Redefine cover against the 1.5 day target.
9. **Rent collects more than the Hearth Fund can spend** once the 8 site cap binds. It piled up to millions of dr in the spec case. A spill to the Crown fixes the pile but only recycles coin, and it raised coin per head, so I do not recommend it alone (see section 4).
10. **Coin per head runs above the 60 to 250 band after year 2** (median about 290) even with imports at the 60 percent cap.
11. **Tools help only in the long run.** The Steward's automatic pattern fees (840 dr for iron, 2,690 for steel) arrive at 120 to 180 people, when the Chest is small. The city without tools reaches 100 people at day 467, with tools at day 505. By year 5 tools give about 11 percent more buildings. The artificer adds about 1.5 percent: its value is feel, not economy.
12. **The bazaar projects cost the economy almost nothing** (14,400 and 16,000 dr in stages) and make no measurable difference whether the Brass Fish chest or the Crown pays (under 1 percent). Its pitch rents alone would take about 900 days to pay for stage 2.
13. **Shocks are absorbed.** A 60-day fee collapse to 20 percent adds about 39 relief days and nothing else. A 10-day famine costs 12 percent of population at year 2. No spiral appeared.
14. **The quarry till always loses money.** Wholesale at 70 percent of base is below the quarrier's labour cost (0.42 against 0.50 dr a block), so the Crown lends it money all game (about 10 dr a day). Harmless, but set wholesale to about 85 percent.
15. **The live game code does not match the spec.** Reading fee 8 dr a head (spec 3), Tower floor 60 (spec 250), pilgrims scaled by every building divided by 120 with no cap (spec: landmarks), and a spending rule of 15 percent of purse above 60 dr (spec: a share of disposable income). In the simulator these numbers drive coin per head to about 990 dr (spec target 150). The game code thread should align them before more content is priced.
16. **Newcomer coin is an unlisted fifth valve:** 20 dr each, about 40,000 dr in ten years. Small, but add it to the valve list.
17. **Labourer affordability is thin.** With the recommended tuning, labourer affordability averages 1.2 (spec target about 1.9, floor for no mood penalty 1.8), mostly because idle crews are paid less. If you want the spec's mood numbers, keep idle pay at 50 percent and fix finding 5 instead.

Seasons (rates and weather only, old bread model, SE0): the effect on growth is small (pop at year 2: 358 against 394). With the grain model the bread price swings 1.4 to 2.0 times within a year, which meets test S-W7 (at least 20 percent), but most of that swing comes from shortage and the price clamp rather than from a smooth harvest glut and hungry gap. Seasonal lamp oil demand moves the import share by under 1 point of takings, so it is a price and mood matter, not a treasury one. Dye and candle seasonality only reshuffles local trade.

## 3. Growth curves (hamlet start, spec as written, medians)

| Day | Population |
| --- | --- |
| 90 | 23 |
| 365 | 63 |
| 730 | 426 |
| 1,095 | 1,807 |

Days to reach 100 / 300 / 1,000 / 2,000 people: 505 / 700 / 903 / 1,172 (median seeds). Recommended tuning: 350 / 484 / 724 / 1,002. A game day is about 8 real minutes at normal speed, so 365 days is about 49 hours of play.

## 4. Recommended numbers

Grouped by what they fix. Scenario D in the tables is items 1 to 5 together.

| # | Change | From | To | Why |
| --- | --- | --- | --- | --- |
| 1 | Court (Queen stipend 120 dr) starts at population | 100 | 300 | Findings 3 and 4 |
| 2 | Tower Fund floor | 250 dr a day | 250 times min(1, population / 300) | Finding 4 |
| 3 | Idle crew pay | 50 percent | 25 percent | Finding 5 (cost halves) |
| 4 | Starting Crown Chest | about 600 dr | 2,000 dr | Hamlet bootstrap |
| 5 | SITES_MAX | min(8, 1 + workers / 15) | min(12, 1 + workers / 15) | Small gain, cheap |
| 6 | Construction share of workers (new rule) | 47 percent flat | taper to about 25 percent above 300 people, rest to crafts and services | Finding 5. Needs a craft sector design |
| 7 | Immigration "open job" rule | funded crew vacancy | any trade with cover under 1, or a funded vacancy | Finding 6 |
| 8 | Bread price cover | cover against 1.0 day | cover against the 1.5 day target | Finding 8 |
| 9 | Rough stone wholesale | 70 percent | 85 percent | Finding 14 |
| 10 | Granary capacity | 1,200 | 12,000 loaf-equivalents | Finding 1 |
| 11 | Farm plot yield (or plot size) | 2,160 and 1,730 loaf-equivalents | three times that (or 40 by 40 m plots) | Finding 1 |
| 12 | Farm growth rule | 2 plots per two hungry seasons | follow population: up to 120 plots a month at 250 dr each | Finding 1 |
| 13 | Grain import price | 1.6 times base | 1.2 times base | Finding 1 |
| 14 | Steward auto-pays pattern fees | after 20 days | only when the Chest holds 8 days of payroll | Finding 11 |
| 15 | Coin per head band | 60 to 250 | 60 to 350, or lower the Station 4 and 5 purse caps | Finding 10 |
| 16 | Add newcomer coin as valve 5 | not listed | list it | Finding 16 |

Tested and not recommended: hearth spill, cover 2 and import slope 1.6 together (scenario D2): population at year 2 falls from 1,029 to 855 and coin per head rises to 372.

## 5. Scenario tables

Hamlet start, medians of 10 seeds, game days (365 per year).

| Scenario | Pop 1y | Pop 2y | Pop 5y | Buildings 5y | Relief days (10y) |
| --- | --- | --- | --- | --- | --- |
| A spec as written | 63 | 394 | 2,003 | 1,156 | 114 |
| B start at the live game (76 people) | 524 | 1,702 | 2,003 | 1,530 | 35 |
| C live-code numbers | 175 | 1,338 | 2,004 | 1,422 | 0 |
| D recommended items 1 to 5 | 113 | 1,029 | 2,003 | 1,429 | 2 |
| E Queen paid from day 1 | 46 | 143 | 2,003 | 1,018 | 570 |
| F no tools, no artificer | 69 | 500 | 2,003 | 1,042 | 66 |
| G tools only | 63 | 394 | 2,003 | 1,139 | 114 |
| H no bazaar | 63 | 384 | 2,003 | 1,146 | 114 |
| J idle crews unpaid | 86 | 886 | 2,003 | 1,291 | 13 |
| K gated on funded jobs | 50 | 141 | 512 | 971 | 90 |
| L fee collapse, 60 days | 63 | 394 | 2,003 | 1,156 | 153 |
| M 10-day famine | 63 | 348 | 2,003 | 1,142 | 114 |
| N fee 1.5 / O 2.3 / P 4.7 / Q 6.0 | 57 / 62 / 85 / 100 | 184 / 219 / 925 / 1,108 | 2,003 | 881 / 1,009 / 1,322 / 1,363 | 584 / 201 / 24 / 9 |
| S fee 1.0, no pilgrims | 52 | 165 | 2,003 | 840 | 3,498 |

Seasons scenarios (hamlet start, 8 seeds).

| Scenario | Pop 1y | Pop 3y | Pop 6y | Bread-short days (of 2,200) | Import cost (dr a day) | Plots at end |
| --- | --- | --- | --- | --- | --- | --- |
| SE0 rates and weather only | 63 | 1,556 | 2,004 | 0 | 0 | 3 |
| SE1 farms as written | 24 | 40 | 443 | 1,215 | 180 | 27 |
| SE2 farms follow people, 30 plots a month | 28 | 55 | 648 | 1,206 | 373 | 255 |
| SE3 120 plots a month, 6 start plots | 32 | 59 | 742 | 1,196 | 492 | 292 |
| SE4 plots three times as productive | 44 | 419 | 2,004 | 820 | 2,222 | 263 |
| SE5 SE4 plus hamlet tuning | 48 | 507 | 2,003 | 588 | 2,884 | 263 |
| SE6 SE5 with a halved harvest in year 3 | 48 | 507 | 2,003 | 692 | 2,560 | 263 |
| SE7 SE5 with imports at 1.2 times | 64 | 950 | 2,004 | 296 | 3,051 | 263 |
| SE8 SE5 with imports at 2.0 times | 44 | 430 | 2,003 | 854 | 2,502 | 262 |

Sensitivity (population at day 730, baseline about 508, plus or minus 30 percent of each key): food share (minus 30 percent costs 475 people), reading fee per head (minus 314 or plus 327), pilgrim rate (minus 205 or plus 227), public payroll share (minus 195), reserve days, works fraction. Newcomer coin, wholesale, remittance and Tower floor each move it by under 60. See `charts/08-sensitivity.png`.

## 6. Pages that would change

Notion pages (and their Google Doc mirrors):

- Design: Simulation Core Spec. 5.5 (immigration job rule), 6.2 and 10A.5 (bread cover and wholesale), 7.5 (SITES_MAX), 10A.7 (add valve 5; relief note; hamlet funds), 10A.8 (rent spill, optional), 10A.13 (Tower floor scaling, idle pay), 10A.14 (worked budget: use the simulator's lines), 11 (tuning table: new keys), 15 (decisions).
- Design: Economy Balance Sheet v0 (already due under 10B), plus new start funds and the food chain table.
- Design: Currency and Barter (band for coin per head, newcomer coin).
- Design: Living World spec, section 11A.3 (yield, granary, farm growth, import price, hamlet start plots) and 11A.6 (cover rule).
- Design: Blacksmith and Resource Sites 1.5 (pattern fee auto-pay rule).
- Design: Artificer and Automatons 2 (works budget gate stays at 300 dr; reached about day 470 to 670).
- Design: Buildings and the Great Bazaar (stage costs 14,400 and 16,000 dr, who pays).
- Design: Player Home Customization (Hearth Debt and costs follow 10A.5 once prices change).
- Festivals page (25 dr Court tell fee, already flagged to the coordinator).
- Game code (oort-game/econ.js): fee per head, Tower floor, pilgrim scaling and spending rule, per finding 15.

## 7. Effort and build order (for the game code thread)

1. Align `econ.js` with the spec (fee 3 dr a head, floor scaled, pilgrim landmarks, spending rule). Effort S.
2. Court phase-in at 300 people, floor scaling, starting Chest 2,000 dr, idle pay 25 percent. Effort S.
3. Fix the bread cover rule and rough stone wholesale. Effort S.
4. Immigration job rule. Effort S.
5. Food model of the seasons spec with the recalibrated plots, granary and import price. Effort L, and decide this first, because it sets the whole city's size.
6. Craft and service sector for the idle construction workers. Effort M to L.
7. Re-run `run_scenarios.py` after each change. Effort S.

## 8. Live-game check: bread stockpile and housing growth (A3, 27 Nov 2026)

The audit saw 6,220 loaves on day 51 and "waiting for homes" with 44 people. I reproduced both in the built game (headless, seed 20261126: 6,432 loaves) and fixed them in `modules/econ-fix/` (see econ-fix.ADOPT.md).

| 51-day run | Loaves | Flour | People | Finished buildings |
| --- | --- | --- | --- | --- |
| Before | 6,432 | 14 | 44 | 9 |
| Bread cap fixed | 246 to 304 | about 135 | 40 to 44 | 8 to 9 |
| Bread cap and housing credit | 298 | 144 | 48 | 9 |

- Bread: `hmFull` only stopped a baker in a state ('go') bakers never have. The cap now applies at the mill door, at 6 days of bread.
- Housing: arrivals counted finished buildings only, so one 15-day civic site froze growth. Sites at least half built now count. Builders remain the limit.
- The Python simulator (`econ_sim.py`) never had this bug: its loaf stock is bounded by the mill rate, so no scenario numbers change and I did not re-run `run_scenarios.py`. What it does not model is the live game's baker loop; if the loop changes again, re-check with `qa/pipelines/run.js`.
- Money impact: minted coin at day 51 fell from 88,765 to about 87,000 (the stockpile no longer inflates the loaf till).
