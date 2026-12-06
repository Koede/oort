// ---------- inn.js: an inn for travellers, with a bed tax (issue #52, one of four building types; see inn.ADOPT.md) ----------
// What it is: one inn on a seeded lot between the plaza and the Diviners' Gate, beside a footpath, its door to the path. It opens when the town is big enough and the Crown Chest can pay for it.
// An innkeeper is taken on (wage by skill, from the inn till). Each dawn, travellers (the pilgrims the economy's gate valve already lets in) take beds at 4 dr a night with seeded haggling.
// Their coin comes out of the stall purses they would otherwise have spent it in (a pay() from a stall to the inn till, so nothing is minted). The Crown takes a bed tax from the till for every bed let.
// The player can rent a bed at night (the clock then moves to first light through OORT.clock.setT only). An interior is offered through window.__ENLOTS (biz 'inn').
// Rules: no Math.random, no day-number triggers (opens on population and coin), no shadow maps, money only through the econ's pay(). Till = EC.till['btinn'] (counted by ecSum). Short till: wages OWED, never repossessed.
// Inline AFTER econ. Only top-level name: BTINN (module.exports under node). Glue: src/adopt/bldtypes.py.
const BTINN=(function(){
'use strict';
// ---- kit: seeded hash, site choice, canvas textures, low-poly parts, mesh bake, purses (the same block sits in all four building modules) ----
const hsh=(a,b,c,d)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b)^Math.imul((d|0)+13,0xc2b2ae35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const hs=s=>{let h=7;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const r1=v=>Math.round(v*10)/10;
const safe=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const ENV={};   // the game glue (adopt/bldtypes.py) fills this; tests may too. Every hook is optional.
const wseed=()=>(ENV.seed?ENV.seed():0)|0;
const dayN=()=>safe(()=>ENV.day(),0)|0;
const hourF=()=>safe(()=>ENV.hour(),.5);              // 0..1 of the day
const isNight=()=>{const h=hourF();return h<.22||h>.79};
// ---- money: whole drips in, econ pay() out (all-or-nothing is the game's own rule; pay clamps to what the payer holds) ----
const DRv=()=>{const v=ENV.DR;return typeof v==='number'&&v>0?v:10};
const ECv=()=>safe(()=>ENV.EC(),null);
const bal=p=>p?(p.v!==undefined?p.v:(p.coin||0)):0;
const payDr=(from,to,dr,why)=>{if(!ENV.pay||!from||!to)return 0;const td=Math.round(dr*DRv());if(td<=0)return 0;return ENV.pay(from,to,td,why||'',0)/DRv()};
const tillOf=(key,name)=>{const E=ECv();if(!E||!E.till)return null;return E.till[key]||(E.till[key]={n:name,v:0})};   // EC.till is summed by ecSum, so coin stays counted and saved with the economy
// ---- site choice: a seeded stream picks the lot for this town (no Math.random). P: {kind,hw,hd,at:{x,z},rmin,rmax,tries,minLot,score(n,x,z,d)} ----
var BTSITE_OWN=null;   // this module's entry in window.BT_SITES (the 45 m rule between the four new building types)
function btRegSite(s){if(!s||typeof s.x!=='number'||typeof s.z!=='number')return;const L=window.BT_SITES||(window.BT_SITES=[]);if(BTSITE_OWN&&L.indexOf(BTSITE_OWN)>=0){BTSITE_OWN.x=s.x;BTSITE_OWN.z=s.z;return}BTSITE_OWN={x:s.x,z:s.z};L.push(BTSITE_OWN)}
function btUnregSite(){const L=window.BT_SITES,i=L&&BTSITE_OWN?L.indexOf(BTSITE_OWN):-1;if(i>=0)L.splice(i,1);BTSITE_OWN=null}
function choose(P){let r=choose1(P,45,1);if(!r)r=choose1(P,38,1.5);if(!r)r=choose1(P,30,2.2);return r} // 3 Dec: seed 7 found no inn lot; widen the ring and ease the 45 m rule in steps
function choose1(P0,SEP,GROW){const E=ENV,P=Object.assign({},P0,{rmax:P0.rmax*GROW,tries:(P0.tries||420)*(GROW>1?2:1)});if(!E.ok||!E.near)return null;const sd=wseed(),k=hs(P.kind),r=Math.hypot(P.hw,P.hd)+(P.pad==null?1.5:P.pad),C=[];
 for(let i=0;i<(P.tries||420);i++){
  const a=hsh(sd,k,i,1)*6.283185,d=P.rmin+(P.rmax-P.rmin)*Math.sqrt(hsh(sd,k,i,2));
  const x=Math.round((P.at.x+Math.cos(a)*d)*2)/2,z=Math.round((P.at.z+Math.sin(a)*d)*2)/2;
  if(!E.ok(x,z,r))continue;
  if((window.BT_SITES||[]).some(s=>Math.hypot(x-s.x,z-s.z)<SEP))continue;   // 45 m between the four new building sites
  const n=E.near(x,z,r);if(n.lot<(P.minLot==null?4:P.minLot))continue;
  C.push({x,z,n,sc:P.score(n,x,z,d)+.35*hsh(sd,k,i,3)})}   // the seeded jitter makes each town differ
 C.sort((p,q)=>q.sc-p.sc);let best=null;
 for(let i=0;i<Math.min(C.length,14)&&!best;i++){if(!E.reach||E.reach(C[i].x,C[i].z))best=C[i]}   // the best lot that people can walk to
 if(!best)return null;
 const c=E.center?E.center():{x:0,z:-66},n=best.n;
 let face=n.path?Math.atan2(n.path.x-best.x,n.path.z-best.z):Math.atan2(c.x-best.x,c.z-best.z);   // the door faces the nearest footpath, else the plaza
 face+=(hsh(sd,k,977,4)-.5)*.2;
 return{x:best.x,z:best.z,rot:Math.round(face*100)/100,score:Math.round(best.sc*100)/100,path:n.path?Math.round(n.path.d):null}}
// ---- three.js parts ----
const TH=()=>ENV.THREE;
const MC={};
function mat(c,o){const k=c+'|'+(o?Object.keys(o).map(q=>q+':'+((o[q]&&o[q].uuid)||o[q])).join(','):'');return MC[k]||(MC[k]=new(TH().MeshLambertMaterial)(Object.assign({color:c},o||{})))}
// seeded canvas textures (cosmetic noise comes from a fixed seed so the look repeats)
const TX={};
function rng32(s){s>>>=0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function tex(name){if(name in TX)return TX[name];let t=null;
 try{if(typeof document==='undefined'||!TH())throw 0;const N=128,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),R=rng32(hs(name)),col=(r,gg,b)=>'rgb('+(r|0)+','+(gg|0)+','+(b|0)+')';
  if(name==='plaster'){g.fillStyle=col(226,219,200);g.fillRect(0,0,N,N);for(let i=0;i<260;i++){const v=198+R()*40;g.fillStyle='rgba('+v+','+(v-4)+','+(v-18)+','+(.12+R()*.2)+')';g.fillRect(R()*N,R()*N,2+R()*9,1+R()*5)}
   g.fillStyle='rgba(120,110,90,.08)';for(let i=0;i<5;i++)g.fillRect(R()*N,0,1+R()*2,N*(.3+R()*.5))}
  else if(name==='stone'){g.fillStyle=col(168,164,154);g.fillRect(0,0,N,N);const rows=6,h=N/rows;for(let j=0;j<rows;j++){let x=-(j%2)*14;while(x<N){const w=22+R()*20,v=146+R()*46;g.fillStyle=col(v,v-2,v-9);g.fillRect(x+1,j*h+1,w-2,h-2);x+=w}}g.fillStyle='rgba(60,56,50,.55)';for(let j=0;j<=rows;j++)g.fillRect(0,j*h,N,1.4)}
  else if(name==='tilesTeal'||name==='tilesClay'){const teal=name==='tilesTeal',rows=8,h=N/rows,w=N/8;g.fillStyle=teal?'#2b5e59':'#7a3b24';g.fillRect(0,0,N,N);
   for(let j=0;j<rows;j++)for(let i=-1;i<9;i++){const x=i*w+(j%2)*w/2,v=R();const r0=teal?40+v*34:150+v*50,g0=teal?112+v*52:68+v*36,b0=teal?104+v*48:42+v*26;g.fillStyle=col(r0,g0,b0);g.beginPath();g.moveTo(x+1,j*h);g.lineTo(x+w-1,j*h);g.lineTo(x+w-1,j*h+h*.62);g.quadraticCurveTo(x+w/2,j*h+h*1.15,x+1,j*h+h*.62);g.closePath();g.fill();g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x+1,j*h+h*.7,w-2,1.3)}}
  else if(name==='planks'){g.fillStyle=col(120,86,54);g.fillRect(0,0,N,N);for(let i=0;i<8;i++){const v=R()*26;g.fillStyle=col(104+v,74+v*.8,46+v*.6);g.fillRect(i*N/8+1,0,N/8-2,N);for(let k=0;k<9;k++){g.fillStyle='rgba(50,30,16,.18)';g.fillRect(i*N/8+2+R()*12,R()*N,1,8+R()*20)}}}
  else if(name==='timber'){g.fillStyle=col(110,80,50);g.fillRect(0,0,N,N);for(let k=0;k<70;k++){const v=R()*30;g.fillStyle='rgba('+(70+v)+','+(48+v*.6)+',30,.3)';g.fillRect(0,R()*N,N,1+R()*2)}}
  else if(name==='cobble'){g.fillStyle=col(139,132,118);g.fillRect(0,0,N,N);for(let i=0;i<46;i++){const v=112+R()*50;g.fillStyle=col(v,v-3,v-12);g.beginPath();g.ellipse(R()*N,R()*N,6+R()*7,5+R()*5,R()*3,0,6.3);g.fill()}}
  const T=new(TH().CanvasTexture)(c);T.wrapS=T.wrapT=TH().RepeatWrapping;T.anisotropy=2;t=T}catch(e){t=null}
 return TX[name]=t}
const TS={plaster:2.6,stone:2.6,tilesTeal:2.4,tilesClay:2.4,planks:2.2,timber:2.2,cobble:2.4};   // metres one texture tile covers
function tmat(name,tint,o){const t=tex(name);return t?mat(tint==null?(name==='plaster'?0xfff3de:0xffffff):tint,Object.assign({map:t},o||{})):mat(tint==null?{plaster:0xe4dbc4,stone:0x969288,tilesTeal:0x3a7f78,tilesClay:0x9a4a2c,planks:0x78563a,timber:0x6e5032,cobble:0x8b8476}[name]:tint,o)}
// a box with UVs scaled to its size, so the texture does not stretch
function boxG(w,h,d,tn){const G=new(TH().BoxGeometry)(w,h,d);if(tn){const u=G.attributes.uv,s=TS[tn]||2.6,F=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;u.setXY(i,u.getX(i)*F[f][0]/s,u.getY(i)*F[f][1]/s)}}return G}
// add a box to group g: centre (x,y,z), size (w,h,d), texture name or plain colour, yaw ry, pitch rx, roll rz
function box(g,w,h,d,x,y,z,c,o){o=o||{};const T=TH(),tn=typeof c==='string'?c:null,m=new T.Mesh(boxG(w,h,d,tn),tn?tmat(tn,o.tint):mat(c,o.mat));m.position.set(x,y,z);if(o.ry)m.rotation.y=o.ry;if(o.rx)m.rotation.x=o.rx;if(o.rz)m.rotation.z=o.rz;if(o.keep)m.userData.keep=1;g.add(m);return m}
function cyl(g,rt,rb,h,x,y,z,c,seg,o){o=o||{};const T=TH(),m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg||10),mat(c,o.mat));m.position.set(x,y,z);if(o.rz)m.rotation.z=o.rz;if(o.rx)m.rotation.x=o.rx;if(o.keep)m.userData.keep=1;g.add(m);return m}
// a gable roof, ridge along x: width w, depth d, rise rh, overhang over, thickness .16; also the two gable-end triangles and a ridge cap
function gable(g,w,d,rh,over,tn,tint,endTn,y0,o){o=o||{};const T=TH(),th=o.th||.18,th0=Math.atan2(rh,d/2),L=Math.hypot(d/2,rh)+over/Math.cos(th0)+.1;
 for(const s of[1,-1]){const m=new T.Mesh(boxG(w+over*2,th,L,tn),tmat(tn,tint));m.position.set(0,y0+rh/2+th*.4-.04,s*(d/4+over*.25));m.rotation.x=s*th0;g.add(m);
  box(g,w+over*2+.1,.1,.2,0,y0+.02+.0,s*(d/2+over*.9),0x4a3a2a,{rx:0})}                                   // eave board
 box(g,w+over*2+.16,.16,.34,0,y0+rh+th*.55,0,0x45382c);                                                    // ridge cap
 for(const sx of[1,-1]){const G=new T.BufferGeometry(),X=sx*(w/2+.02);G.setAttribute('position',new T.Float32BufferAttribute([X,y0,-d/2,X,y0,d/2,X,y0+rh,0],3));G.setIndex(sx>0?[0,1,2]:[0,2,1]);G.setAttribute('uv',new T.Float32BufferAttribute([0,0,d/2.6,0,d/5.2,rh/2.6],2));G.computeVertexNormals();
  const m=new T.Mesh(G,endTn?tmat(endTn):mat(0xe2d9c2,{side:T.DoubleSide}));g.add(m)}}
