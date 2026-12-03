# Oort kit models v1.0

Procedural meshes for the architecture kit (spec: `oort-design/procedural-architecture.md`, sections 3, 8, 9). No third-party assets, no textures, no licence to record: every vertex comes from code in `src/`. Built by the "3D modeling specialist" thread. Nothing in the live game or its artifact was touched.

Preview (separate artifact, not the game): see the link in the thread reply. Local copy: `preview/oort-models-preview.html` (open in a browser, needs internet for three r128 from cdnjs).

## Files

| Path | What |
| --- | --- |
| `dist/oort-models.js` | The module. Works as `window.OortModels` or `require()`. 86 KB, no dependencies (THREE only for `toThree`). |
| `glb/` | 14 model GLBs (10 recipes, hod, handcart, wagon, scaffold) and 26 kit module GLBs. One node per named part. Checked with three's GLTFLoader: all 40 load, triangle counts match. |
| `src/` | Sources, concatenated by `node build.mjs` (add `--glb` to rewrite `glb/`). |
| `preview/` | Preview page source and builder. |

## Conventions

- Metres, Y up. Origin is the footprint centre at pad level. **+Z is the front (faces the path)**, -Z the back. Rotate by the lot's yaw.
- Brick-level pieces are not modelled here. These are finished-building meshes. The stage-by-stage brick laying stays with the code thread (see "Construction stages").
- Per-vertex colour already carries the palette and a +/-5 percent per-piece jitter, so a model looks right with `MeshLambertMaterial({vertexColors:true})` and no textures.
- **Texture hook (for the Texture specialist thread):** every vertex has a `mat` attribute = material class id (`OortModels.CLS`: brick, rough, ashlar, plaster, timber, tile, slate, metal, cloth, glass), and `uv` is box-projected **in metres** (a 1 m tile repeats every metre). Pass your materials in with `toThree(THREE, model, {materials:{opaque, second, detail}})` or read `mat` in a shader to pick an atlas cell. The texture README did not exist yet when this was built, so the palette in `OortModels.PAL` is a placeholder to retune against it.

## API

```js
const m = OortModels.build('HS01', { seed: 5, lod: 0, level: 1, variant: undefined });
m.stats    // { structureTris, detailTris, totalTris, detailInstances, detailKinds, drawCalls, parts, ... }
m.meta     // { w, d, h, roof, ridge, variants }  footprint and variant choices actually rolled
m.parts    // named parts, e.g. 'wall.front', 'roof', 'balcony', 'stack'
m.details  // [{ name:'window_rect', m:[12-number matrix], color:[r,g,b]|null }]  instanced details
const group = OortModels.toThree(THREE, m);     // THREE.Group (r128)
const glb   = OortModels.exportGLB(m);           // Uint8Array
OortModels.buildKit('gable');                    // one kit module on its own
OortModels.stageOf('balcony');                   // suggested construction stage, 'S10'
```

IDs: `MK01 HM01 HM06 HM07 CR01 HS01 MK06 MK08 MK05 GD05` (recipes), `HOD HANDCART WAGON SCAFFOLD` (props). Same `id + seed + level + variant` always gives the same mesh (own RNG, nothing global). `variant` forces one choice (MK06 arch count, MK08 'round'|'square', CR01 'left'|'right', MK05 colonnade arches, GD05 window count). `level` 1 to 3 changes MK01 (tiled roof at 2, lanterns at 3) and CR01 (second stack at 2, trip hammer and water wheel at 3).

## What `toThree` returns (draw calls)

1. `structure.opaque`: one merged mesh of all walls, roofs and trim.
2. `structure.cloth`: awnings, banners, glazing in the structure, if any (double sided).
3. One `InstancedMesh` per detail kind (`detail:door_plain`, `detail:window_rect`, ...). Detail geometry lives once in `OortModels.detailGeo(name)`. Across a chunk, merge instances of the same kind into one InstancedMesh, so the real cost per building is about 1.3 draw calls as in spec 8.2.

Per-instance colour is on `instanceColor` (door and shutter colours, sign colour). Windows use the `glass` class: swap the detail material for the window pool's emissive one.

## Measured budget (seed 1, level 1)

Spec targets: LOD0 under 6,000 triangles, LOD1 under 1,500, LOD2 under 120 (TG).

