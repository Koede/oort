// lodperson.js (27 Nov 2026): cheap people at mid and far range, and no per-frame cost for people who are not drawn as full figures.
// Problem (PERF-2026-11-27.md): a low-LOD person is 9.8 meshes, 8.8 own geometries and about 14k triangles, and every person
// costs about 13 us a frame even when only a cylinder is drawn, because the 19-object group is still walked by updateMatrixWorld
// and pose() still runs.
// What this does, per frame, for every townsperson (tier by distance from the camera, same R1 and R2 as lodTick):
//   tier 0 full   : d <= R1 and the hi-detail figure is wanted or already on (or hero: Selvari, the Queen). Unchanged: the
//                   group is in the scene, pose() and hiPose() run.
//   tier 1 puppet : up to PP.far metres (70) and not tier 0. ONE merged 260-triangle model, drawn by two InstancedMesh (one for
//                   trousers, one for robes) so every puppet in the city is 2 draw calls and 0 own geometries. Colours (shirt,
//                   legs or robe, skin, hair) are sampled once from the person's own low-LOD mesh, so each puppet is
//                   recognisably the same person. Legs and arms swing with the same walk cycle (a.ph, a.mv); sitting, carrying
//                   and the raised-arm seer pose are mapped. Swing is done in the vertex shader, one attribute row per instance.
//   tier 2 cylinder: PP.far to R2: the old instanced cylinder (400 cap).
//   tier 3 none   : beyond R2, or hidden indoors (a.qin===1, set by quiet.js).
// Tiers 1 to 3 SLEEP: the person's group is taken out of the scene (no matrix walk) and pose()/hiPose() are skipped (a.lz=1).
// The sim is untouched (a.x, a.z, a.ph, a.mv keep running). On wake the group goes back and pose() runs once.
// Puppets behind the camera are not written (cheap view-cone test), also for cylinders.
// Not shown on a puppet (known): carried loads, tools, lamps, headwear, faces. They are visible on tier 0 figures.
// Knobs: PP.on (0 restores the old behaviour exactly, live), PP.far, PP.cap, PP.cull, PP.samp (colour samples per frame).
// Debug: PP.tn = people per tier last frame, PP.draw = puppets written, PP.tri = triangles of one puppet.
// ADOPT: see modules/lodperson.ADOPT.md (two string replacements; module goes before `function lodTick(){`).
const PP={on:1,far:70,cap:600,cull:1,samp:8,tn:[0,0,0,0],draw:0,tri:0,t:0,M:null,ns:0};
function ppGeo(robe){
 const P=[],N=[],I=[],R=[],L=[];let n=0;
 const add=(g,role,lim,x,y,z)=>{const pa=g.attributes.position,na=g.attributes.normal,ix=g.index;
  for(let i=0;i<pa.count;i++){P.push(pa.getX(i)+x,pa.getY(i)+y,pa.getZ(i)+z);N.push(na.getX(i),na.getY(i),na.getZ(i));R.push(role);L.push(lim)}
  for(let i=0;i<ix.count;i++)I.push(ix.getX(i)+n);n+=pa.count;g.dispose()};
 const cy=(rt,rb,h,s)=>new THREE.CylinderGeometry(rt,rb,h,s,1);
 add(cy(.21,.17,.56,6),0,0,0,1.1,0);                     // torso (shirt colour)
 add(cy(.05,.06,.1,5),2,0,0,1.41,0);                     // neck
 add(new THREE.SphereGeometry(.125,6,5),2,0,0,1.55,.01); // head (skin)
 add(new THREE.SphereGeometry(.136,6,4,0,2*Math.PI,0,Math.PI*.56),3,0,0,1.575,-.012); // hair cap
 for(const s of[-1,1]){const lim=s<0?2:-2;                // arms: sleeve and hand, pivot at the shoulder (y 1.34)
  add(cy(.05,.045,.46,5),0,lim,s*.285,1.09,0);add(cy(.04,.036,.12,5),2,lim,s*.285,.8,0)}
 if(robe)add(cy(.2,.4,1.26,8),1,0,0,.67,0);             // robe (leg/robe colour)
 else for(const s of[-1,1]){const lim=s<0?1:-1;          // legs and boots, pivot at the hip (y .8)
  add(cy(.078,.062,.7,5),1,lim,s*.11,.45,0);add(new THREE.BoxGeometry(.11,.07,.22),4,lim,s*.11,.035,.05)}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
 g.setAttribute('aRole',new THREE.Float32BufferAttribute(R,1));g.setAttribute('aLim',new THREE.Float32BufferAttribute(L,1));g.setIndex(I);PP.tri=I.length/3;return g}
