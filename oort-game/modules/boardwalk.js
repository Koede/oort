// boardwalk.js - tiered boardwalks ported from the top-down sim (Forest, 5 Dec 2026: "Let's build it for real"). Pure module (no THREE, no game globals;
// `const BWK` in the game closure, module.exports under node). Rules from the sim's platformDawn, platFeatures, noTris and the undercroft:
//  1. tiers: on every deck level k (1..5) 4 or more houses joined by spans of 12 m or less merge into one boardwalk; a deck needs 2 qualifying spans (leaves are pruned);
//     level k (2 and up) only merges over houses that are CORE of a boardwalk at level k-1 (3+ spans), so the city stacks into separate, narrowing tiers.
//  2. taper (Forest's card pick): only core houses may grow above their boardwalk; an edge house stops one storey above it (floors <= pmax+1).
//  3. no tiny closed triangles: where three decks link in a small loop (under 260 m2), the longest span is dropped.
//  4. features: a boardwalk of 6+ houses grows stalls, performers, tarot tents and planted ring beds on long spans; from 8 houses, small fountains.
//  5. pavilions and pagodas: a house ringed on all eight sides by one boardwalk opens that storey into a pavilion (a pagoda when it is the top storey, level 2+).
//  6. undercroft: space under a boardwalk furnishes itself with age: lanterns first, door mats from day 6, lean-to rooms from day 18 (all counted from the link's birth).
// Seeded hashes only; no day-number triggers for growth (ages only dress the space under a boardwalk, as the sim does). Every number is in BWK.CFG.
const BWK=(function(){
'use strict';
const CFG={
 levels:5, minHouses:4, mergeR:12, mergeDays:10, minSpans:2, coreSpans:3, triArea:260,
 featureMin:6, fountainMin:8, featureMax:10, featureGap:8, bayGap:5, bayR:1.9,
 edgeExtra:1, coreExtra:2, maxStoreys:5,
 matDays:6, roomDays:18, roomRamp:40, lanternEvery:5, lanternDays:4, ringReach:44, ringHit:1.2, ringStep:1.5
};
function hash(s){s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);h^=h>>>16;return h>>>0}
const h01=s=>hash(s)/4294967296;
// ---------- 3. no tiny triangles ----------
// links [{id,a,b,...}], pos: Map nodeId -> [x,z]. Returns the surviving links.
function noTris(links,pos,area){area=area==null?CFG.triArea:area;let E=links.slice(),ch=true;
 const len=q=>{const A=pos.get(q.a),B=pos.get(q.b);return A&&B?Math.hypot(A[0]-B[0],A[1]-B[1]):0};
 while(ch){ch=false;const adj=new Map();
  for(const q of E){if(!adj.has(q.a))adj.set(q.a,new Map());if(!adj.has(q.b))adj.set(q.b,new Map());adj.get(q.a).set(q.b,q);adj.get(q.b).set(q.a,q)}
  for(let i=0;i<E.length&&!ch;i++){const q=E[i],A=pos.get(q.a),B=pos.get(q.b);if(!A||!B)continue;
   for(const [c,q2] of adj.get(q.a)){if(c===q.b||!adj.get(q.b).has(c))continue;const q3=adj.get(q.b).get(c),C=pos.get(c);if(!C)continue;
    const ar=Math.abs((B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]))/2;if(ar>area)continue;
    const w=[q,q2,q3].sort((x,y)=>len(y)-len(x)||(x.id<y.id?-1:1))[0];E=E.filter(e=>e!==w);ch=true;break}}}
 return E}
