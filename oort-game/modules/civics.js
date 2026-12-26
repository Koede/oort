// ---------- civics.js: sixteen more kinds of building for a growing town (Forest, Dec 2026: "more building variety", "more") ----------
// Lime kiln, washhouse, cookshop, tea house, schoolhouse, cider tap, warehouse, loom house, cooperage, fire watch, almshouse, dye works, post house,
// infirmary, map house and song loft, several from the catalogue in oort-design/buildings-and-bazaar.md. Each building is one file in
// modules/civics/ (exterior, and a walk-in interior for most; API in modules/civics/README.md). No jobs or bonuses yet.
// A kind is wanted once the town has `pop` people and the Crown Chest can pay for it beside the payroll. At most one plot is staked at a
// time; the building stands the dawn after its plot is staked. Money moves only through ENV.pay (chest to yard), no Math.random,
// no day numbers. Inline after bldtypes (uses BTINN.kit), followed by modules/civics/*.js. Only top-level name: CIVICS. Glue: src/adopt/civics.py.
const CIVICS=(function(){
'use strict';
const PI=Math.PI;
const KINDS=[];   // filled by def(), kept in order of the population that wants them
const ENV={};   // glue fills this: THREE, scene, hAt, ok, near, claim, center, agents, payroll, EC, DR, pay, day, hour, say, cause, seed
const S={built:{}};   // id -> {x,z,rot,open,at}
const G={},LOT={},ROOM={};
const hsh=(a,b,c)=>BTINN.kit.hsh((ENV.seed?ENV.seed():0)|0,a|0,b|0,c|0);
const def=id=>KINDS.find(k=>k.id===id);
function add(k){if(def(k.id))throw new Error('civics: two buildings named '+k.id);KINDS.push(k);KINDS.sort((a,b)=>a.pop-b.pop||(a.id<b.id?-1:1))}
// ---- geometry ----
let GLASS=null;const glass=()=>GLASS||(GLASS=new ENV.THREE.MeshBasicMaterial({color:0x4d6670}));
const DK=0x3b2c20,WOOD=0x7a5a38,FLAT={plaster:0xe4dbc4,stone:0x969288,tilesTeal:0x3a7f78,tilesClay:0x9a4a2c,planks:0x78563a,timber:0x6e5032,cobble:0x8b8476};
// the drawing kit shared by exteriors and interiors: everything is added to group g
function kit(g){const T=ENV.THREE,{box,mat,tex}=BTINN.kit;
 const tm=(n,tint)=>{const t=tex(n);return t?mat(tint==null?0xffffff:tint,{map:t}):mat(FLAT[n])};
 const B=(w,h,d,x,y,z,col,o)=>box(g,w,h,d,x,y,z,col,o);
 const cyl=(rt,rb,h,x,y,z,col,seg,rx,rz)=>{const m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg||10),typeof col==='string'?tm(col):mat(col));m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(rz)m.rotation.z=rz;g.add(m);return m};
 const glow=(w,h,d,x,y,z,col)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(col,{emissive:col}));m.position.set(x,y,z);g.add(m);return m};
 const barrel=(x,z,y)=>{y=y||0;cyl(.36,.3,.8,x,y+.5,z,0x6a4a2c,10);cyl(.38,.38,.06,x,y+.68,z,0x2f2a26,10)};
 return{THREE:T,g,box:B,cyl,glow,barrel,tm,mat,rnd:hsh,PI,DK,WOOD}}
