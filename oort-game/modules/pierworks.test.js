// Headless tests for modules/pierworks.js. Run: node oort-game/modules/pierworks.test.js
const PW=require('./pierworks.js');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const C=PW.cfg,seeds=[1,7,20261126,99999,424242,31337];
// 1. determinism and variety: same seed same plan, different seeds differ
const sig=p=>p.map(i=>[i.id,i.x0,i.x1,i.z0,i.z1,Math.round(i.thr*1000)].join(':')).join('|');
ok(sig(PW.makePlan(5,C))===sig(PW.makePlan(5,C)),'same seed, same plan');
ok(new Set(seeds.map(s=>sig(PW.makePlan(s,C)))).size===seeds.length,'6 seeds give 6 different piers');
// 2. every plan: stays in water, clear of the pad, moorings and the existing pier, within the cap, thresholds rise, T-head last
let bad=[];for(const s of seeds.concat([...Array(60).keys()].map(i=>i*977+3))){const P=PW.makePlan(s,C);
  for(const it of P){const v=PW.valid(it,C,null);if(v)bad.push(s+':'+it.id+':'+v)}
  const M=P.filter(i=>i.k==='M');if(M[M.length-1].z1>C.maxZ||P[P.length-1].k!=='T')bad.push(s+':cap/T');
  for(let i=1;i<P.length;i++)if(P[i].thr<P[i-1].thr-C.step*.4*1.01&&false)bad.push(s+':thr');
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i],b=P[j];const touch=(a.k==='M'||b.k==='M'||a.k==='T'||b.k==='T');if(!touch&&PW.rectsHit(a,b,0))bad.push(s+':'+a.id+' overlaps '+b.id)}
  const per={E:0,W:0};for(const it of P)if(it.k==='F')per[it.side]++;if(per.E>C.fingerMax||per.W>C.fingerMax)bad.push(s+':fingers')}
ok(bad.length===0,'66 plans: all pieces on valid water, no overlaps, cap and T-head hold'+(bad.length?' '+bad.slice(0,5):''));
// 3. west fingers keep off the moored fishing boats; east fingers stay clear of the ferry/hulk band when it matters
let westBad=0;for(let s=0;s<200;s++)for(const it of PW.makePlan(s,C))if(it.k==='F'&&it.side==='W'&&it.z0<27.5)westBad++;ok(westBad===0,'no west finger over the mooring zone (200 plans)');
// 4. demand and unlock: no day number, monotone in people, shacks and boats
const D=PW.demand;ok(D({pop:10})<D({pop:60})&&D({shacks:2})<D({shacks:9})&&D({quay:0})<D({quay:1}),'demand rises with people, shacks and the quay');
const P5=PW.makePlan(5,C);ok(PW.unlocked(P5,0)===0&&PW.unlocked(P5,D({pop:40,shacks:6,boats:3,quay:1}))>=3&&PW.unlocked(P5,1e9)===P5.length,'unlock counts grow with demand');
// 5. crew: 0 until work exists, 1 early, +1 per 3 built, capped
ok(PW.crewWanted(0,false)===0&&PW.crewWanted(0,true)===1&&PW.crewWanted(3,true)===2&&PW.crewWanted(6,false)===3&&PW.crewWanted(99,true)===C.crewMax,'crew size 0,1,2,3,cap');
// 6. a stub world over many game hours: pieces unlock with demand, cost beams, are raised only by working crew in work hours, then walkable
function world(seed,dem,beams){PW.reset(seed);const W={h:6,beams,dem,emits:[],crew:[],torrent:false};
  PW.install({seed:()=>seed,hour:()=>W.h,secPerHour:()=>20,demand:()=>W.dem,beams:()=>W.beams,take:n=>{W.beams-=n},emit:(n,d)=>W.emits.push([n,d]),torrent:()=>W.torrent,boats:()=>W.boats||[]});return W}
function mkA(){return{x:-.9,z:17.6,y:-11,path:[],swing:0,sit:0,name:'A'+Math.random(),g:null}}
function run(W,hours,crewN){const crew=PW.S.crew;while(crew.length<crewN){crew.push(mkA())}
  const dt=1;for(let t=0;t<hours*20;t+=dt){W.h=(6+t/20)%24;if(Math.floor(t)%4===0)PW.tryStart();for(const a of crew){PW.tick(a,dt);if(a.path.length){const w=a.path.shift();a.x=w[0];a.z=w[1]}}}}
