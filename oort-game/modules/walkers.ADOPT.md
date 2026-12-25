# walkers.js: footpaths, growing town, Lagrangian routes, households (ADOPT notes)

27 Nov 2026. Forest: paths should form under walkers as they walk, buildings appear mid-play and walkers re-route around them, walkers find routes with a small Lagrangian (length plus crowding), and some walkers are haulers and some shop workers with houses and routines. Nobody overlaps.

**Model (1 m cells, pure module, `node walkers.test.js`)**
- **Zero overlap by construction.** A cell holds one walker. A walker reserves the cell it steps into, and both corners for a diagonal step, before it moves. Two walkers can never hold neighbouring cells, so the closest any two get is about 0.6 m (cell centres 1 m apart, drift 0.2 m each). That is above the 0.55 m personal-space radius. Tests: four random towns (40 walkers, 2 days each) and 30 walkers leaving one spot. Closest approach 0.60 m, no overlap sample.
- **Footpaths form under feet.** Each step adds wear to the cell (`wear`). The route cost discount grows with wear (`footDisc` 0.5 at `footWear` 40), so worn cells win the next route. Level thresholds match paths.js (6, 40, 140).
- **Lagrangian route.** Cost = sum of step length x (1 + kappa x traffic) x wear discount + mu x traffic, with a queueing cost for cells another walker holds. `mu` is the Lagrange multiplier on a traffic budget: after each route, `mu <- clamp(mu + eta x (avgTraffic - budget), 0, muMax)`. Traffic is short-term crowding (decays in seconds); wear is the long-term footpath.
- **Buildings appear mid-play.** `grow()` places a 2x2 building on a free, worn spot (builders build where people walk). A building never goes under a walker, never covers a door, and needs its own door free. Routes that cross it are dropped and recomputed, so a footpath forming there shifts.
- **Households and routine.** Every walker has a home, a role and a shop. Haulers cycle depot and shops over 8 slots a day. Workers are at the shop by day and at home at night. Goals are standing spots (the 3-row strip in front of each building), so many people can use one building.

**The three recommendations in wander.ADOPT.md, and what they mean for this model**
1. **Remove the dead `a.o` offset in `route()` (base.html:123).** Done in walkers.js (no offset in `route`). For the game, the core thread applies this to base.html: `function route(a,tx,tz){return astar(a.x,a.z,tx,tz)}`. `a.o` is never set anywhere, and the offset shifted the goal diagonally into walls.
2. **String-pull the grid paths (`WANDER.smooth`).** Walkers here move cell to cell, because the reservation needs whole cells. Corners are not cut: diagonal steps are allowed (they cost sqrt2) and they reserve both corners, which removes most of the 4-connected zigzag. String-pulling stays in wander.js for continuous walking. Do not use it on walkers.js routes, because a cut corner can take a walker into a neighbour's cell.
3. **Pop intermediate waypoints by radius, not exact hit.** In walkers.js a walker advances from one cell centre to the next with a continuous position (lerp plus drift), so there is no hop on arrival and nothing to snap. The radius rule stays in wander.js (`reached`) for the continuous case.

**What is not done (say so if asked)**
- Footpath formation is slow with the paths.js thresholds: after three game days of this town, about 10 cells reached footpath level and about 600 are trodden. Lower the thresholds for the demo, or let walkers prefer a few fixed routes.
- Deadlock in one-cell corridors is handled by a reroute after 0.5 s of blocking. The tests show no mutual two-cycles at the snapshot checked; a long soak test on many seeds is still to do.
- The town is 40 x 28 cells. The game's city is larger; the module takes `W`, `H` as options.
- Houses are 2x2 with a door cell; the game's real building footprints and doors come from the layout code and need mapping to these cells.

**Demo:** the simulation page is published at https://claude.ai/artifact/PmmvofddP5qfkf3aPauBP7 (version 4). It inlines walkers.js and shows footpaths, growth, routines, the Lagrange multiplier and the closest pair.

## Steep ground: slide-down and switchbacks (22 Dec 2026, Forest)
Nobody climbs straight up the mountain any more. Ground steeper than a threshold throws you back down the fall line, so routes have to zig-zag across the slope.
- **walkers.js (grid sim).** `new Town(seed,{height})` takes a height field (metres per cell; none = flat, nothing changes). The grade of a step is rise over length (a diagonal is sqrt2 long). An uphill step above `slipG0` (0.25) slips with a chance that reaches `slipMax` at `slipG1` (0.40); the walker is thrown back down the steepest free neighbour at `slideSpeed` and re-plans. Route cost includes the expected slip (`cost/(1-p) + p*slipCost`), so the Lagrangian routes choose diagonal zig-zags, and worn switchbacks form. Buildings need ground gentler than `buildGrade`. `opts.slide:false` is the 'before' run.
- **The game (base.html).** `SLD` (g0 0.7, g1 1.15): `traction()` fades uphill speed to zero between g0 and g1, `slideV()` pushes anyone standing on ground steeper than g1 down the fall line. Used in `player()`, in the agent step (build.py/pathing.py patches) and as an uphill cost in `pathq.js` astar (`SLDup`), so NPC routes prefer gentle diagonals. `SLD.on=false` switches it off. The grand stair (grade up to 0.96) stays climbable at reduced speed; narrow stair cuts and the 7 m risers are not.
- **Not tuned by eye.** `qa/slope/game-slide.js` walks the real player up grades 0.4, 0.9 and 1.4 (see the PR); it has not been playtested for feel. Quest or hoist routes that rely on a steep stair cut may need `SLD.g1` raised.
- **Look at it.** `node qa/slope/run.js out.json 1|0` + `python3 qa/slope/plot.py before.json after.json out.png` for the plots, `node qa/slope/build-viewer.js` for the side-by-side live page (the sim in a browser).
