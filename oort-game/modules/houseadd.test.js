// node modules/houseadd.test.js
const HA = require('./houseadd.js');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL', m); } };
const purse = have => { const w = { v: have }; return { w, pay: a => { if (!(a >= 0) || w.v < a) return false; w.v -= a; return true; } }; };
const RANK = 4;
const ALLW = ['terrace', 'cellar'];
// run one job to the end; returns the last work() result
function finish(id, pay) { let r; for (let i = 0; i < 5; i++) { r = HA.work(id, { pay }); if (r.status !== 'building') break; } return r; }
function build(kind, pay, extra) {
  const c = HA.commission(kind, Object.assign({ pay, rank: RANK, wings: ALLW }, extra || {}));
  if (!c.ok) return c;
  return finish(c.order.id, pay);
}

// ---- quotes follow the 10A.5 prices and 10A.4 wage bands ----
HA.reset(); HA.init('seed-a', 'house-1');
let q = HA.quote('warehouse');
ok(q.wage === 3 * (3 * 9 + 1 * 6), 'warehouse wage = 3 days x (3 builders at 9 + 1 porter at 6) = 99');
ok(q.mat === Math.round(300 * 0.3 + 30 * 4 + 10 * 2.3), 'warehouse materials at 10A.5 prices = 233');
ok(q.deposit === Math.floor(q.wage / 2), 'deposit is half the wage cost');
for (const k of Object.keys(HA.CATALOG)) {
  const z = HA.quote(k);
  ok(z.deposit + z.stages.reduce((s, st) => s + st.mat + st.wage, 0) === z.total, 'deposit plus stages = total for ' + k);
  ok(Math.abs(z.stages.reduce((s, st) => s + st.days, 0) - z.days) < 0.02, 'stage days add to crew days for ' + k);
  ok(z.total > 0 && Number.isInteger(z.total), 'whole-dr total for ' + k);
}

// ---- deposit gate ----
let p = purse(40);
let r = HA.commission('warehouse', { pay: p.pay, rank: RANK });
ok(!r.ok && r.why === 'not enough coin for the deposit' && p.w.v === 40, 'no order without the deposit, coin untouched');
ok(HA.open.length === 0 && Object.keys(HA.state.used).length === 0, 'refused deposit leaves no job and no reserved place');

// ---- one job per lane (split mode): one in the yard and one on the house ----
p = purse(100000);
r = HA.commission('warehouse', { pay: p.pay, rank: RANK });
ok(r.ok && p.w.v === 100000 - r.deposit, 'commission takes the deposit');
ok(HA.commission('stable', { pay: p.pay, rank: RANK }).why === 'one job at a time', 'second yard job refused');
const up = HA.commission('upper_floor', { pay: p.pay, rank: RANK });
ok(up.ok, 'a house job can run beside a yard job');
ok(HA.commission('deep_cellar', { pay: p.pay, rank: RANK, wings: ALLW }).why === 'one job at a time', 'second house job refused');
HA.setJobs('one');
ok(HA.check('stable', { rank: RANK }).why === 'one job at a time', "'one' mode: everything waits");
HA.setJobs('split');
ok(HA.check('upper_floor', { rank: RANK, busyElsewhere: true }).why === 'already at the limit', 'limit counts open jobs');

// finish both and check the books at every stage
for (const id of [r.order.id, up.order.id]) {
  let st, steps = 0;
  do { st = HA.work(id, { pay: p.pay }); steps++; ok(HA.balance(id).ok, 'books balance, job ' + id + ' stage ' + steps); } while (st.status === 'building');
  ok(st.status === 'done' && steps === 3, 'job ' + id + ' done in three stages');
}
ok(p.w.v === 100000 - HA.quote('warehouse').total - HA.quote('upper_floor').total, 'coin spent equals the two totals exactly');
let E = HA.effects();
ok(E.kg === 500, 'warehouse adds 500 kg');
ok(E.floors === 3 && E.loftFloor === 3 && E.realFloor, 'real second floor: 3 floors, loft on floor 3');
ok(HA.levels().map(l => l.name).join(',') === 'Loft,Upper floor,Hall,Cellar', 'levels top to bottom');

// ---- wing busy blocks the house lane only ----
ok(HA.check('garret', { rank: RANK, busyElsewhere: true }).why === 'one job at a time', 'a running wing job blocks house additions');
ok(HA.check('stable', { rank: RANK, busyElsewhere: true }).ok, 'but not yard ones');

// ---- gates: rank, needs, needsAny ----
HA.reset(); HA.init('seed-a', 'house-1');
ok(HA.check('stable', { rank: 0 }).why === 'home rank too low', 'stable needs rank 1');
ok(HA.check('deep_cellar', { rank: RANK }).why === 'needs cellar', 'deep cellar needs the Cellar wing');
ok(HA.check('vault', { rank: RANK, wings: ALLW }).why === 'needs deep_cellar', 'vault needs the deep cellar');
ok(HA.check('parapet', { rank: RANK }).why === 'needs terrace or watch_tower', 'parapet needs a flat roof');
ok(HA.check('parapet', { rank: RANK, wings: ['terrace'] }).ok, 'terrace is enough for a parapet');
ok(HA.check('hitching_post', { rank: RANK }).why === 'needs stable', 'hitching post needs the stable');
ok(HA.check('garret', { rank: RANK }).why === 'needs upper_floor', 'garret needs the real second floor');
const m = HA.menu({ rank: 0 });
ok(m.length === Object.keys(HA.CATALOG).length && m.find(x => x.kind === 'warehouse').ok && !m.find(x => x.kind === 'stable').ok, 'menu lists all with reasons');

