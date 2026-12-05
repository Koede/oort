# ADOPT: Trades (artisans, artificers, divinators)

5 Dec 2026, Forest: "other professions and artisans, including artificers and divinators", with buildings, supplies, role in society and customer base. Design: `oort-plan/TRADES.md` (chain table). Wiring: `src/adopt/trades.py` only; no edit to `src/`, `build.py` or other groups.

## Files
- `modules/trades.js` engine (TRADES). `trades.artificers.js` (artificer, lensgrinder, bellfounder, gemcutter), `trades.divinators.js` (Scrying House), `trades.artisans.js` (potter, weaver, dyer, cooper, glassblower, bookbinder, chandler, tanner, ropewalker; 13 new goods). 14 trades.
- `modules/trades.test.js`: `node modules/trades.test.js` (headless mock game, 44 checks: openings, supplier chains, money conserved, one job per person, save round trip, same seed same town, no Math.random).

## Behaviour
- A trade is data. Each has a lot on a seeded plot beside a footpath (stakes first, then the building when population, a named supplier trade, a smithy where required, and 5 days of Chest plus the build cost allow). Further workshops open every `per` population, up to `max`. No day numbers.
- Daily: the worker (one job per person, wage 4 to 8 dr plus 2 per skill level) makes 1 to 3 goods. Inputs come from another trade's stock first (paid at market price into that till), else town stores (raw goods, 55 percent of price), else imports (1.3 times, to the Chest). Short of coin or waiting on a supplier shows in the ledger line.
- Customers: households with coin (seeded visit chance, haggling), the Steward for building crews (Hearth Fund), the Crown and Court (Chest), the Tower (Chest). Divinators also sell readings (2 dr, burns a candle and a divining coin). Leftovers are readable by market stalls through `OORT.trades.stockOf(id)`, `takeStock(id, paid)` and `vendors()`.
- Player: E at a workshop door buys the first good on the bench, or a reading at a Scrying House.
- Money only through pay(); tills are `EC.till['trade-<id>-<k>']`. Save section `trades` (order 76).
- Artificer needs the smithy (`SM.arrived && SM.built`); lensgrinder needs a glassblower; dyer needs a weaver.

## Checked
Build with `OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js`: all checks passed. Visual review: hero frames of all 14 trades, 36-frame orbit bursts on artificer, Scrying House and others, dusk frames (windows and pool glow).

## Not done / follow-ups
- No apprentices and no walking routine for workers (like the Workshop worker); the interior shows the nearest townsperson as keeper.
- PR 194 market vendors are not merged in this base: wire `OORT.trades.vendors()` into its vendor list when both are in.
- Reading text is a plain verse; set `TRADES.ENV.reading(shop)` to return a divine.js card text.
- Sites can land far from the plaza when the cliffs leave no flat ground nearby (up to about 150 m in the QA world with all 14 forced open at once).
- Automatons (hodling, mule) belong to the artificer design page and are not built here. All prices and thresholds are tuning guesses.