// a hipped (pyramid) roof on a rect: w x d, rise rh; used by the shrine
function hip(g,w,d,rh,over,tn,tint,y0){const T=TH(),a=w/2+over,b=d/2+over,G=new T.BufferGeometry(),P=[[-a,y0,-b],[a,y0,-b],[a,y0,b],[-a,y0,b],[0,y0+rh,0]],uvs=[];const idx=[0,1,4,1,2,4,2,3,4,3,0,4],pos=[],uv=[];
 for(let i=0;i<idx.length;i+=3){const A=P[idx[i]],B=P[idx[i+1]],C=P[idx[i+2]];pos.push(...A,...B,...C);const e=Math.hypot(B[0]-A[0],B[2]-A[2])/2.4,hgt=Math.hypot(rh,Math.min(a,b))/2.4;uv.push(0,0,e,0,e/2,hgt)}
 G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.computeVertexNormals();const m=new T.Mesh(G,tmat(tn,tint,{side:T.DoubleSide}));g.add(m);return m}
const GLOW=[];   // window glass and lanterns: tinted by the hour on the frame hook
function glowMat(day,night){const T=TH(),m=new T.MeshBasicMaterial({color:day});m.userData={day:new T.Color(day),night:new T.Color(night)};GLOW.push(m);return m}
function glowTick(){const n=isNight()?1:0,T=TH();for(const m of GLOW){const u=m.userData;if(u.k==null)u.k=n;u.k+=(n-u.k)*.15;m.color.copy(u.day).lerp(u.night,u.k)}}
// a window: frame, glass (glows at night), sill and shutters, on a wall facing local +z at (x,y), width w height h; z0 is the wall face
function win(g,x,y,z0,w,h,gm,shut,side){const s=side||1;box(g,w+.22,h+.22,.12,x,y,z0+.02*s,0x4a3a2a);const p=new(TH().Mesh)(new(TH().PlaneGeometry)(w,h),gm);p.position.set(x,y,z0+.09*s);if(s<0)p.rotation.y=Math.PI;g.add(p);
 box(g,w+.4,.1,.28,x,y-h/2-.12,z0+.12*s,0x8a8478);box(g,.05,h,.03,x,y,z0+.11*s,0x3a2c20);box(g,w,.05,.03,x,y,z0+.11*s,0x3a2c20);
 if(shut){for(const q of[-1,1])box(g,w*.5,h+.1,.07,x+q*(w*.5+.28),y,z0+.07*s,shut,{ry:q*.0})}}
