> Version 1.2, 26 Nov 2026. v1.2 adds the castle recipes (9A). v1.1 adds the Temple (section 9.11): three new kit modules and Forest's pillared temple recipe. v1.0, 26 Nov 2026. Design only, no game code. Written for Forest's ask: a kit-of-parts building generator for the 162 catalogue types, with brick-by-brick stages, variation rules and a draw-call budget. <b>Every number is a tuning guess (TG)</b> unless it is quoted from the live game or an earlier spec. Effort: S is under a day, M is two to four days, L is a week or more.

Mirrored in Notion as "Design: Procedural Architecture Kit" under the Game Bible. Reads with: Design: Buildings and the Great Bazaar (catalogue, tiers, piece counts), Design: Organic City Layout and Terrain (districts, plots, siting score), Design: Footpaths and Wayfinding, Review: Game Architecture, Engine Plan (named RNG streams, pools, chunks).

## 0. Summary

- <b>One generator, three layers.</b> A building is a <b>recipe</b> (data) that picks a <b>massing</b> (the footprint shape), fills it with <b>bays</b> (wall, door, window, shopfront, arch), caps it with a <b>roof</b>, then adds <b>trim, fixtures and props</b>. All of it is built from 33 structural modules plus a prop library. A type is a recipe with 3 to 5 allowed choices per layer, so no type has one look.
- <b>Same output as today.</b> Every module emits the live game's piece stream (`{ph,x,y,z,sx,sy,sz,c,ry,rx,rz,g,h}`, phases 0 to 6), so the builders, scaffolds, hod carrying, bake and window pool work unchanged. The generator replaces the hand-written `blueprint(L,kind)` branches, not the build process.
- <b>Variation comes from rules, not noise.</b> Each lot rolls its recipe from a per-lot RNG stream, filtered by class (Station), district, slope, path frontage and what stands within 24 m. A signature silhouette (one roof plus one landmark part) stays fixed per type so the player still reads "that is a smithy".
- <b>Stages are part of the data.</b> Every module tags its pieces with a stage, a support rule and an order key. Arches get timber centering, floors get beams before bricks, roofs get rafters before tiles, and the scaffold rises with the courses. Fixtures skip scaffolds.
- <b>Budget.</b> Active sites use loose instanced pieces. Finished buildings bake to one merged mesh (unique walls and roofs) plus instanced details (doors, windows, chimneys, barrels, signs) shared by chunk. A finished building costs about 1.3 draw calls and under 6,000 triangles near, 1,500 mid, 120 far (TG). With 500 buildings the city stays under 150 building draw calls.
- <b>Ten sample recipes</b> in section 9 cover the range from a stall row to the Seers' Chapter House, plus the pillared Temple (9.11), with piece-share tables that add up to the catalogue's counts.
- <b>Effort.</b> Kit core L, then waves of recipes at S each. Ranked build order is in section 10.

## 1. Where we start (live game)

Read from `oort-game/base.html`. The facts the kit must respect:

- `blueprint(L,kind)` is one imperative function with `hall`, `dome` and a few other branches. It builds arrays `ps` (structural pieces) and `fin` (finishing pieces) by calling `A(arr, phase, x, y, z, sx, sy, sz, colour, ...)` in the lot's local frame, rotated by `L.rot`.
- Brick is 0.5 m by 0.25 m (`BL`, `CH`). Walls are two bricks thick (one inner and one outer face). A floor is 12 courses (`NC`) and 3.5 m high (`FH`). Wall runs use `run()` with `cut()` to leave openings.
- Seven phases: 0 foundation, 1 scaffold, 2 brick courses, 3 stone band, 4 roof tiles, 5 windows and lanterns (the `fin` array), 6 strike scaffold.
- Helpers already exist for rings (`ring1`, `ringC`), domes (`dome`), cones (`cone`), armillary rings (`armil`), plinths on slopes, windows and doors.
- Randomness is the global `rnd()`; the Engine Plan replaces it with named streams. Finished buildings bake (`bake(L)`) to the outer brick faces, tiles and trim in one mesh; pieces with `sc` (scaffold) or `strike` are dropped.
- Cost today (Review: Game Architecture): about 8,000 triangles per baked building, one mesh each, about 600 draw calls for the seed town.

## 2. The model: recipe, plan, pieces

```
lot (footprint w x d, yaw, padY, slope, district, station, seed, upgrade level, path-facing side)
  + recipe (data, one per catalogue ID)
  -> PLAN      massing + levels + bay sequence per facade + roof choice + sockets
  -> PIECES    each module emits pieces into stage streams
  -> STAGE LIST  ordered by stage, then order key, with support rules
  -> BAKE      merged mesh + instanced details
```

### 2.1 Recipe schema (data, not code)

```js
{ id:'HM06', name:'Balcony House', tier:'T2', pieces:3300,       // catalogue numbers
  mass:   { pick:['box','L'], w:[7,9], d:[7,9], floors:[2,3], cliffFacing:true },
  walls:  { mat:'stone', band:'string', buttress:0.3 },          // material class by Station
  facade: { ground:['door+win','shop'], upper:['win','win','balcony'], front:'pathSide' },
  roof:   { pick:['gable','lean-to'], pitch:[0.55,0.75], eaves:'corbel' },
  fixtures:['chimney','lantern-bracket'],
  props:  { slots:[['planter','washing-line','bench'],['barrel','crate']], max:3 },
  signature:{ roof:'gable', part:'balcony-iron' },              // fixed per type
  upgrades:{ lv2:{ add:'balcony-hanging' } },
  rules:  { minSlope:0.08, notNearCliff:false, party:'both' } }
```

A recipe never contains coordinates. Coordinates come from the plan.

### 2.2 Pipeline steps

1. <b>Fit.</b> Take the plot (footprint rectangle, yaw, `padY`, foundation) from the layout design. Choose a massing that fits, then scale bays to the footprint, so a plot of 7.6 by 8.4 m still gets a good building. Bay module is 2.0 to 2.5 m (TG).
2. <b>Level plan.</b> Floors, floor height (3.5 m ground, 3.0 m upper), slope handling (section 4.4).
3. <b>Facade plan.</b> For each of the 4 sides pick a bay sequence by role: front (faces the path), back, party (faces a neighbour within 1.2 m, no openings), cliff or gorge side (view openings, balcony allowed).
4. <b>Roof plan.</b> Ridge parallel to the contour on slopes, so roofs step down the hill like real hill towns.
5. <b>Emit.</b> Each module draws pieces into stage streams (section 6).
6. <b>Fit to tier.</b> If the piece count lands outside +/- 8 percent of the catalogue count, nudge in this order: bay count, floors, brick size on non-visible faces (1.0 by 0.5 m fillers inside the wall), props. Never change the type's signature.
7. <b>Hash.</b> Compute the recipe hash (massing, roof, palette, door colour, signature) for the repetition check (section 5.3).

### 2.3 Determinism

Use the Engine Plan's named streams: `blueprint.<lotId>` for the plan, then a sub-stream per module (`blueprint.<lotId>.roof`, `.props`). Adding a prop later never reshuffles the walls. The same seed gives the same building at any frame rate, in saves and after upgrades. Visual-only noise (colour jitter, wear) uses `visual.<lotId>`.

## 3. The kit: 33 structural modules and the prop library

The Buildings design said "about 25 shared modules". Fitting stairs, vaults and mechanisms honestly makes it 30 (TG), and the Temple adds `column`, `pediment` and `stylobate` for 33. Parameters in brackets. Pieces use the live brick size.

### 3.1 Structural modules

