# ADOPT: connectors, the Hanging Streets batch 4 (`modules/uwconn.js` + `src/adopt/uwconn.py`)

3 Dec 2026, thread "Add stairs, ladders and hoists to upper walks". Design: "The Hanging Streets: Oort's vertical city" (Claude Doc 4s6wjqp8idUB1isdcjTZwU), "Stair and ladder nodes": *a cluster of linked balconies with no way down gets a connector, chosen by traffic: ladder (cheap, slow), outside timber stair (normal), spiral stair tower (900 dr), or a hoist basket where a cliff face is close. The first connector appears beside the busiest lower path.*

Files: `modules/uwconn.js` (pure module `UWC`, no THREE, no DOM, no `Math.random`), `src/adopt/uwconn.py` (glue, one IIFE), `modules/uwconn.test.js` (node, 41 checks against the real `upperwalk.js`), `qa/uwconn-reach.js` (in game, 14 checks), `qa/uwconn-orbit.js` (visual review). Nothing in `build.py`, `base.html` or other `src/` files. Nothing in `balcony.*` or `upperwalk.*`.

## Adopting
The file sorts after `balcony.py` and `upperwalk.py` and needs UPW (the layered path grid, batch 2). **If the build has no UPW the whole block is skipped**, so it is safe to adopt in any order. Then `OORT_ADOPT=./adopt python3 build.py`, `node qa/check.js`, `node qa/uwconn-reach.js` on the built page. `UWC_JS` overrides the module path (default `/mnt/project-files/oort-game/modules/uwconn.js`).

Dormant until a cluster exists: with no deck, `snapshot()` returns nothing and no record is made.

## What it does
- **Clusters.** `UWC.snapshot(UPW)` finds the connected pieces of the Overwalk (deck edges on one layer), counts the houses (deck owners), the walkway length and whether a gallery or bridge joins them, and which pieces already have a way down (a connector chain to the Floor).
- **Need (pathing demand).** `demand = 0.9*(houses-1) + length/12 + 0.6*(gallery or bridge) + extra`. A lone balcony needs nothing (its household has the upstairs door). A cluster with no way down asks for its first connector at demand about 0.8; a served cluster asks for another when demand exceeds capacity (ladder 1, stair 2.5, hoist 3, spiral tower 5) by 0.9; a cluster served only by ladders asks for a stair at demand 1.5. All thresholds carry a per-cluster seeded jitter of 15 percent, so another seed grows other connectors.
- **Kind by traffic and wealth.** Spiral tower (900 dr) at demand 5 once a stair stands and the town is rich (the Hearth holds 6 times the cost, or someone holds 2 times); hoist basket (260 dr) at demand 2.2 where a cliff rises 3.5 m within 8 m and the town is rich; timber stair (120 dr) at demand 1.4 or beside a busy lane; ladder (40 dr) otherwise. A tier-2 deck gets a ladder from the first gallery below (`footLevel` 1), the Overwalk's own second step.
- **Sites.** Candidates round the cluster's deck nodes (seeded order, 12 stair directions, both sides). Rules: no solid cell, building collider or water in the footprint; the stair run never lies along the deck back over it and never cuts into the slope (terrain at most 0.3 m above the tread line); rise limits (ladder 2.2 to 5.4, stair 2.2 to 4.8, tower 2.6 to 4.8 on level ground, hoist 3 to 12); 3.2 m from any other connector. **Score: lane traffic in a 2.5 m ring round the foot (wear `tread`, 55 = busy) minus traffic on the run itself**, so the first connector stands beside the busiest lower path and not on it.
- **Building (no day numbers).** Each connector is built in stages like the balconies: ladder rails then rungs; stair stringers, treads, rails and lantern; hoist frame then basket and ropes; tower footing, shaft (newel and pillars), stair with rail and roof. A light scaffold stands while it is built, pieces appear tread by tread with the stage progress, work advances in work hours only. Cost is paid at the start of each stage through econ `pay()` (the cluster's richest household if it can, else the Hearth, to the sawpit till, the mason's yard for the tower); with no payer the stage waits (`hold`) and nothing is minted. At most 2 sites at once, shared with Batch 3 (see below). Nothing before 18 people.
- **Registration.** A finished connector is registered once with `UPW.connector({id:'uwc:<id>', kind, pts, level, footLevel})` after its deck node exists. Walkers then route through it by cost: stairs 0.7, ladders 0.4 for walkers, porters 0.6 on stairs and never ladders, builders full speed. A stair or tower finished beside a ladder of the same cluster takes the ladder down (`UPW.remove`, mesh dropped). The spiral tower registers as a stair (its path is a helix).
- **Player.** Stairs and the helix are in `ground()` (UPW), so you walk them. Ladders use batch 2's E prompt. A hoist offers "Ride the basket up to the gallery" at the foot and "Ride the basket down to the street" at the top (E, the beat-tap key), riding at 1.6 m/s like a ladder, and the car follows you.
- **Look (visual bible palette).** Timber stair with iron-bound newels, comet-blue / ochre / rust / sage caps per connector, slatted rail and a lantern at the top; ladder with iron brackets into the deck beam; stone footing, newel column and six pillars for the tower, timber helix with an outer rail, a slate or timber roof, a door arch; hoist A-frame with stone footings, beam, windlass, rope, open basket and stone counterweight. Age tint as the balconies: 6 to 10 percent fresher than the neighbouring house at first (`shift`), weathering over 30 game days.
- **Hoist car.** The car rests at the foot and, when nobody uses it, goes up and down on its own now and then (someone is hauling goods); it follows any walker or the player in it. The counterweight moves opposite, ropes are scaled each frame.
- Save section `uwconn` (order 69): every record, with its path. Load re-registers the finished ones.

