# ADOPT: Inn (modules/inn.js, issue #52)

3 Dec 2026, issue #52. One of four new building modules, wired by `src/adopt/bldtypes.py`. No edits to `src/` or `build.py`.

## What it is
Lodging for travellers, with a bed tax. A two-storey inn on a seeded lot between the plaza and the Diviners' Gate. Staked plot until the town is big enough, then the inn. An innkeeper is taken on. Travellers take beds each dawn. The Crown takes a bed tax. The player can rent the fifth bed at night and sleep until first light.

## Lot (seeded, organic)
Same chooser as the workshop (`hash(WORLD_SEED, 'inn', i)`, 520 candidates, dry, off solid cells and footpaths, reachable by A*, 5 m clear of lots), centred half way between the plaza and the gate (6 to 46 m round that point), scored for a footpath 6 m off, near other buildings, away from the Ring. Door to the nearest footpath. Stored in the save.

## Exterior
Footprint 12.8 by 9.6 m. Stone ground floor with quoins and base course, jettied timber-framed upper floor on brackets, steep teal-tile gable with two dormers, two stone chimneys with clay pots, stone door hood with a small tile roof, lantern posts at the door (glow at night), hanging sign painted in canvas with the inn's seeded name (it sways), benches and barrels, a lean-to for horses with trough and hay. Merged by material (`bake`). No shadow maps.

## Interior
Pseudo lot through `window.__ENLOTS` (`biz:'inn'`), laid out as a `tavern` room by the interiors system. Checked: enter and leave.

## Economy (money only through pay())
- Opens at population 18 and a Chest of 5 days of payroll plus 140 dr. The Crown pays the Mason's Yard till 140 dr and lends the inn till 30 dr float.
- Till: `EC.till['btinn']` (counted by `ecSum`).
- Innkeeper: first free adult by `hash(seed, name)`. Wage 6 dr a day plus 2 per skill level (seeded trait, +1 per 20 days). Short till: wage OWED, paid back first.
- Guests: each dawn, 4 guest beds at most. Arrivals are half of the pilgrims the econ's gate valve counted at the last payday (`EC.pil`) plus a seeded 0 to 3. A bed is 4 dr a night. A guest's coin is a `pay()` from one of the stall purses (`EC.shops`, where the pilgrim valve puts that coin), so nothing is minted. A haggler (35 percent, seeded per guest and day) asks 10 to 20 percent off; the keeper's skill decides whether it holds.
- Bed tax: 1 dr per bed let, till to Chest, "Bed tax: <inn>" (`cfg.bedTax`; set 0 to switch off). Upkeep 1 dr a day.
- Player: by day, E gives the inn's line and the beds free. At night (19:00 to 05:00) E rents the fifth bed (4 dr, seeded haggle per day, tax paid too) and moves the clock to 05:10 through `OORT.clock.setT` only (the dawn roll then fires in the normal sim).

## Ledger line
`OORT.cause.log({sys:'bldtypes', kind:'inn'})`, for example "The Quiet Oar: 4 of 4 guest beds let, 16 dr taken, bed tax 4 dr, wage 8 dr."

## Save
Section `btinn` (order 72, version 1): site, open, name, keeper, guests, stats, owed, lastDay, slept. Tolerates empty or partial data.

## Wiring
Nothing to edit in the core. Glue registers the dawn hook (order 68), save section, E act at the door, interiors hook. QA only: `__BT.qaOpen()`.

## Not done
- Guests do not walk: they are counted, not placed in the rooms. The innkeeper is abstract.
- Sleeping does not heal or change mood (no hook for that in the sim today).

## Spacing (45 m)
No two of the four new sites (workshop, inn, shrine, market) may be closer than 45 m. `choose` skips any candidate within 45 m of an entry in the shared list `window.BT_SITES` ({x,z}, created if missing). `pickSite` registers the chosen site once (one entry per module); `load` registers a resumed site, and `reset` removes the entry. Order matters: picks are made in glue order (workshop, inn, shrine, market via `placeAll`), so later modules avoid earlier ones; the order is fixed and the result stays deterministic for a seed. On resume, loaded sites register first, then any missing site is picked.
