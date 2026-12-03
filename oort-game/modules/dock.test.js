// dock.test.js: the Tidewrack dock network is one connected walkable network and grows by need (run: node dock.test.js)
// Geometry of the fixed parts is copied from shantytown.js (TW_PLOTS, boardwalk stubs) and pierworks.js (pad, pier root).
const assert = require('assert');
const DKmake = require('./dock.js');

const basePlots = () => { const a = [];
  for (let i = 0; i < 10; i++) a.push({ id: 'W' + i, x: -10.5 - i * 2.1, z: i % 2 ? 11.2 : 15.4, side: -1, row: i % 2 });
  for (let i = 0; i < 8; i++) a.push({ id: 'E' + i, x: 14.5 + i * 2.2, z: i % 2 ? 11.2 : 15.4, side: 1, row: i % 2 });
  return a };
const fixed = { pad: { n: 'pad', x0: -10, x1: 10, z0: 8, z1: 22 }, pierRoot: { n: 'pierRoot', x0: -1.5, x1: 1.5, z0: 22, z1: 34 } };

function world(opts = {}) {
  const TW = basePlots(), taken = {}, log = [], posts = [];
  const sh = { shacks: [], ctx: { quay: 1 }, freePlots: () => TW.filter(p => !taken[p.id]) };
  const env = { SHANTY: () => sh, TW_PLOTS: () => TW, twG: () => ({ userData: {} }), twBox() {}, twFlush() {}, log: m => log.push(m), post: (n, d) => posts.push([n, d]),
    OV: () => ({ want: opts.want == null ? 0 : opts.want, room: 0, rising: () => 0 }), rng: n => { let h = 7; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296) } };
  const DK = DKmake(env);
  const fillShore = () => { for (const p of TW) taken[p.id] = 1 };
  const dawn = o => { const sg = DK.dawn(o || { P: 0 }); fillShore(); return sg };   // new plots get taken, as the shanty roll would
  return { DK, TW, sh, taken, log, posts, fillShore, env, dawn };
}
const touch = (a, b, m = 0.05) => a.x0 <= b.x1 + m && a.x1 >= b.x0 - m && a.z0 <= b.z1 + m && a.z1 >= b.z0 - m;
function allDecks(DK) { return [fixed.pad, fixed.pierRoot, ...DK.decks()] }
function components(ds) {
  const seen = new Set(), comps = [];
  ds.forEach((d, i) => { if (seen.has(i)) return; const stack = [i], comp = []; seen.add(i);
    while (stack.length) { const c = stack.pop(); comp.push(ds[c].n); ds.forEach((e, j) => { if (!seen.has(j) && touch(ds[c], e)) { seen.add(j); stack.push(j) } }) }
    comps.push(comp) });
  return comps }
const dist = (p, r) => { const f = { x0: p.x - 1.3, x1: p.x + 1.3, z0: p.z - 1.2, z1: p.z + 1.2 };
  return Math.hypot(Math.max(r.x0 - f.x1, 0, f.x0 - r.x1), Math.max(r.z0 - f.z1, 0, f.z0 - r.z1)) };
const overlap = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.01 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.01;

let pass = 0;
const ok = (fn, name) => { fn(); pass++; console.log('ok - ' + name) };

ok(() => { const { DK } = world(); assert.strictEqual(components(allDecks(DK)).length, 1, JSON.stringify(components(allDecks(DK)))) },
  'pad, pier root, both stubs and the bay are one connected network');
ok(() => { const { DK } = world(); const ds = allDecks(DK).filter(d => d.n !== 'bay'); assert.ok(components(ds).length > 1) },
  'without the bay the east stub is cut off (the test would catch a lost join)');
ok(() => { const { DK, TW } = world(); const ds = allDecks(DK);
  assert.deepStrictEqual(TW.filter(p => Math.min(...ds.map(d => dist(p, d))) > 1).map(p => p.id), []) }, 'every starting shack plot stands within 1 m of a deck');

ok(() => { const w = world({ want: 5 }); assert.strictEqual(w.DK.dawn({ P: 1 }), null); assert.strictEqual(w.DK.S.ext.E + w.DK.S.ext.W, 0) },
  'no growth while a shore plot is free');
