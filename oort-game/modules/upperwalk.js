// ---------- upperwalk.js: layered path grid for the Hanging Streets (Batch 2, 3 Dec 2026) ----------
// Design: "The Hanging Streets: Oort's vertical city" (claude.ai artifact 4s6wjqp8idUB1isdcjTZwU), section "Walking on two levels",
// and organic-city-layout.md 13.8 ("one extra layer per tier, so at most 3; pathfinding picks a layer through stair and lift nodes only").
// Layers: 0 the Floor (the game's own 2 m footpath grid, unchanged), 1 the Overwalk at about +3.4 m, 2 the second tier at about +6.8 m,
// and (Batch 7) up to level 5 at about +17 m, each +3.4 m.
// Upper layers are a sparse graph of deck nodes (sampled along each deck's centre line), not a dense grid: balconies are small and
// two unlinked balconies in the same 2 m cell must never join. Connectors (stair, ladder, ramp, hoist) are the ONLY edges between layers.
// The game's A* runs over one state space: floor cells 0..NC-1 and upper nodes NC..NC+cap-1 (see upperwalk.py for the wiring).
// Pure module: no THREE, no DOM, no Math.random. Node: module.exports for upperwalk.test.js. Every number is a tuning guess (TG).
const UPW=(function(){
'use strict';
const cfg={
 cap:4096,          // upper nodes at most (the game's gS/cameF/stamp arrays are sized NC+cap)
 ecap:32768,        // edges at most (both directions count)
 step:1.5,          // metres between nodes along a deck's centre line
 merge:.9,mergeY:.6,// a sample this close to a node of the same layer (and height) IS that node: this is how a bridge joins a gallery
 attach:2.5,        // a connector's top (or upper foot) joins the nearest node of its layer within this many metres
 deckK:.8,          // cost per metre on planks (bare floor is 1 to 1.25, a worn path about .6, paved and worn about .55)
 mountK:2,          // fixed cost of getting on a stair or ladder, so walkers do not flap between layers for a one-metre gain
 hwStair:.55,       // half width of a stair or ramp surface (player ground)
 lv:[0,3.4,6.8,10.2,13.6,17],  // nominal level heights above the house base (Batch 1 gives each balcony its own real y); Batch 7: five Overwalk levels
 maxL:5,            // Overwalk levels 1..maxL above the Floor (Forest, 3 Dec: a third, fourth and fifth floor)
 // speed factor per mover class and connector kind; 0 = may not use. Classes: 0 walker, 1 porter (carrying), 2 floor only (cart, mount), 3 builder
 spd:[{1:.7,2:.4,3:.9,4:.5},{1:.6,2:0,3:.8,4:.5},{},{1:1,2:1,3:1,4:.5}]
};
const KIND={deck:0,stair:1,ladder:2,ramp:3,hoist:4},KNAME=['deck','stair','ladder','ramp','hoist'],NOGO=1e9;
let E=null;   // env: {NC, GW, cell(x,z)->floor cell, wx(i), wz(j)}
const st={N:0,NE:0,dirty:1,ver:0,over:0,X:null,Z:null,Y:null,L:null,GI:null,GJ:null,H:null,P:null,ET:null,EC:null,EN:null,EK:null,EX:null,
 portCells:[],nodeH:new Map(),segH:new Map(),segs:[],cl:[],ladders:[]};
const decks=new Map(),conns=new Map();
function init(env){E=env;const c=cfg.cap,ec=cfg.ecap;
 st.X=new Float32Array(c);st.Z=new Float32Array(c);st.Y=new Float32Array(c);st.L=new Uint8Array(c);st.GI=new Float32Array(c);st.GJ=new Float32Array(c);
 st.H=new Int32Array(c).fill(-1);st.P=new Int32Array(env.NC).fill(-1);
 st.ET=new Int32Array(ec);st.EC=new Float32Array(ec*4);st.EN=new Int32Array(ec);st.EK=new Uint8Array(ec);st.EX=new Int32Array(ec);st.dirty=1;return st}
const P3=p=>[+p[0],+p[1],+(p[2]||0)];
const lvOf=l=>{l=l|0;return l<1?1:l>cfg.maxL?cfg.maxL:l};   // a deck or connector top is on level 1..maxL
// ---- authoring API (Batch 1 balconies, Batch 3 links and galleries, Batch 4 connectors, aqueduct decks later) ----
// deck: {id, level 1..5, pts [[x,z,y],...] centre line, hw half width, kind 'balcony'|'gallery'|'plank'|'rope'|'deck', owner}
function deck(d){if(!d||d.id==null||!d.pts||d.pts.length<2)throw new Error('UPW.deck needs id and two points');
 decks.set(String(d.id),{id:String(d.id),level:lvOf(d.level),pts:d.pts.map(P3),hw:d.hw||.6,kind:d.kind||'deck',owner:d.owner==null?null:d.owner,closed:!!d.closed});st.dirty=1;return String(d.id)}
// balcony socket (Batch 1 contract): {id, x, z (socket on the facade at deck height), nx, nz (facade normal, unit, pointing out), y (deck height),
// level, house (owner id), w (width along the facade, 2.4), d (depth out from the facade, 1.2)}
function balcony(b){const w=b.w||2.4,dd=b.d||1.2,nl=Math.hypot(b.nx,b.nz)||1,nx=b.nx/nl,nz=b.nz/nl,tx=-nz,tz=nx,cx=b.x+nx*dd/2,cz=b.z+nz*dd/2;
 return deck({id:b.id,level:b.level,kind:'balcony',owner:b.house,hw:dd/2,pts:[[cx-tx*w/2,cz-tz*w/2,b.y],[cx+tx*w/2,cz+tz*w/2,b.y]]})}
// link two decks with a plank bridge (or a gallery run): the span joins the closest points of their centre lines
function link(a,b,o={}){const A=decks.get(String(a)),B=decks.get(String(b));if(!A||!B)throw new Error('UPW.link: unknown deck');
 const pa=closest(A,B),pb=closest(B,{pts:[pa,pa]});return deck({id:o.id||('L:'+A.id+':'+B.id),level:A.level,kind:o.kind||'plank',hw:o.hw||.45,owner:o.owner,pts:[pa,pb]})}
function closest(A,B){let best=null,bd=1e9;const sa=samp(A.pts,.3),sb=samp(B.pts,.3);for(const p of sa)for(const q of sb){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<bd){bd=d;best=p}}return best.slice()}
// connector: {id, kind 'stair'|'ladder'|'ramp'|'hoist', pts [[x,z,y],...] from foot to top, level (top layer 1..5), footLevel (0 = the Floor)}
function connector(c){if(!c||c.id==null||!c.pts||c.pts.length<2||KIND[c.kind]==null||!KIND[c.kind])throw new Error('UPW.connector needs id, kind and two points');
 conns.set(String(c.id),{id:String(c.id),kind:c.kind,k:KIND[c.kind],level:lvOf(c.level),footLevel:Math.max(0,Math.min(cfg.maxL-1,c.footLevel|0)),pts:c.pts.map(P3),closed:!!c.closed});st.dirty=1;return String(c.id)}
function close(id,on=true){const d=decks.get(String(id))||conns.get(String(id));if(d&&d.closed!==!!on){d.closed=!!on;st.dirty=1}return!!d}
function remove(id){const r=decks.delete(String(id))||conns.delete(String(id));if(r)st.dirty=1;return r}
function clear(){decks.clear();conns.clear();st.dirty=1}
// ---- graph build (lazy, whole graph; small) ----
function samp(pts,step){const out=[pts[0].slice()];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/step));
  for(let k=1;k<=n;k++){const u=k/n;out.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u])}}return out}
