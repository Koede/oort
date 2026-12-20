// node modules/balcony.test.js
const BALC = require('./balcony.js');
const { CFG } = BALC;
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL', m); } };
const PI = Math.PI;
// fit() rounds u and w to 2 dp after clamping, record() rounds to 3 dp: edge checks allow this much slack
const TOL = 0.006;
const finite = v => typeof v === 'number' && Number.isFinite(v);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const sumRGB = c => (c >> 16 & 255) + (c >> 8 & 255) + (c & 255);

let nextX = 40;
// a finished hall as the game builds one: shape [0, hw+.95, hd+.95], wt = .4 + floors*3.5, rad = max(hw,hd)+.8 (+.5 with a turret)
function hall(o) {
  o = o || {};
  const hw = o.hw || 3, hd = o.hd || 3, floors = o.floors || 2;
  const L = {
    x: o.x != null ? o.x : (nextX += 40), z: o.z || 0, y: o.y || 0, rot: o.rot || 0,
    kind: 'hall', done: true, shape: [0, hw + .95, hd + .95], wt: .4 + floors * 3.5,
    rad: Math.max(hw, hd) + .8 + (o.turret ? .5 : 0), name: 'Test House'
  };
  return Object.assign(L, o.extra || {});
}

// sweep of fake lots: hw 3/4, hd 3, floors 1/2, five rotations, two ground heights, with and without a turret
const ROTS = [0, .7, PI / 2, 2.3, -1.1];
const sweep = [];
for (const hw of [3, 4]) for (const floors of [1, 2]) for (const rot of ROTS) for (const y of [0, 2.5]) for (const turret of [false, true]) {
  sweep.push({ L: hall({ hw, floors, rot, y, turret }), turret, label: `hw${hw} floors${floors} rot${+rot.toFixed(2)} y${y}${turret ? ' turret' : ''}` });
}
// one ok() per property: how many (lot, face) decks break it, and the first one
function everyFace(name, fn) {
  const bad = []; let tried = 0;
  for (const c of sweep) for (const f of [1, 2, 3]) {
    const ft = BALC.fit(c.L, f, BALC.lotKey(c.L) + '|' + f);
    if (!ft) continue;
    tried++;
    const why = fn(c, f, ft);
    if (why) bad.push(`${c.label} face${f}: ${why}`);
  }
  ok(bad.length === 0, `${name} (${tried} decks): ${bad.length} bad, first ${bad[0] || '-'}`);
}
const recordOf = (c, f, ft) => BALC.record(c.L, ft);

// ---- 1. eligible() ----
ok(BALC.eligible(hall({ floors: 2 })), 'a done two-storey hall is eligible');
{
  const L = hall({ floors: 1 });
  ok(BALC.eligible(L, 1) && BALC.host(L, 1) === 'loft', 'a done one-storey hall is eligible for level 1 on a loft: host ' + BALC.host(L, 1));
}
ok(!BALC.eligible(hall({ extra: { done: false } })), 'a hall not yet done is not eligible');
ok(!BALC.eligible(hall({ extra: { own: true } })), 'an own:true (player) house is not eligible');
ok(!BALC.eligible(hall({ extra: { noBalcony: true } })), 'a noBalcony lot is not eligible');
{
  // a done tower, five storeys, wall radius 2.8, no ring gallery: levels 1..4 off its doors, not 5
  const T = hall({ floors: 5, extra: { kind: 'tower', shape: [1, 3.75], ps: [] } });
  ok(JSON.stringify(BALC.levels(T)) === '[1,2,3,4]', 'a done tower has levels [1,2,3,4]: got ' + JSON.stringify(BALC.levels(T)));
  ok([1, 2, 3, 4].every(lv => BALC.eligible(T, lv) && BALC.host(T, lv) === 'door') && !BALC.eligible(T, 5), 'a done tower is eligible for levels 1..4 (door), not level 5');
}

// ---- 2. fit() ----
ok(sweep.every(c => BALC.fit(c.L, 1, 'k') !== null), 'face 1 (back wall) always fits');
everyFace('fit returns {face,w,u,d,level,host} for the face asked', (c, f, ft) =>
  ft.face === f && finite(ft.w) && finite(ft.u) && finite(ft.d) && Object.keys(ft).sort().join() === 'd,face,host,level,u,w' && (ft.host === 'door' || ft.host === 'loft') ? null : JSON.stringify(ft));
