const STEW=require('./steward.js'),D=require('./steward.data.js');let n=0;const ok=(c,m)=>{if(!c){console.log('FAIL',m);process.exit(1)}n++};
// data
const ids=D.tips.map(t=>t.id);ok(new Set(ids).size===ids.length,'unique ids');
const txt=JSON.stringify(D);ok(!/[–—]/.test(txt),'no dashes');ok(!/\bday\s*\d|\bdays?\s+\d/i.test(txt),'no day numbers');
for(const t of D.tips){ok(t.text.length>=1&&t.text.every(s=>s.length<=240&&s.length>10),t.id+' line length');ok(t.pri>=1&&t.pri<=5,t.id+' pri');ok(t.when.length>0,t.id+' has a state trigger');
 for(const c of t.when.concat(t.done))ok(['>=','<=','>','<','==','!='].includes(c[1]),t.id+' op')}
ok(D.tips.length>=28,'at least 28 tips');
// helpers
const quietSnap={houses:0,beds:5,people:3};const run=(s,sn,t)=>{let a=[];for(let x=0;x<t;x+=.5)a=a.concat(s.tick(.5,sn));return a};
const shown=a=>a.filter(x=>x.k==='say'||x.k==='note');
// blocked during opening and dialogue: quiet clock does not run
let s=STEW.create({seed:()=>7});let a=run(s,{openingActive:1,houses:3},400);ok(shown(a).length===0,'silent during the opening');
a=run(s,{houses:3},100);ok(shown(a).length===0,'first delay after opening ends (quiet start)');
a=run(s,{houses:3},80);ok(shown(a).length===1&&shown(a)[0].id==='T-HOUSE-1','first house tip once free');
ok(a.some(x=>x.k==='journal'&&x.id==='T-HOUSE-1'),'logged to journal');
// parchment vs near
ok(shown(a)[0].k==='note','note when the Steward is not near');
const s2=STEW.create({seed:()=>7});a=run(s2,{houses:1,stewardNear:1},200);ok(shown(a)[0].k==='say','speaks when near');
// each tip once, with a gap
a=run(s,{houses:3},40);ok(shown(a).length===0,'gap holds a second tip back');
a=run(s,{houses:3},400);ok(shown(a).filter(x=>x.id==='T-HOUSE-1').length===0,'never repeats');
// priority and state triggers
s=STEW.create({seed:1});a=run(s,{houses:1,bread:'red',short:'stone',amber:1,beds:2,people:6},200);ok(shown(a).length===1,'one at a time');
ok(['T-HOUSE-1','T-BEDS-1','T-BREAD-1','T-NEED-1'].includes(shown(a)[0].id),'highest priority first');
ok(!shown(a).some(x=>x.id==='T-STONE-1'),'lower priority waits');
// hide after showFor
ok(a.some(x=>x.k==='hide'),'tip hides itself');
// events
s=STEW.create({seed:3});run(s,{},200);s.on('raidWarning');a=run(s,{},30);ok(shown(a).some(x=>x.id==='T-RAID-1'),'raid warning event teaches');
s.on('death');a=run(s,{},300);ok(shown(a).some(x=>x.id==='T-DEATH-1'),'death event teaches the memorial');
// retire silently
s=STEW.create({seed:3});s.on('ledger');run(s,{amber:1},300);ok(s.S.seen['T-NEED-1']===-1,'already used ledger: need tip retired silently');
ok(!JSON.stringify(s.book()).includes('T-NEED-1'),'silent retire not in book');
// torrent / ride / scene block
s=STEW.create({seed:3});a=run(s,{houses:2,torrent:1},400);ok(shown(a).length===0,'silent in a torrent');a=run(s,{houses:2,ride:1},400);ok(shown(a).length===0,'silent while riding');
// levels
s=STEW.create({seed:3});s.setLevel('off');a=run(s,{houses:2},500);ok(shown(a).length===0,'Off is silent');
s.setLevel('light');s.on('festival');a=run(s,{festival:0},500);ok(!shown(a).some(x=>x.id==='T-FEAST-1'),'Light skips low priority');
s.setLevel('full');a=run(s,{},500);ok(shown(a).some(x=>x.id==='T-FEAST-1'),'Full shows it');
// determinism and seeded phrasing
const phr=seed=>{const q=STEW.create({seed:()=>seed});return q.ask&&(()=>{q.tick(0,{});const r=run(q,{houses:1},200);return shown(r)[0].text})()};
ok(phr(5)===phr(5),'same seed same wording');const set=new Set();for(let i=0;i<40;i++)set.add(phr(i));ok(set.size>=2,'wording varies across seeds');
// key replacement
s=STEW.create({seed:3,keys:{key_ledger:'K'}});a=run(s,{amber:1},200);ok(shown(a)[0].text.includes('K')&&!/\{key_/.test(shown(a)[0].text),'keys replaced');
// ask
s=STEW.create({seed:3});a=s.ask({});ok(a.length===1&&a[0].why==='ask','ask with nothing says so');run(s,{houses:2},200);a=s.ask({});ok(a.length===1&&a[0].id==='T-HOUSE-1','ask repeats last tips');
// save and load, junk safe
s=STEW.create({seed:3});run(s,{houses:2},200);const st=JSON.parse(JSON.stringify(s.state()));const t=STEW.create({seed:3});t.load(st);ok(t.S.seen['T-HOUSE-1'],'load restores seen');
a=run(t,{houses:2},300);ok(!shown(a).some(x=>x.id==='T-HOUSE-1'),'seen survives reload');
t.load({seen:{bogus:1,'T-HOUSE-1':'x'},ev:{'__proto__':1,a:-4},level:'zz'});ok(!('bogus' in t.S.seen)&&t.S.level==='full','junk load safe');t.load(null);t.load(5);
// book groups by topic, reset
s=STEW.create({seed:3});run(s,{houses:2},200);ok(s.book().Houses&&s.book().Houses.length===1,'book by topic');s.reset();ok(Object.keys(s.S.seen).length===0,'reset hints');
console.log(n,'checks pass');
