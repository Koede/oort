// ---------- more homes (HM15 to HM22): eight house types beyond the design's HM01 to HM14, each its own silhouette and its own way of living ----------
// Forest, Dec 2026 ("more house types"). Every home sleeps people (beds), and each one also does something: a trade, a garden, a visit.
// New shapes are added to TOWN.SHAPES here: round, long, terrace, shanty, vault, court, dove. Preview with: node qa/town-preview.js
(function(){const A=TOWN.add,S=TOWN.SHAPES,P=TOWN.P,PI=Math.PI,DK=0x3b2c20,OAK=0x9a7446,THATCH=0xa08a5a;
TOWN.DOOR_SHAPES.round=TOWN.DOOR_SHAPES.vault=1;
// a pitched roof with its ridge along z (a gable facing the front), centred on x=cx
function gz(K,cx,w,d,y,rise,tile,end){const T=K.THREE,a=Math.atan2(rise,w/2),len=Math.hypot(w/2,rise)+.4;
 for(const q of[-1,1])K.box(len,.16,d+.6,cx+q*(w/4+.1),y+rise/2+.04,0,tile,{rz:-q*a});
 K.box(.34,.18,d+.7,cx,y+rise+.12,0,0x45382c);
 for(const f of[-1,1]){const z=f*d/2,G=new T.BufferGeometry(),x0=cx-w/2,x1=cx+w/2;
  G.setAttribute('position',new T.Float32BufferAttribute(f>0?[x0,y,z,x1,y,z,cx,y+rise,z]:[x1,y,z,x0,y,z,cx,y+rise,z],3));
  G.setAttribute('uv',new T.Float32BufferAttribute([0,0,w/2.6,0,w/5.2,rise/2.6],2));G.computeVertexNormals();K.g.add(new T.Mesh(G,K.tm(end)))}}
TOWN.gz=gz;   // rows5.js reuses it
// a round house under a thatch cone
S.round=(K,o)=>{const a=Math.min(K.hw,K.hd),H=2.6,rise=a*.95+.5;K.base(a*2,a*2);K.cyl(a,a*1.03,H,0,H/2+.1,0,o.wall||'plaster',16);
 K.cyl(a*1.04,a*1.04,.3,0,.3,0,'stone',16);K.door(0,a*.97,1.1,2.05);
 for(const t of[-.95,-.5,.5,.95,2.4,-2.4,PI])K.win(Math.sin(t)*a*1.01,1.55,Math.cos(t)*a*1.01,.5,.7,t);
 K.cyl(.06,a*1.4,rise,0,H+.1+rise/2,0,o.thatch||THATCH,16);K.cyl(.2,.28,.5,0,H+.1+rise+.15,0,DK,8);return H+.1+rise};
// a long low house with a deep thatch roof and a second door
S.long=(K,o)=>{const{hw,hd}=K,H=2.3;K.base(hw*2,hd*2);K.box(hw*2,H,hd*2,0,.1+H/2,0,o.wall||'plaster');K.box(hw*2+.08,.45,hd*2+.08,0,.3,0,'stone');
 K.door(0,hd,1.15,2.05);K.door(hw*.62,hd,.95,1.95);for(const s of[-1,1]){K.win(s*hw*.3,1.4,hd+.02,.7,.75);K.win(-hw*.62*(s>0?1:0)+s*hw*.8*(s>0?0:1),1.4,hd+.02,.7,.75);K.win(s*(hw+.02),1.4,0,.7,.75,s*PI/2)}
 for(const s of[-1,1])K.box(.16,H+.1,.16,s*hw*.9,.1+H/2,hd+.1,DK);
 const rise=Math.min(1.5,hd*.8);K.gable(hw*2+.4,hd*2+.5,H+.1,rise,o.tile||'planks',o.wall||'plaster');K.box(.5,.9,.5,-hw*.5,H+rise+.25,-hd*.3,'stone');return H+.1+rise};
// three narrow homes side by side, each a storey higher than the last up the slope
S.terrace=(K,o)=>{const{hw,hd}=K,n=3,w=hw*2/n,tiles=['tilesClay','tilesTeal','tilesClay'],cols=['plaster','plaster','plaster'],tint=[0xe9d8b0,0xd8e0cf,0xe8cdb8];K.base(hw*2,hd*2);let top=0;
 for(let i=0;i<n;i++){const cx=-hw+w/2+i*w,H=2.4+i*.55,rise=Math.min(1.5,w*.5);
  K.box(w-.04,H,hd*2,cx,.1+H/2,0,cols[i]);K.box(w-.04,.18,hd*2+.1,cx,.19,0,'stone');K.box(w-.5,.6,.4,cx,H*.4,hd+.18,tint[i]);
  K.door(cx,hd,.9,1.9);K.win(cx,H-.8,hd+.02,.6,.7);K.box(w-.1,.12,.5,cx,H*.62,hd+.3,DK);
  gz(K,cx,w+.1,hd*2,H+.1,rise,tiles[i],'plaster');K.box(.4,1.1,.4,cx+w*.2,H+rise*.55+.35,-hd*.5,'stone');top=Math.max(top,H+rise);
  if(i)K.box(.12,H+.3,hd*2+.1,cx-w/2,.1+(H+.3)/2,0,0x6a5a48)}
 for(let i=0;i<n;i++)K.box(.7,.12,.5,-hw+w/2+i*w,.06,hd+.55,'stone');return top};
// a lean-to of patched boards against the slope
S.shanty=(K,o)=>{const{hw,hd}=K,hb=2.9,hf=1.8,cols=[0x78563a,0x8a6a44,0x6a4a30,0x9a7a52,0x7a6248];K.base(hw*2,hd*2);
 K.box(hw*2,hb,.2,0,.1+hb/2,-hd+.1,cols[0]);
 for(const s of[-1,1]){K.box(.2,hf,hd*2,s*(hw-.1),.1+hf/2,0,cols[2]);K.box(.2,(hb-hf)/2+.3,hd*.9,s*(hw-.1),.1+hf+(hb-hf)/4,-hd*.55,cols[3])}
 for(let i=0;i<5;i++)K.box(hw*2/5-.04,hf,.16,-hw+hw/5+i*hw*2/5,.1+hf/2,hd-.1,cols[i]);K.door(0,hd,.95,1.7);K.win(-hw*.55,1.2,hd+.02,.5,.5);K.win(hw*.55,1.2,hd+.02,.5,.5);
 const a=Math.atan2(hb-hf,hd*2),len=Math.hypot(hd*2,hb-hf)+.7;K.box(hw*2+.6,.12,len,0,.1+(hb+hf)/2+.1,0,'planks',{rx:a});
 for(let i=0;i<4;i++)K.box(hw*.8,.07,.9,-hw*.7+i*hw*.5,.1+(hb+hf)/2+.2+(i%2)*.04,(i%2?.6:-.7),i%2?0x9a8a6a:0x5a6a70,{rx:a});K.box(.3,.9,.3,hw*.55,hb+.4,-hd*.5,DK);return hb+.4};
// a barrel-vaulted house: a tiled half-tube over plaster walls, cool inside
S.vault=(K,o)=>{const{hw,hd}=K,H=1.8,T=K.THREE;K.base(hw*2,hd*2);K.box(hw*2,H,hd*2,0,.1+H/2,0,o.wall||'plaster');K.box(hw*2+.08,.45,hd*2+.08,0,.3,0,'stone');
 const m=K.cyl(hw,hw,hd*2+.4,0,.1+H,0,o.tile||'tilesClay',18,PI/2);m.scale.set(1,1,.62);
 K.door(0,hd,1.15,2.05);for(const s of[-1,1]){K.win(s*hw*.6,1.3,hd+.02,.7,.75);K.win(s*(hw+.02),1.2,0,.7,.7,s*PI/2)}
 const ch=new T.Mesh(new T.CircleGeometry(hw*.2,12),K.mat(0x4d6670));ch.position.set(0,.1+H+hw*.28,hd+.2);K.g.add(ch);
 for(let i=-1;i<=1;i++)K.box(hw*2+.12,.1,.14,0,.1+H+.02,i*hd*.55,DK);K.box(.5,1,.5,hw*.55,H+hw*.62+.3,-hd*.4,'stone');return H+hw*.62+.5};
// a cloister: two wings and a back range round a little court, a low wall and a gate in front
S.court=(K,o)=>{const{hw,hd}=K,H=2.5,ww=Math.min(2.4,hw*.45),by=hd*.9;K.base(hw*2,hd*2);
 K.box(hw*2,H,by,0,.1+H/2,-hd+by/2,'plaster');for(const s of[-1,1]){K.box(ww,H,hd*2,s*(hw-ww/2),.1+H/2,0,'plaster')}
 K.box(hw*2-ww*2,.14,hd*2-by-.1,0,.17,hd-(hd*2-by)/2,'cobble');
 for(const s of[-1,1]){K.box(hw-ww-.6,.7,.2,s*((hw-ww)/2+.3),.45,hd-.1,'stone');K.box(.34,1.5,.34,s*.62,.85,hd-.1,'stone')}K.door(0,hd-.1,.9,.1);
 for(let i=-1;i<=1;i++){K.box(.2,1.9,.2,i*(hw-ww-.6)/2.5,1.05,-hd+by+.2,0x8a8478)}K.box(hw*2-ww*2-.2,.18,.5,0,2.05,-hd+by+.2,DK);
 K.win(-hw*.35,1.5,-hd+by+.02,.7,.8);K.win(hw*.35,1.5,-hd+by+.02,.7,.8);K.door(0,-hd+by+.02,1.0,2.0);
 for(const s of[-1,1])K.win(s*(hw-ww-.02),1.5,hd*.2,.7,.8,-s*PI/2);
 K.gable(hw*2,by,H+.1,1.5,o.tile||'tilesClay','plaster',-hd+by/2);for(const s of[-1,1])gz(K,s*(hw-ww/2),ww,hd*2,H+.1,1.2,o.tile||'tilesClay','plaster');
 P.well(K,0,hd*.12);return H+1.5};
// a low home with a dovecote tower behind it
S.dove=(K,o)=>{const{hw,hd}=K,H=2.4,TH=6.4,tw=Math.min(hw,hd)*.62;K.base(hw*2,hd*2);
 K.box(hw*2,H,hd*1.15,0,.1+H/2,hd-hd*.575,o.wall||'plaster');K.box(hw*2+.08,.45,hd*1.15+.08,0,.3,hd-hd*.575,'stone');K.door(0,hd,1.1,2.05);
 for(const s of[-1,1])K.win(s*hw*.55,1.4,hd+.02,.7,.75);K.gable(hw*2,hd*1.15,H+.1,1.3,o.tile||'tilesClay',o.wall||'plaster',hd-hd*.575);
 const tz=-hd+tw+.2;K.box(tw*2,TH,tw*2,0,.1+TH/2,tz,'stone');K.box(tw*2+.3,.25,tw*2+.3,0,TH-1.2,tz,DK);
 for(let r=0;r<3;r++)for(let c=-1;c<=1;c++)for(const f of[0,1]){K.box(.26,.3,.1,c*tw*.55,TH-.6+r*.36-(r?0:0),tz+tw+.03,0x1e1812)}
 K.box(tw*2+.5,.2,tw*2+.5,0,TH+.1,tz,DK);K.hip(tw*2+.8,tw*2+.8,TH+.15,1.5,'tilesTeal');K.box(.1,.5,.1,0,TH+1.9,tz,DK);
 for(let i=0;i<4;i++)K.box(.2,.14,.26,tw*.55*(i-1.5),TH+.25,tz+tw+.2,i%2?0xe8e0cc:0xa0a8b0);return TH+1.7};
// ---- the homes ----
A('HM15','Herbalist\'s Roundhouse',120,'round',8,8,{props:[['beds','fl',0x6a9a4a],['jars','r'],['sign','fr',0x4a8a4a]]},{beds:4,job:'Herbalist',room:'shop',boost:{health:2},go:['elder',[9,10],.45,1,'fetching a tonic'],line:'Green tonics, with a bed over the shop.'});
A('HM16','Longhouse',80,'long',14,7,{props:[['hay','r'],['goats','fl'],['beds','back']]},{beds:12,job:'Farmer',n:2,give:{wheat:2},line:'A big family farms its strip.'});
A('HM17','Stepped Terrace',250,'terrace',13,7,{props:[['bench','fl'],['jars','fr'],['lamps','back']]},{beds:10,go:['any',[18],.2,0,'sitting out on the steps with the neighbours'],line:'Three homes stepped up the slope, with one long stair.'});
A('HM18','Board Shanties',40,'shanty',9,6,{props:[['logs','r'],['crates','fl'],['cart','back']]},{beds:6,job:'Salvager',give:{timber:1},go:['kid',[16],.3,0,'playing in the lane'],line:'Salvaged boards roof a crowd of newcomers.'});
A('HM19','Cheesemaker\'s Vault House',150,'vault',9,7,{props:[['casks','fl'],['goats','r'],['sign','fr',0xe0c040]]},{beds:2,job:'Cheesemaker',give:{bread:1},room:'shop',go:['adult',[11,12],.15,2,'buying cheese'],line:'Cheese keeps cool under the vault.'});
A('HM20','Cloister House',350,'court',12,10,{tile:'tilesTeal',props:[['tree','back'],['bench','fl']]},{beds:6,go:['scholar',[16,17],.35,0,'reading in the cloister court'],line:'Quiet rooms round a little court.'});
A('HM21','Dovecote House',300,'dove',9,8,{tile:'tilesTeal',props:[['birds','fl'],['jars','fr']]},{beds:2,job:'Pigeon keeper',boost:{caravan:3},line:'Pigeons carry word to the caravans.'});
A('HM22','Beekeeper\'s Cottage',100,'house',8,6,{tile:'planks',wall:'timber',props:[['hives','r'],['fruit','l'],['sign','fr',0xe0b030]]},{beds:2,job:'Beekeeper',give:{bread:1},boost:{health:1},room:'shop',go:['kid',[15],.25,0,'tasting honey'],line:'Honey and wax from the terraces.'});
})();