// ---------- 1. tiers ----------
// balcs: finished balconies [{id,level,house,x,z,y}]; links: finished links [{id,a,b,level,len,bornT}]; opts.allow(b) -> bool (house is core one tier down),
// opts.keep: Set of balcony ids already merged at this level (stay even with fewer spans). Returns groups [{id,level,ids,houses,links,bs,core:Set(house),deg:Map(house->spans),y}].
function groups(balcs,links,T,level,opts){opts=opts||{};const by=new Map();
 for(const b of balcs)if(b.level===level&&(!opts.allow||opts.allow(b)))by.set(b.id,b);
 const keep=opts.keep||new Set(),use=[];
 for(const k of links){if(k.level!==level||!by.has(k.a)||!by.has(k.b))continue;if(k.len>CFG.mergeR)continue;if(k.bornT!=null&&T-k.bornT<CFG.mergeDays)continue;use.push(k)}
 const pos=new Map();for(const b of by.values())pos.set(b.id,[b.x,b.z]);
 let alive=new Set(noTris(use,pos));
 // prune decks with fewer than minSpans spans (a deck already merged at this level stays)
 for(let ch=1;ch;){ch=0;const deg=new Map();for(const k of alive){deg.set(k.a,(deg.get(k.a)||0)+1);deg.set(k.b,(deg.get(k.b)||0)+1)}
  for(const k of Array.from(alive)){const da=deg.get(k.a)||0,db=deg.get(k.b)||0;if((da<CFG.minSpans&&!keep.has(k.a))||(db<CFG.minSpans&&!keep.has(k.b))){alive.delete(k);ch=1}}}
 const par=new Map(),f=a=>{while(par.get(a)!==a){par.set(a,par.get(par.get(a)));a=par.get(a)}return a};
 const inb=new Set();for(const k of alive){inb.add(k.a);inb.add(k.b)}for(const id of inb)par.set(id,id);
 for(const k of alive){const ra=f(k.a),rb=f(k.b);if(ra!==rb)par.set(ra,rb)}
 const out=new Map();for(const id of inb){const r=f(id);if(!out.has(r))out.set(r,{ids:[],bs:[],links:[],houses:new Set()});const g=out.get(r),b=by.get(id);g.ids.push(id);g.bs.push(b);g.houses.add(b.house)}
 for(const k of alive)out.get(f(k.a)).links.push(k);
 const res=[];for(const g of out.values()){const keepIt=g.ids.some(id=>keep.has(id));if(g.houses.size<CFG.minHouses&&!keepIt)continue;
  g.ids.sort();const deg=new Map();for(const k of g.links)for(const id of[k.a,k.b]){const h=by.get(id).house;deg.set(h,(deg.get(h)||0)+1)}
  const core=new Set();for(const [h,d] of deg)if(d>=CFG.coreSpans)core.add(h);
  res.push({id:'bw'+level+':'+g.ids[0],level,ids:g.ids,houses:g.houses,links:g.links,bs:g.bs,core,deg,y:g.bs.reduce((s,b)=>s+b.y,0)/g.bs.length})}
 res.sort((a,b)=>a.id<b.id?-1:1);return res}
// walks the levels bottom-up; returns {gs:[groups], pmax:Map(house->k), pcore:Map(house->k)}
function tiers(balcs,links,T,prev){const gs=[],pmax=new Map(),pcore=new Map();let below=null;
 for(let k=1;k<=CFG.levels;k++){const keep=new Set();if(prev)for(const g of prev)if(g.level===k)for(const id of g.ids)keep.add(id);
  const g=groups(balcs,links,T,k,{allow:k===1?null:(b=>below&&below.has(b.house)),keep});
  const here=new Set();for(const x of g){gs.push(x);for(const h of x.houses)pmax.set(h,k);for(const h of x.core){pcore.set(h,k);here.add(h)}}
  below=here;if(!g.length)break}
 return{gs,pmax,pcore}}
// ---------- 2. taper ----------
// storeys this house may grow to now (current+1) or 0. info: {pmax,pcore} for this house (0 when it is on no boardwalk). target = density target from the caller.
function taper(cur,target,info){const pm=info&&info.pmax||0,pc=info&&info.pcore||0;let tg=target;
 if(pm){if(pc===pm)tg=Math.max(tg,Math.min(CFG.maxStoreys,pm+CFG.coreExtra));else tg=Math.min(tg,pm+CFG.edgeExtra)}
 return Math.min(tg,CFG.maxStoreys)}
// ---------- 4. features ----------
const KINDS=['stall','performer','tarot','bed','fountain','stall','tarot','performer','bed','fountain'];
// g: group; returns [{x,z,y,k,id}]. Spans whose open gap is at least bayGap, hashed order, one feature per featureGap metres, count 1 + (n-6)/2 up to featureMax.
function features(g,seed){const n=g.houses.size;if(n<CFG.featureMin)return[];const want=Math.min(CFG.featureMax,1+Math.floor((n-CFG.featureMin)/2)),cand=[];
 for(const k of g.links){if(k.len<CFG.bayGap||!k.ea||!k.eb)continue;const x=(k.ea[0]+k.eb[0])/2,z=(k.ea[2]+k.eb[2])/2;cand.push({x,z,r:h01(seed+'|bwf|'+k.id+'|'+g.level),ax:k.eb[0]-k.ea[0],az:k.eb[2]-k.ea[2]})}
 cand.sort((a,b)=>a.r-b.r||a.x-b.x);const out=[];
 for(const c of cand){if(out.length>=want)break;if(out.some(o=>Math.hypot(o.x-c.x,o.z-c.z)<CFG.featureGap))continue;let k=KINDS[Math.floor(c.r*997)%KINDS.length];if(k==='fountain'&&n<CFG.fountainMin)k='bed';
  const l=Math.hypot(c.ax,c.az)||1;out.push({x:c.x,z:c.z,y:g.y,k,yaw:Math.atan2(c.ax/l,c.az/l),id:g.id+':f'+out.length})}
 return out}
