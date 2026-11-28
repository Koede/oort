// perfguard.js (27 Nov 2026): soft population and building caps, plus automatic detail scaling, so an open-ended city stays playable.
// Forest chose BOTH: a soft cap (arrivals and new lots thin out, nobody is removed) AND detail scaling (far people and glow get cheaper
// when the frame rate drops). Soft start 300 people (his card answer); the cap moves between 60% and 100% of that with measured load.
// Everything is measured (frame ms, draw calls, triangles, people, lots, pool fill). Knobs live in PG and OORT_PG.set(k,v); saved in localStorage 'oort.pg'.
// Needs globals: agents, lots, H, B, G, PP, LB, R, WORLD_SEED, day, OORT (all typeof-guarded). View scaling never touches the sim.
// Cap decisions are deterministic for a seed (hash of WORLD_SEED, count, day); only the load shrink (capK) depends on the machine.
const PG={on:1,adapt:1,popSoft:300,popHard:450,lotSoft:90,lotHard:140,floor:.08,
 targetMs:28,minD:.4,d:1,capK:1,capMin:.6,ms:16,p:0,calls:0,tris:0,t:0,acc:0,hot:0,cool:0,
 farMax:70,farMin:24,haloMax:4000,res:1,resMin:.6,pr0:0,rs:1,pool:1,poolMax:150000,fake:0,fakeP:0,gate:{pop:0,lot:0,ok:0},grown:[]};
try{const s=JSON.parse(localStorage.getItem('oort.pg')||'{}');for(const k in s)if(k in PG&&typeof PG[k]==='number')PG[k]=s[k]}catch(e){}
function pgSave(){try{const o={};for(const k of['on','adapt','popSoft','popHard','lotSoft','lotHard','targetMs','res','minD'])o[k]=PG[k];localStorage.setItem('oort.pg',JSON.stringify(o))}catch(e){}}
function pgHash(a,b,c){let h=2166136261>>>0;const s=String(typeof WORLD_SEED!=='undefined'?WORLD_SEED:0)+'|'+a+'|'+b+'|'+c;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,1274126177);h^=h>>>16;return(h>>>0)/4294967296}
// 1 below the soft number, falling to PG.floor at the hard number, never 0 (the city keeps growing, slowly)
function pgAccept(n,soft,hard){const s=soft*PG.capK,h=Math.max(s+1,hard*PG.capK);if(n<s)return 1;return Math.max(PG.floor,1-(1-PG.floor)*Math.min(1,(n-s)/(h-s)))}
// arrivals: call before a person is added. Returns true to let them in. salt separates callers on the same day.
function pgArrive(salt){if(!PG.on)return true;const n=agents.length,d=typeof day==='number'?day:0,ok=pgHash('pop',n,d+':'+(salt||0))<pgAccept(n,PG.popSoft,PG.popHard);PG.gate.pop+=ok?0:1;PG.gate.ok+=ok?1:0;return ok}
// the old hard ceiling (160 in dawn) becomes this: how many people the dawn arrival loop may fill up to
function pgPopCap(){return PG.on?Math.ceil(PG.popHard*PG.capK):1e9}
// new building sites: call at the top of startLot for non-fixed sites
function pgLotOK(){if(!PG.on)return true;const n=lots.length,d=typeof day==='number'?day:0,ok=pgHash('lot',n,d)<pgAccept(n,PG.lotSoft,PG.lotHard);if(!ok)PG.gate.lot++;return ok}
// an InstancedMesh pool that is filling up gets bigger buffers (open-ended land: the city must not hit a fixed brick ceiling)
function pgGrowPool(m,name){if(!PG.pool||!m||!m.cap||m.count<m.cap*.7||m.cap>=PG.poolMax)return false;const nc=Math.min(PG.poolMax,Math.ceil(m.cap*1.6)),oa=m.instanceMatrix.array,oc=m.instanceColor.array;
 const na=new Float32Array(nc*16),nco=new Float32Array(nc*3);na.set(oa);nco.set(oc);
 const A=new THREE.InstancedBufferAttribute(na,16),C=new THREE.InstancedBufferAttribute(nco,3);A.setUsage(m.instanceMatrix.usage);m.instanceMatrix=A;m.instanceColor=C;
 A.needsUpdate=C.needsUpdate=true;m.cap=nc;m.full=0;m.d0=1e9;PG.grown.push([name,nc]);return true}