everyFace('fit: w within wMin..wMax', (c, f, ft) =>
  ft.w >= CFG.wMin - 1e-9 && ft.w <= CFG.wMax + 1e-9 ? null : 'w=' + ft.w);
everyFace('fit: door at u=0 lies on the deck with doorClear to each end', (c, f, ft) => {
  const h = ft.w / 2;
  return ft.u - h <= -CFG.doorClear + TOL && ft.u + h >= CFG.doorClear - TOL ? null : `u=${ft.u} w=${ft.w}`;
});
everyFace('fit: deck inside the face span', (c, f, ft) => {
  const [a, b] = BALC.frame(c.L, f).span, h = ft.w / 2;
  return ft.u - h >= a - TOL && ft.u + h <= b + TOL ? null : `span [${a.toFixed(3)},${b.toFixed(3)}] u=${ft.u} w=${ft.w}`;
});
everyFace('fit: with a turret, face 2 stays clear of the +z end', (c, f, ft) => {
  if (f !== 2 || !c.turret) return null;
  const hd = BALC.dims(c.L).hd, lim = hd - 1.7;
  return ft.u + ft.w / 2 <= lim + TOL ? null : `u+w/2=${(ft.u + ft.w / 2).toFixed(3)} limit ${lim.toFixed(3)}`;
});

// ---- 3. record() ----
everyFace('record: y is deckY(L,1)', (c, f, ft) => {
  const r = recordOf(c, f, ft);
  return r.y === BALC.deckY(c.L, 1) ? null : `y=${r.y} deckY=${BALC.deckY(c.L, 1)}`;
});
everyFace('record: y equals L.y + .4 + 3.4 + .1 (1e-6)', (c, f, ft) => {
  const r = recordOf(c, f, ft), want = c.L.y + .4 + 3.4 + .1;
  return Math.abs(r.y - want) < 1e-6 ? null : `y=${r.y} want ${want}`;
});
everyFace('record: (nx,nz) and (tx,tz) unit length and perpendicular', (c, f, ft) => {
  const r = recordOf(c, f, ft);
  const ln = Math.hypot(r.nx, r.nz), lt = Math.hypot(r.tx, r.tz);
  // normals are stored to 5 dp
  if (Math.abs(ln - 1) > 1e-4 || Math.abs(lt - 1) > 1e-4) return `|n|=${ln} |t|=${lt}`;
  if (Math.abs(r.nx * r.tx + r.nz * r.tz) > 1e-4) return 'n not perpendicular to t';
  return null;
});
everyFace('record: normal points away from the house centre', (c, f, ft) => {
  const r = recordOf(c, f, ft), d = dot([r.x - c.L.x, r.z - c.L.z], [r.nx, r.nz]);
  return d > 0 ? null : 'dot=' + d;
});
everyFace('record: socket lies on the wall plane (hd for face 1, hw for 2 and 3)', (c, f, ft) => {
  const r = recordOf(c, f, ft), D = BALC.dims(c.L), want = f === 1 ? D.hd : D.hw;
  const d = dot([r.x - c.L.x, r.z - c.L.z], [r.nx, r.nz]);
  return Math.abs(d - want) < 1e-3 ? null : `distance ${d.toFixed(4)} want ${want}`;
});
everyFace('record: deterministic (same input, deep-equal record)', (c, f, ft) => {
  const a = JSON.stringify(recordOf(c, f, ft));
  const b = JSON.stringify(BALC.record(c.L, BALC.fit(c.L, f, BALC.lotKey(c.L) + '|' + f)));
  return a === b ? null : 'records differ';
});
{
  // the face desire() chooses is always a side face, and the record built from it is never the front
  let bad = [];
  for (const c of sweep) {
    const best = BALC.desire(c.L, { tread: () => 200, tier: () => 2, seed: 'face' });
    if (!best) { bad.push(c.label + ': no desire'); continue; }
    if (![1, 2, 3].includes(best.face) || BALC.record(c.L, best.fit).face === 0) bad.push(c.label + ': face ' + best.face);
  }
  ok(bad.length === 0, 'record never on the front face: ' + (bad[0] || '-'));
}

