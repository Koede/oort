// Post House: exterior and interior. API: modules/civics/README.md
// Letters, and the seers' readings written out for clients in the lowlands, leave from here.
CIVICS.def({id:'posthouse',name:'Post House',pop:52,cost:80,hw:4.2,hd:3.2,
 line:'Letters and seers\u2019 readings wait here for the road down to the lowlands.',
 paint:{wall:0xd8c9a8,floor:0x6e5032,beam:0x3b2c20,trim:0x8a3a2e},
 exterior(K){const{g,hw,hd,box:B,cyl,win,door,gable,base,barrel,lantern,rnd,PI,DK,WOOD,THREE:T,tm}=K;
  const RED=0x9c3b2e,CREAM=0xf1e8d0,GOLD=0xc79a4b,GREY=0x8f969e,SACK=0xc9b183;
  base(hw*2,hd*2);B(hw*2,3.1,hd*2,0,1.65,0,RED);B(hw*2+.08,.7,hd*2+.08,0,.45,0,'stone');
  for(const x of[-hw,hw])for(const z of[-hd,hd])B(.26,3.1,.26,x,1.65,z,CREAM);
  gable(hw*2,hd*2,3.2,1.5,'tilesClay','planks');
  // stepped false front with coping stones
  const fz=hd+.04;[[hw*2+.2,.5,3.45],[5.6,.6,4.0],[3.6,.6,4.6],[1.6,.45,5.12]].forEach(([w,h,y])=>{B(w,h,.3,0,y,fz,RED);B(w+.18,.12,.42,0,y+h/2+.05,fz,CREAM)});
  // the great sealed letter
  const ey=4.2,ez=fz+.2;B(2.2,1.3,.08,0,ey,ez,CREAM);for(const q of[-1,1]){B(1.28,.08,.04,q*.52,ey+.29,ez+.06,DK,{rz:q*.55});B(.9,.06,.04,q*.68,ey-.35,ez+.06,DK,{rz:-q*.6})}
  cyl(.2,.2,.07,0,ey-.03,ez+.09,RED,12,PI/2);cyl(.09,.09,.03,0,ey-.03,ez+.14,GOLD,8,PI/2);
  door(0,hd+.02,1.4,2.35);for(const x of[-2.5,2.5])win(x,1.8,hd+.02,1.4,1.3);for(const x of[-2.2,2.2])win(x,1.8,-hd-.02,1,1.2,PI);
  // striped awning over the door
  for(let i=0;i<7;i++)B(.29,.07,.75,-.87+i*.29,2.74,hd+.42,i%2?CREAM:RED,{rx:.35});
  // pigeon loft on the ridge
  const lz=-.2;for(const a of[-.55,.55])for(const b of[-.5,.5])B(.12,.9,.12,a,4.9,lz+b,DK);
  B(1.5,1.0,1.3,0,5.75,lz,CREAM);B(1.8,.08,1.6,0,5.24,lz,WOOD);
  for(const x of[-.45,0,.45])for(const y of[5.55,5.98])B(.22,.26,.05,x,y,lz+.66,0x241812);B(1.5,.05,.22,0,5.77,lz+.75,WOOD);
  {const c=new T.Mesh(new T.ConeGeometry(1.35,.85,4),tm('tilesTeal'));c.rotation.y=PI/4;c.position.set(0,6.67,lz);g.add(c)}
  const bird=(x,y,z,s)=>{B(.26,.15,.15,x,y,z,GREY);B(.11,.11,.11,x+s*.14,y+.11,z,GREY);B(.14,.05,.1,x-s*.18,y+.02,z,DK)};
  bird(-.45,5.89,lz+.8,1);bird(.3,5.89,lz+.8,-1);bird(-1.7,4.99,-.1,1);bird(2.1,4.99,-.1,-1);
  // pillar box, sacks and a hand cart of parcels
  const px=-1.35,pz=hd+.6;cyl(.24,.26,1.0,px,.6,pz,0xc23a2a,12);cyl(.29,.29,.08,px,1.13,pz,DK,12);cyl(.04,.26,.2,px,1.26,pz,0xc23a2a,12);B(.24,.04,.04,px,.9,pz+.25,0x241812);
  for(const[x,z,h]of[[1.25,hd+.5,.5],[1.7,hd+.7,.4]]){cyl(.17,.27,h,x,h/2+.1,z,SACK,8);cyl(.07,.1,.12,x,h+.15,z,SACK,8)}
  const cx=hw-.7,cz=hd+.75;B(1.3,.1,.7,cx,.55,cz,WOOD);for(const q of[-1,1]){B(1.3,.22,.06,cx,.7,cz+q*.33,WOOD);cyl(.32,.32,.08,cx-.15,.33,cz+q*.43,DK,12,PI/2);cyl(.07,.07,.1,cx-.15,.33,cz+q*.46,GOLD,8,PI/2);B(.7,.06,.06,cx+.95,.68,cz+q*.24,DK,{rz:.2})}
  B(.45,.36,.45,cx-.33,.78,cz,0x9a7446);B(.4,.26,.4,cx+.22,.73,cz,SACK);B(.3,.22,.3,cx-.3,1.07,cz,CREAM);B(.31,.23,.05,cx-.3,1.07,cz,RED);
  // pennant pole at the corner
  const mx=-hw-.55;cyl(.05,.07,4.6,mx,2.3,hd-.2,DK,8);cyl(.1,.1,.1,mx,4.65,hd-.2,GOLD,8);B(.5,.5,.03,mx+.3,4.3,hd-.2,CREAM);B(.4,.32,.03,mx+.73,4.3,hd-.2,RED);
  lantern(.98,1.95,hd+.3,0xffd27a);barrel(hw+.55,-hd+.8)
 },
 interior(R){const{box:B,cyl,glow,rnd,PI,DK,WOOD,W,D}=R,hx=W/2,hz=D/2;
  const RED=0x9c3b2e,CREAM=0xf1e8d0,GOLD=0xc79a4b,SACK=0xc9b183,BLUE=0x4f6f8a,VIOLET=0x4c3566,PAPER=0xd9c28f,SAGE=0x6f8a55;
  const paper=[CREAM,PAPER,CREAM,0xb9c4c8];
  // back wall: the sorting cabinet, a pigeonhole for every lowland town
  const cw=Math.min(3.0,W*.44-1.45),bz=-hz+.2,cols=7,rows=4,cell=cw/cols;
  B(cw,.8,.4,0,.4,bz,WOOD);B(cw+.12,.07,.5,0,.83,bz+.03,DK);for(let i=0;i<3;i++){const x=(i-1)*cw/3;B(cw/3-.1,.56,.03,x,.4,bz+.21,0x8a6844);B(.16,.05,.04,x,.58,bz+.24,GOLD)}
  B(cw,1.3,.05,0,1.52,-hz+.03,0x241812);for(let i=0;i<=cols;i++)B(.045,1.3,.3,-cw/2+i*cell,1.52,-hz+.17,DK);for(let j=0;j<=rows;j++)B(cw+.05,.045,.3,0,.87+j*.325,-hz+.17,WOOD);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const x=-cw/2+(i+.5)*cell,y=.9+j*.325,u=rnd(i,j,3);if(u<.18)continue;
   const n=1+(u*31|0)%3;for(let k=0;k<n;k++)B(cell-.13,.035,.22,x+(rnd(i,j,k+9)-.5)*.05,y+.03+k*.045,-hz+.17,paper[(i+j+k)%4]);
   if(u>.6){B(cell-.16,.19,.025,x,y+.12,-hz+.14,paper[(i*3+j)%4],{rz:(u-.8)*.6});cyl(.028,.028,.02,x,y+.12,-hz+.16,RED,8,PI/2)}}
  B(cw+.16,.1,.38,0,2.22,-hz+.19,DK);
  B(.8,.44,.05,0,2.5,-hz+.05,CREAM);for(const q of[-1,1])B(.47,.03,.02,q*.19,2.6,-hz+.085,DK,{rz:q*.52});cyl(.08,.08,.03,0,2.49,-hz+.095,RED,10,PI/2);
  R.solid(0,bz,cw+.1,.5);
  // the postmistress's counter: scales, inkwell and quill, stamp, a letter being sealed
  const tz=-hz+1.55;R.table(0,tz,2.1,.7,.92,WOOD);B(2.0,.5,.05,0,.6,tz+.32,RED);B(2.02,.05,.06,0,.82,tz+.33,GOLD);R.stool(0,tz-.6);
  B(.34,.06,.2,-.68,.95,tz,DK);B(.05,.34,.05,-.68,1.13,tz,GOLD);B(.66,.035,.035,-.68,1.3,tz,GOLD);for(const q of[-1,1]){B(.012,.17,.012,-.68+q*.3,1.21,tz,DK);cyl(.12,.09,.035,-.68+q*.3,1.12,tz,GOLD,10)}
  B(.34,.012,.24,0,.93,tz+.05,CREAM,{ry:.15});cyl(.04,.04,.025,.06,.945,tz+.08,RED,8);
  cyl(.06,.07,.1,.36,.97,tz-.08,DK,8);B(.025,.3,.05,.4,1.13,tz-.08,CREAM,{rz:-.4});
  cyl(.035,.06,.12,.6,.98,tz+.08,WOOD,8);for(let i=0;i<4;i++)B(.3,.03,.2,.84,.935+i*.032,tz,paper[i],{ry:(i-1.5)*.08});B(.05,.135,.22,.84,.985,tz,RED);
  // seer's writing desk, left, where readings are set down and sealed
  const sx=-(hx-.95),sz=-hz+1.15;R.table(sx,sz,1.3,.8,.76,DK);B(1.4,.03,.9,sx,.775,sz,VIOLET);B(1.4,.3,.03,sx,.62,sz+.45,VIOLET);B(1.42,.05,.04,sx,.47,sz+.455,GOLD);
  cyl(.1,.13,.08,sx-.3,.83,sz-.1,GOLD,10);{const T=R.THREE,o=new T.Mesh(new T.SphereGeometry(.15,10,8),R.mat(0x9fd0e0,{emissive:0x305868}));o.position.set(sx-.3,.99,sz-.1);R.g.add(o)}
  B(.3,.012,.4,sx+.2,.796,sz+.08,CREAM,{ry:-.2});for(const a of[.45,.55]){cyl(.025,.025,.2,sx+a,.89,sz-.22,CREAM,6);glow(.035,.07,.035,sx+a,1.03,sz-.22,0xffc04a)}
  for(let i=0;i<3;i++)cyl(.04,.04,.34,sx+.38,.83+(i===2?.07:0),sz+.14+(i%2)*.09-(i===2?-.04:0),PAPER,8,0,PI/2);
  R.stool(sx,sz+.82);
  // star chart over the desk, in the back left corner
  const kx=-(hx-.9);B(1.2,1.0,.04,kx,1.8,-hz+.04,GOLD);B(1.1,.9,.03,kx,1.8,-hz+.07,0x22264a);
  for(let i=0;i<16;i++){const s=i%5?.028:.055;B(s,s,.02,kx+(rnd(i,1,4)-.5)*.98,1.8+(rnd(i,2,4)-.5)*.76,-hz+.095,CREAM)}
  cyl(.15,.15,.02,kx+.25,1.95,-hz+.09,PAPER,14,PI/2);cyl(.13,.13,.02,kx+.3,1.98,-hz+.1,0x22264a,14,PI/2);
  // back right: parcel shelves
  R.shelf(hx-.95,-hz+.18,1.5,0,[SACK,0x9a7446,CREAM,BLUE,RED]);
  // right wall: mail sacks and crates waiting for the carrier
  const rx=hx-.4;R.sack(rx,-hz+1.1,SACK);R.sack(rx-.05,-hz+1.65,SACK);R.sack(rx-.45,-hz+1.35,SACK);
  R.crate(rx-.02,.1,.62);B(.34,.2,.3,rx-.02,.72,.1,SACK);B(.35,.21,.05,rx-.02,.72,.1,RED);R.crate(rx-.02,.85,.62);R.crate(rx-.1,1.55,.5);
  for(let i=0;i<3;i++)B(.26,.035,.18,rx-.08,.64+i*.035,.85,paper[i],{ry:i*.3});
  // destination board by the door on the right: the runs down to the lowlands
  const nz=hz-1.25;B(.05,1.1,1.5,hx-.03,1.65,nz,DK);for(let i=0;i<5;i++){const y=2.05-i*.2;B(.02,.13,.8,hx-.065,y,nz+.24,0x241812);B(.02,.05,.3+rnd(i,5,5)*.35,hx-.08,y,nz+.3,CREAM);B(.02,.12,.3,hx-.065,y,nz-.45,[RED,BLUE,SAGE,GOLD,VIOLET][i])}
  // left wall: a waiting bench under the window, and a writing slope with ink for those with their own letters
  R.bench(-hx+.24,.1,1.9,PI/2);B(.3,.06,.5,-hx+.24,.52,-.35,BLUE);
  R.table(-hx+.4,hz-1.25,.6,1.1,.98,WOOD);B(.45,.04,.6,-hx+.42,1.02,hz-1.25,DK,{rz:-.12});B(.3,.012,.36,-hx+.42,1.055,hz-1.25,CREAM,{rz:-.12});cyl(.045,.055,.09,-hx+.25,1.03,hz-.82,DK,8);
  // a pigeon basket near the door
  const gx=hx-.9,gz=hz-.4;cyl(.3,.25,.3,gx,.15,gz,0x9a7446,10);for(let i=0;i<8;i++){const a=i*PI/4;B(.02,.34,.02,gx+Math.cos(a)*.27,.47,gz+Math.sin(a)*.27,DK)}cyl(.3,.3,.04,gx,.65,gz,DK,10);B(.24,.15,.15,gx,.39,gz,0x8f969e);B(.11,.11,.11,gx+.13,.5,gz,0x8f969e);R.solid(gx,gz,.62,.62);
  R.rug(0,.55,1.5,D-3.4,RED,GOLD);R.lamp(-1.05,2.45,tz);R.lamp(1.05,2.45,tz);R.lamp(0,2.3,1.2)
 }
});
