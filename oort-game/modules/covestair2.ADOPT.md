# covestair2: adoption note (Redo the docks, stairs and their walls, 27 Nov 2026)

Forest: "redo the docks and the stairs and the wall leading to each". Style card: **all timber trestle** (Forest chose it). Private build only (core thread adopts).

Files: `modules/covestair2.js` (game code, names cv*, gs*, WGS) and `modules/covestair2.py` (build hook). Tests: `node modules/covestair2.test.js` (13 checks, no browser) and `qa/covestair2-walk.js` (Playwright, real W key; both stairs down and up, PASS). Shots: `shots/covestair2/` (before-*.jpg, after-*.jpg).

## Audit (before, from freecam shots)
- Cove Stair flights floated 1.2 to 3 m off the cliff on spindly grey piers, with nothing tying them to the rock; slabs looked like stacked pavers, brass "undersides" glowed.
- The Promenade parapet ran straight across the stair head (the stair top was walled shut; walking only worked because the parapet has no collider).
- No walls along the flights, no guard on the landings; the cove landing was a bare slab.
- Diviners' Gate: the gate and its parapet ended at a sheer cliff and led nowhere (the old stub was removed earlier, nothing replaced it).

## What it does
1. **Cove Stair rebuilt as a timber trestle**, same walking footprint as before (csH is cell-for-cell identical outside the new apron, tested): plank treads and risers, three stringers per flight, braced pile bents every 3 steps down to y -22 with cap beams and X-bracing, anchor beams with iron plates tying flight A into the rock, plank cheek walls with posts and caps on both sides of every flight, lantern posts.
2. **Approach walls and head**: the two parapet blocks at x -2 and 2 are hidden (cvOpenParapet), a timber apron x -4..4 fills the gap (walkable, y 0), plank wing walls close it either side, lantern gate posts with a lintel stand at the head.
3. **Landings and the cove dock**: real decks (planks, seams, joists, rim beams, piled and braced), guard fences, bollards, fender timbers, ladders to the water, lamps, a rope coil.
4. **Watergate Stair (new)**, from the Diviners' Gate: court x 68..80 (y 0) with approach wall and rail, one 36 step flight east along the face (x 80..107, z 2..4.4, same trestle build and anchor ties), landing x 107..112 and a jetty x 108..111 to z 13 at y -11 with bollards, fenders, ladder, lamps. Walk surface `gsH`, chained inside `csGround`.
5. **Fishers' Quay pad and pier rebuilt as a timber trestle** (Forest: rebuild it too). Same footprint and height as fishing.js (pad x -7..7, z 12..22; pier x -1.5..1.5, z 22..34; deck top y -11.04, walk y -11 unchanged): planked deck, joists, rim beams, piles every 3.6 m with X-bracing, guard fences on the south edge and both pier sides (open at the pier root and the pier end so pier.js stage 1 and boats carry on), bollards, fender timbers, ladders, lamp posts, fish table, crates, barrels, rope. Built as two vertex-coloured merged meshes (about 200 boxes). `qdInstall()` (frame hook, runs once `FI.inited`) swaps fishing.js's flat `FI.pad`, `FI.pier`, `FI.posts` for them: `FI.pad` becomes a Group at (0,0,17) so festivals.js still reads its position, `FI.pier`/`FI.posts` become empty groups, and `FI.setQuay` is wrapped so the pad shows with the Quay. While there is no Quay a separate "landing edge" group (rails, bollards, fenders, ladders around the cove landing) shows instead; when the Quay stands the pad's own edge details replace it. fishing.js is not edited. Boats, moorings and berths are unchanged because the footprint and heights are.
6. Boxes only (858, pool B, no new draw calls), no Math.random.

## Wire (core thread)
In `src/build.py` replace the line `exec(open('/mnt/project-files/oort-game/modules/covestair.py'...` with `covestair2.py` (same place). covestair2.py contains all three reps the old file had (drop the old gate stub, inline the module before OORT.init and call `cvOpenParapet();csInit();`, chain `csGround` into ground()). cliffhoist.py still works: it needs `csH`, which is kept. Nothing else in build.py changes. I verified the full build with this swap.

## Neighbours
- Footprint unchanged, so `PW.cfg.stair` (pier crew), Tick's stair path in tidewrack2 and the CSW stair walkers still follow the stair. No `window.__stairPts` needed.
- Nothing is drawn or walkable in x 5..15 (dock lift: dockhoist.js owns x 7..14.5, z 4..14.5; tested), nor in the Tidewrack lane (z 9..21, x > 4) or the pier (z >= 22.4).
- Quay pad and pier (fishing.js, pier.js) untouched. Waterguard: all new walkable parts are over water as the old ones were (quay, shanty and dock stay allowed on the shore).

## Not done
- NPCs still use astar that ignores ground() for z > 0, so only the named walkers (CSW, Tick, pier crew) use the stairs. The Watergate Stair has no walkers yet.
- Boat berths and moorings are as before; the pier-growth decks (pier.js, pierworks.js) keep their own looks (not restyled here).