function build(k,P){const T=ENV.THREE,{box,mat,bake}=BTINN.kit,g=new T.Group(),hw=k.hw,hd=k.hd;
 let lo=1e9,hi=-1e9;const c=Math.cos(P.rot),s=Math.sin(P.rot);for(const u of[-1,0,1])for(const v of[-1,0,1]){const h=ENV.hAt(P.x+u*hw*c+v*hd*s,P.z-u*hw*s+v*hd*c);lo=Math.min(lo,h);hi=Math.max(hi,h)}
 g.position.set(P.x,hi+.05,P.z);g.rotation.y=P.rot;const sk=hi-lo+.8;
 const K=kit(g),B=K.box,cyl=K.cyl,tm=K.tm;K.hw=hw;K.hd=hd;
 K.win=(x,y,z,w,h,ry)=>{const q=new T.Group();q.position.set(x,y,z);q.rotation.y=ry||0;g.add(q);box(q,w+.2,h+.2,.1,0,0,0,DK);
  const p=new T.Mesh(new T.PlaneGeometry(w,h),glass());p.position.z=.07;q.add(p);box(q,.05,h,.04,0,0,.09,DK);box(q,w,.05,.04,0,0,.09,DK);box(q,w+.36,.09,.24,0,-h/2-.14,.1,0x8a8478)};
 K.door=(x,z,w,h)=>{B(w,h,.12,x,h/2,z,0x5a3c24);B(w+.3,.22,.3,x,h+.1,z+.05,'stone');for(const q of[-1,1])B(.18,h,.24,x+q*(w/2+.09),h/2,z+.04,'stone')};
 // pitched roof, ridge along x, with plaster or board gable ends
 K.gable=(w,d,y,rise,tile,end,z0)=>{const zc=z0||0,a=Math.atan2(rise,d/2),len=Math.hypot(d/2,rise)+.45;
  for(const q of[-1,1]){B(w+.7,.16,len,0,y+rise/2+.04,zc+q*(d/4+.16),tile,{rx:q*a})}
  B(w+.8,.18,.34,0,y+rise+.14,zc,0x45382c);
  for(const sx of[-1,1]){const X=sx*w/2,G2=new T.BufferGeometry();G2.setAttribute('position',new T.Float32BufferAttribute(sx>0?[X,y,zc+d/2,X,y,zc-d/2,X,y+rise,zc]:[X,y,zc-d/2,X,y,zc+d/2,X,y+rise,zc],3));
   G2.setAttribute('uv',new T.Float32BufferAttribute([0,0,d/2.6,0,d/5.2,rise/2.6],2));G2.computeVertexNormals();g.add(new T.Mesh(G2,tm(end)))}};
 // hip roof (pyramid on a rectangle), centred on the building
 K.hip=(w,d,y,rise,tile)=>{const a=w/2,b=d/2,P4=[[-a,y,b],[a,y,b],[a,y,-b],[-a,y,-b]],pos=[],uv=[];for(let i=0;i<4;i++){pos.push(...P4[i],...P4[(i+1)%4],0,y+rise,0);uv.push(0,0,w/2.4,0,w/4.8,Math.hypot(rise,b)/2.4)}
  const G2=new T.BufferGeometry();G2.setAttribute('position',new T.Float32BufferAttribute(pos,3));G2.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G2.computeVertexNormals();g.add(new T.Mesh(G2,tm(tile)))};
 K.base=(w,d)=>B(w+.5,sk,d+.5,0,.1-sk/2,0,'stone');
 K.lantern=(x,y,z,col)=>{B(.05,.3,.05,x,y+.3,z,0x2f2a26);K.glow(.26,.34,.26,x,y,z,col)};
 k.exterior(K);
 const out=bake(g);out.userData.civic=k.id;return out}
