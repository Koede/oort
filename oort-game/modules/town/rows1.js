// ---------- homes, crafts, food (HM, CR, FD) ----------
(function(){const A=TOWN.add;
// homes: the residents sleep here
A('HM01','Stair Row',60,'house',11,6,{f:2,wall:'plaster',props:[['chimney','roof'],['bench','fl'],['jars','fr']]},{beds:16,line:'Four homes stepped up the slope.'});
A('HM02','Courtyard House',200,'house',11,9,{f:2,wall:'stone',tile:'tilesTeal',roof:'hip',props:[['pool','fl',.6],['tree','fr']]},{beds:8,line:'Homes round a fountain court.'});
A('HM03','Tower-ward House',300,'house',9,8,{f:3,roof:'flat',wall:'plaster',props:[['flag','roof',0x37598a],['beds','roof']]},{beds:8,line:'Three floors near the Tower.'});
A('HM04','Apprentices\' Dormitory',150,'house',11,7,{f:2,wall:'timber',tile:'planks',props:[['bench','fl'],['logs','r']]},{beds:12,line:'Bunks for apprentices.'});
A('HM05','Elders\' Rest',200,'house',10,8,{roof:'hip',tile:'tilesTeal',props:[['bench','fl'],['bench','fr'],['beds','r']]},{beds:8,job:'Attendant',room:'beds',line:'A warm house for the old.'});
A('HM06','Balcony House',100,'house',8,7,{f:2,tile:'tilesClay',props:[['awning','fl'],['jars','r']]},{beds:4,line:'A home with a balcony over the drop.'});
A('HM07','Arch House',300,'house',8,6,{f:2,wall:'stone',roof:'hip',props:[['lamps','fl'],['flag','roof']]},{beds:4,line:'Rooms built over a passage.'});
A('HM08','Cave Dwelling',100,'cave',9,7,{props:[['jars','fl'],['bench','fr']]},{beds:4,line:'Cool rooms cut into the rock.'});
A('HM09','Merchant\'s Townhouse',250,'house',8,8,{f:3,tile:'tilesTeal',props:[['awning','fl',0x37598a],['sign','fr']]},{beds:8,line:'A shopfront with homes above.'});
A('HM10','Twin House',80,'house',10,7,{wall:'plaster',props:[['chimney','roof'],['beds','fl'],['beds','fr']]},{beds:8,line:'Two homes under one roof.'});
A('HM11','Lantern Loft',200,'house',6,5,{f:2,wall:'timber',tile:'planks',props:[['lamps','fl'],['lamps','fr']]},{beds:2,line:'A little loft with its own lamp.'});
A('HM12','Garden Villa',400,'house',11,9,{f:2,wall:'plaster',tile:'tilesTeal',roof:'hip',props:[['fruit','l'],['fruit','r'],['beds','fl'],['pool','fr',.6]]},{beds:8,line:'A terraced garden villa.'});
A('HM13','Stilt House',150,'house',8,6,{wall:'timber',tile:'planks',props:[['boat','r'],['racks','fl']]},{beds:4,give:{bread:1},line:'Fishers live over the water.'});
A('HM14','Court Annex',500,'house',11,8,{f:2,wall:'stone',tile:'tilesTeal',roof:'hip',props:[['flag','fl',0x37598a],['flag','fr',0x37598a],['dome','roof']]},{beds:8,job:'Attendant',line:'Rooms for officers of the Court.'});
// crafts and industry: someone works them, most add to the town's stores or speed its work
A('CR03','Tannery',150,'shed',11,7,{props:[['racks','cl',0x8a5a3a],['pool','cr',.8],['jars','r']]},{job:'Tanner',n:2,boost:{haul:1},line:'Hides soak and stretch here.'});
A('CR05','Brewery and Cider Press',200,'house',11,8,{wall:'stone',tile:'planks',props:[['casks','fl'],['casks','r'],['chimney','roof']]},{job:'Brewer',n:2,give:{bread:2},room:'work',go:['adult',[19],.08,2,'fetching a jug'],line:'Cider and mead for the taps.'});
A('CR06','Smokehouse',100,'house',6,5,{wall:'timber',tile:'planks',props:[['chimney','roof'],['racks','l',0x8a6a5a],['logs','r']]},{job:'Smoker',give:{bread:2},line:'Eel and fish hang in the smoke.'});
A('CR07','Wheelwright',150,'shed',10,7,{props:[['wheel','cl'],['cart','cr'],['planks','r']]},{job:'Wheelwright',n:2,boost:{haul:3},line:'Wheels and carts for the porters.'});
A('CR08','Paper and Ink Works',250,'house',10,7,{wall:'plaster',props:[['pool','r',.8],['racks','l',0xe8e0cc],['jars','fr']]},{job:'Papermaker',boost:{craft:1},room:'work',line:'Paper and ink for the Archive.'});
A('CR10','Bell Foundry',500,'shed',10,8,{floor:'cobble',props:[['kiln','bl'],['bell','cr'],['crane','r']]},{job:'Founder',n:2,boost:{fire:2},line:'Bells are cast and tuned here.'});
A('CR11','Lens Grinder\'s Shop',400,'house',6,5,{wall:'stone',props:[['sign','fr',0x8ad0ff],['globe','roof']]},{job:'Lens grinder',room:'work',boost:{craft:1},go:['scholar',[14],.2,3,'collecting a lens'],line:'Lenses for the sky watchers.'});
A('CR12','Joinery',150,'house',10,7,{wall:'timber',tile:'planks',props:[['planks','l'],['planks','fl'],['logs','r']]},{job:'Joiner',n:2,give:{timber:1},boost:{build:2},room:'work',line:'Doors, shutters and furniture.'});
A('CR13','Clay Pit and Brick Kiln',400,'yard',11,9,{props:[['kiln','bl'],['kiln','br'],['bricks','cl'],['cart','cr']]},{job:'Kilnman',n:3,give:{stone:4},line:'Coloured brick from the kilns.'});
// food and drink
A('FD01','Fruit Hall',200,'shed',11,8,{tile:'tilesClay',props:[['baskets','cl'],['baskets','cr'],['stall','mid',0x8ab040]]},{job:'Fruit seller',n:2,give:{bread:2},go:['adult',[9,10,11],.2,2,'buying fruit'],line:'A covered fruit market.'});
A('FD02','Sun Glasshouse',350,'house',10,7,{wall:'stone',tile:'tilesTeal',props:[['fruit','l'],['fruit','r'],['beds','fl']]},{job:'Gardener',n:2,give:{bread:2},line:'Lemons and figs under glass.'});
A('FD03','Vineyard Terrace',300,'field',11,8,{crop:0x5a7a3a,tall:.7,props:[['casks','r'],['baskets','fl',0x6a3a7a]]},{job:'Vintner',n:2,give:{bread:1},boost:{caravan:5},line:'Grapes on the sunny terraces.'});
A('FD04','Spice Mill',200,'house',8,7,{wall:'stone',props:[['sacks','fl'],['jars','r'],['sign','fr',0xa5432f]]},{job:'Spice miller',boost:{caravan:5},room:'work',go:['adult',[10,15],.06,2,'buying spice'],line:'Spices ground for the stalls.'});
A('FD05','Tea Garden Terrace',150,'field',11,7,{crop:0x3f6a3a,tall:.35,props:[['baskets','fr',0x4d7a3a]]},{job:'Tea picker',boost:{caravan:3},line:'Tea leaves for the Tea House.'});
A('FD06','Steam Bun House',120,'house',8,6,{wall:'plaster',props:[['awning','fl'],['chimney','roof'],['baskets','r',0xe8e0cc]]},{job:'Bun cook',n:2,go:['any',[12],.25,1,'eating hot buns'],give:{bread:2},room:'tavern',line:'Hot buns for porters.'});
A('FD07','Confectioner\'s Kitchen',150,'house',8,6,{tile:'tilesClay',wall:'plaster',props:[['awning','fl',0x8a3a7a],['jars','r']]},{job:'Confectioner',go:['kid',[15],.3,0,'choosing sweets'],room:'shop',line:'Sweets and glass sweets.'});
A('FD08','Ice House',250,'cave',8,8,{wall:'stone',props:[['crates','fl'],['sacks','fr']]},{job:'Ice keeper',give:{bread:2},line:'Cave ice keeps food fresh.'});
})();
