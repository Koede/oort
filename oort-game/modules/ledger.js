// ---------- ledger.js: the Steward's Ledger, an overview book you can open anywhere (Forest, 27 Nov 2026: "Both") ----------
// Local actions at buildings and desks stay. This is the book on top: press L (or call LEDGER.open()) from anywhere outdoors and read the whole city
// on parchment: people, houses and beds, builders and beams, stocks (grain, granary, gardeners' goods), prices with trends, the omen, the next festivals,
// the cove overflow and the Court. Bulk choices live here too: growth steering (the G stake), the paving demolish tally, and Court answers.
// Parchment look, keyboard and mouse first (Forest, 27 Nov). It READS the sim and calls the existing modules' own APIs; it owns no rules and no coin.
// Inline AFTER qol.js, settings.js, steer.js, court.js, grain.js, gardeners.js (everything is guarded, so missing modules just hide their rows).
// Under node: module.exports = {snap, make, ...} for ledger.test.js.
const LEDGER=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:window;
const TABS=[['town','Town'],['stores','Stores & prices'],['sky','Omens & feasts'],['cove','Cove & Court'],['steer','Steering']];
const S={tab:'town',hist:[],histDay:-1,open:0,msg:''};
const HIST_N=14;
// ---- reading the game: one adapter so tests can fake it ----
const safe=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const num=(v,d)=>typeof v==='number'&&isFinite(v)?v:(d||0);
const ENV={};   // tests set ENV.day etc; in the game fromGame() fills these lazily by name
function gv(name){return ENV[name]!==undefined?ENV[name]:(()=>{try{return eval(name)}catch(e){return undefined}})()}
const fmt=d=>{const f=safe(()=>gv('fmtC'),null);return typeof f==='function'?f(d):Math.round(d*10)/10+' dr'};
const today=()=>num(safe(()=>ENV.day!==undefined?ENV.day:(gv('OORT')&&gv('OORT').clock&&gv('OORT').clock.day!=null?gv('OORT').clock.day:gv('day')),0));
// ---- the snapshot: plain data, no DOM ----
function snap(){
 const agents=safe(()=>gv('agents'),[])||[],lots=safe(()=>gv('lots'),[])||[],ST=safe(()=>gv('ST'),{})||{},EC=safe(()=>gv('EC'),null);
 const pop=agents.length,kids=agents.filter(a=>a.kid).length;
 const done=lots.filter(l=>l.done),going=lots.filter(l=>!l.done);
 const kindOf=l=>l.kind||l.k||l.type||'house';
 const homes=done.filter(l=>/hall|house|home|cottage|dome|tower/.test(String(kindOf(l))));
 const bedsOf=l=>num(l.beds,/hall/.test(String(kindOf(l)))?6:/dome|tower/.test(String(kindOf(l)))?4:3);
 const beds=homes.reduce((s,l)=>s+bedsOf(l),0);
 const shacks=safe(()=>(gv('SHANTY')||{}).shacks,[])||[];
 const shackDone=shacks.filter(k=>k.stage>=k.doneDawns);
 const cove=agents.filter(a=>a.shanty).length;
 const builders=agents.filter(a=>a.cls==='worker'&&!a.job).length;
 const jobs={};for(const a of agents)if(a.job)jobs[a.job]=(jobs[a.job]||0)+1;
 const classes={};for(const a of agents){const c=a.cls||'common';classes[c]=(classes[c]||0)+1}
 const waiting=going.filter(l=>l.wait).length;
 const GN=safe(()=>gv('__GN'),null),gnCap=safe(()=>GN&&GN.GNC?GN.GNC.barn+(GN.GN.all||[]).filter(b=>b.kind==='granary'&&b.on).length*GN.GNC.granary:0,0);
 const gard=safe(()=>Object.assign({},gv('GARD').stock),null);
 const P=EC&&EC.P?Object.assign({},EC.P):null;
 const DR=num(safe(()=>gv('DR'),10),10);
 const money=EC?{chest:num(EC.chest&&EC.chest.v)/DR,hearth:num(EC.hearth&&EC.hearth.v)/DR,tower:num(EC.tower&&EC.tower.v)/DR,granary:num(EC.granary&&EC.granary.v)/DR,player:num(EC.player&&EC.player.v)/DR,wages:Math.round(num(EC.wi,1)*100),last:EC.last||null}:null;
 const hungry=ST.bread!=null?ST.bread<Math.max(1,pop)*1.2:false;
 const fest=safe(()=>{const o=gv('OORT');return o&&o.festival&&o.festival.next?o.festival.next(3):[]},[])||[];
 const festNow=safe(()=>{const f=gv('OORT').festival;return f&&f.on&&f.cur?(f.cur.name||f.cur.id||'a feast'):''},'');
 const DIV=safe(()=>gv('DIV'),null);
 const omen=safe(()=>{if(!DIV||!DIV.S||!DIV.S.cave||!DIV.S.cave[0])return null;const o=DIV.omenById(DIV.S.cave[0].id);return o?{id:o[0],name:o[2],line:o[3],advice:o[4]}:null},null);
 const steward=safe(()=>DIV&&DIV.stewardLine?DIV.stewardLine(today()):'','');
 const COURT=safe(()=>gv('COURT'),null);
 const court=COURT?{royal:safe(()=>COURT.royalSits(),false),mode:safe(()=>COURT.mode(),'protect'),shielded:safe(()=>COURT.shielded(),false),purse:num(safe(()=>COURT.S.purse,0)),fines:num(safe(()=>COURT.S.fines,0)),tax:safe(()=>COURT.S.tax,'fair'),
   pets:safe(()=>COURT.petitions(),[]),line:safe(()=>COURT.ledgerLine(),'')}:null;
 const SK=safe(()=>gv('SK'),null);
 const stake=SK&&SK.s?{x:Math.round(SK.s.x),z:Math.round(SK.s.z),used:SK.s.used|0}:null;
 const DEMO=safe(()=>G.__DEMO,null);
 const demo=DEMO&&DEMO.count!=null?{count:DEMO.count,cells:DEMO.cells,hold:DEMO.hold?DEMO.hold.size:0}:null;
 return{day:today(),pop,kids,adults:pop-kids,classes,jobs,homes:homes.length,beds,roofless:Math.max(0,pop-beds-cove),done:done.length,going:going.length,waiting,
  builders,beams:num(ST.beam),stone:num(ST.ashlar),rough:num(ST.rough),logs:num(ST.log),bread:num(ST.bread),wheat:num(ST.wheat),flour:num(ST.flour),hungry,
  granary:{cap:gnCap,filled:num(ST.wheat)},gardens:gard,prices:P,money,hist:S.hist.slice(),omen,steward,fest,festNow,
  cove:{shacks:shacks.length,built:shackDone.length,people:cove,free:safe(()=>gv('__OV').free(),null)},court,stake,demo}}