## Contract for other batches
- `window.__UWC.list`: records `{id, kind ladder|stair|hoist|spiral|gone, state, prog, paid, hold, level, footLevel, x, z, foot[x,z,y], top[x,z,y], pts, comp (cluster key = lowest deck id), owners (house keys), bornT, shift, look, why}`. `UWC.isDone(r)`.
- **Batch 3 (links and galleries):** register decks and links only through `UPW.deck / UPW.balcony / UPW.link`; connectors follow by themselves at dawn. Two optional hooks, both read at dawn: `window.__HS_BUSY = () => n` (how many builders your link sites hold; the connector budget is `2 - n`), and `window.__HS_DEMAND = {deckId: value}` (extra demand you want for a deck, for example a link score for a bridge that needs a way down). A gallery run or bridge in a cluster already raises demand by 0.6 plus its length.
- A cluster key is the lowest deck id in it, so keep deck ids stable.
- `UPW.close(deckId,true)` (decay rope) removes the deck from the graph; the connectors stay registered and a cluster reappears when the deck reopens.

## Test street and QA
`__UWC.demo()` builds a test street (three balconies, a gallery, a bridge, a tier-2 deck, drawn as plain planks) on the nearest open patch of Floor; `__UWC.make('stair'|'ladder'|'spiral'|'hoist'|'tier', {pick, state, prog})` makes a connector there (hoist and tower ignore the cliff and wealth rules for the test); `__UWC.finishNow()`, `__UWC.dawnPlan({pop})`, `__UWC.view(x,z,y,tx,tz,ty)`.
- `node modules/uwconn.test.js` (41 checks: clusters, demand, quiet town, seeded variation, foot beside the busy lane, every stair rises evenly, money exactly once and held when poor, registration gives a way down, tier ladder, hoist needs a cliff and wealth, spiral geometry).
- `SEED=20261126 OORT_HTML=<build> node qa/uwconn-reach.js` (14 checks: dormant, all five connectors register, every cluster reaches the Floor, a walker, a porter and a builder reach every node of the street by walking, the helix has no jump, porters never take a ladder, player ground on every tread, E climbs a ladder, E rides the hoist, a stair builds and pays exactly 120 dr, dawn planning, the save section).
- `SEED=20261126 TAG=v1 OORT_HTML=<build> node qa/uwconn-orbit.js`: Floor ring, five connectors at four distances each, build stages, walkers, riders, views from the deck, dusk. Frames in `qa/shots/uwconn-<TAG>/`.

## Tuning
All in `UWC.CFG`: `minPop`, `maxSites`, `first`, `more`, `upgrade`, `space`, `trafficScale`, `slope`, kinds (capacity, cost per stage, days per stage), rise limits, `spiralDemand`, `hoistDemand`, `weatherDays`, `shift`.

## Not done here
- Real builders do not walk to the site; like the balconies, the build is shown as pieces and a scaffold. Hooking a builder agent to a connector site belongs with Batch 3's builder budget.
- A walker in a hoist uses batch 2's climb pose (the ladder pose), not a standing pose. The upperwalk moveA branch is not changed here.
- Level-2 connectors are ladders only (from the gallery below); a tower that serves both levels is a later extension (the `pts` already support a longer helix).
- No crowd spacing on stairs (batch 2 gap, still open); porters on a hoist carry nothing special yet.
- The game has no builder or porter loads for goods going up in the basket; the idle car cycle is cosmetic.

## Batch 7 (3 Dec): connectors to every level

A cluster on level 2 to 5 without a way down gets a ladder from a reachable deck one level below (`siteTier`, any level now, `footLevel` = level-1). Where no lower deck sits close enough, a hoist on a cliff face (rise up to 19 m) or, with demand of `spiralDemand` and a rich town, a tall spiral tower straight from the Floor (`spiral.maxTall` 19 m; the helix turns once per `spiral.perTurn` 2.9 m of rise so the treads stay walkable). Level 1 is unchanged.

### Batch 7 QA result (3 Dec)

Tier ladders can now rise through a hatch when two decks stack straight above each other (towers), as well as beside the deck. `far()` lets a stacked tier ladder stand close to the ladder below it. In the v3 QA cluster every level is reachable from the Floor: level 1 34 of 46 nodes (the rest are lone decks with no demand yet), level 2 31 of 34, level 3 24 of 24. Connectors: ladder 0>1 x5, 1>2 x5, 2>3 x3, stair 0>1 x2. Whole scene about 1,000 draw calls, no page errors.
