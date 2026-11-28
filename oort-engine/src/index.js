// Kingdom of Oort engine: the single global OORT (ENGINE.md sections 3 and 5).
// Bundled to dist/oort-engine.js as an IIFE. The game passes Three.js in; nothing here imports it.

import { createRng } from './core/rng.js';
import { createEvents } from './core/events.js';
import { createScheduler } from './core/scheduler.js';
import { createClock } from './core/clock.js';
import { createPerf, BUDGET } from './perf/perf.js';
import { createHooks } from './core/hooks.js';
import { createSave } from './save/save.js';

export const VERSION = '0.3.0';

// Builds one engine instance. The bundle creates the global one; tests create their own.
export function createEngine(opts = {}) {
  const perf = createPerf(opts);
  const events = createEvents({ onError: opts.onError });
  const scheduler = createScheduler({ perf: opts.timeSystems === false ? null : perf, now: opts.now });
  const hooks = createHooks();
  const E = {
    version: VERSION, BUDGET, perf, events,
    THREE: null, renderer: null, scene: null, camera: null, debug: false,
    rng: createRng(opts.worldSeed ?? 20261126),
    clock: null,
    on: scheduler.on, off: scheduler.off, job: scheduler.job, scheduler,
    emit: events.emit, post: events.post, sub: events.sub,
    hooks, filter: hooks.filter, apply: hooks.apply, handle: hooks.handle, first: hooks.first,
  };
  E.clock = createClock({ scheduler, events, ...opts.clock });
  E.save = createSave({ engine: E, events, storage: opts.storage, now: opts.wallNow, warn: opts.warn });
  E.save._on = E.on; E.save._job = E.job;

  // init: call once after the renderer, scene and camera exist. Safe to call again to swap them.
  E.init = ({ THREE, renderer, scene, camera, worldSeed, debug = false } = {}) => {
    Object.assign(E, { THREE, renderer, scene, camera, debug });
    if (worldSeed != null && worldSeed !== E.rng.seed) E.rng = createRng(worldSeed);
    E.clock.guardRandom = debug;   // debug: warn once if Math.random runs inside a sim step
    if (typeof addEventListener !== 'undefined' && !E._keys) {
      E._keys = true;
      addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); perf.overlay(); } });
    }
    return E;
  };

  // One call per frame, before rendering: runs sim steps, frame systems and job slices.
  E.frame = realDt => {
    perf.frame();
    perf.begin('sim'); const n = E.clock.advance(realDt); perf.end('sim');
    scheduler.run('frame', realDt, { alpha: E.clock.alpha, steps: n });
    perf.begin('jobs'); scheduler.runJobs(BUDGET.jobs); perf.end('jobs');
    return n;
  };
  // One call per frame, after renderer.render: samples draw calls and refreshes the overlay.
  E.afterRender = realDt => { perf.sample(E.renderer); perf.draw(realDt); };

  return E;
}

const OORT = createEngine();
export default OORT;
