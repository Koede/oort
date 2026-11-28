// ---------- Millstead: the windmill on the Windmill Plateau, finished (modules/millstead.js, 27 Nov 2026) ----------
// Replaces the first mill's look (a plain cylinder, a cone and four flat boxes that sat BURIED in the hill once the sails were hung: grain.js
// puts the sails at an absolute y of 7.9 but the plateau is at y 12.6) with a proper tower mill: rubble footing, limewashed tapered tower,
// timber bands, a gallery with railing and stair, a boat-shaped cap that turns into the wind, lattice sails with cloth that furls in a gale,
// a tail pole and pennant, a sack hoist, millstones, a flour-sack stack that fills with the flour store, a handcart, a bench, a dry-stone wall
// and a door lantern that lights at night. It is also an enterable room (see MS.lot and millstead.ADOPT.md).
// Procedural only (vertex colours), so it is safe for the shareable build. Private build: set MS.skin = (group, MS) => {...} to add pack props.
// Needs from the game closure: scene, THREE, ML (with ML.s sail group), hAt, GN (grain.js), ST, OORT. Optional: night, dayF, PL, nowT, WORLD_SEED.
// Seeded by WORLD_SEED, never by a day number.
(function(){
const MS={inited:0,y0:0,g:null,cap:null,cloth:[],vane:null,lamp:null,glass:null,sack:null,rope:null,stack:[],hub:{y:11.2,r:2.75},lot:null,skin:null,flag:null,fan:null,vis:0,t:0,cw:1};
function msRng(name){let s=(2166136261^((typeof WORLD_SEED!=='undefined'?WORLD_SEED:1)|0))>>>0;for(let i=0;i<name.length;i++){s^=name.charCodeAt(i);s=Math.imul(s,16777619)>>>0}
  return function(){s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const msClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// ---- merged vertex-colour geometry helpers ----
function msAdd(P,geo,col,jit,m){let g=geo.index?geo.toNonIndexed():geo;if(m)g.applyMatrix4(m);const n=g.attributes.position.count,c=new THREE.Color(col),a=new Float32Array(n*3),R=msAdd.R||(msAdd.R=msRng('msjit'));
  for(let i=0;i<n;i+=3){const f=1+(jit||0)*(R()-.5)*2;for(let k=0;k<3;k++){a[(i+k)*3]=Math.min(1,c.r*f);a[(i+k)*3+1]=Math.min(1,c.g*f);a[(i+k)*3+2]=Math.min(1,c.b*f)}}
  g.setAttribute('color',new THREE.BufferAttribute(a,3));P.push(g)}
const msM=(x,y,z,rx,ry,rz,sx,sy,sz)=>{const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0,'YXZ')),new THREE.Vector3(sx||1,sy||1,sz||1));return m};
const msB=(P,w,h,d,x,y,z,col,o)=>{o=o||{};msAdd(P,new THREE.BoxGeometry(w,h,d),col,o.j==null?.06:o.j,msM(x,y,z,o.rx,o.ry,o.rz))};
const msC=(P,rt,rb,h,seg,x,y,z,col,o)=>{o=o||{};msAdd(P,new THREE.CylinderGeometry(rt,rb,h,seg||16),col,o.j==null?.05:o.j,msM(x,y,z,o.rx,o.ry,o.rz))};
function msMesh(P,mat){let n=0;for(const q of P)n+=q.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0;
  for(const q of P){pos.set(q.attributes.position.array,o*3);nor.set(q.attributes.normal.array,o*3);col.set(q.attributes.color.array,o*3);if(q.attributes.uv)uv.set(q.attributes.uv.array,o*2);o+=q.attributes.position.count;q.dispose()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  return new THREE.Mesh(g,mat)}
let msLam=null;const msMat=()=>msLam||(msLam=new THREE.MeshLambertMaterial({vertexColors:true}));
const MS_STONE=[0x8a8174,0x7c746a,0x978c7c,0x6f685f],MS_LIME=0xe6dcc6,MS_TIM=0x5a4430,MS_TIM2=0x4a3a28,MS_DARK=0x2b2018,MS_TAR=0x34302f;
const msRad=y=>y<2.4?3.5-.5*(y+1)/3.4:2.85-(y-2.4)/7.8;          // tower radius at height y (footing, then the tapered upper tower)
const msG=(x,z)=>hAt(ML.x+x,ML.z+z)-MS.y0;                        // ground height relative to the mill origin

function msBuild(){if(MS.inited||typeof scene==='undefined'||typeof ML==='undefined')return;
  const y0=MS.y0=hAt(ML.x,ML.z),R=msRng('mill'),r=(a,b)=>a+(b-a)*R();
  const g=MS.g=new THREE.Group();g.position.set(ML.x,y0,ML.z);g.name='millstead';scene.add(g);
  // hide the old pieces: plain meshes standing exactly on the mill axis (tower, band, cone cap). Instanced door and window are covered by the wider tower.
  for(const o of scene.children)if(o.isMesh&&!o.isInstancedMesh&&Math.abs(o.position.x-ML.x)<.05&&Math.abs(o.position.z-ML.z)<.05&&o!==g)o.visible=false;
  const P=[];
  // footing: rubble drum sunk into the slope so no gap ever shows, then rubble blocks round it
  msC(P,3.0,3.5,3.4,22,0,.7,0,0x8f867a);
  for(let k=0;k<34;k++){const a=k/34*6.2832+r(-.1,.1),h=r(-.5,1.8),rr=msRad(h)-.16,w=r(.4,.7);msB(P,w,r(.28,.42),r(.3,.5),Math.sin(a)*rr,h,Math.cos(a)*rr,MS_STONE[(R()*4)|0],{ry:a+r(-.1,.1),j:.1})}
  // upper tower: limewashed, tapering, twenty facets
  msC(P,1.85,2.85,7.8,20,0,6.3,0,MS_LIME,{j:.025});
  msC(P,2.9,2.9,.22,20,0,2.45,0,MS_TIM);msC(P,2.0,2.0,.26,20,0,10.1,0,MS_TIM2);msC(P,2.5,2.5,.16,20,0,6.1,0,0xcdbf9f);
  for(let k=0;k<8;k++){const a=k*.7854+.2;msB(P,.12,7.2,.14,Math.sin(a)*(msRad(6)+.02),6,Math.cos(a)*(msRad(6)+.02),MS_TIM2,{ry:a,j:.04})}           // vertical studs
  // door in the footing, facing +z: planks, iron straps, stone lintel and step
  msB(P,1.34,2.3,.34,0,1.15,3.2,MS_DARK);msB(P,1.1,2.1,.1,0,1.1,3.37,0x5a3d24,{j:.1});for(const yy of[.5,1.7])msB(P,1.1,.1,.12,0,yy,3.42,0x3a3a44);
  msB(P,1.9,.34,.62,0,2.36,3.14,0x9a9084);for(const s of[-1,1])msB(P,.28,2.3,.5,s*.82,1.15,3.12,0x9a9084);
  msB(P,2.3,.18,1.3,0,.08,3.95,0x8a8176);msB(P,1.8,.18,.8,0,.2,4.5,0x7c746a);
  // windows (three storeys, wound round the tower) with shutters; the glass is one shared material that glows at night
  const wins=[[4.1,.7],[6.0,2.7],[7.9,4.9],[8.9,-.9]];MS.wins=[];
  for(const[wy,a]of wins){const rr=msRad(wy),sx=Math.sin(a),cz=Math.cos(a);msB(P,.74,1.0,.18,sx*rr,wy,cz*rr,MS_TIM2,{ry:a});
    for(const s of[-1,1])msB(P,.22,.86,.06,sx*(rr+.06)+cz*s*.5,wy,cz*(rr+.06)-sx*s*.5,0x4f6f66,{ry:a+s*.5});MS.wins.push([sx*(rr+.1),wy,cz*(rr+.1),a])}
  // gallery: deck, brackets, railing with a gap at the door, and a stair up the east side
  msC(P,3.7,3.7,.2,26,0,3.5,0,0x6a5238);for(let k=0;k<12;k++){const a=k/12*6.2832;msB(P,.14,.9,.14,Math.sin(a)*2.9,3.0,Math.cos(a)*2.9,MS_TIM2,{rx:.5,ry:a})}
  const posts=[];for(let k=0;k<26;k++){const a=k/26*6.2832;if(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<.34)continue;posts.push(a)}
  for(const a of posts)msB(P,.1,1.0,.1,Math.sin(a)*3.6,4.05,Math.cos(a)*3.6,MS_TIM2);
  for(let i=0;i<posts.length;i++){const a=posts[i],b=posts[(i+1)%posts.length];if(Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))>.3)continue;
    const x1=Math.sin(a)*3.6,z1=Math.cos(a)*3.6,x2=Math.sin(b)*3.6,z2=Math.cos(b)*3.6;msB(P,Math.hypot(x2-x1,z2-z1),.07,.07,(x1+x2)/2,4.5,(z1+z2)/2,MS_TIM,{ry:Math.atan2(x2-x1,z2-z1)+1.5708})}
  for(let i=0;i<12;i++){const yy=.2+i*.275,zz=-3.2+i*.33;msB(P,.95,.08,.36,4.2,yy,zz,0x6a5238)}                                         // stair treads along the east side
  for(const s of[-1,1])msB(P,.08,.22,4.4,4.2+s*.5,1.9,-1.4,MS_TIM2,{rx:-.66});
  msB(P,.1,1.0,.1,4.7,2.6,-3.3,MS_TIM2);msB(P,.1,1.0,.1,4.7,4.1,.6,MS_TIM2);
  // sack hoist beam over the door side, with a pulley
  msB(P,.18,.18,2.9,1.5,7.4,2.9,MS_TIM2);msB(P,.12,1.2,.12,1.5,6.9,2.2,MS_TIM2,{rx:.6});msC(P,.2,.2,.1,10,1.5,7.2,4.15,0x3a3a44,{rz:1.5708});
  g.add(msMesh(P,msMat()));
  // glass: one material, glowing amber at night
  MS.glass=new THREE.MeshBasicMaterial({color:0x22304a});for(const[wx,wy,wz,a]of MS.wins){const m=new THREE.Mesh(new THREE.PlaneGeometry(.42,.78),MS.glass);m.position.set(wx,wy,wz);m.rotation.y=a;g.add(m)}
  // door lantern
  {const bk=[];msB(bk,.08,.08,.5,-1.25,2.75,3.35,MS_TIM2);msB(bk,.08,.3,.08,-1.25,2.55,3.58,0x3a3a44);g.add(msMesh(bk,msMat()));
   MS.lamp=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),new THREE.MeshBasicMaterial({color:0xffc86a}));MS.lamp.position.set(-1.25,2.35,3.58);g.add(MS.lamp)}

  // cap: boat-shaped, turns on the neck; tail pole, ladder and a pennant
  const cap=MS.cap=new THREE.Group();cap.position.y=10.2;g.add(cap);const C=[];
  msC(C,2.15,2.0,.45,20,0,.22,0,MS_TIM2);
  msAdd(C,new THREE.SphereGeometry(1,18,10,0,6.2832,0,1.5708),MS_TAR,.05,msM(0,.4,.1,0,0,0,2.2,1.75,2.7));
  msB(C,.2,.2,5.2,0,2.12,.1,MS_TIM2);msB(C,1.5,1.3,1.4,0,.95,2.35,MS_TIM);msB(C,1.1,.2,.5,0,1.0,2.95,MS_TIM2);
  for(const s of[-1,1])msB(C,.14,.14,2.0,s*.9,.45,1.9,MS_TIM2);
  msC(C,.22,.22,.9,12,0,1.0,2.95,0xb08a3c,{rx:1.5708,j:.02});                                                              // the poll end where the sails meet the cap
  msB(C,.22,.22,6.0,0,.55,-4.6,MS_TIM,{rx:-.3});for(let k=0;k<7;k++)msB(C,.6,.07,.07,0,.7-k*.2,-2.3-k*.78,MS_TIM2,{rx:0});     // tail pole and its ladder rungs
  msB(C,.09,1.0,.09,0,2.6,-1.2,0x3a3a44);cap.add(msMesh(C,msMat()));
  {const f=new THREE.Mesh(new THREE.PlaneGeometry(.9,.42,3,1),new THREE.MeshLambertMaterial({color:0x2b3a82,side:THREE.DoubleSide}));f.position.set(.5,2.95,-1.2);cap.add(f);MS.flag=f}

  // sails: rebuild ML.s (the group grain.js drives) with a real lattice and cloth you can furl
  if(ML.s){while(ML.s.children.length)ML.s.remove(ML.s.children[0]);MS.cloth=[];
    const cm=new THREE.MeshLambertMaterial({color:0xf1ead8,side:THREE.DoubleSide});
    for(let k=0;k<4;k++){const arm=new THREE.Group();arm.rotation.z=k*1.5708;ML.s.add(arm);const A=[];
      msB(A,.17,6.6,.13,0,3.3,0,MS_TIM,{j:.04});msB(A,.09,5.4,.07,1.5,3.6,.02,MS_TIM2);msB(A,.09,5.4,.07,.2,3.6,.02,MS_TIM2);
      for(let j=0;j<10;j++)msB(A,1.45,.06,.06,.8,1.1+j*.55,.02,MS_TIM2,{j:.03});
      arm.add(msMesh(A,msMat()));
      const cg=new THREE.PlaneGeometry(1.2,4.9);cg.translate(.6,0,0);const c=new THREE.Mesh(cg,cm);c.position.set(.22,3.65,.07);arm.add(c);MS.cloth.push(c)}
    const hb=[];msC(hb,.3,.3,.7,12,0,0,-.25,0xb08a3c,{rx:1.5708,j:.02});msC(hb,.12,.12,6.8,8,0,0,.02,0x3a3a44,{rz:1.5708,j:0});msC(hb,.12,.12,6.8,8,0,0,.02,0x3a3a44,{j:0});ML.s.add(msMesh(hb,msMat()))}

  // yard: millstones, flour stack, bench, handcart, hay, a dry-stone wall (props.js already scatters barrels, crates and sacks round the mill)
  const Y=MS.yard=new THREE.Group();g.add(Y);const Q=[];
  const put=(fn)=>fn;
  {const gy=msG(-2.7,4.4)+.12;msC(Q,1.0,1.0,.28,22,-2.7,gy+.55,4.4,0x9a948c,{rx:1.25,rz:.2});msC(Q,.2,.2,.3,10,-2.7,gy+.58,4.4,0x4a463f,{rx:1.25,rz:.2});                // the leaning millstone
   for(const[x,z]of[[1.6,6.1],[2.9,5.5],[.2,7.0]]){const yy=msG(x,z);msC(Q,.75,.75,.2,18,x,yy+.1,z,0x9a948c,{j:.07});msC(Q,.15,.15,.22,8,x,yy+.11,z,0x4a463f)}}   // stepping stones
  {const x=-3.7,z=2.6,yy=msG(x,z);msB(Q,1.7,.12,.5,x,yy+.5,z,0x6a5238,{ry:.5});for(const s of[-1,1])msB(Q,.1,.5,.4,x+Math.cos(.5)*s*.7,yy+.25,z-Math.sin(.5)*s*.7,MS_TIM2,{ry:.5})}  // bench
  {const x=3.6,z=5.6,yy=msG(x,z),ry=.5;msB(Q,1.6,.1,.95,x,yy+.62,z,0x7a5a3a,{ry});for(const s of[-1,1]){msB(Q,1.6,.28,.07,x+Math.sin(ry)*s*.46,yy+.78,z+Math.cos(ry)*s*.46,0x6a4c30,{ry})}
   msC(Q,.42,.42,.08,14,x+Math.cos(ry)*.3,yy+.42,z-Math.sin(ry)*.3-.55,0x4a3a28,{rz:1.5708,ry,j:0});for(const s of[-1,1])msB(Q,1.0,.07,.07,x-Math.sin(ry)*1.2,yy+.62,z-Math.cos(ry)*1.2+s*.3,MS_TIM2,{ry});
   for(let k=0;k<3;k++)msB(Q,.5,.3,.34,x+(k-1)*.45*Math.sin(ry),yy+.88,z+(k-1)*.45*Math.cos(ry),0xe9e1d0,{ry:ry+k*.4,j:.05})}                     // handcart with three sacks
  for(let k=0;k<3;k++){const x=-5.2+k*.9,z=1.1+k*.5,yy=msG(x,z);msB(Q,.8,.55,.6,x,yy+.28,z,0xd9b25a,{ry:k*.5,j:.08})}                            // hay bales
  {const n=22,a0=-1.2;for(let k=0;k<=n;k++){const a=a0+k*(2.4/n),rr=8.6;if(Math.abs(a)<.2)continue;                                            // low dry-stone wall in an arc in front, gap at the lane; only where the ground is level
    const x=Math.sin(a)*rr,z=Math.cos(a)*rr,yy=msG(x,z);if(yy<-1.4||yy>1.2)continue;msB(Q,r(1.3,1.8),r(.32,.48),.42,x,yy+.14,z,[0xa39a8a,0x978d7e,0xb0a794][(R()*3)|0],{ry:a+1.5708+r(-.06,.06),j:.08})}}
  Y.add(msMesh(Q,msMat()));
  // flour stack: twelve sacks that show how full the flour store is
  {const sk=new THREE.MeshLambertMaterial({color:0xf0e8d8}),gm=new THREE.SphereGeometry(.34,9,7);   // rounded sacks, not boxes (the pack swap in millstead.pack.js replaces them when present)
   for(let k=0;k<12;k++){const m=new THREE.Mesh(gm,sk);const row=(k/4)|0,i=k%4,x=-1.9+i*.72-(row%2)*.3,z=5.4-row*.05,yy=msG(x,z);m.position.set(x,yy+.22+row*.3,z+(row%2)*.1);m.scale.set(1.15,.72,.9);m.rotation.y=(k%3-1)*.1;Y.add(m);MS.stack.push(m)}}
  // hoist rope and sack
  {const rp=new THREE.Mesh(new THREE.BoxGeometry(.04,1,.04),new THREE.MeshLambertMaterial({color:0x6a5a40}));rp.position.set(1.5,4,4.15);Y.add(rp);MS.rope=rp;
   const sk=new THREE.Mesh(new THREE.BoxGeometry(.6,.4,.42),new THREE.MeshLambertMaterial({color:0xe9e1d0}));sk.position.set(1.5,.8,4.15);Y.add(sk);MS.sack=sk}
  if(MS.skin)try{MS.skin(g,MS)}catch(e){}
  // enterable pseudo-lot for enter.js (a granary-style room: sacks, crates, barrels, cart, ladder)
  MS.lot={id:'MS-MILL',eid:'mill',name:'The Windmill',kind:'tower',biz:'granary',done:true,x:ML.x,z:ML.z,y:y0,rot:0,rad:5,shape:[1,3.4+.95],door:{x:ML.x,z:ML.z+3.3,nx:0,nz:1,w:1.4}};
  MS.inited=1}

