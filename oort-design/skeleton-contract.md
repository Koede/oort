# Oort Skeleton Contract v1.0

26 Nov 2026. Design only, no edits to build.py or src/. Companion data: `oort-design/skeleton/skeleton-contract.json` (machine-readable bones, sockets, buckets; regenerate with `skeleton/gen.py`). Proof rig: `skeleton/test_rig.py` builds this skeleton in headless Blender and exports a skinned GLB (tested for adult_m, child, elder_f: 49 joints each, names intact).

Parent docs: `character-assets.md` (kit, slots, tiers), `characters-and-animation-plan.md` (clip DSL, LODs). Where this file disagrees with those, this file wins for bones, sockets, clips and part fitting.

Both answers decided by Forest on 26 Nov:
- Proportions: **decided**: anime-leaning, adult 6.5 heads tall.
- Ages: **decided by Forest 26 Nov**: child, adult, elder sculpted; youth is a blend (child to adult at 0.65).

## 1. Ground rules

| Rule | Value |
| --- | --- |
| Units | metres |
| Axes in GLB | +Y up, character faces +Z, character's left is +X (matches three.js and `carry.js`) |
| Blender side | Blender is Z-up, faces -Y; the glTF exporter converts. Author in Blender's own axes, never rotate the root to fake it |
| Bind pose | **A40**: the T layout in the JSON, with both upper arms rotated 40 degrees down, palms down, fingers straight, legs straight, feet 0.18 m apart, toes forward |
| Bone axes | local +Y runs head to tail; roll so local +X is the hinge axis; a positive X rotation flexes the elbow, knee and fingers |
| Names | match the game's existing VRM-style names (`C_Hips`, `L_UpperArm`, `R_Hand` ...), so `chars.js` `C.b`, `hiPose` and `carry.js` `fitOf` keep working with no rename |
| Max influences | 4 per vertex, weights normalised, no weights on `root` or any `S_` socket |
| Joint budget | 38 deform bones + 11 sockets = 49. Parts may add up to 24 extra chain bones (`X_` prefix). Hard cap 80 per skinned mesh |
| Frame rate | clips at 24 fps (same as the pack clips today) |

## 2. Bones (38 deform)

Every `L_` bone has an `R_` mirror at x negated. Heights are adult_m, T layout, from the JSON.

| Bone | Parent | Head position (x, y, z) | Notes |
| --- | --- | --- | --- |
| root | none | 0, 0, 0 | on the ground between the feet; carries root motion; never weighted |
| C_Hips | root | 0, 0.95, 0 | pelvis; whole-body pivot |
| C_Spine | C_Hips | 0, 1.04, 0 | lower back / belly |
| C_Chest | C_Spine | 0, 1.16, 0 | ribs |
| C_UpperChest | C_Chest | 0, 1.28, 0 | upper ribs; clavicles hang off it |
| C_Neck | C_UpperChest | 0, 1.43, -0.01 | the head kit owns the neck from here up |
| C_Head | C_Neck | 0, 1.52, 0 | skull base pivot; top of head at 1.70 |
| C_Jaw | C_Head | 0, 1.555, 0.02 | optional at tier A, never animated below tier A |
| L_Eye | C_Head | 0.032, 1.60, 0.075 | look-at only |
| L_Shoulder | C_UpperChest | 0.025, 1.39, 0 | clavicle; shrug and reach |
| L_UpperArm | L_Shoulder | 0.165, 1.39, -0.01 | length 0.27 |
| L_LowerArm | L_UpperArm | 0.435, 1.39, -0.01 | length 0.235; forearm twist is done by skin weights split 50/50 with the hand, no twist bone |
| L_Hand | L_LowerArm | 0.67, 1.39, -0.01 | wrist |
| L_Thumb1, L_Thumb2 | L_Hand, L_Thumb1 | 0.695, 1.38, 0.015 | two-segment thumb |
| L_Index1, L_Index2 | L_Hand, L_Index1 | 0.76, 1.39, 0.012 | index alone, for pointing and pinch |
| L_Fingers1, L_Fingers2 | L_Hand, L_Fingers1 | 0.76, 1.39, -0.025 | middle, ring and little finger as one group (mitten). Mesh may model them separately, all weighted to this group |
| L_UpperLeg | C_Hips | 0.09, 0.91, 0 | length 0.42 |
| L_LowerLeg | L_UpperLeg | 0.09, 0.49, 0.005 | length 0.415 |
| L_Foot | L_LowerLeg | 0.09, 0.075, -0.01 | ankle |
| L_ToeBase | L_Foot | 0.09, 0.02, 0.12 | ball of the foot; toes end at z 0.19 |

