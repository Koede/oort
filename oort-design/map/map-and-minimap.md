> Version 1.2, 26 Nov 2026. Design only, no game code. Every number marked (TG) is a tuning guess. Reads: UI style guide (`oort-design/ui/ui-style-guide.md`), World and Terrain Spec v1.0 (`oort-world/world-and-terrain-spec.md`, sections 2, 8, 11), Organic City Layout (`oort-design/layout/organic-city-layout.md`, sections 4, 7), Footpaths and Wayfinding, Quality of Life page (features 2 waypoint trail, 6 needs overlay, 1 fast travel). Effort: S under a day, M 1 to 3 days, L a week or more.

## 0. Summary

One full map screen (key M, SC-14) and one minimap in the HUD corner. Both are read-only views of the terrain grids and the simulation snapshot. The full map is a diviner's notebook page: a hand-drawn-feel terrain sheet, with places written in Marcellus and the rest in Atkinson Hyperlegible. Discovery is by walking: the map is blank until the player has been near it. The map is rendered once per chunk into a texture and only dirty tiles are redrawn. Markers are DOM, as the style guide requires.

## 1. Scope and frame

| Item | Value | Source |
| --- | --- | --- |
| World box | x -200 to 200, z -300 to 20 (400 by 320 m) | World spec 1 |
| Map grid | the 2 m sim grid, 201 by 161 cells | World spec 8.1 |
| Tile for map drawing | one 32 m terrain chunk = 16 by 16 cells; 143 tiles, 130 hold land | World spec 3 |
| Base tile texture | 128 by 128 px (4 px per m) | (TG) |
| Full base texture set | 143 x 128 x 128 x 4 bytes = about 9.4 MB, held as an atlas of 13 by 11 tiles (1664 by 1408 px) | (TG) |
| Minimap | 180 px square (TG), 2 px per m, 90 m radius around the player | (TG) |
| North | north-up on the full map and the minimap (decided by Forest, 26 Nov 2026); no heading mode in v1 | decided |
| Zoom steps (full map) | 0.5x, 1x, 2x, 4x, where 1x fits the whole 400 by 320 m box to 880 px height | (TG) |
| Pan and zoom | mouse drag, wheel, keys I J K L pan and + - zoom, Home recentres on the player | (TG) |

## 2. Data the map needs (from the world spec)

| Grid | Used for | Read at |
| --- | --- | --- |
| `height` | contour lines (every 8 m, TG) and hillshade | bake only; hillshade baked into tile |
| `class` (0 flat, 1 gentle, 2 steep, 3 cliff) | terrain colour bands | bake, updated on pad edits |
| `district` | district tint and name placement | bake (and fixed after bake) |
| `hole` | caves and the Swallow drawn as dark marks | bake |
| `rain`, gully flag | gullies and river (drawn as a ribbon, not from the grid alone) | bake |
| `nav` | route trail and fast-travel check | runtime, read through `OORT.terrain` |
| path tiers (footpath canvas) | wear overlay | runtime, on tread change events |
| discovery bitmask (new, see 5) | what is shown | runtime |

No map code computes terrain. It calls `OORT.terrain.slopeAt`, `classAt` and `chunkOf` only when it needs a single value, and reads the baked tiles otherwise.

## 3. Map screen layout

| Area | Content | Notes |
| --- | --- | --- |
| Main sheet (centre) | terrain tiles, districts, river, paths, markers | fills the panel, slide in 12 px, 160 ms (style guide) |
| Title (top left) | "Map of Oort" in Marcellus, with the current district name | Marcellus, 16 px+ |
| Layer tabs (top) | Terrain, Paths, Needs, Places, Fast travel | keys 1 to 5 in the map; Tab cycles |
| Legend strip (bottom) | the active layer's key, each item with shape and word | never colour alone |
| Selection card (right) | name, what it is, one next step, Pin button | max two panels deep; the card is panel 2 |
| Zoom and close (corners) | zoom buttons, close button | 48 px targets |

Esc closes the selection card first, then the map. Opening the map does not pause time (decided by Forest, 26 Nov 2026).

## 4. Markers

All markers are a shape plus a word, with a text label shown at 2x zoom or on focus. Icons are SVG in the UI kit style, one stroke weight.

