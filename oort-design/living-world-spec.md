> Design v1.7, 26 Nov 2026 (v1.1 added section 11A: seasons and weather affect play. v1.2 recalibrated the food model after the economy sim. v1.3 added section 7A: the sea leviathan. v1.4 added section 6A: birds and dynamic skies. v1.5 added section 9.4: working and yard animals. v1.6 added 11A.3a: the grain chain with the windmill. v1.7 adds 8.10: seasonal asset variants). Owner: the vegetation, weather and seasons thread. Design only: nothing here edits the live game. The game code thread adopts it step by step (section 15). Every number is a tuning guess (TG) until measured. Voice of any new text follows the Writers' Style Guide (short, concrete, dry). Reads with: Content: Calendar and Festivals, Content: Creatures and Plants, Design: Organic City Layout and Terrain, Design: Simulation Core Spec, Design: Engine Plan. Removed 27 Nov 2026: the sea leviathan (section 7A) is cut from the game at Forest's request; sections 7A, O11 and build step V18 are not to be built.

## 0. Summary

- **One world state, many readers.** A single `WorldState` object (hour, season position, flow step, weather, wind) is computed once per frame by a tiny pure function and read by sky, light, water, foliage, crops, creatures, audio and NPC barks. Nothing else decides what the weather is.
- **Seasons are a smooth slider, not four switches.** `seasonT` runs 0 to 1 over the 360-day year, with 12 palette keyframes at the middle of each calendar month. Foliage tint, leaf cover, grass height, crop stage, flower sets, snow and moss all read `seasonT`.
- **Weather is a seeded day plan.** At each dawn one named RNG stream writes 24 hourly weather states for the day, weighted by the day's flow reading. Same seed, same weather, at any speed. Torrent days are the dramatic ones: spray, heavy rain, low cloud, closed rails.
- **Anime look, cheap.** Painted gradients, flat-shaded leaf cards in clumps, rim light, soft outlines only on hero props, saturated skies at dawn and dusk. No real-time shadows on vegetation, no per-blade physics.
- **Everything is instanced.** At most 60 draw calls and 400,000 triangles for all living things in view. Distance LOD in three bands. Quality tiers drop density first, never the look.
- **Seasons matter in play (v1.1).** Farming, prices, festivals, building and weather all react to the month and the day plan through one extra multiplier, a few access rules and a crop-and-granary model. No scripted events. See section 11A. The game opens in Greenledge.
- **The player sees the year change.** At x1 a month is 4 real hours and a year is 48. At x24 a month is 10 minutes. That is slow enough that the first spring is a real memory, so the change must be legible: see the season table (section 3).

Effort: S small (under a day of build), M medium (1 to 3 days), L large (3 to 8 days), for the game code thread.

## 1. Art style

Target: Genshin and Honkai Star Rail landscapes, without copying any asset. Painted, warm, clean shapes, readable colour zones.

**Rules**