// ---- 4. deckPoly() and onDeck() ----
everyFace('deckPoly: four finite corners', (c, f, ft) => {
  const P = BALC.deckPoly(recordOf(c, f, ft));
  return P.length === 4 && P.every(p => finite(p[0]) && finite(p[1])) ? null : 'corners ' + JSON.stringify(P);
});
everyFace('onDeck: middle yes, behind the wall no, beyond the rail no', (c, f, ft) => {
  const r = recordOf(c, f, ft), at = s => [r.x + r.nx * s, r.z + r.nz * s];
  const bad = [];
  let p = at(r.d / 2); if (!BALC.onDeck(r, p[0], p[1])) bad.push('middle');
  p = at(-.3); if (BALC.onDeck(r, p[0], p[1])) bad.push('behind the wall');
  p = at(r.d + .3); if (BALC.onDeck(r, p[0], p[1])) bad.push('beyond the rail');
  return bad.length ? 'wrong for ' + bad.join(', ') : null;
});

// ---- 5. door() ----
everyFace('door: on the wall and within the deck span', (c, f, ft) => {
  const r = recordOf(c, f, ft), D = BALC.door(r);
  const v = (D.x - r.x) * r.nx + (D.z - r.z) * r.nz;   // distance off the wall plane
  const u = (D.x - r.x) * r.tx + (D.z - r.z) * r.tz;   // position along the deck
  if (Math.abs(v) > 1e-4) return 'off the wall by ' + v;
  if (Math.abs(u) > r.w / 2 + 1e-9) return 'outside the deck, u=' + u;
  return null;
});

// ---- 6. pieces() ----
everyFace('pieces: finite numbers, stages 0/1/2 only without the scaffold option', (c, f, ft) => {
  const P = BALC.pieces(c.L, recordOf(c, f, ft));
  const bad = P.find(p => ![p.x, p.y, p.z, p.sx, p.sy, p.sz, p.ry, p.rx, p.rz, p.c].every(finite));
  if (bad) return 'non-finite ' + JSON.stringify(bad);
  if (!P.every(p => p.st === 0 || p.st === 1 || p.st === 2)) return 'stages ' + [...new Set(P.map(p => p.st))];
  return null;
});
everyFace('pieces: scaffold only with the option, and it is the only stage -1', (c, f, ft) => {
  const r = recordOf(c, f, ft), plain = BALC.pieces(c.L, r);
  const sc = BALC.pieces(c.L, r, { scaffold: true, groundY: c.L.y });
  if (plain.some(p => p.st === -1 || p.sc)) return 'scaffold without the option';
  if (!sc.some(p => p.st === -1)) return 'no scaffold with the option';
  if (!sc.every(p => (p.st === -1) === !!p.sc)) return 'st -1 and sc disagree';
  if (!sc.every(p => finite(p.x) && finite(p.y) && finite(p.z))) return 'non-finite scaffold piece';
  return null;
});
everyFace('pieces: stage 0 below the deck top, except door and frame near the wall', (c, f, ft) => {
  const r = recordOf(c, f, ft), D = BALC.door(r), s0 = BALC.pieces(c.L, r).filter(p => p.st === 0);
  const low = Math.min(...s0.map(p => p.y));
  if (!(low < r.y)) return `lowest stage-0 at ${low} not below deck ${r.y}`;
  const far = s0.find(p => p.y > r.y + .01 && Math.hypot(p.x - D.x, p.z - D.z) > 1);
  return far ? 'stage-0 piece above the deck away from the door at ' + JSON.stringify([far.x, far.y, far.z]) : null;
});
everyFace('pieces: stage 1 planks within .1 of the deck top', (c, f, ft) => {
  const r = recordOf(c, f, ft);
  const planks = BALC.pieces(c.L, r).filter(p => p.st === 1 && p.sy === .05);
  if (!planks.length) return 'no planks';
  const bad = planks.find(p => Math.abs(p.y - r.y) > .1);
  return bad ? `plank at ${bad.y} deck ${r.y}` : null;
});
everyFace('pieces: stage 2 has a rail top at deck + 1.02', (c, f, ft) => {
  const r = recordOf(c, f, ft);
  return BALC.pieces(c.L, r).some(p => p.st === 2 && Math.abs(p.y - (r.y + 1.02)) < 1e-3) ? null : 'no rail top at ' + (r.y + 1.02);
});
everyFace('pieces: all within w/2+d+1.5 of the socket (horizontal)', (c, f, ft) => {
  const r = recordOf(c, f, ft), lim = r.w / 2 + r.d + 1.5;
  const far = BALC.pieces(c.L, r, { scaffold: true, groundY: c.L.y }).find(p => Math.hypot(p.x - r.x, p.z - r.z) > lim);
  return far ? `piece ${Math.hypot(far.x - r.x, far.z - r.z).toFixed(2)} away, limit ${lim.toFixed(2)}` : null;
});

