// node modules/tolls.test.js : headless checks for tolls.js. Coin moves are run through the REAL pay() text from src/econ.js (no stand-in).
const fs=require('fs'),vm=require('vm'),path=require('path');
let fails=0,count=0;const ok=(c,m)=>{count++;if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const T=require('./tolls.js');
const econSrc=fs.readFileSync(path.join(__dirname,'../src/econ.js'),'utf8');
const i0=econSrc.indexOf('function ecSum('),i1=econSrc.indexOf('const ecCourt=');
ok(i0>0&&i1>i0,'econ.js still has ecSum, gv, sv, pay, mint, sink (the slice this test runs)');
const PAYSRC=econSrc.slice(i0,i1)+';globalThis.__api={pay,mint,sink,gv,sv,ecSum};';

// a small econ world: real pay(), a Chest, a player purse, shops and agents
function world(){
 const EC={led:[],minted:0,sunk:0,total:0,chest:{n:'Crown Chest',v:0},hearth:{n:'Hearth Fund',v:900},tower:{n:'Tower Fund',v:300},
  granary:{n:'Granary Reserve',v:300},till:{},shops:{},player:{n:'Your purse',v:300}};
 const ctx={EC,agents:[],DR:10,day:0,fmtC:t=>String(t),console};
 ctx.EC.shops={A:{n:'Daily Loaf',v:0},B:{n:'Rope',v:0},C:{n:'Lamp',v:0}};
 vm.createContext(ctx);vm.runInContext(PAYSRC,ctx);
 const A=ctx.__api;
 T.reset();
 T.ENV.seed=()=>20261127;
 T.ENV.pay=(f,t,td,why)=>A.pay(f,t,td,why,0);
 T.ENV.chest=()=>EC.chest;
 T.ENV.player=()=>EC.player;
 T.ENV.exempt=null;
 return{ctx,A,EC,total:()=>A.ecSum()};
}
const villager=(n,coin,cls)=>({n,coin,cls:cls||'worker'});

// ---- rates: Court levels, seeded spread, no day number ----
{
 T.reset();
 const ids=[];for(let i=0;i<200;i++)ids.push('stall-'+i);
 T.ENV.seed=()=>20261127;
 ok(T.setCourt('lenient'),'Court can set lenient');
 T.setCourt('lenient');const lm=T.marketRate('stall-1'),lr=T.roadRate('r1');
 T.setCourt('standard');const sm=T.marketRate('stall-1'),sr=T.roadRate('r1');
 T.setCourt('strict');const tm=T.marketRate('stall-1'),tr=T.roadRate('r1');
 ok(lm<sm&&sm<tm,'market fees rise lenient < standard < strict for the same stall');
 ok(lr<sr&&sr<tr,'road tolls rise lenient < standard < strict for the same road');
 T.setCourt('standard');
 ok(!T.setCourt('nonsense')&&T.marketRate('stall-1')===sm,'unknown level refused, current level stands');
 let lo=1,hi=0;for(const id of ids){const r=T.spreadOf('market',id);lo=Math.min(lo,r);hi=Math.max(hi,r)}
 ok(lo>=T.cfg.spread[0]&&hi<=T.cfg.spread[1]&&hi-lo>.2,'seeded spread stays in the band and varies across 200 stalls ('+lo.toFixed(3)+' to '+hi.toFixed(3)+')');
 const distinct=new Set(ids.map(id=>T.spreadOf('market',id).toFixed(4))).size;
 ok(distinct>=150,'different stalls get different rates ('+distinct+' distinct of 200)');
 T.ENV.seed=()=>20261127;const a1=ids.map(id=>T.spreadOf('road',id));
 T.ENV.seed=()=>20261127;const a2=ids.map(id=>T.spreadOf('road',id));
 T.ENV.seed=()=>99;const a3=ids.map(id=>T.spreadOf('road',id));
 ok(JSON.stringify(a1)===JSON.stringify(a2)&&JSON.stringify(a1)!==JSON.stringify(a3),'same seed, same rates; another seed, another town');
 T.ENV.seed=()=>20261127;
 const before=T.roadRate('r9');const g=globalThis;const oldDay=g.day;g.day=12345;const after=T.roadRate('r9');g.day=oldDay;
 ok(before===after,'rates do not change with the day number');
 const src=fs.readFileSync(path.join(__dirname,'tolls.js'),'utf8');
 ok(!/Math\.random/.test(src),'tolls.js does not use Math.random (seeded only)');
 T.reset();
}

// ---- Court mode mapping: protect lenient, expose standard, tax strict ----
{
 T.reset();
 ok(T.courtMode('protect')&&T.S.court==='lenient','Court protect mode sets lenient (traders favoured)');
 ok(T.courtMode('expose')&&T.S.court==='standard','Court expose mode sets standard');
 ok(T.courtMode('tax')&&T.S.court==='strict','Court tax mode sets strict (Crown Chest favoured)');
 ok(!T.courtMode('bogus')&&T.S.court==='strict','unknown Court mode leaves the level alone');
 T.reset();
 ok(T.S.court==='standard','starts at standard');
}

// ---- market fees on sales ----
{
 const W=world();T.setCourt('standard');
 const shop=W.EC.shops.A,buyer=villager('Ada',1000);W.ctx.agents.push(buyer);
 const before=W.total();
 const r=T.sale(buyer,shop,100,'bread','A');
 ok(r.paid===100,'a sale moves the full price from buyer to seller ('+r.paid+' td)');
 ok(r.fee>=4&&r.fee<=6,'market fee on 100 td at standard is about 5 percent ('+r.fee+' td)');
 ok(W.EC.chest.v===r.fee,'the fee lands in the Crown Chest');
 ok(shop.v===r.paid-r.fee,'the seller keeps the takings less the fee');
 ok(W.total()===before,'coin conserved through a sale (no minting, no sinking)');
 const poor={n:'Bo',coin:30};W.ctx.agents.push(poor);
 const r2=T.sale(poor,W.EC.shops.B,100,'rope','B');
 ok(r2.paid===30&&r2.fee>=0&&r2.fee<=2,'a short buyer pays what they hold and the fee follows ('+r2.paid+' / '+r2.fee+')');
 ok(poor.coin===0,'a short buyer never goes negative');
 const r3=T.sale(villager('Cy',0),W.EC.shops.C,50,'lamp','C');
 ok(r3.paid===0&&r3.fee===0,'a broke buyer buys nothing and owes no fee (no lock-out, no debt)');
 T.setCourt('strict');const rich=villager('Di',10000);W.ctx.agents.push(rich);const pre=W.total();const big=T.sale(rich,W.EC.shops.A,1000,'big','A');
 ok(big.fee<=Math.round(big.paid*T.cfg.marketCap),'a market fee never passes the cap ('+big.fee+' of '+big.paid+')');
 ok(W.total()===pre,'coin still conserved after the strict sale');
 T.reset();
}

// ---- road tolls ----
{
 const W=world();T.setCourt('standard');
 const v=villager('Eli',200);W.ctx.agents.push(v);
 const chestBefore=W.EC.chest.v,total0=W.total();
 const r=T.crossing(v,'r1');
 ok(r.passed===true,'a crossing always passes');
 ok(r.paid>=8&&r.paid<=12,'a villager pays about 1 dr at standard ('+r.paid+' td)');
 ok(W.EC.chest.v===chestBefore+r.paid,'the toll lands in the Crown Chest');
 ok(W.total()===total0,'coin conserved through a toll');
 const broke=villager('Fen',0);W.ctx.agents.push(broke);
 const rb=T.crossing(broke,'r1');
 ok(rb.passed===true&&rb.paid===0&&rb.waived>0,'a broke villager passes free: the toll is waived, not carried as debt');
 ok(broke.coin===0,'a broke villager stays at zero');
 const short=villager('Gil',3);W.ctx.agents.push(short);
 const rs=T.crossing(short,'r1');
 ok(rs.paid===3&&short.coin===0&&rs.passed===true,'a short villager pays what they have and passes');
 const kid=villager('Hal',500,'worker');kid.kid=true;W.ctx.agents.push(kid);
 const rk=T.crossing(kid,'r1');
 ok(rk.paid===0&&kid.coin===500,'children are exempt from tolls');
 // the player: never below the floor, always passes
 const p=W.EC.player;p.v=60;
 let all=true;for(let i=0;i<100;i++){const x=T.crossing(p,'r1');if(!x.passed)all=false}
 ok(all&&p.v>=T.cfg.playerFloor*10,'the player passes every toll and never falls below the floor ('+p.v+' td left)');
 p.v=40;const r4=T.crossing(p,'r1');
 ok(r4.paid===0&&r4.passed===true&&p.v===40,'a purse under the floor pays nothing and still passes');
 p.v=0;const r5=T.crossing(p,'r1');
 ok(p.v===0&&r5.passed===true,'an empty purse is never driven negative');
 ok(T.S.waived>0,'waived tolls are counted in the save, for the ledger');
 T.reset();
}

// ---- save, load, dawn, ledger ----
{
 const W=world();T.setCourt('strict');const v=villager('Ivo',500);W.ctx.agents.push(v);
 T.crossing(v,'r2');T.sale(v,W.EC.shops.A,80,'x','A');
 T.dawn();
 const saved=JSON.parse(JSON.stringify(T.save()));
 T.reset();T.load(saved);
 ok(T.S.court==='strict'&&T.S.market===saved.market&&T.S.road===saved.road,'save and load keep the Court level and both totals');
 ok(/brought in .* dr yesterday/.test(T.ledgerLine())&&/strict/.test(T.ledgerLine()),'ledger line names yesterday\'s take and the Court\'s level');
 T.reset();
}

// ---- a year of towns: conservation, no debt, Court levels ordered ----
function lcg(s){let x=s>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
function simulate(level,days,seedVal){
 const W=world();T.reset();T.setCourt(level);T.ENV.seed=()=>seedVal;
 const r=lcg(seedVal);
 const towns=[];for(let i=0;i<40;i++)towns.push(villager('V'+i,200+Math.round(r()*600)));
 W.ctx.agents.push(...towns);
 const stalls=['A','B','C'];
 let sales=0,tolls=0,neg=false,minted0=W.EC.minted,total0=W.total();
 for(let d=0;d<days;d++){
  for(const t of towns){
   const s=stalls[Math.floor(r()*3)],want=20+Math.round(r()*40)*10;
   const x=T.sale(t,W.EC.shops[s],want,'day','S'+s);sales+=x.paid;
   const c=T.crossing(t,'r'+(Math.floor(r()*3)));tolls+=c.paid;
   if(t.coin<0)neg=true;
  }
  const p=W.EC.player;const px=T.sale(p,W.EC.shops.A,30,'player','SA');sales+=px.paid;
  const pc=T.crossing(p,'r0');tolls+=pc.paid;
  if(p.v<0)neg=true;
  T.dawn();
 }
 return{W,sales,tolls,fees:T.S.market,roads:T.S.road,neg,conserved:W.total()===total0&&W.EC.minted===minted0,chest:W.EC.chest.v,player:W.EC.player.v};
}
{
 const std=simulate('standard',200,777);
 ok(std.conserved,'200 days of sales and tolls: coin conserved, nothing minted or sunk');
 ok(!std.neg,'200 days: nobody goes negative, the player included');
 ok(std.fees>0&&std.roads>0&&std.chest===std.fees+std.roads,'the Chest gets exactly the fees and tolls, nothing else');
 const ratio=std.fees/std.sales;
 ok(ratio>=.02&&ratio<=.08,'market fees are about 2 to 8 percent of sales at standard ('+(ratio*100).toFixed(2)+' percent)');
 const len=simulate('lenient',200,777),str=simulate('strict',200,777);
 ok(len.fees+len.roads<std.fees+std.roads&&std.fees+std.roads<str.fees+str.roads,'income rises lenient < standard < strict on the same town ('+(len.fees+len.roads)+' < '+(std.fees+std.roads)+' < '+(str.fees+str.roads)+' td)');
 ok(str.conserved&&len.conserved&&!str.neg&&!len.neg,'lenient and strict also conserve coin and keep everyone above zero');
 T.reset();
}

// ---- the module's own hooks are safe when OORT is absent (node) ----
ok(typeof T.dawn==='function'&&typeof T.ledgerLine==='function','module loads headless with no OORT present');

console.log('\n'+(count-fails)+' of '+count+' checks passed'+(fails?'; '+fails+' FAILED':''));
if(fails)process.exitCode=1;
