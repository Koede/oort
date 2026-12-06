// ---------- shortage: stock shortages read from the street (issue #45) ----------
// Empty carts, idle crews and a bakery queue show a shortage before any number does. Nothing here writes to the HUD, the stock, the purse or the sim.
// What the player sees, only while a shortage has lasted for a while (hysteresis in game minutes, so a one-block gap never flickers):
//  - a small wooden "empty crate" sign at the yard gate: stone at the mason's yard, timber at the sawpit, bread and flour at the bakery;
//  - crews that wait on stock sit down on a low crate where they stand (masons without rough blocks, sawyers without logs, the baker without flour,
//    porters with nothing to carry), and a porter's handcart is parked beside them, empty, handles on the ground, axle sagging;
//  - a short line of hooded townsfolk forms at the bakery door while the bread runs low, and walks away again when it is back.
// Rules kept: no day numbers (the clock is read in game minutes, never compared as a day), no Math.random (looks are a hash of WORLD_SEED and a slot),
// no money, no save data (the whole thing is derived from stock every time), no per-frame allocation (scratch objects are made once), nothing beyond
// 4 draw calls + 3 signs, and everything is skipped when the player is far away, in a low-spec session or over the draw budget.
// Wiring: src/adopt/shortage.py (see shortage.ADOPT.md). The one hook into the sim is SHORT.sit(a), read inside jTick where a.sit is set.
// Pure helpers (flags, queue size) are exposed for tests: SHORT.cfg, SHORT.flags, SHORT.queueSize, SHORT.hash.
const SHORT=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:(typeof window!=='undefined'?window:{});
const cfg={
 onMin:25,offMin:15,        // game minutes a shortage must last before it shows, and stay gone before it hides (hysteresis, TG)
 range:75,                  // metres: props are only drawn and updated when the player is this close to the place (TG)
 scanEvery:.25,             // seconds between scans of the crowd (the per-frame work is only the easing of a few props)
 maxQueue:6,                // people in the bakery line at most
 queueStep:.82,             // metres between people in the line
 walk:1.1,                  // m/s of a person walking into or out of the line
 breadFrac:.6,              // bread in stock under this share of the population counts as a bread shortage (one day's bread is one loaf each)
 stoolH:.46,                // seat height of the low crate (the sitting pose lowers a person .36 m)
 signY:0,
 queueDx:-1.9,queueDz:3.1, // line start, from the bakery door (x, z); the baker's own tile is x+.5, z+2.6, and the creek is east and south of the door, so the line runs west
 laneX:-.96,laneZ:.28,      // unit direction the line extends along (away from the door)
 cartAhead:1.3              // metres in front of a sitting porter where the empty cart stands
};
// the game gives these in: stock, lots, people, places, the clock, a low-spec switch and where to hang meshes
const ENV={
 THREE:null,scene:null,
 ST:null,                   // () => stock table ({rough,ashlar,log,beam,flour,bread,...})
 lots:null,                 // () => building lots [{active,done,rs,rb}]
 agents:null,               // () => people
 hungry:null,               // () => bool, the bread has run out
 now:null,                  // () => game minutes (the clock moved by sim steps, never a day number)
 player:null,               // () => {x,z}
 seed:null,                 // () => WORLD_SEED
 ground:null,               // (x,z) => y
 anchors:null,              // () => {stone:{x,z,ry},timber:{x,z,ry},bread:{x,z,ry},door:{x,z}}
 low:null,                  // () => bool, a low-spec or over-budget session: no extras
 keepOut:null,             // (x,z) => bool, a place where nobody should sit or park a cart (the plaza fountain pool)
 reduced:null               // () => bool, reduced motion: the line appears and leaves without walking
};
const F={stone:{raw:0,on:0,t:0},timber:{raw:0,on:0,t:0},bread:{raw:0,on:0,t:0},needS:0,needB:0,n:{mason:0,sawyer:0,baker:0},pop:0,stamp:-1e9};
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const hash=(...a)=>{let h=2166136261;for(const x of a){h^=typeof x==='string'?x.length*977+x.charCodeAt(0):(x|0);h=Math.imul(h^h>>>15,2246822519);h^=h>>>13}h=Math.imul(h^h>>>16,3266489917);h^=h>>>15;return(h>>>0)/4294967296};
const seed=()=>{try{return ENV.seed?ENV.seed()|0:20261126}catch(e){return 20261126}};
const nowM=()=>{try{return ENV.now?+ENV.now():0}catch(e){return 0}};
function low(){try{return !!(ENV.low&&ENV.low())}catch(e){return false}}