| Model | Tier | LOD0 structure | LOD0 instanced | LOD0 total | Draw calls | LOD1 | LOD2 | Quantised KB |
| MK01 Stall Row | T0 | 722 | 754 | 1476 | 7 | 510 | 20 | 34 |
| HM01 Stair Row | T4 | 2214 | 1032 | 3246 | 5 | 1590 | 18 | 104 |
| HM06 Balcony House | T2 | 1674 | 600 | 2274 | 6 | 1470 | 18 | 78 |
| HM07 Arch House | T2 | 1494 | 268 | 1762 | 5 | 1270 | 18 | 70 |
| CR01 Smithy | T2 | 872 | 616 | 1488 | 8 | 690 | 18 | 41 |
| HS01 Inn | T4 | 3470 | 1868 | 5338 | 9 | 1718 | 18 | 163 |
| MK06 Covered Arcade | T3 | 2016 | 928 | 2944 | 3 | 1724 | 20 | 95 |
| MK08 Caravan Gate | T4 | 1566 | 372 | 1938 | 5 | 1686 | 12 | 73 |
| MK05 Auction Hall | T4 | 2546 | 643 | 3189 | 6 | 1847 | 18 | 119 |
| GD05 Seers' Chapter House | T4 | 2955 | 1721 | 4676 | 6 | 2657 | 56 | 139 |
| HOD Hod | prop | 124 | 0 | 124 | 1 | 80 | 12 | 6 |
| HANDCART Handcart | prop | 114 | 554 | 668 | 4 | 114 | 12 | 5 |
| WAGON Wagon | prop | 131 | 1248 | 1379 | 4 | 131 | 12 | 6 |
| SCAFFOLD Scaffold | prop | 526 | 0 | 526 | 1 | 526 | 12 | 25 |

"Draw calls" is the model on its own: 1 structure mesh, 1 cloth mesh if present, plus one per detail kind. All ten recipes are under 6,000 at LOD0 (Inn is the largest at 5,338). LOD1 is "fine parts dropped" (rafters, balusters, rails, quoins, canopies, brackets, most details, thin triangles): eight of ten recipes land under 1,900 and the Chapter House is 2,657, so LOD1 is **not** within the 1,500 target for the big ones. The spec's real LOD1 (flat wall quads from the chunk bake) is still the right answer; use this LOD1 only as a fallback. LOD2 is a box plus roof proxy, 12 to 56 triangles.

## The kit (30 modules in spec 3.1, how they map)

Implemented in `src/02-kit.js` as `OortModels.K.*`, each emitting named parts: `plinth stilt wall frame pilaster parapet band quoin lintel arch vault gable hip leanto terrace dome spire stair landing balcony turret span stack canopy bracket(sign|lantern|flag|hoist|bell) waterwheel hammer crane scaffold`. `wall` takes openings (rect, round or segmental arch, stacked door plus window columns) and cuts real holes with voussoir rings; `shell()` in `src/04-recipes.js` builds the four walls of a rectangle. `door`, `window`, `shopfront`, `shutter`, `lintel` and `quoin` are details or small parts. **Not built yet:** `rockcut` (needs the rock proxy mesh from the code thread), `drum` as its own module (the Chapter House builds its drum inline), `mechanism` beyond the water wheel, trip hammer and crane. Details (instanced, `src/03-details.js`): 4 door styles, 3 window shapes, shutter, shopfront, gate leaf, barrel, crate, sack, basket, lantern, sign board, anvil, planter, bench, bell, ember (emissive glow), washing line, tool rack, armillary, hoop, wheel, slit.

## Construction stages

Parts are named so the code thread can reveal a building part by part. `OortModels.stageOf(partName)` gives a suggested S2 to S11 stage per part (foundation, walls, arches, deck, bands, roof, fixtures, fit-out). This is a **cheaper stage reveal than brick by brick**: it does not emit `{ph,x,y,z,...}` pieces, centering falsework, or `req` support rules. If the code thread wants the full brick stream, the kit modules are the place to add a piece emitter next to each mesh emitter. `SCAFFOLD` is a separate model (`w`, `d`, `levels`) to place around a site and strike at S12.

## Integration steps for the code thread

1. Load `dist/oort-models.js` after three r128. Call `OortModels.build(id, {seed, lod})` when a lot is finished, `toThree` once, then clone or reuse. Do not rebuild every frame.
2. For each recipe type, map catalogue ID to model ID (only ten exist; other types still use the old generator or need more recipes).
3. Place at the plot: translate to the pad, rotate by plot yaw so +Z faces the path, add `padY`. Slope handling is not in these meshes beyond plinths and stilts.
4. Hand `m.details` to the chunk's detail pools instead of using the built InstancedMeshes when you merge per chunk.
5. Hauling props: `HOD` is held upright at its foot (pole origin), `HANDCART` and `WAGON` face +Z with the origin under the axle or bed. Wheels are `detail:wheel` instances, so they can spin with one matrix update each.

## Known weak spots

Walls are flat colour boxes, so the look depends on the texture pass. Roofs are plain slabs with rafter tails. The Stair Row front stair is a solid stepped block. No interiors, except the arch house passage and the Smithy forge bay. Chapter House cloister, Smithy lv3 setup and Auction Hall truss frame (visible during build) are not modelled. Proportions were checked by eye in the preview only, not against terrain.
