// ---------- The Court card: attend the Court, tell it a reading, answer the Tidewrack question (expose / protect / tax) ----------
// Inline AFTER divine.js, divine2.js, shantytown.js and tidewrack2.js (see court.ADOPT.md). Also runs headless under node (module.exports) for court.test.js.
// Forest, 27 Nov 2026: Tidewrack default is PROTECT (stalls stay open, shield fee, the Court looks away). Expose and tax are implemented and
// reachable from the card's "Other answers" fold, or by setting COURT.cfg.tidewrack. Every number is a tuning guess (TG). No rule looks at a day number.
const COURT=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:window;
const cfg={tidewrack:'protect',   // 'protect' (Forest's pick) | 'tax' | 'expose'
 shieldFee:10,shieldDays:7,creditDays:3,   // protect: dr per renewal, days shielded, days on credit when the purse is short
 raidDays:3,trustHit:1,                     // expose: stall closure days, Tidewrack trust lost
 reclaim:true,                              // tax: take the dock fee back from the Hearth Fund here (set false once tidewrack2 calls COURT.dockFee itself)
 openAlways:true};                          // the Question is always on the card, even with no reading to tell
const MODES=['protect','tax','expose'];
const ENV={day:null,take:null,reclaim:null,log:null,emit:null,seed:null};
const S={tax:'fair',pet:[],batch:0,dawns:0,nextAt:0,pending:[],granted:0,denied:0,mode:null,shieldUntil:-1,lapsed:0,purse:0,fines:0,sessions:0,exposed:0,shielded:0,taxed:0,told:0,log:[]};
const say=t=>{try{if(ENV.log)ENV.log(t);else if(typeof log==='function')log(t)}catch(e){}};
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit(n,p)}catch(e){}};
const day=()=>ENV.day?ENV.day():(typeof OORT!=='undefined'&&OORT.clock&&OORT.clock.day!=null?OORT.clock.day:(typeof G.day==='number'?G.day:0));
const mode=()=>MODES.includes(S.mode)?S.mode:(MODES.includes(cfg.tidewrack)?cfg.tidewrack:'protect');
const TW=()=>G.__TW2||null,SH=()=>(typeof SHANTY!=='undefined'?SHANTY:G.SHANTY)||null;
const shielded=()=>mode()==='protect'&&S.shieldUntil>=day();
const note=t=>{S.log.push(t);if(S.log.length>12)S.log.shift();say(t)};
// ---- money: purse is a counter; coin it holds went to EC.sunk (the Court's quiet purse cannot be spent on payroll) ----
function takeFromPlayer(n){if(ENV.take)return ENV.take(n)|0;
 if(typeof EC!=='undefined'&&EC&&EC.player&&typeof sink==='function'){const have=Math.floor(EC.player.v/(typeof DR==='number'?DR:10));return sink(EC.player,Math.min(n,have)*(typeof DR==='number'?DR:10))/(typeof DR==='number'?DR:10)|0}return 0}
function dockFee(n){n=Math.max(0,Math.round(n)||0);if(!n)return 0;S.purse+=n;S.taxed+=n;emit('court.purse',{add:n,purse:S.purse});return n}   // tidewrack2.spend() may call this instead of crediting the Hearth Fund
function reclaimFromHearth(n){if(ENV.reclaim)return ENV.reclaim(n)|0;
 if(typeof EC!=='undefined'&&EC&&EC.hearth){const D=typeof DR==='number'?DR:10,m=Math.min(n,Math.floor(EC.hearth.v/D));EC.hearth.v-=m*D;EC.sunk+=m*D;if(EC.led)EC.led.push(`Day ${day()}: dock fee to the Court's quiet purse, ${m} dr`);return m}return 0}
function onBought(e){if(mode()!=='tax'||!cfg.reclaim||!e)return 0;const s=SH(),t=TW();if(!s||!s.ctx||s.ctx.courtMode!=='fee')return 0;
 const fee=Math.round((e.price|0)*((t&&t.q&&t.q.licence)?.2:.1));if(fee<=0)return 0;return dockFee(reclaimFromHearth(fee))}
// ---- applying the flow to the Tidewrack hooks (shantytown.js and tidewrack2.js are only called, never edited) ----
function apply(){const t=TW(),s=SH(),m=mode();
 if(t)t.court=(m==='expose')?'raid':'fee';        // tidewrack2.raidDawn() reads __TW2.court before SHANTY.ctx.courtMode (wire-shanty resets that to 'fee' each dawn)
 if(s&&m==='protect'&&shielded()&&s.raidDays>0){s.raidDays=0;if(t)t.warn=0}   // stalls stay open
 return m}
