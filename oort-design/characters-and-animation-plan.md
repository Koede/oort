# Design: Characters and Animation Plan (Anny bodies, own heads)

Version 1.0, 26 Nov 2026. Design and specification only. Nothing in the live game or its artifact was changed. All numbers are tuning guesses unless marked as measured.

Read first: Anny evaluation, Anny Selvari spike, NPC-BUILDER.md, Content: Character Appearance Specs, Design: Simulation Core Spec section 10A.3 (Stations), Content: Writers' Style Guide.

## 1. Verdict and shape of the plan

Move every person onto one shared Anny skeleton (the 53-bone `game_engine` rig the spike proved) and one shared head kit that we build ourselves. Keep what already works in the NPC builder: the seeded genome, the single atlas, the toon material, the class garb rules, the `forAgent` adapter and the `hiPose` driver. Replace only the body, the head and the animation layer.

Four things make this worth doing:

1. Children, youths and elders get real proportions instead of scaled adults.
2. One rig means every animation works on every person, so the work loops are written once.
3. We stop depending on the VRoid sample avatars (licence unconfirmed) for everyone except, for now, the Queen.
4. A fixed head contract means heads can be swapped later, including by an outside artist (see the open "3D2" question).

Total effort is XL, but it splits into slices that each ship on their own. Section 12 gives the ranked order.

## 2. The person pipeline

A person is five layers on one skeleton. Each layer has one owner module and one set of knobs.

| Layer | What it is | Knobs (from the genome) | Source |
| --- | --- | --- | --- |
| Body | Anny mesh, cut down to the skin that shows, skinned to 53 bones | age, sex mix, weight, muscle, height, stoop | CC0 Anny data, baked by our script |
| Head | One master anime head topology, about 3.5k triangles, with the neck to the collarbone | face sliders, age morph, ears, expression morphs | Ours |
| Hair | Ribbon clusters on a short bone chain, plus a cap mesh | style H01 to H12, colour, greying, length | Ours (existing hair shapes are reference only) |
| Outfit | Shell layers copied from the body, plus lofted loose cloth and rigid props | class, Station, wear, palette | Ours, extends the existing loft code |
| Face art | Atlas overlays: eye, iris, brow, mouth, wrinkles, freckles, blush | iris style, E01 to E12 | Existing `npc-atlas.json`, extended |

### 2.1 Genome v2

Keep `OortNPC.genome(seed, opts)`. Add fields, keep every old field's meaning, and write `genome.v = 2`.

- `station` 1 to 5 (new, drives outfit dials, section 5).
- `age` in years, mapped to a bucket and a continuous morph: Child 6 to 11 (5 heads), Youth 12 to 17 (about 6.5 heads, new), Adult 18 to 59 (7.2 to 8.0 heads), Elder 60 and up (7.2 heads, 8 degree stoop).
- `body` {sexMix 0..1, weight, muscle, heads, stoop}. The six B ids in the Appearance Specs become presets (table below).
- `face` the existing slider set plus `ageFace`. The F ids become presets.
- `hair`, `eyes`, `acc` keep the H, E and A ids.

Youth is new on purpose. The Station table lists apprentices and newcomers at Station 1, and Anny makes the bucket nearly free. Forest to confirm.

