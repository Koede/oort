// node modules/cliffside.test.js [seed]: layout, reach, walking surface, growth and determinism checks for cliffside.js (no THREE needed)
const CLmake = require('./cliffside.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } };
function make(seed) {
  const SH = { shacks: [], seed };
  const PL = [];
  const CL = CLmake({ SHANTY: () => SH, TW_PLOTS: () => PL, rng: n => CL.mk(n, seed), seed: () => seed, quay: () => true });
  CL.layout(seed); CL.install(); return { CL, SH, PL, S: CL.S };
}
const hit = (p, q, m) => p.x0 < q.x1 + m && p.x1 > q.x0 - m && p.z0 < q.z1 + m && p.z1 > q.z0 - m;
for (const seed of [7, 11, 23, 99, 5, 42, 1234, 0, 31337, 8675309]) {
  const { CL, SH, PL, S } = make(seed), tag = ' (seed ' + seed + ')';
  ok(S.plots.length >= 18 && S.plots.length <= 48, 'plot count ' + S.plots.length + tag);
  ok(S.plots.filter(p => p.upper).length === 8, 'eight plots on the stair-streets' + tag);
  ok(S.plots.filter(p => p.lan).length === 1, 'one lantern plot' + tag);
  ok(PL.length === S.plots.length && PL[0] === S.plots[0], 'TW_PLOTS is filled in place' + tag);
  ok(new Set(S.plots.map(p => p.id)).size === S.plots.length, 'plot ids unique' + tag);
  // facing rule used by tidewrack2: even id number = south row (door toward -z), odd = north row (door toward +z)
  for (const p of S.plots) { if (p.spur) continue; const n = +String(p.id).slice(1), south = n % 2 === 0; ok((p.row === 'S') === south, 'row matches id parity ' + p.id + tag); ok((p.yaw === Math.PI) === south, 'yaw matches row ' + p.id + tag) }
  const jp = S.plots.filter(p => p.spur), sp = S.decks.filter(d => d.spur);
  ok(sp.length >= 3 && sp.length <= 14, 'finger jetties ' + sp.length + tag);
  ok(jp.length >= 8, 'plots on the fingers ' + jp.length + tag);
  for (const p of jp) { const d = S.decks.find(q => q.id === p.deck); ok(d && d.spur && Math.abs(p.fx - d.a[0]) < .01 && p.fz >= d.a[1] && p.fz <= d.b[1] + .01, 'finger door point on its spur ' + p.id + tag); ok(p.need.indexOf(d.par) >= 0, 'finger chain reaches its lane ' + p.id + tag) }
  ok(new Set(sp.map(d => d.b[1])).size >= 2, 'fingers vary in length' + tag);
  // no overlaps with decks (other than the plot's own serving deck), other plots or the keep-clear areas
  const fp = p => ({ x0: p.x - (p.hx || CL.cfg.fpX), x1: p.x + (p.hx || CL.cfg.fpX), z0: p.z - (p.hz || CL.cfg.fpZ), z1: p.z + (p.hz || CL.cfg.fpZ) });
  const dr = d => { const hw = d.hw, [ax, az] = d.a, [bx, bz] = d.b; return Math.abs(bx - ax) >= Math.abs(bz - az) ? { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: az - hw, z1: az + hw } : { x0: ax - hw, x1: ax + hw, z0: Math.min(az, bz), z1: Math.max(az, bz) } };
  for (const p of S.plots) {
    const f = fp(p);
    for (const q of S.plots) if (q !== p) ok(!hit(f, fp(q), 0), 'plots ' + p.id + ' and ' + q.id + ' overlap' + tag);
    for (const d of S.decks) if (d.kind !== 'link' && d.id !== p.deck && !p.upper) ok(!hit(f, dr(d), 0), 'plot ' + p.id + ' sits on deck ' + d.id + tag);
    for (const e of CL.EX) if (!e.up || p.upper) ok(!hit(f, e, 0), 'plot ' + p.id + ' in a keep-clear area' + tag);
    ok(f.z0 >= (p.upper ? 1.9 : 2), 'plot ' + p.id + ' clears the rock face' + tag);
    ok(Math.abs(p.x) <= 70, 'plot ' + p.id + ' inside the coast span' + tag);
    if (p.upper) ok(p.y === CL.cfg.Y + p.tier * CL.cfg.rise, 'upper plot height ' + p.id + tag);
  }
  // every plot can be reached from the pad over decks and its front point is on its own deck
  for (const p of S.plots) {
    const r = CL.route(0, 13.1, p.fx, p.fz);
    ok(r && r.length >= 2, 'route to ' + p.id + tag);
    if (r) { const l = r[r.length - 1]; ok(Math.hypot(l[0] - p.fx, l[1] - p.fz) < 2.5, 'route ends at the door of ' + p.id + ' (off by ' + Math.hypot(l[0] - p.fx, l[1] - p.fz).toFixed(2) + ')' + tag); for (let i = 1; i < r.length; i++) ok(Math.abs(r[i][2] - r[i - 1][2]) <= 3.01, 'route step height ' + p.id + tag) }
  }
  // reveal shows the whole chain back to the pad, and only what is needed
  const a = S.plots.find(p => p.id === 'Q5'), b = S.plots.find(p => p.id[0] === 'E' && p.dist < 20);
  CL.showBase(); const base = Object.keys(S.shown).length;
  CL.reveal(b); const afterB = Object.keys(S.shown).length;
  ok(afterB >= base, 'reveal east' + tag);
  CL.reveal(a); ok(S.shown[a.deck] && S.shown[a.need[a.need.length - 1]], 'upper deck chain shown' + tag);
  ok(a.need.indexOf('padC') >= 0 || a.need.indexOf('padW') >= 0, 'chain reaches the pad' + tag);
  // walking surface along every shown deck centre line (stairs interpolate, no gaps)
  for (const p of S.plots) CL.reveal(p);
  let bad = 0, samples = 0;
  for (const d of S.decks) { if (d.kind === 'link' || !S.shown[d.id]) continue; const L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]); let prev = null;
    for (let u = 0; u <= L + 1e-6; u += .25) { const t = L ? u / L : 0, x = d.a[0] + (d.b[0] - d.a[0]) * t, z = d.a[1] + (d.b[1] - d.a[1]) * t, y = d.a[2] + (d.b[2] - d.a[2]) * t;
      let got = null; CL.ground(x, z, h => { if (got === null || h > got) got = h });
      samples++; if (got === null || Math.abs(got - y) > .35) bad++; if (prev !== null && Math.abs(y - prev) > .2) bad++; prev = y } }
  ok(bad === 0 && samples > 200, 'ground along every shown deck (' + samples + ' samples, ' + bad + ' bad)' + tag);
  let off = 0; CL.ground(-30, 20, () => off++); CL.ground(0, 5, () => off++); ok(off === 0, 'no surface in open water or on the rock' + tag);
  // Watergate Walk: from the bay to the Watergate Stair jetty every deck is shown from the start, in one chain, and walkable
  {const w = S.decks.filter(d => d.wgw); ok(w.length >= 3 && w[w.length - 1].b[0] >= CL.cfg.watergateX - .1, 'Watergate Walk runs on to the Watergate jetty' + tag);
   const byId = {}; for (const d of S.decks) byId[d.id] = d; let q = S.wgw, n = 0, allBase = true; for (; q && q !== 'padE'; q = byId[q].par, n++) if (!byId[q].base) allBase = false;
   ok(q === 'padE' && allBase, 'the spine from the Watergate jetty back to the bay is one base chain (' + n + ' decks)' + tag);
   let g = null; CL.ground(100, S.decks.find(d => d.id === S.wgw).a[1], h => g = h); ok(g !== null && Math.abs(g + 10.4) < .01, 'Watergate Walk is walkable at x 100' + tag)}
  let root = null; CL.ground(0, 28, h => root = h); ok(root === -11, 'the Quay pier root (z 22..34) is walkable at -11, so the pier pieces from z 34 are joined to the pad' + tag);
  let pad = null; CL.ground(0, 17, h => pad = h); ok(pad === -11, 'the Quay pad is walkable at -11' + tag);
  // growth: tier gates open on counts, never days; nearest plots first
  SH.shacks = [];
  ok(!CL.open(a) && CL.open(b), 'upper tier closed at the start, lane open' + tag);
  ok(!CL.open(S.plots.find(p => p.lan)), 'the lantern plot is never in the ordinary roll' + tag);
  for (let i = 0; i < 6; i++) SH.shacks.push({ cliff: 1, x: 0, z: 0 });
  ok(CL.open(S.plots.find(p => p.tier === 1)) && !CL.open(S.plots.find(p => p.tier === 2)), 'tier 1 opens at 6 shacks' + tag);
  for (let i = 0; i < 5; i++) SH.shacks.push({ cliff: 1, x: 0, z: 0 });
  ok(CL.open(S.plots.find(p => p.tier === 2)), 'tier 2 opens at 11 shacks' + tag);
  SH.shacks = [];
  const lanes = S.plots.filter(p => !p.upper && !p.lan).sort((p, q) => p.dist - q.dist);
  ok(lanes.length >= 10, 'enough lane plots ' + lanes.length + tag);
  // the lantern is at the far west end
  const lan = S.plots.find(p => p.lan); ok(lan.x < -55 && lan.row === 'S', 'lantern at the end of the west lane (x ' + lan.x + ')' + tag);
  // the layout is not a strip: shacks spread over lane depth and over three heights
  const zs = lanes.map(p => p.z), ys = new Set(S.plots.map(p => p.y));
  ok(Math.max(...zs) - Math.min(...zs) > 6, 'lane depth varies (' + (Math.max(...zs) - Math.min(...zs)).toFixed(1) + ' m)' + tag);
  ok(ys.size === 3, 'three heights' + tag);
  ok(Math.min(...S.plots.map(p => p.x)) < -55 && Math.max(...S.plots.map(p => p.x)) > 45, 'spread along the coast' + tag);
}
// determinism and variety
const A = make(7), B = make(7), C = make(11);
ok(JSON.stringify(A.S.plots.map(p => [p.id, p.x, p.z])) === JSON.stringify(B.S.plots.map(p => [p.id, p.x, p.z])), 'same seed, same layout');
ok(JSON.stringify(A.S.plots.map(p => [p.id, p.x, p.z])) !== JSON.stringify(C.S.plots.map(p => [p.id, p.x, p.z])), 'different seed, different layout');
const src = require('fs').readFileSync(__dirname + '/cliffside.js', 'utf8').replace(/\/\/.*$/gm, '');
ok(!/Math\.random|Date\.now|day\s*[<>=]/.test(src), 'no Math.random, no clock reads, no day triggers');
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
