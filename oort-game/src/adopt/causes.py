# adopt group: causes (issues #49, #148, #149, #147). 3 Dec 2026.
# Runs inside build.py via exec (rep, s available). Writes only this file. All helpers live in one IIFE exposed as window.__ECAUSE.
# What it does: (1) says WHY the Crown Chest moved, why a price moved, and where the player's coin came from, by writing OORT.cause.log entries;
# (2) shows them in the Steward's Ledger (town tab: "Lately" rows plus a reason on the Chest and purse rows; stores tab: a reason on every price row);
# (3) lets ordinary townsfolk gossip about them when the player talks to them. Money never moves here: it only watches pay() and mint().
# Randomness: FNV hash of WORLD_SEED + stable key + day, no Math.random. Needs: econ.js (EC, pay, mint, payday, ST), wire-cause.js (OORT.cause).
_ECAUSE_JS = r"""
// ---------- adopt group: causes (adopt/causes.py) ----------
(function(){
 const K={VER:1,cfg:{chestDays:7,chestDr:40,chestPct:.08,priceStep:.1,priceGap:4,shareDays:7,gossipDays:4,keep:14,gossipEvery:3},
  S:{recent:[],base:{},baseDay:{},share:0,shareN:0,shareDay:-1,chestDay:-1,chestV:0,told:{}}},S=K.S,cfg=K.cfg;
 const dr=()=>typeof DR==='number'?DR:10,D=td=>Math.round(td/dr());
 const hash=(...p)=>{let h=(2166136261^((typeof WORLD_SEED!=='undefined'?WORLD_SEED:1)|0))>>>0;const t=p.join('|');for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
  h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;h=Math.imul(h,3266489917)>>>0;h^=h>>>16;return(h>>>0)/4294967296};
 const today=()=>typeof day==='number'?day:0;
 // every cause is kept twice: in the shared log (OORT.cause) and in a short list of our own, so busy toasts never push the money story out of the ledger
 function note(kind,text,ref,mag,g){const e={d:today(),kind,text:String(text).slice(0,200),ref:ref||'',mag:mag||0,g:g?String(g).slice(0,160):''};S.recent.push(e);if(S.recent.length>cfg.keep)S.recent.shift();
  try{OORT.cause&&OORT.cause.log({sys:'economy',kind,text:e.text,ref:e.ref,mag:e.mag})}catch(x){}return e}
 // ---- flow tally: pay() and mint() are watched, never changed ----
 const T={on:0,f:{},wk:{},fees:0,relief:0,wkFees:0,wkRelief:0,n:0};
 const nm=p=>p&&(p.n||(p.name?'folk':'someone'))||'someone';
 const fund=p=>{try{return p===EC.chest||p===EC.hearth||p===EC.tower}catch(e){return false}};
 function tally(from,to,g,why){
  try{if(EC&&to===EC.player&&/^Founder/.test(why||'')){S.share+=g;S.shareN++}}catch(e){}
  if(!T.on||!(fund(from)||fund(to)))return;const k=nm(from)+'>'+nm(to);T.f[k]=(T.f[k]||0)+g}
 function install(){
  if(typeof pay==='function'&&!pay.__ecause){const p0=pay;pay=function(from,to,td,why,neg){const g=p0.apply(this,arguments);try{if(g>0)tally(from,to,g,why)}catch(e){}return g};pay.__ecause=1}
  if(typeof mint==='function'&&!mint.__ecause){const m0=mint;mint=function(to,td,why){const r=m0.apply(this,arguments);try{if(T.on){td=Math.round(td);if(to===EC.chest){if(/Relief/.test(why||''))T.relief+=td;else T.fees+=td}}}catch(e){}return r};mint.__ecause=1}
  if(typeof payday==='function'&&!payday.__ecause){const d0=payday;payday=function(){let before=null;try{if(EC){before={chest:EC.chest.v,hearth:EC.hearth.v};T.on=1;T.f={};T.fees=0;T.relief=0}}catch(e){}
   const r=d0.apply(this,arguments);T.on=0;try{if(before){for(const k in T.f)T.wk[k]=(T.wk[k]||0)+T.f[k];T.wkFees+=T.fees;T.wkRelief+=T.relief;T.n++;afterPayday(before)}}catch(e){console.warn('[causes payday]',e)}return r};payday.__ecause=1}
  if(typeof talk==='function'&&!talk.__ecause){const t0=talk;talk=function(a){try{if(gossip(a))return}catch(e){}return t0.apply(this,arguments)};talk.__ecause=1}
 }
 // ---- why the Crown Chest moved (#148) ----
 function chestWhy(c0){const c=EC.chest.v-c0;const F=T.wk,fees=T.wkFees,relief=T.wkRelief,f=(a,b)=>F[a+'>'+b]||0,parts=[];
  const toHearth=f('Crown Chest','Hearth Fund'),toTower=f('Crown Chest','Tower Fund'),wages=f('Crown Chest','folk'),tithe=f('folk','Crown Chest'),tills=f('Quarry till','Crown Chest')+f("Mason's yard till",'Crown Chest')+f('Sawpit till','Crown Chest')+f('Daily Loaf till','Crown Chest'),
   share=f('Crown Chest','Your purse');
  if(toHearth>0)parts.push([toHearth,D(toHearth)+' dr went to the Hearth Fund to pay for building']);
  if(toTower>0)parts.push([toTower,D(toTower)+' dr went to the Tower Fund']);
  if(wages>0)parts.push([wages,D(wages)+' dr went out in wages and the Jubilee']);
  if(share>0)parts.push([share,D(share)+" dr went to you as your founder's share"]);
  if(relief>0)parts.push([relief,'the Crown minted '+D(relief)+' dr of relief']);
  if(fees>0)parts.push([fees,D(fees)+' dr came in from reading fees and gate tolls']);
  if(tithe+tills>0)parts.push([tithe+tills,D(tithe+tills)+' dr came in as tithes and dues']);
  parts.sort((x,y)=>y[0]-x[0]);const top=parts.slice(0,3).map(p=>p[1]);if(!top.length)return null;
  return{c,g:(toHearth>Math.abs(c)*.6?'the Crown Chest runs thin because so much of it goes to the Hearth Fund for building.':c<0?'the Crown Chest is lighter this week.':'the Crown Chest is a little fuller this week.'),kind:toHearth>Math.abs(c)*.6?'works':'chest',text:`In the last ${cfg.chestDays} days the Crown Chest ${c<0?'fell':'rose'} by ${Math.abs(D(c))} dr overall: ${top.join('; ')}.`}}
 // ---- why a price moved (#149) ----
 const GOOD={loaf:'Bread',brick:'Dressed stone',beam:'Timber'};
 function cover(k){try{const pop=agents.length;return k==='loaf'?ST.bread/Math.max(1,pop*2):k==='brick'?ST.ashlar/2400:ST.beam/120}catch(e){return 1}}
 function stock(k){try{const pop=agents.length;return k==='loaf'?Math.round(ST.bread)+' loaves for '+pop+' people':k==='brick'?Math.round(ST.ashlar)+' blocks of dressed stone':Math.round(ST.beam)+' beams'}catch(e){return''}}
 function priceWhy(k){try{if(!EC||!EC.P||EC.P[k]==null)return'';const c=cover(k),why=[];
  why.push(c<.8?'stores are low ('+stock(k)+')':c>1.3?'stores are full ('+stock(k)+')':'stores are about right ('+stock(k)+')');
  let fm=1;try{if(typeof FISCAL!=='undefined'&&FISCAL.priceMul)fm=FISCAL.priceMul(k)}catch(e){}if(fm>1.03)why.push("the Steward's levy pushes it up");else if(fm<.97)why.push("the Steward's relief holds it down");
  if(k==='loaf'){let pm=1;try{pm=(window.__SETB&&__SETB.mods?__SETB.mods():{}).priceMul||1}catch(e){}if(pm>1.03)why.push('a bad harvest has raised the bread price')}
  return why.join('; ')}catch(e){return''}}
 function prices(){if(!EC||!EC.P)return;const d=today();for(const k of['loaf','brick','beam']){const p=EC.P[k];if(typeof p!=='number')continue;
  if(S.base[k]==null){S.base[k]=p;S.baseDay[k]=d;continue}
  if(d-(S.baseDay[k]||0)<cfg.priceGap)continue;const r=p/S.base[k]-1;
  if(Math.abs(r)>=cfg.priceStep){const up=r>0;S.base[k]=p;S.baseDay[k]=d;
   note('price',`${GOOD[k]} grew ${up?'dearer':'cheaper'}, ${p.toFixed(2)} dr a unit, because ${priceWhy(k)}.`,'price.'+k,Math.round(r*100),`${GOOD[k].toLowerCase()} is ${up?'dearer':'cheaper'} lately, ${cover(k)<.8?'the stores are running low':cover(k)>1.3?'the stores are full':'the stores are about even'}.`)}}}
 // ---- where the player's coin came from (#147): one weekly line ----
 function weekly(){const d=today();if(S.shareDay<0){S.shareDay=d;return}if(d-S.shareDay<cfg.shareDays)return;S.shareDay=d;
  if(S.share>0){note('share',`The Crown sent you ${D(S.share)} dr this week as your founder's share, ${S.shareN} payment${S.shareN===1?'':'s'} for the people and the finished homes.`,'purse',D(S.share))}
  S.share=0;S.shareN=0}
 function afterPayday(before){if(!EC)return;const d=today();
  if(S.chestDay<0){S.chestDay=d;S.chestV=before.chest;T.wk={};T.wkFees=0;T.wkRelief=0}
  else if(d-S.chestDay>=cfg.chestDays){const c=EC.chest.v-S.chestV,big=Math.abs(D(c))>=cfg.chestDr&&Math.abs(c)>=Math.max(1,S.chestV)*cfg.chestPct;
   if(big){const w=chestWhy(S.chestV);if(w)note(w.kind,w.text,'chest',D(w.c),w.g)}
   S.chestDay=d;S.chestV=EC.chest.v;T.wk={};T.wkFees=0;T.wkRelief=0}
  prices();weekly()}
 // what the player's own purse did in the last week, from EC.pl (kept by pay())
 function purseWhy(){try{if(!EC||!EC.pl)return'';const d=today(),g={};let n=0;for(const e of EC.pl){if(e.d<d-6)continue;const w=String(e.why||'transfer').replace(/^Founder's share.*/,"founder's share");g[w]=(g[w]||0)+e.v;n++}
  if(!n)return'No coin has moved in your purse this week.';
  return'This week: '+Object.keys(g).map(w=>(g[w]>0?'+':'-')+Math.abs(D(g[w]))+' dr '+(g[w]>0?'from ':'for ')+w).slice(0,3).join(', ')}catch(e){return''}}
 function chestWhyNow(){const e=[...S.recent].reverse().find(x=>x.ref==='chest');return e?`Day ${e.d}: ${e.text}`:''}
 // ---- the ledger rows (read by modules/ledger.js through the rep below) ----
 function rows(){const R=[];const c=chestWhyNow();if(c)R.push(['Chest, lately','',c]);
  for(const e of[...S.recent].filter(x=>x.ref!=='chest').slice(-4).reverse())R.push(['Lately','Day '+e.d,e.text]);return R}
 // ---- Tower cover (late game): the Tower Fund went to -1,000 and worse while the Hearth Fund sat on 3,000 or more. A spare Hearth pays the Tower's IOUs back, a quarter of the spare a dawn.
 function towerCover(){if(!EC||!lots.seeded||EC.tower.v>=0)return;const keep=2*(4*BAND.builder+2*BAND.porter+600*EC.P.brick)*dr(),spare=EC.hearth.v-keep;let g=0;
  if(spare>0)g+=pay(EC.hearth,EC.tower,Math.min(-EC.tower.v,Math.max(dr(),spare*.25)),'Hearth cover for the Tower')||0;
  // a rich Chest (above eight days of payroll) clears a quarter of its spare a dawn too: it sat on 2,000 dr while the Tower owed 5,000
  const res=8*ecPayroll()*dr(),cs=EC.chest.v-res;if(cs>0&&EC.tower.v<0)g+=pay(EC.chest,EC.tower,Math.min(-EC.tower.v,Math.max(dr(),cs*.25)),'Crown cover for the Tower')||0;
  if(g>0){S.tcover=(S.tcover||0)+g;if(!S.tcDay||today()-S.tcDay>=7){S.tcDay=today();note('tower','The Hearth Fund and the Crown Chest have been lending the Tower Fund coin to clear what the Great Tower owes the yards.','tower',D(g))}}}
 // ---- gossip (townsfolk with no business of their own tell the player, no quest is touched) ----
 const TPL={works:['Folk at the yard say {t}','They are saying {t}'],chest:['I hear {t}','Word at the gate is that {t}'],price:['The stall-holders grumble that {t}','At the stalls they say {t}'],share:['The Crown has not forgotten its founder: {t}']};
 function lc(t){return t.charAt(0).toLowerCase()+t.slice(1)}
 function gossip(a){if(!a||a===el||a.own||a.qh||a.pn&&a.pn.id&&a.pn.id==='QF'||a.job==='smith'||a.cls==='queen'||a.cls==='guide'||a.kid)return 0;
  if(typeof exO!=='undefined'&&exO&&exO.a===a)return 0;const d=today();
  a.cgs=(a.cgs||0)+1;if(a.cgs%cfg.gossipEvery!==0)return 0;
  const key=a.pn&&a.pn.id||a.name||'x',pool=S.recent.filter(e=>e.d>=d-cfg.gossipDays&&e.kind!=='share'&&!(S.told[key]||{})[e.d+':'+e.kind+':'+e.ref]);
  if(!pool.length)return 0;const e=pool[Math.floor(hash('gossip',key,d,a.cgs)*pool.length)];(S.told[key]=S.told[key]||{})[e.d+':'+e.kind+':'+e.ref]=1;
  const T0=TPL[e.kind]||TPL.chest,line=T0[Math.floor(hash('gl',key,e.d)*T0.length)].replace('{t}',e.g||lc(e.text));
  try{dlgSay(a,line)}catch(x){return 0}return 1}
 function reg(){try{OORT.on('dawn','econcause',()=>{try{towerCover()}catch(e){console.warn('[causes tower]',e)}},{order:64})}catch(e){}try{OORT.save.register('econcause',{version:1,order:80,save:()=>JSON.parse(JSON.stringify(S)),
   load:d=>{if(d&&typeof d==='object'){S.chestDay=d.chestDay==null?-1:d.chestDay;S.chestV=d.chestV|0;S.recent=Array.isArray(d.recent)?d.recent.slice(-cfg.keep):[];S.base=d.base||{};S.baseDay=d.baseDay||{};S.share=d.share|0;S.shareN=d.shareN|0;S.shareDay=d.shareDay==null?-1:d.shareDay;S.told={}}},migrate:{0:d=>d||{}}})}catch(e){setTimeout(()=>{try{reg()}catch(x){console.warn('[causes reg]',x)}},0)}}
 K.install=install;K.note=note;K.priceWhy=priceWhy;K.purseWhy=purseWhy;K.rows=rows;K.gossip=gossip;K.chestWhy=chestWhy;K.T=T;K.prices=prices;K.weekly=weekly;
 install();reg();window.__ECAUSE=K})();
"""
rep("function ecTick(){",_ECAUSE_JS+"\nfunction ecTick(){")
# the Steward's Ledger: reasons next to the money rows and the price rows
rep("add('Your purse',fmt(sn.money.player*10))}","add('Your purse',fmt(sn.money.player*10),window.__ECAUSE?__ECAUSE.purseWhy():'');if(window.__ECAUSE)for(const r of __ECAUSE.rows())add(r[0],r[1],r[2])}")
rep("add('Price: '+k,fmt(v*(num(safe(()=>gv('DR'),10),10))),ARROW[trendOf(k)])","add('Price: '+k,fmt(v*(num(safe(()=>gv('DR'),10),10))),ARROW[trendOf(k)]+(window.__ECAUSE?' · '+__ECAUSE.priceWhy(k==='bread'?'loaf':k==='stone'?'brick':k==='timber'?'beam':k):''))")