function raidNow(){const s=SH(),t=TW();if(!s||!s.raid)return{ok:0,why:'There is no Tidewrack to speak of yet.'};
 if(t&&t.q&&t.q.licence)return{ok:0,why:'Tidewrack is on the Crown roll. The clerk finds nothing to expose.'};
 if(!s.shacks||!s.shacks.some(k=>k.stage>=k.doneDawns&&!k.home))return{ok:0,why:'No stall stands on the boards yet.'};
 s.raid(cfg.raidDays);                             // tidewrack2 draws the pacing warden and CLOSED boards from SHANTY.raidDays
 let fine=0;if(t&&t.bag){for(const g in t.bag){fine+=(t.bag[g]|0)*3;delete t.bag[g]}}   // the fence's stock is confiscated; 3 dr a good, counted as a fine, no coin moves
 S.fines+=fine;S.exposed++;if(t&&typeof t.trust==='number')t.trust-=cfg.trustHit;
 return{ok:1,fine}}
// ---- the Tidewrack question ----
function setMode(m,opt){opt=opt||{};if(!MODES.includes(m))return{ok:0,why:'The Court does not know that answer.'};
 S.mode=m;let text='',paid=0;
 if(m==='protect'){const was=shielded();let got=0;if(!was)got=takeFromPlayer(cfg.shieldFee);paid=got;S.purse+=got;
  S.shieldUntil=day()+(got>=cfg.shieldFee||was?cfg.shieldDays:cfg.creditDays);S.shielded++;S.lapsed=0;
  text=was?'The shield still holds. The clerk waves you off.':got>=cfg.shieldFee?`You pay a shield fee of ${got} dr. The Court will look away from the boards for ${cfg.shieldDays} days.`:`Your purse is short, so the clerk writes it on credit: ${cfg.creditDays} days of looking away, and no hard words.`;
  note(text)}
 if(m==='tax'){text="The clerk writes a dock fee into the Court's quiet purse: the tenth on every off-book sale goes to the Court, no longer to the Hearth Fund.";note(text)}
 if(m==='expose'){const r=raidNow();if(!r.ok){text=r.why}else{text=`The wardens are sent. Stalls close for ${cfg.raidDays} days and the fence's stock is taken${r.fine?' (fine '+r.fine+' dr, to the Court)':''}.`;note(text)}}
 apply();emit('court.tidewrack',{mode:m});return{ok:1,mode:m,text,paid}}
// ---- the Court tell: DIV.tell('rulers'), only for today's Vivid reading ----
function reading(){const D=G.DIV;if(!D||!D.S||!D.S.read||!D.S.read.length)return null;const rec=D.S.read[D.S.read.length-1];return{rec,r:{done:1,pips:rec.pips,quick:0,cave:rec.cave,day:rec.day}}}
function canTell(){const D=G.DIV;if(!D||!D.canTell)return{ok:0,why:'The Seers keep no readings in this build.'};const x=reading();if(!x||x.rec.day!==day())return{ok:0,why:'Read the water today, then come to the Court.'};return D.canTell('rulers',x.r,day())}
function tell(){const c=canTell();if(!c.ok)return c;const x=reading(),o=G.DIV.tell('rulers',x.r,day());if(o&&o.ok){S.told++;emit('court.told',{cave:x.rec.cave})}return o}
// what the Court says about the omen it just heard (it acts on omens)
function omenLine(){const D=G.DIV,x=reading();if(!D||!x||x.rec.day!==day())return'The Court has heard nothing from the water today.';
 const om=D.omenById&&D.omenById(x.rec.omenId);const nm=om?(om.name||om[2]):'the river';return `The Court hears "${nm}" and turns to the boards: what shall it do about Tidewrack?`}
function view(){const m=mode(),s=SH();return{mode:m,shielded:shielded(),shieldUntil:S.shieldUntil,purse:S.purse,fines:S.fines,tellFee:(G.DIV&&G.DIV.COURT_FEE)||25,tell:canTell(),omen:omenLine(),
 stalls:s&&s.shacks?s.shacks.filter(k=>k.stage>=k.doneDawns&&!k.home).length:0,raiding:!!(s&&s.raidDays>0),shieldFee:cfg.shieldFee,
 flows:{protect:'Protect: stalls stay open, you pay a shield fee of '+cfg.shieldFee+' dr and the Court looks away for '+cfg.shieldDays+' days.',
  tax:'Tax: the dock fee goes to the Court purse. Stalls stay open.',
  expose:'Expose: a '+cfg.raidDays+'-day raid. Stalls close and the fence is fined. Tidewrack trusts you less.'}}}
