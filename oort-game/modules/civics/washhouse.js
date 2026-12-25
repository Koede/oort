// Washhouse: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'washhouse',name:'Washhouse',pop:18,cost:50,hw:4.0,hd:3.0,
 line:'Linen, stone tubs and all the news of the town.',
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*2,hd*2);B(hw*2,.2,hd*2,0,.2,0,'stone',{tint:0xd8d4cb});
  for(const x of[-hw+.2,0,hw-.2])for(const z of[-hd+.2,hd-.2])B(.3,2.6,.3,x,1.6,z,'stone');
  B(hw*2,2.2,.3,0,1.4,-hd+.15,'stone');gable(hw*2,hd*2,2.95,1.5,'tilesClay','planks');
  for(const x of[-2,2]){for(const q of[-1,1]){B(2.6,.7,.22,x,.65,q*.8,'stone');B(.22,.7,1.6,x+q*1.2,.65,0,'stone')}B(2.3,.06,1.5,x,.85,0,0x4f8fb0)}
  for(const x of[hw+1.3,hw+4.1])B(.12,2.3,.12,x,1.15,.6,DK);B(2.8,.03,.03,hw+2.7,2.2,.6,0x8a7a5a);
  for(let i=0;i<4;i++)B(.48,.7+hsh(i,7,1)*.4,.04,hw+1.75+i*.63,1.78,.6,[0xf4efe4,0x9db4c8,0xf1ead8,0xc97a62][i]);barrel(-hw-.6,hd-.5)
 },
 interior(R){const{THREE:T,g,W,D,box:B,cyl,glow,mat,rnd:hsh,PI,DK,WOOD,solid,shelf,lamp}=R;
  const hx=W/2,hz=D/2,STONE=0x969288,SLAB=0x6c665e,COPPER=0xb8693a,WATER=0x4f8fb0,LINEN=0xf4efe4,BLUE=0x9db4c8,RED=0xc97a62,WICK=0xa8824e,IRON=0x2f2a26;
  const ring=(r,t,x,y,z,col)=>{const m=new T.Mesh(new T.TorusGeometry(r,t,6,18),mat(col));m.position.set(x,y,z);m.rotation.x=PI/2;g.add(m)};
  // the copper: the middle of the back wall, fire under it and a flue to the beams
  const cz=-hz+.55;B(1.6,.7,1.0,0,.35,cz,'stone');B(1.72,.1,1.1,0,.75,cz,SLAB);
  B(.66,.46,.06,0,.29,cz+.51,0x241812);for(const[x,w,h,c]of[[-.15,.18,.22,0xff7a24],[.04,.22,.34,0xff9a30],[.2,.14,.18,0xffc04a]])glow(w,h,.04,x,.08+h/2,cz+.55,c);
  for(const x of[-.22,0,.22])B(.04,.46,.04,x,.29,cz+.58,IRON);
  cyl(.58,.5,.55,0,1.07,cz,COPPER,16);ring(.59,.05,0,1.35,cz,0xd08a52);cyl(.52,.52,.02,0,1.36,cz,0xcfe0e4,16);
  for(let i=0;i<9;i++)cyl(.07,.09,.07,-.3+hsh(i,1,2)*.6,1.39,cz-.25+hsh(i,2,2)*.5,LINEN,7);
  B(.05,1.0,.05,.22,1.68,cz+.05,WOOD,{rz:-.35});
  B(1.3,.14,.5,0,2.2,-hz+.26,SLAB);B(.6,.6,.36,0,2.52,-hz+.19,'stone');
  solid(0,cz,1.72,1.1);
  // split wood beside the fire
  for(let i=0;i<6;i++){const row=i<3?0:i<5?1:2,u=row===0?i:row===1?i-3+.5:1;cyl(.09,.09,.55,1.06+u*.19,.09+row*.16,-hz+.34,i%2?WOOD:0x6a4a2c,7,PI/2)}solid(1.25,-hz+.34,.6,.6);
  // stone tubs along the left wall, each with its washboard
  const tub=(x,z,w,d)=>{B(w,.18,d,x,.09,z,SLAB);for(const q of[-1,1]){B(.12,.62,d,x+q*(w/2-.06),.31,z,'stone');B(w-.24,.62,.12,x,.31,z+q*(d/2-.06),'stone')}
   B(w-.22,.04,d-.22,x,.48,z,WATER);solid(x,z,w,d)};
  const board=(x,y,z,rz)=>{const q=new T.Group();q.position.set(x,y,z);q.rotation.z=rz;g.add(q);const b=BTINN.kit.box;for(const s of[-1,1])b(q,.06,.66,.06,0,0,s*.2,WOOD);b(q,.03,.4,.36,0,.02,0,0xb9bfc2);for(let i=0;i<5;i++)b(q,.03,.025,.36,.025,-.14+i*.08,0,0x7d868a);b(q,.06,.1,.46,0,.28,0,WOOD)};
  const tx=-hx+.5;tub(tx,-1.5,.9,1.3);tub(tx,1.2,.9,1.3);
  board(tx+.12,.68,-1.6,.42);board(tx+.12,.68,1.3,.42);
  for(const[z,c]of[[-1.2,BLUE],[.85,RED],[1.55,LINEN]]){B(.3,.07,.24,tx-.1,.52,z,c,{ry:z});B(.16,.3,.22,tx+.47,.56,z,c)}
  B(.55,.04,1.0,tx+.8,.03,-1.5,WOOD);B(.55,.04,1.0,tx+.8,.03,1.2,WOOD);for(const z of[-1.5,1.2])for(let i=-3;i<=3;i++)B(.55,.02,.04,tx+.8,.058,z+i*.14,DK);
  // buckets
  const bucket=(x,z)=>{cyl(.19,.15,.34,x,.17,z,WOOD,10);ring(.19,.015,x,.3,z,IRON);cyl(.17,.17,.02,x,.335,z,WATER,10);solid(x,z,.4,.4)};
  bucket(-1.2,-hz+.35);bucket(-hx+.35,-.25);
  // linen shelves and the folding table on the right
  shelf(hx-.18,-1.6,1.5,-PI/2,[LINEN,BLUE,LINEN,RED]);
  const fx=hx-.5,fz=1.35;R.table(fx,fz,.9,1.5,.82,WOOD);
  for(const[dz,n,c]of[[-.45,4,LINEN],[-.02,3,BLUE]])for(let i=0;i<n;i++)B(.5-i*.02,.06,.34,fx,.85+i*.062,fz+dz,i%2?LINEN:c);
  B(.16,.1,.26,fx-.1,.87,fz+.45,IRON);B(.05,.06,.16,fx-.1,.97,fz+.45,WOOD);
  // wicker baskets heaped with washing
  const basket=(x,z,c)=>{cyl(.32,.24,.36,x,.18,z,WICK,10);ring(.32,.03,x,.36,z,0x7a5a38);ring(.28,.02,x,.18,z,0x7a5a38);
   for(let i=0;i<5;i++)cyl(.08,.15,.14,x-.13+hsh(i,x*9|0,3)*.26,.38+i*.015,z-.13+hsh(i,z*9|0,4)*.26,i%3?c:LINEN,7);solid(x,z,.62,.62)};
  basket(hx-.4,-.45,BLUE);basket(1.55,-hz+1.05,RED);basket(-hx+.4,hz-.35,LINEN);
  // drying lines, front to back over each side, pegged full
  for(const[x,s]of[[-hx+1.25,1],[hx-1.4,2]]){B(.025,.025,D,x,2.5,0,0x8a7a5a);
   for(let i=0;i<4;i++){const z=-hz+.8+i*1.15,h=.42+hsh(i,s,5)*.28,w=.6+hsh(i,s,6)*.3,c=[LINEN,BLUE,LINEN,RED][(i+s)%4];
    B(.03,h,w,x,2.49-h/2,z,c);for(const q of[-1,1])B(.05,.09,.05,x,2.5,z+q*(w/2-.07),DK)}}
  // soap and a besom by the door, wet flags in the middle
  // wet boards draining to a grate
  for(const[x,z,r]of[[-.7,-.55,.42],[-.35,-.2,.3],[.75,.85,.34],[-1.7,1.25,.28]])cyl(r,r,.008,x,.006+r*.004,z,0x7d8a8e,11);
  B(.5,.016,.5,0,.012,.35,SLAB);for(let i=-2;i<=2;i++)B(.04,.012,.4,i*.085,.024,.35,IRON);
  // a heap of washing waiting its turn, front left
  for(let i=0;i<9;i++)B(.42,.11,.34,-1.95+hsh(i,3,9)*.5,.07+i*.028,hz-.5+hsh(i,4,9)*.16,[LINEN,BLUE,RED,LINEN][i%4],{ry:hsh(i,5,9)*3,rz:(hsh(i,6,9)-.5)*.3});solid(-1.7,hz-.42,.95,.7);
  B(.04,1.4,.04,hx-.14,.76,hz-.14,WOOD,{rz:-.08,rx:.08});cyl(.06,.16,.34,hx-.2,.17,hz-.2,0xc9b183,8);
  B(.9,.05,.18,-1.9,1.5,-hz+.09,WOOD);for(let i=0;i<4;i++)B(.13,.09,.11,-2.2+i*.2,1.58,-hz+.09,i%2?0xe8d27a:LINEN);
  lamp(1.15,2.35,-.5);
 }
});