// price history: one sample per game day (call from the dawn hook or the draw)
function sample(sn){const d=sn.day;if(d===S.histDay||!sn.prices)return;S.histDay=d;S.hist.push({d,p:Object.assign({},sn.prices)});while(S.hist.length>HIST_N)S.hist.shift()}
function trendOf(k){const h=S.hist;if(h.length<2)return 0;const a=num(h[0].p[k]),b=num(h[h.length-1].p[k]);if(!a)return 0;const r=(b-a)/a;return r>.04?1:r<-.04?-1:0}
const ARROW={'-1':'▼ falling','0':'▬ steady','1':'▲ rising'};
// ---- text rows (the panel renders these; tests read them) ----
function rows(tab,sn){sn=sn||snap();const R=[];const add=(a,b,c)=>R.push([a,b,c||'']);
 if(tab==='town'){
  add('People',`${sn.pop}`,`${sn.adults} grown, ${sn.kids} children`);
  add('Houses',`${sn.homes} standing`,`${sn.going} building${sn.waiting?', '+sn.waiting+' waiting on materials':''}`);
  add('Beds',`${sn.beds}`,sn.roofless>0?`${sn.roofless} without a roof of their own`:'everyone has a bed');
  add('Builders',`${sn.builders}`,`beams in store ${Math.round(sn.beams)}, ashlar ${Math.round(sn.stone)}`);
  const j=Object.keys(sn.jobs).sort().map(k=>`${sn.jobs[k]} ${k}`).join(', ');if(j)add('Trades',j);
  const c=Object.keys(sn.classes).sort().map(k=>`${sn.classes[k]} ${k}`).join(', ');if(c)add('Standing',c);
  // standing, named things and friendships (reputation.js, naming.js, stories.js bonds); each hides itself when its module is not in the build
  safe(()=>{const R=gv('__REP');if(R)for(const r of R.rows())add(r[0]==='Standing'?'Town standing':r[0],r[1],r[2])},0);
  safe(()=>{const N=gv('__NAMING');if(N&&(N.count().person+N.count().street+N.count().building))for(const r of N.rows().slice(0,14))add(r[0],r[1],r[2])},0);
  safe(()=>{const T=gv('__STORY');if(T&&T.bond){const f=[];for(const[k,v]of T.bond.map.m){const i=T.bond.info(k);if(i.level>=1){const st=T.S.done.get(k);f.push((st&&st.name||k)+' ('+i.name+')')}}if(f.length)add('Bonds',f.length+' townsfolk',f.slice(0,6).join(', '))}},0);
  if(sn.money){add('Crown Chest',fmt(sn.money.chest*10),`Hearth ${fmt(sn.money.hearth*10)} · Tower ${fmt(sn.money.tower*10)} · wages ${sn.money.wages}%`);add('Your purse',fmt(sn.money.player*10))}
 }
 if(tab==='stores'){
  add('Bread',`${Math.round(sn.bread)} loaves`,sn.hungry?'short: people go hungry':'');
  add('Wheat and flour',`${Math.round(sn.wheat)} sacks / ${Math.round(sn.flour)}`,sn.granary.cap?`store holds ${sn.granary.cap}, ${Math.round(100*Math.min(1,sn.wheat/Math.max(1,sn.granary.cap)))}% full`:'');
  add('Stone and timber',`ashlar ${Math.round(sn.stone)} · rough ${Math.round(sn.rough)}`,`logs ${Math.round(sn.logs)} · beams ${Math.round(sn.beams)}`);
  if(sn.gardens){const g=sn.gardens;add("Gardeners' goods",Object.keys(g).map(k=>`${Math.floor(g[k])} ${k}`).join(', '))}
  if(sn.prices)for(const k of Object.keys(sn.prices)){const v=sn.prices[k];add('Price: '+k,fmt(v*(num(safe(()=>gv('DR'),10),10))),ARROW[trendOf(k)])}
 }
 if(tab==='sky'){
  add('Omen today',sn.omen?sn.omen.name:'none read',sn.omen?sn.omen.advice:'The seers have not spoken.');
  if(sn.steward)add('The Steward says',sn.steward);
  if(sn.festNow)add('Under way',sn.festNow);
  for(const f of sn.fest)add('Feast',f.name,`${f.month||''} · in ${Math.max(0,f.day-sn.day)} days${f.ready===false?' (not yet ready)':''}`);
  if(!sn.fest.length&&!sn.festNow)add('Feasts','none foretold');
 }
 if(tab==='cove'){
  const c=sn.cove;add('Tidewrack',`${c.built} stalls and shacks`,`${c.people} people sleep in the cove${c.free!=null?`, ${c.free} spare beds`:''}`);
  const ct=sn.court;if(!ct)add('Court','not in this build');else{add('The Court',ct.royal?'the royal Court sits':'only the clerk, so far',ct.line||'');add('Cove answer',ct.mode+(ct.shielded?' (shield on)':''),`purse ${ct.purse} dr · fines ${ct.fines} dr`);
   if(ct.royal){add('Tithe',ct.tax);for(const p of ct.pets)add('Petition',p.lab,p.who+' · costs '+p.cost+' dr')}}
 }
 if(tab==='steer'){
  add('Growth stake',sn.stake?`planted at ${sn.stake.x}, ${sn.stake.z}`:'none planted',sn.stake?`${sn.stake.used} of 2 sites used`:'The town leans toward a stake; it still needs stone, coin and a worn path.');
  add('Demolished paving',sn.demo?`${sn.demo.count} segments, ${sn.demo.cells} cells`:'none yet',sn.demo?`${sn.demo.hold} cells held against re-paving`:'Press X twice on a paved path to break it up.');
 }
 return R}
