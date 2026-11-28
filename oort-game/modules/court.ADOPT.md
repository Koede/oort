# ADOPT: the Court card (`modules/court.js`)

27 Nov 2026. A Court session card the player attends: tell the Court a reading (the existing 25 dr Court tell, `DIV.tell('rulers')`), hear the omen, and answer the Tidewrack question. Test: `node modules/court.test.js` (74 checks, all pass, includes the card driven through a tiny fake DOM). No edits to `src/`, `build.py`, shantytown.js or tidewrack2.js.

## Design source
No Court card existed; sources are oort-design/shantytown.md (section "Court and wardens", Q-TW3, Coordination with the Court), seers-omens-river.md (D1: Court tell 25 dr, once a day, Vivid only) and divine.js (`COURT_FEE`, `canTell('rulers')`).

## Decision (Forest, 27 Nov 2026): default is PROTECT
`COURT.cfg.tidewrack = 'protect'` ('protect' | 'tax' | 'expose'). The card shows Protect first; Tax and Expose sit behind "Other answers". Set `COURT.cfg.tidewrack` (or call `COURT.setMode(x)`) to change the default; a save stores the player's chosen mode and wins over cfg.
- **Protect**: stalls stay open, the Court looks away. Shield fee `cfg.shieldFee` 10 dr (to the quiet purse, coin goes to EC.sunk) buys `cfg.shieldDays` 7 days. While shielded, any raid (also from Q-TW2 or Q-TW3) is called off at dawn. Short purse: written on credit for `cfg.creditDays` 3 days, never negative, no hard words. Lapse is one gentle log line; the wardens still look away (no raid unless Expose is chosen).
- **Tax**: stalls stay open; the 10 percent dock fee tidewrack2 pays to the Hearth Fund (20 percent once licensed) is moved to the Court purse (`COURT.S.purse`) on each `shanty.bought` event, coin conserved (Hearth to EC.sunk).
- **Expose**: sets `__TW2.court='raid'` (tidewrack2.raidDawn then warns and raids, seeded, none once licensed) and starts `SHANTY.raid(cfg.raidDays=3)` at once. The fence's stock (`__TW2.bag`) is confiscated and counted as a fine (3 dr a good, a counter, no coin moves), `__TW2.trust` -1. Licensed Tidewrack, or no stalls: a gentle clerk line, nothing happens. Switching away sets `__TW2.court='fee'`.
- **Raid visuals**: nothing to add here; tidewrack2's `warden()` frame hook draws Warden Hale pacing and CLOSED boards whenever `SHANTY.raidDays>0`, which `SHANTY.raid()` sets.

## Wiring (core thread)
1. **build.py**: inline `modules/court.js` after `modules/tidewrack2.js` (and after divine2). It wires itself when `OORT` exists: `OORT.on('dawn','court',...,{order:46})` (after wire-shanty's courtMode reset at 45, before tidewrack2's raidDawn at 47), `OORT.sub('shanty.bought')`, `OORT.save.register('court',{order:50})`, and an act 'The Court' at `COURT.pos()` (below). Nothing to set. Or call `COURT.open()` from your own interaction.
2. **Money env** (defaults use EC, `sink`, `DR` if present): override `COURT.ENV.take(n)` (player pays up to n dr, returns paid) and `COURT.ENV.reclaim(n)` (Hearth to sunk, returns moved) if the economy API differs. `COURT.ENV.day()` for tests.
3. **Tidewrack2 (other thread must add, one line)**: in `spend()` the dock fee is credited to `EC.hearth`. Court Tax reclaims it afterward, which works with no change. To make Tax native instead, have `spend()` call `COURT.dockFee(fee)` when `COURT.mode()==='tax'` (and not credit the Hearth), then set `COURT.cfg.reclaim=false` to avoid taking it twice. The tidewrack2 'dock fee' leftover is closed by either route. Optionally tidewrack2's Q-TW3 'licence' answer may call `COURT.setMode('tax')`.
4. Save section `court` (order 50): `{mode, shieldUntil, lapsed, purse, fines, sessions, exposed, shielded, taxed, told, log}`. Old saves load clean (mode falls back to cfg).
5. Events emitted: `court.tidewrack {mode}`, `court.told {cave}`, `court.purse {add,purse}`.

