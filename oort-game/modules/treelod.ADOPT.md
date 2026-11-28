# Adopting treelod (for the "Build Quiet House and core features" thread)

Module: `modules/treelod.js` + `modules/treelod.py` (same style as ground.py). Extends `modules/seasons.js`; do not adopt without seasons.

## Adopt
One line in `src/build.py`, right AFTER the line that inlines seasons.js (the `rep("// ---------- seed the city ----------", ...)` one), before the final write:
`exec(open('/mnt/project-files/oort-game/modules/treelod.py',encoding='utf8').read())  # far trees as baked crossed quads`
(It inserts itself after `OORT.seasons={addRock:szRock,u:SZ.u};`.) Private build only does anything; shareable build keeps cone trees (12 tris each) and ignores it.

## What it does
Every tree beyond SZ.LOD_TREE (60 m) is two crossed quads (4 triangles, 1 draw call for all) showing a picture of its own model. Each pack variant (family x season) is rendered once into a 2048x1024 atlas (128 px cells, up to 128 tiles, 2 per frame, about 15 ms each) on first use. Spring tint (|g) is the instance colour. Felled far trees are hidden, regrown ones return (seasons polls t.cut). While a new season's tile bakes, a tree keeps its old picture.

## Edits made to modules/seasons.js (small, three of them plus two bug fixes)
1. szLOD stores `it.rk` (variant key) even for far trees. 2. szWrite: `if(B.write)return B.write(B)`. 3. szProxy('proxy.tree') asks `tlProxy()` first.
Bug fix A: szFrame gave up on the pack on the FIRST frame (PK.ok is set by an async fetch), so packed seasons never started in the private build. It now waits up to 6 s for the pack index (shareable build: procedural tint starts 6 s later).
Bug fix B: 9 tree families (06 09 12 13 14 16 17 18 19) have no summer set and resolved to snowy or bare variants in spring (one is 4.5x too wide). szFamilies now keeps only families with a summer set (11 left).

## Numbers (headless SwiftShader, seed 20261126, day 1, same spots; main pass)
- pack.js alone (before seasons): 300 trees x full mesh = 289,482 triangles.
- Seasons LOD with its 50-tri proxy: far 254 trees = 12,700 tri; at 150 m all 300 far = 15,000 tri. Frames: forest 457k tris/107 calls, town 515k/142, forest150 466k/428.
- With treelod: far 254 trees = 1,016 tri; 300 = 1,200 tri. Frames: forest 446k/107, town 501k/142, forest150 452k/428. So -12k to -14k triangles a frame, draw calls unchanged (the proxy was already one call), bake total 0.2 to 0.4 s spread over the first seconds.
- The remaining tree cost is the near set: 46 full trees = 52k triangles at 60 m. LOD_TREE 40 gave 41 trees (-7k) but is a bigger pop; left at 60. Further cut needs a mid LOD (one decimated mesh per family) or a cross-fade: not done.
- Not verified: pop at the 60 m switch on a real GPU, mip shimmer at 150+ m, low-spec. Look at it on Forest's machine; knobs are TLOD.CELL, TLOD.per and SZ.LOD_TREE.
Test: test/ttreelod.js (run from a copy of src with three.min.js, args: tag, html file). Debug handle window.__tl.tlStats().
