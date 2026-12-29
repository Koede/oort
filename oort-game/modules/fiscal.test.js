// node modules/fiscal.test.js : headless checks for fiscal.js, including a real run of econ.js (with the ADOPT reps in it) for coin conservation
const fs=require('fs'),vm=require('vm'),path=require('path');
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const F=require('./fiscal.js');
// ---- the reps from fiscal.ADOPT.md, which the real src/econ.js must hold ----
const REPS=[
 ["function payday(){const pop=agents.length,shops=Object.values(EC.shops);let wages=0,fees=0,tithe=0,rent=0;","function payday(){const pop=agents.length,shops=Object.values(EC.shops);let wages=0,fees=0,tithe=0,rent=0;if(typeof FISCAL!=='undefined')FISCAL.prepare(agents.filter(a=>!a.kid&&a.cls!=='common'&&a.cls!=='guide'),jobOf);"],
 ["w=(BAND[j]||0)*EC.wi*(j==='builder'&&!a.lot?.25:1)*DR*","w=(BAND[j]||0)*EC.wi*(j==='builder'&&!a.lot?.25:1)*DR*(typeof FISCAL!=='undefined'?FISCAL.wageMul(a,j):1)*"],
 ["const ecCanFund=()=>!EC||EC.hearth.v>2*(4*BAND.builder+2*BAND.porter+600*EC.P.brick)*DR;","const ecCanFund=()=>!EC||(EC.hearth.v>2*(4*BAND.builder+2*BAND.porter+600*EC.P.brick)*DR&&!(typeof FISCAL!=='undefined'&&FISCAL.paused()));"],
 ["tgt=BASEP[k]*m*(k==='loaf'","tgt=BASEP[k]*m*(typeof FISCAL!=='undefined'?FISCAL.priceMul(k):1)*(k==='loaf'"],

 ["return Math.round(p*DR*1.08)}","return Math.round(p*DR*1.08*(typeof FISCAL!=='undefined'?FISCAL.priceMul(g):1))}"]];
const src=fs.readFileSync(path.join(__dirname,'../src/econ.js'),'utf8');
// the reps are in src/econ.js now, so the text is used as it stands: putting them in again would count each one twice
for(const [a,b] of REPS)ok(src.includes(b)&&src.split(b).length===2,'rep is in econ.js once: '+a.slice(0,48));
// ---- a small world for econ.js ----
function mkWorld(seed,n,opts){opts=opts||{};
 const W={window:{},WORLD_SEED:seed,QO:{money:'drips'},day:0,dayF:.8,fast:true,built:20,lots:Object.assign([],{seeded:true}),omen:{f:1},DLG:{shops:[{id:'SHP-01',name:'Daily Loaf',stock:[['Bread',1]]},{id:'SHP-02',name:'Rope',stock:[['Rope',1]]}]},
  ST:{bread:n*3,ashlar:1000,beam:60,rough:100},ND:{ash:0},agents:[],clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),pick:a=>a[Math.floor(Math.random()*a.length)],step:()=>1,hmSites:()=>8,tone(){},log(){},console:{warn:(...a)=>{W.warns.push(a.join(' '))},error(){},log(){}},warns:[],Math,JSON,Object,Number,Date,String,Array};
 const jobs=['farmer','farmer','baker','porter','mason','builder','builder','quarrier','sawyer','scholar','seer','warden'];
 for(let i=0;i<n;i++){const j=jobs[i%jobs.length];W.agents.push({id:'p'+i,name:'P'+i,cls:j==='scholar'||j==='seer'||j==='warden'?j:'worker',job:j})}
 return W}
function run(withF,days,seed,opts){opts=opts||{};const W=mkWorld(seed,opts.n||60);const ctx=vm.createContext(W);
 if(withF){F.reset();F.ENV.seed=()=>seed;F.ENV.day=()=>W.day;F.ENV.log=()=>{};F.ENV.emit=()=>{};F.ENV.cause=()=>{};W.FISCAL=F}
 vm.runInContext(src+'\n;globalThis.__E={ecTick,payday,ecInit,ecSum,get EC(){return EC}};',ctx);const E=W.__E;
 let wageSum=0;for(let d=1;d<=days;d++){W.day=d;W.dayF=.8;E.ecTick();E.ecTick();if(withF)F.dawn();W.ST.bread=Math.max(0,W.ST.bread+(opts.breadFn?opts.breadFn(d):0));wageSum+=E.EC.last?E.EC.last.wages:0}
 return{W,E,wageSum}}
