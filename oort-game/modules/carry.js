// ---------- carrying: real item limits and visible loads (Forest, 26 Nov 2026: "Realistic plus handcarts"; see carry.ADOPT.md) ----------
// Every hauling role has a trip capacity, and what they carry is drawn ON them:
//  beams, logs, sacks and fish creels ride a shoulder (one per shoulder), bricks ride in a hod on the shoulder, single stones, ore and bars are held
//  in both hands, porters and quarriers push a handcart (wheels turn, load stacked on the bed, pushed empty on the way back).
// Drawing: one InstancedMesh per kind (13 kinds, so at most 13 draw calls, 0 when nobody nearby carries), only for people within RANGE m.
// Rules relied on (already true in the game): stock leaves ST at pickup and arrives at the drop, a.carry.visible means "hands full"
// (the old box stays in the scene scaled to nothing, so pose(), pack.js and dlg.js keep working), people have limbs a.la/a.ra with .lo.
// API: CY.hold(a,kindOrColour,n,colour,sub)  CY.cap(kind)  CY.tick(dt)  CY.pose(a)  CY.on (master switch)  CY.real (false = old trip sizes)
// No day numbers, no randomness, no save data: a load is pure agent state (a.ldk kind, a.ldn count, a.ldc colour, a.ldsub cart load).
var CY=(function(){
const RANGE=60,MAXI=96;
// trip capacity in STOCK UNITS. brick = ashlar unit, beam = beam, rough = rough block (48 bricks), sacks: wheat 3 per sack, flour 15 per sack.
const CAP={creel:2,beam:2,log:1,brick:12,brickBand:8,scafBeam:2,cartBrick:60,cartBeam:8,cartRough:4,masonBrick:48};
const LEGACY={creel:2,beam:12,log:1,brick:20,brickBand:12,scafBeam:4,cartBrick:240,cartBeam:24,cartRough:8,masonBrick:144};
const S={on:true,real:true,CAP,LEGACY,RANGE};
S.cap=k=>(S.real?CAP[k]:LEGACY[k])||1;
// colour -> kind, so a bare carry(a,colour) still draws something sensible
const COL={0xe9e1d0:'brick',0xe2d9c6:'brick',0xdcd2bd:'brick',0xf4efe4:'sack',0x8a6a47:'beam',0x6b4a2e:'log',0xd9b25a:'sack',0x8c86a0:'stone',0x807a95:'stone',0x9690aa:'stone'};
S.kindOf=c=>typeof c==='string'?c:(COL[c]||'stone');
// ---------- geometry: merge boxes, cylinders and spheres into one BufferGeometry with vertex colours ----------
function geo(parts){const P=[],N=[],C=[],I=[];let o=0;const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),nm=new THREE.Matrix3(),col=new THREE.Color(),v=new THREE.Vector3();
 for(const p of parts){const g=p.t==='c'?new THREE.CylinderGeometry(p.r,p.r2===undefined?p.r:p.r2,p.h,p.seg||8):p.t==='s'?new THREE.SphereGeometry(p.r,8,6):new THREE.BoxGeometry(p.w,p.h,p.d);
  q.setFromEuler(e.set(p.rx||0,p.ry||0,p.rz||0));m.compose(new THREE.Vector3(p.x||0,p.y||0,p.z||0),q,new THREE.Vector3(p.sx||1,p.sy||1,p.sz||1));nm.getNormalMatrix(m);
  const pa=g.attributes.position,na=g.attributes.normal;col.set(p.c===undefined?0xffffff:p.c);
  for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(m);P.push(v.x,v.y,v.z);v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);C.push(col.r,col.g,col.b)}
  for(const i of g.index.array)I.push(i+o);o+=pa.count;g.dispose()}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));G.setIndex(I);return G}
