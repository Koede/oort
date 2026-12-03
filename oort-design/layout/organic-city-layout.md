> Version 1.0, 26 Nov 2026. Design only, no game code. Every number marked (TG) is a tuning guess. Written for the game-code developer and the artists. Read with Design: Simulation Core Spec v1.2 (sections 7.5, 8, 10A), Design: Footpaths and Wayfinding, and the Central Bazaar design (in progress in its own thread). Concept sketches: https://claude.ai/artifact/L8tEgaBBKAr6CXRUsx1cQ9, and the same images sit in `/mnt/project-files/oort-design/layout/`.

## 0. Summary

Today the city is one big cliff face: a flat shelf, then five full-width terraces, each 7 m tall, cut by one grand stair. Every district sits on the same kind of ground, so every district feels the same. This design replaces that with a landscape that has a shape of its own and lets the city grow into it.

- **Landforms.** A sea terrace (shelf), a Great Bowl valley floor that holds the Bazaar, two spurs (West and East) running down from a Crown massif like fingers, a Murmur Gorge with a river that surfaces from a spring, bends round the East Spur and dives into a sinkhole ("the Swallow") above the existing Murmur cave, plateaus, ledges, cliff-face shrine caves, a quarry cut into the west hills and meadows for farms.
- **Districts.** Twelve districts. Each is tied to a landform and has a growth rule (what it attracts, why it sits there).
- **Plots.** Buildings snap to the slope with a plinth, terrace pad or cut-and-fill, chosen by slope class, and face the nearest footpath.
- **Heightmap.** Hybrid: a hand-authored vector description (ridge lines, plateaus, river splines, flat pads) baked once into a 2 m grid (about 32,000 vertices) and shipped as data. No runtime noise, so it is deterministic.
- **Growth from a hamlet.** The game opens as a small hamlet (one builder, a mason, farmers) and the city grows between its essentials by a defined algorithm with metrics to prove it is organic (section 16).
- **Second layer.** Long after the first houses, aqueducts form. Arches and aqueduct decks carry walkways, then markets, then homes, until the city is a layered, organic scaffolding. Section 13 covers triggers, routing, stages, costs, limits and the light and view rules that stop it from smothering the city.

What I kept so nothing already built breaks: the shelf stays at height 0, the plaza stays at (0, -66), and the house, caves, mason's yard, bakery and sawpit stay where they are.

## 1. What is wrong with the current hill

| Fact (from `base.html`) | Effect |
| --- | --- |
| `hT()` makes every riser a flat 7 m step, from a single formula with a mild sine wobble | All five terraces read as one wall. Nothing varies from west to east |
| Everything with z greater than -88 is exactly 0 | A 90 m deep flat shelf, no landform until the hill |
| Hill is one smooth ramp scaled by a cosine across x | No valley, ridge, spur, gorge or plateau, so no reason for a district to be anywhere |
| Rivers exist only inside caves | The player never sees water in the open |
| Quarry, sawpit and fields sit on flat ground with no terrain reason | Works feel pasted on |

## 2. Design rules

1. **Land first, then people.** The terrain is authored. The city grows into it and never reshapes it by more than a pad and a retaining wall (rule 5).
2. **Every district has a reason.** A district exists where a landform gives it something (water, view, shelter, flat ground, stone).
3. **No grid, no planned streets.** Footpaths still wear in. The land only shapes where walkers want to go (slope cost, section 9).
4. **Nothing built is thrown away.** The shelf, plaza, house and caves keep their coordinates.
5. **Terraforming is small.** A building may move ground by at most 1.5 m (TG) under its pad. Bigger gaps are filled by a plinth or retaining wall made of bricks, laid by the builders.
6. **Determinism.** The baked heightmap and all plot choices come from seeded data (sim spec 10.7).
7. **Gentle failure.** Water and weather close paths for a while. They never destroy a house.

## 3. World frame

North is up the hill (negative z). The sea is south (positive z).

| Item | Now | Proposed |
| --- | --- | --- |
| World box | x -170 to 170, z -230 to 0 (340 by 230 m) | x -200 to 200, z -300 to 20 (400 by 320 m) |
| Highest ground | about 37 m (five terraces) | Crown shelf 40 m, wild North Ridge wall 66 m (backdrop, unbuildable) |
| Heightfield | 171 by 116 cells, 2 m | 201 by 161 cells, 2 m (32,361 vertices) |
| Sea edge | z = 0 | cliff edge at about z = 8, wavy with coves, drop of 14 m |

## 4. Landforms

Coordinates are game coordinates. Heights are metres above the shelf. All shapes and sizes are TG until the map is painted by hand.

| Landform | Where | Height and size | Character | What sits there |
| --- | --- | --- | --- | --- |
| Sea Terrace (shelf) | z 8 to -35, whole width | 0 m, flat, 43 m deep | Promenade, sea cliff with coves | Player's house (10, -16), mason's yard (-46, -30), bakery, cave mouths, Shelf Row |
| Great Bowl | centre, z -35 to -110, x -60 to 60 | 0 to 3 m floor, ringed by spurs | Amphitheatre valley opening to the sea | The Bazaar (0, -66), Bazaar Ring |
| West Spur | ridge from (-35, -190) down to (-108, -42) | 38 m at the root falling to 5 m at the headland | Long spine with ledges on its flanks | Scholars' plateau (22 m), Hollow of Echoes cave |
| East Spur | ridge from (42, -195) down to (60, -58) | 34 m falling to 4 m | Shorter and steeper, cliffy east face | Seers' terrace (12 m), Hillside Homes East |
| Crown massif | centre, z -140 to -230 | Crown shelf flat at 40 m | Wide rounded mass with a flat shelf ring on top | Great Diviner Tower, Crown Court, Starfall spring and grotto |
| Murmur Gorge | spring (84, -222) to the Swallow (22, -24) | 5 to 9 m wide, up to 12 m deep in the middle reach | River cut that opens out south of the East Spur | River, bridges, Lantern Niche shrine, Gorge Rim district |
| Windmill Plateau | (122, -95) | 13 m, 60 m across, clamped flat | Wind-swept, cliff edge to the gorge | Mill (112, -82) |
| Quarry hills | west, ridge from (-205, -110) to (-110, -290) | 40 to 48 m | Stone benches, cut in steps | Quarry (-128, -150), quarry road |
| Cypress Hollow | (-118, -72) | 3 to 8 m, sheltered west cleft | Trees, damp ground | Sawpit (-112, -58), timber district |
| East Meadow | x 88 to 170, z -10 to -62 | 0 to 3 m, gentle | Alluvial flat beside the river | Wheat fields, farm lanes |
| North Ridge | z below -240 | 30 to 66 m | Unclimbable skyline wall | Nothing built. Sky, birds, comets behind the Crown |

Ledges: on the flanks of both spurs, bands of 6 m steps appear only where a noise mask says so (about a third of the flank, TG). This replaces the current wall-to-wall terracing. See the sections sketch.

## 5. Water

