// Cider Tap: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'cidertap',name:'Cider Tap',pop:32,cost:60,hw:4.0,hd:3.2,
 line:'Payday, a full mug and the smell of pressed apples.',
 paint:{wall:0xd6c29a,floor:0x6e5034,beam:0x3b2c20,trim:0x8a8478},
 // a barn-roofed tap house with a great red apple on the ridge, and the press standing in the yard beside it
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,base,lantern,tm,mat,rnd:hsh,PI,DK,WOOD}=K;
  const RED=0xb4362c,LEAF=0x5a7a38,OAK=0x9a7446,IRON=0x2f2a26,GOLD=0xd8a838,x0=-hw,x1=1.9,cx=(x0+x1)/2,w=x1-x0,H=2.6,d=hd;
  const ball=(r,x,y,z,col,sy)=>{const m=new T.Mesh(new T.SphereGeometry(r,12,8),mat(col));m.position.set(x,y,z);m.scale.y=sy||1;g.add(m)};
  base(hw*2,hd*2);
  B(w,.9,d*2,cx,.45,0,'stone');B(w-.1,H-.9,d*2-.1,cx,.9+(H-.9)/2,0,'plaster');
  for(const x of[x0+.1,-1.05,1.05,x1-.1])B(.18,H-.9,.1,x,.9+(H-.9)/2,d-.03,DK);B(w+.1,.16,.14,cx,H,d,DK);
  // gambrel roof: steep lower slopes, shallow upper ones
  const a=[d+.35,H-.05],b=[d*.62,H+1.45],c=[0,H+2.15];
  for(const s of[-1,1])for(const[p,q]of[[a,b],[b,c]]){const dz=q[0]-p[0],dy=q[1]-p[1];B(w+.5,.14,Math.hypot(dz,dy)+.12,cx,(p[1]+q[1])/2+.05,s*(p[0]+q[0])/2,'tilesClay',{rx:s*Math.atan2(dy,-dz)})}
  B(w+.6,.18,.3,cx,c[1]+.1,0,DK);
  for(const s of[-1,1]){const sh=new T.Shape();sh.moveTo(-d,H);sh.lineTo(d,H);sh.lineTo(b[0],b[1]);sh.lineTo(0,c[1]);sh.lineTo(-b[0],b[1]);sh.closePath();
   const G2=new T.ShapeGeometry(sh),u=G2.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/2.6,u.getY(i)/2.6);
   const m=new T.Mesh(G2,tm('planks'));m.position.set(s<0?x0+.02:x1-.02,0,0);m.rotation.y=s*PI/2;g.add(m);win(s<0?x0-.02:x1+.02,3.35,0,.7,.6,s*PI/2)}
  // the great apple on the ridge
  const ay=c[1]+.9;ball(.68,cx,ay,0,RED,.92);ball(.18,cx-.25,ay+.22,.55,0xd8604a);cyl(.05,.07,.45,cx+.05,ay+.72,0,DK,6,0,-.25);
  B(.55,.06,.28,cx+.36,ay+.8,0,LEAF,{rz:.4});cyl(.1,.14,.3,cx,c[1]+.3,0,DK,8);
  // door under a little hood, windows with red shutters
  door(0,d+.02,1.3,2.0);B(2.1,.1,.7,0,2.45,d+.34,'planks',{rx:.3});for(const s of[-1,1])B(.09,.09,.6,s*.9,2.25,d+.28,DK,{rx:-.5});
  for(const x of[-2.35]){win(x,1.55,d+.02,1.1,.8);for(const s of[-1,1])B(.34,.95,.08,x+s*.82,1.55,d+.04,RED)}
  win(x0-.02,1.55,0,1,.8,-PI/2);lantern(1.05,1.85,d+.22,0xffd27a);
  // hanging sign: a gold tankard on a red board
  const px=-hw-.55,pz=d+.55;B(.14,3.1,.14,px,1.55,pz,DK);B(1.1,.1,.1,px+.5,3.0,pz,DK);for(const x of[.35,.95])B(.03,.2,.03,px+x,2.86,pz,IRON);
  B(.85,.85,.08,px+.65,2.35,pz,RED);for(const s of[-1,1]){B(.32,.42,.04,px+.6,2.3,pz+s*.06,GOLD);B(.38,.12,.05,px+.6,2.55,pz+s*.065,0xf4efe4);B(.14,.05,.04,px+.82,2.42,pz+s*.06,GOLD);B(.14,.05,.04,px+.82,2.2,pz+s*.06,GOLD);B(.05,.27,.04,px+.89,2.31,pz+s*.06,GOLD)}
  // drinkers' bench and a cask table under the window
  B(1.6,.08,.34,-2.35,.48,d+.45,WOOD);for(const s of[-1,1])B(.1,.46,.3,-2.35+s*.65,.23,d+.45,DK);
  const cask=(x,z,r,h)=>{cyl(r,r*.84,h/2,x,h/4,z,OAK,12);cyl(r*.84,r,h/2,x,h*.75,z,OAK,12);for(const q of[.15,.85])cyl(r*.95,r*.95,.06,x,h*q,z,IRON,12);cyl(r*.7,r*.7,.02,x,h+.006,z,0x6a4a2c,12)};
  cask(-1.25,d+.75,.34,.85);for(const[u,v]of[[-.12,-.05],[.13,.09]]){cyl(.07,.07,.16,-1.25+u,.94,d+.75+v,GOLD,8);cyl(.075,.075,.04,-1.25+u,1.04,d+.75+v,0xf4efe4,8)}
  // the press in the yard: tray, slatted basket, two posts, a crossbeam and the great screw
  const qx=3.55,qz=1.35;B(2.0,.3,1.6,qx,.15,qz,'stone');B(1.7,.14,1.3,qx,.37,qz,OAK);
  cyl(.5,.5,.75,qx,.82,qz,0xc9a060,16);for(let i=0;i<14;i++){const t=i/14*PI*2;B(.07,.82,.07,qx+Math.cos(t)*.52,.85,qz+Math.sin(t)*.52,DK,{ry:-t})}
  for(const y of[.6,1.1])cyl(.57,.57,.07,qx,y,qz,IRON,16);cyl(.48,.48,.14,qx,1.3,qz,OAK,16);
  for(const s of[-1,1])B(.22,2.6,.24,qx+s*.85,1.3,qz,DK);B(2.1,.3,.34,qx,2.4,qz,WOOD);
  cyl(.08,.08,1.5,qx,2.05,qz,IRON,8);for(let i=0;i<7;i++)cyl(.12,.12,.04,qx,1.5+i*.11,qz,IRON,8);B(1.5,.08,.08,qx,2.85,qz,WOOD,{ry:.5});cyl(.11,.11,.14,qx,2.82,qz,IRON,8);
  B(.14,.06,.45,qx,.4,qz+.85,OAK);cask(qx,qz+1.35,.27,.4);cyl(.2,.2,.02,qx,.42,qz+1.35,0xc88a28,12);
  // apples heaped in a crib behind, casks waiting, and the tree they came from
  const hz2=-.55;for(const s of[-1,1]){B(1.5,.42,.08,3.0,.21,hz2+s*.5,WOOD);B(.08,.42,1.0,3.0+s*.75,.21,hz2,WOOD)}
  for(let i=0;i<60;i++){const u=hsh(i,1,3)-.5,v=hsh(i,2,3)-.5;ball(.11,3.0+u*1.25,.3+(.5-Math.max(Math.abs(u),Math.abs(v)))*.6,hz2+v*.8,[RED,RED,GOLD,0x8aa040][i%4])}
  cask(4.7,.2,.34,.85);cask(2.35,-1.6,.32,.8);
  const tx=3.8,tz=-2.3;cyl(.14,.22,1.7,tx,.85,tz,0x5a3c24,8);for(const[u,y,v,r]of[[0,2.4,0,.95],[-.6,2.05,.2,.6],[.6,2.1,-.1,.65],[.1,3.0,.1,.6]])ball(r,tx+u,y,tz+v,LEAF,.85);
  for(let i=0;i<14;i++){const t=i*2.4,y=2+hsh(i,4,4)*.9,r=.93-Math.abs(y-2.4)*.35;ball(.09,tx+Math.cos(t)*r,y,tz+Math.sin(t)*r,RED)}
 },
 interior(R){const{THREE:T,g,W,D,box:B,cyl,glow,mat,rnd:hsh,PI,DK,WOOD,solid,lamp,table,bench,stool,rug,crate,sack,hearth}=R;
  const hx=W/2,hz=D/2,IRON=0x2f2a26,OAK=0x9a7446,OAK2=0x7a5a38,PALE=0xd9b67a,RED=0xb4362c,GOLD=0xd8a838,FOAM=0xf4efe4,LEAF=0x5a7a38,BRASS=0xc79a4b;
  const ball=(r,x,y,z,col)=>{const m=new T.Mesh(new T.SphereGeometry(r,8,6),mat(col));m.position.set(x,y,z);g.add(m)};
  const mug=(x,y,z)=>{cyl(.065,.06,.15,x,y+.075,z,PALE,8);cyl(.07,.07,.035,x,y+.165,z,FOAM,8);B(.04,.08,.025,x+.085,y+.08,z,PALE)};
  const coins=(x,y,z)=>{for(let i=0;i<3;i++)cyl(.035,.035,.012+i*.012,x+i*.08,y+.006+i*.006,z+(i%2)*.05,GOLD,8)};
  // the great casks on the back wall, ends to the room, brass taps: two below and a tun on top
  const cask=(x,y,r)=>{const z=-hz+.5;cyl(r,r,.72,x,y,z,OAK,16,PI/2);for(const dz of[-.3,.28])cyl(r*1.05,r*1.05,.08,x,y,z+dz,IRON,16,PI/2);cyl(r*.84,r*.84,.04,x,y,z+.37,PALE,16,PI/2);
   for(const s of[-.34,.34])B(.02,r*1.45,.015,x+s*r,y,z+.392,OAK2);
   cyl(.035,.035,.18,x,y-r*.55,z+.47,BRASS,8,PI/2);B(.04,.12,.04,x,y-r*.55+.06,z+.53,BRASS)};
  for(const x of[-.72,.72]){cask(x,1.04,.54);for(const q of[-.38,.38])B(.14,.62,.7,x+q,.31,-hz+.5,DK)}cask(0,1.98,.5);
  solid(0,-hz+.45,2.75,.9);
  // chalk tally on a board each side of the tun, under a garland of apples
  for(const s of[-1,1]){B(.62,.6,.04,s*1.2,1.98,-hz+.02,0x2a2e2c);for(let i=0;i<14;i++)B(.022,.12,.01,s*1.2-.22+(i%7)*.07,2.12-(i>6?.22:0),-hz+.05,FOAM)}
  for(let i=0;i<=16;i++){const x=-1.6+i*.2,y=2.6-Math.sin(i/16*PI*2)**2*.1;B(.2,.09,.07,x,y,-hz+.05,LEAF);if(i%2)ball(.07,x,y-.09,-hz+.08,i%4===1?RED:GOLD)}
  // the counter, with mugs, a jug, the pay bowl and apples
  const cz=-hz+2.05,L=3.2;B(L,.92,.5,0,.46,cz,OAK2);B(L+.2,.09,.66,0,.97,cz,OAK);B(L+.02,.1,.04,0,.08,cz+.26,DK);for(let i=0;i<=5;i++)B(.09,.8,.04,-L/2+.06+i*(L-.12)/5,.52,cz+.26,DK);
  for(const x of[-1.25,-1.02,.35,.62])mug(x,1.015,cz+(x>0?.1:-.05));cyl(.11,.14,.3,-.45,1.16,cz,0x8a5a3a,10);cyl(.07,.11,.08,-.45,1.35,cz,0x8a5a3a,10);
  cyl(.2,.13,.11,1.2,1.07,cz,DK,10);for(let i=0;i<5;i++)ball(.07,1.12+(i%3)*.09,1.14+(i>2?.07:0),cz-.04+(i%2)*.08,i%3?RED:GOLD);coins(.0,1.015,cz+.1);
  solid(0,cz,L+.2,.66);
  // mug shelves in the back corners, beyond the windows
  for(const s of[-1,1]){const x=s*(hx-.65);for(const y of[1.25,1.7,2.15]){B(1.05,.05,.24,x,y,-hz+.12,DK);for(let i=0;i<4;i++)if(y<2)mug(x-.36+i*.23,y+.025,-hz+.13);else{cyl(.08,.1,.22,x-.36+i*.23,y+.135,-hz+.13,i%2?0x8a5a3a:LEAF,8)}}}
  // left back corner: apples waiting to be pressed
  crate(-hx+.4,-hz+.4,.62);crate(-hx+1.05,-hz+.38,.55);for(let i=0;i<12;i++)ball(.08,-hx+.22+(i%4)*.12,.66+(i%3===0?.05:0),-hz+.24+Math.floor(i/4)*.14,i%5?RED:GOLD);
  sack(-hx+.35,-hz+1.1,0xc9b183);
  // right wall: the fire, with a settle beside it
  hearth(hx-.38,-1.75,-PI/2);for(let i=0;i<3;i++)mug(hx-.45,1.59,-2.1+i*.32);
  cyl(.1,.1,.3,hx-.4,.15,-hz+.6,IRON,8);solid(hx-.4,-hz+.6,.3,.3);
  // long payday table on the right, benches both sides
  const tx=hx-1.35,tz=1.35;table(tx,tz,.85,2.3,.76,OAK);for(const s of[-1,1])bench(tx+s*.78,tz,2.1,PI/2);
  for(const[u,v]of[[-.2,-.8],[.22,-.45],[-.18,.3],[.2,.75]])mug(tx+u,.76,tz+v);coins(tx-.1,.76,tz-.15);coins(tx+.02,.76,tz+.95);
  cyl(.2,.2,.03,tx,.775,tz+.45,PALE,10);B(.2,.09,.14,tx,.83,tz+.45,0xb8803a);
  // cask tables and stools on the left
  for(const[x,z]of[[-hx+1.35,-.35],[-hx+1.55,1.95]]){cyl(.36,.3,.38,x,.19,z,OAK,12);cyl(.3,.36,.38,x,.57,z,OAK,12);for(const y of[.1,.66])cyl(.355,.355,.05,x,y,z,IRON,12);cyl(.52,.52,.06,x,.79,z,OAK2,14);solid(x,z,.9,.9);
   mug(x-.2,.82,z+.1);mug(x+.18,.82,z-.14);coins(x-.05,.82,z+.25);stool(x-.8,z);stool(x+.8,z+.1)}
  // a fiddle and a cap hung by the window on the left wall
  const fz=1.15,fx=-hx+.04;cyl(.16,.16,.06,fx,1.5,fz,0x8a4a24,10,0,PI/2);cyl(.12,.12,.06,fx,1.74,fz,0x8a4a24,10,0,PI/2);B(.05,.34,.05,fx,2.0,fz,DK);B(.02,.6,.012,fx+.045,1.7,fz,FOAM);
  cyl(.11,.16,.1,-hx+.1,1.7,2.1,0x4f6478,10,0,PI/2);B(.1,.04,.04,-hx+.05,1.78,2.1,DK);
  // spare casks by the door on the left
  R.barrelAt(-hx+.42,hz-.42);
  // strings of dried apple rings under the ceiling
  for(const x of[-2.6,2.6]){B(.02,.02,2.4,x,2.55,-.4,DK);for(let i=0;i<12;i++)cyl(.07,.07,.025,x,2.46,-1.5+i*.2,i%3?PALE:RED,8,PI/2)}
  rug(0,.9,1.7,2.4,0x7a3a2e,OAK2);
  lamp(-2,2.3,.7);lamp(2,2.3,.7)
 }
});
