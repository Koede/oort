// upfloors.js - rooms on the upper storeys of shops and inns, and rare households or shops founded on an upper storey (Hanging Streets, batch 7b).
// Forest 3 Dec 2026: "Rooms only for shops and inns" for the extra storeys of grown houses; "some of the upper floors are also houses of their own, but it's rare.
// Some of the second floors are shops that start there, with floors beneath them that are empty."
// Pure rules and room data (node-testable, no THREE, no globals but `UPF`): which storeys have a room and of what kind, where the stair goes, how a room's shell is
// edited (stair up, stairwell down, the street door walled in), which furniture the stair displaces, and the seeded roll that founds a household or shop upstairs.
// The glue (src/adopt/upfloors.py) swaps rooms inside the pocket under the town: stairs are a fade and a new room, as the door is.
// No day-number triggers, no rnd(): everything here is a seeded hash.
(function(root){
'use strict';
const T=.4,WH=2.9,PI=Math.PI;
const CFG={
  homeKinds:['house','cottage','villa','shack','quiet','temple','seer'],   // plain homes and shrines: the upper storeys stay shut
  innStoreys:2,                    // the Inn (bldtypes) is modelled with a jettied upper floor and beds upstairs
  stair:{w:1.0,len:2.61,steps:9,rise:.29,apron:1.5,trig:.6},
  hole:{hw:.7,depth:1.0},          // the stairwell down, in the middle of the street-door wall (the door apron is kept clear by furnish)
  foundPop:30,                     // a storey is only ever founded as a home or shop of its own once the town has this many people
  pHouse:.045,pShop:.035,          // seeded chance per lot that the storey stands as a household's own (house) or a shop that starts upstairs
  shopKinds:['grocer','office','mason','fishmonger','bakery'],
  work:{mason:'mason',office:'office'}   // a business that can keep a workroom of its own kind upstairs
};
function hash(){let h=2166136261>>>0;for(let i=0;i<arguments.length;i++){let v=arguments[i];if(typeof v==='string'){for(let k=0;k<v.length;k++){h^=v.charCodeAt(k);h=Math.imul(h,16777619)>>>0}}else{v=Math.round(v*10)|0;h^=v&0xffff;h=Math.imul(h,16777619)>>>0;h^=v>>>16;h=Math.imul(h,16777619)>>>0}}return h>>>0}
const h01=function(){return(hash.apply(null,arguments)%100000)/100000};
const keyOf=L=>Math.round(L.x*10)+','+Math.round(L.z*10);
const isBiz=k=>!!k&&CFG.homeKinds.indexOf(k)<0;
// storeys of a lot: tall.js sets L.storeys on every generic hall; the Inn is a pseudo lot with a built-in upper floor; anything that is not a hall has one
function storeysOf(L){if(!L||L.kind!=='hall')return 1;if(L.storeys!=null)return Math.max(1,L.storeys|0);if(L.biz==='inn')return CFG.innStoreys;
  return L.wt?Math.max(1,Math.round((L.wt-.4)/3.5)):1}
// what an upper storey of a business holds
function upKind(gk,f,seed,key,prev){if(gk==='tavern')return'guest';
  let pool=['store','house'];if(CFG.work[gk])pool.push(CFG.work[gk]);if(gk==='granary'||gk==='stable')return'store';
  if(prev&&pool.length>1)pool=pool.filter(k=>k!==prev);          // two floors in a row are not the same room
  return pool[Math.floor(h01(seed,'upk',key,f)*pool.length)]}
// plan(L,o): o={groundKind, founded:{f,kind,shop}|null, seed, baseSeed}
// -> {n, ground, biz, founded, floors[1..n]:{f,kind|null,role,seed}, open:[f...], low, stairs}
// floors with kind null are closed (no room, no door). stairs is true when the room swap is needed at all (more than the ground room is open, or the lowest open floor is not the ground).
function plan(L,o){const n=storeysOf(L),gk=o.groundKind,key=keyOf(L),F=o.founded&&o.founded.f<=n&&o.founded.f>=2?o.founded:null,biz=isBiz(gk),
  out={n,ground:gk,biz,founded:F,floors:[null],open:[],low:1,stairs:false};
  for(let f=1;f<=n;f++){let kind=null,role='closed';
    if(F){if(f===F.f){kind=F.kind;role=F.shop?'shop':'home'}else if(f>F.f){kind=upKind(F.shop?F.kind:'house',f,o.seed,key,f>F.f+1?out.floors[f-1].kind:null);role='extra'}}
    else if(f===1){kind=gk;role='ground'}
    else if(biz){kind=upKind(gk,f,o.seed,key,f>2?out.floors[f-1].kind:null);role=kind==='guest'?'guest':kind==='store'?'store':kind==='house'?'living':'work'}
    out.floors[f]={f,kind,role,seed:f===1?(o.baseSeed>>>0):((o.baseSeed^Math.imul(f,0x9E3779B1))>>>0)};
    if(kind)out.open.push(f)}
  out.low=out.open.length?out.open[0]:1;out.stairs=out.open.length>1||out.low>1;return out}
// the rare founded storey: a household's own home or a shop that starts there. Only above a plain home, only once the town has foundPop people, at most one per lot.
function rollFounded(L,f,o){if(!L||f<2||(o.pop||0)<CFG.foundPop||isBiz(o.groundKind)||L.kind!=='hall'||L.door)return null;
  const key=keyOf(L),r=h01(o.seed,'upf',key,f);
  if(r<CFG.pHouse)return{f,kind:'house',shop:0};
  if(r<CFG.pHouse+CFG.pShop)return{f,kind:CFG.shopKinds[Math.floor(h01(o.seed,'upf-kind',key,f)*CFG.shopKinds.length)],shop:1};
  return null}
const LABEL={guest:'Guest rooms',store:'Storeroom',house:'Living rooms',mason:'Workroom',office:'Counting room',grocer:'Shop',fishmonger:'Shop',bakery:'Bakehouse',smithy:'Workroom',tavern:'Taproom'};
const ORD=['','ground floor','second floor','third floor','fourth floor','fifth floor'];
const label=(kind,f)=>(LABEL[kind]||'Rooms')+', '+(ORD[f]||'upper floor');
// ---------- the stair and the stairwell (room = enter.js roomFor result; world metres; y is the pocket floor) ----------
// o={up:bool, down:bool, side:'W'|'E'}. The stair up climbs along a side wall from the back wall to a foot in the room (the foot apron is the trigger).
// The stairwell down is a hole in the floor in the middle of the street-door wall, inside the door apron that furnish keeps clear.
function geom(room,o){const x0=room.x0+T,x1=room.x1-T,z0=room.z0+T,z1=room.z1-T,c=room.door.c,S=CFG.stair,H=CFG.hole,y=room.y,out={};
  if(o.up){const side=o.side==='W'?'W':'E',xa=side==='W'?x0:x1-S.w,xb=xa+S.w,zf=z0+S.len,xm=(xa+xb)/2;
    out.up={side,xa,xb,zf,body:{x0:xa,x1:xb,z0,z1:zf},trig:{x0:xa-.1,x1:xb+.1,z0:zf,z1:zf+S.trig},clear:{x0:xa-.25,x1:xb+.25,z0:z0,z1:zf+S.apron},
      spawnDown:{x:xm+(side==='W'?.15:-.15),y,z:zf+1.15,h:0}}}
  if(o.down){const hz0=z1-H.depth;out.down={hole:{x0:c-H.hw,x1:c+H.hw,z0:hz0,z1},trig:{x0:c-H.hw+.1,x1:c+H.hw-.1,z0:hz0+.3,z1},clear:{x0:c-H.hw-.3,x1:c+H.hw+.3,z0:hz0-.9,z1},spawn:{x:c,y,z:hz0-.75,h:PI}}}
  return out}
const P=(x0,x1,y0,y1,z0,z1,col,role)=>({x0,x1,y0,y1,z0,z1,col,role:role||'wall'});
// edit a shell (enter.js shell() result) in place: parts and colliders; returns sh
function shellEdit(sh,room,g,o){const y=room.y,TIM=[0x7a5636,0x6b4a30],BEAM=0x4a3a28,parts=sh.parts;
  if(o.down&&g.down){const H=g.down.hole,c=room.door.c,dz0=c-1.4/2,dz1=c+1.4/2;
    // the street door is walled in: no daylight panel, no door trim, the gap filled; the stairwell takes its place
    for(let i=parts.length-1;i>=0;i--){const p=parts[i];if(p.role==='daylight'||(p.role==='trim'&&p.z1>room.z1+.001))parts.splice(i,1)}
    const wall=parts.find(p=>p.role==='wall');parts.push(P(dz0,dz1,y-.1,y+2.25,room.z1-T,room.z1,wall?wall.col:0xd9cfb8,'wall'));
    // the floor slab is cut round the well
    const fi=parts.findIndex(p=>p.role==='floor');if(fi>=0){const f=parts.splice(fi,1)[0],add=(a,b,c0,d)=>{if(b-a>.01&&d-c0>.01)parts.push(P(a,b,f.y0,f.y1,c0,d,f.col,'floor'))};
      add(f.x0,H.x0,f.z0,f.z1);add(H.x1,f.x1,f.z0,f.z1);add(H.x0,H.x1,f.z0,H.z0);add(H.x0,H.x1,H.z1,f.z1)}
    // steps going down into the well, a dark shaft behind, a rail on both sides
    for(let i=0;i<5;i++){const za=H.z0+i*(H.z1-H.z0)/5,zb=H.z0+(i+1)*(H.z1-H.z0)/5;parts.push(P(H.x0,H.x1,y-3,y-.26*(i+1),za,zb,TIM[i%2],'stair'))}
    // the shaft: walls below the floor on three sides so the well is not a window onto the sky under the town
    parts.push(P(H.x0-.12,H.x0,y-3.2,y-.1,H.z0-.1,room.z1,BEAM,'beam'),P(H.x1,H.x1+.12,y-3.2,y-.1,H.z0-.1,room.z1,BEAM,'beam'),P(H.x0-.12,H.x1+.12,y-3.2,y-.1,H.z1,room.z1,BEAM,'beam'),P(H.x0,H.x1,y-3.2,y-.1,H.z0-.1,H.z0,BEAM,'beam'));
    for(const x of[H.x0+.03,H.x1-.03]){parts.push(P(x-.03,x+.03,y+.82,y+.9,H.z0,H.z1,BEAM,'beam'));for(const z of[H.z0+.04,H.z1-.1])parts.push(P(x-.04,x+.04,y,y+.9,z-.04,z+.04,BEAM,'beam'))}
    sh.colliders.push({x0:dz0,x1:dz1,z0:room.z1-T,z1:room.z1,off:false,enter:1});
    sh.exit={x0:1e9,x1:1e9+1,z0:1e9,z1:1e9+1};sh.gap={x0:1e9,x1:1e9};sh.spawn=g.down.spawn;sh.dnt=g.down.trig;sh.dnHole=H}
  if(o.up&&g.up){const U=g.up,n=CFG.stair.steps,dz=CFG.stair.len/n,rise=CFG.stair.rise,open=U.side==='E'?U.xa:U.xb;
    for(let i=0;i<n;i++){const za=U.zf-(i+1)*dz,zb=U.zf-i*dz,top=(i+1)*rise;parts.push(P(U.xa,U.xb,y-.1,y+top,za,zb,TIM[i%2],'stair'));
      const mid=(za+zb)/2;parts.push(P(open-.03,open+.03,y+top,y+top+.88,mid-.03,mid+.03,BEAM,'beam'));parts.push(P(open-.04,open+.04,y+top+.84,y+top+.92,za,zb,BEAM,'beam'))}
    for(const x of[U.xa+.05,U.xb-.05])parts.push(P(x-.05,x+.05,y,y+1.1,U.zf-.05,U.zf+.05,BEAM,'beam'));
    sh.upt=U.trig;sh.upSpawn=U.spawnDown}
  return sh}
// ---------- furniture that the stair and the stairwell displace ----------
const hit=(a,b)=>a.x1>b.x0&&a.x0<b.x1&&a.z1>b.z0&&a.z0<b.z1;
// returns a copy of the layout without anything standing in `rects`, and with `solids` added as blocks (the stair body). Pieces on a removed table go with it.
function clearLay(lay,rects,solids){const gone=[],blocks=lay.blocks.filter(b=>{if(rects.some(r=>hit(b,r))){gone.push(b);return false}return true});
  const inGone=(x,z)=>gone.some(b=>x>=b.x0-.02&&x<=b.x1+.02&&z>=b.z0-.02&&z<=b.z1+.02);
  const items=lay.items.filter(it=>{if(it.key==='light')return true;const f=it.fb||it,r=Math.max(f.w||.5,f.d||.5)/2,R={x0:it.x-r,x1:it.x+r,z0:it.z-r,z1:it.z+r};
    if(rects.some(q=>hit(R,q)))return false;if(inGone(it.x,it.z))return false;return true});
  return Object.assign({},lay,{items,blocks:blocks.concat(solids||[])})}
// ---------- keep the floor connected ----------
// Walkability as the pocket enforces it (enter.js S.walkable): inside the room bounds, a .3 m body clear of every block. Flood from `start` on a .2 m grid.
function flood(sh,blocks,sx,sz){const b=sh.bounds,g=.2,body=.3,nx=Math.ceil((b.x1-b.x0)/g)+1,nz=Math.ceil((b.z1-b.z0)/g)+1,seen=new Uint8Array(nx*nz),ok=new Uint8Array(nx*nz);let tot=0;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=b.x0+i*g,z=b.z0+j*g;let w=1;for(const q of blocks)if(x>q.x0-body&&x<q.x1+body&&z>q.z0-body&&z<q.z1+body){w=0;break}ok[j*nx+i]=w;tot+=w}
  const si=Math.round((sx-b.x0)/g),sj=Math.round((sz-b.z0)/g);let got=0;
  if(si>=0&&sj>=0&&si<nx&&sj<nz&&ok[sj*nx+si]){const st=[sj*nx+si];seen[st[0]]=1;
    while(st.length){const c=st.pop(),i=c%nx,j=c/nx|0;got++;for(const[a,d]of[[1,0],[-1,0],[0,1],[0,-1]]){const A=i+a,B=j+d;if(A<0||B<0||A>=nx||B>=nz)continue;const k=B*nx+A;if(!seen[k]&&ok[k]){seen[k]=1;st.push(k)}}}}
  return{frac:tot?got/tot:0,start:got>0,hits:r=>{for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){if(!seen[j*nx+i])continue;const x=b.x0+i*g,z=b.z0+j*g;if(x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1)return true}return false},
    at:(x,z)=>{const i=Math.round((x-b.x0)/g),j=Math.round((z-b.z0)/g);return i>=0&&j>=0&&i<nx&&j<nz&&!!seen[j*nx+i]}}}
