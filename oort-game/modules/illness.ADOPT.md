# ADOPT: illness and healers (`modules/illness.js`)

27 Nov 2026. Forest chose illness and healers. Fever spreads where people are packed close (the cove overflow), herbs and a healer treat it, and an untreated fever can turn serious and kill an elder. Files: `modules/illness.js`, `modules/illness.test.js` (21 checks, all pass: `node modules/illness.test.js`; setbacks.test.js still passes). No edits to `src/` or `build.py`. Global is `SICK`.

## What it does
- **Catching**: each dawn, a healthy person falls ill with a seeded chance: base 0.3 percent, plus 2.5 percent times crowding (the cove 0.8, the town 0.15), plus 6 percent times the share already sick times crowding. So the cove sickens far faster than the town, and a fever feeds on itself there. Seeded by `H(WORLD_SEED, stable key, dawn counter)`.
- **Treatment**: when a healer shop trades (a shop named like a healer or apothecary, or the `ENV.healer` hook) and herbs are in store, a sick person is treated with one herb. Treated fevers clear in 3 dawns and never turn serious. Untreated ones linger 2 more dawns and turn serious after 4 dawns.
- **Serious fever**: only elders (60 and over) can die, at most one death every 4 dawns, and at most one per outbreak. Every death goes through `SETB.die(a,'illness')`, so the setbacks rules hold: grace after a load, the bug guard, the memorial, the mood hit and the cause line.
- **Outbreak notes**: one cause line when 3 or more fall ill, one "The fever has passed." when the last recovers. Both go to the cause log.
- **Work**: `SICK.mods().workMul` slows work by at most 20 percent, in step with the sick share. Feed it into setbacks' `workMul`.
- **Talk**: `SICK.remark(a)` gives a sick person a line or null. `SICK.ledgerLine()` gives one ledger line.

## Wiring (core thread)
1. **build.py**: inline `illness.js` after `gardengoods.js` (and so after `setbacks.js`), inside the game closure. The bottom block wires itself: `OORT.on('dawn','illness',...,{order:61})`, save section `illness` (v1, order 79, `migrate:{0}`), `window.__SICK`.
2. **Herbs**: the module reads `GARD.stock.herbs` and takes with `GARD.take('herbs',n)`. Nothing else to wire. Ordering: gardengoods sells herbs at dawn order 0 and illness runs at 61, so the healer and the Quiet House both draw on the same stock that morning.
3. **Coin**: a healer's fee is `cfg.fee` (2 dr). The default `ENV.charge` moves **no** coin, so the healer treats for nothing until the core wires `SICK.ENV.charge = (a, dr) => paid` using the econ's `pay()`. Return the amount actually paid. Coin is conserved only through that hook.
4. **Work multiplier**: in setbacks `mods()`, multiply `workMul` by `SICK.mods().workMul`. Setbacks owns the number, so this is a one-line change in its file, to be agreed with the setbacks thread.
5. **Ledger**: append `SICK.ledgerLine()` to the Steward ledger's town page next to `SETB.ledgerLine()`.
6. **Talk**: call `SICK.remark(a)` from dlg.js talk and barks, beside `SETB.remark(a)`.

## Needs the setbacks thread
- `setbacks.js` has text only for the causes `age`, `famine` and `raid`. An illness death currently shows the fallback line "X has died." and an empty memorial cause. Ask the setbacks thread to add an `illness` entry to the death text map and to `memLine` (for example "Gone to the fever." and "Took the fever in the cove."). No change to `die()` is needed.

## Tuning (`SICK.cfg`, all guesses)
`baseRisk` .003, `crowdRisk` .025, `spreadRisk` .06, `restDays` 3, `lingerDays` 2, `serDays` 4, `serDeath` .12, `ageDeath` 60, `deathGap` 4, `deathCap` 1, `fee` 2, `outbreakAt` 3, `workPer` .5, `workCap` .2. Set `on:0` to switch off.

## Tested (headless)
Determinism and seed sensitivity; cove versus town spread; no sickness with no risk; a healer with herbs prevents every serious case in the test (0 against 199 untreated); herbs run out cleanly; deaths only through `SETB.die` (none without setbacks, none when the hook refuses); real setbacks loaded gives a memorial and an `illness` count per death; deaths spaced; nobody under 60 dies of illness; save round trip; junk and version 0 saves.

## Not done
No browser run. The herb stock and the healer are read through the gardens and the econ shop names, so they need the core's real build to check. Sick people are not yet shown (no visual mark, no bed, no walk to a healer). Those are small follow-ups for the core, once Forest chooses how a sick person looks.
