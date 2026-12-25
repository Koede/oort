// Cookshop: hot food for the hod carriers. Exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'cookshop',name:'Cookshop',pop:20,cost:50,hw:3.0,hd:2.8,
 line:'Hot pots, fresh flatbread and a queue of hod carriers.',
 paint:{wall:0xd8c4a0,floor:0x8a5a40,beam:0x3f2e20,trim:0x7a6a58},
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,glow,win,door,base,barrel,lantern,tm,mat,PI,DK,WOOD,rnd}=K;
  const WALL=0xd99a5b,BRICK=0xb5603c,COPPER=0xb8693a,CREAM=0xf1e6cc,RED=0xb4442c,IRON=0x2f2a26,SOOT=0x241812;
  base(hw*2,hd*2);
  // ochre walls on a stone footing, flat roof with a brick parapet
  B(hw*2,2.7,hd*2,0,1.55,0,WALL);B(hw*2+.08,.55,hd*2+.08,0,.45,0,'stone');
  B(hw*2+.3,.18,hd*2+.3,0,2.99,0,DK);
  for(const q of[-1,1]){B(hw*2+.3,.36,.2,0,3.26,q*(hd+.05),BRICK);B(.2,.36,hd*2-.1,q*(hw+.05),3.26,0,BRICK)}
  door(0,hd+.02,1.1,2.05);
  // the serving hatch: open, lit from the ovens, shutter propped up, counter with pots and loaves
  const sx=-1.85;B(1.55,1.05,.06,sx,1.58,hd+.04,SOOT);glow(1.3,.3,.02,sx,1.3,hd+.075,0xe8913a);
  for(const q of[-1,1])B(.12,1.2,.14,sx+q*.83,1.58,hd+.07,DK);B(1.8,.12,.16,sx,2.16,hd+.08,DK);
  B(1.85,.1,.5,sx,1.04,hd+.27,WOOD);for(const q of[-1,1])B(.08,.45,.08,sx+q*.75,.82,hd+.2,DK,{rx:.55});
  for(const[dx,r]of[[-.55,.19],[-.08,.15]]){cyl(r,r*.8,r*1.3,sx+dx,1.09+r*.65,hd+.3,COPPER,12);cyl(r*1.06,r*1.06,.04,sx+dx,1.1+r*1.3,hd+.3,IRON,12)}
  for(let i=0;i<4;i++)cyl(.14,.15,.07,sx+.45+(i%2)*.04,1.13+i*.07,hd+.3,i%2?0xd9a85e:0xc98f48,10);
  win(1.95,1.6,hd+.02,.9,.8);
  // striped awning over the hatch and the door
  for(let i=0;i<14;i++){const x=-2.86+i*.44,c=i%2?CREAM:RED;B(.44,.06,.95,x,2.46,hd+.45,c,{rx:.32});B(.44,.2,.04,x,2.2,hd+.91,c)}
  // the sign: a huge copper pot and ladle up on the parapet
  B(1.5,.14,.6,0,3.5,hd-.05,DK);cyl(.7,.48,.8,0,3.98,hd-.05,COPPER,14);cyl(.77,.77,.1,0,4.41,hd-.05,0xd08a52,14);cyl(.66,.66,.04,0,4.45,hd-.05,0xc7752c,14);
  for(const q of[-1,1])B(.22,.1,.14,q*.78,4.15,hd-.05,IRON);B(.09,1.0,.09,.55,4.75,hd-.05,WOOD,{rz:-.55});
  for(const[x,y,s]of[[-.22,4.75,.18],[-.05,5.08,.24],[-.3,5.42,.29]]){const m=new T.Mesh(new T.SphereGeometry(s,8,6),mat(0xf4efe4));m.position.set(x,y,hd-.05);g.add(m)}
  // the domed bread oven bulging from the right wall, with its own tall chimney
  const ox=hw+.3,oz=-.5;B(1.3,.8,1.8,ox+.2,.4,oz,'stone');
  const dome=new T.Mesh(new T.SphereGeometry(.82,14,8,0,PI*2,0,PI/2),mat(BRICK));dome.position.set(ox+.02,.8,oz);g.add(dome);
  B(.1,.5,.5,ox+.82,1.05,oz,SOOT);glow(.04,.2,.34,ox+.88,.93,oz,0xff8a2a);
  B(.55,3.4,.55,hw+.1,2.7,oz-.85,BRICK);B(.75,.18,.75,hw+.1,4.45,oz-.85,'stone');B(.3,.3,.3,hw+.1,4.68,oz-.85,IRON);
  // split wood on the left, a bench and a barrel for the queue
  for(let i=0;i<12;i++){const row=i<5?0:i<9?1:2,u=row===0?i:row===1?i-5+.5:i-9+1;cyl(.12,.12,.7,-hw-.4,.13+row*.21,-1.7+u*.25,i%3?WOOD:0x6a4a2c,7,0,PI/2)}
  B(.34,.08,1.4,-hw-.45,.45,1.2,WOOD);for(const q of[-1,1])B(.28,.42,.1,-hw-.45,.21,1.2+q*.55,DK);
  barrel(hw+.45,hd-.45);lantern(.95,1.95,hd+.14,0xffb347);
  win(-hw-.02,1.7,-.2,.8,.7,-PI/2);win(-1.4,1.7,-hd-.02,.9,.8,PI);win(1.4,1.7,-hd-.02,.9,.8,PI)
 },
 interior(R){const{THREE:T,g,W,D,box:B,cyl,glow,mat,rnd:hsh,PI,DK,WOOD,solid,shelf,lamp,sack,barrelAt,bench,table,rug}=R;
  const hx=W/2,hz=D/2,BRICK=0xb5603c,DBRICK=0x8a452c,COPPER=0xb8693a,IRON=0x2f2a26,SOOT=0x241812,CREAM=0xf1e6cc,BREAD=0xd9a85e,CRUST=0xb87a3a,STEW=0x9a4a22,GREEN=0x6a7a3c,RED=0xb4442c,STONE=0x969288;
  const mesh=(geo,col,x,y,z,em)=>{const m=new T.Mesh(geo,mat(col,em?{emissive:em}:undefined));m.position.set(x,y,z);g.add(m);return m};
  const pot=(x,y,z,r,col,fill)=>{cyl(r,r*.78,r*1.25,x,y+r*.625,z,col,12);cyl(r*1.08,r*1.08,.035,x,y+r*1.25,z,IRON,12);cyl(r*.9,r*.9,.02,x,y+r*1.29,z,fill||STEW,12)};
  const loaf=(x,y,z,r)=>{const m=mesh(new T.SphereGeometry(r,9,6),BREAD,x,y+r*.4,z);m.scale.y=.45};
  // the great oven: middle of the back wall, brick dome, glowing mouth and hood up to the beams
  const bz=-hz;B(1.8,.75,.8,0,.375,bz+.4,STONE);B(1.92,.09,.92,0,.79,bz+.45,0x6c665e);
  const dome=mesh(new T.SphereGeometry(.85,16,9,0,PI*2,0,PI/2),BRICK,0,.83,bz+.28);dome.scale.set(1,1.05,.72);
  const arch=(r,col,z,em)=>{B(r*2,.18,.04,0,.93,z,col);const m=mesh(new T.CircleGeometry(r,14,0,PI),col,0,1.02,z+.021,em)};
  arch(.43,DBRICK,bz+.89);arch(.33,SOOT,bz+.92);
  for(const[x,w,h,c]of[[-.14,.14,.16,0xff7a24],[.02,.18,.27,0xff9a30],[.17,.11,.13,0xffc04a]])glow(w,h,.03,x,.86+h/2,bz+.955,c);
  B(.6,1.3,.36,0,2.12,bz+.18,DBRICK);B(1.0,.12,.5,0,1.82,bz+.25,DK);
  for(const[x,r]of[[-.28,.09],[.02,.11],[.33,.08]])pot(x,1.88,bz+.27,r,COPPER);
  for(let i=0;i<5;i++)cyl(.07,.07,.5,-.5+i*.25,.12+(i%2)*.05,bz+.88,i%2?WOOD:0x6a4a2c,7,PI/2);
  solid(0,bz+.45,1.92,.92);
  // the baker's peel on its pegs across the oven front
  B(1.2,.045,.05,-.2,.6,bz+.85,WOOD);B(.34,.28,.04,.56,.6,bz+.85,WOOD);for(const x of[-.6,.2])B(.05,.05,.08,x,.56,bz+.83,IRON);
  // bread and bowls in the back corners
  const cw=hx-((W+.8)*.22+.4)-.05;   // stop short of the back windows
  for(const q of[-1,1]){const x=q*(hx-cw/2-.03);shelf(x,bz+.18,cw,0,q<0?[BREAD,CRUST,BREAD]:[CREAM,COPPER,GREEN])}
  // the serving counter down the right side: stew pots, bowls, flatbread
  const px=hx-1.2,pz=-.25,len=2.0;B(.55,.86,len,px,.43,pz,WOOD);B(.72,.09,len+.14,px,.91,pz,DK);for(let i=0;i<5;i++)B(.03,.72,.08,px-.29,.43,pz-.8+i*.4,DK);solid(px,pz,.72,len+.14);
  pot(px,.955,pz-.7,.21,COPPER);pot(px,.955,pz-.22,.17,IRON,GREEN);
  B(.04,.45,.04,px-.05,1.3,pz-.7,WOOD,{rz:.4});
  for(let i=0;i<4;i++)cyl(.11,.07,.05,px-.1,.985+i*.045,pz+.22,CREAM,10);
  for(let i=0;i<5;i++)cyl(.17,.17,.035,px+.02,.975+i*.036,pz+.68,i%2?BREAD:CRUST,11);
  for(const z of[-.02,.45]){cyl(.1,.06,.07,px-.22,.99,pz+z,CREAM,10);cyl(.085,.085,.01,px-.22,1.028,pz+z,STEW,10)}
  // the range against the right wall behind it, kept below the window
  B(.5,.7,1.5,hx-.25,.35,-.35,STONE);for(const z of[-.85,-.35,.15]){B(.02,.22,.26,hx-.51,.3,z,SOOT);glow(.02,.09,.16,hx-.525,.26,z,0xff8a2a)}
  pot(hx-.25,.7,-.85,.19,IRON);pot(hx-.25,.7,.12,.15,COPPER,CREAM);solid(hx-.25,-.35,.5,1.5);
  // the eating table and benches on the left
  const ex=-hx+.82,ez=0;table(ex,ez,.7,1.8,.74,WOOD);bench(-hx+.21,ez,1.7,PI/2);bench(ex+.58,ez,1.7,PI/2);
  for(const[dx,dz]of[[-.15,-.55],[.14,-.1],[-.12,.5]]){cyl(.12,.08,.07,ex+dx,.775,ez+dz,CREAM,10);cyl(.1,.1,.01,ex+dx,.813,ez+dz,STEW,10);B(.02,.02,.2,ex+dx+.14,.75,ez+dz,DK,{ry:.5})}
  loaf(ex+.1,.74,ez+.2,.16);loaf(ex-.12,.74,ez+.1,.11);cyl(.09,.11,.22,ex+.14,.85,ez-.55,DBRICK,10);
  // stores: sacks of meal, a water barrel, strings of onions and peppers on a rail
  barrelAt(hx-.4,hz-.45);sack(hx-.3,1.05);
  const rx=hx-.3;B(.07,.07,2.9,rx,2.45,-.15,DK);for(const z of[-1.55,1.25])B(.025,R.H-2.45,.025,rx,(R.H+2.45)/2,z,IRON);
  for(let i=0;i<6;i++){const z=-1.2+i*.42,onion=i%2===0;B(.015,.25,.015,rx,2.31,z,CREAM);for(let k=0;k<4;k++)mesh(new T.SphereGeometry(onion?.07:.045,7,5),onion?0xd8b466:RED,rx+(k%2)*.07-.035,2.2-k*.09,z+(k>1?.03:-.03)).scale.y=onion?.9:1.7}
  // hods set down by the door, still loaded with bricks
  const hod=(x,z,lean)=>{const q=new T.Group();q.position.set(x,0,z);q.rotation.z=lean;g.add(q);const b=BTINN.kit.box;b(q,.05,1.35,.05,0,.68,0,WOOD);
   for(const s of[-1,1])b(q,.05,.34,.46,s*.1,1.46,0,0x78563a,{rz:s*.55});b(q,.3,.3,.04,0,1.44,-.23,0x78563a);for(let i=0;i<3;i++)b(q,.11,.08,.22,(i-1)*.07,1.45+(i%2)*.09,.04,BRICK)};
  hod(-hx+.36,hz-.3,.14);hod(-hx+.68,hz-.22,.1);solid(-hx+.4,hz-.3,.8,.45);
  for(let i=0;i<5;i++)B(.24,.09,.12,-hx+.25+(i%3)*.2,.05+(i>2?.09:0),hz-.75,i%2?BRICK:DBRICK,{ry:hsh(i,2,8)*.4});
  // menu slate by the hod corner, and light
  B(.04,.6,.8,-hx+.04,1.65,1.2,WOOD);B(.02,.5,.7,-hx+.065,1.65,1.2,SOOT);for(let i=0;i<4;i++)B(.01,.03,.3+hsh(i,3,3)*.25,-hx+.08,1.81-i*.11,1.15,CREAM);
  rug(0,.3,1.0,1.7,0x9a6a48,DK);
  lamp(-hx+.82,2.0,0);lamp(px,2.0,.3);
 }
});
