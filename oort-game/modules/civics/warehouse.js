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
 interior(R){}
});
