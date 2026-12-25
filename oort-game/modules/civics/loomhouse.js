// Loom House: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'loomhouse',name:'Loom House',pop:36,cost:80,hw:4.6,hd:3.4,
 line:'Looms clack and wheels hum: wool cloth and awning canvas for the whole town.',
 paint:{wall:0xe0d2b4,floor:0x80603e,beam:0x4a3a28,trim:0x9a8a70},
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,base,lantern,mat,rnd:hsh,PI,DK,WOOD}=K;
  const RED=0xa8403a,CREAM=0xf0e6cc,BLUE=0x2f5a80,OCHRE=0xd19a2e,WOOL=0xe9e2d0;
  base(hw*2,hd*2);B(hw*2,3.2,hd*2,0,1.7,0,'plaster');B(hw*2+.08,.9,hd*2+.08,0,.55,0,'stone');
  for(const x of[-hw,-2.7,-1.15,1.15,2.7,hw])B(.18,3.2,.1,x,1.7,hd+.02,DK);B(hw*2+.1,.18,.14,0,3.22,hd+.02,DK);
  gable(hw*2,hd*2,3.3,1.9,'tilesTeal','planks');
  door(0,hd+.03,1.5,2.25);
  for(const x of[-3.6,-1.95,1.95,3.6])win(x,1.7,hd+.06,.95,1.2);
  for(const s of[-1,1])win(s*(hw+.06),1.8,0,1.1,1.0,s*PI/2);
  // striped awning canvas along the whole front
  const n=16,sw=(hw*2+.3)/n;for(let i=0;i<n;i++){const x=-hw-.15+sw*(i+.5),c=i%2?CREAM:RED;B(sw,.05,1.2,x,2.73,hd+.58,c,{rx:.3});B(sw,.22,.04,x,2.45,hd+1.15,c)}
  for(const x of[-hw,-1.15,1.15,hw])B(.11,2.55,.11,x,1.27,hd+1.1,DK);
  // weaving loft gable with a great spinning wheel for a sign
  const bz=hd+.04;B(3.0,1.5,2.2,0,4.0,bz-1.1,'plaster');for(const s of[-1,1]){B(.16,1.5,.14,s*1.5,4.0,bz,DK);B(2.05,.14,2.9,s*.86,5.2,bz-1.15,'tilesTeal',{rz:-s*.52})}
  const G2=new T.BufferGeometry();G2.setAttribute('position',new T.Float32BufferAttribute([-1.5,4.75,bz,1.5,4.75,bz,0,5.6,bz],3));G2.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,.4],2));G2.computeVertexNormals();g.add(new T.Mesh(G2,mat(0x78563a)));
  B(.2,.2,3.0,0,5.73,bz-1.15,0x45382c);
  const ring=(r,t,x,y,z,c)=>{const m=new T.Mesh(new T.TorusGeometry(r,t,6,20),mat(c));m.position.set(x,y,z);g.add(m)};
  const wy=4.35,wz=bz+.2;ring(.82,.075,0,wy,wz,0x5a3c24);ring(.68,.03,0,wy,wz,OCHRE);for(let i=0;i<4;i++)B(1.6,.07,.06,0,wy,wz,0x5a3c24,{rz:i*PI/4});cyl(.17,.17,.16,0,wy,wz+.03,OCHRE,10,PI/2);
  // wool bales by the front, dyed skeins drying on the side wall, canvas rolls
  const bale=(x,y,z,w)=>{B(w,.6,.62,x,y+.3,z,WOOL);for(const q of[-.24,.24])B(.05,.63,.65,x+q*w,y+.31,z,0x8a7a5a);for(const q of[-1,1])cyl(.1,.14,.1,x+q*.1,y+.63,z,WOOL,7)};
  bale(3.75,0,hd+.62,.85);bale(2.85,0,hd+.7,.75);bale(3.45,.62,hd+.64,.75);
  B(.07,.07,4.4,hw+.4,2.55,0,DK);for(const z of[-2.1,2.1])B(.45,.07,.07,hw+.2,2.55,z,DK);
  [BLUE,RED,OCHRE,WOOL,0x5f7a45,BLUE,RED].forEach((c,i)=>{if(i===3)return;const z=-1.8+i*.6;cyl(.13,.16,.66,hw+.4,2.18,z,c,8);cyl(.07,.07,.12,hw+.4,2.52,z,c,6)});
  [RED,BLUE,CREAM,OCHRE].forEach((c,i)=>cyl(.11,.11,1.3,-3.55+(i%3)*.24+(i>2?.12:0),.22+(i>2?.2:0),hd+.55,c,8,0,PI/2));
  lantern(.98,1.85,hd+.25,0xffd27a);
 },
 interior(R){const{THREE:T,g,W,D,box:B,cyl,mat,rnd,PI,DK,WOOD}=R;const hx=W/2,hz=D/2;
  const RED=0xa8403a,CREAM=0xf0e6cc,BLUE=0x23316e,OCHRE=0xd19a2e,GREEN=0x5f7a45,WOOL=0xe9e2d0,TWINE=0x8a7a5a,COL=[RED,BLUE,OCHRE,GREEN];
  const ball=(x,y,z,r,c)=>{cyl(r*.6,r,r*.8,x,y+r*.4,z,c,8);cyl(r*.15,r*.6,r*.6,x,y+r*1.1,z,c,8)};
  const basket=(x,z,c)=>{cyl(.24,.18,.3,x,.15,z,0x9a7446,10);cyl(.255,.255,.04,x,.3,z,DK,10);for(const[a,b]of[[-.09,-.05],[.1,0],[-.01,.1]])ball(x+a,.27,z+b,.11,c);R.solid(x,z,.5,.5)};
  // focal point: a great tapestry loom against the back wall, half woven
  const bz=-hz+.22;for(const s of[-1,1]){B(.16,2.6,.18,s*1.38,1.3,bz,DK);B(.2,.12,.55,s*1.38,.06,bz+.08,DK)}
  B(3.0,.18,.2,0,2.45,bz,WOOD);B(3.0,.18,.2,0,.42,bz+.04,WOOD);for(const s of[-1,1])cyl(.13,.13,.08,s*1.52,2.45,bz,DK,8,0,PI/2);
  for(let i=0;i<31;i++)B(.018,1.95,.018,-1.2+i*.08,1.42,bz+.02,CREAM);
  [[.56,.14,BLUE],[.68,.1,OCHRE],[1.0,.54,RED],[1.32,.1,OCHRE],[1.44,.14,BLUE]].forEach(([y,h,c])=>B(2.48,h,.04,0,y,bz+.05,c));
  for(const x of[-.8,0,.8])for(const[w,c,z]of[[.34,CREAM,.075],[.22,BLUE,.085],[.1,OCHRE,.095]])B(w,w,.02,x,1.0,bz+z,c,{rz:PI/4});
  for(const[x,w,c]of[[-.78,.9,GREEN],[.5,.6,RED]])B(w,.2,.035,x,1.6,bz+.05,c);
  R.solid(0,bz+.05,3.1,.45);R.bench(0,bz+.72,1.7,0);
  // floor loom with cloth on the beam
  const floorLoom=(x,z,c,c2)=>{for(const a of[-1,1]){for(const[dz,h]of[[-.55,1.0],[0,1.75],[.55,.85]])B(.1,h,.1,x+a*.66,h/2,z+dz,DK);B(.08,.1,1.2,x+a*.66,.5,z,WOOD)}
   B(1.42,.12,.12,x,1.72,z,WOOD);cyl(.1,.1,1.3,x,.92,z-.55,c,10,0,PI/2);cyl(.09,.09,1.3,x,.8,z+.55,CREAM,10,0,PI/2);
   for(let i=0;i<15;i++)B(.018,.018,.6,x-.56+i*.08,.91,z-.28,CREAM,{rx:.05});
   B(1.18,.03,.56,x,.85,z+.27,c);for(const q of[.1,.34])B(1.19,.035,.07,x,.853,z+q,c2);
   for(const a of[-1,1])B(.04,.82,.05,x+a*.6,1.28,z,WOOD);B(1.24,.07,.08,x,.91,z,WOOD);B(1.24,.05,.05,x,1.35,z,WOOD);for(let i=0;i<13;i++)B(.01,.4,.01,x-.54+i*.09,1.13,z,TWINE);
   B(.24,.05,.08,x+.2,.9,z+.12,DK);R.solid(x,z,1.44,1.24);R.bench(x,z+.95,1.0,0)};
  floorLoom(-2.6,-.75,BLUE,CREAM);
  // spinning wheels
  const ring=(r,t,x,y,z,c)=>{const m=new T.Mesh(new T.TorusGeometry(r,t,5,18),mat(c));m.position.set(x,y,z);g.add(m)};
  const wheel=(x,z,c)=>{ring(.42,.04,x,.82,z,WOOD);for(let i=0;i<4;i++)B(.82,.035,.035,x,.82,z,WOOD,{rz:i*PI/4});cyl(.07,.07,.14,x,.82,z,DK,8,PI/2);
   for(const a of[-1,1])B(.07,.86,.07,x+a*.14,.42,z-.09,DK,{rz:a*.18});B(1.05,.08,.22,x+.2,.36,z-.06,DK);for(const a of[-.25,.65])B(.06,.36,.06,x+a,.18,z-.06,DK);
   B(.07,.64,.07,x+.66,.68,z-.04,DK);cyl(.03,.03,.3,x+.66,1.0,z,TWINE,6,PI/2);cyl(.09,.09,.16,x+.66,1.0,z+.02,c,8,PI/2);
   ball(x+.66,1.06,z-.04,.12,WOOL);B(.66,.012,.012,x+.33,1.12,z,CREAM,{rz:-.19});R.solid(x+.14,z-.03,1.15,.36);R.stool(x+.66,z+.55)};
  wheel(1.75,-.85,RED);wheel(2.05,.85,OCHRE);
  basket(1.15,.05,WOOL);basket(3.0,-.2,WOOL);basket(-3.75,.45,RED);
  // wool bales, back right corner
  const bale=(x,y,z)=>{B(.8,.55,.6,x,y+.275,z,WOOL);for(const q of[-.2,.2])B(.05,.57,.62,x+q,y+.285,z,TWINE);cyl(.1,.17,.12,x-.1,y+.6,z,WOOL,7)};
  bale(hx-.45,0,-hz+.35);bale(hx-1.3,0,-hz+.35);bale(hx-.8,.55,-hz+.34);bale(hx-.4,0,-hz+1.02);
  R.solid(hx-.87,-hz+.35,1.7,.66);R.solid(hx-.4,-hz+1.02,.8,.66);
  // yarn shelves, back left corner and right wall
  R.shelf(-hx+.9,-hz+.18,1.5,0);R.shelf(hx-.18,1.75,1.6,-PI/2);
  for(let s=0;s<4;s++)for(let i=0;i<5;i++){const y=.145+s*.54;ball(-hx+.34+i*.28,y,-hz+.2,.11,COL[(i+s)%4]);ball(hx-.2,y,1.15+i*.3,.11,COL[(i*3+s+1)%4])}
  // skeins hung high on the side walls
  for(const s of[-1,1]){B(.06,.06,2.6,s*(hx-.14),2.45,-.55,DK);for(let i=0;i<7;i++){const z=-1.7+i*.38;cyl(.07,.11,.34,s*(hx-.14),2.24,z,COL[(i+(s>0?2:0))%4],7)}}
  // finished awning canvas: a striped length hung on the left wall and rolls on a low rack
  B(.08,.08,1.55,-hx+.09,2.02,1.7,WOOD);for(let i=0;i<7;i++)B(.04,1.3,.2,-hx+.07,1.34,1.1+i*.2,i%2?CREAM:RED);
  for(const z of[1.05,2.35])B(.55,.3,.08,-hx+.32,.15,z,DK);
  [[.2,.4,RED],[.42,.4,CREAM],[.31,.6,BLUE]].forEach(([x,y,c])=>{cyl(.11,.11,1.55,-hx+x,y,1.7,c,9,PI/2);cyl(.04,.04,1.62,-hx+x,y,1.7,DK,6,PI/2)});
  R.solid(-hx+.31,1.7,.62,1.62);
  R.rug(0,.75,1.5,2.6,0x8a4236,0xa8823c);for(const z of[.2,.75,1.3])B(1.3,.006,.14,0,.03,z,0xbfae8a);
  R.lamp(-1.7,2.2,-1.1);R.lamp(1.7,2.2,-1.1);R.lamp(0,2.5,1.2);
 }
});