// bake: merge every static mesh of a group by material into few draw calls (keeps frame cost down); meshes flagged userData.keep stay separate
function bake(g){const T=TH(),by=new Map(),keep=[];g.updateMatrixWorld(true);
 const inv=new T.Matrix4().copy(g.matrixWorld).invert();
 g.traverse(o=>{if(!o.isMesh)return;if(o.userData.keep){keep.push(o);return}const G=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();G.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
  const m=o.material;let e=by.get(m);if(!e)by.set(m,e={p:[],n:[],u:[]});const P=G.attributes.position.array,N=G.attributes.normal?G.attributes.normal.array:null,U=G.attributes.uv?G.attributes.uv.array:null,cnt=P.length/3;
  for(let i=0;i<P.length;i++)e.p.push(P[i]);for(let i=0;i<cnt*3;i++)e.n.push(N?N[i]:0);for(let i=0;i<cnt*2;i++)e.u.push(U?U[i]:0)});
 const out=new T.Group();out.position.copy(g.position);out.rotation.copy(g.rotation);
 for(const[m,e]of by){const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(e.p,3));G.setAttribute('normal',new T.Float32BufferAttribute(e.n,3));G.setAttribute('uv',new T.Float32BufferAttribute(e.u,2));const me=new T.Mesh(G,m);me.matrixAutoUpdate=false;me.updateMatrix();out.add(me)}
 for(const o of keep){const p=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3();o.matrixWorld.clone().premultiply(inv).decompose(p,q,sc);o.position.copy(p);o.quaternion.copy(q);o.scale.copy(sc);out.add(o)}
 return out}