B id to body preset (tuning guesses; weight and muscle are 0 to 1 on Anny's macro axes):

| Spec wording | weight | muscle | heads |
| --- | --- | --- | --- |
| Slim, lean, wiry | 0.30 | 0.40 | 7.5 |
| Average | 0.50 | 0.50 | 7.4 to 7.5 |
| Round, soft | 0.80 | 0.30 | 7.3 |
| Broad, strong | 0.65 | 0.70 | 7.4 |
| Stocky | 0.70 | 0.65 | 7.2 |
| Tall and thin | 0.30 | 0.35 | 7.8 |

Elders and "stooped" builds add stoop and subtract 0.2 heads. Rulers add 0.3 to 0.5 heads. These match the per-class tables in the Appearance Specs.

### 2.2 Bodies: bake first, morph later

Stage A (proven by the spike): an offline Python export evaluates Anny for chosen parameters and writes a skinned GLB per archetype. Library: 4 age buckets x 3 builds x 2 sex mixes = 24 bodies, plus per-class height trims at spawn. At about 60 KB each quantised, that is about 1.5 MB.

Stage B (runtime variety): ship one base body per age bucket and about 10 delta targets (weight, muscle, height, sexMix, shoulders, hips, limb length, hand size, neck, belly) as int16 deltas on the cut-down vertex set. Blend once on the CPU at spawn, then re-bake normals. This gives continuous variety from the seed with no per-frame cost. About 70 KB per target at 12k vertices, less after cut-away, so under 1 MB total.

Decision: ship Stage A first, add Stage B when the town needs more than 24 silhouettes. The genome is the same either way.

Cut-away: each outfit class declares a skin mask (which body triangles can show: face and neck, hands, forearms for rolled sleeves, lower legs and feet). The body is built from those triangles only. The spike drew about 3.8k of a 10k decimated body. Never render the full nude body; the build step refuses an outfit with no cover over the torso.

### 2.3 Heads: the long pole

One master head topology with a fixed contract so any head, ours or an artist's, can slot in.

Head contract:

- Neck ring of 24 vertices at a fixed height, welded to the body's neck at bake time. The head owns the neck from jaw to collarbone; the body's neck triangles are dropped. The seam hides under the collar line and the outline.
- Bones: `head`, `neck_01`, two eye bones, one jaw bone (optional at LOD0).
- Morph names: the set in section 6, with fixed names.
- UV layout matches the face atlas.
- Triangle budget: 3.5k at LOD0, 1.2k at LOD1.

Child and elder are morph targets on the same topology (rounder skull, bigger eyes, smaller jaw; hollow cheeks, deeper brow). So one head kit, three ages. Heroes (section 11) add a sculpt overlay target.

Build route: generate the head procedurally in the export script, as the Selvari spike did, then hand-sculpt corrections later. Skip the idea of grafting VRoid heads onto Anny necks as a bridge. It costs real work (mismatched scale and seams) and keeps the licence dependency alive. Go straight to our head kit for children and adults, and keep the VRoid builder running in the game until each class has moved.

### 2.4 Hands, feet, ears

- Hands: v1 uses Anny hands with the hand-size and finger-length local targets pulled toward anime proportions (smaller, slimmer). v2 swaps in our own stylised hand mesh. Five grip poses cover everything: open, relaxed, tool grip, pinch, flat. No per-finger animation. At LOD1 the 15 finger bones per hand collapse to 3 grip bones.
- Feet: footwear is part of the outfit (boots, wraps, sandals, bare for children by the river).
- Ears: round by default, elf morph for Selvari and night elves (E12).

## 3. Rig and retargeting

- Rig: Anny `game_engine`, 53 bones. Add 24 hair bones and 12 cloth bones as extra children per outfit, not in the base rig.
- Bone names map to the existing `C.b` names (a table in the export script), so `hiPose` keeps working during migration.
- Spike gotchas to keep in the pipeline: Anny rest pose has bent forearms (straighten before driving), r128 needs `geometry.morphTargetsRelative = true` for glTF-style morphs, and Anny is Z-up facing -Y (convert to Y-up facing +Z).
- All clips are stored as local rotation deltas from the rest pose, never as absolute rotations. That lets one clip drive a child, an elder and a broad mason. Root motion is scaled by leg length.
- Age modifiers applied at play time: children get 1.25x cadence and extra bounce; elders get 0.8x stride and 0.85x speed with the stoop added to the spine.

## 4. Townsfolk variety

Two layers of variety, both from the genome so a saved seed rebuilds the same person.

1. Body and face: the B, F, H, E and A ids from the Appearance Specs become lookup tables over the morph sets. The six B and six F per class stay, so the specs and the builder agree.
2. Wear and personality: Station, trade and a small random wear factor change the outfit (section 5) and the idle animation weights (section 7.5).

Crowd rule: no two people in the same view share body preset, hair and outfit palette. The seed picker rejects a draw that collides with the nearest 12 people on any two of the three (tuning guess).

Note on the Appearance Specs triangle line: it says about 3,000 triangles per adult and vertex colour only. That has been overtaken by the high-mesh request and the NPC builder (22k to 35k at LOD0). Replace that line with the LOD table in section 9.

## 5. Outfits per class and Station

Station (1 Hands, 2 Trades, 3 Keepers, 4 Tower and Guild, 5 Court) is a dial on the class garb, not a second wardrobe. The nine classes keep their layer lists from the Appearance Specs section 6. Station changes how the layers are made.

| Dial | S1 Hands | S2 Trades | S3 Keepers | S4 Tower and Guild | S5 Court |
| --- | --- | --- | --- | --- | --- |
| Layers | 1 to 2 | 2 | 2 to 3 | 3 | 3 to 4 |
| Cloth | Coarse, short, rolled sleeves | Leather aprons, dusty limestone and indigo | Cream and blue robes, patched teal and terracotta | Ivory and indigo, collars, staffs | Ice-pale court dress |
| Hem and sleeve | Knee or shorter | Knee, work sleeve | Calf to ankle | Floor-grazing | Floor, train or long sleeve |
| Trim | Rust and rope only | Rust patches, brass tools | Brass rails, buckles | Brass rings, water-wheel collar | Brass sun-ring, silver thread |
| Wear and patches | High | Medium | Low | Very low | None |
| Colour saturation | Faded 0.8 | 0.9 | 1.0 | 1.0 | 1.0 plus pale highlight |
| Secondary motion | Light | Medium (apron) | Medium (robe) | High (long robe) | High (train, sleeves) |

Wear is a vertex-colour and atlas dirt overlay, not geometry, so it is free. Station comes from the sim, so a person who moves up the ladder changes outfit in one step (new genome field, same face).

Fit method (the main technical choice):

- Tight garments (tunic top, trousers, sleeves, leggings) are offset shells: copy the covering body triangles, push them 1 to 2 cm along the normals, reuse the body's skin weights. They follow every body shape and morph without weight painting, which is what makes children and elders affordable.
- Loose garments (robes, gowns, aprons, cloaks, hems) are lofts measured from the joints, as the existing code does, plus cloth bones (section 8). Add child and elder length clamps so hems never drag.
- Props are rigid pieces on bones, as now. Children get no hod, harness, tool roll or crown (Appearance Specs section 7). Props carry their own grip pose and anchor.
- One atlas, one material set per person. Merge shells and lofts of the same material into one mesh at build time to keep draw calls low (section 9).

## 6. Mouth shapes, eyes and expressions

Face is driven by morph targets on the head plus atlas layers for the eye detail.

Morph set (about 24, all on the head only):

- Visemes: `A`, `I`, `U`, `E`, `O`, plus `M` (closed) as a pseudo-viseme.
- Eyes: `BlinkL`, `BlinkR`, `Wide`, `Squint`, `LidHalf`.
- Brows: `BrowUp`, `BrowDown`, `BrowWorry`, `BrowSkew` (one side up).
- Mouth: `Smile`, `SmileHalf` (one corner), `Frown`, `Pucker`.
- Cheeks and jaw: `CheekPuff`, `JawOpen`.
- Age and shape: `AgeChild`, `AgeElder`, `Elf`, hero overlay.

Talking without audio. The game has no voice yet (the vocals vs instrumental decision is open). Drive the mouth from the dialogue text so it works either way:

- Map each character of the line to a viseme (vowels to A, I, U, E, O; labials b, m, p to `M`; the rest to a quarter open `E`).
- Hold each syllable 70 to 90 ms, scale the opening by a loudness curve from punctuation, close fully on commas and full stops, and pause 150 ms on dashes.
- Anime restraint: mouth shapes are simple and hold for two or three frames. No smooth interpolation between all shapes.
- If voice is added later, drive the same morphs from audio amplitude and keep the text for emphasis only.

Eyes. Iris is an atlas quad that offsets with gaze; look-at turns eyes first, then head, then neck. Blink every 3 to 6 s with random double blinks. Add small saccades. Seers with E04 get the emissive cyan iris (emissive only, never a light).

Dialogue emotion tags. The writers' dry humour needs one face above all: the dry face (`LidHalf` plus `SmileHalf`, slight head tilt). Tag set for dialogue nodes: neutral, warm, dry, worried, stern, amused, tired, awed. Each tag is a blend of at most four morphs and a posture nudge. The docs thread adds the tag to node data; until then the engine picks by speaker class.

Three.js limit to verify in the spike: r128 applies at most 8 morph targets per mesh at once (fewer if normals also morph). The set above must therefore be mixed into at most 8 active channels, or the head is blended on the CPU instead. CPU blend is cheap here: head only, about 3.5k vertices, and only for the few people in talk range. Decide in the spike which route to use.

## 7. The animation set

### 7.1 Layers

1. Locomotion: idle, walk, hurry, stairs, ladder, slope.
2. Upper-body action: carry, work, gesture (masked to above `spine_01`).
3. Face: visemes and emotion blends (section 6).
4. Look: head and eye aim.
5. Secondary: hair and cloth (section 8).

Use `THREE.AnimationMixer` for authored clips (crossfades and masks by filtering tracks) and keep the procedural walk as the base layer so it still matches the footpath and stair code. Default crossfade 0.2 s. Mixer cost is fine for the 8 to 40 people at LOD0 and LOD1.

### 7.2 Locomotion

| Clip | Notes |
| --- | --- |
| idle, idle_shift, idle_look | 3 weighted variants, breathing always on. Elders lean on a wall or staff. |
| walk, hurry | Cadence by age and class. Hurry for Torrent days and the 06:00 rush. |
| stairs up, stairs down | Foot IK is required (below). |
| ladder up, ladder down | North up, south down (the Right ladder rule). Hod bearers go slower. |
| carry walk | Variants for hod, basket, sack, crate, bucket, lantern pole. |
| turn, start, stop | Lean into the start and out of the stop; hides foot sliding. |
| slope lean | Blend by terrain pitch, up to 12 degrees (tuning guess). |

Foot IK matters more here than in most games, because the whole town is stairs and slopes. Two-bone leg IK with ground snap and pelvis drop, LOD0 and LOD1 only. Foot-plant events also feed the footpath wear system (footsteps seed wear). Far crowds use path sampling instead.

### 7.3 Work loops (Station 1 and 2 first)

Each loop is 1.5 to 3 s, seamless, with named events (`hit`, `lift`, `drop`, `foot`) that the work sites hook for sound, dust and the stock counter.

| Trade | Clip | Signature and events |
| --- | --- | --- |
| Quarrier | `quarry_chip` | Pick swing at the face, `hit` on contact, pause to wipe brow every 6th loop |
| Quarrier | `quarry_wedge` | Hammer on wedge, alternating `hit` |
| Mason | `mason_lay` | Scoop mortar, set brick, tap with trowel handle, `hit` on tap |
| Mason | `mason_cut` | Cutting stone, chisel plus mallet |
| Hodman | `hod_load`, `hod_climb`, `hod_unload` | Hod on shoulder, one hand on the ladder, `lift` and `drop` |
| Sawyer | `saw_top`, `saw_pit` | Two-person pair, synced by a shared phase (top on the frame, pit below) |
| Carpenter | `carp_hammer`, `carp_plane` | Hammer `hit`, plane push and return |
| Porter | `cart_pull`, `cart_push`, `basket_carry` | Lean by load weight |
| Paver | `pave_tamp`, `pave_lay` | Tamp `hit`, kneel and place |
| Farmer | `hoe`, `sow`, `reap`, `carry_sheaf` | Bend and rise, season-weighted |
| Miller | `mill_sack`, `mill_hopper` | Sack lift, tip into hopper |
| Baker | `bake_knead`, `bake_peel`, `bake_shape` | Knead rhythm, oven peel |
| Blacksmith | `smith_strike`, `smith_bellows`, `smith_quench` | Strike `hit` with ring sound |
| Chandler, dyer | `dip`, `stir_vat` | Slow, wide arcs |
| Glassblower | `glass_blow`, `glass_turn` | Blow with cheek puff, rotate pipe |
| Cobbler | `cobble_hammer` | Seated, last on knee |

### 7.4 Station 3 to 5 loops and ambient

| Class | Clips |
| --- | --- |
| Scholar | `write_desk`, `read_book`, `shelve`, `lecture_gesture`, `copy_scroll` |
| Seer | `read_pool` (kneel, hand over water), `read_gauge`, `cast_stones`, `chant_still` |
| Warden | `guard_stand`, `patrol_lantern`, `lantern_raise`, `rail_check`, `salute` |
| Steward, Chancellor | `tally_ledger`, `count_coin`, `point_order` |
| Herald | `proclaim` (chest out, one hand raised), `unroll_scroll` |
| Queen and court | `court_stand`, `court_walk` (slow, hands folded), `bow`, `curtsy`, `throne_sit` |
| Merchant | `hawk_wares` (two gestures), `weigh`, `hand_coin`, `receive_coin`, `wrap_goods` |

### 7.5 Social, daily life and emotes

- Haul and hand-off: `lift_low`, `set_down`, `handoff_give`, `handoff_take` (two people, shared phase).
- Sit: `sit_chair`, `sit_bench`, `sit_ledge` (legs hanging, great for the cliff), `sit_floor`, `sit_eat`, `sleep_bed`.
- Talk: five beat gestures (`explain`, `point`, `count_fingers`, `shrug`, `emphatic`), `listen_nod`, `listen_tilt`, shuffled so two talkers never match.
- Emotes: `wave`, `laugh`, `sigh`, `rub_back` (worker complaints), `look_up_tower`, `point_sky`, `cheer`, `shiver_wet`, `startle` (Swift or Torrent bell).
- Children: `play_chase`, `skip`, `sit_ledge_swing`, `mimic_work` (small copy of a parent's loop, no tools), `hide_behind`.
- Elders: `cane_walk`, `sit_rest`, `hand_on_back`, `point_stick`.

Count: about 70 clips. Many share keyframes with small prop changes (for example three sit clips differ only in pelvis and leg offsets).

### 7.6 How clips are made

- Author as pose scripts: a small Python DSL of key poses in joint angles (per bone, in degrees), with easing and a loop closer, that writes a compact JSON clip (about 12 keys per loop, 24 animated bones, quantised, so about 3 KB each, about 250 KB for all 70).
- Preview in the Anny viewer artifact with a clip picker and a body picker (child, adult, elder). That is the animation lab; it costs one extra tab, not a new tool.
- Work sites keep their anchor data (position, facing, clip, props) so the game never hard-codes a pose.
- Each loop is tested on a child body, a broad adult and an elder before it counts as done, because proportions break poses first.

## 8. Hair and cloth secondary motion

Budgets are tuning guesses.

| Part | LOD0 (within about 12 m) | LOD1 | LOD2 and far |
| --- | --- | --- | --- |
| Hair | 6 to 10 clusters, each a chain of 3 to 5 bones, spring chain on CPU, simple head and shoulder capsule collision | One analytic sway per cluster from velocity, no solver | Baked in the mesh |
| Skirt, robe, apron hems | 2 to 3 ring chains, spring plus capsule collision against thighs | One sway driven by speed | None |
| Cloak, train, sleeves | 4 x 6 verlet grid mapped to a bone chain | Single bone sway | None |
| Update rate | 60 Hz | 30 Hz, staggered | None |

Wind: one uniform for the scene, scaled by the river flow step (Still low, Steady light, Swift strong, Torrent very strong). Hair and cloth lean with it, so the city shows the flow without any HUD. Exclude children's small cloth when it looks busy.

Rules: no solver ever runs on off-screen people or on LOD1 and beyond. Cap on the whole scene: 8 solved characters.

## 9. LODs, instancing and crowds

Targets. Measured: the Selvari spike came to about 26k triangles and 4 draw calls; the old builder is 22k to 35k and 2 draw calls at LOD0. Everything else here is a tuning guess.

| LOD | Distance | Triangles | Draw calls | Features |
| --- | --- | --- | --- | --- |
| 0 | to 12 m | 18k to 26k | 2 to 3 | Full morphs, outline hull, cloth and hair solvers, foot IK, 53 bones |
| 1 | 12 to 40 m | about 6k | 1 | No morphs, no outline, 25-bone rig (fingers collapsed), baked blink swap, analytic sway |
| 2 | 40 to 120 m | about 1.2k | instanced | Vertex animation texture, vertex-colour masks, no bones |
| 3 | beyond 120 m | 8 to 12 per person | instanced | Billboard card or point with flat colour |

LOD1 body comes from the 2.4k-triangle collapse topology Anny ships; LOD2 from the 734 to 1.2k variants (confirm in the spike that they are our topology and skin cleanly). Heads at LOD1 and LOD2 use pre-decimated versions of the head kit.

Instancing. Three r128 `InstancedMesh` does not skin. So LOD2 uses a vertex animation texture: bake each clip's bone transforms into a texture, sample it in the vertex shader per instance with a time and clip index. One instanced mesh per body bucket (about 9 classes x 3 age buckets = 27 at most), with per-instance colours for skin, hair and cloth from a vertex-colour mask (R skin, G hair, B cloth). That is about 27 draw calls for thousands of far people. VAT is an M to L effort and the only part that needs a custom shader.

Budgets on screen at once (tuning guess): 8 at LOD0, 40 at LOD1, the rest at LOD2 and 3. About 0.9M triangles at the high end on desktop; use half on mobile. `hiPose` already picks the swap radius to keep about 12 detailed people on screen; keep that rule and add the new tiers behind it.

Animation LOD: LOD0 at 60 Hz, LOD1 at 30 Hz with staggered frames, LOD2 time only on the GPU, anything off-screen frozen.

## 10. Outline and toon look

- LOD0: inverted-hull outline, one extra draw call, width in view space from a vertex-colour thickness channel (thin at face, thicker at hem and silhouette). Colour is a darkened version of the material colour, not black.
- LOD1 and beyond: no hull; a rim-light term in the toon shader reads as an edge at that size.
- Rejected: a screen-space edge pass. It would also outline the whole environment, which has its own look, and it costs the same every frame whatever the crowd is.
- Toon ramp stays at three steps. Keep the existing `dim` adjustment so people sit right in the game's bright daylight.

## 11. Named cast and the VRoid caveat

Heroes (about 25 named people: Selvari, Queen Ysmeine, Steward Halvard Oake, Herald Tovrin Ells, Chancellor Ondrel Hask, High Seer Aurelith Voss, Captain Rhosyn Ironstep, the scholars, the named workers) use the same body, rig and head kit plus a sculpt overlay target and fixed hair, colours and props. Same pipeline, different dials.

VRoid licence. The three bases are the VRoid Studio sample avatars. Their VRM metadata says allowed users Everyone, commercial use Allow, licence "Other", and points to pixiv's conditions page. That page was not reachable from the build sandbox and Forest has not confirmed it. Until it is confirmed:

- Treat everything on a VRoid base as unreleasable. Do not ship a public or paid build with it.
- Selvari already has an Anny version (the spike). Make it the default and retire the VRoid Selvari at the same step the new head kit ships.
- The Queen is the last VRoid character. Build her on the Anny body and the head kit with a hero overlay (H10 silver flowing hair, ice-pale skin, sun-ring A09, collar A08). That is part of the court outfit work in step 8 below.
- Open question for Forest: whether pixiv's terms allow the samples at all. If yes, nothing changes for the plan, and we still keep the Anny path for children, elders and variety.

Anny licence check (already recorded): code Apache 2.0, body data CC0, do not use the `smplx` or `smpl` topologies or `anny[smpl]`. Credit line is in `CREDITS-anny.md` and is still to be added to Notion.

## 12. Migration from the VRoid builder

Goal: the game never breaks mid-step. Use a switch, `OortNPC.backend = 'vroid' | 'anny'`, and keep `hiPerson0` as a fallback.

1. Same adapter. `OortNPC.forAgent(a, {lod})` stays the only entry point, and it returns the same `C` object (`root, mesh, b, hold, stoop, blink, M.mi, stats, dispose`). `hiPose` runs unchanged until step 3.
2. Save compatibility. Saves keep `a.npcSeed`. Genome v2 reads old seeds and fills the new fields from the seed, so people keep their names, classes and rough looks. Faces will differ from the VRoid ones; this is a one-time change, and acceptable because the game is pre-release.
3. Per-class rollout, not all at once: children first (largest quality gain), then Station 1 and 2 workers, then Station 3 and 4, then court. Each step is a switch per class.
4. `hiPose` moves to the mixer-based layered driver at step 3 of section 13. Old walk formula stays as the locomotion base.
5. Retire VRoid when every class has moved: delete the three bases from `pack.json` (saves about 2 MB), drop the old `chars.js` loft and body code that is unused.
6. Keep the NPC atlas and `atlas.py`. They are reused and extended with new face overlays.

Game-code touch points (for the Fable thread, when the time comes): `build.py` injects the new body and head binaries and `oort-anny-npc.js`; `chars.js` `hiPerson` already calls `OortNPC.forAgent`; the work sites (`worksite.js`) gain an anchor with a clip id; the dialogue engine gains an emotion tag per node and a hook to read the current line for the mouth driver.

## 13. Ranked build order and effort

Effort: S about a session, M two to three, L four or more. A, B, C mark what can run in parallel.

| Rank | Step | Effort | Depends on | Gain |
| --- | --- | --- | --- | --- |
| 1 | Spike 2: child, youth and elder Anny bodies on the rig, walk cycle through the bone map, test the 8-morph limit and the collapse topologies | S | Selvari spike | Removes the big unknowns |
| 2 | Body library, cut-away masks, bake script, `bodies.bin`, LOD1 body | M | 1 | Children and elders with real shapes |
| 3 (A) | Layered animation driver (mixer), clip DSL, viewer clip picker, foot IK | M | 1 | Everything else plugs into it |
| 4 (A) | Work loops for Station 1 and 2 (quarrier, mason, hodman, sawyer, porter, baker, miller), then sit, talk, emotes | L | 3 | Visible life in the town |
| 5 | Head kit v1: adult head, child and elder morphs, atlas faces, the 24 morphs, text-driven mouth | L | 1 | The quality lever and the long pole |
| 6 | Outfit shells and lofts per class, Station dials, wear overlay | M | 2 | The nine classes look like themselves |
| 7 | Hair clusters and cloth bones with the solvers, wind from flow step | M | 5, 6 | The anime motion feel |
| 8 | Hero layer: Queen, Steward, Herald, Chancellor, High Seer, Captain, scholars; retire VRoid Selvari and the Queen | M | 5, 6 | Clears the VRoid caveat |
| 9 | Outline hull, toon polish, dim tuning | S | 6 | Look match with the art board |
| 10 | LOD2 and LOD3 crowd: vertex animation texture, instanced buckets | M to L | 2, 3 | A city full of people on screen |
| 11 | Station 3 to 5 loops (scholar, seer, warden, court, merchant) and child and elder sets | L | 3 | Rest of the cast |
| 12 | Stylised hands v2, Stage B morph blend library, custom outside heads if wanted | M | 5 | Polish and variety |

Suggested first slice for the code thread: steps 1 to 4 and 6 for children and Station 1 workers, with the VRoid builder as the fallback for everyone else.

## 14. Risks

- Head kit quality. A procedural head can look generic. Mitigation: hand-sculpt corrections, one pass per age, and test against the Figma style board early.
- Morph limit and cost in r128. Mitigation: spike test, CPU blend as the fallback.
- Vertex animation textures need a custom shader and a second toon path. Mitigation: ship LOD2 as plain skinned low-poly first, add VAT when the count demands it.
- Skin weights near shells. Shell garments reuse body weights, so shoulders and hips may pinch on elder and broad bodies. Mitigation: fit-check on the extremes per class.
- Mobile is untested. The NPC builder was only tested in headless SwiftShader. Profile LOD0 and LOD1 on a real phone before locking the budgets.
- The 70-clip set is a lot of authoring. Mitigation: pose DSL, shared keyframes, and a viewer that tests every clip on three bodies.

## 15. Open questions for Forest

1. Confirm the pixiv terms for the VRoid sample avatars. Everything in section 11 turns on this.
2. Vocals or instrumental? It sets how the mouth is driven long term (text-driven now, audio later).
3. Add a Youth age bucket (12 to 17)? Recommended yes.
4. Replace the 3,000-triangle line in the Appearance Specs with the LOD table in section 9? Recommended yes.
5. What is "3D2"? If outside artists will make models, the head contract in section 2.3 is the hand-off format.
6. Mobile as a target, and which phone? It sets the LOD budgets.
7. Rust and Terracotta colours (already open in the Appearance Specs).

## 16. Links

- Anny viewer (spike): https://claude.ai/artifact/8vTevqcxhH1uxXpBy3YFXo
- Anny evaluation (Notion): https://app.notion.com/p/424cdca3772a817abe3ae7b26636670d
- Appearance Specs: https://app.notion.com/p/424cdca3772a81058411f7262ea14420
- Simulation Core Spec: https://app.notion.com/p/424cdca3772a81f69fa9f7cf9e60e590
- Writers' Style Guide: https://app.notion.com/p/424cdca3772a81d7beddc4e29b9297a2
- Files: /mnt/project-files/oort-characters/anny/ and /mnt/project-files/oort-characters/npc/
