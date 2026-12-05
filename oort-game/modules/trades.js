// ---------- trades.js: artisans, artificers and divinators as small supply chains (design: oort-plan/TRADES.md; see trades.ADOPT.md) ----------
// A trade is data (TRADES.add({...}) in trades.artificers.js, trades.divinators.js, trades.artisans.js); this engine gives each one workshops on seeded lots beside footpaths,
// a worker with a wage by skill, inputs bought from other trades first (then town stores or imports), products sold to households, the Crown, the Tower and the building crews,
// leftovers exposed to market stalls (TRADES.stockOf / takeStock), and a ledger line. Several workshops of one trade open as the town grows. Nothing opens on a day number:
// opening needs population, a supplier trade where one is named, and coin in the Chest. No Math.random (hash of WORLD_SEED), money only through the econ pay(), tills are EC.till entries.
// Inline AFTER econ and crafting. All names live inside this IIFE; the only top-level name is TRADES. Glue: src/adopt/trades.py.
const TRADES=(function(){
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
// ---- trade definitions (data files call TRADES.add) ----
// def: {id, lab, names:[stems], suf:[words], biz (interior room kind), hw, hd, at:'mason'|'gate'|'pool'|'plaza', rmin, rmax, minPop, per (pop for each further workshop), max,
//  buildDr, floatDr, wage, requires:['smithy'] (game flags), after:'glassblower' (another trade must be open), look:{wall,roof,roofTint,trim,props:[..],storeys},
//  makes:[{out, in:[[id,n],..]}], visit (household chance per day), hearth:[ids the Steward buys for crews], crown:[ids the Crown buys], tower:[ids the Tower buys],
//  service:{name, fee, chance} (readings), newItems:[{id,name,price,kg,cat}], role:'text', customers:'text'}
const DEFS=[],BYID={};
function add(d){if(!d||!d.id||BYID[d.id])return false;d=Object.assign({hw:4.6,hd:3.6,at:'mason',rmin:12,rmax:60,minPop:40,per:140,max:3,buildDr:70,floatDr:30,wage:5,biz:'mason',visit:.1,names:['Old'],suf:['Works'],look:{},makes:[]},d);
 d.look=Object.assign({wall:0xe4dbc4,roof:'tilesClay',roofTint:0xe8d8cc,trim:0x3b2c20,props:[],storeys:1},d.look);DEFS.push(d);BYID[d.id]=d;return true}
// ---- state: one record per workshop ----
const SH=[];                       // {t,k,site,open,name,worker,stock,stats,owed,lastDay,line,note}
const G=new Map();                 // shop -> {grp,stk,lot,claim}
const gOf=s=>G.get(s)||(G.set(s,{grp:null,stk:null,lot:null,claim:null}),G.get(s));
const fresh=(t,k)=>({t,k,site:null,open:0,name:'',worker:null,stock:{},stats:{made:0,sold:0,earned:0,wages:0,imported:0,bought:0,held:0,cut:0,served:0},owed:0,lastDay:-1,line:'',note:''});
const cfg={on:true,reserveDays:5,materials:.55,importMul:1.3,stockCap:14,salesCap:6,haggleChance:.4,haggleBase:.35,haggleSkill:.12,haggleMin:.05,haggleSpan:.05,hours:[.29,.71],stakeFrac:.75,sitesPerDawn:1};
const defOf=s=>BYID[s.t];
const thr=(d,k)=>d.minPop+k*d.per;
const popN=()=>safe(()=>ENV.agents().length,0);
const price=id=>{const p=safe(()=>ENV.price(id),0);return typeof p==='number'&&p>0?p:0};
const stockN=s=>Object.keys(s.stock).reduce((n,k)=>n+s.stock[k],0);
const tillOf2=s=>tillOf('trade-'+s.t+'-'+s.k,(s.name||defOf(s).lab)+' till');
const level=s=>s.worker?skillOf(s.worker.name,s.worker.days):0;
const wageOf=s=>defOf(s).wage+2*level(s);
const workerOf=s=>{const A=safe(()=>ENV.agents(),[]);return s.worker&&A.find(a=>a&&a.name===s.worker.name&&!a.dead)||null};
const openOf=t=>SH.filter(s=>s.t===t&&s.open);
// ---- names, sites ----
function nameOf(d,k){const sd=wseed(),i=Math.floor(hsh(sd,hs(d.id),k,401)*d.names.length);return d.names[(i+k*3)%d.names.length]+' '+d.suf[Math.floor(hsh(sd,hs(d.id),k,402)*d.suf.length)]}
function pickSite(s){const d=defOf(s),E=ENV,at=safe(()=>E.anchor(d.at),null)||safe(()=>E.anchor('mason'),{x:-46,z:-30}),P={kind:d.id+s.k,hw:d.hw+2.4,hd:d.hd,at,rmin:d.rmin,rmax:d.rmax,tries:420,minLot:5,
  score:(n,x,z,dd)=>(n.path?3.2-Math.abs(n.path.d-7)*.18:0)+(n.lot<14?1.2:0)-dd*.03+(n.slope<.5?.8:0)-(n.plaza<34?3:0)+(d.waterish?(n.hAround<n.h?.8:0):0)};
 let r=null;for(const[sep,gr]of[[22,1],[16,1],[12,1.5],[10,2]]){r=choose1(P,sep,gr);if(r)break}
 if(!r){const c=safe(()=>E.center(),{x:0,z:-66});r=choose1(Object.assign({},P,{at:c,rmin:18,rmax:70,tries:600}),8,1.7)}
 if(r){const L=window.BT_SITES||(window.BT_SITES=[]);const o={x:r.x,z:r.z};L.push(o);s.reg=o}return r}
function unreg(s){const L=window.BT_SITES,i=L&&s.reg?L.indexOf(s.reg):-1;if(i>=0)L.splice(i,1);s.reg=null}
// ---- props: each draws one dressing slot round the building (local x east/west of the walls, +z front) ----
const PR={
 kiln(g,hw,hd,dk){cyl(g,1.0,1.15,1.7,hw+1.6,.5+.85,-1,0x8a6a54,12);cyl(g,.0,.95,.9,hw+1.6,.5+2.15,-1,0x7a5a46,12);cyl(g,.22,.26,1.2,hw+1.6,.5+3.0,-1,0x5a4a40,8);box(g,.7,.6,.1,hw+1.6,.9,.1,0x241a14);
  for(let i=0;i<5;i++)cyl(g,.26,.2,.4,-hw-.9+i*.55,.5+.2,hd+1.4,0xa4623c,8)},
 vats(g,hw,hd,dk){[[0x3b5fa0,0],[0xa63a2c,1],[0xd2a63a,2]].forEach(([c,i])=>{cyl(g,.62,.62,.8,-hw-1.1,.5+.4,-hd+1+i*1.5,0x6a4a2c,12);cyl(g,.54,.54,.05,-hw-1.1,.5+.82,-hd+1+i*1.5,c,12)});
  for(const z of[-hd+.5,hd-.5])box(g,.12,2.4,.12,hw+1.2,.5+1.2,z,dk);box(g,.1,.1,hd*2-.8,hw+1.2,2.7,0,dk);for(let i=0;i<4;i++)box(g,.04,1.1,.8,hw+1.2,2.1,-hd+1.2+i*1.1,[0x3b5fa0,0xa63a2c,0xe4dbc4,0x3b5fa0][i])},
 loom(g,hw,hd,dk){box(g,.14,1.9,.14,-hw-1.0,.5+.95,hd-1,dk);box(g,.14,1.9,.14,-hw-1.0,.5+.95,hd-2.6,dk);box(g,.14,.14,1.8,-hw-1.0,2.4,hd-1.8,dk);box(g,.05,1.4,1.5,-hw-1.0,1.6,hd-1.8,0xbfa27a);
  for(let i=0;i<4;i++)cyl(g,.16,.16,.9,hw+1.0+(i%2)*.4,.5+.45+Math.floor(i/2)*.3,hd-.6,0xb89a52,7,{rx:Math.PI/2})},
 furnace(g,hw,hd,dk){box(g,1.8,1.8,1.6,hw+1.5,.5+.9,-.6,'stone');box(g,.8,.7,.1,hw+1.5,.5+.8,.25,0x120c08);const m=new(TH().Mesh)(new(TH().PlaneGeometry)(.62,.5),glowMat(0xb9602a,0xffb23a));m.position.set(hw+1.5,.5+.8,.32);m.userData.keep=1;g.add(m);box(g,.8,4.2,.8,hw+1.5,.5+3.0,-.6,'stone');
  for(let i=0;i<4;i++)cyl(g,.18,.14,.4,-hw-1.1+i*.4,.5+1.15,hd+.2,0x4a8fb0,8);box(g,1.9,.12,.7,-hw-1.1+.6,.5+.9,hd+.2,0x7a5a38)},
 bellframe(g,hw,hd,dk){for(const x of[-1.3,1.3])box(g,.2,3.4,.2,hw+2.2+x,.5+1.7,.4,dk);box(g,3.0,.22,.22,hw+2.2,.5+3.4,.4,dk);cyl(g,.15,.7,1.0,hw+2.2,.5+2.5,.4,0xb88a3a,12);box(g,.08,.5,.08,hw+2.2,.5+2.1,.4,0x4a4a4a);
  cyl(g,.9,.9,.1,hw+2.2,.5+.05,-1.8,0x2a2018,12);cyl(g,.3,.3,.8,-hw-1.2,.5+.4,hd-.6,0x8a6a54,8)},
 gears(g,hw,hd,dk){box(g,hw*1.3,2.4,hd*1.3,-hw*.3,.5+2.6+1.2,-.2,'plaster',{tint:0xd9cdb0});const gm=glowMat(0x5a7a6a,0xffd27a);const c=cyl(g,1.2,1.2,.2,hw+.4,.5+3.4,.5,0xb88a3a,16,{rx:Math.PI/2});c.userData.keep=0;
  for(let i=0;i<12;i++){const a=i*.5236;box(g,.3,.4,.2,hw+.4+Math.cos(a)*1.3,.5+3.4+Math.sin(a)*1.3,.5,0xb88a3a,{rz:a})}cyl(g,.14,.14,.4,hw+.4,.5+3.4,.5,0x3a3a3e,8,{rx:Math.PI/2});
  cyl(g,.7,.7,.16,hw+1.2,.5+2.2,.6,0x9a7a3a,12,{rx:Math.PI/2});box(g,.2,3,.2,-hw-1.1,.5+1.5,hd-.5,dk);box(g,2.2,.14,.14,-hw-.3,.5+3.0,hd-.5,dk);box(g,.05,.9,.05,-hw+.7,.5+2.5,hd-.5,0x4a4a4a);
  const p=new(TH().Mesh)(new(TH().PlaneGeometry)(1,.8),gm);p.position.set(-hw*.3,.5+4.0,hd*1.3*.5-.2+.07);p.userData.keep=1;g.add(p)},
 lenses(g,hw,hd,dk){const p=new(TH().Mesh)(new(TH().PlaneGeometry)(3,1.2),glowMat(0x9ab8c0,0xffe2a0));p.position.set(0,3.9,-1.9);p.rotation.x=-.8;p.userData.keep=1;g.add(p);
  cyl(g,.12,.16,1.8,hw+.7,.5+4.2,1,0x8a6a2a,8,{rz:.9});cyl(g,.5,.5,.08,-hw-1.0,.5+1.15,hd-1,0x7a6a5a,12,{rx:Math.PI/2});box(g,.9,.14,.8,-hw-1.0,.5+.95,hd-1,0x7a5a38);box(g,.1,.9,.1,-hw-1.0,.5+.5,hd-1,dk)},
 gem(g,hw,hd,dk){for(let i=0;i<4;i++)box(g,.05,1.1,.05,-2.7+i*.35+.0,.5+1.9,hd+.12,0x2a2a2e);box(g,.5,.5,.5,hw+1.0,.5+.25,hd+.6,0x4a3a2a);box(g,.5,.14,.5,hw+1.0,.5+.57,hd+.6,0xb88a3a);
  cyl(g,.18,.18,.5,-hw+.6,.5+2.1,hd+.4,glowMat(0xe8c27a,0xffd890),6)},
 scrying(g,hw,hd,dk){cyl(g,2.0,2.0,.18,0,.5+.09,hd+2.6,0x8a8478,20);const w=new(TH().Mesh)(new(TH().CylinderGeometry)(1.7,1.7,.1,20),glowMat(0x4a7a9a,0x9ad0ff));w.position.set(0,.5+.2,hd+2.6);w.userData.keep=1;g.add(w);
  for(let i=0;i<4;i++){const a=i*1.5708+.78;box(g,.28,2.3,.28,Math.cos(a)*2.4,.5+1.15,hd+2.6+Math.sin(a)*2.4,0x6a6290)}cyl(g,.25,.55,.7,hw+.9,.5+3.2,hd-.4,0xb88a3a,10);box(g,.06,.5,.06,hw+.9,.5+2.7,hd-.4,0x4a4a4a);
  const o=new(TH().Mesh)(new(TH().SphereGeometry)(.3,8,6),glowMat(0xc8a8f0,0xe8c8ff));o.position.set(0,.5+2.6,hd+2.6);o.userData.keep=1;g.add(o)},
 barrels(g,hw,hd,dk){for(let i=0;i<8;i++){const x=-hw-.9+(i%4)*.85,y=.5+.43+Math.floor(i/4)*.8;cyl(g,.4,.34,.85,x,y,hd+.8,i%3?0x6a4a2c:0x7a5a38,10);box(g,.82,.07,.82,x,y+.15,hd+.8,0x2a2a2e,{ry:0})}
  for(let i=0;i<5;i++)box(g,.14,1.4,.04,hw+1.3+i*.15,.5+.7,.2,0x8a6a44,{rz:.15-.05*i})},
 books(g,hw,hd,dk){const p=new(TH().Mesh)(new(TH().PlaneGeometry)(3.2,1.3),glowMat(0xd8e4e8,0xffe6b0));p.position.set(0,2.2,-hd-.1);p.rotation.y=Math.PI;p.userData.keep=1;g.add(p);box(g,1.2,.9,.8,hw+1.0,.5+.45,hd-.4,0x6a4a2c);box(g,1.0,.1,.7,hw+1.0,.5+1.05,hd-.4,0x7a5a38);
  for(let i=0;i<5;i++)box(g,.7,.12,.5,-hw-.8,.5+.1+i*.12,hd-.4,[0x8a3a2c,0x3a5a8a,0x4a6a3a,0x8a6a2c,0x5a3a6a][i])},
 candles(g,hw,hd,dk){for(const x of[-hw-1.6,-hw-.4])box(g,.1,1.8,.1,x,.5+.9,hd-.8,dk);box(g,1.4,.1,.1,-hw-1.0,2.4,hd-.8,dk);for(let i=0;i<6;i++)cyl(g,.04,.05,.5,-hw-1.5+i*.2,2.1,hd-.8,0xf0e4c0,5);cyl(g,.4,.35,.5,hw+1.0,.5+.25,hd+.5,0x4a3a2c,10)},
 racks(g,hw,hd,dk){for(let i=0;i<3;i++){box(g,.1,1.9,.1,-hw-2.2+i*1.0,.5+.95,hd-.6,dk);box(g,.9,.8,.06,-hw-1.7+i*1.0,.5+1.4,hd-.6,[0x7a4a2c,0x8a6a44,0x6a4a2c][i])}cyl(g,.5,.5,.5,hw+1.0,.5+.25,hd+.5,0x5a4430,10)},
 ropewalk(g,hw,hd,dk){box(g,.14,1.6,.14,-hw-1.5,.5+.8,0,dk);box(g,.14,1.6,.14,hw+4.0,.5+.8,0,dk);box(g,hw*2+5.5,.05,.05,1.2,.5+1.3,0,0xb89a52);for(let i=0;i<3;i++)cyl(g,.4,.4,.2,hw+1.0+i*.5,.5+.1+i*.2,hd+.5,0xb89a52,10)},
 hammer(g,hw,hd,dk){box(g,1.0,.7,.7,-hw-1.0,.5+.35,hd-.7,0x4a4d55);box(g,.7,.3,.3,-hw-1.0,.5+.85,hd-.7,0x6a6e75)}};
// ---- the exterior: a texture-and-roof shell from the def's look, then its prop slots ----
function build(s){const d=defOf(s),T=TH(),g=new T.Group(),hw=d.hw,hd=d.hd,L=d.look,gm=glowMat(0x4d6670,0xffd27a),dk=L.trim,P=s.site,gr=groundOf(P.x,P.z,P.rot,hw+1,hd),st=L.storeys|0||1,wh=2.6+(st-1)*2.4;
 g.position.set(P.x,gr.y,P.z);g.rotation.y=P.rot;const hs_=Math.max(1.6,gr.y-gr.lo+.9);
 box(g,hw*2+.5,hs_+.5,hd*2+.5,0,.5-(hs_+.5)/2,0,'stone');box(g,hw*2,wh,hd*2,0,.5+wh/2,0,'plaster',{tint:L.wall});
 for(const sx of[-1,1])for(const sz of[-1,1])box(g,.34,wh+.1,.34,sx*hw,.5+wh/2,sz*hd,dk);box(g,hw*2+.3,.3,hd*2+.3,0,.5+wh+.05,0,dk);
 if(st>1)box(g,hw*2+.3,.22,hd*2+.3,0,.5+2.7,0,dk);
 gable(g,hw*2,hd*2,2.4+(st>1?.4:0),.7,L.roof,L.roofTint,'planks',.5+wh+.2);
 box(g,2.4,2.3,.16,0,.5+1.15,hd+.04,0x5a3c24);box(g,.08,2.3,.2,0,.5+1.15,hd+.1,dk);box(g,2.8,.26,.3,0,.5+2.4,hd+.08,dk);
 win(g,-hw+1.2,1.95,hd,.9,.9,gm,0x35604f);win(g,hw-1.2,1.95,hd,.9,.9,gm,0x35604f);if(st>1){win(g,-hw+1.2,4.3,hd,.9,.9,gm,0x35604f);win(g,hw-1.2,4.3,hd,.9,.9,gm,0x35604f);win(g,0,4.3,hd,.9,.9,gm,0x35604f)}
 for(const x of[-hw+3,hw-3])win(g,x,1.95,-hd,1.0,.9,gm,0x35604f,-1);
 box(g,2.6,.26,1.2,0,.5-.13,hd+.8,'stone');
 box(g,.8,.9,.8,hw-1.6,.5+wh+1.3,-hd+1.4,'stone');box(g,1.0,.2,1.0,hw-1.6,.5+wh+1.85,-hd+1.4,0x6c665e);                       // chimney
 box(g,.1,2.6,.1,-hw+.3,.5+1.3,hd+.45,dk);box(g,1.0,.1,.1,-hw+.8,2.95,hd+.45,dk);{const sg=new T.Mesh(new T.PlaneGeometry(.95,.5),signMat(d.lab,'#e8dcb8','#3b2c20'));sg.position.set(-hw+.8,2.55,hd+.5);sg.userData.keep=1;g.add(sg)}
 for(const k of d.look.props||[])if(PR[k])PR[k](g,hw,hd,dk);
 const out=bake(g);out.userData.bt='trade-'+d.id;return out}
function lotFor(s){const d=defOf(s);const l=lotOf(d.id+s.k,s.name,d.biz,s.site,d.hw,d.hd);l.eid='bt-'+d.id+s.k;return l}
// ---- showing, claiming ----
function show(s){if(!ENV.scene||!TH()||!s.site)return;const o=gOf(s);
 if(!o.grp){try{o.grp=build(s);ENV.scene.add(o.grp);o.lot=lotFor(s)}catch(e){console.warn('[TR] build failed',s.t,e);o.grp=null;return}}
 if(!o.stk){try{o.stk=stakesG(s.site,defOf(s).hw,defOf(s).hd);ENV.scene.add(o.stk)}catch(e){o.stk=null}}
 o.grp.visible=!!s.open;if(o.stk)o.stk.visible=!s.open;if(o.lot&&s.name)o.lot.name=s.name}
function unshow(s){const o=G.get(s);if(!o)return;for(const m of[o.grp,o.stk])if(m&&m.parent)m.parent.remove(m);o.grp=o.stk=o.lot=null}
function claimIt(s){const d=defOf(s),o=gOf(s);if(!o.claim&&ENV.claim)o.claim=ENV.claim(d.id+s.k,s.site,d.hw,d.hd,Math.hypot(d.hw,d.hd)+1.2,{u:d.hw+3,v0:-d.hd-1.2,v1:d.hd+2.4})}
function place(s){if(!s.site){s.site=pickSite(s);if(!s.site)return false}claimIt(s);show(s);return true}
// ---- opening ----
function fundOk(d){const E=ECv();if(!E||!E.chest)return false;return bal(E.chest)>=cfg.reserveDays*safe(()=>ENV.payroll(),0)*DRv()+d.buildDr*DRv()}
function reqOk(d){for(const r of d.requires||[])if(!safe(()=>ENV.has(r),true))return false;if(d.after&&!openOf(d.after).length)return false;return true}
function doOpen(s){const d=defOf(s),E=ECv();if(!E||s.open||!s.site||!E.till||!E.till.yard)return false;if(popN()<thr(d,s.k)||!reqOk(d)||!fundOk(d))return false;
 const w=pickWorker(d.id+s.k);if(!w)return false;if(payDr(E.chest,E.till.yard,d.buildDr,d.lab+': stone and timber')<=0)return false;
 s.open=1;s.name=s.name||nameOf(d,s.k);s.worker={name:w.name,days:0};w.btw=d.id;const t=tillOf2(s);if(t)payDr(E.chest,t,d.floatDr,d.lab+': opening float');
 show(s);cause('trade',s.name+' opens, and '+w.name+' takes up the '+d.lab.toLowerCase()+"'s work.",'trade-'+d.id);say(s.name+' opens its doors.');return true}
// ---- supply: a supplier trade's stock first (paid at the market price), then town stores for raw goods, then imports at a premium ----
function supplierOf(id,me){if(me&&me.open&&(me.stock[id]|0)>0)return me;for(const s of SH)if(s.open&&(s.stock[id]|0)>0)return s;return null}
function acquire(s,id,n,t,E){let cost=0;for(let i=0;i<n;i++){const p=price(id);if(!(p>0))return -1;const sup=supplierOf(id,s);
  if(sup===s){s.stock[id]--;cost+=0}
  else if(sup){const st=tillOf2(sup);if(payDr(t,st,p,s.name+': '+id)<=0)return -1;sup.stock[id]--;sup.stats.sold++;sup.stats.earned=r1(sup.stats.earned+p);sup.stats.trade=(sup.stats.trade|0)+1;cost+=p;s.stats.bought++}
  else{const it=safe(()=>ENV.item(id),null),raw=it&&(it.cat==='raw'||it.cat==='food'),m=raw?cfg.materials:cfg.importMul,q=p*m;if(payDr(t,E.chest,q,s.name+': '+(raw?'stores':'import'))<=0)return -1;cost+=q;if(!raw)s.stats.imported++}}return cost}
const canAfford=(s,rec)=>{const t=tillOf2(s);if(!t)return false;let c=0;for(const[id,n]of rec.in)c+=price(id)*n*cfg.importMul;return bal(t)>=c*DRv()};
function make(s,rec,E){const t=tillOf2(s);if(!canAfford(s,rec)){s.note='short of coin for '+rec.out;return false}let spent=0;
 // buy each input; if one fails the rest are lost to the town stores (a small waste), the product is not made
 for(const[id,n]of rec.in){const c=acquire(s,id,n,t,E);if(c<0){s.note='waiting on '+safe(()=>ENV.itemName(id),id);return false}spent+=c}
 s.stock[rec.out]=(s.stock[rec.out]|0)+1;s.stats.made++;s.note='';return true}
// ---- the dawn loop for one workshop ----
function dawnShop(s,d0,E){const d=defOf(s),dn=dayN();if(s.lastDay===dn)return;s.lastDay=dn;
 if(!s.open){return}
 const t=tillOf2(s);if(!t)return;
 let w=workerOf(s);if(!w){s.worker=null;const nw=pickWorker(d.id+s.k);if(nw){nw.btw=d.id;s.worker={name:nw.name,days:0};w=nw}}
 let made=0,sold=0,take=0,paid=0;
 // working capital: a short till is topped up once a day from the Chest (a loan, not a gift: it comes back through upkeep-free sales)
 if(bal(t)<d.floatDr*DRv()*.35&&fundOk(d)){payDr(E.chest,t,d.floatDr*.5,s.name+': working float');s.stats.loans=(s.stats.loans|0)+1}
 if(w){s.worker.days++;const recs=d.makes.filter(r=>price(r.out)>0),n=1+(level(s)>=2?1:0)+(hsh(wseed(),dn,hs(d.id)+s.k,31)<.4?1:0);
  for(let i=0;i<n&&recs.length&&stockN(s)<cfg.stockCap;i++){const rec=recs[Math.floor(hsh(wseed(),dn,hs(d.id)+s.k*7+i,32)*recs.length)];if(make(s,rec,E))made++}
  const pw=payDr(t,w,wageOf(s),s.name+': wage');paid=pw;s.owed=r1(s.owed+wageOf(s)-pw);s.stats.wages=r1(s.stats.wages+pw);
  if(s.owed>0){const q=payDr(t,w,Math.min(s.owed,wageOf(s)),s.name+': back wage');s.owed=r1(s.owed-q);s.stats.wages=r1(s.stats.wages+q)}}
 const sell=(src,ids,who,why)=>{const have=ids.filter(k=>(s.stock[k]|0)>0).sort();if(!have.length)return 0;const id=have[Math.floor(hsh(wseed(),dn,hs(d.id)+s.k*5+hs(why),47)*have.length)],g=payDr(src,t,price(id),s.name+': '+why);if(g>0){s.stock[id]--;sold++;take+=g;s.stats.sold++;s.stats[why]=(s.stats[why]|0)+1;s.stats.earned=r1(s.stats.earned+g)}return g};
 if(E.hearth&&d.hearth&&stockN(s)>1)sell(E.hearth,d.hearth,'crews','crew');          // the Steward buys for the building crews from the Hearth Fund
 if(E.chest&&d.crown&&hsh(wseed(),dn,hs(d.id)+s.k,48)<(d.crownChance==null?.3:d.crownChance))sell(E.chest,d.crown,'crown','crown');   // the Crown and the Court buy fine work
 if(E.chest&&d.tower&&hsh(wseed(),dn,hs(d.id)+s.k,49)<.25)sell(E.chest,d.tower,'tower','tower');      // the Tower buys instruments and glass
 let servedN=0;const buyers=safe(()=>ENV.agents(),[]).filter(a=>a&&!a.kid&&!a.dead&&(a.coin||0)>0);
 buyers.forEach((b,i)=>{if(sold>=cfg.salesCap)return;
  if(d.service&&hsh(wseed(),i,dn,hs(d.id)+s.k)<d.service.chance){const fee=d.service.fee,g=payDr(b,t,fee,s.name+': '+d.service.name);if(g>0){sold++;take+=g;s.stats.served++;s.stats.earned=r1(s.stats.earned+g);servedN++}return}
  if(stockN(s)<=1||hsh(wseed(),i,dn,hs(d.id)+s.k*3)>=d.visit)return;
  const ids=Object.keys(s.stock).filter(k=>s.stock[k]>0).sort();if(!ids.length)return;const id=ids[Math.floor(hsh(wseed(),i,dn,42+s.k)*ids.length)];let pr=price(id);if(!(pr>0))return;
  if(hsh(wseed(),i,dn,44)<cfg.haggleChance){const hold=clamp(cfg.haggleBase+cfg.haggleSkill*level(s),.2,.8);if(hsh(wseed(),i,dn,45)<hold)s.stats.held++;else{pr=r1(pr*(1-cfg.haggleMin-cfg.haggleSpan*hsh(wseed(),i,dn,46)));s.stats.cut++}}
  const got=payDr(b,t,Math.max(1,Math.round(pr)),s.name+': sold');if(got>0){s.stock[id]--;sold++;take+=got;s.stats.sold++;s.stats.earned=r1(s.stats.earned+got)}});
 if(servedN&&d.service&&d.service.uses&&w){for(const[id,n]of d.service.uses){const c=acquire(s,id,n,t,E);if(c<0){s.note='waiting on '+safe(()=>ENV.itemName(id),id);break}}}   // candles and coins burn with the readings
 payDr(t,E.chest,1,s.name+': upkeep');
 s.line=s.name+': '+made+' made, '+sold+' sold for '+r1(take)+' dr, wage '+r1(paid)+' dr'+(s.owed>0?', '+r1(s.owed)+' dr owed':'')+(s.note?' ('+s.note+')':'')+'.';
 if(made||sold)cause('trade',s.line,'trade-'+d.id)}
// ---- town-level: which workshops should exist ----
function want(d){const p=popN();if(p<thr(d,0)*cfg.stakeFrac)return 0;let n=1;while(n<d.max&&p>=thr(d,n)*cfg.stakeFrac)n++;return n}
function ensure(){const E=ECv();if(!E)return;let picks=0;
 for(const d of DEFS){const w=want(d);for(let k=0;k<w;k++){let s=SH.find(x=>x.t===d.id&&x.k===k);if(!s){if(d.after&&!openOf(d.after).length&&k===0&&!SH.some(x=>x.t===d.id))continue;s=fresh(d.id,k);SH.push(s)}
   if(!s.site){if(picks>=cfg.sitesPerDawn)continue;picks++;place(s)}}}
 for(const s of SH)if(!s.open&&s.site)doOpen(s)}
function dawn(){if(!cfg.on)return;const E=ECv();if(!E)return;try{ensure()}catch(e){console.warn('[TR] ensure',e)}for(const s of SH){try{dawnShop(s,defOf(s),E)}catch(e){console.warn('[TR] dawn',s.t,e)}}}
// ---- the player at a door ----
const openNow=()=>{const h=hourF();return h>=cfg.hours[0]&&h<=cfg.hours[1]};
const shopAt=(t,k)=>SH.find(s=>s.t===t&&s.k===k)||null;
function offer(s){const ids=Object.keys(s.stock).filter(k=>s.stock[k]>0).sort();return ids.length?ids[0]:null}
function label(s){if(!s||!s.open)return s?'A plot is staked here for a '+defOf(s).lab.toLowerCase():'';const d=defOf(s),id=offer(s);
 if(!openNow())return s.name+' is shut for the night';if(d.service&&!id)return 'Ask '+s.name+' for a '+d.service.name+' ('+d.service.fee+' dr)';
 return id?'Buy a '+String(safe(()=>ENV.itemName(id),id)).toLowerCase()+' ('+Math.max(1,Math.round(price(id)))+' dr) at '+s.name:s.name+': nothing on the bench today'}
function buy(s){if(!s||!s.open)return 'Only stakes and string mark the plot. A '+(s?defOf(s).lab.toLowerCase():'workshop')+' will be built when the town needs one.';
 if(!openNow())return s.name+' is shut. The worker is home for the night.';const d=defOf(s),id=offer(s);
 if(d.service&&!id){const E=ECv(),t=tillOf2(s),P=E&&E.player;if(!P||!t)return 'No purse yet.';if(bal(P)<d.service.fee*DRv())return 'A '+d.service.name+' costs '+d.service.fee+' dr. You are short.';
  if(payDr(P,t,d.service.fee,s.name+': '+d.service.name)<=0)return 'The keeper would not take the coin.';s.stats.served++;s.stats.earned=r1(s.stats.earned+d.service.fee);
  return safe(()=>ENV.reading?ENV.reading(s):null,null)||d.service.text||'The water shivers and a verse rises. '+(s.worker?s.worker.name:'The seer')+' reads it aloud.'}
 if(!id)return s.name+': the bench is bare today.';const pr=price(id),dr=Math.max(1,Math.round(pr)),E=ECv(),t=tillOf2(s),P=E&&E.player;if(!P||!t)return 'No purse yet.';
 if(bal(P)<dr*DRv())return 'A '+safe(()=>ENV.itemName(id),id).toLowerCase()+' costs '+dr+' dr. You are short.';if(!safe(()=>ENV.addItem(id,1),true))return 'You cannot carry any more.';
 if(payDr(P,t,dr,s.name+': bought')<=0)return 'The keeper would not take the coin.';s.stock[id]--;s.stats.sold++;s.stats.earned=r1(s.stats.earned+dr);return 'You buy a '+safe(()=>ENV.itemName(id),id).toLowerCase()+' for '+dr+' dr.'}
// ---- market stalls and other trades read leftover stock through these two ----
function stockOf(id){let n=0;for(const s of SH)if(s.open)n+=s.stock[id]|0;return n}
function takeStock(id,paid){const s=SH.find(x=>x.open&&(x.stock[id]|0)>0);if(!s)return null;s.stock[id]--;if(paid){const t=tillOf2(s);const E=ECv();if(t&&E&&E.chest)payDr(E.chest,t,price(id),s.name+': stall')}return{shop:s.name,trade:s.t,worker:s.worker&&s.worker.name}}
const vendors=()=>SH.filter(s=>s.open&&s.worker).map(s=>({trade:s.t,name:s.name,worker:s.worker.name,items:Object.keys(s.stock).filter(k=>s.stock[k]>0)}));
// ---- life cycle ----
function frame(){glowTick()}
function lots(){const o=[];for(const s of SH){const g=G.get(s);if(s.open&&g&&g.lot)o.push(g.lot)}return o}
function save(){return{v:1,shops:SH.map(s=>({t:s.t,k:s.k,site:s.site,open:s.open,name:s.name,worker:s.worker,stock:Object.fromEntries(Object.entries(s.stock).filter(e=>e[1]>0)),stats:s.stats,owed:s.owed,lastDay:s.lastDay}))}}
function load(d){reset();d=d||{};const o=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
 for(const r of Array.isArray(d.shops)?d.shops:[]){if(!r||!BYID[r.t])continue;const s=fresh(r.t,r.k|0);s.site=r.site&&typeof r.site.x==='number'&&typeof r.site.z==='number'?{x:+r.site.x,z:+r.site.z,rot:+r.site.rot||0,score:+r.site.score||0,path:r.site.path==null?null:+r.site.path}:null;
  s.open=r.open?1:0;s.name=String(r.name||'').slice(0,40);s.worker=r.worker&&r.worker.name?{name:String(r.worker.name),days:r.worker.days|0}:null;for(const k in o(r.stock))if(+r.stock[k]>0)s.stock[k]=r.stock[k]|0;
  s.stats=Object.assign(s.stats,o(r.stats));s.owed=Math.max(0,+r.owed||0);s.lastDay=r.lastDay==null?-1:r.lastDay|0;SH.push(s);
  if(s.site){const L=window.BT_SITES||(window.BT_SITES=[]),q={x:s.site.x,z:s.site.z};L.push(q);s.reg=q}
  if(s.worker){const w=workerOf(s);if(w)w.btw=r.t}}
 for(const s of SH)if(s.site)place(s)}
function reset(){for(const s of SH){unreg(s);unshow(s);const g=G.get(s);if(g&&g.claim&&g.claim.release)g.claim.release()}SH.length=0;G.clear()}
const ledger=()=>SH.filter(s=>s.open).map(s=>s.line||s.name+' is open.');
// QA only: stake and open one workshop of every trade without the population and coin tests
function forceOpen(only){for(const d of DEFS){if(only&&only.indexOf(d.id)<0)continue;let s=SH.find(x=>x.t===d.id&&x.k===0);if(!s){s=fresh(d.id,0);SH.push(s)}if(!s.site)place(s);if(!s.site||s.open)continue;
  s.open=1;s.name=s.name||nameOf(d,0);const w=pickWorker(d.id+'0');if(w){s.worker={name:w.name,days:0};w.btw=d.id}tillOf2(s);unshow(s);show(s)}}
return{cfg,ENV,DEFS,BYID,SH,add,forceOpen,place,show,dawn,ensure,buy,label,openNow,lots,save,load,reset,ledger,frame,glowTick,stockOf,takeStock,vendors,shopAt,level,wageOf,price,thr,want,build,pickSite,
 door:s=>{const g=G.get(s);return g&&g.lot&&g.lot.door},lot:s=>{const g=G.get(s);return g&&g.lot},group:s=>{const g=G.get(s);return g&&g.grp},kit:{hsh,hs,choose,bake,mat,tex,box}}})();
if(typeof module!=='undefined'&&module.exports)module.exports=TRADES;
else if(typeof window!=='undefined')window.__TRADES=TRADES;
