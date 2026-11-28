# Adopting the grain chain (`modules/grain.js`) for the game code thread

26 Nov 2026. Implements Living World Spec 11A.3a (the windmill grain chain) and the layout "Producer adjacency" rule. One file, no edits to `oort-game/src` or `build.py` from this thread. Every number is a tuning guess.

## One line to add to build.py

Inline the module after the E4 block, just before the seeding marker. The marker text `// ---------- seed the city ----------` now also appears inside a comment of `e4-game.js`, so `rep()` (which asserts one match) will fail. Use the last occurrence:

```python
_m='// ---------- seed the city ----------';_i=s.rindex(_m)
s=s[:_i]+open('modules/grain.js',encoding='utf8').read()+'\n'+s[_i:]
```

That is all. Tested on today's `build.py` output (E0, E1, E4, QoL, Pack, no E2). It also works after E2: it does not use the game-side E2 extension points, only `OORT.on` phases that the engine already runs.

## What it does

The chain in game units: 1 sack of grain (`ST.wheat`) = 2 flour (`ST.flour`) = 4 loaves (`ST.bread`), the ratios the game already used.

| Step | Now |
| --- | --- |
| Plot | Farmers reap as before, then carry the sack to the **grain drop** (a tarp stack by the first field, then the Granary). Farmers wait when the store is full. |
| Grain store | `ST.wheat`. Capacity 150 sacks (the tarp stack) plus 3,000 per Granary (12,000 loaf-equivalents). Spoils 0.05 percent a day, doubled while `GN.moist` is above 0.6 (nothing sets it yet; the seasons thread can). Overflow is sold at 0.5 of base price through `mint()`. |
| Quern | Before a windmill: 30 loaves a day at the oven, any wind. Standby afterwards, only when flour is under a third of target. |
| Windmill | The tower on the cliff stands from day one but its sails are **not hung**. The foundational roll hangs them. Then `grind per day = 400 x windFactor`, `windFactor = 0.3 + 1.4 x wind` clamped 0 to 1.6, stalls below wind 0.10 and locks above 0.9 (sails furled). No miller: 0.4 speed. (Spec numbers are 800 and 60 for 2 loaves a person. This game eats 1, so they are halved and "1 mill per 300 people" still holds.) |
| Flour | `ST.flour`. The mills only grind to a target of 3 days of bread. Spoils 0.15 percent a day. |
| Millers | New job `miller` (one per mill, picked by `hmWorker`, paid from the bakery till, `BAND.miller` 7). They carry sacks from the drop up the mill lane, which wears the lane. |
| Bakers | Carry flour from the nearest mill (the quern at the oven before a mill), bake, stop at 5 days of bread cover. |

Wind is seeded weather, a pure function of `WORLD_SEED` and the clock `T`, so it needs no save: weeks of Still (0.10), Light/Steady, Swift and Gale, a day jitter, an afternoon swell, and a 30 percent chance of a lock day in a Gale week. The sails turn toward the smoothed wind direction and spin with wind strength. Flour dust puffs at the mill door when it grinds, sacks stack up in the granary with its fill, and a tally board beside the mill ("The Mill") shows wind, grain, flour, bread and, when the chain stalls, where (spec rule 5, `GN.why`).

## Growth: seeded and emergent, no day numbers

Foundational buildings follow layout 16.2b exactly: eligibility from city state, then `p = min(1, 6% + 5% x n)` where `n` counts ordinary buildings started (`lots.length`) while something was eligible, pity cap 16, stall guard 8 dawns, rolls on the named stream `OORT.rng('foundational')`, weighted by need times days waited. A roll happens only when another building was started since the last dawn.

| Building | Foundational? | Eligible when |
| --- | --- | --- |
| Windmill (the tower on the cliff first, then further mills) | yes | population above 90 percent of what bread feeds (quern 30 plus 304 per hung mill). Hanging the first sails also queues two fields. |
| Granary | yes | population 60 or more and a bread shortfall seen twice (`GN.short`); further granaries when a store sits above 85 percent for 3 dawns and population is 200 or more |
| Field (one plot) | ordinary | queued by the first windmill, then population above 90 percent of plots x 40 |
| Bakehouse (oven) | ordinary | bakers above 3 per oven, and a mill is hung |
| Masons' banker shed and lodging | ordinary | 2 masons, a quarrier, population 20 or more; seeded 30 percent a dawn, forced after 8 dawns |

