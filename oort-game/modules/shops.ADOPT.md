# ADOPT: player-owned stalls and shops (modules/shops.js, shops.py, shops.test.js)

27 Nov 2026, thread "Add player-owned shops". Forest chose player-owned shops. This module sits on the crafting market (crafting.js, CRAFT hooks) and makes the player a market trader: take a pitch, stock it, set prices, and townsfolk buy from it at dawn.

## Files
- `modules/shops.js`: the engine and a parchment panel. Wrapped in `const SHOPS=(function(){...})()`. Reads CRAFT as a global when inlined, or `require('./crafting.js')` under node.
- `modules/shops.py`: build hook. Inlines shops.js before `OORT.init`, after crafting.py. One line in build.py, right after the crafting.py exec line: `exec(open('/mnt/project-files/oort-game/modules/shops.py',encoding='utf8').read())  # shops`
- `modules/shops.test.js`: 114 headless checks (run: `node oort-game/modules/shops.test.js`).
- `modules/shops.browser-test.js`: real-build check (needs qa/lib.js): 12 acts, claim, stock, panel, 8000 sim steps of dawn sales and haggling, `ecSum` conserved, save round trip. Run: `OORT_HTML=<built.html> node modules/shops.browser-test.js`. It passed on a scratch build of the current src (16 sales, 6 haggles held, 7 cut, coin conserved).

## What the player can do
- Take a pitch. Twelve pitches: eight stalls on a ring 14 m round the Market Ring centre (`ST-01..08`, 22.5 degrees off the three gate-mouth axes), four shop units 9 m out (`SH-01..04`). Everything is inside the 18 m pavement, so the Bazaar's own stalls (18 to 30 m out) cannot land on a pitch, and the three gate mouths stay clear (tested). Licence 60 dr for a stall, 400 dr for a shop unit, paid to the Crown Chest. Up to four pitches at once.
- Name the sign (30 characters, markup stripped). Default names are seeded from the world seed and the pitch id.
- Stock from the pack. Goods from a craft are already in the pack (CRAFT.inv), so stocking from the pack covers both. Stocking moves freshness and quality with the lot, and carry weight drops.
- Set a price as a markup on the open Market price (`CRAFT.price`, so market events and supply move it too). Markup runs 0.5 to 2.5, in steps of 0.1.
- Take back goods to the pack. The lot keeps its age, so a shelf cannot freshen food.
- Take the takings from the till to the purse.

## Townsfolk at dawn
- Each townsperson with coin has a seeded chance (10 percent) to walk to one shop with stock. The shop is picked by seed. They buy one unit of one seeded good.
- They buy only if the markup price is no more than 1.2 times the Market price, and they can pay. The fairness test uses the unrounded markup.
- Haggling (seeded per person and day): 40 percent of buyers haggle for 5 to 10 percent off. The keeper holds the price with chance 35 percent plus 12 per trade level (CRAFT.skill('trade')); otherwise the discount applies, never below half the Market price. `stats.held` and `stats.cut` count the outcomes.
- Each shop takes at most 5 sales a day and at most 120 dr a day, plus 40 dr for each trade level.
- Stale food on the shelf is lost at dawn and counted as spoiled.

## Upkeep and debt
- Each dawn, a stall owes 1 dr and a shop unit owes 3 dr (guesses; the upkeep figure is open in economy conflict C1). Upkeep comes out of the till first, then the purse, to the Crown Chest.
- Anything unpaid is OWED. The shop stays open. Nothing is ever repossessed (the design says never bankrupt).

## Coin
- Every coin move is `pay()`: licence (purse to Chest), upkeep (till or purse to Chest), townsfolk purchase (townsperson to till), takings (till to purse). Coin is conserved (checked in the node test across claims, dawn sales, upkeep, debt, takings and spoilage).
- The till is a plain `{n,v}` object. It is registered as `EC.till['pshop:<pitch>']` so the game's `ecSum` counts it (found in the browser run: without this, takings would look like missing coin). The econ's daily tidy then also tithes tills over 800 dr: a quarter of the excess goes to the Crown Chest. The save keeps `till` as a number and `load` re-links it.

## Save and dawn wiring (the module does this itself in `wire()`)
- Dawn hook `O.on('dawn','shops',dawn,{order:63})`, after crafting's dawn at 62. Dawn runs once a day (the same-day guard is a dedupe, not a trigger).
- Save section `shops` (order 64, version 1). `load` accepts an old or empty save (no section), unknown pitches, unknown goods, bad lots, and prices outside the markup range. It keeps at most four pitches.
- Acts: twelve pitch acts pushed onto `acts` at wire time, with live labels ("Your stall: Tallow Cart" or "Empty market pitch ST-03").
- Props: each pitch has a THREE group in the scene: a sign post when empty, a counter with a seeded-colour awning on a stall, a small house on a shop unit. Ownership toggles them. They are plain boxes (no pack models), checked in the scene graph but not yet looked at in a screenshot.

## Wiring the core thread needs
1. build.py: the one exec line above, after crafting.py.
2. Nothing else for the engine. The panel opens from the pitch act.
3. The panel stops all keys while open, except inside its name box, and Escape closes it. Register `shops.js` after `crafting.js` so this stop comes after the crafting book's key handler has seen B. Otherwise B can open the book over the panel.
4. Ring centre: the module reads `BZC` (bazaar.js) for the ring centre, with (0,-66) as the fallback. Pitch positions use `hAt` for height when present.

## Open
- Pitch positions are still computed from the Ring centre, not read from real lots. They are clear of water in the real build (checked), but not checked against the festival floor art or the Ring's centre fixtures.
- Props are box meshes. Swap in pack models when the stall models are chosen.
- Licence and upkeep numbers are guesses. Upkeep is open in economy conflict C1.
- Shop haggling is automatic (the player is away at dawn). A player-present haggle screen is not built.
- Not yet: hired staff at a shop, and reputation effects on sales.
- Naming note for module authors: inside a module closure, helper names shadow game globals when read through a `gv()` lookup. The first browser run found shops' own `agents` helper hiding the game's `agents` array. Shops now uses `buyers`, `wseed`, `today` and `DRv`. `crafting.js` has the same shape with `DR` (harmless today: DR is 10 in econ.js).