## The royal Court (Forest, 27 Nov): taxes and petitions
Gate, by state not date: `COURT.royalSits()` is true when the castle Great Hall is done (`CASTLE.state.sites.hall===2`) and the Castle Steward is posted (castle2 sets `a.cstaff==='steward'`). Before that the card shows only the Court tell and the cove question, and the cove default stays **Protect**. `COURT.ENV.royal()` overrides.
Once it sits the card adds:
- **The Crown's tithe**: Light / Fair (default) / Heavy. `COURT.taxMul()` 0.8 / 1 / 1.25 (tithe on wages); `COURT.growthMul()` 1.06 / 1 / 0.92 (arrivals); a one-off mood nudge (+1 / 0 / -1, difference on change) added to `FS.S.mood` (festivals) or via `COURT.ENV.mood(n)`.
- **Petitions**, up to 3 distinct per batch, seeded from WORLD_SEED and the batch counter (`rng('court.pet.'+batch)`), saved while open; the next batch comes the dawn after the last is answered. Kinds appear only when they make sense: licence (Tidewrack exists, not licensed), pardon (raids happened or trust below 0), road, festival, build priority. Each has Grant, Deny, and **Put it off** (always present, free, keeps the petition). A grant the Chest cannot cover falls back to Put it off with a polite line. Deny costs at most 1 mood (festival, pardon), nothing else.
  - licence: `__TW2.q.licence=1`, cove flow becomes Tax. pardon: `__TW2.trust` back to 0 (or +1), `SHANTY.raidDays=0`, mood +1. festival: Chest pays 40 dr (sink), mood +2. road: Chest 30 dr. build: Chest 20 dr. Chest pays through `sink(EC.chest,...)` plus a ledger line (coin sunk, conserved).
- **Raids on the cove** are the Expose answer (`__TW2.court='raid'`, `SHANTY.raid(3)`), now shown expanded in the royal card.
Events: `court.tax`, `court.granted {id}`, `court.denied {id}`, `court.road`, `court.festival`, `court.buildPriority`. Anything the core thread must apply lands in `COURT.S.pending` (`{k:'road'|'festival'|'build.priority',v}`), like festivals.js `S.pending`; drain it with `COURT.S.pending.splice(0)` or subscribe to the events.

### Exact wiring for the core thread (royal Court)
1. **src/econ.js payday**, the tithe line `const t=pay(a,EC.chest,w*TITHE[a.stn||1]);` becomes `const t=pay(a,EC.chest,w*TITHE[a.stn||1]*(typeof COURT!=='undefined'?COURT.taxMul():1));`
2. **Growth**: where `hmArrive` decides how many newcomers a dawn (src/hamlet.js, arrivals `1+pop/25`), multiply that count by `(typeof COURT!=='undefined'?COURT.growthMul():1)` and round (not applied by me: this file is core's).
3. **Road and build priority**: subscribe `OORT.sub('court.road',...)` (mend/upgrade the upper-terrace path tier, your choice) and `OORT.sub('court.buildPriority',...)` (move a roofless family's house to the head of `lots`/start it first; hamlet.js `hmSites` / `startLot`). Until wired these two grants only cost the Chest and are recorded in `S.pending`; they do not trap the player.
4. **Festival**: `OORT.sub('court.festival',...)` may call the festivals module to run a day early; otherwise the mood bump and Chest cost already apply.
5. Nothing else: `COURT.ledgerLine()` now also shows a non-fair tithe.

## Where the Court sits (`COURT.pos()`, resolved live each frame)
1. `COURT.POS={x,z,y,r}` if you set one (override).
2. The castle Great Hall once its site is done (`CASTLE.state.sites.hall===2`, the same site castle2 puts the Castle Steward in): `CASTLE.siteById(plan,'hall')` x,z, y from `hAt`, r 3.2. Castle is not built yet in a new game, so this takes over by itself later.
3. Until then, the Town Hall Records Room, the Steward's desk (HALL_04): OortHouse origin (10,-16) plus local (4.0,3.72) = world (14.0,-12.28), ground floor, r 2.2 (read live from `home.office`, constant fallback). Origin-correct because that is where the secretary already stands and where the Hall hooks `steward()` and `petitions()` answer (src/townhall.py, oort-house toW). The Crown's own business (Steward, petitions, ledger of the Hall) already lives at that desk, so the Court's clerk sits beside it.
The Quiet House was not used: it is a seers' retreat, not a seat of the Crown.

## Ledger line
`COURT.ledgerLine()` returns one plain sentence, or '' before any Court business: "Court quiet purse 10 dr · Tidewrack shielded to day 112 · fines 9 dr." (uses `fmtC` when present). Exact wiring, one edit in `src/qol.js` qlLedger (the "The town" line), append before the closing backtick:
`${typeof COURT!=='undefined'&&COURT.ledgerLine()?' '+COURT.ledgerLine():''}`
i.e. after `...still owes ${fmtC(l.owed)}`:''}.` insert that expression. Optional second line for the Steward's talk: in `ecLedger()` (src/econ.js) append `+(typeof COURT!=='undefined'?COURT.ledgerLine():'')`. The Court purse is a counter only (its coin is in EC.sunk), so ecSum and coin conservation are untouched.

## Card
Modal dialog (`role=dialog`, `aria-modal`, labelled), focus goes to the first live button, Tab wraps inside, Esc and "Leave the Court" close and return focus, choices are buttons with `aria-pressed`, status line is `aria-live=polite`. Colours match the Tower desk card (warm brown instead of blue). The Tell button is disabled with a reason when there is no Vivid reading today.

## Not done
A Court model of its own (the desk reuses the Town Hall's), a browser run in the built game (no game build used; DOM tested with a fake), Q-TW3 text changes. Stall closure on Expose depends on tidewrack2's existing raid handling.
