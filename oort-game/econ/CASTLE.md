# Castle run (castle.md in the economy simulator)

Method: castle.md modelled as seven stages (C1 to C7, 80,000 bricks-equivalent TG), gated by population (360 to 700), drawing castle_share of the 10-day Crown surplus, labour capped at 25 percent of builders, plus a roster payroll (770 dr a day at full size TG, capped at 55 percent of Crown inflow). 5 seeds, 1,500 days, coin conserved (error under 3e-7).

| Case | Pop at 730 | Pop at 1100 | Built | Castle start | Castle done | Days | Relief days | Chest min in window |
|---|---|---|---|---|---|---|---|---|
| Spec, no castle | 410 | 1810 | 856 | - | - | - | 97 | - |
| Spec, castle .35 | 408 | 1796 | 871 | 721 | 818 | 97 | 97 | 10,649 |
| Tuned D, no castle | 1052 | 2003 | 1100 | - | - | - | 2 | - |
| Tuned D, castle .20 | 1050 | 2003 | 1118 | 510 | 642 | 132 | 2 | 12,305 |
| Tuned D, castle .35 | 1047 | 2003 | 1116 | 510 | 632 | 122 | 2 | 12,161 |
| Tuned D, castle .50 | 1045 | 2003 | 1116 | 510 | 631 | 121 | 2 | 11,858 |
| Tuned D, gate +100 | 1052 | 2003 | 1118 | 544 | 653 | 109 | 2 | 13,392 |

Verdict: it does not stall growth and does not starve other builds. Population moves under 1 percent, relief days are unchanged, and the Chest never drops below about 10,000 dr while the castle is open. Castle starts at about pop 450 (day 510 tuned), finishes in 100 to 130 days.

Tuning: keep castle_share .20 to .35 (.50 changes nothing, labour is the limit); keep the 25 percent builder cap; gate C1 at pop 360 and C2 at 450 are fine, +100 only delays the finish by about 20 days and keeps a bigger Chest; roster pay cap 55 percent is not binding.

Caveat: the simulator's Crown income runs about 30 percent above the spec at 300 people (calibration in REPORT.md), so test the castle against a leaner Chest in the live build before locking the 130-day figure. Code: econ_sim.py (castle_on), run_castle.py, out/castle-results.json.
