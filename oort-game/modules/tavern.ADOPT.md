# ADOPT: Taverns, the Brass Fish first (modules/tavern.js, 5 Dec 2026)

Forest: "a tavern for townsfolk", named **The Brass Fish**; more taverns when the town is big enough. Wired by `src/adopt/tavern.py` (one file). Test: `OORT_ADOPT=./adopt python3 build.py`, `node qa/check.js <build>`, `node modules/tavern.test.js` (45 checks), `qa/tavern-checks.js` and `qa/tavern-orbit.js` (in game).

## What it is
- Up to 4 taverns (`cfg.max`). Tavern 0 is always The Brass Fish: lore says Haddo keeps it, good cakes, a brass fish over the door, barrels, a third odd beam. The keeper is named Haddo (the chosen worker is renamed if nobody holds the name). Later taverns get seeded names (The Drowned Lantern, The Winding Stair, ...), seeded size, roof (clay or teal), sign board, barrels, tables.
- They emerge by need: a plot is staked at 70 percent of the population step, the tavern opens at the step with a seeded jitter (22, 64, 130, 240 people, plus or minus 18 percent) once the Chest can pay (110 dr, float 24). The next one only once the one before stands. No day-number triggers, no Math.random. Payday weekday comes from the seed.
- Site: the Brass Fish at the plaza edge, 30 to 60 m out, beside a footpath when one exists (Forest's choice, 5 Dec). Later taverns where the houses are, away from the others (28 m rule, eased in steps, shared with `window.BT_SITES`).
- Exterior: stone base, plastered taproom, half timbers, tiled gable with dormers, chimney, kitchen wing, porch, lantern posts (glass glows at night), barrels, trestle tables, sign post (a brass fish, others a painted board).
- Interior: pseudo lot through `window.__ENLOTS`, `biz:'tavern'`, laid out by the interiors system as a tavern room. The keeper clone standing inside is the tavern's own keeper (one `rep` in wire-enter's `enKeeper`, skipped quietly if that line changes).

## Trade and stock
- Menu with prices in dr: ale .6, cider .5, Terrace wine 1.2, mead 1.0, stew 1.0, bread .4, Brass Fish cakes .8 (favoured at the Brass Fish), fish supper 1.4, raised pie 1.2. Per-tavern stock, restocked at dawn from the stall purses at 55 percent of the price (the keeper buys stock before paying himself).
- Each dawn settles the evening: townsfolk who stood within 13 m of the door between 16:48 and 23:46 (or at lunch) pay a drink and maybe food from their own coin, plus abstract regulars (14 percent of the town, double on payday) paid from the stall purses. Capacity scales with size. Money only through `pay()`; tills `EC.till['bttavern<i>']` are counted by `ecSum`. 8 percent ale duty to the Chest, upkeep 1 dr, keeper wage 3 dr plus 1 per skill level (short till: wages OWED, capped at 30).
- Player: E at the door buys the day's seeded special (drink and food) and hears gossip; open 11:00 to 24:00.
- Save section `bttavern` (order 75), dawn hook order 69, QA `__TAV.qaOpen(n)`.

## Routines hook
If `window.__RT` exists (routines.js / routines3), the glue wraps `cfg.places.N` so people go to the nearest open tavern door (seeded spread) instead of the market fallback. Chains onto any existing resolver.

## Visual review (headless, seed 3)
Orbit burst of two taverns, daytime plus dusk (lit windows, lanterns, fish sign). Frames in oort-plan/tavern/. Brass Fish looks right; interior reuses the game's tavern room (box furniture in a headless build without the model pack).

## Not done
- Patrons are counted at the door, not seated inside; the interior is the existing tavern room, not a bespoke one with the third beam.
- Gardener wine (gardengoods `find`) still goes to the Crown cellar: taverns have no EC.shops purse.
- Tidewrack keeps its own Wet Anchor shed (tidewrack2.js).
