// Fire Watch: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'firewatch',name:'Fire Watch',pop:40,cost:70,hw:2.6,hd:2.6,
 line:'A watcher and a bell, high above the roofs.',
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*1.6,hd*1.6);B(3.4,3.2,3.4,0,1.7,0,'stone');door(0,1.72,1.1,2.2);win(1.72,2.2,0,.6,.8,PI/2);
  for(const x of[-1.35,1.35])for(const z of[-1.35,1.35])B(.24,6.4,.24,x*.92,6.4,z*.92,DK);
  for(const y of[5.2,7.2])for(const q of[-1,1]){B(2.8,.14,.14,0,y,q*1.25,DK);B(.14,.14,2.8,q*1.25,y,0,DK)}
  for(const q of[-1,1]){B(3.5,.11,.11,0,6.2,q*1.3,DK,{rz:q*.75});B(.11,.11,3.5,q*1.3,6.2,0,DK,{rx:q*.75})}
  B(3.9,.22,3.9,0,9.55,0,'planks');for(const q of[-1,1]){B(3.9,.1,.1,0,10.6,q*1.9,DK);B(.1,.1,3.9,q*1.9,10.6,0,DK);for(let i=-3;i<=3;i++){B(.08,1,.08,i*.6,10.1,q*1.9,DK);B(.08,1,.08,q*1.9,10.1,i*.6,DK)}}
  for(const x of[-1.2,1.2])for(const z of[-1.2,1.2])B(.18,2.4,.18,x,10.8,z,DK);hip(3.8,3.8,12,1.7,'tilesClay');
  cyl(.22,.5,.62,0,11.35,0,0xc79a4b,12);B(1.7,.14,.14,0,11.75,0,DK);B(.07,.9,.07,0,14.1,0,0x2f2a26);B(.7,.4,.05,.36,14.3,0,0xa8403a);barrel(2.1,.6);barrel(2.1,-.4)
 },
 interior(R){const{W,D,box:B,cyl,glow,mat,rnd:hsh,PI,DK,WOOD,solid,lamp,stool,rug}=R,T=R.THREE,g=R.g;
  const hx=W/2,hz=D/2,IRON=0x2f2a26,RED=0xa8403a,ROPE=0xc9b183,BRASS=0xc79a4b,LINEN=0xe4dbc4,BLUE=0x4f6478,WATER=0x4f8fb0;
  const ring=(r,t,x,y,z,col,rx,ry)=>{const m=new T.Mesh(new T.TorusGeometry(r,t,6,16),mat(col));m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,0);g.add(m)};
  // the ladder up, in the middle of the back wall, through a hatch in the ceiling
  const lz=-hz+.4,a=-.186;
  for(const x of[-.3,.3])B(.08,2.86,.09,x,1.4,lz,WOOD,{rx:a});
  for(let i=0;i<9;i++){const y=.28+i*.29;B(.56,.05,.11,0,y,lz-(y-1.4)*.188,DK)}
  B(.95,.04,.8,0,2.75,-hz+.4,0x17110d);for(const s of[-1,1])B(.09,.09,.84,s*.5,2.72,-hz+.42,DK);B(1.09,.09,.09,0,2.72,-hz+.84,DK);
  solid(0,-hz+.35,.75,.7);
  // the bell rope beside it, red grip and a coiled tail
  cyl(.022,.022,1.8,.52,1.86,-hz+.5,ROPE,6);cyl(.055,.055,.46,.52,1.28,-hz+.5,RED,8);cyl(.022,.022,.3,.52,.9,-hz+.5,ROPE,6);
  B(.04,.16,.04,.52,.95,-hz+.04,IRON);B(.04,.04,.46,.52,.98,-hz+.27,IRON);ring(.09,.02,.52,.76,-hz+.5,ROPE);
  // the night lantern on its peg
  B(.05,.05,.18,-.52,1.82,-hz+.09,IRON);B(.18,.03,.18,-.52,1.72,-hz+.18,IRON);glow(.13,.2,.13,-.52,1.6,-hz+.18,0xffd27a);B(.18,.03,.18,-.52,1.48,-hz+.18,IRON);
  // stove in the right corner, pipe to the roof, kettle on top
  const sx=hx-.38,sz=-hz+.38;for(const s of[-1,1])for(const t of[-1,1])B(.06,.18,.06,sx+s*.17,.09,sz+t*.17,IRON);
  cyl(.27,.27,.62,sx,.48,sz,IRON,12);cyl(.3,.3,.06,sx,.82,sz,IRON,12);B(.22,.2,.04,sx,.45,sz+.26,0x17110d);glow(.16,.1,.03,sx,.43,sz+.28,0xff7a24);
  cyl(.075,.075,1.95,sx+.06,1.82,sz-.08,IRON,8);cyl(.1,.13,.17,sx-.08,.93,sz+.07,BRASS,10);B(.14,.03,.03,sx-.08,1.05,sz+.07,IRON);
  B(.8,.015,.8,sx,.008,sz,0x6c665e);solid(sx,sz,.62,.62);
  for(let i=0;i<5;i++)cyl(.07,.07,.42,hx-.24,.08+(i>2?.13:0),-hz+.95+(i>2?i-2.5:i)*.15,i%2?WOOD:0x6a4a2c,7,0,PI/2);solid(hx-.24,-hz+1.1,.44,.5);
  // fire buckets: a stand of them along the left wall and more on pegs above the window
  const bucket=(x,y,z,full)=>{cyl(.15,.12,.28,x,y+.14,z,RED,10);ring(.152,.014,x,y+.23,z,IRON,PI/2);cyl(.135,.135,.02,x,y+.275,z,full?WATER:0x17110d,10);ring(.13,.012,x,y+.28,z,IRON,0,PI/2)};
  const bx=-hx+.22;B(.4,.06,1.3,bx,.5,-1.15,DK);for(const z of[-1.76,-.54])B(.36,.5,.07,bx,.25,z,DK);
  for(let i=0;i<4;i++){bucket(bx,0,-1.62+i*.31,1);bucket(bx,.53,-1.62+i*.31,i%2)}solid(bx,-1.15,.44,1.34);
  B(.07,.09,3.4,-hx+.035,2.5,-.1,DK);for(let i=0;i<8;i++){const z=-1.6+i*.43;B(.16,.04,.04,-hx+.09,2.48,z,IRON);bucket(-hx+.17,2.06,z)}
  // long fire hooks racked on the right wall, a ladder pole and a coil of line
  for(const z of[-1.2,.1,1.4])for(const y of[2.1,2.4]){B(.2,.05,.06,hx-.1,y-.06,z,DK)}
  for(const[y,s]of[[2.1,1],[2.4,-1]]){const x=hx-.14;B(.05,.05,3.4,x,y,0,WOOD);B(.07,.07,.2,x,y,s*1.75,IRON);B(.06,.24,.05,x,y-.09,s*1.84,IRON);B(.06,.05,.16,x,y-.2,s*1.77,IRON)}
  for(let i=0;i<3;i++)ring(.2-i*.025,.025,hx-.05-i*.02,1.45-i*.02,-.95,ROPE,0,PI/2);B(.12,.05,.05,hx-.06,1.66,-.95,IRON);
  // the watcher's cot, front left, with his cloak and boots
  const cx=-hx+.4,cz=1.08;B(.76,.1,1.8,cx,.34,cz,DK);for(const s of[-1,1])for(const t of[-1,1])B(.08,.46,.08,cx+s*.34,.23,cz+t*.86,DK);
  B(.7,.14,1.7,cx,.45,cz,LINEN);B(.74,.08,1.1,cx,.54,cz-.27,BLUE);B(.74,.02,.14,cx,.58,cz+.22,LINEN);B(.52,.12,.32,cx,.57,cz+.62,0xf4efe4);solid(cx,cz,.78,1.82);
  B(.05,.06,.5,-hx+.025,1.78,1.45,DK);B(.1,.85,.42,-hx+.07,1.33,1.45,0x5a4a32);B(.14,.16,.3,-hx+.1,1.76,1.45,0x5a4a32);
  for(const z of[.62,.82]){B(.14,.26,.13,-hx+.9,.13,z,IRON);B(.22,.09,.13,-hx+.94,.045,z,IRON)}
  // supper table and the hour glass, front right
  const tx=hx-.45,tz=1.25;R.table(tx,tz,.7,.95,.76,WOOD);
  for(const y of[.775,1.035])cyl(.08,.08,.03,tx+.05,y,tz-.25,DK,8);cyl(.015,.06,.11,tx+.05,.845,tz-.25,BRASS,8);cyl(.06,.015,.11,tx+.05,.96,tz-.25,LINEN,8);for(const s of[-1,1])B(.015,.25,.015,tx+.05+s*.065,.905,tz-.25,DK);
  cyl(.13,.1,.05,tx-.08,.785,tz+.12,LINEN,10);B(.14,.07,.1,tx-.08,.84,tz+.12,0xb8803a);cyl(.055,.055,.13,tx+.17,.825,tz+.3,BRASS,8);
  B(.04,.5,.66,hx-.02,1.45,tz+.05,DK);for(let i=0;i<9;i++)B(.01,.15,.02,hx-.045,1.55-(i>4?.2:0),tz-.18+(i%5)*.09,LINEN);
  stool(hx-1.0,1.45);stool(1.15,-1.05);
  rug(0,.15,1.5,1.9,0x8a3e32);lamp(-.2,2.3,.45);
 }
});
