# ADOPT: wall remnants beside doors and windows (brickfix)

For the "Build Quiet House and core features" thread (the only one that edits src/ and build.py).
Reported by Forest 27 Nov: "some of the brick textures are transparent at places and show nothing behind it".

## Cause (found in src/base.html, line 299, the course cutter `cut()`)
`cut(a,b,cs)` cuts the openings `cs` (door 1.4 m, windows 1 m) out of a course run. A piece left beside an
opening is kept only if it is longer than 0.2 m: `if(c0-x>.2)` and `if(y-c1>.2)`. Shorter remnants are dropped, so
the outer skin has a notch up to 0.2 m wide beside the opening. `bake()` draws only the outer face of each brick
(a single-sided plane), and the inner skin is skipped (`in`), so through the notch you see the inside of the building.

Example, a hall on the front wall (seed 2): the door cut is -0.7..0.7 and the brick run ends at -0.8, so the 0.1 m
remnant -0.8..-0.7 is dropped (a 10 cm see-through notch beside the doorway, on every course that the door cuts).

## Fix (one line)
In src/base.html line 299, inside `cut`, change the two thresholds from .2 to .06:

    if(c0-x>.2)n.push([x,c0]);if(y-c1>.2)n.push([c1,y])
    ->
    if(c0-x>.06)n.push([x,c0]);if(y-c1>.06)n.push([c1,y])

or, from the shell: `sed -i 's/if(c0-x>\.2)n\.push(\[x,c0\]);if(y-c1>\.2)n\.push(\[c1,y\])/if(c0-x>.06)n.push([x,c0]);if(y-c1>.06)n.push([c1,y])/' src/base.html`
(the string occurs once in src/base.html; no change is needed in build.py).

Cost: about +0.8% pieces on a hall (2,789 to 2,811 on average over 14 seeds) and +3.6% on a tower (3,453 to 3,579).

## Check
`node modules/brickfix.test.js` (defaults to src/base.html; pass a path to test a patched copy).
- Before: 190 failures in 1,129 checks, largest uncovered sliver 0.20 m.
- After the one-line change: 0 failures in 358 checks, largest uncovered sliver 0.06 m.
Corner ends are not checked, because a perpendicular wall covers them.

## What is NOT yet proven
- Visual confirmation in the private build. Please look at a door jamb and a window jamb on a finished hall (Forest's
  screenshot test) before calling it fixed. I could not run the game headless here to see it.
- The row-gap probe I used on whole buildings (gap.js style) was not reliable enough to give a building-level count.
- Dome and tower walls are round (arc quads from plasterRects) and were not covered by the probe.