// ---- everything buildable, limits, and the full effect set ----
HA.reset(); HA.init('seed-b', 'house-2');
p = purse(1e6);
const order = ['upper_floor', 'garret', 'watch_tower', 'tower_storey', 'tower_storey', 'deep_cellar', 'vault', 'cave_stair',
  'warehouse', 'warehouse', 'guest_house', 'guest_house', 'stable', 'dovecote', 'glasshouse', 'bathhouse', 'hitching_post', 'hitching_post'];
for (const k of order) ok(build(k, p.pay).status === 'done', 'build ' + k);
for (let i = 0; i < 8; i++) ok(build('parapet', p.pay).status === 'done', 'parapet ' + (i + 1) + ' (terrace and tower sides)');
ok(!build('parapet', p.pay).ok, 'ninth parapet refused');
for (let i = 0; i < 6; i++) ok(build('gate_post', p.pay).status === 'done', 'gate post ' + (i + 1));
ok(!build('gate_post', p.pay).ok, 'seventh gate post refused');
ok(!build('warehouse', p.pay).ok && !build('stable', p.pay).ok, 'limits hold');
E = HA.effects();
ok(E.floors === 4 && E.garret, 'garret: 4 floors');
ok(E.tower && E.towerFloors === 4, 'tower 2 floors plus 2 storeys');
ok(E.kg === 1000 && E.beds === 4 && E.mounts === 2 && E.cartBay === 1, 'two warehouses, two guest houses, a stable');
ok(E.cool && E.brewVat && E.cistern && E.safe && E.caveReading, 'underground functions on');
ok(E.letters && E.herbBeds === 4 && E.rest === 0.25, 'dovecote, glasshouse, bathhouse');
ok(E.parapets === 8 && E.posts === 8 && E.lamps === 6 && E.hitch === 2, 'trim and posts counted');
ok(HA.levels().slice(-2).map(l => l.floor).join(',') === '-1,-2', 'deep cellar and cave stair below the cellar');

// ---- placement: fits, no sharing, seeded ----
const lay = HA.layout();
for (const l of lay.filter(x => x.rect)) {
  const site = HA.SLOTS.find(s => s.id === l.place);
  const fp = HA.CATALOG[l.kind].fp;
  const w = l.rect.rot ? fp.d : fp.w, d = l.rect.rot ? fp.w : fp.d;
  ok(site && site.w >= w && site.d >= d, l.kind + ' fits its site');
}
const places = HA.state.built.map(b => b.place).filter(x => x !== 'house');
ok(new Set(places).size === places.length, 'no two additions share a place');
function placeOf(seed, sites) {
  HA.reset(); HA.init(seed, 'house-x');
  const pp = purse(5000);
  const c = HA.commission('warehouse', { pay: pp.pay, rank: 0, sites });
  return c.ok ? c.order.place : null;
}
ok(placeOf('same') === placeOf('same'), 'same seed, same site');
const seen = new Set(); for (let i = 0; i < 40; i++) seen.add(placeOf('w' + i));
ok(seen.size > 2, 'different seeds spread over sites');
const pathSites = [{ id: 'path-3', x: 20, z: 4, w: 4, d: 6 }, { id: 'path-7', x: -9, z: 1, w: 2, d: 2 }];
ok(placeOf('w1', pathSites) === 'path-3', 'caller footpath sites are used; a too-small one is skipped');
HA.reset(); HA.init('s', 'h');
const turned = HA.commission('warehouse', { pay: purse(999).pay, rank: 0, sites: [{ id: 'narrow', x: 1, z: 2, w: 3, d: 5 }] });
ok(turned.ok && turned.order.rect.rot === 1, 'a site that fits only when turned gives rot 1');
HA.reset(); HA.init('s', 'h');
ok(HA.commission('warehouse', { pay: purse(999).pay, rank: 0, sites: [{ id: 'tiny', x: 0, z: 0, w: 1, d: 1 }] }).why === 'no free place for this addition', 'no site, no job, no coin taken');