| Marker | Shape | Colour token (with shape) | Shown on |
| --- | --- | --- | --- |
| Player | comet-eye mark (gold corner ticks around it) | limestone #ece6d4 | all |
| Pinned target | ring with a short tail | lantern #e6b862, the only accent use here | all |
| Waypoint trail | dotted line of light motes | info #7fb2ff, dotted pattern | all, next 40 m only (QoL 2) |
| Shop | square with a roof notch | station Trades #d98a4e | Places |
| Workplace | triangle pointing down | station by class (Hands, Trades, Keepers, Tower and Guild, Court) | Places |
| Home | small house outline | limestone | Places |
| Quest step | diamond | lantern outline | Places, Quests |
| Fast-travel post | lantern glyph | lantern | Fast travel |
| Landmark (tower, shrine, pool) | star with four points | limestone, with a glow | Places |
| Cave mouth and Swallow | dark circle with a ring | mist #9eacc2 | Terrain |
| Unmet person | silhouette with "last seen near" area (QoL 8) | mist, dashed outline | Places |

Station colours are placeholders (style guide open question 2). The map must read correctly if they change.

## 5. Discovery (fog of war)

| Rule | Value | Note |
| --- | --- | --- |
| Discovered when the player is within | 12 m of a cell (TG) | checked once a second, not per frame |
| Undiscovered cell | shown as the silhouette only: contour line and slate fill, no district, no paths, no names | so the hill is visible, not its content |
| Heights from above | the cliff silhouette is always visible (the terrain is a landform, not a secret) | keeps the view corridors readable |
| Place names | revealed on first visit within 30 m, or when a seer or quest names them | Content: Places and Street Names |
| District names | revealed when the player has walked into the district once | |
| Save format | 1 bit per cell, 201 by 161 bits = 4 KB, saved with the city | |
| Reset | none; discovery only grows | |

Note on district names: the name bank (`oort-game/data/core/names.json`) holds people's names, not place names. District names come from the layout table, section 7 (Bazaar Ring, Shelf Row, Hillside Homes, West Spur: Scholars, East Spur: Seers, Gorge Rim, Crown Court, Cypress Hollow, Quarry, East Meadow, Windmill Plateau, Works edge). If the Places content page sets different names, that page wins.

## 5a. Seasonal tints (decided by Forest, 26 Nov 2026: full seasons)

| Rule | Value |
| --- | --- |
| What changes | a season tint over the terrain atlas, paths and water; one tint per season |
| Season names and dates | from Content: Calendar and Festivals (season clock, SCS 3.1); this page does not name them |
| How it is drawn | a single blend layer over the atlas (multiply, 40 percent, TG); no atlas re-render when the season turns |
| Contrast | tints must keep every band and pattern readable; checked in all four palette modes |
| Markers and patterns | never tinted; shapes, patterns and words stay the same in every season |
| Transition | the tint cross-fades over one game day (TG); reduce motion makes it instant |
| Low-spec | the tint is applied as a flat colour, no blend (QoL 16) |

## 6. Layers

| Layer | Shows | Encoding (never colour alone) |
| --- | --- | --- |
| Terrain | class bands, contours, hillshade, river ribbon, gullies (reed dash), cave marks | flat: solid slate2; gentle: slate with fine dots; steep: diagonal hatch; cliff: dense hatch plus darker fill; river: wavy line |
| Paths | footpath tier per cell (wear), only discovered cells | tier 1 worn: dotted; tier 2 gravel: dashed; tier 3 cobble: solid thin; tier 4 stone: solid thick; tier 5 flagstone: double line |
| Needs | the same tints as the needs overlay (QoL 6): Water, Food, Bricks, Workers, Housing, Mood | green tick, amber dot pattern (thin), red stripes (short), per building and per district |
| Places | shops, workplaces, homes, landmarks, unmet people | the shapes in section 4 |
| Fast travel | unlocked links (QoL 1) and posts | lantern posts, dashed link line; locked links not drawn |

Needs thresholds match QoL 6: amber under 1.5 days cover, red under 0.75 days. The layer reads the snapshot; it computes no economy.

## 7. Minimap

| Item | Rule |
| --- | --- |
| Shape | rounded square, slate panel at 40 percent opacity (style guide: thin, mostly transparent) |
| Content | same tiles as the full map at 2 px per m, plus player, pin ring and trail, path tiers as thin lines |
| Discovery | same bitmask; undiscovered area is the silhouette only |
| Off-screen pin | a compass tick at the edge pointing to the pin (QoL 2) |
| Hide | a setting; off in conversations and shops |
| Orientation | north-up always; the player arrow turns to show heading |
| Motion | player marker eases over 160 ms; reduce motion makes it instant |

## 8. Performance