// ---- the walk-in room (ENTER draws the walls, floor, ceiling, door and light; the building file furnishes it) ----
// Coordinates for k.interior(R): origin at the middle of the floor, y up, door in the +z wall at x=0. The floor runs x in [-W/2,W/2], z in [-D/2,D/2].
function room(k,W,D){const T=ENV.THREE,g=new T.Group(),R=kit(g),B=R.box,cyl=R.cyl,blocks=[];R.W=W;R.D=D;R.H=2.78;
 R.solid=(x,z,w,d)=>{blocks.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2})};
 R.table=(x,z,w,d,h,col)=>{h=h||.76;col=col||WOOD;B(w,.08,d,x,h-.04,z,col);for(const a of[-1,1])for(const b of[-1,1])B(.09,h-.08,.09,x+a*(w/2-.1),(h-.08)/2,z+b*(d/2-.1),DK);R.solid(x,z,w,d)};
 R.bench=(x,z,len,ry)=>{const c=Math.abs(Math.cos(ry||0))>.5,w=c?len:.34,d=c?.34:len;B(w,.08,d,x,.45,z,WOOD);for(const q of[-1,1])B(c?.1:.3,.41,c?.3:.1,x+(c?q*(len/2-.14):0),.205,z+(c?0:q*(len/2-.14)),DK);R.solid(x,z,w,d)};
 R.stool=(x,z)=>{cyl(.19,.19,.07,x,.45,z,WOOD,10);cyl(.05,.09,.42,x,.21,z,DK,6);R.solid(x,z,.34,.34)};
 // a shelf unit against a wall: ry 0 faces +z (back wall), PI/2 faces +x (left wall), -PI/2 faces -x (right wall). goods = list of colours.
 R.shelf=(x,z,len,ry,goods)=>{const q=new T.Group();q.position.set(x,0,z);q.rotation.y=ry||0;g.add(q);const b=BTINN.kit.box;
  for(const a of[-1,1])b(q,.07,1.9,.36,a*(len/2-.035),.95,0,DK);for(let s=0;s<4;s++){const y=.12+s*.54;b(q,len,.05,.36,0,y,0,WOOD);
   if(goods&&goods.length&&s<3)for(let i=0;i<Math.floor((len-.2)/.26);i++){const u=R.rnd(i,s,len*10|0),h=.14+u*.2;b(q,.18,h,.2,-len/2+.2+i*.26,y+.025+h/2,0,goods[(u*97|0)%goods.length])}}
  const c=Math.abs(Math.cos(ry||0))>.5;R.solid(x,z,c?len:.36,c?.36:len)};
 R.barrelAt=(x,z)=>{R.barrel(x,z);R.solid(x,z,.74,.74)};
 R.crate=(x,z,s,col)=>{s=s||.6;B(s,s,s,x,s/2,z,col||0x9a7446);B(s+.02,.06,s+.02,x,s*.75,z,DK);R.solid(x,z,s,s)};
 R.sack=(x,z,col)=>{cyl(.17,.27,.5,x,.25,z,col||0xc9b183,8);cyl(.07,.12,.14,x,.56,z,col||0xc9b183,8);R.solid(x,z,.46,.46)};
 R.rug=(x,z,w,d,col,edge)=>{B(w,.015,d,x,.008,z,edge||DK);B(w-.2,.012,d-.2,x,.02,z,col)};
 R.lamp=(x,y,z,col)=>{B(.04,R.H-y,.04,x,(R.H+y)/2,z,0x2f2a26);R.glow(.2,.26,.2,x,y,z,col||0xffd27a)};
 R.hearth=(x,z,ry)=>{const q=new T.Group();q.position.set(x,0,z);q.rotation.y=ry||0;g.add(q);const b=BTINN.kit.box;b(q,1.5,.28,.7,0,.14,0,'stone');for(const a of[-1,1])b(q,.3,1.1,.6,a*.6,.83,-.02,'stone');b(q,1.6,.22,.72,0,1.48,-.02,'stone');b(q,.9,1.2,.5,0,2.18,-.08,'stone');b(q,.9,1.1,.08,0,.83,-.26,0x241812);
  for(const[fx,fw,fh,col]of[[-.18,.22,.3,0xff7a24],[.12,.28,.42,0xff9a30],[.26,.14,.22,0xffc04a]]){const m=new T.Mesh(new T.BoxGeometry(fw,fh,.12),BTINN.kit.mat(col,{emissive:col}));m.position.set(fx,.28+fh/2,-.08);q.add(m)}
  const c=Math.abs(Math.cos(ry||0))>.5;R.solid(x,z,c?1.6:.75,c?.75:1.6)};
 k.interior(R);
 return{group:BTINN.kit.bake(g),blocks}}
