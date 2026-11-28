// fx.disasters.js (27 Nov 2026, "Draw disasters, rubble and walls"): drawing for modules/disasters.js.
// Fire flames and smoke, the flood water plane, rockfall debris and fire-break lanes.
// The logic stays in disasters.js. This module only shows it, through the view hooks disasters.js calls on DIS.ENV:
// fireStart, fireBlaze, fireOut, flood, bury, clearLane. Building damage, ruin and displacement are drawn by fx.rubble.js.
// Deterministic: flicker and smoke come from hash(id, count), never Math.random, never the wall clock.
// Caps keep draw calls and memory bounded. Instance counts never change: inactive slots are scaled to zero.
// Node: `node modules/fx.test.js`. Browser: inline after disasters.js and wire as in fx.ADOPT.md.
(function(root){
'use strict';

const DEF={maxFlames:64,maxSmoke:192,maxRubble:1536,maxFloodCells:9000,
 smokeEvery:.55,smokeLife:6,smokeRise:2.6,smokeW:1.2,flameH:2.4,flameW:1.3,
 rubbleMax:.9,rubblePer:3,floodOpacity:.5,floodLift:.03,datum:0,
 laneH:.08,laneColour:0x7a6246,emberColour:0x8a2e0c,
 flameColours:[0xffb347,0xff7a1a,0xffd98a],smokeColour:0x5a5550,
 rubbleColours:[0x8a7d6b,0x6f655a,0xa39a8a],waterColour:0x2f5f73,
 wind:()=>({x:0,z:0})};

function hash(s){let h=2166136261>>>0;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,1274126177);h^=h>>>16;return(h>>>0)/4294967296}
// column-major 4x4 with translation and scale only, written into a Float32Array slot
function putMat(a,i,x,y,z,sx,sy,sz){const o=i*16;for(let q=0;q<16;q++)a[o+q]=0;a[o]=sx;a[o+5]=sy;a[o+10]=sz;a[o+12]=x;a[o+13]=y;a[o+14]=z;a[o+15]=1}
function zeroMat(a,i){const o=i*16;for(let q=0;q<16;q++)a[o+q]=0}
function freeList(n){const f=[];for(let i=n-1;i>=0;i--)f.push(i);return f}

function make(opt){
 opt=opt||{};
 const T=opt.THREE,scene=opt.scene;
 if(!T||!scene)throw new Error('fx.disasters: needs THREE and scene');
 const C=Object.assign({},DEF,opt.cfg||{});
 const ground=opt.ground||(()=>0);
 const grid=opt.grid||(()=>null);
 // cell k = j*W + i (same as disasters.js cellXZ); centre at x0+(i+.5)*cs
 const cellXZ=opt.cellXZ||((g,k)=>({x:g.x0+((k%g.W)+.5)*g.cs,z:g.z0+(Math.floor(k/g.W)+.5)*g.cs}));
 const col=h=>new T.Color(h);

 const root_=new T.Group();root_.name='fx.disasters';scene.add(root_);

 // every instance slot gets a colour once, so instanceColor exists at full size (three r128 creates it on first setColorAt)
 function inst(geom,mat,cap){
  const m=new T.InstancedMesh(geom,mat,cap);m.frustumCulled=false;
  for(let i=0;i<cap;i++){m.setColorAt(i,col(0xffffff));zeroMat(m.instanceMatrix.array,i)}
  m.instanceMatrix.needsUpdate=true;root_.add(m);return m;
 }

 const flameM=inst(new T.ConeGeometry(.5,1,6),new T.MeshBasicMaterial({transparent:true,opacity:.9,depthWrite:false}),C.maxFlames);
 const smokeM=inst(new T.SphereGeometry(.5,6,4),new T.MeshBasicMaterial({color:C.smokeColour,transparent:true,opacity:.35,depthWrite:false}),C.maxSmoke);
 const rubM=inst(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({color:0xffffff}),C.maxRubble);
 const floodMat=new T.MeshBasicMaterial({color:C.waterColour,transparent:true,opacity:C.floodOpacity,depthWrite:false,side:T.DoubleSide});
 const flood=new T.Mesh(new T.BufferGeometry(),floodMat);flood.visible=false;flood.frustumCulled=false;root_.add(flood);
 const laneGeo=new T.BoxGeometry(1,1,1),laneMat=new T.MeshLambertMaterial({color:C.laneColour});

 const flames=new Map();                 // fire id -> {slot,x,z,stage,phase,acc,n}
 const flameFree=freeList(C.maxFlames);
 const puffs=[],smokeFree=freeList(C.maxSmoke);
 const rubFree=freeList(C.maxRubble),buried=new Map(); // cell -> [slots]
 const lanes=new Map();                  // key -> mesh
 let floodSig='';

 function setFlameColour(s,hex){flameM.setColorAt(s.slot,col(hex));if(flameM.instanceColor)flameM.instanceColor.needsUpdate=true}

 function fireStart(f){
  if(!f||flames.has(f.id)||!flameFree.length)return;
  const slot=flameFree.pop(),h=hash('fl|'+f.id);
  const s={slot,x:f.x,z:f.z,stage:'smoulder',phase:h*6.283,acc:0,n:0};
  flames.set(f.id,s);setFlameColour(s,C.emberColour);
 }
 function fireBlaze(f){
  let s=flames.get(f&&f.id);
  if(!s){fireStart(f);s=flames.get(f&&f.id);if(!s)return}
  s.stage='blaze';
  setFlameColour(s,C.flameColours[Math.floor(hash('fc|'+f.id)*C.flameColours.length)%C.flameColours.length]);
 }
 function fireOut(f){
  const s=flames.get(f&&f.id);if(!s)return;
  zeroMat(flameM.instanceMatrix.array,s.slot);flameFree.push(s.slot);flames.delete(f.id);
  flameM.instanceMatrix.needsUpdate=true;
 }

 // flood: one flat quad per wet cell at the water level. Rebuilt only when the set or stage changes.
 function floodSet(set,stage){
  const g=grid();
  if(!set||!set.size||!(stage>.01)||!g){flood.visible=false;floodSig='';return}
  let h=0;for(const k of set)h=(Math.imul(h^k,16777619))>>>0;
  const sig=stage.toFixed(2)+'|'+set.size+'|'+h;
  if(sig===floodSig)return;floodSig=sig;
  const hs=g.cs*.5,y=C.datum+stage+C.floodLift,pos=[],idx=[];let q=0;
  for(const k of set){
   if(q>=C.maxFloodCells)break;
   const p=cellXZ(g,k),b=q*4;
   pos.push(p.x-hs,y,p.z-hs,p.x+hs,y,p.z-hs,p.x+hs,y,p.z+hs,p.x-hs,y,p.z+hs);
   idx.push(b,b+1,b+2,b,b+2,b+3);q++;
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(idx);
  if(flood.geometry&&flood.geometry.dispose)flood.geometry.dispose();
  flood.geometry=geo;flood.visible=true;
 }

 // debris: a few rubble blocks per buried cell, placed by hash so the same cell always gets the same pile
 function bury(cells,on){
  const g=grid();if(!cells||!g)return;
  if(!on){
   for(const k of cells){const sl=buried.get(k);if(!sl)continue;for(const s of sl){zeroMat(rubM.instanceMatrix.array,s);rubFree.push(s)}buried.delete(k)}
   rubM.instanceMatrix.needsUpdate=true;return;
  }
  for(const k of cells){
   if(buried.has(k))continue;
   const p=cellXZ(g,k),sl=[];
   for(let j=0;j<C.rubblePer;j++){
    if(!rubFree.length)break;
    const s=rubFree.pop(),hh=hash('rb|'+k+'|'+j),sz=C.rubbleMax*(.5+.5*hh);
    const ox=(hash('rx|'+k+'|'+j)-.5)*g.cs*.7,oz=(hash('rz|'+k+'|'+j)-.5)*g.cs*.7;
    putMat(rubM.instanceMatrix.array,s,p.x+ox,ground(p.x,p.z)+sz*.4,p.z+oz,sz,sz*.8,sz*1.1);
    rubM.setColorAt(s,col(C.rubbleColours[Math.floor(hash('rc|'+k+'|'+j)*C.rubbleColours.length)]));
    sl.push(s);
   }
   buried.set(k,sl);
  }
  rubM.instanceMatrix.needsUpdate=true;if(rubM.instanceColor)rubM.instanceColor.needsUpdate=true;
 }

 // fire break: a bare strip of ground from (x,z) to (x2,z2), width w. Same strip twice is one strip.
 function clearLane(x,z,x2,z2,w){
  const dx=x2-x,dz=z2-z,L=Math.hypot(dx,dz);if(!(L>.5))return;
  const key=[x,z,x2,z2,w].map(v=>Math.round(v*10)/10).join(',');
  if(lanes.has(key))return;
  const mx=(x+x2)/2,mz=(z+z2)/2;
  const m=new T.Mesh(laneGeo,laneMat);
  m.position.set(mx,ground(mx,mz)+C.laneH/2+.03,mz);
  m.rotation.y=-Math.atan2(dz,dx);
  m.scale.set(L,C.laneH,w||6);
  root_.add(m);lanes.set(key,m);
 }

 // per frame: flicker flames, emit and drift smoke. dt in seconds, t in seconds of game-visual time.
 function update(dt,t){
  dt=Math.min(.25,Math.max(0,dt||0));t=t||0;
  const wind=C.wind()||{x:0,z:0};
  for(const s of flames.values()){
   const kk=s.stage==='blaze'?1:.42;
   const fl=1+.14*Math.sin(t*9+s.phase)+.07*Math.sin(t*23.1+s.phase*1.7);
   const h=C.flameH*kk*fl,w=C.flameW*kk*(1+.08*Math.sin(t*13+s.phase));
   const gy=ground(s.x,s.z);
   putMat(flameM.instanceMatrix.array,s.slot,s.x,gy+h/2+.2,s.z,w,h,w);
   s.acc+=dt;
   while(s.acc>=C.smokeEvery){
    s.acc-=C.smokeEvery;
    if(!smokeFree.length){s.acc=0;break}
    const sl=smokeFree.pop();s.n++;
    const jit=hash('sm|'+s.x+'|'+s.z+'|'+s.n)-.5;
    puffs.push({slot:sl,x:s.x+jit*.8,z:s.z-jit*.6,y0:gy+h+.2,age:0,
     life:C.smokeLife*(.8+.4*hash('sl|'+s.n)),s0:C.smokeW*kk,wx:wind.x,wz:wind.z});
   }
  }
  for(let i=puffs.length-1;i>=0;i--){
   const p=puffs[i];p.age+=dt;
   if(p.age>=p.life){zeroMat(smokeM.instanceMatrix.array,p.slot);smokeFree.push(p.slot);puffs.splice(i,1);continue}
   const f=p.age/p.life,sc=p.s0*(.6+1.6*f);
   putMat(smokeM.instanceMatrix.array,p.slot,p.x+p.wx*p.age*.5,p.y0+C.smokeRise*f,p.z+p.wz*p.age*.5,sc,sc,sc);
  }
  flameM.instanceMatrix.needsUpdate=true;smokeM.instanceMatrix.needsUpdate=true;
 }

 function stats(){
  return{flames:flames.size,flameSlots:C.maxFlames-flameFree.length,smoke:puffs.length,
   buriedCells:buried.size,rubbleSlots:C.maxRubble-rubFree.length,
   floodCells:flood.visible&&flood.geometry&&flood.geometry.attributes?flood.geometry.attributes.position.count/4:0,lanes:lanes.size};
 }

 function dispose(){scene.remove(root_)}

 return{
  // the view hooks disasters.js calls: merge into DIS.ENV (see fx.ADOPT.md)
  hooks:{fireStart,fireBlaze,fireOut,flood:floodSet,bury,clearLane},
  update,stats,dispose,cfg:C,root:root_,
 };
}

const FXD={make,hash,DEF};
if(typeof module!=='undefined')module.exports=FXD;
if(typeof window!=='undefined')window.FXD=FXD;
})(typeof globalThis!=='undefined'?globalThis:this);
