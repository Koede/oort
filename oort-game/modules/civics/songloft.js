// Song Loft: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'songloft',name:'Song Loft',pop:72,cost:130,hw:4.2,hd:3.4,
 line:'Candles, strings and a song going up into the rafters.',
 paint:{wall:0xc9a98a,floor:0x6a4630,beam:0x3b2c20,trim:0x8c3a2e},
 // outside: a tall gable turned to the street, a round window, a singing balcony over the door and a great lyre at the peak
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,glow,win,door,base,barrel,lantern,tm,mat,PI,DK,WOOD}=K;
  const WALL=0x8a4a6a,CREAM=0xe4dbc4,GOLD=0xd9a640,EAVE=3.2,RISE=2.7;
  base(hw*2,hd*2);B(hw*2,EAVE,hd*2,0,EAVE/2+.1,0,WALL);B(hw*2+.1,.6,hd*2+.1,0,.4,0,'stone');
  const top=EAVE+.1,half=hw,a=Math.atan2(RISE,half),len=Math.hypot(half,RISE)+.55;
  // the gable ends, front and back
  for(const s of[-1,1]){const Z=s*hd,G=new T.BufferGeometry(),P=s>0?[-hw,top,Z,hw,top,Z,0,top+RISE,Z]:[hw,top,Z,-hw,top,Z,0,top+RISE,Z];
   G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('uv',new T.Float32BufferAttribute([0,0,3,0,1.5,1],2));G.computeVertexNormals();g.add(new T.Mesh(G,mat(WALL)))}
  for(const q of[-1,1]){B(len,.16,hd*2+.8,q*(half/2+.18),top+RISE/2,0,'tilesTeal',{rz:-q*a});
   for(const z of[-hd-.42,hd+.42])B(len,.2,.12,q*(half/2+.18),top+RISE/2+.02,z,CREAM,{rz:-q*a})}
  B(.34,.22,hd*2+1,0,top+RISE+.16,0,DK);
  // the round window: gold rim, spokes, lit at night
  const wy=top+1.0;cyl(.86,.86,.1,0,wy,hd+.05,GOLD,20,PI/2);
  K.win(0,wy,hd+.06,.95,.95,0);
  for(let i=0;i<8;i++){const r=i*PI/4;B(.34,.09,.1,Math.cos(r)*.64,wy+Math.sin(r)*.64,hd+.16,CREAM,{rz:r})}
  // the lyre on the peak
  const ly=top+RISE+.3;B(.7,.16,.2,0,ly+.08,hd+.3,GOLD);
  for(const q of[-1,1]){B(.13,.6,.13,q*.36,ly+.42,hd+.3,GOLD,{rz:-q*.4});B(.13,.6,.13,q*.42,ly+.95,hd+.3,GOLD,{rz:q*.28})}
  B(.9,.1,.12,0,ly+1.04,hd+.3,GOLD);for(const x of[-.18,0,.18])B(.03,.92,.03,x,ly+.58,hd+.3,CREAM);
  // the balcony over the door, two shuttered doors onto it
  B(4.4,.16,1.0,0,2.45,hd+.45,WOOD);for(const x of[-2.0,2.0])B(.16,2.35,.16,x,1.25,hd+.85,DK);
  B(4.4,.09,.09,0,3.2,hd+.9,CREAM);for(let i=0;i<=14;i++)B(.07,.7,.07,-2.14+i*.306,2.85,hd+.9,CREAM);
  for(const q of[-1,1])B(.09,.09,.95,q*2.16,3.2,hd+.45,CREAM);
  for(const x of[-1.35,1.35]){B(.8,.82,.08,x,2.93,hd+.04,DK);for(const q of[-1,1])B(.32,.72,.05,x+q*.18,2.91,hd+.09,0x3a7f78)}
  // bunting under the balcony
  for(let i=0;i<13;i++)B(.2,.24,.03,-1.8+i*.3,2.22-((i%4===1||i%4===2)?.06:0),hd+.93,[GOLD,CREAM,0x3a7f78][i%3],{rz:PI/4});
  door(0,hd,1.5,2.05);
  for(const x of[-2.9,2.9]){win(x,1.55,hd+.05,.7,1.3);lantern(x*.55,1.85,hd+.3,0xffb04a)}
  for(const s of[-1,1])for(const z of[-1.7,0,1.7])win(s*(hw+.05),1.8,z,.6,1.5,s*PI/2);
  // a drum and a bench for the players by the door
  cyl(.36,.36,.55,-3.3,.38,hd+.6,0x9a4a2c,12);cyl(.38,.38,.06,-3.3,.68,hd+.6,CREAM,12);
  B(1.3,.09,.36,3.1,.5,hd+.55,WOOD);for(const q of[-1,1])B(.1,.45,.3,3.1+q*.5,.23,hd+.55,DK)
 },
 interior(R){const{THREE:T,g,W,D,box:B,cyl,glow,mat,rnd:hsh,PI,DK,WOOD,solid,lamp}=R;
  const hx=W/2,hz=D/2,z0=-hz,GOLD=0xd9a640,CREAM=0xe4dbc4,CURT=0x8c3a2e,FOLD=0x74302a,BOARD=0x9a7446,IRON=0x2f2a26,FLAME=0xffd27a,TEAL=0x3a7f78;
  const ring=(r,t,x,y,z,col,arc,rz)=>{const m=new T.Mesh(new T.TorusGeometry(r,t,6,20,arc),mat(col));m.position.set(x,y,z);if(rz)m.rotation.z=rz;g.add(m)};
  const candle=(x,y,z,h)=>{h=h||.16;cyl(.03,.03,h,x,y+h/2,z,CREAM,7);glow(.035,.07,.035,x,y+h+.045,z,FLAME)};
  // the stage
  const sw=Math.min(W-1.7,4.6),sd=1.55,SH=.3,sz=z0+sd/2;B(sw,SH-.05,sd,0,(SH-.05)/2,sz,DK);B(sw+.08,.05,sd+.08,0,SH-.025,sz,BOARD);
  for(let i=1;i<7;i++)B(sw,.006,.02,0,SH+.002,z0+i*.22,DK);solid(0,sz,sw+.08,sd+.08);
  // focal point: a red curtain between the windows, drawn back, a gold sun above the players
  B(1.9,2.3,.04,0,SH+1.15,z0+.04,CURT);for(let i=-4;i<=4;i++)B(.09,2.3,.05,i*.21,SH+1.15,z0+.07,FOLD);
  for(const q of[-1,1]){B(.2,2.3,.14,q*1.02,SH+1.15,z0+.1,CURT);B(.26,.09,.18,q*1.02,1.15,z0+.11,GOLD)}
  B(2.4,.26,.14,0,2.66,z0+.1,CURT);for(let i=0;i<9;i++)B(.17,.17,.06,-1.04+i*.26,2.52,z0+.14,GOLD,{rz:PI/4});
  cyl(.24,.24,.05,0,1.95,z0+.12,GOLD,16,PI/2);for(let i=0;i<12;i++){const r=i*PI/6;B(i%2?.14:.22,.04,.03,Math.cos(r)*.4,1.95+Math.sin(r)*.4,z0+.12,GOLD,{rz:r})}
  // harp, standing on the left of the stage
  const ax=-1.15,az=z0+.75;B(.4,.08,.26,ax+.05,SH+.04,az,DK);B(.08,1.35,.09,ax-.3,SH+.72,az,GOLD);
  B(.17,1.25,.14,ax+.13,SH+.62,az,WOOD,{rz:.58});B(.82,.09,.1,ax+.01,SH+1.32,az,GOLD,{rz:-.12});
  for(let i=0;i<6;i++){const x=ax-.21+i*.09,h=1.2-i*.17;B(.012,h,.012,x,SH+1.29-i*.012-h/2,az,CREAM)}
  // a great drum on the right with its sticks, a tambourine beside it
  cyl(.3,.34,.5,1.3,SH+.25,z0+.6,CURT,14);cyl(.32,.32,.05,1.3,SH+.52,z0+.6,CREAM,14);for(const y of[.05,.47])ring(.33,.015,1.3,SH+y,z0+.6,GOLD);
  g.children.slice(-2).forEach(m=>m.rotation.x=PI/2);
  for(const q of[-1,1])B(.4,.025,.025,1.3,SH+.56,z0+.6+q*.06,WOOD,{ry:q*.5});
  // the singer's stool, the lute across it, and a music stand
  cyl(.19,.19,.07,.45,SH+.42,z0+.7,WOOD,10);cyl(.05,.09,.4,.45,SH+.2,z0+.7,DK,6);
  const belly=(x,y,z,s)=>{cyl(.2*s,.2*s,.11,x,y,z,BOARD,14,PI/2);cyl(.06*s,.06*s,.12,x,y,z,DK,10,PI/2)};
  belly(.4,SH+.65,z0+.72,1);B(.07,.48,.05,.57,SH+.98,z0+.72,DK,{rz:-.5});B(.15,.07,.06,.71,SH+1.19,z0+.72,WOOD,{rz:-.5});
  B(.04,.95,.04,-.35,SH+.47,z0+1.15,IRON);B(.3,.025,.3,-.35,SH+.015,z0+1.15,IRON);B(.46,.32,.03,-.35,SH+1.05,z0+1.15,DK,{rx:-.4});B(.38,.25,.02,-.35,SH+1.06,z0+1.175,CREAM,{rx:-.4});
  // footlights along the front of the stage
  for(let i=0;i<8;i++){const x=-sw/2+.25+i*(sw-.5)/7;cyl(.08,.06,.04,x,SH+.02,z0+sd-.12,GOLD,8);candle(x,SH+.03,z0+sd-.12,.1)}
  // tall candle stands at the stage corners
  for(const q of[-1,1]){const x=q*Math.min(hx-.35,sw/2+.35),z=z0+1.2;cyl(.2,.22,.05,x,.025,z,IRON,10);cyl(.03,.03,1.4,x,.72,z,IRON,8);B(.46,.04,.05,x,1.4,z,IRON);
   for(const d of[-.2,0,.2])candle(x+d,d?1.42:1.47,z,.18);solid(x,z,.46,.4)}
  // spare instruments hung on the side walls
  for(const s of[-1,1]){const x=s*(hx-.08),z=-1.35;
   cyl(.24,.24,.1,x,1.55,z,BOARD,14,0,PI/2);cyl(.07,.07,.11,x,1.55,z,DK,10,0,PI/2);B(.06,.55,.08,x,2.02,z,DK);B(.07,.09,.16,x,2.32,z,WOOD);
   B(.05,.05,.7,x,1.9,1.35,WOOD);for(let i=0;i<4;i++)B(.04,.5-i*.07,.04,x-s*.02,1.63+i*.035,1.1+i*.17,i%2?BOARD:GOLD);
   ring(.19,.035,x,1.35,1.95,WOOD);g.children[g.children.length-1].rotation.y=PI/2;cyl(.16,.16,.02,x,1.35,1.95,CREAM,14,0,PI/2)}
  // benches for the listeners, two blocks with an aisle up the middle, some cushioned
  const bl=Math.min(1.9,hx-1.35),front=z0+sd+.8,rows=Math.max(2,Math.min(4,Math.floor((hz-1.78-front)/.85)+1));
  for(let r=0;r<rows;r++)for(const s of[-1,1]){const z=front+r*.85,x=s*(.65+bl/2);R.bench(x,z,bl,0);
   for(let i=0;i<3;i++)if(hsh(r,i,s+3)>.45)B(.36,.07,.3,x-bl/2+.3+i*(bl-.6)/2,.525,z,[CURT,TEAL,GOLD][(r+i)%3])}
  // a runner down the aisle, a hat left for coins
  B(.9,.012,D-sd-.5,0,.008,(z0+sd+hz)/2+.05,GOLD);B(.72,.012,D-sd-.55,0,.018,(z0+sd+hz)/2+.05,CURT);
  cyl(.2,.2,.02,-.3,.035,z0+sd+.25,DK,12);cyl(.11,.13,.1,-.3,.09,z0+sd+.25,DK,10);for(let i=0;i<4;i++)cyl(.03,.03,.012,-.36+i*.04,.147,z0+sd+.22+(i%2)*.06,GOLD,8);
  // a side table by the door with cups and a candle for the interval
  R.table(-hx+.4,hz-.55,.6,.9,.74,WOOD);for(let i=0;i<3;i++)cyl(.05,.04,.11,-hx+.3+(i%2)*.2,.8,hz-.8+i*.18,0x9a4a2c,8);cyl(.09,.12,.26,-hx+.45,.87,hz-.3,0x9a4a2c,8);candle(-hx+.3,.76,hz-.28,.2);
  R.barrelAt(hx-.42,hz-.45);candle(hx-.42,.9,hz-.45,.18);
  // a wheel of candles overhead
  const cy=2.35,cz=front+.3;B(.03,R.H-cy,.03,0,(R.H+cy)/2,cz,IRON);ring(.5,.025,0,cy,cz,IRON);g.children[g.children.length-1].rotation.x=PI/2;
  B(1,.025,.025,0,cy,cz,IRON);B(.025,.025,1,0,cy,cz,IRON);for(let i=0;i<8;i++)candle(Math.cos(i*PI/4)*.5,cy,cz+Math.sin(i*PI/4)*.5,.12);
 }
});
