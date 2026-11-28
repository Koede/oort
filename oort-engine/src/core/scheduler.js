// Ordered systems per phase, plus a time-budgeted job queue (ENGINE.md section 5).
// Phases: pre (first in every step), dawn, hour, tick, season (sim) and frame (view).
// Lower `order` runs first; ties keep registration order. Re-registering a name replaces it.

const PHASES = ['pre', 'dawn', 'hour', 'tick', 'season', 'frame'];

export function createScheduler({ perf, now = () => performance.now() } = {}) {
  const lists = Object.fromEntries(PHASES.map(p => [p, []]));
  let seq = 0;
  const jobs = [];

  function on(phase, name, fn, opts = {}) {
    if (!lists[phase]) throw new Error(`OORT.on: unknown phase "${phase}"`);
    if (typeof fn !== 'function') throw new Error(`OORT.on: ${name} needs a function`);
    off(phase, name);
    lists[phase].push({ name, fn, order: opts.order ?? 50, at: opts.at, seq: seq++ });
    lists[phase].sort((a, b) => a.order - b.order || a.seq - b.seq);
    return () => off(phase, name);
  }
  function off(phase, name) {
    const l = lists[phase]; const i = l.findIndex(s => s.name === name);
    if (i >= 0) l.splice(i, 1);
  }
  // Runs every system of a phase. `at` (hour systems) filters by the hour number.
  function run(phase, arg, ctx) {
    for (const s of lists[phase]) {
      if (s.at != null && s.at !== arg) continue;
      if (perf) perf.begin(phase + ':' + s.name);
      s.fn(arg, ctx);
      if (perf) perf.end(phase + ':' + s.name);
    }
  }

  // Jobs: generator functions that yield between slices. Each frame they share `budgetMs`.
  function job(name, gen, { budgetMs = 1.5, priority = 0 } = {}) {
    const it = typeof gen === 'function' ? gen() : gen;
    let done, fail;
    const promise = new Promise((res, rej) => { done = res; fail = rej; });
    jobs.push({ name, it, budgetMs, priority, done, fail });
    jobs.sort((a, b) => b.priority - a.priority);
    return promise;
  }
  // Called once per frame; returns ms spent.
  function runJobs(totalMs = 1.5) {
    const t0 = now();
    while (jobs.length && now() - t0 < totalMs) {
      const j = jobs[0];
      const tj = now();
      try {
        let r;
        do { r = j.it.next(); } while (!r.done && now() - tj < Math.min(j.budgetMs, totalMs));
        if (r.done) { jobs.shift(); j.done(r.value); }
        else { jobs.push(jobs.shift()); }   // round-robin with other jobs
      } catch (e) { jobs.shift(); j.fail(e); }
    }
    return now() - t0;
  }
  // Runs every queued job to the end (headless runs and tests).
  function drainJobs() { while (jobs.length) runJobs(1e9); }

  return { on, off, run, job, runJobs, drainJobs, list: p => lists[p].map(s => s.name), jobCount: () => jobs.length };
}

export { PHASES };