const bx=(w,h,d,x,y,z,c,rx,ry,rz)=>({t:'b',w,h,d,x,y,z,c,rx,ry,rz}),cy=(r,h,x,y,z,c,rx,ry,rz,r2,seg)=>({t:'c',r,h,x,y,z,c,rx,ry,rz,r2,seg}),sp=(r,x,y,z,c,sx,sy,sz)=>({t:'s',r,x,y,z,c,sx,sy,sz});
const WOOD=0x8a6a47,DARK=0x5a4330,IRON=0x55545e;
// a brick stack: rows of bricks, white so instanceColor tints them to the piece colour
const bricks=(nx,ny,nz,w,h,d,y0)=>{const o=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)for(let k=0;k<nz;k++)o.push(bx(w*.94,h*.9,d*.94,(i-(nx-1)/2)*w+(j%2?w*.25:0),y0+h/2+j*h,(k-(nz-1)/2)*d,0xffffff));return o};
// Each kind: g() parts in the piece's own frame; slots(n,a) -> [x,y,z,rx,ry,rz,sx,sy,sz] in the carrier's frame (y up, +z forward, shoulders x=+-.22, y~1.42); arm style.
const K={
 beam:{g:()=>[bx(.1,.1,2.3,0,0,0,0xffffff),bx(.105,.105,.04,0,0,1.13,0xd8c9a6),bx(.105,.105,.04,0,0,-1.13,0xd8c9a6)],arm:'shoulder',
  slots:n=>{const o=[];for(let i=0;i<Math.min(2,n);i++){const s=i?1:-1;o.push([s*.2,1.5,.3,0,0,0,1,1,1])}return o}},
 log:{g:()=>[cy(.12,1.6,0,0,0,0x6b4a2e,1.5708,0,0),cy(.112,.02,0,0,.81,0xe3c79a,1.5708,0,0),cy(.112,.02,0,0,-.81,0xe3c79a,1.5708,0,0)],arm:'shoulder',slots:()=>[[-.2,1.52,.2,0,0,0,1,1,1]]},
 hod:{g:()=>[bx(.36,.04,.3,0,0,0,WOOD),bx(.04,.24,.3,-.18,.1,0,WOOD),bx(.04,.24,.3,.18,.1,0,WOOD),bx(.36,.24,.04,0,.1,-.15,WOOD),cy(.025,.9,0,-.45,-.02,DARK)],arm:'shoulder',
  slots:()=>[[-.22,1.52,-.02,-.34,0,.1,1,1,1]]},
 hodBricks:{g:()=>bricks(2,3,2,.16,.07,.13,0),arm:'shoulder',slots:n=>[[-.22,1.54,-.01,-.34,0,.1,1,Math.max(.34,Math.min(1,n/CAP.brick)),1]]},
 stone:{g:()=>[bx(.42,.26,.32,0,0,0,0xffffff),bx(.36,.04,.26,0,.14,0,0xe0e0e8)],arm:'hands',slots:n=>{const o=[[0,1.02,.36,0,0,0,1,1,1]];if(n>1)o.push([0,1.28,.36,0,.2,0,.8,.8,.8]);return o}},
 sack:{g:()=>[sp(.19,0,0,0,0xffffff,1.25,.85,1),cy(.06,.08,-.26,0,0,0xffffff,0,0,1.5708)],arm:'shoulder',
  slots:n=>{const o=[];for(let i=0;i<Math.min(2,n);i++){const s=i?1:-1;o.push([s*.24,1.56,-.02,0,1.5708,0,1,1,1])}return o}},
 // fish creel: a tapered willow basket with the silver catch over the rim (fishcrew.js, hoistcarry.js); fixed colours, so the instance tint is white
 creel:{g:()=>[cy(.17,.28,0,0,0,0xb07a3a,0,0,0,.12,8),cy(.172,.02,0,.14,0,0x8a5a2a,0,0,0,undefined,8),cy(.15,.04,0,.16,0,0xc9d2da,0,0,0,undefined,8),bx(.07,.03,.12,.05,.2,.04,0xaab4bd,.3,.4,0),bx(.03,.3,.03,0,.3,0,DARK)],arm:'shoulder',
  slots:n=>{const o=[];for(let i=0;i<Math.min(2,n);i++){const s=i?1:-1;o.push([s*.25,1.28,.02,0,0,0,1,1,1])}return o}},
 ore:{g:()=>[bx(.36,.2,.28,0,0,0,WOOD),sp(.12,-.08,.12,0,0xffffff,1,.8,1),sp(.1,.09,.13,.04,0xffffff,1,.9,1),sp(.08,.02,.2,-.05,0xffffff)],arm:'hands',slots:()=>[[0,1.0,.36,0,0,0,1,1,1]]},
 bar:{g:()=>[bx(.36,.06,.1,0,0,0,0xffffff),bx(.36,.06,.1,0,.065,.01,0xffffff),bx(.36,.06,.1,0,.13,-.01,0xffffff)],arm:'hands',slots:()=>[[0,1.02,.38,0,0,0,1,1,1]]},
 // handcart: bed, sides, axle, a leg, handles back to the hands (wheels are their own kind so they can turn). Origin on the ground under the axle.
 cart:{g:()=>[bx(.82,.05,1.15,0,.52,0,WOOD),bx(.05,.2,1.15,-.41,.62,0,DARK),bx(.05,.2,1.15,.41,.62,0,DARK),bx(.82,.2,.05,0,.62,.57,DARK),
   bx(.05,.05,1.0,-.3,.74,-.95,DARK,-.12),bx(.05,.05,1.0,.3,.74,-.95,DARK,-.12),cy(.03,1.0,0,.36,0,IRON,0,0,1.5708),bx(.05,.4,.05,0,.3,.45,DARK)],arm:'push',
  slots:()=>[[0,0,1.42,0,0,0,1,1,1]]},
 wheel:{g:()=>[cy(.36,.06,0,0,0,DARK,0,0,1.5708,undefined,12),cy(.06,.1,0,0,0,IRON,0,0,1.5708),bx(.035,.68,.035,0,0,0,WOOD),bx(.035,.035,.68,0,0,0,WOOD)],arm:'push',
  slots:(n,a)=>{const r=-(a.cyRoll||0);return[[-.47,.36,1.42,r,0,0,1,1,1],[.47,.36,1.42,r,0,0,1,1,1]]}},
 cartBricks:{g:()=>bricks(4,4,5,.18,.08,.2,0),arm:'push',slots:n=>[[0,.56,1.42,0,0,0,1,Math.max(.25,Math.min(1,n/CAP.cartBrick)),1]]},
 cartBeams:{g:()=>{const o=[];for(let j=0;j<2;j++)for(let i=0;i<4;i++)o.push(bx(.1,.1,2.1,(i-1.5)*.15,.05+j*.105,0,0xffffff));return o},arm:'push',
  slots:n=>{const f=Math.min(1,n/CAP.cartBeam);return[[0,.56,1.6,0,0,0,Math.max(.25,f),Math.max(.5,f),1]]}},
 cartStone:{g:()=>[bx(.34,.26,.3,-.18,.13,-.25,0xffffff),bx(.32,.24,.32,.18,.12,-.25,0xffffff),bx(.34,.25,.3,-.17,.125,.22,0xffffff),bx(.3,.26,.3,.18,.13,.22,0xffffff)],arm:'push',
  slots:()=>[[0,.56,1.42,0,0,0,1,1,1]]}
};
const SUB={brick:'cartBricks',beam:'cartBeams',stone:'cartStone'};
let M=null;const tm=new THREE.Matrix4(),sm=new THREE.Matrix4(),qq=new THREE.Quaternion(),ee=new THREE.Euler(),c3=new THREE.Color(),pv=new THREE.Vector3(),sv=new THREE.Vector3();
function init(){if(M)return M;M={};for(const k in K){const im=new THREE.InstancedMesh(geo(K[k].g()),new THREE.MeshLambertMaterial({vertexColors:true}),MAXI);
  im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(MAXI*3).fill(1),3);im.count=0;im.frustumCulled=false;im.name='carry.'+k;scene.add(im);M[k]=im}return M}