// the layout ENTER asks for when the player walks in: one baked group of furniture plus its colliders, in world coordinates
function layoutFor(k,rm){const W=rm.x1-rm.x0-.8,D=rm.z1-rm.z0-.8,cx=(rm.x0+rm.x1)/2,cz=(rm.z0+rm.z1)/2,key=k.id+'|'+W+'|'+D;
 const r=ROOM[key]||(ROOM[key]=room(k,W,D));
 const items=[{key:'civ',x:cx,y:rm.y,z:cz,make:()=>{r.group.position.set(cx,rm.y,cz);return r.group}}];
 return{items,blocks:r.blocks.map(b=>({x0:b.x0+cx,x1:b.x1+cx,z0:b.z0+cz,z1:b.z1+cz})),reach:1,dropped:0}}
// the pseudo lot the interiors system enters (see __ENLOTS in the game): door on the front face, local +z
function lotOf(k,p){const sr=Math.sin(p.rot),cr=Math.cos(p.rot),o=k.hd+.02;
 return{id:'CIV-'+k.id,eid:'civ-'+k.id,name:k.name,kind:'hall',biz:'civic',done:true,x:p.x,z:p.z,y:ENV.hAt(p.x,p.z),rot:p.rot,rad:Math.hypot(k.hw,k.hd),shape:[0,k.hw+.95,k.hd+.95],
  door:{x:p.x+o*sr,z:p.z+o*cr,nx:sr,nz:cr,w:1.5},paint:k.paint,interiorLayout:rm=>layoutFor(k,rm)}}
const lots=()=>Object.values(LOT);
// ---- site: the best of a seeded stream of spots round the plaza, beside a footpath, clear of everything ----
function pickSite(k){const E=ENV,c=E.center(),r=k.rad||Math.hypot(k.hw,k.hd)+1.2,salt=BTINN.kit.hs(k.id)%1000+3,sp=k.space||16,far=k.space?115:95,tries=k.space?350:700;let best=null,bs=-1e9;
 for(let i=0;i<tries;i++){const a=hsh(salt,i,1)*6.283185,d=30+far*hsh(salt,i,2),x=Math.round((c.x+Math.cos(a)*d)*2)/2,z=Math.round((c.z+Math.sin(a)*d)*2)/2;
  if(!E.ok(x,z,r,k.tol||1.8))continue;if(k.space&&held.some(q=>Math.hypot(x-q.x,z-q.z)<(sp+16)/2))continue;const near=(typeof window!=='undefined'&&window.BT_SITES)||[];if(near.some(q=>Math.hypot(x-q.x,z-q.z)<sp))continue;
  if(Object.keys(S.built).some(id=>Math.hypot(x-S.built[id].x,z-S.built[id].z)<(sp+((def(id)||{}).space||16))/2))continue;
  const n=E.near(x,z,r);if(n.lot<(k.space?1.2:3)||!n.path)continue;const sc=-Math.abs(n.path.d-7)*.3-d*.04-n.slope*2+hsh(salt,i,3)*1.5;
  if(sc>bs){bs=sc;best={x,z,rot:Math.atan2(n.path.x-x,n.path.z-z)}}}
 return best}
// ---- placing, showing ----
function claim(id){const k=def(id),p=S.built[id];ENV.claim('civ-'+id,p,k.hw,k.hd,Math.hypot(k.hw,k.hd)+1.2,{u:k.hw+1.4,v0:-k.hd-1,v1:k.hd+2.2})}
let BATCH=null,dirty=false;
function unshow(id){if(G[id]){delete G[id];dirty=true}delete LOT[id]}
function rebake(){dirty=false;const T=ENV.THREE;if(BATCH){ENV.scene.remove(BATCH);BATCH.traverse(n=>{if(n.isMesh)n.geometry.dispose()})}
 const all=new T.Group();for(const id in G)all.add(G[id].clone(true));BATCH=BTINN.kit.bake(all);BATCH.name='civics';ENV.scene.add(BATCH)}
function show(id){const k=def(id),p=S.built[id];unshow(id);if(!p)return;
 try{if(p.open){G[id]=build(k,p);if(k.interior)LOT[id]=lotOf(k,p)}else{const T=ENV.THREE,g=new T.Group(),c=Math.cos(p.rot),s=Math.sin(p.rot);
   for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const x=p.x+u*k.hw*c+v*k.hd*s,z=p.z-u*k.hw*s+v*k.hd*c;BTINN.kit.box(g,.12,1.3,.12,x,ENV.hAt(x,z)+.65,z,0x6a4a2c);BTINN.kit.box(g,.3,.2,.04,x,ENV.hAt(x,z)+1.35,z,0xb4442c)}
   G[id]=g}
  dirty=true}catch(e){console.warn('[civics] build '+id,e)}}
