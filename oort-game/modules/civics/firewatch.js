// Fire Watch: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'firewatch',name:'Fire Watch',pop:40,cost:70,hw:2.6,hd:2.6,
 line:'A watcher and a bell, high above the roofs.',
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*1.6,hd*1.6);B(3.4,3.2,3.4,0,1.7,0,'stone');door(0,1.72,1.1,2.2);win(1.72,2.2,0,.6,.8,PI/2);
  for(const x of[-1.35,1.35])for(const z of[-1.35,1.35])B(.24,6.4,.24,x*.92,6.4,z*.92,DK);
  for(const y of[5.2,7.2])for(const q of[-1,1]){B(2.8,.14,.14,0,y,q*1.25,DK);B(.14,.14,2.8,q*1.25,y,0,DK)}
  for(const q of[-1,1]){B(3.5,.11,.11,0,6.2,q*1.3,DK,{rz:q*.75});B(.11,.11,3.5,q*1.3,6.2,0,DK,{rx:q*.75})}
  B(3.9,.22,3.9,0,9.55,0,'planks');for(const q of[-1,1]){B(3.9,.1,.1,0,10.6,q*1.9,DK);B(.1,.1,3.9,q*1.9,10.6,0,DK);for(let i=-3;i<=3;i++){B(.08,1,.08,i*.6,10.1,q*1.9,DK);B(.08,1,.08,q*1.9,10.1,i*.6,DK)}}
  for(const x of[-1.2,1.2])for(const z of[-1.2,1.2])B(.18,2.4,.18,x,10.8,z,DK);hip(3.8,3.8,12,1.7,'tilesClay');
  cyl(.22,.5,.62,0,11.35,0,0xc79a4b,12);B(1.7,.14,.14,0,11.75,0,DK);B(.07,.9,.07,0,14.1,0,0x2f2a26);B(.7,.4,.05,.36,14.3,0,0xa8403a);barrel(2.1,.6);barrel(2.1,-.4)
 },
 interior(R){}
});