// ---- 7. shown(): the support rule ----
everyFace('shown: corbels at half progress shows some corbels, no deck or rail', (c, f, ft) => {
  const r = recordOf(c, f, ft), P = BALC.pieces(c.L, r, { scaffold: true, groundY: c.L.y });
  r.state = 'corbels'; r.prog = .5;
  const s = BALC.shown(P, r);
  if (s.some(p => p.st === 1 || p.st === 2)) return 'deck or rail showing';
  return s.some(p => p.st === 0) ? null : 'no corbels yet';
});
everyFace('shown: deck at 0 has all corbels, no rail', (c, f, ft) => {
  const r = recordOf(c, f, ft), P = BALC.pieces(c.L, r, { scaffold: true, groundY: c.L.y });
  r.state = 'deck'; r.prog = 0;
  const s = BALC.shown(P, r);
  if (!P.filter(p => p.st === 0).every(p => s.includes(p))) return 'a corbel is missing';
  return s.some(p => p.st === 2) ? 'rail showing before the deck is done' : null;
});
everyFace('shown: done has no scaffold and every other piece', (c, f, ft) => {
  const r = recordOf(c, f, ft), P = BALC.pieces(c.L, r, { scaffold: true, groundY: c.L.y });
  r.state = 'done'; r.prog = 1;
  const s = BALC.shown(P, r), want = P.filter(p => !p.sc);
  if (s.some(p => p.sc)) return 'scaffold still up';
  return s.length === want.length && want.every(p => s.includes(p)) ? null : `shows ${s.length} of ${want.length}`;
});
everyFace('shown: counts never fall from corbels 0 through to done', (c, f, ft) => {
  const r = recordOf(c, f, ft), P = BALC.pieces(c.L, r);
  const seq = [['corbels', 0], ['corbels', 1], ['deck', 0], ['deck', 1], ['rail', 0], ['rail', 1], ['done', 0]];
  let prev = -1;
  for (const [st, pr] of seq) {
    r.state = st; r.prog = pr;
    const k = BALC.shown(P, r).length;
    if (k < prev) return `${st} ${pr} shows ${k} after ${prev}`;
    prev = k;
  }
  return null;
});

// ---- 8. tintOf() ----
{
  const r = BALC.record(hall({ floors: 2 }), BALC.fit(hall({ floors: 2, x: 0 }), 1, 'tint'));
  const fresh = BALC.tintOf(0x8a6a47, r, 0), old = BALC.tintOf(0x8a6a47, r, 1);
  ok(sumRGB(fresh) > sumRGB(old), `new add-on brighter than weathered: ${sumRGB(fresh)} vs ${sumRGB(old)}`);
}

// ---- 9. desire() / want / u ----
{
  const L = hall({ floors: 2 });
  const calm = BALC.desire(L, { tread: () => 0, tier: () => 0, seed: 'a' });
  ok(calm && Math.abs(calm.d - CFG.base) < 1e-9, `calm desire near base ${CFG.base}: got ${calm && calm.d}`);
  const busy = BALC.desire(L, { tread: () => 200, tier: () => 2, seed: 'a' });
  ok(busy && calm && busy.d > calm.d, `busy desire larger: got ${busy && busy.d} vs calm ${calm && calm.d}`);
  ok(busy && busy.want === (busy.d >= busy.u), 'want equals d >= u');
  ok(BALC.desire(L, { seed: 'town-a' }).u === BALC.desire(L, { seed: 'town-a' }).u, 'u deterministic for the same seed and lot');
  const lots = [];
  for (let i = 0; i < 20; i++) lots.push(hall({ floors: 2, hw: i % 2 ? 4 : 3, rot: i * .31 }));
  const uA = lots.map(Lx => BALC.desire(Lx, { seed: 'town-a' }).u);
  const uB = lots.map(Lx => BALC.desire(Lx, { seed: 'town-b' }).u);
  ok(new Set(uA).size > 1, 'u differs across lots');
  ok(uA.some((v, i) => v !== uB[i]), 'u differs between seeds');
}

