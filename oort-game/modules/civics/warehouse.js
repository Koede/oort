// Warehouse: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'warehouse',name:'Warehouse',pop:34,cost:110,hw:5.0,hd:3.8,
 line:'Caravan goods and festival stock wait under lock.',
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*2,hd*2);B(hw*2,4.6,hd*2,0,2.4,0,'planks',{tint:0xc9b199});B(hw*2+.1,1.3,hd*2+.1,0,.75,0,'stone');
  for(let i=0;i<=4;i++){const x=-hw+i*hw/2;B(.26,4.6,.16,x,2.4,hd+.03,DK);B(.26,4.6,.16,x,2.4,-hd-.03,DK)}
  gable(hw*2,hd*2,4.7,2.4,'tilesClay','planks');
  B(2.6,2.8,.14,0,1.4,hd+.14,0x4a3424);B(.08,2.8,.16,0,1.4,hd+.16,DK);for(const q of[-1,1]){B(2.4,.1,.06,q*.65,1.4,hd+.24,0x2f2a26,{rz:q*.86})}B(3,.24,.3,0,2.95,hd+.14,DK);
  B(1.3,1.3,.12,0,4.1,hd+.14,0x2a1d14);B(.2,.2,1.7,0,5.25,hd+.7,DK);B(.04,2.2,.04,0,4.1,hd+1.45,0x8a7a5a);B(.6,.5,.6,0,2.9,hd+1.45,WOOD);   // loading hoist
  for(const x of[-3.6,3.6])win(x,3.4,hd+.1,.8,.8);
  for(const[x,y,z,sz]of[[-4,.45,hd+.8,.85],[-3,.4,hd+.7,.75],[-3.6,1.2,hd+.75,.65],[3.9,.4,hd+1,.75]])B(sz,sz,sz,x,y,z,0x9a7446);barrel(2.6,hd+.6);barrel(3.2,hd+.55)
 },
 interior(R){const{THREE:T,g,W,D,box:B,cyl,mat,rnd,PI,DK,WOOD}=R;const hx=W/2,hz=D/2;
  const CR=0x9a7446,CR2=0xb08a58,SK=0xa68d64,IRON=0x2f2a26,ROPE=0x8a7a5a,CLOTH=[0xa8403a,0x23316e,0xd19a2e,0x5f7a45],PAPER=0xece2c6;
  const crate=(x,y,z,s,c)=>{B(s,s,s,x,y+s/2,z,c||CR);B(s+.02,.05,s+.02,x,y+s*.78,z,DK);B(s+.02,.05,s+.02,x,y+s*.2,z,DK)};
  const sack=(x,y,z,s)=>{s=s||1;cyl(.2*s,.22*s,.3*s,x,y+.15*s,z,SK,7);cyl(.09*s,.2*s,.13*s,x,y+.365*s,z,SK,7);cyl(.055*s,.055*s,.04,x,y+.44*s,z,DK,7);cyl(.09*s,.05*s,.07*s,x,y+.49*s,z,SK,7)};
  const keg=(x,y,z)=>{cyl(.21,.18,.48,x,y+.24,z,0x6a4a2c,10);cyl(.22,.22,.04,x,y+.36,z,IRON,10);cyl(.205,.205,.04,x,y+.1,z,IRON,10)};
  // tall rack: centre x,z, length, running along x (side=0) or along z (side=1)
  const rack=(x,z,len,side,seed,solid)=>{const d=.58,P=(u,v)=>side?[x+v,z+u]:[x+u,z+v],S=(u,y,v,w,h,dp,c)=>{const[a,b]=P(u,v);B(side?dp:w,h,side?w:dp,a,y,b,c)};
   for(const a of[-1,0,1])for(const b of[-1,1])S(a*(len/2-.04),1.26,b*(d/2-.04),.08,2.52,.08,DK);
   const n=Math.floor(len/.5),step=len/n;
   for(let s=0;s<3;s++){const y=.14+s*.84;S(0,y,0,len,.06,d,WOOD);
    for(let i=0;i<n;i++){const[a,b]=P(-len/2+step*(i+.5),0),u=rnd(i,s,seed),k=Math.floor(rnd(seed,i,s)*4);
     if(k===0)crate(a,y+.03,b,.34+u*.1,u>.5?CR:CR2);else if(k===1)sack(a,y+.03,b,.85+u*.25);else if(k===2)keg(a,y+.03,b);
     else for(let j=0;j<3;j++)cyl(.11,.11,d-.04,a+(side?0:(j===2?0:j*.23-.115)),y+.14+(j===2?.19:0),b+(side?(j===2?0:j*.23-.115):0),CLOTH[(i+j+s)%4],8,side?0:PI/2,side?PI/2:0)}}
   S(0,2.53,0,len,.05,d,WOOD);
   if(solid!==0){const[a,b]=P(0,0);R.solid(a,b,side?d:len,side?len:d)}};
  for(const q of[-1,1])rack(q*(hx-.94),-hz+.31,1.8,0,q+5);
  rack(-hx+.31,-1.6,1.8,1,11);rack(-hx+.31,1.75,2.2,1,17);rack(-2.3,.1,2.0,1,23);
  // focal point: the tally board and desk on the back wall
  B(2.5,1.25,.06,0,1.78,-hz+.04,DK);B(2.34,1.09,.04,0,1.78,-hz+.08,0x3a423c);B(2.7,.1,.14,0,2.45,-hz+.08,WOOD);
  for(let r=0;r<4;r++){const y=2.15-r*.25;B(.2,.13,.02,-.95,y,-hz+.11,CLOTH[r]);for(let i=0,n=5+Math.floor(rnd(r,3,9)*9);i<n;i++)B(.022,.15,.015,-.68+i*.09+Math.floor(i/5)*.07,y,-hz+.105,PAPER);
   for(let i=4;i<5+Math.floor(rnd(r,3,9)*9)-0;i+=5)B(.42,.02,.015,-.68+(i-2)*.09+Math.floor(i/5)*.07,y,-hz+.115,PAPER,{rz:.3})}
  const tz=-hz+.85;R.table(0,tz,1.9,.66,.84);
  B(1.86,.62,.04,0,.45,tz+.28,WOOD);
  for(const q of[-1,1])B(.3,.03,.4,-.35+q*.155,.86,tz,PAPER,{rz:q*.06});B(.03,.04,.4,-.35,.865,tz,0xa8403a);
  cyl(.05,.06,.09,.05,.885,tz-.1,IRON,8);B(.015,.22,.04,.08,.99,tz-.1,PAPER,{rz:-.4});
  cyl(.02,.02,.42,.55,1.05,tz,0xc89a3a,6);B(.5,.025,.025,.55,1.25,tz,0xc89a3a);for(const q of[-1,1]){B(.012,.2,.012,.55+q*.23,1.15,tz,ROPE);cyl(.1,.07,.03,.55+q*.23,1.04,tz,0xc89a3a,10)}
  for(let i=0;i<3;i++)cyl(.04,.04,.04+i*.03,-.82+i*.1,.86+i*.015,tz+.12,0xc89a3a,8);
  R.stool(0,-hz+.3);
  for(const q of[-1,1]){keg(q*1.5,0,-hz+.3);R.solid(q*1.5,-hz+.3,.46,.46)}
  R.lamp(-1.1,2.15,tz);R.lamp(1.1,2.15,tz);
  // the hoist: ceiling beam, pulley, a slung crate over a loading pallet, and a windlass
  const ox=1.75,oz=-.35;B(2.6,.16,.18,2.2,2.68,oz,DK);cyl(.15,.15,.07,ox,2.45,oz,IRON,12,PI/2);B(.05,.2,.12,ox,2.54,oz,IRON);
  B(.035,.4,.035,ox,2.2,oz,ROPE);for(const q of[-1,1]){B(.03,.54,.03,ox+q*.16,1.84,oz,ROPE,{rz:q*.66})}
  crate(ox,1.12,oz,.58,CR2);for(const q of[-1,1]){B(.03,.62,.62,ox+q*.305,1.42,oz,ROPE);}B(.64,.03,.62,ox,1.11,oz,ROPE);
  for(let i=0;i<4;i++)B(1.1,.08,.18,ox,.1,oz-.33+i*.22,WOOD);for(const q of[-1,0,1])B(.1,.06,.84,ox+q*.45,.03,oz,DK);
  sack(ox-.27,.14,oz-.1,1.05);sack(ox+.24,.14,oz+.12,1.15);R.solid(ox,oz,1.1,.9);
  const wx=3.05;B(.03,1.62,.03,(wx+ox)/2+.63,1.75,oz,ROPE);B((wx-ox),.03,.03,(wx+ox)/2,2.55,oz,ROPE);
  for(const q of[-1,1])B(.12,1.0,.12,wx,.5,oz+q*.3,DK);cyl(.16,.16,.5,wx,.9,oz,WOOD,10,PI/2);cyl(.17,.17,.2,wx,.9,oz,ROPE,10,PI/2);
  B(.05,.34,.05,wx,1.02,oz+.4,IRON);B(.05,.05,.18,wx,1.18,oz+.47,IRON);R.solid(wx,oz,.34,.8);
  // right wall: cloth bolts on a low stand, stacked goods
  for(const z of[-2.15,-1.05]){B(.6,1.0,.08,hx-.3,.5,z,DK)}
  for(let s=0;s<3;s++)for(let j=0;j<3-(s===2?1:0);j++){cyl(.1,.1,1.4,hx-.48+j*.19+(s===2?.1:0),.6+s*.19,-1.6,CLOTH[(s+j*2)%4],8,PI/2);}
  B(.62,.06,1.2,hx-.3,.47,-1.6,WOOD);crate(hx-.3,0,-1.6,.44,CR);R.solid(hx-.31,-1.6,.62,1.45);
  crate(hx-.45,0,1.35,.8);crate(hx-.5,.8,1.3,.56,CR2);crate(hx-.38,0,2.1,.62,CR2);R.solid(hx-.45,1.6,.86,1.6);
  for(const[x,z]of[[hx-.3,2.85],[hx-.78,2.9],[hx-1.26,2.95]]){keg(x,0,z);R.solid(x,z,.46,.46)}
  keg(hx-.55,.48,2.88);
  for(const[x,z,s]of[[hx-.32,.35,1.1],[hx-.3,-.2,.95],[hx-.7,.1,1],[-hx+1.2,2.95,1.1],[-hx+1.68,3,.95]]){sack(x,0,z,s);R.solid(x,z,.44,.44)}
  R.rug(0,.8,1.3,3.4,0x8a6a48,0x5a4430);R.lamp(0,2.5,.9);
 }
});
