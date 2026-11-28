# ADOPT: gardeners and stair-walking NPCs (modules/gardeners.js, gardeners.py)

27 Nov 2026, idea approved by Forest. One original, procedural module (no assets, safe for the shareable build). Files: `modules/gardeners.js`, `modules/gardeners.py` (build hook), `modules/gardeners.test.js`. I did not touch build.py or src/.

## One line to add to src/build.py

Right after the hill line (`exec(open('/mnt/project-files/oort-game/modules/hill.py'...`):

```python
exec(open('/mnt/project-files/oort-game/modules/gardeners.py',encoding='utf8').read())  # gardeners + stair pull
```

It inlines gardeners.js just before `OORT.init(...)`, which is after routines.js (`RT`) and hill.js (`HL`), as it needs both. If `RT` is missing it logs a warning and stays off. Adds to the game closure: `GARD` (plus `window.__gard`); agent fields `a.gard`, `a.gHid`, `a.gBask`, `a.gHat`. It wraps `hlTick`, `route`, `wTick` and `moveA` by assignment (same pattern as routines.js).

## Update 27 Nov (Forest): stairs only after paving, full goods chain

- **Stairs now belong to this module, not hill.js** (hill.js pre-places none; `HL.paths` is empty, so the old route lift is inert and stays only as a fallback). Each ~3 s it finds cells with `lvA >= cfg.stairTier` (2, paved by the builders after enough walking), not under a building, with grade >= `cfg.stairGrade` (.27). On those it quantises the walk height to 0.17 m risers through a wrapper on `hlGround` and draws the treads as instances (one InstancedMesh, cap 6000, rebuilt only when the set changes; `GARD.stairNow()` forces it). Walkers slow on those cells. Cells at z > -3 are skipped (the Cove stair owns that). Checked in a real build: forcing 60 steep cells to tier 2 gave 519 treads; at start only the ~12 already-paved steep cells have steps.
- **Goods chain** (modules/gardengoods.js, inlined by the same gardeners.py, after gardeners.js; nothing else to wire): each gather adds to `GARD.stock` (grapes 6, herbs 4, vegetables 8, fruit 6, flowers 5; fallow gives none); 3 grapes press to 1 wine. At every dawn (it wraps `dawn()`), `GG.runDay` settles it through the real econ with `pay()` only, so coin is conserved (checked: no "coin not conserved" warning over 4 days in a real build): townsfolk buy a quarter of the buyer count of each of vegetables (2 dr), fruit (3), flowers (3); up to 3 wine a day go to the tavern shop (found in `EC.shops` by name, 6 dr) or the Crown cellar until a tavern exists; 2 herbs a day (3 dr) go to the Quiet House (Crown pays, while `qhKeeper` exists) and 2 to a healer or apothecary shop if the town has one (found by name; none exists yet, so it is dormant). Gardeners are paid 8 dr a day from a new "Terrace Gardens till" (`EC.till.gardens`); a till below zero is covered by the econ's own Crown loan at payday, so the gardens start as a small Crown subsidy. Three stalls join the Market Ring (`BZT`): Terrace greens and fruit, Terrace wine, Herbs and flowers; they open when the stock is there and the player's purchases draw down `GARD.stock` and pay the gardens till. All prices and shares are in `GG.cfg` (guesses). `node gardengoods.test.js` (9 checks, conservation included).
- **Step look**: treads are 1.25 to 1.6 m wide with a little sideways wander, coloured from the paved-ground tier colours (tier 2 tan, tier 3 pale), 0.17 m risers. At game start only about two steep paved cells exist, beside the plaza road at (17 to 19, -31 to -29); every other step appears as walking paves more ground. Only seen in two close screenshots of forced strips (pale ladder-like treads on the slope), not yet on a naturally paved hill path, so the look may want a tweak once real paths exist.

## What it does

**NPCs prefer the hill stairs.** While a path search runs (`route()` for anything starting or ending in the hill band, z from -230 to -88), tread under every hill footpath and stair is lifted to `cfg.pull` (110, about half cost) and put back straight after the search. The base A* and pathq.js both read tread, so the meandering stairs beat the straight steep line. Nothing persists: siting, wear, paving and the save never see it. Walkers also slow on stair cells (`cfg.stairUp` .8 going up, `cfg.stairDown` .95 coming down).

