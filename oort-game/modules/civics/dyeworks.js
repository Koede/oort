// Dye Works: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'dyeworks',name:'Dye Works',pop:48,cost:90,hw:4.4,hd:3.4,
 line:'Vats of indigo and madder, and cloth drying in the wind.',
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*2,hd*2);B(hw*2,3,3.4,0,1.6,-hd+1.7,'plaster');B(hw*2+.06,.8,3.46,0,.5,-hd+1.7,'stone');
  gable(hw*2,3.4,3.1,1.8,'tilesClay','plaster',-hd+1.7);const fz=-hd+3.42;door(-2.6,fz,1.2,2.2);for(const x of[0,2.6])win(x,1.8,fz,1.1,1.0);
  [0x23316e,0xa8403a,0xd19a2e].forEach((col,i)=>{const x=-2.6+i*2.6;cyl(.85,.75,.8,x,.5,hd-1,0x6a4a2c,12);cyl(.88,.88,.08,x,.72,hd-1,0x2f2a26,12);cyl(.76,.76,.04,x,.92,hd-1,col,12)});
  for(const x of[-hw,0,hw])B(.16,4.6,.16,x,2.3,hd+.5,DK);B(hw*2+.3,.12,.12,0,4.55,hd+.5,DK);
  [0x23316e,0xa8403a,0xd19a2e,0x5f7a45,0x7a4a7e,0x2f6a78].forEach((col,i)=>B(1.05,1.9+hsh(i,9,1)*.8,.05,-hw+.85+i*1.42,3.45-hsh(i,9,1)*.4,hd+.5,col))
 },
 interior(R){const{THREE:T,g,W,D,box:B,cyl,glow,mat,rnd:hsh,PI,DK,WOOD,solid,shelf,table,stool,lamp}=R;
  const hx=W/2,hz=D/2,INDIGO=0x23316e,MADDER=0xa8403a,WELD=0xd19a2e,GREEN=0x5f7a45,PLUM=0x7a4a7e,TEAL=0x2f6a78,LINEN=0xf1ead8,STAVE=0x6a4a2c,IRON=0x2f2a26,CLAY=0xa86a48,ROPE=0x8a7a5a,SLAB=0x6c665e;
  const DYES=[INDIGO,MADDER,WELD,GREEN,PLUM,TEAL];
  const stain=(x,z,r,col,k)=>cyl(r,r,.006,x,.004+k*.0015,z,col,11);
  // a vat: staved tub, iron hoops, dye, a stirring pole with a paddle, a wet cloth over the rim
  const vat=(x,z,r,h,col,lean,cloth)=>{cyl(r,r*.9,h,x,h/2,z,STAVE,14);for(const y of[.14,h-.1])cyl(r*(.93+.07*y/h)+.015,r*(.93+.07*y/h)+.015,.06,x,y,z,IRON,14);
   cyl(r+.03,r+.03,.05,x,h,z,DK,14);cyl(r-.07,r-.07,.02,x,h+.025,z,col,14);
   const px=x+lean*r*.45;cyl(.028,.028,1.25,px,h+.42,z-.05,WOOD,6,.12,-lean*.42);B(.16,.05,.1,px-lean*.25,h+.04,z-.12,DK);
   if(cloth){B(.34,.05,.3,x,h+.05,z+r-.1,col);B(.34,.36,.04,x,h-.13,z+r+.04,col)}
   solid(x,z,r*2+.08,r*2+.08)};
  // the great indigo vat: middle of the back wall, on a brick hearth with a low fire
  const vz=-hz+.78;B(1.8,.28,1.4,0,.14,vz,CLAY);solid(0,vz,1.8,1.4);
  B(.56,.18,.05,0,.14,vz+.71,0x241812);for(const[x,w,h,c]of[[-.14,.14,.1,0xff7a24],[.03,.18,.15,0xff9a30],[.17,.11,.08,0xffc04a]])glow(w,h,.04,x,.06+h/2,vz+.73,c);
  cyl(.68,.6,.75,0,.655,vz,STAVE,16);for(const[y,r]of[[.45,.66],[.9,.7]])cyl(r,r,.07,0,y,vz,IRON,16);
  cyl(.72,.72,.06,0,1.04,vz,DK,16);cyl(.62,.62,.02,0,1.075,vz,INDIGO,16);
  cyl(.035,.035,1.5,.34,1.55,vz-.05,WOOD,6,.1,-.45);B(.22,.06,.12,.03,1.09,vz-.12,DK);
  // the master's colours: a great rail of dyed cloth on the back wall above the vat
  B(2.9,.08,.08,0,2.56,-hz+.12,DK);for(const q of[-1,1])cyl(.07,.07,.12,q*1.45,2.56,-hz+.12,WELD,8,0,PI/2);
  [MADDER,WELD,GREEN,INDIGO,TEAL,PLUM,MADDER].forEach((c,i)=>{const h=.72+(3-Math.abs(i-3))*.1,x=-1.2+i*.4;B(.34,h,.04,x,2.54-h/2,-hz+.08+(i%2)*.025,c);B(.34,.05,.05,x,2.54-h+.09,-hz+.085+(i%2)*.025,LINEN)});
  // working vats down the left wall
  const lx=-hx+.6;vat(lx,-hz+.75,.5,.8,MADDER,1,false);vat(lx,-1.35,.5,.8,WELD,1,true);vat(lx,1.35,.5,.8,GREEN,1,true);
  vat(-hx+1.75,-hz+.62,.42,.68,PLUM,-1,false);
  // stirring poles standing in a rack under the left window
  B(.06,.08,.8,-hx+.12,.95,0,DK);for(let i=0;i<4;i++){const z=-.28+i*.19;cyl(.024,.024,1.0,-hx+.18,.52,z,WOOD,6,0,.07);B(.04,.16,.1,-hx+.2,.1,z,DYES[i])}solid(-hx+.18,0,.36,.8);
  // powder jars on the right wall, either side of the window
  const jars=(z,len,k)=>{const x=hx-.18;shelf(x,z,len,-PI/2,[]);for(let s=0;s<3;s++){const y=.145+s*.54,n=Math.floor((len-.15)/.27);for(let i=0;i<n;i++){const u=hsh(i,s,k),h=.18+u*.1,zz=z-len/2+.21+i*.27,c=DYES[(i+s*2+k)%6];
     cyl(.09,.1,h,x-.02,y+h/2,zz,CLAY,8);cyl(.1,.1,.05,x-.02,y+h+.02,zz,c,8);B(.02,.08,.09,x-.12,y+h*.5,zz,c)}}
   for(let i=0;i<3;i++)cyl(.02,.13,.14,x,1.99,z-len/2+.3+i*.4,DYES[(i*2+k)%6],8)};
  jars(-1.55,1.5,0);jars(1.5,1.4,3);
  // the mordant table: alum crystals, iron liquor, scales, a mortar and the recipe book
  const mx=hx-1.55,mz=-hz+.75;table(mx,mz,1.6,.8,.82,WOOD);
  for(let i=0;i<6;i++)B(.09,.07+hsh(i,2,7)*.07,.09,mx-.62+hsh(i,3,7)*.3,.87,mz-.18+hsh(i,4,7)*.34,0xdfe8ea,{ry:hsh(i,5,7)*3});
  for(const[dx,dz,c]of[[-.2,-.2,IRON],[.02,-.24,0xb8693a],[.62,-.2,CLAY]]){cyl(.1,.12,.22,mx+dx,.93,mz+dz,c,9);cyl(.06,.06,.06,mx+dx,1.06,mz+dz,c,9)}
  cyl(.11,.08,.13,mx+.5,.885,mz+.14,SLAB,10);cyl(.028,.04,.2,mx+.54,1.0,mz+.14,SLAB,6,0,-.5);
  B(.03,.42,.03,mx+.22,1.03,mz,IRON);B(.46,.03,.03,mx+.22,1.23,mz,IRON);for(const q of[-1,1]){B(.008,.18,.008,mx+.22+q*.21,1.14,mz,IRON);cyl(.09,.07,.025,mx+.22+q*.21,1.05,mz,WELD,10)}
  B(.34,.04,.26,mx-.12,.85,mz+.18,MADDER);for(const q of[-1,1])B(.15,.02,.23,mx-.12+q*.077,.875,mz+.18,LINEN);
  stool(mx+.1,mz+.72);
  // swatches pinned over the table, clear of the window
  for(let i=0;i<8;i++)B(.16,.2,.02,hx-1.3+(i%4)*.24,1.95-Math.floor(i/4)*.28,-hz+.02,DYES[(i*5+1)%6]);
  // drying lines front to back, hung with dyed lengths and skeins
  for(const[x,s]of[[-hx+1.75,1],[hx-1.3,2]]){B(.025,.025,D,x,2.55,0,ROPE);
   for(let i=0;i<4;i++){const z=-hz+1.55+i*(D-2.3)/3,h=.5+hsh(i,s,5)*.25,w=.55+hsh(i,s,6)*.25,c=DYES[(i+s*3)%6];
    if((i+s)%3===0){for(let j=0;j<4;j++){cyl(.045,.06,.45,x,2.31,z-.18+j*.12,DYES[(j+i)%6],7)}}else{B(.035,h,w,x,2.54-h/2,z,c);for(const q of[-1,1])B(.06,.09,.05,x,2.55,z+q*(w/2-.08),DK)}}}
  // sacks of raw stuff front left, folded finished cloth front right
  for(const[x,z,c]of[[-hx+.4,hz-.4,WELD],[-hx+.95,hz-.35,MADDER]]){cyl(.18,.27,.48,x,.24,z,0xc9b183,9);cyl(.16,.18,.05,x,.5,z,c,9);solid(x,z,.5,.5)}
  const fx=hx-.8,fz=hz-.55;table(fx,fz,1.3,.75,.7,WOOD);
  [[-.38,4,0],[.05,3,3],[.46,2,1]].forEach(([dx,n,k])=>{for(let i=0;i<n;i++)B(.36,.075,.5,fx+dx,.74+i*.078,fz,DYES[(i*2+k)%6])});
  // baskets of undyed wool waiting by the vats
  for(const[x,z]of[[-1.45,-hz+1.75],[1.35,-hz+.4]]){cyl(.27,.21,.3,x,.15,z,0xa8824e,10);for(let i=0;i<5;i++){const a=i*1.256;cyl(.07,.11,.14,x+Math.cos(a)*.12*(i?1:0),.34+(i?0:.05),z+Math.sin(a)*.12*(i?1:0),LINEN,7)}solid(x,z,.54,.54)}
  // splashes and a drain on the floor
  [[-hx+1.35,-1.1,.3,WELD],[-hx+1.3,1.55,.34,GREEN],[-hx+1.5,-2.0,.22,MADDER],[-.6,-hz+1.75,.3,INDIGO],[.35,-hz+2.05,.16,INDIGO],[-hx+1.55,.8,.13,GREEN],[.9,.2,.18,MADDER]].forEach(([x,z,r,c],i)=>stain(x,z,r,c,i%3));
  B(.6,.014,.6,0,.008,-.1,SLAB);for(let i=-2;i<=2;i++)B(.05,.012,.48,i*.1,.02,-.1,IRON);
  lamp(0,2.3,.4);lamp(mx,2.2,mz+.2);
 }
});