const nk=(x,z)=>Math.floor(x/2)*65536+Math.floor(z/2);
function nearest(x,z,y,L,r){r=r||cfg.attach;let best=-1,bd=r;const i0=Math.floor((x-r)/2),i1=Math.floor((x+r)/2),j0=Math.floor((z-r)/2),j1=Math.floor((z+r)/2);
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const b=st.nodeH.get(i*65536+j);if(!b)continue;
  for(const k of b){if(L&&st.L[k]!==L)continue;if(y!=null&&Math.abs(st.Y[k]-y)>1.2)continue;const d=Math.hypot(st.X[k]-x,st.Z[k]-z);if(d<bd){bd=d;best=k}}}return best}
function nodeAt(x,z,y,L){for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const b=st.nodeH.get(nk(x,z)+i*65536+j);if(!b)continue;
  for(const k of b)if(st.L[k]===L&&Math.hypot(st.X[k]-x,st.Z[k]-z)<cfg.merge&&Math.abs(st.Y[k]-y)<cfg.mergeY)return k}
 if(st.N>=cfg.cap){st.over++;return-1}const k=st.N++;st.X[k]=x;st.Z[k]=z;st.Y[k]=y;st.L[k]=L;st.GI[k]=(x+169)/2;st.GJ[k]=(z+229)/2;st.H[k]=-1;
 const key=nk(x,z);let b=st.nodeH.get(key);if(!b)st.nodeH.set(key,b=[]);b.push(k);return k}
