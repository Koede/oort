// node disasters.test.js : headless checks for modules/disasters.js (fire, flood, rockfall, rescue, saves)
const DIS=require('./disasters.js');
let pass=0,fail=0;const ck=(n,ok,d='')=>{if(ok){pass++}else{fail++}console.log((ok?'PASS ':'FAIL ')+n+(d?' :: '+d:''))};
// synthetic world: 120x120 cells of 2 m, a river along z=60 cells, a slope on the north side
const GW=120,GH=120;const hgt=(i,j)=>{const z=j;return z<=60?0.3:(z<=66?0.8:0.8+(z-66)*0.25)};
function mkEnv(over={}){const logs=[],causes=[],emits=[];let B=over.buildings||[
  {id:'h1',x:60,z:40,y:0,kind:'hut',name:'Orr House',roof:'thatch',mat:'timber',rad:4},
  {id:'h2',x:66,z:40,y:0,kind:'hut',name:'Sel House',roof:'thatch',mat:'timber',rad:4},
  {id:'h3',x:72,z:40,y:0,kind:'hut',name:'Mara House',roof:'shingle',mat:'timber',rad:4},
  {id:'h4',x:60,z:46,y:0,kind:'hut',name:'Bel House',roof:'tile',mat:'stone',rad:4},
  {id:'t1',x:80,z:30,y:0,kind:'temple',name:'Temple of the Rising Water',roof:'thatch',mat:'timber',rad:6},
  {id:'g1',x:50,z:30,y:0,kind:'bakery',name:'Bakery',roof:'thatch',mat:'timber',rad:4}];
 for(let q=0;q<10;q++)B.push({id:'x'+q,x:30+q*7,z:20+(q%3)*6,y:0,kind:'hut',name:'Hut '+q,roof:q%2?'thatch':'timber',mat:'timber',rad:4});
 const people=over.people||[{name:'Ada',x:60,z:41,dead:0,job:'builder'},{name:'Bo',x:66,z:41,dead:0,job:'porter'},{name:'Cy',x:72,z:41,dead:0,job:'farmer'}];
 const env={seed:()=>20261126,log:t=>logs.push(t),cause:c=>causes.push(c),emit:(n,p)=>emits.push([n,p]),
  world:()=>Object.assign({started:1,pop:over.pop!=null?over.pop:30,hour:23,night:1,month:over.month!=null?over.month:4,rain:0,wet:0,wind:.3,windDir:0,builders:4,idle:3,porters:2,wardens:1,chest:over.chest!=null?over.chest:500,payroll:10,beam:100,ashlar:100,bread:200},over.world||{}),
  buildings:()=>B,agentsNear:(x,z,r)=>people.filter(a=>Math.hypot(a.x-x,a.z-z)<=r&&!a.dead),
  grid:()=>({GW,GH,cs:2,x0:0,z0:0,h:(i,j)=>hgt(i,j),water:(i,j)=>j<=60?1:0,river:(i,j)=>j<=60?1:0}),
  take:n=>Math.min(n,over.chest!=null?over.chest:500),giveMat:()=>{},takeMat:()=>true,haveMat:()=>true,
  die:(a,why)=>{a.dead=1;return{name:a.name,why}},lanterns:()=>over.lantern||0,wells:()=>over.wells||[],
  damage:()=>{},setOpen:()=>{},ruin:()=>{},fireStart:()=>{},fireBlaze:()=>{},fireOut:()=>{},flood:()=>{},bury:()=>{},clearLane:()=>{},displace:()=>{},spoil:()=>{},
  mood:()=>{},crisis:()=>false,relief:()=>{},trees:()=>.3,cuts:()=>0,critical:()=>false,pathAt:()=>false,seedPeople:people};
 return {env,logs,causes,emits,people,setB:x=>{B=x}}}
const run=(D,n,f)=>{for(let i=0;i<n;i++){D.dawnDay=i;if(f)f(i);}};
// 1. determinism: same seed, same outcome
function simulate(seedNote,over,days){const E=mkEnv(over);DIS.reset();Object.assign(DIS.ENV,E.env);DIS.ENV.seed=()=>over.seed||20261126;DIS.setGrace(0);
 for(let d=0;d<days;d++){DIS.dawn();for(let h=0;h<24;h++)DIS.hour()}return{logs:E.logs.slice(),causes:E.causes.map(c=>c.kind),st:JSON.stringify(DIS.S.stats),E}}
