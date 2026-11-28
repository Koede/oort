# Adopting caravans.js (seasonal caravans and ships, outside traders with rare goods)

Module: `oort-game/modules/caravans.js` (global `CAR`, also `module.exports` under node). Test: `node oort-game/modules/caravans.test.js` (9,800 checks, all pass). Thread: "Add seasonal caravans and outside traders" (cmsg_01Mk8ofR15fJJr33RXVVbe7gMzo5KZxeLv6F31AaeWTE6S).

## What it does
- **Arrivals.** A wait runs down at each dawn, at a rate set by season (harvest fastest, winter slowest), town size (larger towns draw more) and the way in. A caravan comes by road, a ship by the Quay (`FI.quay`). Each visit stays 2 to 4 days (ships 2 to 3). One visitor at a time. Autumn can bring a Grand Caravan (more goods, bigger purse). A town under 14 people gets no visitors, so the tutorial ramp is undisturbed.
- **Way in shut.** Deep snow (`OORT.seasons.u.snow` at 0.75 or more) and a washed-out road shut the road. A storm (`OORT.weather.rain` at 0.8 or more) or winter shuts the sea. If both are shut, the wait waits.
- **Rare goods.** 16 outside items (saffron, silk, sea amber, lens glass, pearl, bronze bell and so on), each with origin cost, weight, rarity, shelf life, season weights and whether it comes by road, sea or both. Prices are cost-plus: origin cost, freight, trader margin (1.15 to 1.4), then events and haggle.
- **Trading.** Trade hours 08:00 to 18:00. Buy one or all, sell one or all. Sales are capped by the trader's purse for the visit. Coin is moved through `EC` (`sink` on the way out, `mint` on the way in), so `ecCheck` holds.
- **Haggle.** One try per good and visit. The outcome is hashed from `WORLD_SEED`, the visit number, the good and the side. A higher haggle skill (`CRAFT.skill('haggle')`) raises the odds. Success moves the price by up to the trader's flexibility; failure hardens it 3 percent.
- **Carry weight and spoilage.** Goods in the player's pack are weighed (cap 40 units in the fallback pack). Food spoils after its shelf life (bread 3 days, smoked fish 14, cheese and ale 20, grain 90). Shelf-life goods drop out at each dawn.
- **Price events.** Famine (food up 80 percent, luxuries a little down, 12 to 20 days), windfall (luxuries and your sales up, 6 to 10 days), glut (food down, 8 to 12 days) and washed-out road (dearer goods, fewer wagons, extra delay). Each event calls `CRAFT.event(item, mult, days)` for every item it moves.
- **Famine relief.** While a famine runs, the Steward buys grain from an arriving visitor with Crown Chest coin, capped at 40 percent of the Chest and 900 dr. The grain goes into bread stores (12 loaves a sack).
- **Camp.** A few cheap procedural meshes: wagons with a stall, or a small ship at the Quay. It rolls in from 06:00 to 08:00 and leaves from 17:00 to 19:00 on the last day.

## Villages (optional, `modules/villages.js`)
- **Shocks.** On each famine or windfall, `VIL.shock('loaf', mult, days, label)` and `VIL.shock('silk', mult, days, label)` run when VIL exists.
- **Routes.** On each arrival, `VIL.routes()` finds the village nearest the visitor's road or Quay. The arrival note names it.
- **Relief.** Famine relief buys barley from village stalls with the Crown Chest's coin (`VIL.take` for the grain, then `pay()` from `EC.chest` into the village purse `EC.shops['VIL-<id>']`). The Chest covers only the rest, sold at the caravan's price and sunk as before. Coin conserved.
- **Village surplus as trade goods.** On arrival, a caravan buys up to two village goods it does not already carry (up to 8 units each, within its purse). The coin is minted into the village purse, because it comes from outside. The goods join the caravan's stock with `src` set to the village name, and the player buys them from the caravan like anything else. Their price is the village price plus freight and a 20 percent margin.
- **Not done.** Village goods that the caravan does not stock are not sold back to a village. Village purses are not checked for overdraft, because `EC.shops` has no limit.

