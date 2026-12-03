// redev.test.js: plain node checks for redev.js (no test framework).
// Run: node /home/claude/work/redev/mod/redev.test.js
'use strict';
const path = require('path');
const API = require(path.join(__dirname, 'redev.js'));

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + ' :: ' + (detail === undefined ? '' : String(detail))); }
}
// runs a group; a thrown exception is reported as a failed check instead of aborting the file
function section(name, fn) {
  try { fn(); }
  catch (e) { check(name + ' runs without throwing', false, (e && e.stack) ? e.stack.split('\n').slice(0, 3).join(' | ') : e); }
}

// the game palette stub from the brief; a fresh copy per use so G.blk starts empty
const mkG = (seed) => ({
  LIME: [0xe9e1d0, 0xe2d9c6], SLATE: [0x8c86a0, 0x807a95, 0x9690aa], VERD: [0x4f9c8e, 0x58a898],
  BRASS: 0xc79a4b, TIMBER: 0x8a6a47, AMBER: 0xffb85c, INDIGO: 0x1b2250, CYAN: 0x33c8e8,
  blk: [], mark: () => {}, seed: seed || 20261126, floors: 4,
});
const mkL = () => ({ x: 10, z: -40, rot: 0.5, y: 3, lo: 2 });
const CFG = API.CFG;

// ---------------------------------------------------------------------------------------------
// 1. blueprints
// ---------------------------------------------------------------------------------------------
const BP = {};   // kind -> {L, G, ok}
for (const kind of API.KINDS) {
  section('blueprint ' + kind, () => {
    const G = mkG(), L = mkL();
    const ok = API.blueprint(L, kind, G);
    BP[kind] = { L, G, ok };
    check(kind + ': blueprint returns true', ok === true, ok);
    const ps = L.ps || [];
    const badIdx = ps.findIndex(p => ![p.x, p.y, p.z, p.sx, p.sy, p.sz].every(Number.isFinite));
    check(kind + ': every piece has finite x,y,z,sx,sy,sz', badIdx < 0, 'first bad piece index ' + badIdx);
    check(kind + ': L.ps non-empty', ps.length > 0, ps.length);
    const nf0 = ps.filter(p => p.ph === 0).length;
    check(kind + ': L.nf equals count of ph 0 pieces', L.nf === nf0, 'nf=' + L.nf + ' count=' + nf0);
    check(kind + ': ph 0 pieces come first in L.ps',
      ps.slice(0, L.nf).every(p => p.ph === 0) && ps.slice(L.nf).every(p => p.ph !== 0));
    check(kind + ': L.name is a non-empty string', typeof L.name === 'string' && L.name.length > 0, L.name);
    check(kind + ': L.kind === kind', L.kind === kind, L.kind);
    check(kind + ': L.rad > 0', L.rad > 0, L.rad);
    check(kind + ': 0 < L.wt < L.hgt', L.wt > 0 && L.hgt > L.wt, 'wt=' + L.wt + ' hgt=' + L.hgt);
    check(kind + ': L.crew >= 6', L.crew >= 6, L.crew);
    check(kind + ': L.b box pushed to G.blk', !!L.b && G.blk.length === 1 && G.blk[0] === L.b,
      'blk length ' + G.blk.length);
    const sc = ps.filter(p => p.sc);
    check(kind + ': scaffold pieces exist and are ph 1', sc.length > 0 && sc.every(p => p.ph === 1),
      'count ' + sc.length);
    check(kind + ': piece count under 12000', ps.length < 12000, ps.length);
    let far = 0;
    for (const p of ps) far = Math.max(far, Math.hypot(p.x - L.x, p.z - L.z));
    check(kind + ': no piece farther than L.rad+3 from centre', far <= L.rad + 3,
      'max distance ' + far.toFixed(2) + ' vs rad+3 ' + (L.rad + 3).toFixed(2));
  });
}
section('blueprint apartment storeys', () => {
  const { L } = BP.apartment || {};
  check('apartment: L.storeys between 3 and 5', !!L && L.storeys >= 3 && L.storeys <= 5, L && L.storeys);
});
section('blueprint height ordering', () => {
  const c = BP.cathedral && BP.cathedral.L, f = BP.fane && BP.fane.L, ch = BP.church && BP.church.L;
  check('cathedral hgt > fane hgt', !!(c && f) && c.hgt > f.hgt, c && f && (c.hgt + ' vs ' + f.hgt));
  check('cathedral hgt > church wall height (church wt)', !!(c && ch) && c.hgt > ch.wt, c && ch && (c.hgt + ' vs ' + ch.wt));
});

