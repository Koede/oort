# QA: ugly parts reworked (polish pass, 26 Nov 2026)

Opus thread "Rethink ugly parts of the game". Published to the private build, version 22 (latest) (https://claude.ai/artifact/4BvGemMtMkJc69XfzFCN9G). Screenshots: `oort-game/shots/ugly/` (before-*.png and after-*.png).

## Where the code lives

- `modules/polish.js`: a runtime restyle of what base.html builds. It changes looks only (no sim state, colliders or saves). Each section is wrapped on its own, so one failing section never stops the others. Original and procedural, so it is safe for the shareable build. The quarry section only acts when the private pack is loaded.
- `modules/polish.py`: the build hook. It needs **one line at the end of `src/build.py`**, just before the final write:
  `exec(open('/mnt/project-files/oort-game/modules/polish.py',encoding='utf8').read())`
  Until the build thread adds it, the next build from `src/` drops the polish pass.
- polish.py also inlines the shareable model kit (`oort-assets/models/dist/oort-models.js`, 123 KB). fishing.js and ore.js now use its boats, pier, quay slab and bloomery when `window.OortModels` exists.
- Debug handle in the browser: `__ug.UG.on` lists each section and what it changed.

## Before and after

| # | Where | Before | After |
|---|---|---|---|
| 0 | Whites everywhere | Sun 1.15 plus sky 0.84 pushed limewash past 1.0, so walls and parapets clipped to flat white or cyan shapes with no form. | A soft highlight shoulder (custom tone mapping above 0.74, hue kept). Everything darker is unchanged. Bricks, parapets and walls show their shading again. |
| 1 | Horizon | 16 seven-sided grey prisms (the far diviner cities), flat lit, the same colour as fog. | Eroded mesas: noisy outline, three stepped tiers, an undercut at the sea, rust and terracotta strata on slate, scrub on top, and 2 to 4 pale towers with verdigris caps, which the old amber halos now light. Fog at 70 percent on these only, so the form reads. |
| 2 | Hills and terrace risers | Rock was painted into the ground texture in 2 m cells, so steep ground showed grey zig-zag staircase patches. | The terrain shader drops the painted cells and draws rock from the real slope, with noise-broken edges, banded strata (slate to warm sandstone) and a darker lip where grass meets rock. |
| 3 | Wheat fields | Eight green or gold boxes per field. | 2,448 instanced wheat tufts (one draw call) in rows on the soil bed. They sway in the wind, grow with the plot, ripen from green to gold, and drop to stubble when reaped. |
| 4 | Mason's yard and sawpit heaps | A single scaled white or grey box per heap. | Four bonded pallet stacks of dressed blocks, a rubble pile of rough stone, a log pyramid and a crossed beam crib. Each fills and empties piece by piece as the store changes. |
| 5 | The Quiet House | Flat bright-white walls, plus a gable made of stepped boxes that read as a staircase. | Warm limewash with a painted plaster texture (mottled wash, flaked patches showing rubble stone, rain streaks, grime at the foot). True triangular gables with a tie beam, king post, struts, barge boards and a small brass vent. |
| 6 | Quarry boulders (private pack) | The pack's 8x1 palette ramp runs from near black to cream and has no sRGB decode, so the boulders rendered as dark violet. | The same ramp, lifted to weathered limestone and slate, with flat shading. |
| 7 | Seasons module: far trees | Trees beyond 60 m became a 6-sided cone, a grey spike next to the round-crowned pack trees. | A trunk and a two-lobe faceted crown (50 triangles, vertex-shaded: dark trunk and underside, lit top). Same instance colour and seasonal tint as before. |
| 8 | Fishing module: boats, quay, fishers | Box hulls with a stick mast, box quay and pier, fishers made of a box, a ball and a disc. | The kit's clinker SKIFF and COVE_BOAT, the PIER and the QUAY_SLAB when the kit is loaded. Without it, a shaped open hull (flared sides, pointed stem). Fishers wear a flared smock and a wide rush hat. |
| 9 | Ore module: bloomery scaffold | A see-through brown slab hovering at 3 m. | Lashed poles, a plank deck and rails. |
| 10 | Sea cliff under the town (Forest chose slate and rust strata) | A grid of 5 m flat cubes plus 60 loose chunks, reading as tiles; lilac struts and a pale arcade at the waterline. | One sculpted face (polish.js `ugCliff`): ledges, buttresses, fissures and an undercut, slate banded with rust and terracotta, a wet dark band at the sea line. The Murmur's arched mouth sits in a recessed frame and the struts and arcade take the face's wet slate. `UG_CLIFF.pal` also offers 'lime' and 'basalt'. |
| 11 | Temple of the Rising Water (Forest picked it next) | A black slab between the front columns (the lot's dark core block filled the porch), a lilac footing band and lilac floor, a cold blue-grey hall, columns like fish scales up close, and on slopes the podium hung in the air with the stair ending at a drop. | No core block, so the porch shows the cella wall and bronze door. Warm footing, paving and flagstones. One warm lamp-light in the hall. 8-face aligned drums. On slopes, a battered stone terrace and the stair carried down to the ground. |
| 12 | Hill risers (terrain shader, polish.js) | One regular sine stripe of rock, the same everywhere: the crown hill read as a striped drum. | Beds of uneven thickness that dip and pinch across the slope, each its own stone (slate, sandstone, rust, pale lime), with dark seams and vertical joints; fine noise breaks the rock and grass edge. |
| 13 | Fishing Quay (fishing.js, polish.js) | The landing floated 12 m out with no way down, and the sea-mist plane at y -11 sat exactly on its deck and washed it navy. | Access is now the Cove Stair (covestair.js, another thread); my interim stair and link slab were removed so they do not clash with it. The mist plane drops to -11.7 (polish.js `ugMist`), still above the sea. |
| 14 | Grain buildings (grain.js) | The granary roof was a butterfly (both slopes rose to the eaves: rotation sign flipped) with open gables; the masons' banker shed at the quarry was a brown box hut beside one flat blue-grey slab on posts. | Granary roof pitched the right way with a filled gable. Banker shed: a pitched boarded roof with ridge, tie beams and middle posts; the store hut is limewashed with corner posts, a terracotta roof and a lamp. |
| 15 | Wheat on later fields (polish.js) | The polish wheat only covered the starting fields; fields the grain module sows later still showed eight flat golden slabs. | The wheat mesh rebuilds whenever the number of fields changes. |
| 16 | Castle wild garden (castle.js) | The pond was 26 upright blue slate blocks in a ring, paved over by the garden paving, with no water showing; blue slate boulders lay about. | A sunk, mossy stone edge of 44 stones, the paving leaves the pond open, dark still water fills it, and the boulders are mossy grey and half sunk. |
| 17 | Castle hall trusses (castle.js) | Tilted posts 0.9 x the half-depth tall poked up through the gable slopes, and through hip, lean and flat roofs. | True rafters parallel to the 0.55 gable pitch, 0.25 m under the tiles, on gable roofs only. |
| 18 | Cove Stair piers (covestair.js) | Lavender SLATE piers glowed lilac against the cliff. | Weathered stone. |
| 19 | Tidewrack shacks (shantytown.js) | Each shack was one box with a flat, bright canvas slab on top. | One merged mesh per shack: leaning board cladding, plank deck, braced stilts, a lean-to roof of muted boards with canvas patches, door, window and shutter, crates and barrels. |

## Cost

- Draw calls: +1 for wheat, +4 for the heaps, +1 per mesa (16; far, cheap, flat-shaded), about 25 small meshes for the Quiet House gables. The hidden boxes no longer draw.
- Triangles: wheat about 54k, heaps about 8k, mesas about 20k. The far-tree proxy is 50 triangles against the cone's 16, still tiny next to the 294k of the near pack trees.

## Found but not fixed here (other owners)


- The ground mesh's 2 m grid makes terrace risers zigzag in triangles up close (alternating grass and rock). Shading cannot hide it; it needs a finer mesh near risers (build thread).
- Sea-level haze is strong: anything near the water 15 m away turns navy (the quay deck, the pier's far end).

- **Pack townsfolk render as near-black mannequins** (char.body.male / char.body.female, the paintpoly bodies). They are the darkest, most visible ugliness left in the private build. That belongs to the models thread: give them clothes and skin tones, or drop them for the hero models.
- The Murmur cave's mouth now sits mostly under the raised sea (floor y -20, sea -12), but the inside is dry and reached by key 4. Its inside is floating boxes and cone icicles.
- Mega-kit houses (pack): the meshes have no UVs and one grey material, so they cannot be textured as they are. A triplanar wall, roof and plinth shader could carry them, but they also need Forest's ghost-plan rule. They stay off.
- The sea leviathan was removed from the game on 27 Nov 2026 at Forest's request, so its model source and licence no longer matter.
- T_COLUMN: fixed by the modeling thread in the shareable kit; polish.py inlines the kit, so builds pick it up.
