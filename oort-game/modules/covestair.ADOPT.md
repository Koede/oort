# covestair: adoption note (Add river access and fix stairs thread, 26 Nov 2026)

Files: modules/covestair.js (game code, names cs*) and modules/covestair.py (build hook). No other file is touched.

## What it does
1. REMOVES the staircase to nowhere: the old "cliff stair" at the Diviners' Gate (base.html loop `for(let x=66;x<76;x++)`, ten limestone slabs, brass rail, slate piers) dropped 1.3 m along the cliff face and ended in air (shots/covestair/ before: shots/ugly or t_g2). Its walk surface line in ground() is removed too. The Gate arch, banner and the three balconies stay.
2. ADDS the Cove Stair (terrain spec v1.2 section 6.4, Forest chose it on the decision card 26 Nov): 36 steps, 11 m, from the Promenade at x 0 (top landing z -1.4..3.8) down three flights (A west, B back east, C south) to a cove landing at y -11, z 17..21, which meets the Quay pad (fishing.js, z 12..22). Brass rails, lantern posts, slate piers to the sea. Walkable by the player rules through csGround (stepped surface, 0.31 m rises).

## Wire (3 reps, all in covestair.py; exec it just before the final write, after the Quiet House hooks)
- drops the stub (two reps), inlines covestair.js before OORT.init and calls csInit() after it, chains csGround into ground() after qhGround.
- Needs box, put, halo, G, HN, BRASS, AMBER, SLATE in scope (all are).

## Test
qa/covestair-walk.js (Playwright, real W key, steering by yaw): promenade to landing and back, 16 waypoints, all reached, y -0 to -11.0. Screenshots oort-game/shots/covestair/.

## Not done
- NPCs do not use the stair (astar ignores ground() on z>0). Fishermen stand on the pad as before.
- The surface river is already reachable on foot (banks under 2 m per 4 m). The pond/river-bed thread owns its meshes; no change here.
- No hoist yet (Cliff Hoist at x +10 in the spec).
