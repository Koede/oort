// Headless tests for crowdevents.js. Run: node oort-game/modules/crowdevents.test.js
const CE=require('./crowdevents.js');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
// deterministic LCG for test layouts (the module itself never uses Math.random)
let s=12345;const rnd=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff;
function world(n,seed,opts){opts=opts||{};const P=[];
 for(let k=0;k<n;k++){P.push({x:(rnd()-.5)*opts.span||0,z:(rnd()-.5)*(opts.span||0)-(opts.zOff||0),y:0,rtid:k+1,cls:'farmer',path:[],sit:0,face:0})}
 const ctx={seed:()=>seed,people:()=>P,player:()=>opts.pl||{x:0,z:0},homeOf:a=>({x:a.x+1,z:a.z+1}),
  route:(a,x,z)=>[{x,z}],highGround:()=>[70,-12]};
 CE.reset();CE.install(ctx);return{P,ctx}}
const snap=P=>JSON.stringify(P.map(a=>[+a.x.toFixed(3),+a.z.toFixed(3),a.face]));
// ---- festival gather ----
{const {P}=world(120,7,{span:200,zOff:0,pl:{x:0,z:-40}});
 // put a known group near the plaza so the test is meaningful
 for(let k=0;k<40;k++){P[k].x=(k%8)*3-10;P[k].z=-40+Math.floor(k/8)*3}
 const n=CE.event('festival.start',{id:'F01'});
 const gathered=P.filter(a=>CE.kindOf(a)==='gather');
 ok(n>0&&gathered.length===n,'festival gathers some civilians near the plaza ('+n+')');
 ok(gathered.every(a=>{const r=CE.S.act.get(a);return Math.hypot(r.x-0,r.z+40)>=3-1e-6&&Math.hypot(r.x,r.z+40)<=13+1e-6}),'gather spots sit in the 3 to 13 m ring');
  ok(P.every(a=>CE.kindOf(a)!=='gather'||Math.hypot(a.x,a.z+40)<=110),'only people within 110 m of the plaza gather');
 const before=snap(P);const a=gathered[0];const k0=CE.kindOf(a);
 // walk: tick until arrival, then hold
 for(let t=0;t<200;t++){for(const b of gathered)CE.tick(b,.1)}
 ok(k0==='gather'&&CE.kindOf(a)==='gather','gather holds until festival.end');
  CE.event('festival.end');ok(gathered.every(b=>CE.kindOf(b)===null),'festival.end releases every gatherer');
 CE.event('festival.start',{id:'F01'});ok(CE.event('festival.start',{id:'F01'})===0,'same festival id does not restart the gather while it runs');
 CE.event('festival.end');
}
// ---- determinism: same seed, same spots ----
{const a1=world(80,99,{span:160,pl:{x:0,z:-40}});for(let k=0;k<80;k++){a1.P[k].x=k%10*2-9;a1.P[k].z=-40+Math.floor(k/10)*2}
 CE.event('festival.start',{id:'F02'});const s1=JSON.stringify([...CE.S.act.values()].map(r=>[r.x,r.z]));CE.event('festival.end');
 const a2=world(80,99,{span:160,pl:{x:0,z:-40}});for(let k=0;k<80;k++){a2.P[k].x=k%10*2-9;a2.P[k].z=-40+Math.floor(k/10)*2}
 CE.event('festival.start',{id:'F02'});const s2=JSON.stringify([...CE.S.act.values()].map(r=>[r.x,r.z]));
 ok(s1===s2&&s1.length>10,'same seed and same event give identical spots');
 const a3=world(80,100,{span:160,pl:{x:0,z:-40}});for(let k=0;k<80;k++){a3.P[k].x=k%10*2-9;a3.P[k].z=-40+Math.floor(k/10)*2}
 CE.event('festival.start',{id:'F02'});const s3=JSON.stringify([...CE.S.act.values()].map(r=>[r.x,r.z]));
 ok(s3!==s1,'a different seed gives different spots');
 CE.event('festival.end');}
// ---- comet: stop and look for about 3.2 s ----
{const {P}=world(60,5,{span:80,pl:{x:0,z:0}});
 const n=CE.event('comet.start',{az:1.2});ok(n>0,'comet makes people look ('+n+')');
 const gz=P.filter(a=>CE.kindOf(a)==='gaze');
 ok(gz.length>0&&gz.every(a=>CE.S.act.get(a).face===1.2),'gazers face the comet azimuth');
 let secs=0;for(let t=0;t<60;t++){for(const a of gz)CE.tick(a,.1);secs+=.1}
 ok(gz.every(a=>CE.kindOf(a)===null),'gaze ends after its timer (under 5 s)');
 }
