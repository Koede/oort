'use strict';
// Plain-node unit tests for uwlinks.js. Run: node uwlinks.test.js
const assert = require('assert');
const UWL = require('./uwlinks.js');
const { CFG } = UWL;
let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('PASS ' + name); }
  catch (e) { fail++; console.log('FAIL ' + name + ' :: ' + String((e && e.message) || e).split('\n')[0]); }
}
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= (eps || 1e-3), (msg || '') + ' expected ~' + b + ', got ' + a);
const bal = (id, x, z, nx, nz, tx, tz, y, extra) => Object.assign({ id, house: 'h' + id, level: 1, y: y === undefined ? 3.9 : y, x, z, nx, nz, tx, tz, w: 3, d: 1.35, state: 'done' }, extra || {});

// facing pair across a 4 m lane
const A = bal('bA', 0, 0, 1, 0, 0, 1);
const B = bal('bB', 6.7, 0, -1, 0, 0, -1);
const C = bal('bC', 8.6, 0, -1, 0, 0, -1);      // 5.9 m span
const gP = UWL.classify(A, B);
const gC = UWL.classify(A, C);
const pid = UWL.pairId('bA', 'bB');

// ---------- 1. classify ----------
t('classify: facing pair is a plank across 4 m', () => {
  assert.ok(gP); assert.strictEqual(gP.kind, 'plank');
  near(gP.len, 4, .01);
  assert.strictEqual(gP.walk.length, 5);
  // walk points are stored [x, z, y]
  near(gP.walk[0][0], .675, .01, 'walk[0] x on A centre line'); near(gP.walk[0][1], 0, .01);
  near(gP.walk[4][0], 6.025, .01, 'last point on B centre line x'); near(gP.walk[4][1], 0, .01);
  assert.ok(gP.walk[2][2] < gP.walk[0][2] - 1e-6, 'middle point sags below the ends');
});
t('classify: different levels -> null', () => assert.strictEqual(UWL.classify(A, bal('bB', 6.7, 0, -1, 0, 0, -1, 3.9, { level: 2 })), null));
t('classify: gap over 6 m -> null', () => assert.strictEqual(UWL.classify(A, bal('bX', 9.7, 0, -1, 0, 0, -1)), null));
t('classify: height step 1.5 m -> null', () => assert.strictEqual(UWL.classify(A, bal('bY', 6.7, 0, -1, 0, 0, -1, 5.4)), null));
t('classify: side by side on one frontage is a gallery of ~2 m', () => {
  const g = UWL.classify(bal('gA', 0, 0, 1, 0, 0, 1), bal('gB', 0, 5, 1, 0, 0, 1));
  assert.ok(g); assert.strictEqual(g.kind, 'gallery'); near(g.len, 2, .15); assert.strictEqual(g.walk.length, 2);
});
t('classify: facade offset 1.5 m along normal -> null', () => assert.strictEqual(UWL.classify(bal('gA', 0, 0, 1, 0, 0, 1), bal('gC', 1.5, 5, 1, 0, 0, 1)), null));
t('classify: back to back -> null', () => assert.strictEqual(UWL.classify(bal('bA', 0, 0, -1, 0, 0, 1), bal('bB', 6.7, 0, 1, 0, 0, -1)), null));

// ---------- 2. score / threshold ----------
t('score: higher tread gives higher v', () => {
  const hi = UWL.score(A, B, gP, { tread: () => 60 }).v, lo = UWL.score(A, B, gP, { tread: () => 0 }).v;
  assert.ok(hi > lo, hi + ' vs ' + lo);
});
t('score: trips add to v', () => {
  const base = UWL.score(A, B, gP, {}).v, tr = UWL.score(A, B, gP, { trips: () => 3 }).v;
  near(tr - base, CFG.tripK * .5, 2e-3);
});
t('score: longer span lowers v', () => assert.ok(UWL.score(A, B, gP, {}).v > UWL.score(A, C, gC, {}).v));
t('threshold: deterministic and within [base, base+spread]', () => {
  const seen = new Set();
  for (let i = 0; i < 50; i++) {
    const s = 'seed' + i, a = UWL.threshold(s, 'bA~bB');
    assert.strictEqual(a, UWL.threshold(s, 'bA~bB'));
    assert.ok(a >= CFG.base && a <= CFG.base + CFG.spread, 'out of range ' + a);
    seen.add(a);
  }
  assert.ok(seen.size > 1, 'thresholds do not vary with seed');
});

