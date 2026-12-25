// Almshouse: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'almshouse',name:'Almshouse',pop:44,cost:90,hw:4.8,hd:3.4,
 line:'A bed for who has none, and the loaf is shared.',
 paint:{wall:0xd6c6a4,floor:0x74563a,beam:0x46331f,trim:0x8a8478},
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,base,lantern,mat,rnd,PI,DK,WOOD}=K;
  const BRICK=0xa65a40,CREAM=0xe2d6b8,SLATE=0x4d5664,RIDGE=0x34302c,CRUST=0xc98a42,IRON=0x2f2a26;
  base(hw*2,hd*2);
  const zc=-.35,d=hd*2-.7,fz=zc+d/2;                       // the long low range
  B(hw*2,2.6,d,0,1.4,zc,BRICK);B(hw*2+.08,.4,d+.08,0,.3,zc,'stone');B(hw*2+.06,.14,d+.06,0,2.68,zc,CREAM);
  for(const x of[-hw,hw])for(let i=0;i<6;i++)B(i%2?.34:.5,.22,d+.04,x+(x<0?1:-1)*(i%2?.15:.23),.62+i*.38,zc,CREAM);
  // slate roof on the range, brick gable ends
  const tri=(p,col)=>{const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));G.computeVertexNormals();g.add(new T.Mesh(G,mat(col)))};
  const rise=1.6,y=2.72,a=Math.atan2(rise,d/2),len=Math.hypot(d/2,rise)+.35;
  for(const q of[-1,1])B(hw*2+.5,.14,len,0,y+rise/2+.03,zc+q*(d/4+.12),SLATE,{rx:q*a});
  B(hw*2+.6,.16,.3,0,y+rise+.13,zc,RIDGE);
  tri([hw,y,zc+d/2, hw,y,zc-d/2, hw,y+rise,zc],BRICK);tri([-hw,y,zc-d/2, -hw,y,zc+d/2, -hw,y+rise,zc],BRICK);
  // four tall chimneys: one for every hearth of charity
  for(const x of[-hw+.7,-1.9,1.9,hw-.7]){B(.5,2.1,.5,x,4.6,zc-.35,BRICK);B(.64,.16,.64,x,5.68,zc-.35,CREAM);for(const q of[-.13,.13])cyl(.08,.11,.34,x+q,5.9,zc-.35,0x8a4630,8)}
  // middle bay with its own front gable
  const bw=3,bz=hd-.6,top=3.3,gr=1.5,ga=Math.atan2(gr,bw/2),gl=Math.hypot(bw/2,gr)+.3;
  B(bw,3.2,1.2,0,1.7,bz,BRICK);B(bw+.1,.14,1.3,0,top,bz,CREAM);
  tri([-bw/2,top,hd, bw/2,top,hd, 0,top+gr,hd],BRICK);
  for(const q of[-1,1]){B(gl,.14,2.4,q*(bw/4+.08),top+gr/2+.05,hd-1.05,SLATE,{rz:-q*ga});B(gl,.16,.12,q*(bw/4+.05),top+gr/2+.06,hd+.16,CREAM,{rz:-q*ga});
   for(let i=0;i<8;i++)B(i%2?.24:.36,.24,.1,q*(bw/2-(i%2?.14:.2)),.62+i*.34,hd+.03,CREAM)}
  B(.22,.34,.22,0,top+gr+.3,hd+.05,CREAM);
  // the sign of the shared loaf in the gable
  cyl(.64,.64,.1,0,3.82,hd+.05,CREAM,16,PI/2);cyl(.5,.5,.12,0,3.82,hd+.08,DK,16,PI/2);
  B(.66,.26,.12,0,3.75,hd+.14,CRUST);B(.46,.18,.12,0,3.93,hd+.14,CRUST);for(const x of[-.16,0,.16])B(.05,.2,.03,x,3.95,hd+.21,CREAM,{rz:-.5});
  // wide door under a brick arch with a cream keystone
  door(0,hd+.02,1.3,2.25);for(let i=0;i<7;i++){const t=PI*(i+.5)/7;B(.34,.2,.14,Math.cos(t)*.82,2.3+Math.sin(t)*.5,hd+.06,i===3?CREAM:i%2?0x8a4630:CREAM,{rz:t-PI/2})}
  lantern(-1.12,2.05,hd+.24,0xffd27a);lantern(1.12,2.05,hd+.24,0xffd27a);
  // the row of little rooms: window and dormer for each
  for(const x of[-3.9,-2.45,2.45,3.9]){win(x,1.55,fz+.02,.75,1);B(1.05,.14,.16,x,2.22,fz+.05,CREAM);
   B(.7,.6,.7,x,3.3,fz-.45,CREAM);win(x,3.3,fz-.08,.42,.36);for(const q of[-1,1])B(.54,.08,.86,x+q*.2,3.72,fz-.45,SLATE,{rz:-q*.6})}
  for(const x of[-3,0,3])win(x,1.6,zc-d/2-.02,.8,1,PI);
  // benches for waiting, a bread basket and the alms box
  for(const x of[-3.2,3.2]){B(1.7,.1,.4,x,.5,fz+.42,WOOD);for(const q of[-.7,.7])B(.1,.46,.34,x+q,.23,fz+.42,DK)}
  cyl(.24,.18,.24,2.8,.67,fz+.42,0x9a7446,9);for(const[x,z]of[[-.08,0],[.09,.04],[0,-.07]])B(.18,.12,.14,2.8+x,.82,fz+.42+z,CRUST);
  B(.14,.9,.14,-1.8,.45,hd+.45,DK);B(.34,.36,.26,-1.8,1.05,hd+.45,IRON);B(.18,.04,.05,-1.8,1.25,hd+.45,0xc79a4b)
 },
 interior(R){const{box:B,cyl,glow,rnd,PI,DK,WOOD}=R,W=R.W,D=R.D,hx=W/2,hz=D/2,bz=-hz;
  const LINEN=0xe8e0cc,CRUST=0xc98a42,CRUMB=0xe8c886,IRON=0x2f2a26,PEWTER=0x9a948c,RED=0xa8442f,BLUE=0x3f6486,GREEN=0x6a7a48,OCHRE=0xb8883a,CLAY=0x8a4630;
  const loaf=(x,y,z,s)=>{cyl(.14*s,.15*s,.07*s,x,y+.035*s,z,CRUST,10);cyl(.07*s,.14*s,.07*s,x,y+.105*s,z,CRUST,10);for(const q of[-.035,.035])B(.02*s,.012*s,.1*s,x+q*s,y+.142*s,z,CRUMB,{ry:.6})};
  // back wall: the great hearth with the stew pot, and the bread racks either side of it
  R.hearth(0,bz+.38,0);cyl(.2,.16,.26,-.14,.78,bz+.66,IRON,10);cyl(.21,.21,.04,-.14,.92,bz+.66,PEWTER,10);B(.9,.04,.04,0,1.12,bz+.66,IRON);B(.03,.18,.03,-.14,1.02,bz+.66,IRON);
  for(const x of[-.5,.05,.5])cyl(.07,.06,.16,x,1.67,bz+.62,x?PEWTER:CLAY,8);
  for(const q of[-1,1]){const x=q*1.23;for(const y of[1.05,1.5,1.95]){B(.7,.05,.3,x,y,bz+.15,WOOD);for(const a of[-.28,.28])B(.05,.16,.22,x+a,y-.1,bz+.11,DK);
     if(y<1.9)for(const a of[-.17,.17])loaf(x+a,y+.025,bz+.16,.9);else{cyl(.09,.07,.18,x-.16,y+.115,bz+.15,CLAY,8);cyl(.14,.14,.03,x+.16,y+.17,bz+.06,PEWTER,12,PI/2)}}}
  // the shared table: one great loaf, bowls for all
  const tz=.1,tw=2.1;R.rug(0,tz,2.8,2.3,CLAY);R.table(0,tz,tw,.85,.76);R.bench(0,tz-.66,tw-.2);R.bench(0,tz+.66,tw-.2);
  B(.62,.04,.46,0,.78,tz,DK);loaf(0,.8,tz,1.9);B(.3,.015,.04,.44,.77,tz+.16,PEWTER);B(.12,.03,.04,.64,.775,tz+.16,DK);
  for(const x of[-.8,-.42,.45,.82])for(const s of[-1,1]){if(rnd(x*10|0,s+2,6)<.18)continue;cyl(.1,.06,.07,x,.795,tz+s*.27,s*x>0?WOOD:CLAY,9);cyl(.075,.075,.01,x,.834,tz+s*.27,OCHRE,9)}
  cyl(.07,.11,.26,-.62,.89,tz,PEWTER,10);
  // cots along both side walls, heads to the wall, each with its own blanket
  const bed=(q,z,col,full)=>{const x=q*(hx-.9);B(1.8,.14,.85,x,.28,z,WOOD);for(const a of[-.84,.84])for(const b of[-.37,.37])B(.1,.24,.1,x+a,.12,z+b,DK);
    B(1.7,.14,.78,x,.42,z,LINEN);B(1.15,.08,.82,x-q*.3,.5,z,col);B(.14,.09,.83,x+q*.3,.505,z,LINEN);B(.4,.12,.56,x+q*.6,.54,z,0xf4efe4);
    B(.09,.9,.9,q*(hx-.05),.55,z,DK);B(.08,.55,.88,x-q*.9,.4,z,DK);if(full){B(.95,.14,.34,x-q*.25,.6,z+.04,col);cyl(.12,.12,.18,x+q*.6,.66,z,0xc79a7a,8);B(.2,.08,.22,x+q*.64,.76,z,DK)}R.solid(x,z,1.8,.88)};
  const z0=bz+.55;
  bed(-1,z0,RED);bed(-1,z0+1.3,GREEN,1);bed(-1,z0+2.6,BLUE);
  bed(1,z0,BLUE,1);bed(1,z0+1.3,OCHRE);bed(1,z0+2.6,RED);
  // bundles and boots under and between the beds, a shelf of each sleeper's few things
  for(const q of[-1,1])for(let i=0;i<3;i++){const z=z0+i*1.3;B(.34,.04,.16,q*(hx-.09),.92,z,WOOD);cyl(.05,.05,.12,q*(hx-.1),1.0,z-.08,i%2?PEWTER:CLAY,8);
    for(const a of[0,.14])B(.22,.14,.1,q*(hx-1.95),.07,z-.18+a,DK)}
  // washstand, firewood, sacks of flour, the alms box by the door, staves and cloaks
  const fz=hz-.4;R.sack(-hx+.35,fz);R.sack(-hx+.85,fz,0xd8c9a0);R.barrelAt(hx-.42,fz);B(.4,.05,.3,hx-.42,.93,fz,WOOD);cyl(.16,.1,.1,hx-.42,1.0,fz,PEWTER,10);
  for(const q of[-1,1]){B(1.3,.08,.06,q*2.2,1.62,hz-.04,DK);for(let i=0;i<3;i++){const x=q*(1.75+i*.45),c=[GREEN,RED,OCHRE,BLUE][(i+(q>0?1:0))%4];if(i!==1){B(.32,.75,.1,x,1.2,hz-.08,c);B(.2,.18,.12,x,1.66,hz-.09,c)}else B(.04,1.7,.04,x,.86,hz-.09,WOOD,{rz:q*.06})}}
  B(.1,.8,.1,1.15,.4,hz-.2,DK);B(.3,.3,.24,1.15,.95,hz-.2,IRON);B(.16,.03,.04,1.15,1.115,hz-.2,0xc79a4b);R.solid(1.15,hz-.2,.3,.28);
  // a candle for the founder, and two lamps over the room
  R.lamp(-1.7,2.2,-.4);R.lamp(1.7,2.2,.9)}
});
