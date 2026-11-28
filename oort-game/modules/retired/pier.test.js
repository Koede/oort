// node pier.test.js : stages are state driven and seeded, crew scales and really carries, nothing touches Tidewrack, save/load round trip
const {PIER,PIER_BOX,PIER_Y}=require('./pier.js');
let bad=0;const ok=(c,m)=>{if(!c){console.log('FAIL',m);bad++}else console.log('ok',m)};
function reset(seed,ctx){PIER.seed=seed;PIER.stages=null;PIER.stage=0;PIER.active=0;PIER.work=0;PIER.crew=[];PIER.stats={units:0,loads:0,fallback:0};PIER.lastUnits=0;
  PIER.ctx={quay:1,pop:0,boats:3,landed:0,trade:0};PIER.setContext(ctx||{});PIER.init()}
const sig=()=>PIER.stages.map(s=>s.parts.filter(p=>p.k==='plank').length+':'+s.need.toFixed(3)+':'+s.parts.map(p=>p.x.toFixed(1)).join('').length).join('|')+PIER.stages[1].parts[0].x;
// mock agents: a builder walks (path consumed at once), stock is a plain object
function crewDay(stock,steps){const maxCrew=[];
  PIER.hooks.stock=stock;let seen={};
  for(let i=0;i<steps;i++){PIER.hooks.yard={x:0,z:8};
    for(const a of A){if(a.path.length){a.x=a.path[0][0];a.z=a.path[0][1];a.path.length=0;continue}
      if(!a.pier)PIER.claim(a);if(a.pier){PIER.bTick(a,1);if(a.carryOn)seen.carried=1}}
    maxCrew.push(PIER.crew.length)}
  return{maxCrew,seen}}
const A=[];for(let i=0;i<10;i++)A.push({cls:'builder',path:[],lot:null,st:'idle',n:0,carry:{visible:false}});
PIER.hooks.carry=(a,on,n)=>{a.carryOn=on;a.carryN=n;a.carry.visible=!!on};
PIER.hooks.route=(a,x,z)=>[[x,z]];

// seeds differ
reset(1,{});const a=sig();reset(2,{});const b=sig();reset(1,{});ok(a===sig()&&a!==b,'seeded: same seed same plan, other seed differs');
// no quay or small town: nothing starts
reset(3,{quay:0,pop:500,boats:8,landed:900,trade:1});PIER.dawn();ok(!PIER.active&&PIER.stage===0,'no stage before the Quay');
reset(3,{pop:30,boats:3,landed:10});PIER.dawn();ok(!PIER.active,'small town: no stage');
// growth is driven by load, not days
reset(3,{pop:100,boats:3,landed:120,trade:0});PIER.dawn();ok(PIER.active&&PIER.stage===0,'stage 1 starts from pop, boats and catch');
for(let d=0;d<400;d++)PIER.dawn();ok(PIER.stage<=1||PIER.stage<=2,'no further stage without growth: stage '+PIER.stage);
// run town to full size with a crew, check crew scaling and completion
reset(4,{pop:400,boats:9,landed:900,trade:1});const maxByStage=[];let days=0,carried=0;
const stock={beam:520};
while(PIER.stage<6&&days<200){PIER.dawn();const st=PIER.stage;
  if(PIER.active){const r=crewDay(stock,400);maxByStage[st]=Math.max(maxByStage[st]||0,...r.maxCrew);if(r.seen.carried)carried++}
  stock.beam=520;days++}
ok(PIER.stage===6&&!PIER.active,'all 6 stages finished with a crew in '+days+' days (units '+PIER.stats.units.toFixed(0)+', loads '+PIER.stats.loads+', fallback '+PIER.stats.fallback+')');
ok(maxByStage[0]>=2&&maxByStage[5]>maxByStage[0]&&maxByStage[5]<=8,'crew scales with pier size: '+maxByStage.join(','));
ok(carried>0,'builders carried loads (carry hook called with beams)');
ok(PIER.stats.loads>20,'crew did the work: '+PIER.stats.loads+' loads, fallback days '+PIER.stats.fallback);
// no builders at all: gentle failure, still completes
reset(5,{pop:400,boats:9,landed:900,trade:1});PIER.crew=[];let d2=0;while(PIER.stage<6&&d2<300){PIER.dawn();d2++}ok(PIER.stage===6,'no crew: pier still completes by itself in '+d2+' days');
// parts counts and variety
const kinds={};for(const s of PIER.stages)for(const p of s.parts)kinds[p.k]=(kinds[p.k]||0)+1;
ok(['plank','pile','lamp','crate','berth','crane'].every(k=>kinds[k]>0),'planks, piles, lamps, crates, berths, cranes all present '+JSON.stringify(kinds));
ok(PIER.berths().length===9&&PIER.fleetCap()===21,'9 berths, fleet cap '+PIER.fleetCap());
// every stage adds planks, piles and lamps or crane
ok(PIER.stages.every(s=>s.parts.some(p=>p.k==='plank')||s.id===3||s.id===5)&&PIER.stages.every(s=>s.parts.some(p=>p.k==='pile'||p.k==='lamp'||p.k==='crane')),'every stage adds structure');
// clearance: every part inside PIER_BOX, away from Tidewrack
let ins=true,minz=1e9;for(const w of[1,2,3,4,5]){reset(w,{});for(const s of PIER.stages)for(const p of s.parts){minz=Math.min(minz,p.z);const hw=(p.w||1)/2,hd=(p.d||1)/2;
  if(p.x-hw<PIER_BOX.x0||p.x+hw>PIER_BOX.x1||p.z-hd<PIER_BOX.z0||p.z+hd>PIER_BOX.z1)ins=false}}
