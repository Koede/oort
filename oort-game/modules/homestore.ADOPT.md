# ADOPT: home store, chest and furniture arrangement (`modules/homestore.js`)

27 Nov 2026, thread "Add player skills, perks and home". Test: `node modules/homestore.test.js` (45 checks, all pass). No edits to `build.py` or `src/`.

## What it does
- **Home tiers** 0 to 3: Cottage (4 x 4 m), Kept House (5 x 4), Fine House (6 x 5), Manor Loft (7 x 6). Upgrade costs 140, 420, 1,100 (TG placeholders). An upgrade keeps every piece.
- **Choose a home**: `HOME.choose(siteId, availableSites)` only accepts a site the caller offers. The site does not change the room.
- **Storage and furniture**: `HOME.buy(kind, pay)` puts a piece in storage (`pay(price)` takes the coin). `HOME.place(kind, x, z, rot)` puts one in the room, snapped to 0.25 m, with a quarter turn (rot 0 to 3). `HOME.move` and `HOME.pick` arrange and return pieces. Rooms reject overlaps and anything outside the walls. Rugs never block.
- Prices use the same dr units as the other modules (hunting.js `price`, crafting.data.js). They are placeholders, not checked against the Notion "Content: Item Price Tables" page, so the econ thread should set them.
- Ten kinds: bed, table, chair, chest, shelf, desk, wardrobe, stove, lamp, rug. Footprints are in metres in `KINDS`. Prices are placeholders.
- **Home chest**: weight limit by tier (200, 400, 700, 1,000 kg). `HOME.stash(id, n, kgOf)` puts items in and stops at the limit. `HOME.fetch(id, n)` takes them out. Storage is the only place a chest's contents live.
- **Carry**: `HOME.carryCap(baseKg, perkKg)` = base plus the PSK perk (see pskills.ADOPT.md). The base is crafting's capacity.
- Save: section `homestore`, version 1. Version 0 gives an empty cottage. A piece that no longer fits its room is kept in storage, never lost. Bad kinds and bad numbers are skipped.

## Wiring (core thread)
1. Inline `homestore.js` after `pskills.js`. Browser global is `window.HOME`.
2. Pass `kgOf` from crafting's ITEM table (`ITEM[id].kg`) for stash and fetch.
3. Register the save section: `OORT.save.register('homestore', {version: HOME.VER, order: 65, save: HOME.save, load: HOME.load, migrate: {0: HOME.migrate[0]}})`.
4. Pay with the econ's `pay()` only, so coin stays conserved (as crafting does). Pass `pay(price)` as the callback.
5. Visible change (the furniture models and the room walls) is for the house/exterior thread. This module never touches meshes. Furniture kinds map to the pack ids in `house/pack/house.furniture.json` when that thread wires them.

## Open (for Forest)
- Furniture prices and room sizes are placeholders. The cost of each tier needs the econ price table.
- Does the chest belong to the home only, or can the player also store at a shop? Not built.
