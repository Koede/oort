# adopt group: market (market stalls are where goods are traded: vendors and specialists staff them, households walk there to buy).
# Forest, 5 Dec 2026: "make market stalls in the main game, as well as travel to market stalls. Market stalls should be where goods are traded to households from vendors and specialists."
# Builds on bazaar.js (Market Ring, BZ.stalls, bzBuy), routines2.js (household shopping, queues) and the econ purses. Prefix MK. Globals: window.__MKT (QA).
# No rnd() calls and no Math.random: every pick is a hash of WORLD_SEED. Coin only moves through pay(), so ecCheck stays balanced. Notes: modules/market.ADOPT.md.
_MK_GLUE=r"""
// ---------- adopt group: market (vendors, market days, stock, household trips) ----------
(function(){try{
 const mkH=(...p)=>{let x=hsh(String(WORLD_SEED)+'|'+p.join('|'));x=Math.imul(x^x>>>15,0x85ebca6b);x=Math.imul(x^x>>>13,0xc2b2ae35);return((x^x>>>16)>>>0)/4294967296};
 // trade -> who is the specialist (job), whether it trades daily (a small morning market) or only on market day, what a household buys there
 const TR={'Bread and loaves':{job:'baker',daily:1,food:1},'Grain and flour':{job:'farmer',daily:1,food:1},'Carved stone':{job:'mason'},'Timberware':{job:'sawyer'},'Ironmongery':{}};
 const MK={cfg:{open:8,close:17,dailyClose:12,loafEvery:7,restock:.4,leadMin:.5},S:{vend:0,sales:0,taken:0,out:0,trips:0,days:0,takenStock:0},ver:1};
 const loafday=()=>day%MK.cfg.loafEvery===0,hourNow=()=>dayF*24;
 const tr=s=>TR[s.T]||{};
 const goods=s=>{const T=BZT.find(t=>t.t===s.T);return T?T.g:[['Wares',6]]};
 const price=(g)=>Math.round(g[1]*DR);
 // is this stall's market window open now (the vendor may still be walking over)
 const torrent=()=>{try{return!!__RT.refreshW().torrent}catch(e){return false}};
 function win(s){const h=hourNow(),c=MK.cfg;if(!work&&h>=c.close)return false;if(loafday())return h>=c.open&&h<c.close;if(tr(s).daily)return h>=c.open&&h<c.dailyClose;return false}
 const there=s=>!!(s.vend&&s.vend.mkS==='at'&&agents.includes(s.vend));
 const isOpen=s=>win(s)&&there(s);
 const spot=s=>{const cs=Math.cos(s.ry),sn=Math.sin(s.ry);return[s.x+(-.35)*sn,s.z+(-.35)*cs]}; // behind the counter (the open front is +v, see bzBuild)
 const sk=s=>s.mk||(s.mk={day:-1,stock:0,take:0,sold:0});
 const shopping=a=>{try{const st=window.__RT2&&__RT2.S.st.get(a);return!!(st&&st.state&&st.state!=='done'&&st.state!=='gone')}catch(e){return false}};
 const specialists=s=>{const j=tr(s).job;if(!j||jobN(j)<2)return[];return agents.filter(a=>a.job===j&&!a.mkR&&!a.rt&&!a.kid&&!a.hurt&&a.y>-100)};  // one of each trade always stays at the works
 const stallkeepers=()=>agents.filter(a=>a.cls==='common'&&!a.kid&&!a.old&&!a.job&&!a.mkR&&!a.rt&&a.y>-100&&!shopping(a));
 const best=(list,s)=>{let b=null,bs=2;for(const a of list){const v=mkH('v',BZ.stalls.indexOf(s),a.name);if(v<bs){bs=v;b=a}}return b};
 function staff(s){let v=best(specialists(s),s);if(!v)v=best(stallkeepers(),s);if(v){v.mkR=s;v.mkS=null;s.vend=v;MK.S.vend++}return v}
 function release(a,why){const s=a.mkR;if(!s)return;const was=a.mkS==='at';a.mkR=null;a.mkS=null;if(s.vend===a)s.vend=null;a.path=[];a.sit=0;
  if(a.job){if(a.plot){a.plot.tk=0;a.plot=null}a.st='idle';a.t=0;a.w=1;if(a.carry)a.carry.visible=false}
  const k=sk(s);if(was&&EC&&k.take>0){const T=({baker:EC.till.bakery,farmer:EC.till.bakery,mason:EC.till.yard,sawyer:EC.till.sawpit})[tr(s).job]||EC.till.yard,n=Math.round(k.take*MK.cfg.restock);const p=pay(a,T,n,'stock for the '+s.T.toLowerCase()+' stall');MK.S.takenStock+=p;k.take=0}}
 // every game quarter-hour: open windows, assign vendors, set stock, tidy labels
 let q=-1;
 function minute(){const nq=Math.floor(dayF*96);if(nq===q)return;q=nq;if(typeof BZ==='undefined'||!BZ.open||!BZ.stalls.length)return;
  const lead=MK.cfg.leadMin/24;for(const s of BZ.stalls){const k=sk(s);
   if(s.vend&&(!agents.includes(s.vend)||s.vend.mkR!==s)){s.vend=null}
   const want=win(s)||(!s.vend&&dayF*24>=MK.cfg.open-lead*24&&dayF*24<MK.cfg.open&&(loafday()||tr(s).daily));
   if(want&&!s.vend)staff(s);
   if(!want&&s.vend&&!win(s))release(s.vend,'close');
   if(win(s)&&k.day!==day){k.day=day;const j=tr(s).job,n=j?jobN(j):1;k.stock=Math.round((j?Math.min(24,6+4*n):10)*(loafday()?1.5:1));k.take=0;k.sold=0;if(s.vend)MK.S.days++}
   if(s.act)s.act.lab=isOpen(s)?'Browse the '+s.T.toLowerCase()+' stall':'The '+s.T.toLowerCase()+' stall is shut'}}
 // the vendor's own walk: go to the counter, stand behind it, face the street
 function own(a,dt){minute();const s=a.mkR;if(!s)return false;
  if(!win(s)&&!(dayF*24>=MK.cfg.open-MK.cfg.leadMin/24*24&&dayF*24<MK.cfg.open)){release(a,'close');return false}
  if(a.mkS===null){if(a.y<=-100||a.path.length||shopping(a)||(a.job&&((a.carry&&a.carry.visible)||a.hurt)))return false;const[x,z]=spot(s);a.path=route(a,x,z);a.mkS='go';return true}
  if(a.mkS==='go'){if(a.path.length)return true;a.mkS='at';return true}
  if(a.mkS==='at'){a.face=s.ry;a.sit=0;a.swing=0;return true}
  return false}
 const _w=wTick,_j=jTick;wTick=function(a,dt){if(own(a,dt))return;return _w(a,dt)};jTick=function(a,dt){if(own(a,dt))return;return _j(a,dt)};
 // household trips (routines2): which stall a shopper walks to, what they pay, what the stall loses
 function pick(a,need,hour,shops){let b=null,bs=1e9;for(const sh of shops){const s=BZ.stalls[sh.n];if(!s||!isOpen(s))continue;const k=sk(s);if(k.stock<=0)continue;const t=tr(s);if(need==='food'&&!t.food)continue;
   const cheap=Math.min(...goods(s).map(price));if((a.coin||0)<cheap)continue;
   const d=Math.hypot(s.x-a.x,s.z-a.z),sc=d+(sh.q?sh.q.length:0)*8+mkH('p',BZ.stalls.indexOf(s),a.name,day)*(need==='food'?6:30);if(sc<bs){bs=sc;b=sh}}
  if(b)MK.S.trips++;return b}
 function cost(a,st,sh,base){const s=BZ.stalls[sh.n];if(!s)return base;const g=goods(s);let i=need=>0;
  let c=g.filter(x=>price(x)<=(a.coin||0)),pickg;if(!c.length)c=[g[0]];
  pickg=st.need==='food'?c[0]:c[Math.floor(mkH('g',BZ.stalls.indexOf(s),a.name,day)*c.length)];
  st.mkg=pickg[0];sh.purse=s.vend||sh.purse;return price(pickg)}
 function sold(a,st,sh,paid){const s=BZ.stalls[sh.n];if(!s)return;const k=sk(s),u=Math.max(1,Math.round(paid/Math.max(1,cost0(s,st))));k.stock=Math.max(0,k.stock-u);k.take+=paid;k.sold+=u;MK.S.sales+=u;MK.S.taken+=paid;a.mkBought=(a.mkBought||0)+u;
  if(k.stock===0){MK.S.out++;if(!fast&&Math.hypot(PL.x-s.x,PL.z-s.z)<60)log('Day '+day+': the '+s.T.toLowerCase()+' stall has sold out.')}}
 const cost0=(s,st)=>{const g=goods(s).find(x=>x[0]===st.mkg);return g?price(g):price(goods(s)[0])};
 // the player at a stall: closed outside the window, otherwise real goods bought from the vendor
 function browse(s){if(!s||!s.T||typeof BZT==='undefined')return null;const k=sk(s);
  if(!isOpen(s)){const t=tr(s);return win(s)?'The stallholder is still on the way over. Give them a moment.':'The '+s.T.toLowerCase()+' stall is shuttered'+'. '+(t.daily?'Bread and flour trade each morning, and every stall opens on Loafday.':'It opens on Loafday, when the whole Ring trades.')}
  if(s.shop&&s.shop.k)return null;
  if(k.stock<=0)return 'Sold out. '+(s.vend&&s.vend.name?s.vend.name:'The stallholder')+' spreads empty hands. More on the next market day.';
  const g=goods(s);s.i=((s.i|0)+1)%g.length;const[nm,p0]=g[s.i],p=p0*DR,v=s.vend;
  if(!EC)return null;if(EC.player.v<p)return'"'+nm+', '+fmtC(p)+'." You have '+fmtC(EC.player.v)+'. '+(v?v.name:'The stallholder')+' smiles and waits for the next customer.';
  pay(EC.player,v||EC.till.bakery,p,nm);INV[nm]=(INV[nm]||0)+1;k.stock--;k.take+=p;k.sold++;MK.S.sales++;MK.S.taken+=p;tone(1318,.25,.06);
  return'You buy a '+nm.toLowerCase()+' from '+(v?v.name:'the stallholder')+' for '+fmtC(p)+'. '+k.stock+' left today. Press again for the next thing on the counter.'}
 // purposeful errands: each household sends one adult to the stalls at their own seeded hour (Loafday: food or goods; other days: bread when the pantry is short)
 function errand(a,slot,hour,W){if(typeof BZ==='undefined'||!BZ.open||!BZ.stalls.length||!(window.__RT2&&__RT2.hhOf))return'';if(slot.act==='sleep'||slot.act==='pray'||slot.act==='work')return'';
  const lf=loafday();if(!BZ.stalls.some(isOpen))return'';const h=__RT2.hhOf(a);if(!h||!h.m)return'';const ad=h.m.filter(m=>!m.kid);if(!ad.length)return'';
  if(ad[Math.floor(mkH('s',h.id,day)*ad.length)]!==a)return'';const t0=MK.cfg.open+Math.floor(mkH('t',a.name,day)*(lf?7:3));if(!(hour>=t0&&hour<t0+1))return'';
  const short=h.pan<h.m.length*2;if(!lf&&!short)return'';return short?'food':'treat'}
 // market day: households shop more on Loafday
 OORT.on('dawn','market',()=>{try{if(!(window.__RT2&&__RT2.cfg&&__RT2.cfg.tripP))return;const t=__RT2.cfg.tripP;if(!MK.base)MK.base={f:t.food,t:t.treat};
   t.food=loafday()?.97:MK.base.f;t.treat=loafday()?.85:MK.base.t;
   if(BZ.open&&BZ.stalls.length&&loafday()&&!fast)log('Day '+day+': Loafday. The stallholders of the Market Ring lay out their wares, and the households come to trade.')}catch(e){console.warn('[MK] dawn',e)}},{order:57});
 // QA hook: open the Ring with stalls for every trade now (the town is too small early on); used by qa and the visual review
 MK.qaOpen=function(n,extra){for(let i=0;i<(extra|0);i++)addAgent(person('common'),-20+(i%10)*4,-50-(i/10|0)*2,{sp:2.2});{const ws=agents.filter(a=>a.cls==='worker'&&!a.job);for(const[j,k]of[['baker',2],['baker',3],['mason',4],['sawyer',5]]){const w=ws[k];if(w){w.job=j;w.st='idle';w.title=j}}}BZ.open=BZ.open||day;BZ.floor=BZ.floor||day;if(!BZ.gates){bzPaint();bzGates()}let tries=0;const kinds=BZT.map(t=>t.t);while(BZ.stalls.length<(n||5)&&tries++<40){const T=kinds[BZ.stalls.length%kinds.length],s=bzSite(T);if(!s)break;bzBuild(s);BZ.stalls.push(s)}return BZ.stalls.length};
 window.__MKT=MK;MK.errand=errand;MK.pick=pick;MK.price=cost;MK.sold=sold;MK.browse=browse;MK.isOpen=isOpen;MK.win=win;MK.stat=()=>Object.assign({},MK.S,{stalls:typeof BZ!=='undefined'?BZ.stalls.map(s=>({T:s.T,open:isOpen(s),vend:s.vend&&s.vend.name,stock:s.mk&&s.mk.stock})):[]});
}catch(e){console.warn('market adopt',e)}})();
"""
_MK_ANCH="OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});"
rep(_MK_ANCH,"\n"+_MK_GLUE+_MK_ANCH)
# bazaar: the player's browse and buy goes through the vendor first; roadside stalls on busy paths beyond the Ring; a few more pitches
rep("function bzBuy(s){","function bzBuy(s){const _mk=window.__MKT&&__MKT.browse?__MKT.browse(s):null;if(_mk!=null)return _mk;")
rep("for(const r of[18,21,24,27,30]){","for(const r of[18,21,24,27,30,34,38]){")
rep("const mouth=BZ_MOUTH.some(([mx,mz])=>Math.hypot(mx-x,mz-z)<10)?1:0,s=","if(r>30&&ft<40)continue;const mouth=BZ_MOUTH.some(([mx,mz])=>Math.hypot(mx-x,mz-z)<10)?1:0,s=")
rep("4*mouth-10*(tread[c]>=40?1:0)+","4*mouth-10*(tread[c]>=40?1:0)+(r<=30?10:0)+")
rep("BZ_MAX=24,","BZ_MAX=30,")
# routines2: shoppers choose an open, staffed stall by need, pay the vendor, and the stall's stock goes down
rep("const shop=pickShop(a,hour);if(!shop)return null;","const shop=window.__MKT&&__MKT.pick?__MKT.pick(a,need,hour,S2.shops):pickShop(a,hour);if(!shop)return null;")
rep("const s=st.shop,p=price(st.need);let n=1;","const s=st.shop,p=window.__MKT&&__MKT.price?__MKT.price(a,st,s,price(st.need)):price(st.need);let n=1;")
rep("if(paid>0){S2.stat.buys++;","if(paid>0){window.__MKT&&__MKT.sold&&__MKT.sold(a,st,s,paid);S2.stat.buys++;")
rep("const free=FREE[slot.act]||slot.act==='meal'&&slot.loc!=='H';if(!free)return null;","const mkE=window.__MKT&&__MKT.errand?__MKT.errand(a,slot,hour,W):'';const free=mkE||FREE[slot.act]||slot.act==='meal'&&slot.loc!=='H';if(!free)return null;")
rep("if(!need||(a.coin||0)<price(need))return null;","if(mkE&&!need)need=mkE;if(!need||(a.coin||0)<price(need))return null;")
rep("hour>=cfg2.shopOpen[1]||W.torrent||W.festival)return null;","hour>=cfg2.shopOpen[1]||(W.torrent||W.festival)&&!window.__MKT)return null;")
