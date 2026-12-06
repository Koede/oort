# ADOPT: Market hall (modules/market.js, issue #52)

3 Dec 2026, issue #52. One of four new building modules, wired by `src/adopt/bldtypes.py`. No edits to `src/` or `build.py`.

## What it is
A stall hall that uses the existing Market prices. One long hall with six awninged stalls under a deep front arcade, on a seeded lot just outside the Market Ring. It is not the Bazaar: the Ring's open-air stalls (bazaar.js) and the player stalls (shops.js) stay as they are.

## Lot (seeded, organic)
Same chooser (`hash(WORLD_SEED, 'market', i)`, 600 candidates, 30 to 58 m from the Ring centre, dry, clear of the Ring and its stall band, reachable by A*). Scored for a footpath 7 m off, near other buildings, and about 38 m from the centre. Door to the nearest footpath. Saved.

## Exterior
Hall 16.8 by 8.4 m, plus a 2.4 m arcade. Stone base, plaster and timber-frame walls, one long teal-tile gable, a bell turret on the ridge, a front wall with a central door and six serving openings, arcade posts with braces, six striped awnings in seeded colours, counters with goods in the colour of each stall's category (cloth bolts, baskets, crates), a painted MARKET sign, hanging lanterns (glow at night), steps and a cobbled apron, barrels and sacks. Merged by material. No shadow maps.

## Interior
Pseudo lot through `window.__ENLOTS` (`biz:'market'`), laid out as a `grocer` room.

## Economy (money only through pay())
- Opens at population 24 and a Chest of 5 days of payroll plus 120 dr. The Crown pays the Mason's Yard till 120 dr and lends the hall till 30 dr float. Till: `EC.till['btmarket']`.
- Stalls: six, each a seeded category from the crafting table (`CRAFT.ITEM` category: food, cloth, tool, light, brass, glass, timber, brick; wares up to 24 dr) with up to four wares and a seeded markup of -5 to +15 percent on `CRAFT.price(id)` (the open Market price, so supply and events move it).
- Clerk: first free adult by `hash(seed, name)`; wage 8 dr plus 2 per skill level (seeded, +1 per 20 days); short till leaves it OWED.
- Each dawn: every stall pays the Crown a toll of 1 dr; each stall serves 1 to 3 seeded buyers (townsfolk with coin, one purchase each a day); a haggler (40 percent, seeded per person and day) asks 5 to 10 percent off and the clerk's skill decides if the price holds. Each sale buys its stock from the Crown stores at 55 percent of the price (till to Chest). Upkeep 2 dr.
- Player: three featured goods a day (seeded). E buys the next one at the stall price through `CRAFT.add` and tells you the other two prices.

## Ledger line
"The Covered Market: 9 sold across 6 stalls for 44 dr, tolls 6 dr, wage 12 dr." through `OORT.cause.log({sys:'bldtypes', kind:'market'})`.

## Save
Section `btmarket` (order 74, version 1): site, open, name, clerk, stalls, stats, owed, lastDay, pick.

## Wiring
Nothing to edit. Glue registers the dawn hook (order 70), save, E act at the arcade, interiors hook. QA only: `__BT.qaOpen()`.

## Not done
- Stallholders are not people: the stalls are ledger lines, not walkers. Buyers are counted, not routed.
- The hall does not move the open Market price with its own sales (the existing `CRAFT.sell` demand does that).

## Spacing (45 m)
No two of the four new sites (workshop, inn, shrine, market) may be closer than 45 m. `choose` skips any candidate within 45 m of an entry in the shared list `window.BT_SITES` ({x,z}, created if missing). `pickSite` registers the chosen site once (one entry per module); `load` registers a resumed site, and `reset` removes the entry. Order matters: picks are made in glue order (workshop, inn, shrine, market via `placeAll`), so later modules avoid earlier ones; the order is fixed and the result stays deterministic for a seed. On resume, loaded sites register first, then any missing site is picked.
