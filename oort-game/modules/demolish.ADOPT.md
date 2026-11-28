# ADOPT: Demolish a paved path (modules/demolish.js)

Forest's earlier answer was yes. Own files: `demolish.js`, `demolish.test.js`, this file. Touches nothing in `src/` or `build.py`.

## What the player sees
Stand on, or look at (up to 5 m ahead), a gravel or cobbled path. The context line shows `X · demolish this gravel path` (or cobbled). Press X: `Break up N paving stones? Press X again...` Press X again within 5 s on the same spot: the segment (paved cells connected to the target and within 2 cells of it, at most 12) goes back to worn dirt. Salvage: 1 dr per gravel cell, 2 dr per cobble cell from the Crown Chest (capped at 30 dr per game day so it cannot be farmed; nothing if the chest is empty), plus 1 rough block per 2 cobble cells into `ST.rough`. Gentle failure: on protected ground the prompt stays hidden and a press explains why; nothing is ever lost.

## Rules it enforces
Never demolishes: `solid` cells, lot bodies (`L.b` box or `L.x,L.z,L.rad` circle, +1.2 m), the Town Hall (`L.own` or name /town hall/, +6 m extra), the plaza and Green (circle (0,-60) r 16), fords/bridges (`FORDS`, r 5), the quay and its boardwalks (z > -3.5, also the whole `TW_PAD` quay pad +3 m), the Market Ring when `BZ` exists and is on (guarded, see below), and anything `env.protect(x,z)` returns truthy for (add a boardwalk or bridge test there).

## No instant repave
Per demolished cell: `lvA=1`, `paved=0`, `tread` capped at 12, `pvHold=0`, ground texture overpainted with dirt, entry removed from `PAVE`, and any paver already carrying that job (`a.job_c`) has it cancelled. A memory of 10 dawns (14 for cobbles) is kept; at each dawn (order 18, before `dawn/paver` at 20) the module clamps the cell's tread to 30 (below the 40 gravel threshold), zeroes `pvHold` and strips the cell from `PAVE`. After that walkers can wear it up again naturally. Builders (lot builders) do not touch paths. Optional one-line guard for belt and braces in `pvDawn`: `if(DM&&DM.blocked(c))continue-equivalent` (add `&&!DM.blocked(c)` to the `want&&!solid[c]` test). Not needed.

## Adoption (core thread)
1. Inline `demolish.js` in the game closure after `paths.js`, `econ.js` and the OORT engine (needs `tread lvA paved pvHold solid PAVE GW GH CI CJ wx wz dab grassDab day lots agents FORDS fmtC EC pay ST PL yaw say started`, all existing; `TW_PAD` and `BZ` are optional and guarded). It declares `const DEMO` and `var DM`, registers `dawn/demolish` (order 18) and `OORT.save.register('demolish', order 58)`, and adds its own capture-free keydown listener for X (calls `say`). Under node (`require`) none of the wiring runs.
2. Frame hook, one line so the prompt and look-at target stay current: in the frame, before the `ctx` text is set, `DM.update(PL,yaw,dt)`, and where `info` falls through (no `best`), `info=DM.prompt()||info`. In `base.html` the line is `const txt=best?'E · '+...:info;`, so set `info` just above it. Without this the key still works (second press confirms) but there is no prompt.
3. Optional: add `KeyX` to the settings.js remap list ("Demolish path"). `BZ` fields (`on x z r`) in the protect hook are my guess at bazaar.js names; check `bazaar.js` and adjust or add via `env.protect`.
4. Tell Selvari/the hints nothing; add "X demolish a paved path" to the controls help if there is one.

## Save
Section `demolish` = `{v,hold:[[cell,dawnsLeft]],carry,refund:{d,td},count,cells}`. Path tiers themselves live in the existing path saves (`lvA`, `paved`, `tread`); on load the holds are restored.

## Knobs (`DEMO.make(env, opts)` or `DM.settings`)
`hold 10`, `coldHold 4`, `radius 2`, `maxCells 12`, `tread 12`, `cap 30`, `confirmS 5`, `reach 5`, `key KeyX`, `dripGravel 10 td`, `dripCobble 20 td`, `dayCapTd 300`, `roughPer 2`, `plaza {x:0,z:-60,r:16}`, `fordR 5`, `lotPad 1.2`. No randomness anywhere, so seeded variation is unaffected.

## Tested
`node oort-game/modules/demolish.test.js`: 42 checks, 0 failed (prompt, two-press confirm and expiry, look-ahead target, segment size, cobble rough salvage, day cap, empty chest, protection of solid/plaza/ford/quay/lot/Town Hall/custom, queue and in-hand paver job cancelled, tread clamp and hold expiry, save round trip, determinism, indoors). Also a node `vm` run of the real wiring (`fromGame`, key listener, `pay` from chest to purse, dawn hook, save section) against stub game globals: worked.

## Not done
No full browser scratch build was run (core owns build.py); the in-game terrain overpaint uses `grassDab` then `dab(c,1)` on the existing canvas, so a heavily cobbled cell may keep a faint trace until the next repaint (cosmetic). Boardwalk and bridge cells beyond `TW_PAD`, `FORDS` and z > -3.5 need `env.protect` if added later. No undo.

