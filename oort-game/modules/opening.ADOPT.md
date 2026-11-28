# ADOPT: Opening, tour and first errands (modules/opening.js + dlg/opening.json)

Pure state machine, no Three.js, no day numbers. Inline after dlg.js; it declares `const OPENING` (module.exports under node). Test: `node oort-game/modules/opening.test.js` (12 checks pass). I did not touch build.py or src/.

## What it does
- Stages: gate (Selvari silent until the player moves 2 m; H-MOVE after 4 s idle), landing (S1-01, S1-02), railing (OPEN-S2-01..03), intro (OPEN-S3-01..04, one line at a time, read time plus 2.5 s gap), choice box (OPEN-S3-05), tour of 8 stops (TOUR-S1..S8 in this order: gate, pillar, mason yard, sawpit, bakery, market steps, cave grate, tower), close.
- **Opening box timeout**: every reply box (choice and each stop) carries a real-second timeout (40 s choice, 25 s stop). On timeout, or if the player walks more than about 22 m away, the box closes and Selvari carries on (CHOICE-TIMEOUT line, or the stop's SILENT line). Nothing ever blocks.
- Slow and quiet: no HUD hints until needed; each hint shows once (H-MOVE, H-SPRINT, H-TALK, H-FLOW, H-LOG, H-PICKUP, H-COIN).
- If the player lags 14 m behind, Selvari waits 45 s, says TOUR-REACT-01, and after 120 s lets go (LETGO); talking to her resumes (RESUME). `on('skip')` ends the tour.
- First quests (Forest chose bread first): bread (q02 hamlet form, 15 drips plus 2 loaves), then pillar, then course. Offered by PLACE at the matching tour stop or when the player enters the place (`on('place',{key})`), one active at a time, 150 s real-time gap between offers, bread always first.

## Wiring (core thread)
1. `const OP=OPENING.create(OPENDATA, DLG.selvari, ctx)`; load `dlg/opening.json` as OPENDATA (inline in the build like dialogue.json).
2. Each frame: `for(const a of OP.tick(dt,{px,pz,sx,sz,moveDelta,sprint,pad,atStop}))` handle actions:
   - `say` -> `dlgSay(el,text)`; `hint` -> existing hint toast; `box` -> `{id,text,opts,timeout}` reply chips (key 1/2); on pick call `OP.on('reply',{n})`; `boxclose` hides chips.
   - `walk` -> `route(el, ...places[key])`; set `atStop:true` for the frame when Selvari is within 6 m of that place.
   - `quest` (`op` offer/start/done) -> qst.js; `coin` -> purse (drips, loaves).
   - places keys: gate, pillar, yard, sawpit, bakery, market, grate, tower, quern.
3. Replace `svOpen`/`svTour` in dlg.js and the `FLAGS.open` greet branch; call `OP.on('talk')` when the player talks to Selvari, `OP.on('questStep',{id,last})` from qst.js steps.
4. Save (E4): `svMod('opening',16,()=>OP.state(),v=>OP.load(v))`.

## Open
New lines (baker, coin, pillar, course asks) are my drafts in dlg/opening.json: please have Forest or the dialogue thread (B4) tune them. Pillar and course quests are lite versions of q03 and q05.
