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
 interior(R){}
});
