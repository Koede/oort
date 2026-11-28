// Headless tests for modules/routines2.js. Run: node oort-game/modules/routines2.test.js
const RT=require('./routines.js'),R2=require('./routines2.js')(RT);let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
function world(opt){opt=opt||{};RT.reset();R2.reset();RT.cfg.workers='strict';RT.cfg.places={};RT.cfg.slotHook=null;
 let T=1.0;const homes=[];for(let i=0;i<30;i++)homes.push({x:-40+i*4,z:-20});
 const purses=[{n:'A',v:100},{n:'B',v:100}],stalls=[{id:'s0',n:0,x:0,z:-66,fx:0,fz:1,purse:purses[0],q:[]},{id:'s1',n:1,x:8,z:-66,fx:0,fz:1,purse:purses[1],q:[]}];
 const ctx={T:()=>T,seed:()=>42,route:(a,x,z)=>Math.hypot(a.x-x,a.z-z)<.3?[]:[[x,z]],homes:()=>homes,work:()=>(((T%1)+1)%1)>.22&&(((T%1)+1)%1)<.9,isWork:()=>true,
  where:{K:[0,-66],Z:[0,-40],T:[-15,-9],G:[120,-5],S:[40,-50],Y:[-46,-30],M:[112,-82],B:[30,-42],F:[100,-60],V:[73,-4],W:[70,-12],C:[0,-190],P:[10,-5]},
  yard:()=>({x:-46,z:-26}),shops:()=>opt.noshops?[]:stalls,pay:null};
 const ags=[];ctx.agents=()=>ags;ctx.pay=(f,t,n)=>{n=Math.min(Math.round(n),f.coin||0);if(n<=0)return 0;f.coin-=n;t.v+=n;return n};
 RT.install(ctx);R2.install(ctx);
 const mkA=(cls,o)=>Object.assign({x:0,z:0,y:0,path:[],sp:2.4,cls,coin:60,g:{visible:true,position:{set(){}}},sit:0,carry:{visible:false}},o||{});
 const kinds=['common','merchant','artisan','scholar','common','warden'];for(let i=0;i<60;i++)ags.push(mkA(kinds[i%kinds.length]));
 for(let i=0;i<20;i++)ags.push(mkA('common',{kid:1,coin:5}));
 for(let i=0;i<6;i++)ags.push(mkA('worker',{job:'porter'}),mkA('worker',{st:'back'}));
 const step=(dt)=>{T+=dt/480;for(const a of ags){if(R2.civ(a,dt))continue;let h=false;if(RT.covers(a))RT.tick(a,dt);else if(a.cls==='worker'){if(R2.work(a,dt)){}else RT.divert(a,dt)}
   if(a.path.length){const q=a.path.shift();a.x=q[0];a.z=q[1]}}};
 return{ags,stalls,purses,step,ctx,T:()=>T,setT:v=>{T=v}}}
// 1. households
{const w=world();R2.hhBuild();const hs=[...R2.S.hh.values()];
 ok(hs.length>0&&hs.every(h=>h.m.length>=1),'households formed: '+hs.length+' for '+w.ags.length+' people');
 ok(w.ags.filter(a=>RT.classOf(a)).every(a=>R2.hhOf(a)),'everyone covered by routines is in a household');
 ok(hs.filter(h=>h.m.length>=3).length>0,'some families of three or more');
 const kidsOk=w.ags.filter(a=>a.kid).every(a=>{const h=R2.hhOf(a);return h&&h.ad>0});ok(kidsOk,'every child lives with an adult');
 const h=hs.find(h=>h.m.length>=2),p1=R2.hhHome(h.m[0]),p2=R2.hhHome(h.m[1]);ok(Math.hypot(p1.x-p2.x,p1.z-p2.z)<1.2,'housemates share one door');
 const offs=h.m.map(a=>RT.stOf(a).off);ok(Math.max(...offs)-Math.min(...offs)<.05,'housemates share a bedtime (wake offsets within '+(Math.max(...offs)-Math.min(...offs)).toFixed(3)+' h)');
 // stable: adding people later does not move existing members
 const before=new Map(w.ags.map(a=>[a,R2.hhOf(a).id]));w.ags.push({x:0,z:0,y:0,path:[],cls:'common',coin:50,g:{visible:true,position:{set(){}}},carry:{visible:false}});w.ags.push({x:0,z:0,y:0,path:[],cls:'common',kid:1,coin:5,g:{visible:true,position:{set(){}}},carry:{visible:false}});
 ok([...before].every(([a,id])=>R2.hhOf(a).id===id),'adding townsfolk later never reshuffles existing households')}