ok(() => { const w = world({ want: 0 }); w.fillShore(); assert.strictEqual(w.DK.dawn({ P: .1 }), null) }, 'shore full but nobody waiting: no growth');
ok(() => { const w = world({ want: 2 }); w.fillShore(); assert.strictEqual(w.DK.dawn({ P: 0, raid: 1 }), null) }, 'no growth on a raid dawn');
ok(() => { const w = world({ want: 0 }); w.fillShore(); w.sh.ctx.quay = 0; assert.strictEqual(w.DK.dawn({ P: 1 }), null) }, 'no growth before the Quay stands');

ok(() => { const w = world({ want: 2 }); w.fillShore(); const n0 = w.TW.length, seg = w.dawn();
  assert.ok(seg && seg.plots.length === 2); assert.strictEqual(w.TW.length, n0 + 2); assert.strictEqual(w.DK.S.ext.E + w.DK.S.ext.W, 1);
  assert.ok(w.posts.some(p => p[0] === 'dock.grown')) }, 'shore full and people waiting: exactly one segment with two plots per dawn');

ok(() => { const w = world({ want: 4 }); w.fillShore(); const added = [];
  for (let i = 0; i < 10; i++) { const s = w.dawn(); if (s) added.push(s) }
  assert.strictEqual(added.length, 6, 'cap 3 per side'); assert.strictEqual(w.DK.S.ext.E, 3); assert.strictEqual(w.DK.S.ext.W, 3);
  assert.strictEqual(w.DK.dawn({ P: 1 }), null) }, 'growth stops at 3 segments a side; the piers take the rest');

ok(() => { const w = world({ want: 4 }); w.fillShore(); for (let i = 0; i < 6; i++) { w.dawn(); const ds = allDecks(w.DK);
    assert.strictEqual(components(ds).length, 1, 'after segment ' + (i + 1) + ': ' + JSON.stringify(components(ds))) } },
  'after every dawn each new segment is attached: still one connected network');

ok(() => { const w = world({ want: 4 }); w.fillShore(); for (let i = 0; i < 6; i++) w.dawn(); const ds = allDecks(w.DK);
  for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) if (/Ext/.test(ds[i].n + ds[j].n)) assert.ok(!overlap(ds[i], ds[j]), ds[i].n + ' overlaps ' + ds[j].n);
  const dang = w.TW.filter(p => Math.min(...ds.map(d => dist(p, d))) > 1); assert.deepStrictEqual(dang.map(p => p.id), []);
  const ids = w.TW.map(p => p.id); assert.strictEqual(new Set(ids).size, ids.length, 'plot ids unique') }, 'grown decks never overlap, every plot (new ones too) is on or beside a deck');

ok(() => { const w = world({ want: 4 }); w.fillShore(); const E0 = 31, W0 = -30;
  for (let i = 0; i < 6; i++) w.dawn();
  const ex = w.DK.decks().filter(d => /Ext/.test(d.n)); const east = ex.filter(d => d.x0 >= E0 - .01), west = ex.filter(d => d.x1 <= W0 + .01);
  assert.strictEqual(east.length, 3); assert.strictEqual(west.length, 3);
  assert.ok(Math.max(...east.map(d => d.x1)) <= 31 + 3 * 4.4 + .01); assert.ok(Math.min(...west.map(d => d.x0)) >= -30 - 3 * 4.4 - .01) }, 'segments extend straight out of the stub ends (east to 44.2, west to -43.2)');

ok(() => { const a = world({ want: 4 }), b = world({ want: 4 }); a.fillShore(); b.fillShore(); const ra = [], rb = [];
  for (let i = 0; i < 6; i++) { ra.push(a.dawn().side); rb.push(b.dawn().side) } assert.deepStrictEqual(ra, rb) }, 'same seed, same growth order');

ok(() => { const a = world({ want: 4 }); a.fillShore(); for (let i = 0; i < 4; i++) a.dawn(); const d = JSON.parse(JSON.stringify(a.DK.save()));
  const b = world(); b.DK.load(d); assert.strictEqual(b.DK.S.ext.E, a.DK.S.ext.E); assert.strictEqual(b.DK.S.ext.W, a.DK.S.ext.W);
  assert.strictEqual(b.TW.length, a.TW.length); assert.deepStrictEqual(b.TW.map(p => p.id), a.TW.map(p => p.id));
  assert.deepStrictEqual(b.DK.decks().map(x => x.x0 + ':' + x.x1).sort(), a.DK.decks().map(x => x.x0 + ':' + x.x1).sort()) }, 'save and load restore the extension decks and plots');

ok(() => { const w = world({ want: 0 }); w.fillShore(); assert.ok(w.DK.dawn({ P: .7 })) }, 'strong shanty pressure also counts as need');

console.log(pass + ' checks passed');
