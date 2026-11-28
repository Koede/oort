// node oort-game/modules/gulls.test.js
// Headless checks of the gull logic (no THREE needed): counts by hour, season and weather; circling in the height band;
// heading along the path; no jumps across landing and takeoff; one gull per perch; scare; hush.
const fs=require('fs'),path=require('path'),vm=require('vm');
let fails=0,n=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};

const src=fs.readFileSync(path.join(__dirname,'gulls.js'),'utf8');
const ctx=vm.createContext({console,Math,Set,Object,Array,Number});
vm.runInContext(src,ctx);
const run=s=>vm.runInContext(s,ctx);
run('GLS.seed=20261126');

// 1. rng: deterministic, in [0,1)
{const a=run('(()=>{const r=glsRng(42);return [r(),r(),r(),r()]})()'),b=run('(()=>{const r=glsRng(42);return [r(),r(),r(),r()]})()');
 ok(JSON.stringify(a)===JSON.stringify(b),'rng repeats for one seed');
 const xs=run('(()=>{const r=glsRng(7);const o=[];for(let i=0;i<2000;i++)o.push(r());return o})()');
 ok(xs.every(v=>v>=0&&v<1),'rng in [0,1)');
 const mean=xs.reduce((s,v)=>s+v,0)/xs.length;ok(Math.abs(mean-.5)<.03,'rng mean near .5 '+mean);}

// 2. counts: night empty, midday quieter than morning, rain fewer than clear, low capped, never above the cap
const cnt=(o,low)=>run(`glsCount(${JSON.stringify(o)},${low?1:0})`);
ok(cnt({hour:3,month:5,wx:'clear'})===0,'no gulls at 03:00');
ok(cnt({hour:21,month:5,wx:'clear'})===0,'no gulls at 21:00');
ok(cnt({hour:10,month:5,wx:'clear'})>cnt({hour:12.5,month:5,wx:'clear'}),'midday quieter than morning');
ok(cnt({hour:10,month:5,wx:'rain'})<cnt({hour:10,month:5,wx:'clear'}),'rain has fewer gulls');
ok(cnt({hour:10,month:5,wx:'clear'},true)<=4,'low cap is 4');
{let worst=0;for(let h=0;h<24;h+=.25)for(let m=0;m<12;m++)for(const w of['clear','haze','mist','overcast','rain','downpour'])worst=Math.max(worst,cnt({hour:h,month:m,wx:w}));
 ok(worst<=12,'never above MAX '+worst);}
ok(cnt({hour:10,month:0,wx:'clear'})<cnt({hour:10,month:5,wx:'clear'}),'winter has fewer than high summer');

// helper: a pure world with flat ground, boats-free, given perches
const world=(perchList,quiet)=>{run(`GLS.claims={};GLS.perches=${JSON.stringify(perchList)};GLS.quietT=${quiet?1e9:0}`);
  run('globalThis.__env={ground:()=>0,perches:GLS.perches,quiet:GLS.quietT>0}');
  return run('__env')};
const mkGulls=k=>run(`(()=>{const o=[];for(let i=0;i<${k};i++){const g=glsNewGull(i);g.active=1;g.vis=1;g.nextTry=0;o.push(g)}return o})()`);
// run gulls in the sim world and sample each step
const sim=(gulls,secs,dt,onStep)=>{const env=world(run('GLS.perches'),false);
  for(let t=0;t<secs;t+=dt){env.quiet=run('GLS.quietT>0');
    for(const g of gulls){ctx.__g=g;ctx.__env=env;ctx.__dt=dt;vm.runInContext('glsStep(__g,__dt,__env)',ctx)}
    if(onStep)onStep(t)}};

// 3. circling stays in the height band and stays near its circle; no NaN
{const gulls=mkGulls(10);let lo=1e9,hi=-1e9,bad=0;
 for(const g of gulls)g.nextTry=1e9;   // no landings in this check
 sim(gulls,600,1/30,()=>{for(const g of gulls){if(!isFinite(g.x)||!isFinite(g.y)||!isFinite(g.z))bad++;if(g.mode==='glide'){lo=Math.min(lo,g.y);hi=Math.max(hi,g.y)}}});
 ok(bad===0,'no NaN while circling');
 ok(lo>=10&&hi<=36,`circling height in band ${lo.toFixed(1)}..${hi.toFixed(1)}`);}

// 4. heading follows the path (finite difference on one gull, glide only)
{const g=mkGulls(1)[0];g.nextTry=1e9;const env=world([],false);const dt=1/30;let worst=0,prev=null;
 for(let t=0;t<120;t+=dt){ctx.__g=g;ctx.__env=env;ctx.__dt=dt;vm.runInContext('glsStep(__g,__dt,__env)',ctx);
   if(prev&&t>1&&g.mode==='glide'){const vx=g.x-prev[0],vz=g.z-prev[2];const want=Math.atan2(vx,vz);let d=Math.abs(Math.atan2(Math.sin(g.yaw-want),Math.cos(g.yaw-want)));worst=Math.max(worst,d)}
   prev=[g.x,g.y,g.z]}
 ok(worst<.05,'heading matches motion '+worst.toFixed(3));}