// dynamic resolution: only moves in steps and only while the load is high, never below PG.resMin of the starting ratio
function pgRes(){if(!PG.res||typeof R==='undefined')return;if(!PG.pr0)PG.pr0=R.getPixelRatio();const want=PG.pr0*Math.max(PG.resMin,Math.min(1,.55+PG.d*.5)),q=Math.round(want*8)/8;
 if(Math.abs(q-R.getPixelRatio())>=.124){R.setPixelRatio(q);PG.rs=q/PG.pr0}}
function pgApply(){const d=PG.d;
 if(typeof PP!=='undefined')PP.far=Math.round(PG.farMin+(PG.farMax-PG.farMin)*Math.min(1,(d-PG.minD)/(1-PG.minD)));
 pgRes()}
function pgStep(dt){if(!PG.on)return;const now=performance.now(),w=Math.min(250,Math.max(1,now-(PG.t||now)));PG.t=now;
 PG.ms+=(w-PG.ms)*Math.min(1,dt*2);if(!PG.last)PG.last=now;const step=(now-PG.last)/1000;if(step<.5)return;PG.last=now;
 if(typeof R!=='undefined'&&R.info){PG.calls=R.info.render.calls;PG.tris=R.info.render.triangles}
 const lbc=typeof LB!=='undefined'?LB.calls:400,lbt=typeof LB!=='undefined'?LB.tris:2e6;
 PG.p=PG.fake?PG.fakeP:Math.max(PG.ms/PG.targetMs,PG.calls/(lbc*1.4),PG.tris/(lbt*1.4));
 if(PG.adapt){
  if(PG.p>1.05)PG.d*=Math.exp(-.5*step*Math.min(2,PG.p));else if(PG.p<.85)PG.d*=Math.exp(.15*step);
  PG.d=Math.min(1,Math.max(PG.minD,PG.d));
  if(PG.p>1.1&&PG.d<=PG.minD+.02){PG.hot+=step;PG.cool=0}else if(PG.p<.7){PG.cool+=step;PG.hot=0}else{PG.hot=0}
  if(PG.hot>20){PG.capK=Math.max(PG.capMin,PG.capK*.92);PG.hot=0}   // sustained overload even at lowest detail: the soft cap shrinks
  if(PG.cool>30){PG.capK=Math.min(1,PG.capK*1.04);PG.cool=0}}
 pgApply();
 if(typeof H!=='undefined'){pgGrowPool(H,'H');pgGrowPool(B,'B');pgGrowPool(G,'G')}}
function pgLine(){return'detail '+PG.d.toFixed(2)+'  cap '+Math.round(PG.popSoft*PG.capK)+'  '+(typeof agents!=='undefined'?agents.length:0)+' ppl  '+(typeof lots!=='undefined'?lots.length:0)+' lots'}
function pgSet(k,v){if(k in PG){PG[k]=v;pgSave();return true}return false}
function pgReport(){return{d:PG.d,capK:PG.capK,p:PG.p,ms:PG.ms,calls:PG.calls,tris:PG.tris,people:agents.length,lots:lots.length,popCap:Math.round(PG.popSoft*PG.capK),pools:{H:H.count+'/'+H.cap,B:B.count+'/'+B.cap,G:G.count+'/'+G.cap},grown:PG.grown.slice(),gate:Object.assign({},PG.gate),far:PP.far,pr:R.getPixelRatio()}}
// pgStep(dt) is called from the game's frame() right after lodTick(); see perf.ADOPT.md
window.OORT_PG={PG,set:pgSet,arrive:pgArrive,popCap:pgPopCap,lotOK:pgLotOK,report:pgReport,growPool:pgGrowPool,line:pgLine,hash:pgHash,accept:pgAccept};
