// crowdlod.js (27 Nov 2026): cheap people at a distance.
// Before: every person inside R1 (32 m, 20 low) is a full figure of about 10 meshes, 19 scene objects and 14k triangles, and
// every person beyond is a cylinder; all of them keep a 19-object group in the scene that is walked every frame and posed.
// After:
//  1. MID TIER (R1 .. R2): one small articulated figure per person, drawn with 8 InstancedMeshes shared by the whole town:
//     head, hair, tunic or robe, two legs, two arms. 8 draw calls and about 180 triangles per figure no matter how many people
//     there are (a full figure is 9.8 calls and 13.9k triangles). Legs and arms swing from the agent's own `ph`, `mv`, `sit`,
//     `up`, `carry` fields, so people still walk, sit and carry. Colour per person comes from class, skin and hair (see ADOPT).
//  2. SLEEP: beyond R1 + 8 m the figure's group is taken out of the scene and `pose` skips everything but position and
//     facing, so far people cost about nothing in `updateMatrixWorld`. The sim never reads the group, so it is untouched.
//  3. The full-figure radius R1 comes down to CL.r1 (18 m, 14 m low) because the mid tier now looks fine from there.
//  4. Instances outside the camera frustum are skipped.
// Bone-free on purpose: nothing here names a bone, so the skeleton contract (C_Hips ... S_ sockets) is not touched. When the
// own-body GLBs land, only the near tier changes; this tier keeps working. `a.g.scale.y` (age bucket, e.g. 0.7 child) is honoured.
// Pure view: no sim state is read except x, y, z, face, ph, mv, sit, up, carry, cls; none is written.
// ADOPT: see crowdlod.ADOPT.md (3 required hooks, 1 optional).
const CL={on:true,r1:18,r1low:14,sleepGap:8,wakeGap:4,cap:2200,mesh:null,fr:null,fm:null,inv:null,n:0,
 old:32,R1:18,drawn:0,asleep:0,skipped:0,cull:0,
 SK:[0xe8c39e,0xc99a6b,0x8d5a3b,0xf1d3b8,0x6b4226,0xd8a67a],HR:[0x2a1c14,0x14121a,0x7a4a26,0xb8b4ae,0x5a3a22,0xd8c890],
 TR:[0x5a4a3a,0x3f4560,0x6b5a48,0x4a4460,0x4f4a44],
 ROBE:{seer:1,ruler:1,scholar:1,merchant:1,queen:1},HERO:{guide:1,queen:1}};
// hook 1: replaces `R1=QO.low?20:32` inside lodTick. Keeps lodbudget's adaptive radius when that module is present.
function clR1(){const old=typeof lbR1==='function'?lbR1():(QO.low?20:32);CL.old=old;return CL.R1=CL.on?Math.min(old,QO.low?CL.r1low:CL.r1):old}
// hook 2: replaces the first line of `pose`: `if(clSkip(a,dt))return;`
function clSkip(a,dt){if(!CL.on||a.cd===undefined||a.cd<=CL.R1+CL.wakeGap+2||CL.HERO[a.cls]||a.pk||a.talk>nowT)return false;
 const g=a.g;g.position.set(a.x,a.y-(a.sit&&!a.mv?.36:0)+Math.abs(Math.sin(a.ph))*.04*a.mv,a.z);
 if(a.face!==undefined){let d=a.face-g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));g.rotation.y+=d*Math.min(1,dt*9)}CL.skipped++;return true}
function clInit(){const L=CL,M=THREE;
 const mk=(geo,n)=>{const m=new M.InstancedMesh(geo,new M.MeshLambertMaterial(),L.cap);m.count=0;m.frustumCulled=false;m.name='crowdlod.'+n;m.setColorAt(0,new M.Color(1,1,1));scene.add(m);return m};
 const box=(w,h,d,y)=>{const g=new M.BoxGeometry(w,h,d);g.translate(0,y,0);return g};
 const sph=new M.SphereGeometry(.15,8,6);sph.scale(.92,1.08,1);sph.translate(0,1.56,0);
 const hair=new M.SphereGeometry(.165,8,5,0,Math.PI*2,0,Math.PI*.56);hair.scale(.95,1,1.02);hair.translate(0,1.585,-.012);
 const robe=new M.CylinderGeometry(.22,.39,1.3,8);robe.translate(0,.69,0);
 L.P={head:mk(sph,'head'),hair:mk(hair,'hair'),tunic:mk(box(.42,.62,.25,1.04),'tunic'),robe:mk(robe,'robe'),
  legL:mk(box(.13,.8,.14,-.4),'legL'),legR:mk(box(.13,.8,.14,-.4),'legR'),armL:mk(box(.1,.62,.11,-.31),'armL'),armR:mk(box(.1,.62,.11,-.31),'armR')};
 L.fr=new M.Frustum;L.fm=new M.Matrix4;L.inv=new M.Matrix4;L.c=new M.Color;L.v=new M.Vector3;L.sp=new M.Sphere(L.v,2.2);L.mm=new M.Matrix4}
// one part: pivot offset (ox,oy,oz) in figure space, rotation about X by swing, then the figure's yaw, uniform scale sc
function clPart(m,i,px,py,pz,cy,sy,ox,oy,oz,c,s,sc){const e=CL.mm.elements;
 e[0]=cy*sc;e[1]=0;e[2]=-sy*sc;e[3]=0;
 e[4]=sy*s*sc;e[5]=c*sc;e[6]=cy*s*sc;e[7]=0;
 e[8]=sy*c*sc;e[9]=-s*sc;e[10]=cy*c*sc;e[11]=0;
 e[12]=px+(cy*ox+sy*oz)*sc;e[13]=py+oy*sc;e[14]=pz+(-sy*ox+cy*oz)*sc;e[15]=1;m.setMatrixAt(i,CL.mm)}
