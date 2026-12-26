// ---------- twenty-two more homes (HM23 to HM44): thirteen new shapes and nine looks on shapes that already exist ----------
// Forest, Dec 2026 ("22 more" house types). Same rule as rows4.js: every home sleeps people and does one more thing.
// Preview: ONLY='^hm(2[3-9]|3|4)' node qa/town-preview.js
(function(){const A=TOWN.add,S=TOWN.SHAPES,P=TOWN.P,gz=TOWN.gz,PI=Math.PI,DK=0x3b2c20,OAK=0x9a7446,LEAF=0x4d7a3a,GLASS=0x8fc4c4;
const ball=(K,r,x,y,z,col,sx,sy,sz)=>{const T=K.THREE,m=new T.Mesh(new T.SphereGeometry(r,16,9,0,PI*2,0,PI/2),K.mat(col));m.position.set(x,y,z);m.scale.set(sx||1,sy||1,sz||1);K.g.add(m);return m};
// the plain walled box most of these start from
const body=(K,x,w,d,z,H,wall)=>{K.box(w,H,d,x,.1+H/2,z,wall);K.box(w+.08,.45,d+.08,x,.3,z,'stone')};
// on posts over the water or the slope, with a ladder up to the door
S.stilt=(K,o)=>{const{hw,hd}=K,Y=1.7,H=2.3;K.base(hw*2,hd*2);
 for(const x of[-1,-.33,.33,1])for(const z of[-1,1])K.box(.22,Y,.22,x*(hw-.3),Y/2,z*(hd-.3),DK);
 K.box(hw*2,.2,hd*2,0,Y,0,'planks');K.box(hw*2-.5,H,hd*2-.6,0,Y+.1+H/2,-.1,o.wall||'timber');
 K.box(.9,2,.1,0,Y+1.1,hd-.35,0x5a3c24);for(const s of[-1,1])K.win(s*hw*.55,Y+1.5,hd-.34,.6,.7);
 for(const s of[-1,1])K.box(.08,Y+1.2,.08,s*.5,(Y+1.2)/2,hd+.7,DK,{rx:-.28});for(let i=0;i<5;i++)K.box(1,.06,.06,0,.3+i*.32,hd+.55+i*-.0,DK);
 K.box(hw*2,.1,.7,0,Y+.55,hd-.0,'planks');for(const s of[-1,1])K.box(.06,.7,.06,s*(hw-.1),Y+.5,hd,DK);
 gz(K,0,hw*2,hd*2,Y+H+.1,1.5,o.tile||'planks','timber');return Y+H+1.6};
// a felt tent on a low wall
S.yurt=(K,o)=>{const a=Math.min(K.hw,K.hd),H=2;K.base(a*2,a*2);K.cyl(a,a,H,0,H/2+.1,0,o.wall||0xe8e0cc,14);K.cyl(a*1.02,a*1.02,.35,0,1.55,0,o.band||0xa5432f,14);
 K.cyl(.5,a*1.18,1.3,0,H+.1+.65,0,o.roof||0xd8d0b8,14);K.cyl(.6,.6,.12,0,H+.8,0,DK,14);K.cyl(.1,.1,.5,0,H+1.1,0,DK,6);
 K.door(0,a*.98,1,1.75);for(let i=0;i<8;i++){const t=i/8*PI*2+.3;K.box(.05,.9,.05,Math.sin(t)*a*1.02,.6,Math.cos(t)*a*1.02,DK)}return H+1.5};
// a roof that reaches the ground
S.aframe=(K,o)=>{const{hw,hd}=K,rise=3.5;K.base(hw*2,hd*2);gz(K,0,hw*2,hd*2,.1,rise,o.tile||'planks','planks');
 K.box(hw*1.2,.6,.1,0,.4,hd+.02,'planks');K.door(0,hd+.04,.95,1.8);K.win(0,2.6,hd+.04,.5,.5);K.box(.1,.5,.1,hw*.4,rise+.3,-hd*.4,DK);return rise};
// the upper floor leans out over the lane
S.jetty=(K,o)=>{const{hw,hd}=K,H1=2.5,H2=2.4,J=.7;K.base(hw*2,hd*2);body(K,0,hw*2,hd*2,0,H1,o.wall||'plaster');K.door(0,hd,1.15,2.1);K.win(-hw*.55,1.4,hd+.02,.7,.8);K.win(hw*.55,1.4,hd+.02,.7,.8);
 K.box(hw*2+.3,H2,hd*2+J,0,.1+H1+H2/2,J/2,'timber');K.box(hw*2+.34,.16,hd*2+J+.04,0,.1+H1+.08,J/2,DK);
 for(let i=-2;i<=2;i++)K.box(.14,H2,.1,i*hw*.45,.1+H1+H2/2,hd+J-.0,DK);K.box(hw*2+.34,.14,.12,0,.1+H1+H2*.55,hd+J,DK);
 for(const s of[-1,1]){K.win(s*hw*.55,.1+H1+1.2,hd+J+.04,.7,.8);K.box(.14,.8,.7,s*hw*.9,H1-.2,hd+.3,DK,{rx:.0})}
 K.gable(hw*2+.3,hd*2+J,H1+H2+.1,1.6,o.tile||'tilesClay','timber',J/2);return H1+H2+1.7};
// a farmhouse with its barn beside it
S.farm=(K,o)=>{const{hw,hd}=K,H=2.4,Hb=3.2;K.base(hw*2,hd*2);const wx=hw*1.2,cx=-hw+wx/2,bw=hw*2-wx-.1,bx=hw-bw/2;
 body(K,cx,wx,hd*1.7,-hd*.15,H,'plaster');K.door(0,hd*.7,1.1,2.05);K.win(cx-wx*.3,1.4,hd*.7+.02,.7,.8);gz(K,cx,wx+.1,hd*1.7,H+.1,1.5,o.tile||'tilesClay','plaster');
 K.box(bw,Hb,hd*1.9,bx,.1+Hb/2,-hd*.05,'timber');K.box(bw*.7,2.4,.1,bx,1.3,hd*.9+.02,0x241812);K.box(bw*.3,.6,.1,bx,Hb-.3,hd*.9+.03,0x241812);gz(K,bx,bw+.1,hd*1.9,Hb+.1,1.6,'planks','timber');
 for(const s of[-1,1])K.box(.12,.6,hd*.4,s*hw*.9,.5,hd*.85+.2,DK);K.box(hw*1.4,.1,.1,0,.75,hd+.05,DK);return Hb+1.7};
// a six-sided pavilion of windows under a pointed roof
S.hex=(K,o)=>{const a=Math.min(K.hw,K.hd),H=3,ap=a*.866;K.base(a*2,a*2);const w=K.cyl(a,a,H,0,H/2+.1,0,o.wall||'plaster',6);w.rotation.y=PI/6;
 const r=K.cyl(.05,a*1.25,2.2,0,H+.1+1.1,0,o.tile||'tilesTeal',6);r.rotation.y=PI/6;K.door(0,ap+.02,1,2.1);
 for(let i=1;i<6;i++){const t=i*PI/3;K.win(Math.sin(t)*(ap+.02),1.7,Math.cos(t)*(ap+.02),.8,1.2,t)}K.lantern(0,H+2.5,0,0xffd27a);P.globe(K,a*.5,-a*.3,H+.1);return H+2.8};
// an upturned boat, lived in
S.hull=(K,o)=>{const{hw,hd}=K,H=2.9;K.base(hw*2,hd*2);ball(K,1,0,.1,0,o.hull||0x4a3a2e,hw,H,hd);
 for(let i=-2;i<=2;i++)K.box(hw*1.6*(1-Math.abs(i)*.18),.12,.16,0,H*.86-Math.abs(i)*.18*H*.3,i*hd*.32,DK);K.box(.2,H+.1,.2,0,H/2,0,0x5a3c24);
 K.box(.2,.2,hd*1.9,0,H*.95,0,0x5a3c24);K.box(2.4,2.2,.3,0,1.2,hd-.45,'planks');K.door(0,hd-.28,.95,1.8);K.win(hw*.45,1.9,hd-.28,.5,.5);K.win(-hw*.45,1.9,hd-.28,.5,.5);K.lantern(1.5,2.3,hd-.2,0xffc860);return H+.4};
// three cob domes, one doorway
S.domes=(K,o)=>{const{hw,hd}=K,c=o.cob||0xc8a878,R=Math.min(hw*.55,hd*.5,1.9),zc=hd-R;K.base(hw*2,hd*2);
 for(const s of[-1,1]){K.cyl(R*.82,R*.82,1.3,s*hw*.62,.75,-hd*.35,c,12);ball(K,R*.84,s*hw*.62,1.4,-hd*.35,c);K.win(s*hw*.62,1,-hd*.35+R*.8,.5,.6)}
 K.cyl(R,R,2,0,1.1,zc,c,14);ball(K,R*1.02,0,2.1,zc,c,1,1.1,1);K.door(0,zc+R*.98,1,1.8);K.cyl(.12,.14,.4,0,2.1+R*1.1+.1,zc,DK,6);
 K.box(hw*1.3,.9,.5,0,.5,-hd*.9,c);return 2.1+R*1.1};
// a cabin on a platform in a big tree
S.tree=(K,o)=>{const{hw,hd}=K,Y=3.2;K.base(hw*2,hd*2);K.cyl(.5,.75,Y+3.4,0,(Y+3.4)/2,-hd*.45,0x5a4430,9);
 K.cyl(.02,hw*1.1,2.4,0,Y+2.6,-hd*.45,LEAF,10);K.cyl(.02,hw*.85,2,0,Y+4.1,-hd*.45,0x3f6a3a,10);K.box(hw*1.6,.2,hd*1.4,0,Y,0,'planks');
 K.box(hw*.9,2,hd*.8,-hw*.1,Y+1.1,-hd*.25,'timber');K.win(-hw*.1,Y+1.4,hd*.15+.02,.6,.6);K.gable(hw*.9+.2,hd*.8,Y+2.1,.8,'planks','planks',-hd*.25);
 for(const s of[-1,1]){K.box(.05,Y,.05,s*.35,Y/2,hd*.7,0x9a8a6a,{rx:-.12});for(let i=0;i<7;i++)K.box(.7,.05,.05,0,.3+i*.43,hd*.7-i*.0,0x9a8a6a)}
 for(const s of[-1,1])K.box(.06,.8,.06,s*hw*.75,Y+.5,hd*.68,DK);K.box(hw*1.6,.06,.06,0,Y+.85,hd*.68,DK);return Y+4};
// a house with a glasshouse built on
S.glass=(K,o)=>{const{hw,hd}=K,H=2.4,wx=hw*1.15,cx=-hw+wx/2,gw=hw*2-wx-.1,gx=hw-gw/2;K.base(hw*2,hd*2);body(K,cx,wx,hd*2,0,H,'plaster');K.door(0,hd,1.05,2.05);K.win(cx-wx*.25,1.4,hd+.02,.7,.8);
 gz(K,cx,wx+.1,hd*2,H+.1,1.4,o.tile||'tilesClay','plaster');
 for(const x of[gx-gw/2,gx-gw/6,gx+gw/6,gx+gw/2]){K.box(.08,2.2,.08,x,1.2,hd-.05,DK);K.box(.08,1.5,hd*2-.2,x,1.1,0,DK)}
 K.box(gw,2,.04,gx,1.15,hd-.05,GLASS);K.box(gw-.1,.9,.04,gx,.55,hd-.05,0x7aa8aa);const a=Math.atan2(.9,hd*2);K.box(gw,.05,hd*2+.4,gx,2.55,0,GLASS,{rx:-.0});K.box(gw+.1,.1,hd*2,gx,2.35,0,DK);
 for(const s of[-1,1])K.box(.05,.9,hd*2,gx+s*gw/2,2.1,0,GLASS);K.box(gw,.08,.08,gx,3,0,DK);P.beds(K,gx,hd*.35,LEAF);return H+1.5};
// a house with a round turret on the front corner
S.turret=(K,o)=>{const{hw,hd}=K,H=2.5,tr=1.15,tx=hw-tr+.1,tz=hd-tr+.1;K.base(hw*2,hd*2);body(K,0,hw*2-.6,hd*2,0,H,o.wall||'plaster');K.door(0,hd,1.1,2.05);K.win(-hw*.5,1.4,hd+.02,.7,.8);
 K.gable(hw*2-.6,hd*2,H+.1,1.5,o.tile||'tilesTeal',o.wall||'plaster');const TH=H+1.9;K.cyl(tr,tr*1.05,TH,tx,TH/2+.1,tz,'stone',12);K.cyl(.05,tr*1.35,1.9,tx,TH+1,tz,'tilesTeal',12);
 for(const y of[1.5,TH-.9])K.win(tx+.0,y,tz+tr*1.0,.4,.6);P.flag(K,tx,tz,0x37598a,TH+1.7-.2);return TH+2.1};
// a cottage with a beacon tower behind
S.light=(K,o)=>{const{hw,hd}=K,H=2.4,TH=7;K.base(hw*2,hd*2);body(K,0,hw*2,hd*1.1,hd-hd*.55,H,'plaster');K.door(0,hd,1.1,2.05);for(const s of[-1,1])K.win(s*hw*.55,1.4,hd+.02,.7,.8);
 K.gable(hw*2,hd*1.1,H+.1,1.3,o.tile||'tilesClay','plaster',hd-hd*.55);const tz=-hd+1.2;K.cyl(.85,1.2,TH,hw*.45,TH/2+.1,tz,'plaster',12);K.cyl(.85,.85,.1,hw*.45,TH+.15,tz,DK,12);
 K.cyl(.7,.7,1.1,hw*.45,TH+.75,tz,0x2a2a2a,10);K.glow(.8,.8,.8,hw*.45,TH+.75,tz,0xffd27a);K.cyl(.05,1,.9,hw*.45,TH+1.75,tz,DK,10);for(const y of[2,4,6])K.cyl(1.2-y*.05,1.2-y*.05,.18,hw*.45,y,tz,0xa5432f,12);return TH+2};
// a house whose upper storey is an open slatted drying loft
S.loft=(K,o)=>{const{hw,hd}=K,H1=2.4,H2=2.2;K.base(hw*2,hd*2);body(K,0,hw*2,hd*2,0,H1,'plaster');K.door(0,hd,1.1,2.05);K.win(-hw*.55,1.4,hd+.02,.7,.8);K.win(hw*.55,1.4,hd+.02,.7,.8);
 K.box(hw*2+.2,.14,hd*2+.2,0,.1+H1,0,DK);for(const x of[-1,0,1])for(const z of[-1,1])K.box(.16,H2,.16,x*(hw-.1),.1+H1+H2/2,z*(hd-.1),DK);
 for(let i=0;i<12;i++){const x=-hw+.3+i*(hw*2-.6)/11;K.box(.08,H2-.3,.06,x,.1+H1+H2/2,hd-.1,0x8a6a44)}
 for(let i=0;i<4;i++){const c=[0x37598a,0xa5432f,0xe8e0cc,0x8a3a7a][i];K.box(hw*.4,1.2,.05,-hw*.75+i*hw*.5,.1+H1+H2*.55,0,c)}K.box(hw*2,.05,.05,0,.1+H1+H2-.2,0,DK);
 K.box(hw*2+.4,.16,hd*2+.4,0,.1+H1+H2+.06,0,DK);K.hip(hw*2+.5,hd*2+.5,.1+H1+H2+.14,1.5,o.tile||'tilesClay');return H1+H2+1.7};
// ---- the homes ----
A('HM23','Net Loft',150,'stilt',8,6,{props:[['racks','fl',0x8aa08a],['boat','r']]},{beds:4,job:'Net mender',hours:[6,12],give:{bread:1},go:['adult',[7],.12,1,'buying fresh fish'],line:'Nets dry on the rails, a ladder leads up.'});
A('HM24','Shepherd\'s Yurt',60,'yurt',7,7,{props:[['goats','fl'],['hay','r']]},{beds:2,job:'Shepherd',give:{bread:1},line:'A felt tent for the goat and sheep folk.'});
A('HM25','Pilgrims\' Hostel',200,'long',14,8,{wall:'stone',tile:'tilesTeal',props:[['bell','fr'],['bench','fl'],['lamps','back']]},{beds:12,job:'Hosteler',go:['any',[19],.12,1,'sharing a pilgrim\'s supper'],line:'Beds and a bowl for travellers on foot.'});
A('HM26','Watchman\'s Lodge',100,'tower',6,6,{h:5.5,wall:'stone',tile:'tilesClay',props:[['lamps','fl'],['flag','fr']]},{beds:2,job:'Watchman',hours:[17,21],boost:{fire:2},line:'A square lodge with a view of the lanes.'});
A('HM27','Spinner\'s Cottage',100,'house',8,6,{tile:'tilesClay',props:[['racks','fl'],['goats','r'],['sign','fr',0xe8e0cc]]},{beds:2,job:'Spinner',room:'shop',go:['adult',[13],.1,2,'buying yarn'],line:'Wool is spun and sold from the front room.'});
A('HM28','Granary Tower House',150,'tower',7,7,{h:6.5,round:true,wall:'stone',tile:'tilesClay',props:[['sacks','fl'],['crates','fr']]},{beds:2,job:'Granary keeper',give:{wheat:1},line:'Grain is kept up in the round tower.'});
A('HM29','Woodcutter\'s A-Frame',60,'aframe',7,6,{props:[['logs','r'],['logs','l'],['anvil','fr']]},{beds:2,job:'Woodcutter',give:{timber:1},boost:{build:1},line:'The roof comes down to the ground.'});
A('HM30','Merchant\'s Jetty House',250,'jetty',9,8,{props:[['crates','fl'],['sign','fr',0xc79a4b]]},{beds:6,boost:{caravan:2},go:['adult',[10,14],.1,3,'trading at the door'],line:'The upper floor leans out over the lane.'});
A('HM31','Mushroom Cave Home',120,'cave',9,7,{props:[['baskets','fl',0xe0d0b0],['jars','fr']]},{beds:4,job:'Mushroom grower',give:{bread:1},line:'Dark rooms cut in the rock grow mushrooms.'});
A('HM32','Toll House',150,'house',8,6,{tile:'planks',wall:'timber',roof:'hip',props:[['sign','fl',0xa5432f],['bench','fr'],['lamps','r']]},{beds:2,job:'Toll keeper',boost:{caravan:1},go:['adult',[8,9,16,17],.12,1,'paying the path toll'],line:'A small purse for passing the gate.'});
A('HM33','Farmstead',250,'farm',14,9,{props:[['hay','fl'],['goats','fr'],['cart','r']]},{beds:8,job:'Farmer',n:2,give:{wheat:2,bread:1},line:'Farmhouse and barn under their own roofs.'});
A('HM34','Tenement Block',200,'house',7,8,{f:4,roof:'flat',wall:'stone',props:[['racks','fl'],['jars','fr'],['lamps','back']]},{beds:16,go:['adult',[20],.15,0,'trading gossip on the stair'],line:'Four floors of rooms on one stair.'});
A('HM35','Drying-Loft House',150,'loft',9,7,{props:[['jars','fl'],['pool','fr',.7]]},{beds:4,job:'Cloth dryer',go:['adult',[11],.1,2,'collecting dried cloth'],line:'Cloth hangs in the open upper room.'});
A('HM36','Astronomer\'s Pavilion',350,'hex',7,7,{props:[['rings','fr'],['bench','fl']]},{beds:2,job:'Stargazer',hours:[19,21],boost:{caravan:2},go:['scholar',[20,21],.5,0,'watching the stars'],line:'Six windows for six parts of the sky.'});
A('HM37','Sexton\'s House',100,'house',8,6,{tile:'tilesTeal',wall:'stone',props:[['bell','roof'],['bench','fl'],['cypress','r']]},{beds:2,job:'Sexton',go:['elder',[17],.3,0,'sitting by the bell'],line:'Keeps the bell and the graves.'});
A('HM38','Barge House',150,'hull',10,7,{props:[['boat','fr'],['crates','r'],['rope','fl']]},{beds:4,job:'Bargeman',boost:{haul:3},line:'An old hull turned over for a roof.'});
A('HM39','Clay Domes',120,'domes',10,8,{props:[['jars','fl'],['kiln','r']]},{beds:6,job:'Potter',boost:{build:1},go:['adult',[10],.12,2,'buying a pot'],line:'Three cob domes round one fire.'});
A('HM40','Treehouse',60,'tree',7,7,{props:[['bench','fr']]},{beds:2,go:['kid',[16,17],.5,0,'playing in the treehouse'],line:'A cabin up in the big tree.'});
A('HM41','Gardener\'s Glasshouse Lodge',300,'glass',10,7,{props:[['fruit','l'],['baskets','fr']]},{beds:2,job:'Gardener',give:{bread:2},go:['adult',[10],.1,2,'buying seedlings'],line:'A glasshouse built onto the cottage.'});
A('HM42','Reeve\'s Turret House',300,'turret',9,8,{props:[['sign','fl',0x37598a],['bench','fr']]},{beds:6,job:'Reeve',boost:{build:2},go:['adult',[9],.08,0,'settling a dispute'],line:'The reeve settles quarrels at the door.'});
A('HM43','Beacon Keeper\'s Cottage',250,'light',9,8,{props:[['lamps','fl'],['casks','r']]},{beds:2,job:'Beacon keeper',hours:[17,21],boost:{fire:2},line:'A little tower keeps a light for the gorge.'});
A('HM44','Orchard Warden\'s Cottage',100,'house',8,6,{tile:'tilesClay',roof:'hip',props:[['fruit','l'],['fruit','r'],['baskets','fl']]},{beds:2,job:'Orchardist',give:{bread:2},go:['kid',[14],.2,0,'scrumping apples'],line:'Apples for all, and for the odd child.'});
})();
