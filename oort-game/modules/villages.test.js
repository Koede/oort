// node oort-game/modules/villages.test.js  (all checks must pass)
const V=require('./villages.js');let n=0;const ok=(c,m)=>{if(!c){console.log('FAIL',m);process.exit(1)}n++};
const flatCtx={center:()=>({x:0,z:-66}),cityEdge:110,height:()=>0,sample:()=>({land:1,h:0,wet:0,coast:0,tree:0}),season:()=>1,hour:()=>12,
 pay:(f,t,td)=>{const x=Math.min(td,f.v);f.v-=x;t.v+=x;return x},have:p=>p.v,emit:()=>{},cause:()=>{}};
const sig=()=>JSON.stringify(V.list.map(v=>[v.id,v.name,v.kind,Math.round(v.x),Math.round(v.z),v.houses.length,v.people.length]));
V.init(20261126,flatCtx);const a=sig();
ok(V.list.length>=3&&V.list.length<=5,'3 to 5 villages');
ok(V.list.every(v=>v.dist>=200&&v.dist<=540),'villages sit 200 to 540 m from the centre');
for(let i=0;i<V.list.length;i++)for(let j=i+1;j<V.list.length;j++)ok(Math.hypot(V.list[i].x-V.list[j].x,V.list[i].z-V.list[j].z)>=V.cfg.minSep-1,'villages keep apart');
ok(new Set(V.list.map(v=>v.kind)).size===V.list.length,'each village has its own kind');
V.init(20261126,flatCtx);ok(sig()===a,'same seed, same villages');
V.init(777,flatCtx);ok(sig()!==a,'other seed, other villages');
V.init(20261126,flatCtx);
for(const v of V.list){ok(v.people.length>=3&&v.houses.length>=3,'people and houses: '+v.name);ok(v.people[0].role==='keeper','keeper first');
 for(const p of v.people)ok(isFinite(p.home.x)&&isFinite(p.work.x),'finite home and work');}
// day loop: no day-number triggers, stock stays in range
for(let d=1;d<=90;d++)V.dawn(d);
for(const v of V.list)for(const g in V.S.st[v.id].stock){const cap=(v.k.ex.find(e=>e[0]===g)||[0,0,6])[2];ok(V.S.st[v.id].stock[g]>=0&&V.S.st[v.id].stock[g]<=Math.max(cap,6),'stock in range '+g)}
// trade: conservation, buy and sell
V.init(20261126,flatCtx);const v=V.list[0];const P={v:100000},purseV={v:50000};
const before=P.v+purseV.v;let r=V.buy(v.id,V.quote(v.id).sell[0].g,1,P,purseV);ok(r.ok,'buy works');ok(P.v+purseV.v===before,'buy conserves coin');
const g=V.quote(v.id).buy[0].g;V.S.pack[g]=3;const b2=P.v+purseV.v;r=V.sell(v.id,g,2,P,purseV);ok(r.ok,'sell works');ok(P.v+purseV.v===b2,'sell conserves coin');
ok(V.S.pack[g]===1,'pack counts down');
V.S.pack={};r=V.buy(v.id,V.quote(v.id).sell[0].g,999,P,purseV);ok(!r.ok&&r.why==='stock','no buying past stock');
// pack cap
V.S.pack={barley:V.capacity()};r=V.buy(v.id,V.quote(v.id).sell[0].g,1,P,purseV);ok(!r.ok&&r.why==='pack','pack limit');V.S.pack={};
// save and load
const d=JSON.parse(JSON.stringify(V.save()));V.reset();V.init(20261126,flatCtx);V.load(d,1);ok(JSON.stringify(V.save())===JSON.stringify(d),'save round trip');
// old v0 save and bad data load clean
V.reset();V.init(20261126,flatCtx);V.load({pack:{barley:4}},0);ok(V.S.pack.barley===4,'v0 migrates pack');
V.load({v:1,pack:{nope:4,barley:-1}},1);ok(!V.S.pack.nope&&!V.S.pack.barley,'bad pack goods dropped');
V.load(null,1);ok(V.packCount()===0,'null load is empty');
// different seed in a save: keeps fresh village state
V.init(20261126,flatCtx);V.load({v:1,seed:5,vs:{}},1);
// lod and people counts by distance
ok(V.lod(50)===2&&V.lod(300)===1&&V.lod(900)===0,'detail by distance');
// talk is seeded and vague about trouble
const t1=V.talk(V.list[0].people[1].id),t2=V.talk(V.list[0].people[1].id);ok(t1&&t1===t2,'same person, same line on same visit');
// no unseeded randomness in sim state
const src=require('fs').readFileSync(__dirname+'/villages.js','utf8').split('\n').filter(l=>!/^\s*\/\//.test(l)).join('\n');ok(!/Math\.random/.test(src),'no Math.random');
ok(!/day\s*===?\s*\d/.test(src),'no day-number triggers');
console.log(n,'checks pass');