function dawn(){S.dawns++;const d=day();if(mode()==='protect'&&S.shieldUntil>=0&&S.shieldUntil<d&&!S.lapsed){S.lapsed=1;note('The Court clerk says the shield has lapsed. The wardens still look away, for now.')}apply()}
function save(){return{mode:S.mode,shieldUntil:S.shieldUntil,lapsed:S.lapsed,purse:S.purse,fines:S.fines,sessions:S.sessions,exposed:S.exposed,shielded:S.shielded,taxed:S.taxed,told:S.told,log:S.log.slice(-12),tax:S.tax,pet:S.pet.slice(),batch:S.batch,dawns:S.dawns,nextAt:S.nextAt,pending:S.pending.slice(-40),granted:S.granted,denied:S.denied}}
function load(d){if(!d)return;Object.assign(S,{mode:MODES.includes(d.mode)?d.mode:null,shieldUntil:d.shieldUntil==null?-1:d.shieldUntil,lapsed:d.lapsed|0,purse:d.purse|0,fines:d.fines|0,sessions:d.sessions|0,exposed:d.exposed|0,shielded:d.shielded|0,taxed:d.taxed|0,told:d.told|0,log:Array.isArray(d.log)?d.log.slice(-12):[],tax:TAX[d.tax]?d.tax:'fair',pet:(Array.isArray(d.pet)?d.pet:[]).filter(k=>PET[k]).slice(0,3),batch:d.batch|0,dawns:d.dawns|0,nextAt:d.nextAt|0,pending:Array.isArray(d.pending)?d.pending.slice(-40):[],granted:d.granted|0,denied:d.denied|0})}
function reset(){Object.assign(S,{tax:'fair',pet:[],batch:0,dawns:0,nextAt:0,pending:[],granted:0,denied:0,mode:null,shieldUntil:-1,lapsed:0,purse:0,fines:0,sessions:0,exposed:0,shielded:0,taxed:0,told:0,log:[]})}
// ---------- the card (DOM, keyboard accessible) ----------
let P=null,back=null,other=false,msg='';
function ui(){if(typeof document==='undefined')return null;if(P)return P;
 const st=document.createElement('style');st.textContent='#court{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(480px,92vw);max-height:84vh;overflow:auto;background:rgba(26,20,16,.96);color:#eadfc8;border:1px solid #b8924a;border-radius:10px;padding:16px 18px;font:15px/1.45 Georgia,serif;z-index:62;box-shadow:0 8px 40px #0009}#court h3{margin:0 0 4px;font-size:19px;color:#e2b866}#court button{font:inherit;color:#eadfc8;background:#3a2c1c;border:1px solid #b8924a;border-radius:6px;padding:6px 10px;margin:3px 4px 3px 0;cursor:pointer}#court button:focus-visible{outline:2px solid #fff;outline-offset:2px}#court button[disabled]{opacity:.45;cursor:default}#court button[aria-pressed=true]{background:#6b4e22}#court .why,#court .sub{opacity:.75;font-size:13px}#court .msg{margin:8px 0;font-style:italic;min-height:1.4em}#court .flow{display:block;text-align:left;width:100%}';
 document.head.appendChild(st);P=document.createElement('div');P.id='court';P.setAttribute('role','dialog');P.setAttribute('aria-modal','true');P.setAttribute('aria-labelledby','court-h');P.hidden=true;document.body.appendChild(P);
 P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;act(b.dataset.a,b.dataset.m)});
 P.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();return}e.stopPropagation();
  if(e.key==='Tab'){const f=[...P.querySelectorAll('button:not([disabled])')];if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}});
 return P}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function act(a,m){if(a==='close')return close();if(a==='more'){other=!other;return draw('more')}
 if(a==='tell'){const o=tell();msg=o.ok?o.text:(o.why||'The Court is not receiving.');return draw('tell')}
 if(a==='tax'){const o=setTax(m);msg=o.text||o.why||'';return draw('t-'+m)}
 if(a==='pet'){const o=answer(m.split(':')[0],m.split(':')[1]);msg=o.text||o.why||'';return draw()}
 if(a==='set'){const o=setMode(m);msg=o.text||o.why||'';return draw('m-'+m)}}
