// ---------- trades.artificers.js: the artificer, lensgrinder, bellfounder and gemcutter (data for modules/trades.js; chains in oort-plan/TRADES.md) ----------
// Ulf Brassanvil's Winding House is the first artificer; later ones get seeded names. Numbers are tuning guesses.
(function(){if(typeof TRADES==='undefined')return;
TRADES.add({id:'artificer',lab:'Artificer',names:['Brassanvil','Cogwright','Wind and Spring','Tickwell','Hodling'],suf:['Winding House','Works','Gearhouse'],biz:'mason',hw:4.8,hd:3.8,minPop:120,per:260,max:3,buildDr:110,floatDr:60,wage:8,at:'mason',requires:['smithy'],
 look:{wall:0xd9cdb0,roof:'tilesTeal',roofTint:0xbfd6d2,props:['gears'],storeys:2},
 makes:[{out:'BG-004',in:[['brass_ore',2],['tin',1],['fuel',1]]},{out:'BG-005',in:[['brass_ore',1],['fuel',1]]},{out:'BG-003',in:[['brass_ore',3],['BG-006',1],['fuel',1]]}],
 visit:.08,hearth:['BG-005','BG-003'],tower:['BG-005'],crown:['BG-003'],crownChance:.2,
 role:'Makes the machines that lift and measure: gauges for the Tower, lamps for homes, bells. Later builds the hodling and mule automatons.',customers:'Builders (tools through the Steward), the Tower, households, the Court, market brass stalls'});
TRADES.add({id:'lensgrinder',lab:'Lensgrinder',names:['Clearview','Northlight','Halewick','Greyglass'],suf:['Lens Loft','Loft','Glassworks'],biz:'office',hw:4.0,hd:3.4,minPop:200,per:400,max:2,buildDr:90,floatDr:50,wage:7,at:'pool',after:'glassblower',
 look:{wall:0xe0dcd0,roof:'tilesClay',roofTint:0xd8d0c8,props:['lenses'],storeys:1},
 makes:[{out:'BG-008',in:[['BG-006',1],['brass_ore',1]]},{out:'DT-009',in:[['BG-006',2],['silver',1],['brass_ore',1]]}],
 visit:.05,tower:['BG-008','DT-009'],crown:['DT-009'],crownChance:.15,role:'Gives the Tower and the seers their eyes: ground lenses and star glass.',customers:'Divinators, the Tower desk, scholars, the Court'});
TRADES.add({id:'bellfounder',lab:'Bellfounder',names:['Deepvoice','Tallow Hill','Clapperwick','Longnote'],suf:['Foundry','Bell Foundry','Pit'],biz:'mason',hw:5.0,hd:3.8,minPop:160,per:320,max:2,buildDr:100,floatDr:50,wage:7,at:'gate',
 look:{wall:0xcfc6b4,roof:'tilesClay',roofTint:0xb89888,props:['bellframe'],storeys:1},
 makes:[{out:'BG-004',in:[['brass_ore',2],['tin',1],['fuel',1],['clay',1]]},{out:'DT-007',in:[['brass_ore',3],['tin',1],['fuel',1]]}],
 visit:.06,crown:['BG-004','DT-007'],crownChance:.3,tower:['DT-007'],role:'Casts the bells that sound the hours and the river warnings, and the bronze tongues of the seers.',customers:'The shrine, the Tower public bell, caravans, the Court, households'});
TRADES.add({id:'gemcutter',lab:'Gemcutter',names:['Brightsmith','Fineweight','Silverline','Little Facet'],suf:['Bench','Gem Bench','Jewels'],biz:'office',hw:3.4,hd:3.0,minPop:250,per:500,max:2,buildDr:80,floatDr:60,wage:8,at:'plaza',rmin:36,rmax:70,
 look:{wall:0xe6dcc8,roof:'tilesTeal',roofTint:0xc8d8d4,props:['gem'],storeys:1},
 makes:[{out:'BG-002',in:[['brass_ore',1],['tin',1]]},{out:'CL-003',in:[['silver',1]]},{out:'DT-003',in:[['brass_ore',1]]},{out:'OF-005',in:[['BG-007',3]]}],
 visit:.07,crown:['CL-003','BG-002'],crownChance:.3,role:'Luxury and charms: fish charms, silver thread, divining coins, prayer beads.',customers:'The Court, wealthy houses, divinators (coins), festivals'});
})();
