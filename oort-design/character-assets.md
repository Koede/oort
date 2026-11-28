# Design: Reusable Character Assets (parts, kits, rigs, budgets)

Version 0.2 draft (first slice set to all ages, all classes), 26 Nov 2026 (planning thread with Forest). Design only. No edits to build.py or src/. Builds on, and does not replace, `characters-and-animation-plan.md` (Anny pipeline, genome v2) and `oort-characters/npc/NPC-BUILDER.md` (VRoid-based seeded builder). Numbers are tuning guesses unless marked measured.

## 0. Status of decisions (Forest answers pending on cards)

| Question | Recommended (used below) | Status |
| --- | --- | --- |
| Art style | **Decided (Forest, 27 Nov): low poly chunky, for now** | decided |
| Body base | **Revised by Forest 20:31: remake the body mesh ourselves** (original, one skeleton, all ages; pack and CC0 bodies become reference only). Method decided: sculpt by headless Blender script (clean edge loops, rigged GLB export). Earlier answer was one skeleton, two skin sets | revised |
| Mixing method | **Decided (Forest): layers close, baked far** (section 7 tiers) | decided |
| First slice | **Decided (Forest): all ages, all classes** | decided |

Where this doc depends on an answer it says so. Everything else is stable under any answer.

## 1. What exists today (measured from handoff, index.json)

| Asset | Tris | Joints | Clips | Use | Licence |
| --- | --- | --- | --- | --- | --- |
| char.body.male / female (Paintpoly, bare) | 4.9k / 5.3k | 73 | idle walk run carry haul hammer mine fish (procedural, 24 fps) | base for outfits | none, personal use, PRIVATE only |
| char.hero.male / female (armoured knight) | 10k each | 73 / 74 | same 8 | armour sets, wardens fallback | same |
| char.guard.female (Hoplite Chan) | 1.4k | 63 | 14 own clips (march, spear, sword, bow) | Captain Maren Stonewake and guards | same |
| char.selvari (VRM) | 14k | 139 | same 8 + 15 face morphs | Selvari, fixed look: pink hair, black dress | VRM redistribution terms, private |
| OortNPC (VRoid bases + atlas) | 22 to 35k LOD0 | VRM rig | hiPose driver | procedural townsfolk, shareable status unconfirmed | VRoid sample licence unconfirmed |
| Anny body (CC0 data) | 10k decimated, 3.8k shown | 53 | none yet | spike only | CC0 |
| CC0 props (Kenney-style crates, barrels, furniture) | small | none | none | carried loads, held props | CC0 |

Live game v27: nearest 14 townsfolk wear pack characters (clip follows routine), wardens are Hoplite Chan, others procedural. Far people are one instanced mesh of class-coloured figures.

Gap in one line: the pack gives two bodies and two armour looks, so townsfolk would be clones. There is no child, elder, hair, hat, apron, smock or robe kit, and no shareable (CC0) person at all.

## 2. The kit: parts by slot

Every person is a body plus up to eight slots. A slot holds one part id. Part ids are stable strings (`hair.short.02`, `top.smock.linen`).

| Slot | Parts to make (first target count) | Notes |
| --- | --- | --- |
| body | male, female, child, elder (x2 builds each: slim, broad) = 8 | share one skeleton; child and elder are separate meshes if the base has no age morph |
| head | 6 male, 6 female, 4 child, 4 elder faces | head carries eye, brow, mouth atlas; swap by id |
| hair | 12 styles (cap + ribbons), 3 beards | tint by palette, grey for elders |
| top | smock, tunic, work shirt, apron over, robe (diviner), baker's whites, guard surcoat, sash = 8 | layers, not bodies; each hides the body triangles it covers |
| bottom | trousers, skirt, long skirt, breeches = 4 | |
| feet | boots, wraps, sandals, bare = 4 | |
| headwear | cap, hood, kerchief, straw hat, hardhat cap, guard helm, diviner circlet = 7 | |
| armour | male guard set, female guard set (Hoplite Chan look), plate for knights/captain = 3 | pauldron, cuirass, greaves as separate layers so partial sets work |
| accessory | satchel, tool belt, lantern, lute, scroll case, spectacles, staff = 7 | attach to bones |
| carried | the carry kinds in `modules/carry.js`: beam, log, brick hod, stone, sack, bread tray, fish creel, ore, bar, tool | instanced props, not part of the person mesh |

