# ADOPT: crowdevents.js (crowd reactions to big events), 27 Nov 2026

Files: `modules/crowdevents.js`, `modules/crowdevents.test.js`. Global `CE` in the game (`crowdevents.js` exports it under node). Nothing in `src/` or `build.py` is edited by this module; the core thread does the wiring below.

Test: `node oort-game/modules/crowdevents.test.js` gives 34 checks, all pass.

## Steps (exact, each once)
1. Inline `crowdevents.js` right after `barks.js` (same anchor as barks: just before `function lodTick(){`). It must come after `barks.js` and `routines2.js` so its `wTick` wrapper is the outermost one.
2. Wire the game (inside the closure, after the `window.__RT2=R2` block):
```
if(typeof CE!=='undefined'&&typeof wTick==='function'&&typeof OORT!=='undefined'){
 CE.install({seed:()=>WORLD_SEED,people:()=>agents,player:()=>PL,route:(a,x,z)=>route(a,x,z),
  homeOf:a=>{const R=RT.stOf(a);return R&&R.home?{x:R.home.x,z:R.home.z}:null},
  highGround:()=>[70,-12]});
 const _cw=wTick;wTick=function(a,dt){if(CE.covers(a)&&CE.tick(a,dt))return;return _cw(a,dt)};
 OORT.on('frame','crowdevents',dt=>CE.frame(dt),{order:76});
 for(const ev of ['festival.start','festival.end','comet.start','setb.raid','setb.death','fire.start','flood.start','lot.demolished'])
   OORT.on(ev,'crowdevents',p=>CE.event(ev,p));
 OORT.save.register('crowdevents',{version:CE.VER,order:79,save:()=>CE.save(),load:d=>CE.load(d),migrate:{0:CE.migrate[0]}});
}
```
   Check: `OORT.on` must accept custom event names. `festivals.js` already emits `festival.start` and `festival.end` through `OORT.emit`, so the bus exists; confirm that `on()` takes any name, not only the frame and dawn names used so far.
3. Comets: DONE in `comets.js` (where a comet starts it now emits `comet.start {az: st.p.a0}`). `node comets.test.js` still passes (438 checks).
4. Setbacks, demolish and festivals already emit `setb.raid`, `setb.death` (with `why`), `lot.demolished` and `festival.*`. Nothing else to add.
5. Optional: in setbacks `die()`, call `CE.forget(a)` so a dead person's reaction is dropped at once (the `covers` check does not need it: `dead` people are never taken).
6. Optional for the bark director: each frame (or each bark tick) call `CE.drain()` and show a line for each `{a, cue}`. Cues are `festival`, `comet` or `demolish`. The director picks the words (add tags to `barks.data.js`). The module never writes bubbles itself.
7. Optional for music and the HUD: `CE.mood()` gives the town mood from -1 to 1 (decays to 0 on game time).

## What it does
- **Festival gather.** On `festival.start` (once per festival id), civilians within 110 m of the plaza (`cfg.plaza` = [0,-40], the routines `Z` point) walk to a seeded spot 3 to 13 m from the centre, facing it. 80 percent join. They stay until `festival.end`, then routines takes them back. Mood up.
- **Comet.** On `comet.start`, civilians within 120 m of the player (65 percent) stop, stand still and face the comet azimuth for 3.2 to 4.7 s. 20 percent of them also send a `comet` cue. Mood up a little.
- **Raid.** On `setb.raid` (and `setb.death` with `why: 'raid'`), civilians within 80 m of the north gate (`cfg.raidGate` = [120,-5]) walk to their home door (`ctx.homeOf`, else they stay where they are), and sit there for 40 s. Mood down. Repelled raids (`setb.repelled`) do nothing: people do not run when the gates held.
- **Fire and flood.** `fire.start {x,z,r}` makes people within r + 20 m run 30 m straight away from the fire, or in a seeded direction if they stand on it. `flood.start {x,z,r}` sends people within r + 10 m to `highGround` (the tower spot [70,-12]). Both last 25 s. Nothing emits these events yet (setbacks only has a flood stress number). The owner of fires and floods should emit them.
- **Demolish.** On `lot.demolished`, civilians within 30 m glance at the site for 4 s (30 percent send a `demolish` cue). Mood down a little. Reputation is not touched.
- **Mood.** Each event moves the town mood by a small step (festival +0.04, comet +0.02, demolish -0.03, raid -0.10, death -0.15, fire -0.06, flood -0.08), scaled up slightly with the number of witnesses (capped at 3 times). It decays at 0.002 a second.

## Cost and rules
- Between events, the only per-person cost is one Map lookup in `covers()`. Events scan the people list once each. `tick` only runs for people who are reacting.
- Hard cap of 300 reactions at once (`cfg.cap`). Reactions further away from the player than 200 m snap to their end point instead of pathing (detail scaling).
- No `Math.random`, no day numbers. Choices are `hash(seed, person id, event counter, slot)`. Timers run on game seconds passed to `tick` / `frame`.
- Saved: mood and the event counter (section `crowdevents`, version 1, migrate 0 to 1). Reactions are not saved; after a load, people go back to routines.

## Knobs (`CE.cfg`, all tuning guesses)
`gatherShare`, `gatherR`, `plazaSeen`, `gazeSec`, `gazeShare`, `gazeR`, `hideR`, `hideSec`, `raidGate`, `fleeSec`, `fleeMargin`, `fleeRun`, `highGround`, `demolishR`, `demolishSec`, `moodStep`, `moodDecay`, `farR`, `cap`, `on` (0 turns reactions off).

## Not done
- Workers (builders, quarriers, porters, farmers) are not covered. `eligible()` excludes them, so they keep working during a raid or a festival. Adding them needs a `jTick`/`bTick` check on `CE.covers` and a rule for when a worker leaves a work slot. This is a separate step.
- Fire and flood sources do not exist yet (see step 4 notes above).
- Not seen in a headed browser. Whether `a.face` turns the head and whether a hidden person at the door reads well are unchecked. Hidden people stand at the door in `sit` state; they do not go indoors, so an indoor hide would need the routines `hideA` path.
- The bark lines for the cues are not written yet (barks owner).