function royalHtml(v){if(!royalSits())return'';const pt=petitions();
 return`<h3 style="font-size:16px;margin-top:10px">The Crown's tithe</h3><div class="sub">Chest income against how settled folk feel.</div>`+Object.keys(TAX).map(k=>`<button id="t-${k}" data-a="tax" data-m="${k}" aria-pressed="${S.tax===k}">${TAX[k].lab} (tithe x${TAX[k].tithe})</button>`).join('')
 +`<h3 style="font-size:16px;margin-top:10px">Petitions</h3>`+(pt.length?pt.map(q=>`<div style="margin:4px 0"><b>${esc(q.lab)}</b> <span class="why">from ${esc(q.who)}${q.cost?', costs the Chest '+q.cost+' dr':''}</span><br><button data-a="pet" data-m="${q.id}:grant">Grant</button><button data-a="pet" data-m="${q.id}:deny">Deny</button><button data-a="pet" data-m="${q.id}:later">Put it off</button></div>`).join(''):'<div class="why">The Court has no petitions today.</div>')}
function draw(focus){const p=ui();if(!p)return;const v=view(),m=v.mode,fl=v.flows;
 const b=(k,lab)=>`<button class="flow" data-a="set" data-m="${k}" id="m-${k}" aria-pressed="${m===k}">${lab}<br><span class="why">${esc(fl[k])}</span></button>`;
 p.innerHTML=`<h3 id="court-h">The Court</h3><div class="sub">A clerk, a ledger and a window that does not open.${v.purse?' Quiet purse: '+v.purse+' dr.':''}</div>
 <p>${esc(v.omen)}</p>
 <button data-a="tell" id="tell" ${v.tell.ok?'':'disabled'}>Tell the Court today's reading (${v.tellFee} dr paid to you)</button>${v.tell.ok?'':`<div class="why">${esc(v.tell.why||'')}</div>`}
 <h3 style="font-size:16px;margin-top:10px">Tidewrack</h3><div class="sub">${v.stalls} stall${v.stalls===1?'':'s'} on the boards${v.raiding?', closed by a raid':''}. ${v.shielded?'Shielded.':''}</div>
 ${b('protect','Protect Tidewrack')}
 <button data-a="more" id="more" aria-expanded="${other}">Other answers</button>${other?b('tax','Tax the dock')+b('expose','Expose Tidewrack'):''}
 ${royalHtml(v)}
 <div class="msg" role="status" aria-live="polite">${esc(msg)}</div><button data-a="close" id="cclose">Leave the Court</button>`;
 const f=focus&&p.querySelector('#'+focus);(f&&!f.disabled?f:p.querySelector('button:not([disabled])')).focus()}
function open(){const p=ui();if(!p)return null;S.sessions++;back=document.activeElement;msg='';other=mode()!=='protect'||royalSits();p.hidden=false;draw();return p}
function close(){if(P)P.hidden=true;if(back&&back.focus)try{back.focus()}catch(e){}back=null}
// ---- where the Court sits ----
// 1) COURT.POS if the core thread sets one; 2) the castle Great Hall once its site is done (CASTLE.state.sites.hall===2, the site that castle2 puts the steward in);
// 3) the Town Hall Records Room desk (HALL_04, the Steward's desk): OortHouse origin (10,-16) + local (4.0,3.72) = world (14.0,-12.28), ground floor y 0. HOME.office is read live if present.
const HALL_DESK={x:14.0,z:-12.28,y:0,r:2.2,src:'townhall'};
function pos(){if(API.POS)return API.POS;
 try{const C=G.CASTLE||(typeof CASTLE!=='undefined'?CASTLE:null);if(C&&C.state&&C.state.plan&&C.state.sites&&C.state.sites.hall===2){const h=C.siteById(C.state.plan,'hall');if(h){const y=typeof hAt==='function'?hAt(h.x,h.z):0;return{x:h.x,z:h.z,y,r:3.2,src:'castle'}}}}catch(e){}
 try{if(typeof home!=='undefined'&&home&&home.office&&isFinite(home.office.x))return{x:home.office.x,z:home.office.z,y:0,r:2.2,src:'townhall'}}catch(e){}
 return HALL_DESK}
