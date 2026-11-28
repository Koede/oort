// ---------- tpcam: third-person camera and player body (Forest, 27 Nov 2026: offer both first and third person) ----------
// V toggles (also a View button next to Travel, and the mouse wheel zooms in third person). First person stays the default and is unchanged.
// The player keeps ONE fixed look (a diviner apprentice: ivory tunic, indigo cloak, brass belt); setBody() swaps in any other Group with the same part names.
// Camera: an orbit boom from the head, shoulder offset, pulled in by collision against terrain and building footprints (so it never ends up inside a wall
// or under the ground) and eased back out. Inside shops, houses and the Town Hall (__EN.state != 'out') the view goes first person and returns on exit.
// Pure core (solve, march, faceTo, limbPose, zoom) is node-testable: require('./tpcam.js'). The wiring block at the bottom is skipped under node.
// Own state only: no Math.random, no rnd(), nothing seeded. View preference is a device setting kept in localStorage 'oort.view'.
const TPC=(()=>{
const PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const C={
 dist:3.6,min:1.9,max:7.5,       // boom length (wheel zooms between min and max)
 pivotY:1.55,                     // pivot height above the feet (head)
 shoulder:.42,                    // sideways offset of the pivot (over the right shoulder)
 lift:.12,                        // extra camera height so the avatar does not fill the view
 probeR:.3,                       // clearance kept around the camera against walls
 step:.15,                        // march step along the boom
 floorGap:.28,                    // camera stays this far above the floor
 wallTop:9,                       // building walls count up to this height above the local floor (footprint boxes carry no height)
 minDist:.35,                     // never closer than this; the avatar hides below fadeNear
 fadeNear:1.0,
 outRate:1.6,                     // m/s-ish ease when the boom grows back out (distance units per second times dist)
 faceRate:11,                     // body turn rate toward the walking direction
 interior:'first'                 // 'first' = go first person inside rooms, 'keep' = stay third (not recommended: no ceiling data)
};
const S={mode:'first',dist:0,want:C.dist,face:0,faceInit:false,ph:0,mv:0,air:0,lx:null,lz:null,ly:null,hidden:true,forced:false,tIdle:0};
// ---- pure helpers ----
const fwd=(yaw,pitch)=>{const cp=Math.cos(pitch);return[-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp]};
const right=yaw=>[Math.cos(yaw),0,-Math.sin(yaw)];
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// turn angle a toward b by rate (1/s) over dt, shortest way
function faceTo(a,b,dt,rate=C.faceRate){return a+wrap(b-a)*Math.min(1,dt*rate)}
function zoom(d,delta){return clamp(d*Math.exp(delta*.0012),C.min,C.max)}
// probe(x,y,z) -> true when that point is inside something solid. clear(x,y,z,r) also checks a ring of radius r around the point.
function clear(probe,x,y,z,r){if(probe(x,y,z))return false;if(r>0)for(let k=0;k<4;k++){const a=k*PI/2;if(probe(x+Math.cos(a)*r,y,z+Math.sin(a)*r))return false}return true}
// march from (ox,oy,oz) along unit dir d up to length L; returns the last distance that is clear (stops at the first blocked step)
function march(probe,o,d,L,r=C.probeR,step=C.step){let t=0;for(let s=step;s<=L+1e-9;s+=step){if(!clear(probe,o[0]+d[0]*s,o[1]+d[1]*s,o[2]+d[2]*s,r))return t;t=s}
 if(!clear(probe,o[0]+d[0]*L,o[1]+d[1]*L,o[2]+d[2]*L,r))return t;return L}
// camera pose for a player at feet (x,y,z) looking (yaw,pitch). wantD is the boom you would like; returns {x,y,z,dist,hit,sh}
function solve(p,probe,wantD){
 const f=fwd(p.yaw,p.pitch),rt=right(p.yaw),P=[p.x,p.y+C.pivotY,p.z];
 // 1) shoulder: slide the pivot sideways as far as it is clear
 let sh=0;const sw=C.shoulder;if(sw){const m=march(probe,P,rt,sw,.12,.1);sh=m}
 const O=[P[0]+rt[0]*sh,P[1],P[2]+rt[2]*sh];
 // 2) boom: back along -forward (with a little lift) as far as it is clear
 const back=[-f[0],-f[1]+C.lift/Math.max(1,wantD),-f[2]],bl=Math.hypot(back[0],back[1],back[2]);back[0]/=bl;back[1]/=bl;back[2]/=bl;
 const m=march(probe,O,back,wantD);
 const dd=Math.max(C.minDist,m);   // m is the clear distance (wantD when nothing is in the way)
 return{x:O[0]+back[0]*dd,y:O[1]+back[1]*dd,z:O[2]+back[2]*dd,dist:dd,hit:m<wantD,sh,pivot:O}}
// ease the boom: shrink at once (safe), grow slowly (so a corner does not make the camera snap out)
function easeDist(cur,target,dt){if(target<=cur)return target;return Math.min(target,cur+Math.max(.6,cur)*C.outRate*dt)}
// walk-cycle numbers from phase and state; returns radians for the parts
function limbPose(ph,mv,run,air,t){
 const sw=Math.sin(ph)*(.55+.35*run)*mv,k=Math.max(0,Math.cos(ph))*mv*(.5+.5*run),k2=Math.max(0,-Math.cos(ph))*mv*(.5+.5*run);
 let legL=sw,legR=-sw,armL=-sw*.8,armR=sw*.8,kneeL=k,kneeR=k2,lean=.07*mv+.1*run*mv,bob=Math.abs(Math.sin(ph))*.045*mv,cloak=.12+mv*.35+run*.2;
 if(air>.5){legL=-.55;legR=.35;kneeL=.9;kneeR=.25;armL=-1.1;armR=-1.1;lean=.05;bob=0;cloak=.7}
 const br=Math.sin(t*1.7)*(1-mv);                                           // breathing and a slow arm sway when standing
 armL+=br*.025;armR-=br*.025;
 return{legL,legR,armL,armR,kneeL,kneeR,lean,bob,cloak,breath:1+br*.012}}
// ---- body: a small diviner apprentice from primitives (deterministic, ~14 meshes, one draw call each) ----
const PAL={tunic:0xe8e0cc,cloak:0x23306b,trim:0xc79a4b,skin:0xdcb08a,hair:0x3a2a1e,boot:0x3a2c1c,trou:0x4a4f7a};
function makeBody(THREE){
 const root=new THREE.Group(),mats={},mat=(k,c)=>mats[k]||(mats[k]=(()=>{const m=new THREE.MeshLambertMaterial({color:new THREE.Color(c).multiplyScalar(.82)});m.dim=1;return m})());
 const add=(parent,geo,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);parent.add(o);return o};
 const cyl=(a,b,h,s=10)=>new THREE.CylinderGeometry(a,b,h,s),sph=(r,s=12)=>new THREE.SphereGeometry(r,s,s-2);
 const P={root};
 P.hips=new THREE.Group();P.hips.position.y=.93;root.add(P.hips);
 const leg=(sx)=>{const l=new THREE.Group();l.position.set(sx*.095,0,0);P.hips.add(l);
  add(l,cyl(.07,.06,.44),mat('trou',PAL.trou),0,-.22,0);
  const kn=new THREE.Group();kn.position.set(0,-.44,0);l.add(kn);add(kn,cyl(.06,.052,.42),mat('trou',PAL.trou),0,-.21,0);
  add(kn,new THREE.BoxGeometry(.11,.09,.22),mat('boot',PAL.boot),0,-.44,.045);l.kn=kn;return l};
 P.legL=leg(-1);P.legR=leg(1);
 P.torso=new THREE.Group();P.torso.position.y=0;P.hips.add(P.torso);
 add(P.torso,cyl(.19,.23,.62,12),mat('tunic',PAL.tunic),0,.33,0);                     // chest
 add(P.torso,cyl(.235,.34,.5,14),mat('tunic',PAL.tunic),0,-.05,0);                    // robe skirt over the thighs
 add(P.torso,new THREE.TorusGeometry(.225,.025,6,16),mat('trim',PAL.trim),0,.07,0,PI/2);  // brass belt
 add(P.torso,new THREE.TorusGeometry(.215,.02,6,16),mat('trim',PAL.trim),0,.62,0,PI/2);   // collar band
 add(P.torso,sph(.045,8),mat('trim',PAL.trim),0,.1,.235);                              // belt boss
 P.cloak=new THREE.Group();P.cloak.position.set(0,.64,-.17);P.torso.add(P.cloak);
 add(P.cloak,new THREE.BoxGeometry(.4,.95,.04),mat('cloak',PAL.cloak),0,-.47,-.02);
 add(P.cloak,new THREE.BoxGeometry(.42,.03,.05),mat('trim',PAL.trim),0,-.95,-.02);
 const arm=sx=>{const a=new THREE.Group();a.position.set(sx*.265,.6,0);P.torso.add(a);
  add(a,cyl(.055,.075,.3),mat('tunic',PAL.tunic),0,-.14,0);
  const el=new THREE.Group();el.position.set(0,-.29,0);a.add(el);add(el,cyl(.07,.1,.3),mat('tunic',PAL.tunic),0,-.14,0);
  add(el,sph(.05,8),mat('skin',PAL.skin),0,-.31,0);a.el=el;return a};
 P.armL=arm(-1);P.armR=arm(1);
 P.head=new THREE.Group();P.head.position.set(0,.6,0);P.torso.add(P.head);
 add(P.head,cyl(.045,.05,.1,8),mat('skin',PAL.skin),0,-.02,0);
 add(P.head,sph(.115),mat('skin',PAL.skin),0,.12,0);
 add(P.head,new THREE.SphereGeometry(.122,12,8,0,PI*2,0,PI*.55),mat('hair',PAL.hair),0,.135,-.012,-.25);
 add(P.head,new THREE.SphereGeometry(.07,8,6),mat('hair',PAL.hair),0,.07,-.1);          // hair at the back
 for(const s of[-1,1])add(P.head,sph(.014,6),mat('boot',0x1c1c24),s*.045,.13,.105);        // eyes (front is +z)
 root.userData.parts=P;
 // soft blob shadow (no shadow maps in v1)
 const sh=new THREE.Mesh(new THREE.CircleGeometry(.42,18),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.28,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 sh.rotation.x=-PI/2;sh.position.y=.04;sh.renderOrder=2;root.add(sh);P.shadow=sh;
 return root}
function animate(body,L,dt){const P=body.userData.parts;if(!P)return;
 P.legL.rotation.x=L.legL;P.legR.rotation.x=L.legR;P.legL.kn.rotation.x=L.kneeL;P.legR.kn.rotation.x=L.kneeR;
 P.armL.rotation.x=L.armL;P.armR.rotation.x=L.armR;P.armL.el&&(P.armL.el.rotation.x=-.25-Math.abs(L.armL)*.4);P.armR.el&&(P.armR.el.rotation.x=-.25-Math.abs(L.armR)*.4);
 P.hips.position.y=.93+L.bob;P.torso.rotation.x=L.lean;P.torso.scale.set(L.breath,1,L.breath);P.cloak.rotation.x=L.cloak}
// ---- game side ----
const API={C,S,PAL,fwd,right,wrap,faceTo,zoom,clear,march,solve,easeDist,limbPose,makeBody,animate,probe:null,body:null,ready:false};
// state step for one frame (pure given the world): feet pos x,y,z, yaw/pitch, running flag, grounded flag, dt. Returns the camera pose or null in first person.
API.step=function(w,dt){
 const S_=S,mvx=S_.lx==null?0:w.x-S_.lx,mvz=S_.lz==null?0:w.z-S_.lz,sp=dt>0?Math.hypot(mvx,mvz)/dt:0;
 const teleport=Math.hypot(mvx,mvz)>4;
 S_.lx=w.x;S_.lz=w.z;S_.ly=w.y;
 if(teleport){S_.dist=0;S_.faceInit=false}
 const moving=!teleport&&sp>.35;
 if(moving){const tf=Math.atan2(mvx,mvz);S_.face=S_.faceInit?faceTo(S_.face,tf,dt):tf;S_.faceInit=true}
 else if(!S_.faceInit){S_.face=wrap(w.yaw+PI);S_.faceInit=true}   // first time: face away from the camera
 const target=clamp(sp/6.5,0,2);S_.mv+= (clamp(target,0,1)-S_.mv)*Math.min(1,dt*10);if(moving)S_.ph+=dt*clamp(sp,0,16)*1.35;
 S_.air=w.air?1:0;S_.run=clamp((sp-7)/6,0,1);
 if(S_.mode!=='third'||S_.forced)return null;
 const pose=solve(w,API.probe||(()=>false),S_.want);
 S_.dist=easeDist(S_.dist,pose.dist,dt);
 if(S_.dist<pose.dist){const k=S_.dist/pose.dist;const px=pose.pivot[0],py=pose.pivot[1],pz=pose.pivot[2];pose.x=px+(pose.x-px)*k;pose.y=py+(pose.y-py)*k;pose.z=pz+(pose.z-pz)*k}
 pose.eased=S_.dist;return pose};
API.setMode=function(m){S.mode=m==='third'?'third':'first';if(S.mode==='third')S.dist=C.dist;try{localStorage.setItem('oort.view',S.mode)}catch(e){}return S.mode};
API.toggle=()=>API.setMode(S.mode==='third'?'first':'third');
API.setZoom=d=>{S.want=clamp(d,C.min,C.max);return S.want};
API.setBody=function(g){if(API.body&&API.body.parent)API.body.parent.remove(API.body);API.body=g;if(g&&API._scene)API._scene.add(g)};
if(typeof module!=='undefined')module.exports=API;
return API})();
// ---- game wiring (browser only, inlined in the game closure AFTER dlg-b4.js and enter, before "// ---------- seed the city ----------") ----
if(typeof OORT!=='undefined'&&typeof THREE!=='undefined'&&typeof scene!=='undefined'&&typeof cam!=='undefined'&&typeof player==='function'&&typeof PL!=='undefined'){
 TPC._scene=scene;window.TPC=TPC;OORT.tpc=TPC;
 const floorAt=(x,y,z)=>{try{return ground(x,z,y,TPC.C.wallTop*.5)}catch(e){return null}};
 TPC.probe=(x,y,z)=>{                      // true if the point is inside terrain/floor, or inside a building footprint below roof height
  const f=floorAt(x,y,z);
  if(f!==null&&f!==undefined&&y<f+TPC.C.floorGap)return true;
  if(PL.y>-2&&typeof blocked==='function'&&blocked(x,z)){const b=(f===null||f===undefined)?PL.y:f;if(y<b+TPC.C.wallTop)return true}
  return false};
 const mkBody=()=>{if(TPC.body)return;TPC.setBody(TPC.makeBody(THREE));TPC.body.visible=false};
 try{const v=localStorage.getItem('oort.view');if(v==='third')TPC.S.mode='third'}catch(e){}
 const note=m=>{try{say('',m,2.5)}catch(e){}};
 const sync=()=>{const b=document.getElementById('camv');if(b)b.textContent='View: '+(TPC.S.mode==='third'?'third':'first')};
 const flip=()=>{if(typeof started!=='undefined'&&!started)return;mkBody();TPC.toggle();sync();note(TPC.S.mode==='third'?'Third-person view. V switches back, the wheel zooms.':'First-person view. V for third person.')};
 addEventListener('keydown',e=>{if(e.code!=='KeyV'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA'||t==='SELECT')return;flip()});
 try{const ctl=document.getElementById('ctl');if(ctl&&!document.getElementById('camv')){const b=document.createElement('button');b.id='camv';b.title='Camera view (V). First person or third person.';b.onclick=flip;ctl.appendChild(b);sync()}}catch(e){}
 try{const k=document.getElementById('keys');if(k&&!/V view/.test(k.innerHTML))k.innerHTML=k.innerHTML.replace('Space jump','Space jump · V view')}catch(e){}
 addEventListener('wheel',e=>{if(TPC.S.mode!=='third'||e.target!==R.domElement)return;TPC.setZoom(TPC.zoom(TPC.S.want,e.deltaY))},{passive:true});
 const _player=player;
 player=function(dt){_player(dt);
  if(TPC.S.mode==='third'&&!TPC.body)mkBody();
  const en=window.__EN,inRoom=!!(en&&en.state&&en.state!=='out');TPC.S.forced=inRoom&&TPC.C.interior==='first';
  const pose=TPC.step({x:PL.x,y:PL.y,z:PL.z,yaw,pitch,air:PL.vy>1.5||PL.vy<-4},dt);
  const b=TPC.body;if(!b)return;
  const third=!!pose;b.visible=third&&pose.eased>=TPC.C.fadeNear*.8;
  if(third){cam.position.set(pose.x,pose.y,pose.z);cam.rotation.set(pitch,yaw,0);
   b.position.set(PL.x,PL.y,PL.z);b.rotation.y=TPC.S.face;
   TPC.animate(b,TPC.limbPose(TPC.S.ph,TPC.S.mv,TPC.S.run,TPC.S.air,performance.now()/1000),dt)}};
}
