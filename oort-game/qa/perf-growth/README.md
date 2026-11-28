# perf-growth harness (F2, 27 Nov 2026)

Playwright scripts that grow the city synthetically (mass arrivals with `hmArrive`, finished buildings with `inst0`) and time the sim, A*, the frame and the draw calls.
Setup: copy `test/three.min.js` here, run `python3 mkinstr.py`, then `node <script>`. SwiftShader is a CPU rasteriser, so read draw calls, triangles and JS milliseconds, not fps.

- `grow.js` plays N days from the hamlet start (DAYS=90) and logs people, lots, pools, sim step, A* and render counters per day.
- `stress.js` jumps to 10/40, 40/150, 80/300, 150/600 buildings/people and times a game day of sim steps plus the render.
- `frames.js` frame JS cost (render submit versus the rest) at 40 to 1000 people.
- `crowd.js` N people standing in view of the camera: draw calls, triangles, frame JS. `crowdl.js` is the same against game-l.html (lodbudget).
- `lots.js` builds towards 120 lots with sim days in between and reports calls, triangles, pool fill per view.
- `as.js` A* cost by path length, plus every sim step over 8 ms in 3 days at 600 people (shows the 06:00 burst).
- `pqtest.js` A* parity and speed, old versus pathq. `pqtest2.js` day-long comparison baseline versus pathq at 150 and 600 people.
- `prof.js` and `incl.js` CPU profile (CDP) and inclusive-time summary.
