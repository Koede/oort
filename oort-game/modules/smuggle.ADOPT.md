# ADOPT: smuggling routes by boat (`modules/smuggle.js`)

27 Nov 2026. Forest chose smuggling routes by boat for illicit goods, and raiders against a strong town to change tactics to theft, smuggling and sabotage. Test: `node modules/smuggle.test.js` (59 checks, all pass: gates, seeded history, Court-mode catch rates, storms, relief runs, backing, tips, strikes, coin conservation, saves, card html, no unseeded randomness, no day-number triggers). No edits to `src/`, `build.py`, tidewrack2.js, court.js, fishing.js or pierworks.js.

## What the player sees
- **Night routes** open as Tidewrack grows (state, not date): 1 route at 3 finished stalls, then 1 more per 4 (max 4). Each has a seeded name (the Fogline, Gull Reach...), landing x (never the quay pad at x 0) and a far sea point.
- **Night boats**: a dark skiff per running route sails in between 22 h and 04 h, waits at the landing and leaves (uses `__TW2.boat`; no boat is drawn without it). Held (caught) or tipped-off routes show no boat.
- **The Night Landing** (act at the first route's landing, `SMUG.pos()`): a keyboard card listing routes with status; **Back a run** (10, 20 or 40 dr, max 2 open): stake goes to EC.sunk (cargo bought overseas); if the boat lands you are owed stake x 1.4 from the Hearth Fund (paid at dawns as the Fund can afford, never negative, rest stays owed); if the wardens have her the stake is lost. **Tip off the wardens**: route dark for 3 dawns, Tidewrack trust -1, any stake on it lost.
- Everything else happens in the background, with log lines and cause lines.

## How runs resolve (each dawn, per route, seeded `smug.run.<route>.<n>`)
- Cooldown 2 to 5 dawns (seeded). A storm or rain over .7 keeps the boat in port (cooldown 1), never loses it.
- **Catch chance follows the Court cove flow** (`COURT.mode()`): protect .03, tax .12, expose .35; +.2 while a raid is on (`SHANTY.raidDays`); + route heat (.05 per landing, -.02 per dawn, max .3, so busy routes get caught and the boats rotate); x1.5 if `SETB.view().responses.watch`; x.5 once Tidewrack is licensed. Caught: cargo seized (fine counted at 3 dr a unit, no coin moves), boat held 2 dawns, Tidewrack trust -1.
- **Relief runs (cause chain)**: while bread < 2 per person the cargo is river-grain: +3 loaves per unit up to 12 per run into `ST.bread`. This is how smuggling softens a bad harvest; it is a stock, not coin.
- Cause lines via `OORT.cause.log(text,{sys:'smuggle',tag})` if core hosts it (route, landed, caught, relief, theft, sabotage, tip). Please confirm the signature.

## Strikes: the API setbacks.js calls (agreed with the setbacks thread)
`SMUG.strike('theft'|'smuggling'|'sabotage',{strength:0..1})` returns `{ok,kind,text,...}`; setbacks.js picks when, SMUG applies the effects. No deaths here.
- **theft**: one store (bread, ashlar or beam, only if >= 5) loses up to 10 percent x strength, plus up to 4 percent of the Chest x strength capped at 30 dr (coin goes to EC.sunk, Chest never below 25 dr). `responses.lock` halves it, `responses.watch` can stop it (50 percent). Gap of 3 dawns between thefts.
- **sabotage**: a fishing boat stays in port 1 to 3 dawns (`FI.boats[].trip` cleared after every `FI.dawn` through a wrapper installed at load), or the pier works restart their timer (`PW.S.since=0`). Nothing to hit: a gentle idle result.
- **smuggling**: forces one extra run on a seeded running route (creates route 0 in a tiny cove).

## Wiring (core thread)
1. **build.py**: inline `modules/smuggle.js` after `modules/court.js`, `fishing.js` and `pierworks.js` (anywhere after tidewrack2.js). It wires itself when `OORT` exists: dawn at order 52 (after court 46 and tidewrack2 47), frame at 49, save section `smuggle` order 51 (version 1; missing, old or damaged data loads clean), an act 'The Night Landing', and the `FI.dawn` wrapper.
2. Optional: `SMUG.ledgerLine()` into the ledger panel beside `COURT.ledgerLine()`; `SMUG.rumour()` into tidewrack2's `rumour()` list; `SMUG.pressure()` (0..1) if setbacks or festivals want it.
3. Events: `smuggle.route`, `smuggle.run`, `smuggle.caught`, `smuggle.backed`, `smuggle.tip`, `smuggle.theft`, `smuggle.sabotage`.
4. Tuning is all in `SMUG.cfg`. Test seeds via `SMUG.ENV.seed`; `SMUG.ENV.mode/day/hour/emit/log` override for tests.

## Not done
No browser run in the built game (headless only, DOM card checked as html); the night skiff uses `__TW2.boat`'s plain hull; no contraband item shop (decision card open on whether backing should pay from the Hearth Fund).