// one plain line for the Ledger panel (qol.js qlLedger "The town" line) and the Steward's ledger text
function ledgerLine(){const f=n=>typeof fmtC==='function'?fmtC(n*(typeof DR==='number'?DR:10)):n+' dr';
 if(!S.purse&&!S.fines&&!S.shielded&&!S.exposed&&S.mode==null&&S.tax==='fair')return'';
 const m=mode(),bits=[`Court quiet purse ${f(S.purse)}`];
 bits.push(m==='protect'?(shielded()?`Tidewrack shielded to day ${S.shieldUntil}`:'Tidewrack unshielded, the wardens look away'):m==='tax'?'Tidewrack pays the dock fee to the Court':'Tidewrack exposed');
 if(S.tax!=='fair')bits.push(`tithe ${TAX[S.tax].lab.toLowerCase()}`);if(S.fines)bits.push(`fines ${S.fines} dr`);return bits.join(' · ')+'.'}
// ---------- the royal Court (Forest, 27 Nov): taxes and petitions once the castle stands and the Court sits ----------
// Gate is state, never a date: castle Great Hall done (CASTLE.state.sites.hall===2) AND the Castle Steward posted (castle2 sets a.cstaff='steward'). ENV.royal() overrides for tests.
function royalSits(){if(ENV.royal)return!!ENV.royal();
 try{const C=G.CASTLE||(typeof CASTLE!=='undefined'?CASTLE:null);if(!C||!C.state||!C.state.plan||!C.state.sites||C.state.sites.hall!==2)return false;
  const ag=typeof agents!=='undefined'?agents:G.agents;return!!(ag&&ag.some&&ag.some(a=>a&&a.cstaff==='steward'))}catch(e){return false}}
// tax levels: tithe multiplier on wages (econ.js TITHE), arrival multiplier, one-off mood nudge when the level changes
const TAX={light:{lab:'Light',tithe:.8,grow:1.06,mood:1,txt:'A lighter tithe: the Chest takes about a fifth less, folk are easier, a few more settle.'},
 fair:{lab:'Fair',tithe:1,grow:1,mood:0,txt:'The tithe stays as the Crown wrote it.'},
 heavy:{lab:'Heavy',tithe:1.25,grow:.92,mood:-1,txt:'A heavier tithe: the Chest takes a quarter more, folk grumble, fewer settle.'}};
const taxMul=()=>(TAX[S.tax]||TAX.fair).tithe,growthMul=()=>(TAX[S.tax]||TAX.fair).grow;
function moodAdd(n){if(!n)return;if(ENV.mood){ENV.mood(n);return}try{const F=G.FS||(typeof FS!=='undefined'?FS:null);if(F&&F.S&&typeof F.S.mood==='number')F.S.mood=Math.max(-10,Math.min(10,F.S.mood+n))}catch(e){}}
function setTax(l){if(!TAX[l])return{ok:0,why:'The Court knows no such rate.'};if(!royalSits())return{ok:0,why:'No royal Court sits yet. The Crown keeps the old rate.'};
 const was=S.tax;S.tax=l;if(l!==was){moodAdd(TAX[l].mood-TAX[was].mood);emit('court.tax',{level:l,tithe:TAX[l].tithe});note(`The Court sets the tithe ${TAX[l].lab.toLowerCase()}.`)}return{ok:1,text:TAX[l].txt}}
