// ---------- town kit: the rest of the building catalogue (oort-design/buildings-and-bazaar.md), one short recipe each ----------
// Inlined after civics.js (src/adopt/civics.py), followed by modules/town/rows*.js. A recipe is a shape, a few props and a use.
// TOWN.add(code, name, popInDesign, shape, width, depth, look, use). Every building must have a use (Forest's rule).
const TOWN=(function(){
'use strict';
const PI=Math.PI,IRON=0x2f2a26,OAK=0x9a7446,DK=0x3b2c20,STONE=0x969288,PALE=0xd8d2c4,SOIL=0x6a4a30,LEAF=0x4d7a3a,WATER=0x3f7d96,GOLD=0xc79a4b,RED=0xa5432f,BLUE=0x37598a,LINEN=0xe8e0cc,STRAW=0xd0b060,ROCK=0x6f6a63,CLAY=0xa8643c;
const USES={};   // id -> use, read by civiclife
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// ---- props: each draws itself at (x,z) on the ground, or at height y ----
const P={
 logs:(K,x,z)=>{for(let i=0;i<6;i++){const r=i<3?0:i<5?1:2,u=r?r===1?i-3+.5:1:i;K.cyl(.17,.17,1.5,x-.34+u*.34,.18+r*.3,z,i%2?OAK:0x7a5a38,8,PI/2)}},
 planks:(K,x,z)=>{for(let i=0;i<5;i++)K.box(1.3,.08,.5,x,.08+i*.1,z+(i%2)*.06,i%2?OAK:0xb08a56)},
 blocks:(K,x,z)=>{for(let i=0;i<7;i++){const r=i<4?0:i<6?1:2,u=r?r===1?i-4+.5:1.5:i;K.box(.34,.3,.42,x-.55+u*.37,.16+r*.31,z,i%2?STONE:PALE)}},
 bricks:(K,x,z)=>{for(let i=0;i<12;i++)K.box(.34,.14,.18,x-.4+(i%3)*.37,.08+(i/3|0)*.15,z,i%2?CLAY:0x8a4a30)},
 crates:(K,x,z)=>{K.box(.6,.6,.6,x-.35,.3,z,OAK);K.box(.5,.5,.5,x+.3,.25,z+.1,0x8a6a40);K.box(.42,.42,.42,x-.25,.82,z,0xb08a56,{ry:.4})},
 casks:(K,x,z)=>{K.barrel(x-.4,z);K.barrel(x+.4,z);K.barrel(x,z,.8)},
 jars:(K,x,z)=>{for(let i=0;i<4;i++){const u=x-.5+i*.33;K.cyl(.1,.17,.42,u,.21,z+(i%2)*.2,i%2?CLAY:0x8a7a5a,9);K.cyl(.06,.09,.1,u,.47,z+(i%2)*.2,DK,8)}},
 sacks:(K,x,z)=>{for(const[u,v]of[[-.35,0],[.15,.15],[.55,-.1]]){K.cyl(.14,.27,.5,x+u,.25,z+v,0xc9b183,8);K.cyl(.05,.1,.14,x+u,.56,z+v,0xc9b183,8)}},
 hay:(K,x,z)=>{K.box(.9,.5,.6,x-.2,.25,z,STRAW);K.box(.7,.4,.5,x-.15,.7,z,0xdcc070,{ry:.3});K.cyl(.3,.35,.5,x+.6,.25,z,STRAW,9)},
 baskets:(K,x,z,c)=>{for(let i=0;i<4;i++){const u=x-.55+i*.38;K.cyl(.18,.13,.22,u,.11,z,0xa8824e,9);for(let j=0;j<4;j++)K.box(.1,.1,.1,u-.06+(j%2)*.12,.27,z-.06+(j>>1)*.12,c||[RED,0xe0a030,0x8ab040,0x8a3a7a][i])}},
 chimney:(K,x,z,y)=>{K.box(.55,1.5,.55,x,y+.55,z,'stone');K.box(.7,.14,.7,x,y+1.36,z,DK)},
 kiln:(K,x,z)=>{K.cyl(.55,.85,1.4,x,.7,z,CLAY,12);K.cyl(.2,.55,.6,x,1.7,z,CLAY,12);K.cyl(.18,.18,.6,x,2.25,z,DK,8);K.box(.5,.55,.14,x,.32,z+.82,0x241812);K.glow(.32,.24,.08,x,.24,z+.86,0xff8a2a)},
 wheel:(K,x,z)=>{const T=K.THREE;for(const r of[1.15,.8]){const m=new T.Mesh(new T.TorusGeometry(r,.09,6,18),K.mat(OAK));m.position.set(x,1.05,z);m.rotation.y=PI/2;K.g.add(m)}for(let i=0;i<8;i++)K.box(.3,.1,2.4,x,1.05,z,DK,{rx:i*PI/8})},
 crane:(K,x,z)=>{K.box(.24,3,.24,x,1.5,z,DK);K.box(2,.16,.16,x+.7,2.9,z,OAK);K.box(.1,1.2,.1,x+.5,2.5,z,DK,{rz:-.8});K.box(.03,1.3,.03,x+1.6,2.2,z,IRON);K.box(.5,.45,.5,x+1.6,1.4,z,OAK)},
 awning:(K,x,z,c)=>{const w=Math.min(K.hw*1.7,4.4);for(const q of[-1,1])K.box(.1,2.1,.1,x+q*(w/2-.1),1.05,z+.9,DK);for(let i=0;i<7;i++)K.box(w/7,.06,1.15,x-w/2+w/14+i*w/7,2.22,z+.48,i%2?LINEN:(c||RED),{rx:.2})},
 stall:(K,x,z,c)=>{K.box(1.5,.1,.7,x,.85,z,OAK);K.box(1.5,.75,.08,x,.42,z+.3,DK);for(const q of[-1,1])K.box(.08,1.9,.08,x+q*.72,.95,z-.3,DK);for(let i=0;i<5;i++)K.box(.32,.06,1,x-.64+i*.32,1.95,z,i%2?LINEN:(c||BLUE),{rx:.2});for(let i=0;i<5;i++)K.box(.2,.16,.2,x-.56+i*.28,.98,z+.05,[RED,GOLD,0x8ab040,BLUE,CLAY][i])},
 sign:(K,x,z,c)=>{K.box(.1,2.3,.1,x,1.15,z,DK);K.box(.7,.08,.08,x+.32,2.2,z,DK);K.box(.6,.5,.07,x+.38,1.88,z,c||GOLD);K.box(.34,.26,.09,x+.38,1.88,z,DK)},
 flag:(K,x,z,c,y)=>{y=y||0;K.box(.08,2.4,.08,x,y+1.2,z,DK);K.box(.9,.55,.04,x+.48,y+2.05,z,c||RED)},
 bell:(K,x,z,y)=>{y=y||0;for(const q of[-1,1])K.box(.14,2.2,.14,x+q*.6,y+1.1,z,DK);K.box(1.5,.14,.2,x,y+2.2,z,DK);K.cyl(.2,.42,.55,x,y+1.75,z,GOLD,12)},
 statue:(K,x,z)=>{K.box(.9,.7,.9,x,.35,z,PALE);K.cyl(.2,.34,.9,x,1.15,z,STONE,8);K.box(.34,.34,.34,x,1.78,z,STONE);K.box(.14,.9,.14,x+.3,1.45,z,STONE,{rz:-.5})},
 mast:(K,x,z)=>{K.box(.12,3.4,.12,x,1.7,z,DK);K.lantern(x,3.3,z,0xffc860);K.box(.5,.05,.05,x,3.2,z,DK)},
 lamps:(K,x,z,c)=>{for(let i=-2;i<=2;i++){K.box(.05,.5,.05,x+i*.4,.25,z,DK);K.glow(.14,.18,.14,x+i*.4,.58,z,c||0xffc860)}},
 bench:(K,x,z)=>{K.box(1.4,.09,.42,x,.46,z,OAK);K.box(1.4,.45,.08,x,.75,z-.2,OAK);for(const q of[-1,1])K.box(.1,.46,.38,x+q*.6,.23,z,DK)},
 beds:(K,x,z,c)=>{for(let i=0;i<3;i++){const u=z-.5+i*.5;K.box(1.7,.18,.34,x,.09,u,SOIL);for(let j=0;j<6;j++)K.box(.14,.22+(j%2)*.1,.14,x-.7+j*.28,.3,u,c||LEAF)}},
 tree:(K,x,z,c)=>{K.cyl(.1,.14,1,x,.5,z,DK,7);K.cyl(.02,.7,1.1,x,1.5,z,c||LEAF,8);K.cyl(.02,.5,.9,x,2.1,z,c||LEAF,8)},
 fruit:(K,x,z)=>{K.cyl(.1,.14,1,x,.5,z,DK,7);K.box(1.1,.9,1.1,x,1.4,z,LEAF);for(let i=0;i<7;i++)K.box(.13,.13,.13,x-.45+(i%3)*.45,1.1+(i%4)*.2,z+(i<4?.57:-.57),RED)},
 cypress:(K,x,z)=>{K.cyl(.08,.12,.4,x,.2,z,DK,6);K.cyl(.02,.42,2.6,x,1.7,z,0x2f5a3a,8)},
 goats:(K,x,z)=>{for(const[u,v,c]of[[-.6,0,LINEN],[.45,.4,0x8a6a4a]]){K.box(.6,.34,.28,x+u,.5,z+v,c);K.box(.2,.24,.2,x+u+.36,.74,z+v,c);for(const q of[-1,1])for(const r of[-1,1])K.box(.07,.34,.07,x+u+q*.22,.17,z+v+r*.09,DK)}},
 birds:(K,x,z)=>{for(let i=0;i<5;i++){const u=x-.5+i*.27,h=.9+(i%2)*.35;K.box(.04,h,.04,u,h/2,z,DK);K.box(.18,.12,.12,u,h+.06,z,i%2?PALE:0xe8c040)}},
 hives:(K,x,z)=>{for(let i=0;i<4;i++){const u=x-.6+i*.4;K.box(.34,.06,.34,u,.35,z,DK);K.cyl(.1,.18,.36,u,.56,z,STRAW,9)}K.box(1.7,.35,.1,x,.17,z,OAK)},
 racks:(K,x,z,c)=>{for(const q of[-1,1])K.box(.09,1.7,.09,x+q*.8,.85,z,DK);K.box(1.7,.07,.07,x,1.65,z,DK);for(let i=0;i<5;i++)K.box(.22,.7,.05,x-.56+i*.28,1.28,z,c||[CLAY,LINEN,BLUE,RED,GOLD][i])},
 bowl:(K,x,z,c)=>{K.cyl(.25,.35,.7,x,.35,z,PALE,10);K.cyl(.55,.3,.28,x,.82,z,GOLD,14);K.cyl(.45,.45,.04,x,.95,z,c||WATER,14)},
 pool:(K,x,z,r)=>{r=r||1.2;K.cyl(r+.18,r+.18,.4,x,.2,z,PALE,18);K.cyl(r,r,.04,x,.42,z,WATER,18)},
 fountain:(K,x,z)=>{P.pool(K,x,z,1.5);K.cyl(.2,.3,1.4,x,.9,z,PALE,10);K.cyl(.6,.3,.2,x,1.65,z,PALE,12);K.cyl(.05,.05,.6,x,2,z,0x9ad0e0,6)},
 well:(K,x,z)=>{K.cyl(.6,.65,.6,x,.3,z,STONE,12);K.cyl(.45,.45,.04,x,.62,z,WATER,12);for(const q of[-1,1])K.box(.1,1.7,.1,x+q*.58,.85,z,DK);K.box(1.5,.12,.5,x,1.75,z,CLAY)},
 globe:(K,x,z,y)=>{K.cyl(.06,.12,.3,x,y+.15,z,DK,8);const m=new K.THREE.Mesh(new K.THREE.SphereGeometry(.45,12,8),K.mat(BLUE));m.position.set(x,y+.7,z);K.g.add(m)},
 rings:(K,x,z,y)=>{const T=K.THREE;K.cyl(.08,.14,.6,x,y+.3,z,DK,8);for(const[rx,ry]of[[0,0],[PI/2,0],[PI/3,PI/3]]){const m=new T.Mesh(new T.TorusGeometry(.75,.045,6,20),K.mat(GOLD));m.position.set(x,y+1.2,z);m.rotation.set(rx,ry,0);K.g.add(m)}K.glow(.24,.24,.24,x,y+1.2,z,0xffd27a)},
 dome:(K,x,z,y,r,c)=>{const T=K.THREE,m=new T.Mesh(new T.SphereGeometry(r,14,7,0,PI*2,0,PI/2),c?K.mat(c):K.tm('tilesTeal'));m.position.set(x,y,z);K.g.add(m);K.cyl(.06,.1,.5,x,y+r+.2,z,GOLD,8)},
 clock:(K,x,z,y)=>{K.cyl(.55,.55,.1,x,y,z,PALE,18,PI/2);K.box(.05,.38,.04,x,y+.15,z+.08,DK);K.box(.28,.05,.04,x+.12,y,z+.08,DK)},
 sails:(K,x,z,c)=>{for(let i=0;i<3;i++){const u=x-1.4+i*1.4;K.box(.09,2.6,.09,u,1.3,z,DK);K.box(1.5,.04,1.4,u,2.5+(i%2)*.18,z,[c||RED,LINEN,BLUE][i],{rz:(i%2?-.12:.12)})}},
 boat:(K,x,z)=>{K.box(2.2,.35,.8,x,.3,z,OAK);K.box(.6,.3,.5,x+1.3,.38,z,OAK,{ry:PI/4});K.box(.08,1.6,.08,x-.2,1.2,z,DK);K.box(.8,.9,.03,x+.2,1.45,z,LINEN)},
 ore:(K,x,z,c)=>{for(let i=0;i<7;i++)K.box(.3,.26,.3,x-.5+(i%4)*.32,.13+(i>3?.22:0),z+(i%2)*.14,ROCK,{ry:i});for(let i=0;i<4;i++)K.glow(.09,.24,.09,x-.3+i*.24,.55,z+.1,c||0x8ad0ff)},
 cart:(K,x,z)=>{K.box(1.2,.45,.75,x,.62,z,OAK);K.box(1,.07,.07,x+1,.55,z,DK);for(const q of[-1,1])K.cyl(.34,.34,.09,x-.2,.34,z+q*.42,DK,12,PI/2)},
 anvil:(K,x,z)=>{K.cyl(.2,.26,.5,x,.25,z,OAK,8);K.box(.55,.18,.22,x,.6,z,IRON)},
 gears:(K,x,z)=>{for(const[u,y,r]of[[-.3,.9,.55],[.5,.55,.36]]){K.cyl(r,r,.14,x+u,y,z,GOLD,10,PI/2);for(let i=0;i<4;i++)K.box(r*2.35,.1,.12,x+u,y,z,GOLD,{rz:i*PI/4})}},
 easel:(K,x,z)=>{for(const q of[-1,1])K.box(.06,1.6,.06,x+q*.3,.8,z,DK,{rz:q*.12});K.box(.85,.65,.05,x,1.15,z+.06,LINEN);K.box(.35,.25,.07,x-.1,1.2,z+.07,BLUE);K.box(.22,.2,.07,x+.2,1.05,z+.07,RED)},
 puppet:(K,x,z)=>{K.box(1.4,.9,.7,x,.45,z,RED);K.box(1.4,.9,.1,x,1.9,z-.3,BLUE);for(const q of[-1,1])K.box(.14,1.6,.14,x+q*.66,1.5,z,GOLD);K.box(1.6,.18,.8,x,2.35,z,RED);for(const q of[-1,1]){K.box(.2,.3,.14,x+q*.28,1.12,z,LINEN);K.box(.16,.16,.16,x+q*.28,1.36,z,q<0?GOLD:LEAF)}},
 rope:(K,x,z)=>{for(let i=0;i<3;i++)K.cyl(.3-i*.06,.34-i*.06,.14,x,.08+i*.14,z,0xc9a868,12);K.cyl(.22,.22,.4,x+.7,.25,z,0xc9a868,10,0,PI/2)},
 sluice:(K,x,z)=>{K.box(3.4,.3,1.1,x,.15,z,STONE);K.box(3.1,.04,.7,x,.32,z,WATER);for(const q of[-1,0,1]){K.box(.12,1.5,.2,x+q,.75,z,DK);K.cyl(.22,.22,.06,x+q,1.6,z,IRON,10,PI/2)}K.box(2.3,.12,.2,x,1.45,z,DK)}};
// ---- shapes: each returns the roof height, where roof props stand ----
function door(K,hd){K.door(0,hd,1.15,2.1)}
const SHAPES={
 // a walled building; o.f floors, o.roof gable|hip|flat, o.wall, o.tile
 house(K,o){const{hw,hd}=K,f=o.f||1,H=.1+f*2.45,wall=o.wall||'plaster';K.base(hw*2,hd*2);K.box(hw*2,H-.1,hd*2,0,.1+(H-.1)/2,0,wall);
  K.box(hw*2+.08,.5,hd*2+.08,0,.3,0,'stone');door(K,hd);
  for(let i=0;i<f;i++){const y=1.45+i*2.45;for(const s of[-1,1]){if(hw>2)K.win(s*(hw*.6),y,hd+.02,.75,.8);K.win(s*(hw+.02),y,0,.7,.8,s*PI/2)}if(i)K.win(0,y,hd+.02,.75,.8);if(i)K.box(hw*2+.14,.14,hd*2+.14,0,.1+i*2.45,0,DK)}
  if(o.roof==='flat'){K.box(hw*2+.2,.18,hd*2+.2,0,H+.09,0,'planks');for(const s of[-1,1]){K.box(hw*2+.2,.4,.14,0,H+.38,s*hd,wall);K.box(.14,.4,hd*2,s*hw,H+.38,0,wall)}return H+.2}
  const rise=Math.min(1.9,hd*.7);if(o.roof==='hip'){K.box(hw*2+.4,.16,hd*2+.4,0,H+.06,0,DK);K.hip(hw*2+.5,hd*2+.5,H+.14,rise+.2,o.tile||'tilesClay')}else K.gable(hw*2,hd*2,H,rise,o.tile||'tilesClay',wall==='stone'?'plaster':wall);return H+rise},
 // an open roof on posts
 shed(K,o){const{hw,hd}=K;K.base(hw*2,hd*2);K.box(hw*2,.14,hd*2,0,.14,0,o.floor||'planks');const n=hw>3?3:2;
  for(let i=0;i<=n;i++)for(const s of[-1,1])K.box(.22,2.5,.22,-hw+.15+i*(hw*2-.3)/n,1.45,s*(hd-.15),DK);
  const rise=Math.min(1.4,hd*.5);K.gable(hw*2,hd*2,2.7,rise,o.tile||'planks','planks');return 2.7+rise},
 tower(K,o){const{hw,hd}=K,H=o.h||6,a=Math.min(hw,hd);K.base(a*2,a*2);K.cyl(a*.82,a,H,0,H/2+.1,0,o.wall||'stone',o.round?14:4).rotation.y=o.round?0:PI/4;door(K,o.round?a*.95:a*.7);
  for(let y=2.6;y<H-.6;y+=1.9)K.win(0,y,(o.round?a*.92:a*.68),.45,.7);
  K.cyl(a*1.05,a*1.05,.24,0,H+.2,0,'planks',o.round?14:4).rotation.y=o.round?0:PI/4;
  if(o.open){for(const x of[-1,1])for(const z of[-1,1])K.box(.14,1.6,.14,x*a*.55,H+1.1,z*a*.55,DK);K.hip(a*1.7,a*1.7,H+1.9,1,o.tile||'tilesClay');return H+.3}
  K.hip(a*1.8,a*1.8,H+.3,a*1.3,o.tile||'tilesTeal');return H+.3+a*1.3},
 // a low walled yard, open to the sky
 yard(K,o){const{hw,hd}=K;K.base(hw*2,hd*2);K.box(hw*2,.1,hd*2,0,.12,0,o.floor||'cobble');const h=o.h||.7;
  for(const s of[-1,1]){K.box(.2,h,hd*2,s*(hw-.1),h/2+.12,0,o.wall||'stone');K.box(hw-.9,h,.2,s*(hw/2+.45),h/2+.12,hd-.1,o.wall||'stone');K.box(.3,h+.4,.3,s*.95,h/2+.3,hd-.1,DK)}
  K.box(hw*2,h,.2,0,h/2+.12,-hd+.1,o.wall||'stone');return .2},
 // terraced beds
 field(K,o){const{hw,hd}=K;K.base(hw*2,hd*2);const n=Math.max(2,Math.round(hd*1.4)),c=o.crop||LEAF;
  for(let i=0;i<n;i++){const z=-hd+.4+i*(hd*2-.8)/Math.max(1,n-1),y=(n-1-i)*.1;K.box(hw*2-.2,.2+y,.5,0,.1+y/2,z,SOIL);K.box(hw*2-.2,.08,.08,0,.2+y,z+.3,STONE);
   for(let x=-hw+.4;x<hw-.3;x+=.42)K.box(.16,o.tall||.3,.16,x,.2+y+(o.tall||.3)/2,z+((x*7|0)%2)*.08,c)}return .3},
 // a paved spot for a fixture
 pad(K,o){const{hw,hd}=K;K.base(hw*2,hd*2);K.box(hw*2,.1,hd*2,0,.12,0,o.floor||'cobble');return .2},
 // a doorway cut into a mound of rock
 cave(K,o){const{hw,hd}=K;K.base(hw*2,hd*2);for(let i=0;i<14;i++){const a=i/14*PI*2,r=(i%3)*.12;K.box(hw*.8,1.4+(i%4)*.4,hd*.7,Math.cos(a)*hw*(.62+r*.3),.8,Math.sin(a)*hd*.5-hd*.15,ROCK,{ry:-a})}
  K.box(hw*1.5,1.3,hd*1.2,0,2.3,-hd*.2,0x7a746a,{ry:.2});K.box(hw*1.6,2.4,.5,0,1.3,hd-.3,o.wall||'stone');door(K,hd-.05);return 3}};
// ---- rooms for the places people go into ----
const ROOMS={
 tavern(R){const{W,D}=R,x=W/2,z=D/2;R.hearth(0,-z+.45);for(const s of[-1,1]){R.table(s*(x-1.3),-.2,1.2,.8);R.bench(s*(x-1.3),-.95,1.2);R.bench(s*(x-1.3),.55,1.2)}R.barrelAt(-x+.5,-z+.5);R.barrelAt(x-.5,-z+.5);R.rug(0,.3,1.4,1.8,RED);R.lamp(0,2.3,0)},
 work(R){const{W,D}=R,x=W/2,z=D/2;R.table(0,-z+.6,1.8,.8);R.stool(0,-z+1.35);R.shelf(-x+.18,-.6,1.6,PI/2,[CLAY,OAK,GOLD,BLUE]);R.crate(x-.45,-z+.5);R.crate(x-.45,-z+1.2,.5);R.sack(-x+.45,z-.5);R.barrelAt(x-.5,.2);R.lamp(0,2.3,-.4);R.lamp(1.2,2.3,.6)},
 study(R){const{W,D}=R,x=W/2,z=D/2;for(const s of[-1,1]){R.shelf(s*(x-.18),-.5,1.8,-s*PI/2,[RED,BLUE,LEAF,OAK]);R.lamp(s*1.1,2.3,0)}R.shelf(0,-z+.18,2,0,[BLUE,OAK,RED,GOLD]);R.table(0,-.3,1.6,.9);R.stool(-1.15,-.3);R.stool(1.15,-.3);R.rug(0,.4,1.6,1.6,BLUE)},
 shop(R){const{W,D}=R,x=W/2,z=D/2;R.table(0,-z+1.2,2.2,.6);R.shelf(-.9,-z+.18,1.4,0,[GOLD,RED,BLUE,CLAY]);R.shelf(.9,-z+.18,1.4,0,[LEAF,OAK,GOLD,RED]);R.shelf(x-.18,-.3,1.5,-PI/2,[CLAY,BLUE,RED,GOLD]);R.crate(-x+.45,-.4);R.sack(-x+.45,.35);R.rug(0,.4,1.3,1.7,LEAF);R.lamp(0,2.3,-.2)},
 beds(R){const{W,D,box}=R,x=W/2,z=D/2;R.hearth(0,-z+.45);for(const s of[-1,1])for(const bz of[-z+1,.3]){box(.9,.34,1.7,s*(x-.5),.22,bz,DK);box(.82,.12,1.6,s*(x-.5),.45,bz,LINEN);box(.84,.1,1,s*(x-.5),.52,bz+.3,s>0?BLUE:RED);R.solid(s*(x-.5),bz,.9,1.7)}R.rug(0,.2,1.3,1.8,OAK);R.lamp(0,2.3,.2)},
 shrine(R){const{W,D,box,cyl,glow}=R,x=W/2,z=D/2;box(1.4,.9,.6,0,.45,-z+.4,PALE);cyl(.34,.2,.18,0,1,-z+.4,GOLD,12);R.solid(0,-z+.4,1.4,.6);for(const s of[-1,1]){glow(.08,.22,.08,s*.5,1.02,-z+.4,0xffd27a);R.bench(s*(x-1.2),-.2,1.3);R.bench(s*(x-1.2),.8,1.3)}R.rug(0,.2,1,2.2,BLUE);R.lamp(0,2.3,-.5)}};
// ---- one recipe -> one building ----
const DOOR_SHAPES={house:1,tower:1,cave:1};
// look: {f,roof,wall,tile,floor,crop,tall,open,round,h, props:[[name,where,colour]]}; where: fl fr l r back roof top mid
function add(code,name,pop,shape,w,d,look,use){
 // plots are drawn at 7/10 of the design footprint: flat ground is what limits how many buildings a gorge town can hold
 const id=code.toLowerCase(),o=look||{},inside=use.room&&DOOR_SHAPES[shape],hw=clamp(w*.35,inside?2.4:1.5,4),hd=clamp(d*.35,inside?2.1:1.4,3.5);
 const spec={id,name,pop:clamp(Math.round(16+pop*.14),16,100),cost:clamp(Math.round(w*d*.8),20,200),hw,hd,space:Math.round(Math.max(hw,hd)*2+1.5),rad:Math.max(hw,hd)+.8,tol:1.8,
  line:use.line||name+' is open.',
  exterior(K){const top=SHAPES[shape](K,o),{hw,hd}=K;
   for(const[pn,where,c]of o.props||[]){const at={fl:[-hw*.6,hd+.55],fr:[hw*.6,hd+.55],l:[-hw-.65,0],r:[hw+.65,0],back:[0,-hd-.6],mid:[0,0],bl:[-hw*.55,-hd*.45],br:[hw*.55,-hd*.45],cl:[-hw*.5,hd*.35],cr:[hw*.5,hd*.35]}[where]||[0,0];
    if(where==='roof'){if(pn==='chimney')P.chimney(K,hw*.6,-hd*.4,top-1);else if(pn==='flag')P.flag(K,0,0,c,top-.2);else if(pn==='clock')P.clock(K,0,hd+.12,Math.min(top-.5,(o.f||1)*2.45-.1));else if(pn==='dome')P.dome(K,0,0,top-.5,Math.min(hw,hd)*.6,c);else P[pn](K,0,0,top-.15,c)}
    else if(pn==='flag')P.flag(K,at[0],at[1],c);else if(pn==='dome')P.dome(K,at[0],at[1],.2,1.2,c);else if(pn==='chimney')P.chimney(K,at[0],at[1],0);else if(pn==='pool')P.pool(K,at[0],at[1],c);else if(pn==='bell')P.bell(K,at[0],at[1]);else P[pn](K,at[0],at[1],c)}}};
 if(use.room&&DOOR_SHAPES[shape])spec.interior=ROOMS[use.room];
 USES[id]=Object.assign({name},use);
 CIVICS.def(spec)}
return{add,USES,P,SHAPES,ROOMS,DOOR_SHAPES}})();
if(typeof module!=='undefined'&&module.exports)module.exports=TOWN;
