# ADOPT: Workshop (modules/workshop.js, issue #52)

3 Dec 2026, issue #52 "More building types". One of four new modules (workshop, inn, shrine, market). All four are wired by one file, `src/adopt/bldtypes.py`; nothing in `src/` or `build.py` is edited.

## What it is
A crafting workshop that takes a worker. One building on a seeded lot, a stake-and-string plot until the town is big enough, then a modelled workshop. A townsperson becomes its worker, makes tools each dawn, and townsfolk, the building crews and the player buy them at the open Market price.

## Lot (seeded, organic)
- `pickSite()` draws 520 candidates from `hash(WORLD_SEED, 'workshop', i)` around the Mason's Yard (12 to 52 m), keeps the ones that are dry, off every solid cell (lots, Ring, near-water, staging marks), off footpath cells, on gentle ground (rise under 1.1 m), at least 5 m clear of every lot and of the other three new buildings, and that people can walk to from the plaza (the game's A*). The best by score wins: 7 m from a footpath, near other buildings, not on the Ring. A seeded jitter makes towns differ.
- The door faces the nearest footpath (else the plaza), with a seeded turn of up to 0.1 rad. The site is stored in the save, so a resumed game keeps it.
- The glue marks a rotated rectangle round the plot solid (so `findSite`, pioneer trails and paving refuse it) and blocks the walls with rotated strips in `blk`.

## Exterior
Footprint 10.4 by 8 m. Stone plinth that reaches down to the low side, plaster walls with a timber frame, clay-tile gable (texture drawn in canvas, seeded noise), wide double doors, two shuttered windows, a sales hatch with awning, a hoist beam out of the east gable, a lean-to timber store with logs, a bench with anvil and vise on the west, barrels, a grindstone, a ladder, a hanging sign, a chimney. Window glass and the chimney ember glow at night (tinted on the frame hook, no real lights). Static meshes are merged by material (`bake`), so the building is a few draw calls. No shadow maps.

## Interior
`window.__ENLOTS` gets a pseudo lot (`biz:'workshop'`, door on the front face). The interiors system lays it out as a `mason` room (the carpenter's bench set). Checked: walking in, the room opens and the way out works.

## Economy (money only through pay())
- Opens when population is 14 or more and the Chest holds 5 days of payroll plus 90 dr. The Crown pays the Mason's Yard till 90 dr for stone and timber, and lends the workshop till 40 dr of float (Chest to till).
- Till: `EC.till['btworkshop']`, so `ecSum` counts it and the econ save keeps it.
- The worker is the first free adult by `hash(seed, name)` (not a builder, quarrier, farmer, baker or smith). Wage is 6 dr a day plus 2 dr per skill level (0 to 3). Skill is a seeded trait of the person that grows one level per 20 days worked. A short till leaves the wage OWED and it is paid back first; nothing is repossessed.
- Each dawn: the worker makes 1 to 3 tools from the crafting table (trowel, hod, plumb line, chisel, ladder, yoke); materials cost 40 percent of the Market price (till to Chest, "stores"). The Steward buys one tool a day for the building crews from the Hearth Fund at the Market price. Townsfolk with coin buy with a seeded 14 percent chance each; a haggler asks 5 to 10 percent off and the worker's skill decides whether the price holds (seeded per person and day). One tool always stays on the bench for the player. Upkeep 1 dr a day to the Chest.
- Prices are `CRAFT.price(id)` (the open Market price). The player buys a tool at the door (E) through `CRAFT.add`, paying the till.

## Ledger line
`OORT.cause.log({sys:'bldtypes', kind:'workshop'})` at opening and each working dawn, for example "Tinker Bench: 2 made, 3 sold for 15 dr, wage 8 dr."; `BTWORKSHOP.ledger()` returns the same text.

## Save
Section `btworkshop` (order 71, version 1): site, open, name, worker, stock, stats, owed, lastDay. `load` accepts empty or partial data. No section in an old save means a fresh seeded lot and a staked plot.

## Wiring for the core thread
Nothing to edit. The adoption file inlines `workshop.js` before `OORT.init`, fills `BTWORKSHOP.ENV`, subscribes `world.seeded` and `save.resumed`, registers the dawn hook (order 67), the save section, an E act at the door and the interiors hook. QA only: `__BT.qaOpen()` opens all four without the population and coin test.

## Not done
- The worker is abstract: no routine walks them between home and bench (the interior shows the nearest townsperson as keeper).
- The Crafting book's rented benches (CRAFT.WS) are separate from this building.
- Numbers are guesses (see the Forest decisions in the issue report).

## Spacing (45 m)
No two of the four new sites (workshop, inn, shrine, market) may be closer than 45 m. `choose` skips any candidate within 45 m of an entry in the shared list `window.BT_SITES` ({x,z}, created if missing). `pickSite` registers the chosen site once (one entry per module); `load` registers a resumed site, and `reset` removes the entry. Order matters: picks are made in glue order (workshop, inn, shrine, market via `placeAll`), so later modules avoid earlier ones; the order is fixed and the result stays deterministic for a seed. On resume, loaded sites register first, then any missing site is picked.
