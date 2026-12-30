# carry.js: real trip limits and visible loads (ADOPT notes)

**Forest's choice (26 Nov 2026):** "Realistic plus handcarts". On foot: one beam per shoulder (2), a hod of 12 bricks, 2 sacks, 1 log, a stone or ore basket in both hands. Porters and quarriers push a handcart; masons wheel dressed stone a barrow at a time.

**What you see:** builders walk with a wooden hod of bricks (the stack grows with the count, tinted to the piece colour) or a beam on each shoulder, one hand up steadying the load; band stones and window pieces are held in both hands. Porters push a two-wheeled handcart loaded with a brick stack or a bundle of beams, and push it back empty; wheels turn with the stride. Quarriers barrow rough blocks to the banker shed, cutters shoulder a log, farmers and millers two golden wheat sacks, bakers two pale flour sacks, miners an ore basket. Near people (the skinned OortNPC figure) get loads fitted to their own shoulder and hand bones; far people use the procedural figure's shoulder height.

**Trip sizes (CY.CAP, stock units):**

| who | before | now |
|---|---|---|
| builder bag, brick courses | 20 | 12 (hod) |
| builder bag, stone band | 12 | 8 |
| builder bag, scaffold poles | 4 | 2 (one per shoulder) |
| builder bag, windows/lanterns | 4 | 2 |
| builder fetching from yard | 96 bricks / 12 beams | 12 / 2 |
| porter (handcart) | 240 bricks / 24 beams | 60 / 8 |
| quarrier (barrow) | 8 rough, 12 s cut | 4 rough, 6 s cut |
| mason wheel | 144 bricks | 48 |
| farmer, miller | 6 wheat | 6 wheat as 2 sacks of 3 (unchanged) |
| baker | 30 flour | 30 flour as 2 sacks of 15 (unchanged) |
| miner | OC.BASKET | unchanged, now drawn |

`CY.real=false` restores every old trip size in one switch (handy for A/B tests); `CY.on=false` hides the loads.

**Pacing (qa/carry-test.js, 40 game days, seeds 1-4, same build with and without carry.py):** buildings finished 6.5 → 5.75 (about 12% slower), population 34 → 30. Stone and beam stockpiles stay full in both; the slowdown is builders climbing more often with smaller bags. A fifth builder per site (crew 4→5, great 7→8) brings it back to 6.25 / 31.5. Forest chose (26 Nov) to KEEP the slower pace, so do not change crew. For reference only, the extra-builder rep would be: `rep("L.crew=kind==='great'?7:4","L.crew=kind==='great'?8:5")`.

**Adopt (main build thread only):**
1. In build.py, after the hud.py exec line and before the final write, add:
   `exec(open('/mnt/project-files/oort-game/modules/carry.py',encoding='utf8').read())  # visible loads, real trip limits (carry thread)`
   carry.py must run after seasons/fishing/ore/grain/temple are inlined because it patches grain.js and ore.js text. Every rep asserts its match count, so a drifted anchor fails the build loudly.
2. Nothing else: no new files to publish, no save section, no pack assets (all geometry is procedural, so it is identical in the shareable and private builds).

**What carry.py changes:** inlines carry.js before `OORT.init(...)`; `CY.tick(dt)` after `OORT.frame(dt);`; `CY.pose(a)` inside pose() just before `hiPose(a,dt)`; `carry(a,c)` becomes `carry(a,c,kind,n,cartLoad)` and calls `CY.hold`; builder `take()` bag sizes; `toPiece()` draws the bag as hod, beams or stone; builder fetch, porter, quarrier (base and grain), mason wheel, farmer/miller/baker sacks, miner basket; one dialogue line ("a hod of twelve bricks").

**Draw cost:** 13 InstancedMeshes (one per load kind), 96 instances max each, only people within 60 m (34 m before the far puppets could hold things, 30 Dec 2026); with nobody nearby carrying, every count is 0. Measured: 0 page errors in 40-day runs on 4 seeds.

**Tests:** `qa/carry-test.js` (pace and which loads appear: `OORT_HTML=... DAYS=40 SEED=3 node carry-test.js`), `qa/carry-shots.js` (screenshots of each load kind). Shots in `oort-game/shots/carry-*.png`.

**Not covered yet:** fishers (fishing.js has no carry call; fish are not carried to the quay as a load), smiths' bars and tools (smith.js carries nothing today). The kinds `bar` exists for when they do. A load in flight is not saved (same as before: an agent resumed mid-trip walks empty).

## Status and verdict (27 Nov 2026, leftovers sweep)

**Adoptable as is: yes, and it already is.** `carry.NOTES.md` ("first draft, untested, not adopted") is stale: carry.js was finished and adopted on 26 Nov (`carry.py` is exec'd in `src/build.py`). Checked again on 27 Nov in a scratch build of the current `src/build.py` with seed 3: 8 game days, 0 page errors, every load kind appears (brick hod, beams, cart:brick, cart:beam, cart:stone, sacks, log), instance counts return to 0 when nobody nearby carries, no randomness, no save data. Also tested under node against the real three.js (`fishcrew.test.js` section 4).

Changes made on 27 Nov (all inside carry.js, no new anchors, `carry.py` is unchanged):
- **New load kind `creel`** (fish creel: tapered willow basket with the silver catch over the rim, one per shoulder, two at most, `CY.cap('creel')` = 2). Used by `fishcrew.js` / `hoistcarry.js`; `CY.hold(a,'creel',n)`.
- **`CY.drop(a)`**: ends a load (hides the old box, clears `a.ldk`, `a.ldn`, `a.ldsub`). The existing drop sites still just set `a.carry.visible=false`, which also works; `drop` is for new code.
- **No more empty cart pushed on a break.** A porter or quarrier whom routines.js has taken off the job (lunch, church, the way home, asleep) used to push an empty handcart to the tavern; `CY.cartJob` now checks `window.__RT.stOf(a)` (`div` or `hid`) and skips the cart then. Soft dependency: without routines it behaves as before.
- Hands-free carriers must have `a.carry` (only `cls==='worker'` people get one from `person()`). `fishcrew.js` gives its crew a carry part (`part(GB,...)`, `keep=1` so the near-LOD swap does not hide it).

Known limits (unchanged): a load in flight is not saved; smiths carry nothing (kind `bar` is ready); fishers now carry creels (see `fishcrew.ADOPT.md`).
