// ---------- civics.js: eight more kinds of building for a growing town (Forest, Dec 2026: "more building variety", "more") ----------
// Schoolhouse, infirmary, fire watch, tea house, warehouse, washhouse, dye works and lime kiln, from the catalogue in
// oort-design/buildings-and-bazaar.md (CV02, CV01, CV08, HS02, LG01, CV06, GD07, CR09). Exteriors only: no interiors, jobs or bonuses yet.
// A kind is wanted once the town has `pop` people and the Crown Chest can pay for it beside the payroll. At most one plot is staked at a
// time; the building stands the dawn after its plot is staked. Money moves only through ENV.pay (chest to yard), no Math.random,
// no day numbers. Inline after bldtypes (uses BTINN.kit). Only top-level name: CIVICS. Glue: src/adopt/civics.py.
const CIVICS=(function(){
'use strict';
const PI=Math.PI;
const KINDS=[
 {id:'limekiln', name:'Lime Kiln',   pop:14,cost:40, hw:3.2,hd:3.0,line:'Lime for mortar and limewash is burnt here.'},
 {id:'washhouse',name:'Washhouse',   pop:18,cost:50, hw:4.0,hd:3.0,line:'Linen, stone tubs and all the news of the town.'},
 {id:'teahouse', name:'Tea House',   pop:24,cost:60, hw:3.6,hd:3.6,line:'Low tables, red lanterns and quiet talk.'},
 {id:'school',   name:'Schoolhouse', pop:28,cost:90, hw:4.6,hd:3.2,line:'The bell calls the children in of a morning.'},
 {id:'warehouse',name:'Warehouse',   pop:34,cost:110,hw:5.0,hd:3.8,line:'Caravan goods and festival stock wait under lock.'},
 {id:'firewatch',name:'Fire Watch',  pop:40,cost:70, hw:2.6,hd:2.6,line:'A watcher and a bell, high above the roofs.'},
 {id:'dyeworks', name:'Dye Works',   pop:48,cost:90, hw:4.4,hd:3.4,line:'Vats of indigo and madder, and cloth drying in the wind.'},
 {id:'infirmary',name:'Infirmary',   pop:60,cost:150,hw:5.4,hd:3.6,line:'Beds, herbs and clean water for the hurt.'}];
const ENV={};   // glue fills this: THREE, scene, hAt, ok, near, claim, center, agents, payroll, EC, DR, pay, day, hour, say, cause, seed
const S={built:{}};   // id -> {x,z,rot,open,at}
const G={},LOT={};
const hsh=(a,b,c)=>BTINN.kit.hsh((ENV.seed?ENV.seed():0)|0,a|0,b|0,c|0);
const def=id=>KINDS.find(k=>k.id===id);
// ---- geometry ----
let GLASS=null;const glass=()=>GLASS||(GLASS=new ENV.THREE.MeshBasicMaterial({color:0x4d6670}));
function build(k,P){const T=ENV.THREE,{box,mat,tex,bake}=BTINN.kit,g=new T.Group(),hw=k.hw,hd=k.hd,DK=0x3b2c20,WOOD=0x7a5a38;
 let lo=1e9,hi=-1e9;const c=Math.cos(P.rot),s=Math.sin(P.rot);for(const u of[-1,0,1])for(const v of[-1,0,1]){const h=ENV.hAt(P.x+u*hw*c+v*hd*s,P.z-u*hw*s+v*hd*c);lo=Math.min(lo,h);hi=Math.max(hi,h)}
 g.position.set(P.x,hi+.05,P.z);g.rotation.y=P.rot;const sk=hi-lo+.8;
 const tm=(n,tint)=>{const t=tex(n);return t?mat(tint==null?0xffffff:tint,{map:t}):mat({plaster:0xe4dbc4,stone:0x969288,tilesTeal:0x3a7f78,tilesClay:0x9a4a2c,planks:0x78563a,timber:0x6e5032}[n])};
 const B=(w,h,d,x,y,z,col,o)=>box(g,w,h,d,x,y,z,col,o);
 const cyl=(rt,rb,h,x,y,z,col,seg,rx)=>{const m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg||10),typeof col==='string'?tm(col):mat(col));m.position.set(x,y,z);if(rx)m.rotation.x=rx;g.add(m);return m};
 const win=(x,y,z,w,h,ry)=>{const q=new T.Group();q.position.set(x,y,z);q.rotation.y=ry||0;g.add(q);box(q,w+.2,h+.2,.1,0,0,0,DK);
  const p=new T.Mesh(new T.PlaneGeometry(w,h),glass());p.position.z=.07;q.add(p);box(q,.05,h,.04,0,0,.09,DK);box(q,w,.05,.04,0,0,.09,DK);box(q,w+.36,.09,.24,0,-h/2-.14,.1,0x8a8478)};
 const door=(x,z,w,h)=>{B(w,h,.12,x,h/2,z,0x5a3c24);B(w+.3,.22,.3,x,h+.1,z+.05,'stone');for(const q of[-1,1])B(.18,h,.24,x+q*(w/2+.09),h/2,z+.04,'stone')};
 // pitched roof, ridge along x, with plaster or board gable ends
 const gable=(w,d,y,rise,tile,end,z0)=>{const zc=z0||0,a=Math.atan2(rise,d/2),len=Math.hypot(d/2,rise)+.45;
  for(const q of[-1,1]){B(w+.7,.16,len,0,y+rise/2+.04,zc+q*(d/4+.16),tile,{rx:q*a})}
  B(w+.8,.18,.34,0,y+rise+.14,zc,0x45382c);
  for(const sx of[-1,1]){const X=sx*w/2,G2=new T.BufferGeometry();G2.setAttribute('position',new T.Float32BufferAttribute(sx>0?[X,y,zc+d/2,X,y,zc-d/2,X,y+rise,zc]:[X,y,zc-d/2,X,y,zc+d/2,X,y+rise,zc],3));
   G2.setAttribute('uv',new T.Float32BufferAttribute([0,0,d/2.6,0,d/5.2,rise/2.6],2));G2.computeVertexNormals();g.add(new T.Mesh(G2,tm(end)))}};
 // hip roof (pyramid on a square)
 const hip=(w,d,y,rise,tile)=>{const a=w/2,b=d/2,P4=[[-a,y,b],[a,y,b],[a,y,-b],[-a,y,-b]],pos=[],uv=[];for(let i=0;i<4;i++){pos.push(...P4[i],...P4[(i+1)%4],0,y+rise,0);uv.push(0,0,w/2.4,0,w/4.8,Math.hypot(rise,b)/2.4)}
  const G2=new T.BufferGeometry();G2.setAttribute('position',new T.Float32BufferAttribute(pos,3));G2.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G2.computeVertexNormals();g.add(new T.Mesh(G2,tm(tile)))};
 const base=(w,d)=>B(w+.5,sk,d+.5,0,.1-sk/2,0,'stone');
 const barrel=(x,z)=>{cyl(.36,.3,.8,x,.5,z,0x6a4a2c,10);cyl(.38,.38,.06,x,.68,z,0x2f2a26,10)};
 const lantern=(x,y,z,col)=>{B(.05,.3,.05,x,y+.3,z,0x2f2a26);const m=new T.Mesh(new T.BoxGeometry(.26,.34,.26),new T.MeshBasicMaterial({color:col}));m.position.set(x,y,z);g.add(m)};

 if(k.id==='school'){base(hw*2,hd*2);B(hw*2,3.2,hd*2,0,1.7,0,'plaster');B(hw*2+.06,.8,hd*2+.06,0,.5,0,'stone');
  gable(hw*2,hd*2,3.3,2.3,'tilesClay','plaster');door(-hw+1.4,hd+.02,1.3,2.3);for(const x of[-.7,1.3,3.3])win(x,1.9,hd+.02,1.2,1.6);for(const x of[-2.6,0,2.6])win(x,1.9,-hd-.02,1.2,1.6,PI);
  // bell cote on the ridge
  for(const q of[-.55,.55])B(.14,1.4,.14,-hw+1.4+q,6.3,0,DK);B(1.5,.12,1.0,-hw+1.4,7.02,0,DK);hip0(-hw+1.4,7.05);cyl(.18,.34,.42,-hw+1.4,6.5,0,0xc79a4b,10);
  for(const x of[-1,1.4])B(1.6,.12,.45,x,.55,hd+1.2,WOOD);for(const x of[-1.6,-.4,.8,2])B(.12,.5,.4,x,.3,hd+1.2,DK)}
 else if(k.id==='infirmary'){base(hw*2,hd*2+.2);B(hw*2,3.4,hd*2-1.4,0,1.8,-.7,'plaster');B(hw*2+.06,.9,hd*2-1.34,0,.55,-.7,'stone');
  gable(hw*2,hd*2-1.4,3.5,2.2,'tilesTeal','plaster',-.7);
  for(let i=0;i<=5;i++){const x=-hw+.2+i*(hw*2-.4)/5;cyl(.17,.2,2.5,x,1.45,hd-.2,0xd8d2c2,8);B(.55,.2,.55,x,2.76,hd-.2,'stone')}
  B(hw*2+.2,.3,.45,0,3.0,hd-.2,'stone');B(hw*2+.3,.14,1.9,0,3.42,hd-.7,'tilesTeal',{rx:.22});
  door(0,hd-1.38,1.5,2.4);for(const x of[-3.9,-2.1,2.1,3.9])win(x,1.8,hd-1.38,.9,1.3);for(const x of[-3,0,3])win(x,1.9,-hd-.02,.9,1.3,PI);
  B(.9,.9,.08,0,4.55,hd-.55,0xf4efe4);B(.2,.68,.1,0,4.55,hd-.5,0x3f7a4a);B(.68,.2,.1,0,4.55,hd-.5,0x3f7a4a);       // green herb cross
  for(const q of[-1,1]){B(2.2,.35,.7,q*3.2,.3,hd+.75,WOOD);for(let i=0;i<7;i++)B(.24,.3+hsh(i,q,3)*.2,.24,q*3.2-.85+i*.28,.62,hd+.75,i%2?0x5d8a42:0x416b35)}
  for(const x of[-1.1,1.1])lantern(x,2.4,hd-1.15,0xffd27a)}
 else if(k.id==='firewatch'){base(hw*1.6,hd*1.6);B(3.4,3.2,3.4,0,1.7,0,'stone');door(0,1.72,1.1,2.2);win(1.72,2.2,0,.6,.8,PI/2);
  for(const x of[-1.35,1.35])for(const z of[-1.35,1.35])B(.24,6.4,.24,x*.92,6.4,z*.92,DK);
  for(const y of[5.2,7.2])for(const q of[-1,1]){B(2.8,.14,.14,0,y,q*1.25,DK);B(.14,.14,2.8,q*1.25,y,0,DK)}
  for(const q of[-1,1]){B(3.5,.11,.11,0,6.2,q*1.3,DK,{rz:q*.75});B(.11,.11,3.5,q*1.3,6.2,0,DK,{rx:q*.75})}
  B(3.9,.22,3.9,0,9.55,0,'planks');for(const q of[-1,1]){B(3.9,.1,.1,0,10.6,q*1.9,DK);B(.1,.1,3.9,q*1.9,10.6,0,DK);for(let i=-3;i<=3;i++){B(.08,1,.08,i*.6,10.1,q*1.9,DK);B(.08,1,.08,q*1.9,10.1,i*.6,DK)}}
  for(const x of[-1.2,1.2])for(const z of[-1.2,1.2])B(.18,2.4,.18,x,10.8,z,DK);hip(3.8,3.8,12,1.7,'tilesClay');
  cyl(.22,.5,.62,0,11.35,0,0xc79a4b,12);B(1.7,.14,.14,0,11.75,0,DK);B(.07,.9,.07,0,14.1,0,0x2f2a26);B(.7,.4,.05,.36,14.3,0,0xa8403a);barrel(2.1,.6);barrel(2.1,-.4)}
 else if(k.id==='teahouse'){base(hw*2,hd*2);B(hw*2,.3,hd*2,0,.25,0,'planks');B(2.4,.14,.8,0,.12,hd+.6,'planks');
  for(const x of[-1,0,1])for(const z of[-1,0,1])if(x||z)B(.2,2.7,.2,x*(hw-.3),1.75,z*(hd-.3),0x8c3a2e);
  B(hw*2-.4,.22,.22,0,3.1,hd-.3,0x8c3a2e);B(hw*2-.4,.22,.22,0,3.1,-hd+.3,0x8c3a2e);for(const q of[-1,1])B(.22,.22,hd*2-.4,q*(hw-.3),3.1,0,0x8c3a2e);
  hip(hw*2+1.5,hd*2+1.5,3.15,1.7,'tilesTeal');hip(hw,hd,4.75,1.1,'tilesTeal');B(hw*.7,.6,hd*.7,0,4.5,0,0x8c3a2e);cyl(.05,.14,.7,0,6.1,0,0xc79a4b,8);
  B(hw*2-.6,1.9,.14,0,1.35,-hd+.3,'plaster');win(-1.5,1.7,-hd+.4,1.1,.9);win(1.5,1.7,-hd+.4,1.1,.9);
  for(const[x,z]of[[-1.6,.2],[1.6,.2],[0,-1.6]]){cyl(.62,.62,.1,x,.85,z,0x6a4a2c,12);cyl(.1,.1,.45,x,.6,z,DK,6);for(const q of[-1,1])B(.55,.16,.55,x+q*.95,.5,z,0xb4563a);cyl(.1,.13,.18,x,1,z,0xe4dbc4,8)}
  for(const x of[-2.2,-.75,.75,2.2])lantern(x,2.6,hd+.25,0xff6a3a)}
 else if(k.id==='warehouse'){base(hw*2,hd*2);B(hw*2,4.6,hd*2,0,2.4,0,'planks',{tint:0xc9b199});B(hw*2+.1,1.3,hd*2+.1,0,.75,0,'stone');
  for(let i=0;i<=4;i++){const x=-hw+i*hw/2;B(.26,4.6,.16,x,2.4,hd+.03,DK);B(.26,4.6,.16,x,2.4,-hd-.03,DK)}
  gable(hw*2,hd*2,4.7,2.4,'tilesClay','planks');
  B(2.6,2.8,.14,0,1.4,hd+.14,0x4a3424);B(.08,2.8,.16,0,1.4,hd+.16,DK);for(const q of[-1,1]){B(2.4,.1,.06,q*.65,1.4,hd+.24,0x2f2a26,{rz:q*.86})}B(3,.24,.3,0,2.95,hd+.14,DK);
  B(1.3,1.3,.12,0,4.1,hd+.14,0x2a1d14);B(.2,.2,1.7,0,5.25,hd+.7,DK);B(.04,2.2,.04,0,4.1,hd+1.45,0x8a7a5a);B(.6,.5,.6,0,2.9,hd+1.45,WOOD);   // loading hoist
  for(const x of[-3.6,3.6])win(x,3.4,hd+.1,.8,.8);
  for(const[x,y,z,sz]of[[-4,.45,hd+.8,.85],[-3,.4,hd+.7,.75],[-3.6,1.2,hd+.75,.65],[3.9,.4,hd+1,.75]])B(sz,sz,sz,x,y,z,0x9a7446);barrel(2.6,hd+.6);barrel(3.2,hd+.55)}
 else if(k.id==='washhouse'){base(hw*2,hd*2);B(hw*2,.2,hd*2,0,.2,0,'stone',{tint:0xd8d4cb});
  for(const x of[-hw+.2,0,hw-.2])for(const z of[-hd+.2,hd-.2])B(.3,2.6,.3,x,1.6,z,'stone');
  B(hw*2,2.2,.3,0,1.4,-hd+.15,'stone');gable(hw*2,hd*2,2.95,1.5,'tilesClay','planks');
  for(const x of[-2,2]){for(const q of[-1,1]){B(2.6,.7,.22,x,.65,q*.8,'stone');B(.22,.7,1.6,x+q*1.2,.65,0,'stone')}B(2.3,.06,1.5,x,.85,0,0x4f8fb0)}
  for(const x of[hw+1.3,hw+4.1])B(.12,2.3,.12,x,1.15,.6,DK);B(2.8,.03,.03,hw+2.7,2.2,.6,0x8a7a5a);
  for(let i=0;i<4;i++)B(.48,.7+hsh(i,7,1)*.4,.04,hw+1.75+i*.63,1.78,.6,[0xf4efe4,0x9db4c8,0xf1ead8,0xc97a62][i]);barrel(-hw-.6,hd-.5)}
 else if(k.id==='dyeworks'){base(hw*2,hd*2);B(hw*2,3,3.4,0,1.6,-hd+1.7,'plaster');B(hw*2+.06,.8,3.46,0,.5,-hd+1.7,'stone');
  gable(hw*2,3.4,3.1,1.8,'tilesClay','plaster',-hd+1.7);const fz=-hd+3.42;door(-2.6,fz,1.2,2.2);for(const x of[0,2.6])win(x,1.8,fz,1.1,1.0);
  [0x23316e,0xa8403a,0xd19a2e].forEach((col,i)=>{const x=-2.6+i*2.6;cyl(.85,.75,.8,x,.5,hd-1,0x6a4a2c,12);cyl(.88,.88,.08,x,.72,hd-1,0x2f2a26,12);cyl(.76,.76,.04,x,.92,hd-1,col,12)});
  for(const x of[-hw,0,hw])B(.16,4.6,.16,x,2.3,hd+.5,DK);B(hw*2+.3,.12,.12,0,4.55,hd+.5,DK);
  [0x23316e,0xa8403a,0xd19a2e,0x5f7a45,0x7a4a7e,0x2f6a78].forEach((col,i)=>B(1.05,1.9+hsh(i,9,1)*.8,.05,-hw+.85+i*1.42,3.45-hsh(i,9,1)*.4,hd+.5,col))}
 else if(k.id==='limekiln'){base(hw*2,hd*2);cyl(1.5,2.2,4.2,-.5,2.2,-.4,'stone',14);for(const y of[1.3,3.1])cyl(2.0-(y-1.3)*.2,2.05-(y-1.3)*.2,.16,-.5,y,-.4,0x5b5249,14);
  cyl(1.65,1.65,.3,-.5,4.4,-.4,0x6c665e,14);cyl(.55,.75,1.1,-.5,5.05,-.4,'stone',10);
  B(1.3,1.5,.5,-.5,.85,1.55,0x5b5249);B(.8,.9,.1,-.5,.7,1.84,0x241812);const f=new T.Mesh(new T.BoxGeometry(.6,.45,.06),new T.MeshBasicMaterial({color:0xff7a24}));f.position.set(-.5,.5,1.9);g.add(f);
  for(const[x,z,r]of[[2.1,1.3,.95],[2.5,-.4,.7]])cyl(.05,r,r,x,.1+r/2,z,0xf1efe6,12);for(let i=0;i<9;i++)B(.55,.4,.45,-2.6+(i%3)*.15,.3+(i/3|0)*.4,-1+(i%3)*.6,i%2?0x969288:0x87837a);
  B(.9,.5,.6,1.3,.45,2.3,WOOD);cyl(.24,.24,.12,1.3,.24,2.68,DK,10,PI/2)}
 function hip0(x,y){const q=new T.Group();q.position.set(x,y,0);g.add(q);const m=new T.Mesh(new T.ConeGeometry(1,.8,4),tm('tilesClay'));m.rotation.y=PI/4;m.position.y=.45;q.add(m)}
 const out=bake(g);out.userData.civic=k.id;return out}