- **Murmur spring** rises at (84, -222), 30 m up, and runs down the gorge. In the hills the gorge bed falls fast (waterfalls at two steps, TG). South of the East Spur it opens and slows through the Murmur Bend, passes below the bakery, and drops into **the Swallow**, a sinkhole at about (22, -24) beside the house. Below it is the existing Murmur cave. The seers' gauge pillar and bell stay in the cave. A second gauge marker stands at the Swallow.
- **Deep Roar** stays underground. Its only surface signs are a blow-hole near (-90, -12) that breathes mist when the river runs Swift or Torrent, and a sea-cave waterfall below the west cliff.
- **Flow steps on the surface river.** The four steps (Still, Steady, Swift, Torrent) set the water level in the gorge: bed plus 0.3, 0.6, 1.0, 1.6 m (TG). At Torrent the Bend ford closes for the day and walkers use the bridge. Nothing is destroyed.
- **Why a visible river.** It gives the skyline a bright line, a reason for bridges, a place for mills later, and the Aqueduct (section 13) a visible source.
- **Aqueduct fit.** The gorge bed falls from about 30 m at the spring to about 4 m at the Bend, so a weir at about 8 m (TG) can feed a level channel that reaches the Bowl high above the floor. That height is what makes the arches tall near town and low in the hills.

## 6. Cave shrines

Detailed shrine content lives on Content: Cave Shrines. This section only places them in the land.

Shrines are shallow rooms (6 to 10 m deep) cut into cliff faces. No tunnels, as decided for footpaths. Reached by a ledge path and, for the gorge, a bridge.

| Shrine | Where | Landform reason | Used for |
| --- | --- | --- | --- |
| Murmur cave (exists) | under the shelf, (2, -7), 20 m down | The Swallow feeds it | Gauge pillar, bell, paddle wheel |
| Deep Roar cave (exists) | (-88, -7), 40 m down | West sea cliff | Second river, blow-hole |
| Hollow of Echoes | West Spur face, (-92, -95) | North-facing rock wall in Cypress Hollow | Scholars' recitation, echo puzzle |
| Lantern Niche | gorge wall, (90, -130) | Reached over the bridge | Seers' lamp rite, flow-step offerings |
| Starfall Grotto | below the Crown shelf, (12, -168) | Starfall spring emerges here | Court shrine, comet watching, source of Trunk B |

## 7. Districts and growth rules

Each district has an affinity, and the siting score (below) turns affinity into placement. The existing station ladder (10A.3) decides who lives where, so Hands live near the yards and Court on the Crown.

| District | Landform | What clusters | Why there | Growth rule |
| --- | --- | --- | --- | --- |
| Bazaar Ring | Great Bowl floor | Shops, inns, guild halls, Wardens' hall (Keepers, Trades) | Flat, central, every path meets here | Fills first, densest. Low (2 to 3 floors). Keeps the plaza clear (r 27) and a ring road at r 32 to 34 |
| Shelf Row | Sea Terrace | Houses of Trades and Hands, fish stalls, the player's house, mason's yard | Flat, sea air, near the yards | Strung along the promenade. Towers forbidden within 25 m of the cliff edge (wind), so it stays low |
| Hillside Homes | Lower spur flanks, 8 to 25 percent slope | Stacked houses on pads, reached by stairs | Gentle slopes with views to the sea | Grow up the slope by contour rows. Each row sits above the last, so every house keeps a sea view |
| West Spur: Scholars | Spur plateau, 22 m | Archive, lecture halls, copyists | Quiet, high, sunset view west | Needs a stair or switchback to exist first. Towers on the crest |
| East Spur: Seers | Spur terrace, 12 m and crest | Seer towers, river-reading, observatories | Sight lines down the gorge | Tall towers prefer the crest (convexity score). Face the gorge |
| Gorge Rim | Top edge of the gorge | Mills later, bathhouses, bridges, cisterns | Water and drama | Only on ground over 3 m from the edge. Bridges pull houses to the crossing |
| Crown Court | Crown shelf | Court, Great Diviner Tower, Court quarters | Highest flat ground | Court-station only. Tower sits on the axis |
| Cypress Hollow | West cleft | Sawyers, carpenters, timber stores | Trees, damp, away from the Bazaar | Grows along the quarry road and the sawpit |
| Quarry | Quarry hills | Quarriers, cutting benches, rough stone heaps | Stone | Benches cut downward in 6 m steps |
| East Meadow | Alluvial flat | Farms, field lanes, granary | Flat soil beside water | Fields before houses. Houses only at lane ends |
| Windmill Plateau | East plateau | Mill, millers, a few homes | Wind | Mill stays on the cliff edge, homes behind |
| Works edge | Between yards and Bowl | Mason's yard, bakery, stores | Short carry to sites | Stay where they are. Heaps shown on the paths |

### Siting score

Candidate lots are scored (extends sim spec 8.4). Weights are TG.

`score = 3.0·pathFrontage + 2.0·districtAffinity + 1.5·flatness + 1.5·view + 1.0·neighbourCluster + 1.0·shelter − 2.0·shadowPenalty − 4.0·corridorPenalty − 6.0·waterEdgePenalty`

- **districtAffinity**: 1.0 inside the building's home district, 0.4 in the next one, 0 elsewhere.
- **view**: how far the lot sees towards the sea or the gorge over the buildings in front, using the heightfield and existing roofs.
- **neighbourCluster**: number of finished buildings within 18 m, capped at 5, so lots clump into hamlets.
- **shelter**: low in the wind path (shelf and plateau edges score low).
- **shadowPenalty**: share of the lot's neighbours it would put in noon shade (section 11).
- **corridorPenalty**: inside a view corridor above the height cap (section 10).
- **waterEdgePenalty**: within 3 m of the gorge edge.

Growth order: Bazaar Ring and Shelf Row first, then lower Hillside Homes, then Gorge Rim and spurs, then Crown. Rule: a new district opens only when its access path reaches tier 2 (gravel) so houses never appear where nobody walks.

## 8. The Bazaar in the terrain

The Bazaar is in a separate design thread. This page treats it as an input: centre (0, -66), plaza radius 27 m (TG, from the current build), twelve spokes, three arched gates. Anything the Bazaar design changes inside r 34 does not alter this layout.

- The plaza sits in the middle of the Great Bowl and is dished 0.4 m (TG) so rain and the water rite pool there.
- The Bowl's spurs funnel toward it. The grand axis (x = 0, 8 m wide) climbs from the shelf through the Bazaar to the Crown in switchbacked flights, never steeper than 25 percent (TG).
- Gates face the three natural approaches: south (axis from the shelf), west (Spur road) and east (Murmur Bend bridge).
- A ring road at r 32 to 34 is reserved so a raised ring walk can grow there in the second layer.

## 9. Footpaths on the terrain

The footpath rules are unchanged (free routing, seeded wear, builders pave crucial paths). The terrain adds a cost and a few terrain-made structures.

- **Slope cost.** Step cost = distance × (1 + 6·max(0, slope − 0.12)²) (TG). Walkers prefer 12 percent or less, tolerate to 25 percent, avoid beyond that. That alone produces switchbacks and contour roads.
- **Stairs.** A path segment steeper than 28 percent (TG) becomes steps once it reaches tier 2. Builders cut and lay the steps and they appear as a paving job.
- **Cliffs.** Cells over 45 percent are impassable. A ladder may be placed by builders on a short drop (under 4 m) if traffic is high.
- **Gorge.** Cost is high across water, so crossings concentrate where the gorge is narrowest. When crossing traffic passes a threshold (TG, 40 trips a day) NPC builders raise a **footbridge** there. Bridges may cross the cliff stair, per the footpath decisions. The Bend ford stays a stepping-stone ford.
- **Desire lines.** Nothing is pre-drawn. The sketch shows likely starting lines only.
- **Sim cost.** The path grid grows from 19,600 to 32,300 cells (about 65 percent). Use the flow-field approach already in sim spec 10.4.