---
# ADDENDUM 27 Nov: demolish a BUILDING with refund (Forest: "Yes, with refund"). Same files: `demolish.js` (now exports `buildings` and `fromGameBuildings`), `demolish.bld.test.js`, this file.

## What the player sees
Stand beside or look at a finished building (within 7 m of its wall): context line `X · demolish Orr House`. Press X: `Pull down Orr House: 27 beams and 210 dressed stone come back, 6 beds are lost (about N townsfolk will need a room; the cove takes the overflow). Rubble stays 2 days. Press X again to confirm.` Second press within 6 s: the building comes down, the log says the builders carry the beams back, a heap of rubble stays 2 dawns (walkable, nobody builds on it), then the plot is free. When no building is in reach, X falls through to the path tool above.

## Rules
- Refund (corrected 27 Nov after coordinator review, matching zones.js CANCEL_REFUND: 70% bricks, 90% planks): `beamShare` 90% of the building's beam cost (planks; table by kind: hall 30, dome 40, tower 36) into `ST.beam`, `stoneShare` 70% of its dressed stone (bricks; hall 300, dome 360, tower 340) into `ST.ashlar`. No coin. Knobs in `DEMO.buildings.DEF`.
- Never: Town Hall (hard, even in warn mode; the Quiet House was removed 27 Nov); unfinished lots; any foundational building (`L.found`, `L.lodge`, kind temple/castle/great, or a name with temple, castle, lodge, quay, bloomery, granary, windmill) while `foundational:'block'` (default). `foundational:'warn'` is wired: allowed after a plain warning line and `FOUND.done[L.found]` is cleared by `onFoundational`; leave off until Forest decides. Indoors (`__EN.inside()`) is refused.
- Clean clear: mesh, pack kit (`kitW`), brick pool, scaffold, crane pile, window/banner glass instances and halo points near the footprint are removed; `L.b` leaves `blk`; solid bits 1 and 2 are cleared and neighbours re-marked; the lot is spliced out of `lots` (so the lots save section simply no longer lists it; saves made before still load); `built` is decremented; `FOUND.lodge` index is fixed; `__EN` room closed; `DR.dirty()`; event `lot.demolished {lot,name,kind,refund,displaced}` for any other module to clean up. Waterguard needs nothing: `astar` is not cached and the dawn `wgPurge` already re-checks wet cells; no worn path is touched.
- Occupants: people have no per-house id in this game; beds are `done halls x 6`, so removing a hall cuts beds and `__OV.assign()` (called at once and again at dawn 47) sends the overflow, poorest first, to Tidewrack shacks. The card warns how many will be displaced.
- Rebuilding: while rubble stands, `findSite` is wrapped so it skips the heap (solid bit 4 set only during the call). After the rubble clears the plot is kept; each ordinary new building has `reuse` (50%, seeded stream `OORT.rng('demolish')`) chance to start on a cleared plot, same kind as the one demolished (hall preferred when people lack beds). The foundational roll is not touched.

## Adoption (core thread, private build)
1. Inline `demolish.js` after `paths.js`, `econ.js`, found.js and the OORT engine (needs `lots blk solid mark ST agents PL GW GH CI CJ wx wz hAt scene THREE GB G BN HN HC built day tread findSite startLot log tone`; `__EN`, `__OV`, `DR`, `FOUND` optional and guarded). It declares `var DM` (paths) and `var DB` (buildings), registers dawn `demolish` (order 18), wraps `findSite` and `startLot`, and one X keydown listener (building first, then path).
2. Frame hook, before the `ctx` text is set: `DM.update(PL,yaw,dt);DB.update(PL,yaw,dt)` and where `info` falls through: `info=DB.prompt()||DM.prompt()||info`.
3. Save: ONE section `demolish`, now `version:2` with `migrate:{1:...}` (a v1 path-only blob becomes `{v:2,path,bld:null}`); `save(){v:2,path,bld:{rubble,plots,count,beams,stone}}`. Old saves without the section load unchanged. Rubble heaps are redrawn on load.
4. Optional: remap `KeyX` in settings.js ("Demolish"); add to controls help.

## Tested
`node oort-game/modules/demolish.bld.test.js`: 49 checks, 0 failed (target and prompt, two-press confirm and expiry, refund amounts, collider and footprint cleared, neighbour marks kept, Town Hall / temple / unfinished / indoors refused, warn mode, rubble blocks sites then clears, plot reuse is seeded, save round trip and null load, displaced people maths, determinism). `demolish.test.js` (paths) still 42 of 42. A node `vm` run of `fromGameBuildings` against stub globals: glass and halos near the lot removed, far ones kept, mesh removed, stock and `built` updated.

## Not done / needs a browser run
No full scratch build (core owns build.py). `steer.js` counts `lots.length` for its stake hint; a demolish can make that count dip once (harmless). A building's baked mesh is removed whole; terrain under it is not repainted.