// ---- site: the best of a seeded stream of spots round the plaza, beside a footpath, clear of everything ----
function pickSite(k){const E=ENV,c=E.center(),r=Math.hypot(k.hw,k.hd)+1.2,salt=KINDS.indexOf(k)+3;let best=null,bs=-1e9;
 for(let i=0;i<700;i++){const a=hsh(salt,i,1)*6.283185,d=30+95*hsh(salt,i,2),x=Math.round((c.x+Math.cos(a)*d)*2)/2,z=Math.round((c.z+Math.sin(a)*d)*2)/2;
  if(!E.ok(x,z,r))continue;const near=(typeof window!=='undefined'&&window.BT_SITES)||[];if(near.some(q=>Math.hypot(x-q.x,z-q.z)<16))continue;
  if(Object.keys(S.built).some(id=>Math.hypot(x-S.built[id].x,z-S.built[id].z)<16))continue;
  const n=E.near(x,z,r);if(n.lot<3||!n.path)continue;const sc=-Math.abs(n.path.d-7)*.3-d*.04-n.slope*2+hsh(salt,i,3)*1.5;
  if(sc>bs){bs=sc;best={x,z,rot:Math.atan2(n.path.x-x,n.path.z-z)}}}
 return best}
// ---- placing, showing ----
function claim(id){const k=def(id),p=S.built[id];ENV.claim('civ-'+id,p,k.hw,k.hd,Math.hypot(k.hw,k.hd)+1.2,{u:k.hw+1.4,v0:-k.hd-1,v1:k.hd+2.2})}
function unshow(id){const o=G[id];if(o&&o.parent)o.parent.remove(o);delete G[id];delete LOT[id]}
function show(id){const k=def(id),p=S.built[id];unshow(id);if(!p)return;
 try{if(p.open)G[id]=build(k,p);else{const T=ENV.THREE,g=new T.Group(),c=Math.cos(p.rot),s=Math.sin(p.rot);
   for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const x=p.x+u*k.hw*c+v*k.hd*s,z=p.z-u*k.hw*s+v*k.hd*c;BTINN.kit.box(g,.12,1.3,.12,x,ENV.hAt(x,z)+.65,z,0x6a4a2c);BTINN.kit.box(g,.3,.2,.04,x,ENV.hAt(x,z)+1.35,z,0xb4442c)}
   G[id]=g}
  ENV.scene.add(G[id])}catch(e){console.warn('[civics] build '+id,e)}}