## 10. Plots, slope snapping and foundations

### 10.1 What a plot is

A plot is `{id, cx, cz, yaw, w, d, class, district, padY, foundation}`. It is created when the siting score picks a lot and removed when the building is finished and baked. The plot owns a footprint rectangle (w by d) and the ground under it.

### 10.2 Steps

1. **Candidate.** Take a candidate point beside a path (tier 1 or more) that scores well (section 7).
2. **Orientation.** Face the door to the path. Then rotate the long side toward the nearest contour direction, limited to 25 degrees from the door-path line, so houses follow slopes. Snap yaw to 5 degree steps for variety (TG).
3. **Sample.** Read the heightfield at the four corners, the middle and four edge midpoints.
4. **Classify** by slope across the footprint:

| Slope class | Across footprint | Foundation | Terraforming | Looks like |
| --- | --- | --- | --- | --- |
| Flat | under 8 percent | Plinth of 1 to 2 courses | none | Normal house |
| Gentle | 8 to 25 percent | Terrace pad plus uphill retaining wall | cut up to 1.5 m uphill, fill up to 1.5 m downhill (TG) | Stepped garden, one retaining wall |
| Steep | 25 to 45 percent | Cut and fill into a plinth, stair beside | pad at the median height, wall on the downhill side up to 3 m | House stands on a stone base, stairs along it |
| Cliff | over 45 percent | Not allowed, except cave-front and cliff-hung types | none | Shrines, gate houses, bridge piers |

5. **Pad height** = median of the nine samples, then clamped so no corner is more than 3 m above or below it (else the plot is rejected).
6. **Reject** if: slope class is Cliff; the pad touches tier 2 or above paving; the plot overlaps a reserved area; the plot is inside a corridor's height cap (section 11); or the retaining wall would exceed 3 m.
7. **Reserve.** Mark the plot and its 1.5 m apron so nobody else uses it.

### 10.3 Builders and bricks

Foundation courses are laid like any course. A tall plinth or retaining wall adds bricks and building days. Cost in bricks is the plinth volume, so a steep plot is slower and dearer, which is why Hillside Homes arrive after the shelf fills (the economy decides, not a rule).

### 10.4 Terrain edits

The heightfield stores a delta layer (Int16 in centimetres per cell, 64 KB). A new pad writes its flattened area and a 3 m blend skirt, then the affected chunks (16 by 16 cells) rebuild. Pads can be raised or cut by 1.5 m (TG), never more. The delta layer is saved with the save file, so loading never replays history. Baked buildings do not move.

### 10.5 Variation

Plot width and depth come from the building type, then a ±10 percent seeded wobble. Roof and door sides are chosen by the seed so rows are never identical.

## 11. View corridors, skyline and light (first layer)

Five protected corridors. Each is a wedge with a soft height cap: buildings inside may not rise above the sight line to the target. Siting applies `corridorPenalty`, and the plot check rejects a building that breaks a cap.

| ID | From | To | Width | Cap |
| --- | --- | --- | --- | --- |
| V1 | Sea approach and promenade (0, 8) | Crown tower (0, -185) | 14 degrees | Lowest roof line stepping up with the ground |
| V2 | Plaza (0, -66) | Crown tower | 20 degrees | Same |
| V3 | The Swallow bridge | Gorge and its waterfalls | 18 degrees | 9 m above the ground |
| V4 | Scholars' plateau | Sunset sea to the west | 36 degrees | 6 m above the pad |
| V5 | Seers' terrace | Down the gorge to the sea | 28 degrees | 6 m above the pad |

Skyline rules:

- **Step up to the Crown.** The height cap grows with elevation, so the silhouette from the sea is a staircase rising to the Great Diviner Tower.
- **Towers on crests.** Tall diviner towers score highly on convex ground (spur crests) and near zero in hollows.
- **Cliff-edge rule.** No building over 12 m within 25 m of the sea edge (TG).
- **Two or three colour clusters.** Each district gets an accent from the Figma style guide so the skyline is legible.

## 12. Heightmap recommendation and performance budget

### 12.1 Options

| Option | Pros | Cons |
| --- | --- | --- |
| Pure procedural noise | Tiny, endless | Looks generic, no designed ridges or gorge, hard to place the Bazaar |
| Hand-painted heightmap PNG | Full control | Large, blurry at 2 m, hard to edit river and pad edits |
| **Hybrid (recommended)** | Control where it matters, texture from noise | Needs a small bake tool |

### 12.2 Pipeline (hybrid)

1. **Author** a short JSON: ridge polylines with width and height ends, blobs, flat pads (plaza, shelf, plateaus, quarry benches, Crown shelf), river polylines with depth profile, sinkhole, cliff line, mask for ledges.
2. **Bake** offline in a Node or Python script (a prototype is in `proto-heightfield.py`): domain-warp, combine with smooth maximum, carve river and gorge, flatten pads with 8 to 14 m blends, add ridged detail noise of at most 2 m (TG).
3. **Ship** the baked result as 16-bit data (about 65 KB, base64 about 90 KB) inside the HTML. No runtime noise, so identical on every machine.
4. **Runtime** builds the mesh in chunks of 16 by 16 cells.

The prototype shown in the sketches is a rough machine-made version of step 2. Shapes are illustrative. The real map should be tuned by hand against the Figma mood board.

### 12.3 Budget (all TG)

| Item | Current | Proposed | Note |
| --- | --- | --- | --- |
| World | 340 by 230 m | 400 by 320 m | 1.6 times the area |
| Terrain vertices | 19,836 | 32,361 | one 2 m grid |
| Terrain triangles | about 39,000 | about 64,000 full, about 36,000 with distance LOD | 4 m cells beyond 120 m |
| Terrain chunks | 1 mesh | about 130 chunks of 32 m | frustum culled, at most 40 draw calls visible |
| Ground texture | 2,040 by 1,380 canvas repainted for paths | 1,200 by 960 path canvas (3 px per m) plus tiled detail layers (grass, rock, gravel, cobble) | less memory, sharper close up |
| Height delta layer | none | 201 by 161 Int16 (64 KB) | saves with the game |
| Slope and class grid | computed ad hoc | one baked grid, 32,361 bytes | used by siting and paths |
| Retaining walls | placed per cell at load | merged per chunk | slope over 3 only where buildings stand |
| Rocks and cliff props | none | instanced, at most 600 | one draw call |
| Trees | few | instanced, at most 6,000 | cypress groves, one draw call |
| Water | caves only | gorge ribbon, about 2,000 triangles | flow shader reuses the cave one |
| Heightfield bake at load | n/a | under 30 ms (TG) | from 90 KB data |

Target stays 60 fps on a mid-range laptop (sim spec 0). If a frame budget breaks, drop in this order: tree count, distance LOD to 6 m cells, path canvas to 2 px per m.

## 13. The second layer: aqueducts and the scaffolding city

Forest's long-term rule: aqueducts form, then arches and aqueducts grow into a second layer on top of the first, until the city is a multifaceted, organic, scaffolding city. This section is that rule as a design.

### 13.1 Why it fits the land

The Murmur weir sits at about 8 m on the gorge. A channel must fall by only about 0.4 percent (TG), so it stays nearly level while the ground drops toward the Bowl. The arches therefore start low in the hills and tower over the town: the classic aqueduct picture, and the first part of the second layer. A second source, the Starfall spring at the Crown, gives **Trunk B**, which runs down the West Spur crest.

### 13.2 Triggers

