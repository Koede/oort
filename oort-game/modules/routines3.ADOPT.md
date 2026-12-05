# Adopting routines3 (`modules/routines3.js`): dynamic daily plans for townsfolk (5 Dec 2026)

Forest: "more dynamic routines", main game's townsfolk (the top-down sim is a separate thread). Third slice after routines.js and routines2.js, built as a `cfg.slotHook` chain, so no edits to either. Adoption is one file, `src/adopt/routines3.py`: it inlines the module right after routines2's wiring (anchor `window.__RT2=R2}`). Rules kept: purposeful walks only (every change is a new hourly slot walked by the game's own routes, no jitter), every choice is `hash(seed, personId, day, hour, salt)`, no `Math.random`, no day-number triggers (market weekday and payday are derived from the world seed), one walker per house untouched. Names added: `R3f`, `R3`, `window.__RT3`.

## What changes in a day
- **Market days.** One full market a week (weekday from the seed) and a half market three days on. Full day: merchants mind their stalls 8 to 17, half the farmers take produce to market 9 to 11, bakers sell bread there, lunch moves to the stalls, idle townsfolk drift in. Headless: 41 percent of civilians at the market on a full day against 21 percent on an ordinary day.
- **Payday.** One weekday a week (seeded, never a market day): builders, quarriers, farmers stop at the tavern at 17:00 (55 percent, trait scaled), and the evening pull to the tavern doubles.
- **Evenings.** The single free hour after supper is a weighted seeded choice: tavern, plaza, a neighbour's step, a night in, Still Pool bench, cave mouth, Tower view, library. Weights follow season, rain, snow, trait and trade (scholars the library, wardens the gate). Spring and summer evenings run to 21:00 for those who chose to stay out. Over two weeks 90 percent of people use 3 or more places.
- **Lunch.** Tavern, market stalls, home or at the work place, by day.
- **Rest days.** The afternoon becomes one seeded outing: keep the usual table, a view walk, a day of visiting, a day at home, or the market.
- **Errands.** Merchants, scholars and court staff leave their post for an hour about 7 percent of the time (bakery, workshop, gate, temple, Tower). Wardens never. The C-template siesta can become an errand, visit or market trip.
- **Neighbours.** Houses in a 30 m cell share a "step of the night" chosen by hash(cell, day, half-day); visitors stand about round it, its own house sits out front. Place letter `U`.
- **Season and weather.** Winter lie-ins (wake row becomes sleep, 55 percent, not bakers), hot-afternoon siesta in summer, winter evenings at home and tavern, rain empties plaza and views (plaza 16 percent vs 34 dry).
- Untouched: sleep, prayer, meals' timing, torrent, hunger, festivals (nothing here runs on festival days), kids (routines2 households), shopping trips.

## Knobs
`__RT3.cfg`: `on, market, payday, evening, lunch, rest, errands, visits, season, weather, cell, paydayP, errandP, lieinP, dusk`. `__RT3.S.stat` counts every kind of change. The hover card needs nothing new: slots carry a label and a why ("payday", "market day", "neighbours", "rain", "winter", "errand", "rest day"), and `RT.say` already shows them.

## Visual review (headless orbit burst, day 31, noon market day and 20:00 evening)
Found: people stood INSIDE the scrying basin (the K and N fallback point (0,-66) is the basin centre). Fixed here: `places.K` is now a ring 6.4 to 10.5 m round the basin. After: crowd stands round the basin at noon and in the evening, none in the water. Not captured: dusk frame (nobody out at that sample), motion over time, a real tavern. Frames in oort-plan/routines3/.

## Tests
`node oort-game/modules/routines3.test.js` (33 checks: calendar from seed, determinism, market and stall counts, payday, evening variety, season, rain, protected hours, lie-ins, steps, rest-day mix, festival days untouched, errands rare, lunch variety, off switch, no Math.random). `node qa/check.js <build>` passes on the built page.

## Known gaps
- The game has no tavern building: place `N` still falls back to the market unless a lot named tavern, inn or Brass Fish is finished (wiring looks one up). Until then "tavern" crowds mix with the market.
- The step place is a point near a house door, not a seat; no sitting animation beyond `a.sit`.
- Festival prep and a visible "who is hosting" link between houses are not done. Weights are tuning guesses.
