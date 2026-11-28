# ADOPT: upgrades (`modules/upgrades.js`)

27 Nov 2026, thread "Add building upgrade tiers and disaster damage". Test: `node modules/upgrades.test.js` (30 checks, all pass). Private build only. No edits to `build.py` or `src/`.

## What it does
- **Tiers 0 to 3** (Plain, Kept, Fine, Grand) for houses and shops only. Town Hall, temples, castle, walls, gates, towers, shrines and pools are excluded (hallup.py, exterior and castle own them).
- **Costs (TG)**: tier 1 = 140 dr and 6 crew hours; tier 2 = 420 dr and 14 hours, needs 20 people in town; tier 3 = 1,100 dr and 30 hours, needs 60 people.
- **Damage comes only from disasters.** `damageOf` reads `DIS.save().b[id].st`: `scorched` or `flooded` = damage 1, `ruin` = damage 2. Nothing reads age. A damaged building cannot be upgraded until disasters.js repairs it.
- **Look for the exterior module**: `UPG.look(L)` returns a plain object (tier, shutters, lantern, extra chimney, dormer, roof trim, lintel, trim colour, boarded, soot, rubble, wet line). Deterministic per stable id and tier, from `hash(WORLD_SEED, id, tier, pick)`.
- **Save**: section `upgrades`, version 1, keyed by stable id. Migrate 0 gives every building tier 0. A bad tier value is ignored.

## Wiring (core thread)
- Inline after disasters.js and exterior.js. The game wiring block sets `UPG.ENV.seed` and `UPG.ENV.disasterSave`, then registers the save section (order 81) and sets `window.__UPG`.
- Call `UPG.check(L,{funds,pop,dis})` to show the price, then `UPG.upgrade(L,{funds,pop,dis,emit})`. The caller takes the coin, queues the crew hours, and emits `building.upgraded` (the module also returns the event payload).
- Exterior thread (or whoever owns `dressing`/`exterior`): read `UPG.look(L)` and apply the change. The module never touches meshes.

## Not in this module
- **Repair**: disasters.js owns repair jobs (`finishJob` 'repair'). Do not write `S.b` from here.
- **Demolish with refund** (70 percent bricks, 90 percent planks, never foundational): demolish.js owns it. Foundational buildings are excluded from upgrades by the name filter.
- **Visible meshes**: the exterior module applies `look()`.

## Known gaps
- Only tested headless. Costs are TG and need econ's price table.
- `eligible` is a name and kind regex. If the core gets a clean building taxonomy, swap in that check.