Stage 1 (first aqueduct, Trunk A) starts when all of these hold (TG numbers):

| Trigger | Condition |
| --- | --- |
| Water demand | town population is 220 or more and the water-demand index (people ÷ well and cistern capacity) is above 1.0 for 3 game days |
| Distance | at least 30 percent of households walk more than 90 m to fresh water |
| Wealth | the Water Fund holds at least 40 percent of the trunk's cost, or the Seers' reading income covers it within 20 days |
| Order | the Bazaar is finished and the Murmur Bend path is at tier 3 (cobbles) |

Later stages use the same demand and distance measures plus a **density** trigger (second tier needs 60 finished buildings within 40 m of the span) and a **prosperity** trigger (wage index above 1.1 for 20 days, 10A.10). Seers or the Wardens may veto a route that blocks a corridor (a story event, not a hard stop).

The Water Fund is a new sub-account of the Crown Chest (alongside Hearth Fund, Granary Reserve and Tower Fund in 10A.2). It is filled by a water rate of 1 dr per connected household per day (TG), plus a share of reading fees. This needs adding to the money spec.

### 13.3 Routing

Spans are routed by the same planner that routes footpaths, on a 3D cost field:

- **Start** at a weir or spring. **End** at a cistern near the district that needs water.
- **Gradient** monotonic down from the intake, 0.4 percent (TG). Arch height = channel height − ground height. Under 2 m: wall. 2 to 9 m: one tier of arches. Over 9 m: a second tier.
- **Piers** sit on non-path ground. If a pier would land on paving (tier 3 or above) or inside a reserved area, it shifts up to 3 m sideways, else the span grows to a 10 m long span, else the route is rejected.
- **Over footpaths:** clearance of at least 4.5 m, so arches are walk-through gates.
- **Over buildings:** only over roofs with at least 3 m clearance. Houses are never demolished for a route. Route around instead.
- **Reserved ground:** no pier inside the plaza (r 27), the player's garden or the works yards.
- **Prefer** contour lines, existing paths and gorge edges so the lines look inevitable.

### 13.4 What the second layer carries

Stages are cumulative. The sketch shows them side by side.

| Stage | Look | Carries | Rough day (TG) |
| --- | --- | --- | --- |
| 0 | Footpaths and houses on the ground | Nothing above ground | day 1 to 60 |
| 1 | Trunk A: a single arcade with an open water channel | Water, and a walkable top where the channel is covered | day 60 to 120 |
| 2 | Arms, cisterns, bridges and covered walks under the arches | Water to Shelf Row, Scholars, Cypress Hollow; shaded stalls under arches | day 120 to 200 |
| 3 | Second deck on the arches, stair towers, market galleries | Market galleries, ring walk round the Bazaar, stairs and lifts | day 200 to 320 |
| 4 | Stacked decks, homes on spans, rope bridges, lift towers | Homes for Keepers and Tower and Guild, workshops, bridges to the Crown | day 320 on |

The Bazaar thread's stalls can later list gallery rows as extra stall spaces.

### 13.5 Builder jobs and costs (dr, spec v1.2)

Wages from 10A.4: mason or builder 9 dr a day, porter or paver 6 dr, hod of 10 bricks 3 dr. All costs are TG and need to be reconciled with the Bazaar and economy threads.

| Job | Rough size | Cost (dr) | Notes |
| --- | --- | --- | --- |
| Weir and settling basin | 1 site | 1,800 | Quarriers and masons, 12 builder days |
| Arcade bay, ground tier | 6 m span, about 800 bricks, 9 builder days, 6 porter days | about 360 (240 bricks, 81 builders, 36 porters) | about 60 dr per metre |
| Second tier bay | 6 m span, about 700 bricks | about 310 | Built only after the tier below stands |
| Channel lining | per bay | 40 | |
| Public cistern | 40 m³ | 1,200 | Also a fountain |
| Stair or lift tower | 1 site | 900 (lift windlass +300) | Builders above 4 m get +1 dr a day |
| Market gallery | 6 by 12 m on a deck | 1,100 | Rents out stall rooms |
| Deck home | 5 by 8 m on a deck | 900 | |
| Rope bridge | per span | 150 | Cheap, wears out, rebuilt gently |
| Trunk A in full | 20 bays and weir | about 9,000 (90 rings) | Stage 1 |

Funding: the Water Fund first, then the Tower Fund by Crown decision (a Chancellor event). Builders are drawn from the normal steward pool, so a big aqueduct slows house building. That is the visible trade-off.

### 13.6 Structural limits

- Piers carry a maximum of three tiers (about 27 m). The player sees it as: a tier above stands only when the tier below is finished (the support rule in sim spec 7.5).
- Maximum span 8 m between piers, 10 m for a long span.
- Maximum deck width 6 m for walks, 12 m for galleries.
- A span needs a pier at least every 8 m. A missing pier (a half-built bay) shows a timber prop and closes the deck above.
- A Torrent day closes low decks near the water (no damage), and ropes bridges wobble.
- Active span sites at once: 2 (TG), counted inside the sim's 8 active sites and 60,000 loose bricks.

### 13.7 Not blocking light and views

The sun comes from the south, so decks throw shade uphill to the north. The ground there is higher, which helps, but the rules still need to be strict.

- **Corridors are sacred.** In V1 to V5 only a single open arcade up to 9 m may cross. No galleries or homes on top.
- **Light check.** When a route is proposed the game rasterises its shadow on the 2 m grid at four noon sun angles (summer, equinox, winter, low morning). A span is rejected or lowered if any inhabited plot loses more than 35 percent of its sun hours (TG).
- **Orientation.** Spans along the contour (east to west) are allowed only with a light gap every 24 m (an open bay with no deck above). Spans up the slope (north to south) are slim.
- **Coverage.** At most 45 percent of any 50 m cell is covered by decks (TG).
- **Open bays.** The second tier leaves every third bay open, so sun reaches the street.
- **Sunrise rule.** Lanterns on arches light the dark undersides at dusk, which also stops the city reading as a black mass at night.

### 13.8 Performance of the second layer

- Each finished bay is baked into the chunk's merged mesh like a house (outer faces only), at about 1,200 triangles per bay (TG). Loose bricks exist only on active sites.
- Distance LOD: past 150 m a bay becomes a 40-triangle silhouette with arch holes cut by alpha.
- Budget: at most 250,000 second-layer triangles in view, 12 draw calls per chunk, about 120 bays at stage 3 and 300 at stage 4 (TG). If over budget, the planner refuses to add more bays outside the player's current district (the player sees "the Archive is surveying"), never a hitch.
- Path cost: decks add walkable cells in a second layer of the path grid (one extra layer per tier, so at most 3). Pathfinding picks a layer through stair and lift nodes only, which is cheap.

## 14. Ranked build order

Rank follows dependency and value. Effort: S about a day, M a few days, L a week or more of the game thread.

