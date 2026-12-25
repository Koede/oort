// Schoolhouse: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'school',name:'Schoolhouse',pop:28,cost:90,hw:4.6,hd:3.2,
 line:'The bell calls the children in of a morning.',
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*2,hd*2);B(hw*2,3.2,hd*2,0,1.7,0,'plaster');B(hw*2+.06,.8,hd*2+.06,0,.5,0,'stone');
  gable(hw*2,hd*2,3.3,2.3,'tilesClay','plaster');door(-hw+1.4,hd+.02,1.3,2.3);for(const x of[-.7,1.3,3.3])win(x,1.9,hd+.02,1.2,1.6);for(const x of[-2.6,0,2.6])win(x,1.9,-hd-.02,1.2,1.6,PI);
  // bell cote on the ridge
  for(const q of[-.55,.55])B(.14,1.4,.14,-hw+1.4+q,6.3,0,DK);B(1.5,.12,1.0,-hw+1.4,7.02,0,DK);{const cone=new T.Mesh(new T.ConeGeometry(1,.8,4),tm('tilesClay'));cone.rotation.y=PI/4;cone.position.set(-hw+1.4,7.5,0);g.add(cone)}cyl(.18,.34,.42,-hw+1.4,6.5,0,0xc79a4b,10);
  for(const x of[-1,1.4])B(1.6,.12,.45,x,.55,hd+1.2,WOOD);for(const x of[-1.6,-.4,.8,2])B(.12,.5,.4,x,.3,hd+1.2,DK)
 },
 interior(R){const{box:B,cyl,glow,rnd,PI,DK,WOOD}=R,W=R.W,D=R.D,hx=W/2,hz=D/2,bz=-hz,CHALK=0xe8e6da,PAPER=0xf1ead8,SLATE=0x2e3a3c,IRON=0x2f2a26,RED=0xa8442f,BLUE=0x3f6486,GREEN=0x4f7a48,BR=0xc79a4b;
  // slate board: the focal point, between the back windows
  B(2.9,1.35,.06,0,1.72,bz+.03,DK);B(2.7,1.15,.04,0,1.72,bz+.07,SLATE);B(2.8,.07,.16,0,1.06,bz+.1,WOOD);
  for(let r=0;r<3;r++){let x=-1.15;for(let i=0;i<6&&x<.1;i++){const w=.09+rnd(r,i,4)*.17;B(w,.05,.01,x+w/2,2.08-r*.24,bz+.095,CHALK);x+=w+.07}}
  for(const[x,y,w,h]of[[.45,1.5,.6,.03],[1.05,1.5,.6,.03]])B(w,h,.01,x,y,bz+.095,CHALK);                // a sum
  B(.03,.42,.01,.75,1.75,bz+.095,CHALK,{rz:-.55});B(.03,.42,.01,.97,1.75,bz+.095,CHALK,{rz:.55});B(.34,.03,.01,.86,1.62,bz+.095,CHALK);   // a letter A
  for(const[x,c]of[[-.9,CHALK],[-.72,CHALK],[1.1,RED]])B(.12,.04,.04,x,1.12,bz+.12,c);
  // master's desk, tall chair, ink, bell, open book
  const mz=bz+1.15;R.rug(0,mz-.2,3,1.5,RED);R.table(0,mz,1.7,.7,.82,DK);B(1.74,.04,.74,0,.83,mz,WOOD);B(1.5,.5,.04,0,.45,mz+.3,WOOD);
  B(.3,.03,.36,-.18,.865,mz,PAPER);B(.3,.03,.36,.14,.865,mz,PAPER);B(.02,.035,.36,-.02,.87,mz,DK);
  cyl(.05,.06,.1,.45,.9,mz-.1,IRON,8);B(.02,.3,.02,.49,1.03,mz-.1,PAPER,{rz:-.4});cyl(.04,.1,.14,.65,.93,mz+.12,BR,8);cyl(.025,.025,.1,.65,1.04,mz+.12,DK,6);B(.6,.025,.05,-.5,.865,mz+.2,0x9a7446);
  B(.55,.07,.45,0,.5,bz+.5,WOOD);B(.55,1,.07,0,.95,bz+.27,DK);for(const a of[-.22,.22])B(.07,.48,.4,a,.24,bz+.5,DK);
  // children's desks and benches, two files facing the board
  const X=Math.min(hx-1.5,1.95);
  for(let r=0;r<3;r++)for(const q of[-1,1]){const x=q*X,z=-.45+r*1.12;
   B(1.6,.06,.46,x,.68,z,WOOD,{rx:.14});B(1.6,.05,.1,x,.72,z-.27,DK);for(const a of[-.72,.72]){B(.07,.66,.4,x+a,.33,z,DK)}B(1.44,.06,.06,x,.2,z,DK);R.solid(x,z,1.6,.5);
   R.bench(x,z+.48,1.5);
   for(const a of[-.4,.4]){const u=rnd(r,q+2,a>0?1:2);B(.28,.025,.22,x+a,.722,z+.02,DK,{rx:.14});B(.23,.028,.17,x+a,.725,z+.02,SLATE,{rx:.14});B(.09,.02,.015,x+a-.02,.745,z,CHALK,{rx:.14});
    if(u>.45)B(.16,.06,.2,x+a+(a>0?-.24:.24),.735,z+.02,[RED,BLUE,GREEN][(u*31|0)%3],{rx:.14})}}
  // iron-doored hearth on the left wall, with kettle, logs and the woodpile
  const sz=bz+1.15;R.hearth(-hx+.38,sz,PI/2);cyl(.12,.15,.2,-hx+.5,1.69,sz-.45,IRON,8);for(const[y,o]of[[.08,0],[.08,.18],[.22,.09]])cyl(.075,.075,.55,-hx+.35,y,sz+1.02+o,0x6a4a2c,8,0,PI/2);R.solid(-hx+.35,sz+1.11,.55,.34);
  // books: a case on the right wall, and the globe on top of it
  const kz=bz+1.25;R.shelf(-(-hx+.18),kz,1.8,-PI/2,[RED,BLUE,GREEN,BR,PAPER]);cyl(.03,.12,.14,hx-.2,1.97,kz+.4,DK,8);{const m=new R.THREE.Mesh(new R.THREE.SphereGeometry(.17,10,8),R.mat(BLUE));m.position.set(hx-.2,2.19,kz+.4);R.g.add(m);B(.2,.09,.14,hx-.31,2.22,kz+.37,GREEN)}
  B(.26,.09,.32,hx-.18,1.95,kz-.3,RED);B(.24,.08,.3,hx-.18,2.035,kz-.28,BLUE);
  // alphabet chart and a map, outside the windows
  const cx=-(hx-.95);B(1.1,1.1,.05,cx,1.65,bz+.03,DK);B(1,1,.03,cx,1.65,bz+.06,PAPER);for(let i=0;i<5;i++)for(let j=0;j<4;j++)B(.09,.12,.01,cx-.34+i*.17,1.98-j*.22,bz+.08,(i+j)%3?DK:RED);
  const mx=hx-.95;B(1.3,.95,.04,mx,1.68,bz+.04,PAPER);B(1.4,.07,.07,mx,2.18,bz+.05,DK);B(1.4,.07,.07,mx,1.18,bz+.05,DK);
  B(.5,.34,.01,mx-.25,1.78,bz+.066,GREEN);B(.24,.3,.01,mx-.08,1.55,bz+.067,GREEN);B(.36,.24,.01,mx+.33,1.66,bz+.066,0x9a7446);B(.05,.05,.01,mx+.3,1.69,bz+.075,RED);
  // cloaks and satchels on pegs by the door wall, water cask, the dunce's stool
  for(const q of[-1,1]){B(.06,.1,1.5,q*(hx-.03),1.62,hz-1,DK);for(let i=0;i<3;i++){const z=hz-1.5+i*.5,c=[RED,BLUE,GREEN][(i+(q>0?1:0))%3];B(.05,.05,.05,q*(hx-.09),1.6,z,IRON);
     if(q<0){B(.1,.72,.32,-hx+.08,1.22,z,c);B(.12,.16,.2,-hx+.09,1.62,z,c)}else{B(.02,.36,.02,hx-.1,1.42,z,DK);B(.14,.24,.3,hx-.11,1.12,z,0x7a5232);B(.15,.1,.31,hx-.11,1.22,z,DK)}}}
  R.barrelAt(hx-.45,hz-.45);cyl(.06,.05,.12,hx-.45,.96,hz-.45,BR,8);
  R.stool(-hx+.45,hz-.45);cyl(.01,.13,.4,-hx+.45,.69,hz-.45,PAPER,8);
  R.lamp(-1.9,2.25,.3);R.lamp(1.9,2.25,.3)}
});
