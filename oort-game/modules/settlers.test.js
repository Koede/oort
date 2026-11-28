// Headless tests for settlers.js. Run: node oort-game/modules/settlers.test.js
const fs = require('fs'); const SET = require('./settlers.js'); const D = require('./settlers.data.js');
let fails = 0; const ok = (c, t) => { if (!c) { fails++; console.log('FAIL', t); } else console.log('ok  ', t); };
const src = fs.readFileSync(__dirname + '/settlers.js', 'utf8') + fs.readFileSync(__dirname + '/settlers.data.js', 'utf8');
ok(!/Math\.random/.test(src.replace(/\/\/.*$/gm, '')), 'no Math.random in code');
ok(!/[—–]/.test(src), 'no em or en dashes');
ok(!/\bday\s*[<>=]|\bdays?\s*:\s*\d|getDate|dayOfYear/.test(src.replace(/\/\/.*$/gm, '').replace(/\bdays? (the|a)\b/g, '')), 'no day-number triggers');
const ids = D.ids; ok(ids.length === 6 && ids[0] === 'oort', '6 origins, Riverfolk first');
// data shape
let bad = 0;
const FAITHS = ['rising', 'still', 'comet', 'lamp', 'rock'];
const PACK = new Set(fs.readdirSync('/mnt/project-files/oort-assets/cc0/props').map(f => f.replace(/\.glb$/, '')));
let items = null; try { const cs = fs.readFileSync(__dirname + '/caravans.js', 'utf8'); items = new Set([...cs.matchAll(/^ ([a-z_]+):\{name:/gm)].map(m => m[1])); ['loaf','ashlar','cut_stone','cypress_plank','smoked_fish','wool','cloth','ironwork','pottery','honey','cheese','ale','herbs','reading'].forEach(x => items.add(x)); } catch (e) {}
const VO = (() => { try { return require('./stories.voices.js'); } catch (e) { return null; } })();
ok(VO && VO.ARCH.length >= 40, 'stories voices loaded for archetype check: ' + (VO && VO.ARCH.length));
for (const id of ids) {
  const c = D.CULTURES[id]; const n = c.names;
  if (n.f.length < 10 || n.m.length < 10 || n.fam.length < 10 || n.n.length < 4) bad++;
  if (!c.garb.length || c.garb.some(g => g.length !== 3 || g.some(h => !/^#[0-9a-f]{6}$/i.test(h)))) bad++;
  if (c.props.some(p => !PACK.has(p))) { bad++; console.log('  missing prop', id, c.props.filter(p => !PACK.has(p))); }
  if (Object.keys(c.faith).sort().join() !== FAITHS.slice().sort().join()) bad++;
  if (D.MONTHS.indexOf(c.fest.month) < 0 || FAITHS.indexOf(c.fest.faith) < 0) bad++;
  if (items) for (const it of [...c.goods, ...c.fest.items, ...c.foods.likes, c.foods.staple]) if (!items.has(it)) { bad++; console.log('  unknown item', id, it); }
  if (VO) for (const a of c.arch) if (!VO.ARCH.some(x => x[0] === a)) { bad++; console.log('  unknown archetype', id, a); }
  if (!c.greet.length || !c.bye.length || !c.customs.length || !c.foods.dishes.length) bad++;
}
ok(!bad, 'every culture complete: names, garb hex, pack props exist, faith ids, festival months, item ids, archetypes exist in stories voices');
ok(new Set(ids.map(i => D.CULTURES[i].fest.month)).size === ids.length, 'six festivals in six different months');
// determinism and independence
SET.reset(); SET.ENV.seed = 4242; SET.ENV.pop = 30;
const run = (seed, n) => { SET.reset(); SET.ENV.seed = seed; const out = []; for (let i = 0; i < n; i++) { SET.ENV.pop = 11 + i; const r = SET.settle({ sid: 'p' + i, via: i % 5 === 0 ? 'caravan' : i % 7 === 0 ? 'village' : 'gate', from: 'x' + (i % 4) }); out.push(r.c + ':' + r.name); } return out; };
const a1 = run(4242, 60), a2 = run(4242, 60), a3 = run(777, 60);
ok(JSON.stringify(a1) === JSON.stringify(a2), 'same seed, same settlers');
ok(a1.join() !== a3.join(), 'another seed gives other settlers');
const shares = {}; for (const x of a1) { const c = x.split(':')[0]; shares[c] = (shares[c] || 0) + 1; }
ok(Object.keys(shares).length >= 5, 'a town of 60 mixes at least five origins: ' + JSON.stringify(shares));
ok(Math.max(...Object.values(shares)) / 60 <= 0.55, 'no origin above about half of the town (cap works)');
// tutorial ramp: below minPop everyone is Riverfolk
SET.reset(); SET.ENV.seed = 1; let early = 0; for (let i = 0; i < 10; i++) { SET.ENV.pop = i + 1; if (SET.settle({ sid: 'e' + i, via: 'ship' }).c !== 'oort') early++; }
ok(early === 0, 'below 11 people every arrival is Riverfolk (opening stays calm)');
// names unique and no dashes, caravan and village origins are stable
SET.reset(); SET.ENV.seed = 9; const names = new Set(); let dup = 0; for (let i = 0; i < 300; i++) { SET.ENV.pop = 20; const r = SET.settle({ sid: 'n' + i, via: 'gate' }); if (names.has(r.name)) dup++; names.add(r.name); }
ok(dup === 0, 'person names are unique across 300 settlers');
ok(SET.cultureOfVillage('Reedfall Ferry') === SET.cultureOfVillage('Reedfall Ferry') && SET.cultureOfVisitor('The Slow Ox', 'caravan') === SET.cultureOfVisitor('The Slow Ox', 'caravan'), 'a village and a caravan company always have the same culture');
const vc = {}; for (let i = 0; i < 200; i++) { const c = SET.cultureOfVillage('v' + i); vc[c] = (vc[c] || 0) + 1; }
ok((vc.reedwater || 0) > (vc.sunward || 0), 'villages lean Reedwater, far Sunward is rare from a village: ' + JSON.stringify(vc));
const sc = {}; for (let i = 0; i < 200; i++) { const c = SET.cultureOfVisitor('s' + i, 'ship'); sc[c] = (sc[c] || 0) + 1; }
ok((sc.saltmarch || 0) > (sc.highvale || 0), 'ships lean Saltmarch, not Highvale');
// legacy people
ok(SET.of('old1').c === 'oort' && SET.of('old1').legacy === 1 && SET.state.people.size === 300, 'a person with no record is Riverfolk and is not stored');
ok(SET.tint('old1').main && SET.prop('old1') && SET.greet('old1') && SET.voiceBias('old1').addr === 'neighbour', 'legacy person still has tint, prop, greeting and address term');
// tint and speech per culture
SET.reset(); SET.ENV.seed = 5; SET.ENV.pop = 30; const r = SET.settle({ sid: 'x', via: 'ship', culture: 'saltmarch' });
ok(r.c === 'saltmarch' && SET.tint('x').c === 'saltmarch' && SET.voiceBias('x').addr === 'mate' && D.CULTURES.saltmarch.props.indexOf(SET.prop('x')) >= 0, 'explicit culture honoured: tint, prop and address term follow it');
const fl = SET.faithLean('x'); ok(fl.rock > fl.rising && Math.abs(Object.keys(fl).length - 5) === 0, 'Saltmarch lean toward the Holding Rock');
ok(FAITHS.includes(SET.faithPick('x')), 'faithPick returns a faith id');
SET.settle({ sid: 'h', via: 'village', culture: 'highvale' }); const ab = SET.aboutOther('x', 'h', 1);
ok(ab && /^[A-Z]/.test(ab) && !/\{/.test(ab) && !/[—–]/.test(ab), 'talk about another culture fills every slot: ' + ab);
ok(SET.aboutOther('x', 'x', 1) === null, 'no cross talk with your own');
// mixed districts
SET.reset(); SET.ENV.seed = 11; SET.ENV.pop = 40;
for (let i = 0; i < 12; i++) { const p = SET.settle({ sid: 'k' + i, culture: 'saltmarch' }); SET.setHome(p.sid, 10 + i, 10); }
const mono = SET.district(10, 10); ok(mono.mix === 0 && mono.label === 'One people', 'a lane of one origin reads One people');
const newSalt = SET.settle({ sid: 'kn', culture: 'saltmarch' }), newHigh = SET.settle({ sid: 'hn', culture: 'highvale' });
ok(SET.homeScore('kn', 20, 10) < SET.homeScore('hn', 20, 10), 'a monoculture lane repels more of itself and welcomes others');
ok(SET.pickLot('hn', [{ x: 20, z: 10 }, { x: 400, z: 400 }]).x === 400 || SET.homeScore('hn', 20, 10) <= SET.homeScore('hn', 400, 400), 'pickLot uses the score');
for (let i = 0; i < 12; i++) { const p = SET.settle({ sid: 'm' + i, culture: ids[i % 6] }); SET.setHome(p.sid, 200 + (i % 6), 200); }
const mx = SET.district(200, 200); ok(mx.mix >= 0.55 && mx.label === 'Mixed quarter', 'six origins on a lane read Mixed quarter, mix ' + mx.mix);
ok(SET.mood('m1').level <= 4 && SET.mood('m1').level >= -4 && SET.mood('m1').why.length >= 1, 'mood is capped and explained');
// festivals
SET.reset(); SET.ENV.seed = 3; SET.ENV.pop = 30; const log = [], emitted = [], cs = []; SET.ENV.log = t => log.push(t); SET.ENV.emit = (t, d) => emitted.push(t); SET.ENV.cause = c => cs.push(c);
for (let i = 0; i < 4; i++) SET.settle({ sid: 's' + i, culture: 'saltmarch' }); SET.settle({ sid: 'r1', culture: 'oort' });
let o = SET.dawn({ month: 'Highsun', fair: true, pop: 30 }); ok(!o.length && !SET.activeFestival(), 'no festival in another month');
o = SET.dawn({ month: 'Sunspill', fair: false, pop: 30 }); ok(!SET.activeFestival(), 'no festival on a foul day');
o = SET.dawn({ month: 'Sunspill', fair: true, pop: 30 }); ok(SET.activeFestival() && SET.activeFestival().culture === 'saltmarch' && o[0].kind === 'start', 'Netmending Night opens on the first fair dawn of Sunspill');
ok(SET.festivalDemand('smoked_fish') === 1.25 && SET.festivalDemand('wool') === 1, 'festival lifts demand for its goods only');
ok(emitted.includes('settlers.festival') && emitted.includes('audio.cue') && log.length && cs.some(c => c.kind === 'festival'), 'emits event, instrumental cue, log line and cause line');
o = SET.dawn({ month: 'Sunspill', fair: true, pop: 30 }); ok(!o.length, 'does not start twice in a month');
o = SET.dawn({ month: 'Highsun', fair: true, pop: 30 }); ok(o.some(x => x.kind === 'end') && !SET.activeFestival(), 'closes when the month turns');
SET.reset(); SET.ENV.seed = 3; SET.settle({ sid: 'only', culture: 'sunward' }); SET.dawn({ month: 'Dimwater', fair: true, pop: 30 }); ok(!SET.activeFestival(), 'a festival needs at least three of that origin in town');
SET.reset(); SET.ENV.seed = 3; for (let i = 0; i < 3; i++) SET.settle({ sid: 'u' + i, culture: 'sunward' }); SET.dawn({ month: 'Dimwater', fair: true, pop: 8 }); ok(!SET.activeFestival(), 'and not before the town has 11 people');
// save, load, migrate
SET.reset(); SET.ENV.seed = 21; for (let i = 0; i < 40; i++) { SET.ENV.pop = 20 + i; const p = SET.settle({ sid: 'z' + i, via: 'gate' }); SET.setHome(p.sid, i * 7, i * 3); } SET.dawn({ month: 'Sunspill', fair: true, pop: 50 });
const sv = JSON.parse(JSON.stringify(SET.save())); const before = JSON.stringify(SET.save()); SET.reset(); SET.load(sv); ok(JSON.stringify(SET.save()) === before, 'save then load round trips exactly (40 people, homes, festival state)');
SET.reset(); SET.load(null); SET.load('junk'); SET.load({ people: 'x' }); SET.load({ people: [[1, 'nope', 'gate', null, 'A']] }); ok(SET.state.people.size === 0, 'junk and unknown cultures load as an empty valid state');
ok(SET.migrate(undefined).v === 1 && SET.migrate({ people: [] }).v === 1 && SET.migrate({ v: 1, people: [] }).people.length === 0, 'migrate accepts nothing, old and current data');
SET.load(SET.migrate({ people: [['a', 'sunward', 'caravan', 'The Slow Ox', 'Safra of Saffron Row', 'f', 2, 1, 0, null]] })); ok(SET.of('a').c === 'sunward' && SET.of('b').legacy === 1, 'a migrated record keeps its culture; anyone else stays Riverfolk');
// rows
ok(SET.rows().length >= 2 && SET.rows().every(r => r.length === 3 && !/[—–]/.test(r.join(' '))), 'ledger rows are [label,value,detail] triples');
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