| Rank | Item | Effort | Depends on | Why this rank |
| --- | --- | --- | --- | --- |
| 1 | Heightmap bake tool and baked data, new terrain chunks and slope shader | L | none | Everything sits on it. Keep the shelf at 0, plaza and house coordinates |
| 2 | Slope grid and plot snapping (section 10), foundations, delta layer | L | 1 | Buildings must stand on the new ground before anything else |
| 3 | Slope-aware path cost, stairs and switchbacks | M | 1 | Paths decide everything else, and are cheap once the grid exists |
| 4 | Move quarry, sawpit, mill and fields onto their landforms | M | 1 | Keeps the works connected to the new land |
| 5 | District affinity scoring and growth order | M | 2, 3 | Makes the city read as districts |
| 6 | Gorge river ribbon, the Swallow, flow-step water level | M | 1 | The visible river and Murmur Bend |
| 7 | Footbridges and fords | M | 3, 6 | Needs both the gorge and the path cost |
| 8 | View corridors and height caps | S | 2 | Mostly a penalty term and a plot check |
| 9 | Cave shrines (three new, two existing adjusted) | M | 1 | Each is S, but the set needs interior art |
| 10 | Bazaar dish, gates, ring road (with the Bazaar thread) | S | 1 | Small, but waits for the Bazaar design |
| 11 | Terrain props, trees, rocks, distance LOD pass | M | 1 | Performance and look |
| 12 | Water Fund, demand triggers, aqueduct stage 1 (Trunk A) | L | 2, 6, money spec | First part of the second layer |
| 13 | Aqueduct stages 2 and 3 (arms, cisterns, second deck, galleries, light check) | L | 12 | Needs the planner and the light check |
| 14 | Stage 4 (deck homes, rope bridges, lifts, 3D path layers) | L | 13 | Last, needs the performance budget proven |

## 15. Assumptions and open decisions

- **Assumed**: keeping the plaza, shelf, house, caves, mason's yard, bakery and sawpit exactly where they are. The Murmur Bend and Swallow positions near the house and bakery need a check against the cave geometry.
- **Assumed**: the aqueduct is fed by the Murmur weir and Starfall spring. The decision on whether the Deep Roar ever surfaces is left open.
- **For Forest**: how steep may the grand axis stair be? I used 25 percent with switchbacks. A truly straight stair would need a 40 percent ramp, which loses the organic look.
- **For Forest**: should the player be able to veto an aqueduct route that breaks a view corridor? I assumed seers and wardens veto, not the player.
- **Open from other threads**: can the player demolish a paved path (I recommended yes), and the Bazaar's final size.
- **Reconcile**: aqueduct costs with the economy spec, and the Water Fund with 10A.2.
- **Honesty note**: the sketches come from a quick machine-made prototype heightfield. They show the idea and the proportions. The final map is hand-tuned.

## 16. Growth algorithm: the city lays itself out

Forest's intent: the game starts with only the essentials, and everything else grows in the spaces between them, led by footpaths, need and terrain, never by a fixed plan. The prototype `growth-sim.py` in this folder runs a simplified version of the algorithm below on the prototype terrain and measures it. Where a number comes from that prototype it says so. All other numbers are TG.

### 16.1 The opening hamlet

The game starts as a small hamlet with one builder. The live game (v10) starts with 65 buildings and 71 townsfolk, so this is a change to its opening state. The game-code thread needs to remove the pre-built town and seed the hamlet.

| Essential | Where | Why there | Standing on day 1 |
| --- | --- | --- | --- |
| Player's house | (10, -16), shelf | Already built, beside the Swallow | Yes |
| The Swallow (well and gauge) | (22, -24) | Water. The first seer reads the river here | Gauge pillar and a stone kerb |
| Mason's yard | (-46, -30), shelf | Stone work. Heaps on the path | Open yard and a shed |
| Stone ledge | (-100, -44), West Spur headland | A small surface outcrop 60 m from the yard, hand-quarried until the real quarry opens | Marker only, rough stone stock |
| Clay oven (bakery) | (30, -42) | Bread, the first need | Oven under a lean-to |
| First field | (92, -30), East Meadow | Wheat. One plot of eight | Ploughed plot |
| Two hovels | beside the path between the house and the yard | Beds for workers | Two small hovels |
| The Green | (0, -66), future Bazaar site | An open common with a cairn. Nothing built inside r 27 | Reserved ground only |
| Promenade gate | (0, 4) | The way in from the sea | A path end |

People on day 1 (11, TG): the one builder, one mason, one quarrier, two farmers, one baker, one porter, one junior seer at the gauge, Selvari the guide, the player, and one child of the farmers.

Starting stock (TG): 150 dressed stone, 40 beams, 30 bread. That is enough for the first two buildings, so the builder is never idle but is slow. Everything else comes from the yards.

The first paths are only the lines between these essentials: house to Swallow, house to yard, house to oven, house to field, house to gate. Nothing else exists.

### 16.2 Growth stages: they happen, they are not scheduled

There is no stage script. "Hamlet", "village" and "town" are only names we give the city afterwards, by how many people and buildings it has. Nothing in the game switches on at a building count or a day number. Every milestone fires when the city's own state says it should: a need nobody can meet, stock running out, people with no beds, a trade with no workshop. Run the same game with a different seed and it grows differently: a different day for the second builder, a different order for the sawpit, quarry, windmill, Bazaar and Crown road, and a different street plan.

| Milestone | Eligible when (state, all TG) | What it opens |
| --- | --- | --- |
| More builders | Open sites have waited for a builder for 6 days, a bed is free, bread is spare, and builders are fewer than 1 plus population divided by 7. An apprentice or immigrant arrives 5 to 15 days later | One more site at a time. The mason can take an apprentice, which is the story of the second builder |
| Sawpit | Beam stock is under 10 and at least two buildings are done | Timber supply, workshops |
| Real quarry | Dressed stone is under 40 and the hand-quarried ledge cannot keep up | Stone for bigger buildings |
| Second field and windmill | Population is above 90 percent of what the bread supply feeds | Flour, more bread, farmers |
| Bazaar circle | At least four workshops or shops, 100 or more people, the mill working and the road from the Green to the oven worn to tier 2 | The circle is laid in stages, shops and inns appear around it |
| Shops, inns, villas | Coin and footfall exist (spec 10A) and Keepers want better homes | Station 3 buildings |
| Shrine paths | Seers or pilgrims ask for them and a path already runs near | Hollow of Echoes, Lantern Niche |
| Seer towers | Seers' rank and reading income allow it | Tall towers on convex ground |
| Crown road and court | Three villas and a working Bazaar | Crown Court |
| Great Diviner Tower | Tower Fund full, enough people, Crown road at tier 3 | The Tower |
| Aqueduct stage 1 | The triggers in section 13.2 | The second layer |

**Stall guard.** If nothing has progressed for 8 days because a producer is missing, the steward opens that producer. Without this guard, 12 of 30 toy runs stalled for good (the sawpit never opened because too few buildings were finished). A real game must not do that.

**How much it varies.** A toy model (`timeline-sim.py` in this folder) fires these milestones from state with random river flow, harvests and arrivals. Across 30 seeds it gave different results every time (all TG, and its population is smaller than the 2,000 target, so read the spread, not the numbers):

| Event | Median day | Range over 30 seeds |
| --- | --- | --- |
| Second builder | 33 | 11 to 81 |
| Sawpit | 32 | 25 to 43 |
| Real quarry | 63 | 42 to 114 |
| Windmill and second field | 141 | 106 to 192 |
| Bazaar circle | 267 | 227 to 316 |
| Crown road | 351 | 281 to 438 |
| Buildings finished by day 100 | 13 | 6 to 21 |
| Buildings finished by day 400 | 137 | 119 to 146 |

The order of events differed in 29 of 30 runs (counting builder arrivals). In the median run the Bazaar circle appears around day 267, about 36 real hours at normal speed.

The prototype pictures in `growth-sim.py` use fixed building counts only to take snapshots at 8, 40 and 150 buildings. They are not stages the game will follow.