// ---------- flags: pure rules (a shortage is raw stock under the need; "on" is the raw flag after hysteresis) ----------
function upd(f,raw,now){
 if(raw){if(!f.raw){f.raw=1;f.t=now}if(!f.on&&now-f.t>=cfg.onMin)f.on=1}
 else{if(f.raw){f.raw=0;f.t=now}if(f.on&&now-f.t>=cfg.offMin)f.on=0}
}
function flags(){
 // lazily refreshed from sit() and the frame hook: at most once per 3 game minutes
 const now=nowM();if(now-F.stamp<3&&now>=F.stamp)return F;F.stamp=now;
 try{
  const st=ENV.ST(),ag=ENV.agents(),lo=ENV.lots();let ms=0,sw=0,bk=0;
  for(let i=0;i<ag.length;i++){const j=ag[i].job;if(j==='mason')ms++;else if(j==='sawyer')sw++;else if(j==='baker')bk++}
  let nS=0,nB=0;for(let i=0;i<lo.length;i++){const L=lo[i];if(L.active&&!L.done){if(L.rs>=1)nS=1;if(L.rb>=1)nB=1}}
  const pop=ag.length,hg=!!(ENV.hungry&&ENV.hungry());
  F.n.mason=ms;F.n.sawyer=sw;F.n.baker=bk;F.needS=nS;F.needB=nB;F.pop=pop;
  upd(F.stone,(ms>0&&st.rough<1)||(nS&&st.ashlar<1),now);
  upd(F.timber,(sw>0&&st.log<1)||(nB&&st.beam<1),now);
  upd(F.bread,hg||st.bread<pop*cfg.breadFrac||(bk>0&&st.flour<2&&st.bread<pop*1.5),now);
 }catch(e){}
 return F;
}
// the number of people in the bakery line: 0 while the bread is fine, 2 to maxQueue by how empty the larder is
function queueSize(bread,pop,on,hungry){
 if(!on)return 0;if(hungry)return cfg.maxQueue;
 const sev=clamp(1-bread/Math.max(1,pop*cfg.breadFrac),0,1);
 return Math.min(cfg.maxQueue,2+Math.round(sev*(cfg.maxQueue-2)));
}
// the one hook into the sim: should this person be sitting down, waiting for stock? (read in jTick when a.sit is set; returns 0 or 1)
function sit(a){
 let r=0;
 try{
  const f=flags(),st=ENV.ST(),j=a.job;
  if(ENV.keepOut&&ENV.keepOut(a.x,a.z)){a.shs=0;return 0}
  if(j==='mason')r=a.st==='at'&&st.rough<1&&f.stone.on?1:0;
  else if(j==='sawyer')r=a.st==='at'&&st.log<1&&f.timber.on?1:0;
  else if(j==='baker')r=a.st==='tomill'&&st.flour<2&&f.bread.on?1:0;
  else if(j==='porter')r=a.st==='idle'&&((f.stone.on&&f.needS&&st.ashlar<1)||(f.timber.on&&f.needB&&st.beam<1))?1:0;
 }catch(e){r=0}
 a.shs=r;return r;
}

