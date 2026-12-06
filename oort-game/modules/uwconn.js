// ---------- uwconn.js: connectors for the Hanging Streets (Batch 4, 3 Dec 2026) ----------
// Design: "The Hanging Streets: Oort's vertical city" (claude.ai artifact 4s6wjqp8idUB1isdcjTZwU), "Stair and ladder nodes":
//   "A cluster of linked balconies with no way down gets a connector, chosen by traffic: ladder (cheap, slow), outside timber stair (normal),
//    spiral stair tower (900 dr), or a hoist basket where a cliff face is close. The first connector appears beside the busiest lower path."
// Pure module (no THREE, no DOM, no Math.random): reads the layered path grid (modules/upperwalk.js, UPW) through snapshot(), scores need, finds sites,
// builds records and the model pieces. The game glue is src/adopt/uwconn.py. Every number is a tuning guess (TG) in CFG.
// Node: module.exports for uwconn.test.js.
const UWC=(function(){
'use strict';
const PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v;
function hash(s){s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const h01=s=>hash(s)/4294967296;
const CFG={
 minPop:18,          // first hour quiet: nothing grows before the town has 18 people
 maxSites:2,         // connector sites at once (Batch 3 link builders share the two-builder budget through window.__HS_BUSY)
 first:.8,           // demand a cluster needs before it gets its first way down
 more:.9,            // demand above capacity that asks for another connector
 upgrade:1.5,        // demand at which a cluster served only by ladders asks for a stair (or a traffic of .5 beside the ladder)
 space:3.2,          // metres between a new connector and an existing one (feet or tops)
 trafficScale:55,    // same scale as balcony.js crowdScale: wear tread of 55 is a fully busy lane
 slope:1.5,          // horizontal run per metre of rise on a stair
 kinds:{
  ladder:{cap:1,  cost:[20,20],         days:[.3,.3],        stages:['rails','rungs']},
  stair: {cap:2.5,cost:[40,50,30],      days:[.5,.7,.4],     stages:['stringers','treads','rails']},
  hoist: {cap:3,  cost:[100,160],       days:[.8,1],         stages:['frame','basket']},
  spiral:{cap:5,  cost:[300,350,250],   days:[1.4,1.6,1.2],  stages:['foundation','shaft','stair']}},
 // site limits (rise in metres between the foot and the top)
 ladder:{min:2.2,max:5.4},stair:{min:2.2,max:4.8},hoist:{min:3,max:19,cliff:3.5},spiral:{min:2.6,max:4.8,maxTall:19,R:1.85,r:1.05,turns:1.25,perTurn:2.9,flat:.7},
 // batch 7: a cluster on level 2 to 5 is reached by a ladder from a reachable deck one level below; failing that, where the town is rich,
 // a hoist on a cliff face or a tall spiral tower straight from the Floor (any rise up to maxTall)
 spiralDemand:5,hoistDemand:2.2,
 weatherDays:30,shift:[.06,.10]   // new timber is 6 to 10 percent fresher than the house beside it; weathers over this many game days
};
const STAGES=k=>CFG.kinds[k].stages;
// ---------- the graph: components of the Overwalk ----------
// snapshot(UPW): connected pieces of decks on one layer (the deck edges), what each holds, and which already have a way down (a connector chain to the Floor).
function snapshot(U){const S=U.st;if(S.dirty)U.build();const N=S.N,NC=S.P.length,par=new Int32Array(N);for(let i=0;i<N;i++)par[i]=i;
 const find=a=>{while(par[a]!==a){par[a]=par[par[a]];a=par[a]}return a};
 for(let k=0;k<N;k++)for(let e=S.H[k];e>=0;e=S.EN[e])if(S.EK[e]===0&&S.ET[e]>=NC){const a=find(k),b=find(S.ET[e]-NC);if(a!==b)par[Math.max(a,b)]=Math.min(a,b)}
 const by=new Map();for(let k=0;k<N;k++){const r=find(k);let c=by.get(r);if(!c)by.set(r,c={root:r,L:S.L[k],nodes:[],owners:new Set(),decks:[],len:0,gal:false,reach:false,cap:0,conns:[],kinds:[],key:''});c.nodes.push(k)}
 for(const d of U.decks.values()){if(d.closed)continue;const k=U.nearest(d.pts[0][0],d.pts[0][1],d.pts[0][2],d.level,1.2);if(k<0)continue;const c=by.get(find(k));if(!c)continue;
  c.decks.push(d.id);if(d.owner!=null||d.kind==='balcony')c.owners.add(d.owner==null?d.id:d.owner);for(let i=1;i<d.pts.length;i++)c.len+=Math.hypot(d.pts[i][0]-d.pts[i-1][0],d.pts[i][1]-d.pts[i-1][1]);
  if(d.kind==='gallery'||d.kind==='plank'||d.kind==='rope')c.gal=true}
 const comps=Array.from(by.values());for(const c of comps)c.key=c.decks.slice().sort()[0]||('n'+c.root);
 const cmap=new Map();for(const c of comps)for(const k of c.nodes)cmap.set(k,c);
 const cl=[];for(const q of S.cl){const up=cmap.get(q.ts-NC),dn=q.fs>=NC?cmap.get(q.fs-NC):null;if(!up)continue;cl.push({id:q.id,kind:q.kind,up,dn,floor:q.fs<NC});up.conns.push(q.id);up.kinds.push(q.kind);if(dn)dn.conns.push(q.id);
  const cp=(CFG.kinds[q.kind]||{cap:1}).cap;up.cap+=cp}
 for(const q of cl)if(q.floor)q.up.reach=true;
 for(let ch=1,g=0;ch&&g<8;g++){ch=0;for(const q of cl)if(q.dn&&q.dn.reach&&!q.up.reach){q.up.reach=true;ch=1}else if(q.dn&&q.up.reach&&!q.dn.reach){q.dn.reach=true;ch=1}}
 return{comps,cmap,S,NC,cl}}
// demand a cluster puts on its connectors: more houses joined, more walkway, a gallery or a bridge among them, plus what Batch 3 or others add by deck id
function demand(c,extra){let ex=0;if(extra)for(const id of c.decks)ex+=+extra[id]||0;return+(.9*Math.max(0,c.owners.size-1)+c.len/12+(c.gal?.6:0)+ex).toFixed(3)}
// ---------- sites ----------
// ctx: {h(x,z) ground height, free(x,z,r) true when nothing solid, no water and no other record within r, trd(x,z) traffic 0..1 on the lane ring round (x,z),
//       cliff(x,z) steepest rise within 8 m, onDeck(x,z,y), rich(cost) true when the town can pay a big build, seed}
const dirs=n=>{const o=[];for(let i=0;i<n;i++)o.push(i*2*PI/n);return o};
function nodeTangent(snap,k){const S=snap.S,NC=snap.NC;for(let e=S.H[k];e>=0;e=S.EN[e])if(S.EK[e]===0&&S.ET[e]>=NC){const j=S.ET[e]-NC,dx=S.X[j]-S.X[k],dz=S.Z[j]-S.Z[k],l=Math.hypot(dx,dz);if(l>.05)return[dx/l,dz/l]}return[1,0]}
function pick(nodes,seed,max){const a=nodes.slice().sort((p,q)=>h01(seed+'|n'+p)-h01(seed+'|n'+q));return a.slice(0,max)}
function siteLadder(snap,c,ctx,seed){const S=snap.S,out=[];
 for(const k of pick(c.nodes,seed,24)){const x=S.X[k],z=S.Z[k],y=S.Y[k],t=nodeTangent(snap,k);
  for(const sg of[-1,1]){const nx=-t[1]*sg,nz=t[0]*sg;for(const off of[.95,1.25]){const px=x+nx*off,pz=z+nz*off,g=ctx.h(px,pz),rise=y-g;
   if(rise<CFG.ladder.min||rise>CFG.ladder.max||!ctx.free(px,pz,.6))continue;
   out.push({kind:'ladder',k,x:px,z:pz,n:[nx,nz],t:[t[0],t[1]],foot:[px,pz,g],top:[px,pz,y],level:c.L,footLevel:0,trd:ctx.trd(px,pz),score:ctx.trd(px,pz)*2+h01(seed+'|l'+k+sg+off)*.3-off*.1});break}}}
 return out}
function stairRun(ctx,top,dir,rise){const R=clamp(rise*CFG.slope,3.2,7.5);return[top[0]+dir[0]*R,top[1]+dir[1]*R,R]}
function siteStair(snap,c,ctx,seed){const S=snap.S,out=[];
 for(const k of pick(c.nodes,seed,18)){const x=S.X[k],z=S.Z[k],y=S.Y[k],t=nodeTangent(snap,k);
  for(const a of dirs(12)){const dir=[Math.sin(a+h01(seed+'|a'+k)*.5),Math.cos(a+h01(seed+'|a'+k)*.5)];
   // the run leaves the deck sideways or from its end, never along it back over the deck (a stair under the gallery it serves)
   if(Math.abs(dir[0]*t[0]+dir[1]*t[1])>.93&&c.nodes.length>1)continue;
   let g0=ctx.h(x+dir[0]*5,z+dir[1]*5),rise=y-g0,[fx,fz,R]=stairRun(ctx,[x,z],dir,rise),g=ctx.h(fx,fz);rise=y-g;[fx,fz,R]=stairRun(ctx,[x,z],dir,rise);g=ctx.h(fx,fz);rise=y-g;
   if(rise<CFG.stair.min||rise>CFG.stair.max||!ctx.free(fx,fz,.8))continue;
   let ok=true,on=0,m=0;for(let u=.8;u<R;u+=.9){const px=x+dir[0]*u,pz=z+dir[1]*u,sy=y-rise*u/R;if(ctx.h(px,pz)>sy+.3||!ctx.free(px,pz,.6)){ok=false;break}on+=ctx.trd(px,pz);m++}
   if(!ok)continue;on=m?on/m:0;const ring=ctx.trd(fx,fz);
   out.push({kind:'stair',k,x:fx,z:fz,dir:[-dir[0],-dir[1]],t:t,foot:[fx,fz,g],top:[x,z,y],R,level:c.L,footLevel:0,trd:ring,score:ring*2-on*1.6-R*.04+h01(seed+'|s'+k+a)*.3})}}
 return out}
function siteHoist(snap,c,ctx,seed){const S=snap.S,out=[];if(!ctx.rich||!ctx.rich(260))return out;
 for(const k of pick(c.nodes,seed,18)){const x=S.X[k],z=S.Z[k],y=S.Y[k],t=nodeTangent(snap,k);
  for(const sg of[-1,1]){const nx=-t[1]*sg,nz=t[0]*sg,px=x+nx*1.3,pz=z+nz*1.3,g=ctx.h(px,pz),rise=y-g;
   if(rise<CFG.hoist.min||rise>CFG.hoist.max||!ctx.free(px,pz,1.1)||ctx.cliff(px,pz)<CFG.hoist.cliff)continue;
   out.push({kind:'hoist',k,x:px,z:pz,n:[nx,nz],t:[t[0],t[1]],foot:[px,pz,g],top:[px,pz,y],level:c.L,footLevel:0,trd:ctx.trd(px,pz),score:ctx.cliff(px,pz)*.3+ctx.trd(px,pz)+h01(seed+'|h'+k+sg)*.3})}}
 return out}
function siteSpiral(snap,c,ctx,seed){const S=snap.S,out=[],R=CFG.spiral.R,mx=c.L>1?CFG.spiral.maxTall:CFG.spiral.max;if(!ctx.rich||!ctx.rich(900))return out;
 for(const k of pick(c.nodes,seed,14)){const x=S.X[k],z=S.Z[k],y=S.Y[k],t=nodeTangent(snap,k);
  for(const sg of[-1,1]){const nx=-t[1]*sg,nz=t[0]*sg,cx=x+nx*(R+.7),cz=z+nz*(R+.7),g=ctx.h(cx,cz),rise=y-g;
   if(rise<CFG.spiral.min||rise>mx||!ctx.free(cx,cz,R+.9))continue;
   let lo=1e9,hi=-1e9;for(const a of dirs(8)){const q=ctx.h(cx+Math.cos(a)*R,cz+Math.sin(a)*R);lo=Math.min(lo,q);hi=Math.max(hi,q)}if(hi-lo>CFG.spiral.flat)continue;
   out.push({kind:'spiral',k,x:cx,z:cz,n:[nx,nz],t:[t[0],t[1]],foot:null,top:[x,z,y],cx,cz,base:g,level:c.L,footLevel:0,trd:ctx.trd(cx,cz),score:ctx.trd(cx,cz)*1.5+h01(seed+'|p'+k+sg)*.3})}}
 return out}
// a ladder from a reachable deck one level down up to a deck of level c.L (2..5): the Overwalk's own steps; stairs and towers serve the Floor
function siteTier(snap,c,ctx,seed){const S=snap.S,out=[];
 for(const k of pick(c.nodes,seed,24)){const x=S.X[k],z=S.Z[k],y=S.Y[k],t=nodeTangent(snap,k);
  for(const sg of[-1,1])for(const off of[.55,.85,0]){if(off===0&&sg<0)continue;const nx=-t[1]*sg,nz=t[0]*sg,px=x+nx*off,pz=z+nz*off;
   // the foot stands on a reachable deck one level down, the top joins this node: beside the deck, or (off 0) up through a hatch when the decks stack straight above each other
   for(const f of snap.comps){if(f.L!==c.L-1||!f.reach)continue;for(const j of f.nodes){const fx=S.X[j],fz=S.Z[j],fy=S.Y[j];if(Math.hypot(fx-px,fz-pz)>1.2||y-fy<2.2||y-fy>4.8)continue;
     if(!ctx.onDeck(px,pz,fy))continue;out.push({kind:'ladder',k,x:px,z:pz,n:[nx,nz],t:[t[0],t[1]],foot:[px,pz,fy],top:[px,pz,y],level:c.L,footLevel:c.L-1,trd:0,hatch:off===0,score:h01(seed+'|t'+k+sg+off)-(off===0?.5:0)})}}}}
 return out}
// record from a site (state 0, nothing built, nothing paid)
function record(site,o){o=o||{};const id='c'+hash((o.seed||'')+'|'+site.kind+'|'+Math.round(site.x*10)+','+Math.round(site.z*10)).toString(36);
 const r={id,kind:site.kind,state:0,prog:0,paid:0,hold:0,level:site.level,footLevel:site.footLevel,x:+site.x.toFixed(3),z:+site.z.toFixed(3),
  foot:site.foot&&site.foot.map(v=>+v.toFixed(3)),top:site.top.map(v=>+v.toFixed(3)),n:site.n||null,t:site.t||null,dir:site.dir||null,R:site.R||0,base:site.base,
  comp:o.comp||'',bornT:null,shift:+(CFG.shift[0]+(CFG.shift[1]-CFG.shift[0])*h01(id+'|shift')).toFixed(3),look:Math.floor(h01(id+'|look')*4),
  why:o.why||null};
 r.pts=pathOf(r);return r}
// the polyline walkers and the player follow, foot to top (UPW.connector pts)
function pathOf(r){const f=r.foot,t=r.top;
 if(r.kind==='ladder'||r.kind==='hoist')return[[f[0],f[1],f[2]],[t[0],t[1],t[2]]];
 if(r.kind==='stair'){const n=Math.max(4,Math.round((t[2]-f[2])/.2)),p=[];for(let i=0;i<=n;i++){const u=i/n;p.push([+(f[0]+(t[0]-f[0])*u).toFixed(3),+(f[1]+(t[1]-f[1])*u).toFixed(3),+(f[2]+(t[2]-f[2])*u).toFixed(3)])}return p}
 // spiral: climb round the newel, turning toward the deck node at the top; the door is where the helix meets the ground
 const rr=CFG.spiral.r,rise=t[2]-r.base,turns=Math.max(CFG.spiral.turns,rise/CFG.spiral.perTurn),n=Math.max(8,Math.round(rise/.2)),aTop=Math.atan2(t[1]-r.z,t[0]-r.x),sg=h01(r.id+'|turn')<.5?1:-1,p=[];
 for(let i=0;i<=n;i++){const u=i/n,a=aTop-sg*2*PI*turns*(1-u);p.push([+(r.x+Math.cos(a)*rr).toFixed(3),+(r.z+Math.sin(a)*rr).toFixed(3),+(r.base+rise*u).toFixed(3)])}
 p[0][2]=r.base;p[n][0]=t[0];p[n][1]=t[1];p[n][2]=t[2];
 // the last tread meets the deck across a short flat landing (a half-step between them keeps every step under 1.5 m)
 const q=p[n-1];p.splice(n,0,[+((q[0]+t[0])/2).toFixed(3),+((q[1]+t[1])/2).toFixed(3),t[2]]);r.sg=sg;r.foot=p[0].slice();return p}
// ---------- need and planning ----------
// plan(snap, ctx, list, o): the connector to ask for, or null. o: {pop, seed, extra (deck id -> demand), busy (other builders), want (demand overrides)}
function plan(snap,ctx,list,o){o=o||{};const out=[];const sites=list.filter(r=>r.state<STAGES(r.kind).length).length+(o.busy||0);
 if((o.pop||0)<CFG.minPop||sites>=CFG.maxSites)return out;
 const open=list.filter(r=>r.state<STAGES(r.kind).length);
 for(const c of snap.comps){if(!c.decks.length)continue;const D=demand(c,o.extra),seed=(o.seed||'')+'|'+c.key;
  if(open.some(r=>r.comp===c.key))continue;
  const cap=c.cap,onlyLadders=c.kinds.every(k=>k==='ladder');
  // a tier-2 cluster is reached by a ladder from the gallery below; a first-level cluster by the Floor
  let want=null;
  if(c.L>=2){if(c.reach||D<CFG.first)continue;const s=siteTier(snap,c,ctx,seed).filter(s=>far(s,list,ctx)).sort((a,b)=>b.score-a.score)[0];if(s)want={s,why:{D,tier:c.L}};
   else{for(const[kd,fn]of[['hoist',siteHoist],['spiral',siteSpiral]]){if(kd==='spiral'&&D<CFG.spiralDemand)continue;const q=fn(snap,c,ctx,seed).filter(s=>far(s,list,ctx)).sort((a,b)=>b.score-a.score)[0];if(q){want={s:q,why:{D,tier:c.L,kind:kd}};break}}}}
  else{
   const unreached=!c.reach&&c.cap===0;
   if(unreached&&D<CFG.first*(.85+.3*h01(seed+'|thr')))continue;
   if(!unreached&&!(D-cap>CFG.more*(.85+.3*h01(seed+'|more'))||(onlyLadders&&cap>0&&D>=CFG.upgrade)))continue;
   if(!unreached&&c.cap===0&&c.reach)continue;
   const kinds=[];if(D>=CFG.spiralDemand&&cap>=CFG.kinds.stair.cap)kinds.push('spiral');if(D>=CFG.hoistDemand)kinds.push('hoist');if(D>=CFG.first*1.7||cap>0&&onlyLadders)kinds.push('stair');kinds.push('ladder');
   for(const kd of kinds){const fn={spiral:siteSpiral,hoist:siteHoist,stair:siteStair,ladder:siteLadder}[kd],cand=fn(snap,c,ctx,seed).filter(s=>far(s,list,ctx));if(!cand.length)continue;
    cand.sort((a,b)=>b.score-a.score||a.k-b.k);const s=cand[0];
    // a stair asks for traffic or a cluster that is big enough; a quiet lane gets the cheap ladder first
    want={s,why:{D:+D.toFixed(2),cap,trd:+s.trd.toFixed(2),kind:kd,first:unreached}};break}}
  if(want)out.push({comp:c,D,site:want.s,why:want.why})}
 out.sort((a,b)=>b.D-a.D||(a.comp.key<b.comp.key?-1:1));return out.slice(0,Math.max(0,CFG.maxSites-sites))}
function far(s,list,ctx){const px=s.x,pz=s.z;for(const r of list){if(r.kind==='gone')continue;
  // batch 7: connectors on stacked spans (0>1 under 1>2) may stand close, one above the other, as long as they do not share a span
  const fl=r.footLevel|0,sl=s.footLevel|0;if(!(r.level>sl&&s.level>fl)){if(Math.hypot(r.x-px,r.z-pz)<.6)return false;continue}
  if(Math.hypot(r.x-px,r.z-pz)<CFG.space)return false;
  if(r.top&&Math.hypot(r.top[0]-s.top[0],r.top[1]-s.top[1])<CFG.space&&r.level===s.level)return false}return true}
// ---------- building: stage by stage, work hours only ----------
// work(list, dtDays, o): o.pay(r, amount) true when the build can pay a stage (money only through the game's pay()). Returns events {r, done, stage}.
function work(list,dt,o){const ev=[];for(const r of list){const ks=CFG.kinds[r.kind],ns=ks.stages.length;if(r.kind==='gone'||r.state>=ns)continue;
  if(r.hold||r.paid<ks.cost.slice(0,r.state+1).reduce((a,b)=>a+b,0)){const need=ks.cost[r.state];if(o.pay&&!o.pay(r,need)){r.hold=1;continue}r.hold=0;r.paid+=need}
  r.prog+=dt/ks.days[r.state];if(r.prog>=1){r.prog=0;r.state++;const done=r.state>=ns;if(done)r.bornT=o.T==null?0:o.T;ev.push({r,done,stage:r.state})}else ev.push({r,done:false,stage:r.state,step:true})}
 return ev}
const isDone=r=>r.state>=STAGES(r.kind).length&&r.kind!=='gone';
// the connector spec UPW takes
const spec=r=>({id:'uwc:'+r.id,kind:r.kind==='spiral'?'stair':r.kind,pts:r.pts,level:r.level,footLevel:r.footLevel});
// a stair or tower finished beside a ladder of the same cluster takes the ladder down (it was the stopgap)
function supersede(list,r){const gone=[];if(r.kind!=='stair'&&r.kind!=='spiral'&&r.kind!=='hoist')return gone;
 for(const q of list)if(q!==r&&q.kind==='ladder'&&q.comp===r.comp&&isDone(q)&&Math.hypot(q.x-r.x,q.z-r.z)<9){q.was='ladder';q.kind='gone';gone.push(q)}return gone}
// ---------- the model: pieces {x,y,z,sx,sy,sz,ry,rx,rz,c,geo?,g?} (geo 'c' cylinder r=1 h=1, 'r' truncated cone r 1 to .5, default box) ----------
const mix=(c,k)=>{const f=v=>clamp(Math.round(v*k),0,255);return(f(c>>16&255)<<16)|(f(c>>8&255)<<8)|f(c&255)};
const toward=(c,t,k)=>{const a=[c>>16&255,c>>8&255,c&255],b=[t>>16&255,t>>8&255,t&255],o=a.map((v,i)=>Math.round(v+(b[i]-v)*k));return(o[0]<<16)|(o[1]<<8)|o[2]};
const PAL={timber:0x8a6a48,dark:0x4f3b29,iron:0x35353a,stone:0xb4ac98,stoneD:0x8c8574,rope:0xb39c68,accent:[0x4a6fa5,0xc9a24a,0xa5523a,0x6b8f71],roof:[0x5f7088,0x7a5a3c,0x8a5a48,0x62775f]};
function tintOf(c,r,age){const a=clamp(age||0,0,1),k=1+(r.shift||.08)*(1-a);return mix(toward(c,0x8a8478,.14*a),k)}
function pieces(r,o){o=o||{};const out=[],gY=o.gY||(()=>r.foot?r.foot[2]:0),age=o.age||0,st=r.kind==='gone'?99:r.state,done=isDone(r),col=c=>tintOf(c,r,age),acc=PAL.accent[r.look%4];
 const P=(c,x,y,z,sx,sy,sz,ry,rx,rz,geo)=>{const p={c,x,y,z,sx,sy,sz,ry:ry||0,rx:rx||0,rz:rz||0};if(geo)p.geo=geo;out.push(p);return p};
 const G=(x,y,z,s)=>out.push({g:1,x,y,z,sx:s,sy:s,sz:s,ry:0,rx:0,rz:0});
 const part=(i,frac)=>st>i?1:st===i?clamp(frac,0,1):0;   // 0..1 how much of stage i is up
 const sc=(x,z,y0,y1)=>{ if(done)return;P(col(PAL.dark),x-.45,(y0+y1)/2,z-.3,.07,y1-y0,.07);P(col(PAL.dark),x+.45,(y0+y1)/2,z+.3,.07,y1-y0,.07);P(col(PAL.timber),x,y0+(y1-y0)*.55,z,1.1,.05,.55,.6)};   // a light scaffold while it is built
 if(r.kind==='ladder'){const f=r.foot,t=r.top,L=t[2]-f[2],nx=r.n[0],nz=r.n[1],tx=r.t[0],tz=r.t[1],rr=Math.atan2(-tz,tx);
  if(st>=0)for(const sd of[-1,1])P(col(PAL.timber),t[0]+tx*.25*sd,f[2]+(L+1)/2,t[1]+tz*.25*sd,.07,L+1,.07);
  const nr=Math.floor(L/.3),rv=Math.ceil(nr*part(1,r.prog)+(st>1?nr:0));
  for(let i=0;i<Math.min(nr,rv);i++)P(col(PAL.dark),t[0],f[2]+.25+i*.3,t[1],.5,.04,.05,rr);
  if(st>=1)for(let i=0;i<2;i++)for(const sd of[-1,1])P(col(PAL.iron),t[0]+tx*.25*sd-nx*.1,t[2]-.15-i*1.1,t[1]+tz*.25*sd-nz*.1,.05,.05,.22,Math.atan2(nx,nz))   // iron brackets into the deck beam
  if(done){G(t[0]+nx*.02,t[2]+.95,t[1]+nz*.02,.1)}
  sc(f[0]+nx*.6,f[1]+nz*.6,f[2],f[2]+Math.min(L,2.4));return out}
 if(r.kind==='stair'){const f=r.foot,t=r.top,dx=t[0]-f[0],dz=t[1]-f[1],l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,sxn=-uz,szn=ux,rise=t[2]-f[2],n=Math.max(4,Math.round(rise/.2)),ry=Math.atan2(ux,uz),sl=Math.hypot(l,rise),pit=-Math.atan2(rise,l),W=.55;
  if(st>=0){for(const sd of[-1,1])P(col(PAL.dark),(f[0]+t[0])/2+sxn*W*sd,(f[2]+t[2])/2-.1,(f[1]+t[1])/2+szn*W*sd,.07,.24,sl,ry,pit)   // stringers
   for(let k=0;k<=n;k+=3){const u=k/n,x=f[0]+dx*u,z=f[1]+dz*u,y=f[2]+rise*u,g=gY(x,z);for(const sd of[-1,1]){const hh=y-g-.2;if(hh>.2)P(col(PAL.dark),x+sxn*W*sd,g+hh/2,z+szn*W*sd,.1,hh,.1)}}}
  const nt=Math.ceil(n*part(1,r.prog));
  for(let k=0;k<Math.min(n,nt);k++){const u=(k+.5)/n,y=f[2]+rise*(k+1)/n,j=(h01(r.id+'|t'+k)-.5)*.012;P(col(PAL.timber),f[0]+dx*u,y-.03,f[1]+dz*u,W*2+.04,.05,l/n+.015,ry+j)}
  const np=part(2,r.prog);
  if(np>0||done){const upto=Math.ceil(n*np);for(const sd of[-1,1]){const hx=sxn*W*sd,hz=szn*W*sd;
    if(upto>=n*.99)P(col(PAL.dark),(f[0]+t[0])/2+hx,(f[2]+t[2])/2+.95,(f[1]+t[1])/2+hz,.05,.05,sl,ry,pit);
    for(let k=1;k<=Math.min(n,upto);k+=2){const u=k/n;P(col(PAL.timber),f[0]+dx*u+hx,f[2]+rise*u+.5,f[1]+dz*u+hz,.035,.92,.035)}
    P(col(PAL.dark),f[0]+hx,f[2]+.62,f[1]+hz,.1,1.24,.1);P(col(acc),f[0]+hx,f[2]+1.27,f[1]+hz,.14,.06,.14)}
   if(done){for(const sd of[-1,1]){P(col(PAL.dark),t[0]+sxn*W*sd-ux*.1,t[2]+.55,t[1]+szn*W*sd-uz*.1,.1,1.1,.1);P(col(acc),t[0]+sxn*W*sd-ux*.1,t[2]+1.13,t[1]+szn*W*sd-uz*.1,.14,.06,.14)}
    P(col(PAL.iron),t[0]-ux*.1+sxn*W,t[2]+1.0,t[1]-uz*.1+szn*W,.04,.04,.28,ry);G(t[0]-ux*.1+sxn*(W+.12),t[2]+1.2,t[1]-uz*.1+szn*(W+.12),.14)}}
  sc(f[0]+ux*.9+sxn*.9,f[1]+uz*.9+szn*.9,f[2],f[2]+2.4);return out}
 if(r.kind==='hoist'){const f=r.foot,t=r.top,nx=r.n[0],nz=r.n[1],tx=r.t[0],tz=r.t[1],H=t[2]+2.6,rr=Math.atan2(-tz,tx);
  const pf=part(0,r.prog),Hf=f[2]+(H-f[2])*(st>0?1:pf);
  for(const sd of[-1,1]){const x=f[0]+tx*.75*sd,z=f[1]+tz*.75*sd;P(col(PAL.stoneD),x,f[2]+.12,z,.5,.28,.5);P(col(PAL.dark),x,(f[2]+Hf)/2,z,.16,Hf-f[2],.16)
   if(st>0||pf>.5)P(col(PAL.timber),x+tx*sd*.3,f[2]+(H-f[2])*.32,z+tz*sd*.3,.07,(H-f[2])*.62,.07,rr,0,sd*.4)}
  if(st>0||pf>.6){P(col(PAL.dark),f[0],H,f[1],1.7,.15,.18,rr);P(col(PAL.iron),f[0],H+.17,f[1],.28,.28,.28,0,0,0,'c');P(col(acc),f[0]+tx*.75,H+.12,f[1]+tz*.75,.2,.08,.2);P(col(acc),f[0]-tx*.75,H+.12,f[1]-tz*.75,.2,.08,.2)
   // a windlass drum on the beam, a crank on the deck side, a guard rail on the deck side of the car's top stop
   P(col(PAL.timber),f[0]-nx*.3,H+.28,f[1]-nz*.3,.12,.9,.12,rr,0,PI/2,'c');G(f[0]+tx*.75,H-.5,f[1]+tz*.75,.15);P(col(PAL.dark),f[0]+nx*.35,H-.04,f[1]+nz*.35,.16,.14,1.3,Math.atan2(nx,nz))}
  if(st>0){P(col(PAL.dark),f[0]-nx*.55,t[2]+.5,f[1]-nz*.55,.9,.06,.09,rr);P(col(PAL.dark),f[0]-nx*.55,t[2]+.5,f[1]-nz*.55,.06,.06,.9)}   // landing stop beam on the deck edge
  sc(f[0]+nx*.8+tx*1.1,f[1]+nz*.8+tz*1.1,f[2],f[2]+Math.min(2.4,H-f[2]));return out}
 if(r.kind==='spiral'||(r.kind==='gone'&&r.was==='spiral')){const R=CFG.spiral.R,cx=r.x,cz=r.z,b=r.base,t=r.top,rise=t[2]-b,aDoor=Math.atan2(r.pts[0][1]-cz,r.pts[0][0]-cx),aTop=Math.atan2(t[1]-cz,t[0]-cx);
  const stoneC=col(PAL.stone),stoneD=col(PAL.stoneD);
  // foundation: a stone plinth ring and the newel footing
  const pf=part(0,r.prog);if(st>=0&&pf>0){P(stoneD,cx,b+.22*pf,cz,R+.45,.5*pf+.001,R+.45,0,0,0,'c');P(stoneC,cx,b+.55*pf,cz,.55,.2,.55,0,0,0,'c')}
  if(st>=1||st===1){const sf=part(1,r.prog),Hn=rise+1.0;P(stoneC,cx,b+.45+Hn*sf/2,cz,.38,Hn*sf,.38,0,0,0,'c')   // newel column
   const Hp=rise+1.9;for(let i=0;i<6;i++){const a=i*PI/3+.2;if(Math.abs(Math.atan2(Math.sin(a-aDoor),Math.cos(a-aDoor)))<.45||Math.abs(Math.atan2(Math.sin(a-aTop),Math.cos(a-aTop)))<.45)continue;
    const x=cx+Math.cos(a)*R,z=cz+Math.sin(a)*R,hh=Hp*sf;P(stoneC,x,b+.45+hh/2,z,.27,hh,.27);if(sf>.99)P(stoneD,x,b+.45+Hp+.05,z,.34,.1,.34)}}
  if(st>=2){const n=r.pts.length-2,nt=Math.ceil(n*(st>2?1:clamp(r.prog,0,1)));
   for(let i=1;i<=Math.min(n,nt);i++){const p=r.pts[i],a=Math.atan2(p[1]-cz,p[0]-cx),rx=Math.cos(a),rz=Math.sin(a);P(col(PAL.timber),cx+rx*1.05,p[2]-.03,cz+rz*1.05,.6,.05,1.35,Math.atan2(rx,rz))}
   if(st>2||clamp(r.prog,0,1)>.9){for(let i=1;i<=n;i+=2){const p=r.pts[i],a=Math.atan2(p[1]-cz,p[0]-cx),x=cx+Math.cos(a)*1.72,z=cz+Math.sin(a)*1.72;P(col(PAL.timber),x,p[2]+.5,z,.035,.92,.035);}
    // outer handrail: short chords along the helix
    for(let i=1;i<n;i+=1){const p=r.pts[i],q=r.pts[i+1],a=Math.atan2(p[1]-cz,p[0]-cx),a2=Math.atan2(q[1]-cz,q[0]-cx),x1=cx+Math.cos(a)*1.72,z1=cz+Math.sin(a)*1.72,x2=cx+Math.cos(a2)*1.72,z2=cz+Math.sin(a2)*1.72,l=Math.hypot(x2-x1,z2-z1);
     P(col(PAL.dark),(x1+x2)/2,(p[2]+q[2])/2+.95,(z1+z2)/2,.05,.05,l+.02,Math.atan2(x2-x1,z2-z1),-Math.atan2(q[2]-p[2],l))}
    // roof: a ring beam, a truncated cone of timber over the top landing, a lantern under it, a door arch where the helix meets the ground
    const Hp=rise+1.9;P(col(PAL.dark),cx,b+.45+Hp+.15,cz,R+.3,.14,R+.3,0,0,0,'c');P(col(PAL.roof[r.look%4]),cx,b+.45+Hp+.55,cz,R+.5,.7,R+.5,0,0,0,'r');P(col(PAL.dark),cx,b+.45+Hp+1.1,cz,.1,.4,.1);P(col(acc),cx,b+.45+Hp+1.35,cz,.14,.14,.14);G(cx+Math.cos(aTop+PI)*.2,b+.45+Hp-.45,cz+Math.sin(aTop+PI)*.2,.16)
    const dx=cx+Math.cos(aDoor)*R,dz=cz+Math.sin(aDoor)*R,ta=aDoor+PI/2,ox=Math.cos(ta)*.5,oz=Math.sin(ta)*.5;
    for(const sd of[-1,1])P(stoneC,dx+ox*sd,b+.9,dz+oz*sd,.28,1.7,.28);P(stoneD,dx,b+1.85,dz,1.3,.28,.3,Math.atan2(Math.cos(aDoor),-Math.sin(aDoor))+0)}}
  if(!done&&st<3)for(const a of[.5,3.6])P(col(PAL.dark),cx+Math.cos(a)*(R+.9),b+1.2,cz+Math.sin(a)*(R+.9),.08,2.4,.08);
  return out}
 return out}
// the moving parts of a hoist (the game moves them): car (basket), counterweight, and the rope ends. Local pieces at y=0 (the car floor).
function hoistParts(r,o){const col=c=>tintOf(c,r,(o&&o.age)||0),f=r.foot,t=r.top,nx=r.n[0],nz=r.n[1],tx=r.t[0],tz=r.t[1],rr=Math.atan2(-tz,tx),H=t[2]+2.6,car=[],cw=[];
 const A=(arr,c,x,y,z,sx,sy,sz,ry,rx,rz)=>arr.push({c,x,y,z,sx,sy,sz,ry:ry||0,rx:rx||0,rz:rz||0});
 A(car,col(PAL.timber),0,.04,0,.95,.06,.75,rr);for(const sd of[-1,1]){A(car,col(PAL.dark),tx*.45*sd,.38,tz*.45*sd,.05,.72,.05);A(car,col(PAL.dark),nx*.35*sd,.38,nz*.35*sd,.05,.72,.05)}
 for(const sd of[-1,1]){A(car,col(PAL.timber),tx*.45*sd,.62,tz*.45*sd,.04,.04,.78,Math.atan2(nx,nz));A(car,col(PAL.timber),nx*.35*sd,.62,nz*.35*sd,.9,.04,.04,rr)}
 A(car,col(PAL.timber),0,.25,0,.9,.03,.04,rr);A(car,col(PAL.rope),0,1.15,0,.03,.9,.03);A(car,col(PAL.iron),0,1.62,0,.12,.12,.12);
 A(cw,col(PAL.stoneD),0,.3,0,.45,.6,.45);A(cw,col(PAL.iron),0,.66,0,.1,.1,.1);
 return{car,cw,x:f[0],z:f[1],cwx:f[0]+nx*.75,cwz:f[1]+nz*.75,lo:f[2]+.12,hi:t[2]+.04,beam:H}}
// car height at time t for an idle hoist (rests at the foot, now and then goes up and down on its own: someone is hauling goods): 0..1
function carU(r,t){const ph=(t*.00001+h01(r.id+'|ph')*10)%1;return ph<.5?0:ph<.6?(ph-.5)/.1:ph<.85?1:1-(ph-.85)/.15}
function save(list){return{v:1,list:list.map(r=>Object.assign({},r))}}
return{CFG,STAGES,hash,h01,snapshot,demand,plan,record,pathOf,work,isDone,spec,supersede,pieces,hoistParts,carU,save,siteLadder,siteStair,siteHoist,siteSpiral,siteTier,far,PAL};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=UWC;