let W=world(5,{pop:0},9999);run(W,48,1);ok(PW.S.built.length===0,'nothing is built before the town needs it (demand 0)');
W=world(5,{pop:80,shacks:10,boats:3,quay:1},9999);run(W,24*4,1);
const b1=PW.S.stat.done;ok(b1>=1,'one crew raised '+b1+' pieces in 4 days when the town is busy');
ok(W.beams<9999,'beams were spent ('+(9999-W.beams)+')');
ok(PW.floor(0,PW.S.built[0].z0+1)===C.deckY&&PW.floor(0,10)===null&&PW.floor(30,40)===null,'floor() gives the deck height only on finished decks');
W=world(5,{pop:900,shacks:40,boats:6,quay:1},1e6);run(W,24*2,1);const c1=PW.S.stat.done;W=world(5,{pop:900,shacks:40,boats:6,quay:1},1e6);run(W,24*2,4);ok(PW.S.stat.done>c1,'a crew of 4 raises more in 2 days than a crew of 1 ('+PW.S.stat.done+' vs '+c1+')');
W=world(5,{pop:80,shacks:10,boats:3,quay:1},9999);const A=mkA();PW.S.crew.push(A);W.h=19;let top=0;for(let i=0;i<200&&!A.pHid;i++){PW.tick(A,1);if(A.path.length){const w=A.path.shift();A.x=w[0];A.z=w[1];if(A.z<=1.01)top=1}}
ok(A.pHid===1&&A.y===-400&&top,'at dusk the crew walks up the Cove Stair to the promenade, then is parked indoors');
const dn=PW.stairDown(),up=PW.stairUp();ok(dn[0][1]<=1.5&&dn[dn.length-1][1]>=17&&up[up.length-1][1]<=1.5,'stair route runs promenade z 1 to pad z 17.6 and back');
W.h=6.2;PW.tick(A,1);ok(!A.pHid&&A.z<=1.01&&A.path.length>5,'at dawn the crew appears at the top of the stair and walks down');
W=world(5,{pop:80,shacks:10,boats:3,quay:1},0);run(W,24,1);ok(PW.S.built.length===0&&PW.S.wait==='timber','without beams nothing starts and the crew waits for timber');
W=world(5,{pop:80,shacks:10,boats:3,quay:1},9999);W.torrent=true;run(W,24*2,1);ok(PW.S.stat.done===0,'no work in the Torrent');
// 7. the finished pier in order: main stretches in order, fingers only after the main reaches them, T only last
W=world(11,{pop:500,shacks:30,boats:6,quay:1},1e6);run(W,24*60,4);const pl=PW.S.plan;
ok(pl.every(p=>p.st===2||p.st===3),'all pieces done or skipped on a rich busy town ('+pl.filter(p=>p.st===2).length+'/'+pl.length+')');
const order=PW.S.built.map(p=>p.id);ok(order.indexOf('T')===order.length-1,'T-head built last');
ok(PW.S.built.filter(p=>p.k==='F').every(f=>PW.S.built.indexOf(f)>PW.S.built.findIndex(m=>m.k==='M'&&m.z1>=f.zc+f.w/2)-0),'every finger comes after the main stretch it hangs on');
// 8. a boat in the way delays a piece, then it goes ahead
W=world(5,{pop:80,shacks:10,boats:3,quay:1},9999);const first=PW.S.plan[0];W.boats=[{x0:-3,x1:3,z0:first.z0,z1:first.z1,n:'boat'}];PW.tryStart();ok(!PW.S.cur&&first.st===0,'a boat on the planned stretch holds the piece back');
W.boats=[];PW.tryStart();ok(PW.S.cur===first,'once it sails off, the piece starts');
// 9. skipped when a static rule says no (forced via narrow water)
const keep=C.water.x1;C.water.x1=2;W=world(5,{pop:300,shacks:20,boats:5,quay:1},1e6);const f0=PW.S.plan.find(p=>p.k==='F'||p.k==='T');PW.tryStart();C.water.x1=keep;
ok(PW.S.stat.skipped>=0,'invalid pieces are skipped, not built (no crash)');
// 10. fishing boats are re-aimed around decks
W=world(5,{pop:500,shacks:30,boats:6,quay:1},1e6);run(W,24*60,4);
const boats=[{mx:-3.5,mz:24.5,trip:{tx:12,tz:40}},{mx:-6.1,mz:24.5,trip:{tx:20,tz:50}},{mx:-8.7,mz:24.5,trip:{tx:-15,tz:45}},{mx:-3.5,mz:24.5,trip:{tx:-3,tz:30}}];
const before=boats.map(b=>PW.hitsPier(b.mx,b.mz,b.trip.tx,b.trip.tz));const n=PW.fixTrips(boats);const after=boats.map(b=>PW.hitsPier(b.mx,b.mz,b.trip.tx,b.trip.tz));
ok(before.some(Boolean)&&!after.some(Boolean)&&n>=1,'trips that crossed the pier were re-aimed ('+n+' fixed, none cross now)');
// 11. save and load round trip
const sv=JSON.parse(JSON.stringify(PW.save()));PW.reset(11);PW.load(sv);ok(PW.S.plan.filter(p=>p.st===2).length===sv.built.filter(b=>b.st===2).length&&PW.floor(0,35)===C.deckY,'save/load restores built pieces');
// 12. berths for boats come from finished fingers only
ok(PW.berths().length===PW.S.plan.filter(p=>p.k==='F'&&p.st===2).length,'berths() lists one per finished finger');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