// ---------- 5. pavilions and pagodas ----------
// H: {x,z,r (half extent), key}; segs: [{ax,az,bx,bz}] spans of the boardwalk NOT touching H; hit(x,z) -> bool for decks of other houses. True when all 8 rays meet a span or deck.
function ringed(H,segs,hit){const dS=(x,z,q)=>{const dx=q.bx-q.ax,dz=q.bz-q.az,t=Math.max(0,Math.min(1,((x-q.ax)*dx+(z-q.az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-q.ax-t*dx,z-q.az-t*dz)};
 for(let r=0;r<8;r++){const dx=Math.cos(r*Math.PI/4+.2),dz=Math.sin(r*Math.PI/4+.2);let ok=false;
  for(let t=H.r+1;t<CFG.ringReach&&!ok;t+=CFG.ringStep){const x=H.x+dx*t,z=H.z+dz*t;ok=(hit&&hit(x,z))||segs.some(q=>dS(x,z,q)<CFG.ringHit)}
  if(!ok)return false}
 return true}
const pavKind=(level,top,x,z,seed)=>(level>=2&&top&&h01(seed+'|pav|'+x.toFixed(0)+','+z.toFixed(0)+'|'+level)<.6)?'pagoda':'pavilion';
// ---------- 6. undercroft ----------
// age in days since the span's link was born, gap = open metres between the two houses. Returns {lanterns,mats,fill}.
function under(age,len,gap){age=Math.max(0,age);const lanterns=Math.min(Math.floor(len/CFG.lanternEvery),1+Math.floor(age/CFG.lanternDays));
 const fill=age>=CFG.roomDays&&gap>3?Math.min(1,(age-CFG.roomDays)/CFG.roomRamp)*(gap-2.4)/2:0;
 return{lanterns,mats:age>=CFG.matDays,fill:Math.round(fill*8)/8}}
// ---------- piece lists (box lists in the hsgrow format: st 0 beam, 1 plank, 2 rail, plus st 3 glow, 4 colour accent) ----------
const box=(out,st,c,x,y,z,sx,sy,sz,ry,rx,rz)=>out.push({st,c,x,y,z,sx,sy,sz,ry:ry||0,rx:rx||0,rz:rz||0});
const rot=(yaw,lx,lz)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return[lx*c+lz*s,-lx*s+lz*c]};
function featurePieces(f,groundY){const out=[],y=f.y,Y=f.yaw||0,P=(lx,lz)=>{const r=rot(Y,lx,lz);return[f.x+r[0],f.z+r[1]]};
 const WOOD=0x7a5a38,DARK=0x4a3420,CLOTH=[0xb8433a,0x3f7f7a,0xd0a23a,0x6a4f8a][hash(f.id)%4],PLK=0x9c7852;
 // a square bay under every feature so there is room beside the span
 {const p=P(0,0);box(out,1,PLK,p[0],y-.03,p[1],3.8,.06,3.8,Y);box(out,0,DARK,p[0],y-.22,p[1],3.6,.14,.14,Y);box(out,0,DARK,p[0],y-.22,p[1],.14,.14,3.6,Y)
  for(const [a,b] of[[-1.8,-1.8],[1.8,-1.8],[-1.8,1.8],[1.8,1.8]]){const q=P(a,b);box(out,2,DARK,q[0],y+.5,q[1],.1,1,.1,Y);if(groundY!=null){const h=y-groundY(q[0],q[1]);if(h>.5&&h<12)box(out,0,DARK,q[0],y-h/2-.1,q[1],.2,h-.2,.2,Y)}}
  for(const [a,b,sx,sz] of[[0,-1.8,3.7,.06],[0,1.8,3.7,.06],[-1.8,0,.06,3.7],[1.8,0,.06,3.7]]){const q=P(a,b);box(out,2,0x8a6a47,q[0],y+.95,q[1],sx,.06,sz,Y)}}
 if(f.k==='stall'){const c=P(0,.4);box(out,4,WOOD,c[0],y+.5,c[1],1.9,1,.8,Y);box(out,1,PLK,c[0],y+1.02,c[1],2.0,.05,.9,Y);
  for(const [a,b] of[[-1,-.4],[1,-.4],[-1,.4],[1,.4]]){const q=P(a,b+.4);box(out,0,DARK,q[0],y+1.1,q[1],.08,2.2,.08,Y)}
  const r=P(0,.4);box(out,4,CLOTH,r[0],y+2.25,r[1],2.4,.07,1.5,Y,.18);box(out,4,0xe9e1d0,r[0],y+1.3,r[1],1.3,.14,.5,Y);box(out,4,0xc8a050,P(.6,.4)[0],y+1.22,P(.6,.4)[1],.3,.3,.3,Y)}
 else if(f.k==='performer'){const c=P(0,0);box(out,4,0x6a4f2c,c[0],y+.12,c[1],2.4,.24,2.4,Y);box(out,4,CLOTH,c[0],y+.26,c[1],1.9,.03,1.9,Y);
  box(out,4,0x2f3f6a,c[0],y+.95,c[1],.45,.8,.3,Y);box(out,4,0xe6c9a0,c[0],y+1.5,c[1],.3,.3,.3,Y);box(out,4,0x6a4f2c,P(.3,.1)[0],y+1.0,P(.3,.1)[1],.1,.5,.34,Y,0,0,.5);
  for(const s of[-1,1]){const q=P(s*1.3,-1.1);box(out,0,DARK,q[0],y+1.3,q[1],.07,2.6,.07,Y);box(out,3,0xffc86a,q[0],y+2.7,q[1],.2,.2,.2,Y)}}
 else if(f.k==='tarot'){for(const s of[-1,1]){const q=P(s*.55,0);box(out,4,s>0?0x5a3f7a:0x6b4a8e,q[0],y+1.25,q[1],.08,2.6,2.0,Y,0,s*.45,0)}
  const b=P(0,0);box(out,4,0x4a2f64,b[0],y+.04,b[1],1.6,.05,1.8,Y);box(out,4,0x3a2450,b[0],y+.6,b[1],.7,.1,.5,Y);box(out,3,0xffc86a,b[0],y+.72,b[1],.14,.14,.14,Y);
  const q=P(0,1.2);box(out,3,0xffc86a,q[0],y+2.0,q[1],.2,.2,.2,Y)}
 else if(f.k==='bed'){const g0=P(0,0);box(out,4,0x4a3a28,g0[0],y+.1,g0[1],3.0,.2,3.0,Y);box(out,4,0x3f6a3a,g0[0],y+.22,g0[1],2.7,.06,2.7,Y);
  for(const [a,b,sx,sz] of[[0,-1.5,3.1,.14],[0,1.5,3.1,.14],[-1.5,0,.14,3.1],[1.5,0,.14,3.1]]){const q=P(a,b);box(out,4,0x8a6a47,q[0],y+.2,q[1],sx,.34,sz,Y)}
  for(let i=0;i<9;i++){const a=((i*3)%3-1)*.8,b=(Math.floor(i/3)-1)*.8,q=P(a,b);box(out,4,[0xd6455a,0xe8c64a,0xc27fd0][i%3],q[0],y+.4,q[1],.22,.3,.22,Y)}}
 else{const g0=P(0,0);const n=8,R=1.35;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,q=P(Math.cos(a)*R,Math.sin(a)*R);box(out,4,0x9a978c,q[0],y+.3,q[1],1.15,.6,.3,Y+(-a)+Math.PI/2*0)}
  box(out,4,0x4f8fb8,g0[0],y+.5,g0[1],2.3,.06,2.3,Y,.0);box(out,4,0x9a978c,g0[0],y+.6,g0[1],.5,1.2,.5,Y);box(out,4,0x9a978c,g0[0],y+1.3,g0[1],.9,.12,.9,Y);box(out,4,0xa8d4ec,g0[0],y+1.65,g0[1],.14,.6,.14,Y)}
 return out}
// house: {x,z,hw,hd,rot,y (deck y of this level),yTop (roof eave y)}; kind 'pavilion'|'pagoda'
function pavilionPieces(h,kind){const out=[],Y=h.rot||0,P=(lx,lz)=>{const r=rot(Y,lx,lz);return[h.x+r[0],h.z+r[1]]};
 const hw=h.hw+.9,hd=h.hd+.9;
 if(kind==='pavilion'){const y0=h.y+3.1;
  for(const [a,b] of[[-1,-1],[1,-1],[-1,1],[1,1]]){const q=P(a*hw,b*hd);box(out,0,0x5a3d1e,q[0],h.y+1.55,q[1],.18,3.1,.18,Y)}
  for(let i=0;i<3;i++){const s=1-i*.28,q=P(0,0);box(out,4,i%2?0xd8c9a2:0xe9dcc0,q[0],y0+.12+i*.22,q[1],hw*2*s+.5,.14,hd*2*s+.5,Y)}
  const q=P(0,0);box(out,4,0xc0392b,q[0],y0+.85,q[1],.2,.4,.2,Y)}
 else{const base=h.yTop;
  for(let i=0;i<3;i++){const s=1-i*.25,y=base+.1+i*.9,q=P(0,0);box(out,4,0x2f6f62,q[0],y,q[1],(h.hw*2+1.6)*s,.16,(h.hd*2+1.6)*s,Y);
   box(out,4,i%2?0xc0392b:0xf1d27a,q[0],y-.08,q[1],(h.hw*2+1.9)*s,.06,(h.hd*2+1.9)*s,Y);
   for(const [a,b] of[[-1,-1],[1,-1],[-1,1],[1,1]]){const c=P(a*(h.hw+.8)*s,b*(h.hd+.8)*s);box(out,4,0xf1d27a,c[0],y+.18,c[1],.18,.3,.18,Y)}}
  const q=P(0,0);box(out,4,0xc0392b,q[0],base+3.0,q[1],.16,.9,.16,Y);box(out,3,0xffc86a,q[0],base+3.55,q[1],.2,.2,.2,Y)}
 return out}
// one span's undercroft pieces. s: {a:[x,z],b:[x,z],y (ground or deck below),hwA,hwB (house half extents along the span),gap,age,deckY,id}
function underPieces(s,groundY){const out=[],dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],L=Math.hypot(dx,dz)||1,nx=dx/L,nz=dz/L,yaw=Math.atan2(nx,nz);
 const u=under(s.age,L,s.gap),gy=(x,z)=>s.y!=null?s.y:(groundY?groundY(x,z):0),fl=s.floor!==false;
 for(let i=1;i<=u.lanterns;i++){const t=i/(u.lanterns+1),x=s.a[0]+dx*t+nz*1.4*(i%2?1:-1),z=s.a[1]+dz*t-nx*1.4*(i%2?1:-1);
  box(out,0,0x3a2a1a,x,s.deckY-.35,z,.04,.7,.04,0);box(out,3,0xffc86a,x,s.deckY-.8,z,.22,.28,.22,0)}
 if(!fl)return out;
 for(let [px,pz,sg,hw] of[[s.a[0],s.a[1],1,s.hwA],[s.b[0],s.b[1],-1,s.hwB]]){
  const fill=u.fill;hw=hw||0;const ex=px+nx*sg*(hw+fill),ez=pz+nz*sg*(hw+fill);
  // a room walled in under the deck: the deck is its ceiling, so it fills the storey from floor to deck underside and reads as part of the street, not a shed
  if(fill>.3){const w=s.w||3.2,mx=(px+nx*sg*hw+ex)/2,mz=(pz+nz*sg*hw+ez)/2,g=Math.max(gy(px+nx*sg*hw,pz+nz*sg*hw),gy(ex,ez)),h=s.deckY-g-.22;
   if(h>1.9&&h<=UNDER.maxH){const cy=g+h/2,ox=ex-nx*sg*.06,oz=ez-nz*sg*.06,px2=nz,pz2=-nx;
    box(out,4,UNDER.wall,mx,cy,mz,w,h,fill,yaw);
    box(out,0,UNDER.beam,mx,g+h-.08,mz,w+.08,.16,fill+.04,yaw);
    for(const sd of[-1,1])box(out,0,UNDER.beam,ox+px2*sd*(w/2),cy,oz+pz2*sd*(w/2),.16,h,.16,yaw);
    box(out,4,UNDER.door,ex+nx*sg*.03-px2*w*.18,g+.95,ez+nz*sg*.03-pz2*w*.18,.9,1.9,.06,yaw);
    if(h>2.4)box(out,3,0xffd58a,ex+nx*sg*.03+px2*w*.2,g+Math.min(h-.7,1.7),ez+nz*sg*.03+pz2*w*.2,.6,.5,.05,yaw)}}
  if(u.mats){const gx=ex+nx*sg*.8,gz=ez+nz*sg*.8;box(out,4,0x8e2f2a,gx,gy(gx,gz)+.03,gz,1.0,.05,1.8,yaw+Math.PI/2)}}
 return out}
