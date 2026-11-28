# shantytown.js: adoption note (Tidewrack, design oort-design/shantytown.md v0.1)

Module: `oort-game/modules/shantytown.js`, global style like fishing.js (needs `scene`, `THREE`; optional `OORT`, `log`, `fast`). Names: `SHANTY`, `TW_*`, `tw*`, `SHANTY_DLG`. Test: `node shantytown.test.js` (growth, seeds, pad clearance, save/load, minors barred). Procedural only, safe for the shareable build.

## 1. Inline
Add `open('modules/shantytown.js').read()` to build.py next to fishing.js, before the `// ---------- seed the city ----------` marker. (The trailing `module.exports` line is guarded by `typeof module`.)

## 2. Wire
```js
SHANTY.seed = WORLD_SEED;                                   // before init
OORT.sub('world.seeded', () => SHANTY.init());
OORT.on('dawn', 'shanty', () => SHANTY.dawn(), { order: 45 });   // after fishing (40)
OORT.on('frame', 'shanty', dt => SHANTY.frame(dt, dayF*24));     // real seconds
OORT.sub('fish.landed', () => SHANTY.landed());
```
Feed each dawn: `SHANTY.setContext({pop, quay: FI.quay?1:0, trade: min(1, marketStalls/24), tithe: tithe rate 0..1, wardenLax: 1 - min(1, wardens/(pop/25)), courtMode: 'fee'|'raid'|'none'})`.
Save as section `shanty` (order after `fish`): `SHANTY.save()` / `SHANTY.load(d)`.

## 3. Space and collisions
Shacks stand at y -10.4 on stilts, x -31..-9 and 14..31, z 9..17, never in x -7..7 (the Quay pad) or on the stair landing (z 17..21, x -3.5..3.5). The boardwalk runs z 13. The core thread should add walk surface for the boardwalk (csGround style: floor y -10.4 for x -30..-8 and 12.6..31, z 12.2..13.8) and colliders per shack (SHANTY.shacks[i].x, .z, .w, .d). It reads sea level only; the pond and river-bed thread owns the water meshes.

## 4. Economy hooks (econ thread)
`SHANTY.fee` (dr a dawn to the Court's quiet purse when courtMode is 'fee'), `SHANTY.leak` (tithe lost a day, ledger line "dock leakage"), shadow stalls per shack kind in `shack.shop` (rope, smuggler, fence, tavern, ferry, curio, traveller, charm), prices 70 to 90% of official, no tithe.

## 5. Dialogue and quests
`SHANTY.dlg` (madam lines, Q-TW1..5, seven named folk; Tick has `minor:1`). Wire into dlg.js and qst.js. The Lantern door check `SHANTY.canEnter(person)` must be used wherever NPC routines pick a destination.

## 6. Events
Posts: `shanty.started`, `shanty.built` (`{id,type,name}`), `shanty.raid` (`{days}`). Foundational card: not used (Tidewrack is outside the 16.2b roll).

## 7. Pack skin (private build)
Set `SHANTY.skin[kind] = (group, shack) => {...}` per shack type id (S1..S11) to add pack props, e.g. cc0 barrel, crate, lantern, market_stall, or private-pack village pieces. Missing ids leave the procedural parts.

## 8. Not done
Real townsfolk routines and homes, shadow stalls in the stall UI, ferry rides, raid and expose/protect/tax flows (waiting on the Court card), furniture slots for the tavern shed, screenshots (needs a game build; module not yet run inside the browser).

## 9. Hoist join
The east run starts at x 12.6 and joins the Cliff Hoist foot landing (x 9.4..12.6, z 7.4..12, y -11) at z 13; east shacks start at x 14.5. Stair walkers: add Tidewrack folk through the stair thread's `CSW.extra=()=>n`.