// ---- actions (each calls the owning module; nothing here moves coin) ----
const act={
 plant(dx,dz){const f=safe(()=>gv('skPlace'),null),PL=safe(()=>gv('PL'),null);if(typeof f!=='function'||!PL)return{ok:0,why:'The stake is not in this build.'};
  const x=PL.x+(dx||0),z=PL.z+(dz||0);f(x,z);return{ok:1,text:'Stake planted. The town will lean that way.'}},
 plantDir(dir){const c=safe(()=>gv('PL'),null),f=safe(()=>gv('skPlace'),null);if(typeof f!=='function'||!c)return{ok:0,why:'The stake is not in this build.'};
  const D={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]}[dir];if(!D)return{ok:0,why:'No such bearing.'};const o=safe(()=>gv('lots'),[])||[];let cx=0,cz=0;const d=o.filter(l=>l.done);for(const l of d){cx+=l.x;cz+=l.z}if(d.length){cx/=d.length;cz/=d.length}else{cx=c.x;cz=c.z}
  f(cx+D[0]*40,cz+D[1]*40);return{ok:1,text:'Stake planted '+({N:'north',E:'east',S:'south',W:'west'})[dir]+' of the town.'}},
 pull(){const f=safe(()=>gv('skPull'),null);if(typeof f!=='function')return{ok:0,why:'No stake to pull.'};f();return{ok:1,text:'Stake pulled up.'}},
 tithe(l){const C=safe(()=>gv('COURT'),null);if(!C)return{ok:0,why:'No Court.'};return C.setTax(l)},
 cove(m){const C=safe(()=>gv('COURT'),null);if(!C)return{ok:0,why:'No Court.'};return C.setMode(m)},
 petition(id,how){const C=safe(()=>gv('COURT'),null);if(!C)return{ok:0,why:'No Court.'};return C.answer(id,how)}};
