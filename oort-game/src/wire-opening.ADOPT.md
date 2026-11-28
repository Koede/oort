# ADOPT: wire-opening.js (Opening, tour and first errands)

Files: `src/wire-opening.js` (new glue), `modules/opening.js`, `dlg/opening.json`, `modules/opening.test.js` (unchanged).
`svMod` does not exist in the build; the save is registered with `OORT.save.register('opening',{version:1,order:16,...})` inside wire-opening.js.

## Where the lines go
Append all of the `rep` lines below to `build.py` **after** the last `exec(...)` / `rep(...)` that touches dlg.js and qst.js (they are inlined at line 11-ish), i.e. at the very end, directly before `open('kingdom-of-oort.html','w')...`. The order among themselves does not matter, except that nothing earlier may rewrite the anchors.

Do NOT use `// ---------- seed the city ----------` as the anchor: `oort-engine/adopt/e4-game.js` (and `wire-interiors.js`) now contain that text, so it matches twice. Also the glue must run after dlg.js (`const DLG`) and qst.js, so it is inlined just before `function talk0`, not at the seed anchor (which gives a TDZ error on DLG).

```python
# ---- Opening (modules/opening.js + dlg/opening.json + wire-opening.js): see wire-opening.ADOPT.md ----
# 1. old svTour off (Selvari's tour array is no longer replaced; the old 5-stop tour is never entered)
rep("if(first)svTour();const used=DUSED;","const used=DUSED;")
# 2. the FLAGS.open greet branch (svOpen) is replaced by the opening's talk hook
rep("if(a===el&&el.mode==='greet'&&SV['OPEN-S3-01']&&!FLAGS.open&&!(exO&&exO.a===el)){FLAGS.open=1;return gShow(el,svOpen(),'1')}","if(a===el&&typeof opTalk==='function'&&opTalk())return;")
# 3. guide(): new Selvari mode 'opw' (walks her path when the player is within 14 m, otherwise stands and faces the player)
rep("else if(el.mode==='follow'){folT-=dt;","else if(el.mode==='opw'){if(el.path.length&&d<=14)moveA(el,dt);else{el.mv=0;el.face=Math.atan2(dx,dz)}}\n else if(el.mode==='follow'){folT-=dt;")
# 4. quest step hook (opStep reports finished steps to the opening)
rep("qhOnStep(id,S.s);qPlace();","qhOnStep(id,S.s);if(typeof opStep==='function')opStep(id,S.s>=QSTEPS[id].length);qPlace();")
# 5b. the old start-button greeting ("There you are! ... Walk up and press E") would break the quiet gate stage
rep(" say(el.name,'There you are! I am Selvari. Welcome to Oort, the city that never stops building. Walk up and press E to speak with me, and I will show you around.',9)};","};")
# 5. interact label while the opening owns Selvari
rep("near===el?(el.mode==='greet'?","near===el?(el.mode==='opw'?'Talk to Selvari':el.mode==='greet'?")
# 6. inline the data (read by wire-opening.js as $('opdata'))
rep('<script type="application/json" id="mdl">','<script type="application/json" id="opdata">'+open('/mnt/project-files/oort-game/dlg/opening.json',encoding='utf8').read().replace('</','<\\/')+'</script>\n<script type="application/json" id="mdl">')
# 7. inline the module and the glue (after dlg.js, qst.js and quiet.js, before talk0)
rep("function talk0(a){let s;if(a===el)return guideE();","// opening module\n"+open('/mnt/project-files/oort-game/modules/opening.js',encoding='utf8').read()+"\n"+open('wire-opening.js',encoding='utf8').read()+"\nfunction talk0(a){let s;if(a===el)return guideE();")
```
All eight apply cleanly (each anchor matches exactly once) on the current src/build.py in a scratch copy.

## What the glue does
- `OP=OPENING.create(OPD,DLG.selvari,{})`; `OORT.on('frame','opening',dt=>opFrame(dt))` ticks with real seconds and handles `say` (via `say()`, Marta's BAKER-* lines under her name), `hint` (small toast `#ophint`, honours QO.hints), `box` (reply chips via the existing `exO`/`dlgKey`, so keys 1/2 and click work; timeout also resolves inside the opening), `boxclose`, `walk` (route to `OPPL[key]`, `atStop` when within 6 m), `quest` (offer shows I will do it / Not now chips; start puts the quest into QA/QS), `coin`.
- Places: gate (9.6,-7.2 arrival terrace, Selvari's start), pillar (7,-56), yard (MY+4,+7), sawpit (SP+5,+6), bakery (BK-3,+5), market (14,-49), grate (73,-4.5, Diviners' Gate / cave descent), tower (4,-72, foot of the grand stair), quern (BK+6,-4). Taken from the old svTour routes and QSTEPS.
- Quests: bread = real `q02` (its qst.js steps already are the quern sack and Marta); pillar and course are two one-step quests `op_pillar`, `op_course` pushed into QD/QSTEPS. qst.js pays all rewards itself, so the opening's `coin` action is skipped for those (no double pay) and only pays if a quest was completed some other way.
- Hooks: `opTalk()` (talk to Selvari: resume the tour, or offer "Enough for now?" while walking), `opStep(id,last)` (from qStep).
- Save: `OORT.save.register('opening',{version:1,order:16,save:()=>OP.state(),load:...})`; after a load the walk target is recomputed and mid-stop states fall back to 'rest'.