Palette: every part uses a shared 1-colour-per-region vertex mask (R skin, G hair, B cloth, A trim) plus the Game Bible palette (ivory, indigo, brass, cyan, rust, terracotta) so seeded tints stay in style.

## 3. Reuse of Forest's existing models

- Paintpoly body m/f: base bodies and the pattern for skin masks. Their `hero` armoured twins can be split into armour layers (cuirass, pauldrons, helm) once vertex groups are separated. Private only.
- Hoplite Chan: fixed named guard; also the source for female guard armour layer. Her 63-joint rig is different from the 73-joint Paintpoly rig, so her clips do not drive the others without a retarget map (see section 5).
- Selvari: fixed, never part of the random pool.
- prop.armor_rack, prop.swords, prop.weapons.rpg, prop.merchant.set, decor.props, mining kit: held props and accessories (spears, swords, pick, lantern, scroll, lute).
- CC0 props (crate, sack, bucket, wheelbarrow, ladder, barrel): carried loads.
- OortNPC garb code (loft garments, atlas overlays): reuse the outfit and face art ideas; its VRoid bodies are the part to retire.

Not reusable: Unreal .uasset packs (Bergs, Topa, Grian, Ravi), village.slavic buildings (not people).

## 4. Missing pieces and CC0 candidates

All must be re-verified on the pack page before download; licences listed are what the author states, not legal advice.

| Need | Candidate | Stated licence | Fit |
| --- | --- | --- | --- |
| Shareable base bodies, shared rig and ~120 animations | Quaternius Universal Base Characters + Universal Animation Library (standard free tiers) | CC0 (verify; paid Pro tiers differ) | strong: one rig, many clips including carry/work |
| Low-poly modular fantasy outfits and hair | Quaternius modular character packs (Ultimate Modular Men / Women) | CC0 | good for kit parts |
| Stylised adventurers (knight, rogue, mage, barbarian) | KayKit Adventurers and KayKit character animations | CC0 | armour and hats ideas; own rig |
| Human body data, child and elder shapes | Anny (already proven here) | CC0 data | best age range, realistic look, needs our heads |
| Human generator | MakeHuman | output CC0 | alternative to Anny |
| Props, tools, furniture | Kenney asset packs | CC0 | already used |
| Extra clips | Mixamo | Adobe terms, not CC0; do not ship in the public build | private only |

Recommendation: shortlist Quaternius Universal Base Characters + Universal Animation Library as the shareable base, because its rig comes with the very clips we need. Spike it before committing (see section 9).

## 5. Seeded mix-and-match system

Spec for `OortCrowd.assemble(genome)` (a module, not in build.py yet).

1. Genome: `{seed, age, sex, build, station, trade, tint}`. Same seed gives the same person, saved with the agent (as `npcSeed` already is).
2. Picker: trade and station choose allowed parts (a baker gets whites and kerchief, a quarrier gets smock, apron, cap, boots). Seeded stream `looks` picks within the allowed list. No two of the 12 nearest people share body, hair and outfit palette on two of three (existing rule).
3. Wear: station dials cloth quality; wear and patches come from the seed.
4. Named cast override the picker with a fixed part list stored in `characters.fixed.json`:
   - Selvari: char.selvari, pink hair, black dress, every distance.
   - Captain Maren Stonewake (Hoplite Chan): char.guard.female with her own clips.
   - Hesper Lowe, Madam Ysolde Marrow, Nasir: fixed part lists (looks to be set by Forest; see questions).
5. Shareable fallback: if a part id has no mesh in the current build, the picker falls back to the same slot's procedural part, so the same genome works in both builds.