// 2. determinism
section('blueprint determinism', () => {
  for (const kind of API.KINDS) {
    const a = mkL(), b = mkL();
    API.blueprint(a, kind, mkG());
    API.blueprint(b, kind, mkG());
    check(kind + ': same L and G give identical ps JSON', JSON.stringify(a.ps) === JSON.stringify(b.ps));
  }
  let differs = false;
  for (const kind of API.KINDS) {
    const a = mkL(), b = mkL();
    API.blueprint(a, kind, mkG(20261126));
    API.blueprint(b, kind, mkG(20261127));
    if (a.name !== b.name || JSON.stringify(a.ps) !== JSON.stringify(b.ps)) differs = true;
  }
  check('different world seed changes name or ps for at least one kind', differs);
  check("blueprint returns false for unknown kind 'barn'", API.blueprint(mkL(), 'barn', mkG()) === false);
});

// 3. cutI
section('cutI', () => {
  const r = API.cutI(0, 10, [[2, 3], [5, 6]]);
  check('cutI(0,10,[[2,3],[5,6]]) gives [[0,2],[3,5],[6,10]]',
    JSON.stringify(r) === JSON.stringify([[0, 2], [3, 5], [6, 10]]), JSON.stringify(r));
});

// 4. inFP
section('inFP', () => {
  const site = { x: 0, z: 0, rot: 0 };
  for (const kind of API.KINDS) {
    check(kind + ': a point at the site is inside', API.inFP(kind, site, { x: 0, z: 0, rad: 5 }) === true);
    check(kind + ': a point 40 m away is outside', API.inFP(kind, site, { x: 40, z: 0, rad: 5 }) === false);
  }
});

// 5. aptCandidates
section('aptCandidates', () => {
  const home = (x, z, key) => ({ L: { rot: 0 }, x, z, rad: 4.8, key });
  const homes = [home(0, 0, 'a'), home(9, 0, 'b'), home(4.5, 7, 'c')];
  const lv1 = () => 1;
  const c = API.aptCandidates(homes, [], lv1);
  check('3 homes: at least one candidate', c.length > 0, c.length);
  check('3 homes: a candidate has 2 to 3 victims',
    c.some(q => q.victims.length >= 2 && q.victims.length <= 3), c.map(q => q.victims.length).join(','));
  const blocked = API.aptCandidates(homes, [{ x: 4.5, z: 2, rad: 5 }], lv1);
  check('an `others` entry inside the footprint leaves no candidate', blocked.length === 0, blocked.length);
  check('lv 0 gives no candidate', API.aptCandidates(homes, [], () => 0).length === 0);
  check('a lone home gives no candidate', API.aptCandidates([home(0, 0, 'a')], [], lv1).length === 0);
});

// 6. faithGate
section('faithGate', () => {
  check('faithGate(0,40,12) true', API.faithGate(0, 40, 12) === true);
  check('faithGate(0,39,12) false', API.faithGate(0, 39, 12) === false);
  check('faithGate(3,999,999) false (no tier 3 gate)', API.faithGate(3, 999, 999) === false);
});

// 7. faithSite
section('faithSite', () => {
  const site = { x: 0, z: 0, rot: 0 };
  const free = API.faithSite(site, 1, [], [], undefined);
  check('faithSite: empty ground gives a site', free !== null);
  check('faithSite: empty ground gives no victims', !!free && Array.isArray(free.victims) && free.victims.length === 0,
    free && JSON.stringify(free.victims));
  const blk = API.faithSite(site, 1, [], [{ x: 0, z: 0, rad: 5 }], undefined);
  check('faithSite: blocking `others` at the site gives null (or a shifted site)',
    blk === null || (blk.x !== site.x || blk.z !== site.z), JSON.stringify(blk));
  const many = [];
  for (let i = 0; i < 6; i++) many.push({ L: { rot: 0 }, x: 0, z: 0, rad: 4.8, key: 'h' + i });
  const fm = API.faithSite(site, 1, many, [], undefined);
  check('faithSite: 6 victims at the shrine moves the site away (or none), never clears more than maxVictims', fm === null || (fm.moved > 0 && fm.victims.length <= CFG.maxVictims), JSON.stringify(fm));
});

