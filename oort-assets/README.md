# Oort textures: README for the modeler

Procedural, tileable PBR set for Kingdom of Oort. 17 materials, 512 px, WebP. Regenerate with `scripts/gen_textures.py` (numpy + Pillow, about 20 s, deterministic). Live preview: `preview/textures-preview.html` (also published as an artifact). Licence: `CREDITS.md`. Size and format plan: `BUDGET.md`.

## Files
- `textures/albedo/<name>[_a0|_a1|_a2].webp` sRGB colour. `a0` new, `a1` weathered, `a2` old. Materials without ages have one file.
- `textures/normal/<name>.webp` tangent space, **OpenGL (+Y up)**, the Three.js default. Do not flip green. Shared by all ages.
- `textures/rough/<name>.webp` roughness in R=G=B (Three reads G). Shared by all ages.
- `textures/albedo/cloth_<station>.webp` cloth pre-tinted for hands, trades, keepers, guild, court (placeholders from the UI style guide, to be matched to Figma garb). Or multiply `cloth.webp` by the Station colour.
- `textures/atlas/palette_*.webp` four 1024 atlases, see Atlas below. `textures/materials.json` is the machine-readable manifest (tile size, metalness, average colours, atlas slots). `textures/sizes.json` has the byte counts.

## Materials
| Name | Tile covers | Age variants | Metalness | Use |
| --- | --- | --- | --- | --- |
| `limestone` | 2.0 m | yes (a0,a1,a2) | 0 | Ashlar walls, quoins, Court and Seer buildings (Station 3-4) |
| `rough_stone` | 2.0 m | yes (a0,a1,a2) | 0 | Rough walls, retaining walls, cliff-cut fronts (Station 1) |
| `brick` | 2.0 m | yes (a0,a1,a2) | 0 | Brick walls, the 0.5 x 0.25 m game brick (Station 1-2) |
| `plaster` | 2.0 m | yes (a0,a1,a2) | 0 | Lime-wash and plaster infill (Station 2-3) |
| `clay_tile` | 1.5 m | yes (a0,a1,a2) | 0 | Clay tile roofs (Station 1-2, East Meadow thatch-look) |
| `thatch` | 2.0 m | yes (a0,a1,a2) | 0 | Thatch roofs, outbuildings, barns |
| `timber` | 2.0 m | yes (a0,a1,a2) | 0 | Timber frame, doors, shutters, scaffolds, decks |
| `copper_verdigris` | 2.0 m | yes (a0,a1,a2) | 0.6 | Domes, spires, gutters and cap roofs (Station 4) |
| `cobble` | 1.5 m | yes (a0,a1,a2) | 0 | Path tier 3 (rough cobble) |
| `setts` | 1.5 m | yes (a0,a1,a2) | 0 | Path tier 4 (dressed setts) |
| `flagstone` | 2.0 m | yes (a0,a1,a2) | 0 | Path tier 5 (flagstone, Crown and Bazaar Ring) |
| `gravel` | 1.0 m | no | 0 | Path tier 2 and yards |
| `dirt` | 2.0 m | no | 0 | Untouched ground, yards, farm tracks |
| `trodden` | 2.0 m | no | 0 | Path tier 1 (the first worn trail, blend over dirt) |
| `iron` | 1.0 m | yes (a0,a1,a2) | 1.0 | Tools, hinges, grilles, Blacksmith goods |
| `brass` | 1.0 m | yes (a0,a1,a2) | 1.0 | Trim bands, finials, lanterns, scales |
| `cloth` | 0.5 m | no | 0 | Cloth by Station: multiply by the Station colour |

Metalness is a constant, not a map. Copper is 0.6 (patina is not metal), iron and brass 1.0, everything else 0. Set `roughness: 1` in the material so the map is used as is.

## UV conventions
1. **Metric UVs.** One texture tile covers the "Tile covers" size above in metres. So u = distance along the surface in metres divided by the tile size, same for v. Never stretch a tile to fit a face. This keeps the 0.5 x 0.25 m brick the same size on every wall.
2. **Upright.** Courses, plank edges and tile rows are horizontal, seams, planks and thatch strands are vertical. Walls: u runs along the wall, v runs up, v = 0 at a course line at the base. Roofs: u runs along the eave, v runs **up the slope**, v = 0 at the eave. Tile rows overlap downhill (the exposed lip is at the bottom of each tile), so a roof built the other way up looks wrong.
3. **Origin on a joint.** Every tile starts on a course line, so offset a wall's v start to a multiple of the course height (brick 0.25 m, limestone 0.5 m) and bricks will line up with geometry bricks.
4. **Paths** lie flat, u and v in world metres on the ground (planar XZ). Orient the strip however you like, paths are isotropic enough. Tier order: tier 0 dirt, 1 `trodden`, 2 `gravel`, 3 `cobble`, 4 `setts`, 5 `flagstone`. For wear blending use `dirt` under `trodden` with the footfall value as the mask.
5. **Curved shapes** (towers, domes): u = arc length / tile, v = height or meridian length / tile. Domes want the `copper_verdigris` seams to run along meridians, which falls out of this.
6. **Tiling is periodic in both axes.** No border pixels needed. Mip with wrap, anisotropy 8 or more.
7. Texture colour space: albedo sRGB, normal and rough linear (`encoding = sRGBEncoding` only for albedo in Three r128).

