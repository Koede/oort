> Version 1.2, 26 Nov 2026 (v1.1 added section 7, the front house; v1.2 settles sea level at -12.0 m and adds the Fishers Cove in 6.4). Design only, no game code. Every number marked (TG) is a tuning guess. Builds on "Design: Organic City Layout and Terrain" (sections 3 to 5, 9, 10, 12). Where this page and the layout page differ, this page wins for terrain engineering and the layout page wins for landform and district intent. Test sketches and scripts are in `/mnt/project-files/oort-world/`. Written for the game code thread and the engine thread.

## 0. Summary

The layout page says what the land looks like. This page says how to build it: how the heightmap is authored and baked, how it becomes a mesh, how it is painted, how cliffs, water and caves work on top of a heightfield, what data the sim reads, how NPCs walk it, and how it stays inside the frame budget.

Decisions in one paragraph: author a small hand-edited `terrain.json`, bake it offline into one 16-bit height grid plus a few derived grids, ship about 150 KB, and never run noise at runtime. Build the ground as 130 chunks of 16 by 16 cells with three LODs (2, 4, 8 m cells) and skirts. Paint it with rules (slope, curvature, river distance, coast) into two weight maps made at load, with the path canvas on top. Treat cliffs as a shader plus instanced rock props, not as geometry the heightfield cannot hold. Make caves and the Swallow sinkhole using a per-cell hole mask plus separate interior meshes. Give the sim one 2 m navigation grid with off-mesh links (stairs, ladders, bridges, fords) and a bake-time test that fails the build if any key place is unreachable.

### Findings from the test heightfield (the machine-made prototype in `heights.npy`)

I ran the prototype through the pipeline below. Four findings change the plan.

1. **Too much cliff.** 38.8 percent of land cells are over 45 percent slope, 11.1 percent steep, 24.6 percent gentle, only 25.6 percent flat. Most of that is the North Ridge and the Crown massif backdrop, but it means the buildable ground is thin. Target for the hand-tuned map: cliff under 30 percent of land cells, flat plus gentle over 50 percent (TG). See sketch 1.
2. **Key places are cut off.** Walkable ground is 61 percent of land and falls into 26 separate pieces. Only the shelf, Bazaar, sawpit, mill, windmill plateau and meadow join the house. The Crown tower, quarry, seers' terrace, scholars' plateau and Lantern Niche ledge are islands. See sketch 4. A heightmap alone cannot guarantee that people can reach places. Section 9.3 adds an **access spine**: bake-time ramps and stair cuts that connect every key place.
3. **The access spine is cheap.** Least-cost routes from the plaza to the five islands need 86 to 234 m of path, mean grade 7 to 18 percent, crossing only 1 to 10 cliff cells each (see `access-spine-metrics.json`). Those cells become stairs, ladders and bridges. The Crown route needs about two switchbacks per 100 m rise.
4. **Rain makes real gullies.** 473 cells collect more than 2,500 m² of runoff away from the river, up to 30,500 m². These become visible gullies, plot exclusions and a drainage layer (section 6.3). See sketch 3.

## 1. Frame and conventions

| Item | Value |
| --- | --- |
| World box | x -200 to 200, z -300 to 20, 2 m cells, 201 by 161 vertices (32,361) |
| Axes | x east, z south (sea at +z), y up; y = 0 is the shelf |
| Height range | -14 m (sea cliff foot, under water) to 67 m, sea surface at -12.0 m, stored as Uint16 over -16 to 80 m (1.5 mm steps) |
| Chunk | 16 by 16 cells = 32 m, 13 by 11 chunk grid, 143 total, **130 hold land** |
| Sim grid | the same 2 m cells, so one index serves terrain, paths, plots and nav |
| Fixed points | shelf at 0, plaza (0, -66) dished 0.4 m, house (10, -16), Quiet House (-14, -8), yards unchanged |

## 2. Heightmap pipeline

### 2.1 Layers

| Layer | Type | Size | Written by | Saved |
| --- | --- | --- | --- | --- |
| `base` | Uint16 | 64.7 KB | bake tool | shipped, read only |
| `delta` | Int16 cm | 64.7 KB | plot pads, path cuts, bridge piers (layout 10.4) | in the save file |
| `hole` | 1 bit per cell | 4 KB | bake tool plus cave mouths | shipped |
| `derived` (slope, class, normal, curvature, wetness, height above river, buildable) | see 8.1 | about 220 KB | load step | no, rebuilt from base plus delta |

Final height = `base + delta / 100`. Only `delta` changes in play.

### 2.2 Authoring source

One file, `terrain.json`, edited by hand and diffed in git. It holds:

- **Ridges and blobs**: polylines with width and height at each end, as in `proto-heightfield.py`.
- **Pads**: named flat areas (shelf, plaza dish, Crown shelf, scholars' and seers' plateaus, windmill plateau, quarry benches), each with a target height and a blend radius of 8 to 14 m.
- **Rivers**: polyline with width, bed depth and a weir or waterfall list per segment.
- **Cliff lines**: polylines where a drop must stay at least 45 percent (sea cliff, Gorge walls). The bake sharpens along them.
- **Ledge mask seed** and **detail noise seed** (seeded, see determinism).
- **Hero points**: shallow shrines, the Swallow grate, the Quiet House, the Fishers' Cove notch and landing pad (6.4), with a footprint to stamp into `hole` and the carve depth.
- **Access spine**: named routes between key places with a maximum grade and stair rule (9.3).