// stake a plot for kind id (site found), or finish a staked one
function stake(id){const k=def(id),p=pickSite(k);if(!p)return false;S.built[id]={x:p.x,z:p.z,rot:p.rot,open:0,at:ENV.day()|0};claim(id);show(id);return true}
function finish(id){const p=S.built[id];if(!p||p.open)return false;p.open=1;show(id);const k=def(id);
 if(ENV.cause)ENV.cause({sys:'bldtypes',kind:'civic',text:'The '+k.name+' is built. '+k.line,ref:'civ-'+id});if(ENV.say)ENV.say('The '+k.name+' is built.');return true}
function fund(cost){const E=ENV.EC&&ENV.EC();if(!E||!E.chest||!E.till||!E.till.yard||!ENV.pay)return false;const DR=ENV.DR||10,have=E.chest.v!==undefined?E.chest.v:E.chest.coin||0;
 if(have<(5*(ENV.payroll?ENV.payroll():0)+cost)*DR)return false;return ENV.pay(E.chest,E.till.yard,cost*DR,'Crown works: a new building',0)>0}
function dawn(){const d=ENV.day()|0,staked=Object.keys(S.built).filter(id=>!S.built[id].open);
 if(staked.length){for(const id of staked)if(d>S.built[id].at)finish(id);return}
 const pop=ENV.agents().length;
 for(const k of KINDS){if(S.built[k.id]||pop<k.pop)continue;if(!pickSite(k))continue;if(!fund(k.cost))return;stake(k.id);return}}
let lit=-1;
function frame(){if(!GLASS)return;const h=ENV.hour(),n=h<.22||h>.79?1:0;if(n!==lit){lit=n;GLASS.color.setHex(n?0xffd27a:0x4d6670)}}
const save=()=>({v:1,built:JSON.parse(JSON.stringify(S.built))});
function load(d){for(const id of Object.keys(S.built))unshow(id);S.built={};const b=(d&&d.built)||{};
 for(const k of KINDS){const p=b[k.id];if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))continue;S.built[k.id]={x:p.x,z:p.z,rot:+p.rot||0,open:p.open?1:0,at:p.at|0};claim(k.id);show(k.id)}}
const acts=()=>KINDS.map(k=>({kind:k,site:()=>S.built[k.id]&&S.built[k.id].open?S.built[k.id]:null}));
return{KINDS,ENV,S,pickSite,stake,finish,dawn,frame,save,load,acts,build}})();
if(typeof module!=='undefined'&&module.exports)module.exports=CIVICS;
