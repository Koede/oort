# Anny body model: evaluation for Kingdom of Oort

Date: 2026-11-26. Research only, nothing in the game was changed.

## Verdict

**Use Anny for bodies only, with our own anime heads. Overall effort L, but it splits into an S spike and an M body pipeline before the L head work.**

- Anny is a real fit for the biggest gap in the townsfolk builder: children and elders are currently scaled adults. Anny's age axis covers baby to child to young adult to old on one skeleton.
- The licensing is the cleanest we have seen. The code is Apache 2.0 and the body data is CC0. That removes the open pixiv/VRoid question for any body we build from it.
- Anny is a realistic body model. Its head and face will not read as Honkai Star Rail or Genshin on their own, so the head has to be ours (an anime head mesh on the Anny neck), and clothing is ours (our loft garments already work from joint landmarks).
- Skip it only if the VRoid licence is confirmed fine and we are happy with scaled-adult kids. Even then Anny is a cheap hedge.

"Porch" in the request is read as "Anny" (the NAVER LABS Europe parametric body model). Nothing else on the web fits the context.

## What Anny is

- Anny, "a human model for every body": a PyTorch body mesh model from NAVER LABS Europe that covers infants to elders on one shared topology and parameter space. Paper: "Human Mesh Modeling for Anny Body", ECCV 2026 (arXiv 2511.03589). Repo: https://github.com/naver/anny . Package: https://pypi.org/project/anny/ . Blog: https://europe.naverlabs.com/blog/anny-a-free-to-use-3d-human-parametric-model-for-all-ages/ .
- It is built on the MakeHuman community assets (adapted from the MPFB2 Blender add-on), not on body scans. Latest release I checked: v0.6.2 (2026-10-26).
- It is a research tool (Python, PyTorch), not a game asset pack. There is no ready-made glTF or Three.js asset to download.

## Licence (the part Forest cares about)

Source: the repo README "License" section and `LICENSE`, read from raw.githubusercontent.com/naver/anny/main on 2026-11-26, and the same files inside the PyPI wheel anny 0.6.2.

Quoted from the README:

> The code of Anny, Copyright (c) 2025 NAVER Corp., is licensed under the Apache License, Version 2.0 (see LICENSE).

> **data/mpfb2**: *Anny* relies on MakeHuman assets adapted from MPFB2 that are licensed under the CC0 1.0 Universal License.

> **data/faceunits01**: Facial actions of *Anny* rely on Face Units asset pack by Mika Suominen, licensed under the CC0 1.0 Universal License.

> **data/soma**: *Anny* provide a "soma" topology adapted from SOMA-X which is licenced under the Apache 2.0 license.

> **smplx**: A "smplx" topology can be downloaded for non-commercial use only ...

What this means for a commercial browser game (my reading, not legal advice):

- **Body mesh, shape targets, rigs, face units, skin textures in `data/mpfb2` and `data/faceunits01` are CC0.** CC0 allows commercial use, modification and redistribution with no attribution. Shipping baked meshes and morph data derived from them inside a browser game is allowed.
- **Anny's code is Apache 2.0.** Commercial use and redistribution are allowed. If we ever redistribute the Python code itself we must keep the licence and NOTICE. We would not: only baked meshes ship to players.
- **Traps to avoid:** the `smplx` and `smpl` topologies and `pip install anny[smpl]` (non-free, non-commercial only). The README also warns "the free install may download non-commercial only assets when needed", so do the export in a clean environment and use only the default `anny` topology (or `anny-quads`, `legacy_default`, `soma`), then check that nothing from `noncommercial.zip` was fetched.
- **Not verified:** the NAVER blog and the arXiv paper were blocked from this sandbox, so I did not read any extra terms there. The MPFB2 Blender add-on (a separate route, see below) has its own code licence that I did not read; its assets are CC0, but its code licence should be checked if we use it.
- Because the outputs are our own meshes, the pixiv/VRoid terms question stays open only for the VRoid-based characters we already have. Anny would let us retire that dependency over time.

