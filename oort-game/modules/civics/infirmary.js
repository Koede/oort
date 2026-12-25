// Infirmary: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'infirmary',name:'Infirmary',pop:60,cost:150,hw:5.4,hd:3.6,
 line:'Beds, herbs and clean water for the hurt.',
 paint:{wall:0xdcd6c2,floor:0x80603e,beam:0x4a3a28,trim:0x6f8a55},
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*2,hd*2+.2);B(hw*2,3.4,hd*2-1.4,0,1.8,-.7,'plaster');B(hw*2+.06,.9,hd*2-1.34,0,.55,-.7,'stone');
  gable(hw*2,hd*2-1.4,3.5,2.2,'tilesTeal','plaster',-.7);
  for(let i=0;i<=5;i++){const x=-hw+.2+i*(hw*2-.4)/5;cyl(.17,.2,2.5,x,1.45,hd-.2,0xd8d2c2,8);B(.55,.2,.55,x,2.76,hd-.2,'stone')}
  B(hw*2+.2,.3,.45,0,3.0,hd-.2,'stone');B(hw*2+.3,.14,1.9,0,3.42,hd-.7,'tilesTeal',{rx:.22});
  door(0,hd-1.38,1.5,2.4);for(const x of[-3.9,-2.1,2.1,3.9])win(x,1.8,hd-1.38,.9,1.3);for(const x of[-3,0,3])win(x,1.9,-hd-.02,.9,1.3,PI);
  B(.9,.9,.08,0,4.55,hd-.55,0xf4efe4);B(.2,.68,.1,0,4.55,hd-.5,0x3f7a4a);B(.68,.2,.1,0,4.55,hd-.5,0x3f7a4a);       // green herb cross
  for(const q of[-1,1]){B(2.2,.35,.7,q*3.2,.3,hd+.75,WOOD);for(let i=0;i<7;i++)B(.24,.3+hsh(i,q,3)*.2,.24,q*3.2-.85+i*.28,.62,hd+.75,i%2?0x5d8a42:0x416b35)}
  for(const x of[-1.1,1.1])lantern(x,2.4,hd-1.15,0xffd27a)
 },
 interior(R){const{box:B,cyl,glow,rnd,PI,DK,WOOD,W,D}=R,hx=W/2,hz=D/2;
  const LINEN=0xf1ead8,RED=0xa8503e,BLUE=0x5f7f9a,SAGE=0x6f8a55,HERB=0x416b35,DRY=0x9a8a4a,CLAY=0xb86a44,TIN=0x9aa0a0,WATER=0x4f8fb0;
  // sick beds, heads to the side walls, three a side; low enough to sit under the side windows
  const step=Math.min(2.45,(D-2)/2.4),zs=[-step,0,step];
  for(const q of[-1,1])zs.forEach((z,i)=>{const x=q*(hx-1.08),blanket=[RED,BLUE,SAGE][(i+(q>0?1:0))%3];
   B(2.0,.14,1.0,x,.32,z,WOOD);for(const a of[-.93,.93])for(const b of[-.43,.43])B(.1,.3,.1,x+a,.14,z+b,DK);
   B(1.9,.16,.92,x,.47,z,LINEN);B(.09,.95,1.04,q*(hx-.09),.52,z,DK);B(.09,.62,1.04,q*(hx-2.11),.33,z,DK);
   B(.42,.13,.68,q*(hx-.4),.61,z,LINEN);
   B(1.3,.09,1.02,x-q*.3,.585,z,blanket);B(.16,.1,1.03,x+q*.33,.6,z,LINEN);for(const b of[-.51,.51])B(1.3,.22,.03,x-q*.3,.46,z+b,blanket);
   // someone is resting in two of them
   if((q<0&&i===0)||(q>0&&i===1)){cyl(.15,.15,.24,q*(hx-.46),.77,z,0xc99a74,8);B(.26,.09,.27,q*(hx-.42),.9,z,DK);B(.85,.13,.38,x-q*.12,.67,z,blanket)}
   R.solid(x,z,2.1,1.04)});
  // folding linen screens between the beds
  for(const q of[-1,1])for(const z of[-step/2,step/2]){for(let p=0;p<3;p++){const x=q*(hx-.34-p*.52),dz=(p%2?.05:-.05);
     for(const a of[-.25,.25])B(.05,1.72,.07,x+a,.86,z+dz,DK);B(.5,.05,.06,x,1.7,z+dz,DK);B(.5,.05,.06,x,.3,z+dz,DK);B(.45,1.34,.025,x,1.0,z+dz,0xd8d2c2)}
   R.solid(q*(hx-.86),z,1.6,.18)}
  // back wall: the healer's cabinet of jars and drawers, with the herb cross over it
  const cw=Math.min(2.9,W*.44-1.5),bz=-hz+.22;
  B(cw,.86,.42,0,.43,bz,WOOD);B(cw+.12,.07,.5,0,.89,bz+.02,DK);for(let i=0;i<4;i++)for(let j=0;j<2;j++){const x=-cw/2+(i+.5)*cw/4;B(cw/4-.09,.3,.03,x,.24+j*.36,bz+.22,0x8a6844);B(.09,.05,.04,x,.24+j*.36,bz+.25,DK)}
  B(cw,1.2,.06,0,1.52,-hz+.04,DK);for(const a of[-1,1])B(.08,1.2,.3,a*(cw/2-.04),1.52,-hz+.17,DK);
  for(let s=0;s<3;s++){const y=1.12+s*.4;B(cw,.05,.3,0,y,-hz+.17,WOOD);for(let i=0;i<Math.floor((cw-.2)/.24);i++){const u=rnd(i,s,5),h=.14+u*.13,x=-cw/2+.22+i*.24,c=[CLAY,SAGE,BLUE,LINEN,DRY][(u*97|0)%5];cyl(.075,.085,h,x,y+.025+h/2,-hz+.18,c,8);cyl(.045,.045,.05,x,y+.05+h,-hz+.18,DK,6)}}
  B(cw+.14,.09,.36,0,2.14,-hz+.18,DK);
  B(.56,.56,.05,0,2.46,-hz+.05,LINEN);B(.13,.42,.04,0,2.46,-hz+.09,HERB);B(.42,.13,.04,0,2.46,-hz+.09,HERB);
  R.solid(0,bz,cw+.1,.5);
  // the healer's table before it: mortar, open book, bandage rolls, candle
  const tz=-hz+1.55;R.table(0,tz,1.7,.75,.8,WOOD);R.stool(.0,tz-.62);
  cyl(.13,.09,.14,-.55,.87,tz,TIN,8);B(.04,.22,.04,-.51,.98,tz,DK,{rz:-.5});
  B(.25,.035,.34,-.06,.82,tz+.04,LINEN,{rz:.05});B(.25,.035,.34,.2,.82,tz+.04,LINEN,{rz:-.05});B(.02,.03,.35,.07,.815,tz+.04,RED);
  for(let i=0;i<3;i++)cyl(.06,.06,.16,.48+i*.13,.86,tz-.12,LINEN,8,PI/2);cyl(.03,.03,.16,.62,.88,tz+.22,LINEN,6);glow(.04,.08,.04,.62,1.0,tz+.22,0xffc04a);
  // herb shelves in the back corners, and bunches drying from a rail overhead
  const sx=hx-1.0;for(const q of[-1,1])R.shelf(q*sx,-hz+.18,1.5,0,[HERB,SAGE,DRY,CLAY,LINEN]);
  const rz=-hz+.55;B(W-.3,.06,.06,0,2.5,rz,DK);for(const q of[-1,1]){B(.04,.3,.04,q*(hx-.6),2.64,rz,DK);
   for(let i=0;i<6;i++){const x=q*(.62+i*(hx-1.1)/6),h=.24+rnd(i,q,2)*.14;B(.015,.12,.015,x,2.44,rz,DK);cyl(.03,.11,h,x,2.38-h/2,rz,[HERB,SAGE,DRY][(i+(q>0?1:0))%3],6)}}
  // washing corner by the door: basin on a stand, water jug, towel rail, pail
  const fz=hz-.5,bx=-(hx-.9);R.table(bx,fz,.9,.55,.78,DK);
  cyl(.27,.18,.15,bx-.12,.86,fz,LINEN,12);cyl(.23,.23,.02,bx-.12,.94,fz,WATER,12);
  cyl(.07,.11,.28,bx+.27,.92,fz,BLUE,8);cyl(.06,.05,.08,bx+.27,1.1,fz,BLUE,8);
  B(.9,.05,.05,bx,1.5,hz-.07,DK);B(.34,.5,.04,bx-.18,1.27,hz-.09,LINEN);B(.34,.07,.045,bx-.18,1.1,hz-.09,RED);
  cyl(.17,.13,.3,bx+.72,.15,fz,TIN,10);R.solid(bx+.72,fz,.34,.34);
  // linen press and a bench for those waiting, on the other side of the door
  const lx=hx-.55;B(.9,1.1,.5,lx,.55,hz-.27,WOOD);B(.02,.9,.02,lx,.55,hz-.53,DK);for(let i=0;i<3;i++)B(.5,.09,.36,lx-.1,1.15+i*.095,hz-.27,i===1?BLUE:LINEN);R.solid(lx,hz-.27,.9,.5);
  R.bench(hx-2.05,hz-.3,1.5,0);
  // a runner from the door to the table, and lamps down the aisle
  R.rug(0,.45,1.3,D-3.2,SAGE,DK);for(const q of[-1,1])R.lamp(q*1.25,2.3,q*step*.35);
 }
});
