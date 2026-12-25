// Tea House: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'teahouse',name:'Tea House',pop:24,cost:60,hw:3.6,hd:3.6,
 line:'Low tables, red lanterns and quiet talk.',
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*2,hd*2);B(hw*2,.3,hd*2,0,.25,0,'planks');B(2.4,.14,.8,0,.12,hd+.6,'planks');
  for(const x of[-1,0,1])for(const z of[-1,0,1])if(x||z)B(.2,2.7,.2,x*(hw-.3),1.75,z*(hd-.3),0x8c3a2e);
  B(hw*2-.4,.22,.22,0,3.1,hd-.3,0x8c3a2e);B(hw*2-.4,.22,.22,0,3.1,-hd+.3,0x8c3a2e);for(const q of[-1,1])B(.22,.22,hd*2-.4,q*(hw-.3),3.1,0,0x8c3a2e);
  hip(hw*2+1.5,hd*2+1.5,3.15,1.7,'tilesTeal');hip(hw,hd,4.75,1.1,'tilesTeal');B(hw*.7,.6,hd*.7,0,4.5,0,0x8c3a2e);cyl(.05,.14,.7,0,6.1,0,0xc79a4b,8);
  B(hw*2-.6,1.9,.14,0,1.35,-hd+.3,'plaster');win(-1.5,1.7,-hd+.4,1.1,.9);win(1.5,1.7,-hd+.4,1.1,.9);
  for(const[x,z]of[[-1.6,.2],[1.6,.2],[0,-1.6]]){cyl(.62,.62,.1,x,.85,z,0x6a4a2c,12);cyl(.1,.1,.45,x,.6,z,DK,6);for(const q of[-1,1])B(.55,.16,.55,x+q*.95,.5,z,0xb4563a);cyl(.1,.13,.18,x,1,z,0xe4dbc4,8)}
  for(const x of[-2.2,-.75,.75,2.2])lantern(x,2.6,hd+.25,0xff6a3a)
 },
 interior(R){}
});