## Formats and export to Three.js

What is in the package (wheel 0.6.2, 47.7 MB, mostly cached blendshape data):

- **Base mesh** (`mpfb2/3dobjs/base.obj`): 19,158 vertices and 13,378 body faces (26,756 triangles) in the legacy layout. The default `anny` topology removes unattached vertices and triangulates. Helper groups for eyes, teeth, tongue, lashes, skirt, tights and hair are included and are separate groups, so we can drop what we do not want. A `notoes` variant has 12,272 vertices and 24,540 triangles.
- **Ready-made low-poly topologies** in `data/topology`: `notoes_collapse3pc` (734 triangles), `notoes_collapse5pc` (1,226) and `notoes_collapse10pc` (2,454). These look like decimated meshes of the same body and could serve as LOD2 (I have not confirmed how Anny itself uses them).
- **Rigs**: 163-bone full MakeHuman rig, the compact 104-bone `anny` rig (default), and MPFB2 standard rigs including `game_engine` (53 bones, Unreal-style names such as `pelvis`, `spine_01..03`, `upperarm_l`, `hand_l`, `thigh_l`, `calf_l`), `mixamo` and `cmu_mb`. Pose sets include a `game_engine_fk` T-pose. Skinning weights ship for each rig.
- **Shape parameters**: macro targets for gender, age (baby, child, young, old), muscle, weight, height and proportions, with race variants (african, asian, caucasian), plus roughly 450 local targets (face, nose, eyes, ears, hands, legs, torso, and so on) and 52 facial-action targets. Anny's compact basis is 136 rows by default.
- **Export**: there is **no built-in glTF exporter**. The code only writes a temporary `.glb` inside the interactive demo. The reliable path is: evaluate Anny in Python for chosen parameter sets, write skinned glTF (trimesh or a small writer) with `JOINTS_0`, `WEIGHTS_0` and morph targets, or use the CC0 MPFB2 Blender add-on to produce the same body and export glTF with shape keys. I did **not** run the model or export a glb here (research only, and PyTorch is heavy for this sandbox), so skinning and blend-shape export are "should work, to be proven in the spike".

For Three.js, the pragmatic runtime is not to ship the full 136-row basis (about 12k vertices x 3 floats x 136 rows is tens of MB). Ship either:

1. **Pre-baked body archetypes**: for example 3 ages x 2 builds x 2 sexes baked offline, about 30 to 60 KB each as quantised meshes, then retargeted at runtime exactly like `OortNPC` retargets bone rest poses today; or
2. **A small macro morph set** (about 8 to 12 targets: age, gender, weight, muscle, height, proportions, a few limbs) as delta arrays, blended on the CPU at spawn time (once per NPC, not per frame).

## Body variety

Strong. One topology and one skeleton across baby to elder, with weight, muscle and height axes and gendered variation. That directly fixes our weakest spots: children with child proportions (heads, limbs, belly) and elders with real posture and body change, instead of scaled adults plus stoop. Needed for the sim: many body types from one seed, which our genome already drives.

## Fit with the anime look

Mixed. This is why the verdict is "bodies only".

- Anny's proportions and face are realistic. Large anime eyes, tiny nose and chin, and stylised hands are outside what its face targets can do without looking uncanny.
- Our approach already separates the pieces: toon material and outline, atlas faces, hair from any base, loft garments. Bodies sit under clothes for most townsfolk, so the body matters most for hands, necks, ankles and kids' proportions.
- Plan for an anime-styled head and hand set made by us (sculpted or kitbashed) and attached at the neck. Stylising the Anny mesh itself (body targets pushed toward Genshin proportions: longer legs, smaller hands, narrower waist) is possible with the proportion and local targets and is worth a short test.
- No copied assets: Anny's data is CC0 and original, so this also matches the "no copying" rule.

## Rigging and animation compatibility

