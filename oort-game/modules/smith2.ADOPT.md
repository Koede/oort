# Adopting smith2.js (smithy, Steel Shed, blister steel, sharpening, second charcoal clamp)

For the "Build Quiet House and core features" thread. One file, `oort-game/modules/smith2.js` (about 20 KB), test `smith2.test.js` (`node smith2.test.js`). It does not edit `build.py`, `src/` or `smith.js`. Design: `oort-design/blacksmith-and-resource-sites.md` sections 1.2 to 1.7 and 13.

## How to adopt
1. Inline `smith2.js` in the game closure **after** `smith.js` and `ore.js` (it names `SM`, `TLINE`, `smNext`, `smTick`, `jTick`, `OR`, `OC`, `EC`, `pay`, `wsBoard`, `wsDraw`, `wsChip`, `ST`, `lots`, `MY`). It reassigns `smNext` and `smTick` (function declarations, so assignable) and wraps `jTick` the same way ore.js does when E2 is not adopted.
2. Registers: `dawn/smith2` (order 13, right after ore 12), `hour/smith2-queue` at 17 (order 62), `agent.job/smith2` (16), `frame/smith2-visual`, filter `smith.steelOk` (order 70), `sub world.seeded`, `OORT.save.register('smith2', order 57)`. Stream `smith2` seeds the shed site, clamp-2 site and chest yield.
3. Optional one-line edit in `smith.js`'s `smTalk`, just before `return gShow(...)`: `SMX.talkNodes(N,a);`. It adds "About the steel", the hand-over-stone and sit-at-the-fire options and the steel pattern purchases. Without it everything still runs on the Steward's side (stone and patterns are paid for automatically); only the player-facing options are missing.
4. Hover and chain view: `SMX.card('smithy'|'shed')` and `SMX.chain()` (same shape as `OREX.card/chain`).

## What it does
- **Smithy.** Once Nasir has arrived, an iron pattern is paid, 3 tools are forged and the yard holds 2,100+ bricks, the awning forge is raised into a roofed smithy over about 6 days (1,800 bricks, 40 planks, 12 rough stone, Hearth Fund pays the yards). Walls, chimney, hanging pick and hammer sign, treadle grindstone and trough appear by stage on the existing forge footprint (no new site, no collision change). Until then Nasir's work timers are doubled (half speed, design 1.4).
- **Sharpening queue.** At 17:00 up to 6 workers whose tool is worn (`a.wd >= life`) walk to the grindstone, spend a quarter smith-hour, pay 1 dr from their workplace till to Nasir, and reset the tool to half life. Uses 0.15 charcoal. A trip that never finishes is dropped at the next dawn.
- **Quest "Blister Steel".** Starts when the smithy is roofed, the Bloomery is lit and the town has 180 people. Stage 1: 20 rough stone for the chest lining (the player hands it over in talk, or the Steward supplies it after 5 dawns if the yard has 60+). Stage 2: the Steel Shed (900 bricks, about 4 days) is sited near the forge from the seeded stream, away from the yard and other lots. Stage 3: the first firing. Stage 4: Steel unlocked. Sitting through the last nights with Nasir (`SMX.sitFiring()`, a cutscene hook, also emits `smith2.sat`) earns his steel trowel for the player's wall rack (`SX.q.trowel` 2; 1 means he keeps it for them). Finishing emits `smith2.steel`.
- **Steel.** The cementation chest takes 6 iron bars and 12 charcoal and fires for 3 days, giving 5 or 6 steel bars. After the quest it only fires when steel tools are wanted and 4 iron bars stay spare. The steel gate is `SMX.steelGate()`: smithy, Shed, Bloomery, pop 180, quest done (also registered as the `smith.steelOk` filter). A steel tool needs one steel bar in store; otherwise that line falls back to iron. Steel patterns cost 3x the iron fee (`SMX.buyPattern(j)`); the Steward pays only when the Crown Chest holds 6 fees and a steel bar exists. Existing smith.js code already prices steel at 2.5x and ore.js wear covers steel (life 80, scrap 0.8).
- **Charcoal.** A second clamp opens beside the first after 3 dawns with charcoal under the need (about 4 days of use plus the chest), tended by the existing collier, burning up to 10 logs a day (2.5 sacks each) while planks are at 40+. Logs are paid by the charcoal till through `OR.owed.logs`, so coin is conserved as ore.js already does.

## Checked here (node, stub world, `node smith2.test.js`)
3 seeds x 120 days: smithy raised, quest done, steel made, no negative stock, sharpening runs, steel pattern and a steel tool issued; same seed gives the same state; no Bloomery or pop 100 keeps the quest locked; second clamp opens when charcoal is short; save and load round trip. **Not tested:** the real game, real routing, the real hover system, the economy rerun, screenshots of the models.

## Open
- Steel Shed and smithy walls are shareable boxes; no pack models used yet (props to pick: anvil, bellows, grindstone).
- No colliders for the shed (add a 5 by 5 footprint to the wall list).
- Tuning numbers sit in `SC` at the top of the file.