// ---------- 6. upper-tier buildings (Forest 6 Dec: "not just towers bridged by walkways but tall apartments, lopsided placement on building below") ----------
// perches: a house whose highest boardwalk is this one may carry one or two cabins on its roof, set off-centre so they overhang on corbels and turned off its axis.
// apartments: on a boardwalk of aptMin+ houses, the longest spans between two houses that top out at this boardwalk (nothing above to hit) carry a tall block that bridges the span: an open arcade at deck level
// (the walkway runs through), then 2 to 4 storeys of flats with window rows and little balconies. Both are seeded per house or span; visual only, like the sim's undercroft.
const UPPER={perchP:.6,perch2P:.38,aptMin:4,aptPer:6,aptMax:3,aptLen:[5,13],aptW:[4.6,6],aptSt:[2,4],storey:3.1,
 walls:[0xd9c7a6,0xbfa27a,0xc98a5e,0xa9b8ae,0xe3d3b4,0xb7745a],roofs:[0x8a3b2a,0x4f5d6b,0x6b4a2e,0x3f6e5d]};
function uppers(g,info,seed){const U=UPPER,out=[],R=k=>h01(seed+'|up|'+k);
 for(const h of g.houses){if(info.pmax.get(h)!==g.level)continue;if(R('p'+h)>U.perchP)continue;
  const a=R('pa'+h)*Math.PI*2;out.push({kind:'perch',house:h,n:R('p2'+h)<U.perch2P?2:1,ox:Math.cos(a),oz:Math.sin(a),yaw:(R('py'+h)-.5)*.56,sz:.55+R('ps'+h)*.22,col:Math.floor(R('pc'+h)*U.walls.length),roof:Math.floor(R('pr'+h)*U.roofs.length),h2:(R('ph'+h)-.5)})}
 if(g.houses.size>=U.aptMin){const core=g.core||new Set(),hs=g.bs?new Map(g.bs.map(b=>[b.id,b.house])):new Map();
  const ks=(g.links||[]).filter(k=>k.len>=U.aptLen[0]&&k.len<=U.aptLen[1]&&info.pmax.get(hs.get(k.a))===g.level&&info.pmax.get(hs.get(k.b))===g.level).sort((a,b)=>(b.len-a.len)||(R('ak'+a.id)-R('ak'+b.id)));
  const n=Math.min(U.aptMax,Math.max(1,Math.floor(g.houses.size/U.aptPer))),used=new Set();
  for(const k of ks){if(out.filter(o=>o.kind==='apt').length>=n)break;const ha=hs.get(k.a),hb=hs.get(k.b);if(used.has(ha)||used.has(hb))continue;used.add(ha);used.add(hb);
   out.push({kind:'apt',link:k.id,st:U.aptSt[0]+Math.floor(R('as'+k.id)*(U.aptSt[1]-U.aptSt[0]+1)),w:U.aptW[0]+R('aw'+k.id)*(U.aptW[1]-U.aptW[0]),col:Math.floor(R('ac'+k.id)*U.walls.length),roof:Math.floor(R('ar'+k.id)*U.roofs.length),lean:(R('al'+k.id)-.5)*.9})}}
 return out}
