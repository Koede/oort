# ADOPT: people (issues #12 and #46), group file src/adopt/people.py

Runs after pathing.py (it matches the text pathing leaves on the rest line). Only string replacements on the built page, no save data,
no rnd() and no Math.random, so seeded streams stay as they were.

## #12 player collision (base.html `player()`)
- Old: one fixed push at .62 m, and no move at all when the push target was blocked. Selvari is about 2.0 m wide (half-width about 1.0 m),
  so the camera sat inside her robe when the player walked straight at her.
- New: `plRad(a)` gives each person a radius from their own bounding box (half-width + .25 m, floor .62, cap 1.2), cached once while
  the figure is in the scene. `plPush(ok)` pushes the player out to that radius; if the full push is blocked it slides along one axis.
- Measured (headless, straight walk at Selvari, 1.2 s steps): stops at 1.20 m (was 0.62 m). Orbit frames at 0.7, 1.4, 3 and 6 m: camera
  stops in front, no clipping seen in the frames (daytime only, one frame each).
- Yield: `plYield(ox,oz,dt)` (called just before `plPush`) sidesteps any person within radius+1.2 m who is ahead of the player's heading
  (or any nearby person when the player stands still), at 2.6 m/s (max .2 m a frame), perpendicular to the heading toward the side they are
  already on, else the other side, else straight away; walkable ground only (`wnOK`). Skips seated people, ladders/decks (`a.air`, `a.climb`),
  routine actors (`a.rt`) and other levels. One pass over agents per frame, no allocation, no rnd(). Their own path resumes afterwards.
- Not done: no dusk frame was taken.

## #46 builders (base.html `bTick`, `home2`, `assign`)
- Rest spot: already spread by pathing.py (`PATHW.post` on the rest line), so not touched here.
- Door: returning and fetching builders now stand on a seeded ring round the lot door (`wkPt` = `PATHW.post(..., .6, R)`), instead of
  all stopping on one tile. Points are walkable-only, as pathing's post checks.
- Reassignment: `assign` takes the open lot with the fewest builders and nearest first (`wkPick`), not the first lot in the list.
- Not verified: the clump probe (9,000 sim steps, builders on the ground) found no builder pairs under 1.5 m in either build, so it
  gives no before and after signal. Needs a site-focused shot to judge.

## Knobs
None live. To undo #12: restore the single .62 push line. To undo #46: restore `lots.find(...)` in `assign` and the `[[L.sx,L.sz+1.2]]` routes.
