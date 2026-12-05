// Headless tests for modules/tavern.js. Run: node oort-game/modules/tavern.test.js
// No three.js under node: show()/build() return early, so only the logic is exercised.
const fs = require('fs');
const path = require('path');
global.window = {};
const M = require('./tavern.js');
const ENV = M.ENV;

let passed = 0, failed = 0;
function check(name, bool) {
  if (bool) { passed++; console.log('PASS ' + name); }
  else { failed++; console.log('FAIL ' + name); }
}

// ---- mock world: every value the module reads goes through these mutable globals ----
let SEED = 7, DAY = 1, HOUR = 0.8, AG = [], EC = null;
const HOUSES = [{ x: -12, z: -40, done: true }, { x: -4, z: -44, done: true }, { x: 6, z: -42, done: true }, { x: 14, z: -36, done: true }];

// pay(from, to, td): moves up to td whole units from a purse (v) or an agent (coin); returns the amount moved
function pay(from, to, td) {
  const fk = from.v !== undefined ? 'v' : 'coin';
  const have = from[fk] || 0;
  const m = Math.max(0, Math.min(td, have));
  from[fk] = have - m;
  const tk = to.v !== undefined ? 'v' : 'coin';
  to[tk] = (to[tk] || 0) + m;
  return m;
}
function bindEnv() {
  for (const k of Object.keys(ENV)) delete ENV[k];
  Object.assign(ENV, {
    seed: () => SEED,
    day: () => DAY,
    hour: () => HOUR,
    DR: 10,
    agents: () => AG,
    EC: () => EC,
    payroll: () => 10,
    pay,
    lots: () => HOUSES,
    center: () => ({ x: 0, z: -66 }),
    ok: () => true,
    near: () => ({ lot: 20, path: { x: 0, z: 0, d: 6 }, slope: 0, plaza: 50, h: 0, hAround: 0 }),
    claim: () => ({ release() {} }),
    reach: () => true,
  });
}
function mkEC() {
  return { chest: { v: 1e6 }, till: { yard: { v: 0 } }, shops: { a: { v: 1000 }, b: { v: 1000 } }, player: { v: 500 }, pil: 0 };
}
function mkAgents(n) {
  const a = [];
  for (let i = 0; i < n; i++) a.push({ name: 'P' + i, x: 0, z: 0, y: 0, kid: false, coin: 200, cls: 'common' });
  return a;
}
// a fresh town: seed, day, number of agents; module state cleared
function fresh(seed, day, nAgents) {
  SEED = seed; DAY = day; HOUR = 0.8;
  AG = mkAgents(nAgents); EC = mkEC();
  bindEnv();
  M.reset();
  window.BT_SITES = [];
}
function runDawns(k) { for (let i = 0; i < k; i++) { DAY++; M.dawn(); } }
function totalMoney() {
  let s = EC.chest.v + EC.player.v + EC.shops.a.v + EC.shops.b.v;
  for (const k of Object.keys(EC.till)) s += EC.till[k].v;
  for (const a of AG) s += a.coin;
  return s;
}
function stockSum(t) { let s = 0; for (const k of Object.keys(t.stock)) s += t.stock[k] | 0; return s; }
// the names and key facts of a town run through many dawns with a plentiful population
function townRun(seed, days, nAgents) {
  fresh(seed, 1, nAgents);
  M.place();
  runDawns(days);
  return M.T.map(t => ({ name: t.name, open: t.open, keeper: t.keeper ? t.keeper.name : null }));
}

// ---- 1. determinism ----
bindEnv();
{
  const facts = sd => { SEED = sd; return [0, 1, 2, 3].map(i => M.stepOf(i)).concat([0, 1, 2, 3].map(i => JSON.stringify(M.lookOf(i)))); };
  const a = facts(7), b = facts(7), c = facts(8);
  check('1a same seed gives the same stepOf and lookOf', JSON.stringify(a) === JSON.stringify(b));
  check('1b a different seed differs somewhere (stepOf or lookOf)', JSON.stringify(a) !== JSON.stringify(c));
  const r1 = townRun(7, 40, 600), r2 = townRun(7, 40, 600);
  check('1c same seed gives the same taverns and names over a run', JSON.stringify(r1) === JSON.stringify(r2));
}

