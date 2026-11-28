// E0+E1 tests. Run: node --test test/   (from /mnt/project-files/oort-engine)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from '../src/index.js';
import { createRng } from '../src/core/rng.js';

// A toy town: 50 walkers on a random walk, a daily bread count, a payday at 17:00.
function toyTown(E) {
  const r = E.rng('sim'), n = 50, x = new Float64Array(n), z = new Float64Array(n);
  const log = [], st = { bread: 0, coin: 0, paydays: [] };
  E.on('dawn', 'bread', d => { st.bread += 10 + E.rng.int('weather', 5); log.push('dawn' + d); }, { order: 30 });
  E.on('dawn', 'smith', d => log.push('smDawn' + d), { order: 10 });
  E.on('dawn', 'paver', d => log.push('pvDawn' + d), { order: 20 });
  E.on('hour', 'payday', (h, c) => { st.coin += 8; st.paydays.push([c.day, c.dayF]); log.push('pay' + c.day); }, { at: 17 });
  const hashes = [];
  E.on('tick', 'walk', dt => {
    for (let i = 0; i < n; i++) { x[i] += (r() - .5) * dt; z[i] += (r() - .5) * dt; }
    let h = 0; for (let i = 0; i < n; i++) h = (h * 31 + Math.round(x[i] * 1e6) + Math.round(z[i] * 1e6)) | 0;
    hashes.push(h ^ st.bread ^ st.coin);
  });
  return { st, log, hashes };
}

test('legacy stream is bit-identical to the live rnd()', () => {
  let seed = 20261126; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const L = createRng().legacy(20261126);
  for (let i = 0; i < 10000; i++) assert.equal(L(), rnd());
});

test('named streams are stable, independent and save/load exactly', () => {
  const a = createRng(7), b = createRng(7);
  a('sim'); a('sim'); // advancing one stream must not move another
  assert.equal(a('world')(), b('world')());
  assert.notEqual(createRng(7)('sim')(), createRng(8)('sim')());
  const r = createRng(7); for (let i = 0; i < 99; i++) r('x')();
  const saved = JSON.parse(JSON.stringify(r.save()));
  const next = [r('x')(), r('x')()];
  const r2 = createRng(7); r2.load(saved);
  assert.deepEqual([r2('x')(), r2('x')()], next);
});

test('same town at x1, x6 and x24 and any frame rate (determinism)', () => {
  const N = 3 * 4800 + 37; // a bit over 3 game days of 0.1 s steps
  const runs = [[1, 1 / 60], [6, 1 / 60], [24, 1 / 144], [1, 1 / 23]].map(([scale, fdt]) => {
    const E = createEngine({ timeSystems: false }); const t = toyTown(E); E.clock.scale = scale;
    let k = 0; while (E.clock.steps < N) { E.frame(fdt * (1 + 0.3 * Math.sin(k++))); }
    return t;
  });
  for (const t of runs.slice(1)) assert.deepEqual(t.hashes.slice(0, N), runs[0].hashes.slice(0, N));
});

test('headless run() is bit-identical to live advance()', () => {
  const A = createEngine({ timeSystems: false }), ta = toyTown(A);
  const B = createEngine({ timeSystems: false }), tb = toyTown(B);
  A.clock.run(480 * 2);
  while (B.clock.steps < A.clock.steps) B.frame(1 / 60);
  assert.deepEqual(tb.hashes.slice(0, ta.hashes.length), ta.hashes);
  assert.equal(A.clock.steps, 9600);
});

test('runSliced through a job equals run()', () => {
  const A = createEngine({ timeSystems: false }), ta = toyTown(A); A.clock.run(300);
  const B = createEngine({ timeSystems: false }), tb = toyTown(B);
  let done = false; B.job('catchup', () => B.clock.runSliced(300, { perSlice: 97 })).then(() => done = true);
  B.scheduler.drainJobs();
  return Promise.resolve().then(() => { assert.ok(done); assert.deepEqual(tb.hashes, ta.hashes); });
});

test('catch-up is capped at 32 steps and the backlog is dropped', () => {
  const E = createEngine(); E.clock.scale = 24;
  assert.equal(E.frame(0.25), 32);          // 6 s of game would be 60 steps
  assert.equal(E.frame(0), 0);              // backlog dropped, not replayed
  assert.equal(E.frame(5), 32);             // frame dt is clamped to 0.25 s
  E.clock.scale = 1; assert.equal(E.clock.run(100), 1000); // headless has no cap
});

test('boundary order: dawn systems by order, then hour, then tick; payday once a day at 17:00', () => {
  const E = createEngine({ timeSystems: false }); const t = toyTown(E);
  const seen = []; E.on('tick', 'probe', () => { if (t.log.length) seen.push(t.log.splice(0).join(',')); });
  E.clock.run(480 * 3);
  assert.ok(seen.includes('smDawn2,pvDawn2,dawn2'), seen.join(' | '));
  assert.deepEqual(t.st.paydays.map(p => p[0]), [1, 2, 3]);
  for (const [, f] of t.st.paydays) assert.ok(f >= 17 / 24 && f < 17 / 24 + 0.1 / 480 + 1e-12, String(f));
});

test('clock save and load continue bit-identically (spec S9)', () => {
  const A = createEngine({ timeSystems: false }), ta = toyTown(A); A.clock.run(480 * 2);
  const B = createEngine({ timeSystems: false }), tb = toyTown(B); B.clock.run(480);
  const save = JSON.parse(JSON.stringify({ clock: B.clock.save(), rng: B.rng.save(), st: tb.st }));
  const C = createEngine({ timeSystems: false }), tc = toyTown(C);
  C.clock.load(save.clock); C.rng.load(save.rng); Object.assign(tc.st, save.st);
  // the toy keeps walker positions in closures, so compare clock and the rng-driven bread only
  C.clock.run(480);
  assert.equal(C.clock.T, A.clock.T);
  assert.equal(tc.st.bread, ta.st.bread);
  assert.equal(C.rng('sim').getState(), A.rng('sim').getState());
});

test('runUntil wakes at dawn like sleep()', () => {
  const E = createEngine(); E.clock.setT(0.8);
  const n = E.clock.runUntil(c => c.dayF > .225 && c.dayF < .25, { step: .25, max: 4000 });
  assert.ok(n > 0 && n < 4000); assert.equal(E.clock.day, 2);
  assert.ok(E.clock.dayF > .225 && E.clock.dayF < .25);
});

test('events: post waits for the end of the step; emit is immediate', () => {
  const E = createEngine(); const got = [];
  E.sub('lot.done', p => got.push(p.id));
  E.on('tick', 'a', () => { E.post('lot.done', { id: 1 }); got.push('tick-a'); });
  E.on('tick', 'b', () => got.push('tick-b'));
  E.clock.run(0.1);
  assert.deepEqual(got, ['tick-a', 'tick-b', 1]);
});

test('debug guard warns once on Math.random inside a step', () => {
  const warns = [];
  const E = createEngine({ clock: { warn: (...a) => warns.push(a[0]) } });
  E.init({ debug: true });
  E.on('tick', 'bad', () => Math.random());
  E.clock.run(1);
  assert.equal(warns.length, 1);
  assert.equal(typeof Math.random(), 'number'); // restored outside the step
});

test('perf times systems and reports', () => {
  let t = 0; const E = createEngine({ now: () => t });
  E.on('tick', 'slow', () => { t += 0.5; });
  E.frame(0); E.frame(0.1); E.frame(0.1);
  const rep = E.perf.report();
  assert.ok(rep.sections['tick:slow'] > 0 && rep.sections.sim > 0);
});
