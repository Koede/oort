# Castle kit v1.1 (walls, towers, gatehouses)

Original procedural castle modules for the castle on the hill (spec: `oort-design/castle.md`, `oort-design/procedural-architecture.md` section 9A). No third-party assets, no textures. Built by the "3D modeling specialist" thread with the oort-models builder (`../dist/oort-models.js`, read only). Nothing in the main kit, the private pack, the live game or its artifact was touched.

## Files

| Path | What |
| --- | --- |
| `glb/<id>.glb` | Final build. One node per component (`shell`, `core`, `roof`, `crenels`, ...). |
| `glb/<id>.staged.glb` | Staged build. One node per construction stage, named `S##_label` in build order (brick-by-brick reveal). |
| `castle.json` | Index fragment: ids, files, dimensions, triangles, draw calls, part and stage names, budgets. |
| `src/castle-kit.js` | Generator. `MODULES` lists each module and its note. `build(MB, id, {staged})` returns a model in the same shape as the kit. |
| `src/viewer.template.html` | Viewer template. |
| `viewer.html` | Built viewer (inlines the builder and the generator, loads three r128 from cdnjs). |
| `build.mjs` | `node build.mjs` rewrites `glb/`, `castle.json` and `viewer.html`. |

## Modules (17, each as final and staged GLB)

| Id | Size (m) | Triangles | Draw calls | Notes |
| --- | --- | --- | --- | --- |
| crenel_square | 1.0 x 0.9 x 0.6 | 10 | 1 | Instanced merlon, every 2 m |
| crenel_swallowtail | 1.0 x 0.9 x 0.6 | 30 | 1 | Courtly merlon |
| crenel_rounded | 1.0 x 0.9 x 0.6 | 34 | 1 | Devout merlon |
| loop_plain | 0.5 x 1.2 x 0.5 | 50 | 2 | Arrow slit, instanced |
| loop_cross | 0.6 x 1.2 x 0.5 | 60 | 2 | Arrow slit with cross bar |
| loop_keyhole | 0.5 x 1.3 x 0.5 | 78 | 2 | Arrow slit, keyhole head |
| battered_base | 8 x 2.5 x 0.44 | 84 | 1 | Batter, about 10 degrees, same frame as curtain_run |
| portcullis | 4.0 x 4.6 x 0.1 | 252 | 1 | Iron grid, origin at sill. Lower it at z = 0 to close |
| gate_leaves | 4.4 x 4.4 x 0.12 | 80 | 2 | Two oak leaves with straps |
| curtain_run | 8 x 10 x 2.4 | 354 | 3 | Ashlar face (1.0 x 0.5 m blocks), batter, core, top, inner skin |
| wall_walk | 8 x 1.25 x 2.4 | 100 | 1 | Flags, inner parapet, merlons every 2 m. Sits on curtain_run |
| tower_round | 8.4 x 17 x 8.4 | 1,912 | 3 | Radius 4.2 m, cone roof |
| tower_square | 8 x 17 x 8 | 2,342 | 3 | 8 m side, hip roof |
| tower_tapered | 10 x 17 x 10 | 2,062 | 2 | Base 5.0 m radius, narrows 1.6 m, flat parapet with merlons |
| tower_d | 6.7 x 17 x 6.7 | 2,925 | 2 | D-shaped: flat front, round back (radius 4.2 m). Merlon crown and machicolations |
| gatehouse | 16.8 x 14 x 6.4 | 3,910 | 5 | Two round flanking towers (14 m), gate block (9 m), round-headed 4.4 m passage with soffit, barrel vault, machicolations, portcullis and leaves |
| gate_seers | 11.2 x 10 x 4.8 | 2,280 | 5 | Seers' Gate: 2.8 m round-headed passage, no portcullis or leaves, bell in a timber frame |

Tower figures are for LOD0 near, against the 3,000 target. The castle total is set by the castle plan, not by these files.

## Conventions

- Metres, Y up, +Z is the front. Towers and gatehouses are centred on the origin at the foot. Runs, walks and the portcullis have their centre at the foot, with the outer face at z = +1.2 for runs and walks.
- Ashlar: 1.0 m blocks on 0.5 m courses, running bond (odd courses offset half a block). Only the outer face is laid. The inner side is a plaster skin, and the core is one rough mass per run or tower.
- Openings cut the course. Rectangular openings get reveal faces 0.6 m deep. Round-headed passages are cut by a circle test per block, with a soffit of 12 quads on each face.
- D tower: the outline is a flat front plus a 12-segment round back. Each edge is a panel face, so it follows the same course and block rules.
- Per-block colour jitter comes from the builder, so a model reads correctly with `MeshLambertMaterial({vertexColors:true})`. Texture atlases from the texture thread can replace the flat colour.
- Materials: `ashlar`, `rough`, `plaster`, `tile` (cone roofs), `slate` (hip roofs, loop dark), `timber` and `metal` (gate, portcullis, bell frame).

## Known gaps

- The arch is cut block by block, so the edge is stepped to the 1.0 m blocks, not a smooth curve. The soffit is smooth.
- Seers' Gate is a gatehouse variant, not a separate tower. Its position against the Tower forecourt is the castle plan's call.
- No floors inside towers (the core is solid, and loops show it). Interiors load on entry in the game and are not part of this kit.
- Loops and merlon rows are separate instanced meshes. Runs and round towers accept `loops` for cut-in openings, but the default is none.
- Triangles are counted per module, not by the castle plan. The 250,000 near-triangle castle budget is still to be measured in the game.
- Portcullis is lowered (closed) in the gatehouse. Raising it is a transform on the portcullis node, not a separate mesh.
