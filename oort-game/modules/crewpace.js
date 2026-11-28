// ---------- crew speed and carrier loads (27 Nov, Forest: bigger crews finish faster; stone and beams come by visible carriers) ----------
// Pure helpers. They read the site (L.builders, a.st) and return numbers; they never change the simulation.
// A builder's placing time is divided by CP.mul(active builders on the site), so a full crew of four places about 45% faster than a lone builder.
// A builder's fetch trip from the yard is sized by CP.load: a handcart holds 60 stone or 8 beams (same as carry.js porters), never more than the site needs or the yard holds.
var CP={on:true,perExtra:.15,maxCrew:4,haul:{ashlar:60,beam:8}};
CP.active=function(L){return L&&L.builders?L.builders.filter(a=>a.lot===L&&a.st!=='rest'&&a.st!=='idle'&&!a.air).length:0};
CP.mul=function(n){return CP.on?1+CP.perExtra*(Math.min(Math.max(n|0,1),CP.maxCrew)-1):1};
CP.trip=function(res){return CP.haul[res]||0};
CP.load=function(res,short,works){return Math.max(0,Math.min(CP.trip(res),short|0,works|0))};
window.__CPM=function(L){try{return CP.mul(CP.active(L))}catch(e){return 1}};
