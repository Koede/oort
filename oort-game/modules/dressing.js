// ---------- dressing: seasons and festivals worn by buildings (27 Nov 2026) ----------
// An overlay layer. It never edits a building mesh: it reads each finished lot's anchor points (L.anchors from exterior.js, else derived from the
// lot's footprint, rot, wt, hgt) and draws small instanced pieces on top: roof snow, flower boxes, closed winter shutters, chimney smoke,
// and on festival days door banners, eave bunting, lanterns and fair stalls. Ten InstancedMesh draw calls in all, rebuilt on the hour,
// on a season or festival change, or when the camera has moved 25 m. Pure part (anchorsOf, plan, tempAt, smokeRate) is node-testable.
// Seeded per lot (position hash + world seed), no day numbers: it reads OORT.seasons.u, OORT.weather, OORT.festival and the clock only.
// Adoption and anchor contract: dressing.ADOPT.md.
const DR=(function(){
const PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const C={
 TEMP:[-2,0,5,9,13,17,20,19,15,10,5,1],            // mean degrees C per month (Stillwane ... Ashtide), tuning guesses
 BUILD_R:150,SMOKE_R:90,MOVE_R:25,                    // only lots within BUILD_R of the camera are dressed; smoke within SMOKE_R
 CAP:{snow:900,cap:200,box:1400,bloom:1400,shut:2600,flag:3200,lamp:1800,stall:48,awn:48,smoke:520},
 SCOPE:'main',SCOPE_R:{plaza:26,main:70,all:1e9},     // festival dressing radius around the plaza (or quay); Forest picks 'main' (default)
 STALLS_MAX:14,FAIR:['F04','F10','F11'],              // festivals that put stalls out in front of shops
 FLOWER_FRAC:{whitewash:.6,timber:.45,stone:.3},      // share of windows that get a flower box, by district
 SHUT_COL:[0x6b4a2e,0x3f5a48,0x4a5c78,0x7a3f34,0x5b5348],
 BLOOM:{spring:[0xf0b6c6,0xf2d36a,0xcfe4f4,0xffffff],summer:[0xd8453a,0xb05ac0,0xf2b43a,0xff8a5a],autumn:[0xd8902a,0xb4552a,0xd9c06a,0x9a3a3a]},
 PAL:{winter:[0xa8c8e8,0xf2f6fa,0x3f6a4a,0xb8703a],spring:[0xb8c84a,0xe8a82a,0x4a78c8,0x7fb85a],summer:[0xc8382c,0xe8a82a,0xd8b050,0x2a5a3a],autumn:[0xa8542a,0xc89a3a,0x2a3a68,0x8a8a78]},
 KIT:{F01:0x4a78c8,F02:0xcfc8b8,F03:0xffc060,F04:0xe8d29a,F05:0xdfe8f2,F06:0xb08a5a,F07:0xa8d8e8,F08:0x6fae5a,F09:0xc8d4e0,F10:0xd0503c,F11:0xffb84c,F12:0x4a6cc8,F13:0x5aa2c4,F14:0xe08a3c,F15:0xf0e0a0,F16:0x7a68a8,F17:0x4a9ab8,F18:0xd8a070},
 FOOD:['bakery','tavern','fishmonger','smithy'],      // lots that burn a hearth in the morning and evening in any season
 SHOP:['bakery','grocer','fishmonger','tavern','smithy','mason','stable'],
};
// ---- seeded hash (same family as seasons.js) ----
function hsh(a,b,c,d){let x=Math.imul(a|0,0x9e3779b1)^Math.imul((b|0)+0x7f4a7c15,0x85ebca6b)^Math.imul((c|0)+1013904223,0xc2b2ae35)^Math.imul((d|0)+374761393,0x27d4eb2f);x=Math.imul(x^(x>>>15),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return((x^(x>>>16))>>>0)/4294967296}
const S={seed:20261126,scope:C.SCOPE,snowOn:{},stats:{lots:0,inst:0},last:null,dirty:true,camAt:null,t:0,acc:0,built:0};
const lotKey=L=>Math.round(L.x*10)*7919^Math.round(L.z*10)*104729;
const seasonOf=m=>m===11||m<2?'winter':m<5?'spring':m<8?'summer':'autumn';   // Ashtide(11) and Stillwane/Rimefall(0,1) are winter, as festivals.json seasonFeel
// ---- weather the dressing reads ----
function tempAt(month,hour,rain){return C.TEMP[((month%12)+12)%12]+4*Math.cos((hour-15)*2*PI/24)-2*(rain||0)}
function isNight(h){return h<6.5||h>=18.5}
// ---- anchors: world coordinates, nx/nz outward normal; local frame as blueprint(): x=L.x+lx*cr+lz*sr, z=L.z-lx*sr+lz*cr ----
function toW(L,lx,lz){const r=L.rot||0,cr=Math.cos(r),sr=Math.sin(r);return[L.x+lx*cr+lz*sr,L.z-lx*sr+lz*cr]}
function dims(L){const s=L.shape;if(L.fp)return L.fp;if(s&&s[0]===0)return{round:0,hw:s[1]-.95,hd:s[2]-.95};if(s&&s[0]===1)return{round:1,r:s[1]-.95};return{round:0,hw:3,hd:3}}
function derive(L){
 const D=dims(L),y0=L.y||0,wt=L.wt||3.9,hg=L.hgt||wt+2.4,rot=L.rot||0,sr=Math.sin(rot),cr=Math.cos(rot),FH=3.5,floors=Math.max(1,Math.round((wt-.4)/FH));
 const A={door:null,windows:[],roof:null,chimney:null,wallTop:y0+wt,derived:1};
 const dist=D.round?D.r:D.hd-.2;A.door={x:L.x+dist*sr,y:y0+.4,z:L.z+dist*cr,nx:sr,nz:cr,w:1.3,h:2.4};
 if(D.round){const r=D.r;A.roof={kind:L.kind==='dome'||L.kind==='great'?'dome':'cone',cx:L.x,cy:y0+wt,cz:L.z,hw:r,hd:r,ry:rot,eaveY:y0+wt,ridgeY:y0+hg};
  for(let fl=0;fl<floors;fl++)for(let k=0;k<4;k++){const a=rot+(k+.5)*PI/2;A.windows.push({x:L.x+Math.sin(a)*r,y:y0+.4+fl*FH+1.1,z:L.z+Math.cos(a)*r,nx:Math.sin(a),nz:Math.cos(a),w:.86,h:1.36})}
  return A}
 const hw=D.hw,hd=D.hd;A.roof={kind:'gable',cx:L.x,cy:y0+wt,cz:L.z,hw,hd,ry:rot,eaveY:y0+wt,ridgeY:y0+hg};
 const side=(s,len,n)=>{const k=Math.max(1,Math.round(len/2.4));for(let i=0;i<k;i++){const t=-len/2+(i+.5)*len/k;for(let fl=0;fl<floors;fl++){
   const p=n===0?toW(L,t,s*(hd-.2)):toW(L,s*(hw-.2),t),nl=n===0?[0,s]:[s,0],nx=nl[0]*cr+nl[1]*sr,nz=-nl[0]*sr+nl[1]*cr;
   if(n===0&&s>0&&fl===0&&Math.abs(t)<1.3)continue;     // the door
   A.windows.push({x:p[0],y:y0+.4+fl*FH+1.1,z:p[1],nx,nz,w:.86,h:1.36})}}};
 side(1,2*hw-1,0);side(-1,2*hw-1,0);side(1,2*hd-1,1);side(-1,2*hd-1,1);
 const c=toW(L,hw*.55,-hd*.4);A.chimney={x:c[0],y:y0+hg,z:c[1]};
 return A}
// anchors as given by exterior.js (L.anchors), else derived. A missing sub-field is filled from the derived set, so partial anchors are fine.
function anchorsOf(L){const d=derive(L),a=L.anchors;if(!a)return d;
 return{door:a.door||d.door,windows:a.windows&&a.windows.length?a.windows:d.windows,roof:a.roof||d.roof,chimney:a.chimney===undefined?d.chimney:a.chimney,wallTop:a.wallTop!=null?a.wallTop:d.wallTop,derived:0}}
function kindOf(L){const n=String(L.biz||L.trade||L.job||L.name||'').toLowerCase();
 for(const[w,k]of[['bakery','bakery'],['baker','bakery'],['smith','smithy'],['forge','smithy'],['fish','fishmonger'],['grocer','grocer'],['market','grocer'],['tavern','tavern'],['inn','tavern'],['stable','stable'],['mason','mason'],['workshop','mason'],['sawyer','mason'],['temple','temple'],['sanctuary','temple']])if(n.includes(w))return k;
 return L.kind==='dome'?'temple':L.kind==='tower'||L.kind==='great'?'seer':'house'}
function districtOf(L){if(L.district)return L.district;const h=hsh(S.seed,lotKey(L),3);return h<.4?'stone':h<.75?'whitewash':'timber'}
// ---- the day: what the dressing needs from the world ----
function ctxOf(o){o=o||{};const month=o.month!=null?o.month:4,hour=o.hour!=null?o.hour:12,rain=o.rain||0,snow=o.snow||0;
 return{month,hour,rain,snow,kind:o.kind||'dry',temp:o.temp!=null?o.temp:tempAt(month,hour,rain),season:seasonOf(month),gust:o.gust||0,fest:o.fest||null,center:o.center||{x:0,z:-66},cam:o.cam||null,wind:o.wind||0}}
// ---- the instance builders (descriptors only; the visuals compose matrices) ----
const I=(t,x,y,z,ry,sx,sy,sz,c,rx)=>({t,x,y,z,ry:ry||0,rx:rx||0,sx,sy,sz,c});
function tang(d){return[d.nz,-d.nx]}   // unit vector along the wall, to the right of an outward normal
function roofSnow(L,A,cx,out){const R=A.roof;if(!R)return;const key=lotKey(L),thr=.22+hsh(S.seed,key,11)*.2,was=S.snowOn[key];
 let on=was?cx.snow>thr-.1:cx.snow>thr;if(cx.rain>0&&cx.kind==='snow')on=on||cx.snow>thr-.05;S.snowOn[key]=on;if(!on)return;
 const th=.1+clamp((cx.snow-thr+.1)/.45,0,1)*.28,c=0xf4f8fc;
 if(R.kind==='flat'){out.push(I('snow',R.cx,R.eaveY+th/2,R.cz,R.ry,2*R.hw-.5,th,2*R.hd-.5,c,0));return}
 if(R.kind==='gable'||R.kind==='hip'){const span=R.kind==='hip'?R.hw+(R.rh||0):2*R.hw+.5,rise=R.ridgeY-R.eaveY,pitch=Math.atan2(rise,R.hd),len=Math.hypot(R.hd,rise)+.45;
  for(const s of[1,-1]){const off=s*R.hd/2,p=toW({x:R.cx,z:R.cz,rot:R.ry},0,off);out.push(I('snow',p[0],R.eaveY+rise/2+th/2+.05,p[1],R.ry,span,th,len,c,s*pitch))}}
 else{const r=R.hw+.35,h=Math.max(.5,R.ridgeY-R.eaveY),k=R.kind==='dome'?.55:.8;out.push(I('cap',R.cx,R.eaveY+(R.kind==='dome'?h*.28:h*.2),R.cz,0,r,h*k*(.5+th),r,c,0))}}
function flowerBoxes(L,A,cx,out){const m=cx.month,stage=m<2?0:m===2?.3:m===3?.6:m===4?.9:m<8?1:m===8?.8:m===9?.4:0;if(stage<=0||cx.snow>.25)return;
 const key=lotKey(L),frac=C.FLOWER_FRAC[districtOf(L)]||.4,pal=C.BLOOM[cx.season==='winter'?'spring':cx.season]||C.BLOOM.spring;
 A.windows.forEach((w,i)=>{if(hsh(S.seed,key,20,i)>=frac)return;if(w.y-(L.y||0)>4.4&&hsh(S.seed,key,21,i)<.5)return;   // fewer boxes on upper floors
  const ry=Math.atan2(w.nx,w.nz),o=.28;out.push(I('box',w.x+w.nx*o,w.y-.12,w.z+w.nz*o,ry,w.w*.95,.2,.3,0x5a3d24));
  const bc=pal[Math.floor(hsh(S.seed,key,22,i)*pal.length)];out.push(I('bloom',w.x+w.nx*(o+.02),w.y+.04+.09*stage,w.z+w.nz*(o+.02),ry,w.w*.9,.12+.2*stage,.24,bc))})}
function shutters(L,A,cx,out){if(cx.temp>3||(!isNight(cx.hour)&&cx.rain<.5)){if(!(cx.rain>.85))return}
 const key=lotKey(L),col=C.SHUT_COL[Math.floor(hsh(S.seed,key,30)*C.SHUT_COL.length)];
 A.windows.forEach((w,i)=>{if(hsh(S.seed,key,31,i)>=.85)return;const ry=Math.atan2(w.nx,w.nz),t=[w.nz,-w.nx],half=w.w/2+.02;
  for(const s of[-1,1])out.push(I('shut',w.x+w.nx*.2+t[0]*s*half*.5,w.y+w.h/2,w.z+w.nz*.2+t[1]*s*half*.5,ry,half-.01,w.h+.05,.06,col))})}
function smokeRate(L,A,cx){if(!A.chimney)return 0;const k=kindOf(L);if(k==='temple'||k==='seer')return 0;
 const h=cx.hour,cold=clamp((10-cx.temp)/14,0,1),morn=h>=5&&h<10,eve=h>=16&&h<24,hearth=C.FOOD.includes(k)&&(morn||(h>=11&&h<14)||eve)?.55:0;
 let heat=cold*((morn||eve)?1:cold>.7?.35:.15);if(cx.rain>.5)heat=Math.max(heat,cold*.4);   // deep cold keeps a fire all night
 const own=.6+.4*hsh(S.seed,lotKey(L),40);return clamp(Math.max(hearth,heat)*own,0,1)}
function smokeSources(lots,cx,camp){camp=camp||cx.cam;const out=[];for(const L of lots){if(!L.done)continue;const A=anchorsOf(L);if(!A.chimney)continue;
 if(camp){const dx=A.chimney.x-camp.x,dz=A.chimney.z-camp.z;if(dx*dx+dz*dz>C.SMOKE_R*C.SMOKE_R)continue}
 const r=smokeRate(L,A,cx);if(r>.05)out.push({x:A.chimney.x,y:A.chimney.y,z:A.chimney.z,rate:r,ph:hsh(S.seed,lotKey(L),41)})}return out}
function festColors(cx){const id=cx.fest&&cx.fest.id,pal=C.PAL[cx.season]||C.PAL.spring,kit=C.KIT[id]!=null?C.KIT[id]:pal[0];return{kit,pal}}
function festival(L,A,cx,out,st){if(!cx.fest||!cx.fest.open)return;const id=cx.fest.id,col=festColors(cx),c0=cx.center,R=C.SCOPE_R[S.scope]||C.SCOPE_R.main,key=lotKey(L);
 const dx=L.x-c0.x,dz=L.z-c0.z,near=dx*dx+dz*dz<=R*R,d=A.door;if(!d)return;const t=tang(d),lit=isNight(cx.hour)||cx.hour>=16.5||cx.rain>.5;
 // a lantern either side of every finished door, wherever it stands (unless scope is plaza only and it is outside)
 if(near||S.scope!=='plaza'){for(const s of[-1,1])out.push(I('lamp',d.x+t[0]*s*(d.w/2+.65)+d.nx*.3,d.y+2.35,d.z+t[1]*s*(d.w/2+.65)+d.nz*.3,0,.22,.3,.22,0xffc060,0))}
 if(!near)return;
 const ry=Math.atan2(d.nx,d.nz);
 // banners hanging at the door, alternating the festival colour and the season palette
 for(const s of[-1,1])out.push(I('flag',d.x+t[0]*s*(d.w/2+1.15)+d.nx*.25,d.y+2.7,d.z+t[1]*s*(d.w/2+1.15)+d.nz*.25,ry,.5,1.5,.04,(s>0)?col.kit:col.pal[Math.floor(hsh(S.seed,key,50)*col.pal.length)]));
 // bunting along the door-side eave
 const R2=A.roof;if(R2&&(R2.kind==='gable'||R2.kind==='hip'||R2.kind==='flat')){const n=Math.min(10,Math.max(3,Math.floor(2*R2.hw/.9))),w=2*R2.hw;
  for(let i=0;i<n;i++){const u=(i+.5)/n,lx=-R2.hw+u*w,p=toW({x:R2.cx,z:R2.cz,rot:R2.ry},lx,R2.hd+.25),sag=Math.sin(PI*u)*.35;
   out.push(I('flag',p[0],R2.eaveY-.25-sag,p[1],R2.ry,.22,.3,.03,(i%2)?col.kit:col.pal[i%col.pal.length]))}
  for(const s of[-1,1]){const p=toW({x:R2.cx,z:R2.cz,rot:R2.ry},s*(R2.hw-.1),R2.hd+.3);out.push(I('lamp',p[0],R2.eaveY-.4,p[1],0,.2,.26,.2,0xffc060,0))}}
 // stalls: in front of shops, off to one side of the door path, only on fair days, capped
 if(C.FAIR.includes(id)&&C.SHOP.includes(kindOf(L))&&st.stalls<C.STALLS_MAX&&hsh(S.seed,key,51)<.8){st.stalls++;const o=3.3,sd=hsh(S.seed,key,52)<.5?-1:1,sx=d.x+d.nx*o+t[0]*sd*2.6,sz=d.z+d.nz*o+t[1]*sd*2.6,sc=col.pal[Math.floor(hsh(S.seed,key,53)*col.pal.length)];
  out.push(I('stall',sx,(L.y||0)+.55,sz,ry,1.7,.95,.8,0x7a5a3a));out.push(I('awn',sx-d.nx*.05,(L.y||0)+1.95,sz-d.nz*.05,ry,2,.07,1.25,sc,.3))}}
// the whole plan for the lots near the camera: a flat list of instance descriptors by type, plus smoke sources
function plan(lots,cx){const out=[],st={stalls:0},camp=cx.cam,r2=C.BUILD_R*C.BUILD_R;let n=0;
 for(const L of lots){if(!L.done||L.demolished||L.gone)continue;if(camp){const dx=L.x-camp.x,dz=L.z-camp.z;if(dx*dx+dz*dz>r2)continue}
  n++;const A=anchorsOf(L);roofSnow(L,A,cx,out);flowerBoxes(L,A,cx,out);shutters(L,A,cx,out);festival(L,A,cx,out,st)}
 S.stats.lots=n;S.stats.inst=out.length;return{items:out,smoke:smokeSources(lots,cx,camp)}}
// ---- visuals (browser, or a stubbed THREE in the tests) ----
const V={ready:0,m:{},puffs:null,g:null,mat:{},tmp:null};
function visuals(THREE,scene){
 if(V.ready)return;V.ready=1;const T=THREE,box=new T.BoxGeometry(1,1,1),sph=new T.SphereGeometry(1,8,5);V.T=T;V.scene=scene;
 V.tmp={m:new T.Matrix4(),q:new T.Quaternion(),e:new T.Euler(0,0,0,'YXZ'),p:new T.Vector3(),s:new T.Vector3(),c:new T.Color()};
 const mk=(name,geo,mat,cap)=>{const im=new T.InstancedMesh(geo,mat,cap);im.frustumCulled=false;im.name='dress.'+name;
  if(im.instanceMatrix&&im.instanceMatrix.setUsage&&T.DynamicDrawUsage)im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.setColorAt&&im.setColorAt(0,V.tmp.c.setHex(0xffffff));im.count=0;scene.add(im);V.m[name]=im;return im};
 const lam=()=>new T.MeshLambertMaterial({color:0xffffff}),bas=()=>new T.MeshBasicMaterial({color:0xffffff});
 mk('snow',box,lam(),C.CAP.snow);mk('cap',sph,lam(),C.CAP.cap);mk('box',box,lam(),C.CAP.box);mk('bloom',box,lam(),C.CAP.bloom);mk('shut',box,lam(),C.CAP.shut);
 mk('flag',box,new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide||2}),C.CAP.flag);V.mat.lamp=bas();mk('lamp',sph,V.mat.lamp,C.CAP.lamp);
 mk('stall',box,lam(),C.CAP.stall);mk('awn',box,new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide||2}),C.CAP.awn);
 V.mat.smoke=new T.MeshBasicMaterial({color:0xcfd2d6,transparent:true,opacity:.34,depthWrite:false});mk('smoke',sph,V.mat.smoke,C.CAP.smoke)}