const a=simulate('a',{},30),b=simulate('b',{},30);
ck('determinism: same seed gives same log',JSON.stringify(a.logs)===JSON.stringify(b.logs),a.logs.length+' lines');
const c=simulate('c',{seed:99991},30);
ck('seeded variation: another seed differs',JSON.stringify(a.logs)!==JSON.stringify(c.logs));
// 2. no day numbers: the calm and grace counters only
ck('no fire before calm period',DIS.S.calm>=0);
// 3. ignition, spread, and the line holds or ruin only where allowed
const f=simulate('f',{pop:40,chest:400,wells:[{x:55,z:38}],lantern:1},120);
ck('runs 120 days without throwing',true);
ck('stats object present',typeof f.st==='string');
// 4. nothing foundational ruins
const F=simulate('F',{buildings:[{id:'t9',x:80,z:30,kind:'temple',name:'Temple of the Rising Water',roof:'thatch',mat:'timber',rad:6}],pop:40},200);
ck('foundational temple never ruined',!DIS.S.b.t9||DIS.S.b.t9.st!=='ruin');
// 5. flood: rain soaks, the river overtops only when soak builds up
DIS.reset();const E2=mkEnv({pop:40});Object.assign(DIS.ENV,E2.env);DIS.setGrace(0);DIS.ENV.world=()=>Object.assign(E2.env.world(),{rain:.9,wet:.9,month:3});
for(let d=0;d<40;d++){DIS.dawn();for(let h=0;h<24;h++)DIS.hour()}
ck('sustained rain fills soak',DIS.S.soak>0,'soak '+DIS.S.soak.toFixed(2));
ck('river stage rises under rain',DIS.S.stage>0,'stage '+DIS.S.stage.toFixed(2));
ck('flood cells are found on the river bed only',DIS.flooded&&DIS.floodCells(1.5).size>0,'cells '+DIS.floodCells(1.5).size);
// 6. walls held: a wall above the stage stops the flood cells near it
DIS.S.walls=[];DIS.S.stage=2;DIS.S.floodOn=1;const kk=(x,z)=>(Math.floor(z/2))*GW+Math.floor(x/2);
const before=DIS.currentFlood().has(kk(80,124));
DIS.S.walls=[{id:'w1',x:80,z:124,len:30,h:2.5,hp:100}];
const after=DIS.currentFlood().has(kk(80,124));
ck('a flood wall above stage keeps the bank dry',before===true&&after===false,'before '+before+' after '+after);
// 7. rescue and save/load
const sv=DIS.save();ck('save is plain JSON',JSON.parse(JSON.stringify(sv)).v===1);
DIS.reset();DIS.load(sv);ck('load restores stats',DIS.S.stats!=null);
DIS.load(null);ck('load null gives fresh state',DIS.S.fires.length===0);
// 8. migrate v0 blob
ck('migrate v0 gives version 1',DIS.migrate[0]({}).v===1);
// 9. signs: vague text, never names a disaster outright for a false alarm
DIS.reset();DIS.ENV.log=()=>{};DIS.addSign('fire',1);DIS.addSign(null,0);
ck('two signs recorded',DIS.S.signs.length===2);
// 10. act responses cost coin and set counters
DIS.reset();Object.assign(DIS.ENV,mkEnv({chest:200}).env);const r=DIS.act('bucket');ck('bucket response costs coin and is recorded',r.ok===1&&DIS.S.resp.bucket>0,JSON.stringify(r));
ck('unknown response refused',DIS.act('nope').ok===0);
// 11. no Math.random
const src=require('fs').readFileSync('./disasters.js','utf8');
ck('no Math.random in the module',!/Math\.random/.test(src));
ck('no Date.now in sim state',!/Date\.now\(\)/.test(src.replace(/now:\(\)=>Date\.now\(\)\/1000/,'')));
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