Fingers use five grip poses only (open, relaxed, tool, pinch, flat), stored as clips `grip_*` (section 5). No per-finger animation. At tier B the finger bones stay but are frozen in the grip pose; at tier C the VAT bakes them.

Mapping to other rigs (for retargeting old clips, not for new parts): the VRM names drop the `J_Bip_` prefix; Paintpoly 73 and Anny 53 need name tables, which the clip tool owns. Hoplite Chan stays on her own rig.

## 3. Age and body buckets

All bodies share one mesh topology and one bone list. Each bucket is baked as its own GLB with its own bind pose (the joints move; names, hierarchy and axes do not). The multipliers scale each joint's offset from its parent joint.

| Bucket | Height | Heads tall | legs | torso | arms | head | shoulder width | hip width | Stance layer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| adult_m | 1.70 | 6.5 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | none |
| adult_f | 1.64 | 6.4 | 0.97 | 0.95 | 0.95 | 0.97 | 0.90 | 1.08 | none |
| youth | 1.55 | 6.0 | lerp(child, adult, 0.65) | | | | | | none |
| child | 1.27 | 5.2 | 0.70 | 0.75 | 0.70 | 0.92 | 0.74 | 0.80 | none |
| elder_m | 1.67 | 6.4 | 0.98 | 0.97 | 1.00 | 1.00 | 0.96 | 1.02 | stance_elder |
| elder_f | 1.61 | 6.3 | 0.95 | 0.92 | 0.95 | 0.97 | 0.87 | 1.08 | stance_elder |

Builds (slim, broad) are mesh shape only: joints move at most 5 percent sideways, so they need no bucket of their own. Seeded height jitter is a uniform scale of the whole figure, 0.96 to 1.04, applied to the object, never to bones.

The elder stoop is not in the bind pose (so clothes fit the same way). It is an additive layer `stance_elder`: C_Spine +6 deg, C_Chest +4 deg, C_Neck +10 deg forward, C_Head -8 deg back up, both knees +5 deg, both shoulders 2 deg forward. Child and elder cadence modifiers from the asset plan stay: child 1.25x step rate, elder 0.8x stride.

Sockets scale with their parent group (head sockets by `head`, hand sockets by `arms`, hip sockets by `hipW` sideways and `legs` up).

## 4. Sockets (11, non-deforming)

Sockets are bones with deform off, exported (`export_def_bones=False` in Blender's glTF exporter). Socket frame: origin sits on the body surface (or at the fist's grip centre); +Y points along the item (up or out); +Z points the way the character faces when the limb is at rest.

| Socket | Parent | adult_m position | What goes there |
| --- | --- | --- | --- |
| S_Hand_R | R_Hand | -0.72, 1.37, 0 | main tool hand: hammer, pick, rod, spear. Item origin at its grip, shaft along +Y |
| S_Hand_L | L_Hand | 0.72, 1.37, 0 | off hand: lantern, bucket, scroll, shield |
| S_Shoulder_R | R_Shoulder | -0.17, 1.47, -0.01 | top of the shoulder surface: beam, sack, hod |
| S_Shoulder_L | L_Shoulder | 0.17, 1.47, -0.01 | same, left (the single-load shoulder in `carry.js`) |
| S_Back | C_UpperChest | 0, 1.30, -0.13 | packs, fish creel, quiver, slung tool |
| S_Head | C_Head | 0, 1.70, 0 | crown of the scalp: hats, helmets, circlets |
| S_Face | C_Head | 0, 1.60, 0.10 | bridge of the nose: spectacles, masks, veils |
| S_Hip_L | C_Hips | 0.15, 0.93, 0 | belt left: pouch, scroll case, knife |
| S_Hip_R | C_Hips | -0.15, 0.93, 0 | belt right: hammer loop, keys |
| S_Belt_Back | C_Hips | 0, 0.95, -0.12 | small of the back: tool roll |
| S_Chest | C_UpperChest | 0, 1.30, 0.12 | sternum: brooch, badge, diviner pendant |

