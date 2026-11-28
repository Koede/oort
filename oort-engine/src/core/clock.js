// Fixed-step game clock (ENGINE.md section 5, spec 3.1 and 3.2).
//
// Time is kept as a whole number of steps since a start time, so game time never drifts
// with frame rate. One step: time advances, then dawn systems (if a day boundary was
// crossed), hour systems (if an hour boundary was crossed), season systems, tick systems,
// and finally the event bus flushes posted events.
//
// Game-time conventions match the live game: T is in days, day = floor(T) + 1,
// dayF = T % 1, one day = 480 real seconds, dawn fires at the day boundary (dawnAt = 0).

export function createClock({ scheduler, events, TICK = 0.1, DAY = 480, T0 = 0.655, dawnAt = 0,
                              seasonDays = 21, maxSteps = 32, maxFrameDt = 0.25, guardRandom = false, warn = console.warn } = {}) {
  let base = T0, steps = 0, acc = 0, stepDt = TICK;   // stepDt: real seconds of the step being run
  let T = T0, inStep = false, randomWarned = false;

  const dayOf = t => Math.floor(t - dawnAt) + 1;
  const hourOf = t => Math.floor((((t % 1) + 1) % 1) * 24);

  const c = {
    TICK, DAY, scale: 1, alpha: 0, maxSteps, guardRandom, paused: false,
    get T() { return T; },
    get day() { return dayOf(T); },
    get dayF() { return ((T % 1) + 1) % 1; },
    get hour() { return hourOf(T); },
    get steps() { return steps; },
    get inStep() { return inStep; },
    get dt() { return stepDt; },
  };

  const ctx = { dt: TICK, T: 0, day: 0, dayF: 0, hour: 0, headless: false, coarse: false };

  function step(dt, headless) {
    const t0 = T;
    // Coarse steps (run with a different step size) rebase so T stays exact afterwards.
    if (dt !== TICK) { base = T + dt / DAY; steps = 0; T = base; }
    else { steps++; T = base + steps * (TICK / DAY); }
    stepDt = dt;
    ctx.dt = dt; ctx.T = T; ctx.day = dayOf(T); ctx.dayF = c.dayF; ctx.hour = hourOf(T);
    ctx.headless = headless; ctx.coarse = dt !== TICK;
    inStep = true;
    let mr;
    if (c.guardRandom) { mr = Math.random; Math.random = guarded(mr); }
    try {
      scheduler.run('pre', dt, ctx);   // e.g. copy clock time into game globals before dawn and hour work
      const d0 = dayOf(t0), d1 = dayOf(T);
      for (let d = d0 + 1; d <= d1; d++) {
        scheduler.run('dawn', d, ctx);
        if (events) events.emit('day.dawn', { day: d });
        if (seasonDays > 0 && (d - 1) % seasonDays === 0 && d > 1) scheduler.run('season', (d - 1) / seasonDays, ctx);
      }
      // Hours crossed: walk from the hour after t0 up to T (normally zero or one).
      const h0 = Math.floor(t0 * 24), h1 = Math.floor(T * 24);
      for (let h = h0 + 1; h <= h1; h++) scheduler.run('hour', ((h % 24) + 24) % 24, ctx);
      scheduler.run('tick', dt, ctx);
    } finally {
      if (mr) Math.random = mr;
      inStep = false;
    }
    if (events) events.flush();
  }

  function guarded(orig) {
    return function () {
      if (!randomWarned) { randomWarned = true; warn('[OORT] Math.random called inside a sim step; use OORT.rng(name). Stack:', new Error().stack); }
      return orig();
    };
  }

  // Live play: call once per frame with real seconds. Returns steps run.
  c.advance = realDt => {
    if (c.paused) { c.alpha = 0; return 0; }   // e.g. while a save is being restored
    acc += Math.min(Math.max(realDt, 0), maxFrameDt) * c.scale;
    let n = 0;
    while (acc >= TICK && n < c.maxSteps) { step(TICK, false); acc -= TICK; n++; }
    if (n === c.maxSteps && acc >= TICK) acc = 0;   // drop the backlog rather than freeze
    c.alpha = acc / TICK;
    return n;
  };

  // Headless fast path: whole steps, no rendering, no cap. step defaults to TICK, which is
  // bit-identical to live play; a coarser step (e.g. 0.25) is faster but not identical.
  c.run = (seconds, { step: dt = TICK } = {}) => {
    const n = Math.round(seconds / dt);
    for (let i = 0; i < n; i++) step(dt, true);
    return n;
  };
  // Run until pred(clock) is true or max steps pass (e.g. sleep until dawn). Returns steps run.
  c.runUntil = (pred, { step: dt = TICK, max = 1e6 } = {}) => {
    let n = 0;
    while (!pred(c) && n < max) { step(dt, true); n++; }
    return n;
  };
  // Sliced version for OORT.job (offline catch-up without freezing the page).
  c.runSliced = function* (seconds, { step: dt = TICK, perSlice = 200 } = {}) {
    const n = Math.round(seconds / dt);
    for (let i = 0; i < n; i++) { step(dt, true); if (i % perSlice === perSlice - 1) yield i + 1; }
    return n;
  };

  c.save = () => ({ v: 1, base, steps, TICK });
  c.load = d => {
    // Same TICK: restore base and step count exactly, so a loaded game stays bit-identical
    // to one that never saved (spec S9). Another TICK: rebase to the same T.
    if (d.TICK === TICK) { base = d.base; steps = d.steps; }
    else { base = d.base + d.steps * (d.TICK / DAY); steps = 0; }
    T = base + steps * (TICK / DAY); acc = 0;
  };
  c.setT = t => { base = t; steps = 0; T = t; acc = 0; };

  return c;
}
