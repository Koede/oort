'use strict';
// Plain-node tests for uwlife.js. Run: node uwlife.test.js
const fs = require('fs');
const path = require('path');
const UWLIFE = require('./uwlife.js');
const { C, S } = UWLIFE;

let total = 0, passed = 0;
const fails = [];
function ok(cond, msg) {
  total++;
  if (cond) passed++;
  else { fails.push(msg); console.log('FAIL: ' + msg); }
}
function section(name, fn) {
  try { fn(); }
  catch (e) { ok(false, name + ' threw: ' + String(e && e.stack || e).split('\n').slice(0, 2).join(' | ')); }
}

const BASE = { id: 'b1', house: 'h1', x: 10, z: 20, nx: 0, nz: 1, tx: 1, tz: 0, w: 3.2, d: 1.35, u: .4, y: 5, look: 1 };
function rec(id, extra) { return Object.assign({}, BASE, { id, house: 'h' + id }, extra || {}); }
const OPT = t => ({ tier: t, kind: 'bakery', dist: 'stone' });
const finite = it => [it.x, it.y, it.z, it.sx, it.sy, it.sz].every(Number.isFinite);
const ctxOf = UWLIFE.ctxOf;

// 1. determinism and seeded variation
section('plan determinism', () => {
  UWLIFE.setSeed(12345);
  const a = JSON.stringify(UWLIFE.plan(BASE, OPT(1)));
  const b = JSON.stringify(UWLIFE.plan(BASE, OPT(1)));
  ok(a === b, 'plan not deterministic for the same record, options and seed');
  ok(a.length > 100, 'plan returned almost nothing for the base record');
  const runs = s => { UWLIFE.setSeed(s); return Array.from({ length: 30 }, (_, i) => JSON.stringify(UWLIFE.plan(rec('s' + i), OPT(1)))); };
  const A = runs(12345), B = runs(99999), A2 = runs(12345);
  let diff = 0;
  for (let i = 0; i < 30; i++) if (A[i] !== B[i]) diff++;
  ok(diff >= 20, `seed variation: only ${diff} of 30 ids differ between seeds 12345 and 99999`);
  ok(A.every((s, i) => s === A2[i]), 'same seed did not reproduce the same item lists');
  UWLIFE.setSeed(20261126);
});

// 2. wealth gradient
section('wealth', () => {
  const ids = Array.from({ length: 200 }, (_, i) => 'w' + i);
  const run = t => ids.map(id => UWLIFE.plan(rec(id), OPT(t)));
  const R0 = run(0), R1 = run(1), R2 = run(2);
  const mean = L => L.reduce((s, a) => s + a.length, 0) / L.length;
  const m0 = mean(R0), m1 = mean(R1), m2 = mean(R2);
  ok(m2 > m1 && m1 > m0, `mean item count not ordered: t0 ${m0.toFixed(1)} t1 ${m1.toFixed(1)} t2 ${m2.toFixed(1)}`);
  const hasLaundry = items => items.some(it => it.win && it.dry && it.t === 'hbox' && it.an === 2);
  const share = L => L.filter(hasLaundry).length / L.length;
  const s0 = share(R0), s2 = share(R2);
  ok(s0 > s2, `laundry share tier 0 (${s0}) not above tier 2 (${s2})`);
  const lamps = L => L.reduce((s, items) => s + items.filter(it => it.t === 'lamp').length, 0);
  const l0 = lamps(R0), l2 = lamps(R2);
  ok(l2 > l0, `lamp count tier 2 (${l2}) not above tier 0 (${l0})`);
});

// 3. door lane stays free (tier 1)
section('door lane', () => {
  let checked = 0, bad = 0, ex = null;
  for (let i = 0; i < 200; i++) {
    const r = rec('d' + i);
    for (const it of UWLIFE.plan(r, OPT(1))) {
      if (it.y - r.y < .6 && !it.fig && it.sy > .05) {
        checked++;
        const along = (it.x - r.x) * r.tx + (it.z - r.z) * r.tz;
        const v = (it.x - r.x) * r.nx + (it.z - r.z) * r.nz;
        if (!(Math.abs(along - (-r.u)) >= .55 || v >= 1.0)) {
          bad++;
          if (!ex) ex = { id: r.id, t: it.t, along: +along.toFixed(3), v: +v.toFixed(3), h: +(it.y - r.y).toFixed(3) };
        }
      }
    }
  }
  ok(checked > 0, 'door lane check had no floor items to test');
  ok(bad === 0, `door lane blocked by ${bad} floor items (first: ${JSON.stringify(ex)})`);
});

