# ADOPT: milestones (`modules/milestones.js`)

27 Nov 2026. Soft goals, never forced (Forest). Test: `node oort-game/modules/milestones.test.js` (23 checks pass).

## What it is
25 milestones across acts I to V (oort-design/narrative-and-quests.md section 3): pop 12/25/50/100/250/500/1000, first house, first reading, windmill, granary, market, festival, harvest, forge, Quay, Temple of the Rising Water, Seers' Lodge, Pale Lodge, Great Tower, castle begun, castle stands, lean days survived, first memorial, rich Chest. Each is read from city STATE (never a day number). Reaching one: one gentle log line plus a short banner, a small gift from the Crown Chest (0 to 100 dr, `cfg.giftCap`), sometimes a keepsake event for home customization, a flag `ms.<id>` in FLAGS for dialogue conditions, and the event `milestone.reached`. Nothing is gated by a milestone, there is no HUD counter and nothing can be failed.
Rules built in: at most one bell per dawn (extras queue in act order); wording variant is hash(WORLD_SEED, id), so each world words them differently; after a load or on the first check of a game anything already true is marked done silently (no card, no gift).

## Wiring (core thread)
1. Inline `modules/milestones.js` after stories.js, court.js, grain.js, setbacks.js in build.py. Then call `MILE.install(OORT)` once the world is seeded (it registers `OORT.on('dawn','milestones',...,{order:80})` and save section `milestones`, order 62).
2. Readings: `MILE.snap` counts readings from the events `divine.read`, `reading.logged`, `tutorial.firstReading`. If DIV emits different names, either emit one of these from the reading code or set `MILE.ENV.snap`'s `readings` from `DIV.S.read.length`.
3. Check the guessed state names in `MILE.snap()` against the live game and fix any that miss (all are wrapped in try, so a wrong name only means that milestone never rings): `FOUND.done.temple/quay`, `lots[].kind==='great'|'tower'`, `lot.lodge`, `__GN.GN.all[].kind/on`, `BZ.open`, `SM.arrived`, `CASTLE.state.stages|opened` and `.sites.hall===2`, `FS.U.count`, `SETB.S.harvest.n / .stats.relief / .famine.on / .mem`, `EC.payroll` (rich Chest test; if EC has no payroll field use `ecPayroll()*DR`).
4. Gift payout uses `pay(EC.chest,EC.player,dr*DR,title)`; override with `MILE.ENV.give(dr,why)` if needed.
5. Ledger: add a "Goals" tab from `MILE.view()` ({done,total,next[3],list[]}). Show it as a quiet list with the first three not-yet-reached ones as soft hints, no percentage bar.
6. Home customization: subscribe `milestone.keepsake {id,keep}` and hand out the one-time item named `keep` (keepsake ids are placeholders for that thread to map).
7. Stories: a story/dialogue line can test `FLAGS['ms.temple.1']`. Events also feed the cause log (the milestone is the effect of its chain, so cause.log can take `milestone.reached`).