// ---- Hearth Debt: shared cap, pause keeps progress, repay ----
HA.reset(); HA.init('seed-c', 'house-3');
p = purse(1000);
const st = HA.commission('stable', { pay: p.pay, rank: RANK });
const sq = HA.quote('stable');
let booked = 0; const loan = a => { booked += a; return true; };
const none = () => false;
const s1 = sq.stages[0].mat + sq.stages[0].wage, s2 = sq.stages[1].mat;
let w1 = HA.work(st.order.id, { pay: none, loan });
ok(w1.status === 'building' && HA.debtTotal() === s1 && booked === s1, 'stage 1 on Hearth Debt');
let w2 = HA.work(st.order.id, { pay: none, loan, debtElsewhere: 200 - s1 - s2 + 1 });
ok(w2.status === 'paused' && w2.stage === 1, 'wing debt counts toward the shared 200 cap: paused, progress kept');
ok(HA.balance(st.order.id).ok, 'books balance while paused');
let w2b = HA.work(st.order.id, { pay: none, loan, debtElsewhere: 0 });
ok(s1 + s2 <= 200 ? w2b.status === 'building' : w2b.status === 'paused', 'without wing debt it fits (or pauses) by the cap');
const rp = HA.repay({ pay: p.pay });
ok(rp.ok && HA.debtTotal() === 0, 'repay clears the debt');
ok(HA.balance(st.order.id).ok, 'books balance after repay');
ok(finish(st.order.id, p.pay).status === 'done', 'stable finishes once paid');
ok(p.w.v === 1000 - sq.total, 'over the whole job the player paid exactly the total');

// ---- delivered materials come off the coin cost ----
HA.reset(); HA.init('seed-d', 'house-4');
p = purse(5000);
const wh = HA.commission('warehouse', { pay: p.pay, rank: 0 });
const dv = HA.deliver(wh.order.id, { bricks: 1000, planks: 10, gold: 5 });
ok(dv.ok && dv.took.bricks === 300 && dv.took.planks === 10 && !dv.took.gold, 'site takes only what the job needs');
ok(dv.credit === Math.floor(300 * 0.3 + 10 * 4), 'credit at 10A.5 prices');
ok(HA.balance(wh.order.id).ok, 'books balance after delivery');
const again = HA.deliver(wh.order.id, { bricks: 50 });
ok(!again.ok, 'no more bricks needed');
finish(wh.order.id, p.pay);
ok(p.w.v === 5000 - (HA.quote('warehouse').total - dv.credit), 'coin paid = total minus delivered value');
ok(HA.balance(wh.order.id).ok, 'books balance at the end');

// ---- yields: the dig returns rough stone ----
HA.reset(); HA.init('seed-e', 'h');
ok(build('deep_cellar', purse(5000).pay).yields.stone === 160, 'deep cellar dig returns 160 rough stone');

// ---- logic never calls Math.random; cosmetic look is injected ----
HA.reset(); HA.init('seed-f', 'h');
const realRandom = Math.random;
Math.random = () => { throw new Error('logic called Math.random'); };
try {
  const pp = purse(5000);
  const c2 = HA.commission('warehouse', { pay: pp.pay, rank: 0, cosmeticRnd: () => 0.99 });
  ok(c2.ok && c2.order.look === 2, 'look from the injected cosmetic random');
  ok(finish(c2.order.id, pp.pay).status === 'done', 'job ran with Math.random disabled');
} catch (e) { ok(false, e.message); } finally { Math.random = realRandom; }
HA.reset(); HA.init('seed-f', 'h');
const c3 = HA.commission('gate_post', { pay: purse(99).pay, rank: 0 });
ok(c3.ok && c3.order.look >= 0 && c3.order.look <= 2, 'default cosmetic random stays in range');

// ---- save and load ----
HA.reset(); HA.init('seed-g', 'house-9');
p = purse(1e5);
build('warehouse', p.pay); build('upper_floor', p.pay);
const mid = HA.commission('stable', { pay: p.pay, rank: RANK });
HA.work(mid.order.id, { pay: p.pay });
const before = JSON.stringify(HA.effects()), bal = JSON.stringify(HA.balance(mid.order.id));
const dumped = JSON.stringify(HA.save());
HA.reset();
ok(HA.load(JSON.parse(dumped)), 'load a save');
ok(JSON.stringify(HA.effects()) === before, 'effects survive');
ok(JSON.stringify(HA.balance(mid.order.id)) === bal, 'a half-built job survives with its books');
ok(finish(mid.order.id, p.pay).status === 'done', 'and can be finished after loading');
ok(HA.commission('stable', { pay: p.pay, rank: RANK }).why === 'already at the limit', 'counts survive');
HA.reset();
ok(HA.load({ v: 1, built: [{ kind: 'castle_of_dreams', addId: 'x#1' }, { kind: 'warehouse', addId: 'warehouse#1', place: 'W1', rect: { x: 'bad' } }], orders: [{ kind: 'stable', stages: [1] }] }), 'bad data still loads');
ok(HA.state.built.length === 1 && HA.state.built[0].rect.x === 0 && HA.state.orders.length === 0, 'unknown kinds and broken jobs dropped, bad numbers zeroed');
ok(HA.load(null) === false && HA.load({ v: 99 }) === false, 'null and future versions refused');
ok(HA.load({ v: 0 }) && HA.state.built.length === 0, 'version 0 is an empty plot');

console.log(`houseadd: ${n - fails}/${n} checks pass`);
if (fails) process.exit(1);