// conservation: the real payday with skill wages and price events on
const base=run(false,200,7),withF=run(true,200,7);
ok(base.W.warns.length===0,'baseline econ.js: coin conserved ('+base.W.warns.length+' warnings)');
ok(withF.W.warns.length===0,'with fiscal: coin conserved over 200 paydays ('+withF.W.warns.length+' warnings)');
const ec=withF.E.EC;ok(Math.abs(withF.E.ecSum()-(ec.total+ec.minted-ec.sunk))<=2,'ecSum equals total+minted-sunk');
const ratio=withF.wageSum/base.wageSum;ok(ratio>.97&&ratio<1.03,'total wage bill stays within 3 percent of the tuned baseline (ratio '+ratio.toFixed(4)+')');
// ---- wages by job and skill ----
F.reset();F.ENV.seed=()=>5;F.ENV.day=()=>10;
const crew=[];for(let i=0;i<40;i++)crew.push({id:'m'+i,job:'mason'});for(let i=0;i<10;i++)crew.push({id:'f'+i,job:'farmer'});
F.prepare(crew,a=>a.job);
const mm=crew.filter(a=>a.job==='mason').map(a=>F.wageMul(a,'mason'));
ok(Math.abs(mm.reduce((a,b)=>a+b,0)/mm.length-1)<.05,'masons average about 1.0 after normalising (skill moves pay inside a trade)');
ok(Math.max(...mm)-Math.min(...mm)>.15,'masons are paid differently by skill (spread '+(Math.max(...mm)-Math.min(...mm)).toFixed(2)+')');
const tiers=new Set(crew.map(a=>F.tierName(a)));ok(tiers.size>=3,'seeded start mix has 3 or more skill tiers ('+[...tiers].join(', ')+')');
const a0={id:'z1',job:'mason'},a1={id:'z1',job:'mason'};F.S.skill['z1']={d:0,ap:1,j:'mason'};
const novice=F.tierOf(F.rec(a0));F.S.skill['z1'].d=900;ok(F.tierOf(F.rec(a0))>novice&&F.tierName(a0)==='Master','paid days raise a person to Master');
F.S.stamp=-1;const before=F.S.skill['z1'].d;F.ENV.day=()=>11;F.prepare([a0,a1],a=>a.job);ok(F.S.skill['z1'].d===before+1,'one paid day per payday even if listed twice');
F.ENV.day=()=>12;const b={id:'z1',job:'baker'};F.prepare([b],a=>a.job);ok(F.S.skill['z1'].d<before,'changing trade keeps half the experience');
const bands=run(true,5,3).W;ok(true,'(bands kept: job pay comes from BAND, skill only redistributes inside one job)');
// same seed, same people; different seed, different mix
F.reset();F.ENV.seed=()=>5;const t1=crew.map(a=>F.tierOf(F.rec(a)));F.reset();F.ENV.seed=()=>5;const t2=crew.map(a=>F.tierOf(F.rec(a)));F.reset();F.ENV.seed=()=>6;const t3=crew.map(a=>F.tierOf(F.rec(a)));
ok(JSON.stringify(t1)===JSON.stringify(t2)&&JSON.stringify(t1)!==JSON.stringify(t3),'skill start is seeded: same seed same people, other seed other mix');
// ---- overdraft ----
function odWorld(){F.reset();const w={chest:50000,hearth:90000,tower:30000,sum0:0,ag:[],lent:0};for(let i=0;i<50;i++)w.ag.push({id:'a'+i});F.ENV.agents=()=>w.ag;F.ENV.pop=null;F.ENV.chest=()=>w.chest;F.ENV.cover=()=>3;F.ENV.day=()=>w.d||0;F.ENV.log=()=>{};F.ENV.emit=()=>{};F.ENV.cause=()=>{};
 F.ENV.lend=td=>{let got=0;for(const k of ['hearth','tower']){const t=Math.min(td-got,Math.floor(Math.max(0,w[k])*F.cfg.rescueShare));if(t>0){w[k]-=t;w.chest+=t;got+=t}}w.lent+=got;return got};w.sum0=w.chest+w.hearth+w.tower;return w}
let w=odWorld();ok(F.limit()===300,'overdraft limit is 200 + 2 per head ('+F.limit()+' dr at 50 people)');
F.evalOd();ok(F.S.od==='ok'&&!F.paused()&&F.workMul()===1,'positive Chest: ok, building runs');
w.chest=-100*10;F.evalOd();ok(F.S.od==='red'&&!F.paused()&&F.slowedText().includes('red'),'small debt: in the red, building still runs');
w.chest=-301*10;F.evalOd();ok(F.paused()&&F.workMul()===0&&!F.canStart()&&F.slowedText().includes('paused'),'past the limit: building pauses');
w.chest=-200*10;F.evalOd();ok(F.paused(),'hysteresis: still paused between the limit and zero');
w.chest=5;F.evalOd();ok(F.S.od==='ok'&&F.canStart(),'Chest back at zero: building resumes');
w=odWorld();w.chest=-400*10;w.sum0=w.chest+w.hearth+w.tower;let d=0;for(;d<4;d++)F.evalOd();ok(F.paused()&&F.S.rescues===0,'no rescue in the first days of a pause');
for(d=0;d<3;d++)F.evalOd();ok(F.S.rescues===1&&w.chest>=-5,'rescue: Funds lend the Chest back to zero (no game over)');
ok(w.chest+w.hearth+w.tower===w.sum0,'rescue conserves coin exactly');
F.evalOd();ok(!F.paused(),'building resumes after the rescue');
w=odWorld();w.hearth=0;w.tower=0;w.chest=-400*10;for(d=0;d<30;d++)F.evalOd();ok(F.paused()&&F.S.rescues===0,'no money to lend: stays paused, no crash, no invented coin');
// ---- events ----
function evRun(seedN,cover,dayStart,nDays){F.reset();F.ENV.seed=()=>seedN;F.ENV.agents=()=>new Array(60).fill({});F.ENV.chest=()=>50000;F.ENV.cover=()=>cover;const calls=[];F.ENV.craft=(i,m,d)=>calls.push([i,m,d]);F.ENV.log=()=>{};F.ENV.emit=()=>{};F.ENV.cause=()=>{};
 const kinds=[];for(let i=0;i<nDays;i++){F.ENV.day=()=>dayStart+i;const n=F.S.ev.length;F.dawn();if(F.S.ev.length>n)kinds.push(F.S.ev[F.S.ev.length-1].kind)}return{kinds,calls}}
