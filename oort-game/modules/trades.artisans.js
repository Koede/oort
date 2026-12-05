// ---------- trades.artisans.js: potter, weaver, dyer, cooper, glassblower, bookbinder, chandler, tanner, ropewalker (data for modules/trades.js; chains in oort-plan/TRADES.md) ----------
(function(){if(typeof TRADES==='undefined')return;
const NI=[{id:'CW-001',name:'Barrel',price:7.5,kg:12,cat:'cooper',tier:1},{id:'CW-002',name:'Bucket',price:2.6,kg:2,cat:'cooper',tier:1},{id:'CW-003',name:'Cask',price:3.2,kg:6,cat:'cooper',tier:1},
 {id:'PT-001',name:'Clay jar',price:1.4,kg:2,cat:'pottery',tier:1},{id:'PT-002',name:'Clay bowl',price:.9,kg:.8,cat:'pottery',tier:1},
 {id:'LE-001',name:'Leather',price:2.6,kg:1.2,cat:'leather',tier:2},{id:'LE-002',name:'Leather bag',price:4.8,kg:1,cat:'leather',tier:2},{id:'LE-003',name:'Harness',price:9,kg:2.5,cat:'leather',tier:2},
 {id:'PP-001',name:'Paper',price:1.2,kg:.1,cat:'paper',tier:2},{id:'IN-001',name:'Ink',price:.8,kg:.2,cat:'dye',tier:2},{id:'BK-001',name:'Ledger book',price:7,kg:.8,cat:'book',tier:2},{id:'BK-002',name:'Ripple Tome copy',price:16,kg:.9,cat:'book',tier:3},
 {id:'hide',name:'Raw hide',price:.5,kg:3,cat:'raw',tier:1,shelf:10}];
TRADES.newItems=(TRADES.newItems||[]).concat(NI);
TRADES.add({id:'potter',lab:'Potter',names:['Redclay','Kilnside','Turnwheel','Oakfire','Mudsill'],suf:['Pottery','Kiln','Potworks'],biz:'mason',hw:4.4,hd:3.4,minPop:40,per:150,max:3,buildDr:60,floatDr:30,wage:5,at:'mason',rmin:14,rmax:70,
 look:{wall:0xdcc8a8,roof:'tilesClay',roofTint:0xe0a888,props:['kiln'],storeys:1},
 makes:[{out:'TI-001',in:[['clay',1],['fuel',1]]},{out:'TI-003',in:[['clay',1],['fuel',1],['cave_sand',1]]},{out:'DT-001',in:[['pale_clay',1],['fuel',1]]},{out:'PT-001',in:[['clay',2],['fuel',1]]},{out:'PT-002',in:[['clay',1],['fuel',1]]}],
 visit:.12,hearth:['TI-001','TI-003'],crown:['DT-001'],crownChance:.1,role:'Everyday vessels and the roof tiles of the town.',customers:'Households, builders (tiles), bakers, divinators (scrying bowls), the bellfounder (moulds)'});
TRADES.add({id:'weaver',lab:'Weaver',names:['Warpwick','Shuttle','Flaxfield','Greenledge','Loomhouse'],suf:['Weaving Shed','Looms','Cloth House'],biz:'grocer',hw:5.0,hd:3.4,minPop:30,per:140,max:3,buildDr:55,floatDr:30,wage:5,at:'gate',rmin:16,rmax:70,
 look:{wall:0xe8dcc0,roof:'tilesClay',roofTint:0xd8b8a0,props:['loom'],storeys:1},
 makes:[{out:'CL-001',in:[['flax',2]]},{out:'CL-002',in:[['wool',2]]},{out:'CL-009',in:[['CL-001',2]]},{out:'CL-005',in:[['CL-002',2],['hemp',1]]},{out:'CL-011',in:[['CL-001',3],['blue_dye',1]]}],
 visit:.12,hearth:['CL-009'],crown:['CL-011'],crownChance:.12,role:'Clothes the town and weaves the seers\' veils.',customers:'Households, the dyer, divinators (veils), the Court, builders (aprons)'});
TRADES.add({id:'dyer',lab:'Dyer',names:['Bluehand','Madder','Vatside','Stainwell'],suf:['Dye Works','Vats','Colours'],biz:'grocer',hw:4.4,hd:3.4,minPop:60,per:200,max:2,buildDr:60,floatDr:35,wage:5,at:'pool',rmin:14,rmax:70,after:'weaver',waterish:true,
 look:{wall:0xe0d4bc,roof:'tilesClay',roofTint:0xc8a898,props:['vats'],storeys:1},
 makes:[{out:'CL-004',in:[['CL-001',1],['blue_dye',1]]},{out:'CL-006',in:[['CL-001',4],['blue_dye',3]]},{out:'CL-008',in:[['CL-002',3],['red_madder',3]]},{out:'IN-001',in:[['blue_dye',1],['water',1]]}],
 visit:.1,crown:['CL-006','CL-008'],crownChance:.2,role:'Colours the districts and the river rites.',customers:'The weaver (trade), the shrine, the Court, households, the bookbinder (ink)'});
TRADES.add({id:'cooper',lab:'Cooper',names:['Hoopwright','Staveside','Casker','Oakbelly'],suf:['Cooperage','Casks','Barrel Yard'],biz:'mason',hw:4.4,hd:3.4,minPop:50,per:180,max:3,buildDr:55,floatDr:30,wage:5,at:'mason',rmin:14,rmax:70,
 look:{wall:0xd4c0a0,roof:'tilesClay',roofTint:0xc89870,props:['barrels'],storeys:1},
 makes:[{out:'CW-001',in:[['TM-001',1],['offcuts',6],['rope',1]]},{out:'CW-002',in:[['offcuts',8],['rope',1]]},{out:'CW-003',in:[['offcuts',10],['rope',1]]},{out:'TL-002',in:[['offcuts',4],['rope',1]]},{out:'TL-012',in:[['TM-001',1],['rope',1]]}],
 visit:.12,hearth:['TL-002','TL-012','CW-002'],role:'Holds the town\'s water, ale and flour in barrels and buckets.',customers:'The tavern and inn, bakers, fishers, caravans, households, builders (hods and yokes)'});
TRADES.add({id:'glassblower',lab:'Glassblower',names:['Sandglow','Clearbreath','Cave Glass','Bluebottle'],suf:['Glasshouse','Glassworks','Furnace'],biz:'mason',hw:4.6,hd:3.6,minPop:120,per:300,max:2,buildDr:90,floatDr:45,wage:6,at:'gate',rmin:14,rmax:70,
 look:{wall:0xd0cabc,roof:'tilesTeal',roofTint:0xa8c8c0,props:['furnace'],storeys:1},
 makes:[{out:'BG-006',in:[['cave_sand',2],['fuel',1]]},{out:'BG-009',in:[['cave_sand',1],['fuel',1]]},{out:'BG-007',in:[['cave_sand',1]]}],
 visit:.1,hearth:['BG-006'],tower:['BG-009'],role:'Windows and bottles; glass for lenses and lamps.',customers:'Builders (panes), the inn, divinators, the lensgrinder, the gemcutter, the artificer'});
TRADES.add({id:'bookbinder',lab:'Bookbinder',names:['Quillwick','Foldleaf','Spineside','Inkwell'],suf:['Scriptorium','Bindery','Book House'],biz:'office',hw:4.2,hd:3.4,minPop:150,per:400,max:2,buildDr:80,floatDr:45,wage:7,at:'plaza',rmin:30,rmax:70,
 look:{wall:0xe6dcc4,roof:'tilesClay',roofTint:0xc8b0a0,props:['books'],storeys:1},
 makes:[{out:'BK-001',in:[['PP-001',1],['LE-001',1],['IN-001',1]]},{out:'BK-002',in:[['PP-001',3],['LE-001',1],['IN-001',2]]}],
 visit:.05,tower:['BK-001','BK-002'],crown:['BK-001'],crownChance:.2,role:'Keeps the ledgers and copies the Seers\' Book and Ripple Tomes.',customers:'The Tower, the Court, divinators, the shrine, wealthier households'});
TRADES.add({id:'chandler',lab:'Chandler',names:['Wickham','Tallowlight','Dipwell','Brightwick'],suf:['Chandlery','Candles','Lights'],biz:'grocer',hw:3.8,hd:3.2,minPop:40,per:160,max:2,buildDr:45,floatDr:25,wage:4,at:'plaza',rmin:28,rmax:70,
 look:{wall:0xe8dcc0,roof:'tilesClay',roofTint:0xd0a888,props:['candles'],storeys:1},
 makes:[{out:'BG-010',in:[['tallow',1],['wick',1]]},{out:'BG-011',in:[['wax',1],['wick',1]]}],
 visit:.18,role:'Light for dusk and for rites.',customers:'Households, the shrine, divinators, the inn'});
TRADES.add({id:'tanner',lab:'Tanner',names:['Barkwater','Hidewick','Oakbark','Downwind'],suf:['Tannery','Leatherworks'],biz:'mason',hw:4.6,hd:3.4,minPop:120,per:300,max:2,buildDr:60,floatDr:35,wage:5,at:'gate',rmin:30,rmax:75,waterish:true,
 look:{wall:0xcfc0a4,roof:'tilesClay',roofTint:0xb09070,props:['racks'],storeys:1},
 makes:[{out:'LE-001',in:[['hide',2]]},{out:'LE-002',in:[['LE-001',1],['rope',1]]},{out:'LE-003',in:[['LE-001',2],['rope',2]]}],
 visit:.08,hearth:['LE-002'],crown:['LE-003'],crownChance:.15,role:'Leather for carts, tools and books.',customers:'Cartwrights, builders, caravans, the bookbinder'});
TRADES.add({id:'ropewalker',lab:'Ropewalker',names:['Longlay','Hempwick','Twist and Tar','Coilhouse'],suf:['Rope Walk','Ropeworks'],biz:'mason',hw:6.0,hd:2.8,minPop:70,per:240,max:2,buildDr:45,floatDr:25,wage:4,at:'gate',rmin:20,rmax:75,
 look:{wall:0xd8c8a0,roof:'tilesClay',roofTint:0xc0a078,props:['ropewalk'],storeys:1},
 makes:[{out:'rope',in:[['hemp',1]]}],visit:.1,hearth:['rope'],role:'Rope for building, boats and hods.',customers:'Builders, fishers, the docks, the cooper, the tanner'});
})();