function put(im,k,d){const t=V.tmp;t.e.set(d.rx||0,d.ry||0,0,'YXZ');t.q.setFromEuler(t.e);t.p.set(d.x,d.y,d.z);t.s.set(d.sx,d.sy,d.sz);t.m.compose(t.p,t.q,t.s);im.setMatrixAt(k,t.m);im.setColorAt&&im.setColorAt(k,t.c.setHex(d.c))}
function write(P){const cnt={};for(const k in V.m)cnt[k]=0;
 for(const d of P.items){const im=V.m[d.t];if(!im)continue;const k=cnt[d.t];if(k>=C.CAP[d.t])continue;put(im,k,d);cnt[d.t]=k+1}
 for(const k in V.m){const im=V.m[k];if(k==='smoke')continue;im.count=cnt[k];im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.visible=cnt[k]>0}
 V.smoke=P.smoke}
// smoke: up to 5 drifting puffs per chimney, grown and thinned over a 7 s life; drift follows the wind
function smokeFrame(t,cx){const im=V.m.smoke;if(!im)return;const src=V.smoke||[];let k=0;const wind=(cx.gust||0)*2+.6;
 for(const s of src){const n=Math.ceil(s.rate*5);for(let j=0;j<n&&k<C.CAP.smoke;j++){const u=((t/7+s.ph+j/n)%1),sz=(.22+u*1.05)*(.5+s.rate*.6)*(u>.8?(1-u)*5:1);
  put(im,k++,{x:s.x+wind*u*3.2+Math.sin(t*.7+j+s.ph*9)*.15*u,y:s.y+.3+u*5.5,z:s.z+Math.cos(t*.5+j*2+s.ph*7)*.15*u,sx:sz,sy:sz,sz:sz,c:u<.5?0x9a9ea4:0xd2d6da,ry:0,rx:0})}}
 im.count=k;im.visible=k>0;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true}