function addEdge(from,to,c4,kind,cx){if(st.NE>=cfg.ecap){st.over++;return}const e=st.NE++;st.ET[e]=to;for(let q=0;q<4;q++)st.EC[e*4+q]=c4[q];st.EK[e]=kind;st.EX[e]=cx;
 if(from<E.NC){if(st.P[from]<0)st.portCells.push(from);st.EN[e]=st.P[from];st.P[from]=e}else{st.EN[e]=st.H[from-E.NC];st.H[from-E.NC]=e}}
function addSeg(a,b,hw,dk){const s={ax:a[0],az:a[1],ay:a[2],bx:b[0],bz:b[1],by:b[2],hw,dk};st.segs.push(s);
 const i0=Math.floor((Math.min(a[0],b[0])-hw)/4),i1=Math.floor((Math.max(a[0],b[0])+hw)/4),j0=Math.floor((Math.min(a[1],b[1])-hw)/4),j1=Math.floor((Math.max(a[1],b[1])+hw)/4);
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const key=i*65536+j;let c=st.segH.get(key);if(!c)st.segH.set(key,c=[]);c.push(s)}}
const d3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function build(){if(!E)throw new Error('UPW.init first');
 for(const c of st.portCells)st.P[c]=-1;st.portCells=[];st.N=0;st.NE=0;st.over=0;st.nodeH.clear();st.segH.clear();st.segs=[];st.cl=[];st.ladders=[];
 const NC=E.NC;
 for(const d of decks.values()){if(d.closed)continue;const S=samp(d.pts,cfg.step);let prev=-1,pp=null;
  for(const p of S){const k=nodeAt(p[0],p[1],p[2],d.level);if(k<0)break;
   if(prev>=0&&k!==prev){const c=d3(pp,p)*cfg.deckK,c4=[c,c,NOGO,c];addEdge(NC+prev,NC+k,c4,0,-1);addEdge(NC+k,NC+prev,c4,0,-1)}prev=k;pp=p}
  for(let i=1;i<d.pts.length;i++)addSeg(d.pts[i-1],d.pts[i],d.hw,1)}
 for(const c of conns.values()){if(c.closed)continue;const top=c.pts[c.pts.length-1],foot=c.pts[0];
  let tk=nearest(top[0],top[1],top[2],c.level);if(tk<0)tk=nodeAt(top[0],top[1],top[2],c.level);if(tk<0)continue;
  let fs;if(c.footLevel>0){let fk=nearest(foot[0],foot[1],foot[2],c.footLevel);if(fk<0)fk=nodeAt(foot[0],foot[1],foot[2],c.footLevel);if(fk<0)continue;fs=NC+fk}else fs=E.cell(foot[0],foot[1]);
  let len=0;for(let i=1;i<c.pts.length;i++)len+=d3(c.pts[i-1],c.pts[i]);
  const c4=[0,1,2,3].map(q=>{const f=cfg.spd[q][c.k]||0;return f?len/f+cfg.mountK:NOGO}),ci=st.cl.length;
  st.cl.push({id:c.id,kind:c.kind,k:c.k,level:c.level,footLevel:c.footLevel,pts:c.pts,fs,ts:NC+tk});
  addEdge(fs,NC+tk,c4,c.k,ci);addEdge(NC+tk,fs,c4,c.k,ci);
  if(c.k===KIND.stair||c.k===KIND.ramp)for(let i=1;i<c.pts.length;i++)addSeg(c.pts[i-1],c.pts[i],cfg.hwStair,0);
  if(c.k===KIND.ladder)st.ladders.push({id:c.id,ci,foot:foot.slice(),top:top.slice(),land:[st.X[tk],st.Z[tk],st.Y[tk]],level:c.level,footLevel:c.footLevel})}
 st.dirty=0;st.ver++;return st}
