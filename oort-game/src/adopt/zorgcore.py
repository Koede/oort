# adopt group: zorgcore (file name sorts after wardens.py on purpose) (organic placement of the fixed core buildings). See orgcore.ADOPT.md.
# Moves the hand-placed yards and civic buildings (mason's yard, sawpit, windmill, bakery, Seers' Lodge, Wardens' Hall) from fixed coordinates
# to a seeded, footpath-driven placement, and breaks the mirror symmetry of the plaza stalls and lamps.
# Unchanged on purpose: the house, plaza basin, castle shelf, quarry (all baked into terrain or fixed by earlier decisions).
# Top-level names: ORG (the result) and ORG_* helpers. Own PRNG, never touches rnd(). Seed = WORLD_SEED, so a world stays stable and worlds differ.
_ORG_JS = r"""
// ---------- adopt group: orgcore (seeded organic placement of the core buildings) ----------
function ORG_make(seed){
 let a=(seed>>>0)^0x4f72c0de;const R=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 // the plaza: the basin nudged off the old exact middle, seeded (stays in the flat town); the paving spokes get a seeded turn
 const pa=R()*6.2832,pr=Math.sqrt(R())*5.5,PXc=+(Math.sin(pa)*pr).toFixed(1),PZc=+(-66+Math.cos(pa)*pr*.75).toFixed(1),SPIN=+((R()-.5)*.5).toFixed(3);
 // desire lines: the routes people will walk first (plaza to gate, plaza to the house door, plaza to the west stair, promenade run)
 const P0=[PXc,PZc],SPINE=[[P0,[73,-5]],[P0,[11.5,-6]],[P0,[-20,-9]],[P0,[-60,-40]]];
 const segD=(x,z,s)=>{const[ax,az]=s[0],[bx,bz]=s[1],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))),px=ax+dx*t,pz=az+dz*t;return{d:Math.hypot(x-px,z-pz),px,pz}};
 const nearSpine=(x,z)=>{let b=null;for(const s of SPINE){const r=segD(x,z,s);if(!b||r.d<b.d)b=r}return b};
 // keep-clear discs [x,z,r]: plaza, house and garden, pool, gate, cave stair, promenade strip handled by z bound
 const CLEAR=[[PXc,PZc,28],[10,-16,17],[25,-24.5,10],[73,-5,11],[-20,-9,11]];
 const FIELD=[82,176,-66,-6];
 const ANCH=[ // id, nominal x,z, footprint radius, max drift, setback from a spine (null = free), weight of the nominal pull
  {id:'lodge',x:70,z:-17,fp:9,drift:40,sb:[7,16],w:.03},
  {id:'wh',x:-24,z:-47,fp:8.5,drift:40,sb:[6,14],w:.03},
  {id:'my',x:-80,z:-46,fp:8,drift:30,sb:[10,30],w:.03,riv:[12]},
  {id:'sm',x:52,z:-80,fp:7,drift:22,sb:[8,26],w:.03,riv:[12,24,1],far:[['my',60]]},
  {id:'sp',x:-112,z:-58,fp:8,drift:36,sb:null,w:.03},
  {id:'bk',x:30,z:-42,fp:7,drift:36,sb:[6,16],w:.03},
  {id:'ml',x:112,z:-82,fp:8,drift:40,sb:null,w:.03}];
 // the river (bed centreline from water.js): the smith wants to stand 10 to 22 m off it (quench water, never in it), the yards keep 10 m clear
 const RIV=[[84,-222],[88,-185],[90,-150],[86,-118],[78,-92],[66,-66],[50,-46],[34,-32],[22,-24]];
 const riverD=(x,z)=>{let m=1e9;for(let i=0;i<RIV.length-1;i++)m=Math.min(m,segD(x,z,[RIV[i],RIV[i+1]]).d);return m};
 const out={},placed=[];
 for(const A of ANCH){let best=null,bs=-1e9;const cand=[];
  for(let k=0;k<400;k++){const an=R()*6.2832,rr=Math.sqrt(R())*A.drift,x=A.x+Math.sin(an)*rr,z=A.z+Math.cos(an)*rr;
   if(z>-17-A.fp*.3||z<-86+A.fp*.2||Math.abs(x)>150)continue;
   let ok=1;for(const c of CLEAR)if(Math.hypot(x-c[0],z-c[1])<c[2]+A.fp*.7){ok=0;break}if(!ok)continue;
   if(A.id!=='ml'&&x+A.fp>FIELD[0]&&x-A.fp<FIELD[1]&&z+A.fp>FIELD[2]&&z-A.fp<FIELD[3])continue;
   for(const p of placed)if(Math.hypot(x-p.x,z-p.z)<A.fp+p.fp+7){ok=0;break}if(!ok)continue;
   if(A.riv){const rd=riverD(x,z);if(rd<A.riv[0])continue}
   if(A.far)for(const f of A.far){const q=out[f[0]];if(q&&Math.hypot(x-q.x,z-q.z)<f[1]){ok=0;break}}if(!ok)continue;
   let s=-rr*A.w*10+R()*7;
   if(A.riv&&A.riv[2]){const rd=riverD(x,z);s-=Math.max(0,rd-A.riv[1])*.5}
   if(A.sb){const n=nearSpine(x,z);s-=Math.max(0,A.sb[0]-n.d)*.8+Math.max(0,n.d-A.sb[1])*.35}
   cand.push({x,z,s})}
  if(!cand.length){out[A.id]={x:A.x,z:A.z};placed.push({x:A.x,z:A.z,fp:A.fp});continue}
  cand.sort((p,q)=>q.s-p.s);const top=cand.slice(0,14),pick=top[Math.min(top.length-1,Math.floor(R()*top.length))];
  const n=nearSpine(pick.x,pick.z);
  // face the nearest route (its door looks at the path), plus a small seeded turn so nothing is dead square
  out[A.id]={x:+pick.x.toFixed(1),z:+pick.z.toFixed(1),rot:+(Math.atan2(n.px-pick.x,n.pz-pick.z)+(R()-.5)*.35).toFixed(3)};
  placed.push({x:pick.x,z:pick.z,fp:A.fp})}
 out.px=PXc;out.pz=PZc;out.spin=SPIN;
 // the four plaza lamps sit round the basin at seeded angles, not on mirrored corners
 out.lamps=[0,1,2,3].map(k=>{const an=(k*1.5708+.785)+(R()-.5)*.55,r=30+(R()-.5)*4;return[+(PXc+Math.sin(an)*r).toFixed(1),+(PZc+Math.cos(an)*r).toFixed(1)]});
 return out}
const ORG=ORG_make(WORLD_SEED);
window.__ORG=ORG;
"""
# 0. ORG must exist before the first plaza paint (line ~153), so it goes ahead of hT
rep("function hT(x,z){",_ORG_JS+"function hT(x,z){")
# 1. anchors for the yards
rep("const QW={x:-128,z:-150},MY={x:-46,z:-30},SP={x:-112,z:-58},ML={x:112,z:-82},BK={x:30,z:-42},",
    "const QW={x:-128,z:-150},MY={x:ORG.my.x,z:ORG.my.z},SP={x:ORG.sp.x,z:ORG.sp.z},ML={x:ORG.ml.x,z:ORG.ml.z},BK={x:ORG.bk.x,z:ORG.bk.z},")