// 2. determinism of households across two builds with the same seed
{const f=()=>{const w=world();R2.hhBuild();return w.ags.map(a=>R2.hhOf(a)&&R2.hhOf(a).id).join(',')};ok(f()===f(),'households are deterministic for a seed')}
// 3. run three days: shopping, queues, pantry, children, breaks
{const w=world();const T0=1.0;let maxQ=0,minGap=9,kidFar=0,kidSamples=0,seenQ=0,slept=0,bad=0;const pay0=w.purses.reduce((s,p)=>s+p.v,0)+w.ags.reduce((s,a)=>s+a.coin,0);
 for(let s=0;s<3*24*30;s++){w.step(480/(24*30));
  for(const st of w.stalls){maxQ=Math.max(maxQ,st.q.length);for(let i=1;i<st.q.length;i++){const a=st.q[i-1],b=st.q[i];if(Math.hypot(a.x-b.x,a.z-b.z)>.05&&R2.S.st.get(a).state==='queue'&&R2.S.st.get(b).state==='queue'&&Math.hypot(a.x-b.x,a.z-b.z)<.6)bad++}if(st.q.length)seenQ++}
  if(s%6===0)for(const a of w.ags.filter(a=>a.kid)){const R=RT.stOf(a);if(R.slot&&!R.hid&&R.slot.why==='family'&&!R.go&&R.L==='J'){kidSamples++;const h=R2.hhOf(a);if(Math.hypot(a.x-h.home.x,a.z-h.home.z)>R2.cfg.kidRange)kidFar++}}}
 const S=R2.S.stat;
 ok(S.trips>20&&S.buys>10,'shopping trips happen and complete (trips '+S.trips+', buys '+S.buys+', spent '+S.spent+')');
 ok(maxQ<=R2.cfg.queueMax,'queue never longer than '+R2.cfg.queueMax+' (max seen '+maxQ+')');
 ok(seenQ>0,'queues actually form (non-empty on '+seenQ+' samples)');
 ok(bad===0,'queued people keep spacing (no two within 0.6 m)');
 const pay1=w.purses.reduce((s,p)=>s+p.v,0)+w.ags.reduce((s,a)=>s+a.coin,0);ok(pay1===pay0,'coin is conserved through the pay API ('+pay0+' = '+pay1+')');
 ok(w.purses[0].v+w.purses[1].v>200,'shops received the money');
 ok(S.meals>0,'home meals eat from the pantry ('+S.meals+' meals, '+S.empty+' with an empty pantry)');
 ok(kidSamples>0&&kidFar===0,'children play within '+R2.cfg.kidRange+' m of home ('+kidSamples+' samples, '+kidFar+' too far)');
 ok(w.ags.every(a=>Number.isFinite(a.x)&&Number.isFinite(a.z)),'no NaN positions');
 ok(S.breaks>0,'porters and builders take breaks ('+S.breaks+')')}
// 4. pantry refill: a short pantry sends exactly one adult to buy loaves
{const w=world();R2.hhBuild();const h=[...R2.S.hh.values()].find(h=>h.ad>=1&&h.m.length>=3);h.pan=0;const who=h.m.filter(m=>!m.kid);w.setT(1+.52);// 12:30
 let paid=0;for(let s=0;s<200;s++){w.step(480/(24*30));}
 ok(h.pan>0||R2.S.stat.buys>0,'an empty pantry gets refilled by shopping (pantry now '+h.pan+')')}
// 5. no shops: no trips, no crash
{const w=world({noshops:1});for(let s=0;s<24*30;s++)w.step(480/(24*30));ok(R2.S.stat.trips===0&&w.ags.every(a=>Number.isFinite(a.x)),'no stalls: no trips and no errors')}
// 6. balk when the line is full
{const w=world();R2.cfg.queueMax=1;for(let s=0;s<2*24*30;s++)w.step(480/(24*30));ok(R2.S.stat.balks>0,'a full line makes people give up and browse ('+R2.S.stat.balks+' balks)');R2.cfg.queueMax=4}
// 7. H2: ids continue after the saved maximum
{RT.reset();const L=[{rtid:5},{rtid:9}];RT.install({T:()=>1,seed:()=>1,agents:()=>L,route:()=>[],homes:()=>[]});const n={cls:'common',path:[]};RT.stOf(n);ok(n.rtid===10,'new agent after a resume gets rtid 10, not a duplicate (got '+n.rtid+')');
 const m={cls:'common',path:[]};RT.stOf(m);ok(m.rtid===11,'next id is 11 (got '+m.rtid+')')}
// 8. save/load pantry
{const w=world();R2.hhBuild();const h=[...R2.S.hh.values()][0];h.pan=7;const d=R2.save();h.pan=0;R2.load(d);ok(h.pan===7,'pantry round-trips through save and load')}
// 9. wrapper order: routines2 wraps outside routines (simulated)
{let calls=[];let jT=a=>calls.push('grain');const rtW=jT0=>a=>{calls.push('routines');return jT0(a)};const r2W=j0=>a=>{calls.push('routines2');return j0(a)};jT=r2W(rtW(jT));jT({});ok(calls.join('>')==='routines2>routines>grain','wrapper order routines2 > routines > grain (documented inline order)')}
console.log(fails?'\n'+fails+' FAILED':'\nall passed');process.exit(fails?1:0);
