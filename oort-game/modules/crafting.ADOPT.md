# ADOPT: deep crafting, gathering, the open market and commissions (modules/crafting.js, crafting.data.js, crafting.py)

27 Nov 2026, thread "Build deep crafting and market commissions". Forest's choice: the player's own crafting and gathering is a real system, linked to the economy by an open shared market that player output moves, and commissions from townsfolk and the Court. Forest's Set 1 economy answers were folded in (haggle with skill, carry weight, spoilage for all food, a player-owned-shop thread later, events move prices, wages by job and skill later).

## Files
- `modules/crafting.data.js`: items (weight, shelf life, price), 61 recipes (CR-001..061 from Notion "Content: Craft Recipes and Chains"), 15 workshops, 16 seeded gathering nodes. Read-only tables.
- `modules/crafting.js`: the engine, the book (key B, parchment panel, five pages), save section `crafting` (order 63), dawn hook (order 62), one act at the workbench, one act per gather node, one act at the Market Ring.
- `modules/crafting.py`: build hook. Inlines both files before `OORT.init`, after gardeners.py. One line in build.py: `exec(open('/mnt/project-files/oort-game/modules/crafting.py',encoding='utf8').read())  # crafting`, right after the gardeners.py line.
- `modules/crafting.test.js`: 282 headless checks (tables, carry weight, craft and collect, seeded outputs, market price and day cap, market dawn, spoilage, haggle, commissions, gathering seasons and regrow, events, save round trip, old and bad saves, every tab renders).
- `modules/crafting.browser-test.js`: real-build smoke (needs qa/lib.js).

## Economy rules (all numbers are guesses; see the data file)
- Coin moves only through the econ's `pay()`. Market till is `EC.till.market`, float 200 dr lent from the Crown Chest when it holds plenty. Coin is conserved (checked in the real build, after gather, craft, sell and 6000 sim steps).
- Market: sells at 72 percent of the posted price times a supply multiplier (cover against 10 days of townsfolk demand, clamped 0.8 to 1.25), times event and flow multipliers (Torrent: food and light x1.2, cloth and brass x0.85). Daily sale cap 60 dr, +30 per trade level.
- Townsfolk buy from the shared market stock at dawn, which repays the till. Food spoils (daily loaf 3 days, small ale 8, fish 2, flour 40, tallow candle 60).
- Carry weight: 40 kg base, +20 with the porter's yoke. Walking slows from 75 percent load to x0.6 at full.
- Skills: Apprentice, Journeyman (30 xp), Master (120 xp), per line (masonry, carpentry, glass, brass, cloth, food, light, trade). Trade skill raises haggle odds and the daily sale cap.
- Haggle: seeded by world seed, item and day (`hsh`), one per item per day, win chance 35 percent plus 12 per trade level (cap 80), win is 5 to 10 percent off the posted price by tier.
- Benches: one job per workshop, up to five jobs. Rent and hired hands are paid from the player's purse (hands at the price-page wage, scaled 0.9 to 1.25 by a seeded skill). Output quality ("fine") is seeded.
- Notice board: up to 4 commissions, made from items the player can craft with open workshops. Townsfolk pay from their own purse when they can afford it, otherwise the Steward pays from the hearth. Court orders (chance 20 percent, 45 once the royal Court sits) pay from the Crown Chest, 1.45 times premium. Early delivery pays 10 percent extra.
- Events: `CRAFT.event(sel, mult, days, why)` moves prices of an item id or category; `CRAFT.price(id)`, `CRAFT.skill(name)` and `CRAFT.inv` (add, take, count) are the hooks the caravans thread reads.

## Wiring the core thread needs
1. build.py: the one exec line above.
2. Workbench act and Market Ring act are added by the module itself (`acts.push`). Nothing else.
3. The Market Ring act needs `BZC` (bazaar.js) if present; otherwise it uses (0,-66).
4. Keys: B opens the book, Esc or B closes, 1 to 5 turn pages. Settings lists no B today; check settings.js does not use KeyB.


## Own workshop plot (Forest, 27 Nov: "Bench plus own workshop plot")
- The Hall bench stays as the default. `CRAFT.claimPlot()` buys a plot for 300 dr (cfg.plotCost), paid from the player's purse to the Hearth Fund through `pay()`. It needs a town of 60 people (cfg.plotMinPop) and free ground found by a seeded search 24 to 42 m from the Hall (`CRAFT.plotSite()`, through `landOk`).
- The plot bench is its own job slot (the Hall bench and the plot bench can run one job each). It runs any recipe whose workshop line the player has reached, costs 0.2 dr an hour rent (cfg.plotRent), hires no hands, and adds 25 kg of carry (cfg.plotCap).
- Craft page: "Claim a plot" button, then "Hall bench" and "Your plot bench" toggles. Save section `crafting` stores `plot` ({x,z,t}); older saves load with no plot.
- Tested: 299 checks in crafting.test.js (claim paid and conserved, refused when poor or small town, carry bonus, own bench rent and no hands, skill gate on the own bench, two jobs at once, save round trip, bad plot data). Browser smoke on the scratch build still passes with coin conserved.
- Not done: the plot is a logical bench, not a built workshop on the map. Placing a bench model and a plot marker waits on the layout and the core thread.

## Open
- Hall workbench position is the Hall office plus 2.4 m (a placeholder until a bench model exists). The workshop buildings are not enterable yet, so gathering and crafting use the one Hall bench and the nodes.
- The price check: 2 cypress planks sold for 7 drips at the start, so prices are low; this is the first tuning pass for the econ thread.
- Not yet: player-owned shops (own thread), caravans (own thread, reads the hooks above), smuggling (own thread), famine and windfall events beyond the hook, town wages by skill (econ thread).
- Not tested in a browser playtest of the UI itself (only the engine and the page-level smoke).