function clHash(a){if(a.cid===undefined)a.cid=CL.n++;let h=(a.cid+1)*2654435761>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return h>>>0}
function clCol(m,i,hex,k){const c=CL.c.setHex(hex);if(k!==1)c.multiplyScalar(k);m.setColorAt(i,c)}
// hook 3: call once per frame right after lodTick() in `frame`.
function clTick(){if(!started||!CL.on)return;if(!CL.P)clInit();
 const P=CL.P,cx=cam.position.x,cz=cam.position.z,R1=CL.R1,R2=QO.low?120:220,old=CL.old;
 cam.updateMatrixWorld();CL.inv.copy(cam.matrixWorld).invert();CL.fm.multiplyMatrices(cam.projectionMatrix,CL.inv);CL.fr.setFromProjectionMatrix(CL.fm);
 let nh=0,nt=0,nr=0,nl=0,asleep=0;CL.cull=0;
 for(const a of agents){const dx=a.x-cx,dz=a.z-cz,d=Math.hypot(dx,dz),hero=CL.HERO[a.cls];a.cd=d;const g=a.g;
  // hero figures (guide, queen) keep the old full-figure radius and are never put to sleep inside it
  if(hero){if(d<old){if(!g.visible)g.visible=true;if(a.cs){a.cs=0;scene.add(g)}continue}}
  else if(d<=R1){if(a.cs){a.cs=0;scene.add(g)}g.visible=true;continue}
  const gap=a.cs?CL.wakeGap:CL.sleepGap;
  if(!hero&&d>R1+gap){if(!a.cs){a.cs=1;scene.remove(g)}}else if(a.cs&&d<=R1+CL.wakeGap){a.cs=0;scene.add(g)}
  if(a.cs)asleep++;if(g.visible&&!a.cs)g.visible=false;
  if(d>R2||nh>=CL.cap-1)continue;
  if(d>6){CL.v.set(a.x,a.y+.9,a.z);if(!CL.fr.intersectsSphere(CL.sp)){CL.cull++;continue}}
  // figure state, same rules as `pose`
  const h=clHash(a),sc=(g.scale&&g.scale.y||1)*(1+((h>>>8&15)-7.5)*.006),cy=Math.cos(g.rotation.y),sy=Math.sin(g.rotation.y),
   sit=a.sit&&!a.mv,mv=a.mv||0,sw=Math.sin(a.ph)*.7*mv,hold=a.carry&&a.carry.visible,
   py=a.y-(sit?.36:0)+Math.abs(Math.sin(a.ph))*.04*mv,px=a.x,pz=a.z,
   armC=a.up?-2.7:hold?-1.15:0,aL=a.up?-2.7:hold?-1.15:a.lamp?-.5:-sw,aR=a.up?-2.7:hold?-1.15:sw,
   robe=CL.ROBE[a.cls]||(h>>>4&7)===0&&a.cls==='common',
   gk=.88+(h>>>12&15)*.016,skin=a.sk||CL.SK[h%6],hair=a.hr||CL.HR[(h>>>5)%6],gar=LODC[a.cls]||0x8a6a47;
  clPart(P.head,nh,px,py,pz,cy,sy,0,0,0,1,0,sc);clCol(P.head,nh,skin,1);
  clPart(P.hair,nh,px,py,pz,cy,sy,0,0,0,1,0,sc);clCol(P.hair,nh,hair,1);nh++;
  const T=robe?P.robe:P.tunic,k=robe?nr:nt;clPart(T,k,px,py,pz,cy,sy,0,0,0,1,0,sc);clCol(T,k,gar,gk);robe?nr++:nt++;
  if(!robe){const lc=sit?-1.35:sw,rc=sit?-1.35:-sw,tc=CL.TR[h>>>9&3];
   clPart(P.legL,nl,px,py,pz,cy,sy,-.11,.8,0,Math.cos(lc),Math.sin(lc),sc);clCol(P.legL,nl,tc,1);
   clPart(P.legR,nl,px,py,pz,cy,sy,.11,.8,0,Math.cos(rc),Math.sin(rc),sc);clCol(P.legR,nl,tc,1);nl++}
  const ac=gar;
  // arms are indexed with the tunic/robe-wearer count so every person has two; robes use the same arm meshes
  const ai=nh-1;
  clPart(P.armL,ai,px,py,pz,cy,sy,-.28,1.3,0,Math.cos(aL),Math.sin(aL),sc);clCol(P.armL,ai,ac,gk);
  clPart(P.armR,ai,px,py,pz,cy,sy,.28,1.3,0,Math.cos(aR),Math.sin(aR),sc);clCol(P.armR,ai,ac,gk)}
 // legs mesh is indexed by nl, which skips robed people, so people's head index and leg index differ: that is intended
 for(const[n,m]of[['head',nh],['hair',nh],['tunic',nt],['robe',nr],['legL',nl],['legR',nl],['armL',nh],['armR',nh]]){const M=P[n];M.count=m;M.instanceMatrix.needsUpdate=true;if(M.instanceColor)M.instanceColor.needsUpdate=true}
 // the old cylinder impostor is not used any more
 if(LOD.m)LOD.m.count=0;CL.drawn=nh;CL.asleep=asleep}
