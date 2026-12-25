// Map House: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'maphouse',name:'Map House',pop:66,cost:110,hw:4.0,hd:3.2,
 line:'Every coast anyone has seen, drawn, rolled and for sale.',
 paint:{wall:0xd8ccae,floor:0x6e4e32,beam:0x3d2e20,trim:0x8a7a62},
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,hip,base,lantern,mat,PI,DK,WOOD}=K;
  const PARCH=0xe6d3a3,SEA=0x2f6a86,LAND=0x6f8a46,RED=0xa8403a,BRASS=0xc99a3a;
  base(hw*2,hd*2);B(hw*2,3.1,hd*2,0,1.65,0,'plaster');B(hw*2+.08,.6,hd*2+.08,0,.4,0,'stone');
  for(const x of[-hw,hw])for(const z of[-hd,hd])B(.3,3.1,.3,x,1.65,z,DK);B(hw*2+.16,.16,hd*2+.16,0,3.14,0,DK);
  hip(hw*2+.8,hd*2+.8,3.2,1.5,'tilesTeal');
  door(0,hd+.02,1.3,2.25);for(const x of[-2.5,2.5])win(x,1.75,hd+.04,1.2,1.1);
  for(const s of[-1,1])for(const z of[-1.4,1.4])win(s*(hw+.04),1.75,z,.9,1.0,s*PI/2);
  // the sign: a painted sea chart over the door
  const sz=hd+.45;B(2.7,1.0,.1,0,3.02,sz,DK);B(2.5,.82,.04,0,3.02,sz+.06,SEA);
  for(const[x,y,w,h]of[[-.8,.1,.55,.4],[-.55,-.14,.45,.24],[.2,.16,.4,.28],[.75,-.1,.6,.36],[.95,.2,.3,.2]])B(w,h,.02,x,3.02+y,sz+.09,LAND);
  for(let i=0;i<6;i++)B(.09,.05,.02,-.4+i*.17,2.88+Math.sin(i*1.1)*.12,sz+.11,PARCH);for(const r of[-1,1])B(.24,.05,.02,.74,2.93,sz+.12,RED,{rz:r*PI/4});
  // lookout turret, crowned with a great globe
  B(2.3,1.9,2.3,0,4.9,0,'plaster');for(const x of[-1.15,1.15])for(const z of[-1.15,1.15])B(.2,1.9,.2,x,4.9,z,DK);
  win(0,5.15,1.17,.9,.8);for(const s of[-1,1])win(s*1.17,5.15,0,.9,.8,s*PI/2);
  B(2.7,.14,2.7,0,5.9,0,DK);hip(2.9,2.9,5.95,.8,'tilesTeal');cyl(.07,.1,.7,0,6.95,0,DK,8);
  const gy=7.8,ball=(r,x,y,z,col,sy)=>{const m=new T.Mesh(new T.SphereGeometry(r,12,9),mat(col));m.position.set(x,y,z);if(sy)m.scale.set(1,sy,1);g.add(m)};
  ball(.62,0,gy,0,SEA);for(const[a,b,r]of[[.3,.4,.27],[-.5,-.1,.22],[1.4,-.35,.2],[2.6,.25,.26],[-1.8,.5,.18],[.7,-.6,.15]])ball(r,Math.sin(a)*Math.cos(b)*.45,gy+Math.sin(b)*.45,Math.cos(a)*Math.cos(b)*.45,LAND);
  for(const[rx,ry]of[[PI/2,0],[.35,.5]]){const m=new T.Mesh(new T.TorusGeometry(.78,.035,6,24),mat(BRASS));m.position.set(0,gy,0);m.rotation.set(rx,ry,0);g.add(m)}
  cyl(.02,.02,.5,0,gy+.85,0,BRASS,6);
  // compass rose paved before the door
  const cz=hd+.65;cyl(.62,.62,.2,0,.05,cz,PARCH,20);for(let i=0;i<4;i++)B(.09,.02,1.16,0,.16+i*.003,cz,i<2?RED:DK,{ry:i*PI/4});cyl(.12,.12,.03,0,.18,cz,BRASS,10);
  // rolled charts for sale in tubs under the windows
  for(const x of[-2.9,2.9]){cyl(.3,.25,.68,x,.34,hd+.6,0x6a4a2c,10);cyl(.32,.32,.05,x,.52,hd+.6,DK,10);
   for(let i=0;i<5;i++){const a=i*1.256;cyl(.06,.06,.8,x+Math.cos(a)*.14,.87+(i%3)*.08,hd+.6+Math.sin(a)*.14,i%2?PARCH:0xf4efe4,8,Math.sin(a)*.15,-Math.cos(a)*.15)}}
  lantern(-1.05,2.0,hd+.25,0xffd27a);lantern(1.05,2.0,hd+.25,0xffd27a)
 },
 interior(R){const{THREE:T,g,W,D,box:B,cyl,glow,mat,rnd:hsh,PI,DK,WOOD,solid,table,stool,rug,lamp}=R;
  const hx=W/2,hz=D/2,PARCH=0xe6d3a3,PALE=0xf4efe4,SEA=0x5d93a8,LAND=0x7f9a52,HILL=0xb08a50,RED=0xa8403a,INK=0x26324e,BRASS=0xc99a3a,GREEN=0x3f6a50;
  const roll=(x,y,z,len,ax,col,tie,r)=>{r=r||.055;const rx=ax==='z'?PI/2:0,rz=ax==='x'?PI/2:0;cyl(r,r,len,x,y,z,col,8,rx,rz);if(tie)cyl(r+.006,r+.006,.05,x,y,z,tie,8,rx,rz)};
  // ---- the great wall map, between the back windows ----
  const mw=Math.min(3.1,.44*W-1.0),bz=-hz+.02;
  B(mw,1.6,.03,0,1.8,bz,SEA);for(const y of[2.63,.97]){cyl(.055,.055,mw+.2,0,y,bz+.07,DK,8,0,PI/2);for(const q of[-1,1])cyl(.085,.085,.07,q*(mw/2+.12),y,bz+.07,BRASS,8,0,PI/2)}
  const land=(u,v,w,h,c,k)=>B(w*mw,h,.012,u*mw,1.8+v,bz+.022+k*.004,c);
  for(const[u,v,w,h]of[[-.3,.3,.24,.46],[-.24,.02,.16,.3],[-.36,-.38,.14,.3],[.04,.42,.16,.22],[.1,-.2,.2,.44],[.18,-.45,.1,.2],[.32,.24,.22,.42],[.38,.0,.12,.2],[-.06,-.55,.07,.1],[-.1,.1,.05,.08]])land(u,v,w,h,LAND,0);
  for(const[u,v]of[[-.31,.34],[-.27,.26],[.3,.28],[.34,.18],[.09,-.14]])land(u,v,.03,.07,HILL,1);
  for(let i=0;i<11;i++){const t=i/10;land(-.22+t*.5,-.15+Math.sin(t*5)*.18,.022,.035,RED,2)}
  for(const r of[-1,1])B(.2,.04,.012,.3*mw,1.45,bz+.05,RED,{rz:r*PI/4});
  for(let i=0;i<4;i++)B(.035,.34,.012,-.14*mw,1.3,bz+.036+i*.003,i%2?INK:PARCH,{rz:i*PI/4});
  // plan chest below, with an astrolabe and ink
  B(mw,.72,.55,0,.36,-hz+.3,WOOD);B(mw+.08,.06,.6,0,.75,-hz+.31,DK);solid(0,-hz+.31,mw+.08,.6);
  for(let j=0;j<3;j++){B(mw-.1,.02,.02,0,.2+j*.22,-hz+.585,DK);for(const x of[-mw*.3,0,mw*.3])B(.14,.035,.03,x,.11+j*.22,-hz+.59,BRASS)}
  const ast=new T.Mesh(new T.TorusGeometry(.14,.018,6,18),mat(BRASS));ast.position.set(-mw*.36,.93,-hz+.3);g.add(ast);B(.24,.02,.02,-mw*.36,.93,-hz+.3,BRASS,{rz:.7});B(.02,.24,.02,-mw*.36,.93,-hz+.3,BRASS);
  for(const[x,c]of[[mw*.28,INK],[mw*.36,RED]]){cyl(.05,.06,.1,x,.83,-hz+.38,c,8);B(.015,.26,.015,x+.02,.96,-hz+.38,PALE,{rz:-.3})}
  roll(.05,.83,-hz+.22,.7,'x',PARCH,RED);roll(.1,.83,-hz+.38,.55,'x',PALE,INK);
  // ---- scroll racks: pigeonholes full of rolled charts ----
  // wall: 'back' (cells face +z), 'left' or 'right'
  const rack=(cx,cz,len,wall,k)=>{const back=wall==='back',s=wall==='right'?-1:1,at=(a,dep)=>back?[cx+a,cz+dep]:[cx+s*dep,cz+a],
    put=(a,y,dep,la,h,ld,c)=>{const[x,z]=at(a,dep);B(back?la:ld,h,back?ld:la,x,y,z,c)};
   const n=Math.max(2,Math.round(len/.36)),cw=len/n;for(let i=0;i<=n;i++)put(-len/2+i*cw,.98,0,.04,1.96,.36,DK);for(let j=0;j<=5;j++)put(0,.04+j*.384,0,len,.04,.36,WOOD);
   for(let i=0;i<n;i++)for(let j=0;j<5;j++){const u=hsh(i,j,k);if(u<.14)continue;const m=u>.6?3:2;for(let q=0;q<m;q++){const[x,z]=at(-len/2+(i+.5)*cw+(q-(m-1)/2)*.1,.03+hsh(q,i*7+j,k)*.07);
      roll(x,.115+j*.384+(q===2?.08:0),z,.32,back?'z':'x',hsh(i,q,j+k)>.5?PARCH:PALE,q?null:[RED,INK,GREEN][(i+j)%3])}}
   for(let i=0;i<3;i++){const[x,z]=at(-len/2+.3+i*(len-.6)/2,0);roll(x,2.04+(i%2)*.03,z,.5,back?'x':'z',i%2?PALE:PARCH,RED,.07)}
   solid(cx,cz,back?len:.36,back?.36:len)};
  const cl=hx-(.22*W+.55);rack(-hx+cl/2+.05,-hz+.2,cl,'back',1);rack(hx-cl/2-.05,-hz+.2,cl,'back',2);
  rack(-hx+.2,-1.65,1.6,'left',3);rack(hx-.2,-1.65,1.6,'right',4);
  // ---- drafting tables: tilted boards with half-drawn coasts, down the left side ----
  const draft=(x,z,k)=>{const q=new T.Group();q.position.set(x,.92,z);q.rotation.z=-.32;g.add(q);const b=BTINN.kit.box;
   b(q,.8,.05,1.15,0,0,0,WOOD);b(q,.64,.012,.95,-.02,.032,0,PALE);b(q,.05,.05,1.15,.42,.035,0,DK);
   for(let i=0;i<9;i++)b(q,.07+hsh(i,k,2)*.07,.006,.06+hsh(i,k,3)*.08,-.2+Math.sin(i*.6+k)*.11,.041,-.38+i*.092,i<6?LAND:INK);
   b(q,.02,.015,.7,.16,.045,.05,DK);b(q,.3,.012,.02,.12,.046,.28,BRASS);
   for(const a of[-1,1]){B(.07,.78,.07,x-.26,.39,z+a*.48,DK);B(.07,.62,.07,x+.26,.31,z+a*.48,DK);B(.6,.05,.05,x,.2,z+a*.48,DK)}
   solid(x,z,.82,1.15);stool(x+.72,z);cyl(.05,.05,.09,x-.3,1.11,z-.45,INK,8)};
  draft(-hx+.6,.35,1);draft(-hx+.6,1.95,5);
  // ---- the globe on its stand ----
  const gx=1.55,gz=-hz+1.55,gy=1.05,ball=(r,x,y,z,col)=>{const m=new T.Mesh(new T.SphereGeometry(r,14,10),mat(col));m.position.set(x,y,z);g.add(m)};
  ball(.4,gx,gy,gz,SEA);for(const[a,b,r]of[[.2,.3,.19],[-.6,-.2,.14],[-.9,.5,.11],[1.3,-.4,.13],[2.5,.2,.17],[-2.2,0,.15],[.6,-.7,.09]])ball(r,gx+Math.sin(a)*Math.cos(b)*.28,gy+Math.sin(b)*.28,gz+Math.cos(a)*Math.cos(b)*.28,LAND);
  const mer=new T.Mesh(new T.TorusGeometry(.46,.022,6,24),mat(BRASS));mer.position.set(gx,gy,gz);mer.rotation.y=.4;g.add(mer);
  cyl(.035,.05,.45,gx,.36,gz,DK,8);cyl(.28,.32,.08,gx,.08,gz,DK,12);for(let i=0;i<3;i++){const a=i*2.09;B(.05,.05,.5,gx+Math.sin(a)*.2,.14,gz+Math.cos(a)*.2,WOOD,{ry:a})}solid(gx,gz,.92,.92);
  // ---- the chart table: an open map held flat by weights ----
  const tx=-.55,tz=-.35;rug(0,-.3,3.6,2.6,GREEN,BRASS);table(tx,tz,1.5,.95,.8,WOOD);
  B(1.24,.01,.74,tx,.806,tz,PARCH);for(const[u,v,w,d]of[[-.3,-.1,.3,.34],[-.18,.14,.2,.18],[.28,.06,.34,.3],[.4,-.2,.16,.14],[.02,-.22,.1,.1]])B(w,.006,d,tx+u,.815,tz+v,LAND);
  for(let i=0;i<7;i++)B(.04,.005,.025,tx-.14+i*.055,.82,tz+.04-Math.sin(i*.9)*.09,RED);
  for(const a of[-1,1])for(const b of[-1,1])cyl(.04,.05,.06,tx+a*.6,.84,tz+b*.34,BRASS,8);
  for(const q of[-1,1])B(.016,.24,.016,tx+.1+q*.04,.93,tz+.2,BRASS,{rz:q*.33});cyl(.09,.09,.04,tx-.5,.825,tz+.2,BRASS,12);cyl(.072,.072,.008,tx-.5,.849,tz+.2,PALE,12);B(.012,.008,.12,tx-.5,.857,tz+.2,RED,{ry:.6});
  // ---- the seller's counter, front right ----
  const sx=hx-1.0,sz=1.35;B(.65,.86,1.6,sx,.43,sz,WOOD);B(.75,.07,1.72,sx,.9,sz,DK);solid(sx,sz,.75,1.72);
  for(const dz of[-.45,0,.45])B(.02,.5,.34,sx-.335,.45,sz+dz,DK);
  for(let i=0;i<5;i++)roll(sx-.05+(i>2?.03:0),.99+(i>2?.1:0),sz-.6+(i%3)*.12+(i>2?.06:0),.5,'x',i%2?PALE:PARCH,RED);
  B(.34,.05,.26,sx,.96,sz+.2,INK);B(.3,.012,.22,sx,.99,sz+.2,PALE);cyl(.09,.07,.09,sx+.05,.98,sz+.6,BRASS,10);
  stool(hx-.4,sz);
  // framed charts above and beside the counter, clear of the window
  const framed=(z,y,w,h,k)=>{B(.03,h+.1,w+.1,hx-.015,y,z,DK);B(.012,h,w,hx-.035,y,z,k%2?PARCH:SEA);for(let i=0;i<4;i++)B(.008,h*(.12+hsh(i,k,4)*.2),w*(.12+hsh(i,k,5)*.18),hx-.043-i*.002,y+(hsh(i,k,6)-.5)*h*.55,z+(hsh(i,k,7)-.5)*w*.65,LAND)};
  framed(.95,1.85,.55,.65,1);framed(1.65,1.95,.6,.5,2);framed(2.35,1.8,.5,.65,3);
  for(const[z,y,w,h]of[[-.75,1.75,.55,.6]]){B(.03,h+.1,w+.1,-hx+.015,y,z,DK);B(.012,h,w,-hx+.035,y,z,PARCH)}
  for(const[z,k]of[[1.0,2],[2.1,4]]){B(.03,.7,.62,-hx+.015,1.85,z,PALE);for(let i=0;i<5;i++)B(.008,.05+hsh(i,k,8)*.1,.06+hsh(i,k,9)*.1,-hx+.035+i*.002,1.68+i*.08,z-.18+hsh(i,k,1)*.36,i%2?INK:LAND);B(.02,.05,.05,-hx+.04,2.18,z,RED)}
  // barrels of rolled maps by the door
  for(const[x,z]of[[-1.55,hz-.45],[hx-.45,hz-.45]]){cyl(.3,.25,.62,x,.31,z,0x6a4a2c,10);cyl(.31,.31,.05,x,.48,z,DK,10);
   for(let i=0;i<6;i++){const a=i*1.047;cyl(.05,.05,.75,x+Math.cos(a)*.14,.72+(i%3)*.08,z+Math.sin(a)*.14,i%2?PARCH:PALE,8,Math.sin(a)*.14,-Math.cos(a)*.14)}solid(x,z,.64,.64)}
  lamp(tx,2.25,tz);lamp(-hx+1.1,2.3,1.2);lamp(sx-.1,2.3,sz);
 }
});
