// E4 tests: codec, envelope, storage, migration, determinism across save and load.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from '../src/index.js';
import { createCodec } from '../src/save/codec.js';

class Mesh { constructor() { this.isObject3D = true; this.children = []; } }
const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };

test('codec: typed arrays, refs, sets, maps, NaN; views dropped; nested view objects dropped whole', () => {
  const agents = [{ name: 'Tamsin' }, { name: 'Orrin' }], lots = [{ id: 'L0' }];
  const c = createCodec(); c.table('agents', () => agents); c.table('lots', () => lots);
  agents[0].friend = agents[1]; agents[0].lot = lots[0]; agents[0].g = new Mesh(); agents[0].fn = () => 1;
  agents[0].hi = { mesh: new Mesh(), t: 3 };                 // view-bearing nested object
  agents[0].path = [[1, 2], [3, 4]]; agents[0].bad = NaN; agents[0].tags = new Set(['a', 'b']); agents[0].m = new Map([['k', 1]]);
  agents[0].wear = new Float32Array([0.5, 1.25, 7]);
  c.begin(); const d = JSON.parse(JSON.stringify(c.encode(agents[0], ['name']))); c.end();
  assert.deepEqual(Object.keys(d).sort(), ['bad', 'friend', 'lot', 'm', 'path', 'tags', 'wear']);
  const fresh = { name: 'x', g: 'keep', wear: new Float32Array(3) }, keepWear = fresh.wear;
  c.decodeInto(fresh, d);
  assert.equal(fresh.friend, agents[1]); assert.equal(fresh.lot, lots[0]); assert.equal(fresh.g, 'keep');
  assert.ok(Number.isNaN(fresh.bad)); assert.ok(fresh.tags.has('b')); assert.equal(fresh.m.get('k'), 1);
  assert.equal(fresh.wear, keepWear); assert.deepEqual([...fresh.wear], [0.5, 1.25, 7]);   // copied in place
});

test('codec: merge keeps identity of nested plain objects', () => {
  const blocker = { x0: 0, off: true }, L = { b: blocker, st: 1 };
  const c = createCodec(); c.begin(); const d = c.encode({ b: { x0: 0, off: false }, st: 9 }); c.end();
  c.decodeInto(L, d); assert.equal(L.b, blocker); assert.equal(blocker.off, false); assert.equal(L.st, 9);
});

test('save: snapshot, write, rotate, peek, restore, hash stable', async () => {
  const store = mem();
  const E = createEngine({ storage: store }); const town = { stone: 5, wear: new Uint8Array([0, 1, 2, 3]) };
  E.save.setGame('v19'); E.save.meta(() => ({ pop: 7 }));
  E.save.register('town', { version: 1, save: () => E.save.codec.encode(town), load: d => E.save.codec.decodeInto(town, d) });
  E.on('tick', 'sim', () => { town.stone += E.rng('sim').int(3); });
  E.clock.run(480);
  const m1 = await E.save.now('auto'); town.stone += 100; await E.save.now('auto');
  assert.equal(E.save.peek('auto2').hash, m1.hash); assert.equal(E.save.peek('auto1').pop, 7);
  assert.ok(store.getItem('oort.save.auto1').startsWith('z:'));    // gzip in Node 22
  const F = createEngine({ storage: store }); const town2 = { stone: 0, wear: new Uint8Array(4) };
  F.save.register('town', { version: 1, save: () => F.save.codec.encode(town2), load: d => F.save.codec.decodeInto(town2, d) });
  await F.save.restore('auto2');
  assert.equal(town2.stone, town.stone - 100); assert.deepEqual([...town2.wear], [0, 1, 2, 3]);
  assert.equal(F.clock.T, E.clock.T); assert.equal(F.rng('sim').getState(), E.rng('sim').getState());
});

test('save: migrations run in order; a missing section keeps fresh state', async () => {
  const store = mem(); const E = createEngine({ storage: store });
  E.save.register('econ', { version: 1, save: () => ({ coin: 5 }), load: () => {} });
  await E.save.now('manual');
  const F = createEngine({ storage: store }); let got = null; let fresh = 'untouched';
  F.save.register('econ', { version: 3, save: () => ({}), load: d => { got = d; }, migrate: { 1: d => ({ drips: d.coin * 10 }), 2: d => ({ ...d, v3: true }) } });
  F.save.register('bazaar', { version: 1, save: () => ({}), load: () => { fresh = 'loaded'; } });
  await F.save.restore('manual');
  assert.deepEqual(got, { drips: 50, v3: true }); assert.equal(fresh, 'untouched');
});

test('save: continue after load is bit-identical to never saving (spec S9)', async () => {
  const mk = store => { const E = createEngine({ storage: store }); const st = { x: new Float64Array(20), bread: 0 };
    E.save.register('st', { version: 1, save: () => E.save.codec.encode(st), load: d => E.save.codec.decodeInto(st, d) });
    E.on('tick', 'walk', () => { const r = E.rng('sim'); for (let i = 0; i < 20; i++) st.x[i] += r() - .5; });
    E.on('dawn', 'bake', () => { st.bread += E.rng.int('weather', 9); });
    return { E, st }; };
  const store = mem(); const A = mk(store); A.E.clock.run(480 * 2); await A.E.save.now('manual'); A.E.clock.run(480 * 3);
  const B = mk(store); await B.E.save.restore('manual'); B.E.clock.run(480 * 3);
  assert.deepEqual([...B.st.x], [...A.st.x]); assert.equal(B.st.bread, A.st.bread); assert.equal(B.E.clock.T, A.E.clock.T);
  assert.equal(B.E.save.hash(B.E.save.snapshot()), A.E.save.hash(A.E.save.snapshot()));
});

test('bootResume: ?new, ?resume=slot, latest; paused clock does not advance', async () => {
  const store = mem(); const E = createEngine({ storage: store }); E.save.register('x', { save: () => 1, load: () => {} });
  E.clock.run(480 * 3); await E.save.now('manual');
  assert.equal(E.save.bootResume({ search: '?new' }), null);
  assert.equal(E.save.bootResume({ search: '?resume=manual' }).day, E.clock.day);
  assert.equal(E.save.bootResume({ search: '' }).slot, 'manual');
  assert.equal(E.save.bootResume({ search: '', auto: false }), null);
  E.clock.paused = true; assert.equal(E.frame(0.1), 0); E.clock.paused = false; assert.equal(E.frame(0.1), 1);
});

test('autosave queues one background save per dawn', async () => {
  const store = mem(); const E = createEngine({ storage: store }); E.save.register('x', { save: () => 1, load: () => {} });
  E.save.autosave({ onHide: false });
  E.clock.run(480 * 2);                    // two dawns while headless: one pending job
  E.scheduler.drainJobs(); await new Promise(r => setTimeout(r, 50));
  assert.ok(E.save.peek('auto1')); assert.equal(E.save.peek('auto2'), null);
});

test('save.now: a manual save asked for during an autosave still writes its own slot', async () => {
  const st = mem(), E = createEngine({ storage: st, warn: () => {} });
  let n = 0; E.save.register('n', { save: () => ++n, load: () => {} });
  const [a, m, a2] = await Promise.all([E.save.now('auto'), E.save.now('manual'), E.save.now('auto')]);
  assert.equal(a.slot, 'auto1'); assert.equal(m.slot, 'manual'); assert.ok(E.save.peek('manual'));
  assert.equal(a2.slot, 'auto1');
});