function lampLight(cx){const lit=isNight(cx.hour)||cx.hour>=16.5||cx.rain>.5||cx.fest&&cx.season==='winter'&&cx.hour>=15.5;V.mat.lamp&&V.mat.lamp.color.setHex(lit?0xffc868:0x6e6354)}
// one tick: rebuild when dirty or the camera has moved; smoke every frame
function frame(dt,lots,cx){if(!V.ready)return;S.t+=dt;S.acc+=dt;const c=cx.cam;
 if(c){if(!S.camAt||Math.hypot(c.x-S.camAt.x,c.z-S.camAt.z)>C.MOVE_R){S.dirty=true}}
 if(S.dirty&&S.acc>.25){S.acc=0;S.dirty=false;S.camAt=c?{x:c.x,z:c.z}:null;S.last=plan(lots,cx);write(S.last);S.built++}
 lampLight(cx);smokeFrame(S.t,cx)}
function dirty(){S.dirty=true}
function setScope(s){if(C.SCOPE_R[s]){S.scope=s;S.dirty=true}return S.scope}
return{C,S,V,hsh,tempAt,seasonOf,anchorsOf,derive,kindOf,districtOf,ctxOf,plan,smokeRate,smokeSources,festColors,roofSnow,flowerBoxes,shutters,festival,visuals,frame,dirty,setScope,lotKey,isNight}})();
if(typeof module!=='undefined')module.exports=DR;
// ---- game wiring (browser only, when inlined in the game closure) ----
if(typeof OORT!=='undefined'&&typeof THREE!=='undefined'&&typeof scene!=='undefined'&&typeof cam!=='undefined'&&typeof lots!=='undefined'){
 DR.S.seed=typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126;DR.visuals(THREE,scene);
 const live=()=>{const C=OORT.clock,d=C?C.day:day,f=C?(C.dayF!=null?C.dayF:(C.hour||0)/24):(typeof dayF!=='undefined'?dayF:0),U=OORT.seasons&&OORT.seasons.u||{month:4,snow:0},W=OORT.weather||{},F=OORT.festival||{};
  let ctr=typeof BZC!=='undefined'?BZC:{x:0,z:-66};const id=F.cur&&F.cur.id;if(F.open&&/Quay/.test((F.cur&&F.cur.place)||'')&&typeof FI!=='undefined'&&FI.pad&&FI.pad.position)ctr={x:FI.pad.position.x,z:FI.pad.position.z};
  return DR.ctxOf({month:U.month,hour:f*24,snow:U.snow,rain:W.rain||0,kind:W.kind,gust:W.gust||0,fest:F.open&&F.cur?{id,open:1}:null,center:ctr,cam:{x:cam.position.x,z:cam.position.z}})};
 let _cx=null;OORT.on('frame','dressing',dt=>{_cx=live();DR.frame(dt,lots,_cx)});
 for(const ev of['season.hour','weather.hour','festival.start','festival.end','save.resumed','lot.done','lot.built'])if(OORT.sub)OORT.sub(ev,()=>DR.dirty());
 OORT.on('hour','dressing',()=>DR.dirty(),{order:70});
 OORT.dressing=DR;
 if(OORT.save&&OORT.save.register)OORT.save.register('dressing',{version:1,order:64,save:()=>({scope:DR.S.scope}),load:d=>{if(d&&d.scope)DR.setScope(d.scope)}});
}
