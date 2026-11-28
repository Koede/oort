# Adopting engine E2: hooks instead of string patches (for the game code thread)

Engine 0.2.0, 26 Nov 2026. Hold until you choose a milestone boundary. This builds on E0 and E1 step 1 (game version 19). Contract: `/mnt/project-files/oort-game/ENGINE.md` section 5.

## What changes

21 of today's `build.py` patches exist only to wire modules (econ, smith, paths, hamlet, dialogue, worksite) into `base.html`. After E2:

- `base.html` has about 15 named **extension points**. Each is one short call (`OORT.emit`, `OORT.apply` or `OORT.first`) that does nothing when no module listens.
- Every module registers itself in **one file**, `adopt/e2-wiring.js`, which is inlined inside the game closure just before the city is seeded.
- Adding a module later means adding lines to the wiring file, not new `rep()` patches.

The engine adds a `pre` phase that runs first in every step, plus two kinds of extension point. `OORT.filter`/`OORT.apply` pass a value through a chain of functions, and `OORT.handle`/`OORT.first` take the first answer given.

## Extension points (in base.html)

| Point | Where | Replaces |
| --- | --- | --- |
| `pre` system `time` → `simTime()` | `sim(dt)` split into `simTime` (T, day, dayF from the clock) and `simStep` | the `if(d!==day){day=d;dawn()}` check |
| `dawn` systems: smith 10, paver 20, core `dawn` 30 | registered, not called from `simStep` | `smDawn();pvDawn();` patches |
| `hour` system `payday`, `at: 17` | registered | the `dayF>=.708` check in `ecTick` |
| `tick` system `econ` order 40, then `sim` order 50 | registered | `ecTick()` patch after dawn |
| `frame` systems dialogue, worksite | registered | `dlgTick(dt);wsTick(dt);` patch |
| `OORT.first('agent.job',a,dt)` | top of the agent job switch | smith, paver and hamlet-full patches |
| `OORT.apply('work.time',t,a)` | quarry 12, mill/oven 7 or 9, chop 9, reap 10 | five `/toolM(a)` patches |
| `OORT.apply('craft.ok',true,m)` | mill/oven guard | `hmCap` patch |
| `OORT.apply('lot.canStart',true)`, `OORT.apply('lot.max',5)` | `startLot` | `ecCanFund`, `ecMaxLots` patches |
| `OORT.emit('goods.delivered',{L,res,n})`, `OORT.emit('goods.made',{good,n})` | porter drop-off, quarry haul | `ecDeliver`, `ecMade` patches |
| `OORT.emit('world.seeded')` | after `lots.seeded=1` | `pvSeed()` patch |
| `OORT.emit('hud')` | first line of `hud()` | purse patch |
| `OORT.apply('ledger.text',…)` | market line | `ecLedger` patch |
| `OORT.first('key.digit',n)` | digit keys | `dlgKey` patch |
| `Object.assign(JT,…)` | wiring file | two JT patches |

These stay direct on purpose: `hiPose(a,dt)` in `pose()`, which runs per person per frame on a hot path; and the `window.__oort` test getters. Content patches (terrain v2, hamlet start, route cost, carry and orb `keep`) are not wiring. Fold them into `base.html` as plain edits when convenient; E2 does not touch them.

## How to adopt

1. Remove these patches from `build.py`, which are listed by their first argument: the `Digit1` key patch, `if(sayT>0)`, `ST.ashlar+ST.rough*48<1000))))return null;`, `…length>=5||ST.ashlar`, `a.L[a.res===…]+=a.n;`, `if(a.st==='haul'){ST.rough+=8;`, `if(d!==day){day=d;dawn()}`, `function hud(){`, ` Market today:`, `a.swing=0;const J=a.job;`, the four work-time patches (`a.st='cut';a.t=12;`, `if(ST[k]>=1){ST[k]--;a.t=m?7:9;`, `a.st='chop';a.t=9;`, `a.st='reap';a.t=10`), both `function dawn(){` patches, both `const JT={` patches, `lots.seeded=1;`, `if(J==='smith')return smTick(a,dt);`, and the E1 `function sim(dt){T+=dt/DAY;` patch.
2. Paste `adopt/e2-build-patch.py` before the final `open('kingdom-of-oort.html','w')`. It makes the extension-point edits and inlines the wiring file. You can later fold its edits into `base.html` and keep only the last line, which inlines the wiring.
3. In `econ.js`, delete `if(EC.paid!==day&&dayF>=.708){EC.paid=day;payday()}` from `ecTick` and add `function ecPayday(){if(EC&&EC.paid!==day){EC.paid=day;payday()}}`.
4. Keep the E1 line `OORT.on('tick','sim',simStep)` (order 50 by default). The wiring adds `econ` at order 40, so economy bookkeeping still runs before the town, as today.

## Checked on a scratch copy of version 19 (seed 20261126)

- `test/t.js`: the town is identical after 3 fast days (same stores, buildings, path tiers and site progress).
- `test/tp.js` (paths): identical, day by day.
- `test/te.js` (economy), with payday left at `dayF>=.708` in a check build: wages, fees, tithe, rent, chest and tills match on every reported day. Only `shops` and `minted` vary by a few units, and they vary the same way between two runs of unmodified version 19, because shop buying follows real-time frames.
- With payday on the 17:00 hook, as agreed, payday runs about 0.16 real seconds later (17:00 instead of 16:59:30), and before that step's agents instead of after. Wages on days 5 and 9 are unchanged. Treasury figures drift from about day 9 (Crown Chest 134 instead of 58 on day 9, 553 instead of 547 on day 16), because the town reacts to the slightly later timing.
- `test/te.js` and `test/tsm.js` stop with errors on unmodified version 19 too (`tk` of undefined; no smith arrives on day 2 after the hamlet start). They are stale tests, not E2 regressions.

## Files

- `dist/oort-engine.js` (0.2.0, 17 KB): replaces the 0.1.0 bundle; the E1 `rep()` already inlines it.
- `adopt/e2-wiring.js`: the module registrations.
- `adopt/e2-build-patch.py`: the tested `build.py` block.
- Tests: `node --test test/e1.test.js test/e2.test.js test/bundle.test.js` (17 pass).
