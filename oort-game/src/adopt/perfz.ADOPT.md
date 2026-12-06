# perf2 (3 Dec 2026): frame time, load time, resource growth

One file: `src/adopt/perfz.py`. Five reps and one inlined helper block, all in the assembled page; no module files, no new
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

6. **Static group merger.** A top-level Group whose meshes keep the same world matrices, visibility, material look and
   geometry for 4 s is baked into one world-space mesh per shared material (originals hidden, kept). Any later change restores
   the originals at once and the group is never merged again (tested: moving one child unmerges within 6 s). Skipped: people,
   the house interior, instanced, skinned, transparent, shader and multi-material meshes, groups where every mesh has its own
   material. Result at day 20: 11 groups merged, 337 calls saved; crown 801 to 547, spawn 386 to 377 (more once the
   frame rate lets the scan finish). Debug: `window.__pf3`. Kill switch: `__pf3.on=0`.
7. **lodbudget and perfguard on real numbers.** They now read the calls the PEOPLE cost (`pf2People()`: visible meshes of
   figures in the scene, sampled every 8 frames; line `LB.pcalls=260`) and the real whole-frame triangles. Ordinary views:
   R1 stays 32 as before. A crowd of 80 near figures: R1 drops to 9 m, triangles stop climbing. perfguard's calls term
   uses the same people figure.

Files: the module is named `perfz.py` so it sorts after `perfguard.py` (it edits perfguard's inlined text).
