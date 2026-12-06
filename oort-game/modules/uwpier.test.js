// uwpier.test.js: plain Node checks for uwpier.js (no framework). Run: node uwpier.test.js
'use strict';
const UWP = require('./uwpier.js');
const { CFG } = UWP;
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (c) console.log('PASS ' + m); else { fails++; console.log('FAIL ' + m); } };
// one ok() per property over a list: how many items break it, and the first one (fn returns null when the item is fine)
const every = (name, items, fn) => { const bad = []; for (const it of items) { const why = fn(it); if (why) bad.push(why); } ok(bad.length === 0, `${name} (${items.length}): ${bad.length} bad, first ${bad[0] || '-'}`); };
const finite = v => typeof v === 'number' && Number.isFinite(v);
const pieceFinite = p => [p.x, p.y, p.z, p.sx, p.sy, p.sz].every(finite);
// strict crossing of segments a-b and c-d in the plane (x, z)
const cross2 = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
const segsCross = (a, b, c, d) => cross2(c, d, a) * cross2(c, d, b) < 0 && cross2(a, b, c) * cross2(a, b, d) < 0;

// fake shacks: [w, d] cycles through four sizes, t 'S1'..'S4', all finished (stage 3 of 3 dawns)
const SIZES = [[2.6, 2.4], [3.2, 3], [3, 2.6], [2.4, 2]];
function shack(id, x, z, i, o) {
  const s = SIZES[i % 4];
  return Object.assign({ id, x, z, w: s[0], d: s[1], t: 'S' + (i % 4 + 1), stage: 3, doneDawns: 3 }, o || {});
}
function plots() {
  const out = [];
  for (let i = 0; i < 10; i++) out.push(shack('W' + i, -10.5 - i * 2.1, i % 2 ? 11.2 : 15.4, i));
  for (let i = 0; i < 8; i++) out.push(shack('E' + i, 14.5 + i * 2.2, i % 2 ? 11.2 : 15.4, i));
  return out;
}
const ctxFor = extra => Object.assign({ pop: 40, pressure: .6 }, extra || {});
// keep dawning until no deck or bridge is under construction (bounded)
function finish(S, shacks, from) {
  for (let i = 0; i < 300 && (S.decks.some(r => r.state < CFG.deckDawns) || S.bridges.some(q => q.state < CFG.bridgeDawns)); i++) S.dawn(shacks, ctxFor({ T: from + i }));
  return S;
}
function simulate(seed, shacks, dawns) {
  const S = UWP.make({ seed });
  for (let i = 0; i < dawns; i++) S.dawn(shacks, ctxFor({ T: i }));
  return S;
}

// ---- 1. nothing starts too early ----
{
  const S = UWP.make({ seed: 'tw' }), shacks = plots();
  const ev = S.dawn(shacks, { pop: 10, pressure: 1 });
  ok(!ev.some(e => e.started) && S.decks.length === 0 && S.bridges.length === 0, `pop 10: nothing starts (events ${ev.length})`);
  const few = shacks.map((k, i) => Object.assign({}, k, { stage: i < 3 ? 3 : 0 }));
  const ev2 = UWP.make({ seed: 'tw' }).dawn(few, { pop: 40, pressure: 1 });
  ok(!ev2.some(e => e.started), 'pop 40 but only 3 finished shacks: nothing starts');
}

// ---- 2. the main run: pop 40, pressure .6, 60 dawns ----
const main = plots();
let S;
{
  S = UWP.make({ seed: 'tw-a' });
  const bad = [];
  for (let i = 0; i < 60; i++) {
    S.dawn(main, ctxFor({ T: i }));
    const ud = S.decks.filter(r => r.state < CFG.deckDawns).length, ub = S.bridges.filter(q => q.state < CFG.bridgeDawns).length;
    if (ud > 1 || ub > 1) bad.push(`dawn ${i}: ${ud} decks, ${ub} bridges building`);
  }
  ok(bad.length === 0, `never more than one deck and one bridge under construction (checked after each of 60 dawns): ${bad[0] || 'ok'}`);
  ok(S.decks.length >= 2, `at least 2 roof decks after 60 dawns: got ${S.decks.length}`);
  ok(S.bridges.length >= 1, `at least 1 rope bridge after 60 dawns: got ${S.bridges.length}`);
  finish(S, main, 60);
  ok(S.decks.length >= 2 && S.decks.every(r => r.state === CFG.deckDawns), `every deck done eventually: ${S.decks.map(r => r.state)}`);
  ok(S.bridges.every(q => q.state === CFG.bridgeDawns), `every bridge done eventually: ${S.bridges.map(q => q.state)}`);
}

// ---- 3. overlap and the excluded shacks ----
{
  const pairs = [];
  for (let i = 0; i < S.decks.length; i++) for (let j = i + 1; j < S.decks.length; j++) pairs.push([S.decks[i], S.decks[j]]);
  every('no two decks overlap', pairs, ([a, b]) => UWP.overlap(a, b) ? `${a.shack} with ${b.shack}` : null);
  const special = main.concat([shack('RL', 2, 17.5, 0, { lantern: true }), shack('X10', 6, 17.5, 1, { t: 'S10' })]);
  const SP = simulate('tw-a', special, 60);
  ok(SP.decks.length >= 1, `run with the special shacks still builds decks: ${SP.decks.length}`);
  every('no deck on a lantern shack or an S10 shack', SP.decks, r => (r.shack === 'RL' || r.shack === 'X10') ? r.shack : null);
}