function sync(){if(st.dirty)build();return st.N}
// ---- queries ----
// ground(x,z,t): offer every deck or stair surface under (x,z) to the game's ground() collector t(h)
function ground(x,z,t){const c=st.segH.get(Math.floor(x/4)*65536+Math.floor(z/4));if(!c)return;
 for(const s of c){const vx=s.bx-s.ax,vz=s.bz-s.az,ll=vx*vx+vz*vz,u=ll>1e-9?Math.max(0,Math.min(1,((x-s.ax)*vx+(z-s.az)*vz)/ll)):0,px=s.ax+vx*u-x,pz=s.az+vz*u-z;
  if(px*px+pz*pz<=s.hw*s.hw)t(s.ay+(s.by-s.ay)*u)}}
// on(x,z,y): true when a deck or stair surface is under (x,z) within .3 m of height y (the player or a walker stands on the Overwalk)
function on(x,z,y){let r=false;ground(x,z,h=>{if(Math.abs(h-y)<.3)r=true});return r}
// first edge from state a to state b (cheapest for class q)
function edgeOf(a,b,q){let e=a<E.NC?st.P[a]:st.H[a-E.NC],best=-1,bc=NOGO*2;for(;e>=0;e=st.EN[e])if(st.ET[e]===b&&st.EC[e*4+q]<bc){bc=st.EC[e*4+q];best=e}return best}
// emit(s, chain, tx, tz, ty, tl, found, q): turn a chain of states (after s, ending at the goal or the best partial cell) into waypoints.
// Floor cell: [x,z] (the game's flat walk: wander, wear, ground snap). Upper node: [x,z,y,1,layer,0]. Connector points: [x,z,y,speed,layer,kind].
// moveA reads w[3] as the speed factor, w[4] as the layer the walker is on once it reaches that point, w[5] as the kind (1 stair, 2 ladder).
function emit(s,chain,tx,tz,ty,tl,found,q){const NC=E.NC,GW=E.GW,out=[];let prev=s,lastFloorCell=false;
 for(const c of chain){const e=(prev<NC&&c<NC)?-1:edgeOf(prev,c,q);lastFloorCell=false;
  if(e>=0&&st.EK[e]>0){const C=st.cl[st.EX[e]],f=cfg.spd[q][C.k]||1,up=prev===C.fs,n=C.pts.length;
   if(up){const p0=C.pts[0];out.push(C.footLevel?[p0[0],p0[1],p0[2],1,C.footLevel,0]:[p0[0],p0[1]]);
    for(let i=1;i<n;i++){const p=C.pts[i];out.push([p[0],p[1],p[2],f,C.level,C.k])}
    const k=c-NC,pt=C.pts[n-1];if(Math.hypot(st.X[k]-pt[0],st.Z[k]-pt[1])>.05)out.push([st.X[k],st.Z[k],st.Y[k],1,C.level,0])}
   else{const pt=C.pts[n-1],k=prev-NC;if(Math.hypot(st.X[k]-pt[0],st.Z[k]-pt[1])>.05)out.push([pt[0],pt[1],pt[2],1,C.level,0]);
    for(let i=n-2;i>=0;i--){const p=C.pts[i];out.push([p[0],p[1],p[2],f,i?C.level:C.footLevel,C.k])}
    if(c>=NC){const k2=c-NC;if(Math.hypot(st.X[k2]-C.pts[0][0],st.Z[k2]-C.pts[0][1])>.05)out.push([st.X[k2],st.Z[k2],st.Y[k2],1,st.L[k2],0])}
    else{out.push([E.wx(c%GW),E.wz((c/GW)|0)]);lastFloorCell=true}}}
  else if(c>=NC){const k=c-NC;out.push([st.X[k],st.Z[k],st.Y[k],1,st.L[k],0])}
  else{out.push([E.wx(c%GW),E.wz((c/GW)|0)]);lastFloorCell=true}
  prev=c}
 const end=chain.length?chain[chain.length-1]:s;
 if(!found){out.push([tx,tz]);return out}
 if(end>=NC){out.push([tx,tz,ty==null?st.Y[end-NC]:ty,1,tl||st.L[end-NC],0]);return out}
 if(lastFloorCell)out[out.length-1]=[tx,tz];else out.push([tx,tz]);return out}
function stats(){return{nodes:st.N,edges:st.NE,decks:decks.size,connectors:conns.size,ladders:st.ladders.length,over:st.over,ver:st.ver}}
return{cfg,st,KIND,KNAME,NOGO,init,deck,balcony,link,connector,close,remove,clear,build,sync,nearest,ground,on,edgeOf,emit,stats,decks,conns};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=UPW;