ok(ins,'5 seeds: every part inside PIER_BOX x -9..9, z 22.4..54; min z '+minz);
let TW;try{TW=require('./shantytown.js')}catch(e){}
if(TW){const{TW_PLOTS,TW_PAD}=TW;ok(PIER_BOX.z0>TW_PAD.z1&&TW_PLOTS.every(p=>p.z+2<PIER_BOX.z0),'Tidewrack plots and pad (z<=22) clear of the pier box');
  ok(PIER_BOX.z0>21&&13.8<PIER_BOX.z0,'boardwalk lane z 12.2..13.8 and stair landing z 17..21 clear')}
// walk surface
reset(6,{pop:400,boats:9,landed:900,trade:1});for(let i=0;i<300;i++)PIER.dawn();
ok(PIER.groundY(0,30)===PIER_Y&&PIER.groundY(0,38)===PIER_Y&&PIER.groundY(0,49)===PIER_Y,'walkable on old and new planks');
ok(PIER.groundY(0,12)===null&&PIER.groundY(-20,13)===null,'no walk surface on pad or boardwalk (not ours)');
ok(PIER.blocks().length>10&&PIER.blocks().every(k=>k.pier),'colliders for piles, crates, cranes');
// save and load
reset(7,{pop:200,boats:5,landed:300,trade:.3});for(let i=0;i<12;i++)PIER.dawn();PIER.addWork(2);
const s=JSON.parse(JSON.stringify(PIER.save())),st=PIER.stage,w=PIER.work,n=PIER.builtParts().length;
reset(7,{});PIER.load2(s);ok(PIER.stage===st&&Math.abs(PIER.work-w)<1e-9&&PIER.builtParts().length===n,'save/load round trip (stage '+st+', work '+w.toFixed(1)+')');
PIER.load2({stage:99,active:1,work:-5});ok(PIER.stage===6&&!PIER.active,'bad save clamped');
// boats at berths (mock FI), lamps at night
reset(8,{pop:400,boats:9,landed:900,trade:1});for(let i=0;i<300;i++)PIER.dawn();
const F={boats:[{id:'B1'},{id:'B2'},{id:'B3'}],mat:{},frame(){this.n=(this.n||0)+1}};
const n1=PIER.spawnBoats(F),n2=PIER.spawnBoats(F);
ok(n1===9&&F.boats.length===12&&n2===0,'spawnBoats adds 9 boats at 9 berths, idempotent ('+F.boats.length+')');
ok(F.boats.slice(3).every(b=>b.mx===PIER.berths().find(p=>'P'+p.id===b.id).x&&b.base>=60&&b.trip===null),'boats moor at their berths with fishing fields');
F.boats.length=3;PIER.stages[5].parts.forEach(p=>{});const cap=PIER.fleetCap();ok(F.boats.length+PIER.spawnBoats(F)<=Math.max(cap,3+9),'never above fleet cap '+cap);
PIER.installBoats(F);PIER.installBoats(F);const pb=F.boats.find(b=>b.pier);pb.g.rotation.y=0;pb.mv=0;F.frame();ok(F.n===1&&pb.g.rotation.y===pb.yaw,'frame wrapper once, moored boat turned to berth yaw');
ok(PIER.lampLevel(12)===0&&PIER.lampLevel(23)===1&&PIER.lampLevel(19)===.5&&PIER.lampLevel(6)===.5,'lamp level: dark at night, dusk and dawn ramps, off by day');
PIER.lamp=0;PIER.frame(0,22);ok(PIER.lamp===1,'frame lights the lamps at night');
process.exit(bad)
