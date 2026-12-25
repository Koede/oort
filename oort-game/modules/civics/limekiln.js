// Lime Kiln: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'limekiln',name:'Lime Kiln',pop:14,cost:40,hw:3.2,hd:3.0,
 line:'Lime for mortar and limewash is burnt here.',
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*2,hd*2);cyl(1.5,2.2,4.2,-.5,2.2,-.4,'stone',14);for(const y of[1.3,3.1])cyl(2.0-(y-1.3)*.2,2.05-(y-1.3)*.2,.16,-.5,y,-.4,0x5b5249,14);
  cyl(1.65,1.65,.3,-.5,4.4,-.4,0x6c665e,14);cyl(.55,.75,1.1,-.5,5.05,-.4,'stone',10);
  B(1.3,1.5,.5,-.5,.85,1.55,0x5b5249);B(.8,.9,.1,-.5,.7,1.84,0x241812);const f=new T.Mesh(new T.BoxGeometry(.6,.45,.06),new T.MeshBasicMaterial({color:0xff7a24}));f.position.set(-.5,.5,1.9);g.add(f);
  for(const[x,z,r]of[[2.1,1.3,.95],[2.5,-.4,.7]])cyl(.05,r,r,x,.1+r/2,z,0xf1efe6,12);for(let i=0;i<9;i++)B(.55,.4,.45,-2.6+(i%3)*.15,.3+(i/3|0)*.4,-1+(i%3)*.6,i%2?0x969288:0x87837a);
  B(.9,.5,.6,1.3,.45,2.3,WOOD);cyl(.24,.24,.12,1.3,.24,2.68,DK,10,PI/2)
 },
 interior(R){}
});
