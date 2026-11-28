// ---------- gardengoods.js: where the terrace gardens' goods go (Forest chose the full goods chain, 27 Nov 2026) ----------
// Reads GARD.stock (gardeners.js) and settles it once a dawn through the real econ: townsfolk buy vegetables, fruit and flowers; wine goes to the tavern
// (or the Crown cellar until one exists); herbs go to the Quiet House and a healer or apothecary shop if the town has one; gardeners are paid from the
// Terrace Gardens till (a till below zero is covered by the Crown loan the econ already makes at payday). Coin is conserved: only pay() moves money.
// Also adds three stalls to the Market Ring (BZT) and takes stock when the player buys from them. Inlined AFTER gardeners.js. Under node: module.exports (pure part).
const GG=(function(){
const hsh=(a,b,c,d)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b)^Math.imul((d|0)+13,0xc2b2ae35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const cfg={on:true,price:{veg:2,fruit:3,flowers:3,wine:6,herbs:3},buyShare:.25,wineMax:3,herbsQH:2,herbsHealer:2,wage:8,stat:{}};   // prices in drips; every number is a guess
// c: {day, seed, DR, stock, take(k,n), pay(from,to,td,why,neg)->paid, till, buyers:[agent-or-purse], chest, tavern, qh(bool), healer, gardeners:[agent]}
function runDay(c){const P=cfg.price,out={sold:{veg:0,fruit:0,flowers:0,wine:0,herbs:0},income:0,wages:0},d=c.DR;
 const paid=(from,k,n)=>{const t=c.pay(from,c.till,P[k]*d*n,'Terrace '+k,0);out.income+=t;return t};
 // townsfolk: each unit goes to the next buyer who can afford it, starting from a seeded offset
 const nb=c.buyers.length;
 for(const k of ['veg','fruit','flowers']){if(!nb)break;let want=Math.min(Math.floor(c.stock[k]||0),Math.max(1,Math.ceil(nb*cfg.buyShare)));let got=c.take(k,want),i=Math.floor(hsh(c.seed,c.day,k.length,1)*nb),sold=0;
  for(let u=0;u<got;u++){let ok=0;for(let t=0;t<nb;t++){const b=c.buyers[(i+t)%nb];if((b.v!==undefined?b.v:b.coin||0)>=P[k]*d){if(paid(b,k,1)>0){ok=1;i=(i+t+1)%nb;break}}}if(ok)sold++}
  if(got>sold)c.stock[k]+=got-sold;out.sold[k]+=sold}
 // wine: the tavern if it exists, otherwise the Crown cellar
 {const n=c.take('wine',cfg.wineMax),from=c.tavern||c.chest;let sold=0;for(let u=0;u<n;u++){if(paid(from,'wine',1)>0)sold++}if(n>sold)c.stock.wine+=n-sold;out.sold.wine=sold}
 // herbs: Quiet House (paid by the Crown) and a healer or apothecary shop if one trades
 for(const [ok,from,max] of [[c.qh,c.chest,cfg.herbsQH],[!!c.healer,c.healer,cfg.herbsHealer]]){if(!ok)continue;const n=c.take('herbs',max);let sold=0;for(let u=0;u<n;u++){if(paid(from,'herbs',1)>0)sold++}if(n>sold)c.stock.herbs+=n-sold;out.sold.herbs+=sold}
 // wages to the gardeners from the till (a negative till is covered by the Crown loan at payday)
 for(const a of c.gardeners||[]){out.wages+=c.pay(c.till,a,cfg.wage*d,'Gardener wage',1)}
 return out}
return{cfg,runDay,hsh}})();
if(typeof module!=='undefined')module.exports=GG;
// ---- game wiring (after gardeners.js, bazaar.js and econ.js; skipped under node) ----
if(typeof GARD!=='undefined'&&typeof dawn==='function'&&typeof pay==='function'&&typeof ecInit==='function'){
 const till=()=>{if(!EC)return null;if(!EC.till.gardens)EC.till.gardens={n:'Terrace Gardens till',v:0};return EC.till.gardens};
 const find=re=>Object.values(EC.shops||{}).find(S=>re.test((S.n||'')+' '+(S.trade||'')+' '+(S.name||'')));
 const _dawn=dawn;dawn=function(){_dawn();if(!GG.cfg.on||!GARD.cfg.on||!EC)return;const t=till();if(!t)return;
  const gs=agents.filter(a=>a.gard),buyers=agents.filter(a=>!a.kid&&!a.gard&&(a.coin||0)>0);
  const r=GG.runDay({day,seed:typeof WORLD_SEED!=='undefined'?WORLD_SEED:1,DR,stock:GARD.stock,take:(k,n)=>GARD.take(k,n),pay,till:t,buyers,chest:EC.chest,tavern:find(/tavern|brass fish|\binn\b/i)||null,qh:typeof qhKeeper!=='undefined'&&!!qhKeeper,healer:find(/heal|apothec|physic/i)||null,gardeners:gs});
  GG.cfg.stat.last=r;GG.cfg.stat.days=(GG.cfg.stat.days||0)+1};
 // Market Ring stalls and stock take when the player buys
 try{if(typeof BZT!=='undefined'){
  BZT.push({t:'Terrace greens and fruit',col:0x6f9a4a,ok:()=>GARD.stock.veg+GARD.stock.fruit>=6,g:[['Bunch of spring greens',2],['Basket of terrace fruit',3]],till:'gardens'},
   {t:'Terrace wine',col:0x7a3a5a,ok:()=>GARD.stock.wine>=2,g:[['Cup of terrace wine',6],['Small stoppered bottle',9]],till:'gardens'},
   {t:'Herbs and flowers',col:0x9c8ac4,ok:()=>GARD.stock.herbs+GARD.stock.flowers>=4,g:[['Bundle of dried herbs',3],['Posy of terrace flowers',3]],till:'gardens'});
  const KIND={'Terrace greens and fruit':['veg','fruit'],'Terrace wine':['wine','wine'],'Herbs and flowers':['herbs','flowers']};
  const _bb=bzBuy;bzBuy=function(s){const r=_bb(s);const k=KIND[s.T];if(k)GARD.take(k[(s.i|0)%2],1);return r}}}catch(e){}
 window.__gg=GG}
