// Real-build check for shops.js. Usage: OORT_HTML=/path/to/built.html node modules/shops.browser-test.js  (needs qa/lib.js and playwright)
const {boot,begin}=require('../qa/lib');
(async()=>{const {b,p,errs}=await boot();await begin(p,2500);
 const r=await p.evaluate(()=>{const S=window.__SHOPS,C=window.__CRAFT,o=__oort,out={};for(let i=0;i<40;i++)o.sim(.25);out.has=!!S;if(!S)return out;
  out.acts=o.acts.filter(a=>/market pitch|shop unit|Your (stall|shop)/i.test(typeof a.lab==='function'?a.lab():a.lab||'')).length;
  const cons=()=>Math.abs(o.ecSum()-(o.EC.total+o.EC.minted-o.EC.sunk))<=2;out.cons0=cons();
  // pitches sit on land and clear of buildings
  out.bad=S.SITES.filter(s=>{const p=S.siteXZ(s);const W=window.OORT_WATER;return W&&W.level&&W.level(p.x,p.z)>0}).map(s=>s.id);
  {const pay=S.pay;pay(o.EC.chest,o.EC.player,Math.max(0,100000-o.EC.player.v),'test funding',1)}
  out.claim=S.claim('ST-01');out.claim2=S.claim('SH-01');
  C.add('TM-001',3);out.stock=S.stock('ST-01','TM-001',3);
  const rec=S.S.shops['ST-01'];out.price=S.priceOf(rec,'TM-001');
  const P=S.openSite('ST-01');out.ui=!!P&&P.innerHTML.includes('On your shelves')&&P.innerHTML.includes('Take back all');S.run('mark:TM-001:1');out.ui2=P.innerHTML.includes('110%');S.run('close');
  out.agents=S.agents().length;out.cons1=cons();return out});
 console.log(JSON.stringify(r));
 const d=await p.evaluate(()=>{const S=window.__SHOPS,o=__oort,rec=S.S.shops['ST-01'];S.cfg.visitChance=1;S.cfg.salesCap=9;S.cfg.haggleChance=.6;rec.mk['TM-001']=[{n:30,q:0,t:window.__CRAFT.now()}];
  for(let i=0;i<8000;i++)o.sim(.25);
  const sv=JSON.stringify(S.save()),before=JSON.stringify(S.save());S.reset();S.load(JSON.parse(sv));
  return{agents:S.agents().length,day:S.S.lastDay,stock:S.stockN(rec,'TM-001'),price:S.priceOf(rec,'TM-001'),ref:S.refPrice('TM-001'),sold:rec.stats.sold,held:rec.stats.held,cut:rec.stats.cut,owed:rec.owed,till:rec.till.v,owned:S.ownedN(),roundtrip:JSON.stringify(S.save())===before,cons:Math.abs(o.ecSum()-(o.EC.total+o.EC.minted-o.EC.sunk))<=2}});
 console.log(JSON.stringify(d));
 console.log('errors',errs.filter(e=>!/ERR_FAILED|fonts\.g/.test(e)).slice(0,5));await b.close()})();