### 16.2b Foundational buildings: a chance on every new building

Forest's rule: other foundational, functional buildings are built progressively. Every new building has a chance of being one of them, and when one is completed it unlocks new functionality for the city and its residents. The conditions in the table of 16.2 are the **eligibility** conditions: they say when a building can appear. This section says how it actually arrives.

| Foundational building | Eligible when (state, TG) | Unlocks for the city | What residents get |
| --- | --- | --- | --- |
| Sawpit | Beam stock under 10 | Beams from logs, carpenters, timber buildings | Sawyer and carpenter jobs |
| Quarry | Dressed stone under 40 and the ledge cannot keep up | Big stone, taller and larger buildings | Quarrier jobs, stone for the mason |
| Windmill and second field | Population above 90 percent of what bread feeds | Flour, more bread, larger population cap | Miller and farmer jobs, less hunger |
| Blacksmith | At least 3 builders and population 40 or more | Tools: builders work about 10 percent faster, repairs, ironwork on gates and lifts | A smith arrives, smith quests, tool trade |
| Artificer's workshop | A blacksmith, one seer, population 120 or more | Windlasses, lift towers, gauge and armillary parts, the engineering for aqueducts (section 13) | Artificer jobs, instrument shop |
| Granary | Population 60 or more and a bread shortfall seen twice | Bread reserve that blunts bad harvests | Fewer hungry days |
| Market Ring (Bazaar circle) | Four workshops or shops, 100 people, the mill working, the Green road at tier 2 | Shops, stalls, coin trade (spec 10A) | Merchants arrive, prices, haggling |
| Seers' tower | A gauge, one seer, reading income | River readings for sale, forecasts a day ahead | Seer jobs, omens in town |
| Temple of the Rising Water (one per city) | A seers' tower stands, population 120 or more, and the road to the Seers' district at tier 3 | Rising-water rites when the river changes step, blessing of readings, pilgrim season, offerings and festivals (Calendar) | Priests and pilgrims arrive, pilgrim lodging, festival days. Best site: the East Spur terrace (12 m), facing down the gorge (view V5) |
| Archive and college | Population 150 or more and a seers' tower | Scholars, codex, faster learning of trades | Scholar jobs, lectures |
| Wardens' hall | Population 100 or more and a market | Watch, night lanterns, Torrent closures managed | Warden jobs, safer streets |
| Fishers' Quay (FM11, fishing.md) | Population 100 or more, the Promenade gate path at tier 2 or better, a Cliff Hoist or Cove Stair site, and either a Net Loft exists or bread cover has been under 1.5 days twice | Boats and sea fishing, fish landing and ice, a fish price board, the Quay Grill | Fisher, boatman, boatwright and roper jobs, fish stalls on Shelf Row, a new smell on the promenade |
| Pale Lodge (Court house, castle stage C0) | Population 300 or more, three villas and a working market, a Wardens' hall and the Steward's Office running, 12 days of Court payroll in the Crown Chest, Crown road at tier 3 | Crown road, tithe and laws, Crown Chest funds, the Court's festivals, the Crown Works project | The Queen and court officers arrive, Court jobs |
| Crown Works (castle stages C1 to C8) | The Lodge stands, then each stage has its own state gate, not a chance roll | The castle, one part at a time | Knights, guards, stable hands, gardeners, royal household, tolls and patrols |
| Great Diviner Tower | Tower Fund full, the Pale Lodge stands, enough people | The Tower and the largest readings | The city's crown, new quests |

The castle is designed on its own page (`/mnt/project-files/oort-design/castle.md`) and replaces the single Court row above. The Pale Lodge arrives like any foundational building (the chance rule below). The walled castle, the Crown Works, then grows in stages gated on city state: C1 survey and first ring from about 360 people, C2 wall runs and towers from 450 (8 wardens and stone in stock), C3 hall and kitchens from 500, C4 quarters and the stable yard from 550, C5 palace wings from 650, C6 garden from 700, and optional parts when surplus allows. The Works draws at most 35 percent of the Crown's surplus and at most 25 percent of the builders. Adopted defaults: the seers' Tower stays outside the walls with a Seers' Gate, and the garden is public on Garden Days. Footprint is the Crown shelf and its shoulders, with the stables outside the walls as in 16.4.

The Fishers' Quay is designed on `/mnt/project-files/oort-design/fishing.md` (4.3). Its chance weight is fish demand not met divided by days waited. It sits in a cove of the sea cliff near the Promenade gate (0, 4), below Shelf Row, joined to the shelf by a switchback Cove Stair (about 12 m drop) and a Cliff Hoist, so it needs the cove terrain, not a normal plot; it is the one foundational building sited on the sea cliff. Before it stands the hamlet fishes only the river. The river Fishing Stage is an ordinary building (a river bank cell with 1 m or deeper pool and a path within 20 m, East Meadow reach or the Bend), not on this list.

The names come from the existing design and game. The blacksmith and artificer rows need checking against the smith and artificer content already written.

**How the chance works** (all TG):

1. A site is about to start. If at least one foundational building is eligible, roll.
2. The chance is `p = min(1, 6% + 5% × n)`, where `n` is the number of ordinary buildings started since the last foundational one, counting only while something was eligible. Nothing eligible means no roll and no counting.
3. On success, choose one eligible building at random, weighted by how badly it is needed (shortage size times how long it has waited). Reset `n` to 0.
4. **Pity cap:** at `n = 16` the roll is forced to succeed. A prototype of this rule over 20,000 runs gave on average 5.1 ordinary buildings between foundational ones, with the 5th to 95th percentile at 1 to 10 and a longest gap of 16.
5. **Stall guard:** if a needed producer has been missing for 8 days, the building is forced at once and ignores the chance (16.2).
6. A foundational site follows the same siting rules as any other (16.3 to 16.6), in its natural district, and takes the next free builder slot.
7. All rolls use the named seeded stream `foundational`, so the same seed gives the same city and a different seed gives a different order.

No day number appears anywhere. Eligibility comes from city state, and luck decides the moment.

**What the player and residents see** when one is completed:

- The builders ring a bell and a short "New in town" card names the building and says in plain words what changed ("Builders work about 10 percent faster"). It never blocks play.
- A journal entry and a map marker are added.
- The change shows at once: the smithy smokes, the sawpit buzzes, the mill sails turn, lanterns are lit that dusk.
- Residents bark about it for three game days, take new jobs, and new arrivals walk in over the next 5 to 15 days.
- If two complete on the same day, their cards queue. The function still switches on at once. In the opening game the Tutorial and Onboarding pacing (one new system per 3 days) only affects how cards are shown, not when the building works.

**Tests** (add to 16.9): the gap between foundational buildings has mean 4 to 6 and never exceeds 16; none appears before its eligibility holds; the same seed gives the same sequence; no seed leaves an eligible building waiting past 16 ordinary buildings; the order differs between seeds.

### 16.3 The algorithm

The layout is made by four loops that already exist plus two new rules. No loop knows the final shape.

