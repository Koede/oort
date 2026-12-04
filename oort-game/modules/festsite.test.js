// node modules/festsite.test.js : pure part of festsite.js (site choice, rotation, determinism, weather, wear gate)
const F=require('./festsite.js');let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const V=[{id:'plaza',kind:'plaza',x:0,z:-40},{id:'quay',kind:'quay',x:0,z:17},{id:'meadow',kind:'meadow',x:30,z:-30},{id:'hillside',kind:'hillside',x:50,z:-110},{id:'tower',kind:'tower',x:-20,z:-60},{id:'castle',kind:'castle',x:0,z:-190},{id:'pool',kind:'pool',x:-15,z:-9}];
const people=Array.from({length:60},(_,i)=>({x:(i%10-5)*8,z:-30-(i%6)*9})),env=(o)=>Object.assign({people,pop:60},o);
ok(F.choose('F17',V,env({hist:[]})).venue.id==='quay','boat festival goes to the quay');
ok(F.choose('F05',V,env()).venue.id==='castle','court goes to the castle gate');
ok(F.choose('F06',V,env()).venue.kind==='plaza','festival with no venue falls back to the plaza');
const a=F.choose('F11',V,env()),b=F.choose('F11',V.slice().reverse(),env());ok(a.venue.id===b.venue.id,'same layout, same site whatever the list order (no dice)');
// rotation: fair days in a row do not all land on the plaza
F.reset();const used=[];for(let y=0;y<6;y++){const s=F.siteFor({f:'F11',year:y,season:'summer'},V,env());used.push(s.venue);F.endDay()}
ok(new Set(used).size>=3,'six fairs use at least three different places: '+used.join(','));
ok(used[0]==='plaza','the first fair is on the plaza (best fit, nothing worn)');
// weather
const dry=F.scoreOf('F11',V[2],env()).score,wet=F.scoreOf('F11',V[2],env({wet:true})).score;ok(wet<dry,'rain lowers an open meadow');
ok(F.scoreOf('F18',V[1],env({snow:true})).score<F.scoreOf('F18',V[1],env()).score,'snow lowers the quay');
// room
const small=[{id:'plaza',kind:'plaza',x:0,z:-40,r:3}];ok(F.scoreOf('F11',small[0],env()).room<1,'a tiny place has a room penalty');
// trail
ok(F.scoreOf('F11',V[0],env({trail:()=>40})).score>F.scoreOf('F11',V[0],env({trail:()=>0})).score,'a place reached by worn footpaths scores a little higher');
// wear gate
const m=new Map();let tot=0;for(let i=0;i<50;i++)tot+=F.wearGate(m,7,1);ok(Math.abs(tot-F.C.WEAR_CAP)<1e-9&&F.C.WEAR_CAP<6,'one festival day can add at most WEAR_CAP (below the tread-6 path threshold)');
ok(F.wearGate(new Map(),1,1)===.5,'festival feet count half');
// save
F.reset();F.siteFor({f:'F04',year:2,season:'winter'},V,env());const sv=F.save();F.reset();F.load(sv);ok(F.S.hist.length===1&&F.S.cur&&F.S.cur.key==='F04:2','save and load keep history and the day site');
console.log(fail?'FAILED '+fail:'ALL PASS');process.exit(fail?1:0)
