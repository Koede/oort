// node modules/illness.test.js  (run after setbacks.js is loaded from the same folder)
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const fs=require('fs');const src=fs.readFileSync(__dirname+'/illness.js','utf8');
ok(!/Math\.random/.test(src),'no Math.random');
ok(!/[—–]/.test(src),'no dashes in module text');
ok(!/(day|dawns|OORT\.clock\.day)\s*(===|==)\s*\d/.test(src),'no day-number triggers');
const SK=require('./illness.js');
const CFG0=Object.assign({},SK.cfg);
let W;
function world(o){o=o||{};Object.assign(SK.cfg,CFG0,o.cfg||{});
 const A=[];for(let i=0;i<(o.pop||60);i++)A.push({sid:'p'+i,name:'P'+i,x:i,z:0,age:o.age!=null?o.age:30,job:i<3?'warden':'',shanty:i<(o.cove||0),coin:5});
 W={ag:A,herbs:o.herbs!=null?o.herbs:0,healer:!!o.healer};
 SK.reset();SK.ENV.people=()=>W.ag;SK.ENV.seed=()=>o.seed||11;SK.ENV.log=()=>{};SK.ENV.emit=()=>{};SK.ENV.cause=()=>{};
 SK.ENV.herbs=()=>W.herbs;SK.ENV.takeHerb=n=>{const t=Math.min(n,W.herbs);W.herbs-=t;return t};
 SK.ENV.healer=()=>W.healer?{v:0}:null;SK.ENV.charge=()=>0;SK.ENV.die=null;
 return W}
const run=n=>{for(let i=0;i<n;i++)SK.dawn()};
// 1. determinism
function hist(seed,n){world({seed,pop:60,cove:30});run(n);return JSON.stringify([SK.S.cases,SK.S.rec,SK.S.serious,Object.keys(SK.S.p).sort()])}
const h1=hist(5,200),h2=hist(5,200),h3=hist(6,200);
ok(h1===h2,'same seed gives the same illness history');ok(h1!==h3,'a different seed gives a different history');
// 2. crowding: the packed cove catches far more than the town
world({pop:60,cove:30,seed:3});run(150);const cove=SK.S.cases;
world({pop:60,cove:0,seed:3});run(150);const town=SK.S.cases;
ok(cove>0&&cove>town*2,`the packed cove takes more fever than the town (${cove} vs ${town})`);
world({pop:60,cove:30,seed:3,cfg:{baseRisk:0,crowdRisk:0,spreadRisk:0}});run(200);
ok(SK.S.cases===0,'no crowding, no base risk and no spread: nobody falls ill');
// 3. herbs and a healer: treated fevers never turn serious, untreated ones do
world({pop:60,cove:30,seed:5,herbs:500,healer:true});run(200);const tSer=SK.S.serious,tCases=SK.S.cases;
world({pop:60,cove:30,seed:5,herbs:0,healer:false});run(200);const uSer=SK.S.serious,uCases=SK.S.cases;
ok(uSer>0&&tSer<uSer,`a healer with herbs keeps fevers from turning serious (${tSer} treated vs ${uSer} untreated; cases ${tCases} vs ${uCases})`);
world({pop:60,cove:30,seed:5,herbs:3,healer:true});run(200);
ok(SK.S.rec>0&&SK.herbStock()>=0&&SK.S.p&&Object.values(SK.S.p).every(r=>r.s===1||r.s===2),'herbs run out cleanly and sick people are only in stages 1 or 2');
// 4. deaths only through SETB.die: without setbacks or a refusing hook, nobody is removed
world({pop:60,cove:30,age:80,seed:7});run(200);
ok(W.ag.length===60,'without setbacks loaded, illness never removes anyone');
world({pop:60,cove:30,age:80,seed:7});const calls=[];SK.ENV.die=(a,why)=>{calls.push(why);return null};run(200);
ok(calls.length>0&&calls.every(w=>w==='illness')&&W.ag.length===60,'a refused death (hook returns nothing) leaves the person in town');
SK.ENV.die=null;
// 5. with the real setbacks module: deaths get memorials and are counted as illness
const SB=require('./setbacks.js');
globalThis.SETB=SB;
SB.reset();SB.setGrace(0);
SB.ENV.agents=()=>W.ag;SB.ENV.remove=(a,why)=>{a.dead=1;const i=W.ag.indexOf(a);if(i>=0)W.ag.splice(i,1)};
SB.ENV.log=()=>{};SB.ENV.emit=()=>{};SB.ENV.cause=()=>{};SB.ENV.story=null;
world({pop:60,cove:30,age:80,seed:7});run(200);
ok(SK.S.totalDeaths>0,`elders die of a serious fever through setbacks (${SK.S.totalDeaths} deaths)`);
ok(SB.memorials().length===SK.S.totalDeaths&&SB.S.stats.deaths.illness===SK.S.totalDeaths,'each illness death has a memorial and is counted as illness');
ok(SB.memorials().every(m=>m.line&&m.pos&&Number.isFinite(m.pos.x)),'illness memorials carry a line and a stone position');
// 6. illness deaths are spaced and capped per outbreak
world({pop:60,cove:30,age:80,seed:9});const dd=[];SK.ENV.die=(a,why)=>{a.dead=1;const i=W.ag.indexOf(a);if(i>=0)W.ag.splice(i,1);dd.push(SK.S.dawns);return{}};
run(300);SK.ENV.die=null;
ok(dd.every((x,i)=>i===0||x-dd[i-1]>=SK.cfg.deathGap),`illness deaths are at least ${SK.cfg.deathGap} dawns apart (${dd.join(',')})`);
globalThis.SETB=undefined;delete globalThis.SETB;
// 7. the healthy path only: no deaths for people under the elder age
world({pop:60,cove:30,age:30,seed:4});run(300);
ok(W.ag.length===60,'people under the elder age never die of illness');
// 8. mods and remarks are sane
world({pop:60,cove:30,seed:9});run(120);
const m=SK.mods();
ok(m.workMul>=1-SK.cfg.workCap&&m.workMul<=1,`work slows at most ${Math.round(SK.cfg.workCap*100)} percent (workMul ${m.workMul})`);
const sickOne=Object.keys(SK.S.p)[0];const who=W.ag.find(a=>(a.sid)===sickOne);
ok(!who||typeof SK.remark(who)==='string','a sick person gets a line');
// 9. save, load, migrate
world({pop:60,cove:30,seed:12});run(80);
const snap=JSON.stringify(SK.save());SK.reset();SK.load(JSON.parse(snap));
ok(JSON.stringify(SK.save())===snap,'save and load round trip');SK.load({p:{a:{s:9,d:'x'},b:{s:1,d:2,tr:1}},dawns:'z',cases:'q'});
ok(!SK.S.p.a&&SK.S.p.b&&SK.S.p.b.s===1&&SK.S.dawns===0,'junk in a save is dropped, good entries kept');
ok(SK.migrate[0]({}).v===1,'a version 0 save migrates to version 1');
SK.load(null);ok(SK.S.dawns===0&&Object.keys(SK.S.p).length===0,'a missing save starts clean');
SK.reset();
console.log(fails?`${fails} FAILED`:'all illness checks passed');
process.exitCode=fails?1:0;
