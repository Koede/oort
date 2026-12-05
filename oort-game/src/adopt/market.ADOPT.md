# ADOPT: market (group file src/adopt/market.py)

5 Dec 2026. Forest: "make market stalls in the main game, as well as travel to market stalls. Market stalls should be where goods are traded to households from vendors and specialists."

**What was already there (not rebuilt):** the Market Ring in `bazaar.js` (`BZ.stalls`, sited by foot traffic, one trade per stall, only when someone in town makes the goods), and household shopping and queues in `routines2.js` (`R2`). What was missing: nobody ran the stalls, stalls were open round the clock, goods never ran out, and money went to a generic till.

## What this group adds
- **Vendors.** Each stall gets a seeded vendor: a specialist of the trade (baker, farmer, mason, sawyer) if the town has at least two of them (one always stays at the works), otherwise a civilian stallkeeper (adult `common`, not a child or elder). They walk to the counter (behind it, `spot()`), stand facing the street, and go home or back to work at closing. Job-holders are only taken at a safe point and are reset to `idle` on release (farmers drop their plot claim, as the dawn rebalance does). Hidden or asleep people (`a.y <= -100`) are never picked. Ironmongery has no specialist vendor: the smith stays at the forge (`smTick`), a stallkeeper sells his nails.
- **Market days.** Loafday (`day % 7 === 0`, the same rule as the temple) every stall trades 08:00 to 17:00. Other days only the bread and flour stalls trade, 08:00 to 12:00. Shut stalls say so when the player presses use ("shuttered, opens on Loafday"). The act label flips between "Browse the X stall" and "The X stall is shut".
- **Stock.** Each trading day a stall gets a stock: 6 + 4 per specialist of the trade (cap 24) for specialist trades, 10 otherwise; x1.5 on Loafday. Each sale takes one off; sold out stalls drop out of shoppers' choices and say so to the player.
- **Goods are traded.** Household and player purchases are paid to the vendor (`pay(buyer, vendor, ...)`), at the stall's own goods and prices (`BZT.g`). At closing the vendor pays 40 percent of the day's takings to the trade's till as stock money (`pay(vendor, till)`), so coin goes household, vendor, works. Coin only moves through `pay`, so `ecCheck` still balances. Shop stalls with a dialogue keeper (`s.shop.k`) keep their shop screen when open.
- **Household errands.** One adult per household per day (seeded by household and day) walks to the market at their own seeded hour (`MK.errand`, hooked into `slotHook`): food when the pantry is short, goods on Loafday. Festival days no longer stop shopping (market and festival share the Ring); R2's other rules (workers do not shop, children never go alone, queue of 4, 45 s patience) are untouched.
- **Stalls on busy paths.** `bzSite` also tries radii 34 and 38 m from the Green, but only where the ground in front is already worn to gravel (tread 40). The Ring itself keeps a +10 bonus. `BZ_MAX` goes from 24 to 30.

## Reps (all anchored, each must match once)
`bzBuy` (player goes through `__MKT.browse` first), `bzSite` (radii, roadside rule, Ring bonus), `BZ_MAX`, and four anchors in `routines2.js` text: shop choice (`__MKT.pick`), price (`__MKT.price`), sale hook (`__MKT.sold`), free-slot and need for errands, and the festival guard. Glue is inserted before `OORT.init(...)` so it wraps `wTick` and `jTick` after routines.js and routines2.js have wrapped them.

## Rules kept
No `Math.random`, no new `rnd()`: every pick is `mkH(WORLD_SEED, ...)`. One shopper per house per day. No Brownian jitter: vendors stand, shoppers use R2's queue spots. Save data: nothing new is saved; stall stock and vendor assignment rebuild on the next quarter hour.

## QA
`window.__MKT`: `stat()` (sales, takings, per-stall open/vendor/stock), `isOpen(s)`, `qaOpen(nStalls, extraCommons)` opens the Ring with stalls for every trade at once (the town is too small early on). Probe: run to a Loafday morning, `__MKT.stat()`.

## Not done / guesses
- Stock is per stall; it does not draw down `ST.bread` or the works' output (R2 notes: dawn already deducts bread, a second draw would double count).
- Workers (builders and job-holders) never shop, so a house of only workers never sends a shopper. Allow it by loosening `wk` in R2 slotHook.
- Numbers (windows, stock, 40 percent restock, 10 point Ring bonus) are tuning guesses.
- The other thread adding varied routines may change slot names; `errand` only reads `slot.act` (`sleep`, `pray`, `work` are skipped).