1. **Clumps, not leaves.** Tree canopies are 3 to 7 flat-shaded blobs (low-poly icospheres or merged cards) with a painted gradient texture: light top, cool shadow underside. No alpha-tested single leaves except grass.
2. **Gradient ramps.** Every living material samples a 1D ramp (toon ramp, 3 bands plus a soft rim) shared with the character shader, so a person standing in a meadow looks like the same painting. The NPC builder's ramp is the reference.
3. **Colour discipline.** Each season has one dominant green or accent and one contrast colour (table in section 3). Never more than four hue families on screen from vegetation.
4. **Soft edges at distance.** Aerial perspective: foliage shifts toward the fog colour by distance, so the Tower and far spurs sit in blue haze and the nearby moss is warm.
5. **Outlines.** Hero props only (player's tree, the Tower Oort Ash, festival banners): inverted-hull outline, 0.03 m. No outlines on grass, fields or distant trees.
6. **Light feel.** Warm key, cool fill, rim from behind at dawn and dusk. The sky does most of the art direction.
7. **Calibrate to current daylight.** Game daylight today is about twice a normal scene (sun about 1.15 plus sky 0.84, no tone mapping). All light values below are written as multipliers of that current noon, so 1.00 means "as bright as today at noon". Imported vegetation materials are dimmed the same way the house is (about 0.74) before the ramp.

## 2. The WorldState contract

One pure function, `World.state(day, hour, flow, seed)`, returns a frozen object per frame. No Three.js inside, so the sim, Node tests and audio can use it.

| Field | Type | Source | Used by |
| --- | --- | --- | --- |
| `hour` | float 0 to 24 | Engine clock (1 game hour = 20 real seconds) | light, sky, creatures, barks |
| `dayOfYear` | 0 to 359 | Engine clock, calendar page | seasons, festivals |
| `seasonT` | 0 to 1 | (dayOfYear + hour/24) / 360 | everything seasonal |
| `season` | enum deep_winter, late_winter, early_spring, spring, mid_spring, early_summer, midsummer, late_summer, early_autumn, autumn, late_autumn, early_winter | month table in section 3 | barks, codex |
| `flow` | 0 to 3 (Still, Steady, Swift, Torrent) | Simulation Core Spec, the dawn reading | water, mist, weather weights |
| `wx` | enum clear, haze, mist, overcast, rain, downpour | day plan (section 5) | sky, fog, particles, audio |
| `wxBlend` | 0 to 1 | crossfade between hourly states | all weather readers |
| `wind` | vec2 direction, float 0 to 1 strength | day plan plus gusts | foliage, cloth, smoke, rain slant |
| `moist` | 0 to 1, smoothed wetness | rain history | ground darkening, puddles, moss growth |
| `snow` | 0 to 1 | winter plus cold hours | rooftops, high terraces (section 3) |
| `comet` | bool | Omen Library comet events | sky, Comet Clover bloom |

Events on the engine bus: `wx.change` (from, to), `season.change` (month boundary), `dawn.wx` (the day plan summary, so barks can say "rain by afternoon"). Barks already key on `weather:clear`, `weather:rain`, `weather:mist` and `weather:wind` (Style Guide section 6), so the enum maps one to one: mist includes fog, downpour counts as rain, haze and overcast count as clear for barks.

Determinism: the day plan is a function of `(worldSeed, day, flow)` via the named stream `rng('weather.d' + day)`, so a save stores nothing about weather except `moist` and `snow`. Visual noise (grass jitter, cloud shapes) uses a separate visual stream and never touches the sim streams.

## 3. Seasons

### 3.1 The year, month by month

The calendar page gives 12 months, 30 days, with a mood. This table turns each into visuals. Keyframes sit at day 15 of each month, `seasonT = (m - 0.5) / 12`, and values blend linearly (colour in linear RGB) between neighbours.

| No. | Month | Season | Dominant look | Foliage (leaf cover, tint) | Ground and grass | Sky and light | Water | Extras |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Stillwane | Deep winter | Hush, blue shadows | Birch and ash bare, cypress dark, oak russet remnants. Cover 0.15 | Frost white on stone, grass short and straw. Snow 0.7 on high terraces and roofs | Low sun (max elevation 28 degrees), long dusk, lanterns lit early. Fog tint pale blue | Still, glassy, ice rim in shallows | Breath puffs on NPCs and Mist Stag, lanterns glow first |
| 2 | Rimefall | Late winter | Frost, slow work | Cover 0.20, buds on birch | Frost on stairs, snow melting off low terraces. Snow 0.4 | Pearl sky, thin sun | Steady, ice breaking | Night of Lamps (F03) rail glow |
| 3 | Thawmere | Early spring | Melt water, shouting on the rails | Birch catkins, cover 0.35, yellow-green | Mud, standing water, first grass shoots. Snow 0 | Bright cold light, fast clouds | Swift, brown-tinged melt, loud | Gutter Dandelion first, waterfalls at full spate |
| 4 | Brightwater | Spring | Clear mornings, busy yards | Cover 0.65, fresh light green | Short bright grass, Pale Court Rose opens, Mist Lily at dawn | Clear, crisp, high contrast | Steady, clear teal | Blossom petals drifting (particles, section 8.9) |
| 5 | Greenledge | Mid spring | Moss on the stairs, fresh dye | Cover 0.90, deepest saturated green | Tall grass, Stone Moss lush, Cloudberry flowers | Warm, soft | Steady and Swift | Dye Day (F10) cloth on rails is the colour peak |
| 6 | Sunspill | Early summer | Long light, crowded market | Cover 1.0, full green with warm shift | Meadows with Tallow Mallow and Spindle Flax in bloom, wheat turns from green to straw | Long golden evenings (max elevation 62 degrees) | Swift, bright cyan | Brass Hop climbs trellises, insects at dusk |
| 7 | Highsun | Midsummer | Peak melt, wardens on every rail | Cover 1.0, slightly dry yellow-green | Wheat gold, grass starting to bleach on south faces | Hard white noon, heat shimmer on stone, strongest haze | Swift to Torrent risk, white edges | Torrent risk peaks, spray on rails |
| 8 | Lanternhaze | Late summer | Haze off the gorge | Cover 1.0, olive | Wheat harvest, Cloudberry fruit, tall dry grass | Amber haze, soft sun disc, long shadows | Swift | Haze layer in the gorge, lantern flies at dusk |
| 9 | Reedfall | Early autumn | Reeds cut, harvest talk | Cover 0.85, first yellow in birch, Dye Finch flocks | Stubble fields, Rope Reed cut and stacked | Clear, cooler, blue shadows | Steady | Falling leaf particles begin |
| 10 | Cragharvest | Autumn | Harvest stores, bread counted | Cover 0.55, gold and russet peak, Woad harvested | Fields ploughed, leaf litter on paths | Low gold light | Steady | Leaf fall at maximum, wind stronger |
| 11 | Dimwater | Late autumn | Low water, quiet courts | Cover 0.25, brown and bare branches | Wet leaf mat, grass pale | Grey, early dusk, mist mornings | Still, low, dark | Fog most days, Mist Stag sightings |
| 12 | Ashtide | Early winter | Ash of the year's fires, reflective | Cover 0.15, bare | First frost, winter wheat shoots green in fields, Snow 0.2 | Grey-violet, woodsmoke haze | Still and Steady | Chimney smoke thicker, Last Bell lanterns (F16) |

"Cover" is leaf cover 0 to 1 and drives both the canopy blob scale and the leaf-fall particle rate. Cypress is evergreen (cover floor 0.9) and Cragoak holds 40 percent of its leaves to winter, so the cliff is never a bare drawing.

### 3.2 How it is built

- One uniform block `uSeason = { cover, tintA, tintB, grassH, snow, bloomSet, cropStage }` updated once per game hour (not per frame), then shared by all vegetation materials. Cost: one `Object.assign` per hour.
- Per-instance variation comes from a hash of the instance id: ±8 percent hue shift and a leaf-drop threshold, so trees turn one by one rather than all on the same day.
- Palette keyframes live in one JSON table (`world/seasons.json`) so the art lead can retune without code.
- A "season preview" debug key jumps `seasonT` by month and hour for screenshots. This is the main QA tool (section 13).

### 3.3 Where each plant lives (seasonal behaviour)

| ID | Plant | Season behaviour |
| --- | --- | --- |
| PLT-01 | Cliff Cypress | Evergreen. Resin beads sparkle in Highsun (a small specular dot texture). Wind sway strongest of all trees |
| PLT-02 | Gold Wheat | Winter wheat: sown Dimwater, green shoots Ashtide to Brightwater, ears form Greenledge, gold Sunspill to Highsun, harvest Lanternhaze, stubble Reedfall, ploughed Cragharvest |
| PLT-17 | Barley | Earlier: green Brightwater, gold Sunspill, harvest Highsun. Fields that grew barley rest to Reedfall |
| PLT-07 | Blue Woad | Sown Brightwater, blue-tinged leaves Highsun, harvested Reedfall to Cragharvest |
| PLT-25 | Spindle Flax | Blue bloom Sunspill and Highsun, dries to straw by Lanternhaze |
| PLT-03 | Mist Lily | Blooms only in mist or fog at dawn, Greenledge to Reedfall, closes after 09:00 |
| PLT-08 | Silverleaf Birch | Catkins Thawmere, silver leaves Greenledge, gold Cragharvest, bare Dimwater to Rimefall. Leaves flutter hardest in wind |
| PLT-20 | Pale Court Rose | Blooms Brightwater to Greenledge only, then hips |
| PLT-15 | Cloudberry Shrub | White flowers Greenledge, golden berries Lanternhaze |
| PLT-18 | Brass Hop | Climbs from Greenledge, cones Highsun, dies back Cragharvest |
| PLT-22 | Stair Ivy | Evergreen, redder in Cragharvest |
| PLT-05 | Stone Moss | Grows with `moist`: lush Greenledge and Dimwater, dry grey in Highsun |
| PLT-28 | Still Pool Lotus | Opens at dawn, closes at dusk, only on Still and Steady days |
| PLT-27 | Comet Clover | Appears for 3 days after a comet event (`comet`), white shine in leaf |
| PLT-12 | Bellflower | Rings (a gentle blue scale pulse) with wind over 0.5 |
| PLT-26 | Gutter Dandelion | Appears wherever path wear is in the "thin" band (links to the footpath wear grid), peak Thawmere to Greenledge |
| PLT-13 to PLT-14 | Cavemoss, Salt Samphire | Not seasonal (cave scenes) |

All other plant IDs are covered by the generic rules in section 8. Seasonal behaviour also drives play (decided 26 Nov 2026): crop timing, drought and flood feed yields through the farm model in section 11A.3.

## 4. Day and night

One game day is 480 real seconds. Dawn is at 05:00 (sim spec). Light is a sun directional plus a hemisphere light plus the existing 8 fixed real lights; lamps are emissive meshes with pooled halos, so night costs no real lights.

### 4.1 Keyframes (all values TG, multipliers of current noon)

| Hour | Sun elevation | Sun colour | Sun intensity | Hemi sky | Hemi ground | Fog colour | Fog near to far (m) | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 00:00 | moon, 35 degrees | #8fa8ff | 0.10 | #1b2748 | #0b0e1a | #101830 | 60 to 380 | Stars, comet trail if `comet`, lamp halos at full |
| 04:00 | moon sets | #7f93e0 | 0.08 | #1f2c55 | #0d1020 | #1a2548 | 60 to 360 | Bread Queue lanterns (D02) |
| 05:00 | -3 | #ffb27a | 0.25 | #3a3f78 | #20202c | #6a5a86 | 50 to 320 | Dawn begins. Colour band at the horizon |
| 06:00 | 8 | #ffc08a | 0.65 | #6a7fc0 | #3a3430 | #d09a8a | 60 to 420 | Golden hour, long shadows, mist thickest |
| 08:00 | 28 | #ffe2bd | 0.90 | #8fb4e8 | #5b5040 | #bcd4ee | 90 to 520 | Morning |
| 12:00 | 62 at Sunspill, 35 at Stillwane | #fff4dd | 1.00 | #a6c8f0 | #6a5e48 | #cfe0f4 | 120 to 640 | Noon, reference |
| 16:00 | 35 | #ffe0b0 | 0.90 | #94b5e0 | #5e5040 | #d4cfdc | 100 to 560 | Afternoon |
| 18:30 | 6 | #ff9a58 | 0.55 | #7a78b8 | #3c3238 | #e08a70 | 70 to 420 | Sunset, rim light on towers |
| 19:30 | -4 | #c06a86 | 0.20 | #3c3f7c | #1c1c2c | #5a4a78 | 50 to 340 | Dusk Lamps (D03) |
| 21:00 | moon rising | #8fa8ff | 0.10 | #1b2748 | #0b0e1a | #101830 | 60 to 380 | Night |

Between keyframes, interpolate colours in linear space with smoothstep. Sun path: azimuth sweeps from east-southeast at dawn to west-southwest at dusk, and the noon elevation follows `seasonT` (28 degrees at Stillwane, 62 at Sunspill, 50 and 40 shoulders). The sun swing means the gorge is lit at noon in summer and shaded in winter, which also lights the plan's view corridors differently across the year.

- **Shadows.** One cascaded-or-single shadow map from the sun on buildings and characters only. Vegetation does not cast or receive real shadows. Instead: baked ambient occlusion in tree trunk vertex colour, a fake blob shadow decal under each tree (instanced quad, opacity from sun elevation), and a darkened band at the base of cliff-hugging plants.
- **Night.** Not black. Moon is a cool key at 0.10, hemisphere lifts shadow detail to a blue wash. Foliage uses a night ramp tint (deeper teal). Lantern Flies, Glowcap, Bell Moth, Comet-Eyed Bat and lamp halos become the points of interest.
- **Interior.** The existing `inK` daylight dimming stays. Window glow is stronger at dusk and at Torrent overcast.
- **Hour effects.** Mist Lily and Still Pool Lotus open at dawn, close at dusk. Bell Moth gather at the Gauge Pillar at night. Cypress Owl, Comet-Eyed Bat and Lowhollow Wolf are nocturnal.

## 5. Weather

### 5.1 States

| State | Cloud cover | Fog density (x base) | Particles | Light multiplier | Wind | Ground wetness |
| --- | --- | --- | --- | --- | --- | --- |
| clear | 0.10 to 0.30 | 1.0 | none | 1.00 | 0.15 to 0.35 | dries |
| haze | 0.20 to 0.40 | 1.6 | dust motes in light shafts | 0.92, warmer | 0.10 to 0.25 | dries |
| mist | 0.40 to 0.60, low | 3.0 (near 30 to far 220) | drifting mist sheets | 0.80, cooler | 0.05 to 0.15 | slight |
| overcast | 0.85 | 1.4 | none | 0.70, desaturated | 0.30 to 0.50 | slight |
| rain | 0.90 | 1.8 | rain streaks, splashes | 0.60, blue | 0.40 to 0.70 | rises |
| downpour | 1.00, dark | 2.6 | heavy rain, spray, puddle ripples | 0.45, blue-grey | 0.70 to 1.00 | high |

There is no lightning in v1 (it reads as "magic explained"). Torrent days replace it with spray, roaring sound, the rolling peal and glowing blue gorge water.

### 5.2 Day plan generation

At dawn, `plan = World.dayPlan(seed, day, flow)` returns 24 hourly states. A two-step Markov chain on the 6 states, with day-level weights chosen by the flow reading (all TG):

| Flow reading | Day weights (clear / haze / mist / overcast / rain / downpour) | Wind base | Notes |
| --- | --- | --- | --- |
| Still | 0.38 / 0.10 / 0.40 / 0.10 / 0.02 / 0.00 | 0.10 | Mist at dawn almost always, glass-calm water, Mist Heron, Still Pool Lotus open |
| Steady | 0.50 / 0.15 / 0.12 / 0.15 / 0.08 / 0.00 | 0.25 | Ordinary working weather |
| Swift | 0.30 / 0.10 / 0.05 / 0.25 / 0.25 / 0.05 | 0.45 | Brisk, rain showers, gorge Eagle |
| Torrent | 0.05 / 0.00 / 0.10 / 0.20 / 0.35 / 0.30 | 0.75 | Spray, low cloud, gorge rails closed, Bell Moth stirs |

The month shifts the weights by a small tilt table: Stillwane and Rimefall add 0.10 to mist, Thawmere adds 0.08 to rain, Highsun and Lanternhaze add 0.12 to haze and clear, Dimwater adds 0.15 to mist. Transitions run for a full game hour (20 real seconds) with `wxBlend` easing, and a state lasts 2 to 6 hours.

Rules:

1. **Rain never starts or stops on a festival's key moment** (the festival hour range is a pin in the plan). Festival weather follows the flow override table on the calendar page: Torrent days F02 (vigil cut short), F06 (sawpit floods) and the rest are authored there, so the day plan reads them and forces rain or downpour on those days.
2. **Forecastability.** The Dawn Gauge reading is also a weather hint: Vivid omens (4 pips) may state tomorrow's `wx` summary in words ("rain by afternoon"). Keep this to words, never numbers, per the Style Guide omen rules.
3. **Torrent warning.** A downpour hour on a Torrent day raises `weather:rain` for barks and posts `wx.change`; the sim's existing "Torrent warning" outdoor-stop rule stays the authority for NPC behaviour.
4. **Non-flow weather.** Weather is not magic. A Swift day can be dry. Players learn to read both the pool and the sky.

### 5.3 Wind

Wind is a vec2 plus strength from the day plan, with gust noise: `w(t) = base(wx) * (0.7 + 0.3 * noise(t * 0.15, x * 0.02))`, sampled at four points across the world per frame (not per instance) and interpolated by instance position in the shader. It drives tree sway, grass, cloth (banners and dye cloth), smoke direction, rain slant (up to 20 degrees) and the Bellflower chime. Windmill sails on the Fourth Ledge turn at a speed proportional to strength, and stall in Still weeks as already written in the glossary.

### 5.4 Torrent days

Torrent is rare (about 9 percent of days) and must feel like an event, not a filter.

- Cloud ceiling drops to 140 m (TG), grey-blue, with a fast layer above.
- Gorge spray sheets rise to 25 m at the rails (a vertical scrolling-noise quad, 6 quads per chunk), water goes white (see 7).
- Rain is slanted and heavy. A player outdoors gets wet-look: darker clothes ramp 0.6, droplets on the camera lens in a 12-second pulse (post-process quad, off in low tier).
- Rails closed, signage at the gorge, wardens call the warning. Bell Moth circle the Gauge Pillar, Bellfrogs chime and Gorge Eagle circle (ANI-07, ANI-28, ANI-16).
- Day length feels shorter: light multiplier 0.45 to 0.60 at noon, dusk lamps come on at 16:30.
- After Torrent, `moist` stays high for 12 game hours: mossy stone, wet path shine, puddles in paving dips, Foam Fern thrives (PLT-11).

### 5.5 Rain and fog technique

- **Rain:** one `LineSegments` or instanced thin-quad system, 3,000 streaks (TG) in a 40 m box that follows the camera, tinted by sky, with a scroll in the vertex shader (no CPU update). Ripples on water and puddles are a small instanced ring pool (200 rings) near the camera.
- **Wet ground:** a global `moist` uniform darkens terrain and stone albedo by up to 25 percent, raises specular on cobbles (tier 3) and flagstone (tier 5) and adds puddles using the same noise as the path texture.
- **Fog:** scene fog colour from the hour keyframe, density from weather and a vertical term (low mist thickens toward the gorge bed). One animated mist-sheet quad pool (20 quads, soft alpha, 8 m tall) for the Mist state, not volumetrics.
- **Snow:** shader-only. A `snow` uniform adds a white slope-weighted layer (up normals) to terrain and roof materials. Snow flakes: 1,500 slow particles in the same camera box as rain. No snow accumulation geometry.

## 6. Sky and clouds

**Sky dome.** A large gradient hemisphere with four colour stops (zenith, mid, horizon, glow) driven by the hour keyframes and the weather's grey-in. Sun and moon discs are billboards with a soft glow sprite. A star layer (2,000 points, 0.4 to 1.2 pixels) fades in when the sun is below -6 degrees and brightens in Still weather.

**Clouds.** Two layers.
- *High layer*: one large flat plane with scrolling fbm noise (2 texture reads), moves at wind speed, painted colour ramp (white lit side, blue-grey shadow side, pink fringe at dusk).
- *Hero clouds*: 24 stylised cumulus puffs (each 5 to 9 merged spheres, one draw call, instanced, 600 triangles total each LOD0) in a ring 600 m out. They drift with the wind, scale with cloud cover, tint with the sun, and sit lower on Torrent days.

**Special sky events.** A comet (Omen Library) crosses the night sky as a streak (billboard plus 20-point trail). The Silent days (very Still weeks) get a clear-glass sky with long stars. A dawn flush on Still days uses a pink-to-gold band 6 degrees tall.

**Aerial perspective.** A 2-stop vertical fog in the shader fakes depth: haze at the horizon, blue layer above the gorge. The far North Ridge wall (66 m, unbuildable backdrop) is a single cutout silhouette strip tinted by the haze colour.

## 6A. Birds and dynamic skies

Forest's request, 26 Nov 2026: use the animated `birds.glb` (810 triangles, one flock mesh) to make the sky alive. Birds are the main moving thing in the sky, so they carry the time of day, the season, the weather and the festivals. All numbers are TG. Facts on the file, from the modeling thread (I have not opened it): 810 triangles, a small flock of 5 birds (5 meshes, about 160 triangles each), one skin, one animation clip called `Scene`, two flat materials (black and yellow, no textures) that the modeling thread recolours to our palette. No licence is in the file (open item O12). The modeling thread is turning it into a bird flock module and will report the final API; this section is written against those facts.

### 6A.1 The idea

A **flock unit** is the 5-bird mesh as one cheap instance (a bigger flock is several units placed close together, offset by hash). It follows a smooth path, wheels and bunches by a noise field, and reacts to a few events (bells, a breach, a storm, a sprinting player). There is no per-bird logic on the CPU. Everything that makes it look alive is in the vertex shader and in a short list of sky events decided once a day.

### 6A.2 Who flies

Sky flocks reuse creatures already in the catalogue, so the Codex stays honest. Two new ones are proposed for the docs thread (next free ids in the Creatures page series, no renumbering).

| Flock | Creature | Look (recolour of the one mesh) | Size | Altitude | Motion |
| --- | --- | --- | --- | --- | --- |
| Swallows | ANI-21 Dusk Swallow | dark blue, forked tail | 12 to 30 | 8 to 40 m | tight whirling swarm round eaves and the Tower |
| Finches | ANI-14 Dye Finch | bright blue | 20 to 60 in autumn, 8 to 20 otherwise | 15 to 60 m | rise from the Cypress groves, loop, settle |
| Sparrows | ANI-26 Cloud Sparrow | brown, pale breast | 6 to 15 | 1 to 6 m | hop and flutter at the market and plaza, scatter and return |
| Gulls (proposed ANI-31 Shelf Gull, Codex CDX-118 Sky Gulls) | new | white and grey, dark wingtips | 3 to 12 | 10 to 80 m | glide along the sea cliff and the shelf edge, wheel over the coves |
| Wedge geese (proposed ANI-32 Wedge Goose) | new | pale grey, dark head | 20 to 60 in a V | 180 to 300 m | high, straight, migration only |
| Gorge Eagle | ANI-16 | brown, white-tipped wings | 1 to 2, not instanced flock | 60 to 200 m | slow circling, Torrent days only (existing rule) |

Bats (ANI-10) and Lantern Flies (ANI-08) stay in the creature spawn system (section 9) and the particle pack. The sky flocks here are the day birds.

### 6A.3 Time of day

| Hours | What is in the sky |
| --- | --- |
| 05:00 to 07:00 | **Dawn chorus.** Finch flocks lift off the groves, loop once, settle. Mist Heron on the water (ground system). Gulls leave the cliff ledges |
| 07:00 to 17:00 | Gulls along the shelf and over the cove, a few sparrow flocks at the market and the plaza, finches feeding in autumn fields. Midday is the quietest: 40 percent of the morning count |
| 17:00 to 19:30 | **Dusk swarm.** Swallows whirl round the eaves and the Tower crown. Finches roost, gulls come in |
| 19:30 to 05:00 | No day birds. Bats and Lantern Flies take over |

### 6A.4 Seasons and migration

| Month group | Change |
| --- | --- |
| Winter (Ashtide to Rimefall) | Few birds: gulls and 3 to 5 small flocks. Breath-cold clear days have more |
| Thawmere to Brightwater | Spring return: swallow numbers rise, nesting at eaves (perched swallows on ridges), **northbound migration wave** (below) |
| Greenledge to Highsun | Peak swallows and gulls, finches in small flocks, sparrows follow the market |
| Lanternhaze to Reedfall | Sparrows and finches gather on the wheat and barley plots at harvest. Farmers shoo them (a visual only). **Southbound migration wave** |
| Cragharvest to Dimwater | Large finch flocks (20 to 60) over the groves and terraces, dye finch autumn behaviour, then thinning |

**Migration waves.** Two a year, deterministic from the day plan: northbound across Thawmere 8 to 25 and southbound across Reedfall 5 to 25. In a wave, on 3 to 5 chosen days, wedge geese cross the sky along one fixed flyway (over the gorge, from the north ridge to the sea or back), 2 to 4 crossings at dawn and dusk. A crossing takes about 50 s of real time. The honking is heard about 8 s before the wedge is seen. No flock crosses in rain or at Torrent.

### 6A.5 Weather

| `wx` | Flock count | Notes |
| --- | --- | --- |
| clear | x1.0 | full |
| haze | x0.8 | |
| mist | x0.4, low only | below the mist layer, near groves and the gorge |
| overcast | x0.7 | gulls ride the wind |
| rain | x0.15 | swallows low over water, the rest perched under eaves (static) |
| downpour, Torrent | none | all grounded or inland. Only the Gorge Eagle flies, by its existing rule |

- **Wind:** above 0.7 flocks avoid the gorge edge and stay low. Gulls glide, and the wind sets their heading.
- **Storm tell.** About one game hour before a downpour hour or a Swift turn (the lore: "a flock that flies inland means a Swift day is coming"), gulls and swallows stream **inland** toward the cliff and drop out of sight. A player who watches the birds gets a gentle forecast, in the same spirit as the omens. No UI.
- **Sky events are decided at dawn** from `rng('sky.d' + day)`: the day's migration crossings, any unusual flock, and chorus strength. Per-frame code is not random.

### 6A.6 Reactions and panic

One global call, `Sky.scare(point, radius, strength)`. Flocks within `radius` get an outward impulse, climb 20 to 40 m, and their `fear` decays over 8 to 12 s before they regroup (up to 25 s for a big scatter).

| Trigger | Radius | Notes |
| --- | --- | --- |
| Bell peal: Torrent peal, F01 New Reading, F13 Gauge Tolling, F14 Gorge Watch, F16 Last Bell | 300 m around the plaza and shrines | Great scatter, 4 s burst. Sparrows and swallows go up first |
| Festival crowds: F11 Rope-and-Lantern Fair, F08 Topping Out, F09 Silver Fish Run | 40 m around the crowd | Small scatter at the start |
| Leviathan breach (section 7A) | all gulls and swallows within 600 m | Gulls go quiet for the 3 s telegraph before the breach (lore: "the gulls go quiet just before"), then the scatter starts when the sound arrives (distance / 343 s) and they fly inland |
| Player sprinting within 8 m of a ground flock (sparrows) | 8 m | Quick scatter, regroup 10 s |
| Hare or cart (existing creature events) | 6 m | Local sparrow scatter |
| Torrent warning or downpour hour starts | inland rush | See storm tell |

A scatter never trails off the map: scattered flocks fly 80 to 120 m and return to their home point.

### 6A.7 Technique and cost

- **Flight path.** Each flock follows a closed spline or a curl-noise field around its home point, evaluated in the vertex shader from `time`, a flock seed and the wind. No per-bird CPU. Per-bird offsets inside a flock come from instance id hashes (separation, bobbing, phase).
- **Wing flap.** The mesh is skinned with one clip, `Scene`. Bake that clip into a vertex animation texture (8 to 16 frames, one texture for all species), indexed per instance with a random phase, so skinning costs nothing on the CPU and instancing still works. Wing speed scales with altitude change and wind.
- **LOD.** Near (under 60 m): the full 810 triangle flock unit (5 birds). Mid (60 to 200 m): a 120 triangle simplified bird. Far (over 200 m): 2 triangle points with a flapping flicker. A far flock costs almost nothing.
- **Recolour.** One mesh, many species. The two flat materials become two palette slots: slot A (now black) is the body, slot B (now yellow) is the accent (belly, beak and wing tip as the modeller paints it). The shader tints each slot from a per-flock palette (table in 6A.2) through the shared toon ramp, plus a time-of-day rim colour at dawn and dusk. If the modeller can add a third mask for wing tips, gulls and geese read better, but it is optional.
- **Budget.** At most 24 visible flock units (TG). Draw calls: 4 (near mesh, mid mesh, far points, perched). Triangles: about 40,000 at most. CPU 0.1 ms (event decisions and fear decay only). GPU 0.3 ms. These 4 draw calls count against the 60 draw call budget of section 10.
- **Quality tiers:** High as above. Mid: 16 flock units, no perched. Low: 8 flock units, far points only past 60 m, no panic rise (a simple fade).
- **Determinism:** the day's schedule comes from the seeded stream. A save needs nothing but the day.

### 6A.8 Audio hook

The bird layer feeds the sound plan through the engine bus. No audio is decided here; this is the contract.

| Event | Payload | Audio use |
| --- | --- | --- |
| `sky.flock.spawn` | `{species, pos, count}` | start a positional emitter if the flock is within 120 m. At most 4 flock emitters and 12 voices |
| `sky.flock.scatter` | `{pos, strength}` | burst of wingbeats and calls, then settling |
| `sky.migration.start` | `{species, bearing, eta}` | honking from far off, 8 s before the wedge is visible |
| `sky.chorus` | `{level 0 to 1}` | the dawn chorus bed volume: finch flocks in range times the weather factor |
| `sky.storm_tell` | `{}` | gulls' alarm calls, once, just before they go inland |
| `sky.gulls.hush` | `{}` | mute gull calls for 3 s before a leviathan breach (lore) |

Rain and downpour mute the dawn chorus (already in the audio plan). Wind above 0.7 lowers it. Gull cries are the shelf's signature sound. Swallow chitter belongs to dusk.

### 6A.9 Hooks for other threads

- **Modeling thread:** recolour `birds.glb` to the palette (two slots, 6A.7), bake the `Scene` clip to a vertex animation texture, and make a 120 triangle simplified mid LOD (one bird or a 5-bird unit).
- **Lore and docs thread:** confirm ANI-31 Shelf Gull and ANI-32 Wedge Goose (names and Codex lines, with CDX ids if they get Codex entries), and add a short omen note: seers read the geese. Dialogue triggers in the Style Guide format: `event:migration_start`, `event:birds_scatter`, `event:storm_birds_inland`.
- **Audio:** the bus events above.

## 7. Water

The gorge river is a ribbon of about 2,000 triangles (layout doc). It reuses the cave water flow shader with the four step looks from the Glossary:

| Flow | Level above bed | Colour | Surface | Foam | Sound layer |
| --- | --- | --- | --- | --- | --- |
| Still | +0.3 m | pale blue, glassy | mirror reflection of the sky and the Tower (a cheap cubemap sample), almost no flow | none | silence, drip |
| Steady | +0.6 m | teal | even ripples, 0.4 m wave height | rare | low burble |
| Swift | +1.0 m | bright cyan | visible chop, 0.8 m, flow lines | white at rocks and bends | rush |
| Torrent | +1.6 m | white-blue | roaring, large rolling waves, lumps | solid foam, spray quads | roar |

Colours blend over one game hour at the dawn change. Shader inputs: flow speed, wave amplitude, foam threshold, sky reflection amount (reduces with wave height), Fresnel to the current fog colour, depth tint from a baked depth ramp (no real depth buffer reads).

- **Waterfalls** at the two gorge steps: scrolling stripe texture plus a splash particle quad pool.
- **The Swallow** (sinkhole): a rotating vortex ring, spray at Swift and Torrent, silent at Still.
- **Blow-hole** at (-90, -12): breathes mist puffs on Swift and Torrent (small instanced puff pool, 12 puffs).
- **Sea.** The sea-edge below the shelf is a scrolling-normal plane with the same sky reflection, calm to rough by weather.
- **Pools and basins.** The Still Pool, basins, fountains and the player's divining pool share a small "pool" material (reflective, flat, ripple ring on touch). Lotus and Gilded Frog sit on them.
- **Footfall.** Walking through shallows spawns 3 ring ripples (pooled).
- **Wet characters.** At rain and downpour, character materials get a wetness uniform (darker, more specular) plus a droplet drip particle at the hem.

## 7A. The Sea Leviathan (REMOVED 27 Nov 2026)

> Cut at Forest's request. Keep this section for the record only; do not build it. The model, sightings, breaches, sounds, events and lore hooks are all removed from the game.


Forest's request, 26 Nov 2026: from the city the player can see a sea leviathan far out in the ocean, swimming and sometimes breaching the surface. This is a rare sky-and-sea moment, a spectacle with a story hook, not a threat. It never comes near the shore and never affects the sim by default. The folk call it **Hillback**, the seers the Long Reading, the wardens the Band (lore: oort-lore/leviathan-lore.md; section 7A.8). All numbers are TG.

### 7A.1 Where it is seen

- **Seaward of the Sea Terrace only.** The animal lives in a band 350 to 650 m from the promenade edge, inside an arc of 120 degrees centred on the sea view corridor. It never enters the cove waters or the shelf, so it never has to touch terrain, boats or the path system.
- **Seen from the best spots.** The promenade, Shelf Row, Seers' terrace and the Crown lookouts see it. Lower and inland spots rarely do. The view corridors in the layout design are the reason, and the spawn arc is built to cross them.
- **Size.** A body of 45 to 60 m. At 500 m that is about 5 to 7 degrees of arc, so about the width of a hand held at arm's length: clear, but small and grand.
- **Fog exemption.** The sky fog would swallow it at about 640 m on a clear noon. The leviathan material is exempt from fog beyond a 0.7 clamp, so it always reads as a dark blue-grey shape.

### 7A.2 When it appears

One sighting is rolled per day at dawn from `rng('lev.d' + day)` and then scheduled by game hour. Base chance 0.15 a day (about one a week). At most 1 per day, and no new sighting within 36 game hours of the last. Multipliers stack and are then clamped to 0.4 a day:

| Factor | Multiplier |
| --- | --- |
| Hour of the start: 06:00 to 08:00 or 17:00 to 19:30 | x3 (calm, low sun, best light) |
| Hour: 08:00 to 17:00 | x1 |
| Hour: night | x0.7 (visible only as a glowing wake, see 7A.4) |
| Weather: clear or haze | x1 |
| Weather: mist or overcast | x0.6 (a silhouette in the haze) |
| Weather: rain | x0.3 |
| Weather: downpour | x0 |
| Flow: Still | x1.5 (the calm sea) |
| Flow: Steady or Swift | x1 |
| Flow: Torrent | x0.2 (the sea is too rough) |
| Month: Thawmere or Reedfall | x2 (the passing seasons) |
| Month: Stillwane or Rimefall | x0.5 |
| Active omen of the sea or the Roar Below | x3, once (7A.8) |

The sighting is scheduled for one hour inside its start window. If the weather turns bad before it starts, it is cancelled, not delayed, so it can never show in a downpour.

**Played in real time.** A sighting is scheduled by game hour but plays in real seconds: 60 to 120 s from first sign to dive. It is **not shown at x24**; at x6 it plays at normal speed (its clock does not scale). Skipped sightings do not count toward the Codex.

**Breach odds.** About 35 percent of sightings include one breach, and about 5 percent include two. At x1 that is about one breach every 3 real hours of play. Rare enough to remember.

### 7A.3 What it does (state machine)

| State | Time (real s) | What the player sees |
| --- | --- | --- |
| Sign | 6 to 12 | A dark shape under the water, a long wake line, soft swell. At night, a blue-green glowing wake (the sea's own glow) |
| Cruise | 30 to 60 | The back and a low dorsal ridge show every few seconds, a spray of breath every 12 to 20 s, slow swimming at 3 to 6 m/s on a curved path |
| Breach (optional) | about 9 (below) | The big moment |
| Dive | 5 to 8 | Tail lifts, slides under, a last ring |
| Wake fade | 20 to 30 | Foam and rings fade |

**Breach timeline** (seconds from the start, TG; the leviathan's animation runs by a spline, 7A.5):

| t (s) | Beat | Visual | Sound |
| --- | --- | --- | --- |
| 0 to 3 | Telegraph | The sea bulges, a pale glow rises, bubbles. The camera can look away and still hear it | Low rising call, heard 3 s before it shows |
| 3 to 5 | Launch | Head and body rise 25 to 35 m, water streams off, an arc against the sky | Water rush |
| 5 to 6 | Hang | Apex, near-stall, a held pose (an anime beat), the sun glints on wet skin | Silence for a heartbeat |
| 6 to 8.2 | Fall | The body turns and falls, tail whips last | Wind in the fall |
| 8.2 | Impact | Splash ring and a 40 m white column (distance-scaled) | Crash, arrives late (below) |
| 8.2 to 14 | Aftermath | Column collapses, spray drifts with the wind, ring wave crosses the sea | Rumble that dies away |
| 14 to 45 | Foam | Foam patch and rings fade | Sea bed returns |

**Sound travel.** Sound arrives `d / 343` seconds late, so at 500 m the crash is heard about 1.5 s after it is seen. The call before the rise is the only sound that is not delayed (it carries on the water, a stylised choice). Distant audio is low-passed and quiet.

### 7A.4 Weather, light and night

- **Daylight:** toon-lit dark blue skin with a pale belly and a soft rim from the sun. The wet-skin highlight comes from a specular ramp stronger when `wx` is clear.
- **Mist and overcast:** the shape is flatter and bluer, with the fog clamp holding it visible.
- **Night:** no hull is drawn. A glowing wake (emissive strips on the water, 600 triangles) and a luminous spout mark where it is. A breach at night is a rising glow that falls back into the dark. This also covers the cost of rendering a big shape in dark light.
- **Wind and swell:** wind pushes the spray column downwind. The sea plane's normal amplitude follows the weather, so a rougher sea (Swift) makes the wake less crisp.

### 7A.5 Distance, LOD and cost

The leviathan exists only during a sighting (60 to 120 s every few days). The rest of the time it costs nothing: no object, no update.

| Tier | Distance | Mesh | Skeleton | Notes |
| --- | --- | --- | --- | --- |
| Far | over 450 m | about 1,200 triangles | 12 bones | flat toon shading, silhouette plus rim |
| Mid | 350 to 450 m | about 5,000 triangles | 40 bones | full toon ramp, painted vertex colours |
| Near | under 350 m | not used | n/a | the spawn band forbids it |

- **Budget:** 1 skinned draw call, 1 wake and foam draw call, 1 spray draw call (the spray reuses the rain-splash and gorge-spray quad pool, 200 quads), 0.25 ms GPU, 0.1 ms CPU. Inside the 60 draw call budget of section 10 (3 of them).
- **Culling:** if the camera does not look toward the sea, the skeleton does not update and only the spline root advances. Pose is rebuilt when the shape comes back into view.
- **Water interaction:** one ring-wave uniform array (centre, start time, amplitude, up to 4 active) on the sea plane shader. No simulation.
- **Quality tiers:** High as above. Mid drops the mid mesh to the far mesh. Low removes the spray column and uses the far mesh only, no night glow.
- **Memory:** about 1 MB with the two meshes and a small clip set (swim, turn, dive).

### 7A.6 Animation

- **Root motion:** a Catmull-Rom spline through 6 to 9 random points in the band, with speed set per state. The breach is a parabola: the body pitches along the tangent, apex 25 to 35 m, with a time-eased hang near the top.
- **Body:** play the swim clip, speed 0.5 to 1.0 by state. During the breach, add a procedural spine bend (a sine wave through 6 spine bones whose amplitude falls at the apex), a flipper spread, and a tail whip on the fall.
- **Splash and column:** a foam ring (expanding disc, shader, 6 s), 12 billboard quads for the column, 40 spray dots, and the ring-wave uniform above.
- **Camera:** none forced. No camera lock-in. If the player looks, they see it.

### 7A.7 The uploaded model

Forest supplied `sea levithan.fbx` (rigged and animated, 0.68 MB). Checked with a header read only, not opened in a 3D tool:

- Binary FBX 7.4, exported from Blender 4.0.2. About 134 bones (LimbNode), 4 meshes, 22 materials, no textures, 2 animation stacks.
- **Too heavy for a distant creature as it stands.** 134 bones is far above the 40 bone mid tier and the 12 bone far tier. Plan: convert to GLB, bake a reduced rig (40 and 12 bones) and two lower meshes, restyle with the toon ramp and painted vertex colours (no textures needed), keep the swim clip and rebuild the breach procedurally.
- **Licence not stated in the zip.** The file name says free, but there is no licence file or source link. **Forest: please send the source page and its licence.** Until it is confirmed, treat the asset as unusable. Credits go in the project's credits file, as with the Anny body.
- Effort: M for the rig and mesh reduction and restyle, which belongs to the character model thread (Fable), not this thread.

### 7A.8 Hooks and lore

Lore answers are in `oort-lore/leviathan-lore.md` (v1.0, proposed, Forest to approve). In short:

- **Names:** Hillback (folk), the Long Reading (seers), the Band (wardens). A sighting looks like a hill rolling over in the sea.
- **What it is:** left open on purpose. Three common answers (a lost deep whale, the sea's memory, a trick of the light), all kept by the Archive. The Deep Roar kinship line waits for the layout decision on whether the Deep Roar ever surfaces.
- **Court and Tower:** a breach is the Queen's sign to the Court (the Steward counts the bread, the Chancellor expects tribute to rise), and a reading that is due to the seers. Selvari says the sea is showing off.
- **Codex:** entry **CDX-111 Hillback** (the Codex has no ANI series). First sighting unlocks it, first breach adds a second note. See also CDX-033, CDX-034, CDX-090, CDX-103.
- **Omen:** "The Back Above the Water", a Still-step omen (verse: "Something large turns where the sea is quiet."). It is the `omen.sea` flag below.
- **Barks:** seven proposed lines in four groups (wardens, children, seers, Selvari). Two new prefixes, SEER- and SEL-, need a decision.

Events on the engine bus (all carry `{id, day, hour, distance, state}`):

- `leviathan.sighted` (start of a sighting), `leviathan.breach` (impact beat), `leviathan.gone` (end).
- **Dialogue triggers** in the Style Guide format: `event:leviathan_sighted`, `event:leviathan_breach`. Fallback to the usual idle line if no line exists.
- **Save fields:** `lev: {seen, breaches, lastDay, firstDay}`. The Codex unlocks as above.
- **Omen link:** the Omen Library can set `omen.sea = true` for a day. That multiplies the chance (7A.2) and gives the seers a line the next morning. It never forces a sighting.

**No sim effect by default.** Options for later (O11): witnessing a breach gives one Clarity pip, or a small mood lift for a day.

## 8. Vegetation

### 8.1 Generic rules

Placement is data-driven and deterministic, computed once at load from the baked heightfield and sim grids, and re-evaluated only for dirty 32 m chunks (terrain edits, new buildings, paths). All random decisions use `rng('veg.chunk.' + cx + '_' + cz)` so a chunk always regrows identically.

Inputs per 2 m cell (all exist or are planned in the layout design): height, slope, `moist` potential (distance to water), sun exposure (`north-facing`, view-shadow), district id, solid (building footprint), path tread and tier, farm plot id, plot reserve.

**Mask rules, in order**

1. `solid` cells and a 1 m skirt: no vegetation. `plot reserve` cells: only grass, no trees.
2. Path tread above 0.15: grass density multiplied by `(1 - tread)`. Tier 1 and above: none on the path, 30 percent on the edges. Gutter Dandelion spawns in the tread 0.10 to 0.35 band ("where the path wears thin").
3. Slope above 60 degrees: only cliff plants (moss, ivy, Cragoak, thistle at ledges), no grass.
4. District sets (8.2) decide which species and with what weight.
5. A blue-noise Poisson sample on the surviving cells gives trees (min spacing per species). Clustering uses a second low-frequency noise so groves and gaps form instead of an even sprinkle.
6. Growth rule. Vegetation reaches the player's ever-building city: when a new building completes, its lot is cleared in the footprint and a 2 m garden skirt grows back as grass in 3 game days, then flowers and a tree after 12 (a "yard" rule, only on houses with gardens). Abandoned lots regrow wild in 20 days.

### 8.2 Species by district and landform

| Landform or district | Trees | Ground cover | Flowers and crops |
| --- | --- | --- | --- |
| Cypress Hollow and Cypress Terrace | PLT-01 Cliff Cypress (dense, 60 percent), PLT-08 Silverleaf Birch edges | Fern, needle litter, shade grass | none; Cypress Owl nests |
| Cliff face and ledges | PLT-16 Cragoak (clinging), sparse cypress | PLT-05 Stone Moss, PLT-06 Pale Thistle, PLT-10 Third Stair Sage in cracks, PLT-22 Stair Ivy on walls | Hedge Thyme on sunny steps |
| East Meadow (alluvial flat) | few birches along lanes | PLT-09 Candle Broom tufts, PLT-21 Tallow Mallow, meadow grass | PLT-02 Gold Wheat, PLT-17 Barley, PLT-07 Blue Woad plots, PLT-25 Spindle Flax |
| Terrace edges and shelf | PLT-08 Silverleaf Birch for shade, PLT-24 Oort Ash at the Crown | grass, PLT-06 Pale Thistle | PLT-26 Gutter Dandelion on paths |
| Queen's terraces and the Tower crown | PLT-24 Oort Ash (hero, outlined), sculpted hedges | clipped lawn | PLT-20 Pale Court Rose, white blooms |
| River banks and gorge | PLT-04 Rope Reed stands, willow-like birch | PLT-11 Foam Fern at Swift edges, PLT-19 River Glassweed in pools | none |
| Plaza and Gauge Pillar | one birch, bell planter | clipped grass | PLT-12 Bellflower |
| Tavern and trellis walls | none | PLT-18 Brass Hop on trellis, PLT-22 Stair Ivy, PLT-29 Hedge Thyme on garden walls | herb pots |
| Mist slopes | sparse cypress | PLT-15 Cloudberry Shrub, grass | Mist Lily at dawn |
| Lower caves and cave mouths | none | PLT-13 Cavemoss, PLT-14 Salt Samphire in salt pools, plus Glowcap | glow organisms (8.8) |
| Sawpit edges | none | PLT-30 Sawgrass | none |
| Shady stair gardens | none | PLT-10 Third Stair Sage, PLT-29 Hedge Thyme | herb beds |

### 8.3 Trees

Four generator archetypes, each a function `makeTree(species, seed) -> {trunk, blobs[], vertexColours}` run at load (not shipped as meshes):

| Archetype | Species | Shape rule | Triangles (LOD0 / LOD1 / LOD2) |
| --- | --- | --- | --- |
| Spire | PLT-01 Cliff Cypress | Tapered trunk 7 to 18 m, 5 to 9 stacked, slightly offset cone blobs, ragged outline, resin beads as small bright vertices | 420 / 140 / 24 (billboard impostor) |
| Round | PLT-08 Birch, PLT-24 Oort Ash | 3 to 6 blobs on branching trunk (L-system, depth 3, two branches per node). Birch white trunk with dark ring marks (a texture band), Ash taller and greyer | 380 / 120 / 24 |
| Gnarl | PLT-16 Cragoak | Bent trunk following the slope normal, 2 to 4 blobs, root flare grips stone (3 root tubes at base) | 340 / 100 / 20 |
| Shrub | PLT-15 Cloudberry, hedges | 3 to 5 blobs, berries as 6 to 14 instanced tiny quads | 120 / 40 / 8 |

Each archetype has a ramp pair (shadow, light), a trunk texture strip, and a bake of vertex-colour ambient occlusion (darker toward the trunk). Species values (height, width, lean, density) live in a table. Variation per instance: scale 0.85 to 1.2, yaw 0 to 360, tint hash, lean toward slope uphill.

**Wind sway.** Vertex shader: `offset = windDir * strength * (h/H)^2 * sin(t * f + phase)` with `f` 0.6 to 1.2 Hz and phase from instance position. Cypress sways least at the base and most at the tip (spire), birch leaves add a fast flutter (3 Hz) on blob vertices scaled by blob id.

**Growth stages.** Saplings (stage 0.3 scale) appear in new gardens and grow to full over 40 game days. Dead trees are not modelled in v1.

**Felling.** The sawyers' toppling trees already exist in `worksite.js`. Felled cypress become stumps (instanced, 18 triangles) and a sapling replants after 10 days, so the Hollow thins and recovers visibly with timber demand. Open decision O5 asks whether timber stock should depend on grove health.

### 8.4 Grass and meadows

- **Near grass:** instanced blade clumps (a clump is 3 crossed quads with an alpha-cut painted blade texture, 12 triangles), within 35 m of the camera, density 6 clumps per square metre on meadow cells, 2 on slopes, scaled by `grassH(seasonT)`. Capped at 60,000 clumps visible (TG), drawn as 3 instanced meshes (3 height classes).
- **Mid grass:** 35 to 90 m, no geometry. A baked ground colour and a tiled detail normal produce the texture. A noisy ramp tinted by `seasonT` handles grass colour, mixed with wind-stripe highlights.
- **Far:** ground texture only.
- **Trampling.** Player and heroes within 12 m write to a small 32 by 32 depth map around the camera. Grass clumps in the shader bend away and recover over 4 seconds. NPC crowd tiers do not trample (cost).
- **Wind.** Same sway function, scaled by height squared. Rain flattens grass slightly (`bend += moist * 0.15`).
- **Flowers in meadows.** Poisson dots at 0.6 per square metre drawn as coloured card quads (mix set from `bloomSet` of the month) near the camera, and as speckle in the ground texture beyond.

### 8.5 Crops and farm fields

Farm plots in the East Meadow are rectangles on the 2 m grid, one crop per plot, with the crop changing by `cropStage` from section 3.3. Plot rendering:

1. **Field mesh.** A merged mesh for all furrows (parallel strips at 0.5 m spacing, 2 triangles per strip), one draw call for the whole meadow.
2. **Crop instances.** Rows of instanced stalk clumps (4 triangles per clump), count per plot capped at 2,000, 3 stage meshes (shoot, ear, ripe). Wheat bends in wind in travelling waves (a large-scale sine along the wind direction, easy to see and very anime).
3. **Stage blend.** A per-plot `stage` float 0 to 1 sets height, colour ramp (green, yellow-green, gold, stubble) and the ear drooping amount. Plots offset their stage by ±4 days by hash, so fields ripen unevenly.
4. **Farm workers.** NPCs with the Farmers schedule animate at the edge of the plot (harvest swing during Lanternhaze, sowing in Dimwater). Visual only. They keep the Farmers and Bakers dialogue states (`REACT_JORY_TORRENT`, etc.).
5. **Torrent effect.** The low rows flood (a flat blue plane at plot level, 30 percent opacity) on Torrent days and recede by 12 hours, matching Jory's line. No crop loss in v1 (O3).
6. **Bundles and stooks.** After harvest, instanced stook models (24 triangles) stand in rows until Cragharvest, then disappear as ploughing begins.

### 8.6 Rocks and cliff props

Instanced, at most 600 (layout doc). Five rock archetypes, each generated by noise-displaced icosphere seeds: boulder, slab, scree pile, ledge lip, spire stump. Colour from the stone ramp of the district. Moss grows on the north and wet side (vertex colour from normal.y and `moist`). Stone Moss (PLT-05) is a decal layer on old walls only: old walls get moss, new walls do not, which makes the "Stone Moss grows on old walls and never on the new" codex line literally true. Wall age comes from the build date in the sim; moss opacity is `smoothstep(30, 200, ageDays) * moist`.

### 8.7 Vines and climbers on walls

Stair Ivy (PLT-22) and Brass Hop (PLT-18) grow on baked buildings. Approach: at bake time, pick up to 2 climb seeds per old wall face. Each seed grows a spline (a random walk along the wall surface, up bias) into a strip mesh of leaf quads, baked into the chunk mesh, so the cost is geometry only (about 200 triangles per vine, 6 vines per street block). Growth is animated at the shader by a `uGrow` factor per vine keyed to building age (0 at completion, 1 at 120 days), and the leaf colour follows `seasonT`. Trellises on the tavern use hop cones in season. Stair Ivy appears after 60 days on Cliffhouse houses (matching "a sign of an old house").

### 8.8 Cave glow-organisms

Emissive materials, no lights (as the Creatures page requires). Each GLO-xx is a small mesh instanced in cave chunks with a time-based pulse uniform. Glow colour follows flow: Bell Glowcap and Torrent Jelly pulse harder on Torrent, River Lantern Shrimp flash in unison at Still readings (the omen sign), Foam Glimmer flickers with the foam threshold. Total: 400 glow instances per cave, one draw call per cave, bloom via a cheap additive halo sprite (no post-process).

### 8.9 Particles

Instanced pools, all CPU-free (animated in vertex shaders from time and seed), pooled and quality-tier scaled:

| Effect | Count (TG) | Trigger |
| --- | --- | --- |
| Falling leaves | 400 | Reedfall to Dimwater, windy, under trees only |
| Blossom petals | 300 | Brightwater and Greenledge, near Pale Court Rose and Cloudberry |
| Pollen and dust motes | 250 | Highsun haze, light shafts at low sun |
| Fireflies / Lantern Flies | 300 | dusk to 22:00, Cypress groves, Sunspill to Lanternhaze, hidden by wind over 0.6 |
| Chimney smoke | 60 | per active hearth, follows wind |
| Mist puffs | 12 | blow-hole, Swallow |
| Chaff in the wind | 120 | harvest fields in Lanternhaze |

### 8.10 Seasonal asset variants (trees, mushrooms, rocks, winter props)

The art side now supplies ready-made seasonal sets. They sit on top of the procedural rules above: placement, wind and LOD still come from 8.1 to 8.4, and the variants decide which mesh and tint each instance shows in a given month. Every family keeps one id across variants so a swap is invisible.

**Trees: 20 families with six variants each.**

| Variant | Months | Notes |
| --- | --- | --- |
| summer | Sunspill, Highsun, Lanternhaze | full green |
| spring | Thawmere, Brightwater, Greenledge | the summer variant with a fresh green tint (#9fd37a times the summer albedo). The art note lists only Thawmere and Greenledge; Brightwater is the same spring look and is treated as spring here |
| spring blossom | Thawmere to Greenledge | the cherry tree only, near the Queen's terraces and the market steps |
| autumn | Reedfall, Cragharvest | gold and russet |
| autumn snow | Dimwater (early) | first snow on gold leaves |
| bare | Dimwater (late), Ashtide | leafless. Evergreens (Cliff Cypress, Cragoak where kept) stay in their green set |
| winter snow | Stillwane | snow on branches and ground |
| leaves snow | Rimefall | thaw, leaves still on evergreens, snow melting |

How it blends with the continuous leaf cover of section 3: the variant gives the look, the per-instance hash shifts each tree's swap date by up to ±5 days so a grove turns tree by tree, and tint crossfades over 3 days at each boundary. The cover value still drives leaf-fall particles and canopy scale between swaps. Evergreen families ignore the autumn and bare sets.

**Mushrooms: 27 pieces, fruiting by season.** One instanced pool, at most 800 instances in view (TG), placed on damp, shaded ground: `moist` above 0.5, under cypress and birch, on Stone Moss, at cave mouths. Rules: no mushrooms in Stillwane or Rimefall except glow caps and the small frosted ones.

| Species | Months | Notes |
| --- | --- | --- |
| Common field mushroom | Greenledge, Sunspill, Reedfall, Cragharvest | the default |
| Bolete (big) | Reedfall, Cragharvest | |
| Chanterelle | Highsun, Lanternhaze, Reedfall | golden, under trees |
| Parasol (tall) | Highsun, Lanternhaze, Reedfall | |
| Puffball (sphere) | Lanternhaze, Reedfall | |
| Fly agaric (red spotted) | Reedfall, Cragharvest, Dimwater | the red cap, a children's warning |
| Glow cap | Dimwater, Ashtide, Stillwane | emissive, no light. Surface cousin of the cave Glowcap Fungus (GLO-01) and the only mushroom that appears in deep winter |
| Fairy ring | Thawmere, Greenledge, Reedfall | a ring of caps in grass, one per meadow at most, seeded per chunk |
| Cone, hex, pointy, cluster, small, extra-small shapes | per the season table in the art pack (spring, summer and autumn mixes) | filler variety, tinted by season: spring white, summer warm, autumn amber, winter frost blue-grey |

**Rocks: three stone sets.** Warm (the shelf, the Sea Terrace and the sunlit terraces), cold (the gorge, the North Ridge and the spur crests) and dark (the caves, the quarry and the dark stair gardens). Each has a snow-capped variant. Rocks swap to the snow cap when `snow` is above 0.3 and back below 0.1, by the same per-instance hash delay. Terrain and roofs use the snow shader (5.5); rocks use the cap mesh because a shader layer reads badly on a boulder.

**Winter props.** Placed by the snow rule only (`snow` above 0.5, Stillwane and Rimefall, thin in Ashtide):

- **Snow drifts and ground patches:** instanced on terraces, stair edges and against north walls. At most 120 pieces.
- **Snowy pines:** the evergreen winter set for cypress edges and the Oort Ash terraces (hero tree stays outlined).
- **Snowmen and sleds:** cosmetic, one snowman per about 12 houses near children's lanes, sleds on gentle slopes near the market steps. Spawn when snow is above 0.5 and melt (despawn) when it falls below 0.2. They cost nothing in the sim.
- **Lantern posts:** on the cliff rail for F03 Night of Lamps (Rimefall 7), in addition to the lantern lamps already planned.
- **Snowballs:** only the single snowball and the stacked snowball props exist. They appear beside snowmen and as a children's prop, never as a thrown projectile. If a snowball play interaction is wanted later, it needs its own design.

**Budget.** Seasonal variants are swaps, not extras: the instanced mesh counts of section 10 do not rise. Add one draw call each for mushrooms and winter props (2 draw calls, about 40 KB of instance data), both inside the 60 draw call ceiling. Two tint tables (`seasons.json` already holds the palette) cover the variants.

**QA.** The seasons contact sheet (13.2) must show, for each of the 12 months, one tree family per variant, the mushroom set, a rock with and without cap, and the winter props, so a missing variant is obvious.

## 9. Creatures in the living world

The 30 animals are one mesh each with a walk or sway loop (Creatures page note). The living-world layer adds placement, activity and weather response, not new modelling.

### 9.1 Spawn model

Creatures are **ambient only** in v1: they are never simulated agents. Each is spawned by a chunk "ecology" table when the chunk is resident and the camera is within 90 m, and despawned or hidden when out of sight. Counts are tied to biome area, season and time so the world feels stocked without a sim cost.

Per-chunk cap: 8 hero-animated animals plus 40 cheap "flock" instances (birds, flies). City-wide visible cap: 24 animated animals plus 120 flock instances (TG).

### 9.2 Spawn table (first pass; the rest follow the "Where and when" column on the Creatures page)

| Animals | Spawn rule | Time | Weather | Behaviour hook |
| --- | --- | --- | --- | --- |
| ANI-01 Mist Heron | River shallows, Still or mist days | dawn | none on downpour | stands, strikes at fish |
| ANI-02 Cliff Goat | cliff ledges on slopes 35 to 70 degrees | day | shelters in rain | grazes, climbs |
| ANI-03 Cypress Owl | Cypress groves | night | none in rain | perch, silent glide |
| ANI-04 Wheat Hare, ANI-20 Wheat Quail | edges and rows of wheat plots | dusk, dawn | quail call before rain (audio cue) | hare circles carts |
| ANI-05 Silver Carp | Swift or Torrent water at falls | day | Swift only | leaps at the cataract |
| ANI-07 Bell Moth | Gauge Pillar | night | Torrent boosts count | circles the bell |
| ANI-08 Lantern Fly | groves | dusk | none in wind over 0.6 | drifts |
| ANI-10 Comet-Eyed Bat | caves, cave mouths | night | all | long loop feeding |
| ANI-12 Tallow Ewe, ANI-30 Cloudhorn Ram | pasture terraces, high terraces | day | shelter at downpour | follow shepherd bells |
| ANI-14 Dye Finch, ANI-21 Dusk Swallow | groves, eaves | day, dusk | gather at overhang in rain | flocks in autumn |
| ANI-16 Gorge Eagle | gorge sky | day | Torrent days only | circles |
| ANI-17 Mist Stag | high terraces | mist only, rare, 1 per 20 days | dies out by 10:00 | fades into fog |
| ANI-18 Moss Tortoise | damp steps | rain, mist | all | very slow |
| ANI-19 River Otter | Swift water | day | all but Torrent | plays, slides |
| ANI-22 Gilded Frog | Still Pool basin | dawn | all | croaks |
| ANI-28 Bellfrog | pond near Gauge Pillar | night | rings before Torrent | stops at footstep |
| ANI-26 Cloud Sparrow | market steps | day, mist | all | hops among stalls |
| ANI-13 Millwheel Rat | windmill, bakery | night | all | raids sacks |
| ANI-25 Lowhollow Wolf | third landing and below | night | all | never close |

Flow step links from the Creatures page stay: Still favours ANI-01, ANI-11, GLO-02; Torrent favours ANI-07, ANI-16, GLO-06, GLO-09. Weather and flow are the only things that change spawn weights, never gameplay.

### 9.3 Behaviour tech

- A creature state machine with 4 states (idle, move, react, flee) in a tiny struct-of-arrays, updated 4 times a second at hero distance and not at all beyond 60 m (position extrapolated).
- Walk and sway cycles are baked vertex animation or a 2-bone skeleton, same cost class as the crowd far tier.
- Reactions: flee from the player inside 5 m, from wardens never, from carts (hare). Shelter in rain by walking to the nearest eave, tree or cave.
- Codex discovery: first sighting within 12 m and in view unlocks the Codex blurb (hook for the game code thread, same pattern as other discoverables).

### 9.4 Working and yard animals (proposed ANI-33 to ANI-37)

Five ambient animals join the catalogue so the city's streets, yards and pastures have everyday life, not only wild creatures. Ids and names are proposals for the docs thread (next free ids after ANI-31 Shelf Gull and ANI-32 Wedge Goose, no renumbering). Like the rest of section 9 they are ambient only, never sim agents.

| ID (proposed) | Codex | Name | Look | Where and when | Behaviour | Uses or meaning | Codex line (draft) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ANI-33 | CDX-115 Hill Horse | Cart Horse | Broad grey or chestnut draught horse, rope harness, braided mane | The lower road and the Cliff Gate yard, day. It does not climb the stair | Pulls a valley cart up the lower road, is unhitched at the Cliff Gate yard and sent back down. Stands with a nosebag at rest | Carries wool, salt and iron from the valleys. The Queen's riding horses use the same model, pale and groomed | "It knows the road better than the porter, and says so with its ears." |
| ANI-34 | CDX-113 Warden's Dog | Fold Dog | Rough-coated dog, black and white, alert | The Wardens' Post and gorge paths, and pasture terraces with Tallow Ewes (ANI-12), day | Walks the path with a warden, sits at a whistle. With the flock it circles the ewes and follows the shepherd | Keeps the flock off the steep edge and the careless off the rail | "It counts the ewes better than the shepherd, and loses count of nothing." |
| ANI-35 | CDX-112 Granary Cat | Ledge Cat | Lean tabby or grey cat, notched ear | The cave granaries, the Fourth Ledge windmill and bakery, Archive lamp shelves, and the warm top of the Gauge Pillar, dusk to night | Stalks the Millwheel Rat (ANI-13), sleeps on warm stone in the day | Keeps the grain safe. The bakers feed it and deny it | "The bakery keeps three cats and claims to own none." |
| ANI-36 | CDX-114 Hen | Yard Hen | Round speckled hen | Cottage yards, farm lanes, day | Pecks, scratches, scatters from a walker at 3 m, roosts at dusk | Eggs and a morning noise | "It lays the day's first news." |
| ANI-37 | CDX-116 Terrace Deer | Terrace Deer | Slim brown deer, pale rump, no mist glow | Upper terraces by the cypress grove, dawn only, gone before the first cart | Grazes thin grass, bolts at a footstep | Wardens do not hunt it. A deer crossing the path first is said to soften the Morning Reading |

The rare Mist Stag (ANI-17, section 9.2) stays a separate, mist-only animal. The common dawn deer is ANI-37, so both can use the same model with different tints and the stag's glowing breath.

**Placement.** Cart Horses appear only on the lower road and the Cliff Gate yard (0 to 6 at once), and never on the stair or the paved city streets above. Terrace Deer are 2 to 4 on the upper terraces from first light to about 07:00. Fold Dogs come as 1 per 20 ewes. Ledge Cats are 2 to 3 near the Fourth Ledge. Yard Hens are 3 to 8 per cottage yard, using the yard growth rule of 8.1.

**Season and weather behaviour.**

- Terrace Deer stay in the grove on mist and rain days and are more numerous in Dimwater.
- Hens and cats shelter under eaves in rain, hens roost at dusk.
- Horses stay in the Cliff Gate yard on Torrent days and in downpour, matching the rule that outdoor work stops.
- Dogs keep the flock close when wind is above 0.7.
- Cats come out earlier in winter (dusk at 16:00), hens lay less in Stillwane and Rimefall (visual only).

**Procedural gait plan.** The animals are rigged without authored clips, so motion is generated, cheaply, from the skeleton:

- **Four-legged gait** (horse, dog, cat): one shared walk and trot driven by speed. Diagonal leg pairs run half a cycle apart, stride length scales with speed and leg length, with a body bob and a head nod. Idle is a slow breathing loop plus a random head turn and tail flick.
- **Two-legged gait** (hen): a waddle driven by speed, with a peck loop (head down and up on a timer) and a scatter flap.
- **States:** idle, move, react, flee, as in 9.3, four parameter sets per species instead of clips.
- **Cost.** Skinned animals of 800 to 2,500 triangles each. Two LODs: full mesh under 40 m, a quarter-size mesh to 90 m, nothing beyond. If the skeleton cost is too high for a crowd, bake the gait to a vertex animation texture. They count inside the 24 animated animals visible and the 12 creature draw calls of section 10.

**Codex cross-reference** (the Codex has its own CDX ids; ANI ids are the creature catalogue ids; both lists must agree):

| Spec id | Codex id | Name |
| --- | --- | --- |
| ANI-13 | CDX-117 | Granary Rat (Millwheel Rat) |
| ANI-31 | CDX-118 | Sky Gulls (Shelf Gull, 6A) |
| ANI-33 | CDX-115 | Hill Horse |
| ANI-34 | CDX-113 | Warden's Dog |
| ANI-35 | CDX-112 | Granary Cat |
| ANI-36 | CDX-114 | Hen |
| ANI-37 | CDX-116 | Terrace Deer |
| leviathan (7A) | CDX-111 | Hillback |

**Hooks.** Codex discovery on first sighting within 12 m, as in 9.3. Barks: the existing ambient barks cover them. The docs thread may add a few lines for the bakery cats and the shepherd's dog.

## 10. Performance budget and LOD

All numbers TG, mid-range laptop at 60 fps. Phone tier in brackets.

| Item | Budget | Notes |
| --- | --- | --- |
| Trees visible | up to 6,000 total in the world, about 900 within 200 m (layout doc) | LOD0 0 to 60 m, LOD1 60 to 160 m, LOD2 impostor billboard beyond. One instanced mesh per archetype per LOD, 12 draw calls in view |
| Tree triangles in view | 250,000 | about 100 LOD0, 300 LOD1, rest impostors |
| Grass clumps near | 60,000 (20,000) | 3 draw calls |
| Crop stalk clumps | 40,000 in view (15,000) | 3 draw calls, by stage mesh |
| Flower cards | 12,000 (4,000) | 2 draw calls |
| Rocks | 600 | one draw call per archetype, 5 total |
| Vines | about 60 baked in chunks | no extra draw calls |
| Particles | about 1,700 total (600) | 7 draw calls |
| Sky: dome, stars, 2 cloud layers | 5 draw calls, 1,500 triangles | no per-frame cost besides uniforms |
| Water | 2,000 triangles gorge + sea plane | 4 draw calls |
| Creatures | 24 animals + 120 flock instances | 12 draw calls |
| **All living things in view** | **at most 60 draw calls, 400,000 triangles** | matches the layout budget's draw-call ceiling |
| CPU | 0.8 ms total for placement updates, uniform updates and creature ticks | within the engine's 1.5 ms chunk and job slice budget |
| GPU | 3.0 ms for foliage + sky + water | the rest is terrain, buildings, characters |
| Load time | placement bake under 120 ms for the full world, chunk re-bake under 4 ms | engine `OORT.job` slices, never blocking a frame |
| Memory | under 40 MB for textures and instance buffers | one 1024 atlas for leaves, grass, flowers; ramps are 64 by 4 |

**Quality tiers** (set by `OORT.perf.tier`): High = all of the above. Mid = grass clumps -35 percent, trees LOD distances -20 percent, rain streaks half. Low = no grass clumps (ground shader only), tree LOD1 starts at 40 m, no hero clouds (high layer only), particles at 25 percent, no wet-lens post effect. Drop order matches the layout doc: trees first, then distance LOD, then path canvas.

**Culling.** Per 32 m chunk frustum and distance culling (engine `render/cull.js`). Instances are sorted by chunk and drawn with `InstancedMesh.count` ranges, not per-instance culling. Rebuild at most 1 chunk per frame.

## 11. Interaction with other systems

| System | Link |
| --- | --- |
| Simulation Core Spec | Reads `flow`. Since v1.1 the day plan runs inside the sim and feeds `weather_mult` and `season_mult` into the rate product, plus access rules, farming and prices (section 11A). The Torrent-warning rule stands |
| Footpaths | Path tread and tier suppress grass and spawn Gutter Dandelion; wet weather raises mud look on tier 0; cobbles shine in rain; snow clears first from paved tiers |
| Buildings | Footprint clears vegetation, yards grow plants, old walls grow moss and ivy, rooftops hold snow, chimney smoke follows wind |
| Festivals | Festival days pin weather where the calendar says so; banners, dye cloth and lanterns use `wind` for cloth sway; F10 Dye Day colour peak; F14 Gorge Watch lives on Torrent weather |
| NPC schedules | Outdoor work stops in downpour; people carry hoods or umbrellas (a cosmetic prop for rain); lamps at dusk (D03) follow the day plan sunset hour |
| Barks and dialogue | Trigger keys `weather:*`, `time:*`, `flow:*` (Style Guide). Add one seasonal bark set per month, written by the docs thread (open ask, section 16) |
| Audio plan | Weather bed loops: rain (3 intensities), wind (3), river (4 flows), bells in the wind, bellfrog and quail cues, crickets at night, birdsong at dawn muted by rain |
| Home customization | Player's garden plots use the farm plot system at small scale; interactables re-skin only, per the home design |
| Engine plan | `OORT.on('hour', 'world.seasonUniforms')`, `OORT.on('dawn', 'world.dayPlan')`, `OORT.on('frame', 'world.state')`. Chunks emit `chunk.dirty` and the veg placement job re-runs for that chunk only |
| Saves | Section `world`: `{ moist, snow, lastWx, gardenAges[], plotStages[] }`. Everything else is regenerated from the seed |
| Offline cap | With the 8 game-day offline cap, an offline return runs the day plans for up to 8 days, but only the last day's `moist` and `snow` are written |

## 11A. Seasons in the simulation (gameplay)

Forest's decision, 26 Nov 2026: seasons change how the town plays, not only how it looks, and the game opens in Greenledge. Everything below is a tuning guess (TG). The rule is **emergent and lightweight**.

### 11A.1 Principles

1. **No scripted seasonal events.** Every effect is one of three things: a multiplier on an existing rate, a stock that fills and drains, or an access rule that opens or closes a kind of work. The player sees consequences (frost on the brick course, mud on the path, an empty granary), not pop-ups.
2. **Two data tables.** Month rows in `world/seasons.json` and crop rows in `world/crops.json`. The sim reads them at dawn. Where the Balance Sheet and these tables disagree on a base rate, the Balance Sheet wins (the sim spec's own rule). These tables only add multipliers.
3. **Cheap.** At dawn: one 12-row lookup, the day plan, at most 40 plot updates. Under 0.05 ms per game day. Per agent there is one extra multiplier in the rate product the sim already computes. Nothing runs per frame.
4. **Readable.** Every effect has a bark, a HUD line or a visible change in the world, so a player can work out why bread is dear without a manual.
5. **Forgiving.** The gentle-failure default stays. A bad season slows work and costs coin. It never kills anyone (no deaths, small emigration on famine, as accepted for the sim spec).
6. **The sim owns the weather.** The day plan from section 5 is generated inside the sim, after the dawn flow reading, from the named stream `rng('weather.d' + day)`. The sim spec already has a `weather_mult` slot; this section fills it and adds `season_mult`.

### 11A.2 The rate formula

```
rate = base_rate(trade, skill) × hunger_mult × morale_mult × flow_mult(trade)
       × weather_mult(trade, wx) × season_mult(trade, month) × trait_mult
```

`weather_mult` and `season_mult` are each clamped to 0.5 to 1.2. No trade drops below 0.4 of its normal rate from these two together. Work stops only through an access rule (11A.4).

**Season multipliers** (blended linearly between months, so no step on the first of a month):

| Trade | Winter (Ashtide to Rimefall) | Spring (Thawmere to Greenledge) | Summer (Sunspill to Lanternhaze) | Autumn (Reedfall to Dimwater) | Why |
| --- | --- | --- | --- | --- | --- |
| Mason, builder | 0.80 | 1.00 | 0.95 | 1.05 | Cold hands, long light, cool dry autumn is best |
| Hodman, porter | 0.85 | 0.90 | 0.90 | 1.00 | Ice, mud, heat |
| Quarrier | 0.80 | 0.95 | 1.00 | 1.05 | Frozen ground in winter, wet floor in spring |
| Sawyer | 1.10 | 1.00 | 0.95 | 1.10 | Cypress is felled when the sap is down |
| Baker, miller | 1.00 | 1.00 | 1.00 | 1.00 | Indoors; the mill depends on wind instead (11A.5) |
| Warden | 1.00 | 1.00 | 1.05 | 1.00 | Summer is Torrent season |
| Farmer | not used | not used | not used | not used | Farming is modelled by plots (11A.3) |

**Weather multipliers** (by the hour's `wx`, outdoor trades only; indoor trades are 1.0 in all weather):

| Trade | clear | haze | mist | overcast | rain | downpour |
| --- | --- | --- | --- | --- | --- | --- |
| Mason on a wall course | 1.00 | 0.95 | 0.90 | 1.00 | 0.60 | access rule: stops |
| Hodman, porter on stairs | 1.00 | 1.00 | 0.95 | 1.00 | 0.80 | 0.50 |
| Quarrier | 1.00 | 0.95 | 0.90 | 1.00 | 0.75 | stops |
| Sawyer (sawpit is roofed) | 1.00 | 1.00 | 1.00 | 1.00 | 0.90 | 0.80 |
| Warden | 1.00 | 1.00 | 0.90 | 1.00 | 0.95 | 0.90 |

### 11A.3 Farming

**Plots.** A farm plot is `{id, cx, cz, w, d, crop, state, stage, soil, quality}` on the 2 m grid. The standard plot is drawn as a 20 by 20 m block (400 square metres) and stands for a worked holding: manured ground and a catch crop after the main crop, which is why one plot yields three times a bare field (economy sim finding, 26 Nov 2026). The East Meadow holds about 10 and terraces add more later. States are fallow, sown, growing, ripe, stubble.

**Crops** (TG):

| Crop | Sow window | Days to ripe | Ripe window | Yield per plot | Product | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Gold Wheat (PLT-02) | Dimwater 1 to Ashtide 15 | 150 | Sunspill 20 to Lanternhaze 25 | 6,480 loaf-equivalents (9 person-years) | grain for the mill | Winter wheat. Best yield, needs a wet spring |
| Barley (PLT-17) | Brightwater 1 to 20 | 80 | Highsun 1 to Lanternhaze 10 | 5,190 (7.2 person-years) | grain | Stands cold and drought. The fallback crop ("where wheat fails, barley keeps the town fed") |
| Blue Woad (PLT-07) | Brightwater 1 to Greenledge 10 | 140 | Reedfall to Cragharvest | 400 dye units | blue dye | Trade good for the dyers and Market Steps |
| Spindle Flax (PLT-25) | Greenledge 1 to 20 | 100 | Lanternhaze | 300 linen units | linen | Garb and sails, trade good |
| Fallow (green manure) | any | n/a | n/a | restores soil by 0.3 | none | Rests a plot a season |

One person eats 2 loaves a day (the sim's own figure), so a person-year is 720 loaf-equivalents. One wheat plot feeds about 9 people for a year, so with the sim's plot share it supports roughly 8 people in practice. The East Meadow alone feeds about 90 people. A larger city needs terrace fields, imports, or both, and the farm growth rule below supplies the fields.

**Daily plot step (at dawn).**

```
soil  = clamp(soil + 0.06 × wetHoursYesterday − evap(month) + riverBonus, 0, 1)
stage += (1 / daysToRipe) × moistFactor(soil) × warmFactor(month)
```

`evap` runs from 0.01 a day (Stillwane) to 0.09 (Highsun). `riverBonus` is +0.04 for plots next to the river and later +0.04 from aqueduct channels, which is how the second layer helps farms. `moistFactor` is 0.6 (dry) to 1.1 (damp). `warmFactor` is 0.4 in deep winter, 1.0 in spring and summer.

**Harvest is a work site.** A ripe plot opens a harvest site that uses the same admission control and finish-first rule as building sites. Farmers work it first. The Steward's dawn labour move treats ripe plots as the scarcest trade, so hodmen and porters become **harvest hands** for the days needed, paid 1.5 times from the bakery till. No new job logic: it is the existing scarcity rule.

**Quality at harvest** (clamped 0.3 to 1.2, multiplies the yield):

- **Timeliness.** Harvest within 10 days of ripe gives 1.0. After that it loses 2 percent a day, down to 0.6 (grain shatters, the Wheat Hare gets it).
- **Moisture.** Mean soil below 0.25 for 12 or more days while growing gives 0.7 (drought). A rain-wet harvest fortnight gives 0.9.
- **Damage.** A Torrent flood on a plot within 1.5 m of the river's Torrent level takes 35 percent, once per flood. A hard frost while a spring crop has stage under 0.15 takes 20 percent. Wind over 0.9 while ripe takes 10 percent (lodging).

None of these is scripted. They fall out of the day plan, so a wet Torrent spring and a dry Highsun give different harvests with the same code.

**Granary.** Harvested grain goes to a `grain` stock held by the Granary (capacity 12,000 loaf-equivalents per granary building, TG, about 40 days of bread at 300 people). The windmill draws grain to flour and the bakery draws flour to bread (the full chain is in 11A.3a). Stored grain spoils 0.05 percent a day, doubled while `moist` is above 0.6. Surplus above capacity is sold off through the existing imports and remittance valve at 0.5 of base price, so a glut brings a little coin and no waste.

**Imports.** When grain cover falls under 20 days the Steward orders lowland grain through the existing import valve: 1.2 times the base price, delivered by cart through the Cliff Gate after 6 days, paid from the Crown Chest then the Hearth Fund. Torrent days delay it by one day. Coin stays conserved (`ecCheck`).

**Farm growth rule.** Farms follow population. Each month the Hearth computes a target of `ceil(population / 7)` plots (about 15 percent spare, TG) and marks up to 120 new plots a month toward it, on terraces under 15 percent slope, at 250 drips each from the Hearth Fund. If the Fund cannot pay, fewer are marked and imports cover the gap. If cover is above 90 days, no new plots are marked.

**Starting state (Greenledge 1, TG).** The hamlet has 2 wheat plots at stage 0.45, 1 barley plot sown, a granary holding 60 days of bread, and the first harvest ripening about Sunspill 20. At x1 that is about 10 real hours away, at x6 under 2.

**Player levers.** Choose each plot's crop plan (default is the Steward's, so it can be ignored), build a second granary or mill, pave routes before the mud months, add terraces. Nothing is required.

### 11A.3a The grain chain: field to loaf

Forest, 26 Nov 2026: the farm has a windmill that mills the grain. The chain is one line of seven steps. Each step is a place, a job and a stock, and each can run short on its own, which is where seasonal trouble comes from.

| Step | Place | Who works it | Stock it holds | Runs on |
| --- | --- | --- | --- | --- |
| 1. Plot | East Meadow, then terraces | Farmers (sow, tend) | standing crop (stage 0 to 1) | soil moisture, month (11A.3) |
| 2. Harvest | the ripe plot (a work site) | Farmers plus harvest hands | none, grain moves straight to carts | labour, weather, timeliness |
| 3. Carry | the grain lane | Porters and carts, Cart Horse where a cart is drawn | grain in transit | path tier, mud (11A.4) |
| 4. Granary | at the lane head, north edge of the meadow | Granary keeper (a farmer) | `grain` (capacity 12,000 per granary) | spoilage, damp |
| 5. Windmill | Windmill Plateau, on the cliff edge | Millers | `flour` store beside the mill (3 days of bread) | **wind** |
| 6. Carry | the flour road to the oven | Porters | flour in transit | path tier |
| 7. Bakery (Daily Loaf) | the works edge, next to the first oven | Bakers | `bread` | existing bread rate |

**Where it sits (from the layout design).**

| Item | Position (x, z) | Ground height | Notes |
| --- | --- | --- | --- |
| First field (day one) | (92, -30) | about 0 m | East Meadow, one plot of eight, as in layout 16.1 |
| East Meadow plots | x 88 to 170, z -10 to -62 | 0 to 6 m | up to about 10 plots, fields before houses (layout 7) |
| Granary | about (100, -56) | about 4.4 m | at the head of the farm lane, at the north edge of the meadow, where the ground starts to rise. Gets a terrace pad (layout 10) |
| Windmill | (112, -82), on the Windmill Plateau (122, -95) | about 12.7 m | the same Mill site as layout section 4 and the Windmill and second field row of layout 16.2b. On the cliff edge so the sails catch the gorge wind, homes behind it |
| Mill lane | granary to mill, about 45 m | rises about 8 m | a switchback farm lane, about 18 percent (TG), worn to tier 1 by grain carts |
| Flour road | mill to the oven at (30, -42), about 90 m | falls to the shelf | the busiest path in the farm quarter, goes to tier 2 first |

The grain goes **up** a short lane (45 m) to the mill and the flour comes **down** the long road (90 m) to the town, so the steep part is the short part.

Site sketch (schematic, north is up, not to scale):

```
                        North Ridge (unbuildable)
                                 |
          Windmill Plateau  ........................
             (122,-95)      .  [Windmill 112,-82]  .   cliff edge to the gorge
                            ....\...................
                                 \ mill lane (switchback, 45 m, tier 1)
        East Meadow               \
   +------------------------------+[Granary 100,-56]
   |  plot  plot  plot  plot      |   farm lane
   |  plot  plot  plot  plot      |---------------- river bank
   |  [first field 92,-30]        |
   +------------------------------+
                  \
                   \  flour road (downhill, 90 m, tier 2 first)
                    \
              [Daily Loaf oven 30,-42]  ---  shelf  ---  Bazaar
```

**Rules of the chain.**

1. **The mill only grinds what is wanted.** Each dawn the miller targets 3 days of bread in the flour store. Grain stays grain beyond that, because grain keeps (spoils 0.05 percent a day) and flour does not (0.15 percent a day, doubled in damp). The granary is the buffer, the flour store is just the working stock.
2. **Throughput.** A mill grinds at most `800 × windFactor` loaf-equivalents a day, where `windFactor = 0.3 + 1.4 × wind`, clamped 0 to 1.6, and stalls below wind 0.10 (11A.5). Over the year wind averages about 0.33, so one mill gives about 600 loaf-equivalents a day on average. That feeds about 300 people at 2 loaves a day (TG). A calm Still week stalls it, and the granary and flour store ride it out. Several mills share the same wind field.
3. **More mills.** Windmill and second field is a foundational building (layout 16.2b): it is eligible when the population is above 90 percent of what bread supply feeds. Further mills are sited by an exposure score (convex ground, over 3 m from the gorge edge, near the Windmill Plateau first, then the Gorge Rim and spur crests). About 1 mill per 300 people. A city of 2,000 needs about 7, which is the same pressure as farm plots.
4. **Before the windmill: the hand quern.** The hamlet has a quern at the oven. It grinds up to 60 loaf-equivalents a day whatever the wind (feeds about 30 people, TG), so the first fields work and the town can grow to about 30. At that point the windmill is the foundational building that lifts the cap. The quern stays as a small standby.
5. **A stalled chain tells you where.** If grain is full but flour is empty the mill is the bottleneck (calm week). If the granary is empty the farm is. If flour is full and bread is short the bakery or the carts are. The HUD tooltip on bread price names the first empty stock.
6. **Visible.** The windmill cap turns toward the wind direction (smoothed), sail speed follows wind strength, and sails stand still in a calm. Millers carry sacks along the mill lane, flour dust puffs at the door, sack stacks grow and shrink. Carts creak on the lane and take the mill lane first in mud and snow months.
7. **Weather.** Torrent days stop outdoor carrying (existing rule). The sails are furled on a Torrent day (wind above 0.9 locks the mill for safety, throughput 0) and the flour store covers the gap.

### 11A.4 Access rules (work opens and closes)

| Rule | Condition | Effect |
| --- | --- | --- |
| Frost mortar | Frost day. Chance by month: Stillwane 100 percent, Rimefall 70, Ashtide 40, Thawmere 30, Dimwater 25, others 0 (clear nights only) | No new course is laid before 10:00. Masons dress stone, hods carry. Frost shows on stairs and rails until 10:00 |
| Rain on fresh mortar | `rain` | New courses on exposed walls slow to 0.60 (table above). `downpour`: outdoor wall work stops |
| Wind on scaffolds | Wind above 0.85 | Work above 8 m stops. Lower courses continue |
| Heat | 13:00 to 16:00, Highsun and Lanternhaze, clear, wind below 0.2 | Outdoor rate x0.8. NPCs seek shade (visible) |
| Daylight | Outdoor shifts run from dawn plus 30 minutes to dusk minus 30 minutes | About 8.5 working hours at Stillwane, about 15.5 at Sunspill. Builders may work lamplit evenings at 0.6 rate if lamp oil is in stock. It burns oil |
| Mud and snow | `moist` above 0.6, or `snow` above 0.3 | Dirt path (tier 0) walking speed x0.75, gravel x0.90, cobbles and flagstone x1.0. The footpath router adds the same cost, so crews route round mud onto paved ground |
| Torrent | Flow Torrent | Existing rules stand: outdoor work stops on the warning, gorge rail and Bend ford close. Low plots flood (above) |
| Timber season | Cypress felled Sunspill to Highsun | 15 percent of those beams warp and are lost. Dimwater to Rimefall: none |

Mud and snow are the reason to pave. Paved ground is faster in exactly the months when the town is slowest, so the footpath rules and the seasons reinforce each other with no extra code beyond one term.

### 11A.5 Weather in play

- **Wind runs the mill.** Mill throughput is `800 × (0.3 + 1.4 × wind)` loaf-equivalents a day, the factor clamped 0 to 1.6, and the sails stall below wind 0.10 (and lock above 0.9, 11A.3a). Still weeks are calm (base wind 0.10), so the glossary line "windmill stalls in Still weeks" is now simply true. Swift and windy weeks overgrind, and grain in the granary smooths the gap. A second mill or a bigger granary is the cure.
- **Rain feeds soil.** Wet hours raise plot `soil`. A dry Highsun without rain hurts wheat and spares barley.
- **Cloud and mist.** No rate effect. Mist shortens the wardens' sight (0.90). Fog is for mood and for Mist Stag.
- **Forecast.** The sim's lookahead is the day plan summary for the next 6 hours only, shared by the Steward (who delays starting a foundation dig into a downpour) and the HUD forecast chip (words only). A Vivid omen may name tomorrow's weather in words. Nobody sees a full week ahead.

### 11A.6 Prices

The scarcity formula already prices bread, bricks and beams by stock cover, so seasonal prices fall out of the farm cycle for free: a glut at harvest, a **hungry gap** in Thawmere to Greenledge, dear beams when sawyers slow. The clamp (0.75 to 1.5 of base) stays. Bread cover is measured against the 1.5-day newcomer target, not 1.0 day (economy sim recommendation). For goods without stock cover, a small demand table multiplies the base price (TG):

| Good | Winter | Spring | Summer | Autumn | Reason |
| --- | --- | --- | --- | --- | --- |
| Lamp oil | 1.35 | 1.00 | 0.85 | 1.10 | Long nights burn oil. x1.3 for 3 days after a Torrent (glossary) and the night before F03 Night of Lamps |
| Blue dye | 1.00 | 1.30 (peak before Dye Day) | 1.00 | 0.80 (woad harvest) | Woad harvest and F10 |
| Candles, tallow | 1.20 | 1.00 | 0.90 | 1.00 | Dark evenings |
| Linen, garb | 1.00 | 1.00 | 0.90 | 1.15 | Flax harvest, then new cloaks |
| River glass | 1.00 | 1.00 | 1.15 | 1.00 | Glassworks run in the long light |
| Pies, sweets | 0.90 | 1.00 | 1.10 | 1.00 | Fair season |

Festival price effects from the calendar page (Still: prices fall a tenth at F11, Torrent: double) are applied on top of these.

### 11A.7 Festivals as play

Each festival adds one small effect through the same multipliers. A festival is also a holiday for the classes named. "Work stops" means builders and quarriers rest (about 4 percent of the year), the Restday proposal (W02) is separate.

| ID | Festival | Effect (TG) | Player hook |
| --- | --- | --- | --- |
| F01 | New Reading | Work stops. Morale +0.10 for 3 days | One free reading at the player's pool |
| F02 | Held Breath Vigil | Work and market stop | Quiet day, no events |
| F03 | Night of Lamps | Lamp oil use x3 that night | Stock oil beforehand or pay the spike |
| F04 | Bread Blessing | Bread price -15 percent for 3 days, bread eaten +10 percent | Shared loaves |
| F05 | Ice Queen's Court | Tower Fund pays a court spend | A petition quest appears |
| F06 | First Cut | Sawyers x1.3 for 3 days, work continues | First plank bonus |
| F07 | Mirror Pool Day | Clarity +1 for the day | Better readings |
| F08 | Topping Out | Masons x1.1. Hearth pays a topping bonus (10 drips) for the year's largest finished wall | Finish a wall to win it |
| F09 | Silver Fish Run | Morale +0.05, Silver Carp rare catch | Race side quest |
| F10 | Dye Day | Dye demand peak, dyers sell out | Sell woad dye |
| F11 | Rope-and-Lantern Fair | Merchants take x1.5. Pilgrim arrivals x2 for the day | Coin valve |
| F12 | Wardens' Oath | One new warden joins if bread cover allows | Warden recruit |
| F13 | Gauge Tolling | Morale +0.05, Clarity +1 | Ring the bell |
| F14 | Gorge Watch | Wardens work overtime. On a Torrent day sandbags save the low banks | Join the watch |
| F15 | Candle and Ink | Candle demand peak, Archive readings +1 | Copy a reading |
| F16 | Last Bell | Tithe and year settlement. HUD year summary (bricks laid, bread, flow counts) | Seal a reading |

The Steward looks 3 days ahead at the calendar, so he moves labour to bread and oil before a festival with no player action. Calendar weather overrides (Still and Torrent) already change festivals and stand as written.

### 11A.8 Mood

A seasonal morale baseline, small: +0.03 in spring when bread cover is above 30 days, -0.05 in winter when lamp oil cover is under 5 days, +0.10 for 3 days after a festival. It multiplies the `morale_mult` the sim already has.

### 11A.9 Sim hooks and save

| Hook | Where |
| --- | --- |
| `World.dayPlan(seed, day, flow)` | dawn, after the flow reading, in the sim |
| `season_mult(trade, month)`, `weather_mult(trade, wx)` | the existing rate product |
| `Access.open(site, worldState)` | site admission control |
| `Farm.dayStep(plots, state)` | dawn |
| Harvest site | same admission and finish-first as a building site |
| `ecPrices` | add the `SEASON_DEMAND` factor |
| Save, section `farm` | `{plots[], grain, importsQueue[]}` plus `world: {moist, snow}` from section 11 |

### 11A.10 Tests (Node, headless)

1. S-W1 Same seed and year give identical bread totals.
2. S-W2 A year with the East Meadow only and 90 people keeps grain cover above 10 days in at least 80 percent of seeds. Calibrate yields to this.
3. S-W3 No new course is laid before 10:00 on a frost day.
4. S-W4 The mill stalls under wind 0.10, scales above it and locks above 0.9.
5. S-W5 A Torrent flood cuts only plots below the flood line.
6. S-W6 Imports start under 20 days of cover and `ecCheck` still passes.
7. S-W7 Bread price swings by at least 20 percent between harvest and the hungry gap on average.
8. S-W8 Festival days stop builders except F06 and F08.
9. S-W9 No trade's season times weather product goes under 0.4.
10. S-W10 Eight offline days across a season boundary match the same days run live.
11. S-W11 Grain chain balance: grain in equals grain out plus spoilage plus exports, flour never goes negative, and with no mill bread output is capped at the quern rate (60 a day).

### 11A.11 Risks

- **Too slow to learn.** A crop year is 48 real hours at x1. Mitigation: the Steward's default crop plan, the hamlet starts with a 60-day granary, and spring and autumn barks tell the player what is happening.
- **Hungry gap feels unfair.** The clamp on prices, imports and the no-death rule soften it. If playtests still bite, raise granary capacity above 12,000 or the spare-plot margin, not the yields.
- **Too many multipliers to balance.** About 14 numbers in two tables, all in data, all covered by S-W2 and S-W7. Tune those two tests, not the code.

## 12. Procedural generation pipeline

Load order (all under 120 ms, in `OORT.job` slices):

1. **Mask bake** from the heightfield: slope, aspect, `moist` potential (distance transform from water cells), exposure. 201 by 161 cells, 32,361 floats each, 4 grids.
2. **District sets** from the table in 8.2 produce a weight vector per cell (species weights).
3. **Poisson sampling** per chunk: a blue-noise table (precomputed 64 by 64 tile) offset by chunk seed; accept a point if the species weight at the cell beats a seeded random.
4. **Instance packing** into typed arrays per archetype, LOD, and chunk (position, scale, yaw, tint seed).
5. **Cache** the packed result in memory only. Re-run for a dirty chunk when terrain or buildings change.

Offline bake alternative (recommended for the first release): run the placement in Node once, store the result as a compact binary (about 140 KB for 6,000 trees plus rocks) in the build, and only recompute dirty chunks at runtime. This makes the first frame faster and keeps the world identical across machines.

## 13. QA and tests

1. **Determinism.** Same seed and day gives the same day plan (Node test). Same chunk gives the same instances.
2. **Seasons sheet.** A debug screenshot script renders the Plaza and East Meadow at 12 months by 4 hours (48 images) into one contact sheet. Reviewed by the art lead.
3. **Weather sheet.** 6 states by 3 flow readings, same sheet format.
4. **Budget test.** Per tier, the headless run must report at most 60 draw calls and 400,000 triangles of living things in view at three fixed cameras (Plaza, Meadow, Gorge rail). Fails the build if over.
5. **No hue clutter.** A palette script samples the shot and warns if more than four hue families are used by vegetation.
6. **Festival pins.** Each of the 16 festivals loads its day and checks the weather matches the calendar override table.
7. **Torrent day feel.** A recorded 60 second flythrough on a Torrent day, checked for gorge spray, closed rails, bell moths and the rain-lens effect.
8. **Save round trip.** Save at Highsun 12, reload: `moist`, plot stages and garden ages match.

## 14. Risks

- **Grass cost on low-end GPUs.** Mitigated by the tiers and the 3-draw-call design. Test on a phone early.
- **Too much green.** Spring and summer could flatten. Mitigation: palette discipline rule 3, season accent colours, and a darker cypress contrast.
- **Seasons too slow to notice.** A month is 4 real hours at x1. The fixes are the month accents (blossom, leaf fall, snow), the HUD calendar line and the barks. If playtests say it is still too slow, add an optional "season speed" setting (O1).
- **Wet look on imported models.** Imported modules might not accept the `moist` uniform. The materials need a shared ramp include, so this is a build-order item (step V1).

## 15. Ranked build order

| Step | What | Effort | Why this order |
| --- | --- | --- | --- |
| V1 | `World.state`, the hour and season uniform block, keyframe tables (`seasons.json`, `daylight.json`), toon ramp include | M | everything else reads it |
| V2 | Day and night: sun, hemisphere, fog, sky dome, stars, hero clouds, lamp times | M | biggest visible win for the cost |
| V3 | Water step looks, gorge ribbon shader reuse, Swallow, waterfalls | M | tied to flow, already a design pillar |
| V4 | Trees: 4 archetypes, placement masks, LOD, wind sway, seasonal leaf cover | L | the cliff needs life; core of the look |
| V5 | Grass and meadow flowers, trampling map, ground shader seasonal tint | M | fills the ground |
| V6 | Weather day plans, rain, mist, wind, moist and wet ground, Torrent day set | L | the drama layer; needs V1 to V3 |
| V7 | Crops and farm fields, farm workers' animations, flood plane | M | East Meadow identity; needs plots from the layout |
| V8 | Rocks, moss on old walls, vines on walls | M | detail pass for buildings |
| V9 | Particles pack (leaves, petals, pollen, fireflies, smoke, snow) | S | polish |
| V10 | Creatures: spawn tables, state machine, codex discovery hook | L | last because it needs models and the codex UI |
| V11 | Cave glow-organisms | S | cheap, strong effect; can move earlier if caves are playable |
| V12 | Quality tiers and the QA sheets | S | continuous from V4 |
| V13 | Sim: `World.dayPlan` in the sim, `season_mult`, `weather_mult`, access rules (11A.2, 11A.4) | M | needs V1 and the sim rate product |
| V14 | Farm model: plots, crops, harvest site, granary, spoilage, imports, hamlet start state (11A.3) | L | needs East Meadow plots and the import valve |
| V15 | Seasonal prices, festival effects, mood (11A.6 to 11A.8) | M | needs V13 and the shop and festival data |
| V16 | Player UI: crop plan panel, season HUD line, forecast chip, seasonal barks | M | needs V14 |
| V17 | Season tests S-W1 to S-W10 (11A.10) | S | alongside V13 and V14 |
| V20 | Seasonal asset variants: six tree variants per family with hash-delayed swaps, mushroom season table and pool, rock snow caps, winter props (section 8.10) | M | needs V4 and V1 (season uniforms) |
| V19 | Birds and dynamic skies: flock instances, flight paths, time and weather rules, migration waves, `Sky.scare`, audio events (section 6A) | M | needs V2 (sky) and V6 (weather); recoloured model from the modeling thread |
| V18 | Sea leviathan: sighting scheduler, spline and breach, wake and splash, sound cues, event hooks (section 7A) | M | needs V2 (sky), V3 (sea plane), V6 (weather); the model is a separate thread job |

Totals: about 4 L, 12 M, 4 S. The best cheap first delivery is V1 plus V2 (one medium chunk of work) because the sky and light change every moment of play.

## 16. Open decisions and asks

- **O1. Season speed.** Keep one real day equal to one game year at the fastest speed? Recommended: keep the calendar as written and add an optional season-speed multiplier in settings.
- **O2. Start date. DECIDED 26 Nov 2026 (Forest): the game opens in Greenledge** (mid spring), so the first hour is lush and the first harvest ripens about Sunspill 20.
- **O3. Do seasons or weather change gameplay? DECIDED 26 Nov 2026 (Forest): yes, full seasons.** Emergent and lightweight, as written in section 11A. New open item for the sim thread: confirm the farmer, mill and bakery chain can take a `grain` stock (11A.3). If the sim has no grain, use bread-equivalents delivered to the Granary directly.
- **O4. Weather vs flow.** Recommended: weather is correlated with the flow reading but not tied to it (a Swift day can be dry), so players read both the pool and the sky.
- **O5. Grove health and timber.** Should felled cypress reduce timber stock? Recommended: no in v1, sapling replant is cosmetic.
- **O6. Snow on the cliff.** Recommended: yes on high terraces and roofs only, fully melted by Greenledge.
- **O7. Calendar spec asks.** The calendar says the first loaves of winter wheat are blessed at Rimefall 28 (F04) and Creatures lists Gold Wheat as a summer crop. This spec resolves it by treating the F04 loaves as stored flour from the previous harvest. Docs thread: confirm or edit the line.
- **O8. Barks.** Ask the docs thread for one seasonal bark set per month (12 sets of 6 lines) and a short weather bark set per state, using the trigger keys already in the Style Guide.
- **O11. Leviathan extras.** Should a witnessed breach give a Clarity pip or a small mood lift? Recommended: no sim effect in v1. The uploaded model's licence is unconfirmed (7A.7).
- **O12. Birds model.** `birds.glb` (5-bird flock, 810 triangles, skinned, one clip) has **no licence in the file**. Forest: please send the source page and licence before it ships. Credits go in the project credits file.
- **O9. Models.** Tree and creature meshes are generated from rules here, not modelled. If Forest wants hero trees (the Tower Oort Ash, a player's garden tree) modelled in the anime style, that is a character-model thread job.
- **O10. Audio.** The weather bed loops need the sound plan decision (vocals or instrumental) only for the festival music. The ambience beds are independent of that decision.

## 17. Change log

- 26 Nov 2026: v1.0. First full draft.
- 26 Nov 2026: v1.1. Added section 11A (seasons and weather in play: rate multipliers, access rules, farming, prices, festivals, mood, tests), build steps V13 to V17, decisions O2 and O3 closed.
- 26 Nov 2026: v1.2. Economy sim recalibration (oort-game/econ/REPORT.md, finding 1): plot yield x3 (wheat 6,480, barley 5,190), granary 12,000, farm growth follows population (target population / 7, up to 120 plots a month at 250 drips), grain imports at 1.2 times base, bread price cover against the 1.5-day target.
- 26 Nov 2026: economy tuning from the simulator report (plot yield x3, East Meadow about 90 people, granary 12,000, imports 1.2 times base).
- 26 Nov 2026: v1.3. Added section 7A (sea leviathan: sightings, breach timeline, LOD and cost, uploaded model review, lore hooks) and build step V18.
- 26 Nov 2026: v1.4. Added section 6A (birds and dynamic skies: flocks by hour, season and weather, migration waves, panic, instancing and cost, audio hook) and build step V19.
- 26 Nov 2026: v1.4 note. Leviathan lore folded into 7A.8 (Hillback, CDX-111 not ANI-31, omen, barks). Bird proposals renumbered to ANI-31 and ANI-32.
- 26 Nov 2026: v1.4 note 2. Section 6A written against the known facts of birds.glb (5-bird flock unit, one skin, clip Scene, two flat materials, no licence).
- 26 Nov 2026: v1.5. Added 9.4 (Cart Horse, Fold Dog, Ledge Cat, Yard Hen, proposed ANI-33 to ANI-36, with a procedural gait plan).
- 26 Nov 2026: v1.5 note. 9.4 cross-referenced to Codex ids CDX-112 to CDX-118 from oort-lore/creatures-lore-v1.md. Added ANI-37 Terrace Deer, placement set to match lore (horses stay on the lower road and Cliff Gate yard), gull hush before a breach, inland gulls tell a Swift or stormy day.
- 26 Nov 2026: v1.6. Added 11A.3a (the grain chain from plot to loaf: granary, windmill on the Windmill Plateau, flour road, hand quern before the windmill, site positions from the layout design), mill throughput, test S-W11.
- 26 Nov 2026: v1.7. Added 8.10 (seasonal tree variants, mushroom fruiting table, rock snow caps, winter props) and build step V20.
