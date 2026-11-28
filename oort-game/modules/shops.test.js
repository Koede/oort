// node modules/shops.test.js  (headless checks of the shops module on the crafting engine, with a stub economy)
const CRAFT=require('./crafting.js');
const SHOPS=require('./shops.js');
const fs=require('fs');
let fails=0,n=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};
const DR=10;
// one world: a purse, a Crown Chest, a hearth, a market till, and townsfolk with coin; every coin object is in sum()
function world(o){o=o||{};CRAFT.reset();SHOPS.reset();
 const E={chest:{n:'Crown Chest',v:1e7},hearth:{n:'Hearth',v:50000},player:{n:'Purse',v:o.purse!=null?o.purse:50000},till:{market:{n:'market',v:0}}};
 const agents=[];for(let i=0;i<(o.pop||120);i++)agents.push({id:i,name:'P'+i,coin:o.coin!=null?o.coin:3000,job:'common'});
 const pay=(from,to,td,why,neg)=>{td=Math.round(td);if(td<=0)return 0;const hv=from.v!==undefined?from.v:from.coin;if(!neg)td=Math.min(td,Math.max(0,hv));if(td<=0)return 0;
  if(from.v!==undefined)from.v-=td;else from.coin-=td;if(to.v!==undefined)to.v+=td;else to.coin+=td;return td};
 Object.assign(CRAFT.ENV,{seed:20261126,DR,day:o.day!=null?o.day:10,hour:8,EC:E,pay,pop:agents.length,month:5,flow:1,quiet:1,ringOpen:true,landOk:()=>true,agents});
 const sum=()=>E.chest.v+E.hearth.v+E.player.v+Object.values(E.till).reduce((s,t)=>s+t.v,0)+agents.reduce((s,a)=>s+a.coin,0);   // shop tills are in E.till (SHOPS links them there, as the game's ecSum counts EC.till)
 return{E,agents,sum,pay};
}
const setDay=d=>{CRAFT.ENV.day=d};
const ITEMS=Object.values(CRAFT.ITEM);
const plain=ITEMS.find(i=>!i.shelf&&i.price>0&&i.kg>0).id;   // a non-perishable good
const food=ITEMS.find(i=>i.shelf&&i.price>0).id;             // a perishable good

// 1. pitches and tables
ok(SHOPS.SITES.length===12,'twelve pitches');
ok(SHOPS.SITES.filter(s=>s.kind==='stall').length===8&&SHOPS.SITES.filter(s=>s.kind==='shop').length===4,'eight stalls and four shop units');
ok(new Set(SHOPS.SITES.map(s=>s.id)).size===12,'pitch ids are unique');

// 2. seeded names: same seed, same name; the twelve pitches do not all share one name
world();
const names=SHOPS.SITES.map(s=>SHOPS.defaultName(s.id));
ok(JSON.stringify(names)===JSON.stringify(SHOPS.SITES.map(s=>SHOPS.defaultName(s.id))),'names repeat for the same seed');
ok(new Set(names).size>=6,'names vary across pitches');

// 3. no Math.random anywhere in the module
const src=fs.readFileSync(__dirname+'/shops.js','utf8');
ok(!/Math\.random/.test(src),'no Math.random in shops.js');

// 4. claiming: a licence costs the purse and goes to the Crown Chest; coin conserved
{const W=world({purse:100});
 ok(!SHOPS.canClaim('ST-01'),'no claim with 1 dr in the purse');
 ok(SHOPS.claim('ST-01').ok===0&&!SHOPS.S.shops['ST-01'],'claim refused when the purse is short');}
{const W=world({purse:50000});const before=W.sum(),chest=W.E.chest.v,purse=W.E.player.v;
 const r=SHOPS.claim('ST-01');
 ok(r.ok===1&&SHOPS.S.shops['ST-01'],'claim a stall with enough coin');
 ok(W.E.chest.v-chest===60*DR&&purse-W.E.player.v===60*DR,'licence moves 60 dr from the purse to the Chest');
 ok(W.sum()===before,'coin conserved on claim');
 ok(SHOPS.claim('ST-01').ok===0,'the same pitch cannot be claimed twice');
 ok(W.E.till['pshop:ST-01']===SHOPS.S.shops['ST-01'].till,'the shop till is registered in EC.till so ecSum counts it');
 SHOPS.rename('ST-01','Nib Stand');ok(/Nib Stand/.test(W.E.till['pshop:ST-01'].n),'the till carries the shop name');
 SHOPS.reset();ok(!W.E.till['pshop:ST-01'],'reset unlinks the till');}
{const W=world({purse:50000});
 SHOPS.claim('ST-01');SHOPS.claim('ST-02');SHOPS.claim('ST-03');SHOPS.claim('SH-01');
 ok(SHOPS.ownedN()===4,'four pitches held');
 ok(SHOPS.claim('ST-04').ok===0,'a fifth pitch is refused (cap of four)');}