function ppMat(){const m=new THREE.MeshLambertMaterial();
 m.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aRole;attribute float aLim;attribute vec3 aTor;attribute vec3 aLeg;attribute vec3 aSkin;attribute vec3 aHair;attribute vec4 aSw;varying vec3 vPC;')
   .replace('#include <begin_vertex>',`vec3 transformed=vec3(position);
 if(aLim!=0.){float th=aLim>1.5?aSw.z:aLim>.5?aSw.x:aLim<-1.5?aSw.w:aSw.y;float py=abs(aLim)>1.5?1.34:.8;float c=cos(th),s=sin(th),yy=transformed.y-py,zz=transformed.z;transformed.y=py+yy*c-zz*s;transformed.z=yy*s+zz*c;}
 vPC=aRole<.5?aTor:aRole<1.5?aLeg:aRole<2.5?aSkin:aRole<3.5?aHair:vec3(.17,.12,.08);`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPC;').replace('#include <color_fragment>','diffuseColor.rgb*=vPC;')};
 return m}
function ppMesh(robe){const g=ppGeo(robe),c=PP.cap,m=new THREE.InstancedMesh(g,PP.mat||(PP.mat=ppMat()),c);
 const at={};for(const[k,s]of[['aTor',3],['aLeg',3],['aSkin',3],['aHair',3],['aSw',4]]){at[k]=new THREE.InstancedBufferAttribute(new Float32Array(c*s),s);at[k].setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,at[k])}
 m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.count=0;scene.add(m);return{m,at,own:new Array(c).fill(null),n:0}}
// ---- colour sampling from the person's own low-LOD meshes (once per person, cached on a.pp) ----
function ppMode(mesh,y0,y1,skip,ref,tol){const pa=mesh.geometry.attributes.position,ca=mesh.geometry.attributes.color,H=new Map;let best=null,bc=0;
 for(let i=0;i<pa.count;i+=3){const y=pa.getY(i);if(y<y0||y>=y1)continue;const r=ca.getX(i),g=ca.getY(i),b=ca.getZ(i);
  if(skip&&Math.abs(r-skip[0])+Math.abs(g-skip[1])+Math.abs(b-skip[2])<.12)continue;
  if(ref){let ok=0;for(const q of ref)if(Math.abs(r-q[0])+Math.abs(g-q[1])+Math.abs(b-q[2])<tol){ok=1;break}if(!ok)continue}
  const k=(r*15.99|0)<<8|(g*15.99|0)<<4|(b*15.99|0);let e=H.get(k);if(!e){e={r:0,g:0,b:0,n:0};H.set(k,e)}e.r+=r;e.g+=g;e.b+=b;e.n++;if(e.n>bc){bc=e.n;best=e}}
 return best?[best.r/best.n,best.g/best.n,best.b/best.n]:null}
const ppRGB=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};
function ppSample(a){let body=null,bn=0;for(const c of a.g.children)if(c.isMesh&&c.geometry&&c.geometry.attributes.color){const n=c.geometry.attributes.position.count;if(n>bn){bn=n;body=c}}
 if(!body)return null;
 const sk=typeof SKIN!=='undefined'?SKIN.map(ppRGB):null,hr=typeof HAIR!=='undefined'?HAIR.map(ppRGB):null;
 const skin=ppMode(body,1.42,9,null,sk,.1)||[.8,.62,.45],hair=ppMode(body,1.42,9,null,hr,.1)||[.16,.11,.08],tor=ppMode(body,.95,1.4,skin)||[.6,.55,.5];
 let leg;if(a.ll){let lm=null;a.ll.traverse(o=>{if(!lm&&o.isMesh&&o.geometry.attributes.color)lm=o});leg=lm&&ppMode(lm,-9,9,null)||[.3,.27,.25]}
 else leg=ppMode(body,.05,.9,skin)||tor;
 return a.pp={tor,leg,skin,hair,robe:!a.ll}}
