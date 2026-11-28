// fx.rubble.js (27 Nov 2026, "Draw disasters, rubble and walls"): what a damaged building looks like.
// Sources: disasters.js view hooks (damage, setOpen, ruin, displace) and upgrades.js UPG.look(L) (boarded, soot, wetLine, rubble).
// Shows: soot on the front, boarded windows while a building is shut after a fire, a dark wet line round the footprint
// after a flood, a rubble pile where a house was ruined, and two or three tents for folk who were displaced.
// Roofs are not drawn here (the exterior and dressing modules own them). roofGone from upgrades is reported in stats only.
// Deterministic: positions come from hash(id, index). No Math.random, no wall clock. Node: `node modules/fx.test.js`.
(function(root){
'use strict';

const DEF={rubbleN:7,tentMax:3,sootColour:0x1d1a17,sootOpacity:.42,wetColour:0x243a44,wetOpacity:.6,
 boardColour:0x6b4f30,stoneColour:0x8c8478,tentColour:0xc9b99a,maxBuildings:900,ground:null};

function hash(s){let h=2166136261>>>0;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,1274126177);h^=h>>>16;return(h>>>0)/4294967296}

function make(opt){
 opt=opt||{};
 const T=opt.THREE,scene=opt.scene;
 if(!T||!scene)throw new Error('fx.rubble: needs THREE and scene');
 const C=Object.assign({},DEF,opt.cfg||{});
 const ground=opt.ground||(()=>0);
 const root_=new T.Group();root_.name='fx.rubble';scene.add(root_);

 const geo={box:new T.BoxGeometry(1,1,1),cone:new T.ConeGeometry(.5,1,5)};
 const mat={
  rubble:new T.MeshLambertMaterial({color:C.stoneColour}),
  soot:new T.MeshBasicMaterial({color:C.sootColour,transparent:true,opacity:C.sootOpacity,depthWrite:false}),
  wet:new T.MeshBasicMaterial({color:C.wetColour,transparent:true,opacity:C.wetOpacity,depthWrite:false}),
  board:new T.MeshLambertMaterial({color:C.boardColour}),
  tent:new T.MeshLambertMaterial({color:C.tentColour}),
 };

 // recs: id -> {b:{id,x,z,y,rad,rot}, dis:{hp,st,open,ruin,disp,beds}, look:{boarded,soot,wetLine,rubble,roofGone}, group}
 const recs=new Map();
 function rec(id,b){
  let r=recs.get(id);
  if(!r){
   if(recs.size>=C.maxBuildings)return null;
   r={b:{id},dis:{hp:100,open:true,ruin:false,disp:false,beds:0},look:{},group:null};
   recs.set(id,r);
  }
  if(b&&Number.isFinite(b.x)&&Number.isFinite(b.z))r.b={id,x:b.x,z:b.z,y:b.y||0,rad:b.rad||4,rot:b.rot||0};
  return r;
 }

 function mesh(g,geometry,material,x,y,z,sx,sy,sz,ry){
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);if(ry)m.rotation.y=ry;g.add(m);return m;
 }

 // what the house shows, from the disaster state and the upgrade look together
 function flags(r){
  const d=r.dis,l=r.look;
  return{
   ruin:!!(d.ruin||l.rubble),
   soot:!!(d.hp<100||l.soot),
   boarded:!!((!d.open&&d.hp<100)||l.boarded),
   wet:!!((!d.open&&d.hp>=100)||l.wetLine),
   disp:!!d.disp,
  };
 }

 function refresh(r){
  if(r.group){root_.remove(r.group);r.group=null}
  const f=flags(r),b=r.b;
  if(!f.ruin&&!f.soot&&!f.boarded&&!f.wet&&!f.disp)return;
  const g=new T.Group();g.name='fx.rubble.'+b.id;
  const gy=b.y||ground(b.x,b.z),rad=b.rad;
  g.position.set(b.x,gy,b.z);g.rotation.y=b.rot||0;
  if(f.ruin){
   // a heap, not a wall: blocks on the footprint, the biggest at the middle
   for(let i=0;i<C.rubbleN;i++){
    const h=hash('ru|'+b.id+'|'+i),sz=.5+.9*hash('rs|'+b.id+'|'+i);
    const a=h*6.283,dist=(i===0?0:rad*.8*hash('rd|'+b.id+'|'+i));
    mesh(g,geo.box,mat.rubble,Math.cos(a)*dist,sz*.35,Math.sin(a)*dist,sz,sz*.7,sz*(.8+.4*hash('rr|'+i)),a);
   }
  }
  if(f.soot&&!f.ruin){
   mesh(g,geo.box,mat.soot,0,2,rad+.03,rad*1.5,1.6,.06);
  }
  if(f.boarded&&!f.ruin){
   for(const x of[-rad*.4,0,rad*.4])mesh(g,geo.box,mat.board,x,1.1,rad+.05,.7,1.1,.08);
  }
  if(f.wet&&!f.ruin){
   mesh(g,geo.box,mat.wet,0,.25,rad,rad*2,.5,.08);
   mesh(g,geo.box,mat.wet,0,.25,-rad,rad*2,.5,.08);
   mesh(g,geo.box,mat.wet,rad,.25,0,.08,.5,rad*2);
   mesh(g,geo.box,mat.wet,-rad,.25,0,.08,.5,rad*2);
  }
  if(f.disp){
   const n=Math.max(1,Math.min(C.tentMax,r.dis.beds||1));
   for(let i=0;i<n;i++){
    const x=rad+3+i*2.5,z=(i%2?1:-1)*.8;
    mesh(g,geo.cone,mat.tent,x,1.1,z,2,2.2,2);
   }
  }
  root_.add(g);r.group=g;
 }

 // disasters.js hooks (merge into DIS.ENV). b is the building record from DIS.ENV.buildings().
 function damage(b,hp){const r=rec(b.id,b);if(!r)return;r.dis.hp=Number.isFinite(hp)?hp:r.dis.hp;refresh(r)}
 function setOpen(b,open){const r=rec(b.id,b);if(!r)return;r.dis.open=!!open;refresh(r)}
 function ruin(b){const r=rec(b.id,b);if(!r)return;r.dis.ruin=true;r.dis.open=false;refresh(r)}
 function displace(b,days,beds){const r=rec(b.id,b);if(!r)return;r.dis.disp=days>0;r.dis.beds=beds||0;refresh(r)}

 // upgrades.js UPG.look(L): pass the look object (id, boarded, soot, wetLine, rubble, roofGone) and the building L
 function look(L,lk){
  if(!L||!lk)return;
  const r=rec(lk.id||L.id,L);if(!r)return;
  r.look={boarded:!!lk.boarded,soot:!!lk.soot,wetLine:!!lk.wetLine,rubble:!!lk.rubble,roofGone:!!lk.roofGone};
  refresh(r);
 }

 function remove(id){const r=recs.get(id);if(!r)return;if(r.group)root_.remove(r.group);recs.delete(id)}

 function stats(){
  let groups=0,ruins=0,tents=0;
  for(const r of recs.values()){if(r.group)groups++;const f=flags(r);if(f.ruin)ruins++;if(f.disp)tents++}
  return{buildings:recs.size,shown:groups,ruins,displaced:tents,roofGone:[...recs.values()].filter(r=>r.look.roofGone).length};
 }

 function dispose(){for(const r of recs.values())if(r.group)root_.remove(r.group);recs.clear();scene.remove(root_)}

 return{hooks:{damage,setOpen,ruin,displace},look,remove,stats,dispose,flags:(id)=>recs.get(id)?flags(recs.get(id)):null,root:root_};
}

const FXRUB={make,hash,DEF};
if(typeof module!=='undefined')module.exports=FXRUB;
if(typeof window!=='undefined')window.FXRUB=FXRUB;
})(typeof globalThis!=='undefined'?globalThis:this);