// 5. rename: trimmed, capped, no markup characters; empty is refused
{world({purse:50000});SHOPS.claim('ST-01');
 const r=SHOPS.rename('ST-01','   <Blue>  Cart name that is quite long indeed beyond thirty chars  ');
 ok(r.ok===1&&SHOPS.S.shops['ST-01'].name.length<=30&&!/[<>]/.test(SHOPS.S.shops['ST-01'].name),'rename trims, caps and strips markup');
 ok(SHOPS.rename('ST-01','   ').ok===0,'an empty name is refused');}

// 6. stocking from the pack moves goods and weight; stock beyond the pack clamps
{world({purse:50000});SHOPS.claim('ST-01');
 const got=CRAFT.add(plain,2);const have=CRAFT.inv.count(plain),w0=CRAFT.weight();
 ok(got===2&&have===2,'two goods in the pack');
 ok(SHOPS.stock('ST-01',plain,1).ok===1,'set out one');
 const rec=SHOPS.S.shops['ST-01'];
 ok(SHOPS.stockN(rec,plain)===1&&CRAFT.inv.count(plain)===1,'one moved from pack to shelf');
 ok(CRAFT.weight()<w0,'carry weight drops when goods go on the shelf');
 ok(SHOPS.stock('ST-01',plain,100).ok===1&&SHOPS.stockN(rec,plain)===2&&CRAFT.inv.count(plain)===0,'set out all, clamped to the pack');
 ok(SHOPS.stock('ST-01',plain,1).ok===0,'nothing left to set out');}

// 7. taking back keeps freshness; the shelf cannot make food fresher than it was
{world({purse:50000});SHOPS.claim('ST-01');
 const t=CRAFT.now()-10;CRAFT.add(food,1,0,t);
 SHOPS.stock('ST-01',food,1);
 const rec=SHOPS.S.shops['ST-01'];
 ok(rec.mk[food]&&rec.mk[food][0].t===t,'shelf keeps the lot time');
 SHOPS.unstock('ST-01',food,1);
 ok(CRAFT.inv.count(food)===1&&CRAFT.S.inv[food][0].t===t,'taking back restores the same lot time');}

// 8. markup: clamped between markMin and markMax; price is the Market price times the markup
{world({purse:50000});SHOPS.claim('ST-01');
 const rec=SHOPS.S.shops['ST-01'];
 SHOPS.markup('ST-01',plain,10);ok(rec.price[plain]===2.5,'markup clamps to the top');
 SHOPS.markup('ST-01',plain,-10);ok(rec.price[plain]===0.5,'markup clamps to the bottom');
 SHOPS.markup('ST-01',plain,1-0.5);ok(rec.price[plain]===1,'markup 1 is the Market price');
 ok(SHOPS.priceOf(rec,plain)===Math.round(CRAFT.price(plain)*10)/10,'price follows the open Market price');}

// 9. dawn sales: townsfolk buy at a fair price, coin conserved, stock falls by the sales
{const W=world({purse:50000,coin:3000,day:10});SHOPS.claim('ST-01');
 CRAFT.add(plain,2);SHOPS.stock('ST-01',plain,2);
 const rec=SHOPS.S.shops['ST-01'];SHOPS.markup('ST-01',plain,1-1);
 const before=W.sum(),stock0=SHOPS.stockN(rec,plain);
 setDay(11);SHOPS.dawn();
 const sold=rec.stats.sold;
 ok(W.sum()===before,'coin conserved over dawn sales and upkeep');
 ok(sold>0,'townsfolk bought something at a fair price');
 ok(stock0-SHOPS.stockN(rec,plain)===sold,'stock falls by exactly the sales');
 ok(Math.abs(rec.stats.earned-rec.dayTake)<1e-9,'earnings match the day takings after one dawn');}