// ---- the panel ----
let P=null,back=null;
function css(){if(typeof document==='undefined'||document.getElementById('lgcss'))return;const s=document.createElement('style');s.id='lgcss';
 s.textContent='#lg{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(30,20,10,.45);font-family:Georgia,serif}#lg[hidden]{display:none}'+
 '#lg .bk{width:min(820px,94vw);max-height:88vh;overflow:auto;background:#efe0bd;background-image:linear-gradient(#f4e8c9,#e8d5a8);color:#3a2a17;border:2px solid #6b4a26;border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,.5);padding:18px 24px}'+
 '#lg h2{margin:0 0 4px;font-weight:600;letter-spacing:.04em}#lg .sub{opacity:.7;font-size:13px;margin-bottom:10px}'+
 '#lg nav{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px;border-bottom:1px solid #b79763;padding-bottom:8px}'+
 '#lg button{font:inherit;background:#d9c28f;color:#3a2a17;border:1px solid #8a6a3a;border-radius:3px;padding:4px 10px;cursor:pointer}#lg button[aria-pressed=true],#lg button:focus-visible{background:#6b4a26;color:#f4e8c9;outline:2px solid #3346A8}#lg button:disabled{opacity:.5;cursor:default}'+
 '#lg table{width:100%;border-collapse:collapse}#lg td{padding:5px 8px 5px 0;vertical-align:top;border-bottom:1px dotted #b79763}#lg td:first-child{width:28%;font-variant:small-caps}#lg td:nth-child(2){font-weight:600;width:32%}#lg td:nth-child(3){opacity:.8;font-size:14px}'+
 '#lg .acts{margin-top:12px;display:flex;gap:6px;flex-wrap:wrap}#lg .msg{min-height:1.4em;margin-top:8px;font-style:italic}#lg .ft{margin-top:10px;font-size:12px;opacity:.6}';
 document.head.appendChild(s)}
function ui(){if(typeof document==='undefined')return null;if(P)return P;css();P=document.createElement('div');P.id='lg';P.hidden=true;P.setAttribute('role','dialog');P.setAttribute('aria-modal','true');P.setAttribute('aria-labelledby','lgt');document.body.appendChild(P);
 P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(e.target===P)close();return}run(b)});return P}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function btn(a,label,on,dis){return `<button data-a="${esc(a)}"${on?' aria-pressed="true"':''}${dis?' disabled':''}>${esc(label)}</button>`}
function actions(sn){const A=[];
 if(S.tab==='steer'){A.push(btn('plant:here','Plant stake here'),btn('dir:N','North'),btn('dir:E','East'),btn('dir:S','South'),btn('dir:W','West'),btn('pull','Pull up the stake',0,!sn.stake))}
 if(S.tab==='cove'&&sn.court){const m=sn.court.mode;A.push(btn('cove:protect','Protect',m==='protect'),btn('cove:tax','Tax',m==='tax'),btn('cove:expose','Expose',m==='expose'));
  if(sn.court.royal){for(const l of['light','fair','heavy'])A.push(btn('tithe:'+l,'Tithe: '+l,sn.court.tax===l));
   for(const p of sn.court.pets)A.push(btn('pet:'+p.id+':grant','Grant: '+p.lab),btn('pet:'+p.id+':deny','Deny'),btn('pet:'+p.id+':later','Put it off'))}}
 return A.join('')}