// the stair foot, the stairwell and (most of) the floor must be reachable from the arrival spot; if not, drop the block whose removal helps most (like enter.js does for 92 percent)
function fixReach(sh,lay,start,targets,keep){let L=lay,dropped=0;
  for(let n=0;n<8;n++){const F=flood(sh,L.blocks,start.x,start.z);if(F.start&&F.frac>=.88&&targets.every(t=>t.at?F.at(t.x,t.z):F.hits(t)))break;
    let best=null,bv=-1;for(const b of L.blocks){if(keep&&keep.indexOf(b)>=0)continue;const G=flood(sh,L.blocks.filter(q=>q!==b),start.x,start.z),v=(G.start?1:0)+(targets.every(t=>t.at?G.at(t.x,t.z):G.hits(t))?2:0)+G.frac;if(v>bv){bv=v;best=b}}
    if(!best)break;L=clearLay(L,[best],[]);dropped++}
  return Object.assign({},L,{upDropped:dropped})}
// everything to clear and add for a floor, from geom()
function clearSpec(g){const r=[],s=[];if(g.up){r.push(g.up.clear);s.push(g.up.body)}if(g.down)r.push(g.down.clear);return{rects:r,solids:s}}
// all of it for one floor: displace furniture, add the stair body as a block, keep the floor connected. g=geom(), sh already shellEdit'ed.
function finish(room,sh,lay,g){const cs=clearSpec(g),L=clearLay(lay,cs.rects,cs.solids),start=g.down?g.down.spawn:sh.spawn,targets=[];
  if(g.up){targets.push(g.up.trig);targets.push({at:1,x:g.up.spawnDown.x,z:g.up.spawnDown.z})}if(g.down)targets.push(g.down.trig);
  return fixReach(sh,L,start,targets,cs.solids)}
const API={finish,flood,fixReach,CFG,hash,h01,keyOf,isBiz,storeysOf,upKind,plan,rollFounded,label,geom,shellEdit,clearLay,clearSpec,T,WH};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.UPF=API;
})(typeof window!=='undefined'?window:this);