// 10. a dear price is passed over (tolerance)
{const W=world({purse:50000,coin:3000,day:10});SHOPS.claim('ST-01');
 CRAFT.add(plain,2);SHOPS.stock('ST-01',plain,2);
 const rec=SHOPS.S.shops['ST-01'];SHOPS.markup('ST-01',plain,0.25);
 setDay(11);SHOPS.dawn();
 ok(rec.stats.sold===0&&SHOPS.stockN(rec,plain)===2,'a price over 1.2 times the Market price is not bought');}

// 11. upkeep: owed when the till and the purse are empty; the shop stays open; paid later from the purse
{const W=world({purse:50000,coin:0,pop:0,day:10});SHOPS.claim('ST-01');const rec=SHOPS.S.shops['ST-01'];
 W.E.player.v=0;const before=W.sum();
 setDay(11);SHOPS.dawn();
 ok(rec.owed===1&&SHOPS.S.shops['ST-01'],'one dr owed on the first dawn; shop still open');
 ok(W.sum()===before,'coin conserved with debt');
 setDay(12);SHOPS.dawn();
 ok(rec.owed===2,'debt grows, the shop is not closed');
 W.E.player.v=100*DR;const before3=W.sum();const purse3=W.E.player.v;setDay(13);SHOPS.dawn();
 ok(rec.owed===0&&SHOPS.S.shops['ST-01'],'debt paid from the purse at dawn');
 ok(purse3-W.E.player.v===3*DR,'the purse paid the two dr owed plus today\'s one dr upkeep');
 ok(W.sum()===before3,'coin conserved after paying debt');}

// 12. takings move the till to the purse; coin conserved
{const W=world({purse:50000,coin:3000,day:10});SHOPS.claim('ST-01');
 CRAFT.add(plain,2);SHOPS.stock('ST-01',plain,2);
 setDay(11);SHOPS.dawn();
 const rec=SHOPS.S.shops['ST-01'];const till=rec.till.v,purse=W.E.player.v,before=W.sum();
 ok(till>0,'there are takings to collect after the sales');
 const r=SHOPS.takings('ST-01');
 ok(r.ok===1&&rec.till.v===0,'takings empty the till');
 ok(W.E.player.v-purse===till,'the purse gains exactly what the till gave up');
 ok(W.sum()===before,'coin conserved on takings');}

// 13. seeded: two runs of the same setup give the same sales
function runOnce(){const W=world({purse:50000,coin:3000,day:10});SHOPS.claim('ST-01');SHOPS.claim('SH-02');
 CRAFT.add(plain,2);SHOPS.stock('ST-01',plain,2);SHOPS.markup('ST-01',plain,0);
 setDay(11);SHOPS.dawn();const rec=SHOPS.S.shops['ST-01'];return[rec.stats.sold,rec.till.v,W.E.player.v,W.sum()]}
{const a=runOnce(),b=runOnce();ok(JSON.stringify(a)===JSON.stringify(b),'same seed, same day, same result');}

// 14. spoilage: stale food on the shelf is lost at dawn, not sold
{const W=world({purse:50000,coin:3000,day:10});SHOPS.claim('ST-01');
 const food0=CRAFT.ITEM[food].shelf;CRAFT.add(food,2,0,CRAFT.now()-24*(food0+2));
 SHOPS.stock('ST-01',food,2);const rec=SHOPS.S.shops['ST-01'];
 const before=W.sum();setDay(11);SHOPS.dawn();
 ok(SHOPS.stockN(rec,food)===0,'stale food is gone from the shelf');
 ok(rec.stats.spoiled>=2,'spoilage is counted');
 ok(W.sum()===before,'coin conserved with spoilage');}

// 15. dawn runs once per day: a second call the same day does nothing
{const W=world({purse:50000,coin:3000,day:10});SHOPS.claim('ST-01');
 CRAFT.add(plain,2);SHOPS.stock('ST-01',plain,2);
 setDay(11);SHOPS.dawn();const rec=SHOPS.S.shops['ST-01'];const s1=JSON.stringify([rec.stats,rec.till.v,SHOPS.stockN(rec,plain)]);
 SHOPS.dawn();ok(JSON.stringify([rec.stats,rec.till.v,SHOPS.stockN(rec,plain)])===s1,'second dawn the same day is a no-op');}