## Age and vertex colour
Build with `a0` and `a2` and blend by the per-vertex age (0 to 1) from the architecture spec, section 3.3 (the atlas does this with two albedo atlases). The district accent and per-piece jitter stay in vertex colour, multiplied over the texture: `colour = albedo(age) * vertexColour`. Keep vertex accents near white so the albedo stays readable. Dirt and soot gradients stay in vertex data, the textures only carry the local wear (moss in cavities, streaks, silvered timber and thatch, patina on copper, rust on iron, tarnish on brass).

## Atlas (palette, for merged baked buildings and chunks)
1024 x 1024, 4 x 4 slots of 256 px. Each slot holds 240 px of tile plus an 8 px **wrapped** gutter, so you can repeat a tile inside a slot by remapping in the shader: `atlasUV = (slotXY + gutter + fract(tileUV) * inner) / 1024`, with `fract` done per fragment. Gutter is enough for mip level 3 (30 px), so clamp mip bias or cap the min mip for atlas materials, or use texture arrays on WebGL2. Files: `palette_albedo_a0`, `palette_albedo_a2`, `palette_normal`, `palette_rough` (one set of slot coordinates for all four).

| Slot | Material | Pixel x,y | Tile covers | Use |
| --- | --- | --- | --- | --- |
| 0 | `limestone` | 0,0 | 2.0 m | Ashlar walls, quoins, Court and Seer buildings (Station 3-4) |
| 1 | `rough_stone` | 256,0 | 2.0 m | Rough walls, retaining walls, cliff-cut fronts (Station 1) |
| 2 | `brick` | 512,0 | 2.0 m | Brick walls, the 0.5 x 0.25 m game brick (Station 1-2) |
| 3 | `plaster` | 768,0 | 2.0 m | Lime-wash and plaster infill (Station 2-3) |
| 4 | `clay_tile` | 0,256 | 1.5 m | Clay tile roofs (Station 1-2, East Meadow thatch-look) |
| 5 | `thatch` | 256,256 | 2.0 m | Thatch roofs, outbuildings, barns |
| 6 | `timber` | 512,256 | 2.0 m | Timber frame, doors, shutters, scaffolds, decks |
| 7 | `copper_verdigris` | 768,256 | 2.0 m | Domes, spires, gutters and cap roofs (Station 4) |
| 8 | `cobble` | 0,512 | 1.5 m | Path tier 3 (rough cobble) |
| 9 | `setts` | 256,512 | 1.5 m | Path tier 4 (dressed setts) |
| 10 | `flagstone` | 512,512 | 2.0 m | Path tier 5 (flagstone, Crown and Bazaar Ring) |
| 11 | `gravel` | 768,512 | 1.0 m | Path tier 2 and yards |
| 12 | `dirt` | 0,768 | 2.0 m | Untouched ground, yards, farm tracks |
| 13 | `trodden` | 256,768 | 2.0 m | Path tier 1 (the first worn trail, blend over dirt) |
| 14 | `iron` | 512,768 | 1.0 m | Tools, hinges, grilles, Blacksmith goods |
| 15 | `brass` | 768,768 | 1.0 m | Trim bands, finials, lanterns, scales |

Cloth is not in the atlas (it is tinted per Station and used on small meshes). The 2048 prop atlas is separate and not part of this set.

## What the modeler should check
- Use the material names above exactly, they are the keys in `materials.json`.
- Baked merged meshes: pick the atlas path. Hero pieces (player's house, tower dome, shopfronts, props): use the per-material 512 files.
- Distant LOD: use `variants.a1.avg` (the average colour) as a flat colour.
- Dirt is a base, not a hero. It needs macro colour variation from the terrain splat or vertex colour, it will show repeats on large flat areas.

## Not done yet
- KTX2 transcoding: `scripts/ktx2-encode.sh` is written but untested here (no `toktx` in the sandbox). WebP ships now.
- Station cloth colours are the style-guide placeholders. Exact district accent swatches await the Figma board.
- No decals (cracks, stains, graffiti, signs), no emissive maps, no height or AO maps (AO is baked into albedo shading).