// start a load. kind: beam log brick(hod) stone sack ore bar, or 'cart' with sub = brick|beam|stone. Colour tints bricks, stone, sacks, ore, bars.
S.hold=(a,what,n,colour,sub)=>{if(!a.carry)return;const k=S.kindOf(what);a.ldk=k;a.ldn=n||1;a.ldc=typeof colour==='number'?colour:(typeof what==='number'?what:0xffffff);a.ldsub=sub||null;a.carry.visible=true;a.carry.scale.setScalar(.001)};
// end a load (the old box stays hidden; nothing else to clean)
S.drop=a=>{if(a.carry)a.carry.visible=false;a.ldk=null;a.ldn=0;a.ldsub=null};
S.cartJob=a=>{if(a.cls!=='worker'||a.job!=='porter'&&a.job!=='quarrier')return false;const RT_=typeof window!=='undefined'&&window.__RT;if(RT_&&RT_.stOf){const R=RT_.stOf(a);if(R&&(R.div||R.hid))return false}return true};
function put(k,s,col){const im=M[k];if(im.count>=MAXI)return;qq.setFromEuler(ee.set(s[3],s[4],s[5]));sm.compose(pv.set(s[0],s[1],s[2]),qq,sv.set(s[6],s[7],s[8]));sm.premultiply(tm);im.setMatrixAt(im.count,sm);
 c3.set(col);im.instanceColor.setXYZ(im.count,c3.r,c3.g,c3.b);im.count++}
// bone-relative fit: near people wear the skinned OortNPC figure (a.hi); read its shoulder and hand bones (in the figure's frame) so a load
// sits on THAT body's shoulder or between ITS hands. Far people use the procedural figure, whose shoulders are at SH.
const SH=1.42,bv=new THREE.Vector3(),gi=new THREE.Matrix4();let fit=null;
function fitOf(a){const C=a.hi;if(!C||!C.on||!C.b)return null;const b=C.b,R=b.R_UpperArm,L=b.L_UpperArm;if(!R||!L)return null;gi.copy(a.g.matrixWorld).invert();
 const y=(o)=>bv.setFromMatrixPosition(o.matrixWorld).applyMatrix4(gi);const f={sh:(y(R).y+y(L).y)/2};const rh=b.R_Hand,lh=b.L_Hand;
 if(rh&&lh){const r=y(rh).clone(),l=y(lh);f.hx=(r.x+l.x)/2;f.hy=(r.y+l.y)/2;f.hz=(r.z+l.z)/2}return f}