// ---- 10. make(): dawn, work, ground, at, save/load, request ----
const TOWN_ROTS = [0, .7, PI / 2, 2.3, -1.1];
const hot = { tread: () => 200, tier: () => 2 };
const makeTown = () => Array.from({ length: 10 }, (_, i) => hall({ floors: 2, hw: i % 2 ? 4 : 3, rot: TOWN_ROTS[i % 5] }));
const findIn = lots => key => lots.find(L => BALC.lotKey(L) === key) || null;
{
  const town = makeTown(), S = BALC.make({ seed: 'town-a' });
  const started = S.dawn(town, Object.assign({ pay: () => true }, hot));
  ok(started.length >= 1 && started.length <= CFG.maxSites, `dawn starts 1..maxSites: got ${started.length}`);
  const houses = started.map(r => r.house);
  ok(new Set(houses).size === houses.length, 'dawn never starts two balconies on one house');
  ok(started.every(r => r.state === 'corbels' && r.paid === CFG.stageCost[0]), 'dawn starts in corbels, first stage paid');
  for (let i = 0; i < 3; i++) S.dawn(town, Object.assign({ pay: () => true }, hot));
  ok(S.list.filter(r => r.state !== 'done').length <= CFG.maxSites, 'never more than maxSites building at once');
  ok(S.list.every((r, i) => S.list.findIndex(q => q.house === r.house) === i), 'no house appears twice over several dawns');

  const S2 = BALC.make({ seed: 'town-a' });
  const none = S2.dawn(town, Object.assign({ pay: () => false }, hot));
  ok(none.length === 0 && S2.list.length === 0, 'pay refused: nothing starts');
}
{
  const town = makeTown(), find = findIn(town), S = BALC.make({ seed: 'town-a' });
  const r = S.dawn(town, Object.assign({ pay: () => true }, hot))[0];
  const seq = [r.state];
  for (let i = 0; i < 400 && r.state !== 'done'; i++) {
    S.work(.05, find, () => true);
    if (seq[seq.length - 1] !== r.state) seq.push(r.state);
  }
  ok(seq.join('>') === 'corbels>deck>rail>done', 'work moves corbels, deck, rail, done in order: got ' + seq.join('>'));
  ok(r.state === 'done' && r.prog === 1 && r.bornT !== null, 'finished record is done with prog 1 and a bornT');
}
{
  const town = makeTown(), find = findIn(town), S = BALC.make({ seed: 'town-a' });
  const r = S.dawn(town, Object.assign({ pay: () => true }, hot))[0];
  for (let i = 0; i < 100; i++) S.work(.05, find, () => false);
  ok(r.state === 'corbels' && r.prog === 1, `pay refused after the first stage holds: state ${r.state} prog ${r.prog}`);
}
{
  const L1 = hall({ floors: 2 }), L2 = hall({ floors: 2, hw: 4 });
  const S = BALC.make({ seed: 'g' });
  const r1 = BALC.record(L1, BALC.fit(L1, 1, 'g1')); r1.state = 'done';
  const r2 = BALC.record(L2, BALC.fit(L2, 1, 'g2')); r2.state = 'deck';
  S.list.push(r1, r2);
  const mid = r => [r.x + r.nx * r.d / 2, r.z + r.nz * r.d / 2];
  const hits = [];
  const m1 = mid(r1), m2 = mid(r2);
  S.ground(m1[0], m1[1], y => hits.push(y));
  S.ground(m2[0], m2[1], y => hits.push(y));
  ok(hits.length === 1 && hits[0] === r1.y, 'ground reports only finished decks: got ' + JSON.stringify(hits));
  ok(S.at(m1[0], m1[1], r1.y + .1) === r1, 'at: finished deck within .35 of its top returns the record');
  ok(S.at(m1[0], m1[1], r1.y + 1) === null, 'at: well above the deck returns null');
  ok(S.at(m2[0], m2[1], r2.y) === null, 'at: an unfinished deck is not a surface');
}
{
  const town = makeTown(), S = BALC.make({ seed: 'sl' });
  S.dawn(town, Object.assign({ pay: () => true }, hot));
  S.T = 12.5;
  const saved = JSON.parse(JSON.stringify(S.save()));
  const S2 = BALC.make({ seed: 'sl' });
  ok(S2.load(saved) === true && JSON.stringify(S2.list) === JSON.stringify(S.list) && S2.T === 12.5, 'save/load round trip deep-equals the list');

  const S3 = BALC.make({ seed: 'x' });
  S3.dawn(town, Object.assign({ pay: () => true }, hot));
  ok(S3.load('garbage') === false && S3.list.length === 0, 'load of garbage returns false and empties the list');
}
{
  const S = BALC.make({ seed: 'req' }), L = hall({ floors: 2 });
  const r = S.request(L);
  ok(r && r.commissioned === true && r.state === 'corbels' && S.byHouse(BALC.lotKey(L)) === r, 'request makes a commissioned balcony');
  ok(S.request(L) === null, 'second request for the same house returns null');
  ok(S.list.length === 1, 'second request adds nothing');
  {
  const L1 = hall({ floors: 1 }), r1 = BALC.make({ seed: 'req' }).request(L1);
  ok(!!r1 && r1.host === 'loft' && (r1.face === 2 || r1.face === 3), 'request on a one-storey house returns a loft record on face 2 or 3: ' + JSON.stringify(r1 && { host: r1.host, face: r1.face }));
}
  ok(BALC.make({ seed: 'req' }).request(L, { pay: () => false }) === null, 'request with pay refused returns null');
}

