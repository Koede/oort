# wander.js: organic wandering and personal space (ADOPT notes)

27 Nov 2026. Forest: walkers should wander a little, Brownian-style, on top of their route, never stack on one line, and step out of each other's way.

**What it does (pure module, no change to routes or decisions)**
- **No Brownian drift (removed 27 Nov, Forest: "no more brownian motion").** Walkers keep to their routes. The only fixed offset is the lane below.
- **Lane.** Each person keeps a fixed side-step (up to 0.45 m) from their id hash, so a group on one route fans out from the first step. Hashed, not random.
- **Personal space.** Walkers closer than `space` 0.55 m are in each other's way. The one that is behind (less progress along the route), or slower at equal progress, or the seeded tie-loser, steps sideways away from the other (cap `yieldMax` 1.0 m, starts reacting at 2x the radius), eases its pace to `yieldSlow` 0.8, and returns to its route once nobody is within 1.5x the radius. Only the yielder moves.
- **Where it steps aside.** Tight ground (stairs, doorways, bridges, steep cells) gets no drift and no yield. Crowds (3 or more neighbours within 1.2 m) get a smaller drift.
- **Exact arrivals.** The offset fades over the last 2 m of the route, so benches, doors and stops are hit exactly. Intermediate waypoints count as reached inside 0.6 m (`WANDER.reached`), because a drifting walker would never hit a 1 m grid point exactly.
- **Walls.** The steering point and the walk to it are checked against walkability (sampled every 0.4 m). If blocked, the offset shrinks (100%, 50%, 0%) and the exact waypoint is used.
- **String pulling.** `WANDER.smooth(path, ok)` drops the zig-zag corners of the 1 m grid path where a straight walkable line exists. Points with a height (stairs) and the final point are kept.

**Measured (node, wander.test.js, corridor sim):**
| case | close pairs (< 0.55 m), no rule | with personal space |
|---|---|---|
| 4 walkers, 1.2 m apart | 23.0% | 5.5% |
| 8 walkers, 1.5 m apart | 6.1% | 0.8% |
| 8 walkers, 0.7 m apart | 15.5% | 4.9% |
| 8 walkers from one spot | 33.2% | 14.0% |

Honest gap: Forest's target was no pair closer than the personal-space radius. With this rule alone, zero is reached on sparse groups (8 walkers at 1.5 m spacing: about 1%) but not on dense bunches or a group leaving one spot. Closing that needs a route-level step: reserve a lane per walker at route start, or let the front walker also yield. That is the next thing to try if Forest wants zero.

**Tests:** `node wander.test.js` (prints "wander: all tests passed"). `wander.sim.js` is the multi-agent helper it uses.

## Adopt (core build thread only)

Only the core thread edits build.py and src/. Inline wander.js as a classic script before `function moveA` (it is a `const WANDER` IIFE; check the name is free: it is, as of 27 Nov). Then, in moveA (base.html), for flat segments only (`w.length<=2`):

```js
// per walker, created with the walker: a.wd = WANDER.init(WORLD_SEED, a.id)  (stable id; never the array index)
// once per sim step, before moving: WANDER.step(a.wd, dt, far(a))  // far: perfguard says this person is far from the camera
// before the move, for flat segments:
const rest=(a.path.length-1);             // grid path: about 1 m per waypoint, so this is metres to the end
const aimP=WANDER.aim(a.wd,a,w,{near:a.nearN||0,tight:!!a.tight,rest},walkOK);
// arrival: use the REAL waypoint (w), not aimP
const s=a.sp*a.wd.slow*dt;  // slow only exists after WANDER.avoid runs; use 1 until then
```

`walkOK(x,z)` = `!blocked(x,z)` (the same test astar uses). `a.nearN` and the personal-space list come from the crowd grid already in the game (within 2 x space = 1.1 m). Call `WANDER.avoid(a.wd,a,dirX,dirZ,others,dt,walkOK)` once per step before `aim`, with `others` = {x,z,prog,sp,id} for walkers within 1.1 m. Track `prog` per walker (metres walked along the current route).

## Other pathing recommendations (not in wander.js)

1. **Remove the dead offset in `route()`.** base.html:123 `route()` shifts every point, including the goal, by `(a.o||0)*.22` on both axes. Nothing ever sets `a.o`, so it is dead, but if it were used it would push goals diagonally into walls. Replace with `return WANDER.smooth(astar(a.x,a.z,tx,tz), walkOK)`, which is string pulling, and keep the final point.
2. **String pull every route.** The 1 m grid path turns 45 or 90 degrees every metre, which is the main source of the robotic look. `smooth` removes most corners on open ground; check the path cost against pathq.js budgets (smooth is linear in path length).
3. **Pop intermediate waypoints by radius, not by exact hit.** `moveA` snaps to `w` when `l<=s`. Use `WANDER.reached` for intermediate points (0.6 m) and snap only on the last one. The current snap is a visible hop on corners.
4. **Use simulation dt for the drift**, not wall-clock, so the same seed plays the same on any machine.
5. **Speed variety per person.** Each walker's speed is a seeded 0.9 to 1.1 of its class speed. Same-speed groups keep in step and bunch; variety spreads them over a walk.
