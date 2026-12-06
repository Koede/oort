// ---------- market.js: a market hall of covered stalls on the open Market prices (issue #52, one of four building types; see market.ADOPT.md) ----------
// What it is: one stall hall on a seeded lot just outside the Market Ring, beside a footpath. It opens when the town is big enough and the Crown Chest can pay for it. Six stalls, each with a seeded line of goods
// taken from the crafting table (CRAFT.ITEM) and priced from the open Market price (CRAFT.price) with a small seeded stall markup. A clerk is taken on (wage by skill, from the hall till). Each dawn townsfolk buy from the stalls
// (seeded per person and day, haggling included); each stall pays the Crown a daily toll and buys its stock from the Crown stores at 55 percent of the price. The player can buy the day's featured goods at the counter.
// The hall is not the Bazaar: the Ring's open-air stalls (bazaar.js) stay as they are. An interior is offered through window.__ENLOTS (biz 'market', laid out as a grocer's room).
// Rules: no Math.random, no day-number triggers (opens on population and coin), no shadow maps, money only through the econ's pay(). Till = EC.till['btmarket'] (counted by ecSum). Short till: wages OWED.
// Inline AFTER econ and crafting. Only top-level name: BTMARKET (module.exports under node). Glue: src/adopt/bldtypes.py.
const BTMARKET=(function(){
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
function choose(P){let r=choose1(P,45,1);if(!r)r=choose1(P,45,1.5);if(!r)r=choose1(P,45,2.2);return r} // 3 Dec: seed 7 found no inn lot; widen the ring and ease the 45 m rule in steps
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
const cfg={on:true,kind:'market',hw:8.4,hd:4.2,arcade:2.4,minPop:24,buildDr:120,floatDr:30,reserveDays:5,stalls:6,toll:1,stores:.55,wageBase:8,wageStep:2,upkeep:2,
 salesMax:3,visitChance:.12,markLo:-.05,markSpan:.2,haggleChance:.4,haggleBase:.35,haggleSkill:.12,haggleMin:.05,haggleSpan:.05,maxPrice:24,cats:['food','cloth','tool','light','brass','glass','timber','brick'],hours:[.29,.74]};
const NA=['The Covered Market','Greenledge Market Hall','The Stall Hall','The Long Arcade','Ring Hall'];
const CATCOL={food:0xd9b25a,cloth:0x3f6f9a,tool:0x8d8f94,light:0xe8c070,brass:0xc79a4b,glass:0x6fb0a8,timber:0x8a6a44,brick:0xb0623e};
const S={site:null,open:0,name:'',clerk:null,stalls:[],stats:{sold:0,takings:0,tolls:0,wages:0,held:0,cut:0},owed:0,lastDay:-1,pick:0,line:''};
let GRP=null,STK=null,LOT=null,CLAIM=null;
// ---- the lot: just outside the Market Ring (the Ring and its stall band are marked solid by the game), beside a footpath, door to the path ----
function pickSite(){const s=btPick();if(s)btRegSite(s);return s}
function btPick(){const E=ENV,c=safe(()=>E.center(),{x:0,z:-66});
 return choose({kind:cfg.kind,hw:cfg.hw+1.4,hd:cfg.hd+cfg.arcade+1,at:c,rmin:30,rmax:58,tries:600,minLot:4,
  score:(n,x,z,d)=>(n.path?3.4-Math.abs(n.path.d-7)*.2:0)+(n.lot<16?.8:0)-Math.abs(d-38)*.07+(n.slope<.5?.8:0)})}
function nameOf(){return pickN(NA,hsh(wseed(),hs(cfg.kind),0,401))}
function stripeMat(a,b){const key='stripe:'+a+':'+b;let m=MC[key];if(m)return m;let t=null;try{const c=document.createElement('canvas');c.width=64;c.height=16;const g=c.getContext('2d');for(let i=0;i<8;i++){g.fillStyle=i%2?b:a;g.fillRect(i*8,0,8,16)}t=new(TH().CanvasTexture)(c);t.wrapS=t.wrapT=TH().RepeatWrapping}catch(e){}
 return MC[key]=t?new(TH().MeshLambertMaterial)({map:t,side:TH().DoubleSide}):new(TH().MeshLambertMaterial)({color:+('0x'+String(a).slice(1)),side:TH().DoubleSide})}
// ---- the exterior: stone base, plaster hall with a timber frame, one long teal-tile gable with a bell turret, a deep front arcade with six awninged counters, a sign, hanging lanterns ----
function build(P){const T=TH(),g=new T.Group(),hw=cfg.hw,hd=cfg.hd,A=cfg.arcade,gm=glowMat(0x4d6670,0xffd27a),dk=0x3b2c20,gr=groundOf(P.x,P.z,P.rot,hw+1,hd+A),stl=S.stalls.length?S.stalls:seedStalls();
 g.position.set(P.x,gr.y,P.z);g.rotation.y=P.rot;const hsk=Math.max(1.6,gr.y-gr.lo+.9),fz=hd+A;
 box(g,hw*2+.6,hsk+.5,hd*2+A+.6,0,.5-(hsk+.5)/2,A/2,'stone');
 box(g,hw*2,3.3,hd*2,0,2.15,0,'plaster');box(g,hw*2,.9,hd*2+.08,0,.95,0,'stone',{tint:0xd8d4cb});
 for(const sx of[-1,1])for(const sz of[-1,1])box(g,.6,3.3,.6,sx*hw,2.15,sz*hd,'stone');
 box(g,hw*2+.3,.3,hd*2+.3,0,3.95,0,dk);
 for(let i=0;i<=8;i++){const x=-hw+1+i*(hw*2-2)/8;box(g,.2,2.4,.14,x,2.6,-hd-.03,dk);box(g,.14,2.4,.2,0,2.6,0,dk)&&0}
 for(const sx of[-1,1])for(let i=0;i<3;i++)box(g,.14,2.4,.2,sx*(hw+.03),2.6,-hd+1.6+i*2.6,dk);
 for(const x of[-6.2,6.2])win(g,x,2.7,-hd,1.2,1.0,gm,0x35604f,-1);
 // the big roof over hall and arcade: ridge along x, centre shifted forward by half the arcade
 const rg=new T.Group();rg.position.set(0,0,A/2);gable(rg,hw*2+.4,hd*2+A,3.1,.9,'tilesTeal',0xdfeeea,'timber',4.1);g.add(rg);
 // bell turret on the ridge
 {const y0=4.1+3.1+.1;box(g,1.5,1.5,1.5,0,y0+.75,A/2,'plaster');for(const q of[-1,1]){box(g,.7,.9,.06,0,y0+.85,A/2+q*.78,0x2f2a26);box(g,.06,.9,.7,q*.78,y0+.85,A/2,0x2f2a26)}hip(g,1.5,1.5,1.0,.35,'tilesTeal',0xdfeeea,y0+1.5);cyl(g,.04,.1,.5,0,y0+3.0,A/2,0xb98a48,6);
  cyl(g,0,.26,.4,0,y0+.9,A/2,0xb98a48,10)}
 // front facade: wall pierced by the central door and six serving openings, posts and beam of the arcade in front
 box(g,2.6,2.6,.2,0,1.8,hd+.02,0x5a3c24);box(g,.1,2.6,.26,0,1.8,hd+.06,dk);box(g,3.2,.34,.4,0,3.25,hd+.1,'stone');for(const q of[-1,1])box(g,.36,2.9,.4,q*1.55,1.95,hd+.1,'stone');
 for(const q of[-1,1])for(const cx of[3.0,5.3,7.4]){const x=q*cx,w=cx===7.4?1.6:1.9;box(g,w,1.1,.12,x,2.2,hd+.04,0x2a2622);box(g,w+.3,.12,.2,x,2.82,hd+.1,dk);box(g,w+.2,.12,.34,x,1.6,hd+.14,0x7a5a38)}
 for(let i=0;i<=6;i++){const x=-hw+.6+i*(hw*2-1.2)/6;box(g,.28,3.3,.28,x,2.15,fz,dk);box(g,.18,1.0,.14,x+.5,3.3,fz,dk,{rz:-.7});box(g,.18,1.0,.14,x-.5,3.3,fz,dk,{rz:.7})}
 box(g,hw*2+.8,.34,.34,0,3.95,fz,dk);
 // awnings and counters for the six stalls, each with seeded cloth and goods of its category
 stl.forEach((st,i)=>{const q=i<3?-1:1,cx=[3.0,5.3,7.4][i%3],x=q*cx,w=cx===7.4?1.9:2.1,c1=[0xb4442c,0x3f6f9a,0xc79a4b,0x3a7f78,0x8a3a5a,0x6a7a3a][st.cloth%6],c2=0xe8dcc0;
  const aw=new T.Mesh(new T.PlaneGeometry(w+.2,A-.2),stripeMat('#'+c1.toString(16).padStart(6,'0'),'#e8dcc0'));aw.rotation.x=-Math.PI/2+.34;aw.position.set(x,3.45,hd+A/2);g.add(aw);
  box(g,w,.95,.8,x,.5+.47,hd+1.6,0x7a5a38);box(g,w+.1,.08,.9,x,.5+.97,hd+1.6,0x9a7a52);box(g,w-.2,.6,.1,x,.5+.35,hd+2.02,0x6a4a2c);
  const col=CATCOL[st.cat]||0xcdb98a;for(let k=0;k<4;k++){const px=x-w/2+.35+k*(w-.6)/3;if(st.cat==='cloth')cyl(g,.15,.15,.7,px,.5+1.2,hd+1.55,[0x3f6f9a,0xb4442c,0xe8e0d0,0x6a7a3a][k],8,{rz:Math.PI/2});
   else if(st.cat==='timber'||st.cat==='brick')box(g,.46,.22+(k%2)*.1,.4,px,.5+1.1,hd+1.55,col);else cyl(g,.17,.15,.2+(k%2)*.12,px,.5+1.1,hd+1.5,col,8);}
  const sign=new T.Mesh(new T.PlaneGeometry(.7,.2),new T.MeshLambertMaterial({color:col,side:T.DoubleSide}));sign.position.set(x,3.05,hd+A-.02);g.add(sign)});
 // the sign over the door
 {const sb=new T.Mesh(new T.BoxGeometry(3.4,.85,.1),[mat(0x5a3c24),mat(0x5a3c24),mat(0x5a3c24),mat(0x5a3c24),signMat('MARKET','#e6d8b4','#3a2a1c'),signMat('MARKET','#e6d8b4','#3a2a1c')]);sb.position.set(0,3.55,fz+.18);g.add(sb);box(g,.06,.5,.06,-1.3,3.95,fz+.18,0x2f2a26);box(g,.06,.5,.06,1.3,3.95,fz+.18,0x2f2a26)}
 for(const x of[-5.5,-1.9,1.9,5.5]){box(g,.04,.5,.04,x,3.7,fz-.4,0x2f2a26);const l=new T.Mesh(new T.BoxGeometry(.3,.4,.3),glowMat(0xb08a4a,0xffc766));l.position.set(x,3.25,fz-.4);g.add(l)}
 // steps, a cobbled apron, crates, sacks, barrels at the corners, a hand scale
 box(g,3.4,.28,1.8,0,.36,fz+.9,'stone');box(g,2.8,.2,1.0,0,.26,fz+1.8,'stone');box(g,hw*2+1.2,.08,3.4,0,.46-.1,fz+2.6,'cobble');
 for(const[bx,bz,sz]of[[-hw-.8,hd+1.4,1],[-hw-.9,hd+2.4,.8],[hw+.9,hd+1.2,1]]){cyl(g,.45*sz,.38*sz,.95*sz,bx,.95,bz,0x6a4a2c,10)}
 for(let i=0;i<3;i++){const s=new T.Mesh(new T.SphereGeometry(.42,8,6),mat([0xcdb98a,0xb9a77a,0xd6c7a0][i]));s.scale.set(1,.7,.85);s.position.set(hw+.8,.75+(i>1?.5:0),-hd+1.2+(i%2)*.6);g.add(s)}
 box(g,1.0,.7,.8,-hw-.7,.85,-hd+1.0,0x8a6a44);box(g,.8,.6,.7,-hw-.7,1.5,-hd+1.0,0x9a7a52);
 const out=bake(g);out.userData.bt=cfg.kind;return out}
// ---- stalls: six, each a seeded category (no two the same while the table allows) with up to four wares and a seeded markup ----
function items(){return safe(()=>ENV.items(),[])}
function seedStalls(){const all=items().filter(it=>it&&it.price>0&&it.price<=cfg.maxPrice),sd=wseed(),k=hs(cfg.kind);const cats=cfg.cats.filter(c=>all.some(it=>it.cat===c)).map((c,i)=>({c,h:hsh(sd,k,i,71)})).sort((a,b)=>a.h-b.h||(a.c<b.c?-1:1)).map(x=>x.c);
 const out=[];for(let i=0;i<cfg.stalls;i++){const cat=cats.length?cats[i%cats.length]:cfg.cats[i%cfg.cats.length];const w=all.filter(it=>it.cat===cat).sort((a,b)=>a.id<b.id?-1:1).slice(0,4).map(it=>it.id);
  out.push({id:i,cat,wares:w,mk:r1(cfg.markLo+cfg.markSpan*hsh(sd,k,i,72)),cloth:Math.floor(hsh(sd,k,i,73)*6),sold:0,take:0})}S.stalls=out;return out}
// ---- the hall's economy ----
const till=()=>tillOf('btmarket',(S.name||'Market hall')+' till');
const popN=()=>safe(()=>ENV.agents().length,0);
function fundOk(){const E=ECv();if(!E||!E.chest)return false;const pr=safe(()=>ENV.payroll(),0)*DRv();return bal(E.chest)>=cfg.reserveDays*pr+cfg.buildDr*DRv()}
function doOpen(){const E=ECv();if(!E||S.open||!S.site||!E.till||!E.till.yard)return false;if(popN()<cfg.minPop||!fundOk())return false;
 const w=pickWorker(cfg.kind);if(!w)return false;if(payDr(E.chest,E.till.yard,cfg.buildDr,'Market hall: stone and timber')<=0)return false;
 S.open=1;S.name=S.name||nameOf();S.clerk={name:w.name,days:0};w.btw=cfg.kind;if(!S.stalls.length)seedStalls();const t=till();if(t)payDr(E.chest,t,cfg.floatDr,'Market hall: opening float');
 unshow();show();cause('market',S.name+' opens with '+S.stalls.length+' stalls, and '+w.name+' keeps the books.','btmarket');say(S.name+' opens its doors.');return true}
function clerkAgent(){const A=safe(()=>ENV.agents(),[]);return S.clerk&&A.find(a=>a&&a.name===S.clerk.name&&!a.dead)||null}
const level=()=>S.clerk?skillOf(S.clerk.name,S.clerk.days):0;
const wage=()=>cfg.wageBase+cfg.wageStep*level();
const price=id=>{const p=safe(()=>ENV.price(id),0);return typeof p==='number'&&p>0?p:0};
const stallPrice=(st,id)=>Math.max(.1,r1(price(id)*(1+st.mk)*10)/10);
function dawn(){const d=dayN();if(d===S.lastDay)return;S.lastDay=d;
 if(!cfg.on)return;if(!S.open){doOpen();return}
 const E=ECv(),t=till();if(!E||!t)return;
 let c=clerkAgent();if(!c){S.clerk=null;const nc=pickWorker(cfg.kind);if(nc){nc.btw=cfg.kind;S.clerk={name:nc.name,days:0};c=nc}}
 let sold=0,take=0,paid=0,tolls=0;const buyers=safe(()=>ENV.agents(),[]).filter(a=>a&&!a.kid&&!a.dead&&(a.coin||0)>0),used=new Set();
 if(c){for(const st of S.stalls){tolls+=payDr(t,E.chest,cfg.toll,S.name+': stall toll');
   const n=1+Math.floor(hsh(wseed(),d,st.id,74)*cfg.salesMax);
   for(let j=0;j<n&&buyers.length&&st.wares.length;j++){if(hsh(wseed(),d,st.id*7+j,75)>=cfg.visitChance*buyers.length)continue;
    const bi=Math.floor(hsh(wseed(),d,st.id*7+j,76)*buyers.length),b=buyers[bi];if(used.has(bi))continue;
    const id=st.wares[Math.floor(hsh(wseed(),bi,d,77)*st.wares.length)];let pr=stallPrice(st,id);if(!(pr>0))continue;
    if(hsh(wseed(),bi,d,78)<cfg.haggleChance){if(hsh(wseed(),bi,d,79)<clamp(cfg.haggleBase+cfg.haggleSkill*level(),.2,.8))S.stats.held++;else{pr=Math.max(.1,r1(pr*(1-cfg.haggleMin-cfg.haggleSpan*hsh(wseed(),bi,d,80))*10)/10);S.stats.cut++}}
    const got=payDr(b,t,pr,S.name+': stall sale');if(got>0){used.add(bi);sold++;take+=got;st.sold++;st.take=r1(st.take+got);payDr(t,E.chest,got*cfg.stores,S.name+': stores')}}}
  S.clerk.days++;const pw=payDr(t,c,wage(),S.name+': wage');paid=pw;S.owed=r1(S.owed+wage()-pw);if(S.owed>0){const q=payDr(t,c,Math.min(S.owed,wage()),S.name+': back wage');S.owed=r1(S.owed-q);paid+=q}S.stats.wages=r1(S.stats.wages+paid)}
 payDr(t,E.chest,cfg.upkeep,S.name+': upkeep');
 S.stats.sold+=sold;S.stats.takings=r1(S.stats.takings+take);S.stats.tolls=r1(S.stats.tolls+tolls);
 S.line=S.name+': '+sold+' sold across '+S.stalls.length+' stalls for '+r1(take)+' dr, tolls '+r1(tolls)+' dr, wage '+r1(paid)+' dr'+(S.owed>0?', '+r1(S.owed)+' dr owed':'')+'.';
 if(sold)cause('market',S.line,'btmarket')}
// ---- the player at the counter: three featured goods a day (seeded), bought one per press at the stall price ----
const openNow=()=>{const h=hourF();return h>=cfg.hours[0]&&h<=cfg.hours[1]};
function featured(){const d=dayN(),out=[];for(let i=0;i<3&&S.stalls.length;i++){const st=S.stalls[Math.floor(hsh(wseed(),d,i,81)*S.stalls.length)];if(!st.wares.length)continue;const id=st.wares[Math.floor(hsh(wseed(),d,i,82)*st.wares.length)];if(!out.some(o=>o.id===id))out.push({id,st})}return out}
function label(){if(!S.open)return 'A plot is staked here for a market hall';if(!openNow())return S.name+' is shut for the night';const f=featured(),o=f[S.pick%Math.max(1,f.length)];return o?'Buy '+String(safe(()=>ENV.itemName(o.id),o.id)).toLowerCase()+' ('+stallPrice(o.st,o.id)+' dr) at '+S.name:S.name+': the stalls are bare'}
function buy(){if(!S.open)return 'Only stakes and string mark the plot. The Steward will have a market hall built when the town is bigger.';if(!openNow())return S.name+' is shut. The stalls are covered for the night.';
 const f=featured();if(!f.length)return 'The stalls are bare today.';const o=f[S.pick%f.length],E=ECv(),t=till(),P=E&&E.player,pr=stallPrice(o.st,o.id),nm=String(safe(()=>ENV.itemName(o.id),o.id)).toLowerCase();S.pick++;
 if(!P||!t)return 'No purse yet.';if(bal(P)<Math.round(pr*DRv()))return 'A '+nm+' costs '+pr+' dr here. You are short. Today also: '+f.map(q=>String(safe(()=>ENV.itemName(q.id),q.id)).toLowerCase()+' '+stallPrice(q.st,q.id)+' dr').join(', ')+'.';
 if(!safe(()=>ENV.addItem(o.id,1),true))return 'You cannot carry any more.';if(payDr(P,t,pr,S.name+': bought at a stall')<=0)return 'The stallholder would not take the coin.';
 o.st.sold++;o.st.take=r1(o.st.take+pr);S.stats.sold++;S.stats.takings=r1(S.stats.takings+pr);return 'You buy a '+nm+' for '+pr+' dr. Today also: '+f.map(q=>String(safe(()=>ENV.itemName(q.id),q.id)).toLowerCase()+' '+stallPrice(q.st,q.id)+' dr').join(', ')+'.'}
// ---- placing, showing, saving ----
function place(){if(!S.site)S.site=pickSite();if(!S.site)return false;if(!CLAIM&&ENV.claim)CLAIM=ENV.claim(cfg.kind,S.site,cfg.hw,cfg.hd,Math.hypot(cfg.hw,cfg.hd)+1.2,{u:cfg.hw+1.6,v0:-cfg.hd-1,v1:cfg.hd+cfg.arcade+3.9});show();return true}
function show(){if(!ENV.scene||!TH()||!S.site)return;
 if(!GRP){try{GRP=build(S.site);ENV.scene.add(GRP);LOT=lotOf(cfg.kind,S.name||nameOf(),cfg.kind,S.site,cfg.hw,cfg.hd)}catch(e){console.warn('[BT] market build failed',e);GRP=null;return}}
 if(!STK){try{STK=stakesG(S.site,cfg.hw,cfg.hd+cfg.arcade/2);ENV.scene.add(STK)}catch(e){STK=null}}
 GRP.visible=!!S.open;if(STK)STK.visible=!S.open;if(LOT&&S.name)LOT.name=S.name}
function unshow(){for(const o of[GRP,STK])if(o&&o.parent)o.parent.remove(o);GRP=STK=LOT=null}
function frame(){glowTick()}
// QA only (screenshots and tests): open without the population and coin test. The game never calls this.
function forceOpen(){if(S.open)return;if(!S.site)place();S.open=1;S.name=S.name||nameOf();const w=pickWorker(cfg.kind);if(w){S.clerk={name:w.name,days:0};w.btw=cfg.kind}if(!S.stalls.length)seedStalls();till();unshow();show()}
function lots(){return S.open&&LOT?[LOT]:[]}
function save(){return{v:1,site:S.site,open:S.open,name:S.name,clerk:S.clerk,stalls:S.stalls,stats:S.stats,owed:S.owed,lastDay:S.lastDay,pick:S.pick}}
function load(d){d=d||{};const o=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
 S.site=d.site&&typeof d.site.x==='number'&&typeof d.site.z==='number'?{x:+d.site.x,z:+d.site.z,rot:+d.site.rot||0,score:+d.site.score||0,path:d.site.path==null?null:+d.site.path}:null;S.open=d.open?1:0;S.name=String(d.name||'').slice(0,40);
 S.clerk=d.clerk&&d.clerk.name?{name:String(d.clerk.name),days:d.clerk.days|0}:null;
 S.stalls=(Array.isArray(d.stalls)?d.stalls:[]).slice(0,cfg.stalls).map((q,i)=>({id:i,cat:String(q&&q.cat||'food'),wares:(Array.isArray(q&&q.wares)?q.wares:[]).map(String).slice(0,4),mk:clamp(+(q&&q.mk)||0,-.2,.4),cloth:(q&&q.cloth|0)%6,sold:(q&&q.sold|0)||0,take:+(q&&q.take)||0}));
 S.stats=Object.assign({sold:0,takings:0,tolls:0,wages:0,held:0,cut:0},o(d.stats));S.owed=Math.max(0,+d.owed||0);S.lastDay=d.lastDay==null?-1:d.lastDay|0;S.pick=d.pick|0;
 if(S.clerk){const w=clerkAgent();if(w)w.btw=cfg.kind}unshow();CLAIM=null;if(S.site)btRegSite(S.site);else btUnregSite();place()}
function reset(){btUnregSite();unshow();if(CLAIM&&CLAIM.release)CLAIM.release();CLAIM=null;Object.assign(S,{site:null,open:0,name:'',clerk:null,stalls:[],stats:{sold:0,takings:0,tolls:0,wages:0,held:0,cut:0},owed:0,lastDay:-1,pick:0,line:''})}
const ledger=()=>S.open?S.line||S.name+' is open.':S.site?'A market hall plot is staked, waiting for the town to grow.':'';
return{cfg,ENV,S,forceOpen,pickSite,build,place,show,dawn,doOpen,buy,label,openNow,featured,seedStalls,stallPrice,lots,save,load,reset,ledger,wage,level,frame,glowTick,site:()=>S.site,door:()=>LOT&&LOT.door,group:()=>GRP,lot:()=>LOT,kit:{hsh,hs,choose,bake,mat,tex,box}}})();
if(typeof module!=='undefined'&&module.exports)module.exports=BTMARKET;
else if(typeof window!=='undefined')window.__BTMARKET=BTMARKET;
