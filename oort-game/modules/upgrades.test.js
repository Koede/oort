// node modules/upgrades.test.js
const UPG=require('./upgrades.js');
const dis={b:{}};
let fails=0,n=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};
const house=(id,extra)=>Object.assign({sid:id,kind:'house cottage',name:'Cottage '+id,open:true},extra||{});
const rich={funds:99999,pop:999,dis};

// eligibility: houses and shops yes; hall, temple, castle, walls no
ok(UPG.eligible(house('h1')),'house eligible');
ok(UPG.eligible({sid:'s1',kind:'shop',open:true}),'shop eligible');
ok(!UPG.eligible({sid:'t1',kind:'temple',open:true}),'temple excluded');
ok(!UPG.eligible({sid:'c1',kind:'castle wall',open:true}),'castle wall excluded');
ok(!UPG.eligible({sid:'hall',kind:'town hall',open:true}),'town hall excluded');
ok(!UPG.eligible({kind:'house'}),'no stable id, not eligible');

// tier steps and gates
const L=house('h2');
ok(UPG.tierOf(L)===0,'starts at tier 0');
let r=UPG.check(L,{funds:0,pop:999,dis});ok(!r.ok&&r.cost===UPG.cfg.cost[1],'needs coin, shows cost');
r=UPG.check(house('h3'),{funds:99999,pop:0,dis});ok(r.ok&&r.to===1,'tier 1 needs no people (minPop[1]=0)');
r=UPG.check(house('h4'),{funds:99999,pop:19,dis});ok(r.ok&&r.to===1,'tier 1 open at 19 people');
r=UPG.upgrade(L,rich);ok(r.ok&&UPG.tierOf(L)===1,'upgrade to tier 1');
r=UPG.upgrade(L,{funds:99999,pop:19,dis});ok(!r.ok&&UPG.tierOf(L)===1,'tier 2 needs 20 people');
r=UPG.upgrade(L,rich);ok(r.ok&&UPG.tierOf(L)===2,'upgrade to tier 2');
r=UPG.upgrade(L,rich);ok(r.ok&&UPG.tierOf(L)===3,'upgrade to tier 3');
r=UPG.upgrade(L,rich);ok(!r.ok&&UPG.tierOf(L)===3,'top tier stops');

// damage only blocks upgrades and comes from disasters state, never age
const D=house('h5');
dis.b['h5']={hp:30,st:'scorched'};
ok(UPG.damageOf(D,dis)===1,'scorched -> damage 1');
r=UPG.check(D,rich);ok(!r.ok&&/Repair/.test(r.reason),'damaged cannot upgrade');
dis.b['h5']={hp:100,st:'ok'};
ok(UPG.check(D,rich).ok,'repaired by disasters, upgrade allowed');
dis.b['h5']={hp:0,st:'ruin'};ok(UPG.damageOf(D,dis)===2,'ruin -> damage 2');
dis.b['h5']={hp:50,st:'flooded'};ok(UPG.damageOf(D,dis)===1,'flooded -> damage 1');
dis.b={};ok(UPG.damageOf(D,dis)===0,'no disaster record, no damage (age never damages)');

// look: deterministic per id and tier, seeded, damage layer, upgrades never remove damage
UPG.ENV.seed=()=>42;const a1=UPG.look(house('x1'),dis),a2=UPG.look(house('x1'),dis);
ok(JSON.stringify(a1)===JSON.stringify(a2),'look deterministic');
UPG.ENV.seed=()=>43;const b1=UPG.look(house('x1'),dis);
ok(typeof b1.trim==='string','trim present');
dis.b['z']={hp:0,st:'ruin'};const Z=house('z');
UPG.S.tiers['z']=3;const zl=UPG.look(Z,dis);ok(zl.rubble&&zl.roofGone&&zl.tier===3,'ruined tier 3 keeps tier, shows rubble');

// save, load and migrate
const sv=UPG.save();ok(sv.v===1&&sv.tiers.h2===3,'save keeps stable-id tiers');
UPG.reset();UPG.load(sv);ok(UPG.tierOf(L)===3,'load restores tier');
UPG.reset();UPG.load({tiers:{h2:99,h4:-2,h1:1}});ok(UPG.tierOf(L)===0&&UPG.tierOf(house('h1'))===1,'bad values clamped/ignored');
const m=UPG.migrate[0](undefined);ok(m.v===1&&Object.keys(m.tiers).length===0,'migrate 0 -> 1 gives all tier 0');
UPG.reset();UPG.load(m);ok(UPG.tierOf(L)===0,'migrated save: tier 0');

// events
let got=null;UPG.reset();UPG.upgrade(house('e1'),{funds:99999,pop:999,dis,emit:(n,p)=>{got=[n,p]}});
ok(got&&got[0]==='building.upgraded'&&got[1].tier===1,'emits building.upgraded');

console.log(`upgrades.test: ${n-fails}/${n} passed`);
if(fails)process.exit(1);