// 8. make(env) instance
section('make: apartment lifecycle', () => {
  let D = 0;
  const T = {
    logs: [],
    // two houses close together; distinct names so the lot keys do not collide
    lots: [
      { name: 'Orr House', x: 0, z: 0, rad: 4.8, rot: 0, done: true, kind: 'hall' },
      { name: 'Orr Cottage', x: 8, z: 0, rad: 4.8, rot: 0, done: true, kind: 'hall' },
    ],
    agents: [{ name: 'Tamsin Orr' }, { name: 'Bram Orr' }],
  };
  const env = {
    day: () => D, seed: () => 1, log: s => T.logs.push(s), pop: () => 60,
    homes: () => T.lots.filter(l => l.kind === 'hall' && l.done).map(L => ({ L, x: L.x, z: L.z, rad: L.rad, key: L.name })),
    others: () => [], lv: () => 1, pressure: () => true, canBuild: () => true, shrineOpen: () => false,
    devotion: () => 0, nameFor: () => 'Lantern Court', door: L => ({ x: L.x, z: L.z + 6 }),
    residents: () => T.agents, key: a => a.name, lotKey: L => L.name,
    lotByKey: k => T.lots.find(l => l.name === k) || null,
    agentByKey: k => T.agents.find(a => a.name === k) || null,
    demolish: L => { const i = T.lots.indexOf(L); if (i < 0) return false; T.lots.splice(i, 1); return true; },
    rubbleNear: () => false,
    start: (kind, at) => { const L = { name: 'Lantern Court', kind, x: at.x, z: at.z, rot: at.rot, done: false }; T.lots.push(L); return L; },
    unhome: () => {}, rehomeTo: () => true, payPerson: (a, dr) => dr, payPlayer: dr => dr,
    hearthPays: () => true, hearthGets: () => true, rep: () => {}, notice: () => {}, rumours: () => {}, siteOk: () => true,
  };
  const I = API.make(env);
  const S = I.S;

  I.dawn();
  const P = S.plans[0];
  check('after dawn a plan exists', !!P);
  check("plan st is 'notice'", !!P && P.st === 'notice', P && P.st);
  check("plan kind is 'apartment'", !!P && P.kind === 'apartment', P && P.kind);
  check('plan has 2 people', !!P && P.ppl.length === 2, P && P.ppl.length);
  check('Tamsin anger >= angerNotice', !!S.mem['Tamsin Orr'] && S.mem['Tamsin Orr'].a >= CFG.angerNotice,
    S.mem['Tamsin Orr'] && S.mem['Tamsin Orr'].a);
  const ids = I.options(P).map(o => o.id);
  for (const id of ['amends', 'hearth', 'rooms', 'supper', 'delay'])
    check('options include ' + id, ids.includes(id), ids.join(','));
  check('options(null) is an empty list', Array.isArray(I.options(null)) && I.options(null).length === 0);

  // delay
  const left0 = P.left;
  const rd = I.act(P.id, 'delay');
  check('act delay returns a log string', typeof rd === 'string' && rd.length > 0, rd);
  check('delay adds CFG.delayDawns to plan.left', P.left === left0 + CFG.delayDawns, P.left + ' vs ' + (left0 + CFG.delayDawns));
  check('delay no longer offered', !I.options(P).some(o => o.id === 'delay'));

  // amends
  const aBefore = S.mem['Tamsin Orr'].a;
  I.act(P.id, 'amends');
  check('amends lowers anger', S.mem['Tamsin Orr'].a < aBefore, S.mem['Tamsin Orr'].a + ' vs ' + aBefore);
  check('hearth gone from options after amends', !I.options(P).some(o => o.id === 'hearth'));
  check('amends gone from options after amends', !I.options(P).some(o => o.id === 'amends'));

  // advance to clearing
  let guard = 0;
  while (P.st === 'notice' && guard++ < 30) {
    const pre = S.mem['Tamsin Orr'].a;
    D++; I.dawn();
    if (P.st === 'clearing') {
      const exp = Math.max(0, Math.min(1, pre + CFG.angerClear) - CFG.decay);
      const got = S.mem['Tamsin Orr'].a;
      check('clearing dawn raises anger by angerClear (clipped at 1)', Math.abs(got - exp) < 1e-9,
        'got ' + got + ' expected ' + exp);
    }
  }
  check("plan reaches st 'clearing'", P.st === 'clearing', P.st);
  check('houses removed from lots', !T.lots.some(l => l.kind === 'hall'), T.lots.map(l => l.name).join(','));

  // next dawn: ground is broken
  D++; I.dawn();
  check("next dawn st 'building'", P.st === 'building', P.st);
  check('plan.lot is set', typeof P.lot === 'string' && P.lot.length > 0, P.lot);
  const nl = T.lots.find(l => l.name === P.lot);
  check('new lot exists and is not done yet', !!nl && nl.done === false);

  // refusal
  const anger = S.mem['Tamsin Orr'].a;
  check('Tamsin anger >= CFG.refuse before refusing', anger >= CFG.refuse, anger);
  S.mem['Tamsin Orr'].a = CFG.refuse + .3;   // the angriest always refuse; milder grudges refuse about half the time (seeded)
  check('refuse true with crew 5 at high anger', I.refuse('Tamsin Orr', nl, 5) === true);
  check('refuse false with crew 1', I.refuse('Tamsin Orr', nl, 1) === false);

  // finish
  nl.done = true; D++; I.dawn();
  check("plan st 'done' after lot finished", P.st === 'done', P.st);
  check('S.apts === 1', S.apts === 1, S.apts);
  check('displaced people have mv=1', P.ppl.every(k => S.mem[k] && S.mem[k].mv === 1));

  // rumour lines while the plan is recent
  const rl = I.rumourLines();
  check('rumourLines returns a non-empty array', Array.isArray(rl) && rl.length > 0, Array.isArray(rl) ? rl.length : rl);
  check('rumourLines items have string t and tag', Array.isArray(rl) && rl.every(x => typeof x.t === 'string' && typeof x.tag === 'string'));

  // forgiveness over time
  for (let i = 0; i < 40; i++) { D++; I.dawn(); }
  const mem = Object.entries(S.mem);
  check('all mem entries forgiven (f===1)', mem.length > 0 && mem.every(([, m]) => m.f === 1),
    mem.map(([k, m]) => k + ':f=' + m.f).join(','));
  check('all mem anger < CFG.forgive', mem.every(([, m]) => m.a < CFG.forgive),
    mem.map(([k, m]) => k + ':a=' + m.a.toFixed(3)).join(','));

  // talk, ledger
  let talkOk = true, bad = '';
  for (let s = 0; s < 6; s++) {
    const r = I.talk('Tamsin Orr', s);
    if (!(r === null || (typeof r === 'string' && r.length > 0))) { talkOk = false; bad = String(r); }
  }
  check('talk returns null or a non-empty string', talkOk, bad);
  const lg = I.ledger();
  check('ledger() is an array of strings', Array.isArray(lg) && lg.every(x => typeof x === 'string'));

  // save / load round trip
  const js = JSON.stringify(I.save());
  const env2 = env;
  const I2 = API.make(env2);
  I2.load(JSON.parse(js));
  check('save/load keeps S.mem keys', JSON.stringify(Object.keys(I2.S.mem).sort()) === JSON.stringify(Object.keys(S.mem).sort()));
  check('save/load keeps tier', I2.S.tier === S.tier, I2.S.tier + ' vs ' + S.tier);
  check('save/load keeps plans length', I2.S.plans.length === S.plans.length, I2.S.plans.length + ' vs ' + S.plans.length);
  let noThrow = true;
  try { I2.load(null); I2.load({}); } catch (e) { noThrow = false; }
  check('load(null) and load({}) do not throw', noThrow);
});

// 9. lineFor, fill, hsh
section('lineFor determinism', () => {
  const m = { k: 'Tamsin Orr', a: 0.6, lost: 'Orr House', by: 'Lantern Court', mv: 0, n: 'Tamsin Orr' };
  let same = true, leftover = false;
  for (let salt = 0; salt < 8; salt++) {
    const x = API.lineFor(m, salt, 42), y = API.lineFor(m, salt, 42);
    if (x !== y) same = false;
    if (typeof x !== 'string' || x.length === 0 || /\{\w+\}/.test(x)) leftover = true;
  }
  check('lineFor same inputs give same string', same);
  check('lineFor fills all placeholders and returns non-empty strings', !leftover);
});
section('fill and hsh', () => {
  check('fill leaves unknown placeholders alone', API.fill('{a} and {b}', { a: 'x' }) === 'x and {b}');
  check('hsh is deterministic', API.hsh('a', 1) === API.hsh('a', 1));
  const h = API.hsh('a', 1);
  check('hsh returns a value in [0,1)', h >= 0 && h < 1, h);
});

console.log(pass + fail + ' checks, ' + fail + ' failed');
process.exitCode = fail ? 1 : 0;