// ---- 4. bridges ----
{
  ok(S.bridges.length >= 1, 'bridge checks have at least one bridge');
  every('every bridge: gap between gapMin and gapMax', S.bridges, q => q.gap >= CFG.gapMin && q.gap <= CFG.gapMax ? null : `${q.id} gap ${q.gap}`);
  every('every bridge: walk has 5 points', S.bridges, q => q.walk.length === 5 ? null : `${q.id} ${q.walk.length} points`);
  every('every bridge: ends lie on its two decks', S.bridges, q => {
    const A = S.byId(q.a), B = S.byId(q.b);
    if (!A || !B) return `${q.id} missing deck`;
    const good = UWP.onDeck(A, q.walk[0][0], q.walk[0][1]) && UWP.onDeck(B, q.walk[4][0], q.walk[4][1]) &&
      UWP.onDeck(A, q.walk[1][0], q.walk[1][1], -.02) && UWP.onDeck(B, q.walk[3][0], q.walk[3][1], -.02);
    return good ? null : `${q.id} ends off its decks`;
  });
  const pairs = [];
  for (let i = 0; i < S.bridges.length; i++) for (let j = i + 1; j < S.bridges.length; j++) pairs.push([S.bridges[i], S.bridges[j]]);
  every('no two bridges cross', pairs, ([p, q]) => segsCross([p.ea[0], p.ea[2]], [p.eb[0], p.eb[2]], [q.ea[0], q.ea[2]], [q.eb[0], q.eb[2]]) ? `${p.id} x ${q.id}` : null);
}

// ---- 5. determinism ----
{
  const snap = seed => JSON.stringify(simulate(seed, main, 60).save());
  const a = snap('det'), b = snap('det');
  ok(a === b, 'same seed, same run: identical save JSON');
  const others = ['det-x', 'det-y', 'det-z'];
  const differs = others.some(s => snap(s) !== a);
  ok(differs, `a different seed gives a different save (tried ${others.join(', ')})`);
}

// ---- 6. save / load ----
{
  const S1 = simulate('tw-a', main, 60);
  const saved = JSON.parse(JSON.stringify(S1.save()));
  const S2 = UWP.make({ seed: 'tw-a' });
  ok(S2.load(saved) === true && JSON.stringify(S2.decks) === JSON.stringify(S1.decks) && JSON.stringify(S2.bridges) === JSON.stringify(S1.bridges),
    `save/load keeps ${S1.decks.length} decks and ${S1.bridges.length} bridges`);
  if (S1.bridges.length) {
    const gone = S1.bridges[0].a, dropped = S1.bridges.filter(q => q.a === gone || q.b === gone).length;
    const broken = JSON.parse(JSON.stringify(saved));
    broken.decks = broken.decks.filter(r => r.id !== gone);
    const S3 = UWP.make({ seed: 'tw-a' });
    S3.load(broken);
    ok(S3.bridges.every(q => q.a !== gone && q.b !== gone) && S3.bridges.length === S1.bridges.length - dropped,
      `a bridge whose deck is missing is dropped on load: ${S1.bridges.length} saved, ${S3.bridges.length} kept`);
  } else ok(false, 'no bridge to test the missing-deck drop with');
}

// ---- 7. a shack removed from the list ----
{
  const S1 = simulate('tw-a', main, 60);
  if (!S1.bridges.length) ok(false, 'no bridge to test removal with');
  else {
    const q0 = S1.bridges[0], gone = S1.byId(q0.a), sid = gone.shack;
    S1.dawn(main.filter(k => k.id !== sid), ctxFor({ T: 100 }));
    ok(!S1.byShack(sid) && !S1.decks.some(r => r.id === gone.id) && S1.bridges.every(q => q.a !== gone.id && q.b !== gone.id),
      `removing shack ${sid} drops its deck and its bridges at the next dawn`);
  }
}

// ---- 8. pieces, pier decks, ladders ----
{
  const S1 = finish(simulate('tw-a', main, 60), main, 60);
  const dk = S1.decks.find(r => r.state === CFG.deckDawns), br = S1.bridges.find(q => q.state === CFG.bridgeDawns);
  ok(!!dk && !!br, 'a finished deck and a finished bridge exist for the piece checks');
  if (dk && br) {
    const dp = UWP.deckPieces(dk, { bridges: S1.bridges }), bp = UWP.bridgePieces(br);
    ok(Array.isArray(dp) && dp.length > 0 && dp.every(p => typeof p === 'object' && pieceFinite(p)), `deckPieces: ${dp.length} pieces with finite x,y,z,sx,sy,sz`);
    ok(Array.isArray(bp) && bp.length > 0 && bp.every(p => typeof p === 'object' && pieceFinite(p)), `bridgePieces: ${bp.length} pieces with finite x,y,z,sx,sy,sz`);
    ok(UWP.ladder(dk).foot[2] === dk.base && UWP.ladder(dk).top[2] === dk.y, `ladder foot at base ${dk.base}, top at deck ${dk.y}`);
  }
  const pk = shack('P1', 20, 20, 0, { pier: 1, y: -11, yaw: Math.PI / 2 });
  const pr = UWP.deckRecord(pk);
  ok(Math.abs(pr.y - (-11 + CFG.rise)) < 1e-9, `pier shack at y -11 gives a deck at ${-11 + CFG.rise}: got ${pr.y}`);
  ok(UWP.ladder(pr).foot[2] === pr.base && UWP.ladder(pr).top[2] === pr.y, `pier ladder foot ${UWP.ladder(pr).foot[2]} top ${UWP.ladder(pr).top[2]}`);
  ok(UWP.deckPieces(pr).every(pieceFinite), 'pier deck pieces are finite');
}

console.log(`uwpier.test: ${n} checks, ${fails} failed`);
if (fails) process.exit(1);