// 4. item sanity: finite, colour, type, placement
section('item sanity', () => {
  const TYPES = new Set(['box', 'cyl', 'cone', 'sph', 'lamp', 'hbox', 'hcyl', 'flag']);
  const WALLS = ['stone', 'whitewash', 'timber'];
  let n = 0, nonfin = 0, badc = 0, badt = 0, badpos = 0, badh = 0, blNoC = 0, ex = null;
  for (const tier of [0, 1, 2]) for (let i = 0; i < 60; i++) {
    const r = rec('p' + tier + '_' + i);
    const items = UWLIFE.plan(r, { tier, kind: i % 2 ? 'tavern' : 'grocer', dist: WALLS[i % 3] });
    for (const it of items) {
      n++;
      if (!finite(it)) nonfin++;
      if (!(Number.isInteger(it.c) && it.c >= 0 && it.c <= 0xffffff)) badc++;
      if (it.bl && !(Number.isInteger(it.c) && it.c >= 0 && it.c <= 0xffffff)) blNoC++;
      if (!TYPES.has(it.t)) badt++;
      const along = (it.x - r.x) * r.tx + (it.z - r.z) * r.tz;
      const v = (it.x - r.x) * r.nx + (it.z - r.z) * r.nz;
      const h = it.y - r.y;
      if (!(Math.abs(along) <= r.w / 2 + 1.5 && v >= -.1 && v <= 2.2)) { badpos++; ex = ex || { id: r.id, t: it.t, along, v }; }
      if (!(h >= -.4 && h <= 3.2)) { badh++; ex = ex || { id: r.id, t: it.t, h }; }
    }
  }
  ok(n > 0, 'no items generated for the sanity sweep');
  ok(nonfin === 0, `${nonfin} of ${n} items have non-finite position or size`);
  ok(badc === 0 && blNoC === 0, `${badc} items have a bad colour, ${blNoC} bloom items lack one`);
  ok(badt === 0, `${badt} items have a type outside the allowed set`);
  ok(badpos === 0, `${badpos} items sit outside the deck envelope (first: ${JSON.stringify(ex)})`);
  ok(badh === 0, `${badh} items sit outside the height band -0.4..3.2 above the rail base`);
});

// 5. visibility by clock, weather, festival, season
section('vis', () => {
  const noon = ctxOf({ hour: 12, month: 5 }), dawn = ctxOf({ hour: 7.5, month: 5 }), night = ctxOf({ hour: 3, month: 5 });
  const items = [], items2 = [];
  for (let i = 0; i < 60; i++) items.push(...UWLIFE.plan(rec('v' + i), OPT(0)));
  for (let i = 0; i < 60; i++) items2.push(...UWLIFE.plan(rec('x' + i), OPT(2)));
  const V = UWLIFE.vis;
  // laundry: washing-line items (win, hbox, an 2)
  const laundry = items.filter(it => it.win && it.t === 'hbox' && it.an === 2);
  ok(laundry.length > 0, 'no laundry items in tier 0 sample');
  ok(laundry.some(it => V(it, noon) > 0), 'laundry not visible mid-afternoon (hour 12)');
  ok(laundry.every(it => V(it, night) === 0), 'laundry visible at hour 3');
  ok(laundry.every(it => V(it, ctxOf({ hour: 12, month: 5, rain: 1 })) === 0), 'laundry visible in rain');
  ok(items.filter(it => it.win).every(it => V(it, night) === 0), 'a timed prop (win) is visible at hour 3');
  ok(V(laundry[0], dawn) >= 0 && V(laundry[0], dawn) <= 1, 'laundry vis outside 0..1 at dawn');
  // festival
  const fest = items.filter(it => it.fest);
  ok(fest.length > 0, 'no festival items in sample');
  ok(fest.every(it => V(it, noon) === 0), 'festival items visible without a festival');
  const fOn = ctxOf({ hour: 12, month: 5, fest: { id: 'F01', open: 1 } });
  ok(fest.some(it => V(it, fOn) > 0), 'festival items not visible on a festival');
  // bloom
  const bl = items.filter(it => it.bl);
  ok(bl.length > 0, 'no bloom items in sample');
  const m0 = ctxOf({ hour: 12, month: 0 }), m6 = ctxOf({ hour: 12, month: 6 });
  ok(bl.every(it => V(it, m0) <= 0.5 && V(it, m0) > 0), `bloom items evergreen (<=0.5) in month 0: ${bl.filter(it => V(it, m0) > 0).length} of ${bl.length} (winter uses evergreen at 0.5 in vis())`);
  ok(bl.some(it => V(it, m6) > .5), 'bloom items not above 0.5 in month 6');
  // cats
  const cats = items2.filter(it => it.an === 4);
  ok(cats.length > 0, 'no cats in tier 2 sample');
  ok(cats.every(it => V(it, night) === 0), 'cats visible at night');
  ok(cats.some(it => V(it, noon) > 0), 'cats not visible at noon');
  // range
  let oor = 0, swept = 0;
  for (const h of [0, 3, 7.5, 12, 18, 21]) for (const m of [0, 3, 6, 9]) for (const rain of [0, 1]) {
    const cx = ctxOf({ hour: h, month: m, rain, fest: { id: 'F01', open: 1 } });
    for (const it of items2) { const k = V(it, cx); swept++; if (!(k >= 0 && k <= 1)) oor++; }
  }
  ok(oor === 0, `${oor} of ${swept} vis values outside 0..1`);
  // no day numbers: strip // comments, then look for a `day` identifier
  const src = fs.readFileSync(path.join(__dirname, 'uwlife.js'), 'utf8').replace(/\/\/.*$/gm, '');
  ok(!/\bday\b/.test(src), 'uwlife.js reads a day number (identifier `day` found outside comments)');
});