// h: host {x,z,hw,hd,rot,yTop}. p: a perch from uppers()
function perchPieces(h,p){const out=[],U=UPPER;let cx=h.x,cz=h.z,y=h.yTop,hw=h.hw,hd=h.hd,yaw=(h.rot||0)+p.yaw,dir=[p.ox,p.oz];
 for(let n=0;n<p.n;n++){const w=Math.max(2.2,hw*2*p.sz),d=Math.max(2.2,hd*2*p.sz),hang=1+.5*n,
   lx=dir[0]*(hw-w/2+hang),lz=dir[1]*(hd-d/2+hang),q=rot(yaw,lx,lz),x=cx+q[0],z=cz+q[1],H=2.7+p.h2*.4,wc=U.walls[(p.col+n)%U.walls.length],rc=U.roofs[(p.roof+n)%U.roofs.length];
  box(out,0,0x4a3320,x,y+.09,z,w+.2,.18,d+.2,yaw);box(out,4,wc,x,y+.18+H/2,z,w,H,d,yaw);
  for(let i=0;i<4;i++){const sc=1-i*.27;box(out,4,rc,x,y+.18+H+.12+i*.3,z,(w+.7)*sc,.3,d+.7,yaw)}{const r=rot(yaw,w*.25,d*.2);box(out,4,0x6b5a4a,x+r[0],y+.18+H+1.2,z+r[1],.4,1.1,.4,yaw)}
  // corbels under the overhanging side: stepped blocks out from the host wall
  for(const t of[-.3,.3]){for(let c=0;c<3;c++){const fx=dir[0],fz=dir[1],ex=fx*(hw+c*.32*Math.abs(fx)),ez=fz*(hd+c*.32*Math.abs(fz)),sx=fz*t*w,sz=-fx*t*d,r=rot(yaw,ex*.98+sx,ez*.98+sz);box(out,0,0x4a3320,cx+r[0],y-.35+c*.14,cz+r[1],.22,.5-c*.12,.22,yaw)}}
  for(const t of[-.25,.25]){const r=rot(yaw,lx+dir[0]*(w/2+.02)+dir[1]*t*w,lz+dir[1]*(d/2+.02)-dir[0]*t*d);box(out,3,0xffd58a,x-q[0]+r[0]+0,y+.18+H*.55,z-q[1]+r[1],.5,.6,.5,yaw)}
  cx=x;cz=z;y=y+.18+H;hw=w/2;hd=d/2;yaw+=-p.yaw*.8;dir=[-dir[1],dir[0]]}
 return out}