`carry.js` today reads `R_UpperArm`, `L_UpperArm`, `R_Hand` and `L_Hand` from `a.hi.b`. Those names still exist. When the main build thread adopts this rig, `fitOf` should read `S_Shoulder_*` and `S_Hand_*` instead (one-line change, main build thread only).

## 5. Clips

Naming: `<verb>` or `<verb>_<variant>`, lower snake case. One clip file per clip, shared by every bucket (clips are local rotation deltas from the A40 bind; root motion is scaled by the bucket's hip height). The eight required names stay exactly as the pack clips are named today, so `pack.js` keeps working.

| Clip | Layer | Loop | Notes and events |
| --- | --- | --- | --- |
| idle | base | yes | weight shift, breathing; 4 s |
| walk | base | yes | 1.0 m per cycle at adult_m; events `foot_l`, `foot_r` (footpath wear and sound) |
| run | base | yes | 1.8 m per cycle; foot events |
| carry | upper | yes | alias of `carry_shoulder_l` (one load on the left shoulder, left hand up on it) |
| carry_shoulder_both | upper | yes | two beams or two sacks |
| carry_hands | upper | yes | stone, ore, bars, bread tray held in front at waist |
| haul | upper | yes | pushing a handcart, hands low and forward on the handles (`carry.js` style `push`) |
| hammer | full | yes | right-hand hammer at a bench or wall; event `impact` at 60 percent; grip_tool on R |
| mine | full | yes | two-handed pick overhead; event `impact`; grip_tool both hands |
| fish | full | yes | rod in S_Hand_R, idle wait loop; sub-clips `fish_cast` and `fish_reel` (one-shot) |
| stance_elder | additive | pose | section 3 |
| grip_open, grip_relaxed, grip_tool, grip_pinch, grip_flat | hand mask | pose | finger bones only; each clip declares its grip per hand |

Layers: `base` = all bones, `upper` = C_Spine and everything above it (masked, plays over walk/idle), `full` = replaces base while working, `additive` = added on top of whatever plays, `hand mask` = finger bones only. Crossfade 0.2 s.

Each clip has a sidecar entry in `clips.json`: `{id, layer, loop, fps:24, frames, events:[{name, frame}], grip:{L, R}, props:{S_Hand_R:"tool.hammer"}}`. Later clips (chop, sit, sleep, bake, reap, talk, wave, point) follow the same rules.

## 6. Rules for every part

A part is anything worn or held: body, head, hair, top, bottom, feet, headwear, armour, accessory, held item. These rules are what make one part fit every body and every age.

### 6.1 Authoring

1. Author every skinned part on the **template body**: `body_template.blend`, bucket adult_m, A40 bind, neutral build. Never author on a child or elder.
2. The build script refits each part to every allowed bucket (6.3). The part author never makes the child or elder version by hand, except a `@child` override file when the refit looks wrong.
3. Units metres, Blender scene unit scale 1, object transforms applied (location 0, rotation 0, scale 1). Skinned parts keep their origin at the world origin.
4. One material per part. Colour comes from the region mask in vertex colour (R skin, G hair, B cloth, A trim) times the seeded palette, as in `character-assets.md`. Textures go in the shared part atlas, never their own file.
5. Name: `<slot>.<style>.<nn>`, for example `top.smock.01`, `hair.braid.03`, `head.hat.straw.01`. Source file `parts/<slot>/<id>.blend`, exports `parts/<slot>/<id>@<bucket>.glb`.

### 6.2 Skinning

6. Weight only to contract bones (section 2) plus the part's own chain bones. Chain bones are named `X_<partShortName>_<chain>_<n>`, for example `X_smock_hem_F_1`, parented to a contract bone, at most 24 per part and 4 per chain.
7. Tight cloth (shirts, trousers, boots, gloves) copies weights from the template body with a data-transfer step (nearest face interpolated), then smooths once. The author does not paint weights by hand.
8. Loose cloth below the hips (skirts, robes, aprons, coat tails) blends from legs to hips by height: full leg weight at the knee line, 50/50 at mid-thigh, full `C_Hips` at the waistband. Hems longer than the knee need a hem chain (`X_` bones) so they don't stretch on stairs.
9. Rigid parts (hats, helmets, held items, buckles, spectacles) are not skinned. They attach to a socket by name and store their offset from the socket.

### 6.3 Fitting to any body and age

10. Bodies share one topology. The child, youth and elder bodies are the template with different vertex positions, so the build script can bind a part to the template with Blender's Surface Deform and read it back on any bucket body. Then it re-runs the weight transfer from that bucket's body. Result: `part@bucket.glb` with that bucket's bind pose.
11. Each part declares `ages` (`child`, `youth`, `adult`, `elder`) and `sexes` (`m`, `f`, `any`). The script refits only to those. Children get no hod, harness, armour, tool roll or crown.
12. Rigid parts scale per bucket by the socket's group multiplier (hats by `head`, belt items by `hipW`). Held tools do not scale, except items flagged `childSize` (children use their own small bucket, fishing rod, basket).
13. Hair and headwear: hair declares `hatMode` per style, one of `keep` (hat sits on top), `flatten` (the script makes a `@hat` copy squashed under the S_Head offset) or `hide` (hair is hidden under helmets and hoods). Headwear declares `hairCover`: `none`, `crown` or `full`.

### 6.4 Layering and hiding

14. Layer order, with minimum clearance outward from the layer below at rest: 0 skin, 1 tight cloth (2 mm), 2 shirt and dress (5 mm), 3 outer: apron, robe, smock, surcoat (10 mm), 4 armour (15 mm), 5 cloak and cape (20 mm). Each part declares its `layer`.
15. The body is split into zones, exported as contiguous triangle ranges in this order: `z_head_neck, z_torso_upper, z_torso_lower, z_upperarm, z_forearm, z_hand, z_thigh, z_shin, z_foot`. Each part declares `hides: [zones]`; the runtime builds one index buffer from the visible zones (one draw call, no hidden skin poking through).
16. Validation must pass in eight test poses (frame 0 and 50 percent of idle, walk, mine, carry): no vertex of a layer N part inside layer N-1 by more than 3 mm, and nothing through the skin at zones the part does not hide.

### 6.5 Budgets and catalogue

17. Tier A triangles per part (adult; child about 80 percent): body 3.5k shown, head 3.5k, hair 1.5k, top 1.5k, bottom 1k, feet 400, headwear 600, armour piece 800, accessory 300, held item 400. Tiers B and C are produced by the merge and VAT steps, not authored.
18. Every part gets a `parts.json` entry: `{id, slot, layer, ages, sexes, hides, hatMode or hairCover, socket (rigid only), tris, chains, licence, shareable}`. `shareable:false` parts never enter the public build (the build script checks the flag).

## 7. The body build script (headless Blender)

What a Sonnet thread should build, in order. Blender runs headless in the cloud container with `pip install bpy==5.3.0` (tested today on Python 3.13; Draco compression is missing in that wheel, so export uncompressed). Forest's computer is not needed for the scripted steps.

1. `make_rig.py`: read `skeleton-contract.json`, build the armature for a bucket in A40 bind with sockets, as `test_rig.py` does (extend it to scale socket offsets and set bone roll per section 1).
2. `make_body.py`: sculpt the template body by script (edge-loop rings measured from the joints: torso, limbs, hands as mittens with thumb and index, feet), anime-leaning proportions, about 3.5k triangles shown. Write the bucket bodies as shape variants of the same topology. Order triangles by zone.
3. `skin_body.py`: auto weights from the armature, then fix rules: no `root` or socket weights, max 4 influences, forearm twist split.
4. `fit_part.py <part.blend>`: section 6.3 refit to every allowed bucket, weight transfer, clearance check, export `@bucket` GLBs and the `parts.json` entry.
5. `export.py`: GLB per bucket body, one skin, sockets present, no animations; then a quick check that reads the GLB back and compares joint names to the contract.
6. Clips are authored separately with the pose DSL from the animation plan, against the adult_m bind, and stored as JSON, not baked into body GLBs.

Steps that need Forest's computer: only looking at the result in Blender if he wants to sculpt by hand or judge a body closely, and any hand edits to a `.blend`. Everything else runs in the cloud. A viewer artifact can show each bucket with clips for his review.

## 8. Open items

- Head kit neck seam: the head owns `C_Neck` up; the body drops its neck triangles above the collar ring (unchanged from the animation plan).
- Hair chain physics and cloth chain sway: the analytic sway rule in the asset plan applies to `X_` bones; solver later.
- Retarget tables for Paintpoly 73 and Anny 53 if old clips are reused: belongs to the clip tool task.
