// Infirmary: exterior and interior. API: modules/civics/README.md
CIVICS.def({id:'infirmary',name:'Infirmary',pop:60,cost:150,hw:5.4,hd:3.6,
 line:'Beds, herbs and clean water for the hurt.',
 exterior(K){const{THREE:T,g,hw,hd,box:B,cyl,win,door,gable,hip,base,barrel,lantern,tm,rnd:hsh,PI,DK,WOOD}=K;
base(hw*2,hd*2+.2);B(hw*2,3.4,hd*2-1.4,0,1.8,-.7,'plaster');B(hw*2+.06,.9,hd*2-1.34,0,.55,-.7,'stone');
  gable(hw*2,hd*2-1.4,3.5,2.2,'tilesTeal','plaster',-.7);
  for(let i=0;i<=5;i++){const x=-hw+.2+i*(hw*2-.4)/5;cyl(.17,.2,2.5,x,1.45,hd-.2,0xd8d2c2,8);B(.55,.2,.55,x,2.76,hd-.2,'stone')}
  B(hw*2+.2,.3,.45,0,3.0,hd-.2,'stone');B(hw*2+.3,.14,1.9,0,3.42,hd-.7,'tilesTeal',{rx:.22});
  door(0,hd-1.38,1.5,2.4);for(const x of[-3.9,-2.1,2.1,3.9])win(x,1.8,hd-1.38,.9,1.3);for(const x of[-3,0,3])win(x,1.9,-hd-.02,.9,1.3,PI);
  B(.9,.9,.08,0,4.55,hd-.55,0xf4efe4);B(.2,.68,.1,0,4.55,hd-.5,0x3f7a4a);B(.68,.2,.1,0,4.55,hd-.5,0x3f7a4a);       // green herb cross
  for(const q of[-1,1]){B(2.2,.35,.7,q*3.2,.3,hd+.75,WOOD);for(let i=0;i<7;i++)B(.24,.3+hsh(i,q,3)*.2,.24,q*3.2-.85+i*.28,.62,hd+.75,i%2?0x5d8a42:0x416b35)}
  for(const x of[-1.1,1.1])lantern(x,2.4,hd-1.15,0xffd27a)
 },
 interior(R){}
});
