# Pack model usage audit (26 Nov 2026, build thread helper)

Read-only audit of which private-pack models the game uses, and where stand-ins remain. Counts: 59 non-superseded top-level assets (plus 302 mega pieces); mkpack ships 29 plus 8 mega houses; code draws 26.

## Split of the work
- **Model thread (src/pack.js, src/mkpack.py):** items A1 to A8.
- **Build thread (modules: fishing.js, ore.js, seasons.js, smith.js, temple.js, grain.js, worksite.js):** items B1 to B6.

## A. pack.js / mkpack.py
- A1. prop.coin.heap is shipped, never drawn: put it by the Crown Chest or a market till.
- A2. char.body.male/female shipped, never drawn: drop from `want` unless an outfit pass is planned.
- A3. Lamps: base.html:164 `lamp()` (post plus glass box, about 150 lamps): swap for merchant Lamp1 / Lantern1 or decor lamp via pack.js, hiding the H/G instances in place (as pkQuiet does).
- A4. Smithy: smith.js:11-15 forge boxes, anvil, coal, rack: merchant Furnace, FurnaceCoals, FurnaceCore, WeaponRack, ArmorStand; weapons.pack Gladius, Katana; prop.swords (ship it).
- A5. Material heaps (polish.js:96-108, base.html:277-290): quarry chip/pebble, nature.cozy.kit LogStack, merchant Boxes/SuppliesBox. Ship nature.cozy.kit.
- A6. Stalls and shelves: decor crystal_ball.1 (seer stall), books and lutes (Town Hall shelves), fish_fillet and cooked_fish (fish stalls).
- A7. Tools in hand (worksite.js:5-12): mining.kit Pickaxe, Hammer, Axe, Saw.
- A8. Ground cover: nature.mushrooms.kit, nature.flower.blue_tulips, nature.lowpoly.kit near trees and paths (instanced, budget-checked).

## B. modules (build thread)
- B1. Ship nature.seasonal.rocks; seasons.js looks them up but they are not in the shipped index.
- B2. Fish: animal.fish plus fish.swim.js replace the cylinder shoals (fishing.js:252).
- B3. Leviathan: REMOVED 27 Nov 2026 at Forest's request. creature.sea_leviathan is no longer wired or listed (src/wire-fishing.js and src/mkpack.py once the core thread applies its edits).
- B4. Tin ore: quarry.ore tin is shipped but ore.js maps only copper and iron.
- B5. Grain stack and fields (grain.js:225, :101): merchant Sack, FarmPlants, FencePost.
- B6. Temple benches (temple.js:158): merchant Stool or a bench model.

## Not usable
No .uasset in the pack (Bergs, Topa, Grian unread). village.slavic (361k tris) needs decimation. Mega pieces have unverified facing; mega houses are untextured slabs.