### 2.3 Bake stages (offline, Python or Node, run by the developer)

1. Rasterise landforms with smooth maximum (not hard max) so ridges meet without creases.
2. Domain warp by seeded noise (about 40 m scale, 16 m amplitude, TG).
3. Apply ledge terracing under the mask.
4. Carve rivers: bed profile plus bank slope, then the Swallow funnel.
5. Flatten pads with their blend skirts.
6. Add ridged detail noise of at most 2 m, faded to zero inside any pad and within 3 m of a path.
7. **Carve the access spine** (9.3).
8. **Hydrology**: priority-flood fill, D8 flow accumulation, gully extraction (6.3). Writes `rain` and `gully` grids.
9. **Validate** (12.2). A failing check stops the bake and prints which check and where.
10. Pack: quantise to Uint16, deflate (the browser can decode with `DecompressionStream`), base64 into the HTML. Expect about 90 KB for `base`, plus about 30 KB for `hole` and the river data.

The bake is not run in the game. The game loads the baked result and builds derived grids in under 30 ms (TG, section 11).

### 2.4 Determinism

- Every noise call takes a seed from `terrain.json`. Same file gives the same bytes on every machine.
- Floating point in the bake is rounded to the Uint16 grid before anything else reads it. The runtime reads the integers, so engine differences cannot drift the world.
- The runtime never calls a noise function for ground. Visual-only noise (grass sway, splat breakup) uses the engine's view RNG stream, never a sim stream.

### 2.5 Editing in play

The delta layer rule is unchanged: a pad moves ground by at most 1.5 m and a 3 m skirt blends back. Two additions:

- A pad write returns the list of chunks it touched, so the mesh, splat weights and nav grid rebuild only those.
- Deltas are clamped so **the final slope never exceeds 60 percent** anywhere (stops builders from making accidental cliffs in a gentle meadow). A pad that would break this is rejected.

## 3. Terrain mesh and LOD

### 3.1 Chunk mesh

- One `BufferGeometry` per chunk, 17 by 17 vertices at LOD0 (full 2 m cells), 9 by 9 at LOD1 (4 m), 5 by 5 at LOD2 (8 m). Chunks are 32 m so edges line up exactly at every level.
- Attributes: position (y only changes, so xz are shared in one static buffer per LOD and y comes from a small per-chunk Float32 array, or a vertex texture), normal, and `uv` for splat lookup. Normals are always computed from the **full 2 m data**, so a chunk keeps the same lighting when it changes LOD and nothing pops.
- Cell diagonals alternate by cell parity to stop a visible sawtooth on slopes (flip when the two diagonals differ in height by more than 0.15 m, TG).
- Index buffers are shared by all chunks at a LOD. `hole` cells drop their triangles by using a per-chunk index buffer only where a hole exists (about 2 to 4 chunks).

### 3.2 LOD rules

| LOD | Cell | Triangles per chunk | Distance (from camera) |
| --- | --- | --- | --- |
| 0 | 2 m | 512 | under 110 m |
| 1 | 4 m | 128 | 110 to 220 m |
| 2 | 8 m | 32 | over 220 m |

- Switch distances have 10 percent hysteresis (a chunk must pass 121 m to drop from LOD0 and come back inside 99 m).
- A **skirt** 3 m deep hangs from every chunk edge, so a LOD0 chunk beside a LOD1 chunk shows no crack. Skirts cost 64 triangles per LOD0 chunk edge set and use the same texture, so they are invisible.
- A chunk above a building site or an active edit is **pinned to LOD0** until the work ends.
- Measured on the prototype: **full detail everywhere is 66,560 triangles. With these rings it is 23,000 to 30,400 triangles** depending on camera (Bazaar 27,968, house 23,072, Crown 30,368, gorge 27,872). That is 41 to 55 percent of full detail (TG, sketch 5).

### 3.3 Culling and draw calls

- Per-chunk bounding box (min and max y from the grid), frustum culled by the engine's `cull.js`.
- Worst case visible chunks from the Crown looking south: about 60. **Budget: at most 60 terrain draw calls** (TG). If it exceeds, merge LOD2 chunks into four super-chunks of 128 m (each 8 draw calls fewer per ring, with no change in look).
- Chunks outside a 280 m ring and behind the camera are not rendered even if the box touches the frustum (the sea fog hides them).

## 4. Texture splatting

### 4.1 Layers

| # | Layer | Used where |
| --- | --- | --- |
| 1 | Grass | flat and gentle ground, hill meadows |
| 2 | Rock | steep slopes and cliffs (triplanar, see 5.2) |
| 3 | Dirt and scree | mid slopes, hollows, quarry benches |
| 4 | Sand and shore | coast strip within 7 m of the sea cliff edge, cave floors |
| 5 | River bank mud | within 2 to 7 m of the river |
| 6 | Meadow tint | East Meadow farmland, replaced by field textures once a field is made |

Path tiers (worn, gravel, cobble, flagstone) stay on the **path canvas** from the footpaths design. Splat is the base and the path canvas is composited over it in the shader by the path alpha.

### 4.2 Weights (rules, computed at load)

No weight map is shipped. Each cell's weights come from rules (all TG):

- `rock = smoothstep(0.30, 0.55, slope)` plus noise-driven breakup between 0.18 and 0.38.
- `dirt = smoothstep(0.12, 0.32, slope) * (1 - rock) * 0.8` plus hollow bonus from curvature.
- `sand = 1 - smoothstep(0, 7, distance to coast cliff edge)`.
- `bank = 1 - smoothstep(2, 7, distance to river)`.
- `meadow` is a rectangular mask softened by 8 m.
- `grass` takes what is left; weights are normalised.