| Group | Module | Parameters | What it gives |
| --- | --- | --- | --- |
| Foundation | `plinth` | w, d, step, stone | Slab course and stepped plinth that absorbs slope (existing `plinth`). |
| | `rockcut` | face, depth | Carved rock front for cave dwellings and cliff rooms: chisel pieces remove from a rock proxy, so no bricks. |
| | `stilt` | spacing, height | Piers and cross beams for ledge and cliff-edge buildings. |
| Walls | `wall` | length, floors, mat, openings | Courses with running bond, outer and inner face, openings cut by `cut()`. mat is brick, rough stone or ashlar. |
| | `frame` | bay, infill | Timber posts, braces and lime infill panels for upper floors and sheds. |
| | `drum` | r, floors | Round wall for towers and domes (existing `ring1`). |
| | `column` | r, h, order, flutes | Round shaft laid in courses of 6 wedge blocks (0.25 m courses, like bricks), base and capital. Entasis (slight belly) by shrinking radius with height. v1.1. |
| | `pediment` | w, rise, relief | Triangular gable end: raking cornice, tympanum infill, optional relief panel and corner finials. v1.1. |
| | `stylobate` | w, d, steps, side | Raised stepped platform with broad front steps (a wide `stair`) and a stone floor. v1.1. |
| | `pilaster` | spacing, depth, batter | Buttress or pilaster strips that break a long wall and carry corbels. |
| | `parapet` | h, crenel | Low wall above eaves or around a terrace. |
| Openings | `door` | w, h, style | Frame, leaf, lintel, step; styles plain, studded, double, arched. |
| | `window` | w, h, shape, shutter | Single, paired, round or arched; sill and optional shutters. |
| | `shopfront` | w, counter, shutter | Wide opening with a counter ledge and fold-down shutter. |
| Spans | `lintel` | span | Stone or timber lintel above any opening. |
| | `arch` | span, rise, rings | Round or segmental arch of voussoirs. Needs centering (section 6). Used alone, in arcades, as gate arches and as bridge bays. |
| | `vault` | span, length | Barrel and groin vaults for gates, arcades and undercrofts. |
| Roofs | `gable` | pitch, overhang, tile | Rafters, battens, tiles (clay or slate), ridge. Saw-tooth is a repeated gable with a glazed face. |
| | `hip` | pitch | Four-way roof for squarer plans. |
| | `leanto` | pitch | Single-pitch roof for sheds, stall rows and rear wings. |
| | `dome` | r, rings | Tiled dome (existing `dome`), plus lantern cap. |
| | `spire` | r, h | Cone and finial (existing `cone`). |
| | `terrace` | parapet | Flat roof with parapet, water spouts and optional pergola. |
| Circulation | `stair` | rise, run, landing | Straight, L or switchback stair, inside or outside; also the cliff stair steps. |
| | `turret` | r, h | Spiral stair drum with slit windows. |
| | `balcony` | depth, support | Corbelled stone, iron bracket or timber; also galleries and loggias. |
| | `span` | length | Footbridge bay between two buildings or over a path. |
| Trim | `band` | kind, colour | String course, cornice, corbel row. The existing INDIGO and BRASS band is `band:'cornice'`. |
| | `quoin` | size | Corner stones and door surrounds in a lighter colour. |
| Fixtures | `stack` | n, shape | Chimneys, kiln stacks, vents. |
| | `canopy` | w, d, cloth | Awnings and sails (instanced cloth quads, section 8). |
| | `bracket` | kind | Sign arm, lantern bracket, bell cote, flag pole, hoist beam. |
| | `mechanism` | kind | Water wheel, crane, hoist, trip hammer, clockwork face (the Smithy Lv3 and Auction Hall vault). |

### 3.2 Prop library (instanced, not structural)

12 sets of about 3 to 6 props each, 40 in all (TG), all on one 2048 atlas: <b>trade</b> (barrel, cask stack, crate, sack, bale), <b>market</b> (basket, bolt of cloth, jar, loaf tray, scale), <b>craft</b> (anvil, bellows, loom frame, kiln tray, rack), <b>yard</b> (cart, handbarrow, rope coil, log stack, brick stack), <b>home</b> (bench, planter, washing line, trellis, water butt), <b>civic</b> (notice board, bench, boundary stone), <b>faith</b> (candle stand, basin, banner pole), <b>scholar</b> (book stack, globe, scroll rack), <b>water</b> (trough, bucket, net rack), <b>garden</b> (hedge, fruit tree, beehive), <b>night</b> (lantern, brazier), <b>seasonal</b> (festival bunting, snow cap, leaves). Props are placed in <b>slots</b> that modules expose (see 4.3), each with its own RNG sub-stream.

### 3.3 Materials and palettes

- <b>One atlas, vertex colour for variation.</b> The kit uses 6 flat material classes (brick, rough stone, ashlar, plaster or lime, timber, roof tile or slate) plus metal and cloth. All map to one 1024 palette atlas and one 2048 prop atlas, so a building is one material and the draw call count stays low.
- <b>Per-piece colour.</b> Each piece carries a colour; bake writes it as a vertex colour. Colour = material base x district accent x age tint x per-piece jitter (+/- 4 percent, TG).
- <b>Course banding.</b> Every 3rd to 5th course (random per wall, TG) shifts +/- 6 percent, which gives the hand-laid look the live game already has.

## 4. Composition rules

### 4.1 Massings (10)

| ID | Shape | Typical use |
| --- | --- | --- |
| `box` | One rectangle | Homes, workshops, most T0 to T2 |
| `L` | Two wings meeting at a corner | Inns, guild halls, bigger homes |
| `U` | Three wings around a front court | Hostels, halls |
| `court` | Four wings around a courtyard | Caravanserai, Courtyard House, Company House |
| `row` | N bays stepping up a slope | Stair Row, Stall Row, shopfront rows |
| `bar` | Long thin span, often open ground floor | Covered Arcade, Gallery |
| `drum` | Round tower with a wing | Chapter House, observatories, towers |
| `gate` | Two piers and a span | Caravan Gate, arch buildings |
| `cut` | Facade on a rock face | Cave Dwelling, deep lodge |
| `temple` | Stylobate, closed cella and a colonnade (prostyle, peripteral or round) | Temple of the Rising Water |

Each type lists 2 to 4 allowed massings with weights. Fit failures re-roll the massing, then shrink the bays, then the planner picks another plot.

### 4.2 Facade bays

A facade is a sequence of bays: `blank`, `win`, `door`, `door+win`, `shop`, `arch`, `loggia`, `oriel` or `balcony`. The ground-floor pattern depends on function (a shop wants `shop`, a home wants `door+win`); upper floors depend on Station (section 7). Hard rules:

