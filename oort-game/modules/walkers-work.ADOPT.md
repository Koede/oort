# walkers.js rework: workers spread round their workplace, builders carry real material (ADOPT notes)

27 Nov 2026, thread "Rework NPC walking to workplaces and builders". Forest: "the pathing makes sense but they're not congregating in front of their workplace, the builders still build the new houses by moving real materials".

This changes `modules/walkers.js` in place (the pending "new pathing rules" in the core adoption queue). It is still a pure module with no coin, no randomness outside `hsh(seed, ...)` and no day-number triggers. Nothing here touches money, so the econ `pay()` rule is not involved; if core later pays builders or haulers per trip, do it from the `arrive()` drop and haul branches through `pay()`.

## What was wrong

Measured with `repro.js` logic (now in `walkers.work.test.js` A3), 40 houses, 4 shops, seeds 1 to 4, working hours of days 2 to 4:

| | before | after |
|---|---|---|
| shop workers standing in the 3 rows in front of their own shop | 55% of the work day | 2% |
| shop workers walking | 35% | about 58% |
| shop workers inside their workplace | 0% (no indoors) | about 17% |
| standing people within one cell of a workplace door (average) | 1.70 | 0.12 |
| door cell held by someone standing still | 24% of the time | 2% (0.5% counting only people who have arrived) |
| most people standing round one door | 7 | 4, all of them passing through |

Causes, in order of weight:
1. **Standing spots were a 3-row strip in front of the door, and the door cell itself was one of them.** `spotFor` filled them in id order from the door row outward, so a shop's people stood shoulder to shoulder on its doorstep all day.
2. **Workers had one goal for the whole working day** (their shop's strip), so after one walk in the morning they stood still for about 8 game hours.
3. **Every hauler was sent to the same building in the same clock slot** (all at the depot on even slots, all at shop k on odd slots), so up to 18 haulers converged on one door at once.
4. **The depot's ring overlapped a neighbour's doorstep** (buildings 2 cells apart), so people waiting at the depot stood on a shop door.
5. **Builders never carried anything.** `buildStep` raised a site whenever a builder stood next to it.

## What changed

**Spread (A)**
- `addBuilding`: spots are now a ring one and two cells out on all four sides (25 for a 2x2). No spot within one cell of any door. `doorZone` marks every doorstep in town, and `spotFor` and `freeNear` skip it, so a later neighbour's ring cannot use your doorstep.
- `spotFor(bid, w, fallback, key)`: each walker's preferred spot is hashed from (seed, walker, building, key), so people scatter round the ring. Collisions go round the ring with a coprime stride instead of filling neighbours. `key` changes with the work block, so a worker moves to a new post now and then.
- **Indoors.** A walker whose goal is a building's door steps inside on arrival: it frees its cell, sets `w.inside = building id` and is not drawn or counted for spacing (`closestPair` skips it). It steps out when its plan changes and the door cell is free. Capacity `cfg.inCap` 3 for shops and the depot, `cfg.homeCap` 6 for houses. Everybody sleeps indoors at night.
- **A shop worker's day is a string of 2-hour blocks** (`cfg.block`): inside at the counter (`pInside` 0.45, if there is room), at a post round the building (`pPost` 0.25), or a run to the depot or a house (`runHouse` 0.4 of runs). Seeded per (seed, walker, block).
- **Haulers walk legs, not clock slots**: depot, a shop, depot, the next shop, with only `cfg.haulDwell` 5 s (seeded 75% to 125%) at each end. Half start at a shop, each from its own seeded first shop. `w.goods` is 1 on the way from the depot to a shop (the demo draws a crate).
- `desired(w)` still returns a cell (tests and the demo use it). The full intent is `plan(w)` = `{c, act, b}`; `w.act` and `w.actB` are kept for the hover card or debug view.

**Builders carry material (B)**
- Each new site needs `cfg.siteNeed` 24 units (a unit is a hod of bricks or a beam pair). The depot yard starts with `cfg.depotStock` 48, refills at `cfg.supply` 0.12 units per s from the quarry and woodlot off the map, and holds at most `cfg.depotMax` 200.
- A builder's day, while a site is open: if the site is short (delivered plus what other builders are already bringing is under the need) and the yard has stock, walk to the depot, pick up up to `cfg.hod` 4 units, walk them to the site and put them down. Otherwise stand at a post round the site and build. Builders split over open sites by id.
- `buildStep`: progress only from builders standing at the site with empty hands, and **never above delivered / need**. A site with no material waits. A load still in hand when its site finishes goes to the next site, or back to the yard.
- Books balance: units out of the yard = units in buildings + units still in hands (test B2). `town.dropped` counts every unit put down on a site.

## Tests

- `node walkers.test.js`: the original 11 checks, all pass. One check changed: the hauler check used fixed clock slots, now it counts legs over a day (median at least 4).
- `node walkers.work.test.js`: new. A1 spots ring the building and stay off every doorstep; A2 ten people at one shop take ten spread posts and a worker uses several posts a day; A3 town measure above (front of shop under 10%, doorway held under 2%, never 4 people standing round a door, time inside and walking, capacity never exceeded, no overlaps); B1 empty yard means the site stays at 0%; B2 every unit carried by hand from the yard, walls never ahead of material, nobody carries more than a hod, loads walked along a route; B3 a steady town raises several buildings with carried material over 4 days; C determinism.

## Adopt (core build thread only)

walkers.js is not inlined in the game yet; this replaces the version in the adoption queue, so adopt it exactly as walkers.ADOPT.md says, with these additions:
1. Draw nobody whose `w.inside >= 0` (or park them the way routines.js parks sleepers, at y -400), and show `w.load > 0` with carry.js: `CY.hold(a, 'brick', w.load)` when it turns positive and `CY.drop(a)` when it is 0. Haulers with `w.goods` can use the crate load.
2. If core maps walkers.js sites onto the game's own lots, feed the lot's real material need into `b.need` and keep the yard stock in `ST` (the game's builders already fetch ashlar and beams from the yards in `bTick`, so the live game did not have bug B; this rework brings the new pathing model up to it).
3. Tuning dials: `inCap`, `block`, `pInside`, `pPost`, `runHouse`, `haulDwell`, `siteNeed`, `hod`, `depotStock`, `supply`. Raise `inCap` to 4 for fewer people outdoors; raise `pPost` for more people visible at work.

Not changed: routes, wear, the Lagrangian, growth siting, and the zero-overlap reservation rule. wander.js is untouched.

Demo: the walkers simulation page (version after v8) inlines this walkers.js.
