# ADOPT: life and art on the Overwalk, the Hanging Streets batch 6 (`modules/uwlife.js` + `src/adopt/uwlife.py`)

3 Dec 2026, thread "Add life and art to hanging walkways". Design: "The Hanging Streets: Oort's vertical city" (Claude Doc 4s6wjqp8idUB1isdcjTZwU), section "Life up there" (things hung out, look, people). Sound, dialogue and little stories from that section are NOT in this batch (see "Not done").

Files: `modules/uwlife.js` (pure module `UWLIFE` plus its instanced visuals, no game globals), `src/adopt/uwlife.py` (glue, one IIFE), `modules/uwlife.test.js` (55 node checks), `qa/uwlife-orbit.js` (visual review). Nothing in `build.py`, `base.html` or any other group's file.

## Adopting
The file needs batch 1 (`window.__BAL`); without it the glue draws nothing. Batch 3 (`window.__UWL.links`) is optional: bridge decoration appears once uwlinks is adopted. Reads are lazy, so file order does not matter. `UWLIFE_JS` overrides the module path (default `/mnt/project-files/oort-game/modules/uwlife.js`). Then `OORT_ADOPT=./adopt python3 build.py`, `node qa/check.js`.

## What it does
An overlay of 8 InstancedMesh (box, cylinder, cone, sphere, lamp, hanging box, hanging cylinder, bunting triangle). It never edits a balcony mesh and has no sim state, no saves, no agents. Only FINISHED balconies are dressed, and only those within 75 m of the camera (`C.RADIUS`); sway is computed within 45 m. Per-prop capacity is capped (`C.CAP`).

Every prop is planned once per balcony by `UWLIFE.plan(record, {tier, kind, dist})`, seeded by world seed + balcony id (another seed, another town) and weighted by the household's wealth tier. Chances are in `C.P`. Nothing reads a day number: visibility reads the clock hour, month, rain, snow, wind and the festival only.

| prop | who | when |
|---|---|---|
| carved fascia band in the district paint, diamonds in comet blue and ochre, gilded finials | tier 1 band, tier 2 all | always |
| flower planters on the outer rail, trailing vines | all (more with wealth) | blooms follow the month, evergreen in winter |
| washing line on iron stakes: shirts, trousers, sheets, kerchiefs | poorer more often | out about 6.3 to 9 h, in about 15.8 to 18.5 h, never in rain, snow or hard frost |
| dried herbs, strings of dried fish | herbs most, fish tier 0 | always |
| lanterns on iron arms at the end posts | tier 2 both posts | lit from dusk, at night, in rain |
| festival bunting (everyone), faded year-round bunting (some) | all | bunting only on a festival day |
| prayer ribbons (comet blue, white, ochre) | all | flutter with the wind |
| wind chimes on a wall arm (brass, verdigris, pale glass) | tier 1 and 2 mostly | ring with the wind |
| bird cage | tier 1 and 2 | always |
| seer's mast: a vane that turns with the wind direction and a bronze bell | tier 2 mostly | always |
| painted plaque with the open-eye glyph beside the door | tier 1 and 2 | always |
| deck floor: crates, barrel, stool, pots, rug; table, chairs and a cup brought out | by wealth | table 16.8 to 23.4 h, dry only |
| a cat asleep on the rail (seeded, stays put, breathes) | about 1 in 6 | 8.5 to 17.8 h, dry; indoors otherwise |
| neighbours chatting: two people (three in rich houses) facing each other, one arm gesturing | about 1 in 4 | one morning, noon or evening window of 1.2 to 2.2 h, not in rain or frost |
| balcony counter with striped awning, goods, a seller behind it, hanging price slate | bakers, fishmongers, grocers (dawn), taverns (evening), now and then anyone | trade hours, dry only |
| plank bridge: lantern masts either side of each end, bunting lines and lanterns along the span | finished `plank` links, 70 % | lanterns lit at dusk |

Props grow in and out over 0.4 h rather than pop. Floor props never stand in the door lane (0.65 m each side of the door), so the player walks out onto the deck freely. People and cats are decor and have no collision, same as the planters.

## Contract
`UWLIFE.plan(r,o)`, `UWLIFE.planLink(l,o)`, `UWLIFE.vis(item,cx)`, `UWLIFE.pose(item,k,t,cx)`, `UWLIFE.frame(dt,cx,balconies,links,info)`. Glue global `window.__UWLIFE = {LF, info, live, INFO}` (INFO caches `{tier,kind,dist}` per balcony id; QA overrides it). `LF.C` holds all tuning (radius, caps, chances, palettes, trade hours). `LF.S.stats` = `{balc, items, drawn}`.

The household tier comes from `__BAL.tierOf(lot)`; the trade from `OORT.dressing.kindOf(lot)` or a name match (bakery, fish, grocer, tavern).

## QA
- `node modules/uwlife.test.js` (55 checks): determinism, seed variation, wealth ordering, clear door lane, finite and bounded props, time windows, rain and frost gating, festival gating, bloom season, vane follows wind, link plan, speed, stub-THREE draw path within caps.
- `node qa/check.js <build>`.
- `OORT_HTML=<build> TAG=v1 node qa/uwlife-orbit.js`: five balconies of mixed wealth finished at day 30, orbit frames at 9, 13, 18, 19.6 and 6.5 h, deck close-ups, a showcase balcony with every chance at 1, renderer draw calls. Frames in `qa/shots/uwlife-<TAG>/`.

## Not done here
- Sound (hollow plank steps, rope creak, chimes tuned to the district melody), dialogue that knows the height, rain dripping off gallery edges and snow on rails, sleeping out in deep summer, and the "little stories" belong to the audio, weather and story groups; this batch only gives them anchors (`__UWLIFE.LF.S.vis`).
- Chatting neighbours are decor figures, not townsfolk; a later pass could seat real agents on decks.
- Galleries (batch 3 runs along a frontage) get no decoration yet, only plank bridges.