// ---------- 3. cut ----------
const R = { y: 3.9 };
const opening = { at: [0, 0], e: [1, 0], q: .5, t: .2 };
t('cut: long rail split around opening, sx sum ~2, nothing inside', () => {
  const rail = { st: 2, c: 0, x: 0, y: 4.9, z: 0, sx: 3, sy: .07, sz: .1, ry: 0, rx: 0, rz: 0 };
  const out = UWL.cut([rail], R, [opening]);
  assert.strictEqual(out.length, 2);
  near(out.reduce((s, p) => s + p.sx, 0), 2, .01);
  for (const p of out) {
    const lo = p.x - p.sx / 2, hi = p.x + p.sx / 2;
    assert.ok(hi <= -.5 + 1e-6 || lo >= .5 - 1e-6, 'piece covers the opening');
  }
});
t('cut: post inside opening is dropped', () => {
  const post = { st: 2, x: 0, y: 4.4, z: 0, sx: .08, sy: 1, sz: .08, ry: 0 };
  assert.strictEqual(UWL.cut([post], R, [opening]).length, 0);
});
t('cut: stage-1 piece and far piece kept unchanged', () => {
  const s1 = { st: 1, x: 0, y: 3.9, z: 0, sx: 3, sy: .05, sz: .17, ry: 0 };
  const far = { st: 2, x: 20, y: 4.4, z: 20, sx: 1, sy: 1, sz: .08, ry: 0 };
  const out = UWL.cut([s1, far], R, [opening]);
  assert.ok(out.includes(s1), 'stage-1 piece lost'); assert.ok(out.includes(far), 'far piece lost');
});

// ---------- 4. pieces / shown ----------
const S0 = UWL.make({ seed: 't' });
const k = S0.record(A, B, gP, pid);
t('pieces: plank has stages 0, 1 and 2', () => {
  const sts = new Set(UWL.pieces(k, { groundY: () => 0 }).map(p => p.st));
  for (const s of [0, 1, 2]) assert.ok(sts.has(s), 'missing stage ' + s);
});
t('shown: prog 0 shows no stage 0..2 pieces', () => {
  k.state = 'site'; k.prog = 0;
  const out = UWL.shown(UWL.pieces(k, { groundY: () => 0 }), k);
  assert.strictEqual(out.filter(p => p.st >= 0 && p.st <= 2).length, 0);
});
t('shown: prog .5 shows some pieces', () => {
  k.prog = .5;
  assert.ok(UWL.shown(UWL.pieces(k, { groundY: () => 0 }), k).length > 0);
});
t('shown: done shows all non-scaffold pieces, no scaffold', () => {
  k.state = 'done'; k.prog = 1;
  const all = UWL.pieces(k, { groundY: () => 0, scaffold: true });
  const out = UWL.shown(all, k);
  assert.strictEqual(out.length, all.filter(p => !p.sc).length);
  assert.strictEqual(out.filter(p => p.sc).length, 0);
});
t('pieces: scaffold option adds sc:1 pieces', () => {
  assert.ok(UWL.pieces(k, { groundY: () => 0, scaffold: true }).some(p => p.sc === 1));
});
t('pieces/shown: closed adds st:3 rope pieces', () => {
  k.state = 'closed';
  const c = UWL.pieces(k, { groundY: () => 0 });
  assert.ok(c.some(p => p.st === 3), 'no rope pieces');
  assert.ok(UWL.shown(c, k).some(p => p.st === 3), 'rope not shown');
  k.state = 'done';
  assert.ok(!UWL.pieces(k, { groundY: () => 0 }).some(p => p.st === 3), 'rope on done link');
});

// ---------- 5. spacing ----------
const me = { x: 0, z: 0, y: 0 };
const sp = (q) => UWL.spacing(me, 0, 1, [me, q], {});
t('spacing: same-way walker ahead slows me (k<1, side 0)', () => {
  const r = sp({ x: 0, z: .9, y: 0, face: 0, mv: 1 });
  assert.ok(r.k < 1, 'k=' + r.k); assert.strictEqual(r.side, 0);
});
t('spacing: oncoming walker -> side 1 and k <= .6', () => {
  const r = sp({ x: 0, z: .9, y: 0, face: Math.PI, mv: 1 });
  assert.strictEqual(r.side, 1); assert.ok(r.k <= .6, 'k=' + r.k);
});
t('spacing: walker behind -> k 1', () => assert.strictEqual(sp({ x: 0, z: -.9, y: 0, face: 0, mv: 1 }).k, 1));
t('spacing: walker on a different height -> k 1', () => assert.strictEqual(sp({ x: 0, z: .9, y: 2, face: 0, mv: 1 }).k, 1));

// ---------- 6. ladderWait ----------
t('ladderWait: someone one step above on the same ladder -> returns them', () => {
  const a = { x: 0, z: 0, y: 0, climb: 1, wid: 1 }, q = { x: 0, z: 0, y: 1 };
  assert.strictEqual(UWL.ladderWait(a, 1, [a, q]), q);
});
t('ladderWait: someone 2 m to the side -> null', () => {
  const a = { x: 0, z: 0, y: 0, climb: 1, wid: 1 }, q = { x: 2, z: 0, y: 1 };
  assert.strictEqual(UWL.ladderWait(a, 1, [a, q]), null);
});

