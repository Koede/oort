# walkpolish (walkers and first-hour polish, improvements table thread B, 3 Dec 2026)

**Changed (src/adopt/walkpolish.py, no edits to build.py or base.html)**
- Travel stops (#164, #162, #175): each of the seven stops now has its own look point and pitch. The old `TPLOOK` was out of step with `TP` (stop 2 faced the hill, stop 5 faced the plaza from the flat summit at eye level, so the key showed bare grass) and never set pitch or ran for the cave.
- Hill crown moves from (5,-180) on the flat Crown shelf to its south rim at (4,-146), 40 m above the town, looking down at it. Frame: qa/shots travel-4.
- Wheat fields stop moves from (104,-52) to (104,-60) and faces the field, so the camera is not inside the crop.
- Test: `node qa/walkpolish-test.js` (all stops land clear, crown is on the rim). Shots: `node qa/shots.js travel-0 ... travel-6`.

**Investigated, no change needed (evidence from a headless 30-day run, seed 20261126)**
- #122 floating and far-out walkers: the 170 m walk is the quarry (QW at -128,-150); the "1.2 m above terrain" is the quarry's terrace pad (`hlGround` rounds the ground to the stepped hill mask), not a floating person. Heights are stable (7.10 on the pad against 5.0 to 6.4 raw terrain), the walker stands on `ground()` by definition, and the pads are visible in the quarry shot. The pads themselves look like grey smears (a ground-look item, not a walker item).
- #123 y = -400: `HIDE_Y` is the indoors flag set by `setHid`, so those two wardens were inside, not hidden walkers.
- #121 idle workers: no walker held still for 40 s or more in 12 days. In a 30-day run the longest waits (3 to 6 s) are the final waypoint blocked by a worker standing at the destination (porter at 16.1,-32.2 waiting on a standing worker at the same depot post) and carriers held up by a loader at the depot (-13.5,-23.7). Both clear within seconds; PATHW gives up the waypoint after 1.2 s. The report's "24 idle samples" is a standing post, not a stuck path.

**Not done here (needs other PRs)**
- #175 prompt range ("Lay the next pieces at Dawnmere House" 30 to 40 m away) lives in adopt/buildhelp.py (PR #75), which main does not have yet. Fix there once merged: only offer the prompt within about 6 m of the site.
- #162 Shelf Row against the cave stop (10 m apart): left as is, because Shelf Row is the tour's stop and the cave arrival now faces the Murmur channel and waterwheel.