## 6. Rig and animation sharing

- One skeleton contract: named bones (hips, spine x3, neck, head, shoulder/arm/forearm/hand L and R, thigh/shin/foot/toe L and R, optional fingers) plus an `attach` table (hand_r, hand_l, back, hip_l, hip_r, head_top) for props.
- All clips stored as local rotation deltas from rest pose, played through a name map per rig (paintpoly73, hoplite63, anny53, quaternius). A clip set is authored once and retargeted by the map.
- Required clips for all bodies: idle, walk, run, carry, haul, hammer, mine, fish; add chop, sit, sleep, bake, farm (reap), talk gestures, wave, point, and child/elder cadence modifiers (child 1.25x cadence, elder 0.8x stride).
- Clips are shared by id, not copied per outfit. Parts are skinned to the same bones, so outfits need no clip of their own. Cloth and hair secondary motion is bone chains driven by a small analytic sway, no physics.
- Hoplite Chan's 14 clips (march, spear, sword, bow) stay hers; guards using other bodies get only walk/run/idle/carry from the shared set until combat clips are retargeted.

## 7. Budget (tuning guesses, check in game)

| Tier | Distance | Method | Tris per person | Draw calls | On screen |
| --- | --- | --- | --- | --- | --- |
| A | to 12 m | body + head + hair + top + bottom + feet + hat as layers | 8 to 14k | 4 to 6 | 8 |
| B | 12 to 40 m | merged into one skinned mesh at spawn, no morphs | 3 to 5k | 1 | 40 |
| C | 40 to 120 m | instanced, vertex animation texture, vertex colour mask | 0.6 to 1.2k | one per body bucket (about 12 in total) | rest |
| D | 120 m + | flat card or point | under 20 | instanced | rest |

Crowd target: 400 people alive, 8 + 40 detailed, total person triangles under about 0.5M on desktop and half on mobile; person draw calls under 90 at A and B combined plus 12 for C. The game's overall budget is 400 draw calls (QA); people must stay under a quarter of it. Carried loads: instanced, within 34 m only (carry.js design).

## 8. Open questions for Forest (asked on cards or still to ask)

1. Body base and mixing method (cards posted).
2. First slice scope (card posted).
3. Looks for Hesper Lowe, Madam Ysolde Marrow, Nasir (age, build, outfit) so they can be fixed parts.
4. Children and elders: from pack models scaled, from Anny, or from a CC0 pack?
5. Guard armour: male guard set modelled to match Hoplite Chan; ok to author from the Paintpoly hero split?
6. Vocals/face morphs on townsfolk: faces static with blink only, or lip-sync-ish talk?

## 9. Task breakdown (who does what)

| # | Task | Owner model | Depends on | Size |
| --- | --- | --- | --- | --- |
| 1 | Spike: load Quaternius base + animation library, check licence, test shared clips on one skeleton | Sonnet | body decision | S |
| 2 | Skeleton contract + bone name maps (paintpoly73, hoplite63, anny53, quaternius) + clip retarget tool | Opus (hard rigging) | 1 | M |
| 3 | Split Paintpoly body and hero into layer parts (skin mask, cuirass, pauldron, helm); export part GLBs | Sonnet | 2 | M |
| 4 | Part catalogue `parts.json` (ids, slot, tags, tints, tri counts, licence, shareable flag) | Haiku | 3 | S |
| 5 | Hair, hats, aprons, smocks, trousers, boots: first slice set (tables in section 2) | Sonnet x3 in parallel, one slot group each | 2 | L |
| 6 | Accessories and held props from existing pack and CC0 props, attach-table placement | Haiku | 2 | S |
| 7 | `OortCrowd.assemble` module (picker, genome, fallback, named cast file) | Sonnet | 4 | M |
| 8 | Tier B merge at spawn and tier C VAT instancing | Opus or Fable | 7 | L |
| 9 | Carry visuals wired to hold slots (coordinate with carry.js owner) | Sonnet | 6 | S |
| 10 | Child and elder bodies (now in the first slice, so start with task 1; moves up beside task 3) | Opus for body source and rig, Sonnet for parts | 1 | L |
| 11 | Guard armour sets, male and female | Sonnet | 3 | M |
| 12 | QA: crowd screenshot test, draw-call count, licence check that no private part is in the public build | Sonnet | 7 | S |
| 13 | Hand off to main build thread (ADOPT note; only that thread edits build.py/src and publishes) | this thread | 7 | S |

