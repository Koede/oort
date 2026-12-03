# ADOPT: bakeslice (issue #29, frame hitch when a building finishes)

Adopt file: `src/adopt/bakeslice.py`. `build.py` runs every file in `src/adopt/` by itself, so nothing else is wired by hand. No edit to `base.html`, `build.py` or any module.

## What was slow
`complete(L,a,all)` (base.html) fuses a finished building's pieces into one mesh with `bake(L,all)`, in the same frame the last piece lands. A lot has 3,000 to 5,000 loose pieces, so that was one long frame.

Measured in one page (SwiftShader, so JS time only; same two lots, each timed once):

| Path | Pieces | Cost in one frame | Total JS |
|---|---|---|---|
| Old: `bake()` inside `complete()` (load path, unchanged) | 2,924 | 9.1 ms | 9.1 ms |
| New: `complete()` queues, slices run in frames | 2,935 | 1.1 ms (queue) | 5.3 ms over 3 slices, worst slice 2.5 ms |

## What it does now
- Interactive completions (`complete(L,a,0)`) queue the fusion. `BKS.tick` runs on every frame (`OORT.on('frame','bakeslice')`), about 2 ms of work per frame, in slices of 400 pieces.
- Until the fused mesh exists the lot's instanced bricks stay on screen, so nothing pops.
- The slice copies `bake()`'s non-load path exactly: same pieces, same tail (wall trim, `L.im` removed, `L.mesh` set). A lot whose kit hides `L.mesh` (`L.kitDone`) is hidden again when its mesh appears.
- Load (`complete(L,null,1)` in the save code) still calls `bake()` in one go, so a save taken mid-slice is rebuilt on load exactly as before.

## Knobs
`BKS.K` pieces per slice (400), `BKS.ms` budget per frame (2 ms), `BKS.q` queue length, `BKS.n` lots fused, `BKS.maxMs` worst frame spend (for the perf harness).

## Not done
- `S.mesh(scene)` (the final geometry build) runs in one slice; if a building ever passes about 20k pieces, split that too.
- The issue also names `houseadd.js` and `finish1.js`. Neither calls `bake()` (`houseadd.js` has no bake call, `finish1.js` builds rocks and the Roll), so the hitch measured here is `complete()`'s bake. Those two files are unchanged; a house addition that finishes through another path would need its own measurement.

## Check
`node qa/check.js <built html>` passes with this module (compile, smoke, real frame loop, save/resume v25 and v26).
