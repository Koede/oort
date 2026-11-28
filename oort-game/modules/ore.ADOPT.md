# Adopting ore.js (quarry ore, smelting, tool wear)

For the "Build Quiet House and core features" thread. One file, `oort-game/modules/ore.js` (27 KB). It does not edit `build.py` or `src/`. Design: `oort-design/blacksmith-and-resource-sites.md` section 13.

## How to adopt

1. Inline `ore.js` inside the game closure **after** `smith.js`, `econ.js` and `worksite.js` (it names `SM`, `TLINE`, `smNext`, `EC`, `pay`, `sink`, `wsBoard`, `wsDraw`, `wsChip`) and **before** `e2-wiring.js` runs seeding. It registers itself; no lines are needed in `e2-wiring.js`.
2. Registers: `dawn/ore` (order 12, between smith 10 and paver 20), `hour/ore-pay` at 17 (order 60, after payday), `tick/ore-forge` (45), `frame/ore-visual`, `agent.job/ore` (15, after smith), `filter work.time/ore-wear` (60, after `tools`), `sub world.seeded`, and `OORT.save.register('ore', ...)` (order 56). Needs engine 0.3.0 for save; without `OORT.save` it just skips it.
3. Streams: `ore` (richness, veins) and `foundational` (Bloomery roll), plus `orewalk` for visual offsets. The engine's rng section does not survive a save today (see the QA pass below), so ore.js saves the 'ore' and 'orewalk' states itself.

## What it does

- **Veins.** On `world.seeded`: richness R 0.5 to 1.8, one iron vein of 300 to 900 ore on the lowest slot. Every 500 blocks of `ST.mined` rolls iron at 0.25R and copper at 0.12R (400 to 1,200, log-normal). Deep Seam opens when any quarrier has `tier>=2`. Red Seam: a Torrent (`step(omen.f)===3`) once the Bloomery has smelted 30 bars, 15 percent, once a game. **Deliberate change from the design:** the page said "never before day 60"; that is a day-number trigger, so it is a state gate instead.
- **Miners** (`a.miner`, a quarrier sub-role), capped at 25 percent of quarriers (one under 12), never when stone cover is under 1.0. They mine at 0.6x with a Bronze pick and need a Steel pick for the Deep Seam. Extra 1 dr a day comes from the quarry till.
- **Bloomery** is chosen at dawn from the 16.2b rule (6 percent + 5 percent per eligible dawn, pity at 16, weighted by recent imports), or forced by the 8-day stall guard. It then raises over about 8 days using 2,400 bricks and 60 planks, paid by the Hearth Fund. Smelter and stoker are flags on a mason and a porter; the collier is a flag on a cutter.
- **Smelting** runs one batch a day (3 ore + 2 charcoal + 0.1 flux block per bar, 12 bars; copper 3 ore + 1 charcoal; scrap re-smelts bar for bar). Batches stop when bars cover 8 days.
- **Forge.** `smith.js` is untouched. Each dawn-to-dawn `SM.made` increase draws bars from the bar yard first and imports at 1.2x second. Imports feed the stall guard.
- **Wear** by work day (Bronze 20, Iron 40, Steel 80): worn is 0.9x, at twice its life a tool breaks and returns scrap, replaced from the till (needs 8 days of wages) or a spare, else 0.5x.
- **Prices** (cost plus, cover clamp 0.75 to 1.5, 4 percent a day) in `OR.P`. Coin is conserved: tools of the bar chain move coin between tills; only imports are sunk. Two tills are added (`EC.till.bloom`, `EC.till.char`), funded from the Crown Chest.

## Fallbacks

Shareable build: procedural vein groups (host boulder plus nuggets, 5 stages), clamp mound, and the Bloomery from `OortModels.build('BLOOMERY')` when `OortModels` is loaded, else boxes. Private build: when `PK.ok` it swaps in `quarry.ore.<iron|copper>.s0..s4` and `quarry.orechunk.*` (the shareable group shows first, then is replaced).

## Hooks the module exposes (`window.OREX`)

`card(kind, vein)`, `cardAt(x, z)` for the hover system (7.1), `chain()` for the chain view (7.2), `ironwork(bars)` for gates, lifts and doors, `steelGate()`, `trowelM(a)`, `eligible()`, `setExternal(true)` (turn off the module's own Bloomery roll if the layout engine takes over 16.2b), `forceSite()`, `state()`.

## Small edits the game thread can make later (not required)

- `smith.js` steel: wrap the Steel gate in `OORT.apply('smith.steelOk', ok)`; ore.js already registers the filter (Bloomery built, pop 180, smith arrived).
- Builders: multiply placing speed by `OREX.trowelM(a)`.
- Add `miner`, `smelter`, `stoker`, `collier` titles to `JT` (the roles are sub-roles, so `a.job` is unchanged).
- Tally boards (`wsTick`) could add `OR.bl.today` bars.

## Checked here (node, stub world, engine 0.3.0 dist)

10 seeds x 300 days: the Bloomery always appears (day 0 to 6 of the run, which starts mid-game), bars never negative, price step never over 4 percent, coin drift 0, same seed gives the same veins, vein stage matches remaining ore, no miners when stone cover is under 1.0, stall guard forces a site within 8 days when the chance never hits. A THREE stub run (shareable and private paths) throws nothing. **Not tested:** the real game, real routing and agent loop, `OORT.save` load, the real 1,000-day multi-seed run with the full economy (needs the game build).

## Open tuning

`OC` at the top of `ore.js`: basket size 1.4 ore and cut time 9.5 s give about 21 ore a day with walking; stone cover is `ST.rough` over twice the masons (a guess); wind vector for siting; clamp offcuts 1.5 per sawyer a day. Economy rerun (13.7) still not done.

## QA pass, 26 Nov 2026 (pipeline audit thread): changes made in ore.js

- **Miners never worked in today's game.** `agent.job` and `work.time` are E2 extension points that base.html does not have yet (E2 is not adopted). ore.js now wraps `jTick` itself when E2 is absent (it tests `typeof simTime`), the way grain.js does: miners, smelters, stokers and colliers take their turn first, and fresh work timers go through `work.time` (so tool wear counts). Once E2 is adopted the wrap switches itself off.
- **The town stalled.** The smelter flag took the only mason, so no stone was dressed and building stopped (day 49 in a headless run). A sub-role now only takes a worker when the trade has at least 2 plain workers, and is dropped if none would be left.
- **The Bloomery joins the shared 16.2b roll in `src/found.js`** as a candidate `{id:'bloomery', need, forced}`; `orFoundation` still runs the stall guard. Before this change found.js's `OREX.setExternal(true)` switched ore's own roll off and nothing offered the Bloomery, so it could never appear. Without a shared roll (no `FOUND`) ore rolls on its own as before.
- **Stream states are saved in the `ore` section** (`rs`). The engine's `rng` section is overwritten by e4-game.js's own `rng` section (same key), so named streams restarted on every resume. Seen in a save test: a different vein appeared after resume.
- **Stale sub-role flags.** Workers who changed job kept `miner`, `collier` and the rest (19 farmers carried the collier flag by day 160 on seed 11), and the clamp burned whenever anyone held the flag. Flags are now cleared each dawn when the job no longer matches, the clamp needs a collier who is a cutter, and the 4-day dry rule's helpers (smelter and stoker) now actually mine.