Rules: private-pack parts live only in the private pack folder and the private build; the public build gets the CC0 or procedural set; every part in `parts.json` has a `shareable` flag the build script checks.

## 10. Decisions log (Forest, 26 Nov)

- Nasir Anvilbridge: broad man in his 50s, soot-grey coat, goggles pushed up, thick beard, thinning hair (bald top).
- Hesper Lowe build: small and wiry, slightly stooped, quick hands.
- Hesper Lowe outfit: long cardigan over a work dress, brass gauge key on a cord, spectacles.
- Madam Ysolde Marrow: tall, composed, in her 40s, dark ivory and indigo court gown with brass trim, tidy braid.
- Body mesh: adult height about 7.5 heads.
- Body mesh: about 3,000 triangles per body (no clothes or head).
- Body mesh: five fingers, preset grip poses, no per-finger animation.
- Body shapes: baked library first (age, build, sex), morph sliders later.
- Head: separate swappable part from the same Blender script, one topology with face and age targets.
- Children: two bodies, small child and teen.
- Hair: solid sculpted shapes for townsfolk, ribbon strips for named cast.

## 11. Body test v2 notes (from the body-mesh thread, 26 Nov)
- Test sheet and GLBs: oort-characters/body-test/v2/ (README.md, style-compare-v2.png). Adult woman at 6.5 heads in three styles, rigged to the skeleton contract (38 deform bones + 11 sockets = 49 joints). Triangles body+hands / head: anime 6.3k/2.9k, chunky 2.0k/0.8k, painterly 6.4k/2.5k. Original sculpt, no pack mesh copied.
- Eye bones sit at the modelled eye line (about z 1.50 to 1.51 for adult_f, not 1.542).
- The head mesh owns the neck from z 1.315 up and overlaps the body neck.
- Note: this overrides the earlier 7.5-head decision for the test body (v2 uses 6.5 heads); confirm with Forest.
- Body style test skipped by Forest (27 Nov): no art style picked yet; v2 test files kept for reference only. Style card withdrawn.
- Clothes: shells copied from the body for tight garments (shirts, trousers, boots); sculpted pieces for loose ones (robes, aprons, cloaks).
- Blender runs: cloud first (pip install bpy works, Blender 5.3 headless, tested), your computer as backup.

## 12. Reconciliation with skeleton-contract.md (27 Nov)
- Skeleton, buckets and sockets: follow oort-design/skeleton-contract.md (38 deform bones + 11 sockets, A40 bind, child/youth/adult/elder buckets). It supersedes the rig notes in section 6 here.
- Height: the contract thread records Forest's decision as anime-leaning, adult 6.5 heads. This overrides the 7.5-head answer logged in section 10, which was given before the style test; use 6.5.
- Art style: **DECIDED by Forest 27 Nov: low poly (chunky), "for now"**. This replaces the anime-leaning note in the contract. Style test v2 chunky (body 2.0k, hands 0.8k head 0.8k tris) is the reference; body budget stays about 3,000 tris. With low poly, hair is solid shapes, clothes are flat-shaded shells, and faces use simple texture decals. Revisit later if Forest wants smoother.
- Child buckets: Forest chose two child sizes (small child, teen); the contract has child plus a blended youth. Check that youth maps to "teen".

## 13. Status (27 Nov)
Forest said to skip the body building. No build threads are running. This plan and its decisions log are the finished deliverable; restart from section 9 when body work resumes.
