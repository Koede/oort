# ADOPT: lodperson.js (cheap far and mid people, sleeping far people), 27 Nov 2026

Module: `modules/lodperson.js`. Do AFTER lodbudget (it uses `R1` from `lbR1()`). Only the core thread edits `src/`. Test copies are built by `qa/lodperson/mk.py` (baseline `game-b.html` vs `game-n.html`); `qa/lodperson/*.js` are the measurement scripts. `modules/crowdlod-draft-thread2/` is an abandoned parallel draft, not used.

## Steps (exact strings, each once)
1. Inline the whole of `lodperson.js` just before `function lodTick(){` (after lodbudget).
2. In `lodTick`, replace
   `for(const a of agents){if(a.qin===1){a.g.visible=false;continue}const d=Math.hypot(a.x-cx,a.z-cz),far=d>R1;if(a.g.visible===far)a.g.visible=!far;if(!far||d>R2||n>=400)continue;\n  LOD.o.position.copy(a.g.position);LOD.o.updateMatrix();LOD.m.setMatrixAt(n,LOD.o.matrix);LOD.m.setColorAt(n,LOD.c.setHex(LODC[a.cls]||0x8a6a47));n++}`
   with `n=lpAgents(cx,cz,R1,R2);` (it handles `a.qin===1` itself).
3. In the people loop of `frame` (end of the sim block): `for(const a of agents){pose(a,dt);const dx=` becomes `for(const a of agents){if(!a.lz)pose(a,dt);const dx=`.
No save data, no new state beyond `a.lz`, `a.pp` (view only, not saved). `PP.on=0` restores old behaviour live.

## What it does
Tiers per person by distance: 0 full (unchanged, pose and hi figure), 1 puppet (up to 70 m), 2 old cylinder (to R2), 3 none. Tiers 1 to 3 take the 19-object group out of the scene and skip `pose()`/`hiPose()` (`a.lz=1`); wake puts it back and poses once. Puppet = one merged low-poly body (about 750 triangles since 30 Dec 2026, 246 before) posed in the vertex shader by `modules/charpose.js`; clothes, skin, hair, hat and height come from `hiGenome(a)`, all puppets are 2 InstancedMesh draw calls and 0 own geometries. View-cone culling for puppets and cylinders. Hi figures are now only built for people drawn full (old code built them for anyone within 42 m even when hidden).

## Measurements (SwiftShader, 1100x650, seed 20261126; JS ms are the signal)
Frame JS with 600 people, R1 fixed 32 m: far (100 to 210 m) 12.5 ms to 5.3 ms; mid band (36 to 70 m) 43.0 ms to 6.5 ms; spread 14 to 180 m 40.3 to 36.4 ms (tier 0 hi figures dominate what is left). Scene children 728 to 132 to 201. Crowd standing in view with lodbudget on: calls stay about 300 (lodbudget), the freed budget goes to more full figures (R1 grows), geometry count per person unchanged for tier 0. No page errors in any run. Screenshots: `shots/lodperson/`.

## Known gaps and knobs
Puppets show no jewellery, spectacles, bags or cloth patterns. `PP.far` 70, `PP.cap` 600 per variant, `PP.cull`, `PP.samp` colour samples per frame (8). Not done: the texture leak in oort-npc.js (separate item), chunk-merged buildings.

## Update 30 Dec 2026 (issue #78)
- New puppet body with elbows, knees, feet, hands, hair, hat, apron and a skirt that folds with the legs. It climbs, sits, works and carries like the skinned figure. Loads are drawn on it by `carry.js` (range raised from 34 m to 60 m); the hand tool is part of the body.
- Needs `modules/charpose.js` inlined (done by `src/adopt/chars.py`). Without the character pack the colours are sampled from the low mesh, as before.
- Somebody close whose skinned figure is not built yet stays a puppet, so the old cylinder figure is not shown to the player.
- Script cost for 299 walking puppets: 0.31 ms a frame, 0.16 ms before (software-rendered Chromium). Poses further than 24 m are solved every second frame, further than 48 m every third (`PP.step`).
- Attributes: 15 of the 16 every WebGL device has. Colours are packed into one float each.