// ---- 11. batch 7: five levels, two-storey halls, tall halls, jetty, density, resocket, load ----
ok(JSON.stringify(CFG.level) === '[0,3.4,6.8,10.2,13.6,17]' && CFG.maxLevel === 5, 'CFG.level is [0,3.4,6.8,10.2,13.6,17] and CFG.maxLevel is 5');
{
  const L = hall({ floors: 2, y: 2.5 });
  ok(JSON.stringify(BALC.levels(L)) === '[1,2]', 'two-storey hall: levels [1,2]: got ' + JSON.stringify(BALC.levels(L)));
  ok(BALC.host(L, 1) === 'door' && BALC.host(L, 2) === 'loft', `two-storey hall: level 1 door, level 2 loft: got ${BALC.host(L, 1)} ${BALC.host(L, 2)}`);
  ok(JSON.stringify(BALC.facesFor(L, 2)) === '[2,3]', 'two-storey hall: level 2 faces [2,3]: got ' + JSON.stringify(BALC.facesFor(L, 2)));
  const want = L.y + .4 + 6.8 + .1, got = BALC.deckY(L, 2);
  ok(Math.abs(got - want) < 1e-6, `deckY(L,2) is L.y+.4+6.8+.1: got ${got} want ${want}`);
}
{
  const L = hall({ floors: 2, extra: { storeys: 5 } });
  ok(JSON.stringify(BALC.levels(L)) === '[1,2,3,4,5]' && BALC.host(L, 5) === 'loft', `five-storey hall: levels [1..5], host 5 loft: got ${JSON.stringify(BALC.levels(L))} ${BALC.host(L, 5)}`);
}
{
  // the level-1 id is unchanged (old formula); level 2 on the same face gets its own id
  const L = hall({ floors: 2 }), key = BALC.lotKey(L), face = 2;
  const r1 = BALC.record(L, BALC.fit(L, face, key, 1), { level: 1 });
  const r2 = BALC.record(L, BALC.fit(L, face, key, 2), { level: 2 });
  ok(r1.id !== r2.id, `level 1 and level 2 ids differ on face ${face}: ${r1.id} vs ${r2.id}`);
  ok(r1.id === 'b' + BALC.hash(key + '|' + face).toString(36), `level 1 id is the old formula: got ${r1.id}`);
}
{
  // jetty: a level-2 deck on a three-storey hall sits .24 m further out (two jetties, min(2, floors-1))
  const L0 = hall({ floors: 3, x: 0, z: 0 }), L1 = hall({ floors: 3, x: 0, z: 0, extra: { jetty: .12 } });
  const key = BALC.lotKey(L0);
  const a = BALC.record(L0, BALC.fit(L0, 2, key, 2), { level: 2 }), b = BALC.record(L1, BALC.fit(L1, 2, key, 2), { level: 2 });
  const dx = b.x - a.x, dz = b.z - a.z, along = dx * a.nx + dz * a.nz, across = -dx * a.nz + dz * a.nx;
  ok(Math.abs(along - .24) < 2e-3 && Math.abs(across) < 2e-3, `jetty .12 moves a level-2 socket .24 m out: along ${along.toFixed(4)} across ${across.toFixed(4)}`);
}
{
  // density: a level-2 deck needs 3 finished level-1 decks of other lots within denseR, and levelPop[2] people in town
  const rich = { pop: 200, tread: () => 55, tier: () => 2 };
  // (a) a town of halls 40 m apart: no level-2 deck ever starts
  const town = makeTown(), S = BALC.make({ seed: 'dn' }), started = [];
  for (let i = 0; i < 6; i++) {
    started.push(...S.dawn(town, Object.assign({}, rich)));
    for (const r of S.list) if (r.state !== 'done') { r.state = 'done'; r.prog = 1; r.bornT = S.T; }
  }
  ok(started.length > 0 && started.every(r => r.level === 1), `halls 40 m apart: only level-1 decks start: started ${started.length}, levels ${[...new Set(started.map(r => r.level))]}`);
  // (b) the same target with 2 finished neighbours, then 3
  const neighbours = n => {
    const S2 = BALC.make({ seed: 'a' });   // seed 'a': this lot's level-2 threshold (u .45) is under its desire (.75)
    for (let i = 0; i < n; i++) {
      const O = hall({ floors: 2, x: 8 + i * 4, z: 6 });   // other lots, all within 24 m of the target
      const r = BALC.record(O, BALC.fit(O, 2, BALC.lotKey(O), 1), { level: 1 });
      r.state = 'done'; r.prog = 1; r.bornT = 0; S2.list.push(r);
    }
    return S2;
  };
  const T = () => hall({ floors: 2, x: 0, z: 0 });
  const S2 = neighbours(2), e2 = S2.dawn([T()], Object.assign({}, rich));
  ok(!e2.some(r => r.level === 2) && !S2.list.some(r => r.level === 2),`2 finished neighbours: no level-2 deck starts: ${JSON.stringify(S2.list.map(r => r.level))}`);
  const S3 = neighbours(3);
  S3.dawn([T()], Object.assign({}, rich));
  const lv2 = S3.list.filter(r => r.level === 2);
  ok(lv2.length === 1, `3 finished neighbours: a level-2 deck can start: got ${lv2.length}`);
  // (c) enough neighbours but too few people: levelPop[2] is 34
  const S4 = neighbours(3);
  S4.dawn([T()], { pop: 30, tread: () => 55, tier: () => 2 });
  ok(!S4.list.some(r => r.level === 2), 'pop 30 (below levelPop[2]): no level-2 deck even with 3 neighbours');
}
{
  // resocket: a house that grows a storey turns its loft deck into a door onto the new storey
  const L = hall({ floors: 2, x: 0, z: 0 }), S = BALC.make({ seed: 'rs' });
  const r2 = BALC.record(L, BALC.fit(L, 2, BALC.lotKey(L), 2), { level: 2 });
  S.list.push(r2);
  const before = r2.host;
  L.storeys = 3;
  S.resocket(L);
  ok(before === 'loft' && r2.host === 'door' && r2.level === 2, `resocket: level-2 loft becomes a door: before ${before}, after ${r2.host}`);
}
{
  // an old save record without level or host loads as a level-1 door deck
  const S = BALC.make({ seed: 'ld' });
  const old = { v: 2, T: 3, list: [{ id: 'bold', house: 'Old|0,0', face: 1, state: 'done', prog: 1, u: 0, w: 2.4, d: 1.35, y: 3.9, x: 0, z: 0, nx: 0, nz: 1, tx: 1, tz: 0 }] };
  ok(S.load(old) && S.list.length === 1 && S.list[0].level === 1 && S.list[0].host === 'door', `old save record loads as level 1, host door: got ${JSON.stringify(S.list.map(r => [r.level, r.host]))}`);
}
{
  // catch-up quota: whatever the seeds say, a town of finished halls ends up with at least one deck per quotaPer eligible houses
  const town = makeTown(), quiet = { pop: 200, tread: () => 0, tier: () => 0 };
  let low = 0, total = 0;
  for (let sd = 0; sd < 12; sd++) {
    const S = BALC.make({ seed: 'qq' + sd });
    for (let i = 0; i < 12; i++) { S.dawn(town, Object.assign({}, quiet)); for (const r of S.list) if (r.state !== 'done') { r.state = 'done'; r.prog = 1; r.bornT = 0; } }
    const need = Math.floor(town.filter(L => BALC.eligible(L, 1)).length / BALC.CFG.quotaPer), got = S.list.filter(r => r.level === 1).length;
    total++; if (got < need) low++;
  }
  ok(low === 0, `quota: every one of ${total} seeds reaches the floor of level-1 decks (${low} short)`);
}

console.log(`balcony.test: ${n} checks, ${fails} failed`);
if (fails) process.exit(1);
