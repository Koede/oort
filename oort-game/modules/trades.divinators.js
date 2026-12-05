// ---------- trades.divinators.js: the Scrying House (data for modules/trades.js; chain in oort-plan/TRADES.md) ----------
// Magic is overt here: a divinator is a public trade. The house sells readings to households (a fee, a verse) and cave lamps; it burns candles and a divining coin a day.
// Further houses open as the town grows. They stand beside the Tower pool. The Tower desk and divine.js readings stay the player's own route; the house reading is a plain verse unless
// the glue sets ENV.reading(shop) to return a divine.js card text.
(function(){if(typeof TRADES==='undefined')return;
TRADES.add({id:'divinator',lab:'Scrying House',names:['Stillwater','Ripplehand','Mirrormere','Cave Verse','Quietpool','Murmur'],suf:['Scrying House','Seers','Pool House'],biz:'seer',hw:4.6,hd:3.6,minPop:60,per:240,max:4,buildDr:80,floatDr:40,wage:6,at:'pool',rmin:10,rmax:48,
 look:{wall:0xcfc8e0,roof:'tilesTeal',roofTint:0xb8b0d8,trim:0x3a3250,props:['scrying'],storeys:1},
 makes:[{out:'DT-010',in:[['BG-010',1],['BG-006',1]]},{out:'DT-001',in:[['pale_clay',1],['fuel',1]]}],
 service:{name:'reading',fee:2,chance:.12,uses:[['BG-010',1],['DT-003',1]],text:'The water shivers and a verse rises. The seer reads it aloud and tells you what it means for the river.'},
 visit:.05,tower:['DT-010'],crown:['DT-001'],crownChance:.1,
 role:'Reads the river and omens for the town; warns before a Torrent. Public, overt magic.',customers:'Everyone: households (readings), farmers (harvest outlook), builders (Torrent warnings), the Court, the Tower (cave lamps)'});
})();
