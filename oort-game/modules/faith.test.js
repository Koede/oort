// node modules/faith.test.js
const F=require('./faith.js');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};
const cls=['common','common','common','scholar','seer','warden','trader','noble'],jobs=['farmer','fisher','miner','weaver','clerk','baker','mason','watcher','laborer'];
const people=(k)=>Array.from({length:k},(_,i)=>({id:'p'+i,name:'P'+i,cls:cls[i%8],job:jobs[i%9]}));
function setup(seed,k){F.reset();F.ENV.seed=()=>seed;F.ENV.people=()=>people(k||200);let d=0;F.ENV.day=()=>d;F.ENV.take=x=>x;F.ENV.log=null;F.reset();return{adv:(sg)=>{d++;F.dawn(sg)},d:()=>d}}
// seeded: same seed same census, different seed differs
let t=setup(111);F.census();const a=JSON.stringify(F.IDS.map(f=>F.S.F[f].adh));t=setup(111);F.census();ok(a===JSON.stringify(F.IDS.map(f=>F.S.F[f].adh)),'same seed same adherents');
t=setup(999);F.census();ok(a!==JSON.stringify(F.IDS.map(f=>F.S.F[f].adh)),'different seed differs');
ok(F.IDS.every(f=>F.S.F[f].adh>5),'every faith has followers');
t=setup(111);F.census();ok(F.S.none>10&&F.S.none<80,'some keep no creed');
// faithOf pure
ok(F.faithOf(people(5)[3])===F.faithOf(people(5)[3]),'faithOf stable');
// no Math.random in source
const src=require('fs').readFileSync(__dirname+'/faith.js','utf8');ok(!/Math\.random/.test(src),'no Math.random');
// mods capped
F.IDS.forEach(f=>{F.S.F[f].ferv=100;F.S.F[f].share=.5});let m=F.mod();ok(Math.abs(m.mood)<=6,'mood cap');for(const k of['harvestMul','growthMul','workMul','omenMul','nightWorkMul','oreMul'])ok(Math.abs(m[k]-1)<=.12+1e-9,k+' capped');ok(m.griefMul>=.7,'grief floor');
// rites by signals, cooldown
t=setup(5);F.dawn({});let held=0;F.on=0;let evs=[];F.ENV.emit=(n,p)=>{if(n==='faith.rite')evs.push(p.faith)};
t.adv({loaf:true});t.adv({loaf:true});ok(evs.filter(x=>x==='rising').length<=1,'rising cooldown');
for(let i=0;i<6;i++)t.adv({loaf:true});ok(evs.includes('rising'),'rising rite held on loaf days');
evs=[];t=setup(5);F.ENV.emit=(n,p)=>{if(n==='faith.rite')evs.push(p.faith)};t.adv({rained:true});t.adv({comet:true});t.adv({death:true});t.adv({caveRead:2});ok(['still','comet','lamp','rock'].every(f=>evs.includes(f)),'each rite fires on its own signal: '+evs);
evs=[];t=setup(5);F.ENV.emit=(n,p)=>{if(n==='faith.rite')evs.push(p.faith)};t.adv({});t.adv({});ok(evs.length===0,'no rites without signals (no day-number trigger)');
// stance, tension, dispute, answer
t=setup(21);F.ENV.emit=()=>{};F.setStance('rising',1);ok(F.S.tension['rising|rock']>0,'favouring raises rival tension');F.setStance('rising',0);
F.setStance('rising',1);F.setStance('comet',1);let disp=0;F.ENV.emit=(n)=>{if(n==='faith.dispute')disp++};for(let i=0;i<120&&!F.S.hearings.length;i++)t.adv({});ok(F.S.hearings.length>0&&disp>0,'a dispute arises from tension');
const h=F.S.hearings[0];const before=F.S.tension[h.k];const r=F.answer(h.id,'mediate');ok(r.ok&&F.S.tension[h.k]<before,'mediate cools it');ok(F.S.hearings.length===0||F.S.hearings[0].id!==h.id,'hearing removed');
F.ENV.take=()=>0;F.S.hearings.push({id:'Dx',k:h.k,a:h.a,b:h.b,day:1,text:'x'});ok(F.answer('Dx','mediate').ok===false,'mediate refused politely when Chest short');F.ENV.take=x=>x;ok(F.answer('Dx','wait').ok,'wait always allowed');
ok(F.answer('nope','wait').ok===false,'unknown hearing');
// patronage lapse when Chest empty
t=setup(3);F.ENV.take=()=>0;F.setStance('still',1);t.adv({});ok(F.S.stance.still===0,'patronage lapses, never negative');F.ENV.take=x=>x;
// petitions
t=setup(7);for(let i=0;i<3;i++)t.adv({});const P=F.makePetitions(3);ok(P.length>0&&P.length<=3,'petitions made');ok(new Set(P.map(p=>p.kind+p.faith)).size===P.length,'petitions distinct');
const P2=JSON.stringify(P);t=setup(7);for(let i=0;i<3;i++)t.adv({});ok(JSON.stringify(F.makePetitions(3))===P2,'petitions seeded');
const p0=F.S.pet[0];ok(F.petition(p0.id,'later').kept,'put it off keeps petition');ok(F.S.pet.some(p=>p.id===p0.id),'still there');
F.ENV.take=()=>0;const sh=F.S.pet.find(p=>p.kind==='festival'||p.kind==='shrine');if(sh){const r2=F.petition(sh.id,'grant');ok(r2.kept,'grant falls back when Chest short')}F.ENV.take=x=>x;
const sh2=F.S.pet.find(p=>p.kind==='shrine');if(sh2){F.petition(sh2.id,'grant');ok(F.S.shrines[sh2.faith]===1&&F.S.pending.some(q=>q.k==='shrine'),'shrine granted and queued for core')}
// mood delta pushed, not piled
t=setup(4);let md=[];F.ENV.mood=d=>md.push(d);F.ENV.emit=()=>{};for(let i=0;i<30;i++)t.adv({});const sum=md.reduce((a,b)=>a+b,0);ok(Math.abs(sum-F.S.moodNow)<.15,'deltas sum to standing level');ok(Math.abs(F.S.moodNow)<=6,'standing level capped');
// conversions seeded
t=setup(8);F.ENV.emit=()=>{};for(let i=0;i<40;i++)t.adv({});const c1=JSON.stringify(F.S.conv);t=setup(8);for(let i=0;i<40;i++)t.adv({});ok(c1===JSON.stringify(F.S.conv),'conversions deterministic');ok(Object.keys(F.S.conv).length<=F.cfg.maxConv,'conversion map capped');
// events
t=setup(2);const lf=F.S.F.lamp.ferv;F.onEvent('setbacks.death',{});ok(F.S.F.lamp.ferv>lf,'a death strengthens the Lamp Road');
// save round trip and migration
t=setup(31);for(let i=0;i<25;i++)t.adv({loaf:i%3===0,rained:i%5===0});F.setStance('lamp',1);F.makePetitions(2);const sv=F.save();const j=JSON.stringify(sv);F.load(JSON.parse(j));ok(JSON.stringify(F.save())===j,'save round trip identical');
F.load(undefined);ok(F.IDS.every(f=>F.S.stance[f]===0),'missing section loads clean');F.load({});ok(true,'empty object loads');
F.load({v:1,F:{rising:{ferv:999},bogus:{}},stance:{rising:7},conv:{a:'nonsense',b:'rock'},hearings:[{id:'x',a:'zz',b:'rock'}],pet:[null,{faith:'rock',kind:'festival',id:'P'}]});
ok(F.S.F.rising.ferv===100&&F.S.stance.rising===1&&!F.S.conv.a&&F.S.conv.b==='rock'&&F.S.hearings.length===0&&F.S.pet.length===1,'hostile save is clamped and filtered');
ok(JSON.stringify(F.save()).length<8000,'save stays small');
// card model and lines
t=setup(6);t.adv({});const cm=F.cardModel();ok(cm.faiths.length===5&&cm.faiths.filter(x=>x.foundational).length===1,'five faiths, one foundational');ok(typeof F.ledgerLine()==='string'&&F.ledgerLine().includes('Faiths:'),'ledger line');
ok(F.greet(people(1)[0])===F.greet(people(1)[0]),'greeting deterministic');
ok(F.IDS.every(f=>F.DEFS[f].cue&&!/song|lyric|sing/i.test(F.DEFS[f].rite)),'instrumental cues only');
// dawn idempotent per day
t=setup(9);F.dawn({});const s1=JSON.stringify(F.save());F.dawn({});ok(JSON.stringify(F.save())===s1,'dawn runs once per day');
console.log(bad?bad+' FAILED of '+n:'all '+n+' checks pass');process.exit(bad?1:0);