// a: {ax,az,bx,bz,y (deck),w,st,col,roof,lean}. The block spans between the two decks; ground storey is an arcade the walkway passes through.
function aptPieces(a){const out=[],U=UPPER,dx=a.bx-a.ax,dz=a.bz-a.az,L=Math.hypot(dx,dz)||1,yaw=Math.atan2(dx,dz),cx=(a.ax+a.bx)/2,cz=(a.az+a.bz)/2,len=L+1.2,wc=U.walls[a.col],rc=U.roofs[a.roof],S=U.storey,y0=a.y+2.7;
 const P=(lx,lz)=>{const r=rot(yaw,lx,lz);return[cx+r[0],cz+r[1]]};
 for(const sx of[-1,1])for(const sz of[-1,-.33,.33,1]){const q=P(sx*(a.w/2-.2),sz*(len/2-.2));box(out,0,0x4a3320,q[0],a.y+1.35,q[1],.3,2.7,.3,yaw)}
 box(out,0,0x4a3320,cx,y0+.1,cz,a.w+.3,.2,len+.3,yaw);
 for(let s=0;s<a.st;s++){const sh=s===a.st-1?0:(s%2?a.lean*.25:-a.lean*.25),q=P(sh,0),yb=y0+.2+s*S;
  box(out,4,wc,q[0],yb+S/2,q[1],a.w-s*.08,S-.1,len,yaw);box(out,0,0x4a3320,q[0],yb+S-.04,q[1],a.w+.12,.14,len+.12,yaw);
  const nw=Math.max(2,Math.floor(len/1.7));for(let i=0;i<nw;i++){const t=(i+.5)/nw-.5;for(const sd of[-1,1]){const r=P(sh+sd*(a.w/2-s*.04+.02),t*len);box(out,(i+s)%3?4:3,(i+s)%3?0x3a2a1a:0xffd58a,r[0],yb+S*.55,r[1],.06,.9,.6,yaw)}}
  if(s<a.st-1){const r=P(sh+(s%2?1:-1)*(a.w/2+.45),(s%3-1)*len*.25);box(out,1,0x8a6a44,r[0],yb+S+.05,r[1],.9,.1,1.8,yaw);box(out,2,0x5a3d1e,r[0],yb+S+.55,r[1],.9,.9,.06,yaw)}}
 const top=y0+.2+a.st*S;for(let i=0;i<4;i++){const sc=1-i*.26;box(out,4,rc,cx,top+.15+i*.32,cz,(a.w+.8)*sc,.32,len+.8,yaw)}
 box(out,0,0x6b5a4a,cx+Math.cos(yaw)*a.w*.25,top+1.2,cz-Math.sin(yaw)*a.w*.25,.5,1.4,.5,yaw);
 return out}