// 6. pose
section('pose', () => {
  UWLIFE.setSeed(20261126);
  const ALL = [];
  for (let i = 0; i < 20; i++) ALL.push(...UWLIFE.plan(rec('pz' + i), OPT(2)));
  let nf = 0, n = 0;
  for (const t of [0, 1.7, 33.3]) for (const wind of [0, 1.6]) {
    const cx = Object.assign(ctxOf({}), { wind });
    for (const it of ALL) {
      const p = UWLIFE.pose(it, 1, t, cx); n++;
      if (![p.x, p.y, p.z, p.rx, p.ry, p.rz, p.sx, p.sy, p.sz].every(Number.isFinite)) nf++;
    }
  }
  ok(n > 0 && nf === 0, `pose gave non-finite values for ${nf} of ${n} samples`);
  // vane follows wind direction (non-tail vanes: ry = atan2(wx,wz) + sway)
  const vanes = ALL.filter(it => it.an === 7 && !it.tail);
  ok(vanes.length > 0, 'no vane items in tier 2 sample');
  const savedWind = S.wind;
  for (const wd of [{ x: .6, z: .8 }, { x: -.9, z: .1 }]) {
    S.wind = wd;
    const cx = ctxOf({});
    for (const t of [0, 2.5]) {
      let bad = 0;
      for (const it of vanes) {
        const p = UWLIFE.pose(it, 1, t, cx);
        const exp = Math.atan2(wd.x, wd.z) + Math.sin(t * .5 + (it.ph || 0)) * .15;
        if (!(Math.abs(p.ry - exp) < 1e-9)) bad++;
      }
      ok(bad === 0, `vane ry does not follow wind (${wd.x},${wd.z}) at t=${t}: ${bad} off`);
    }
  }
  S.wind = savedWind;
  // sway: higher wind, larger tilt
  const maxTilt = (it, wind) => {
    const cx = { wind }; let mx = 0;
    for (let t = 0; t <= 10; t += .1) { const p = UWLIFE.pose(it, 1, t, cx); mx = Math.max(mx, Math.abs(p.rx) + Math.abs(p.rz)); }
    return mx;
  };
  const sway = ALL.filter(it => UWLIFE.pose(it, 1, 0, { wind: 0 }).sw === 1);
  ok(sway.length > 0, 'no sway items in sample');
  let hi = 0, lo = 0;
  for (const it of sway) { hi += maxTilt(it, 1.6); lo += maxTilt(it, 0); }
  ok(hi > lo, `sway: total max tilt at wind 1.6 (${hi.toFixed(3)}) not above wind 0 (${lo.toFixed(3)})`);
});