// 5. continuity across landing, perching and takeoff: no step longer than 0.6 m at 30 Hz
{const perches=[{id:'p1',x:-2,y:1.1,z:24},{id:'p2',x:2,y:1.1,z:24},{id:'p3',x:0,y:1.1,z:20}];
 const gulls=mkGulls(6);for(const g of gulls)g.nextTry=0;
 const last=new Map();let maxStep=0,maxAt='';let modes=new Set();let perchedOK=true;const claimsOK=[];
 const env=world(perches,false);
 for(let t=0;t<900;t+=1/30){
   for(const g of gulls){ctx.__g=g;ctx.__env=env;ctx.__dt=1/30;vm.runInContext('glsStep(__g,__dt,__env)',ctx);
     modes.add(g.mode);
     const p=last.get(g.id);if(p){const d=Math.hypot(g.x-p[0],g.y-p[1],g.z-p[2]);if(d>maxStep){maxStep=d;maxAt=g.mode}}
     last.set(g.id,[g.x,g.y,g.z]);
     if(g.mode==='perch'){const q=perches.find(z=>z.id===g.perch.id);if(Math.hypot(g.x-q.x,g.y-q.y,g.z-q.z)>1e-9)perchedOK=false}
   }
   // one gull per perch, and claims match the gulls that hold them
   const holders={};for(const g of gulls)if(g.perch&&(g.mode==='perch'||g.mode==='approach')){holders[g.perch.id]=(holders[g.perch.id]||0)+1}
   for(const k in holders)if(holders[k]>1)claimsOK.push(k);
 }
 ok(maxStep<.6,`no jump over 0.6 m per step (max ${maxStep.toFixed(2)} in ${maxAt})`);
 ok(modes.has('approach')&&modes.has('perch')&&modes.has('takeoff'),'all of approach, perch, takeoff happened '+[...modes].join(','));
 ok(perchedOK,'perched gulls sit exactly on their perch');
 ok(claimsOK.length===0,'never two gulls on one perch');}

// 6. scare: climbs well above the circle in a few seconds, flies off, then settles back
{const g=mkGulls(1)[0];g.nextTry=1e9;const env=world([],false);const dt=1/30;
 for(let t=0;t<10;t+=dt){ctx.__g=g;ctx.__env=env;ctx.__dt=dt;vm.runInContext('glsStep(__g,__dt,__env)',ctx)}
 const y0=g.y;g.fear=10;let maxY=y0;
 for(let t=0;t<4;t+=dt){ctx.__g=g;ctx.__env=env;ctx.__dt=dt;vm.runInContext('glsStep(__g,__dt,__env)',ctx);maxY=Math.max(maxY,g.y)}
 ok(maxY-y0>15,'scared gull climbs '+(maxY-y0).toFixed(1)+' m');
 for(let t=0;t<40;t+=dt){ctx.__g=g;ctx.__env=env;ctx.__dt=dt;vm.runInContext('glsStep(__g,__dt,__env)',ctx)}
 ok(g.fear===0&&g.boost<1,'fear and climb settle within 40 s, boost '+g.boost.toFixed(2));}

// 7. hush: while quiet nobody starts a landing
{const gulls=mkGulls(6);for(const g of gulls)g.nextTry=0;let approaches=0;
 const env={ground:()=>0,perches:[{id:'p1',x:-2,y:1.1,z:24},{id:'p2',x:2,y:1.1,z:24}],quiet:true};
 for(let t=0;t<120;t+=1/30)for(const g of gulls){ctx.__g=g;ctx.__env=env;ctx.__dt=1/30;vm.runInContext('glsStep(__g,__dt,__env)',ctx);if(g.mode==='approach')approaches++}
 ok(approaches===0,'no landings while quiet');}

// 8. perched gull leaves when told to fly (not active), and frees its perch
{const perches=[{id:'pp',x:0,y:1.1,z:24}];const g=mkGulls(1)[0];g.nextTry=0;const env={ground:()=>0,perches,quiet:false};
 run('GLS.claims={}');
 for(let t=0;t<60;t+=1/30){ctx.__g=g;ctx.__env=env;ctx.__dt=1/30;vm.runInContext('glsStep(__g,__dt,__env)',ctx);if(g.mode==='perch')break}
 ok(g.mode==='perch','gull reached a perch');
 g.active=0;ctx.__g=g;ctx.__env=env;ctx.__dt=1/30;vm.runInContext('glsStep(__g,__dt,__env)',ctx);
 ok(g.mode==='takeoff'&&run('GLS.claims["pp"]')===undefined,'perched gull leaves and frees the perch when inactive');}

console.log(`${n-fails}/${n} gull checks passed`);
if(fails)process.exit(1);
