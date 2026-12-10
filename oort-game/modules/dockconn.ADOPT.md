# dockconn: dock connectivity check and Quay pier root fix (10 Dec 2026)

Forest: "lift to docks doesn't work", "still 2 disconnected entrances with disconnected docks".

**Cause found.** `cliffside.js` ground() returned early for z > 22, and nothing else gave the Quay pier root (covestair2 deck x -1.5..1.5, z 22..34, y -11) a walk surface. The pad was walkable and the pier pieces from z 34 (pierworks) were built, but the 12 m between them was drawn and not walkable, so the whole pier (main stretches, fingers, T-head) floated off the network. Fix: `modules/cliffside.js` ground() now gives -11 over the pier root while the Quay stands (test added in `cliffside.test.js`).

**New check.** `qa/dockconn.js` samples the real walk surface (`src/adopt/zzgroundqa.py` exposes `__GND` and `__BLK`, QA only) on a 0.5 m grid and walks from the Promenade (step up .7, drop 2.2, colliders above y -2). PASS when every deck piece and each entrance (Cove Stair foot, Watergate Stair foot and jetty, lift jetty and landing) is reached. Run: `OORT_DEBUG=1` build, then `DAYS=30 OORT_HTML=debug.html node qa/dockconn.js`. Day 30 before the fix: 175 pier cells and a stair piece unreached; after: none. Visual review: `qa/dockconn-shots.js`, frames in `shots/dockconn/`.

**Lift.** No connectivity fault (jetty and landing are reached on foot). The stalled final up-ride in `qa/dockhoist-ride.js` looks like headless frame rate (dt capped at .25 s per frame, 9 s ride took about 50 s of wall time); the core thread owns the rest.

**Watergate Walk (Forest chose yes, 10 Dec).** `cliffside.js` carries the east lane straight on along the cliff foot (y -10.4, z of the lane end) to the Watergate Stair jetty (x 108.2) in 12 m decks, `wgw` flag, lamps like the lane. The spine from the bay to the jetty is a base chain: drawn and walkable from the day the Quay stands; shacks still come by need (plot openness never depended on shown decks). Ground x limit raised to 112. `qa/dockconn.js` DC3 walks from the Quay pad over decks only and needs every dock piece reached.