On the prototype the land averages grass 42 percent, rock 41 percent, dirt 13 percent, meadow 3 percent. Rock is high because of the backdrop mountains (sketch 2). Sand and bank are under 1 percent; widen the coast strip and bank width if they look too thin by eye.

### 4.3 Storage and shader

- Two RGBA8 weight textures at **1 m per texel**, 400 by 320 each, 1 MB total. Built at load from the rules in about 15 ms (TG). Bilinear sampling hides the 2 m grid.
- Chunk rebuild after a pad rewrites only the affected texels.
- Shader samples 6 tiling albedo textures (512 by 512, 4 m repeat, mipmapped) plus 2 weight maps plus the path canvas: **9 samplers**, under the 16-sampler floor of WebGL2.
- **Anti-tiling**: each albedo is sampled twice at scales that differ by 1.37 (irrational ratio) and blended by a low-frequency noise texture. Rock uses triplanar sampling.
- **Height blend**: each layer's weight is biased by a height value in its alpha channel, so grass edges break along pebbles instead of fading in a straight smear.
- **Wet darkening**: ground within 1.5 m of the river and inside the flow-step wet band darkens, driven by the current flow step.
- **Distance**: beyond 160 m, fade to one tiled macro-colour texture so far ground does not shimmer.
- Texture memory: 6 × 512² RGBA with mips is about 8 MB, plus weights 1 MB, plus path canvas 1,200 by 960 about 4.6 MB. Total about 14 MB.

## 5. Cliffs

A heightfield cannot hold overhangs, so cliffs are three layers.

### 5.1 Layer A: the steep ground itself

Cells over 45 percent are cliff. The mesh is just steep. At 2 m cells a 45 to 90 degree face reads as a smeared ramp, so the shader does the work.

### 5.2 Layer B: shader

- Triplanar rock texture with its blend sharpened to the normal.
- **Strata**: horizontal bands from world y (`sin(y * 1.7 + noise)`) tint the rock so ledges and layered rock read as one stone system, matching the cliffs on the mood board.
- Cavity and edge darkening from baked curvature: cracks darker, ridges lighter.
- Cliff top lip: a 1 m strip of grass overhang (shader only) on cells just above a cliff.

### 5.3 Layer C: instanced rock props

- Up to **600 instanced rock clusters** (the layout page cap), placed at bake by walking each cliff line and dropping a cluster every 6 to 12 m, scaled to the local drop. Four mesh variants, vertex-coloured, one draw call.
- They hide mesh-resolution problems and give the silhouette the shader cannot (overhangs, boulders at the foot).
- **Hero cliff meshes** (hand modelled, not instanced): the Starfall Grotto face, the Lantern Niche wall, the Swallow lip and the sea cliff arch. About 6 meshes of 3,000 to 8,000 triangles each, in the art budget not the terrain budget.

### 5.4 Cliffs and people

Cells over 45 percent are blocked for NPCs (9.1). Builders may add a ladder on a drop under 4 m, a stair (layout 9) or a bridge. A cliff is never a place to put a plot.

## 6. Rivers, water and rain

### 6.1 The river as data

The Murmur is a polyline in `terrain.json`: spring (84, -222) to the Swallow (22, -24), with width, bed depth and a list of **drops** (waterfalls) per segment. The bake carves it. The runtime reads:

- A **river spline** with distance along, width, bed height, and the tangent.
- A **water-surface height** per sample: `bed + level`, where `level` is 0.3, 0.6, 1.0 or 1.6 m for Still, Steady, Swift, Torrent (layout 5, TG).

### 6.2 Water mesh and shader

- A ribbon mesh along the spline, 1 m long segments, width following the bank. About 2,000 triangles (TG).
- Vertex attributes: flow speed (steep sections faster, pool sections slow), foam (high at drops and where the bed is shallow), depth.
- The shader reuses the cave water shader: scrolling normal map along the spline UV at the flow speed, foam texture, depth tint, and a soft edge against the bank (depth-fade is avoided, so use the baked depth attribute instead of a depth texture).
- When the flow step changes at dawn the surface height and speed ease over 20 real seconds, not a pop.
- **Waterfalls** at drops: a vertical ribbon with a scrolling shader and a spray sprite pool (about 30 sprites, instanced). Sound hooks at each drop.
- The Bend ford is a shallow stretch with stepping stones as props; at Torrent the ford cell flag turns to blocked in the nav grid for that day.

### 6.3 Rain, runoff and the drainage grid

- At bake, run priority-flood fill then D8 flow accumulation on the heightfield. The result is `rain`, the contributing area per cell in m².
- **Gullies** are cells with area over 2,500 m² (TG) away from the river. On the prototype that is 473 cells with a maximum of 30,500 m². They become: a darker, damp splat tint, a few reed and fern props, and a trickle sprite during rain.
- **Plot rule**: a plot may not sit on a gully cell, and a plot whose downhill side meets a gully must leave a 2 m gap or build a culvert (a visible stone channel, builders lay it). This is the terrain's reason for the layout page's "water closes paths, never destroys a house".
- **Flood days**: at Torrent, gully cells and the river bank band are flagged "wet" and paths there show a closure marker; NPCs route around. Nothing is destroyed.
- The prototype has 1,071 cells that the fill raised by more than 0.25 m. These are bowls or accidental pits (the Bowl floor and cave hollows). The hand-tuned map should fix the accidental ones; the Bowl floor is allowed to drain by a hidden culvert so the plaza never floods.
- **Aqueduct feed**: the same grid gives the source flow for the Murmur weir (layout 13), so aqueduct flow can be proportional to catchment area instead of a made-up number.