- Our current rig is the VRoid humanoid with 55 bones named like `C_Head`, `L_UpperArm`. `hiPose` and the walk cycle drive bones by name through `C.b`.
- Anny's `game_engine` rig is also a standard humanoid but with different names, orientations and a different default bind pose. We need a name map and a rest-pose retarget (our builder already retargets rest poses per bone, so the mechanism exists).
- Anny rig bone orientations are anchored to the mesh and change with shape, which is the same trick our builder uses. Facial actions (jaw open, smile, and so on) replace our Blink, A, Fun, Joy morphs, so a small mapping from `M.mi` to face units is needed if we use Anny heads; with our own heads we keep our morphs and nothing changes.
- Risk: hand and finger counts differ (Anny has full finger chains: 15 finger bones per hand), more than VRoid. Fine, but check weights near wrists.

## Cost for many NPCs

- Body alone: about 27k triangles in the full mesh (LOD0 on par with our current 22k to 35k total), 12k to 13k vertices, one skinned mesh.
- Our rule of thumb in `NPC-BUILDER.md`: LOD0 22k to 35k, LOD1 about 20k, LOD2 about 3.2k, one atlas and one material set, 2 draw calls per person at LOD0. Anny fits this if we merge helper groups (eyes, teeth, lashes) into the same atlas and decimate: LOD0 about 27k body-only plus clothes is too heavy, so we should cut the body to about 8k to 12k triangles because most of it is under clothes, then use the 2.4k variant for LOD1 and 734 or the existing proxy for LOD2.
- Draw calls stay at 1 to 2 per NPC with one shared atlas, the same as now.

## Integration plan and effort

Overall: **L** (about 2 to 4 sessions of focused work for a first usable set).

1. **Spike, S**: in a clean Python env (`pip install anny`, nothing from `[smpl]`), generate one adult and one child, export glTF with skin, load in Three.js, play our existing walk cycle through a bone-name map. Confirms export, skinning and rig mapping. Also record which data Anny downloads.
2. **Body pipeline, M**: bake a body library (child, adult, elder x slim, average, heavy x sex, plus a height range), decimate to about 8k to 12k triangles with cut-away under-clothes, add LOD variants, and write `bodies.json` or a packed binary of about 1 to 2 MB total. Extend `OortNPC.build` to take an Anny body instead of the VRoid base; keep the current genome retargeting.
3. **Heads, L**: our own anime head and hands on the Anny neck, with blink, talk, smile morphs and atlas faces. This is the long pole and the biggest quality lever. It can be done head by head (kids first), and VRoid heads can bridge meanwhile.
4. **Clothes and polish, M**: reuse loft garments (they measure from joints) and fit-check on kids and elders.
5. **Retire VRoid bases** once Anny bodies and our heads cover every class. Selvari and the Queen stay on VRoid until their licence is confirmed or they are remade.

## Risks and open questions

- Heads are the quality risk; bodies are not.
- Export has not been run here; treat the glTF and skin path as unproven until the spike.
- Anny's default body is nude; we do not need to ship it that way but it should never render without clothes. Keep clothing and underlayers in the build step.
- Verify exact data used by default (non-commercial downloads), and keep a written record of which files shipped.
- The MPFB2 Blender add-on is a possible easier export path; its code licence needs a check before depending on it.
- Pages that were not reachable from this sandbox: arXiv paper, NAVER blog, Anny docs site. Figures in this page come from the repo, the README and the wheel contents.

## Sources

- https://github.com/naver/anny (README, LICENSE, CHANGELOG, read 2026-11-26)
- https://pypi.org/project/anny/ (wheel 0.6.2 inspected: data layout, base.obj, rigs, topologies)
- https://arxiv.org/abs/2511.03589
- https://europe.naverlabs.com/blog/anny-a-free-to-use-3d-human-parametric-model-for-all-ages/
- https://github.com/makehumancommunity/mpfb2 (CC0 asset source)
- Our files: /mnt/project-files/oort-characters/README.md and /mnt/project-files/oort-characters/npc/NPC-BUILDER.md