function draw(){if(!P)return;const sn=snap();sample(sn);
 const nav=TABS.map((t,i)=>btn('tab:'+t[0],(i+1)+' '+t[1],S.tab===t[0])).join('');
 const body=rows(S.tab,sn).map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('');
 P.innerHTML=`<div class="bk" role="document"><h2 id="lgt">The Steward's Ledger</h2><div class="sub">Day ${sn.day}. What the Steward keeps in the book.</div><nav aria-label="Pages">${nav}</nav><table><tbody>${body}</tbody></table><div class="acts">${actions(sn)}</div><div class="msg" aria-live="polite">${esc(S.msg)}</div><div class="ft">Keys: 1 to 5 or Left/Right turn pages · Esc or L closes · G plants the stake outdoors</div><div class="acts">${btn('close','Close the book')}</div></div>`;
 const f=P.querySelector('button[aria-pressed=true]')||P.querySelector('button');if(f&&document.activeElement&&!P.contains(document.activeElement))f.focus()}
function run(b){const a=b.getAttribute('data-a')||'',p=a.split(':');let r=null;
 if(p[0]==='tab'){S.tab=p[1];S.msg=''}
 else if(p[0]==='close')return close();
 else if(p[0]==='plant')r=act.plant(0,0);else if(p[0]==='dir')r=act.plantDir(p[1]);else if(p[0]==='pull')r=act.pull();
 else if(p[0]==='tithe')r=act.tithe(p[1]);else if(p[0]==='cove')r=act.cove(p[1]);else if(p[0]==='pet')r=act.petition(p[1],p[2]);
 if(r)S.msg=r.ok?(r.text||''):(r.why||'');draw()}
function open(tab){if(!ui())return null;if(tab&&TABS.some(t=>t[0]===tab))S.tab=tab;S.open=1;back=document.activeElement;S.msg='';P.hidden=false;draw();return P}
function close(){if(!P||P.hidden)return;P.hidden=true;S.open=0;try{back&&back.focus&&back.focus()}catch(e){}}
function key(e){if(typeof started!=='undefined'&&!started)return;const c=e.code;
 if(S.open&&P&&!P.hidden){if(c==='Escape'||c==='KeyL'){e.preventDefault();e.stopImmediatePropagation();close();return}
  const i=TABS.findIndex(t=>t[0]===S.tab);let n=-1;if(/^Digit[1-5]$/.test(c))n=+c[5]-1;else if(c==='ArrowRight')n=(i+1)%TABS.length;else if(c==='ArrowLeft')n=(i+TABS.length-1)%TABS.length;
  if(n>=0){e.preventDefault();e.stopImmediatePropagation();S.tab=TABS[n][0];S.msg='';draw();return}
  if(c==='Tab'){const bs=[...P.querySelectorAll('button:not([disabled])')];if(bs.length){const k=bs.indexOf(document.activeElement);if(e.shiftKey&&k<=0){e.preventDefault();bs[bs.length-1].focus()}else if(!e.shiftKey&&k===bs.length-1){e.preventDefault();bs[0].focus()}}}
  e.stopImmediatePropagation();return}
 if(c==='KeyL'&&e.type==='keydown'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){const t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA')return;e.preventDefault();e.stopImmediatePropagation();open()}}
function dawn(){const sn=snap();sample(sn)}
function save(){return{v:1,hist:S.hist.slice(),histDay:S.histDay}}
function load(d){S.hist=(d&&Array.isArray(d.hist)?d.hist:[]).slice(-HIST_N);S.histDay=d&&d.histDay!=null?d.histDay:-1}
function wire(){if(typeof addEventListener==='function')addEventListener('keydown',key,true);
 try{const O=G.OORT||(0,eval)('OORT');if(O&&O.on)O.on('dawn','ledger',dawn,{order:90});if(O&&O.save&&O.save.register)O.save.register('ledger',{version:1,order:97,save,load})}catch(e){}}
return{S,TABS,ENV,snap,rows,sample,trendOf,act,open,close,draw,key,save,load,wire,dawn,ui}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LEDGER;
else if(typeof window!=='undefined'){window.__LEDGER=LEDGER;try{LEDGER.wire()}catch(e){}}