// rooms only where the gap under the deck is about one storey; taller gaps keep lanterns and mats only
const UNDER={maxH:4.4,wall:0xcbb593,beam:0x4a3320,door:0x2a1f14};
// ---------- coves and sea stacks (sim: coast noise; game: seeded rock meshes off the straight baked cliff, the terrain stays as it is) ----------
// Returns {stacks:[{x,z,r,h,tiers:[{dx,dz,r,h}]}], points:[{side,pts:[{x,z,r,h}]}]}. Sea level y=-12 is the caller's. Never within keepX of the Quay and pier, never in z < minZ.
const COAST={stacks:7,keepX:34,xMax:120,zMin:26,zMax:62,gap:10,points:0,footZ:6.5,pointReach:[26,40],pointX:[74,104],rMin:1.5,rMax:3.4,hMin:8,hMax:15};
function coast(seed,o){const C=Object.assign({},COAST,o||{}),R=(k)=>h01(seed+'|coast|'+k),stacks=[];
 // one stack in front of each cove mouth
 coves(seed).forEach((cv,i)=>{const x=cv.xc+(R('mx'+i)-.5)*cv.hw*.9,z=14+R('mz'+i)*9,r=C.rMin+R('mr'+i)*(C.rMax-C.rMin),h=C.hMin+R('mh'+i)*(C.hMax-C.hMin),tiers=[];
  for(let t=0;t<3;t++)tiers.push({dx:(R('mtx'+i+t)-.5)*r*.5,dz:(R('mtz'+i+t)-.5)*r*.5,r:r*(1-t*.28)*(.85+R('mtr'+i+t)*.3),h:h*(t===0?.5:t===1?.32:.18)});stacks.push({x:+x.toFixed(2),z:+z.toFixed(2),r:+r.toFixed(2),h:+h.toFixed(2),tiers})});
 for(let i=0;i<400&&stacks.length<C.stacks;i++){const sd=R('sd'+i)<.5?-1:1,x=sd*(C.keepX+R('x'+i)*(C.xMax-C.keepX)),z=C.zMin+R('z'+i)*(C.zMax-C.zMin),r=C.rMin+R('r'+i)*(C.rMax-C.rMin);
  if(stacks.some(s=>Math.hypot(s.x-x,s.z-z)<C.gap+s.r+r)||z<C.zMin)continue;
  const h=C.hMin+R('h'+i)*(C.hMax-C.hMin),tiers=[];for(let t=0;t<3;t++)tiers.push({dx:(R('tx'+i+t)-.5)*r*.5,dz:(R('tz'+i+t)-.5)*r*.5,r:r*(1-t*.28)*(.85+R('tr'+i+t)*.3),h:h*(t===0?.5:t===1?.32:.18)});
  stacks.push({x:+x.toFixed(2),z:+z.toFixed(2),r:+r.toFixed(2),h:+h.toFixed(2),tiers})}
 // headland points: a curved chain of rock from the cliff foot out to sea and back, so the shore bends into a cove between two arms
 const points=[];if(C.points)for(const sd of[-1,1]){const x0=sd*(C.pointX[0]+R('px'+sd)*(C.pointX[1]-C.pointX[0])),reach=C.pointReach[0]+R('pr'+sd)*(C.pointReach[1]-C.pointReach[0]),bend=(R('pb'+sd)<.5?-1:1)*(.35+R('pc'+sd)*.3),pts=[],n=12;
  for(let i=0;i<n;i++){const t=i/(n-1),z=C.footZ+reach*Math.sin(t*Math.PI*.62)+R('pz'+sd+i)*1.4,x=x0+sd*bend*reach*(1-Math.cos(t*Math.PI*.62))*.9+(R('pj'+sd+i)-.5)*2,r=(4.2-2.4*t)*(.8+R('pq'+sd+i)*.4),h=(11-6*t)*(.8+R('ph'+sd+i)*.4);pts.push({x:+x.toFixed(2),z:+z.toFixed(2),r:+r.toFixed(2),h:+h.toFixed(2)})}
  points.push({side:sd,pts})}
 return{stacks,points}}
