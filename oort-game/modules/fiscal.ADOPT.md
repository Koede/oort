# ADOPT: fiscal rules (`modules/fiscal.js`)

27 Nov 2026. Forest's picks: a small Crown overdraft after which building pauses (no game over); town wages that vary by job and skill; events (famine, windfalls) that move prices for a while through `CRAFT.event(item, mult, days)`.

Files: `modules/fiscal.js` (the module), `modules/fiscal.test.js` (45 checks, all pass: `node modules/fiscal.test.js`). The test runs the real `src/econ.js` text, with the reps below applied, for 200 paydays and a famine run, and checks coin conservation (`ecCheck` never warns).

## What it does

**Overdraft.** `limit = 200 + 2 per person` dr (about 224 at the hamlet start, 800 at 300 people). Chest in the red (below zero, within the limit): "red", building runs. Past the limit: "paused", and `FISCAL.paused()` is true. Back at zero: resumes. After 5 paused dawns the Hearth and Tower Funds lend the Chest back to zero, at most 60 percent of what each holds, once per 10 dawns. Nothing is ever deleted and there is no game over. If the Funds are empty the town stays paused, which is the designed outcome, not an error. Lends go through `pay()`, so coin is conserved.

**Wages by job and skill.** Job pay still comes from `BAND`, so the wage bill does not inflate. Skill moves pay between people of one trade only. Each person has four tiers (Apprentice 0.85, Journeyman 1.00, Skilled 1.12, Master 1.25) earned by paid days (60, 240, 600 days, scaled by a seeded aptitude of 0.75 to 1.25). Each person starts with 0 to 500 prior paid days, seeded by id, so a new town has a mix. Each payday normalises the multipliers inside each job to a mean of 1, then clamps to 0.8 to 1.3. Changing trade keeps half the experience. A person gets one paid day per payday however often they are listed.

**Price events.** Six kinds: famine (loaf, flour, wheat up), harvest (cheap grain), timber glut (plank, beam, log down), a run of fish, lowland stone buyers (brick, stone up), a cold snap (wool, oil, firewood up). Odds rise with empty granaries (famine) or full ones (harvest). Each dawn rolls a seeded stream (`WORLD_SEED` + counter, never the date). A vague sign comes 1 to 3 dawns before an event starts. Events last 4 to 14 days, then a quiet spell of 6 dawns. At most one at a time. Starting an event calls `CRAFT.event(item, mult, days)` for each item; if `CRAFT` is not in the build yet, the event still moves the core price through `priceMul`.

## Reps for `src/econ.js` (core thread applies; econ.js changes need the core thread's sign-off)

Apply in this order. The test checks each anchor exists in the current `src/econ.js`.

1. **payday start.** Anchor: `function payday(){const pop=agents.length,shops=Object.values(EC.shops);let wages=0,fees=0,tithe=0,rent=0;`
   Replace with the same text plus, right after it: `if(typeof FISCAL!=='undefined')FISCAL.prepare(agents.filter(a=>!a.kid&&a.cls!=='common'&&a.cls!=='guide'),jobOf);`
2. **wage.** Anchor: `w=(BAND[j]||0)*EC.wi*(j==='builder'&&!a.lot?.25:1)*DR*`
   Replace: `w=(BAND[j]||0)*EC.wi*(j==='builder'&&!a.lot?.25:1)*DR*(typeof FISCAL!=='undefined'?FISCAL.wageMul(a,j):1)*`
   (The existing setbacks `__SETB` wage factor that follows stays as it is; the two multiply.)
3. **building pause.** Anchor: `const ecCanFund=()=>!EC||EC.hearth.v>2*(4*BAND.builder+2*BAND.porter+600*EC.P.brick)*DR;`
   Replace: `const ecCanFund=()=>!EC||(EC.hearth.v>2*(4*BAND.builder+2*BAND.porter+600*EC.P.brick)*DR&&!(typeof FISCAL!=='undefined'&&FISCAL.paused()));`
   This also makes `qol.js` show "Slowed" through the existing text path. The `slowedText()` helper gives a more specific line if the core thread wants one.
4. **bread price events.** Anchor: `tgt=BASEP[k]*m*(k==='loaf'`
   Replace: `tgt=BASEP[k]*m*(typeof FISCAL!=='undefined'?FISCAL.priceMul(k):1)*(k==='loaf'`
5. **shop goods.** Anchor: `return Math.round(p*DR*1.08)}`
   Replace: `return Math.round(p*DR*1.08*(typeof FISCAL!=='undefined'?FISCAL.priceMul(g):1))}`

## Wiring (build)

- Inline `modules/fiscal.js` after `src/econ.js` and after the crafting module if one exists. It wires itself when `OORT` exists: `OORT.on('dawn','fiscal',dawn,{order:52})` and save section `fiscal` at order 52. Check that order 52 is not already used (court is 50, festivals 63).
- Nothing else. `FISCAL.ledgerLine()` returns one sentence for the Steward's ledger (optional): append `+(typeof FISCAL!=='undefined'?' '+FISCAL.ledgerLine():'')` to `ecLedger()`.

## Not done (for the core thread to decide)

- **Crews already on site keep working while paused.** The pause stops new sites starting (rep 3). To stop builder progress too, multiply outdoor build progress by `FISCAL.workMul()` (0 while paused), the same place weather's `workMult` goes.
- **`CRAFT.event` is not in the build yet.** `modules/steward.data.js` mentions CRAFT but no module defines `CRAFT.event`. Until the crafting thread adds it, the events move bread, grain, timber and stone prices only. Item names passed: `loaf flour wheat plank beam log fish brick stone wool oil firewood`. The crafting thread should map those to its ids, or accept them as written.
- Wage and price numbers are tuning guesses (TG), and the overdraft numbers are too. Re-run `econ/run_scenarios.py` after the reps go in, as REPORT.md item 7 asks.
