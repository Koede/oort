# pier.js: adoption note (the Fishers' Pier grows, 27 Nov 2026)

Forest: "the pier will grow as well, add more builders for the pier". Module: `oort-game/modules/pier.js`, global-closure style like fishing.js (needs `scene`, `THREE` to draw; everything else optional). Names: `PIER`, `PIER_*`, `pier*`. Test: `node pier.test.js` (27 checks). Procedural only, safe for the shareable build. No `Math.random`; every roll is `pierRng(name)` from `PIER.seed`.

## 1. What it does
Stage 0 is what fishing.js already draws (pad z 12..22, pier x -1.5..1.5 z 22..34, six posts); it is untouched. Six stages follow, each a list of parts (planks, piles, a berth or two, lamps, crates, crane or hoist stub):

| stage | name | adds |
|---|---|---|
| 1 | Seaward planks | spine z 34..40, 4 piles, berth B1, 2 lamps |
| 2 | Finger jetty | jetty on a seeded side at z 29..31.4 (length seeded), berths B2 B3, lamps, crates |
| 3 | Hoist and crates | small hoist stub (post, jib, rope) near the landing, crates, lamps |
| 4 | Outer run | spine z 40..48, piles, berths B4 B5, lamps |
| 5 | Second finger | opposite side, z 37..39.4, berths B6 B7, crates |
| 6 | T-head and crane | head x -6..6, z 48..52, big crane, berths B8 B9, lamps, crates |

A stage starts at dawn when `PIER.load() >= need` and `pop >= popMin` and the Quay stands (never a day number). `load = .3*pop/260 + .25*boats/8 + .25*landed/600 + .2*trade` (each capped at 1). Per-stage needs .12 .20 .30 .42 .55 .70 and pops 60 90 130 180 240 320, each jittered +-8% by seed. Seeded per world: side of the first finger, finger lengths, crate piles.

## 2. The pier crew (uses the existing builder fields)
A running stage needs a crew: `PIER.crewTarget()` = 2 + stage (+1 for a big stage), max 8 (`PIER_CAP`). Crew are ordinary builder agents. Each walks to the timber yard (default: the sawpit `SP`, override `PIER.hooks.yard={x,z}`), takes 2 beams from `ST.beam` (one per shoulder, same as `carry.js` CAP.beam), shows the load through `carry(a,0x8a6a47,'beam',2)` (so carry.js draws the shoulder beams), walks out along the pier by `route(a,x,z)` to a standing spot on the deck short of the next part, hammers (0.9 s plank, 1.6 s pile, 3 s crane, scaled by `mul`) and adds work. Unbuilt parts of the active stage show scaffold poles; a plank stack stands at the pier foot (x 2.4, z 23.4) sized to the work left. If stock is short they wait 3 s. If nobody works at all, the stage still creeps (0.6 work a dawn): gentle failure, no stall.

## 3. Wire (core thread only)
```js
PIER.seed = WORLD_SEED;                                              // before init
OORT.sub('world.seeded', () => PIER.init());
OORT.on('dawn', 'pier', () => {
  PIER.setContext({ quay: FI.quay?1:0, pop: agents.length, boats: FI.boats.length /* or the fleet size once fishing grows it */,
                    landed: FI.total, trade: BZ.open ? Math.min(1, BZ.stalls.length/24) : 0 });
  PIER.dawn();
}, { order: 41 });                                                   // right after fishing (40)
OORT.save.register('pier', { version: 1, order: 49, save: () => PIER.save(), load: d => PIER.load2(d) });
```
Builders: at the top of `bTick(a,dt)`, after the `if(a.path.length)return;` line, add
`if(a.pier||PIER.claim(a)){PIER.bTick(a,dt);return}`
`PIER.claim(a)` takes an idle builder (no live lot) while the crew is short; the crew is released when the stage ends, and builders go back to lots. To get dedicated extra builders, have `hmArrive` read `PIER.wantHires()` (number of builders short) and favour the builder job while it is above 0. Save does not store the crew: builders re-claim after load.