// 7. planLink
section('planLink', () => {
  const L = { id: 'L1', kind: 'plank', state: 'done', ea: [0, 1, 0], eb: [4, 1, 0], hw: .5 };
  ok(UWLIFE.planLink(Object.assign({}, L, { state: 'closed' }), {}).length === 0, 'closed link produced props');
  ok(UWLIFE.planLink(Object.assign({}, L, { kind: 'gallery' }), {}).length === 0, 'gallery link produced props');
  const out = UWLIFE.planLink(L, { chance: 1 });
  ok(out.length > 20, `plank link produced only ${out.length} items`);
  ok(out.some(i => i.t === 'lamp'), 'plank link has no lamp items');
  ok(out.some(i => i.t === 'flag'), 'plank link has no flag items');
  ok(out.every(finite), 'plank link has non-finite items');
  const ends = [L.ea, L.eb];
  const masts = out.filter(i => i.t === 'cyl');
  ok(masts.length > 0 && masts.every(m => ends.some(e => Math.hypot(m.x - e[0], m.z - e[2]) <= 1.0)), 'a mast is not near an end point');
  ok(JSON.stringify(UWLIFE.planLink(L, { chance: 1 })) === JSON.stringify(out), 'planLink not deterministic');
});

// 8. performance
section('perf', () => {
  const t0 = Date.now();
  let count = 0;
  for (let i = 0; i < 100; i++) count += UWLIFE.plan(rec('f' + i), OPT(2)).length;
  const ms = Date.now() - t0;
  ok(ms < 200, `plan for 100 tier-2 balconies took ${ms} ms`);
  ok(count / 100 < 220, `average ${(count / 100).toFixed(1)} items per balcony (limit 220)`);
});

// 9. visuals with a stub THREE, then frame()
section('visuals', () => {
  const made = [];
  class Color { constructor(h) { this.h = h; } setHex(h) { this.h = h; return this; } }
  class Geo { translate() { return this; } }
  class BufferGeometry { setAttribute() { return this; } }
  class InstancedMesh {
    constructor(geo, mat, count) {
      this.geometry = geo; this.material = mat; this.maxCount = count; this.count = 0; this.visible = true; this.frustumCulled = true;
      this.instanceMatrix = { needsUpdate: false, setUsage() {} };
      this.instanceColor = { needsUpdate: false };
      made.push(this);
    }
    setMatrixAt() {}
    setColorAt() {}
  }
  class Mat { constructor(o) { this.color = new Color((o && o.color) || 0xffffff); } }
  const THREE = {
    BoxGeometry: Geo, CylinderGeometry: Geo, SphereGeometry: Geo, BufferGeometry,
    Float32BufferAttribute: class { constructor(a, n) { this.array = a; this.itemSize = n; } },
    InstancedMesh, MeshLambertMaterial: Mat, MeshBasicMaterial: Mat, Color,
    Matrix4: class { compose() { return this; } },
    Quaternion: class { setFromEuler() { return this; } },
    Euler: class { constructor() {} set() { return this; } },
    Vector3: class { set() { return this; } },
    DoubleSide: 2, DynamicDrawUsage: 35048
  };
  const scene = { add() {} };
  UWLIFE.visuals(THREE, scene);
  ok(made.length === 8, `expected 8 InstancedMesh draw calls, got ${made.length}`);
  const info = () => ({ tier: 2, kind: 'bakery', dist: 'stone' });
  const bal = [rec('b1', { state: 'done' })];
  const cx1 = ctxOf({ hour: 8, month: 5, cam: { x: 10, z: 20 } });
  UWLIFE.frame(.1, cx1, bal, [], info);
  const cx2 = ctxOf({ hour: 8, month: 5, cam: { x: 10, z: 20 } });
  UWLIFE.frame(.1, cx2, bal, [], info);
  ok(S.stats.drawn > 40, `only ${S.stats.drawn} props drawn near the camera`);
  const over = made.filter(m => m.count > C.CAP[m.name.slice('uwlife.'.length)]);
  ok(over.length === 0, `${over.length} InstancedMesh counts exceed C.CAP`);
  // a rail balcony draws nothing
  UWLIFE.dirty();
  UWLIFE.frame(.1, ctxOf({ hour: 8, month: 5, cam: { x: 10, z: 20 } }), [rec('b1', { state: 'rail' })], [], info);
  ok(S.stats.items === 0, `rail balcony produced ${S.stats.items} items`);
  ok(S.stats.drawn === 0, `rail balcony drew ${S.stats.drawn} props`);
});

console.log(passed + ' of ' + total);
if (fails.length) process.exitCode = 1;