// ---------- geometry: merged boxes and cylinders with vertex colours (one geometry per kind) ----------
let T=null;
function geo(parts,pre){
 const P=[],N=[],C=[],I=[];let o=0;
 const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),nm=new T.Matrix3(),col=new T.Color(),v=new T.Vector3(),one=new T.Vector3(1,1,1),pp=new T.Vector3();
 for(const p of parts){
  const g=p.t==='c'?new T.CylinderGeometry(p.r,p.r2===undefined?p.r:p.r2,p.h,p.seg||8):p.t==='s'?new T.SphereGeometry(p.r,8,6):new T.BoxGeometry(p.w,p.h,p.d);
  q.setFromEuler(e.set(p.rx||0,p.ry||0,p.rz||0));m.compose(pp.set(p.x||0,p.y||0,p.z||0),q,v.set(p.sx||1,p.sy||1,p.sz||1));if(pre)m.premultiply(pre);
  nm.getNormalMatrix(m);const pa=g.attributes.position,na=g.attributes.normal;col.set(p.c===undefined?0xffffff:p.c);
  for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(m);P.push(v.x,v.y,v.z);v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);C.push(col.r,col.g,col.b)}
  for(const i of g.index.array)I.push(i+o);o+=pa.count;g.dispose();
 }
 const B=new T.BufferGeometry();B.setAttribute('position',new T.Float32BufferAttribute(P,3));B.setAttribute('normal',new T.Float32BufferAttribute(N,3));B.setAttribute('color',new T.Float32BufferAttribute(C,3));B.setIndex(I);return B;
}
const bx=(w,h,d,x,y,z,c,rx,ry,rz)=>({t:'b',w,h,d,x,y,z,c,rx,ry,rz}),cy=(r,h,x,y,z,c,rx,ry,rz,r2,seg)=>({t:'c',r,h,x,y,z,c,rx,ry,rz,r2,seg}),sp=(r,x,y,z,c,sx,sy,sz)=>({t:'s',r,x,y,z,c,sx,sy,sz});
const WOOD=0x8a6a47,DARK=0x5a4330,PALE=0xb89a6a,IRON=0x55545e,PARCH=0xe2d3ac,INK=0x4a3826;
// an empty open crate (floor and four low boards, nothing in it), at x,z, y up from its floor
const crate=(x,y,z,w,h,d,c)=>{const t=.035;return[bx(w,t,d,x,y+t/2,z,c),bx(w,h,t,x,y+h/2,z+d/2-t/2,c),bx(w,h,t,x,y+h/2,z-d/2+t/2,c),bx(t,h,d,x+w/2-t/2,y+h/2,z,c),bx(t,h,d,x-w/2+t/2,y+h/2,z,c)]};
// the sign: a post, a small parchment board with the empty crate drawn on it in ink, a stripe for the kind (stone grey, timber brown, wheat gold)
// and a real empty crate at its foot. The board faces +z.
function signParts(stripe){
 const o=[bx(.08,1.5,.08,0,.75,0,DARK),bx(.74,.56,.045,0,1.34,.03,PARCH),bx(.78,.05,.06,0,1.64,.03,DARK),bx(.78,.05,.06,0,1.04,.03,DARK),bx(.7,.07,.052,0,1.55,.03,stripe)];
 // crate icon: front square, open top (no lid), two slats, an empty inside
 const ink=(w,h,x,y)=>bx(w,h,.02,x,y,.06,INK);
 o.push(ink(.3,.035,0,1.14),ink(.035,.26,-.1475,1.27),ink(.035,.26,.1475,1.27),ink(.3,.035,0,1.395));
 o.push(ink(.3,.03,0,1.265));
 // the crate at the foot, tipped a little, open and empty
 for(const p of crate(.05,0,.52,.5,.3,.36,PALE)){p.ry=.18;o.push(p)}
 return o;
}
// a stool: a short plank crate for a seat, low enough for the lowered sitting pose
function stoolParts(){const h=cfg.stoolH;return[bx(.46,.05,.4,0,h-.025,0,PALE),bx(.05,h-.05,.36,-.2,(h-.05)/2,0,WOOD),bx(.05,h-.05,.36,.2,(h-.05)/2,0,WOOD),bx(.4,.12,.05,0,.2,.17,DARK),bx(.4,.12,.05,0,.2,-.17,DARK)]}
// an empty handcart parked tipped on its handles (origin on the ground under the axle; faces +z; handles toward -z); the sag is the tilt and the splayed wheels
function cartParts(){
 const o=[bx(.82,.05,1.15,0,.52,0,WOOD),bx(.05,.2,1.15,-.41,.62,0,DARK),bx(.05,.2,1.15,.41,.62,0,DARK),bx(.82,.2,.05,0,.62,.57,DARK),bx(.82,.2,.05,0,.62,-.57,DARK),
  bx(.05,.05,1.0,-.3,.74,-.95,DARK),bx(.05,.05,1.0,.3,.74,-.95,DARK),cy(.03,1.0,0,.36,0,IRON,0,0,1.5708),bx(.05,.4,.05,0,.3,.45,DARK)];
 for(const s of[-1,1])o.push(cy(.36,.06,s*.47,.36,0,DARK,0,0,1.5708+s*.07,undefined,12),cy(.06,.1,s*.47,.36,0,IRON,0,0,1.5708+s*.07),bx(.035,.68,.035,s*.47,.36,0,WOOD),bx(.035,.035,.68,s*.47,.36,0,WOOD));
 return o;
}
// a townsperson in line, 1.65 m: tinted wool parts (tunic, sleeves, hood; white here, tinted per person) and fixed parts (legs, face, hands, basket)
function folkWool(){return[cy(.11,.78,0,1.0,0,0xffffff,0,0,0,.2,9),bx(.3,.1,.17,0,1.36,0,0xffffff),
  cy(.038,.52,-.19,1.2,.02,0xffffff,.06,0,.12),cy(.038,.52,.19,1.2,.1,0xffffff,-.7,0,-.12),
  sp(.135,0,1.56,-.025,0xffffff,1,1.05,1.1),bx(.2,.16,.12,0,1.46,-.1,0xffffff)]}