## 4. Ground, colliders, boats (core thread)
- Walk surface, csGround style: `const y=PIER.groundY(x,z); if(y!==null) t(y);` (returns -11 on stage-0 planks and every built deck plank). Do it after the Tidewrack `twGround`; they never overlap.
- Colliders: `PIER.blocks()` returns `{x0,x1,z0,z1,y0,pier:1}` for built piles, crates and cranes. Rebuild after `pier.stage.done`.
- Berths: `PIER.berths()` gives built berths `{id,x,z,yaw,ax,az,al}` (x,z where a boat floats, ax,az the bollard anchor on the deck). `PIER.fleetCap()` = 3 + 2 per berth. fishing.js has three boats today; to grow the fleet, read `fleetCap()` and moor extra boats at the berth positions, and feed `boats` back into the context. Fishing's own mooring (-3.5, 24.5) is not used by any part.
- Events: `pier.stage.start` and `pier.stage.done` (`{stage,name,berths}`) via `OORT.post`.

## 5. Interface with Tidewrack (another thread owns shantytown.js, tidewrack2.js, covestair, millstead)
This module touches none of their files and reads nothing from them at runtime. Contract: the pier lives entirely in `PIER.box` = `{x0:-9,x1:9,z0:22.4,z1:54}`. Tidewrack keeps `z <= 21` (shacks z 9..17, boardwalk lane z 12.2..13.8, stair landing z 17..21, pad z 12..22, `TW_PAD`). `pier.test.js` loads `shantytown.js` and asserts `PIER_BOX.z0 > TW_PAD.z1` and every `TW_PLOTS` z is clear, and that every part of five seeds lies inside the box. If the Tidewrack thread ever extends past z 21 or east/west into x -9..9 at z >= 22.4, tell the core thread and move `PIER_BOX`.

## 6. Cost and knobs
Draw: 8 InstancedMeshes (planks, piles, lamps, lamp heads, crates, bollards, scaffold, plank stacks) plus at most 2 crane groups; one `drawSync` per work step. Knobs: `PIER_NEED`, `PIER_POP`, `PIER_CAP`, `PIER_COST`, load weights in `PIER.load`.

## 7. Tested
`node pier.test.js`: seeds differ and repeat; no stage before the Quay or in a small town; a stage starts from pop, boats and catch; stays put without growth; a 6-stage run with 10 mock builders (crew 3,4,5,6,7,8 by stage, 96 loads carried, carry hook called with beams); no-crew run still completes; all part kinds present; 9 berths; clearance from Tidewrack across 5 seeds; ground and collider queries; save/load and a corrupt save. Also a drawing smoke test against the real three.min.js (counts correct, no throw).

## 8. Boats and lamps (done, inside pier.js)
- Boats: `PIER.spawnBoats(FI)` adds one skiff per built berth (id `P<berth id>`, base catch 60 to 80 seeded) while `FI.boats.length < PIER.fleetCap()`, using fishing.js's own `fiKit`/`fiHullGeo`/`FI.mat` and the same boat fields, so `fiPlanTrips` sends them out and `fiBoatsStep` brings them home to the berth. Idempotent; it also runs on every `pier.stage.done` and dawn inside `PIER.dawn`, so nothing extra to wire except `PIER.installBoats(FI)` once after `FI.init` (wraps `FI.frame` to turn moored pier boats to the berth yaw). Boats are not saved; they respawn from the berths after load.
- Lamps: `PIER.frame(dt)` each frame (`OORT.on('frame','pier',dt=>PIER.frame(dt))`) lights the lamp heads and a point light from `night` (0..1) when the game has it, else from the hour (dusk 18 to 20, dawn 5 to 7), the same signal as tidewrack2. Cheap: it returns at once unless the level changed.

## 9. Not done
Not run inside the browser (no screenshots); the core-thread wiring in section 3 is still to be applied.
