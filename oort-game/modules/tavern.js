// ---------- tavern.js: the Brass Fish and the taverns that follow it (Forest, 5 Dec 2026; see tavern.ADOPT.md) ----------
// What it is: the town tavern. The first is always "The Brass Fish" (lore: good cakes, a brass fish over the door that is a lie, barrels round the back). More taverns open as the town grows
// (population steps with a seeded jitter, never a day number), each on its own seeded lot with its own seeded name, size, roof and sign. Each has a keeper, a till and a stock list, trades every evening
// with the townsfolk who actually stand at its door (plus regulars), and is enterable through window.__ENLOTS (biz 'tavern', laid out by the interiors system).
// Rules: no Math.random, no day-number triggers, no shadow maps, money only through the econ's pay(). Tills = EC.till['bttavern<i>'] (counted by ecSum). Short till: wages OWED, never repossessed.
// Inline AFTER econ and the Market Ring. Only top-level name: BTTAVERN (module.exports under node). Glue: src/adopt/tavern.py.
const BTTAVERN=(function(){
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
function choose(P){let r=choose1(P,28,1);if(!r)r=choose1(P,22,1.5);if(!r)r=choose1(P,16,2.2);return r}   // taverns stand closer to the other new buildings than they do to each other: 28 m, eased in steps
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
// ======================= the taverns =======================
const cfg={on:true,max:4,steps:[22,64,130,240],jit:.18,stakeAt:.7,buildDr:110,floatDr:24,reserveDays:5,wageBase:3,wageStep:1,upkeep:1,duty:.08,
 open:.46,close:1.0,watch:[.70,.99],lunch:[.5,.58],reach:13,regular:.14,payMul:2,seatsBase:26,keepDr:20,restockRate:.55,restockEvery:1,playerCup:1};
// the menu: price in dr, base stock for a house of size 1, kind drink/food
const MENU=[{id:'ale',name:'Ale',dr:.6,k:'d',n:16,w:5},{id:'cider',name:'Cider',dr:.5,k:'d',n:8,w:2.5},{id:'wine',name:'Terrace wine',dr:1.2,k:'d',n:5,w:1.4},{id:'mead',name:'Honey mead',dr:1.0,k:'d',n:4,w:1.1},
 {id:'stew',name:'Hot stew',dr:1.0,k:'f',n:10,w:4},{id:'bread',name:'Bread and dripping',dr:.4,k:'f',n:12,w:3},{id:'cakes',name:'Brass Fish cakes',dr:.8,k:'f',n:8,w:2},{id:'fish',name:'Fish supper',dr:1.4,k:'f',n:6,w:2.2},{id:'pie',name:'Raised pie',dr:1.2,k:'f',n:5,w:1.5}];
const MEN={};for(const m of MENU)MEN[m.id]=m;
const GOSSIP=['Haddo says the fish over the door is silver in the right light. Haddo says a lot.','The third beam in the taproom does not match the other two. Nobody will say who put it up.','Imra repainted the sign. Or she caught the fish. It depends who has bought you a drink.',
 'They say a silver fish went round the Bazaar fountain once and the takings that morning were the best Oort ever had.','Good cakes today. The cook will not say what the sweetness is.','Sit anywhere. Not there. Well, there, if you must.'];
const NAMES=['The Brass Fish','The Drowned Lantern','The Cracked Bell','The Salt and Sparrow','The Three Ferrets','The Copper Hen','The Winding Stair','The Comet and Kettle','The Green Ledge','The Soft Landing'];
const mk=i=>({i,kind:'tavern'+i,site:null,open:0,name:'',keeper:null,stock:{},stats:{visits:0,takings:0,duty:0,wages:0,sold:0,played:0},owed:0,lastDay:-1,seen:{},line:'',cup:-1,paydayHit:0});
const T=[];      // instance records
const V={};      // non-persistent view state per index: {GRP,STK,LOT,CLAIM,SITE}
const vw=i=>V[i]||(V[i]={GRP:null,STK:null,LOT:null,CLAIM:null,SITE:null});
const popN=()=>safe(()=>ENV.agents().length,0);
const stepOf=i=>Math.round(cfg.steps[Math.min(i,cfg.steps.length-1)]*(1+(hsh(wseed(),hs('tavstep'),i,3)-.5)*2*cfg.jit));
// seeded look per tavern; the Brass Fish is always the big, brass-signed one
function lookOf(i){const sd=wseed(),k=hs('tavlook'),u=n=>hsh(sd,k,i,n);
 return{hw:i===0?6.6:Math.round((5.0+u(1)*2.0)*10)/10,hd:i===0?4.6:Math.round((3.9+u(2)*1.3)*10)/10,teal:i===0?0:(u(3)<.45?1:0),tint:pickN([0xfff3de,0xf1e4c6,0xeadfc9,0xf6ead4],u(4)),chim:u(5)<.5?-1:1,porch:i===0||u(6)<.6,dorm:i===0?2:1+(u(7)<.5?1:0),
  barrels:3+Math.floor(u(8)*4),tables:1+Math.floor(u(9)*3),wing:i===0||u(10)<.7,fish:i===0,sign:pickN(['#e6d8b4','#d9c79a','#cfd8c2','#e3c9a0'],u(11))}}
function nameOf(i){if(i===0)return NAMES[0];const A=NAMES.slice(1),used={};for(const t of T)if(t.i<i&&t.name)used[t.name]=1;let s=Math.floor(hsh(wseed(),hs('tavname'),i,5)*A.length);for(let k=0;k<A.length;k++){const n=A[(s+k)%A.length];if(!used[n])return n}return A[s]}
const TL=t=>t.look||(t.look=lookOf(t.i));
// ---- sites: each tavern a seeded lot beside a footpath. The Brass Fish stands 30 to 62 m from the plaza (it is the town's), later ones further out, away from the others (45 m rule shared with window.BT_SITES) ----
function regSite(t,s){const v=vw(t.i),L=window.BT_SITES||(window.BT_SITES=[]);if(!s)return;if(v.SITE&&L.indexOf(v.SITE)>=0){v.SITE.x=s.x;v.SITE.z=s.z;return}v.SITE={x:s.x,z:s.z};L.push(v.SITE)}
function unregSite(t){const v=vw(t.i),L=window.BT_SITES,j=L&&v.SITE?L.indexOf(v.SITE):-1;if(j>=0)L.splice(j,1);v.SITE=null}
function pickSite(t){const E=ENV,c=safe(()=>E.center(),{x:0,z:-66}),l=TL(t),first=t.i===0;
 const others=T.filter(q=>q!==t&&q.site).map(q=>q.site);
 // the houses this tavern would serve: finished lots further than 50 m from any other tavern. The lot is chosen near their centre, so taverns stand where people live, whatever the terrain made of the plaza.
 const hs_=safe(()=>E.lots(),[]).filter(L=>L&&L.done&&typeof L.x==='number'&&!(L.biz||L.trade||L.job)&&!others.some(o=>Math.hypot(o.x-L.x,o.z-L.z)<50));
 let cx=c.x,cz=c.z;if(hs_.length>=3){cx=hs_.reduce((a,L)=>a+L.x,0)/hs_.length;cz=hs_.reduce((a,L)=>a+L.z,0)/hs_.length;const w=first?0:Math.min(1,hs_.length/12);   // Forest 5 Dec: the Brass Fish stands at the plaza edge on a footpath; later ones go where the houses are
 cx=c.x+(cx-c.x)*w;cz=c.z+(cz-c.z)*w}
 const s=choose({kind:t.kind,hw:l.hw+1.2,hd:l.hd+1.6,at:{x:cx,z:cz},rmin:6,rmax:first?60:80,tries:600,minLot:4,
  score:(n,x,z,d)=>(n.path?3.2-Math.abs(n.path.d-6)*.2:0)+(n.lot<14?1.2:0)+(n.slope<.5?.8:0)-d*.03+(first?(n.path?3:0)-Math.abs(n.plaza-44)*.14:0)+Math.min(first?6:18,hs_.reduce((m,L)=>m+(Math.hypot(L.x-x,L.z-z)<50?1:0),0))*.07-(n.plaza<30?3.5:0)});
 if(s)regSite(t,s);return s}
// ---- the exterior ----
function build(t){const T3=TH(),P=t.site,l=TL(t),hw=l.hw,hd=l.hd,g=new T3.Group(),gm=glowMat(0x4d6670,0xffd27a),dk=0x3b2c20,gr=groundOf(P.x,P.z,P.rot,hw+1,hd),tiles=l.teal?'tilesTeal':'tilesClay',tint=l.teal?0xdfeeea:0xf3dcc9;
 g.position.set(P.x,gr.y,P.z);g.rotation.y=P.rot;const hsk=Math.max(1.6,gr.y-gr.lo+.9);
 box(g,hw*2+.5,hsk+.5,hd*2+.5,0,.5-(hsk+.5)/2,0,'stone');
 box(g,hw*2,3.2,hd*2,0,2.1,0,'plaster',{tint:l.tint});                                       // taproom walls, y .5 to 3.7
 for(const sx of[-1,1])for(const sz of[-1,1])box(g,.6,3.2,.6,sx*hw,2.1,sz*hd,'stone');
 box(g,hw*2,.9,hd*2+.08,0,.95,0,'stone',{tint:0xd8d4cb});
 // half timbers on the front and back
 for(const s of[1,-1])for(let i=0;i<=8;i++){const x=-hw+.2+i*(hw*2-.4)/8;box(g,.18,2.0,.12,x,2.7,s*(hd+.03),dk)}
 box(g,hw*2,.18,.12,0,3.62,hd+.035,dk);box(g,hw*2,.18,.12,0,1.9,hd+.035,dk);
 const rg=new T3.Group();rg.position.set(0,0,0);gable(rg,hw*2+.1,hd*2+.1,3.3,.8,tiles,tint,'plaster',3.7);g.add(rg);
 // dormers
 for(let q=0;q<l.dorm;q++){const x=l.dorm===1?0:(q?1:-1)*hw*.45,dg=new T3.Group();dg.position.set(x,5.0,hd*.5);box(dg,1.4,1.5,1.6,0,.2,0,'plaster',{tint:l.tint});const rr=new T3.Group();rr.position.set(0,.95,0);rr.rotation.y=Math.PI/2;gable(rr,1.6,1.4,.7,.2,tiles,tint,'plaster',0);dg.add(rr);g.add(dg);win(g,x,5.1,hd*.5+.82,.8,.8,gm,0x7a3a2c)}
 // chimney, kitchen wing
 const cx=l.chim*(hw-1.3);box(g,1.2,5.4,1.2,cx,6.0,-hd+1.0,'stone');box(g,1.5,.24,1.5,cx,8.8,-hd+1.0,0x6c665e);cyl(g,.2,.26,.5,cx,9.15,-hd+1.0,0x8a4a2c,8);
 if(l.wing){const ww=hw*1.1,wx=-l.chim*hw*.42,wg=new T3.Group();wg.position.set(wx,0,-hd-1.9);box(wg,ww,2.8,3.8,0,1.9,0,'plaster',{tint:l.tint});box(wg,ww+.3,.22,4.1,0,3.4,0,dk);const w2=new T3.Group();gable(w2,ww+.2,3.9,1.5,.5,tiles,tint,'plaster',3.3);wg.add(w2);g.add(wg);for(const q of[-1,1])win(g,wx+q*ww*.25,2.2,-hd-3.8,.9,.9,gm,0x35604f,-1)}
 // front: big door under a hood, windows either side, warm glass
 box(g,1.9,2.7,.16,0,1.85,hd+.04,0x5a3c24);for(let k=0;k<4;k++)box(g,.05,2.6,.04,-.7+k*.47,1.85,hd+.13,0x4a3020);box(g,2.3,.3,.4,0,3.25,hd+.12,'stone');for(const q of[-1,1])box(g,.3,2.9,.4,q*1.2,1.95,hd+.12,'stone');cyl(g,.06,.06,.22,.5,1.6,hd+.2,0x2a2a2e,6,{rx:Math.PI/2});
 for(const x of[-hw*.7,-hw*.38,hw*.38,hw*.7])win(g,x,2.2,hd,1.05,1.05,gm,0x35604f);
 for(const x of[-hw*.6,0,hw*.6])win(g,x,2.2,-hd,.95,.95,gm,0x35604f,-1);
 box(g,3.4,.3,1.5,0,.35,hd+.85,'stone');box(g,2.8,.22,.9,0,.24,hd+1.55,'stone');
 if(l.porch){for(const q of[-1,1]){box(g,.2,3.0,.2,q*2.2,1.9,hd+1.9,dk)}box(g,5.2,.16,1.9,0,3.45,hd+1.5,'planks',{rx:-.12})}
 // lantern posts either side of the door, glass glows at night
 for(const q of[-1,1]){box(g,.12,2.4,.12,q*3.1,1.7,hd+1.5,0x2f2a26);const lm=new T3.Mesh(new T3.BoxGeometry(.3,.4,.3),glowMat(0xb08a4a,0xffc766));lm.position.set(q*3.1,3.1,hd+1.5);g.add(lm);box(g,.44,.1,.44,q*3.1,3.35,hd+1.5,0x2f2a26)}
 // barrels, crates and a bench by the wall; trestle tables with stools in the yard
 for(let i=0;i<l.barrels;i++){const a=hsh(wseed(),t.i,70+i,1),bx=hw*(.35+.6*a)*(i%2?1:-1),bz=hd+.55+hsh(wseed(),t.i,70+i,2)*.8;cyl(g,.4,.36,.9,bx,.95,bz,i%3===0?0x5a3c24:0x6a4a2c,10);cyl(g,.41,.41,.06,bx,.85,bz,0x2f2a26,10);cyl(g,.38,.38,.06,bx,1.15,bz,0x2f2a26,10)}
 box(g,2.2,.12,.6,-hw*.78,.95,hd+.5,0x7a5a38);box(g,.12,.6,.5,-hw*.78-.9,.62,hd+.5,dk);box(g,.12,.6,.5,-hw*.78+.9,.62,hd+.5,dk);
 for(let q=0;q<l.tables;q++){const tx=hw+2.3+q*.2,tz=-hd*.5+q*2.3;box(g,1.8,.1,.8,tx,1.15,tz,0x7a5a38);for(const ax of[-.7,.7])for(const az of[-.3,.3])box(g,.1,1.1,.1,tx+ax,.6,tz+az,dk);for(const sz of[-.75,.75])box(g,.5,.1,.4,tx,.8,tz+sz,0x6a4a2c)}
 // the sign: a brass fish over the door of the Brass Fish, a painted board elsewhere
 const px=hw+.2,sx=px-1.5,sy=3.3,sz=hd+2.6;box(g,.2,5.0,.2,px,2.5,sz,0x2f2a26);box(g,1.9,.12,.12,px-.9,4.8,sz,0x2f2a26);box(g,.08,.5,.08,sx,4.5,sz,0x2f2a26);box(g,1.2,.1,.1,px-.6,4.35,sz,0x2f2a26,{rz:-.6});   // a sign post by the road: iron arm, the sign hangs under it
 if(l.fish){const fish=new T3.Group(),bm=new T3.MeshLambertMaterial({color:0xc79a4b,emissive:0x2a1c06});const body=new T3.Mesh(new T3.SphereGeometry(.5,12,8),bm);body.scale.set(1.55,.82,.28);fish.add(body);
  const tail=new T3.Mesh(new T3.ConeGeometry(.42,.62,3),bm);tail.rotation.z=-Math.PI/2;tail.scale.set(1,1,.35);tail.position.set(-.95,0,0);fish.add(tail);
  const fin=new T3.Mesh(new T3.ConeGeometry(.24,.42,3),bm);fin.position.set(.05,.42,0);fin.scale.set(1.4,1,.3);fish.add(fin);const eye=new T3.Mesh(new T3.SphereGeometry(.06,6,5),mat(0x1a1410));eye.position.set(.5,.08,.1);fish.add(eye);
  fish.position.set(sx,sy,sz);fish.rotation.y=Math.PI/2;fish.rotation.y=0;fish.userData.keep=1;fish.userData.sway=1;fish.traverse(o=>{if(o.isMesh)o.userData.keep=1});g.add(fish)}
 else{const nm=t.name||nameOf(t.i),sb=new T3.Mesh(new T3.BoxGeometry(1.2,.85,.08),[mat(0x5a3c24),mat(0x5a3c24),mat(0x5a3c24),mat(0x5a3c24),signMat(nm,l.sign,'#3a2a1c'),signMat(nm,l.sign,'#3a2a1c')]);sb.position.set(sx,sy,sz);sb.userData.keep=1;sb.userData.sway=1;g.add(sb)}
 const ember=new T3.Mesh(new T3.SphereGeometry(.16,6,5),glowMat(0x3a2a22,0xff8a3a));ember.position.set(cx,9.45,-hd+1.0);ember.userData.keep=1;g.add(ember);
 const out=bake(g);out.userData.bt=t.kind;return out}
// ---- state helpers ----
const tillOf2=t=>tillOf('bttavern'+t.i,(t.name||'Tavern')+' till');
const wageOf=t=>cfg.wageBase+cfg.wageStep*skillOf(t.keeper?t.keeper.name:'',t.keeper?t.keeper.days:0);
const sizeOf=t=>TL(t).hw/6;
const door=t=>{const L=vw(t.i).LOT;return L&&L.door||null};
function keeperAgent(t){const A=safe(()=>ENV.agents(),[]);return t.keeper&&A.find(a=>a&&a.name===t.keeper.name&&!a.dead)||null}
function fundOk(){const E=ECv();if(!E||!E.chest)return false;const pr=safe(()=>ENV.payroll(),0)*DRv();return bal(E.chest)>=cfg.reserveDays*pr+cfg.buildDr*DRv()}
function fillStock(t,full){const sz=sizeOf(t);for(const m of MENU){const base=Math.round(m.n*sz);if(full||t.stock[m.id]==null)t.stock[m.id]=base}}
// Haddo keeps the Brass Fish (lore: Year 44, SQ-02). He is not in the Name Bank, so the first keeper is named Haddo if nobody holds the name.
function engage(t){const w=pickWorker(t.kind);if(!w)return false;if(t.i===0){const A=safe(()=>ENV.agents(),[]);const h=A.find(a=>a&&a.name==='Haddo');if(h&&!h.btw&&!h.kid)return engage1(t,h);if(!h)w.name='Haddo'}return engage1(t,w)}
function engage1(t,w){w.btw=t.kind;t.keeper={name:w.name,days:0};return true}
function doOpen(t){const E=ECv();if(!E||t.open||!t.site||!E.till||!E.till.yard)return false;if(popN()<stepOf(t.i)||!fundOk())return false;
 if(!engage(t))return false;if(payDr(E.chest,E.till.yard,cfg.buildDr,t.name+': stone, timber and tile')<=0){const a=keeperAgent(t);if(a)a.btw=null;t.keeper=null;return false}
 t.open=1;fillStock(t,true);const tl=tillOf2(t);if(tl)payDr(E.chest,tl,cfg.floatDr,t.name+': opening float');
 unshow(t);show(t);cause('tavern',t.name+' opens, with '+t.keeper.name+' behind the bar'+(t.i===0?' and the brass fish over the door.':'.'),'bttavern');say(t.name+' opens its doors.');return true}
// ---- evening trade: who stood at the door between supper and midnight pays, plus regulars from the stalls ----
const isPayday=d=>d%7===Math.floor(hsh(wseed(),hs('payday'),0,9)*7);
function pickItem(t,kind,u){const L=MENU.filter(m=>m.k===kind&&(t.stock[m.id]|0)>0);if(!L.length)return null;let tot=0;for(const m of L)tot+=m.w*(m.id==='cakes'&&t.i===0?1.8:1);let r=u*tot;for(const m of L){r-=m.w*(m.id==='cakes'&&t.i===0?1.8:1);if(r<=0)return m}return L[L.length-1]}
function sale(t,payer,d,j,tl){let dr=0,items=[];const m=pickItem(t,'d',hsh(wseed(),t.i,d*97+j,31)),f=hsh(wseed(),t.i,d*97+j,32)<.55?pickItem(t,'f',hsh(wseed(),t.i,d*97+j,33)):null;
 for(const q of[m,f]){if(q){dr+=q.dr;items.push(q)}}if(!dr)return 0;
 const got=payDr(payer,tl,dr,t.name+': supper and a drink');if(got<=0)return 0;for(const q of items)t.stock[q.id]=Math.max(0,(t.stock[q.id]|0)-1);t.stats.sold+=items.length;return got}
function settle(t,d){const E=ECv(),tl=tillOf2(t);if(!E||!tl)return;
 const A=safe(()=>ENV.agents(),[]),byName={};for(const a of A)if(a&&a.name)byName[a.name]=a;
 const pd=isPayday(d),pop=popN(),seats=Math.round(cfg.seatsBase*sizeOf(t));
 let obs=Object.keys(t.seen).map(n=>byName[n]).filter(a=>a&&!a.dead&&!a.kid);
 const reg=Math.min(seats,Math.round(pop*cfg.regular*(pd?cfg.payMul:1)*(.7+.6*hsh(wseed(),t.i,d,41))/Math.max(1,T.filter(q=>q.open).length)));
 let take=0,n=0;const shops=Object.keys(E.shops||{}).sort().map(q=>E.shops[q]);
 for(let j=0;j<obs.length&&n<seats;j++){const g=sale(t,obs[j],d,j,tl);if(g>0){take+=g;n++}}
 for(let j=0;j<reg&&n<seats&&shops.length;j++){const g=sale(t,shops[Math.floor(hsh(wseed(),t.i,d*53+j,42)*shops.length)],d,1000+j,tl);if(g>0){take+=g;n++}}
 t.stats.visits+=n;t.stats.takings=r1(t.stats.takings+take);t.seen={};
 const duty=payDr(tl,E.chest,take*cfg.duty,'Ale duty: '+t.name);t.stats.duty=r1(t.stats.duty+duty);
 // stock first (the keeper buys from the stalls before paying himself), then wages and upkeep
 if(shops.length&&d%cfg.restockEvery===0){let spent=0;for(const m of MENU){const want=Math.round(m.n*sizeOf(t)),have=t.stock[m.id]|0;if(have>=want*.8)continue;let need=want-have;const afford=Math.floor(bal(tl)/DRv()/(m.dr*cfg.restockRate));need=Math.min(need,afford);if(need<1)continue;const cost=need*m.dr*cfg.restockRate;
   const sh=shops[Math.floor(hsh(wseed(),t.i,d*7+hs(m.id),43)*shops.length)];if(payDr(tl,sh,cost,t.name+': '+m.name+' from the stalls')>0){t.stock[m.id]=have+need;spent+=cost}}}
 const k=keeperAgent(t);let paid=0;if(k){t.keeper.days++;const w=wageOf(t),pw=payDr(tl,k,w,t.name+': wage');paid=pw;t.owed=Math.min(30,r1(t.owed+w-pw));if(t.owed>0){const q=payDr(tl,k,Math.min(t.owed,w),t.name+': back wage');t.owed=r1(t.owed-q);paid+=q}t.stats.wages=r1(t.stats.wages+paid)}
 payDr(tl,E.chest,cfg.upkeep,t.name+': upkeep');
 t.line=t.name+': '+n+' at the bar'+(pd?' (payday)':'')+', '+r1(take)+' dr taken, duty '+r1(duty)+' dr, wage '+r1(paid)+' dr'+(t.owed>0?', '+r1(t.owed)+' dr owed':'')+'.';
 if(n)cause('tavern',t.line,'bttavern')}
function dawn(){const d=dayN();if(!cfg.on)return;const pop=popN();
 for(const t of T){if(d===t.lastDay)continue;t.lastDay=d;if(t.open){settle(t,d);continue}
  // plots: the Brass Fish is staked at the start; the next only once the town is near its step and the one before it stands
  if(!t.site&&pop>=stepOf(t.i)*cfg.stakeAt&&(t.i===0||T[t.i-1]&&T[t.i-1].open)){t.site=pickSite(t);if(t.site){claimSite(t);show(t)}}
  if(!t.name)t.name=nameOf(t.i);
  if(t.site&&(t.i===0||T[t.i-1]&&T[t.i-1].open))doOpen(t)}
 ensureNext()}
function ensureNext(){if(T.length&&T.length<cfg.max&&T[T.length-1].open)T.push(mk(T.length))}
// who is at the door: sampled while people are out (supper to midnight, and a lunch hour)
let acc=0;
function observe(dt){acc+=dt;if(acc<1.5)return;acc=0;const h=hourF(),ev=h>=cfg.watch[0]&&h<=cfg.watch[1],lu=h>=cfg.lunch[0]&&h<=cfg.lunch[1];if(!ev&&!lu)return;
 const A=safe(()=>ENV.agents(),[]);for(const t of T){if(!t.open)continue;const dr=door(t);if(!dr)continue;for(const a of A){if(!a||a.kid||a.dead||!a.name||a.y<-300)continue;if(Math.hypot(a.x-dr.x,a.z-dr.z)<cfg.reach)t.seen[a.name]=1}}}
// ---- the player at the door ----
const isOpenNow=()=>{const h=hourF();return h>=cfg.open&&h<=cfg.close};
function special(t){const d=dayN(),m=pickItem(t,'d',hsh(wseed(),t.i,d,61))||MEN.ale,f=pickItem(t,'f',hsh(wseed(),t.i,d,62))||MEN.bread;return{m,f,dr:r1(m.dr+f.dr)}}
function label(t){if(!t.open)return 'A plot is staked here for a tavern';if(!isOpenNow())return t.name+': shuttered until midday';const s=special(t);return t.name+': '+s.f.name.toLowerCase()+' and '+s.m.name.toLowerCase()+' ('+s.dr+' dr)'}
function sit(t){if(!t.open)return 'Only stakes and string mark the plot. The Steward will have a tavern built when the town grows.';
 if(!isOpenNow())return 'The shutters are down at '+t.name+'. '+(t.keeper?t.keeper.name+' opens at midday.':'');
 const E=ECv(),tl=tillOf2(t),P=E&&E.player;if(!P||!tl)return 'No purse yet.';const s=special(t);if(bal(P)<s.dr*DRv())return s.f.name+' and '+s.m.name.toLowerCase()+' come to '+s.dr+' dr. You are short.';
 if((t.stock[s.m.id]|0)<1||(t.stock[s.f.id]|0)<1)return t.name+' has run out of the special. '+(t.keeper?t.keeper.name+' shrugs.':'');
 if(payDr(P,tl,s.dr,t.name+': supper and a drink')<=0)return 'The keeper would not take the coin.';
 t.stock[s.m.id]--;t.stock[s.f.id]--;t.stats.played++;t.stats.sold+=2;t.stats.takings=r1(t.stats.takings+s.dr);t.cup=dayN();
 const g=GOSSIP[Math.floor(hsh(wseed(),t.i,dayN()*3+t.stats.played,63)*GOSSIP.length)];cause('tavern','You took '+s.f.name.toLowerCase()+' and '+s.m.name.toLowerCase()+' at '+t.name+' for '+s.dr+' dr.','bttavern');
 return 'You pay '+s.dr+' dr: '+s.f.name.toLowerCase()+' and '+s.m.name.toLowerCase()+'. '+(t.keeper?t.keeper.name+' leans over: ':'')+'"'+g+'"'}
// ---- placing, showing, saving ----
function claimSite(t){const v=vw(t.i),l=TL(t);if(!v.CLAIM&&ENV.claim&&t.site)v.CLAIM=ENV.claim(t.kind,t.site,l.hw,l.hd,Math.hypot(l.hw,l.hd)+1.2,{u:l.hw+3.8,v0:-l.hd-4.2,v1:l.hd+3})}
function show(t){const v=vw(t.i);if(!ENV.scene||!TH()||!t.site)return;
 if(!v.GRP){try{v.GRP=build(t);ENV.scene.add(v.GRP);const l=TL(t);v.LOT=lotOf(t.kind,t.name||nameOf(t.i),'tavern',t.site,l.hw,l.hd)}catch(e){console.warn('[BT] tavern build failed',e);v.GRP=null;return}}
 if(!v.STK){try{const l=TL(t);v.STK=stakesG(t.site,l.hw,l.hd);ENV.scene.add(v.STK)}catch(e){v.STK=null}}
 v.GRP.visible=!!t.open;if(v.STK)v.STK.visible=!t.open;if(v.LOT&&t.name)v.LOT.name=t.name}
function unshow(t){const v=vw(t.i);for(const o of[v.GRP,v.STK])if(o&&o.parent)o.parent.remove(o);v.GRP=v.STK=v.LOT=null}
function frame(tm,dt){glowTick();observe(dt||0);for(const t of T){const v=V[t.i];if(v&&v.GRP&&v.GRP.visible)for(const c of v.GRP.children)if(c.userData.sway)c.rotation.z=Math.sin(tm*1.3+t.i)*.06}}
function place(){if(!T.length)T.push(mk(0));const t=T[0];if(!t.name)t.name=nameOf(0);for(const q of T)if(q.site){claimSite(q);show(q)}return !!t.site}   // sites are chosen at dawn once the town is near each step, so a tavern stands where the houses are
function forceOpen(n){n=n||1;if(!T.length)T.push(mk(0));for(let i=0;i<Math.min(n,cfg.max);i++){if(!T[i])T.push(mk(i));const t=T[i];if(t.open)continue;if(!t.site)t.site=pickSite(t);if(!t.site)continue;t.name=t.name||nameOf(i);claimSite(t);engage(t);t.open=1;fillStock(t,true);tillOf2(t);unshow(t);show(t)}}
const lots=()=>{const o=[];for(const t of T){const v=V[t.i];if(t.open&&v&&v.LOT)o.push(v.LOT)}return o};
function nearest(a,rnd){let best=null,bd=1e9;const k=rnd==null?0:rnd;for(const t of T){const d0=door(t);if(!t.open||!d0)continue;const dd=Math.hypot(a.x-d0.x,a.z-d0.z)*(1+.55*hsh(wseed(),hs(a.name||''),t.i,77+k));if(dd<bd){bd=dd;best=t}}
 if(!best)return null;const d1=door(best);return{x:d1.x+d1.nx*3.2+(hsh(wseed(),hs(a.name||''),best.i,78)-.5)*3.2,z:d1.z+d1.nz*3.2+(hsh(wseed(),hs(a.name||''),best.i,79)-.5)*3.2,t:best}}
function save(){return{v:1,list:T.map(t=>({i:t.i,site:t.site,open:t.open,name:t.name,keeper:t.keeper,stock:t.stock,stats:t.stats,owed:t.owed,lastDay:t.lastDay,cup:t.cup}))}}
function load(d){d=d||{};for(const t of T){unshow(t);unregSite(t);const v=V[t.i];if(v&&v.CLAIM&&v.CLAIM.release)v.CLAIM.release();if(v)v.CLAIM=null}T.length=0;
 const o=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};const L=Array.isArray(d.list)?d.list.slice(0,cfg.max):[];
 for(let i=0;i<L.length;i++){const s=o(L[i]),t=mk(i);t.site=s.site&&typeof s.site.x==='number'&&typeof s.site.z==='number'?{x:+s.site.x,z:+s.site.z,rot:+s.site.rot||0,score:+s.site.score||0,path:s.site.path==null?null:+s.site.path}:null;t.open=s.open?1:0;t.name=String(s.name||'').slice(0,40);
  t.keeper=s.keeper&&s.keeper.name?{name:String(s.keeper.name),days:s.keeper.days|0}:null;t.stock={};for(const m of MENU)if(o(s.stock)[m.id]!=null)t.stock[m.id]=Math.max(0,o(s.stock)[m.id]|0);t.stats=Object.assign({visits:0,takings:0,duty:0,wages:0,sold:0,played:0},o(s.stats));
  t.owed=Math.max(0,+s.owed||0);t.lastDay=s.lastDay==null?-1:s.lastDay|0;t.cup=s.cup==null?-1:s.cup|0;T.push(t);if(t.site)regSite(t,t.site);if(t.keeper){const w=keeperAgent(t);if(w)w.btw=t.kind}}
 if(!T.length)T.push(mk(0));for(const t of T)if(t.site){claimSite(t);show(t)}}
function reset(){for(const t of T){unshow(t);unregSite(t);const v=V[t.i];if(v&&v.CLAIM&&v.CLAIM.release)v.CLAIM.release();if(v)v.CLAIM=null}T.length=0;for(const k in V)delete V[k]}
const ledger=()=>{const o=T.filter(t=>t.open);return o.length?o.map(t=>t.line||t.name+' is open.').join(' '):T[0]&&T[0].site?'A tavern plot is staked, waiting for the town to grow.':''};
const stockList=t=>MENU.map(m=>({id:m.id,name:m.name,dr:m.dr,n:t.stock[m.id]|0}));
return{cfg,ENV,T,MENU,forceOpen,place,dawn,settle,doOpen,sit,label,lots,nearest,save,load,reset,ledger,frame,glowTick,observe,stockList,special,isPayday,stepOf,lookOf,wageOf,build,pickSite,isOpenNow,door,GOSSIP,
 group:i=>(V[i]||{}).GRP||null,lot:i=>(V[i]||{}).LOT||null,mk,kit:{hsh,hs,choose,bake,mat,tex,box}}})();
if(typeof module!=='undefined'&&module.exports)module.exports=BTTAVERN;
else if(typeof window!=='undefined')window.__BTTAVERN=BTTAVERN;
