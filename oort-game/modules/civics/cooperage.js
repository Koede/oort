// Cooperage: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'cooperage',name:'Cooperage',pop:38,cost:80,hw:4.0,hd:3.0,
 line:'Staves, hoops and the ring of the driver: casks are made here.',
 paint:{wall:0xc9b79a,floor:0x6e5638,beam:0x3b2c20,trim:0x8a8478},
 // a workshop roofed like half a cask lying on its side: curved staves, iron hoops and a cask head for a sign
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,glow,win,door,base,tm,mat,rnd:hsh,PI,DK,WOOD}=K;
  const IRON=0x2f2a26,OAK=0x9a7446,OAK2=0x7a5a38,H=2.35,a=hw+.1,b=2.0;
  base(hw*2,hd*2);
  for(const s of[-1,1]){B(hw*2,H-.1,.2,0,.1+(H-.1)/2,s*(hd-.1),'timber');B(.2,H-.1,hd*2,s*(hw-.1),.1+(H-.1)/2,0,'timber');for(const t of[-1,1])B(.3,H,.3,s*(hw-.08),H/2+.05,t*(hd-.08),DK)}
  // vault
  const N=14,pt=(i,k)=>[Math.cos(i/N*PI)*(a+k),H+Math.sin(i/N*PI)*(b+k)];
  const arc=(k,z,depth,th,col,i)=>{const p=pt(i,k),q=pt(i+1,k),dx=q[0]-p[0],dy=q[1]-p[1];B(Math.hypot(dx,dy)+.04,th,depth,(p[0]+q[0])/2,(p[1]+q[1])/2,z,col,{rz:Math.atan2(dy,dx)})};
  for(let i=0;i<N;i++){arc(.04,0,hd*2+.5,.12,i%2?OAK:OAK2,i);for(const z of[-hd+.25,-1.05,1.05,hd-.25])arc(.14,z,.2,.08,IRON,i)}
  for(const s of[-1,1]){const m=new T.Mesh(new T.CircleGeometry(1,28,0,PI),tm('planks'));m.scale.set(a,b,1);m.position.set(0,H,s*(hd-.02));if(s<0)m.rotation.y=PI;g.add(m);B(hw*2+.3,.18,.14,0,H,s*hd,DK)}
  // the sign: a great cask head over the door
  const sy=3.38,z=hd+.04;cyl(.78,.78,.08,0,sy,z,IRON,20,PI/2);cyl(.68,.68,.1,0,sy,z+.02,0xc79a5a,20,PI/2);
  for(const x of[-.34,0,.34])B(.025,2*Math.sqrt(.68*.68-x*x)-.04,.02,x,sy,z+.075,OAK2);B(1.3,.09,.03,0,sy+.25,z+.08,DK);B(1.3,.09,.03,0,sy-.25,z+.08,DK);cyl(.08,.08,.08,0,sy,z+.1,IRON,8,PI/2);
  door(0,hd+.02,1.3,2.0);win(-2.2,1.5,hd+.02,1.0,.8);win(2.2,1.5,hd+.02,1.0,.8);
  for(const s of[-1,1])win(s*(hw+.02),1.5,0,.9,.8,s*PI/2);
  // smoke pipe for the firing
  cyl(.2,.24,2.4,-2.3,4.1,-1.4,'stone',10);cyl(.3,.3,.14,-2.3,5.35,-1.4,IRON,10);
  // finished casks: a pyramid on the right, two standing by the window
  const lying=(x,y,z,r,l)=>{for(const s of[-1,1])cyl(s>0?r*.82:r,s>0?r:r*.82,l/2,x,y,z+s*l/4,OAK,12,PI/2);for(const q of[-.36,0,.36])cyl(r*(q?.93:1.03),r*(q?.93:1.03),.06,x,y,z+q*l,IRON,12,PI/2);cyl(r*.68,r*.68,l+.02,x,y,z,0xc79a5a,12,PI/2)};
  const stand=(x,z,r,h,y)=>{y=y||0;cyl(r,r*.82,h/2,x,y+h/4,z,OAK,12);cyl(r*.82,r,h/2,x,y+h*.75,z,OAK,12);for(const q of[.14,.5,.86])cyl(r*(q===.5?1.03:.93),r*(q===.5?1.03:.93),.06,x,y+h*q,z,IRON,12);cyl(r*.7,r*.7,.02,x,y+h+.005,z,0xc79a5a,12)};
  for(const x of[hw+.42,hw+1.0])lying(x,.3,1.2,.3,1.0);lying(hw+.71,.8,1.2,.3,1.0);
  stand(hw+.6,-.6,.38,.95);stand(2.0,hd+.55,.3,.75,.05);stand(2.75,hd+.5,.36,.95);
  // split staves stacked to season, spare hoops against the wall
  for(let j=0;j<5;j++)for(let i=0;i<4;i++){const x=-hw-.3-i*.19-(j%2)*.05;if(j%2===0)B(.14,.1,1.5,x,.06+j*.11,-1.1,hsh(i,j,1)>.5?OAK:OAK2);else B(.8,.1,.14,-hw-.58,.06+j*.11,-1.7+i*.4,hsh(i,j,2)>.5?OAK:OAK2)}
  for(let i=0;i<3;i++){const m=new T.Mesh(new T.TorusGeometry(.46-i*.04,.028,6,22),mat(IRON));m.position.set(-hw-.12-i*.07,.45-i*.04,.75+i*.28);m.rotation.y=PI/2;g.add(m)}
  // the fire cresset in the yard
  const cx=-2.6,cz=hd+.65;for(const s of[-1,1])for(const t of[-1,1])B(.05,.62,.05,cx+s*.17,.31,cz+t*.17,IRON);
  for(const y of[.6,.86]){for(const s of[-1,1]){B(.5,.05,.05,cx,y,cz+s*.22,IRON);B(.05,.05,.5,cx+s*.22,y,cz,IRON)}}for(const s of[-1,0,1])for(const t of[-1,1])B(.04,.28,.04,cx+s*.2,.73,cz+t*.22,IRON);
  glow(.34,.22,.34,cx,.74,cz,0xff7a24);glow(.16,.3,.16,cx+.04,.93,cz-.03,0xffc04a)
 },
 interior(R){const{THREE:T,g,W,D,box:B,cyl,glow,mat,rnd:hsh,PI,DK,WOOD,solid,lamp}=R;
  const hx=W/2,hz=D/2,IRON=0x2f2a26,STEEL=0x9aa2a6,OAK=0x9a7446,OAK2=0x7a5a38,PALE=0xd9b67a;
  const ring=(r,t,x,y,z,col,rx,ry)=>{const m=new T.Mesh(new T.TorusGeometry(r,t,6,22),mat(col||IRON));m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,0);g.add(m)};
  // the cask being raised, over its cresset, in the middle of the back wall
  const bz=-hz+.85;cyl(.2,.14,.3,0,.15,bz,IRON,10);glow(.3,.26,.3,0,.41,bz,0xff7a24);glow(.13,.4,.13,.04,.62,bz-.03,0xffc04a);for(const s of[-1,1])B(.04,.34,.04,s*.17,.36,bz+.17,IRON);B(.4,.04,.04,0,.4,bz+.17,IRON);
  for(let i=0;i<18;i++){if(i===4||i===5)continue;const t=i/18*PI*2,q=new T.Group();q.position.set(Math.cos(t)*.46,.52,bz+Math.sin(t)*.46);q.rotation.set(0,-t,.11);g.add(q);BTINN.kit.box(q,.05,1.04,.135,0,0,0,i%2?OAK:PALE)}
  ring(.44,.025,0,.94,bz,IRON,PI/2);ring(.49,.025,0,.55,bz,IRON,PI/2);solid(0,bz,1.1,1.1);
  // tool board above it
  B(2.2,1.0,.05,0,1.75,-hz+.03,DK);const tz=-hz+.08;
  for(const x of[-.85,-.55]){B(.05,.46,.04,x,1.75,tz,WOOD);B(.2,.14,.05,x,2.02,tz,STEEL)}
  B(.6,.05,.04,0,2.08,tz,STEEL);for(const s of[-1,1])B(.06,.2,.05,s*.3,1.99,tz,WOOD);
  ring(.17,.022,0,1.65,tz,STEEL);
  for(let i=0;i<3;i++){const x=.5+i*.22;B(.05,.34,.04,x,1.66,tz,WOOD);B(.09,.24,.03,x,1.95,tz,STEEL)}
  // spare hoops hung high on the walls
  for(const s of[-1,1]){for(let i=0;i<3;i++)ring(.36-i*.05,.022,s*(hx-.05-i*.04),2.2-i*.03,-1.45+i*.1,IRON,0,PI/2);B(.14,.07,.07,s*(hx-.07),2.55,-1.4,WOOD);
   for(let i=0;i<2;i++)ring(.3-i*.05,.02,s*(2.55+i*.05),2.3,-hz+.05+i*.04)}
  // seasoning staves, left back corner
  for(let j=0;j<6;j++)for(let i=0;i<4;i++)B(.17,.07,1.3,-hx+.14+i*.2+(j%2)*.04,.06+j*.12,-hz+.75,hsh(i,j,3)>.5?OAK:PALE);
  for(let j=0;j<6;j++)for(const z of[-.45,.45])B(.8,.045,.07,-hx+.43,.115+j*.12,-hz+.75+z,DK);solid(-hx+.43,-hz+.75,.86,1.34);
  // workbench along the left wall
  const wx=-hx+.42,wz=1.25;R.table(wx,wz,.8,1.9,.86,OAK2);B(.64,.06,1.7,wx,.3,wz,DK);
  B(.16,.14,.5,wx+.05,.93,wz-.5,WOOD);B(.05,.1,.08,wx+.05,1.04,wz-.62,DK);
  B(.14,.04,.95,wx-.18,.88,wz+.25,PALE,{ry:.08});B(.14,.04,.95,wx-.02,.88,wz+.3,OAK,{ry:-.05});
  B(.34,.03,.04,wx+.2,.875,wz+.7,STEEL);for(const s of[-1,1])B(.05,.04,.14,wx+.2+s*.18,.88,wz+.75,WOOD);
  cyl(.1,.1,.2,wx-.18,.96,wz-.8,IRON,8);for(let i=0;i<5;i++)B(.12,.2,.1,wx,.43,wz-.65+i*.3,i%2?OAK:PALE);
  // shaving horse with a stave in its jaws
  const sx=-1.55,sz=.35;B(.3,.09,1.1,sx,.42,sz,OAK2);for(const s of[-1,1])for(const t of[-1,1])B(.07,.42,.07,sx+s*.13,.2,sz+t*.45,DK,{rz:s*.14});
  B(.2,.05,.62,sx,.58,sz-.18,OAK,{rx:.2});B(.08,.5,.08,sx,.56,sz-.3,DK);B(.3,.1,.12,sx,.77,sz-.3,DK);B(.14,.035,.8,sx,.68,sz-.12,PALE,{rx:.2});solid(sx,sz,.4,1.15);
  // casks: a racked row on the right wall, finished ones in the corner
  const lying=(x,y,z,r,l)=>{for(const s of[-1,1])cyl(s>0?r*.82:r,s>0?r:r*.82,l/2,x+s*l/4*-1,y,z,OAK,12,0,PI/2);for(const q of[-.36,0,.36])cyl(r*(q?.93:1.03),r*(q?.93:1.03),.06,x+q*l,y,z,IRON,12,0,PI/2);cyl(r*.68,r*.68,l+.02,x,y,z,PALE,12,0,PI/2)};
  const stand=(x,z,r,h,y,open)=>{y=y||0;cyl(r,r*.82,h/2,x,y+h/4,z,OAK,12);cyl(r*.82,r,h/2,x,y+h*.75,z,OAK,12);for(const q of[.14,.5,.86])cyl(r*(q===.5?1.03:.93),r*(q===.5?1.03:.93),.06,x,y+h*q,z,IRON,12);cyl(r*.7,r*.7,.02,x,y+h+.005,z,open?0x241812:PALE,12)};
  const rx=hx-.5;for(const s of[-1,1])B(.09,.16,1.85,rx+s*.28,.08,1.35,DK);
  for(const z of[.8,1.4,2.0])lying(rx,.44,z,.29,.9);for(const z of[1.1,1.7])lying(rx,.93,z,.29,.9);solid(rx,1.4,.94,1.85);
  stand(hx-.42,-hz+.42,.36,.95);stand(hx-1.18,-hz+.4,.33,.85);stand(hx-.42,-hz+.42,.27,.65,.96);stand(hx-.4,-1.35,.32,.8,0,1);
  solid(hx-.8,-hz+.42,1.55,.76);solid(hx-.4,-1.35,.68,.68);
  // beak iron on a stump for riveting hoops
  const ax=1.55,az=-.35;cyl(.24,.28,.5,ax,.25,az,OAK2,10);B(.16,.12,.14,ax,.56,az,IRON);B(.5,.09,.11,ax,.66,az,IRON);B(.06,.05,.3,ax+.05,.73,az+.05,WOOD);B(.1,.08,.1,ax+.05,.75,az-.12,STEEL);solid(ax,az,.56,.56);
  ring(.34,.022,ax+.42,.34,az+.1,IRON,0,PI/2-.3);
  // heads cut and waiting, shavings everywhere
  for(let i=0;i<4;i++)cyl(.27,.27,.045,hx-.45,.03+i*.048,.25,i%2?OAK:PALE,14);solid(hx-.45,.25,.56,.56);
  for(let i=0;i<70;i++){const c=i<40?[sx,sz-.1]:i<55?[wx+.7,wz]:[0,bz+.8],x=c[0]+(hsh(i,1,8)-.5)*1.3,z=c[1]+(hsh(i,2,8)-.5)*1.4;B(.1,.02,.035,x,.012+hsh(i,3,8)*.012,z,i%3?PALE:0xe8d3a4,{ry:hsh(i,4,8)*6})}
  lamp(-1.35,2.38,-.35);lamp(1.4,2.38,-.35)
 }
});