// petitions: seeded from WORLD_SEED and the batch counter (never a day), at most 3, distinct, only ones that make sense for the town as it is
function rng(name){let h=(2166136261^((ENV.seed?ENV.seed():(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126))|0))>>>0;for(let i=0;i<name.length;i++){h^=name.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
 return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const PET={licence:{lab:'A licence for Tidewrack',who:'Madam Marrow, by way of a clerk',cost:0,
  when:()=>{const t=TW();return!!(t&&SH()&&SH().shacks&&SH().shacks.length&&!(t.q&&t.q.licence))},
  grant(){const t=TW();t.q=t.q||{};t.q.licence=1;S.mode='tax';apply();return'The licence is sealed. Tidewrack pays its fee openly, and the raids end.'},deny:'The clerk strikes it from the roll. The boards stay unlicensed.'},
 road:{lab:'A road mended to the upper terraces',who:'the Masons',cost:30,when:()=>true,grant(){push('road');emit('court.road',{});return'The Court orders the road mended. The masons will take it up when they can.'},deny:'The road waits. The masons mutter.'},
 festival:{lab:'A festival day',who:'the Wardens and the stallkeepers',cost:40,when:()=>true,grant(){moodAdd(2);push('festival');emit('court.festival',{});return'The Court pays for lanterns and bread. The town will remember it.'},deny:'No festival this time.'},
 pardon:{lab:'A pardon for the boards',who:'a fisher at the Court door',cost:0,when:()=>{const t=TW(),s=SH();return!!(t&&s&&((s.raids|0)>0||(t.trust|0)<0))},
  grant(){const t=TW(),s=SH();if(t&&typeof t.trust==='number'&&t.trust<0)t.trust=0;else if(t)t.trust=(t.trust|0)+1;if(s)s.raidDays=0;moodAdd(1);return'The pardon is read out. The wardens stand down, and Tidewrack breathes.'},deny:'The pardon is refused. The fisher bows and goes.'},
 build:{lab:'First call on the builders for a house',who:'a family without a roof',cost:20,when:()=>true,grant(){push('build.priority');emit('court.buildPriority',{});return'The Court names the roofless first in the builders\' queue.'},deny:'The builders keep their order.'}};
function push(k,v){S.pending.push({k,v:v==null?1:v});if(S.pending.length>40)S.pending.shift()}
function drawBatch(){const ids=Object.keys(PET).filter(k=>PET[k].when());const r=rng('court.pet.'+S.batch);S.batch++;const out=[];
 while(out.length<3&&ids.length){out.push(ids.splice((r()*ids.length)|0,1)[0])}S.pet=out;return out}
function petitions(){if(!royalSits())return[];if(!S.pet.length&&S.dawns>=S.nextAt)drawBatch();return S.pet.map(id=>({id,lab:PET[id].lab,who:PET[id].who,cost:PET[id].cost}))}
// answer: 'grant' | 'deny' | 'later'. 'later' is always available and costs nothing; a grant the Chest cannot cover falls back to 'later'
function answer(id,how){if(!royalSits())return{ok:0,why:'No royal Court sits yet.'};const i=S.pet.indexOf(id);if(i<0)return{ok:0,why:'That petition is not before the Court.'};const P=PET[id];
 if(how==='later')return{ok:1,kept:1,text:'The clerk sets it aside. It will keep.'};
 if(how==='grant'){const c=chestPays(P.cost);if(!c)return{ok:1,kept:1,text:'The Chest cannot cover it today. The clerk sets it aside.'};
  const t=P.grant();S.granted++;done(i);emit('court.granted',{id});note(t);return{ok:1,text:t}}
 if(how==='deny'){S.denied++;done(i);moodAdd(id==='festival'||id==='pardon'?-1:0);emit('court.denied',{id});return{ok:1,text:P.deny}}
 return{ok:0,why:'The Court does not understand.'}}
function done(i){S.pet.splice(i,1);if(!S.pet.length)S.nextAt=S.dawns+1}   // a fresh batch comes the dawn after the last is answered
function chestPays(n){if(!n)return true;if(ENV.chest)return!!ENV.chest(n);
 if(typeof EC!=='undefined'&&EC&&EC.chest&&typeof sink==='function'){const D=typeof DR==='number'?DR:10;if(EC.chest.v<n*D)return false;sink(EC.chest,n*D);if(EC.led)EC.led.push(`Day ${day()}: the Court's grant, ${n} dr`);return true}return true}
const API={taxMul,growthMul,setTax,TAX,royalSits,petitions,answer,PET,ledgerLine,pos,HALL_DESK,cfg,MODES,ENV,S,mode,shielded,setMode,tell,canTell,view,dawn,apply,dockFee,onBought,raidNow,save,load,reset,open,close,POS:null};
// ---------- game wiring (browser only) ----------
try{if(typeof OORT!=='undefined'&&OORT.on&&OORT.save){
 OORT.on('dawn','court',dawn,{order:46});        // after wire-shanty resets courtMode (45), before tidewrack2.raidDawn (47)
 OORT.sub('shanty.bought',onBought);
 OORT.save.register('court',{version:1,order:50,save,load:d=>{load(d)}});
 if(typeof acts!=='undefined')acts.push({get x(){return pos().x},get z(){return pos().z},get y(){return pos().y},get r(){return pos().r},lab:()=>'The Court',fn(){open();return'A clerk looks up. The Court is in session.'}})}}catch(e){if(typeof console!=='undefined')console.error('court: wiring skipped',e)}
return API})();
if(typeof module!=='undefined'&&module.exports)module.exports=COURT;