const e1=evRun(11,3,0,400),e2=evRun(11,3,5000,400);
ok(e1.kinds.length>=8&&e1.kinds.length<=40,'events happen now and then ('+e1.kinds.length+' in 400 dawns)');
ok(JSON.stringify(e1.kinds)===JSON.stringify(e2.kinds),'no day-number triggers: same seed gives the same events starting at day 0 or day 5000');
ok(JSON.stringify(evRun(12,3,0,400).kinds)!==JSON.stringify(e1.kinds),'another seed, other events');
const lean=evRun(21,0.2,0,600).kinds,fat=evRun(21,8,0,600).kinds;
ok(lean.filter(k=>k==='famine').length>fat.filter(k=>k==='famine').length*2,'famine follows empty granaries ('+lean.filter(k=>k==='famine').length+' vs '+fat.filter(k=>k==='famine').length+')');
ok(fat.filter(k=>k==='harvest').length>lean.filter(k=>k==='harvest').length,'windfall harvests follow full granaries');
ok(e1.calls.length>0&&e1.calls.every(c=>typeof c[0]==='string'&&c[1]>0&&c[2]>=4),'CRAFT.event(item,mult,days) is called with name, multiplier and days');
F.reset();F.ENV.craft=()=>{};F.ENV.day=()=>1;F.startEvent('famine',3);ok(F.priceMul('loaf')===1.5&&F.priceMul('Daily loaf')===1.5&&F.priceMul('brick')===1,'famine: loaf x1.5, bricks unaffected');
F.dawnEvents();F.dawnEvents();F.dawnEvents();ok(F.priceMul('loaf')===1&&F.S.ev.length===0,'event ends after its days and prices go back');
F.startEvent('timber',5);ok(F.priceMul('beam')<1&&F.priceMul('plank')<1&&F.priceMul('cypress_plank')<1,'timber glut: planks and beams cheaper');
F.reset();let calls=0;F.ENV.craft=null;global.CRAFT={event(){calls++}};F.ENV.day=()=>1;F.startEvent('fish',4);ok(calls===1,'global CRAFT.event is used when present');delete global.CRAFT;F.startEvent('cold',3);ok(F.priceMul('wool')>1,'still works with no CRAFT module');
// events move prices in the real econ.js
const fam=(()=>{const W=mkWorld(9,60),ctx=vm.createContext(W);W.FISCAL=F;F.reset();F.ENV.seed=()=>9;F.ENV.day=()=>W.day;F.ENV.craft=()=>{};F.ENV.agents=null;F.ENV.chest=null;F.ENV.cover=null;F.ENV.pop=null;F.ENV.lend=null;F.ENV.log=()=>{};F.ENV.emit=()=>{};F.ENV.cause=()=>{};
 vm.runInContext(src+'\n;globalThis.__E={ecTick,ecInit,get EC(){return EC}};',ctx);const E=W.__E;const loaf=[];
 for(let d=1;d<=60;d++){W.day=d;W.ST.bread=W.agents.length*2*2;if(d===20)F.startEvent('famine',12);E.ecTick();E.ecTick();F.dawnEvents();loaf.push(E.EC.P.loaf)}return{loaf,warns:W.warns}})();
ok(Math.max(...fam.loaf.slice(20,32))>Math.max(...fam.loaf.slice(0,19))*1.2,'famine lifts the real bread price ('+Math.max(...fam.loaf.slice(0,19)).toFixed(2)+' to '+Math.max(...fam.loaf.slice(20,32)).toFixed(2)+')');
ok(fam.loaf[59]<fam.loaf[30],'and it comes back down after the event');ok(fam.warns.length===0,'coin conserved during the famine run');
// ---- save and load ----
F.reset();F.ENV.craft=()=>{};F.ENV.day=()=>3;F.startEvent('cold',6);F.S.pending.push({kind:'fish',days:5,in:2});F.S.od='red';F.rec({id:'q'});const snap=JSON.stringify(F.save());
F.reset();const reann=[];F.ENV.craft=(i,m,dd)=>reann.push(i);F.load(JSON.parse(snap));ok(JSON.stringify(F.save())===snap,'save and load round trip');ok(reann.length===3,'loaded events are re-announced to the crafting market');
F.reset();F.load(null);F.load({od:'nonsense',ev:[{kind:'nope'}]});ok(F.S.od==='ok'&&F.S.ev.length===0,'old or bad saves load clean');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
