// Lime Kiln: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'limekiln',name:'Lime Kiln',pop:14,cost:40,hw:3.2,hd:3.0,
 line:'Lime for mortar and limewash is burnt here.',
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*2,hd*2);cyl(1.5,2.2,4.2,-.5,2.2,-.4,'stone',14);for(const y of[1.3,3.1])cyl(2.0-(y-1.3)*.2,2.05-(y-1.3)*.2,.16,-.5,y,-.4,0x5b5249,14);
  cyl(1.65,1.65,.3,-.5,4.4,-.4,0x6c665e,14);cyl(.55,.75,1.1,-.5,5.05,-.4,'stone',10);
  B(1.3,1.5,.5,-.5,.85,1.55,0x5b5249);B(.8,.9,.1,-.5,.7,1.84,0x241812);const f=new T.Mesh(new T.BoxGeometry(.6,.45,.06),new T.MeshBasicMaterial({color:0xff7a24}));f.position.set(-.5,.5,1.9);g.add(f);
  for(const[x,z,r]of[[2.1,1.3,.95],[2.5,-.4,.7]])cyl(.05,r,r,x,.1+r/2,z,0xf1efe6,12);for(let i=0;i<9;i++)B(.55,.4,.45,-2.6+(i%3)*.15,.3+(i/3|0)*.4,-1+(i%3)*.6,i%2?0x969288:0x87837a);
  B(.9,.5,.6,1.3,.45,2.3,WOOD);cyl(.24,.24,.12,1.3,.24,2.68,DK,10,PI/2)
 },
 interior(R){const{THREE:T,g,W,D,box:B,cyl,glow,rnd:hsh,PI,DK,WOOD,solid,shelf,lamp}=R;
  const hx=W/2,hz=D/2,STONE=0x969288,SLAB=0x6c665e,SOOT=0x241812,ROCK=0x87837a,CHALK=0xb9b4a6,LIME=0xf1efe6,IRON=0x2f2a26,SACK=0xc9b183,RED=0x9a2a06,ORANGE=0xb84a08,YELLOW=0xc87410,DUST=0xa89478;
  // the kiln mouth: the whole middle of the back wall, stone jambs, a stepped arch and the fire behind iron bars
  const z0=-hz;B(2.1,.22,.85,0,.11,z0+.42,SLAB);
  for(const q of[-1,1])B(.42,1.5,.6,q*.82,.95,z0+.3,'stone');
  B(2.06,.34,.62,0,1.87,z0+.31,'stone');B(1.6,.3,.54,0,2.18,z0+.27,'stone');B(1.0,.5,.46,0,2.56,z0+.23,'stone');
  for(const q of[-1,1])B(.34,.34,.6,q*.5,1.58,z0+.31,'stone',{rz:PI/4});
  B(.3,.36,.66,0,1.86,z0+.33,SLAB);
  B(1.24,1.48,.08,0,.96,z0+.05,SOOT);
  glow(1.1,.16,.3,0,.3,z0+.3,RED);
  for(let i=0;i<9;i++){const x=-.45+i*.112,h=.25+hsh(i,2,8)*.6*(1-Math.abs(x));glow(.14,h,.08,x,.34+h/2,z0+.14+(i%2)*.09,[RED,ORANGE,YELLOW][i%3])}
  for(let i=0;i<8;i++)B(.2,.16,.2,-.44+i*.125,.42+hsh(i,3,8)*.08,z0+.42,i%3?CHALK:SOOT,{ry:i,rz:hsh(i,4,8)});
  for(const x of[-.36,0,.36])B(.045,1.2,.045,x,.82,z0+.57,IRON);B(1.24,.05,.05,0,1.05,z0+.57,IRON);
  solid(0,z0+.43,2.1,.86);
  // the fire door, swung open, and a poker and long rake beside it
  B(.07,1.0,.6,-1.1,.82,z0+.72,IRON,{ry:-.25});for(const y of[.5,1.14])B(.09,.07,.62,-1.1,y,z0+.72,SLAB,{ry:-.25});
  // a heap of lumps: rows stacked into a mound
  const heap=(cx,cz,rx,rz,h,cols,seed)=>{for(let i=0;i<46;i++){const a=hsh(i,seed,1)*6.283,r=Math.sqrt(hsh(i,seed,2)),s=.17+hsh(i,seed,3)*.15;
     B(s,s*.8,s,cx+Math.cos(a)*r*(rx-.15),s*.3+(1-r)*h*hsh(i,seed,4)**.4,cz+Math.sin(a)*r*(rz-.15),cols[i%cols.length],{rx:hsh(i,seed,5),ry:hsh(i,seed,6)*3,rz:hsh(i,seed,7)})}
   cyl(.12,Math.min(rx,rz)*.8,h*.75,cx,h*.375,cz,cols[0],7);solid(cx,cz,rx*2,rz*2)};
  // raw limestone on the left, burnt white lime on the right
  heap(-hx+.75,-hz+.8,.7,.75,.8,[ROCK,STONE,SLAB],11);
  heap(-hx+.55,-hz+2.15,.5,.5,.45,[STONE,ROCK],23);
  const cone=(x,z,r,h)=>{cyl(.04,r,h,x,h/2,z,LIME,11);for(let i=0;i<9;i++){const a=i*.74;B(.12,.09,.12,x+Math.cos(a)*r*.92,.04,z+Math.sin(a)*r*.92,LIME,{ry:a*2})}solid(x,z,r*1.8,r*1.8)};
  cone(hx-.75,-hz+.75,.7,.95);cone(hx-.55,-hz+1.85,.45,.55);
  B(.05,.9,.05,hx-.72,1.0,-hz+1.0,WOOD,{rz:.5,rx:.25});
  // shovels and a rake leaning on the back wall between heap and kiln
  const shovel=(x,blade)=>{B(.05,1.35,.05,x,.83,z0+.2,WOOD,{rx:-.18});B(.2,.05,.05,x,1.49,z0+.09,WOOD);B(.24,.3,.04,x,.16,z0+.33,blade,{rx:-.18})};
  shovel(1.3,IRON);shovel(1.62,SLAB);
  B(.05,1.7,.05,-1.38,.87,z0+.16,WOOD,{rx:-.12});B(.4,.07,.08,-1.38,.05,z0+.27,IRON);for(let i=0;i<5;i++)B(.035,.1,.04,-1.54+i*.08,.01+.04,z0+.33,IRON);
  // slaking trough along the left wall: milky lime, a stirring paddle
  const tx=-hx+.45,tz=.85;B(.8,.12,1.5,tx,.06,tz,DK);for(const q of[-1,1]){B(.09,.5,1.5,tx+q*.36,.31,tz,WOOD);B(.64,.5,.09,tx,.31,tz+q*.7,WOOD);B(.84,.06,.07,tx,.4,tz+q*.5,IRON)}
  B(.64,.04,1.32,tx,.45,tz,LIME);for(let i=0;i<5;i++)cyl(.04,.06,.04,tx-.2+hsh(i,1,4)*.4,.48,tz-.5+hsh(i,2,4),CHALK,7);
  B(.05,1.1,.05,tx+.18,.85,tz+.2,WOOD,{rz:-.45});solid(tx,tz,.82,1.5);
  R.barrelAt(-hx+.42,hz-.45);cyl(.3,.3,.02,-hx+.42,.92,hz-.45,0x4f8fb0,10);
  // filled sacks waiting for the cart, front right
  for(const[x,z]of[[hx-.35,hz-.4],[hx-.85,hz-.35],[hx-.4,hz-.9]]){R.sack(x,z,SACK);B(.16,.04,.16,x,.63,z,LIME)}
  B(.34,.55,.2,hx-.62,.68,hz-.62,SACK,{rz:.5,ry:.6});
  // the burner's bench on the right wall, with his supper and jug
  R.bench(hx-.24,.25,1.4,PI/2);cyl(.09,.11,.22,hx-.24,.6,-.2,0x9a4a2c,8);cyl(.13,.13,.03,hx-.24,.505,.2,WOOD,10);B(.16,.08,.12,hx-.24,.56,.2,0xb8864e);
  B(.3,.06,.5,hx-.24,.52,.65,0x5a6a7a);
  // his coat, hat and leather apron on pegs, tally board chalked with loads
  B(.08,.08,1.4,hx-.04,2.3,.9,DK);B(.1,.8,.45,hx-.07,1.9,.55,0x5a6a7a);B(.09,.66,.34,hx-.07,1.95,1.15,0x6a4a2c);cyl(.2,.2,.05,hx-.08,2.4,1.45,SACK,10,0,PI/2);
  B(.05,.62,.9,-hx+.03,2.3,-.95,SOOT);for(let i=0;i<13;i++)B(.02,.18,.025,-hx+.065,2.42-(i/7|0)*.25,-1.3+(i%7)*.11,LIME,{rx:i%5===4?1.1:0});
  // split fuel wood stacked between the bench and the sacks
  for(let i=0;i<9;i++){const row=i<4?0:i<7?1:2,u=row===0?i:row===1?i-4+.5:i-7+1;cyl(.09,.09,.55,hx-.68+u*.18,.09+row*.16,1.35,i%2?WOOD:0x6a4a2c,7,PI/2)}solid(hx-.41,1.35,.72,.55);
  // spilt lime and tracked dust on the floor
  for(const[x,z,r]of[[1.3,-hz+1.5,.42],[1.0,-hz+1.9,.2],[-.6,-.1,.16],[.4,.5,.13],[.15,1.1,.1]])cyl(r,r,.008,x,.006+r*.006,z,DUST,9);
  lamp(-1.3,2.25,.2);lamp(1.5,2.25,-.4);
 }
});