1. **Seed anchors.** The essentials in 16.1 are placed. Each anchor reserves ground (the plaza r 27, others r 3 to 6) and is a destination.
2. **Desire and wear.** Every person makes trips between a home, a workplace, the oven, the Swallow and the Green. Trips use the slope-aware A* (section 9) and add tread to every cell they cross. Tread at 6 or more is a visible path (tier 1). This is the footpath design already in the game.
3. **Need makes a building** (16.4). Each dawn the steward compares needs to the buildings standing and opens a site for the largest unmet need. The need picks the building type and the Station.
4. **Site choice** (16.5). The site is chosen along the frontage of paths that are already worn, never on open ground and never on a path.
5. **Pioneer paths.** About one dawn in three, a new desire line is drawn out to open ground that is close to the edge of town (within 45 m of a building, on gentle slope, not on a path) and scored by what the next building wants there. This makes new frontage so the town keeps spreading. Without it the prototype stalled once the old paths were full.
6. **Wear shapes the next round.** Paths that many people use are cheaper, so traffic gathers into trunks, and streets thicken where people walk. Quiet spurs fade (tread decay). This feeds back into step 4.

Pseudocode for one site (steps 3 to 4):

```text
need  = argmax over needs of (demand - supply) weighted by stage mix
type  = building type for need and Station (16.4)
best  = none
repeat 260 times:
    cell   = random path cell with tread >= 6
    tang   = path tangent at cell (from the blurred tread gradient)
    side   = random left or right
    size   = type size x lognormal(sigma 0.2) for width and depth
    setback= by density at that spot (16.5)
    pos    = cell + normal * (setback + depth/2)
    yaw    = facing the path + normal(0, 7 degrees)
    reject if: sea, steep (section 10), within 5 m of water edge, on or touching a path,
               on occupied ground, closer than the gap to a neighbour,
               tall type inside a view corridor, pad height spread over 3.2 m,
               or frontage run without a passage (16.6)
    score  = 2.0*affinity(type,pos) + 1.5*adjacency(type,pos) + 1.0*neighbours(<=5)/5 + 1.5*flatness + 0.6*random
keep the best; if none, try a house with more tries; else wait a day and add a pioneer path
after building: spur from its door to the hub (wear 6) and to its workplace (wear 3)
every 9th building: a shortcut path between two neighbours (makes loops)
```

### 16.4 Which building goes where (need and Station)

| Need signal | Opens | Station | Where it wants to be (affinity) |
| --- | --- | --- | --- |
| Workers have no bed | Hovel (4 beds) | 1 Hands | Close to the yards and the ledge or quarry (within about 55 m) |
| Trades without a home near work | House | 2 Trades | Between yards and the Green, moderate frontage |
| A workshop trade has no workshop (sawyer, miller, mason) | Workshop | 2 Trades | Beside its yard, on the supply path |
| Population above what the nearest oven and well supply | Oven, cistern, well | 2 | Near the Swallow and existing paths |
| Money and footfall are high (10A) | Shop, inn | 3 Keepers | On the Bazaar ring and the Green roads, within about 45 m |
| Keepers want a better house and views | Villa | 3 Keepers | On higher ground facing the sea, within about 140 m of the Crown |
| Seers or Archive need a tower | Tower | 4 Tower and Guild | On convex ground (spur crests), never in a view corridor |
| Court needs quarters | Court house | 5 Court | Crown shelf only |
| Knights need horses | Stables | 3 Keepers (Court service) | Just outside the castle or Court walls, on the flank or rear and downwind (the sea wind blows uphill from the south), within about 30 to 60 m of a gate. Royalty does not want the smell, but the knights need the horses close |

Stage mix (what the dice favour): hamlet is hovels 50 percent, houses 30, workshops 20. Village adds shops 12 and villas 9. Town adds towers 6 and more villas. Players see the mix change as the city matures.

**Producer adjacency (soft rule).** Processors and consumers prefer to sit near their source, within a short walk, but nothing forces the layout. `adjacency = exp(-d / L)`, where `d` is the walking distance along worn paths to the nearest source and `L` is the length in the table. It adds up to 1.5 to the site score, so it nudges the dice and never overrules slope, paths, corridors or gaps.

| Who | Prefers to be near | L (TG) | Note |
| --- | --- | --- | --- |
| Baker and oven | The windmill and the wheat fields (and the granary) | 35 m | Flour comes to the oven in short carries. The first oven (30, -42) stays. New ovens look for the mill and fields first |
| Miller | The wheat fields | 40 m | |
| Mason and mason's lodgings | The quarry (and the stone ledge before it) | 40 m | When the quarry opens, a banker shed and the masons' lots gather there. The yard on the shelf stays as the store and the dressing yard for finished stone |
| Quarrier | The quarry | 30 m | |
| Sawyer and carpenter | The sawpit and Cypress Hollow | 35 m | |
| Farmer | Their field | 30 m | |
| Smith | The Mason's Yard or the quarry (tool users), away from the Court | 50 m | |
| Stables | Just outside the castle walls (see the stables row above) | rule above | |

No more than 6 workplaces and homes of one trade cluster within 40 m of a source, so a quarry or mill does not become a ring of lots that blocks its own road. A source's yard and loading path stay free (the apron rule in 16.6).

### 16.5 Lots: size, setback, density

| Rule | Value (TG) | Why |
| --- | --- | --- |
| Lot size | type size times lognormal(0, 0.2) on width and depth | Variety without outliers. Measured plot area spread: coefficient of variation 0.43 in the prototype |
| Density gradient | `density = exp(-distance_to_Green / 110 m)` | Dense core, loose edge. Prototype: core is 4.1 times denser than the edge |
| Setback from the path edge | 1.5 m in the core, up to 5 m at the edge, plus up to 1.5 m of random | Tight streets in the middle, gardens at the edge |
| Gap to a neighbour | 1.5 m in the core, 3.5 m at the edge | Walls nearly touch in the core |
| Facing | door toward the path, yaw jitter ±7 degrees | No two doors line up |
| Corner plots | +15 percent size, prefer shops and inns | Corners are natural market spots |
| Depth along a frontage | at most 3 plots in a row within ±8 degrees yaw and ±10 percent width | Breaks up rows |
| Slope | plot rules in section 10 | Houses climb by contour rows |

### 16.6 Infill without clogging

- **Paths first.** A plot may never cover or touch a cell at tread 6 or more, and keeps a 1.5 m apron. Worn ground at tread 3 to 5 (a desire line not yet a path) also blocks a plot, so infill never cuts off a short cut.
- **Passages.** After a frontage run of 24 m without a gap, the next plot on that run must leave a 2 m passage. This keeps through-routes between streets.
- **Courtyards.** In any enclosed block over 900 m² (TG), the middle 20 percent stays free for a yard, well or garden. Builders put a well there when the block closes.
- **Gaps fill last.** Small gaps (under 40 m²) become yards, steps or stalls, not buildings.
- **Corridors.** The view corridors (section 11) are a hard no for tall types and a height cap for others. Prototype: no towers in the axis wedge.
- **Reserved ground.** Plaza, ring road, player's garden, yards, apron of the Swallow.
- **Second layer.** Aqueducts and decks follow the same path-first rule (section 13.3).

### 16.7 Keeping it varied: no grid

- **Terrain does the first job.** Slope cost bends paths, spurs and gorge force turns, and ledges break rows.
- **Noise.** A cost jitter of about 0.15 on every path cell and ±7 degrees on yaw. Lot sizes are lognormal.
- **Quarter personality.** Each district gets seeded parameters of ±20 percent on setback, density, height cap and plot size. The scholars' quarter is spacious, the shelf is tight and low.
- **Local rules per district.** The district table (section 7) sets which types are welcome, the height cap and a colour accent.
- **Rules against grids.** No two adjacent plots within 3 degrees of yaw. No more than 4 buildings on one line within 2 m. Paths longer than 60 m with under 10 degrees of total bend are bent by a waypoint in the A* cost (except the grand axis, which is switchbacked).
- **Landmarks.** Wells, trees, shrines and stone cairns are seeded at path junctions so each street has a feature.
- **Determinism.** Every random choice uses a named seeded stream per lot, so the same seed makes the same city.

