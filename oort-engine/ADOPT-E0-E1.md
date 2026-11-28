# Adopting engine E0 and E1 (for the game code thread)

Engine 0.1.0, 26 Nov 2026. Hold until the river and organic plot growth milestone has landed, as agreed. Contract: `/mnt/project-files/oort-game/ENGINE.md` section 5.

## What you get

- `OORT.clock`: fixed 0.1 s sim steps, time scale for the T key, catch-up cap of 32 steps per frame, headless `run`, `runUntil` and `runSliced`.
- `OORT.rng`: named seeded streams, and `OORT.rng.legacy(20261126)`, which is bit-identical to today's `rnd()`.
- `OORT.on` (systems by phase with `order` and `at`), `OORT.job` (sliced background work), `OORT.emit`, `post` and `sub`.
- `OORT.perf` and the F3 overlay: frame ms, draw calls, triangles, ms per system against the budget.

## Step 1: engine, clock and overlay (no change to the town)

Add these lines to `build.py` just before the final `open('kingdom-of-oort.html','w')`:

```python
# ---- engine E0+E1 ----
TAG='<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
rep(TAG,TAG+'\n<script>'+open('/mnt/project-files/oort-engine/dist/oort-engine.js',encoding='utf8').read()+'</script>')
rep("function sim(dt){T+=dt/DAY;","function sim(dt){return OORT.clock.run(dt,{step:dt})}\nfunction simStep(dt){T=OORT.clock.T;")
rep(" let s=dt*SPD[spI];while(s>0){const d=Math.min(.12,s);sim(d);s-=d}"," OORT.clock.scale=SPD[spI];OORT.frame(dt);")
rep(" R.render(scene,cam)}"," R.render(scene,cam);OORT.afterRender(dt)}")
rep("log('The builders are already at work.');hud();requestAnimationFrame(frame);","OORT.init({THREE,renderer:R,scene,camera:cam});OORT.on('tick','sim',simStep);\nlog('The builders are already at work.');hud();requestAnimationFrame(frame);")
```

What this does:

- The old `sim(dt)` body becomes `simStep(dt)`, a tick system that reads `T` from the clock instead of adding to it. Everything else in it (dawn, work hours, agents, `ecTick`) is unchanged.
- `sim(dt)` stays as a name and runs one headless step of exactly `dt`, so `sleep()`, the seeding code and every test that calls `sim(.25)` or `__oort.sim(...)` behave exactly as today.
- `frame()` no longer splits time itself. The clock runs whole 0.1 s steps; at x24 that is 12 steps a 50 ms frame, under the 32 cap.
- The clock starts at `T = 0.655`, the same as the game.
- The build-speed slider is untouched: it stays your agent-level multiplier, not `clock.scale`.

Checked on a scratch copy of today's sources (with `hamlet.js` and `river.js`): `test/t.js` gives identical results to the unmodified build after 3 fast days (T 3.7833, 3 built, the same stores to the unit, Starhew Scriptorium 906 of 2292). The F3 overlay sits under the Time and Travel buttons. On the seed town it reads 397 draw calls and 325k triangles; the sim tick costs 0.05 ms.

Optional for the offline catch-up (8 game days) without freezing the page:

```js
OORT.job('offline', () => OORT.clock.runSliced(days*480, { step: .25, perSlice: 200 })).then(() => hud());
```

## Step 2: named random streams (changes the seeded layout)

Do this when you are ready to accept a new seeded town, at the same milestone or later.

1. Replace the body of `rnd` with a stream: `const rnd=OORT.rng.legacy(20261126);`. Same numbers as today, so nothing changes yet. Check with `test/t.js`.
2. Then give separate jobs their own streams, so that adding a building or a person no longer shifts everything after it:
   - world generation (terrain, trees, plots): `OORT.rng('world')`
   - each lot's blueprint and bake colours: `OORT.rng('blueprint.'+L.id)` (needed for save and load in E4)
   - agent decisions in the tick: `OORT.rng('sim')`, or `OORT.rng('agent.'+a.npcSeed)` per person
   - cosmetic only (trail dabs, speckle, bake colour jitter that is not saved): `OORT.rng('fx')`, or keep `Math.random`
3. To find stray `Math.random` in the sim, pass `debug:true` to `OORT.init`. The first call inside a sim step logs one warning with its stack trace. Today that will name `dab()` (trail marks inside `walk()`), which should move to the `fx` stream.

## Ready for E2 (not part of this delivery)

E2 moves `smDawn`, `pvDawn`, the core dawn, `ecTick` and the other per-step patches onto hooks:

```js
OORT.on('dawn','smith',smDawn,{order:10}); OORT.on('dawn','paver',pvDawn,{order:20}); OORT.on('dawn','core',dawn,{order:30});
OORT.on('hour','payday',ecPayday,{at:17});   // once a day at dayF .708, after hour 16's production ticks
```

Dawn fires at the day boundary, as `sim()` does today. Hour systems with `at:17` run in the first step past 17:00. Within a step the order is dawn, then hour, then tick. All of this is tested already (`test/e1.test.js`).

## Files

- `dist/oort-engine.js`: the 15 KB bundle to inline. Do not edit it; it is rebuilt from `src/` with `node build.mjs`.
- `src/`: the engine source (`core/clock.js`, `core/rng.js`, `core/scheduler.js`, `core/events.js`, `perf/perf.js`, `index.js`).
- `test/`: run with `node --test test/e1.test.js test/bundle.test.js` (13 tests).