// 16. save round trip is stable; old and damaged saves load
{const W=world({purse:50000,coin:3000,day:10});SHOPS.claim('ST-01');SHOPS.rename('ST-01','Tallow Cart');
 CRAFT.add(plain,2);SHOPS.stock('ST-01',plain,2);SHOPS.markup('ST-01',plain,0.2);
 setDay(11);SHOPS.dawn();
 const a=JSON.stringify(SHOPS.save());SHOPS.reset();SHOPS.load(JSON.parse(a));const b=JSON.stringify(SHOPS.save());
 ok(a===b,'save, load and save again give the same text');
 ok(SHOPS.ownedN()===1&&SHOPS.S.shops['ST-01'].name==='Tallow Cart','name and pitch survive the round trip');}
{SHOPS.reset();SHOPS.load({});ok(SHOPS.ownedN()===0,'a save with no shops section loads empty');}
{SHOPS.reset();SHOPS.load(undefined);ok(SHOPS.ownedN()===0,'no save data loads empty');}
{SHOPS.reset();SHOPS.load({shops:[null,5,{site:'NOPE'},{site:'ST-02',mk:{NOPE:[{n:3}],[plain]:[{n:'x'}]},price:{[plain]:99,NOPE:2},till:'lots',owed:-4}]});
 const r=SHOPS.S.shops['ST-02'];
 ok(SHOPS.ownedN()===1&&r,'bad entries are skipped, the good one kept');
 ok(!r.mk.NOPE&&!r.mk[plain],'unknown goods and bad lots are dropped');
 ok(r.price[plain]===2.5&&r.owed===0&&r.till.v===0,'prices clamp, debts and tills clean up');}
{SHOPS.reset();SHOPS.load({shops:[{site:'ST-01'},{site:'ST-02'},{site:'ST-03'},{site:'ST-04'},{site:'ST-05'}]});ok(SHOPS.ownedN()===4,'the load respects the cap of four');}

// 17. haggling: seeded per person and day, moved by the keeper's trade skill, never below the price floor; coin conserved
function haggleRun(xp){const W=world({purse:50000,coin:3000,pop:2000,day:10});SHOPS.cfg.visitChance=1;SHOPS.cfg.salesCap=1e9;SHOPS.cfg.dayCap=1e9;CRAFT.S.xp.trade=xp;
 SHOPS.claim('ST-01');const rec=SHOPS.S.shops['ST-01'];for(let k=0;k<400;k++)rec.mk[plain]=(rec.mk[plain]||[]);rec.mk[plain]=[{n:400,q:0,t:CRAFT.now()}];
 const before=W.sum();setDay(11);SHOPS.dawn();const out={held:rec.stats.held,cut:rec.stats.cut,sold:rec.stats.sold,earned:rec.stats.earned,ok:W.sum()===before,rec,W};
 SHOPS.cfg.visitChance=.1;SHOPS.cfg.salesCap=5;SHOPS.cfg.dayCap=120;return out}
{const a=haggleRun(0),b=haggleRun(0),m=haggleRun(500);
 ok(a.held+a.cut>0,'hagglers turn up');
 ok(a.held===b.held&&a.cut===b.cut&&a.earned===b.earned,'haggling is seeded: same run, same result');
 ok(a.ok&&m.ok,'coin conserved with haggling');
 ok(a.sold===400||a.sold>300,'plenty sold at a fair price');
 ok(m.held/(m.held+m.cut)>a.held/(a.held+a.cut)+.15,'a master keeper holds the price more often than an apprentice');
 const ref=SHOPS.refPrice(plain);ok(a.earned/a.sold>=ref*SHOPS.cfg.markMin&&a.earned/a.sold<=SHOPS.priceOf(a.rec,plain)+1e-9,'haggled prices stay between the floor and the Market price');}

// 18. pitch geometry: every pitch is inside the 18 m pavement and well clear of the three gate mouths
{const mouths=[[0,30],[-34,0],[34,0]];world();CRAFT.ENV.ring={x:0,z:-66};
 for(const s of SHOPS.SITES){const p=SHOPS.siteXZ(s);ok(Math.hypot(p.x,p.z+66)<18,'pitch '+s.id+' is inside the pavement');
  for(const m of mouths)ok(Math.hypot(p.x-m[0],p.z+66-m[1])>6,'pitch '+s.id+' clears a gate mouth')}
 let min=1e9;for(const a of SHOPS.SITES)for(const b of SHOPS.SITES)if(a!==b){const p=SHOPS.siteXZ(a),q=SHOPS.siteXZ(b);min=Math.min(min,Math.hypot(p.x-q.x,p.z-q.z))}
 ok(min>=5,'pitches are at least 5 m apart');delete CRAFT.ENV.ring;}

console.log(`${n-fails} of ${n} shop checks passed`);
if(fails)process.exitCode=1;