function folkFixed(){return[cy(.052,.62,-.075,.31,0,0x4a3d30),cy(.052,.62,.075,.31,0,0x4a3d30),bx(.1,.05,.16,-.075,.025,.04,0x3a2e24),bx(.1,.05,.16,.075,.025,.04,0x3a2e24),
  sp(.095,0,1.55,.045,0xe6c9a4,1,1.1,.95),sp(.03,.19,.95,.3,0xe6c9a4),sp(.03,-.19,.95,.0,0xe6c9a4),bx(.24,.1,.18,.2,.88,.3,0xd2b47a),bx(.26,.02,.2,.2,.95,.3,0x9a7a3c)]}

// ---------- scene: three plain meshes for signs, three instanced kinds for the rest. Everything is built once, on the first use. ----------
const M={ready:0,sign:{},stool:null,cart:null,folk:null};
const KEYS=['stone','timber','bread'];
let tmpM=null,tmpQ=null,tmpE=null,tmpP=null,tmpS=null,tmpC=null;
const MAXS=16,MAXC=6,MAXF=cfg.maxQueue;
function ready(){
 if(M.ready)return M.ready>0;
 try{
  T=ENV.THREE;const sc=ENV.scene;if(!T||!sc){M.ready=-1;return false}
  const mat=()=>new T.MeshLambertMaterial({vertexColors:true});
  const mk=(g,n)=>{const im=new T.InstancedMesh(g,mat(),n);im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.count=0;im.frustumCulled=false;im.visible=false;im.name='shortage.'+n;sc.add(im);return im};
  tmpM=new T.Matrix4();tmpQ=new T.Quaternion();tmpE=new T.Euler();tmpP=new T.Vector3();tmpS=new T.Vector3();tmpC=new T.Color();
  for(const[k,c]of[['stone',0x8c86a0],['timber',0x8a5a2a],['bread',0xd9b25a]]){const m=new T.Mesh(geo(signParts(c)),mat());m.visible=false;m.name='shortage.sign.'+k;m.frustumCulled=false;sc.add(m);M.sign[k]=m}
  M.stool=mk(geo(stoolParts()),MAXS);
  // the cart is tipped on its handles: rotate every part about the axle (x axis through y .36) by -.42 rad before merging
  const pre=new T.Matrix4().makeTranslation(0,.36,0).multiply(new T.Matrix4().makeRotationX(-.42)).multiply(new T.Matrix4().makeTranslation(0,-.36,0));
  M.cart=mk(geo(cartParts(),pre),MAXC);
  M.folk=mk(geo(folkWool()),MAXF);M.folkB=mk(geo(folkFixed()),MAXF);
  M.folk.instanceColor=new T.InstancedBufferAttribute(new Float32Array(MAXF*3).fill(1),3);
  // muted wool, never saturated: flax, ochre, madder, grey green, bark
  M.tints=[0xc9b88c,0xa8905a,0x8e5a48,0x74846a,0x6a5640,0x9a9aa0].map(c=>new T.Color(c));
  M.ready=1;return true;
 }catch(e){M.ready=-1;try{console.warn('shortage init',e)}catch(_){}return false}
}