const draw=(k,a,n,col)=>{const arm=K[k].arm;for(const s of K[k].slots(n,a)){if(fit){if(arm==='shoulder')s[1]+=fit.sh+.04-SH;else if(arm==='hands'&&fit.hy!==undefined){s[0]=fit.hx;s[1]=fit.hy+.06;s[2]=Math.max(.28,fit.hz+.04)}}put(k,s,col)}};
S.stats={n:0};
// per frame: write instance matrices for carriers near the player
S.tick=function(dt){if(!S.on||typeof scene==='undefined'||typeof agents==='undefined')return;init();for(const k in M)M[k].count=0;let n=0;
 const px=PL.x,pz=PL.z;
 for(const a of agents){if(!a.carry||!a.g||a.g.visible===false)continue;const hold=a.carry.visible&&a.ldk,cartE=!hold&&S.cartJob(a)&&(a.mv||0)>.05;if(!hold&&!cartE)continue;
  const dx=a.x-px,dz=a.z-pz;if(dx*dx+dz*dz>RANGE*RANGE)continue;const g=a.g;g.updateMatrix();tm.copy(g.matrix);if(g.parent&&g.parent!==scene){g.parent.updateMatrixWorld();tm.premultiply(g.parent.matrixWorld)}
  const k=hold?a.ldk:'cart';n++;fit=k==='cart'?null:fitOf(a);
  if(k==='cart'){a.cyRoll=(a.cyRoll||0)+(a.mv||0)*(dt||.016)*3.4;draw('cart',a,1,0xffffff);draw('wheel',a,1,0xffffff);if(hold){const sk=SUB[a.ldsub]||'cartStone';draw(sk,a,a.ldn,sk==='cartBeams'?WOOD:a.ldc)}continue}
  if(k==='brick'){draw('hod',a,1,0xffffff);draw('hodBricks',a,a.ldn,a.ldc);continue}
  if(!K[k])continue;draw(k,a,a.ldn,k==='beam'?WOOD:k==='log'||k==='creel'?0xffffff:a.ldc)}
 for(const k in M){M[k].instanceMatrix.needsUpdate=true;M[k].instanceColor.needsUpdate=true}S.stats.n=n};
// how a person holds what they carry, for charpose.js: hod, shoulder, shoulders (one each side), hands, push (a handcart) or null
S.styleOf=a=>{if(!a.carry)return null;if(!a.carry.visible)return S.on&&S.cartJob(a)&&(a.mv||0)>.05?'push':null;const k=a.ldk;if(k==='cart')return'push';if(k==='brick')return'hod';
 const st=(K[k]||{}).arm;return st==='shoulder'?a.ldn>1&&(k==='beam'||k==='sack'||k==='creel')?'shoulders':'shoulder':'hands'};
// arm pose, run inside pose(a,dt) just before hiPose(a,dt) reads the limb angles: shoulder loads put the near hand up on the load (both for two beams or two sacks), hands loads hold
// both forearms forward, a cart puts both hands low and forward on the handles.
S.pose=a=>{if(!S.on||!a.la||!a.ra||!a.carry)return;const hold=a.carry.visible&&a.ldk,cartE=!hold&&S.cartJob(a)&&(a.mv||0)>.05;if(!hold&&!cartE)return;
 const k=hold?a.ldk:'cart',st=k==='brick'?'shoulder':(K[k]||{}).arm,s=Math.sin(a.ph||0)*.6*(a.mv||0);
 if(st==='shoulder'){const two=a.ldn>1&&(k==='beam'||k==='sack'||k==='creel');a.la.rotation.x=-2.7;a.la.rotation.z=-.25;if(a.la.lo)a.la.lo.rotation.x=-1.2;
  if(two){a.ra.rotation.x=-2.7;a.ra.rotation.z=.25;if(a.ra.lo)a.ra.lo.rotation.x=-1.2}else{a.ra.rotation.x=s;a.ra.rotation.z=0;if(a.ra.lo)a.ra.lo.rotation.x=-.2}}
 else if(st==='hands'){a.la.rotation.x=a.ra.rotation.x=-.75;a.la.rotation.z=a.ra.rotation.z=0;if(a.la.lo){a.la.lo.rotation.x=a.ra.lo.rotation.x=-.8}}
 else if(st==='push'){a.la.rotation.x=a.ra.rotation.x=-.55;a.la.rotation.z=-.08;a.ra.rotation.z=.08;if(a.la.lo){a.la.lo.rotation.x=a.ra.lo.rotation.x=-.15}}};
return S})();
if(typeof window!=='undefined')window.__carry=CY;
