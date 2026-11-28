// Headless tests for scenarios.js. Run: node oort-game/modules/scenarios.test.js
const SC = require('./scenarios.js'); const fs = require('fs');
let fails = 0; const ok = (c, t) => { if (!c) { fails++; console.log('FAIL', t); } else console.log('ok  ', t); };
const src = fs.readFileSync(__dirname + '/scenarios.js', 'utf8');
ok(!/Math\.random/.test(src), 'no Math.random');
ok(!/[—–]/.test(src), 'no em or en dashes in text');
ok(!/\bday\s*[:=<>]|\bdays?:\s*\d|\bday\.(gte|lt|gt|lte|eq)\b/.test(src.replace(/yearDay|dayFrac|dayF/g, '')), 'no day-number triggers in source');
const ids = SC.ids();
ok(ids.length === 4 && ids[0] === 'greenledge', '4 scenarios, Greenledge first: ' + ids.join(','));
ok(SC.list().filter(c => c.default).length === 1 && SC.list().find(c => c.default).id === 'greenledge', 'exactly one default, Greenledge');
// data rules
const COND = new Set(['pop', 'built', 'stock', 'jobs', 'season', 'flow', 'flag', 'event', 'after']);
const ACTS = new Set(['log', 'say', 'spawn', 'stock', 'purse', 'quest', 'event', 'kind', 'lot']);
let badc = 0, bada = 0, badk = 0, bads = 0, badq = 0, badm = 0, dupe = 0; const seenH = new Set(); const qids = new Set(); const hookQuests = [];
for (const id of ids) {
  const s = SC.data[id];
  if (!(s.yearDay.month >= 0 && s.yearDay.month < 12)) badm++;
  for (const h of s.hooks) {
    if (seenH.has(h.id)) dupe++; seenH.add(h.id);
    for (const k of Object.keys(h.when)) if (!COND.has(k)) badc++;
    for (const a of h.act) for (const k of Object.keys(a)) { if (!ACTS.has(k)) bada++; if (k === 'quest') hookQuests.push(a.quest); }
    if (h.when.season) for (const m of h.when.season) if (SC.MONTHS.indexOf(m) < 0) badm++;
    if (h.when.after && !s.hooks.some(x => x.id === h.when.after)) badc++;
    if (!h.once) badc++;
  }
  for (const q of s.quests || []) { qids.add(q.id); if (!q.title || !q.hint || !q.done) badq++; }
  for (const k of Object.keys(s.stock)) if (SC.STOCK_KEYS.indexOf(k) < 0) bads++;
  for (const j of Object.keys(s.people.jobs)) if (j !== 'builder' && SC.JOBS.indexOf(j) < 0) bads++;
  for (const c of s.people.civic) if (SC.CLASSES.indexOf(c.cls) < 0) bads++;
  for (const b of s.buildings) { if (SC.KINDS.indexOf(b.kind) < 0) bads++; const a = b.site.anchor || b.site.near; if (!SC.ANCHORS[a] && SC.DYNAMIC.indexOf(a) < 0) bads++; }
  const pa = s.player.at; if (!SC.ANCHORS[pa] && SC.DYNAMIC.indexOf(pa) < 0) bads++;
  // text rules
  const txt = JSON.stringify(s); if (/[—–]/.test(txt)) bads++;
}
ok(!badc, 'hook conditions use only known keys, every after: exists, every hook is once');
ok(!bada, 'hook actions use only known keys');
ok(!bads, 'stock, jobs, classes, kinds, anchors and player starts all known');
ok(!badm, 'months and seasons are valid names');
ok(!dupe, 'hook ids unique across scenarios');
ok(!badq && hookQuests.every(q => qids.has(q)), 'every quest a hook offers is defined, with title, hint and done condition');
// determinism and variety
const strip = p => JSON.stringify(p);
for (const id of ids) ok(strip(SC.resolve(id, 777)) === strip(SC.resolve(id, 777)), id + ': same seed, same start');
for (const id of ids) {
  const set = new Set(); for (let s = 1; s <= 60; s++) set.add(strip(SC.resolve(id, s * 7919)));
  ok(set.size > 40, id + ': 60 seeds give ' + set.size + ' different starts');
}
// ranges respected
for (const id of ids) {
  const s = SC.data[id]; let out = 0;
  for (let k = 1; k <= 200; k++) {
    const p = SC.resolve(id, k * 104729);
    for (const key of Object.keys(s.stock)) { const v = s.stock[key]; const lo = Array.isArray(v) ? v[0] : v, hi = Array.isArray(v) ? v[1] : v; if (p.stock[key] < lo || p.stock[key] > hi) out++; }
    for (const j of Object.keys(s.people.jobs)) { const v = s.people.jobs[j]; const n = p.jobs[j] || 0; if (n < v[0] || n > v[1]) out++; }
    const dom = p.yearDay - s.yearDay.month * 30; if (dom < s.yearDay.off[0] || dom > s.yearDay.off[1]) out++;
    if (SC.MONTHS[Math.floor(p.yearDay / 30)] !== p.month) out++;
    if (p.dayF < s.dayFrac[0] || p.dayF > s.dayFrac[1]) out++;
    if (!(p.jobs.builder >= 1)) out++;
  }
  ok(out === 0, id + ': 200 seeds stay inside every declared range, at least one builder');
}
// scenarios differ where it matters
const r = id => SC.resolve(id, 4242);
ok(r('harbour').stock.bread < 20 && r('harbour').stock.fish > 50, 'harbour: little bread, lots of fish');
ok(r('ruins').stock.ashlar > 1400 && r('ruins').stock.beam < 100, 'ruins: stone rich, timber poor');
ok(r('millford').stock.bread > 80 && r('millford').stock.ashlar < 250, 'mill ford: bread rich, stone poor');
ok(r('greenledge').month === 'Greenledge', 'greenledge opens in Greenledge');
ok(r('ruins').buildings.some(b => b.kind === 'ruin' && b.variant), 'ruins: a ruin with a seeded variant');
const vs = new Set(); for (let s = 1; s < 80; s++) { const b = SC.resolve('ruins', s * 31).buildings.find(b => b.kind === 'ruin'); vs.add(b.variant) }
ok(vs.size >= 3, 'ruin variant varies by seed: ' + [...vs].join(','));
// hooks
const plan = SC.resolve('harbour', 99), hk = SC.hooks(plan);
let a1 = hk.check({ pop: 8, built: 2, stock: { bread: 5 }, season: 'Sunspill', flags: {}, events: [] });
ok(a1.some(a => a.quest === 'hb_bread_run') && a1.every(a => a.hook === 'hb.hungry_gap'), 'hungry gap fires on low bread in summer');
ok(hk.check({ pop: 8, built: 2, stock: { bread: 5 }, season: 'Sunspill', flags: {}, events: [] }).length === 0, 'a hook fires once');
ok(SC.hooks(plan).check({ pop: 8, built: 2, stock: { bread: 5 }, season: 'Ashtide', flags: {}, events: [] }).length === 0, 'hungry gap quiet out of season');
ok(SC.hooks(plan).check({ pop: 30, built: 30, stock: { bread: 5 }, season: 'Sunspill', flags: {}, events: [] }).every(a => a.hook !== 'hb.red_lantern'), 'flag conditions wait for the flag');
ok(SC.hooks(plan).check({ pop: 30, built: 30, stock: { bread: 50 }, season: 'Sunspill', flags: { 'quay.done': 1 }, events: [] }).some(a => a.hook === 'hb.red_lantern'), 'red lantern after quay done and pop 14');
// chance hooks decided by seed, not by the clock
let yes = 0; for (let s = 1; s <= 200; s++) { const p = SC.resolve('harbour', s * 13), h = SC.hooks(p, { 'hb.hungry_gap': 1 }); if (h.check({ pop: 9, built: 5, stock: { bread: 2 }, season: 'Highsun', flags: {}, events: [] }).some(a => a.hook === 'hb.barge')) yes++; }
ok(yes > 80 && yes < 160, 'barge (chance .6) fires for ' + yes + ' of 200 seeds');
{ const p = SC.resolve('harbour', 5), s1 = { pop: 9, built: 5, stock: { bread: 2 }, season: 'Highsun', flags: {}, events: [] };
  const A = SC.hooks(p, { 'hb.hungry_gap': 1 }).check(s1).length, B = SC.hooks(p, { 'hb.hungry_gap': 1 }).check(s1).length; ok(A === B, 'chance hook is the same every time for one seed'); }
