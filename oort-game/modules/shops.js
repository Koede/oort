// ---------- shops.js: player-owned stalls and shops (Forest, 27 Nov 2026: "player-owned shops") ----------
// What it is: the player takes a market pitch (a stall on the Ring, or a shop unit) for a licence fee, stocks it from the pack (goods from a craft are
// already there, see CRAFT.inv), sets each price as a markup on the open Market price (CRAFT.price), and townsfolk buy at dawn when the price is fair.
// Takings sit in the shop till until the player takes them. Upkeep comes out of the till first, then the purse; what cannot be paid is OWED and the shop
// stays open (never bankrupt). Coin only moves through the econ's pay(), so the total stays conserved.
// Rules: all randomness is seeded (hsh(WORLD_SEED, pitch, day, index)), with no day-number triggers; the save section 'shops' tolerates every older or partial shape.
// Inline AFTER crafting.js (it reads CRAFT). Under node: module.exports for shops.test.js. See shops.ADOPT.md.
const SHOPS=(function(){
const CRX=typeof CRAFT!=='undefined'?CRAFT:require('./crafting.js');
const X=CRX.ENV;   // shared with crafting: tests fill CRAFT.ENV, the game reads the closure
const hsh=(a,b,c,d)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b)^Math.imul((d|0)+13,0xc2b2ae35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const hs=s=>{let h=7;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const r2=v=>Math.round(v*10)/10;
const safe=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const gv=n=>{if(X[n]!==undefined)return X[n];try{return(0,eval)(n)}catch(e){}try{return eval(n)}catch(e){return undefined}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// ---- tuning (every number is a guess; upkeep is open in economy conflict C1) ----
const cfg={on:true,maxShops:4,stallFee:60,shopFee:400,stallUpkeep:1,shopUpkeep:3,   // dr: licence to the Crown Chest, upkeep to the Chest
 markMin:.5,markMax:2.5,markStep:.1,                                              // a price is a markup on the open Market price
 tolerance:1.2,                                                                    // townsfolk pass on anything dearer than 1.2 times the Market price
 visitChance:.1,salesCap:5,                                                        // per townsperson at dawn: chance to walk to a shop; sales per shop per day
 dayCap:120,dayCapStep:40,                                                         // takings per shop per day (dr), grows with trade skill
 haggleChance:.4,haggleBase:.35,haggleSkill:.12,haggleMin:.05,haggleSpan:.05,         // a haggler asks 5 to 10 percent off; the keeper holds the price with chance .35 + .12 per trade level (seeded per person and day)
 nameMax:30};
// ---- pitches: eight stalls on the inner Market Ring, four shop units nearer the centre. The Bazaar (bazaar.js) puts its own stalls 18 to 30 m out and keeps three gate mouths clear (straight along the x and z axes), so these stay clear of both ----
const SITES=[];
for(let i=0;i<8;i++)SITES.push({id:'ST-'+String(i+1).padStart(2,'0'),kind:'stall',a:i/8*Math.PI*2+Math.PI/8,r:14});   // inside the Bazaar's stall band (which starts 18 m out), off the three gate-mouth axes
for(let i=0;i<4;i++)SITES.push({id:'SH-'+String(i+1).padStart(2,'0'),kind:'shop',a:i/4*Math.PI*2+Math.PI/4,r:9});
const SITE={};for(const s of SITES)SITE[s.id]=s;
const NA=['Copper','Heron','Tallow','Salt','Willow','Brindle','Kettle','Lantern','Ferry','Orchard','Millrace','Fennel','Sable','Thimble','Gull'];
const NB=['Stall','Table','Corner','Cart','Board','Barrow','Stand','Counter'];
// ---- state ----
const S={shops:{},msg:'',lastDay:-1};
const UI={open:0,P:null,site:null};
// ---- environment ----
const DRv=()=>{const v=X.DR!==undefined?X.DR:safe(()=>gv('DR'),10);return typeof v==='number'&&v>0?v:10};
const EC_=()=>X.EC!==undefined?X.EC:safe(()=>gv('EC'),null);
const playerP=()=>{const E=EC_();return E&&E.player};
const payf=(...a)=>X.pay?X.pay(...a):gv('pay')(...a);
const wseed=()=>X.seed!==undefined?X.seed:(typeof WORLD_SEED==='number'?WORLD_SEED:safe(()=>+gv('WORLD_SEED'),0)||20261126);
const today=()=>X.day!==undefined?X.day:safe(()=>{const o=gv('OORT');return o&&o.clock&&o.clock.day!=null?o.clock.day:gv('day')},0)||0;
const buyers=()=>X.agents!==undefined?X.agents:safe(()=>gv('agents').filter(a=>a&&!a.kid&&(a.coin||0)>0),[]);
const ringXZ=()=>X.ring||safe(()=>{const z=gv('BZC');return{x:z.x,z:z.z}},{x:0,z:-66});
const siteXZ=s=>{const c=ringXZ();return{x:c.x+Math.cos(s.a)*s.r,z:c.z+Math.sin(s.a)*s.r}};
const emit=(n,p)=>{try{if(X.emit)X.emit(n,p);else{const o=gv('OORT');o&&o.emit&&o.emit(n,p)}}catch(e){}};
const fmt=dr=>{const f=safe(()=>gv('fmtC'),null);return typeof f==='function'?f(Math.round(dr*DRv())):r2(dr)+' dr'};
// the game's ecSum counts EC.till, so each shop till is registered there (the daily tidy also tithes tills above 800 dr: a quarter of the excess goes to the Chest)
function link(rec){const E=EC_();if(!E||!E.till)return;rec.till.n=rec.name+' (shop till)';E.till['pshop:'+rec.id]=rec.till}
function unlink(id){const E=EC_();if(E&&E.till)delete E.till['pshop:'+id]}
const ok=text=>({ok:1,text}), fail=why=>({ok:0,why});
const bal=b=>b.v!==undefined?b.v:(b.coin||0);
// ---- pitches, licences and names ----
const ownedN=()=>Object.keys(S.shops).length;
const feeOf=k=>k==='shop'?cfg.shopFee:cfg.stallFee;
const upkeepOf=k=>k==='shop'?cfg.shopUpkeep:cfg.stallUpkeep;
const defaultName=id=>{const a=hsh(wseed(),hs(id),0,401),b=hsh(wseed(),hs(id),1,402);return NA[Math.floor(a*NA.length)]+' '+NB[Math.floor(b*NB.length)]};
const labOf=id=>{const s=SITE[id],rec=S.shops[id];if(rec)return(rec.kind==='shop'?'Your shop: ':'Your stall: ')+rec.name;return(s.kind==='shop'?'Empty shop unit ':'Empty market pitch ')+s.id};
function canClaim(id){const s=SITE[id],P=playerP();return!!(s&&!S.shops[id]&&ownedN()<cfg.maxShops&&P&&bal(P)>=Math.round(feeOf(s.kind)*DRv()))}
// ---- market prices: the shop's price is a markup on the open Market price ----
const refPrice=id=>{const p=safe(()=>CRX.price(id),0);return typeof p==='number'&&p>0?p:0};
const markOf=(rec,id)=>rec.price[id]||1;
const priceOf=(rec,id)=>r2(refPrice(id)*markOf(rec,id));
const stockN=(rec,id)=>(rec.mk[id]||[]).reduce((s,l)=>s+l.n,0);
const dayCap=()=>cfg.dayCap+cfg.dayCapStep*(CRX.skill('trade')|0);
const fresh=(id,l)=>CRX.fresh(id,l);
// ---- lots on the shelves (same shape as the pack: n, q, t in game hours) ----
function putLot(box,id,n,q,t){if(n<=0)return;(box[id]||(box[id]=[])).push({n,q:q|0,t:t==null?CRX.now():t})}
function takeLots(box,id,n){const L=box[id]||[];let need=n;const got=[];for(const l of L){if(need<=0)break;const k=Math.min(need,l.n);if(k>0){l.n-=k;need-=k;got.push({n:k,q:l.q,t:l.t})}}
 box[id]=L.filter(l=>l.n>0);if(!box[id].length)delete box[id];return got}
function spoil(rec){let lost=0;for(const id in rec.mk){if(!CRX.ITEM[id]||!CRX.ITEM[id].shelf)continue;const keep=[];for(const l of rec.mk[id]){if(fresh(id,l)<=0)lost+=l.n;else keep.push(l)}
 if(keep.length)rec.mk[id]=keep;else delete rec.mk[id]}
 rec.stats.spoiled=(rec.stats.spoiled|0)+lost;return lost}
// ---- upkeep: till first, then the purse; whatever is left is owed, and the shop stays open ----
function settle(rec){rec.owed=r2(rec.owed+upkeepOf(rec.kind));const E=EC_(),C=E&&E.chest;if(!C)return rec.owed;
 const due=()=>Math.round(rec.owed*DRv());
 const fromTill=Math.min(due(),Math.floor(bal(rec.till)));if(fromTill>0){const p=payf(rec.till,C,fromTill,'Upkeep: '+rec.name,0);rec.owed=r2(rec.owed-p/DRv())}
 const P=playerP();const fromPurse=Math.min(due(),Math.floor(P?bal(P):0));if(fromPurse>0){const p=payf(P,C,fromPurse,'Upkeep: '+rec.name,0);rec.owed=r2(rec.owed-p/DRv())}
 return rec.owed}
// ---- the player's actions ----
function claim(id){const s=SITE[id];if(!s)return fail('No such pitch.');if(S.shops[id])return fail('That pitch is already yours.');
 if(ownedN()>=cfg.maxShops)return fail('You already run as many pitches as you can keep.');
 const E=EC_(),P=playerP(),C=E&&E.chest;if(!P||!C)return fail('There is no market to trade in yet.');
 const fee=feeOf(s.kind),cost=Math.round(fee*DRv());if(bal(P)<cost)return fail('The licence costs '+fmt(fee)+'.');
 if(payf(P,C,cost,'Licence: '+s.id,0)<=0)return fail('The licence could not be paid.');
 S.shops[id]={id:s.id,site:s.id,kind:s.kind,name:defaultName(s.id),mk:{},price:{},till:{n:'Till',v:0},owed:0,stats:{sold:0,earned:0,spoiled:0,held:0,cut:0},daySold:0,dayTake:0};
 link(S.shops[id]);emit('shop.claimed',{site:s.id,kind:s.kind});safe(refreshProps,0);
 return ok('You take the '+(s.kind==='shop'?'shop unit':'market pitch')+' for '+fmt(fee)+'. It is called '+S.shops[id].name+'. Stock it from your pack.')}
function rename(id,name){const rec=S.shops[id];if(!rec)return fail('You hold no pitch there.');
 const n=String(name==null?'':name).replace(/[<>&"]/g,'').replace(/\s+/g,' ').trim().slice(0,cfg.nameMax);if(!n)return fail('A name needs at least one letter.');
 rec.name=n;link(rec);return ok('The sign now reads '+n+'.')}
function stock(id,item,n){const rec=S.shops[id];if(!rec)return fail('You hold no pitch there.');if(!CRX.ITEM[item])return fail('Unknown goods.');
 const k=Math.min(Math.max(1,Math.floor(n||1)),CRX.inv.count(item));if(k<=0)return fail('You have none of those in your pack.');
 const got=CRX.inv.take(item,k);if(!got)return fail('You have none of those in your pack.');
 for(const g of got)putLot(rec.mk,item,g.n,g.q,g.t);
 return ok('You set out '+k+' '+CRX.ITEM[item].name.toLowerCase()+'.')}
function unstock(id,item,n){const rec=S.shops[id];if(!rec)return fail('You hold no pitch there.');
 const k=Math.min(Math.max(1,Math.floor(n||1)),stockN(rec,item));if(k<=0)return fail('None of that is on your shelves.');
 let back=0;for(const g of takeLots(rec.mk,item,k)){const put=CRX.add(item,g.n,g.q,g.t);back+=put;if(put<g.n)putLot(rec.mk,item,g.n-put,g.q,g.t)}
 const nm=CRX.ITEM[item].name.toLowerCase();
 return back>0?ok(back<k?'You carry back '+back+' '+nm+'; the rest stays on the shelf, you cannot carry it.':'You carry back '+back+' '+nm+'.'):fail('You cannot carry any more.')}
function markup(id,item,delta){const rec=S.shops[id];if(!rec)return fail('You hold no pitch there.');if(!CRX.ITEM[item])return fail('Unknown goods.');
 const m=clamp(Math.round((markOf(rec,item)+delta)*100)/100,cfg.markMin,cfg.markMax);rec.price[item]=m;
 return ok(CRX.ITEM[item].name+' now sells at '+fmt(priceOf(rec,item))+', '+Math.round(m*100)+' percent of the Market price.')}
function takings(id){const rec=S.shops[id];if(!rec)return fail('You hold no pitch there.');const P=playerP();if(!P)return fail('No purse yet.');
 const amt=Math.floor(bal(rec.till));if(amt<=0)return fail('The till is empty.');
 const p=payf(rec.till,P,amt,'Takings: '+rec.name,0);if(p<=0)return fail('The till would not open.');
 return ok('You take '+fmt(p/DRv())+' from the till.')}
// ---- townsfolk at dawn: each may walk to one shop with stock; buy one unit if the price is fair and they can pay ----
function visit(rec,b,i,d){const ids=Object.keys(rec.mk).sort().filter(k=>CRX.ITEM[k]&&stockN(rec,k)>0);if(!ids.length||rec.daySold>=cfg.salesCap)return null;
 const item=ids[Math.floor(hsh(wseed(),i,hs(rec.id)+d,403)*ids.length)];
 const price=priceOf(rec,item),raw=refPrice(item)*markOf(rec,item);   // the fairness test uses the unrounded markup, the till takes the rounded price
 if(!(price>0)||raw>refPrice(item)*cfg.tolerance+1e-9)return null;
 if(rec.dayTake+price>dayCap()+1e-9)return null;
 // haggling (seeded per person and day): a haggler asks 5 to 10 percent off; the keeper's trade skill decides whether the price holds
 let pay=price,hag=0;
 if(hsh(wseed(),i,d,404)<cfg.haggleChance){const hold=clamp(cfg.haggleBase+cfg.haggleSkill*(CRX.skill('trade')|0),.2,.8);
  if(hsh(wseed(),i,d,405)<hold){rec.stats.held=(rec.stats.held|0)+1;hag=1}
  else{pay=r2(Math.max(price*(1-cfg.haggleMin-cfg.haggleSpan*hsh(wseed(),i,d,406)),refPrice(item)*cfg.markMin));hag=-1}}
 const cost=Math.round(pay*DRv());if(bal(b)<cost)return null;
 if(cost<=0||payf(b,rec.till,cost,'Bought at '+rec.name,0)<=0)return null;
 if(hag<0)rec.stats.cut=(rec.stats.cut|0)+1;
 takeLots(rec.mk,item,1);rec.dayTake=r2(rec.dayTake+pay);rec.daySold++;rec.stats.sold++;rec.stats.earned=r2((rec.stats.earned||0)+pay);
 emit('shop.sold',{site:rec.id,id:item,dr:pay,haggle:hag});return{id:item,dr:pay,haggle:hag}}
function dawn(){const d=today();if(d===S.lastDay)return;S.lastDay=d;
 for(const id of Object.keys(S.shops).sort()){const rec=S.shops[id];link(rec);rec.dayTake=0;rec.daySold=0;spoil(rec);settle(rec)}
 if(!cfg.on)return;
 buyers().forEach((b,i)=>{if(hsh(wseed(),i,d,401)>=cfg.visitChance)return;
  const cand=Object.keys(S.shops).sort().filter(k=>S.shops[k].daySold<cfg.salesCap&&Object.keys(S.shops[k].mk).length>0);
  if(!cand.length)return;
  visit(S.shops[cand[Math.floor(hsh(wseed(),i,d,402)*cand.length)]],b,i,d)});
}
// ---- save: every field optional so older and partial saves load ----
function save(){return{v:1,lastDay:S.lastDay,shops:Object.keys(S.shops).sort().map(k=>{const r=S.shops[k];return{site:r.site,name:r.name,mk:r.mk,price:r.price,till:r.till.v,owed:r.owed,stats:r.stats}})}}
function load(d){d=d||{};const arr=v=>Array.isArray(v)?v:[],obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
 const box=b=>{const o={};for(const id in obj(b))if(CRX.ITEM[id]){const L=arr(b[id]).filter(l=>l&&+l.n>0).map(l=>({n:+l.n|0,q:l.q|0,t:+l.t||0}));if(L.length)o[id]=L}return o};
 const prices=b=>{const o={};for(const id in obj(b)){const m=+b[id];if(CRX.ITEM[id]&&isFinite(m))o[id]=clamp(Math.round(m*100)/100,cfg.markMin,cfg.markMax)}return o};
 S.shops={};
 for(const e of arr(d.shops)){if(!e||!SITE[e.site]||S.shops[e.site]||ownedN()>=cfg.maxShops)continue;const s=SITE[e.site];
  S.shops[s.id]={id:s.id,site:s.id,kind:s.kind,name:String(e.name||'').slice(0,cfg.nameMax)||defaultName(s.id),mk:box(e.mk),price:prices(e.price),
   till:{n:'Till',v:Math.max(0,+e.till||0)},owed:Math.max(0,+e.owed||0),stats:Object.assign({sold:0,earned:0,spoiled:0,held:0,cut:0},obj(e.stats)),daySold:0,dayTake:0}}
 S.lastDay=d.lastDay==null?-1:d.lastDay|0;for(const k in S.shops)link(S.shops[k]);safe(refreshProps,0);
}
function reset(){for(const k in S.shops)unlink(k);S.shops={};S.msg='';S.lastDay=-1;UI.open=0;if(UI.P)UI.P.hidden=true;safe(refreshProps,0)}
// ---- the pitch panel (parchment; opened from the pitch itself; Escape closes) ----
function css(){if(typeof document==='undefined'||document.getElementById('shpcss'))return;const s=document.createElement('style');s.id='shpcss';
 s.textContent='#shp{position:fixed;inset:0;z-index:61;display:flex;align-items:center;justify-content:center;background:rgba(20,14,8,.45);font-family:Georgia,serif}#shp[hidden]{display:none}#shp .bk{background:#e8dcc0;color:#3a2a18;border:2px solid #7a5a34;border-radius:6px;padding:16px 20px;max-width:720px;width:94vw;max-height:88vh;overflow:auto;box-shadow:0 6px 30px #000a}#shp h2{margin:0 0 4px;font-size:22px}#shp h3{margin:12px 0 4px;font-size:16px}#shp .sub{opacity:.75;font-size:13px;margin-bottom:8px}#shp table{width:100%;border-collapse:collapse;font-size:14px}#shp td{padding:3px 6px;border-bottom:1px solid #b9a67c;vertical-align:middle}#shp button{font:inherit;background:#d6c49c;color:#3a2a18;border:1px solid #7a5a34;border-radius:4px;padding:4px 10px;cursor:pointer;margin:2px}#shp button:disabled{opacity:.45;cursor:default}#shp input{font:inherit;padding:3px 6px;min-width:200px}#shp .acts{margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center}#shp .msg{min-height:1.4em;margin-top:8px;font-style:italic}';document.head.appendChild(s)}
const btn=(a,t,dis)=>'<button data-a="'+a+'"'+(dis?' disabled':'')+'>'+esc(t)+'</button>';
function render(){const id=UI.site,s=SITE[id],rec=S.shops[id];let b;if(!s)return'<div class="bk">No such pitch.</div>';
 if(!rec){b='<h2 id="shpt">'+(s.kind==='shop'?'Empty shop unit':'Empty market pitch')+' '+esc(s.id)+'</h2><div class="sub">The licence is '+fmt(feeOf(s.kind))+', upkeep '+fmt(upkeepOf(s.kind))+' a day. You may run '+cfg.maxShops+' pitches at most. Stock it, set prices, and townsfolk will walk over when the price is fair.</div><div class="acts">'+btn('claim','Take this pitch',!canClaim(id))+'</div>'}
 else{const ids=Object.keys(rec.mk).sort();
  b='<h2 id="shpt">'+esc(rec.name)+'</h2><div class="sub">'+(rec.kind==='shop'?'Shop unit':'Market pitch')+' '+esc(rec.id)+' · Till '+fmt(bal(rec.till)/DRv())+' · Owed '+fmt(rec.owed)+' · Sold '+rec.stats.sold+', earned '+fmt(rec.stats.earned||0)+'</div>';
  b+='<div class="acts"><input id="shn" maxlength="'+cfg.nameMax+'" value="'+esc(rec.name)+'" aria-label="Name on the sign"/>'+btn('rename','Rename')+btn('takings','Take the takings',Math.floor(bal(rec.till))<=0)+'</div>';
  b+='<h3>On your shelves</h3><table>'+(ids.map(k=>{const it=CRX.ITEM[k],n=stockN(rec,k);if(!it)return'';const p=priceOf(rec,k);
    return'<tr><td>'+esc(it.name)+' ×'+n+'</td><td>'+fmt(p)+' <small>('+Math.round(markOf(rec,k)*100)+'% of '+fmt(refPrice(k))+')</small></td><td>'+btn('mark:'+k+':-1','−')+btn('mark:'+k+':1','+')+btn('unstock:'+k+':1','Take back 1')+btn('unstock:'+k+':1000000','Take back all')+'</td></tr>'}).join('')||'<tr><td>Nothing on the shelves yet.</td></tr>')+'</table>';
  const pack=Object.keys(CRX.S.inv).sort().filter(k=>CRX.ITEM[k]&&CRX.inv.count(k)>0);
  b+='<h3>From your pack</h3><table>'+(pack.map(k=>'<tr><td>'+esc(CRX.ITEM[k].name)+' ×'+CRX.inv.count(k)+'</td><td>'+btn('stock:'+k+':1','Set out 1')+btn('stock:'+k+':1000000','Set out all')+'</td></tr>').join('')||'<tr><td>Your pack holds nothing to sell. Gather or craft first.</td></tr>')+'</table>';
 }
 return'<div class="bk" role="document">'+b+'<div class="msg" aria-live="polite">'+esc(S.msg||'')+'</div><div class="acts">'+btn('close','Close')+'</div><div class="sub">Escape closes this panel.</div></div>'}
function draw(){if(UI.P)UI.P.innerHTML=render()}
function run(a){const p=a.split(':');let r=null;const id=UI.site;
 if(p[0]==='close')return close();
 if(p[0]==='claim')r=claim(id);
 else if(p[0]==='rename'){const el=UI.P&&UI.P.querySelector('#shn');r=rename(id,el?el.value:'')}
 else if(p[0]==='takings')r=takings(id);
 else if(p[0]==='stock')r=stock(id,p[1],+p[2]);
 else if(p[0]==='unstock')r=unstock(id,p[1],+p[2]);
 else if(p[0]==='mark')r=markup(id,p[1],(+p[2])*cfg.markStep);
 S.msg=r?(r.ok?r.text:r.why):'';draw()}
function ui(){if(typeof document==='undefined')return null;if(UI.P)return UI.P;css();const P=UI.P=document.createElement('div');P.id='shp';P.hidden=true;P.setAttribute('role','dialog');P.setAttribute('aria-modal','true');P.setAttribute('aria-labelledby','shpt');document.body.appendChild(P);
 P.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-a]');if(b&&!b.disabled)run(b.getAttribute('data-a'))});return P}
function openSite(id){if(!SITE[id]||!ui())return null;UI.site=id;UI.open=1;UI.P.hidden=false;S.msg='';draw();const b=UI.P.querySelector('button');b&&b.focus&&b.focus();return UI.P}
function close(){if(!UI.P||UI.P.hidden)return;UI.P.hidden=true;UI.open=0}
function key(e){if(!UI.open||!UI.P||UI.P.hidden)return;if(e.target&&e.target.tagName==='INPUT'){if(e.code==='Escape')close();return}
 e.stopImmediatePropagation();if(e.code==='Escape'){e.preventDefault();close()}}
// ---- wiring into the game closure: one act per pitch, the dawn hook, the save section ----
// ---- stall props: a sign post on an empty pitch, a counter with an awning on a stall, a small house on a shop unit (THREE meshes toggled by ownership) ----
const PROPS={};
function propsFor(s){const T=safe(()=>gv('THREE'),null),sc=safe(()=>gv('scene'),null);if(!T||!sc)return null;if(PROPS[s.id])return PROPS[s.id];
 const mat=c=>new T.MeshLambertMaterial({color:c}),box=(w,h,d,x,y,z,c)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);return m};
 const pos=siteXZ(s),y=safe(()=>gv('hAt')(pos.x,pos.z),0),g=new T.Group();g.position.set(pos.x,y,pos.z);const c0=ringXZ();g.rotation.y=Math.atan2(c0.x-pos.x,c0.z-pos.z);
 const col=0x8a3a2a+Math.floor(hsh(wseed(),hs(s.id),0,407)*8)*0x101810;   // seeded awning colour
 const empty=new T.Group();empty.add(box(.15,1.6,.15,0,.8,0,0x5a3a22),box(.9,.45,.08,0,1.5,0,0xcdb98a));
 const own=new T.Group();
 if(s.kind==='shop'){own.add(box(5,2.6,4,0,1.3,0,0xb59a6a),box(5.6,.3,4.6,0,2.75,0,col),box(1.1,2,.12,0,1,2.02,0x4a2e1a),box(.9,.6,.1,0,3.2,2.2,0xe8dcc0))}
 else{own.add(box(2.4,.9,.9,0,.45,0,0x7a5a34),box(.1,2.1,.1,-1.15,1.05,.4,0x5a3a22),box(.1,2.1,.1,1.15,1.05,.4,0x5a3a22),box(2.8,.12,1.6,0,2.15,.1,col),box(.7,.3,.5,-.5,1.05,0,0xd8c27a),box(.5,.35,.4,.6,1.07,0,0xb08a3a))}
 g.add(empty,own);sc.add(g);return PROPS[s.id]={g,empty,own}}
function refreshProps(){for(const s of SITES){const p=propsFor(s);if(!p)continue;const owned=!!S.shops[s.id];p.own.visible=owned;p.empty.visible=!owned}}
let placed=0;
function place(){if(placed)return;const A=gv('acts');if(!A||!A.push)return;placed=1;safe(refreshProps,0);
 for(const s of SITES)A.push({get x(){return siteXZ(s).x},get z(){return siteXZ(s).z},get y(){return safe(()=>gv('hAt')(siteXZ(s).x,siteXZ(s).z),0)},r:2.4,lab:()=>labOf(s.id),fn(){openSite(s.id);return'You step up to the pitch.'}})}
function wire(){if(typeof addEventListener==='function')addEventListener('keydown',key,true);
 try{const O=gv('OORT');if(O&&O.on)O.on('dawn','shops',dawn,{order:63});if(O&&O.save&&O.save.register)O.save.register('shops',{version:1,order:64,save,load});
  if(O&&O.sub){O.sub('world.seeded',place);O.sub('save.resumed',place)}}catch(e){}
 place()}
return Object.assign({cfg,SITES,SITE,S,UI,ENV:X,claim,rename,stock,unstock,markup,takings,priceOf,refPrice,markOf,stockN,canClaim,dawn,settle,spoil,visit,
 pay:payf,agents:buyers,save,load,reset,refreshProps,ownedN,defaultName,siteXZ,labOf,openSite,render,run,key,wire,place,dayCap,fmt});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SHOPS;
else if(typeof window!=='undefined'){window.__SHOPS=SHOPS;try{SHOPS.wire()}catch(e){}}
