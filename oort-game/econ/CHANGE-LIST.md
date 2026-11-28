# Economy tuning change list (v1.0, 26 Nov 2026)

Source: `oort-game/econ/REPORT.md`. Applies items 1 to 5 of the recommended numbers plus the seasons fix, as asked by Forest via the coordinator. All numbers stay tuning guesses (TG). Plain words, no em dashes.

## A. Numbers to apply in the design pages

| Id | Where | Old | New |
| --- | --- | --- | --- |
| N1 | Sim Core 10A.4 (Queen stipend 120 dr), 10A.3 (Court Station), 10A.14 (public payroll line) | Court and Queen stipend paid from the start of the game or at 100 people | The Court arrives at 300 people. Queen stipend 120 dr a day and Court officer wages start then. Before that the town has no Court payroll |
| N2 | Sim Core 10A.13 floor ("Tower Fund keeps a minimum works budget of 250 dr a day") and section 11 tuning table | 250 dr a day flat | 250 dr a day times min(1, population divided by 300). Never more than the Chest holds after payroll |
| N3 | Sim Core 10A.13 ("Idle crews on an unfunded site are paid 50 percent by their guild chest"); Artificer 8.3 point 5 (same rule); any other page quoting it | 50 percent | 25 percent. Note: the guild chests have no income line, so in the simulator the Crown Chest pays it |
| N4 | Sim Core 10A.2 purses or 10A.7 (add a "Starting funds" line); Economy Balance Sheet | Crown Chest start not stated in the spec (live code: 8 days of payroll, about 600 dr) | Crown Chest starts at 2,000 dr. Hearth Fund 2,600 and Tower Fund 3,200 as in the live code |
| N5 | Sim Core 7.5 (SITES_MAX = min(8, 1 + floor(workers / 15))), section 11 tuning table, section 12 table ("8 cap"), section 0 summary ("up to 8 active sites") | cap 8 | cap 12. Add a note: the performance budget in 10.8 was sized for 8 sites, recheck before shipping |
| N6 | Living World 11A.3 crop table | Gold Wheat 2,160, Barley 1,730 loaf-equivalents a plot | 6,480 and 5,190 (three times). Show as "plot yield x3 (larger plot or two crops)". Blue Woad and Flax unchanged |
| N7 | Living World 11A.3 text: "East Meadow ... feeds about 30 people", test S-W2 ("East Meadow only and 30 people") | 30 people | about 90 people (10 plots at the new yield) |
| N8 | Living World 11A.3 Granary | capacity 1,200 loaf-equivalents | 12,000 loaf-equivalents |
| N9 | Living World 11A.3 Imports | 1.6 times base price | 1.2 times base price |
| N10 | Festivals page and festivals.json, Sim Core 10A.7 | Court tell fee 40 dr | 25 dr (Notion 10A.7 and its Google Doc already changed) |
| N11 | Blacksmith 1.5 (pattern fee), only if the page says the Steward pays it after 20 days | Steward pays after 20 days unlocked | Steward pays only when the Crown Chest holds 8 days of payroll (report recommendation 14; the number is 8 days of payroll) |

Pages that need no number change from this list: Buildings and the Great Bazaar (no stipend, idle pay or site cap numbers) unless a search finds "8 sites", "idle crews" or "Queen". If none, leave it alone and say so.

Add to Economy Balance Sheet v0 a short section "Tuning v1.0 (economy simulator)" that lists N1 to N5 and N6 to N9 in one table and links the report page "Design: Economy Simulation and Balance Report" (https://app.notion.com/p/424cdca3772a8118aa11ec2cf2bd334c).

Open, not applied (still for Forest or the owning threads): the farm growth rule (report item 12), bread price cover (item 8), immigration open-job rule (item 7), craft and service sector (item 6), rough stone wholesale 85 percent (item 9), coin per head band (item 15), newcomer coin as valve 5 (item 16).

## B. Change list for the game code thread (`oort-game/econ.js`)

Aligns the live code with the spec and the tuned numbers. Effort S unless noted.

1. Reading fee: `fee=Math.round(8*pop*flowF()*DR)` becomes `3*pop`. The spec is 3 dr a head (FEE_BASE 900 at 300 people). The 8 is 2.7 times the spec.
2. Tower floor: `Math.max(wb*.4,60*DR)` becomes `Math.max(wb*.4, 250*Math.min(1,pop/300)*DR)`, and never pay more than the Chest holds after payroll.
3. Pilgrims: `*(1+built/120)` has no cap and counts every building (spec: finished landmarks). Use `1+Math.min(30,.08*built)/40`.
4. Spending rule: `s=Math.max(0,(v-60*DR))*p*.15` becomes a share of disposable income (wages minus tithe, rent and bread), `p*disposable`, plus 5 percent a day of the excess over the Station purse cap.
5. Start funds: `EC.chest.v=Math.round(ecPayroll()*8*DR)` becomes `2000*DR` (Hearth 2,600 and Tower 3,200 stay).
6. Court: do not pay `BAND.queen` or the court officers until `agents.length>=300`. Include them in `ecPayroll()` only from then.
7. Idle crews: add a payday line that pays workers who had no funded site work 25 percent of their band from the Chest.
8. SITES_MAX 12: replace `ecMaxLots` (3, 5, 6, 7 by Hearth Fund) with `min(12,1+floor(workers/15))`, keeping `ecCanFund`.
9. Court tell fee 25 dr wherever the code pays the Vivid reading told to the Court (TE054).
10. Seasons (effort L, after the food design is settled): grain stock, granary 12,000, plot yield x3, imports at 1.2 times base, as in Living World 11A.3.
11. Check the "Crown covers the fund" lines (`pay(EC.chest,F,-F.v)`): the spec lends only to the food and stone tills, not to the Hearth and Tower Funds.
12. After the changes run `python3 oort-game/econ/run_scenarios.py` against the numbers in `econ/econ_sim.py` `DEF` and compare coin per head (target 60 to 250, spec band).