// ---- the per-frame pass. Returns the number of cylinder instances written (caller sets LOD.m.count). ----
const _ppf=new THREE.Vector3;
function lpAgents(cx,cz,R1,R2){
 const now=performance.now(),dt=Math.min(.1,(now-PP.t)/1000);PP.t=now;
 if(!PP.M)PP.M=[ppMesh(false),ppMesh(true)];
 const[MT,MR]=PP.M;MT.n=MR.n=0;PP.ns=0;PP.tn[0]=PP.tn[1]=PP.tn[2]=PP.tn[3]=0;
 const e=cam.matrixWorld.elements,fx=-e[8],fy=-e[9],fz=-e[10],cy=cam.position.y;
 const th=Math.tan((cam.fov||72)*Math.PI/360),tw=th*(cam.aspect||1.6),cosL=Math.cos(Math.min(1.5,Math.atan(Math.hypot(th,tw))+.16));
 const hr=(typeof hiR==='number'?hiR:28)*1.15+.5;let n=0,pd=0;
 for(const a of agents){const g=a.g,dx=a.x-cx,dz=a.z-cz,d=Math.hypot(dx,dz);
  if(!PP.on){if(a.lz){a.lz=0;scene.add(g)}const far=d>R1;if(g.visible===far)g.visible=!far;if(!far||d>R2||n>=400)continue;
   LOD.o.position.set(a.x,a.y,a.z);LOD.o.updateMatrix();LOD.m.setMatrixAt(n,LOD.o.matrix);LOD.m.setColorAt(n,LOD.c.setHex(LODC[a.cls]||0x8a6a47));n++;continue}
  let tier;const hero=a.cls==='guide'||a.cls==='queen';
  if(a.qin===1)tier=3;else if(hero)tier=0;else if(d<=R1&&(d<=hr||(a.hi&&a.hi.on)))tier=0;else if(d<=PP.far)tier=1;else if(d<=R2)tier=2;else tier=3;
  PP.tn[tier]++;
  if(tier===0){if(a.lz){a.lz=0;scene.add(g);g.visible=true;pose(a,.016)}else if(!g.visible)g.visible=true;continue}
  if(!a.lz){a.lz=1;scene.remove(g)}
  if(tier===3)continue;
  if(PP.cull&&d>8){const ex=dx,ey=a.y+1-cy,ez=a.z-cam.position.z,l=Math.hypot(ex,ey,ez)||1;if((ex*fx+ey*fy+ez*fz)/l<cosL)continue}
  if(tier===1){const P=a.pp||(PP.ns<PP.samp?(PP.ns++,ppSample(a)):null);
   const M=P?(P.robe?MR:MT):null;if(!M||M.n>=PP.cap)tier=2;else{
    if(a.face!==undefined){let q=a.face-g.rotation.y;q=Math.atan2(Math.sin(q),Math.cos(q));g.rotation.y+=q*Math.min(1,dt*9)}
    const i=M.n++,sit=a.sit&&!a.mv,y=a.y-(sit?.36:0)+Math.abs(Math.sin(a.ph))*.04*a.mv,sc=g.scale.x,c=Math.cos(g.rotation.y)*sc,s=Math.sin(g.rotation.y)*sc,A=M.m.instanceMatrix.array,o=i*16;
    A[o]=c;A[o+1]=0;A[o+2]=-s;A[o+3]=0;A[o+4]=0;A[o+5]=sc;A[o+6]=0;A[o+7]=0;A[o+8]=s;A[o+9]=0;A[o+10]=c;A[o+11]=0;A[o+12]=a.x;A[o+13]=y;A[o+14]=a.z;A[o+15]=1;
    const sw=Math.sin(a.ph)*.7*a.mv,hold=a.carry&&a.carry.visible,W=M.at.aSw.array,w=i*4;
    W[w]=sit?-1.35:sw;W[w+1]=sit?-1.35:-sw;
    if(a.up){W[w+2]=W[w+3]=-2.7}else if(hold){W[w+2]=W[w+3]=-1.15}else{W[w+2]=a.lamp?-.5:-sw;W[w+3]=sw}
    if(M.own[i]!==a){M.own[i]=a;const k=i*3,T=M.at;for(const[nm,v]of[['aTor',P.tor],['aLeg',P.leg],['aSkin',P.skin],['aHair',P.hair]]){const r=T[nm].array;r[k]=v[0];r[k+1]=v[1];r[k+2]=v[2];T[nm].needsUpdate=true}}
    pd++;continue}}
  if(n<400){LOD.o.position.set(a.x,a.y,a.z);LOD.o.updateMatrix();LOD.m.setMatrixAt(n,LOD.o.matrix);LOD.m.setColorAt(n,LOD.c.setHex(LODC[a.cls]||0x8a6a47));n++}}
 for(const M of PP.M){M.m.count=M.n;M.m.instanceMatrix.needsUpdate=true;M.at.aSw.needsUpdate=true}PP.draw=pd;return n}