// event condition
{ const p = SC.resolve('greenledge', 3), h = SC.hooks(p); ok(h.check({ pop: 6, built: 3, stock: {}, events: [] }).length === 0 && h.check({ pop: 6, built: 3, stock: {}, events: ['opening.done'] }).length === 1, 'event hook needs the event'); }
// save, load, migrate
{ const p = SC.resolve('ruins', 31337), h = SC.hooks(p); h.check({ pop: 12, built: 3, stock: { log: 2 }, season: 'Ashtide', flags: {}, events: [] });
  const sv = JSON.parse(JSON.stringify(SC.save(p, h))), ld = SC.load(sv);
  ok(JSON.stringify(ld.plan) === JSON.stringify(p) && ld.fired['ru.cold_snap'] === 1, 'save then load round trip keeps plan and fired hooks');
  ok(SC.hooks(ld.plan, ld.fired).check({ pop: 12, built: 3, stock: { log: 2 }, season: 'Ashtide', flags: {}, events: [] }).length === 0, 'a fired hook stays fired after load');
  const m = SC.load(null); ok(m.plan.id === 'greenledge' && m.migrated && Object.values(m.fired).every(v => v === 'legacy'), 'old save with no section becomes Greenledge, hooks marked legacy');
  const g = SC.load({ plan: { id: 'nope' } }); ok(g.plan.id === 'greenledge', 'junk section falls back to Greenledge');
  const j = SC.load('x'); ok(j.plan.id === 'greenledge', 'non-object section falls back');
  ok(m.plan.yearDay === 135, 'migrated save keeps the old year day 135');
  const mm = SC.migrate({}, 1234); ok(mm.plan.seed === 1234, 'migrate keeps the world seed'); }
// variant tours
{ const K = ['harbour','ruins','millford']; let tb = 0;
  for (const id of K) { const tr = SC.data[id].tour; if (!tr || tr.stops.length !== 3 || !tr.firstQuest || !tr.close) tb++;
    for (const st of tr.stops) if (!SC.ANCHORS[st.place] && SC.DYNAMIC.indexOf(st.place) < 0) tb++;
    if (!(SC.data[id].quests || []).some(q => q.id === tr.firstQuest)) tb++;
    for (const st of tr.stops) if (/[\u2014\u2013]/.test(st.line)) tb++; }
  ok(!tb, 'variant tours: 3 stops each, places known, first quest defined, no dashes');
  ok(SC.resolve('harbour', 3).tour.stops.length === 3 && SC.resolve('greenledge', 3).tour.full === true, 'resolved plan carries the tour');
  ok(SC.data.greenledge.tour.full === true, 'greenledge keeps the full opening tour'); }
ok(SC.get('zzz').id === 'greenledge', 'unknown id falls back to the default without throwing');
console.log(fails ? fails + ' FAILED' : 'all pass'); process.exit(fails ? 1 : 0);