// the ground under a footprint: lowest and highest height inside it, so the plinth reaches down to the low side
function groundOf(x,z,rot,hw,hd){const c=Math.cos(rot),s=Math.sin(rot);let lo=1e9,hi=-1e9,sum=0,n=0;for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1],[0,0],[0,1],[0,-1],[1,0],[-1,0]]){const lx=u*hw,lz=v*hd,h=ENV.hAt?ENV.hAt(x+lx*c+lz*s,z-lx*s+lz*c):0;lo=Math.min(lo,h);hi=Math.max(hi,h);sum+=h;n++}return{lo,hi,y:Math.max(lo+.05,sum/n)}}
// the pseudo lot the interiors system enters (see __ENLOTS in the game): door on the front face, local +z
function lotOf(id,name,biz,P,hw,hd){const sr=Math.sin(P.rot),cr=Math.cos(P.rot),dx=P.x+(hd+.02)*sr,dz=P.z+(hd+.02)*cr;
 return{id:'BT-'+id,eid:'bt-'+id,name,kind:'hall',biz,done:true,x:P.x,z:P.z,y:ENV.hAt?ENV.hAt(P.x,P.z):0,rot:P.rot,rad:Math.hypot(hw,hd),shape:[0,hw+.95,hd+.95],door:{x:dx,z:dz,nx:sr,nz:cr,w:1.5}}}
const say=t=>{try{if(ENV.say)ENV.say(t)}catch(e){}};
const cause=(kind,text,ref)=>{try{if(ENV.cause)ENV.cause({sys:'bldtypes',kind,text,ref})}catch(e){}};
const pickN=(arr,u)=>arr[Math.min(arr.length-1,Math.floor(u*arr.length))];
// a wage by skill: base dr a day plus step dr per level; the level is a seeded trait of the person, and grows with days worked
const skillOf=(who,days)=>clamp((hsh(wseed(),hs(String(who||'')),11,0)*2|0)+Math.floor((days|0)/20),0,3);
// who works here: the first free adult by seeded order (the order is hash(seed, name), so the same town picks the same person)
function pickWorker(tag,taken){const A=safe(()=>ENV.agents(),[]);let best=null,bh=2;for(const a of A){if(!a||a.kid||a.dead||a.btw||taken&&taken(a))continue;if(a.cls&&!/^(common|artisan|worker|merchant)$/.test(a.cls))continue;if(a.job&&/^(builder|quarrier|farmer|baker|smith)$/.test(a.job))continue;
  const h=hsh(wseed(),hs(a.name||''),hs(tag),21);if(h<bh){bh=h;best=a}}return best}
// a surveyed plot before the building opens: four corner stakes, string between them and a small flag
function stakesG(P,hw,hd){const T=TH(),g=new T.Group(),c=Math.cos(P.rot),sn=Math.sin(P.rot),H=(x,z)=>ENV.hAt?ENV.hAt(P.x+x*c+z*sn,P.z-x*sn+z*c):0,K=[[-1,-1],[1,-1],[1,1],[-1,1]];
 g.position.set(P.x,0,P.z);g.rotation.y=P.rot;
 K.forEach(([sx,sz],i)=>{const x=sx*hw,z=sz*hd,h=H(x,z);box(g,.09,1.4,.09,x,h+.7,z,0x6a4a2c);const[nx,nz]=K[(i+1)%4],x2=nx*hw,z2=nz*hd,h2=H(x2,z2),L=Math.hypot(x2-x,z2-z);
  const m=box(g,L,.02,.02,(x+x2)/2,(h+h2)/2+.95,(z+z2)/2,0xd9cdb0);m.rotation.y=Math.atan2(-(z2-z),x2-x)});
 const fx=-hw,fz=hd,fh=H(fx,fz);box(g,.04,.5,.4,fx,fh+1.55,fz-.2,0xb4442c);return g}