// ---------- real coves: the sculpted sea cliff (polish.js `ugCliff`, a face at z about -0.55) is cut back below the lip ----------
// Forest chose real carving (6 Dec). Zones keep clear of Quay and Cove Stair, the Tidewrack lanes (x -66..60), the Diviners' Gate (x 66..76), the cave mouths
// (the Murmur, x -30..10) and the three cantilever balconies (x 120, 30, -55). Each zone gets one seeded cove: a curved bowl, deepest in the middle, cut under the lip.
const COVE={zones:[[128,168],[-168,-130],[-118,-78]],hw:[14,20],depth:[9,14],y0:-2.5,y1:-8.5,wob:.25};
function coves(seed,o){const C=Object.assign({},COVE,o||{}),out=[];C.zones.forEach((z,i)=>{const hw=Math.min(C.hw[0]+h01(seed+'|cvw|'+i)*(C.hw[1]-C.hw[0]),(z[1]-z[0])/2),lo=z[0]+hw,hi=z[1]-hw,xc=lo<hi?lo+h01(seed+'|cvx|'+i)*(hi-lo):(z[0]+z[1])/2;
  out.push({xc:+xc.toFixed(2),hw:+hw.toFixed(2),depth:+(C.depth[0]+h01(seed+'|cvd|'+i)*(C.depth[1]-C.depth[0])).toFixed(2)})});return out}
// how far (m) the face at (x,y) moves back (toward -z): a cosine bowl across x, eased in below the lip between y0 and y1, ragged a little by seeded noise
function recess(x,y,cv,seed,o){const C=Object.assign({},COVE,o||{});let d=0;for(const c of cv){const u=(x-c.xc)/c.hw;if(Math.abs(u)>=1)continue;d=Math.max(d,c.depth*Math.pow(.5+.5*Math.cos(Math.PI*u),1.3))}
 if(!d)return 0;const t=Math.min(1,Math.max(0,(C.y0-y)/(C.y0-C.y1))),sm=t*t*(3-2*t);return d*sm*(1+(h01(seed+'|cw|'+Math.round(x/1.8)+'|'+Math.round(y/2.4))-.5)*C.wob)}
const API={coves,recess,COVE,coast,COAST,CFG,hash,h01,noTris,groups,tiers,taper,features,ringed,pavKind,under,featurePieces,pavilionPieces,underPieces,UNDER,UPPER,uppers,perchPieces,aptPieces};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else if(typeof window!=='undefined')window.BWK_API=API;
return API})();
if(typeof module!=='undefined'&&module.exports)module.exports=BWK;
