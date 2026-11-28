// Headless tests for backgrounds.js. Run: node oort-game/modules/backgrounds.test.js
const B=require('./backgrounds.js'),fs=require('fs');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const src=fs.readFileSync(__dirname+'/backgrounds.js','utf8');
ok(!/Math\.random/.test(src),'no Math.random');
ok(!/[\u2013\u2014]/.test(src),'no dashes in the module at all');
const texts=[];for(const b of B.DATA){texts.push(b.name,b.blurb,b.note);for(const c of Object.keys(b.lines))texts.push(...b.lines[c])}
ok(texts.every(t=>!/[\u2013\u2014]/.test(t)),'no dashes in any player-facing text');
ok(texts.every(t=>t.length<200),'every line and note under 200 characters');
// the list and ids
const L=B.list();ok(L.length>=5&&L.length<=8,'a handful of backgrounds ('+L.length+')');
ok(new Set(L.map(x=>x.id)).size===L.length,'ids are unique');
ok(B.valid('plain')&&B.DEFAULT==='plain','plain settler is the default');
ok(L.every(x=>x.name&&x.blurb&&x.note&&!('lines' in x)&&!('edge' in x)),'the card list has name, blurb, note and nothing else');
// never a gate: no background may carry a key that locks or requires anything
const GATE=/^(locked|requires|require|unlock|unlocks|gate|only|blocks|needs|exclusive|forbid)$/i;
ok(B.DATA.every(b=>Object.keys(b).every(k=>!GATE.test(k))&&Object.keys(b.edge).every(k=>!GATE.test(k))),'no background gates anything');
ok(B.DATA.every(b=>Object.keys(b.edge).every(k=>['purse','buildSpeed','carrySpeed','haggle','forecast'].includes(k))),'edges only use the known keys');
// edges are small and capped
for(const b of B.DATA){const e=B.edges(b.id);
 ok((e.purse||0)<=B.CAP.purse&&(e.purse||0)>=0,b.id+' purse within cap ('+(e.purse||0)+')');
 for(const k of['buildSpeed','carrySpeed','haggle','forecast'])ok(Math.abs(e[k]||0)<=B.CAP.mult+1e-9,b.id+' '+k+' within 5 percent');}
ok(Object.keys(B.edges('plain')).length===0,'plain settler has no edge');
ok(B.edges('quarrier').buildSpeed===.03,'quarry child builds 3 percent quicker');
ok(B.edges('ferry').purse===20,'ferry hand starts with 20 dr more');
// cap holds even if the data were pushed too far
const b0=B.DATA.find(b=>b.id==='drover'),orig=b0.edge.carrySpeed;b0.edge.carrySpeed=.5;ok(B.edges('drover').carrySpeed===B.CAP.mult,'a wild edge is clamped at the cap');b0.edge.carrySpeed=orig;
// pick: unknown ids never refuse, they fall back
ok(B.pick('seer')==='seer'&&B.current()==='seer','pick a background');
ok(B.pick('nonsense')==='plain'&&B.pick(undefined)==='plain'&&B.pick(null)==='plain'&&B.pick('__proto__')==='plain','unknown ids fall back to plain');
// lines: seeded, deterministic, per person, skipped when missing
let sd=11;B.install({seed:()=>sd});B.pick('quarrier');
ok(B.line('recognise','p1')===B.line('recognise','p1'),'same person, same line');
const seen=new Set();for(let i=0;i<60;i++)seen.add(B.line('recognise','person'+i));ok(seen.size>=2,'different people hear different lines ('+seen.size+' distinct)');
ok(B.line('nosuchcontext','p1')===null,'a missing context gives null, not a crash');
B.pick('plain');ok(B.line('haggle','x')!==null,'plain has haggle lines');
B.pick('drover');sd=12;const a1=B.line('build','z');sd=13;const a2=B.line('build','z');ok(typeof a1==='string'&&typeof a2==='string','lines work for other seeds');
for(const b of B.DATA){B.pick(b.id);for(const c of['recognise','haggle','build']){const l=B.line(c,'k');ok(typeof l==='string'&&l.length>0,b.id+' has a '+c+' line')}}
ok(B.count('recognise')>=8,'enough recognise lines overall ('+B.count('recognise')+')');
// a funny line exists, and it is character-driven (drover, clerk and quarrier each have some dry lines)
ok(B.DATA.find(b=>b.id==='drover').lines.haggle[0].indexOf('mule')>=0,'drover has a dry mule line');
// save, load, migrate
B.pick('seer');const d=JSON.parse(JSON.stringify(B.save()));B.reset();B.load(d);ok(B.current()==='seer'&&d.v===B.VER,'round trip keeps the background');
B.load(null);ok(B.current()==='plain','no section (old game) loads as plain');
B.load(undefined);ok(B.current()==='plain','undefined loads as plain');
B.pick('clerk');B.load({v:1,id:'bogus'});ok(B.current()==='plain','junk id loads as plain');
B.pick('clerk');B.load('ferry',0);ok(B.current()==='ferry','migrate v0 bare string');
B.load({id:'drover'},0);ok(B.current()==='drover','migrate v0 object');
B.load(42);ok(B.current()==='plain','odd input loads as plain');
// installing without a context still works (node and the QA sweep)
B.install(null);B.pick('quarrier');ok(B.line('build','p')!==null,'works with no context installed');
console.log(fails?fails+' FAILED':'all pass');process.exit(fails?1:0);
