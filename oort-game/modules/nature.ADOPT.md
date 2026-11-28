# Adopting nature (for the "Build Quiet House and core features" thread)

Module: `modules/nature.js` + `modules/nature.py` (same style as treelod.py). Needs `modules/seasons.js` inlined first. Plan item C4.

## Adopt
One line in `src/build.py`, right AFTER the seasons line (next to the treelod exec), before the final write:
`exec(open('/mnt/project-files/oort-game/modules/nature.py',encoding='utf8').read())  # procedural trees, bushes, rocks, mushrooms`
It inserts itself after `OORT.seasons={addRock:szRock,u:SZ.u};`, hooks `OORT.on('frame','nature')`, touches nothing else. Debug handle `window.__nt` (`__nt.NT.why`, `.stats`, `.force()`).

## What it does
- Replaces the instanced cone cypress (`TR`, hidden, still written to by setTree and szTR so nothing else breaks) with 4 original species: cypress, oak, pine, birch (about 40/25/20/15 percent, seeded from WORLD_SEED and the tree position). Near mesh 100 to 230 tris, far mesh 8 to 26 tris, one InstancedMesh per species and LOD: 8 draw calls for all trees. Hand over at 70 m, checked 4 times a second.
- Season tint on foliage only (shader uniform, same months and colours as seasons.js VCOL), snow whitens leaves, felled trees (`t.cut`) squash to a stump like pack trees.
- Ground cover (900 spots near trees, 380 in low-spec; 5 draw calls): bushes with berries, boulders, red and pale mushrooms, grass tufts. Drawn within 110 m of the camera. Mushrooms only fruit months 5 to 10 (fade in month 4 and 11). Spots avoid solid cells, worn paths, plots, lots and steep ground.
- Private build: when the pack loads and seasons.js takes over the trees (TR hidden), nature.js stays off (`NT.why` says so), because pack trees (seasons+treelod) and pack cover (pack.js A8) already do this job. If the pack index never loads it takes over after 22 s; with no pack folder it starts after 7 s.
- No model files: original code geometry, safe for the shareable build.

## Mid-distance LOD and crossfade (2026-11-27, no change to the adopt line)
Same file, same exec line, nothing else to wire. `nature.js` only; build.py and src/ untouched.
- Crossfade: across 2*`NT.W` = 24 m around the hand over (58 to 82 m) a tree draws in both its meshes and a screen-door dither (instance attribute `aFade` = [lo,hi) slice of 0..1, compared with gradient noise in the fragment shader) trades near for far pixel by pixel. The slices of a tree's tiers tile 0..1 exactly, so there are no holes. Crossfade alone adds no draw calls. Cost: 2 floats per instance, one `discard` test per fragment of tree meshes only (cover uses a separate material and is unchanged). The old 6 m hysteresis is gone (not needed, the fade is continuous).
- Mid tier (ON by default, Forest chose it 2026-11-27; `NT.MID:0` in the const gives the 8 call version): adds a 27 to 76 triangle mid mesh per species between 0.6*`NT.NEAR` (42 m) and `NT.NEAR` (70 m): 12 tree calls (17 to 21 with cover), crossfaded the same way, W clamped to 7 m so the bands do not overlap. Trees now cost 12 calls (17 with cover).
- Tests: `node oort-game/modules/nature.test.js` (52 checks: weights sum to 1, tiers get fewer triangles, 8 vs 12 calls, slices tile with no gap, shader chunks). Headless Chromium render check (software GL): a lone oak with near slice [0,.5) covers 50% of the near silhouette and far slice [.5,2) 50% of the far one, no shader errors.
- Debug: `__nt.NT.stats.blending` is how many trees are in a band right now; `__nt.tierW(d,bs,W,out)` is the weight function.

## Numbers (headless SwiftShader, seed 20261126, day 1)
In the forest: 58 near trees = 21k tris, the remaining far trees about 8.8k for the whole set; cover 300 pieces = 56k tris. At the town: all trees far, about 8.8k tris, no cover. Not measured on a real GPU (no GPU here).

## Not done / open
- Rocks from `OORT.seasons.addRock` still draw as the stone proxy in the shareable build (not touched here).
- Pop at 70 m is fixed by the crossfade below (software GL only, not checked on a real GPU). Knobs: `NT.NEAR`, `NT.W`, `NT.MID`, `NT.COVER_D`.
- Cover is scattered once; it does not re-scatter around newly planted trees.
Test: build with the exec line, load `?new`, call `__nt.force()`, then check `__nt.NT.stats`.

## Update 2026-11-27 (bush looks on trees, far impostors removed; private build)
Forest: "a few trees render bush textures over them" and "remove the far-off cheap tree render, it looks terrible". Private build only; nature.js itself stays off there (pack trees take over), so the fix lives in seasons.js and treelod.js. No build.py/src change, core thread only rebuilds.
- Far trees: `TLOD.OFF=1` (treelod.js) makes `tlProxy()` return null, and `SZ.LOD_TREE` is now 300 (seasons.js), so every tree within 300 m is the real pack mesh (all 300 trees, about 317k triangles in the headless forest; was 1.2k for far impostors plus 52k near). Set `TLOD.OFF:0` and `LOD_TREE:60` to get the impostors back.
- Bush look: pack tree families 15 and 20 are round berry bushes (red dots, wide and short) that were being planted as trees. New `SZ.BUSHLIKE=['15','20']` drops them in `szFamilies`; the other 10 summer families remain. Ground-cover bushes (pack.js A8) are unchanged.
- Checked headless (SwiftShader) with a lineup of every variant and screenshots at 18 to 160 m: no berry blobs, no flat quads, 0 impostor tiles. Could not reproduce a bush texture literally painted over a tree mesh; if Forest still sees one, send the spot.