Every site is chosen by `gnSite`: random candidates around the sources, rejected on slope, existing lots, paths and the 6-per-source cluster cap, scored `2 x affinity + 1.5 x adjacency + neighbours + flatness + 0.6 x random`, the top three rescored on the real A* walk. Adjacency is `exp(-d/L)` with L from the table (bakers 35 m to mills, granaries and fields; millers 40 and farmers 30 to fields; masons 40 and quarriers 30 to the quarry; sawyers 35; smith 50). New mills prefer convex ground near the Windmill Plateau. The sources are the real ones (`plots`, mills, `QW`).

`GN.adj(trade, x, z)` and `GN.adjBias(trade)` are exported. Pass `GN.adjBias('baker')` as the `bias` of `findSite(rad, bias)` (its score adds `bias x 0.01`, so this is the 1.5 of the layout) when other code sites a lot for a trade.

Buildings are **built**, not dropped: each stage draws dressed stone and beams from `ST` (and pays the yard and sawpit tills from the Crown Chest by IOU, like site deliveries), then takes days of work. Up to two builders are detached from their lots, walk to the site and work it (`bTick` wrapper); with nobody there it crawls at 0.15 speed. Scaffold poles show while it rises and each stage appears at 40 percent.

With a banker shed standing, quarriers haul rough blocks to it (a few steps), masons dress there and wheel dressed stone to the yard in batches of 144. The yard stays the store and the dressing yard for finished stone, as the design says.

## What the module changes in the running game

- `jTick`, `bTick`, `hmWorker` and `ecPayer` are wrapped by assignment (function declarations; same pattern as `blueprint` and `person` in `e4-game.js`). Farmers, bakers, millers (and quarriers and masons once a banker exists) are handled by the module. Everything else falls through.
- The legacy mill step (`if(ST.wheat>=1&&(millT+=dt)>5){...}` in `simStep`) is disabled by pinning `millT` to a huge negative number every tick. It can be deleted from `base.html` when convenient.
- The base per-frame sail spin `ML.s.rotation.z+=dt*(ST.wheat>=1?1.1:.3)` still runs. The module overwrites the rotation every frame, so it is harmless but can wobble by a fraction of a degree. Delete it when convenient.
- `ML.s` (the base sails) are hidden until the first windmill is commissioned. `hmFull` is no longer consulted for farmers; their rule is "store full".

## Save and load

`OORT.save.register('grain', ...)` stores the building list (plain data, views are rebuilt), foundational counters, shortfall count, the `grain` rng state and the stack site. Wind needs no save. Resume rebuilds fields in the saved order, so `plots` indices match the agents' saved plot refs only if the grain section loads before agents (order 57 is after econ 50 to qol 55; if agents restore later than that, it is fine; if earlier, `a.plot` for plots beyond the first 8 can dangle and needs a check). Not tested live: I ran no save and resume through the real engine.

## Tests

`modules/test-grain.js` (copy beside the built html and `test/three.min.js`; `node test-grain.js <days> <seed>`) runs fast days, prints one line per change, shoots each finished building, and lists page errors. `window.__GN` exposes `GN`, `GNC`, `GNS`, `gnWindAt`, `gnWF`, `gnSite`, `gnDawn`.

## Known gaps

- No seasons or moisture yet: `GN.moist` is 0 until the seasons thread sets it. Torrent closure of outdoor carrying (spec rule 7) is only the sail lock, not a carry stop.
- Millers' sack carrying wears the mill lane but there is no cart or Cart Horse. No bread-price tooltip yet: `GN.why` is there for it.
- The Granary spoils and sells through the existing valve at the barn rate only; no relief or hunger link beyond the shortfall count.
- Fields are single plots on flat meadow; the terrace fields above 6 m are not modelled.
- Eligibility for further mills uses `pop >= 0.9 x feeds`, so the 8-mill cap (`GNC.millMax`) is reached at about 2,400 people.

## QA pass, 26 Nov 2026 (pipeline audit thread): changes made in grain.js

- The `jTick` wrapper no longer takes ore.js miners and smelters (`a.miner`, `a.smelter`) once the banker shed stands.
- When a shared roll is present (`src/found.js` declares `FOUND`), the windmill and granary join it (filter `foundational.eligible`, handler `foundational.start`); grain still counts its 8-dawn stall guard and passes it as `forced`. Without it, grain rolls on its own as before. Before this change grain kept rolling on its own next to found.js, so two rolls ran on one stream.
- Headless check (3 seeds, 160 days): bread stays at about 5 days of cover (about 800 for 160 people) instead of the 8,500 loaves the base game piles up by day 81.
