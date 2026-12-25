// Tea House: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'teahouse',name:'Tea House',pop:24,cost:60,hw:3.6,hd:3.6,
 line:'Low tables, red lanterns and quiet talk.',
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*2,hd*2);B(hw*2,.3,hd*2,0,.25,0,'planks');B(2.4,.14,.8,0,.12,hd+.6,'planks');
  for(const x of[-1,0,1])for(const z of[-1,0,1])if(x||z)B(.2,2.7,.2,x*(hw-.3),1.75,z*(hd-.3),0x8c3a2e);
  B(hw*2-.4,.22,.22,0,3.1,hd-.3,0x8c3a2e);B(hw*2-.4,.22,.22,0,3.1,-hd+.3,0x8c3a2e);for(const q of[-1,1])B(.22,.22,hd*2-.4,q*(hw-.3),3.1,0,0x8c3a2e);
  hip(hw*2+1.5,hd*2+1.5,3.15,1.7,'tilesTeal');hip(hw,hd,4.75,1.1,'tilesTeal');B(hw*.7,.6,hd*.7,0,4.5,0,0x8c3a2e);cyl(.05,.14,.7,0,6.1,0,0xc79a4b,8);
  B(hw*2-.6,1.9,.14,0,1.35,-hd+.3,'plaster');win(-1.5,1.7,-hd+.4,1.1,.9);win(1.5,1.7,-hd+.4,1.1,.9);
  for(const[x,z]of[[-1.6,.2],[1.6,.2],[0,-1.6]]){cyl(.62,.62,.1,x,.85,z,0x6a4a2c,12);cyl(.1,.1,.45,x,.6,z,DK,6);for(const q of[-1,1])B(.55,.16,.55,x+q*.95,.5,z,0xb4563a);cyl(.1,.13,.18,x,1,z,0xe4dbc4,8)}
  for(const x of[-2.2,-.75,.75,2.2])lantern(x,2.6,hd+.25,0xff6a3a)
 },
 interior(R){const{THREE:T,g,W,D,box:B,cyl,mat,rnd:hsh,PI,DK,WOOD,solid,shelf,rug}=R;
  const hx=W/2,hz=D/2,RED=0x8c3a2e,CUSH=0xb4563a,INDIGO=0x3f5a78,CREAM=0xe4dbc4,MATW=0xc2b27a,IRON=0x2f2a26,LEAF=0x5f7a3c,BRASS=0xc79a4b,LACQ=0x6a3a28,PINK=0xe79aa6;
  const lit=(col,em)=>mat(col,{emissive:em});
  const mesh=(geo,m,x,y,z)=>{const q=new T.Mesh(geo,m);q.position.set(x,y,z);g.add(q);return q};
  // the alcove: middle of the back wall, between the windows. Posts, lintel, a mountain scroll and a flowering branch
  B(2.1,.14,.55,0,.07,-hz+.28,LACQ);solid(0,-hz+.28,2.1,.55);
  for(const q of[-1,1])B(.1,2.3,.12,q*1.0,1.15,-hz+.07,RED);B(2.2,.12,.16,0,2.34,-hz+.09,RED);
  B(.76,1.45,.02,.2,1.38,-hz+.02,CUSH);B(.64,1.25,.02,.2,1.38,-hz+.035,CREAM);
  for(const y of[2.12,.64])cyl(.03,.03,.86,.2,y,-hz+.05,DK,6,0,PI/2);
  for(const[x,y,r,c]of[[.1,1.12,.24,INDIGO],[.34,1.03,.17,IRON]]){const m=mesh(new T.ConeGeometry(r,r*1.5,3),mat(c),x,y,-hz+.055);m.scale.z=.04}
  mesh(new T.CircleGeometry(.09,14),mat(CUSH),.34,1.74,-hz+.052);
  cyl(.07,.14,.36,-.55,.32,-hz+.3,INDIGO,10);cyl(.09,.06,.08,-.55,.54,-hz+.3,INDIGO,10);
  for(const[dx,y,len,a]of[[0,.82,.55,.12],[-.14,1.0,.4,.8],[.12,.98,.36,-.7]])B(.025,len,.025,-.55+dx,y,-hz+.27,DK,{rz:a});
  for(let i=0;i<11;i++)B(.06,.06,.05,-.84+hsh(i,2,3)*.6,.9+hsh(i,4,5)*.42,-hz+.28,PINK,{rz:hsh(i,6,7)*2});
  cyl(.1,.07,.09,.72,.19,-hz+.3,BRASS,10);
  // tea shelves in the back corners and down the side walls: jars, caddies and cups
  for(const q of[-1,1]){shelf(q*(hx-.57),-hz+.18,1.05,0,[INDIGO,CREAM,LEAF,LACQ]);
   shelf(q*(hx-.18),-1.55,1.3,-q*PI/2,[LEAF,LACQ,CREAM,INDIGO]);
   for(let i=0;i<3;i++)cyl(.11,.13,.24,q*(hx-.2),2.02,-1.95+i*.4,[INDIGO,LEAF,LACQ][i],10)}
  // the brazier and its iron kettle on a stone slab
  const bz=-1.15;rug(0,bz,1.25,1.25,0x8b8476,DK);
  cyl(.38,.28,.3,0,.2,bz,IRON,14);cyl(.42,.42,.06,0,.37,bz,BRASS,14);
  for(let i=0;i<9;i++){const a=i*2.4,r=.08+hsh(i,8,1)*.24;mesh(new T.BoxGeometry(.1,.08,.1),lit(i%3?0xff7a24:0xffc04a,i%3?0xff7a24:0xffc04a),Math.cos(a)*r,.41,bz+Math.sin(a)*r)}
  for(const q of[-1,1])B(.04,.16,.04,q*.2,.48,bz,IRON);
  cyl(.2,.24,.24,0,.66,bz,IRON,14);cyl(.11,.2,.07,0,.815,bz,IRON,14);cyl(.03,.04,.05,0,.875,bz,BRASS,8);
  cyl(.025,.05,.28,.27,.73,bz,IRON,8,0,-.9);
  for(const q of[-1,1])B(.025,.2,.025,q*.15,.9,bz,IRON,{rz:q*.25});B(.27,.035,.035,0,1.0,bz,WOOD);
  for(const[x,y,s]of[[.42,.95,.07],[.46,1.1,.1],[.4,1.28,.12]])mesh(new T.SphereGeometry(s,7,5),mat(0xf4efe4,{transparent:true,opacity:.35,depthWrite:false}),x,y,bz);
  solid(0,bz,.9,.9);
  // the host's cushion and tray beside the fire
  B(.5,.1,.5,-.8,.05,bz,INDIGO);B(.42,.03,.3,.72,.03,bz+.05,LACQ);for(let i=0;i<3;i++)cyl(.045,.035,.07,.6+i*.12,.08,bz+.05,CREAM,8);
  // low tables on straw mats, four cushions each, tea set out
  const low=(x,z,i)=>{rug(x,z,1.7,1.6,MATW,DK);cyl(.43,.43,.07,x,.36,z,LACQ,18);cyl(.3,.36,.3,x,.175,z,DK,8);solid(x,z,.82,.82);
   for(const[dx,dz]of[[-.62,0],[.62,0],[0,-.6],[0,.6]]){const c=(i%2)^(dx?1:0)?CUSH:INDIGO;B(.4,.09,.4,x+dx,.07,z+dz,c);B(.07,.02,.07,x+dx,.124,z+dz,BRASS)}
   cyl(.08,.11,.13,x-.08,.46,z-.05,i%2?INDIGO:LEAF,12);cyl(.03,.03,.04,x-.08,.545,z-.05,BRASS,8);cyl(.014,.022,.14,x+.05,.49,z-.05,i%2?INDIGO:LEAF,6,0,-.8);
   for(const[dx,dz]of[[.2,.08],[-.02,.22],[-.24,.1]])cyl(.045,.032,.06,x+dx,.425,z+dz,CREAM,9);
   cyl(.11,.09,.02,x+.14,.405,z-.2,BRASS,10);for(let k=0;k<3;k++)B(.05,.03,.05,x+.1+k*.045,.43,z-.2+(k%2)*.03,k%2?PINK:LEAF)};
  const tx=hx-1.15;low(-tx,.95,0);low(tx,.95,1);
  // low folding screens (under the window sills) closing the tables off from the tea shelves
  const screen=(q)=>{for(let i=0;i<3;i++){const s=new T.Group();s.position.set(q*(hx-.22-i*.34),0,-.12+(i%2?-.08:.08));s.rotation.y=(i%2?-1:1)*q*.45;g.add(s);const b=BTINN.kit.box;
     b(s,.39,1.02,.04,0,.54,0,LACQ);b(s,.31,.88,.05,0,.56,0,CREAM);b(s,.025,.5,.06,-.04+i*.04,.4,0,DK);for(let k=0;k<4;k++)b(s,.07,.05,.065,-.09+hsh(i,k,q+2)*.18,.52+k*.09,0,k%2?LEAF:CUSH)}
   solid(q*(hx-.56),-.12,1.06,.34)};
  screen(-1);screen(1);
  // red paper lanterns
  const lantern=(x,y,z)=>{B(.025,R.H-y-.2,.025,x,(R.H+y+.2)/2,z,IRON);const m=mesh(new T.SphereGeometry(.2,12,9),lit(0xd8402c,0x9a2414),x,y,z);m.scale.y=1.15;
   for(const q of[-1,1])cyl(.1,.1,.05,x,y+q*.23,z,DK,10);cyl(.015,.03,.16,x,y-.33,z,BRASS,6)};
  for(const q of[-1,1]){lantern(q*tx,2.0,.95);lantern(q*1.45,2.2,-hz+.6)}
 }
});
