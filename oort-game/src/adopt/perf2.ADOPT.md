# perf2 (3 Dec 2026): frame time, load time, resource growth

One file: `src/adopt/perf2.py`. Five reps and one inlined helper block, all in the assembled page; no module files, no new
globals except `window.__pfi`. Test: `OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js` (passes; the lint line
fails only on core's own `e4-tsave.js:21`, not on anything here).

## What it changes

1. **Terrain pass, about 25 to 30 percent cheaper.** Profiling showed the terrain fragment shader is about 60 percent of a
   frame in software GL (about 20 texture reads per ground pixel). Two changes, same pixels:
   - the cliff-strata block (polish.js text) now runs only where `rock > .0005`; before, every ground pixel computed it
     and then mixed it with weight 0 (4 of the reads, 2 sin hashes);
   - `dMap` (256 px noise, read about 11 times per pixel) anisotropy 8 to 4. It was 28 percent of the terrain pass.
2. **People out of range release their GPU memory (#127).** After 30 s outside tier 0, the detailed figure (`a.hi`) is
   removed and disposed, with its skeleton bone texture, and the low-detail meshes' geometry buffers are disposed. It is
   rebuilt by `hiPose` when they come back, one per frame, same as a first visit. Heroes keep theirs. Measured by touring 11
   of 67 people: textures 72 to 108 and geometries 541 to 1,070 before; after 40 s away 86 and 552. Without this a full walk
   through town passes the 120 texture and 2,500 geometry budgets and the heap grows with it.
3. **Perf panel and `window.__pfi` count the whole frame (#128).** `renderer.info` is reset on every `render()`, and the soft
   look draws its post quads last, so the panel showed "1 draws". `PF2I` wraps `R.info.update` and is reset once per frame.
   `__pfi.calls` and `__pfi.tris` are the frame totals (scene pass plus post passes).
4. **`gv()` eval lookups.** crafting.js memoises its lookups while it generates the gather nodes (load; was about 0.9 s
   in software GL). shops.js caches the Bazaar centre and `hAt` in the site `acts` getters, which the frame loop calls for
   every site every frame (about 1.5 ms a frame).
5. `<meta charset>`: already first in `base.html` (core, 06:57). The 3 Dec 03:54 build that reviewer 2 used predates it;
   a fresh build starts with `<meta charset="utf-8">`. Nothing to do here.

## Decision left for Forest and core (not changed)

`lodbudget.js` and `perfguard.js` read `R.info.render` and therefore have never fired. Real draw calls (with perf2's counter) at
day 20, 14 people: spawn 360, plaza 204, home 573, hill 219, crown 801, yard 157, fields 134. The static scene alone is
over their 340 call line in several views, so wiring them to the real count would shrink people's detail in ordinary
views. I left them on the old (blind) reading, so nothing looks different. The honest fix is to merge static groups
(see PERF-2026-12-03.md) or give lodbudget a budget for people only.