## Adopt (for the core thread, which owns `build.py` and `src/`)
1. **Inline order.** Inline `modules/caravans.js` after `econ.js`, `court.js`, `fishing.js` and `crafting.js` (when it lands), before `// ---------- seed the city ----------`. It reads `EC`, `ST`, `FI`, `OORT`, `THREE`, `scene`, `acts` and `agents` from the closure. Nothing else needs to change.
2. **Self-wiring.** Inside the game closure the file registers itself:
   - `OORT.on('dawn', 'caravans', dawn, {order: 48})`
   - `OORT.save.register('caravans', {version: 1, order: 64, ...})`
   - `OORT.caravans = API` (the panel, buy, sell and haggle are on it)
   - on `world.seeded`: the camp on the frame, and one act "Trade with <trader>" that opens the panel. Nothing to set.
3. **Sites.** Set `CAR.ENV.sites = () => ({road:{x,z,y,ry,from}, quay:{x,z,y,ry,from}})` to the real road and Quay positions. The defaults are placeholders.
4. **Hooks the module reads (all optional).** `CRAFT.event(id, mult, days)` (called on each event), `CRAFT.price(id)` (base price from the crafting market's table), `CRAFT.skill('haggle')`, and `CRAFT.inv` with `add`, `take` and `count` (the player's real pack, which replaces the fallback). Without them, the module runs on its own tables.
5. **Coin.** Sales and buys use `EC.player` and `EC.chest` directly, through `sink` and `mint`. If the crafting thread owns a different purse, set `CAR.ENV.coin`, `take`, `give` and `chest` to match.
6. **Panel.** Parchment-style list, DOM only in the browser. It opens from the act, or with `OORT.caravans.openPanel()`. Keyboard and mouse only, nothing new in the HUD.
7. **Ledger line.** `CAR.ledgerLine()` gives one sentence for the Steward's ledger (L). Add it to `ecLedger()` when the ledger thread next touches it.

## Save
Section `caravans`, version 1, order 64. Holds the visit counter, the open visit (its goods, purse, days left, relief, phase), price events and their days left, the fallback pack, outside coin flows, haggled goods and the short log. `CAR.migrate` accepts a missing or damaged section, drops unknown goods and events, and never sends the visit counter backwards. Tested: a resumed game runs on exactly as the unbroken one for 200 dawns, and ten junk shapes load clean.

## Rules
- No rule reads a day number. Every draw is a hash of `WORLD_SEED` and a stable key (visit number, good, side, event roll). The test shifts the calendar and nothing changes.
- No `Math.random` in the module.
- Seasons come from `OORT.seasons.u.month`, weather from `OORT.weather`, the Quay from `FI.quay`. Each has an `ENV` override for tests.

## Tests (`caravans.test.js`)
- Determinism: same seed, same visits; another seed, different visits; a shifted calendar changes nothing.
- Seasons, snow, storms, the Quay, town size and the minimum population.
- Visits: goods, distinct items, cost-plus prices, purses, Grand Caravans in autumn only.
- Trading: hours, prices in tenth-drips, weight cap, purse cap on sales, coin drift zero across 720 dawns of trading.
- Haggle: seeded, once per good, skill improves the odds (400 seeds).
- Events: famine, windfall, expiry, recovery, `CRAFT.event` calls, relief from the Chest, a poor Chest buys nothing.
- Spoilage, save and migration, the camp meshes, 10 seeds across 4 years with zero coin drift.

## Not done
- **Not run in the game.** Headless only, with stubs for `EC`, `ST`, `FI` and three.js. A scratch build with the real sites and a real night is still needed.
- **Crafting market.** `CRAFT.event`, `CRAFT.price`, `CRAFT.skill` and `CRAFT.inv` are read if present. The crafting thread (cmsg_01Mk8ofR15fJJr33RXVVbe7gQvrcK1rXrssCv9SnXgBUCU) owns the real tables; once it lands, its item names should replace the fallback table here.
- **Smuggling, player shops and tithe wiring** are separate threads, as the coordinator noted. The tithe dial is the Court card, which exists already.
- **Numbers are guesses.** Wait, stay, purse, event lengths, relief cap and carry weight all need Forest's taste.
- **Sales and purchases** use the stub coin in the test. The game's own `EC.player` has to be checked in a scratch build.