// ---------- the props' state: signs by kind, a pool of sitting people's stools and carts, the line slots ----------
const SG={stone:{g:0,tg:0},timber:{g:0,tg:0},bread:{g:0,tg:0}};
const SL=[];for(let i=0;i<MAXS;i++)SL.push({a:null,x:0,y:0,z:0,ry:0,cart:0,g:0,tg:0,live:0});
const Q=[];for(let i=0;i<cfg.maxQueue;i++)Q.push({t:0,tg:0,delay:0,ox:0,oz:0,x:0,z:0,ry:0,tint:0});
let acc=0,qN=0,anchorsOk=null,clockN=0;
const near=(p,x,z,r)=>{const dx=p.x-x,dz=p.z-z;return dx*dx+dz*dz<r*r};
function anchors(){try{const a=ENV.anchors();return a}catch(e){return null}}
function scan(){
 const p=ENV.player?ENV.player():null;if(!p)return;
 const f=flags(),A=anchors();if(!A)return;
 // signs: shown for a shortage that has lasted, and only when the player is near the place
 SG.stone.tg=f.stone.on&&near(p,A.stone.x,A.stone.z,cfg.range)?1:0;
 SG.timber.tg=f.timber.on&&near(p,A.timber.x,A.timber.z,cfg.range)?1:0;
 SG.bread.tg=f.bread.on&&near(p,A.bread.x,A.bread.z,cfg.range)?1:0;
 // sitting crews (and parked carts): everyone who sit() said to wait, who is standing still and near
 for(let i=0;i<MAXS;i++)SL[i].live=0;
 if(!low()){
  const ag=ENV.agents(),R2=cfg.range*cfg.range;
  for(let i=0;i<ag.length;i++){const a=ag[i];if(!a.shs||a.mv>.05||(a.path&&a.path.length))continue;
   const dx=a.x-p.x,dz=a.z-p.z;if(dx*dx+dz*dz>R2)continue;
   let s=null;for(let k=0;k<MAXS;k++)if(SL[k].a===a){s=SL[k];break}
   if(!s)for(let k=0;k<MAXS;k++)if(!SL[k].a||(!SL[k].live&&SL[k].g<=.01)){s=SL[k];break}
   if(!s)break;
   if(s.a!==a){s.a=a;s.g=0}
   s.live=1;s.tg=1;s.x=a.x;s.z=a.z;s.y=a.y;s.ry=a.g?a.g.rotation.y:0;s.cart=a.job==='porter'?1:0;
  }
 }
 for(let i=0;i<MAXS;i++){const s=SL[i];if(!s.live)s.tg=0}
 // the line at the bakery door
 const n=low()?0:(near(p,A.door.x,A.door.z,cfg.range)?queueSize(ENV.ST().bread,F.pop,F.bread.on,ENV.hungry&&ENV.hungry()):0);
 if(n!==qN){
  const grow=n>qN;
  for(let i=0;i<cfg.maxQueue;i++){const q=Q[i];const want=i<n?1:0;if(want!==q.tg){q.tg=want;q.delay=want?Math.max(0,i-qN)*1.7:Math.max(0,qN-1-i)*.9}}
  qN=n;
 }
}
function reduced(){try{return !!(ENV.reduced&&ENV.reduced())}catch(e){return false}}
const ease=(g,tg,dt,up,dn)=>g<tg?Math.min(tg,g+dt*up):g>tg?Math.max(tg,g-dt*dn):g;
function setM(im,i,x,y,z,ry,s,rx){tmpE.set(rx||0,ry,0);tmpQ.setFromEuler(tmpE);tmpM.compose(tmpP.set(x,y,z),tmpQ,tmpS.set(s,s,s));im.setMatrixAt(i,tmpM)}
function tick(dt){
 if(!dt||dt>.25)dt=.016;
 if(!ready())return;
 const A=anchors();if(!A)return;
 acc+=dt;if(acc>=cfg.scanEvery||!clockN){acc=0;clockN=1;scan()}
 const rm=reduced();
 // signs
 for(let ki=0;ki<3;ki++){const k=KEYS[ki];
  const s=SG[k],m=M.sign[k];s.g=rm?s.tg:ease(s.g,s.tg,dt,1.4,1.4);
  if(s.g<=.001){m.visible=false;continue}
  const a=A[k];m.visible=true;m.position.set(a.x,(ENV.ground?+ENV.ground(a.x,a.z):0)+cfg.signY,a.z);m.rotation.y=a.ry||0;m.scale.setScalar(.2+.8*s.g*(2-s.g));
 }
 // stools and parked carts
 let ns=0,nc=0;
 for(let i=0;i<MAXS;i++){const s=SL[i];s.g=rm?s.tg:ease(s.g,s.tg,dt,2.2,2.2);if(s.g<=.001){if(!s.live)s.a=null;continue}
  const k=s.g*(2-s.g);setM(M.stool,ns++,s.x,s.y,s.z,s.ry,k);
  if(s.cart&&nc<MAXC){const cx=s.x+Math.sin(s.ry)*cfg.cartAhead,cz=s.z+Math.cos(s.ry)*cfg.cartAhead,cyy=ENV.ground?+ENV.ground(cx,cz):s.y;setM(M.cart,nc++,cx,cyy,cz,s.ry,k)}}
 M.stool.count=ns;M.stool.visible=ns>0;if(ns)M.stool.instanceMatrix.needsUpdate=true;
 M.cart.count=nc;M.cart.visible=nc>0;if(nc)M.cart.instanceMatrix.needsUpdate=true;
 // the line: each person walks in from the lane (along the line's far end), faces the door, and leaves the same way
 let nf=0;const D=A.door,ll=Math.hypot(cfg.laneX,cfg.laneZ),ux=cfg.laneX/ll,uz=cfg.laneZ/ll;
 for(let i=0;i<cfg.maxQueue;i++){const q=Q[i];
  if(q.delay>0&&q.t===(q.tg?0:1)){q.delay-=dt;if(q.delay>0)continue}
  const rate=cfg.walk/(5.5+i*cfg.queueStep);q.t=rm?q.tg:ease(q.t,q.tg,dt,rate,rate);
  if(q.t<=.001&&!q.tg)continue;
  if(!q.ox&&!q.oz){const h1=hash(seed(),'shortage.q',i),h2=hash(seed(),'shortage.q2',i);q.ox=(h1-.5)*.36;q.oz=(h2-.5)*.18;q.tint=(hash(seed(),'shortage.t',i)*M.tints.length)|0}
  // the slot: queueDx/queueDz from the door, then each person further along the lane
  const sx=D.x+cfg.queueDx+ux*i*cfg.queueStep+q.ox,sz=D.z+cfg.queueDz+uz*i*cfg.queueStep+q.oz;
  const back=(1-q.t)*(5.5+i*cfg.queueStep),px=sx+ux*back,pz=sz+uz*back;
  const gy=ENV.ground?+ENV.ground(px,pz):0,moving=q.t>.001&&q.t<.999&&!rm;
  // face the door when in place; along the lane when walking
  const toDoor=Math.atan2(D.x+.4-px,D.z+1.6-pz),along=Math.atan2(-ux*(q.tg?1:-1),-uz*(q.tg?1:-1));
  q.ry=moving?along:toDoor;
  const bob=moving?Math.abs(Math.sin(q.t*back*6))*.035:0;
  setM(M.folk,nf,px,gy+bob,pz,q.ry,Math.min(1,.4+q.t*6));M.folk.getMatrixAt(nf,tmpM);M.folkB.setMatrixAt(nf,tmpM);
  tmpC.copy(M.tints[q.tint]);M.folk.instanceColor.setXYZ(nf,tmpC.r,tmpC.g,tmpC.b);nf++;
 }
 M.folk.count=M.folkB.count=nf;M.folk.visible=M.folkB.visible=nf>0;if(nf){M.folkB.instanceMatrix.needsUpdate=true;M.folk.instanceMatrix.needsUpdate=true;M.folk.instanceColor.needsUpdate=true}
}
function wire(){
 try{if(G.OORT&&G.OORT.on)G.OORT.on('frame','shortage',dt=>tick(dt),{order:90});if(G.OORT)G.OORT.shortage=API}catch(e){}
}
const API={cfg,ENV,F,flags,queueSize,sit,tick,scan,hash,upd,M,SG,SL,Q,wire,
 reset(){F.stone.raw=F.stone.on=F.timber.raw=F.timber.on=F.bread.raw=F.bread.on=0;F.stamp=-1e9;qN=0}};
return API;
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SHORT;