**Gardeners.** One gardener per two planted terraces (`HL.U`, so it follows finished houses, no day numbers), at most 8, spawned at the Diviners' Gate like settlers with a log line. Each owns a contiguous run of terraces, picks one terrace for the morning (lunch included) and one for the afternoon, and walks in from the uphill back edge so nobody scales a retaining wall. Tasks follow the crop (prune and tie vines, water herbs, hoe vegetables, prune orchard, deadhead flowers, turn fallow soil), with the tool-swing pose. They wear a straw hat and carry a basket at harvest.

**Routines tie-in.** Gardeners are class `gd` registered into `RT.SCHED`, resolved by `RT.resolve`, so torrent, hunger, rain, festival, traits, templates A to C and the weekly rest day (D) all work as for everyone else. Day, template A: wake 05:00, up to the terraces 06:00, work 07:00 to 12:00 (water and weed, prune and tie, hoe), lunch sitting on the terrace wall at 12:00, tend the beds, gather the harvest at 15:00, basket to the market at 16:00, home 17:00, prayer 18:00, supper, tavern, sleep. Sleepers park indoors the routines.js way (y -400, `moveA` skipped via `a.gHid`). Homes are the finished house doors nearest their terraces (an hour is only 20 game seconds, so a long commute would eat the day).

**Harvest hook.** `GARD.cfg.onHarvest=(a,{crop,name,n,day})=>...` fires once per gardener per day when the gather hour ends. Default null: the gardens are cosmetic until Forest decides (decision card open: cosmetic first, small food income, or a full goods chain). `crop` is 0 vines, 1 herbs, 2 vegetables, 3 orchard, 4 flowers.

## Optional hooks for the core thread

1. **roleOf**: add `if(a.gard)return GARD.say(a);` at the top. Without it the hover card shows the generic "common" line.
2. **Saves**: the module registers a `gardeners` section (order 62) holding gardener names. On `save.resumed` it re-flags agents with those names. If the engine does not restore the agents themselves, the gardeners are respawned from `HL.U` within a few seconds, so nothing breaks. If agents are restored as plain commons, they get re-flagged by name.
3. **Dialogue**: gardeners are `common` people (no `a.pn`), so they use the generic talk lines. A gardener persona can be added later via `a.pn`.

## Tuning (all `GARD.cfg`, every number is a guess)

`pull` 110 (0 turns the stair preference off), `stairUp` .8, `stairDown` .95, `max` 8, `per` 2, `spawnEvery` 4, `gate` [73,-6], `hat`, `basket`, `on` (false freezes everything and stops spawns).

## Tested

- `node oort-game/modules/gardeners.test.js`: 26 headless checks (schedule coverage and sleep, count, terrace assignment, spots on the slab, the stair pull against the base `astar` pulled out of base.html: a 48 m shortcut over a ridge becomes a 94 m flat lane and tread is restored exactly, a stub-world task machine over 3 days, torrent shelter, determinism).
- Real build (scratch copy of src/build.py with the one extra line, seed 20261126, headless Chromium): no page errors, 3 gardeners for 6 planted terraces, they wake, walk up the hill (y 15 to 30 on the highest terraces), swing at crops, sit on the wall at lunch, carry a basket, walk home and park indoors at night. Stair preference measured on real routes from the hill foot: share of path points on hill paths went from 0.03 to 0.48, 0.13 to 0.93, 0.26 to 0.94, 0.55 to 1.0 (some routes were already on a path and are unchanged). Screenshot: `oort-game/shots/gardeners-terrace.png`.

## Known gaps

- Walking is slow in game time (an hour is 20 s, a walker does about 42 m an hour), so gardeners from far houses lose part of the morning. They still snap nowhere: the stuck guard only snaps when the player is over 45 m away.
- The hat and basket are children of `a.g`; with the pack (rigged) people their visibility was not checked. The basket is forced to the slot state every tick.
- The terrace stair across the front wall that hill.js mentions is not built, so gardeners enter from the uphill edge only.
- Not checked at close range with the camera: only a mid-distance screenshot. Gardener garb (apron, different hat) waits on the townsfolk builder.
- Benches: nobody sits on the hairpin benches yet.
