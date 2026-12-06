# adopt group: tall (modules/tall.js). Hanging Streets batch 7a: houses and shops grow taller, up to 5 storeys. See modules/tall.ADOPT.md.
# Wires: patches blueprint()'s floor count to honour L.tallF, wraps blueprint (L.storeys, jetty timbers, old-floors-first piece order), wraps complete()
# (a finished extra storey fires OORT 'tall.grown'), a dawn hook picks at most one house to raise (population, stand time, ambition, neighbours or cliff, household purse),
# a save section 'tall' (order 19, before lots) remembers which lots were regrown so a load rebuilds them at the right height.
# Inlined just before the seed-the-city marker so seeded houses get their jetty timbers too. One IIFE; top-level names: TALL (the pure module). Globals: window.__TALL.
import os
_tj=os.environ.get('TALL_JS','/mnt/project-files/oort-game/modules/tall.js')
rep("f=kind==='dome'?1:1+(rnd()<.5?1:0)","f=kind==='dome'?1:Math.max(L.tallF|0,1+(rnd()<.5?1:0))")
rep("if(!OORT.save.resuming){\n// the old trails","""
// ---------- adopt group: tall (tall.js): houses and shops grow taller ----------
"""+open(_tj,encoding='utf8').read()+r"""
(function(){
const TL={pend:{},n:0},CF=TALL.CFG;
const seedS=()=>String(typeof WORLD_SEED!=='undefined'?WORLD_SEED:'');
const say_=s=>{try{if(!fast&&typeof log==='function')log(s)}catch(e){}};
// 1. every generic hall: record its storeys, add the jetty timbers, and (for a regrown lot) put the old floors first so only the new storey and roof are built
{const bp0=blueprint;blueprint=function(L,kind){
  if(kind==='hall'){const P=TL.pend[TALL.key(L)];if(P){L.tallF=P.f;L.tallF0=P.f0}}
  const r=bp0(L,kind);
  try{if(kind==='hall'&&L.kind==='hall'&&L.ps&&L.ps.length&&L.ps[0].st===undefined&&!L.door&&L.shape&&L.shape[0]===0&&L.wt){
    const f=Math.max(1,Math.round((L.wt-.4)/TALL.FH));L.storeys=f;L.jetty=0;
    if(f>=2){const J=TALL.jettyPieces(L,f,seedS());let at=L.ps.length;while(at>0&&(L.ps[at-1].strike||L.ps[at-1].ph===6))at--;L.ps.splice(at,0,...J)}
    if(L.tallF0!=null&&L.tallF0<f){const pr=TALL.partition(L.ps,L,L.tallF0);L.ps=pr.ps;L.tallNOld=pr.old.length}else delete L.tallNOld}}catch(e){console.warn('tall blueprint',e)}
  return r}}
// 2. a finished extra storey: fire the event, restore the pacing clock, set the cooldown
{const c0=complete;complete=function(L,a,all){const up=L&&L.tallUp,ld=lots.lastDone,arr=L&&L.ps;c0(L,a,all);
  // bakeslice fuses the mesh a few frames later, but exAdd (wire-exterior) reads L.ps then, and complete() has already swapped it for {length}: no plaster, dark walls.
  // Keep the piece array on the lot until that queued job is done.
  if(!all&&Array.isArray(arr)&&typeof BKS!=='undefined'){const job=BKS.q.find(j=>j.L===L);if(job&&!Array.isArray(L.ps)){L.ps=arr;const g0=job.g;job.g=(function*(){try{yield*g0}finally{L.ps={length:arr.length}}})()}}
  if(up&&L.done){L.tallUp=false;L.storeys=L.tallF;L.tallWait=T+TALL.waitAfter(L,seedS(),L.tallF+1);if(ld!==undefined)lots.lastDone=ld;TL.pend[TALL.key(L)]={f:L.tallF,f0:L.tallF};
    try{OORT.emit('tall.grown',L)}catch(e){}say_(`Day ${day}: <b>${L.name}</b> now stands ${L.storeys} storeys high.`)}}}
// 3. raise one house by a storey. Rebuilds the blueprint on a COPY from the lot's own seed first, so a failure leaves the house exactly as it was.
function growLot(L,target,o){o=o||{};if(!L||!L.done||L.tallUp||L.kind!=='hall'||!L.ex||L.bseed==null||L.im||!L.mesh)return false;   // not while the fused mesh is still queued (bakeslice)
  const f0=TALL.storeysOf(L),k=TALL.key(L),was=TL.pend[k],name=L.name;if(target!==f0+1)return false;
  TL.pend[k]={f:target,f0};const C=Object.assign({},L),s0=seed;let bad=true;
  try{delete C.ex;delete C.anchors;C.mesh=null;SV_BSEED=L.bseed;blueprint(C,'hall');bad=!(C.ps&&C.ps.length&&C.wt&&Math.abs(C.wt-(.4+target*TALL.FH))<.01&&C.tallNOld>0&&C.ex)}
  catch(e){console.warn('tall regrow',e)}finally{SV_BSEED=null;seed=s0}
  if(bad){if(was)TL.pend[k]=was;else delete TL.pend[k];const i=blk.indexOf(C.b);if(i>=0)blk.splice(i,1);return false}
  const oldB=L.b,oa=L.anchors,i=blk.indexOf(oldB);if(i>=0)blk.splice(i,1);
  if(L.mesh){scene.remove(L.mesh);L.mesh.traverse(q=>{if(q.geometry&&q.geometry!==GB&&q.geometry.dispose)q.geometry.dispose()});L.mesh=null}
  Object.assign(L,C);L.name=name;L.b.off=false;L.active=true;L.done=false;L.tallUp=true;L.tallF=target;L.tallF0=f0;L.startDay=day;built--;
  L.scaf=inst(GB,MSC,L.nsc+4,1);
  // keep the glass instance links of the windows that were already built (their instances live on in the shared glass pool)
  if(oa&&oa.windows&&L.anchors&&L.anchors.windows)for(const w of L.anchors.windows){const q=oa.windows.find(v=>Math.hypot(v.x-w.x,v.y-w.y,v.z-w.z)<.3);if(q&&q.glass>=0)w.glass=q.glass}
  const sd=seed,fs=fast;fast=true;try{for(let n=0;n<L.tallNOld;n++){const p=L.ps[n];if(p.g){L.placed++;continue}place(L,p,null)}}finally{fast=fs;seed=sd}
  L.n=L.tallNOld;need(L,!!o.free);TL.n++;
  say_(`Day ${day}: the household at <b>${L.name}</b> are raising a ${target===3?'third':target===4?'fourth':target===5?'fifth':'second'} storey. The roof comes off and the scaffold goes up.`);
  return true}
// 4. dawn: at most one house starts a new storey
const near=L=>{const out=[];for(const Q of lots){if(Q===L||!Q.done)continue;const d=Math.hypot(Q.x-L.x,Q.z-L.z);if(d>CF.neighbourR)continue;
  out.push({d,storeys:Q.kind==='hall'?TALL.storeysOf(Q):Q.kind==='dome'?1:Math.max(1,Math.round(((Q.hgt||4)-.4)/TALL.FH))})}return out};
const backRise=L=>{const dx=Math.sin(L.rot),dz=Math.cos(L.rot);let m=-1e9;for(const d of[L.rad+1.5,L.rad+3.5]){const h=hAt(L.x-dx*d,L.z-dz*d);if(h>m)m=h}return m-(L.lo!=null?L.lo:L.y)};
const heads=()=>agents.filter(a=>!a.shanty&&a.cls!=='queen'&&a.cls!=='guide'&&!a.lot);
function payFor(L,target,o){if(o&&o.free)return true;if(typeof EC==='undefined'||!EC)return true;const td=Math.round(TALL.cost(target))*DR,hs=heads();let who=null;
  if(hs.length){const a=hs[TALL.hash(seedS(),TALL.key(L),'head')%hs.length];if(gv(a)>=td)who=a}
  if(!who&&EC.hearth&&EC.hearth.v>td*8)who=EC.hearth;if(!who)return false;return pay(who,EC.till.sawpit||EC.chest,td,'tall',0)===td}
OORT.on('dawn','tall',()=>{try{if(!lots.seeded)return;
  for(const L of lots)if(L.done&&L.kind==='hall'&&L.tallSeen==null)L.tallSeen=T;
  if(typeof H!=='undefined'&&H.count>H.cap-9000)return;
  const grow=lots.filter(l=>l.tallUp&&!l.done).length,rising=lots.filter(l=>l.active&&!l.done).length;if(grow>=CF.maxGrowing||rising>=CF.maxRising)return;
  if(agents.length-lots.filter(l=>l.kind==='hall').length*6>CF.maxShort)return;   // homes first: while the town is short of roofs the builders build those
  const ctx={pop:agents.length,T,seed:seedS(),near,backRise},c=[];
  for(const L of lots){const t=TALL.desire(L,ctx);if(t)c.push({L,t,s:TALL.h01(seedS(),TALL.key(L),'pick',t)})}
  c.sort((a,b)=>b.s-a.s);let started=0;
  for(const q of c){if(started>=CF.perDawn)break;if(!payFor(q.L,q.t))continue;if(growLot(q.L,q.t))started++}
 }catch(e){console.warn('tall dawn',e)}},{order:69});
// 5. save: which lots were regrown (read BEFORE the lots section so the rebuilt blueprint has the right height)
if(OORT.save&&OORT.save.register)OORT.save.register('tall',{version:1,order:19,save:()=>({pend:JSON.parse(JSON.stringify(TL.pend))}),load:d=>{TL.pend=(d&&d.pend)||{}},migrate:{0:()=>({pend:{}})}});
// QA: raise n finished halls to `to` storeys right now (nearest the plaza first, ignoring purse and ambition), work done instantly
const flushBake=()=>{if(typeof BKS==='undefined')return;let g=0;while(BKS.q.length&&g++<1e5){const j=BKS.q[0],r=j.g.next();if(r.done){BKS.q.shift();BKS.n++}}};
const layPart=(L,fr)=>{const fs=fast;fast=true;const sd=seed;try{const to=L.tallNOld+Math.floor((L.ps.length-L.tallNOld)*fr);while(L.tallUp&&!L.done&&L.n<to&&L.n<L.ps.length-1)place(L,L.ps[L.n++],null)}finally{fast=fs;seed=sd}};
const finishLot=L=>{const fs=fast;fast=true;try{while(L.tallUp&&!L.done&&L.n<L.ps.length)place(L,L.ps[L.n++],null);return null}catch(e){return String(e&&e.stack||e)}finally{fast=fs}};
const finishNow=(n,to)=>{const out=[];const c=lots.filter(L=>L.done&&L.kind==='hall'&&L.ex&&L.bseed!=null&&!L.door).sort((a,b)=>Math.hypot(a.x,a.z+66)-Math.hypot(b.x,b.z+66));
  for(const L of c){if(out.length>=n)break;let ok=false;while(TALL.storeysOf(L)<(to||3)){const t=TALL.storeysOf(L)+1;if(!growLot(L,t,{free:true}))break;
    const er=finishLot(L);flushBake();if(er){console.warn('tall finish',er);break}ok=true}
    if(ok)out.push(L)}return out};
window.__TALL={TALL,TL,growLot,layPart,finishLot,flushBake,finishNow,near,backRise,payFor,get growing(){return lots.filter(l=>l.tallUp&&!l.done)},get tall(){return lots.filter(l=>l.kind==='hall'&&TALL.storeysOf(l)>=3)}};
})();
"""+"if(!OORT.save.resuming){\n// the old trails")
