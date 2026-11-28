# pathw.js: pathing adoption (group 3), 27 Nov 2026

**Core wiring: nothing to edit.** `src/adopt/pathing.py` is run by build.py's adopt hook and does all of it (module inlined in front of `moveA`, after the wander block; 9 `rep` anchors, each matches once on the current build). Names added to the game closure: `PATHW`, `PWT`, `PW_ND`, `pwBlk`. No save section, no new rnd() draws, no day-number triggers.

## What it does (and how it differs from walkers.js)
1. **Zero overlap.** walkers.js reserves one 1 m cell per walker. The live game walks on continuous positions with a wander lane, and a cell rule cannot bound the gap there, so `PATHW.step` is a hard separation disc: a move that brings two walkers closer than 0.6 m is refused unless it increases the gap. A blocked walker slips sideways (the sidestep that keeps most progress), waits, reroutes round the blocker at 0.5 s (blocker's cell jammed in the traffic grid), the higher-id walker backs off at 2.5 s, and the goal is dropped at 6 s so nobody waits forever. A walker whose last waypoint is occupied accepts where it stands after 1.2 s (3 s when merely near). `PATHW.settle` nudges apart idle people who begin overlapped. Flat ground only: stairs, ladders and hidden (parked) people are skipped, as in the wander block.
2. **Lagrangian routes** in the pathq `astar`: cost = base x (1 + 0.3 x traffic) + mu x traffic + 0.7 x (1 - cos turn). Traffic = agent-seconds on a 2 m cell, fading 10% per second; mu is updated after every `route()` by `eta x (avg traffic - budget)`, capped 0 to 2. Wear footpaths are unchanged (the game's tread grid and paths.js already discount worn ground).
3. **Spread.** `PATHW.post` gives a seeded standing spot on a ring round a workplace. Used for masons and sawyers at their yard (new post every 2 game hours) and resting builders round their lot (the two fixed rest spots are gone).

## Already in the live game, so not duplicated
Wear footpaths (tread, walk), builders carrying real material (bTick fetch from the yards), routines, homes and sleeping indoors (routines.js), new buildings beside trodden ground (grow.js findSite), haulers as legs (porter jTick), wander lane and step-aside. Not done: shop workers 'inside' with capacity (needs enter.js shop interiors, other group).

## Tests
- `node modules/pathw.test.js`: 7 checks (open field 40 walkers, corridor, group leaving one spot, settle, dual and decay, post, determinism). Min pair 0.600 m in all.
- `OORT_HTML=<built html> node modules/pathw.soak.js 12000 label` (headless game, 12,000 sim steps, about 2 game days): old build 1353 of 2572 close-pair samples under 0.55 m, minimum 0.05 m; with pathing 0 of 1608, minimum 0.601 m.
- `node qa/check.js <built html>`: all checks passed.
## Known
Stalls: 500 s no-progress cases exist in the old build and the new one alike (a baker with a 44 point path standing at night); not caused by this group. Tuning dials: `PATHW.cfg` (R, kappa, turn, waitMax, backAt, dropAt).