| Task | Rule | Budget (TG) |
| --- | --- | --- |
| Base render | draw each tile once when first needed (on load, or when discovered) into the atlas | 143 tiles, under 150 ms total in a worker-free build |
| Dirty tiles | a `terrain.edit` event marks the affected chunks dirty (World spec 2.5); redraw only those | at most 6 tiles per frame |
| Wear overlay | updated at 1 Hz from path tier changes; redraw only tiles with a tier change | |
| Discovery | bitmask change marks the tile dirty; redraw the tile's fog layer only | |
| Markers | DOM elements, pooled; at most 200 visible; the rest clustered by district | |
| Map frame | canvas composite of the atlas, zoom and pan as a transform, no per-frame redraw | 60 fps on the map |
| Minimap | redrawn 4 times a second, 180 by 180 px, from the same atlas | |
| Memory | atlas 9.4 MB plus fog 4 KB | |
| Low-spec | minimap at 2 times lower rate (2 Hz); wear overlay off | matches QoL 16 |

## 9. Accessibility

| Need | Rule |
| --- | --- |
| Reading | Marcellus only for titles; body text 14 px, scales with UI text size 90 to 200 percent |
| Colour | every layer has a shape or pattern; palette modes Standard, Red-green safe, Blue-yellow safe, High separation |
| Keyboard | cursor keys pan, +/- zoom, Tab steps through markers in order of distance, Enter opens the card, P pins |
| Screen reader | a list view (toggle) gives every visible place with name, distance in metres, direction and state |
| Targets | 48 px for every control and marker at 1x zoom (markers may cluster) |
| Motion | pan and zoom are instant under reduce motion; no flashes |
| Gamepad | left stick pans, shoulder buttons zoom, A selects, Y pins |

## 10. Fast travel on the map (link to QoL 1)

- Select a lantern post to see its links. "Ride to ..." is enabled only for unlocked links with tier 2 or higher.
- The map never starts a ride. The ride starts from a post in the world (QoL 1). The map shows the choice only.
- Locked links show as "Walk the path five times to unlock a ride", not their endpoints.

## 11. Build order

| Rank | Step | Effort | Why this order |
| --- | --- | --- | --- |
| 1 | Discovery bitmask, 12 m reveal, save field | S | Everything on the map is filtered by it; cheap |
| 2 | Base tile atlas from the baked grids (class, hillshade, contours) | M | Biggest visual payoff; uses data from World spec step 1 |
| 3 | Minimap on the atlas, north-up | S | Shows value on screen early, ships with step 2 |
| 4 | Full map screen with pan, zoom, title, close, Esc | M | Needs the atlas |
| 5 | Places and markers (DOM pool, shape set, Tab order, cluster) | M | Depends on names and places content |
| 5a | Seasonal tint blend (5a), tied to season clock | S | Needs step 2 atlas only |
| 6 | Waypoint trail and pin on the map and minimap (QoL 2) | M | Reads flow fields already in the sim |
| 7 | Paths layer and wear tiers (footpath design) | S | Reads tier data; needs step 2 dirty tiles |
| 8 | Needs layer (QoL 6) | S | Same tints as the overlay; reuse code |
| 9 | Fast-travel layer and post selection (QoL 1) | S | Needs the ride feature (QoL 1 is L) |
| 10 | Screen-reader list, gamepad, reduce motion | M | Required before release |
| 11 | Low-spec path (QoL 16) | S | Last, tied to the low-spec mode |

Effort total: 3 S, 6 M, 0 L in the map itself. The ride feature is L and sits in QoL 1.

## 12. Assumptions and open decisions

| # | Item | Default in this spec | Who decides |
| --- | --- | --- | --- |
| 1 | Undiscovered cells show the silhouette | yes | Forest |
| 2 | Map opening pauses the sim | no. Decided by Forest, 26 Nov 2026 | done |
| 3 | Minimap rotates to heading or stays north-up | north-up. Decided by Forest, 26 Nov 2026 | done |
| 4 | District names come from layout section 7 | yes; Places page wins if it differs | Layout and Places thread |
| 5 | Station colours | placeholders from the style guide | Art (Figma) |
| 6 | Contour interval | 8 m (TG) | Map thread after a visual check |
| 7 | Season tints (5a) | full seasons, decided by Forest | done |

## 13. Change log

- 1.0, 26 Nov 2026: first version.
- 1.1, 26 Nov 2026: Forest decided: undiscovered ground shows the silhouette; opening the map does not pause time; the minimap is north-up only (no heading mode in v1); full seasons, with seasonal terrain tints (section 5a).
- 1.2, 26 Nov 2026: seasonal terrain tints added (section 5a), from Forest's decision on full seasons.
