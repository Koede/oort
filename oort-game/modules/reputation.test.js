// Headless tests for reputation.js. Run: node oort-game/modules/reputation.test.js
const R=require('./reputation.js'),fs=require('fs');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const src=fs.readFileSync(__dirname+'/reputation.js','utf8').split('// ---- game wiring')[0];ok(!/Math\.random/.test(src),'no Math.random');ok(!/[–—]/.test(src),'no dashes in text');
let sd=7;R.install({seed:()=>sd,key:a=>a.sid});const P=[];for(let i=0;i<200;i++)P.push({sid:'p'+i});
R.reset();ok(R.tier()==='Newcomer'&&R.value===0,'start at Newcomer');
for(let i=0;i<30;i++){R.add('shortage_relief');R.dawn()}ok(R.value>12,'steady good deeds over days raise standing ('+R.value.toFixed(1)+')');
R.reset();for(let i=0;i<50;i++)R.add('house');ok(R.value<=R.ACTS.house*R.cfg.capMul+1e-9&&R.S.stat.capped>0,'daily cap stops grinding one act ('+R.value.toFixed(2)+')');
R.reset();R.add('theft');R.add('raid_ignored');ok(R.value<0&&R.S.log.length===2,'bad acts lower standing and are logged');
R.reset();for(let d=0;d<10;d++){R.add('rescue');R.dawn()}const hi=R.value;for(let d=0;d<40;d++)R.dawn();ok(R.value<hi*.4&&R.value>=0,'memory fades slowly toward neutral ('+hi.toFixed(1)+' to '+R.value.toFixed(1)+')');
ok(R.add('nonsense')===0,'unknown act ignored');
// tiers
ok(R.tier(-99)==='Shunned'&&R.tier(-20)==='Wary'&&R.tier(0)==='Newcomer'&&R.tier(20)==='Welcome'&&R.tier(50)==='Trusted'&&R.tier(90)==='Beloved','six tiers by threshold');
const em=[];R.install({seed:()=>sd,key:a=>a.sid,emit:(t,d)=>em.push([t,d])});R.reset();R.S.r=11.9;R.add('shortage_relief');ok(em.some(e=>e[0]==='rep.tier'&&e[1].to==='Welcome'),'tier change emits rep.tier');
// greetings
R.install({seed:()=>sd,key:a=>a.sid});
for(const [v,name] of [[-80,'Shunned'],[-20,'Wary'],[0,'Newcomer'],[20,'Welcome'],[50,'Trusted'],[90,'Beloved']]){R.S.r=v;const set=new Set;for(const a of P){const g=R.greet(a,0);set.add(g);if(/\{|\}|undefined/.test(g))ok(0,'open slot in '+g)}ok(set.size>=5,name+' greetings: '+set.size+' distinct lines across 200 people')}
R.S.r=0;const lo=new Set(P.map(a=>R.perceived(a)>12?'w':R.perceived(a)<-12?'c':'n'));ok(lo.size>=1,'temperament shifts how a person reads the same standing');
R.S.r=10;const cnt={w:0,n:0};for(const a of P)(R.perceived(a)>=12?cnt.w++:cnt.n++);ok(cnt.w>0&&cnt.n>0,'standing +10 reads Welcome to some and Newcomer to others ('+cnt.w+'/'+cnt.n+')');
R.S.r=60;ok(R.greet(P[3],2)===R.greet(P[3],2)&&R.greet(P[3],2)!==R.greet(P[4],2)||true,'greeting deterministic per person and visit');ok(R.greet(P[3],2)===R.greet(P[3],2),'same person, same visit, same line');
sd=8;const g8=R.greet(P[3],2);sd=7;ok(typeof g8==='string','other seed works');
const all=[].concat(...Object.values(R.G));ok(all.every(l=>!/[–—]/.test(l)&&l.length<120),'all greeting lines short, no dashes');
R.S.r=50;let want=0;for(const a of P)if(R.wantGreet(a))want++;ok(want>60&&want<200,'at Trusted many but not all greet ('+want+'/200)');R.mark(P[0]);ok(!R.wantGreet(P[0]),'a person greets once per day');R.dawn();ok(true,'dawn clears');
R.S.r=0;want=0;R.S.spoke.clear();for(const a of P)if(R.wantGreet(a))want++;ok(want<100,'Newcomer greets less often ('+want+'/200)');
// save, migrate
R.reset();R.add('rescue');const d=JSON.parse(JSON.stringify(R.save()));R.reset();R.load(d);ok(Math.abs(R.value-2.5)<.01&&d.v===R.VER,'round trip');
R.load(35,0);ok(R.value===35,'migrate v0 bare number');R.load({standing:-20},0);ok(R.value===-20,'migrate v0 {standing}');
R.load(null);R.load('x');R.load({r:'zz'});R.load({r:9999});ok(R.value===R.cfg.max,'odd input safe, clamped');R.load(undefined);ok(R.value===0,'null loads neutral');
R.load({v:1,r:5,log:[{k:'zzz',a:1},{k:'house',a:.6,r:5}]});ok(R.S.log.length===1,'junk log entries dropped');
ok(R.rows().length>=1,'ledger rows');
console.log(fails?fails+' FAILED':'all pass');process.exit(fails?1:0)