# 1b. the blacksmith no longer sits in a row 13 m from the mason: he gets his own seeded anchor (ORG.sm), well away from the yard
rep("let SM={x:MY.x-13,z:MY.z-1,","let SM={x:ORG.sm.x,z:ORG.sm.z,")
# 2. plaza basin, armillary, paving, spokes (base plaza block + bazaar painting)
def _all(a,b,minn=1):
    global s
    assert s.count(a)>=minn,(a[:60],s.count(a)); s=s.replace(a,b)
_all("PX(0),PZ(-66)","PX(ORG.px),PZ(ORG.pz)",2)
_all("PX(0)+Math.cos(a)*27,PZ(-66)+Math.sin(a)*27","PX(ORG.px)+Math.cos(a+ORG.spin)*27,PZ(ORG.pz)+Math.sin(a+ORG.spin)*27",1)
_all("PX(0)+Math.cos(a)*57,PZ(-66)+Math.sin(a)*57","PX(ORG.px)+Math.cos(a+ORG.spin)*57,PZ(ORG.pz)+Math.sin(a+ORG.spin)*57",1)
_all("put(H,Math.sin(a)*4.6,.4,-66+Math.cos(a)*4.6,","put(H,ORG.px+Math.sin(a)*4.6,.4,ORG.pz+Math.cos(a)*4.6,")
_all("put(H,Math.sin(a)*4.6,.84,-66+Math.cos(a)*4.6,","put(H,ORG.px+Math.sin(a)*4.6,.84,ORG.pz+Math.cos(a)*4.6,")
_all("w.position.set(0,.55,-66);","w.position.set(ORG.px,.55,ORG.pz);")
_all("box(0,1,-66,2,2,2,LIME[0]);box(0,2.1,-66,1.4,.2,1.4,BRASS);blk.push({x0:-4.7,x1:4.7,z0:-70.7,z1:-61.3});","box(ORG.px,1,ORG.pz,2,2,2,LIME[0]);box(ORG.px,2.1,ORG.pz,1.4,.2,1.4,BRASS);blk.push({x0:ORG.px-4.7,x1:ORG.px+4.7,z0:ORG.pz-4.7,z1:ORG.pz+4.7});")
_all("arm.position.set(0,5,-66);","arm.position.set(ORG.px,5,ORG.pz);")
_all("halo(HC,0,5,-66,CYAN);","halo(HC,ORG.px,5,ORG.pz,CYAN);")
_all("plazaL.position.set(0,3,-60);","plazaL.position.set(ORG.px,3,ORG.pz+6);")
_all("mark(0,-66,27,2);mark(0,-66,4.4,1);","mark(ORG.px,ORG.pz,27,2);mark(ORG.px,ORG.pz,4.4,1);")
# 3. bazaar centre and lamps
_all("BZC={x:0,z:-66}","BZC={x:ORG.px,z:ORG.pz}")
_all("for(const[x,z]of[[-21,-49],[21,-49],[-21,-83],[21,-83]]){const y=hAt(x,z);","for(const[x,z]of ORG.lamps){const y=hAt(x,z);")
# 4. Seers' Lodge (placed when the first seer is hired)
rep("startLot(1,'tower',{x:70,z:-17,rot:0})","startLot(1,'tower',{x:ORG.lodge.x,z:ORG.lodge.z,rot:ORG.lodge.rot})")
# 5. teleport look target for the mason's yard
if "5:[-46,-30]" in s: rep("5:[-46,-30]","5:[ORG.my.x,ORG.my.z]")  # walkpolish.py (sorts earlier) already points stop 5 at MY (3 Dec merge)
# 6. everything that pulled toward the old exact middle now pulls toward the nudged basin (growth affinity, pioneer paths, travel targets)
_all("Math.hypot(x,z+66)","Math.hypot(x-ORG.px,z-ORG.pz)",1)
_all("[0,-66]","[ORG.px,ORG.pz]",1)
# 7. the dust ring painted round the Green (ground module) and the villages' notion of the centre
_all("cx=PX(0),cz=PZ(-66),R0=78","cx=PX(ORG.px),cz=PZ(ORG.pz),R0=78",1)
_all("center:()=>({x:0,z:-66})","center:()=>({x:ORG.px,z:ORG.pz})",0)
# 8. Wardens' Hall (adopt/wardens.py, runs before this file only in name order: zorgcore sorts after it). Position and turn come from ORG.wh.
_all("const WH_AT={x:-24,z:-47};","const WH_AT={x:ORG.wh.x,z:ORG.wh.z,r:ORG.wh.rot||0};const WH_W=(u,v)=>{const c=Math.cos(WH_AT.r),s=Math.sin(WH_AT.r);return[WH_AT.x+u*c+v*s,WH_AT.z-u*s+v*c]};",1)
_all("const P=(u,v,y,w,h,d,c,ry=0,rx=0,rz=0)=>put(B,x+u,y0+y,z+v,w,h,d,c,ry,rx,rz,0);","const P=(u,v,y,w,h,d,c,ry=0,rx=0,rz=0)=>{const q=WH_W(u,v);return put(B,q[0],y0+y,q[1],w,h,d,c,ry+WH_AT.r,rx,rz,0)};",1)
_all("banner(x,y0+6.6,z+5.1,1.9,0);","{const q=WH_W(0,5.1);banner(q[0],y0+6.6,q[1],1.9,WH_AT.r)}",1)
_all("pkAt(pkSize(rk,2.1,'max'),x-2.8,z+5.9,0)","{const q=WH_W(-2.8,5.9);pkAt(pkSize(rk,2.1,'max'),q[0],q[1],WH_AT.r)}",1)
_all("pkAt(pkSize(ar,1.8),x+3.2,z+5.9,0)","{const q=WH_W(3.2,5.9);pkAt(pkSize(ar,1.8),q[0],q[1],WH_AT.r)}",1)
_all("pkAt(ch,x-5.4,z+5.4,0)","{const q=WH_W(-5.4,5.4);pkAt(ch,q[0],q[1],WH_AT.r)}",1)
_all("pkAt(pkSize(b,1.0),x+bx,z+6.4,0)","{const q=WH_W(bx,6.4);pkAt(pkSize(b,1.0),q[0],q[1],WH_AT.r)}",1)
_all("pkAt(pkSize(sw,.9,'max'),x+1.4,z+6.7,.3)","{const q=WH_W(1.4,6.7);pkAt(pkSize(sw,.9,'max'),q[0],q[1],.3+WH_AT.r)}",1)