// ---- 2. steps and names ----
{
  let inc = true;
  for (const sd of [1, 2, 3, 4, 5, 7, 9]) {
    SEED = sd;
    const s = [0, 1, 2, 3].map(i => M.stepOf(i));
    for (let i = 1; i < s.length; i++) if (!(s[i] > s[i - 1])) inc = false;
  }
  check('2a stepOf increases with the tavern index (seeds 1-9)', inc);
  const run = townRun(7, 400, 600);
  check('2b the first tavern is called The Brass Fish', run[0] && run[0].name === 'The Brass Fish');
  const later = run.slice(1).map(r => r.name);
  check('2c later taverns exist in the run (at least 2 taverns)', run.length >= 2);
  check('2d later names are not The Brass Fish', later.every(n => n && n !== 'The Brass Fish'));
  check('2e names are distinct from each other', new Set(run.map(r => r.name)).size === run.length);
}

// ---- 3. first tavern: place, no site below the step, site and opening with enough people ----
{
  fresh(7, 1, 0);
  const placed = M.place();
  check('3a place() creates T[0] and it is named The Brass Fish', M.T.length === 1 && M.T[0].name === 'The Brass Fish');
  check('3b place() does not choose a site yet', placed === false && M.T[0].site === null);

  const few = Math.max(1, Math.floor(M.stepOf(0) * M.cfg.stakeAt) - 1);
  fresh(7, 1, few);
  M.place();
  runDawns(1);
  check('3c dawn with too few people picks no site and opens nothing', M.T[0].site === null && M.T[0].open === 0);
  check('3d no second tavern is created before the first is open', M.T.length === 1);

  fresh(7, 1, 60);
  M.place();
  const before = EC.chest.v;
  runDawns(1);
  const t = M.T[0];
  check('3e enough people: a site is chosen and the Brass Fish opens', !!t.site && t.open === 1);
  check("3f the first keeper is Haddo", !!t.keeper && t.keeper.name === 'Haddo');
  const drop = before - EC.chest.v;
  check('3g chest drops by about buildDr (110 dr = 1100 td) plus the float', drop >= 1100 && drop <= 1100 + M.cfg.floatDr * 10 + 1);
  check('3h the building fund went to the yard till', EC.till.yard.v === 1100);
}

// ---- 4. later taverns wait for the first to open and for the population to pass their step; cap respected ----
{
  const s1 = M.stepOf(1);
  fresh(7, 1, s1 - 1);
  M.place();
  runDawns(1);
  check('4a the first tavern is open, so the second is planned', M.T[0].open === 1 && M.T.length === 2);
  check('4b the second does not open below its step', M.T[1].open === 0);
  for (let i = 0; i < s1; i++) AG.push({ name: 'Q' + i, x: 0, z: 0, y: 0, kid: false, coin: 200, cls: 'common' });
  runDawns(1);
  check('4c the second opens once the population passes its step', M.T[1] && M.T[1].open === 1);
  // once the second opens, ensureNext plans a third (unopened) slot: T.length is 3, the third stays shut
  check('4d the second opening plans a third slot that stays shut', M.T.length === 3 && M.T[2].open === 0);

  fresh(7, 1, 600);
  M.place();
  let maxLen = 0;
  for (let k = 0; k < 400; k++) { DAY++; M.dawn(); if (M.T.length > maxLen) maxLen = M.T.length; }
  check('4e 400 dawns with 600 people never exceed cfg.max taverns (' + M.T.length + ' of max ' + M.cfg.max + ')', maxLen <= M.cfg.max && M.T.length <= M.cfg.max);
  check('4f with 600 people the town grows past one tavern', M.T.length >= 2);
}

// ---- 5. settle: takings, stock, money conservation, duty to the chest, visits ----
{
  fresh(7, 1, 60);
  M.place();
  runDawns(1);
  const t = M.T[0];
  t.seen = {};
  for (let i = 0; i < 10; i++) t.seen['P' + i] = 1;
  const moneyBefore = totalMoney(), stockBefore = stockSum(t), chestBefore = EC.chest.v;
  M.settle(t, DAY);
  check('5a settle records takings', t.stats.takings > 0);
  check('5b settle sells stock (stock decreased)', stockSum(t) < stockBefore);
  check('5c money is conserved across the settle', totalMoney() === moneyBefore);
  check('5d duty and upkeep go to the chest', t.stats.duty > 0 && EC.chest.v > chestBefore);
  check('5e settle records visits', t.stats.visits > 0);
  check('5f the seen list is cleared after settle', Object.keys(t.seen).length === 0);
}