// ---- per frame (real seconds). Runs AFTER grain.js's gnFrame (order 60): re-seats the sails at the real plateau height and drives the cap, cloth, hoist and lights ----
function msFrame(dt){dt=Math.max(0,dt||0);if(!MS.inited){if(typeof GN!=='undefined'&&GN.init>=2)msBuild();return}
  const base=GN.all.find(b=>b.kind==='mill'&&b.base),on=!!(base&&base.on),vd=GN.vd||0,w=GN.wind||0;MS.t+=dt;MS.vis=on?1:0;
  MS.cap.rotation.y=vd;
  if(ML.s){const s=ML.s;s.visible=on;s.position.set(ML.x+Math.sin(vd)*MS.hub.r,MS.y0+MS.hub.y,ML.z+Math.cos(vd)*MS.hub.r);s.rotation.y=vd;s.scale.setScalar(1)}
  const tgt=w>.9?.3:w<.1?.95:1;MS.cw+=(tgt-MS.cw)*Math.min(1,dt*.6);for(const c of MS.cloth)c.scale.x=MS.cw;                 // cloth furls in a gale, hangs slack when it is still
  if(MS.flag){MS.flag.rotation.y=.4+Math.sin(MS.t*(2+w*5))*.35*(.3+w);MS.flag.visible=true}
  const night=typeof window.__msNight==='function'?window.__msNight():(typeof dayF==='number'&&(dayF>.78||dayF<.2));
  if(MS.lamp)MS.lamp.visible=night;if(MS.glass)MS.glass.color.setHex(night?0xffc86a:0x22304a);
  // hoist: the sack goes up and comes down while the mill grinds
  const run=!!(base&&base.run)||!!(base&&base.sp>.3&&ST.wheat>=1);MS.hoist=(MS.hoist||0)+(run?dt*.22:0);
  if(MS.sack){const ph=MS.hoist%1,up=ph<.5?ph*2:2-ph*2,e=up*up*(3-2*up),y=.8+e*6.2;MS.sack.position.y=run?y:Math.max(.8,MS.sack.position.y-dt*3);MS.rope.scale.y=Math.max(.1,7.3-MS.sack.position.y);MS.rope.position.y=(7.3+MS.sack.position.y)/2+.2}
  // flour stack follows the flour store
  if(MS.t-(MS.st||0)>1){MS.st=MS.t;const tgtF=Math.max(12,(typeof gnTarget==='function'?gnTarget():60)),n=Math.ceil(msClamp(ST.flour/tgtF,0,1)*12);for(let k=0;k<12;k++)MS.stack[k].visible=k<n}}
// extra enterable lots for enter.js (see millstead.py)
function msLots(){return MS.inited&&MS.vis?[MS.lot]:[]}
if(typeof window!=='undefined')(window.__ENLOTS||(window.__ENLOTS=[])).push(msLots);   // enter.js glue concatenates these onto `lots` each frame
if(typeof OORT!=='undefined'&&OORT.on)OORT.on('frame','millstead',msFrame,{order:70});
if(typeof window!=='undefined')window.__MS=MS;
if(typeof module!=='undefined')module.exports={MS};
})();