// ---- raid: everyone near the gate goes home and hides ----
{const {P}=world(80,21,{span:300,pl:{x:0,z:0}});for(let k=0;k<20;k++){P[k].x=120+(k%5)*2;P[k].z=-5+Math.floor(k/5)*2}
 const m0=CE.mood();const n=CE.event('setb.raid',{lost:3});
 ok(n>=15,'raid hides people within 80 m of the north gate ('+n+')');
 ok(P.slice(0,20).every(a=>CE.kindOf(a)==='hide'||CE.kindOf(a)===null),'hiding people are in hide');
 ok(CE.mood()<m0,'raid lowers the town mood');
 const hides=P.filter(a=>CE.kindOf(a)==='hide');
 for(let t=0;t<450;t++)for(const a of hides)CE.tick(a,.1);
 ok(hides.every(a=>CE.kindOf(a)===null),'hiding ends after hideSec (40 s)');}
// ---- fire and flood ----
{const {P}=world(60,33,{span:200,pl:{x:0,z:0}});for(let k=0;k<10;k++){P[k].x=30+k*.5;P[k].z=30}
 const n=CE.event('fire.start',{x:30,z:30,r:6});ok(n>=10,'fire makes nearby people run ('+n+')');
 const r=CE.S.act.get(P[0]);ok(r&&Math.hypot(r.x-30,r.z-30)>Math.hypot(P[0].x-30,P[0].z-30),'fleeing goes away from the fire');
 CE.reset();CE.install({seed:()=>33,people:()=>P,player:()=>({x:0,z:0}),route:(a,x,z)=>[{x,z}],highGround:()=>[70,-12]});
 const f=CE.event('flood.start',{x:30,z:30,r:6});ok(f>=1,'flood sends nearby people to high ground');
 const hg=[...CE.S.act.values()].filter(r=>r.kind==='flee').every(r=>r.x===70&&r.z===-12);ok(hg,'flood target is the high ground');
 CE.reset();}
// ---- demolish: a few eyes and a small mood shift, no reputation ----
{const {P}=world(50,8,{span:100,pl:{x:0,z:0}});for(let k=0;k<12;k++){P[k].x=10+(k%4);P[k].z=10}
 const m0=CE.mood();const n=CE.event('lot.demolished',{x:10,z:10,name:'Mill loft'});
 const near=P.filter(a=>Math.hypot(a.x-10,a.z-10)<=30).length;ok(n>=8&&n<=near,'demolish: witnesses within 30 m look ('+n+' of '+near+' nearby, some skip by chance)');
 const mm=CE.mood();ok(mm<m0&&m0-mm<.5,'demolish mood shift is small');
 const cues=CE.drain();ok(Array.isArray(cues)&&CE.drain().length===0,'drain() returns cues once');
 CE.reset();}
// ---- mood: decays toward zero, bounded ----
{CE.reset();CE.event('comet.start',{az:0});const m=CE.mood();ok(m>0&&m<=1,'comet raises the mood a little');
 for(let t=0;t<1000;t++)CE.frame(1);ok(Math.abs(CE.mood())<1e-9,'mood decays back to zero');
 for(let k=0;k<200;k++){CE.S.ctx=CE.S.ctx;CE.event('setb.death',{why:'raid'})}ok(CE.mood()>=-1&&CE.mood()<=-.9,'mood is clamped at minus one');
 CE.reset();}
// ---- cap and cost at 300 people ----
{const {P}=world(300,4,{span:200,pl:{x:0,z:0}});
 const t0=Date.now();CE.event('festival.start',{id:'F03'});const gatherN=CE.active();
 let ticks=0;const t1=Date.now();for(let t=0;t<200;t++){for(const a of P)if(CE.covers(a)){CE.tick(a,.1);ticks++}}
 const dtMs=Date.now()-t1;
 ok(CE.active()<=300,'never more than the cap of 300 active reactions ('+gatherN+')');
 ok(dtMs<2000,'300 people for 200 frames runs in well under 2 s in node ('+dtMs+' ms)');
 CE.event('festival.end');ok(CE.active()===0,'cap releases cleanly');}
// ---- eligibility ----
{const {P}=world(10,2,{span:60});P[0].cls='worker';P[1].captain=true;P[2].dead=true;P[3].rt=1;
 CE.reset();CE.install({seed:()=>2,people:()=>P,player:()=>({x:0,z:0}),route:()=>[]});
 CE.event('comet.start',{az:0});ok(!CE.covers(P[0])&&!CE.covers(P[1])&&!CE.covers(P[2])&&!CE.covers(P[3]),'workers, captains, dead and routine-driven people are never taken');
 CE.reset();}
// ---- save and load ----
{CE.reset();CE.event('comet.start',{az:0});const sv=CE.save();
 ok(sv.v===1&&typeof sv.mood==='number'&&typeof sv.ev==='number','save writes version 1 with mood and event counter');
 CE.reset();CE.load(sv);ok(Math.abs(CE.mood()-sv.mood)<1e-4&&CE.S.ev===sv.ev,'save round-trips mood and event counter');
 CE.load({mood:'junk',ev:-4});ok(CE.mood()===0&&CE.S.ev===0,'junk save loads as neutral');
 CE.load(null);ok(CE.mood()===0,'null save loads as neutral');
 const m=CE.migrate[0]({});ok(m.v===1&&m.mood===0,'migrate from version 0');
 CE.reset();}
console.log(fails?fails+' FAILED':'all crowdevents checks passed');
if(fails)process.exit(1);