1. The front faces the path (the siting rule in the layout design), and gets the richest bay set and the main door.
2. Never two identical facades on adjacent sides, and a bay offset of one on the second floor so the pattern does not stack like a table.
3. Party side: no openings within 1.2 m of a neighbour lot (TG). The wall is plain with a `pilaster` or a chimney stack.
4. Cliff or gorge side: view windows are wider (+25 percent); balconies and loggias are allowed here and only here for houses.
5. Doors are always reachable from the path (the footpath design's frontage rule) and have a step or ramp if `padY` differs from the path by over 0.15 m.

### 4.3 Sockets and slots

Modules do not know each other. They offer sockets and the plan fills them:

- `edge.top` (eaves line): takes `band`, `gutter`, `corbel`, roof.
- `wall.face` (one bay on one floor): takes `door`, `window`, `shopfront`, `balcony`, `bracket`.
- `corner`: takes `quoin`, `pilaster`, `turret`.
- `roof.ridge`, `roof.slope`: take `stack`, dormer window, skylight, vane.
- `ground.front`, `ground.side`, `ground.back`: prop slots, with a keep-clear rule on path mouths (the plaza and path rules).
- `floor.top`: `terrace` furniture, `canopy`.

A prop slot lists the sets that may fill it, a chance, and a max count. That is the whole prop system.

### 4.4 Slope and foundation

Plots come snapped by slope class (layout design). The plan chooses:

| Slope class (TG) | Foundation | Notes |
| --- | --- | --- |
| Flat (under 6 percent) | `plinth` on pad | Standard. |
| Gentle (6 to 15) | Stepped `plinth` of 1 to 2 steps, ridge on contour | The house steps with the ground. |
| Steep (15 to 30) | `row` massing, each bay a floor higher, or retaining `wall` below with a `stair` | Stair Row lives here. |
| Cliff edge | `stilt` on a ledge, `rockcut` for the back | Balcony House, Cave Dwelling. |
| Over a path | `gate` massing with a 3 m clear arch | Arch House (only on path tier 3 or higher). |

### 4.5 Growth by upgrade

An upgrade (Lv2, Lv3) is a new site on the same lot (Buildings design, 1.1). The generator does not regenerate. It runs the recipe's `upgrades.lvN` as an <b>add-on plan</b> that attaches to existing sockets: new bay, new floor, balcony, wing, canopy. Add-on pieces get an <b>age tint</b> shifted by 6 to 10 percent so the building reads as accreted. This is cheap and gives the "ever-growing" look the project promises.

## 5. How 162 types share parts without looking repetitive

### 5.1 Layers

| Layer | Count | Who owns the choice |
| --- | --- | --- |
| Massing | 10 | Type (2 to 4 allowed) |
| Bay sets | about 14 | Type for ground floor, Station for upper floors |
| Roof family | 6 | Type (1 to 2 allowed), district nudges pitch and tile |
| Trim kit | 6 | Station |
| Fixtures | about 12 | Type (signature) plus random extras |
| Prop sets | 12 | Type and slot |
| Palette | 12 districts x 3 accents | District and Station |
| Jitter | continuous | Lot seed |

A type owns about 24 to 80 recipe combinations before jitter (3 massings x 2 roofs x 3 bay sets x 2 trims x 2 palettes gives 72), and jitter splits each one again. Across 162 types the shared parts are the same 33 modules, so 162 types do not need 162 models.

### 5.2 Identity versus variety

Each type fixes a <b>signature</b>: one roof family plus one landmark part (the Smithy's big stack and hearth glow, the Inn's lantern bracket and sign, the Auction Hall's colonnade, the Chapter House's dome). A player recognises a building by its signature at 100 m. Everything else is allowed to change. The signature is never re-rolled by repetition rules.

### 5.3 Repetition checks (planner time, cheap)

1. Each lot stores a recipe hash (massing, roof, palette, door colour, bay-set id).
2. When the planner picks a lot, it rolls the recipe up to 6 times and keeps the first that has no matching hash among buildings within 24 m or on the same path frontage within 40 m (TG).
3. If all 6 fail it keeps the roll with the fewest matches and forces a different <b>door colour and one trim change</b>, which is enough to break the eye pattern.
4. House rows (Stair Row, Stall Row, Arcade) are exempt from rule 2 but alternate palette per bay and vary shutter colours.
5. The planner's variety damper (no more than 3 of one type in 60 m) still applies on top.

### 5.4 Per-lot variation list (all TG)

| Variation | Range |
| --- | --- |
| Footprint scale within recipe bounds | +/- 15 percent |
| Floor count | type range, taller on Crown and Bazaar edges |
| Roof pitch | +/- 8 degrees, eaves overhang 0.3 to 0.6 m |
| Wall batter (lean) on stone | 0 to 3 percent |
| Window count per bay set, shutter colour | pick from 4 |
| Door colour | pick from district accents |
| Chimney position and count | 0 to 2, on ridge ends |
| Bay offset on upper floor | 0 or 1 |
| Brick batch tint | +/- 3 percent per lot |
| Prop dressing | 0 to 3 slots filled |
| Age and wear | 0 to 1 by build day |
| Mirror | 50 percent flip of the plan so asymmetric types do not all face one way |

### 5.5 Age and wear (cheap shaders, no extra pieces)

At bake, write a per-vertex dirt value (0 at roof, 1 at the ground course, noise-modulated) and an age value (days since built divided by a cap). The palette shader multiplies colour by those two values: darker base courses, soot above stacks and hearths, pale lime on the north wall, green stain under gutters on old buildings. After the engine's chunk bake, the same values can be refreshed every 10 game days at no cost, which makes the whole city mature visibly while you play.

## 6. Construction stages: how the kit drives the brick-by-brick look

The live game's seven phases stay as the umbrella. The kit adds <b>sub-stages</b> so complex parts build in an order that makes sense. Builders still carry hods, climb ladders and lay by hand; nothing here changes the labour sim.

### 6.1 Stage list

| Stage | Phase | What appears | Notes |
| --- | --- | --- | --- |
| S0 Survey | none | Four pegs and string, a footprint outline on the ground | Shown the day the site is claimed, costs no pieces. |
| S1 Dig | 0 | Foundation trench, rock cut for `rockcut`, spoil heap | Rock cut removes proxy mesh instead of adding bricks. |
| S2 Foundation | 0 | Slab courses, `plinth`, piers for `stilt` | Needs the dig done. |
| S3 Scaffold | 1 | Poles, planks and ladder, one level at a time | The scaffold for floor n is raised when floor n-1 reaches course 9 of 12, so builders never wait on poles. Skipped for fixtures under 4 m tall. |
| S4 Walls, floor n | 2 | Courses bottom to top. Openings are left as gaps | Running bond, outer face first, then inner face and rubble fill. |
| S5 Openings | 2 | Lintels and arch voussoirs over each gap, door frames | `arch` needs <b>centering</b> first: a timber falsework piece set shown under each arch while it is laid, struck when the keystone goes in. |
| S6 Floor beams | 2 | Floor joists across the top of floor n, a plank deck | The deck doubles as the working platform for floor n+1. |
| S7 Band | 3 | String course, cornice, corbels, quoins | Stone band after the last course of a floor (existing phase 3). |
| S8 Roof structure | 4 | Rafters and ridge beam, or a dome's timber ribs | Visible as a bare frame for a day or two. |
| S9 Roof cover | 4 | Tiles or slate, row by row from the eaves up | Existing behaviour, per tile. |
| S10 Fixtures | 5 | `stack`, `bracket`, `balcony` and `canopy` | Some can be set early when they carry load (a balcony needs its corbels in S4). |
| S11 Fit-out | 5 | Doors, windows, shutters, lanterns, sign | Window glow starts only when the building opens. |
| S12 Strike | 6 | Scaffold, centering and spoil are taken down | The pieces carried away are the existing `strike` ones. |
| S13 Open or Shuttered | none | Props placed, sign hung, jobs open | Per the Shuttered rule (Buildings design 1.3). |

### 6.2 Every piece carries stage data

```js
{ ph, x,y,z, sx,sy,sz, c, ry,rx,rz,       // as now
  st:'S4', ord: 1204, floor:0, course:7,   // stage, order key, floor and course
  req: 1180 | 'course:6' | null,           // support rule: piece index or course below
  mod:'wall#front', hold:0|1 }             // module tag for LOD and bake; hold keeps it out of the merge
```

- <b>Order key</b> `ord` = floor x 1000 + course x 10 + a small index around the wall, so builders spread around the wall rather than clumping.
- <b>Support rule</b> `req` means a piece can be laid only when the thing it rests on exists. Arch pieces require the centering; roof tiles require rafters; balconies require their corbels. This is how arches and balconies look built rather than conjured.
- <b>Parallel work</b> is allowed: any piece whose `req` is met can be taken, so several builders can lay different walls or courses at once. The crew size rule (Buildings design 1.1) is unchanged.

### 6.3 Special build styles

| Part | How it builds |
| --- | --- |
| Arch | Centering (S5), voussoirs from both springers toward the keystone, keystone last, strike centering. |
| Dome | Timber ribs and a ring beam (S8), then tile rings from the bottom up, lantern cap last. A dome takes a week alone (the live game's dialogue already says so). |
| Vault | Centering across the span, rings of stone from both sides, closed at the crown. |
| Balcony | Corbels in S4, deck and railing in S10. |
| Stair | Steps rise with the wall they climb (S4); the rail comes in S10. |
| Rock cut | A chisel crew removes proxy rock in blocks; dust particles only while cutting; a rubble pile builds beside the door. |
| Canopy and awning | Posts first (S10), then the cloth quad unfurls over 1 second when the stall opens. |
| Mechanism | Frame and axle in S10, moving part last; animation starts when the building opens. |

### 6.4 Scaling

- <b>Piece caps.</b> Each tier (Buildings design 1.1): T0 under 2,300 pieces, T1 to T5 by count. Scaffold and centering pieces are transient and are not in the catalogue count.
- <b>Loose pieces</b> exist only for sites under construction. The Engine Plan's pools hold them as InstancedMeshes (with growth, not silent caps). Each active site holds up to 6,000 pieces (about 12 loose-piece sites at once in view, TG).
- <b>Partial render</b> while building is the live behaviour: placed pieces are instances, unplaced are hidden. The kit adds nothing here.
- <b>Detail pieces</b> (window frames, shutters, sills) are instanced props from the first day they appear, never loose bricks.

## 7. Variation by Station and district

### 7.1 By Station (the class ladder from spec 10A.3)

| Station | Walls | Roof | Floors | Openings | Trim | Mood |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Hands | Rough stone and brick, plain lime wash on the front only | Lean-to and low gable, clay tile, steep slope on cliff | 1 to 2 | Small windows, plain doors, no shutters or board shutters | None, an odd stone band | Practical, crowded, rows |
| 2 Trades | Brick and stone, whitewash | Gable and hip, clay tile | 2 | Paired windows, shutters in 2 colours, workshop shopfronts | String course | Busy, signs and props |
| 3 Keepers | Stone with ashlar corners, plaster | Gable, hip, slate | 2 to 3 | Arched windows, oriels, balconies facing the view, carved door surrounds | Cornice and quoins | Neat, wealthier |
| 4 Court and Seers | Pale ashlar, high plinth | Hip, dome, spire, slate and brass | 2 to 4 | Tall arched windows, loggias, rose or oculus windows | Cornice, corbels, brass band | Formal, symmetric, towers |

Rules: houses follow their occupants' Station (spec 10A.9 siting by class), civic and faith buildings follow their payer's Station, workshops follow the owner. A building's Station sets its <b>trim kit and bay set</b>, and the type's recipe only chooses within it.

### 7.2 By district (12 districts from the layout design)

District supplies <b>accent family</b>, preferred roof, height cap and prop bias. Exact swatches come from the Figma style guide; the accent names below are family hints only.

| District | Accent family | Roof and mass | Height cap | Prop bias |
| --- | --- | --- | --- | --- |
| Bazaar Ring | Warm ochre and red awnings | Low gable and arcade bars, ground floor shopfronts | 2 to 3 floors | Market, night |
| Shelf Row | Sea blue and white | Lean-to and gable, long rows facing the sea | 2 floors; no tower within 25 m of the edge | Net rack, trough, washing line |
| Hillside Homes | Terracotta and cream | Stepped rows (`row`), ridge on contour | 2 floors | Washing line, planter, water butt |
| West Spur: Scholars | Slate grey and green | Hip with oriels, small towers on crest | 3 floors | Scholar |
| East Spur: Seers | Pale stone, indigo, brass | Domes and spires, gorge-facing balconies | 3 to 4 floors | Faith, scholar |
| Gorge Rim | Stone with moss green | Gable, bridges, mill sheds | 2 floors; over 3 m from the edge | Water, trough |
| Crown Court | Ivory and brass | Hip, domes, spires | Tallest, up to the Tower | Civic |
| Cypress Hollow | Timber brown and dark green | Frame walls, steep gable, sheds | 2 floors | Yard, log stack |
| Quarry | Raw stone and rust | Lean-to, rock-cut fronts | 1 to 2 floors | Yard, brick stack |
| East Meadow | Straw and white | Low gable, barns, thatch-look tile | 1 to 2 floors | Garden, cart |
| Windmill Plateau | Chalk and grey | Round drum, shed | 1 to 3 floors | Yard |
| Works edge | Dust grey and brick | Lean-to, saw-tooth | 1 to 2 floors | Craft, yard |

District nudges: palette, pitch +/- 5 degrees, and the weights of allowed massings. It never forbids a type. The layout design's skyline rule (steps up to the Crown, towers on crests) and cliff-edge cap (12 m within 25 m of the edge) still apply.

## 8. Instancing and draw-call budget

### 8.1 Three tiers of geometry

| Tier | Used for | Cost model |
| --- | --- | --- |
| <b>Loose pieces</b> (instanced) | Active sites only, one InstancedMesh per material class per site, one shared mesh for scaffolds | Up to 12 sites in view, about 3 draw calls each |
| <b>Baked building</b> (merged, unique) | Walls, roofs, trim of a finished building, merged into the 32 m chunk's geometry | 1 draw call per chunk per material, shared by all buildings in the chunk |
| <b>Instanced details</b> (shared meshes) | Doors, windows, shutters, chimneys, sign brackets, barrels, crates, lanterns, planters | One InstancedMesh per detail shape per chunk, per-instance colour and transform |

The Engine Plan's `render/chunks.js` owns the merge and LOD; the kit's job is to <b>tag</b> each piece with `mod` so the bake knows what to merge and what to hand to the detail pools.

### 8.2 Numbers per finished building (TG)

| LOD | Distance | Content | Triangles | Draw calls (own share) |
| --- | --- | --- | --- | --- |
| LOD0 | under 45 m | Outer brick faces, roof tiles, trim, instanced details | under 6,000 | about 1.3 (chunk merge plus detail instances) |
| LOD1 | 45 to 130 m | Wall faces as flat quads with a brick normal or colour texture, roof planes, instanced doors and windows as textured quads | under 1,500 | about 0.4 |
| LOD2 | beyond 130 m | Box plus roof plus emissive window strip | under 120 | about 0.1 |

The live game is about 8,000 triangles per building and one mesh each (Review). LOD0 at 6,000 is smaller because brick faces are merged by course and shared edges are dropped.

### 8.3 City-scale budget at the layout design's growth stages (TG)

| Stage | Buildings | Baked draw calls | LOD0 triangles in view |
| --- | --- | --- | --- |
| Seed (today) | about 40 | about 60 | 240,000 |
| Stage 2 (about 200) | 200 | about 80 | 700,000 (about 90 near) |
| Stage 3 (about 500) | 500 | about 120 | 900,000 (about 110 near, rest LOD1 and 2) |
| Stage 4 (about 1,000) | 1,000 | about 150 | 1,000,000 |

Budget limit from the Review and spec: under 400 draw calls and 2.5 M triangles in a frame. The buildings get about 150 draw calls and 1 M triangles of that, leaving the rest for terrain, people, plaza (60 draw calls, 700,000 triangles per the Bazaar design) and effects.

### 8.4 How the kit keeps counts low

1. <b>One material.</b> All structural pieces map to the palette atlas (section 3.3), so a chunk needs one structural draw call plus one for glass and emissive.
2. <b>Window pool.</b> Windows are instanced with an emissive per-instance attribute (day or night, lit or dark), and the pool grows with building count instead of silently capping (the Review's fixed 9,000 window pool is a known failure at 200 to 400 buildings).
3. <b>Detail dedupe.</b> A door or window shape is stored once and referenced by index per building.
4. <b>Merge only what is seen.</b> Drop inner brick faces, hidden faces between adjacent bricks and back faces at bake (the live game already keeps only outer faces).
5. <b>Hidden-face skip on party walls</b> where two buildings share a wall.
6. <b>Bake budget.</b> Baking runs in the Engine Plan's time-sliced job queue, at most 1 building per frame, so a completed building never causes a hitch.
7. <b>Mobile tier.</b> LOD0 distance 25 m, details only within 20 m, shadows off for far chunks, 1 draw call for all details beyond.
8. <b>Memory.</b> A baked building's LOD0 geometry is roughly 6,000 triangles x 3 vertices x (3 position + 3 colour in 1 byte each + 1 byte-packed normal) = about 190 KB uncompressed; 1,000 buildings = 190 MB is too big for mobile, so 16-bit quantised positions and indexed vertices bring it to roughly 60 MB (TG) and LOD1 and 2 stay resident while LOD0 is evicted by distance.

### 8.5 Test and measure

Add to the Engine Plan's debug overlay: pieces per active site, bake ms per building, draw calls by tier, triangles by LOD, window pool use, and a one-key "spawn 500 buildings" stress test that places random recipes on a grid so the numbers above are measured instead of assumed.

## 9. Sample recipes for ten key buildings

Each recipe lists the type's identity, allowed choices and a <b>piece-share table</b> that sums to the catalogue count. Shares are TG; the generator fits scale to the count (2.2, step 6). Stage notes list the parts that are different to the default flow.

### 9.1 MK01 Stall Row (T0, 900 pieces, 14 x 4 m)

- <b>Massing</b> `row` of 6 bays of 2.33 m. Open on the front, rear wall low.
- <b>Walls</b> a 1.6 m rear dwarf `wall`, a low `plinth` of flags, 7 timber `frame` posts on stone footings. No upper floor.
- <b>Roof</b> `leanto` sloping to the front, with a `canopy` per bay. Lv2 tiled roof and shutters, Lv3 lantern rail.
- <b>Signature</b> the striped canvas awning and the hanging sign.
- <b>Variants</b> awning colour per bay from the district accent; stall dressing from the market prop set; each bay's counter height 0.9 to 1.0 m.
- <b>Stages</b> no scaffold (under 4 m). S1 dig, S2 flags, S4 rear wall, S10 posts, beams and awnings, S11 shutters and signs.

| Module | Pieces |
| --- | --- |
| Flags and footings | 250 |
| Rear dwarf wall | 330 |
| Posts and beams | 110 |
| Counters and shelves | 110 |
| Awning frames and cloth | 70 |
| Signs, brackets, lanterns | 30 |
| Total | 900 |

### 9.2 HM01 Stair Row (T4, 5,200 pieces, 4 homes 18 x 6 m stepped)

- <b>Massing</b> `row`, 4 bays, each bay one step higher than the last. Needs slope 15 to 30 percent.
- <b>Walls</b> brick `wall`, party walls shared (hidden-face skip), `pilaster` between bays, `plinth` stepped.
- <b>Roof</b> `gable` per bay with the ridge perpendicular to the slope, so the rooflines step like a staircase. A `stack` on every party wall.
- <b>Signature</b> the stepped roofline and the shared outside stair (`stair` switchback) along the front. Lv2 adds a fifth bay up the slope.
- <b>Variants</b> alternate door and shutter colour per bay; two of four bays get a wooden balcony; washing line on one.
- <b>Stages</b> trenches follow the slope; scaffold is one run along the lower side, raised as courses rise; roofs are built bay by bay.

| Module | Pieces |
| --- | --- |
| Stepped plinth and retaining wall | 600 |
| Front walls (with openings) | 1,050 |
| Rear and party walls | 1,450 |
| Gables and roofs | 1,100 |
| Stacks and pilasters | 330 |
| Outside stair | 300 |
| Doors, windows, shutters (instanced) | 370 |
| Total | 5,200 |

### 9.3 HM06 Balcony House (T2, 3,300 pieces, 8 x 8 m plus balcony)

- <b>Massing</b> `box` or `L`, back to the cliff, front facing the drop. Foundation `stilt` plus `plinth`.
- <b>Walls</b> stone `wall`, 2 floors, `frame` on the upper floor on the cliff side (lighter, cheaper).
- <b>Roof</b> `gable` or `leanto` toward the cliff, `corbel` eaves.
- <b>Signature</b> the iron-bracketed balcony (`balcony`) across the front, 3 m by 1.2 m. Lv2 adds a hanging balcony over the cliff.
- <b>Variants</b> balcony railing in iron or timber; one of three door positions; planter, washing line or bench on the balcony.
- <b>Stages</b> stilts and ledge (S2), walls to the balcony floor (S4), brackets set early (S4), deck and rail (S10). The balcony brackets are visible hanging over the drop while the upper wall rises.

| Module | Pieces |
| --- | --- |
| Stilts, ledge and plinth | 450 |
| Stone walls | 1,500 |
| Upper timber frame | 360 |
| Gable roof | 560 |
| Balcony, brackets, rail | 220 |
| Stack, door, windows | 210 |
| Total | 3,300 |

### 9.4 HM07 Arch House (T2, 3,600 pieces, 8 x 6 m over a 4 m arch)

- <b>Massing</b> `gate`: two piers and a span; the path runs through a 3 m clear arch. Only on path tier 3 or higher.
- <b>Walls</b> stone piers, `arch` with 4 rings, `wall` for the room above, `pilaster` on the piers.
- <b>Roof</b> `gable`, ridge along the path. Lv2 adds a second floor.
- <b>Signature</b> the arch itself, with a lantern bracket hanging in the passage.
- <b>Variants</b> segmental or round arch; keystone carved or plain; door to the path or the side stair.
- <b>Stages</b> piers, <b>centering</b> raised across the path (path closed or detoured by the footpath rules for 2 game days), voussoirs, then walls and roof. Centering is the most visible stage.

| Module | Pieces |
| --- | --- |
| Piers and footings | 700 |
| Arch rings and keystone | 520 |
| Room walls | 1,100 |
| Floor beams and deck | 180 |
| Roof | 620 |
| Stair, door, windows | 280 |
| Stack, lantern | 200 |
| Total | 3,600 |

### 9.5 CR01 Smithy (T2, 3,400 pieces, 10 x 8 m)

- <b>Massing</b> `box` with an open forge bay on one side (`L` variant).
- <b>Walls</b> fire brick and stone `wall`, no upper floor, a wide `door` plus an open forge arch.
- <b>Roof</b> `gable`, one big `stack` over the hearth.
- <b>Signature</b> the large stack with an ember glow and an anvil on the forecourt. Lv2 adds a second hearth (a second stack). Lv3 adds a trip hammer (`mechanism`, water wheel).
- <b>Variants</b> forge bay left, right or rear; tool rack, barrels, bellows; water trough.
- <b>Stages</b> hearth and stack built before the roof (S4 to S8), the glow starts only when open (S13).

| Module | Pieces |
| --- | --- |
| Foundation and floor flags | 380 |
| Walls | 1,500 |
| Hearth, forge and stack | 520 |
| Roof | 760 |
| Door, forge arch, windows | 140 |
| Props (anvil, rack, barrels) | 100 |
| Total | 3,400 |

### 9.6 HS01 Inn (T4, 5,000 pieces, 14 x 10 m, two floors)

- <b>Massing</b> `L` or `U`, a front court or yard on the side.
- <b>Walls</b> stone ground floor, `frame` upper floor, `balcony` gallery facing the yard.
- <b>Roof</b> `gable`, a dormer line, two stacks. Lv2 sixteen beds (an extra wing), Lv3 a stable yard.
- <b>Signature</b> the hanging sign on a `bracket` and the lantern by the door, readable from 40 m.
- <b>Variants</b> sign motif; door on the corner or the front; gallery on one or two sides.
- <b>Stages</b> ground floor, deck (S6), upper frame, roof; the gallery is added in S10.

| Module | Pieces |
| --- | --- |
| Foundation and cellar | 400 |
| Ground-floor stone walls | 1,500 |
| Upper timber frame and infill | 1,000 |
| Floor beams and deck | 280 |
| Roof | 1,100 |
| Gallery and stair | 330 |
| Stacks, sign, lantern, doors, windows | 390 |
| Total | 5,000 |

### 9.7 MK06 Covered Arcade (T3, 4,600 pieces, 24 x 6 m)

- <b>Massing</b> `bar` with an open arched ground floor facing the path or ring.
- <b>Walls</b> `arch` x 8 on `pilaster` piers (3 m clear), back `wall` with shopfronts, `vault` or flat ceiling.
- <b>Roof</b> `leanto` over the arcade, or a `terrace` walkway (Lv2). Lv3 glass roof lights.
- <b>Signature</b> the repeating arches and the lanterns under them.
- <b>Variants</b> arch rise, 6 to 10 arches by plot length, shopfront colours alternate per bay.
- <b>Stages</b> pier row, then each arch built in turn (one centering reused along the row, which also lowers the cost), back wall, roof.

| Module | Pieces |
| --- | --- |
| Footings and flags | 520 |
| Piers and pilasters | 900 |
| Arches (8) | 1,000 |
| Back wall and shopfronts | 1,250 |
| Roof and rafters | 640 |
| Lanterns, brackets, details | 290 |
| Total | 4,600 |

### 9.8 MK08 Caravan Gate (T4, 7,400 pieces, 12 x 10 m arch)

- <b>Massing</b> `gate`: two flanking drums or square towers and a span with a 6 m passage.
- <b>Walls</b> heavy ashlar `wall`, `vault` over the passage, `arch` portals, `parapet` with crenels. Lv2 towers (taller `turret`); Lv3 customs loft over the span.
- <b>Roof</b> `terrace` over the span and `spire` or `hip` on the towers.
- <b>Signature</b> the great arch and two lanterns; a barred door leaf.
- <b>Variants</b> tower shape (round or square), crenel style, banner colours.
- <b>Stages</b> towers in step with the span. Heavy <b>centering</b> (a bigger falsework piece set); the gate leaf and lanterns are the last fit-out step and open the gate to Wheelday caravans.

| Module | Pieces |
| --- | --- |
| Foundation and flags | 800 |
| Towers (walls, turrets) | 2,500 |
| Vault and arch portals | 1,500 |
| Parapets and crenels | 700 |
| Roof, spires | 800 |
| Gate leaf, bars, lanterns | 360 |
| Passage paving and steps | 740 |
| Total | 7,400 |

### 9.9 MK05 Auction Hall (T4, 6,800 pieces, 18 x 14 m)

- <b>Massing</b> `box` with a front colonnade. The hall is a single large room with the auction floor inside.
- <b>Walls</b> stone `wall` with 6 `pilaster` piers carrying the roof trusses, `arch` colonnade on the front (5 arches).
- <b>Roof</b> big `gable` with a lantern ridge, slate. Lv2 gallery seats (an inside `balcony`), Lv3 rare-goods vault (a `vault` annex).
- <b>Signature</b> the colonnade and the bell turret over the door.
- <b>Variants</b> colonnade arches 3, 5 or 7; bell turret left or right; banner colours.
- <b>Stages</b> walls first, then <b>truss raising</b> (a visible crane lifts trusses, S8), roof slate, colonnade last. This is the hall most worth watching being built.

| Module | Pieces |
| --- | --- |
| Foundation and floor | 800 |
| Side and back walls | 2,100 |
| Colonnade (5 arches, piers) | 1,200 |
| Truss frame | 400 |
| Slate roof | 1,500 |
| Bell turret, doors, windows | 500 |
| Interior benches, steps, dais | 300 |
| Total | 6,800 |

### 9.10 GD05 Seers' Chapter House (T4, 7,600 pieces, 14 x 14 m, domed)

- <b>Massing</b> `drum` core with 3 wings and a cloister (Lv2). Crown or East Spur only.
- <b>Walls</b> pale ashlar `drum` (existing `ring1`), arched windows, `pilaster` ring, brass band.
- <b>Roof</b> `dome` with a lantern, a small `spire` on the stair `turret`. Lv2 cloister (an `arch` arcade around a court), Lv3 basin court with a cut basin (`mechanism`: water).
- <b>Signature</b> the dome with the brass armillary cap (existing `armil`).
- <b>Variants</b> dome tile colour from district accent; wing side; window count (8 or 12).
- <b>Stages</b> drum courses, timber ribs, ring beam, then dome tile rings from the bottom up, armillary last. Dome is the one-week build the dialogue already promises.

| Module | Pieces |
| --- | --- |
| Foundation | 700 |
| Drum and wing walls | 3,000 |
| Arched windows and doors | 400 |
| Band, pilasters, cornice | 500 |
| Dome and ribs | 1,900 |
| Turret and spire | 450 |
| Armillary and brass | 150 |
| Bell, basin and props | 500 |
| Total | 7,600 |

### 9.11 FT03 Temple of the Rising Water (T4, 7,600 pieces, 18 x 14 m or 18 x 18 m round)

Added in v1.1 at Forest's request ("a temple as a buildable object, with pillars and such"). The catalogue already held FT03 as an unillustrated hall; this recipe makes it the pillared temple. Stats (7,600 pieces, 3,850 dr, 12 builders x 8.4 days) are unchanged, so the economy still balances: 7,600 x 0.46 x 1.1 (bronze, pale stone) = 3,850.

- <b>Massing</b> `temple`, a new massing in the kit (10 in all): a raised `stylobate`, a closed <b>cella</b> (the inner room), and a colonnade. Three variants, picked by the world seed so each city has its own temple (TG weights):
  - <b>Prostyle (50 percent).</b> Porch of 6 columns across the front and 2 deep each side (10 columns), `pediment` over the porch, `gable` roof over the cella. 18 x 14 m.
  - <b>Peripteral (30 percent).</b> Columns all round the cella (6 front and back, 8 along each flank, 24 in all, 4 m clear gap). Piece count is held at 7,600 by a smaller cella and thinner walls. 22 x 14 m, needs a wider plot.
  - <b>Tholos (20 percent).</b> Round: 12 columns in a ring (r 7 m), `drum` cella, `dome` with an open <b>oculus</b> (a 1.6 m opening). At noon the sun falls through it onto the basin. 18 x 18 m.
- <b>Walls</b> pale ashlar `wall` for the cella, `quoin` at corners, a deep `band` for the frieze, bronze-edged doors (`door`, double, 3 m high).
- <b>Roof</b> gable in slate (prostyle, peripteral) or dome (tholos). Lv2 adds a `bracket` bell cote on the ridge or oculus ring. Lv3 adds the <b>water stair</b>: a channel and basin down the front steps (`mechanism`) that carries a thin sheet of water.
- <b>Steps</b> 7 to 9 broad steps on the path-facing side only (the front). The siting rule: the front steps face the path or the plaza, not the cliff.
- <b>Signature</b> the colonnade with its pediment (or the oculus dome), and the comet-eye emblem in the tympanum.
- <b>Variants</b> capital style (plain, leaf, water-leaf), column count 6 or 8 on the front, fluted or smooth shafts, pediment relief, acroteria (corner finials) in brass, lamp brackets between columns.
- <b>Props</b> the faith set: altar and basin, candle stands, banner poles, offering bowl (the same one as FT05).

| Module | Pieces |
| --- | --- |
| Foundation and `stylobate` slab | 700 |
| Front steps | 560 |
| Cella walls and quoins | 2,100 |
| Colonnade (10 columns, about 190 pieces each) | 1,900 |
| Entablature, frieze band and pediment | 900 |
| Roof (slate or dome tile) | 900 |
| Interior floor, altar, basin, benches | 360 |
| Doors, lamps, bronze, bell cote | 180 |
| Total | 7,600 |

<b>Stages.</b> A temple has two stages no other building has:

1. <b>Column raising (S4c).</b> Each column is laid in courses of 6 wedge blocks by hand like brick, but above 4 m the builders use a timber <b>sheerlegs</b> (a three-pole hoist, a `mechanism` shown only during construction) to lift capital blocks, then it is struck. The colonnade rises one course at a time all round, so it looks like a ring of pillars growing together.
2. <b>Entablature and pediment (S7b).</b> After the columns reach height, architrave blocks span the capitals, then the frieze band, then the raking cornice and the tympanum, which is filled last so the relief can be carved in place. The roof timber (S8) rests on the cella walls, not on the colonnade, so the order is safe.

Everything else follows the default flow. No scaffold under 4 m is needed for the steps; the scaffold goes round the cella and colonnade at their full height.

<b>Mesh and budget (TG).</b> The temple is a <b>landmark exception</b> to the per-building ceiling:

| LOD | Triangles | Notes |
| --- | --- | --- |
| LOD0 (under 60 m) | under 9,000 | Cella and steps merged into the chunk (about 5,200); columns as one instanced mesh of about 270 triangles each (12-flute shaft, 6 rings, capital, base) x 10 to 24 instances; pediment, entablature and relief about 1,500; interior visible through the doors about 800 |
| LOD1 (60 to 150 m) | under 2,200 | Columns as 8-sided shafts (about 60 each), flat walls |
| LOD2 | about 150 | Box, roof, a row of column quads |

Draw calls: 3 (the merged building, the instanced columns, the glass and emissive lamps) against the usual 1.3, which is within the 150 draw call building budget at 1,000 buildings. The temple is one of a kind, so the extra 1.7 calls cost nothing at scale. Kit cost: the 3 new modules, about 4 days (M).

<b>What it does for the city (proposal, TG).</b> Ties to the seers, festivals and the Still Pool:

- <b>Sanctuary.</b> 40 benches in the cella for the unhoused; sleeping there removes the unhoused mood penalty (already in the catalogue).
- <b>Rite of the Rising Water.</b> Each Loafday dawn a seer leads a short rite on the steps. People within 80 m who attend get +2 mood for 2 days; the rite also reads the river aloud, so it works as the Loafday omen reading (feeds the omen system, no new rules).
- <b>Offerings.</b> It is the main visible sink for the 0.5 percent offering share (valve 4), paid into the Tower Fund; the bowl at the foot of the steps fills with coin.
- <b>Festival hub.</b> Festival processions end on its steps (the Night of Lamps and the river festivals); fair mode adds +10 percent attendance mood within the plaza for the day (TG).
- <b>River gauge.</b> At Lv3 the water stair shows the current flow step as a water line on the steps (Still at the bottom, Torrent at the top), so the river can be read from the plaza without visiting the pool. This is the Tower-lore tie: the temple is where the city "listens" in public.
- <b>Jobs.</b> 1 seer (14 plus fee share, Station 4) and 2 caretakers (6, Station 1): 26 dr a day, as in the catalogue.

<b>Foundational?</b> Yes, recommended. It is one of a kind, it unlocks new functions (rite, offerings, sanctuary, processions), and it is a landmark. Proposed row for the layout design's section 16.2b (the layout thread owns that table):

| Foundational building | Eligible when (state, TG) | Unlocks for the city | What residents get |
| --- | --- | --- | --- |
| Temple of the Rising Water | A seers' tower, population 120 or more, reading income above 0, the path to its district at tier 3 | Rite of the Rising Water, offerings (Tower Fund), sanctuary beds, festival processions | A seer on duty, caretakers, mood from the rite |

Siting: Seers' district affinity (East Spur terrace) first, Bazaar Ring edge second. Needs a flat pad of 22 x 20 m (26 x 20 for the peripteral), a view corridor on its front and the steps facing a path. Only one Temple per city; further shrines use the Wayside Basin and the Pilgrim Steps. Payer: Tower Fund (spec 10A.6, faith buildings). Cost for Lv2 and Lv3 each is about 40 percent of the base (about 1,540 dr, 3,040 pieces, TG).

## 9A. Castle recipes (v1.2)

Written for the castle design (`oort-design/castle.md`). The castle uses the same kit and pipeline; this section adds the scale rules, four modules, two massings and the recipes. All numbers are TG.

### 9A.1 Scale rules for the castle

1. <b>Ashlar scale for fortification.</b> Curtain walls, towers and gatehouses are laid in blocks of 1.0 x 0.5 x 0.5 m (course height 0.5 m). A block is one piece. Two builders carry one block on a litter, and above 4 m a windlass hoist lifts it (the same `hoist` fixture as the temple's sheerlegs). Lay rate is 40 blocks per builder-day (TG, against 75 bricks).
2. <b>Single skin.</b> Only the outside face is laid as pieces. The inner face is a rendered skin (a flat baked quad, applied in S11) and the 2.4 m core is rubble fill drawn as one rising rough mass per run (`core`, one scaled mesh, not counted). This halves the piece count and matches how the castle thread budgeted: 2 blocks per square metre for ashlar, 8 pieces per square metre for brick-scale walls (against 16 in the live game).
3. <b>Brick scale for buildings.</b> Great hall, kitchens, barracks, quarters, palace, chapel and stables use the normal brick (0.5 x 0.25 m) with the single-skin rule. Palace stone is pale ashlar in colour only, not in block size.
4. <b>Rendering.</b> Ashlar blocks are flat quads with joints from the palette texture (2 triangles a block), and only corners, quoins, batter, merlons and loops are real geometry.

### 9A.2 New modules and massings

| Name | Kind | What it gives |
| --- | --- | --- |
| `crenel` | module | Battlement: a parapet with merlons every 2 m, as one instanced merlon mesh (3 shapes: square, swallowtail, rounded). No pieces; each merlon is one hod carry. |
| `loop` | module | Arrow slit, 3 variants (plain, cross, keyhole). Instanced; cut into the course as an opening so the `wall` run leaves a gap. |
| `battered_base` | variant | `plinth` plus a batter parameter on `wall` (lean 8 to 12 degrees over the first 2.5 m, 10 percent more pieces). |
| `portcullis` | module | Iron-shod grid in a stone slot, raised and lowered by a windlass; animated by the gate state. 1 instanced mesh plus 2 gate leaves. |
| `run` | massing | A wall run between two towers, following the plan polyline. One small site each (22 to 46 m). |
| `tower` | massing | Round, square or D-shaped, 14 to 20 m, with a roof from the pool (cone, flat parapet, dome, hip). |

Kit total: 37 modules (33 plus 4), 12 massings (10 plus `run` and `tower`).

### 9A.3 From the castle plan to recipes

The castle plan (drawn once at the survey, saved as the 4 KB JSON) becomes recipe parameters. Streams are the castle thread's: `shape`, `towers`, `gates`, `palace`, `garden`, `order`, `names`. Rules the kit enforces on top: no two adjacent towers share a roof, tower heights never repeat in a row, at most 2 same-shape towers in a row (castle design), palace wings differ in length by 2 to 6 m, and every wall run draws its own course banding and block tint so a 300 m wall never reads as one texture.

### 9A.4 Recipes

<b>Curtain run (`run`, ashlar scale).</b> Per 100 m of wall, 10 m high (9 to 11 by seed), 2.4 m thick.

| Module | Pieces per 100 m |
| --- | --- |
| Outer face (2 blocks a square metre) | 2,000 |
| Battered base | 200 |
| Wall-walk flags (1.6 m) | 160 |
| Total | 2,360 |

Crenels, loops and brackets are instanced and not counted. A 350 m wall is about 8,300 pieces. Variants: parapet height 1.2 to 1.5 m, merlon shape (square for Martial, swallowtail for Courtly), loops every 6 or 9 m, a stair every 80 m, a hoarding (timber gallery) on the exposed run at Martial. Stages: R0 pegs and rope, R1 trench and base, R2 outer face in 2 m lifts with the core tipped and rammed behind, R3 walk flags, R4 merlons set, R5 inner render skin.

<b>Towers (`tower`, ashlar scale, 17 m high on average).</b>

| Shape | Plan | Outer face | Base | Floors | Roof | Trim and loops | Total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Round (60 percent) | r 3.5 to 5 m | 900 | 90 | 100 | 180 | 30 | 1,300 |
| Square (25 percent) | 7 to 9 m | 1,090 | 110 | 110 | 170 | 120 | 1,600 |
| D-shaped (15 percent) | 8 m, flat toward the field | 970 | 100 | 100 | 150 | 80 | 1,400 |

Weighted average 1,390; 8 towers are about 11,100 pieces. Roof pool: cone (timber ribs then tiles), flat parapet with a `crenel`, dome (tile rings), hip (rafters then slate). Variants: projecting machicolations at the top (corbel ring), a stair turret on one side, a tower banner. Stages: ring courses with scaffold levels, floors set as the wall passes each level, roof last. The hoist moves up with the lifts.

<b>Main gatehouse with portcullis (`gate` massing, ashlar scale, 6,000 with the first low wall).</b>

| Module | Pieces |
| --- | --- |
| Two flanking D-towers | 1,300 |
| Front and back facade walls | 1,200 |
| Passage walls and barrel vault (both faces laid) | 1,100 |
| Upper chamber and parapet | 500 |
| Arch portals and voussoirs | 350 |
| Portcullis slot, windlass house and leaves | 150 |
| Machicolations | 100 |
| Low first wall around the Lodge yard | 1,300 |
| Total | 6,000 |

Variants: passage 4 to 6 m, one or two portcullis, round or pointed portal, toll window left or right, Seers' Gate (smaller, no portcullis, a bell). Stages: towers rise with the span; <b>heavy centering</b> for the vault and portals (reused for the Seers' Gate); portcullis frame set before the roof; the portcullis and the leaves are hung last and animate from the Gate state.

<b>Great hall (brick scale, 24 x 11 m, 9 m walls).</b>

| Module | Pieces |
| --- | --- |
| Foundation | 130 |
| Walls | 4,030 |
| Slate roof | 1,980 |
| Hammerbeam trusses | 450 |
| Floor flags, dais, hearth | 350 |
| Porch, doors, windows | 600 |
| Total | 7,540 |

<b>Kitchens and larder (14 x 10 m, 6 m):</b> foundation 70, walls 1,840, roof 1,050, hearth and stacks 500, larder vault 300 = 3,760. <b>Cistern (6 x 6 x 4 m deep, vaulted):</b> 900. Together with the hall this is C3 at about 12,200.

<b>Barracks and armoury (24 x 9 m, two floors):</b> foundation 110, walls 3,170, roof 1,620, floors 72, stairs and stacks 280, armoury strongroom 350 = 5,600. <b>Knights' quarters (14 x 9 m):</b> foundation 65, walls 2,210, roof 945, floors 42, stacks 150 = 3,412 (about 3,400). <b>Stable yard (outside the wall):</b> stable block 22 x 8 m single storey with a hay loft: foundation 90, walls 1,536, lean-to roof 1,320, loft deck 60, farrier forge 400, paddock fence 200, trough 44 = 3,650. Together about 12,650 for C4. The stable yard uses the open `row` massing (a stall row of 8 to 16 boxes), a muck yard prop slot kept downwind, and a sally port if it adjoins the wall.

<b>Chapel (12 x 8 m, or a 10 m round dome for the Devout seed):</b> foundation 100, walls 1,000, roof or dome 650, interior 250, bell, doors and windows 300 = 2,300.

<b>Palace (four styles, brick scale, single skin).</b> Walls count 6.4 pieces per net square metre (8 less 20 percent openings), roof 6 per square metre of slope, foundation 0.5 per square metre. Totals exclude the great hall and the chapel.

| Style | Massing | Build | Pieces |
| --- | --- | --- | --- |
| Hall and wings (40 percent) | `U`, forecourt | 2 wings of 20 x 10 m, 2 floors (5,270 each), a link gallery 600, treasury vault 700 | 11,840 |
| Courtyard palace | `court` | 4 ranges around a cloister 18 x 18 m: ranges 3 x 3,900, one range with the lodgings 3,500, cloister arcade of 28 bays 1,900 | 17,100 |
| Tower palace | `drum` or square keep | Donjon 14 x 14 m, 24 m high, 6 floors: walls 8,000, roof 700, floors 600, stair turret 500, attached passage to the hall 300 | 10,100 |
| Terrace palace | `row`, stepped | 3 halls of 14 x 9 m on three levels with a stair between: 3 x 3,700, terrace walls and stairs 1,600, treasury 700, sea balcony 200 | 13,600 |

Courtly and Devout favour the courtyard palace and Martial the tower palace (castle design), so total castle cost follows temperament. Variants (all styles): axis within 15 degrees of the fall line, wing lengths 12 to 26 m, hip or gable roof, dome chance 20 percent, 0 to 3 spires, 0 to 4 balconies, brass sun-ring finial, pale ashlar colour with blue-grey slate. Stages: ground floor, deck (S6), upper floor, roof, with the lodgings roofed first so the royals can arrive (castle C5).

<b>Gardens (instanced plants plus built parts).</b> Plants are instanced (the vegetation thread owns species and seasons); the pieces below are the built parts including ward paving.

| Type | Build | Pieces |
| --- | --- | --- |
| Terrace garden | Ward paving 2,800, terrace walls 1,500, steps 400, fountain 300, pergola 300 | 5,300 |
| Cloister garden | Court paving 1,500, arcade of 28 bays 3,300, well-head 250, paths 650, fountain 300 | 6,000 |
| Knot and orchard | Paving 2,800, knot beds and low walls 1,200, orchard trellis 600, benches and hives 100, fountain 300 | 5,000 |
| Wild garden | Paving 1,800, pool edge 600, rocks 400, footbridge 300, pavilion 600 | 3,700 |

Garden stages: paving and walls first (the builders), then plants arrive as the gardeners plant (instances appear one bed at a time), then water (hand-carried first, then a lift). It sits on the sheltered, sea-view side and never on the stable side.

### 9A.5 Reconciliation with the castle design

| Stage | Castle design (pieces) | Kit estimate | Difference |
| --- | --- | --- | --- |
| C1 survey, gatehouse, first wall | 6,000 | 6,000 | 0 |
| C2 wall runs and towers | 18,000 | about 19,400 (walls 8,300, towers 11,100) | +8 percent |
| C3 hall, kitchens, cistern | 11,000 | about 12,200 | +11 percent |
| C4 barracks, quarters, stable yard | 11,000 | about 12,650 | +15 percent |
| C5 palace wings and lodgings, chapel | 14,000 | 12,400 to 19,400 by style | style dependent |
| C6 garden and paving | 6,000 | 3,700 to 6,000 | within |
| C0 lodge and C7 optional parts | 3,000 and 6,000 | same | 0 |
| Total | about 75,000 | about 75,000 to 85,000 | 0 to +13 percent |

Recommend the castle design raises C2 to 19,400, C3 to 12,200, C4 to 12,650 and sets C5 by palace style (12,400 to 19,400 with the chapel). At 0.46 dr a piece the whole castle is about 34,700 to 38,900 dr (+1,100 to +5,300 dr against 33,600). Cost for ashlar needs a material factor of 1.1 (cut stone) to be applied to C1 and C2 only.

<b>Time.</b> Ashlar pieces (about 25,400: walls, towers, gatehouse and first wall) at 40 a builder-day are 635 builder-days; brick-scale pieces (about 50,000 to 59,000) at 75 are 670 to 790. Total 1,300 to 1,430 builder-days. At 25 percent of the builders that is about 130 game days only with 40 to 44 builders in town (10 to 11 on the castle). At 30 builders (7.5 on the castle) it is about 175 to 190 days. The economy thread should confirm the builder count.

<b>Rendering budget.</b> Ashlar blocks cost 2 triangles each, so the curtain wall is about 16,500 near plus about 8,000 for base, merlons and loops (25,000, inside the castle design's 30,000). Towers are about 3,000 each at LOD0 (24,000 for 8, against 20,000 in the castle design: raise that line to 24,000). Everything else follows the castle design's total of about 175,000 to 190,000 near, which stays under the 250,000 cap. Draw calls stay at about 35.

### 9A.6 Assets for the modeling thread

Merlon set (3 shapes, about 40 triangles each), arrow loop (3 variants, about 30), machicolation corbel (about 50), portcullis grid (about 400) and two gate leaves with iron straps (about 300 each), windlass and hoist (about 200), tower roof cones (about 150), dome tile ring (kit), battlement hoarding section (about 200), tower and gate banners (cloth quads), palace lancet and mullioned window sets (about 120 each), brass sun-ring finial (about 100), spire (about 150), well-head (about 250), fountain (about 400), horse trough and hay rack (about 100 each), farrier forge (about 400) and a stable stall door (about 120). All in the pale stone, brass and blue-grey slate palette on the shared atlases.

## 10. Effort and ranked build order

| Rank | Work | Effort | Needs | Why here |
| --- | --- | --- | --- | --- |
| 1 | Kit core: recipe loader, plan pipeline, stage tags, the 12 modules the live game already has (plinth, wall, drum, dome, spire, door, window, band, armil, scaffold, ring, cone) re-expressed as data | L | Review steps 1 and 3; Engine Plan RNG streams | The live types keep working while the kit replaces them. |
| 2 | Stage engine: `st`, `ord`, `req`, centering and support rules; sub-stage UI text ("raising the centering") | M | Rank 1 | Makes arches, roofs and balconies build in a believable order. |
| 3 | Missing modules, in order: `gable` and `leanto`, `stack`, `arch`, `balcony`, `stair`, `frame`, `canopy`, `pilaster`, `vault`, `terrace` | L | Rank 2 | Unlocks the sample recipes. |
| 4 | First ten recipes (section 9), then check pieces and visuals against the catalogue | M | Rank 3 | Proves the generator on real types. |
| 5 | Repetition checks, hash and re-roll, per-lot variation list | S | Rank 4 | Without it every Stair Row looks like the last. |
| 6 | Class and district tables as data; accent swatches from the Figma style guide | S | Rank 5 | Skyline reads as districts. |
| 7 | Bake tags and the instanced-details tier; window pool growth | M | Engine Plan E3 and E5 | Keeps draw calls down. |
| 8 | Age and wear shader values; accretion tint for upgrades | S | Rank 7 | The visible growth feel. |
| 9 | Recipe waves for the remaining groups (homes, hospitality, storage, farming, faith fixtures) | M per wave | Rank 5 | About 60 mostly S types. |
| 10 | Rest of the catalogue by group; special mechanisms (water wheel, crane, clockwork) | M per wave, L for mechanisms | Rank 9 | Completes the 162. |
| 10c | Castle: `crenel`, `loop`, `battered_base`, `portcullis`, `run` and `tower` massings, castle recipes (9A), single-skin and ashlar-scale rules | M to L | Rank 3, Rank 10b hoist | Castle thread. `core` fill mesh is the new part. |
| 10b | Temple: `column`, `pediment`, `stylobate`, sheerlegs stage, three variants | M | Rank 3 (`arch`, `stair`, `dome`) | Forest's pillared temple. Can ship early as the first landmark. |
| 11 | Stress test and budget tuning (8.5) | S | Rank 7 | Measured, not assumed. |

## 11. Hand-offs

- <b>Game code thread:</b> ranks 1 to 4 first, adopted at the Engine Plan's steps E1 (RNG, clock), E3 (pools) and E5 (chunks). The kit's output must keep the live piece format.
- <b>Engine thread:</b> the bake tags (`mod`, `hold`), the detail pool contract and the debug overlay entries in 8.5.
- <b>Layout thread:</b> the plot fields the kit needs: `slopeClass`, `frontSide`, `partySides`, `cliffSide`.
- <b>Docs thread:</b> stage names for sub-stages and the new modules (centering, truss raising, rock cut) for the builders' chatter.
- <b>Figma:</b> exact accent swatches per district and a set of elevation sheets for the ten sample recipes. Without them the palette is a family hint.

## 12. Decisions and open questions

For Forest:

1. <b>Door to the path on arches.</b> Should the path be closed during centering (2 game days) or should the planner only build Arch Houses where a second route exists? Recommended: the second route.
2. <b>Mirroring.</b> Allow a 50 percent flip of asymmetric types? Recommended: yes.
3. <b>Wear.</b> Allow the city to visibly age and refresh every 10 game days? Recommended: yes, it is free.

Dependencies:

- The kit uses the Engine Plan's chunk bake (E5). Without it the draw-call budget in section 8 is not reachable, only the recipe and stage parts are.
- Piece density is tied to the live brick size. If the brick size changes again the piece-share tables must be re-fitted, not the recipes.

## 13. Change log

- 26 Nov 2026: v1.2. Castle recipes (9A): ashlar scale and single-skin rule, 4 modules, 2 massings, curtain run, 3 towers, gatehouse, great hall, quarters, 4 palace styles, chapel, 4 gardens, stable yard, reconciliation with the castle design.
- 26 Nov 2026: v1.1. Temple of the Rising Water recipe (9.11): modules `column`, `pediment`, `stylobate` (33 modules), `temple` massing, column raising and entablature stages, landmark triangle budget, city function, foundational proposal.
- 26 Nov 2026: v1.0. Kit of 30 modules, recipe schema, repetition rules, stage list, Station and district tables, draw-call budget, ten sample recipes, ranked build order.
