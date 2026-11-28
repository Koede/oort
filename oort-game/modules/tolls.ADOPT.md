# ADOPT: market fees and road tolls (`modules/tolls.js`)

27 Nov 2026. Forest chose the town's income as: the tithe dial, plus market fees on sales, plus tolls on roads. This module is the last two. Thread: "Add road tolls and market fees" (brief from the coordinator).

Files: `modules/tolls.js` (the module), `modules/tolls.test.js` (41 checks, all pass: `node modules/tolls.test.js`). The test runs the real `pay()` text from `src/econ.js`, so coin conservation is checked against the actual function, not a stand-in.

## What it does

**Market fees.** When a buyer buys at a stall, the buyer pays the seller in full (`pay()`), then the seller pays a fee to the Crown Chest out of the takings. Standard rate 5 percent, capped at 10 percent of any one sale, and the rate has a seeded spread of 0.85 to 1.15 per stall (so each stall is a little different, same seed, same town). A short buyer pays what they hold and the fee follows. A broke buyer buys nothing and owes no fee.

**Road tolls.** A crossing of a toll gate costs 1 dr at standard, with the same seeded spread per road. Caravans and villagers pay the Chest. Children, common folk and guides are exempt. The player pays the same rate but their purse is never taken below 5 dr, so the player can always buy bread and walk home. A payer who cannot pay is waived the rest: no debt, nothing minted. `crossing()` always returns `passed: true`. Nothing here blocks passage, takes a life or shuts a shop.

**Court-set rates.** `TOLLS.setCourt(level)` with `lenient` (market 2 percent, roads 0.5 times), `standard` (5 percent, 1 times) or `strict` (8 percent, 1.5 times). Nothing changes by itself. An unknown level is refused and the current one stands.

**Court mode mapping (decided 27 Nov 2026, by the module owner on the coordinator's direction).** `TOLLS.courtMode(mode)` maps the Court's mode in `court.js` to a level:
- `protect` (the Court's default: stalls stay open, the Court looks away) → `lenient`. The Court favours the traders.
- `expose` (raids) → `standard`.
- `tax` (the dock fee goes to the Court's purse) → `strict`. The Court favours the Crown Chest.
- Starting level is `standard`. Because protect is the Court's default, a town on protect runs `lenient` as soon as the Court applies its mode. If Forest wants the default town to start at `standard`, change the Court's call, not this table.
- An unknown mode is refused and the current level stands.
The Court thread (court.js) should call `TOLLS.courtMode(mode)` whenever its mode changes. Tested in tolls.test.js.

**Coin rules.** Every coin move goes through econ.js `pay()` (the module's `payFn`). The module never writes to a purse directly, never mints and never sinks. Rates depend only on the Court level and a seeded hash of WORLD_SEED plus a stable stall or road name. No rule reads a day number (a test checks this, and a second test checks there is no `Math.random`).

**Ledger.** `TOLLS.ledgerLine()` gives one sentence: the take yesterday and the Court's level. A once-a-day roll (`dawn`, order 53) moves today's totals to "yesterday".

## Test results (headless, real pay())

- Rates: Court levels ordered lenient < standard < strict for markets and roads; spread stays in its band across 200 stalls; same seed same rates, another seed another town; no day dependence.
- Sales: fee about 5 percent (6 td on 100 td); fee lands in the Chest; short and broke buyers never go negative; strict fee never passes the cap.
- Tolls: villagers pay about 1 dr; broke and short payers pass and are waived; children exempt; player never below the floor across 100 crossings; an empty purse is never driven negative.
- 200 days of sales and tolls over 40 villagers and the player: coin conserved, nothing minted or sunk, nobody negative. Market fees came to 4.9 percent of sales at standard.
- Income ordering on the same town: lenient 949 td < standard 1963 td < strict 2982 td.

## Reps for `src/econ.js` (core thread applies; econ.js changes need the core thread's sign-off)

Apply in this order. The test checks the `pay()` slice of econ.js, which these reps do not touch.

1. **Shop spending through the market fee.** Anchor: `if(s>DR)pay(a,pick(shops),s)`
   Replace: `if(s>DR)TOLLS.sale(a,pick(shops),s,'')`
   (`sale()` makes the same `pay()` move, then takes the fee to the Chest. The shop's purse name is its stable id.)
2. **Ledger.** In `ecLedger()`, after the existing `Bread costs...` text, append: `+(typeof TOLLS!=='undefined'?' '+TOLLS.ledgerLine():'')`

## Wiring (build)

- Inline `modules/tolls.js` after `src/econ.js` and after `modules/fiscal.js` (both need `pay()`). It wires itself when `OORT` exists: `OORT.on('dawn','tolls',dawn,{order:53})` and save section `tolls` at order 53 (fiscal is 52; 53 was free).
- Set `TOLLS.ENV` only if the defaults are wrong. Defaults: `G.pay`, `G.EC.chest`, `G.EC.player`, `G.WORLD_SEED`.

## Not wired yet (for the core thread to decide)

- **Player purchases.** The player buys through `shopui.js` (or wherever the haggle sale closes). That path should call `TOLLS.sale(EC.player, shopPurse, td, why, shopName)` in place of its direct `pay()`, so the player's buys pay the same fee as NPC buys. I did not find the exact line; it needs one edit there.
- **Caravan and villager road gates.** The module is ready (`TOLLS.crossing(payerPurse, roadId)`), but the call sites are not in the build yet. The natural hook is a caravan arriving by road (`modules/caravans.js`, where `payFn` already takes an injected `ENV.pay`), and villagers leaving their village purse (`EC.shops['VIL-<id>']`) on the road. The caravan module's owner should decide the exact line. The road gate is a toll: the module does not change how fast anyone walks.
- **Pilgrims are not charged road tolls.** Econ valve 2 already mints the pilgrims' "Gate tolls" (`EC.pil`). That stays as it is, so pilgrims are not charged twice.
- **Court level.** Mapping is decided (see above). The Court thread still needs to call `TOLLS.courtMode(mode)` from its mode change in `court.js`; I did not edit court.js.
- **Tuning.** Every number is a tuning guess (TG): 5 percent, 10 percent cap, 1 dr toll, 5 dr floor, spread 0.85 to 1.15, and the three Court multipliers. Re-check with `econ/run_scenarios.py` once the calls are in, as REPORT.md item 7 asks.