// ---- 6. payday: one day in every seven consecutive days ----
{
  let good = true;
  for (const sd of [7, 9, 42]) {
    SEED = sd;
    for (let s = 1; s <= 60; s++) {
      let c = 0;
      for (let d = s; d < s + 7; d++) if (M.isPayday(d)) c++;
      if (c !== 1) good = false;
    }
  }
  check('6a isPayday is true for exactly 1 in 7 consecutive days (three seeds)', good);
}

// ---- 7. the player at the door ----
{
  fresh(7, 1, 60);
  M.place();
  runDawns(1);
  const t = M.T[0];
  HOUR = 0.8;
  const s = M.special(t);
  const pBefore = EC.player.v, tlBefore = EC.till.bttavern0 ? EC.till.bttavern0.v : 0;
  const stM = t.stock[s.m.id], stF = t.stock[s.f.id];
  const r = M.sit(t);
  const paid = pBefore - EC.player.v;
  const tlGain = (EC.till.bttavern0.v) - tlBefore;
  check('7a sit at midday returns a string with a quote', typeof r === 'string' && r.includes('"'));
  check('7b sit takes the special price from the player into the till', paid === Math.round(s.dr * 10) && tlGain === paid);
  check('7c the special drops each item by one', t.stock[s.m.id] === stM - 1 && t.stock[s.f.id] === stF - 1);

  HOUR = 0.2;
  const pShut = EC.player.v;
  const rShut = M.sit(t);
  check('7d sit at 20:00 (before the opening hour) says the shutters are down and takes no money', /shutters/.test(rShut) && EC.player.v === pShut);

  HOUR = 0.8;
  EC.player.v = 0;
  const rShort = M.sit(t);
  check('7e sit with no coin says short and takes nothing', /short/.test(rShort) && EC.player.v === 0);
}

// ---- 8. save and load ----
{
  fresh(7, 1, 60);
  M.place();
  runDawns(3);
  const t = M.T[0];
  t.stats.visits = 5;
  const before = JSON.parse(JSON.stringify(M.save()));
  const nameB = t.name, keeperB = t.keeper && t.keeper.name, stockB = JSON.stringify(t.stock), openB = t.open;
  const lenB = M.T.length;
  M.reset();
  window.BT_SITES = [];
  let threw = false;
  try { M.load(before); } catch (e) { threw = true; }
  const u = M.T[0] || {};
  check('8a load restores without throwing', !threw);
  check('8b save/load keeps open, name and keeper', u.open === openB && u.name === nameB && (u.keeper ? u.keeper.name : null) === keeperB);
  check('8c save/load keeps stock and stats', JSON.stringify(u.stock) === stockB && u.stats.visits === 5);
  check('8d save/load keeps the number of taverns', M.T.length === lenB);
  let threwEmpty = false, threwNull = false;
  try { M.load({}); } catch (e) { threwEmpty = true; }
  const lenEmpty = M.T.length;
  try { M.load(null); } catch (e) { threwNull = true; }
  check('8e load({}) does not throw and leaves one tavern', !threwEmpty && lenEmpty === 1);
  check('8f load(null) does not throw and leaves one tavern', !threwNull && M.T.length === 1);
}

// ---- 9. nearest: no door under node (no three.js builds the lot) ----
{
  fresh(7, 1, 60);
  M.place();
  const a = AG[0];
  check('9a nearest is null when no tavern is open', M.nearest(a) === null);
  runDawns(1);
  check('9b the Brass Fish is open', M.T[0].open === 1);
  check('9c nearest is null when the open tavern has no door (no THREE, so no lot is built; the door branch is not covered)', M.nearest(a) === null);
}

// ---- 10. source hygiene ----
{
  const src = fs.readFileSync(path.join(__dirname, 'tavern.js'), 'utf8');
  const code = src.replace(/\/\/.*$/gm, '');
  check('10a no Math.random in the module code', !/Math\.random/.test(code));
  check("10b no 'day===' day-number triggers in the module", !/day\s*===/.test(src) && !/dayN\(\)\s*===/.test(src));
}

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
