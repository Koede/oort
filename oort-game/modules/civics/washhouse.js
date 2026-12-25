// Washhouse: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'washhouse',name:'Washhouse',pop:18,cost:50,hw:4.0,hd:3.0,
 line:'Linen, stone tubs and all the news of the town.',
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*2,hd*2);B(hw*2,.2,hd*2,0,.2,0,'stone',{tint:0xd8d4cb});
  for(const x of[-hw+.2,0,hw-.2])for(const z of[-hd+.2,hd-.2])B(.3,2.6,.3,x,1.6,z,'stone');
  B(hw*2,2.2,.3,0,1.4,-hd+.15,'stone');gable(hw*2,hd*2,2.95,1.5,'tilesClay','planks');
  for(const x of[-2,2]){for(const q of[-1,1]){B(2.6,.7,.22,x,.65,q*.8,'stone');B(.22,.7,1.6,x+q*1.2,.65,0,'stone')}B(2.3,.06,1.5,x,.85,0,0x4f8fb0)}
  for(const x of[hw+1.3,hw+4.1])B(.12,2.3,.12,x,1.15,.6,DK);B(2.8,.03,.03,hw+2.7,2.2,.6,0x8a7a5a);
  for(let i=0;i<4;i++)B(.48,.7+hsh(i,7,1)*.4,.04,hw+1.75+i*.63,1.78,.6,[0xf4efe4,0x9db4c8,0xf1ead8,0xc97a62][i]);barrel(-hw-.6,hd-.5)
 },
 interior(R){}
});
