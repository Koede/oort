# ADOPT: the Steward's Ledger (`modules/ledger.js`)

27 Nov 2026. Forest chose "Both": local actions at buildings and desks stay, plus a book you can open anywhere for overview and bulk choices. Parchment look (Forest's pick for dialogue and shop screens), keyboard and mouse first. Private build only. Test: `node modules/ledger.test.js` (22 checks, all pass, includes the panel driven through a tiny fake DOM). No edits to `src/` or `build.py` were made.

## What it shows (five pages, keys 1 to 5 or Left/Right)
1. **Town**: people (grown, children), houses standing and building (with those waiting on materials), beds and anyone roofless, builders, beams and ashlar, trades, standing, Crown Chest, Hearth, Tower, wages %, your purse.
2. **Stores and prices**: bread (hungry flag), wheat and flour against granary capacity, stone and timber, gardeners' goods (`GARD.stock`), every `EC.P` price with a 14-day trend arrow.
3. **Omens and feasts**: today's omen and the Steward's line (`DIV`), the feast under way and the next three (`OORT.festival.next(3)`).
4. **Cove and Court**: Tidewrack stalls, people sleeping in the cove, spare beds (`__OV.free()`), the Court line. Buttons: Protect, Tax, Expose (`COURT.setMode`); once the royal Court sits also Tithe light/fair/heavy (`setTax`) and each petition's Grant, Deny, Put it off (`COURT.answer`).
5. **Steering**: Plant stake here, or north, east, south, west of the town's centre of finished buildings (40 m); Pull up (`skPlace`, `skPull` from steer.js). Shows the stake and the paving demolish tally.

It reads and calls other modules only; it owns no rules or coin. Every read is guarded, so a missing module just hides its rows. The book has no day-number triggers.

## Wiring (core thread)
1. **build.py**: inline `modules/ledger.js` inside the game closure AFTER qol.js, settings.js, steer.js, court.js, grain.js, gardeners.js (it reads names like `agents`, `lots`, `ST`, `EC`, `PL`, `skPlace` by direct eval from the closure, so it must live in the same scope as them; under node it exports instead). It wires itself: capture-phase keydown on **L**, `OORT.on('dawn','ledger',...,{order:90})` (price history), `OORT.save.register('ledger',{order:97})` (14-day price history only). Nothing to set.
2. **L is the existing Ledger key** (settings.js lists `['ledger','Ledger',['KeyL']]`, qol.js `qlLedger`). The new book swallows L in the capture phase and opens first, so the old money panel no longer opens. If you want it, call `qlLedger()` from a "Purse" button, or leave it retired. If settings remaps the Ledger key, this module sees the canonical code after settings' map (settings swallows and rewrites in its own capture listener: inline ledger.js after settings.js so its listener runs after the remap).
3. **Demolish tally** (optional): demolish.js is adopted separately; if you create it with `DEMO.fromGame()`, also set `window.__DEMO=<that object>` and the Steering page shows its counts.
4. **Granary capacity** reads `window.__GN` (already exported by grain.js).
5. Keys: Esc or L closes, focus is trapped, `aria-modal`, status line `aria-live=polite`, buttons have pressed state.

## Not done
No browser run in the built game (fake DOM only); the Steering page plants stakes at fixed 40 m compass offsets rather than a map picker; building-by-building demolish does not exist (demolish.js is paving only), so there is no demolish queue yet; petitions' build-priority grants are recorded by the Court as pending until the core thread wires `court.buildPriority`.