// ---------- 7. make / town state ----------
const balcs = [A, B];
const vAB = UWL.score(A, B, gP, { tread: () => 200 }).v;
let SEED = null;
for (let i = 0; i < 1000 && SEED === null; i++) if (UWL.threshold('s' + i, pid) <= vAB) SEED = 's' + i;
const ctx = () => ({ tread: () => 200, pay: () => true });
t('make: dawn opens exactly one site; second dawn opens none (busy)', () => {
  const W = UWL.make({ seed: SEED });
  const opened = W.dawn(balcs, ctx());
  assert.strictEqual(opened.length, 1); assert.strictEqual(opened[0].state, 'site');
  assert.strictEqual(W.dawn(balcs, ctx()).length, 0);
});
t('make: set() finishes the link (done, prog 1)', () => {
  const W = UWL.make({ seed: SEED });
  const [link] = W.dawn(balcs, ctx());
  assert.ok(W.set(link, link.beams));
  assert.strictEqual(link.state, 'done'); assert.strictEqual(link.prog, 1);
});
t('make: save -> JSON -> load gives the same links', () => {
  const W = UWL.make({ seed: SEED });
  W.dawn(balcs, ctx()); W.set(W.links[0], W.links[0].beams);
  const W2 = UWL.make({ seed: SEED });
  assert.ok(W2.load(JSON.parse(JSON.stringify(W.save()))));
  assert.strictEqual(JSON.stringify(W2.links), JSON.stringify(W.links));
});
t('make: same seed and inputs give the same result twice', () => {
  const run = () => { const S = UWL.make({ seed: SEED }); S.dawn(balcs, ctx()); return JSON.stringify(S.links); };
  assert.strictEqual(run(), run());
});
t('make: seed can change the threshold', () => {
  const set = new Set(); for (let i = 0; i < 20; i++) set.add(UWL.threshold('s' + i, pid));
  assert.ok(set.size > 1);
});
t('seen: walk from bA to bB adds one trip, not after the window', () => {
  const S = UWL.make({ seed: SEED }), memo = new Map();
  S.seen('w1', 'bA', 1, memo); S.seen('w1', 'bB', 1.01, memo);
  assert.strictEqual(S.trips.get(pid), 1);
  S.seen('w1', 'bA', 1.5, memo);
  assert.strictEqual(S.trips.get(pid), 1);
});
const doneLink = () => {
  const S = UWL.make({ seed: 'd' }); const k2 = S.record(A, B, gP, pid);
  S.links.push(k2); S.set(k2, k2.beams); return { S, k2 };
};
t('decay: unwalked reachable done link is closed', () => {
  const { S, k2 } = doneLink(); assert.strictEqual(k2.useT, 0);
  S.T = CFG.idleDays + 1;
  const out = S.decay(() => true);
  assert.strictEqual(k2.state, 'closed'); assert.strictEqual(out.length, 1);
});
t('decay: unreachable link stays done', () => {
  const { S, k2 } = doneLink(); S.T = CFG.idleDays + 1;
  S.decay(() => false);
  assert.strictEqual(k2.state, 'done');
});
t('prune: removes a link whose balcony is gone', () => {
  const W = UWL.make({ seed: SEED }); const [link] = W.dawn(balcs, ctx());
  assert.strictEqual(W.prune(id => id !== 'bB'), 1);
  assert.strictEqual(W.links.length, 0); assert.strictEqual(W.get(link.id), null);
});
t('levels: level 3 pair waits on the dense gate, level 6 never links', () => {
  const up = (r, l) => Object.assign({}, r, { level: l, y: r.y + 3.4 * (l - 1) });
  const W = UWL.make({ seed: SEED }), b3 = [up(A, 3), up(B, 3)];
  assert.strictEqual(W.candidates(b3, Object.assign(ctx(), { dense: () => false })).length, 0);
  const seen = []; const c = W.candidates(b3, Object.assign(ctx(), { dense: (a) => (seen.push(a.level), true) }));
  assert.strictEqual(c.length, 1); assert.deepStrictEqual(seen, [3]);
  assert.strictEqual(W.candidates([up(A, 6), up(B, 6)], Object.assign(ctx(), { dense: () => true })).length, 0);
});
t('quota: a seed whose threshold is above the score still gets a link when no link exists yet (no foot traffic at all)', () => {
  let hi = null; for (let i = 0; i < 1000 && hi === null; i++) if (UWL.threshold('q' + i, pid) > UWL.score(A, B, gP, {}).v + .05) hi = 'q' + i;
  assert.ok(hi);
  const quiet = { pay: () => true };
  const off = CFG.quotaPerDeck; CFG.quotaPerDeck = 0;
  const none = UWL.make({ seed: hi }).dawn(balcs, quiet); CFG.quotaPerDeck = off;
  assert.strictEqual(none.length, 0, 'without the quota nothing opens');
  const W = UWL.make({ seed: hi }); assert.strictEqual(W.dawn(balcs, quiet).length, 1, 'with the quota one link opens');
  W.set(W.links[0], W.links[0].beams);
  assert.strictEqual(W.dawn(balcs, quiet).length, 0, 'two decks, one link: the quota is met');
});

console.log(pass + ' / ' + (pass + fail) + ' passed, ' + fail + ' failed');
process.exitCode = fail ? 1 : 0;
