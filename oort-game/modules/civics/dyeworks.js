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
 interior(R){}
});