### 16.8 How we judge "organic": metrics

Measured on 5 seeds in the prototype (150 buildings requested; the prototype placed 68 to 110, see 16.10). The grid baseline places the same sizes on a 24 m grid with straight streets.

| Metric | What it measures | Organic (prototype) | Grid baseline | Pass band (TG) |
| --- | --- | --- | --- | --- |
| Heading entropy of paths | Spread of path directions, 0 to 1 | 0.88 | 0.24 | at least 0.70 |
| Yaw dispersion of buildings | How varied building angles are, 0 to 1 | 0.81 | 0.00 | at least 0.60 |
| Longest straight run | Longest path run bending under 10 degrees | about 61 m | 296 m | at most 80 m (axis excepted) |
| Longest collinear row | Most buildings on one line, same yaw | 2.2 | 13 | at most 4 |
| Path sinuosity | Path length over straight distance between anchors | 1.74 | 1.00 | 1.15 to 1.9 |
| Plot area spread | Coefficient of variation of plot area | 0.43 | 0.32 | 0.30 to 0.60 |
| Neighbour gap spread | Coefficient of variation of nearest-neighbour distance | 0.15 | 0.20 | 0.10 to 0.30 |
| Density ratio | Buildings per area within 40 m of the Green over 90 to 150 m out | 4.1 | 2.4 | at least 2.5 |
| Frontage | Buildings with a door within 14 m of a path | 100 percent | 100 percent | 100 percent |
| Blocked paths | Buildings on a path cell | about 2 per run | 0 | 0 (the prototype has a small bug, see 16.10) |
| Corridor intrusions | Tall buildings inside a view corridor | 0 | not tested | 0 |

Notes on honesty: path turn rate (degrees per 10 m) was 40 against 0 for the grid, but the prototype's 2 m grid makes its paths jagged, so this number is inflated. In the game, measure turning on smoothed polylines sampled every 4 m, and treat the pass band as relative to the grid baseline (at least 15 degrees per 10 m, TG). Block shape irregularity (how un-square the blocks between paths are) did not tell the layouts apart in the prototype because cliffs and sea cut the grid blocks too. It stays as an informational number, not a pass test. Heading entropy, yaw dispersion, longest straight and longest row separated the two layouts cleanly.

Two further checks that need no maths: the squint test (blur the top-down screenshot, there should be no repeating pattern) and the orientation rose (a polar histogram of building angles should be near circular, not four spikes).

### 16.9 Tests and screenshots to prove it works

Automated (headless Node and Playwright, using the game's own simulation):

1. **Metrics harness.** Run seeds 1 to 20 to day 450 at fast speed. Assert the pass bands in 16.8 for each seed at 40, 100 and 150 buildings. Fail the build if any band breaks. Record the metrics in a table.
2. **Determinism.** The same seed twice gives the same building list and tread map hash.
3. **Opening state.** Day 1 has exactly the essentials in 16.1, 11 people, one builder, nothing inside r 27 of the Green.
4. **Emergent timeline.** Over 20 seeds, every milestone in 16.2 fires from its state condition and never from a fixed count, the order of events differs between seeds, no seed stalls for more than 8 days with a missing producer, and the second builder arrives by day 90 in every seed.
5. **Path safety.** Zero plots on a tier 1 path, every door reaches the Green, no dead-end path longer than 40 m.
6. **View corridors.** Zero tall buildings in V1 to V5 at every checkpoint.
7. **Anchor unlocks.** Each unlock fires only when its state condition holds, never earlier.
8. **Performance.** Frame time stays inside the budget in 12.3 at 150 buildings.

Screenshots (same cameras every run, three seeds each, saved in `/mnt/project-files/oort-design/layout/shots/`):

- Top-down at 1, 8, 40, 100 and 150 buildings, with a path tread overlay on and off.
- Side by side with the grid baseline at 150 buildings.
- Heat maps: tread, density, and plot area, and an orientation rose.
- Ground-level walk shots from six fixed points: the gate, the Swallow, the Green, a village lane, a hillside stair, the gorge bridge.
- Skyline from the sea (V1) and from the Green (V2) at 40 and 150 buildings.
- A day-1 shot of the hamlet to show the starting state.
- A timelapse GIF from day 1 to day 450 at fixed camera.
- The worst seed of the 20 (lowest score), so we see failure modes, not just wins.

Human review: Forest looks at the top-down at 40 and 150 buildings and the walk shots and says yes or no. The metrics are a guard rail, not a taste test.

### 16.10 Prototype findings and open points

What the prototype showed: a hamlet of 8 and a village of 40 look organic and clustered; a 150-building town does not yet fill the hill. The prototype stopped at 68 to 110 buildings because its pioneer paths do not reach the steeper slopes. Needs fixing in the real version: let pioneer paths climb by contour (switchback target points), allow plots at up to 25 percent slope (section 10), and raise the number of tries when a district is nearly full. Two prototype faults to avoid: anchor roads wear far too dark and wide (cap tread at 60 and widen by tier instead), and a few spur paths ended on a building edge (end every spur at the door, outside the footprint).

Decisions for Forest:

- **Pacing.** At normal speed the median run opens the Bazaar circle around day 267, about 36 real hours. Do you want a speed preset such as Slow (as designed), Brisk (3 times builder work) and a longer opening that stays slow, or just the existing Build slider?
- **Opening state.** Is the Bazaar site best shown as an open green with a cairn, or should it have a small well and a few stalls from day 1?
- **Stone before the quarry.** I added a hand-quarried ledge at the West Spur headland so the mason has stone from day 1. Is that right, or should the first stone come only from a stock heap?

### 16.11 Additions to the build order (section 14)

| Rank | Item | Effort | Depends on |
| --- | --- | --- | --- |
| 2a | Opening hamlet state (16.1), remove the pre-built town, builder arrival rule (16.2) | M | 1 |
| 5a | Growth algorithm: need-driven site choice, pioneer paths, lot rules, infill rules (16.3 to 16.7) | L | 2, 3, 5 |
| 5b | Metrics harness and screenshot suite (16.8, 16.9) | M | 5a |
| 5c | State-driven unlock rules and the stall guard (16.2) | M | 2a |

## Concept sketches (in `/mnt/project-files/oort-design/layout/`)

1. `01-terrain.png` landforms, river and caves.
8. `08-growth-stages.png` hamlet, village and town from the growth prototype.
9. `09-organic-vs-grid.png` organic growth against a grid baseline.
2. `02-districts.png` districts, seed footpaths, bridges.
3. `03-views.png` view corridors.
4. `04-sections.png` north to south and west to east sections.
5. `05-buildability.png` slope classes (green flat, yellow terraced pad, orange cut and fill, red cliff).
6. `06-aqueducts.png` second-layer trunks and arms.
7. `07-second-layer-stages.png` five stages as side views.

Prototype stats (inside z -240 to the shelf, on land): 32 percent flat (under 8 percent), 22 percent gentle (8 to 25), 12 percent steep (25 to 45), 34 percent cliff or wall (over 45). That is about 53,000 m² buildable without heavy cut and fill, against about 37,000 m² needed for 150 buildings of 250 m² (TG).