### 6.4 The sea and the Fishers' Cove (v1.2: one sea level)

**Settled: the sea surface is y = -12.0 m, 12 m below the shelf and promenade.** The earlier -1.3 m was wrong for the sea (it was the cave river surface); the cliff foot at -14 m is 2 m under water.

| Item | Value (TG where marked) |
| --- | --- |
| Sea plane | y = -12.0, one plane out to the fog, existing sea shader. No tide in v1 |
| Sea cliff | edge at about z = 8 (wavy, as before), 12 m of rock above water, foot at -14 under water |
| Seabed | a separate **sea patch** grid (not the main 2 m grid): 4 m cells, x -200 to 200, z 8 to 120, then a flat plane. Seabed -14 at the cliff foot, falling to -22 at 45 m out and -30 at 180 m (fishing zones Z-C 3 to 10 m deep, Z-O 10 to 40 m) |
| Fishers' Cove | a notch cut into the sea cliff centred on x = 0, z = 12 to 22, about 28 m wide, directly below the Promenade gate (0, 4) and Shelf Row |
| Quay landing | flat pad at y = -11.0 (1 m above water, TG), x -7 to 7, z 12 to 22 (14 by 10 m, matching the Fishers' Quay footprint), with the 12 m Fishing Pier running seaward to about z = 34 |
| Cove Stair | switchback, about 12 m drop, 36 steps, from the gate path at (0, 4) to the landing; a spine route and a stair link chain (stair cost 2 per m) |
| Cliff Hoist | at x = +10, z = 8, a vertical 11 m lift between the promenade and the landing; a lift link in the nav links table (cost 4) |
| Cove shore | the notch gets a real mesh at 2 m cells (about 21 by 16 vertices), with a hero rock surround, foam strip and the depth-tinted water edge. The notch is seen from the promenade, so it is not hidden any more |

Rules: nothing in the main grid goes below -14 except the notch floor; the notch pad and stair are baked as pads and spine routes so the validator checks them. Boats float at y = -12 plus wave. The Quay is a normal building plot whose plot rule is "cove notch only". Before the Quay exists the cove is a rocky notch with a few steps cut in the stone (no landing).

## 7. The front house, the hidden cave and the grate (v1.1, replaces caves in cliff faces)

Forest's change (26 Nov): there are no cave mouths or underground-river mouths in the cliffs. Instead an unassuming house is a front for the cave. The sea cliff, the Gorge walls and the spur faces stay unbroken rock, which also helps the skyline.

### 7.1 What stays and what goes

| Item | Now |
| --- | --- |
| Murmur cave mouth at (2, -7) and Deep Roar mouth at (-88, -7) | **Removed from the terrain.** No hole, no hero mouth mesh, no path to a cliff door |
| Sea-cave waterfall under the west cliff | Removed (it was only visible from the sea) |
| Deep Roar blow-hole near (-90, -12) | Kept as a sealed 0.5 m fissure with mist at Swift or Torrent. It is a hint, not a way in, and nothing walks there |
| The Swallow sinkhole at (22, -24) | Kept, but the river now ends at a cast-iron **Cave Mouth grate** (7.4). Nobody can enter from it |
| Murmur cave and Deep Roar cave interiors | Unchanged scenes, still far below y = 0. Only the way in changes |
| Shallow cliff shrines (Hollow of Echoes, Lantern Niche, Starfall Grotto) | Unchanged for now. **Open question 1 below** |

### 7.2 The front house (the Gauge House of Shelf Row; folk call it the Quiet House, Codex CDX-119)

- **Where.** On Shelf Row at about (-14, -8), 24 m west of the player's house and about 14 m from the Murmur cave centre, so the stair has a short walk to the cave. It is a protected plot that exists at world start. It is never demolished, replaced or reassigned by the siting score.
- **Outside.** It must read as one of the plainest houses on the row: one storey, limewashed brick, the same roof tile as its neighbours, shutters the same style but kept closed (lore: the only closed shutters on the Row), a woodpile, a bench, a vegetable bed. It is a little smaller than the houses beside it (about 6 by 7 m, TG). No lantern, no sign, no gauge, no bell, no worn path to the sea cliff. The keeper is Hesper Lowe, an elder (kept the house since Year 136), who lives there so the door opens and the house looks lived in. From outside nothing shows. The only tell, for an attentive player, is a very faint hum through the floor at Swift or Torrent (audio only, at the front step).
- **Inside.** A normal cottage: hearth, table, bed, a larder. The way down is a cellar. The larder holds a trapdoor under a rug; below it a plain root cellar (3 by 3 m) whose back wall is a **false wall of shelves** that swings aside to the stair. So there are two hidden steps: trapdoor, then false wall.
- **The way down.** A spiral stair of about 20 m depth to the Murmur cave. As an interior scene it runs about 25 real seconds of walking with a fade at the top and bottom. After the first descent the player may press a key to use the keeper's winch lift (3 s). The Deep Roar is reached underground, not from the surface: a gallery of about 100 m runs west from the Murmur cave. The interior graph already holds both caves, so this is a link between two interior scenes.

### 7.2a Diviners pass through (the hint that it matters)

Forest: diviners frequently pass through this house. The player should read it as important without being told.

- **Who.** Seers and Scholars of the diviner class (sim spec 10A.3 classes), in their garb, one to three at a time. Not Court, not Hands. The keeper is a resident, not a visitor.
- **When (game hours, TG).** Four regular visits: dawn gauge reading (about hour 6), midday (12), dusk lamp rite (18) and a late visit (22). Each visit sends 1 to 3 diviners (so about 4 to 8 a day). On Swift days add one more visit; on Torrent days there is a **procession of four** at hour 18 with lamps. On Still days only the dawn and dusk visits happen.
- **Slots.** The house takes at most 3 visitors inside at once. Extras wait on the bench and in the garden (a visible queue, 2 to 5 min game time, TG).
- **How long inside.** 40 to 90 game minutes (TG), which is 1.4 to 3 real minutes at x1. They enter by the front door and are then **not on the surface**: the sim moves them to the underground interior graph (location "Murmur cave"), where the player sees them only if they are in the cave. They come back up smelling of river: damp hems, a covered lantern, sometimes a small stoppered jar.
- **How it looks from outside.** Diviners knock twice and are let in without a word. They do not look at the sign of the house (it has none). They nod to the keeper. Barks are ordinary small talk ("Is the kettle on, Keeper?"), never the word cave.
- **The footpath tell.** A worn path forms on its own from the Seers' terrace and the Shelf Row to the Quiet House door. It is the thickest path on the Row by day 10 (TG), because 4 to 8 diviners a day come and go. The footpaths wear rule needs no special case. This is the visual hint: players notice the busiest door on the street belongs to the plainest house.
- **No visible special behaviour.** No glowing door, no icon, no guard. The importance is only the traffic.
- **Sim and AI notes (for the NPC Behaviour and AI spec owners).**
  - New destination kind **Hidden interior**: an errand slot at a surface door (visit slot, max 3) whose occupants are virtualised into an interior graph and returned on a timer. Visits are schedule rows with a `capacity`, a `dwell` range and a `flowStep` modifier; no new needs or utility terms.
  - A diviner whose visit slot is full waits at the bench (an existing wait behaviour) and gives up after 10 game minutes (TG) to try the next hour.
  - Occupants keep their save state as `{npcId, interiorId, returnAt}`. If the player enters the cave while diviners are inside, those NPCs are instanced in the cave at their last position.
  - Dawn reading by the keeper and the dawn diviner visit are the same event (the flow step is read, then announced).

### 7.3 Discovery and gating

Recommended: **a short quest, no key item to hunt, never missable.**

1. Day 2 or 3: Selvari or a seer mentions "the river sings under the Row" at the Swallow grate. The grate shows a lit marker (a clue, not a map pin).
2. The player visits the Quiet House. The keeper is wary. After one short errand (bring bread from the bakery, TG) the keeper shows the trapdoor.
3. The false wall needs the **brass gauge key** the keeper gives at that moment. It is a story item, not a hunt, and it cannot be lost (it returns to the keeper if dropped).

If the player skips all this the game does not break: the Murmur cave is needed for the river gauge and the bell, so by flow-step day 6 (TG) the keeper comes to the player's door and asks for help. Builders and NPCs never need the cave.

### 7.4 The Cave Mouth grate and the river

- The Swallow becomes a stone-lined funnel capped by a round **cast-iron grate** (about 3 m, TG). The river pours through it, mist rises, and the sound drops into the ground. At Torrent water boils up through the bars and the surrounding 4 m flags are wet.
- Hole cells under the grate stay, but the grate is solid for nav (blocked) and for the player. The seers' gauge marker stands beside it as before.
- The surface river is unchanged from the spring to the grate. The underground river and the Deep Roar exist only in the interior scenes. A second gauge pillar and bell remain in the Murmur cave.
- The Bend ford and bridges are unchanged.

### 7.5 What changes elsewhere

| Area | Change |
| --- | --- |
| Terrain bake | `hole` marks only the Swallow funnel and the three shallow shrines. The sea cliff has no cut. Hero mouth meshes for the two deep caves are cancelled (saves about 2 hero meshes of 3,000 to 8,000 triangles) |
| Footpaths | The front house is an ordinary house door, so wear forms on its own. No special path, no cave path, no cliff-door link. The cellar is an interior link (door, trapdoor, false wall) in the interior graph only, never in the terrain `nav` grid. Cave links (the stair and the winch) sit in the interior graph |
| NPC use | The keeper and visiting diviners use the cellar (7.2a). Builders and everyone else ignore it |
| Plots | The Quiet House plot and a 2 m apron are reserved; the plot on its west and east sides keep normal siting |
| Map and minimap | See 7.6 |
| Cave Mouth grate | A named landmark, shown on the map from the first visit (7.6) |
| Water | Surface river reads the same; underground rivers are interior meshes with the existing cave shader |

### 7.6 Map and minimap

- **Before discovery.** The Quiet House appears as an ordinary house like its neighbours. The map and minimap show no cave marker and no underground layer. The surface river ends at the grate with a small drain symbol (the player has seen water vanish, so that is fair).
- **After the keeper shows the trapdoor.** The house icon gains a small descent glyph, and the map gains an **Underground** tab (a separate sheet of the Murmur cave and, once reached, the Deep Roar gallery). The minimap on the surface does not show underground detail. Inside, the minimap switches to the cave layout.
- No fog-of-war change on the surface. Underground areas draw only what the player has walked, as the house module already does for rooms.

### 7.7 Budget and tests

- Terrain budget unchanged or slightly better (two fewer cut chunks, 2 to 4 chunks with holes, not 3 to 5).
- Bake validator additions: no `hole` cell on any cliff-line cell except the three shrines; the Quiet House plot exists, is flat or gentle and is within 30 m of the Murmur cave centre; the Swallow grate cell is blocked for nav.
- Unchanged nav tests still pass: key places now include the Quiet House and the Swallow grate (not two cave mouths).

### 7.8 Open questions

1. **Do the three cliff shrines also become house fronts?** I assumed no (they are shallow shrines, not river caves). If Forest wants none visible, each can sit inside a built shrine house or temple instead.
2. **Key or no key?** I recommend the brass key from the keeper (7.3). Easy to change to "no gate".
3. **Does the keeper know a second front?** Not needed for gameplay; left to the lore thread.

## 8. Slope and plot data

### 8.1 Baked and derived grids

All use the 2 m cell index `i = iz * 201 + ix`.

| Grid | Type | Bytes | Meaning |
| --- | --- | --- | --- |
| `height` | Uint16 + Int16 delta | 129 KB | final height |
| `slope` | Uint8 | 32 KB | rise over run in 1/200 units (0 to 1.27) |
| `class` | Uint8 | 32 KB | 0 flat, 1 gentle, 2 steep, 3 cliff (8, 25, 45 percent) |
| `normal` | Int8 × 3 | 97 KB | for chunk shading |
| `curv` | Int8 | 32 KB | concavity, drives splat and cliff shading |
| `haR` | Uint8 | 32 KB | height above river in 0.5 m units (caps 127 m), for flood and plot rules |
| `rain` | Float16 | 65 KB | contributing area |
| `district` | Uint8 | 32 KB | district id from layout section 7 |
| `buildable` | Uint8 bitmask | 32 KB | flat, gentle ok; plot allowed; reserved; corridor cap |
| `nav` | Uint8 bitmask | 32 KB | walkable, bridge, ford, stair, ladder, door, blocked |

Total about 520 KB in memory. District and `buildable` are baked from the layout polygons and corridors, then updated by plots at runtime.

### 8.2 Query API (the contract to the game code)

```js
OORT.terrain = {
  heightAt(x, z),                 // bilinear on base+delta; O(1)
  normalAt(x, z),                 // interpolated Int8 normal
  slopeAt(x, z), classAt(x, z),   // from the grids above
  footprint(cx, cz, yaw, w, d),   // {samples[9], medianY, slopeClass, maxCornerDelta, wallHeight, ok, reason}
  planPad(plot),                  // {cutM3, fillM3, skirtCells, chunksTouched[]} without writing
  applyPad(plot),                 // writes delta, returns touched chunks, emits terrain.edit
  inGully(x, z), wetAt(x, z),     // drainage rules
  riverAt(x, z),                  // {dist, along, bedY, surfaceY, flowStep}
  rayHit(origin, dir, maxD),      // heightfield ray for camera and picking, 2 m march plus refine
  chunkOf(x, z), onEdit(fn)       // chunk indexing and change events
}
```

`footprint` implements layout 10.2 steps 3 to 6 so every thread classifies a plot the same way. The wall-height cap of 3 m, the 3 m corner rule and the 1.5 m cut and fill rule live here once.

### 8.3 Tests for the data

A terrain data test file (Node, no Three.js) loads the baked bytes and checks: `class` totals match the targets, no plot-eligible cell is a gully cell, every district polygon has at least one `buildable` cell, and `footprint` agrees with a brute-force sampler on 200 seeded cases.

## 9. Navigation

### 9.1 Walkability rules (all TG)

| Cell state | Walkable | Cost multiplier |
| --- | --- | --- |
| Slope under 12 percent | yes | 1 |
| 12 to 25 percent | yes | 1 + 6 × (slope - 0.12)² (layout 9) |
| 25 to 45 percent | only with a stair off-mesh link or path tier 2 | stair cost 2 per m |
| over 45 percent | no | blocked |
| River cell deeper than 0.5 m | no, except bridge or ford | bridge 1, ford 3 (blocked at Torrent) |
| Hole cell (grate, shrine mouths) | no, except a shrine door link | door 5; the grate is solid |
| Gully cell | yes | 2 (a damp surface), blocked on flood days |
| Building footprint | no | blocked, doors give a link into the interior or into the doorstep cell |
| Paved tiers | yes | 0.9, 0.8, 0.7, 0.6 for tiers 1 to 4 (guess; footpaths spec is the owner) |

### 9.2 Structures

- One nav grid at 2 m. A second coarse grid at 8 m (clusters) holds connected-component ids and portals, so a long A* starts with a cluster path and refines. At 32,361 cells flat A* is fine (sim spec 10.4 flow fields); the cluster grid cuts worst-case node counts roughly 5 to 10 times (TG).
- **Off-mesh links**: stair (two cells, one-way cost), ladder (short drop, slow), bridge (spans over water or the cliff stair), ford, door. Each link is a record `{a, b, kind, cost, open}`. Builders create or remove them; the sim reads them.
- **Dynamic blockers**: building footprints, scaffolds and sites mark `nav` bits when a plot is reserved and clear or change them when the building finishes.
- **Updates**: nav bits rebuild per chunk after an edit, and only the touched 8 m clusters re-flood their component ids.

### 9.3 The access spine (fixes finding 2)

The heightmap bake must guarantee that every key place is in the main walkable component, so the sim never has an unreachable job site.

- `terrain.json` lists **spine routes** between named key places (plaza to Crown tower, Crown shelf, quarry, scholars' plateau, seers' terrace, Lantern Niche ledge, windmill plateau, meadow, sawpit, the Quiet House, the Swallow grate, the three shrines, the Quay landing, the Cliff Hoist top).
- The bake finds the least-cost route by the slope cost field with cliff cells at cost 60, then **cuts a ramp**: along the route it limits the grade to 22 percent by lowering the ground on the uphill side by at most 1.5 m and putting a stair mark on each step that still exceeds 25 percent. A cliff crossing becomes a stair or ladder link record.
- Spine ramps are **not paths**. They are walkable ground that makes sure a path can form. Footpath wear still decides where people walk.
- Measured on the prototype (`access-spine-metrics.json`):

| To | Length | Rise | Mean grade | Cliff cells crossed | Switchback factor |
| --- | --- | --- | --- | --- | --- |
| Crown tower | 234 m | 41 m | 17.7 percent | 5 | 1.97 |
| Quarry | 186 m | 14 m | 7.3 percent | 6 | 1.21 |
| Seers' terrace | 86 m | 13 m | 14.9 percent | 4 | 1.07 |
| Scholars' plateau | 152 m | 23 m | 15.4 percent | 1 | 1.55 |
| Lantern Niche ledge | 116 m | 20 m | 17.5 percent | 10 | 1.08 |

The Lantern Niche route crosses 10 cliff cells, which reads as a long bridge over the gorge. That matches the layout (reached over the bridge).

### 9.4 What the sim reads

The sim reads `nav` bits, the link table and the cost field. It never reads the mesh. `nav` is also the NPC placement check for spawn points and job sites.

## 10. Chunk streaming and residency

The world is 400 by 320 m, so **all data stays in memory** (about 520 KB of grids plus base). What streams is GPU state.

### 10.1 Chunk states

`unloaded` (no GPU, only grids) then `queued` then `building` (geometry made, time-sliced) then `resident` at LOD0, LOD1 or LOD2, then `disposing`.

- **Resident set**: chunks within 300 m of the camera in a ring, plus any pinned chunk. On the prototype that is nearly all 130 chunks from a high camera and about 70 from the shelf.
- **Build queue**: priority is distance to the camera, then the camera's heading. Budget **2 ms per frame** (TG) from the engine's job scheduler. A full cold build of 130 chunks costs about 40 to 60 ms of work in total (TG), spread over 20 to 30 frames at load, not a stall.
- **Edits**: a pad write marks touched chunks dirty and they rebuild next frame at LOD0 in the same queue, with priority over distance. Edit rebuild must stay under 1 ms per chunk (TG).
- **Disposal**: geometry dropped when a chunk is beyond 340 m for more than 10 s. It rebuilds from grids when needed.
- **LOD change**: swapping an index buffer is free, so LOD switching is cheap and needs no rebuild; only the y array is reused. This is why the LOD levels share vertex positions.

### 10.2 Building bakes share chunk ids

The engine plan's `render/chunks.js` already bakes finished buildings per 32 m chunk with its own LOD. Use **the same chunk grid** for terrain and buildings so the two share one culling and one residency decision. A terrain chunk's LOD and the buildings' LOD in that chunk change together.

### 10.3 Optional: worker

Mesh building of cold chunks can move to a Blob-URL worker later (engine plan E7). The grids are typed arrays, so they transfer without copying. Not needed for v1.

## 11. Performance budget

All TG. Target 60 fps on a mid-range laptop, as in sim spec 0.

| Item | Budget | Note |
| --- | --- | --- |
| Terrain triangles on screen | 23,000 to 31,000 with LOD, at most 40,000 | full detail is 66,560 |
| Terrain draw calls | at most 60 (30 typical) | 4 super-chunks of LOD2 if needed |
| Terrain GPU time | at most 1.2 ms per frame | splat shader with 9 samplers |
| CPU per frame for terrain | at most 0.3 ms | chunk visibility, queue, no per-frame allocation |
| Rock props | at most 600 instances, 1 draw call | layout cap |
| Trees | at most 6,000, 1 draw call | layout cap |
| Water | about 2,000 triangles plus 30 spray sprites, 2 draw calls | |
| Texture memory (ground) | about 14 MB | 6 albedo, 2 weights, path canvas |
| Grid memory | about 520 KB | |
| Shipped terrain data | about 150 KB base64 | |
| Load: derived grids | at most 30 ms | slope, class, normals, splat rules |
| Load: cold chunk build | 40 to 60 ms spread over 20 to 30 frames | |
| Pad edit rebuild | at most 1 ms per chunk, 1 to 4 chunks | |
| Nav rebuild after an edit | at most 0.5 ms | per touched cluster |

**Fallbacks in order**: drop trees to 3,000, push LOD1 to 90 m and LOD2 to 180 m, path canvas to 2 px per m, drop the second splat map (grass, rock, dirt, sand only), then drop triplanar to a single projection on rock.

## 12. Test heightfield sketches and the validator

### 12.1 Sketches (in `/mnt/project-files/oort-world/`)

| File | Shows |
| --- | --- |
| `01-slope-classes.png` | flat, gentle, steep, cliff over the prototype hillshade |
| `02-splat-weights.png` | the six splat layers as weight maps |
| `03-water-flow.png` | river and rain gullies (contributing area over 2,500 m²) |
| `04-navgrid.png` | walkable main component, blocked cells, key places |
| `05-chunks-lod.png` | 32 m chunk grid with the 110 m and 220 m LOD rings from the plaza |
| `06-sections.png` | cross sections along x = 0 and across z = -120 |
| `terrain-metrics.json`, `access-spine-metrics.json` | all numbers quoted on this page |
| `terrain-derive.py`, `access-spine.py` | scripts that produce them from `oort-design/layout/heights.npy` |

The prototype is a rough machine-made map. Its numbers show the pipeline works and where the map must be improved; they are not final tuning.

### 12.2 Bake validator (fails the bake)

| Check | Pass |
| --- | --- |
| Every key place in the main nav component | all 12 reachable |
| No walkable component under 400 m² unless labelled | pass |
| Cliff share of land | under 30 percent |
| Flat plus gentle share of land | over 50 percent |
| Every district polygon holds at least N plot candidates | N from layout 7 (TG) |
| Shelf height | exactly 0 within 1 cm over the shelf and plaza |
| Plaza dish | 0.4 m within 2 cm |
| Max grade on the grand axis | under 25 percent |
| Gully cells inside a district's plot candidates | under 5 percent of candidates |
| Max single-cell height step outside cliff lines | under 1.2 m |
| River monotone | bed never rises downstream |
| Sea level and cove | sea exactly -12.0; Quay landing pad -11.0 within 5 cm; Cove Stair about 36 steps over a 12 m drop |
| Seam check | LOD0 and LOD1 edges agree after skirt, max gap 0 |

The first two checks fail on the current prototype (5 key places cut off, cliff share 38.8 percent), which is the point of having them.

## 13. Effort and ranked build order

Effort: S under a day, M one to three days, L a week or more of game-code thread time (TG).

| Rank | Step | Effort | Why now |
| --- | --- | --- | --- |
| 1 | Bake tool from `proto-heightfield.py` plus `terrain.json` plus validator (12.2) | M | Everything else reads its output; the validator stops bad maps early |
| 2 | Hand-tune the map against the Figma mood board until the validator passes | M | A creative pass, owner is the layout thread with Forest |
| 3 | `OORT.terrain` queries and derived grids (8) with Node tests | M | Plots, paths and sim all depend on it |
| 4 | Chunk mesh at one LOD with culling (3.1, 3.3) | M | Replaces the single ground mesh with chunks |
| 5 | Rule-based splat plus the path canvas composite (4) | M | Biggest visual gain per effort |
| 6 | Access spine carving plus nav grid and links (9) | L | Unblocks every job site on the hill |
| 7 | LOD1 and LOD2 with skirts and hysteresis (3.2) | S | Frame budget safety |
| 8 | Delta layer edits, pad plan and apply, chunk rebuild (2.5, 10.1) | M | Needed when plots start going on slopes |
| 9 | River ribbon, flow steps, waterfalls, wet mask (6.1, 6.2); sea plane and cove shore (6.4) | M | A visible river is the new skyline line |
| 10 | Cliff shader, strata, rock props, hero cliffs (5) | L | Art heavy; the shader part is S |
| 11 | Hydrology grids, gullies, culverts, flood days (6.3) | M | Adds drainage rules to plots |
| 12 | Quiet House, cellar stair and the grate (7); shallow shrines | L | Depends on interior scenes and hero meshes |
| 13 | Worker chunk builds, coarse super-chunks (10.3, 3.3) | S | Only if the budget breaks |

Steps 1 to 5 give a better hill with no new gameplay. Steps 6 to 8 let the city climb it.

## 14. Assumptions and open decisions

1. **Cliff share target** of 30 percent and flat plus gentle over 50 percent is a guess. Forest may want a more dramatic map with more cliff.
2. **Chunk size** 32 m matches the engine plan. If the engine thread changes it, change both together.
3. **Spine ramps** are assumed acceptable as invisible terrain shaping. They could instead be visible Roman-style stairways cut into the hill; I recommend visible when the grade exceeds 25 percent and invisible otherwise.
4. **WebGL2** is assumed for the 9-sampler splat shader and `DecompressionStream`. If WebGL1 must be supported, merge the six albedo layers into two atlas textures.
5. **Three.js r128**: nothing here needs a later API. Vertex texture fetch for the y array needs WebGL2 or the vertex attribute fallback (a per-chunk Float32 attribute, my default).
6. **Aqueduct (layout 13)** reads `rain` for flow and `haR` for arch height; nothing here blocks it.
7. **Hand-tuning** the map is a creative pass that no script replaces. I would not start step 2 until Forest approves the Figma mood-board direction for the landform silhouette.
8. **Hole mask vs interior scene** for shrines is the riskiest technical choice. An alternative is to model each shrine mouth as a hero mesh with a terrain cut-out and never show inside until the player passes a door trigger; the plan above already allows this.

### Handoffs

- **Layout thread**: keep landform and district data in `terrain.json`; this page expects polygons and key places to come from there, and the growth rules to read `class`, `buildable` and `gully`.
- **Engine thread**: share the 32 m chunk grid (10.2); add the terrain job to the scheduler budget.
- **Game code thread**: `OORT.terrain` is the only name the game calls. Plot code should call `footprint` and `planPad` and never read height arrays directly.
- **Footpaths**: cost multipliers in 9.1 are placeholders; the footpaths spec owns path tier costs.
- **Bazaar thread**: nothing inside r 34 of (0, -66) changes; the plaza dish and the three gate approaches are carried as pads and spine routes.