// a painted board: text on cream, dark border (canvas, no font files); cached per text
function signTex(text,bg,fg){const key='sign:'+text+bg+fg;if(key in TX)return TX[key];let t=null;try{if(typeof document==='undefined'||!TH())throw 0;const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,256,128);g.strokeStyle=fg;g.lineWidth=7;g.strokeRect(6,6,244,116);g.lineWidth=2;g.strokeRect(16,16,224,96);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';let f=44;do{g.font='bold '+f+'px Georgia,serif';f-=2}while(g.measureText(text).width>212&&f>14);g.fillText(text,128,66);t=new(TH().CanvasTexture)(c)}catch(e){t=null}return TX[key]=t}
function signMat(text,bg,fg){const t=signTex(text,bg,fg);return t?new(TH().MeshLambertMaterial)({map:t}):mat(0xd9cba4)}
const cfg={on:true,kind:'inn',hw:6.4,hd:4.8,minPop:18,buildDr:140,floatDr:30,reserveDays:5,beds:5,guestBeds:4,bedDr:4,bedTax:1,
 wageBase:6,wageStep:2,upkeep:1,haggleChance:.35,haggleBase:.35,haggleSkill:.12,haggleMin:.1,haggleSpan:.1,guestBase:.5,guestExtra:3};
const NA=['The Salt Heron','The Gull and Lantern','The Three Bells','The Sleeping Ferret','The Copper Kettle','The Quiet Oar','The Crooked Gate','The Last Lamp'];
const S={site:null,open:0,name:'',keeper:null,guests:0,stats:{nights:0,takings:0,tax:0,wages:0,held:0,cut:0,rested:0},owed:0,lastDay:-1,slept:-1,line:''};
let GRP=null,STK=null,LOT=null,CLAIM=null;
// ---- the lot: on the way between the plaza and the gate, beside a footpath, clear of lots and water, door to the path ----
function pickSite(){const s=btPick();if(s)btRegSite(s);return s}
function btPick(){const E=ENV,c=safe(()=>E.center(),{x:0,z:-66}),g=safe(()=>E.anchor('gate'),{x:73,z:-6}),at={x:c.x+(g.x-c.x)*.5,z:c.z+(g.z-c.z)*.5};
 return choose({kind:cfg.kind,hw:cfg.hw+1.5,hd:cfg.hd+1,at,rmin:6,rmax:46,tries:520,minLot:5,
  score:(n,x,z,d)=>(n.path?3.4-Math.abs(n.path.d-6)*.2:0)+(n.lot<16?1:0)-d*.035+(n.slope<.5?.8:0)-(n.plaza<36?3.5:0)})}
function nameOf(){return pickN(NA,hsh(wseed(),hs(cfg.kind),0,401))}
// ---- the exterior: stone ground floor, a jettied timber upper floor, a steep teal-tile gable with two dormers, two chimneys, a hanging sign, lantern posts, a lean-to for the horses ----
function build(P){const T=TH(),g=new T.Group(),hw=cfg.hw,hd=cfg.hd,gm=glowMat(0x4d6670,0xffd27a),dk=0x3b2c20,gr=groundOf(P.x,P.z,P.rot,hw+1,hd),UW=hw*2+.3,UD=hd*2+.5,UZ=.25;
 g.position.set(P.x,gr.y,P.z);g.rotation.y=P.rot;const hsk=Math.max(1.6,gr.y-gr.lo+.9);
 box(g,hw*2+.5,hsk+.5,hd*2+.5,0,.5-(hsk+.5)/2,0,'stone');
 box(g,hw*2,3.0,hd*2,0,2.0,0,'plaster');                                                  // ground floor, y .5 to 3.5
 for(const sx of[-1,1])for(const sz of[-1,1])box(g,.62,3.0,.62,sx*hw,2.0,sz*hd,'stone');   // stone quoins
 box(g,hw*2,.9,hd*2+.08,0,.95,0,'stone',{tint:0xd8d4cb});                                  // stone base course
 box(g,hw*2+.3,.34,hd*2+.9,0,3.67,UZ,dk);                                                  // jetty beam and floor
 for(let i=0;i<9;i++)box(g,.2,.34,.7,-hw+.8+i*(hw*2-1.6)/8,3.35,hd+.12,dk,{rx:.0});          // jetty brackets
 box(g,UW,2.8,UD,0,3.84+1.4,UZ,'plaster');                                                 // upper floor, y 3.84 to 6.64
 box(g,UW+.1,.22,UD+.1,0,6.7,UZ,dk);                                                       // wall plate
 const fz=hd+.5+.03;                                                                         // timber frame on the upper front and back
 for(const s of[1,-1])for(let i=0;i<=8;i++){const x=-hw+.15+i*(hw*2-.3)/8;box(g,.2,2.8,.14,x,5.24,s>0?fz:-(hd-.5+.03+.0)-.0+.0,dk)}
 box(g,UW,.2,.14,0,4.9,fz+.01,dk);box(g,UW,.2,.14,0,6.2,fz+.01,dk);
 for(const x of[-4.2,-1.4,1.4,4.2]){box(g,.14,1.6,.14,x,5.55,fz+.02,dk,{rz:.5});box(g,.14,1.6,.14,x+1.0,5.55,fz+.02,dk,{rz:-.5})}
 for(const sx of[-1,1])for(let i=0;i<4;i++)box(g,.14,2.8,.2,sx*(hw+.16),5.24,-hd+i*2.9,dk);
 const rg=new T.Group();rg.position.set(0,0,UZ);gable(rg,UW,UD,3.5,.75,'tilesTeal',0xdfeeea,'timber',6.8);g.add(rg);
 // dormers on the front slope
 for(const x of[-3.2,3.2]){const dg=new T.Group();dg.position.set(x,8.0,2.6);box(dg,1.5,1.8,1.7,0,.3,0,'plaster');const rr=new T.Group();rr.position.set(0,1.1,0);rr.rotation.y=Math.PI/2;gable(rr,1.7,1.5,.8,.2,'tilesTeal',0xdfeeea,'timber',0);dg.add(rr);g.add(dg);win(g,x,8.15,2.6+.86,.9,.9,gm,0x35604f)}
 // chimneys at both gables
 for(const sx of[-1,1]){box(g,1.1,4.6,1.1,sx*(hw-1.2),8.6,-1.2,'stone');box(g,1.4,.24,1.4,sx*(hw-1.2),10.95,-1.2,0x6c665e);cyl(g,.18,.24,.5,sx*(hw-1.2),11.3,-1.2,0x8a4a2c,8)}
 // front: central door under a stone hood, four windows below, five above
 box(g,1.7,2.6,.16,0,1.8,hd+.04,0x5a3c24);box(g,2.2,.34,.4,0,3.2,hd+.12,'stone');for(const q of[-1,1])box(g,.3,2.8,.4,q*1.1,1.9,hd+.12,'stone');
 box(g,.1,2.4,.2,0,1.8,hd+.14,dk);cyl(g,.06,.06,.2,.35,1.5,hd+.2,0x2a2a2e,6,{rx:Math.PI/2});
 {const hg=new T.Group();hg.position.set(0,3.6,hd+.55);gable(hg,2.9,1.5,.9,.1,'tilesTeal',0xdfeeea,'timber',0);hg.rotation.y=0;g.add(hg);for(const q of[-1,1])box(g,.16,1.0,.16,q*1.25,3.0,hd+1.15,dk)}
 for(const x of[-4.6,-2.5,2.5,4.6])win(g,x,2.2,hd,1.15,1.1,gm,0x35604f);
 for(const x of[-4.6,-2.3,0,2.3,4.6])win(g,x,5.3,hd+.5,1.0,1.0,gm,0x7a3a2c);
 for(const x of[-4,0,4])win(g,x,2.2,-hd,1.0,1.0,gm,0x35604f,-1);for(const x of[-4,-1.3,1.3,4])win(g,x,5.3,-hd-.0+.5-.5,.9,.9,gm,0x7a3a2c,-1);
 // steps and benches
 box(g,3.2,.3,1.4,0,.35,hd+.8,'stone');box(g,2.6,.22,.9,0,.24,hd+1.5,'stone');
 for(const q of[-1,1]){box(g,2.2,.12,.6,q*4.6,.95,hd+.8,0x7a5a38);box(g,.12,.6,.5,q*4.6-.9,.62,hd+.8,dk);box(g,.12,.6,.5,q*4.6+.9,.62,hd+.8,dk)}
 for(const[bx,bz]of[[-6.1,hd+.5],[-6.1,hd+1.4],[6.3,hd+.6]])cyl(g,.42,.36,.9,bx,.95,bz,0x6a4a2c,10);
 // lantern posts either side of the door (the glass glows at night)
 for(const q of[-1,1]){box(g,.12,2.6,.12,q*1.9,1.8,hd+1.05,0x2f2a26);const l=new T.Mesh(new T.BoxGeometry(.32,.42,.32),glowMat(0xb08a4a,0xffc766));l.position.set(q*1.9,3.25,hd+1.05);g.add(l);box(g,.46,.1,.46,q*1.9,3.5,hd+1.05,0x2f2a26)}
 // hanging sign on an iron bracket at the right front corner of the upper floor
 {const sx=hw-1.1;box(g,.1,.1,1.7,sx,5.9,hd+1.25,0x2f2a26);box(g,.06,.5,.06,sx-.4,5.65,hd+1.8,0x2f2a26);box(g,.06,.5,.06,sx+.4,5.65,hd+1.8,0x2f2a26);
  const sb=new T.Mesh(new T.BoxGeometry(1.15,.8,.08),[mat(0x5a3c24),mat(0x5a3c24),mat(0x5a3c24),mat(0x5a3c24),signMat(S.name||nameOf(),'#e6d8b4','#3a2a1c'),signMat(S.name||nameOf(),'#e6d8b4','#3a2a1c')]);sb.position.set(sx,5.15,hd+1.8);sb.userData.keep=1;sb.userData.sway=1;g.add(sb)}
 // horse lean-to on the east side: posts, a plank roof, a trough, hay, a cartwheel
 for(const dz of[-3.3,2.1])box(g,.22,2.2,.22,hw+2.7,1.6,dz,dk);for(const dz of[-3.3,2.1])box(g,.22,2.5,.22,hw+.1,1.75,dz,dk);
 box(g,2.9,.14,5.8,hw+1.4,3.0,-.6,'planks',{rz:-.17});box(g,.5,.5,2.6,hw+2.1,.75,-.6,0x6a4a2c);box(g,1.1,.8,1.2,hw+1.3,.9,-2.6,0xcdb15c);cyl(g,.55,.55,.12,hw+1.2,1.05,hd-.9,0x6e5232,12,{rz:Math.PI/2});
 // ember glow of the hearth chimney at night
 const ember=new T.Mesh(new T.SphereGeometry(.16,6,5),glowMat(0x3a2a22,0xff8a3a));ember.position.set(hw-1.2,11.0,-1.2);ember.userData.keep=1;g.add(ember);
 const out=bake(g);out.userData.bt=cfg.kind;return out}
// ---- the inn's economy ----
const till=()=>tillOf('btinn',(S.name||'Inn')+' till');
const popN=()=>safe(()=>ENV.agents().length,0);
function fundOk(){const E=ECv();if(!E||!E.chest)return false;const pr=safe(()=>ENV.payroll(),0)*DRv();return bal(E.chest)>=cfg.reserveDays*pr+cfg.buildDr*DRv()}
function doOpen(){const E=ECv();if(!E||S.open||!S.site||!E.till||!E.till.yard)return false;if(popN()<cfg.minPop||!fundOk())return false;
 const w=pickWorker(cfg.kind);if(!w)return false;if(payDr(E.chest,E.till.yard,cfg.buildDr,'Inn: stone and timber')<=0)return false;
 S.open=1;S.name=S.name||nameOf();S.keeper={name:w.name,days:0};w.btw=cfg.kind;const t=till();if(t)payDr(E.chest,t,cfg.floatDr,'Inn: opening float');
 unshow();show();cause('inn',S.name+' opens, with '+w.name+' behind the bar and '+cfg.beds+' beds upstairs, one kept back for a traveller on foot.','btinn');say(S.name+' opens its doors.');return true}
function keeperAgent(){const A=safe(()=>ENV.agents(),[]);return S.keeper&&A.find(a=>a&&a.name===S.keeper.name&&!a.dead)||null}
const level=()=>S.keeper?skillOf(S.keeper.name,S.keeper.days):0;
const wage=()=>cfg.wageBase+cfg.wageStep*level();
function dawn(){const d=dayN();if(d===S.lastDay)return;S.lastDay=d;
 if(!cfg.on)return;if(!S.open){doOpen();return}
 const E=ECv(),t=till();if(!E||!t)return;
 let k=keeperAgent();if(!k){S.keeper=null;const nk=pickWorker(cfg.kind);if(nk){nk.btw=cfg.kind;S.keeper={name:nk.name,days:0};k=nk}}
 let let_=0,take=0,tax=0,paid=0;
 const shops=Object.keys(E.shops||{}).sort().map(q=>E.shops[q]);
 const arr=clamp(Math.round((E.pil|0)*cfg.guestBase)+Math.floor(hsh(wseed(),d,hs(cfg.kind),51)*(cfg.guestExtra+1)),0,cfg.guestBeds);
 if(k)for(let i=0;i<arr&&shops.length;i++){const pay=shops[Math.floor(hsh(wseed(),d,i,52)*shops.length)];let fee=cfg.bedDr;
  if(hsh(wseed(),i,d,54)<cfg.haggleChance){if(hsh(wseed(),i,d,55)<clamp(cfg.haggleBase+cfg.haggleSkill*level(),.2,.8))S.stats.held++;else{fee=Math.max(1,Math.round(fee*(1-cfg.haggleMin-cfg.haggleSpan*hsh(wseed(),i,d,56))));S.stats.cut++}}
  const got=payDr(pay,t,fee,S.name+': a bed for the night');if(got>0){let_++;take+=got;if(cfg.bedTax>0)tax+=payDr(t,E.chest,Math.min(cfg.bedTax,got),'Bed tax: '+S.name)}}
 S.guests=let_;S.stats.nights+=let_;S.stats.takings=r1(S.stats.takings+take);S.stats.tax=r1(S.stats.tax+tax);
 if(k){S.keeper.days++;const pw=payDr(t,k,wage(),S.name+': wage');paid=pw;S.owed=r1(S.owed+wage()-pw);if(S.owed>0){const q=payDr(t,k,Math.min(S.owed,wage()),S.name+': back wage');S.owed=r1(S.owed-q);paid+=q}S.stats.wages=r1(S.stats.wages+paid)}
 payDr(t,E.chest,cfg.upkeep,S.name+': upkeep');
 S.line=S.name+': '+let_+' of '+cfg.guestBeds+' guest beds let, '+r1(take)+' dr taken, bed tax '+r1(tax)+' dr, wage '+r1(paid)+' dr'+(S.owed>0?', '+r1(S.owed)+' dr owed':'')+'.';
 if(let_)cause('inn',S.line,'btinn')}
// ---- the player at the door: by day the news; at night a bed (4 dr, haggled per day) and sleep until first light ----
function bedPrice(){let p=cfg.bedDr;if(hsh(wseed(),998,dayN(),54)<cfg.haggleChance&&hsh(wseed(),998,dayN(),55)>=clamp(cfg.haggleBase+cfg.haggleSkill*level(),.2,.8))p=Math.max(1,Math.round(p*.85));return p}
const bedsFree=()=>Math.max(0,cfg.beds-S.guests);
function label(){if(!S.open)return 'A plot is staked here for an inn';return isNight()?(S.slept===dayN()?S.name+': your bed is made':'Rent a bed at '+S.name+' ('+bedPrice()+' dr)'):S.name+': news from the road'}
function rest(){if(!S.open)return 'Only stakes and string mark the plot. The Steward will have an inn built when the town grows.';
 if(!isNight())return S.line?S.line:S.name+' has '+bedsFree()+' beds free tonight. Travellers come in with the pilgrims.';
 if(S.slept===dayN())return 'You have a bed here already tonight.';if(!bedsFree())return S.name+' is full tonight.';
 const E=ECv(),t=till(),P=E&&E.player;if(!P||!t)return 'No purse yet.';const pr=bedPrice();if(bal(P)<pr*DRv())return 'A bed is '+pr+' dr. You are short.';
 if(payDr(P,t,pr,S.name+': a bed for the night')<=0)return 'The keeper would not take the coin.';
 if(cfg.bedTax>0){const q=payDr(t,E.chest,cfg.bedTax,'Bed tax: '+S.name);S.stats.tax=r1(S.stats.tax+q)}
 S.slept=dayN();S.stats.rested++;S.stats.takings=r1(S.stats.takings+pr);if(S.guests<cfg.beds)S.guests++;
 const ok=safe(()=>ENV.sleep(),false);cause('inn','You slept at '+S.name+' for '+pr+' dr.','btinn');return ok?'You pay '+pr+' dr for a bed and sleep until first light.':'You pay '+pr+' dr for a bed and doze by the fire.'}
// ---- placing, showing, saving ----
function place(){if(!S.site)S.site=pickSite();if(!S.site)return false;if(!CLAIM&&ENV.claim)CLAIM=ENV.claim(cfg.kind,S.site,cfg.hw,cfg.hd,Math.hypot(cfg.hw,cfg.hd)+1.2,{u:cfg.hw+3.4,v0:-cfg.hd-1.2,v1:cfg.hd+2.6});show();return true}
function show(){if(!ENV.scene||!TH()||!S.site)return;
 if(!GRP){try{GRP=build(S.site);ENV.scene.add(GRP);LOT=lotOf(cfg.kind,S.name||nameOf(),cfg.kind,S.site,cfg.hw,cfg.hd)}catch(e){console.warn('[BT] inn build failed',e);GRP=null;return}}
 if(!STK){try{STK=stakesG(S.site,cfg.hw,cfg.hd);ENV.scene.add(STK)}catch(e){STK=null}}
 GRP.visible=!!S.open;if(STK)STK.visible=!S.open;if(LOT&&S.name)LOT.name=S.name}
function unshow(){for(const o of[GRP,STK])if(o&&o.parent)o.parent.remove(o);GRP=STK=LOT=null}
function frame(t){glowTick();if(GRP&&GRP.visible)for(const c of GRP.children)if(c.userData.sway)c.rotation.z=Math.sin(t*1.3)*.05}
// QA only (screenshots and tests): open without the population and coin test. The game never calls this.
function forceOpen(){if(S.open)return;if(!S.site)place();S.open=1;S.name=S.name||nameOf();const w=pickWorker(cfg.kind);if(w){S.keeper={name:w.name,days:0};w.btw=cfg.kind}till();unshow();show()}
function lots(){return S.open&&LOT?[LOT]:[]}
function save(){return{v:1,site:S.site,open:S.open,name:S.name,keeper:S.keeper,guests:S.guests,stats:S.stats,owed:S.owed,lastDay:S.lastDay,slept:S.slept}}
function load(d){d=d||{};const o=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
 S.site=d.site&&typeof d.site.x==='number'&&typeof d.site.z==='number'?{x:+d.site.x,z:+d.site.z,rot:+d.site.rot||0,score:+d.site.score||0,path:d.site.path==null?null:+d.site.path}:null;S.open=d.open?1:0;S.name=String(d.name||'').slice(0,40);
 S.keeper=d.keeper&&d.keeper.name?{name:String(d.keeper.name),days:d.keeper.days|0}:null;S.guests=clamp(d.guests|0,0,cfg.guestBeds);
 S.stats=Object.assign({nights:0,takings:0,tax:0,wages:0,held:0,cut:0,rested:0},o(d.stats));S.owed=Math.max(0,+d.owed||0);S.lastDay=d.lastDay==null?-1:d.lastDay|0;S.slept=d.slept==null?-1:d.slept|0;
 if(S.keeper){const w=keeperAgent();if(w)w.btw=cfg.kind}unshow();CLAIM=null;if(S.site)btRegSite(S.site);else btUnregSite();place()}
function reset(){btUnregSite();unshow();if(CLAIM&&CLAIM.release)CLAIM.release();CLAIM=null;Object.assign(S,{site:null,open:0,name:'',keeper:null,guests:0,stats:{nights:0,takings:0,tax:0,wages:0,held:0,cut:0,rested:0},owed:0,lastDay:-1,slept:-1,line:''})}
const ledger=()=>S.open?S.line||S.name+' is open.':S.site?'An inn plot is staked, waiting for the town to grow.':'';
return{cfg,ENV,S,forceOpen,pickSite,build,place,show,dawn,doOpen,rest,label,lots,save,load,reset,ledger,wage,level,bedPrice,bedsFree,frame,glowTick,site:()=>S.site,door:()=>LOT&&LOT.door,group:()=>GRP,lot:()=>LOT,kit:{hsh,hs,choose,bake,mat,tex,box}}})();
if(typeof module!=='undefined'&&module.exports)module.exports=BTINN;
else if(typeof window!=='undefined')window.__BTINN=BTINN;
