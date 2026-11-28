// node perfguard-adopt-test.js <built html>   (run from qa/ so lib.js resolves, or set OORT_HTML and THREE)
const L=require('/mnt/project-files/oort-game/qa/lib.js');
(async()=>{
const {b,p,errs}=await L.boot();await L.begin(p,2000);
const E=c=>p.evaluate(c=>JSON.stringify((0,eval)(c)),c).then(JSON.parse);
let bad=0;const ck=(n,ok,d)=>{console.log((ok?'PASS ':'FAIL ')+n+(d!==undefined?' '+JSON.stringify(d):''));if(!ok)bad++};
const acc=await E('[0,299,300,350,400,450,600].map(n=>+OORT_PG.accept(n,300,450).toFixed(2))');
ck('gate curve 1 to floor',acc[0]===1&&acc[2]===1&&acc[3]<acc[2]&&acc[4]<acc[3]&&acc[5]<=.09&&acc[6]>=.08,acc);
ck('hash deterministic',await E('(()=>{let a=0,b=0;for(let i=0;i<500;i++)a+=OORT_PG.hash("pop",350,i)<.5;for(let i=0;i<500;i++)b+=OORT_PG.hash("pop",350,i)<.5;return a===b})()'));
ck('pg exposed on __oort',await E('!!(__oort.PG&&typeof OORT_PG.step==="function")'));
ck('no leaked helper globals',await E('typeof pgStep==="undefined"&&typeof pgHash==="undefined"'));
// wiring: lots gate (startLot returns null when the gate always refuses; fixed sites unaffected)
await E('Object.assign(OORT_PG.PG,{lotSoft:0,lotHard:1,floor:0});0');
ck('startLot gated for free sites',await E('(()=>{let n=0;for(let i=0;i<20;i++)if(__oort.startLot(1,"house")===null)n++;return n})()')===20);
ck('lot gate counted',(await E('OORT_PG.PG.gate.lot'))>=20);
await E('Object.assign(OORT_PG.PG,{lotSoft:90,lotHard:140,floor:.08});0');
// arrivals gate refuses everyone when the soft cap is 0 and floor 0
await E('Object.assign(OORT_PG.PG,{popSoft:0,popHard:1,floor:0});0');
ck('arrive refuses over cap',await E('(()=>{let n=0;for(let i=0;i<20;i++)if(OORT_PG.arrive(i))n++;return n})()')===0);
await E('Object.assign(OORT_PG.PG,{popSoft:300,popHard:450,floor:.08});0');
await E('OORT_PG.PG.capK=1;0');const pc=await E('OORT_PG.popCap()');ck('popCap is hard cap at full capK',pc===450,pc);
// overload then recovery driven by the real frame loop (pgStep wired after lodTick)
await E('OORT_PG.PG.fake=1;OORT_PG.PG.fakeP=1.8;0');await p.waitForTimeout(20000);
const hot=await E('({d:OORT_PG.PG.d,far:OORT_PG.report().far})');ck('overload drops detail and far radius',hot.d<.9&&hot.far<70,hot);
await E('OORT_PG.PG.fakeP=.4;0');await p.waitForTimeout(15000);
const cool=await E('({d:OORT_PG.PG.d,far:OORT_PG.report().far})');ck('recovery raises detail',cool.d>hot.d&&cool.far>hot.far,cool);
await E('OORT_PG.PG.fake=0;0');
await E("__oort.H.count=Math.floor(__oort.H.cap*.75);0");await p.waitForTimeout(1500);
const g=await E('({cap:__oort.H.cap,len:__oort.H.instanceMatrix.array.length,col:__oort.H.instanceColor.array.length})');
ck('pool grows with consistent buffers',g.cap>30000&&g.len===g.cap*16&&g.col===g.cap*3,g);
const real=errs.filter(e=>!/Failed to load resource|Fetch API cannot load|ERR_FAILED/.test(e));ck('no page errors (asset fetches over file:// ignored)',real.length===0,real.slice(0,3));
await b.close();process.exit(bad?1:0)})()