// stake a plot for kind id (site found), or finish a staked one
function stake(id){const k=def(id),p=pickSite(k);if(!p)return false;S.built[id]={x:p.x,z:p.z,rot:p.rot,open:0,at:ENV.day()|0};claim(id);show(id);return true}
function finish(id){const p=S.built[id];if(!p||p.open)return false;p.open=1;show(id);const k=def(id);
 if(ENV.cause)ENV.cause({sys:'bldtypes',kind:'civic',text:'The '+k.name+' is built. '+k.line,ref:'civ-'+id});if(ENV.say)ENV.say('The '+k.name+' is built.');return true}
function fund(cost){const E=ENV.EC&&ENV.EC();if(!E||!E.chest||!E.till||!E.till.yard||!ENV.pay)return false;const DR=ENV.DR||10,have=E.chest.v!==undefined?E.chest.v:E.chest.coin||0;
 if(have<(5*(ENV.payroll?ENV.payroll():0)+cost)*DR)return false;return ENV.pay(E.chest,E.till.yard,cost*DR,'Crown works: a new building',0)>0}
// Up to two new plots a dawn. The civic buildings (school, infirmary...) are always tried first, then the town-kit ones in an
// order of this world's own, so different towns get different buildings. A kind that finds no room waits its turn again.
let cursor=0,order=null,orderSeed=null,held=[];   // held: plots kept free for civic buildings still to come
function townOrder(){const seed=ENV.seed?ENV.seed():0;if(!order||orderSeed!==seed){orderSeed=seed;const salt=seed%100000;order=KINDS.filter(k=>k.space).sort((a,b)=>hsh(salt,BTINN.kit.hs(a.id)%100000,5)-hsh(salt,BTINN.kit.hs(b.id)%100000,5))}return order}
function dawn(){const d=ENV.day()|0;
 for(const id of Object.keys(S.built))if(!S.built[id].open&&d>S.built[id].at)finish(id);
 const pop=ENV.agents().length,need=k=>!S.built[k.id]&&pop>=k.pop;let made=0,broke=false;
 const tryOne=k=>{const p=pickSite(k);if(!p)return;if(!fund(k.cost)){broke=true;return}S.built[k.id]={x:p.x,z:p.z,rot:p.rot,open:0,at:d};claim(k.id);show(k.id);made++};
 for(const k of KINDS){if(made>=1||broke)break;if(!k.space&&need(k))tryOne(k)}
 held=[];for(const k of KINDS)if(!k.space&&!S.built[k.id]){const p=pickSite(k);if(p)held.push(p)}
 const want=townOrder().filter(need);let looked=0;
 for(let i=0;i<want.length&&made<2&&looked<8&&!broke;i++){looked++;tryOne(want[(cursor+i)%want.length])}
 cursor=want.length?(cursor+Math.max(1,looked-made))%want.length:0}
let lit=-1;
function frame(){if(dirty)rebake();if(!GLASS)return;const h=ENV.hour(),n=h<.22||h>.79?1:0;if(n!==lit){lit=n;GLASS.color.setHex(n?0xffd27a:0x4d6670)}}
const save=()=>({v:1,built:JSON.parse(JSON.stringify(S.built))});
function load(d){for(const id of Object.keys(S.built))unshow(id);S.built={};const b=(d&&d.built)||{};
 for(const k of KINDS){const p=b[k.id];if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))continue;S.built[k.id]={x:p.x,z:p.z,rot:+p.rot||0,open:p.open?1:0,at:p.at|0};claim(k.id);show(k.id)}}
return{def:add,KINDS,ENV,S,pickSite,stake,finish,dawn,frame,save,load,lots,build,room}})();
if(typeof module!=='undefined'&&module.exports)module.exports=CIVICS;
