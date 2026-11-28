// ---------- Divination part 2: Tower desk, seer ranks, prices and events, Ripple Tome, Named Omens (Design "Seers, Omens and River Flow" v1.0, build ranks 7 to 10) ----------
// Inline right AFTER divine.js (it extends the DIV object in place, see divine2.ADOPT.md). Nothing in src/ or build.py is edited. Also runs headless under node
// (module.exports) for modules/test-divine2.js. Every number is a tuning guess (TG). No rule here looks at a day number: streaks, weeks and
// scripted omens all run off what happened (steps, readings) or off an event a script raises, so the layout and calendar can move freely.
const DIV2=(function(D){
'use strict';
const S=D.S,H=D.H,STEPS=D.STEPS,ENV=D.ENV;
const seed=()=>(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126)|0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else if(typeof OORT!=='undefined'&&OORT&&OORT.emit)OORT.emit(n,p)}catch(e){}};
const say=t=>{try{if(ENV.log)ENV.log(t);else if(typeof log==='function')log(t)}catch(e){}};
// ---------- tuning table (Design 12) ----------
const DESK_BASE=6,DESK_N=3,CMULT={faint:.5,clear:1,vivid:2},FLOW=[.6,1,1.4,1.6],GK_BONUS=.10,CHEST_SHARE=.15;
const CL=['faint','clear','vivid'],clRank=c=>CL.indexOf(c);
const TOME_ACC={3:.7,4:.8,5:.9};
const FAV_KNOWN=3,FAV_TRUSTED=15,ROLL_VIVID=20,QUICK_AFTER=10;
const RANKS=['Hearer','Reader','Gauge-keeper','Roll-seer'],FAVNAME=['Stranger','Known','Trusted'];
const WINDFALL=1.25,SLOW_TITHE=.9,FEE_STEP=.02,FEE_CAP=.10,WEEK=7;
// ---------- the 16 Content Bible omens, kept as Named Omens (Design 3.3). The last field is the nearest pattern omen: effects, mood and weather are copied from it ----------
const NAMED=[
 ['NM-ST-1',0,'The Held Breath','The water keeps its own counsel.','Wait. What is hidden is not ready to be found.','OM-ST-08'],
 ['NM-ST-2',0,'Mirror Pool','You see your own face, and no one else\'s.','Look inward before you act.','OM-ST-16'],
 ['NM-ST-3',0,'The Sleeping Bell','Even the tongue of bronze forgets to speak.','A quiet day. Do not force a hard choice.','OM-ST-03'],
 ['NM-ST-4',0,'Cold Stone, Clear Water','Nothing moves, and nothing is lost.','Safe, but stalled. Use the time to mend things.','OM-ST-09'],
 ['NM-SD-1',1,'The Even Hand','The river carries what it was given.','Work pays what it promised.','OM-SD-01'],
 ['NM-SD-2',1,'Bread and Lamp','A table set, a wick trimmed.','Small comforts, kept. Good for trade.','OM-SD-11'],
 ['NM-SD-3',1,'The Patient Wheel','Round it goes, and round again.','Routine is a kind of luck.','OM-SD-08'],
 ['NM-SD-4',1,'Well-Laid Course','Each brick leans on the last.','Build slowly and the wall will hold.','OM-SD-03'],
 ['NM-SW-1',2,'The Turning Current','The water has heard something you have not.','A change is nearly here. Be ready to move.','OM-SW-02'],
 ['NM-SW-2',2,'Open Gate','Fast water finds the door in the stone.','An opportunity, with a price.','OM-SW-04'],
 ['NM-SW-3',2,'Silver Fish Upstream','Those who swim against it are fed.','Courage will be rewarded, a little recklessly.','OM-SW-08'],
 ['NM-SW-4',2,'Loosened Rope','The boat wants to go. Ask who holds the line.','Check your ties before you leap.','OM-SW-03'],
 ['NM-TR-1',3,'The Roar Below','The mountain is speaking in its own voice.','A great event. Nothing stays the same.','OM-TR-01'],
 ['NM-TR-2',3,'Crown of Foam','The river crowned itself, and no one voted.','Power shifts. Watch the court.','OM-TR-03'],
 ['NM-TR-3',3,'Breaking Banks','What was shore is now sea.','Old boundaries fail. New roads open.','OM-TR-06'],
 ['NM-TR-4',3,'The Last Bell','It rings once for the ending, once for the start.','A turning of the age. Choose carefully, but choose.','OM-TR-08']];
// scripted moments that may call for a Named Omen. once:1 means once per save. A script raises them with DIV.named.arm(key); no day number is consulted.
const NAMED_KEYS={'tutorial.firstReading':{once:1},'festival.F13':{once:0},'seer.ritual':{once:0}};
// ---------- state (saved in the same save section as divine.js) ----------
const ST={ver:1,desk:{day:-1,requests:[],rankAt:-1},chest:0,earned:0,sold:0,fav:0,tells:0,rank:0,rankSeen:0,roll:0,shared:-1,bell:-1,favW:0,favK:0,
 feeBase:0,wk:{start:-1,caves:{}},hist:{day:-9,still:0,fast:0,tor:0},vividRun:0,windfallDay:-9,evLog:[],torr:null,
 tome:null,tomeRead:null,tomeStat:{n:0,exact:0},named:null,namedLast:'',namedDone:{},lastDay:-9};
const fresh=()=>JSON.parse(JSON.stringify({ver:1,desk:{day:-1,requests:[],rankAt:-1},chest:0,earned:0,sold:0,fav:0,tells:0,rank:0,rankSeen:0,roll:0,shared:-1,bell:-1,favW:0,favK:0,
 feeBase:0,wk:{start:-1,caves:{}},hist:{day:-9,still:0,fast:0,tor:0},vividRun:0,windfallDay:-9,evLog:[],torr:null,tome:null,tomeRead:null,tomeStat:{n:0,exact:0},named:null,namedLast:'',namedDone:{},lastDay:-9}));
const today=ci=>D.caveSt(ci||0).day;
// ---------- seer rank (Design 4.5): soft gates through Seers favour, no new currency ----------
function favour(){return ST.fav+S.full+2*ST.tells+(ENV.favour?ENV.favour()|0:0)}
const favLevel=()=>{const f=favour();return f>=FAV_TRUSTED?2:f>=FAV_KNOWN?1:0};
function rankNow(){const lv=favLevel();return lv===2&&S.vivid>=ROLL_VIVID?3:lv}
function checkRank(){const r=rankNow();ST.rank=r;
 if(r>ST.rankSeen){for(let k=ST.rankSeen+1;k<=r;k++){emit('rank.up',{rank:k,name:RANKS[k]});say(`Seers: you are now a ${RANKS[k]}.`);if(k===3)ST.roll=1}ST.rankSeen=r}
 return r}
const rankView=()=>({rank:rankNow(),name:RANKS[rankNow()],favour:FAVNAME[favLevel()],points:favour(),vivid:S.vivid,
 next:rankNow()>=3?null:rankNow()===2?`${ROLL_VIVID-S.vivid} more Vivid readings`:rankNow()===1?`${Math.max(0,FAV_TRUSTED-favour())} more favour`:`${Math.max(0,FAV_KNOWN-favour())} more favour`,
 onRoll:!!ST.roll,quickRead:S.full>=QUICK_AFTER});
const addFavour=(n,why)=>{ST.fav+=n|0;checkRank();return favour()};   // quests call this; nothing else mints favour
const rankBonus=()=>ST.rank>=2?GK_BONUS:0;
// ---------- the Tower desk (Design 6.1) ----------
const caveName=ci=>{const c=ENV.caves()[ci];return c?c.n:'cave '+ci};
function visitedCaves(){const s=new Set([0]);for(const r of S.read)s.add(r.cave);return[...s].sort((a,b)=>a-b)}
function feeFor(minC,step,d){let f=DESK_BASE*CMULT[minC]*FLOW[step]*(1+rankBonus())*(1+ST.feeBase);if(ST.windfallDay===d)f*=WINDFALL;return Math.round(f)}
function deskPost(d){
 if(ST.desk.day===d&&(ST.desk.rankAt>=1||ST.rank<1))return ST.desk;
 const rk=rankNow(),reqs=[];
 if(rk>=1){const v=visitedCaves().map(ci=>({ci,k:H(seed(),ci,d,801)})).sort((a,b)=>a.k-b.k).slice(0,DESK_N);
  v.forEach((o,i)=>{if(D.caveSt(o.ci).day!==d)D.rollDay(d);const c=D.caveSt(o.ci),u=H(seed(),o.ci,d,802),minC=u<.15?'faint':u<.75?'clear':'vivid';
   reqs.push({id:`D${d}-${i+1}`,cave:o.ci,minClarity:minC,fee:feeFor(minC,c.step,d),open:true})})}
 ST.desk={day:d,requests:reqs,rankAt:rk};if(reqs.length)emit('desk.posted',{day:d,count:reqs.length});return ST.desk}
function canSell(req,r){const d=today(0);
 if(!req||!req.open)return{ok:0,why:'That request is closed.'};
 if(rankNow()<1)return{ok:0,why:'The desk takes readings from Readers. Read a few more times and earn the seers\' trust.'};
 if(!r||!r.done)return{ok:0,why:'Read the water first.'};
 if(r.sold)return{ok:0,why:'That reading is already sold.'};
 if(r.cave!==req.cave)return{ok:0,why:`This request is for ${caveName(req.cave)}.`};
 if(r.day!==ST.desk.day||ST.desk.day!==d)return{ok:0,why:'Only today\'s reading can be sold today.'};
 if(clRank(D.clarityOf(r.pips))<clRank(req.minClarity))return{ok:0,why:`The client wants ${req.minClarity} or better.`};
 return{ok:1}}
function sell(id,r){const req=ST.desk.requests.find(q=>q.id===id),k=canSell(req,r);if(!k.ok)return k;
 req.open=false;r.sold={requestId:id,dr:req.fee};ST.sold++;ST.earned+=req.fee;ST.chest+=Math.ceil(req.fee*CHEST_SHARE);
 if(ENV.pay)ENV.pay(req.fee);
 const rec=S.read[S.read.length-1];if(rec&&rec.cave===r.cave&&rec.day===r.day)rec.sold={requestId:id,dr:req.fee};
 emit('desk.sold',{id,dr:req.fee});return{ok:1,dr:req.fee,text:`The clerk counts out ${req.fee} drips. The lowland client pays the desk a little more; the seers' chest keeps the difference.`}}
function deskView(){const d=today(0),rk=rankNow(),cur=D.deskReading||null;deskPost(d);
 return{day:d,rank:rk,rankName:RANKS[rk],open:rk>=1,reason:rk>=1?'':'The desk takes readings from Readers.',
  requests:ST.desk.requests.map(q=>Object.assign({caveName:caveName(q.cave),can:q.open?canSell(q,cur):{ok:0,why:'Sold.'}},q)),earned:ST.earned,chest:ST.chest}}
// ---------- public bell (Gauge-keeper, Design 6.2): free, does not use the day's telling, a half-step warning for the crews ----------
function ringBell(r){const d=today(0);
 if(rankNow()<2)return{ok:0,why:'Only a Gauge-keeper may ring the town bell.'};
 if(!r||!r.done||r.cave!==0||r.day!==d)return{ok:0,why:'Ring it with a reading of the town river taken today.'};
 if(D.clarityOf(r.pips)==='faint')return{ok:0,why:'A public warning needs a Clear reading or better.'};
 if(ST.bell===d)return{ok:0,why:'The bell has rung today.'};
 ST.bell=d;S.fx.bell={day:d};ST.favW++;ST.favK++;checkRank();
 return{ok:1,text:'The bell rolls out over the plaza. The wardens and the crews hear it first, and they will remember who rang it.'}}
// ---------- Roll-seer: a seer reads beside you at the shrine room, once a day ----------
function sharedReading(ci){const c=D.caveSt(ci||0),d=c.day;if(rankNow()<3)return{ok:0,why:'The Seers\' Roll shares readings with its own.'};
 if(ST.shared===d)return{ok:0,why:'A seer has already read beside you today.'};
 if(S.fx.scholars&&S.fx.scholars.cave===(ci||0)&&S.fx.scholars.day===d)return{ok:0,why:'You already have a free pip here today.'};
 ST.shared=d;S.fx.scholars={cave:ci||0,day:d};return{ok:1,text:'A seer nods you to the rail and points out one signal.'}}
// ---------- prices (Design 5.3) ----------
function histIdx(g){const t=ST.torr,d=today(0);if(!t)return 1;const k=d-t.day;
 if(g==='oil')return k>=0&&k<=2?1.2:1;
 if(g==='bread'&&k>=1&&k<=3)return t.coin==='flood'?Math.min(1.32,Math.pow(1.08,k)):Math.max(.85,Math.pow(.94,k));
 return 1}
D.price=g=>{const a=S.act&&S.act.merchants;let m=1;if(g==='bread'&&a&&a.still)m*=.95;m*=histIdx(g);return Math.round(m*1000)/1000};
function priceBoard(){const out={};for(const g of['bread','oil']){const m=D.price(g);out[g]={mul:m,arrow:m>1.005?'up':m<.995?'down':'flat'}}
 const t=ST.torr,k=t?today(0)-t.day:9;
 out.line=k>=0&&k<=3&&t?(t.coin==='flood'?'The steward chalks the boards: grain spoiled upriver, bread climbs, lamp oil too.':'The steward chalks the boards: a good harvest, bread eases, lamp oil dear.'):'';
 return out}
// ---------- events (Design 5.4): all driven by what the river did, never by a date ----------
const EV={slow:{id:'slow_day',name:'Slow Day',text:'Three still days. The market tithe is light and the scholars hold a lecture.'},
 windfall:{id:'reading_windfall',name:'Reading windfall',text:'The river will not settle. The lowlands pay more for readings tomorrow.'},
 levy:{id:'torrent_levy',name:'Torrent levy',text:'The Crown asks one drip a head from the higher stations while the Torrent lasts.'},
 fair:{id:'seers_fair',name:"Seers' Fair",text:'Five days of Vivid readings. Brass bands on the stair, and the lamps are lit early.'}};
function fire(e,d,extra){const rec=Object.assign({id:e.id,name:e.name,day:d},extra||{});ST.evLog.push(rec);if(ST.evLog.length>20)ST.evLog.shift();emit('event.fired',rec);say(`${e.name}: ${e.text}`);return rec}
function anyVividOn(d){return S.read.some(r=>r.day===d&&r.pips>=4)||(ENV.vividBy?!!ENV.vividBy(d):false)}
function updateEvents(d){const step=D.caveSt(0).step,h=ST.hist;
 const cont=h.day===d-1;
 h.still=step===0?(cont?h.still+1:1):0;h.fast=step>=2?(cont?h.fast+1:1):0;h.tor=step===3?(cont?h.tor+1:1):0;h.day=d;
 if(step===3)ST.torr={day:d,coin:D.caveSt(0).flood};
 if(h.still>0&&h.still%3===0)fire(EV.slow,d);
 if(h.fast===2)ST.windfallDay=d+1;     // desk fees x1.25 on the next day (applied when that day's desk is posted)
 if(h.fast===2)fire(EV.windfall,d);
 if(h.tor>=2)fire(EV.levy,d);
 // Seers' Fair: five days in a row with at least one Vivid reading by anyone (judged on the day just ended)
 if(cont||ST.lastDay===d-1){ST.vividRun=anyVividOn(d-1)?ST.vividRun+1:0}else ST.vividRun=anyVividOn(d-1)?1:0;
 if(ST.vividRun>=5){fire(EV.fair,d);ST.vividRun=0}}
const events=()=>{const d=today(0),h=ST.hist,out=[];if(h.day!==d)return out;
 if(h.still>0&&h.still%3===0)out.push(EV.slow.id);if(h.tor>=2)out.push(EV.levy.id);if(ST.windfallDay===d)out.push(EV.windfall.id);
 if(ST.evLog.some(e=>e.id==='seers_fair'&&e.day===d))out.push(EV.fair.id);return out};
const marketTithe=()=>events().includes('slow_day')?SLOW_TITHE:1;
const levy=()=>events().includes('torrent_levy')?{perHead:1,minStation:3}:null;
// ---------- reputation (Design 6.4): read widely, the lowlands trust Oort ----------
function weekly(d){const nC=ENV.caves().length,up=Math.min(5,nC),down=Math.min(3,Math.max(1,nC-1));
 if(ST.wk.start<0){ST.wk.start=d;return}
 if(d-ST.wk.start<WEEK)return;
 let n=Object.keys(ST.wk.caves).length+(ENV.npcCaves?ENV.npcCaves(ST.wk.start,d)|0:0);n=Math.min(n,nC);
 const before=ST.feeBase;
 if(n>=up)ST.feeBase=Math.min(FEE_CAP,Math.round((ST.feeBase+FEE_STEP)*1000)/1000);
 else if(n<down)ST.feeBase=Math.max(0,Math.round((ST.feeBase-FEE_STEP)*1000)/1000);
 if(ST.feeBase!==before)say(`The lowland clients ${ST.feeBase>before?'trust Oort a little more':'trust Oort a little less'}: desk fees ${(ST.feeBase*100).toFixed(0)} percent above base.`);
 ST.wk={start:d,caves:{}}}
// ---------- the Ripple Tome (Design 7): ST33, tiers T3 to T5, bound to one cave at the Tome Bindery ----------
function tomeBind(ci,tier){tier=clamp(tier|0||3,3,5);ST.tome={item:'ST33',tier,cave:ci|0,accuracy:TOME_ACC[tier]};return ST.tome}
function tomeHint(d){const t=ST.tome;if(!t)return{ok:0,why:'You have no Ripple Tome. Bind one at the Tome Bindery.'};
 d=d==null?today(t.cave):d;const c=D.caveSt(t.cave);if(c.day!==d)D.rollDay(d);
 if(ST.tomeRead&&ST.tomeRead.day===d&&ST.tomeRead.cave===t.cave)return Object.assign({ok:1,again:1},ST.tomeRead.out);
 let k=0;const rnd=()=>H(seed(),t.cave,d,777+k++),truth=D.caveSt(t.cave).next;
 const g=D.tomeHint(truth,t.accuracy,rnd),fade=g===0?1:g===3?2:(rnd()<.5?g-1:g+1);
 const out={ok:1,tier:t.tier,cave:t.cave,step:g,label:STEPS[g],fade,fadeLabel:STEPS[fade],text:`Tomorrow: ${STEPS[g]}, give or take a step.`};
 if(t.tier>=5&&D.likelyWeather)out.weather=D.likelyWeather(g,null)[0];
 ST.tomeRead={day:d,cave:t.cave,out,guess:g};return out}
const tomeCanTell=()=>({ok:0,why:'A Tome hint is a guess. Only a true reading can be told.'});
// ---------- Named Omens (Design 3.3, D2): scripted moments only. They change the words on the card, never the numbers ----------
function arm(key,ci,why){ci=ci||0;const spec=NAMED_KEYS[key];if(!spec)return{ok:0,why:'Not a scripted moment.'};
 const c=D.caveSt(ci),d=c.day;if(d<0)return{ok:0,why:'The river has not been rolled yet.'};
 if(ST.named&&ST.named.day===d&&ST.named.cave===ci)return Object.assign({ok:1,again:1},ST.named);
 if(spec.once&&ST.namedDone[key])return{ok:0,why:'That moment has already passed.'};
 if(S.read.some(r=>r.day===d&&r.cave===ci))return{ok:0,why:'The water has already been read today.'};
 const pool=NAMED.filter(n=>n[1]===c.step&&n[0]!==ST.namedLast&&(c.step!==3||D.agrees(D.omenById(n[5]),c.flood)));
 const use=pool.length?pool:NAMED.filter(n=>n[1]===c.step&&(c.step!==3||D.agrees(D.omenById(n[5]),c.flood)));
 if(!use.length)return{ok:0,why:'No Named Omen fits this water.'};
 const n=use[(H(seed(),ci,d,911)*use.length)|0];
 // effects copy the nearest pattern omen: the cave's omen and signal pattern become the mapped omen's, so card, signals, variance and weather all agree
 const mo=D.omenById(n[5]);c.id=mo[0];c.pat=mo[1];
 ST.named={ok:1,day:d,cave:ci,id:n[0],key,mapped:n[5]};ST.namedLast=n[0];if(spec.once)ST.namedDone[key]=1;
 emit('omen.named',{id:n[0],key,cave:ci});return Object.assign({},ST.named)}
const namedOf=(ci,d)=>ST.named&&ST.named.cave===ci&&ST.named.day===d?NAMED.find(n=>n[0]===ST.named.id):null;
// ---------- wrappers: the UI and the game keep calling DIV.*, so extending it in place needs no edits to divine.js ----------
const _card=D.cardOf;D.cardOf=function(ci,rd){const k=_card(ci,rd),n=namedOf(ci,D.caveSt(ci).day);
 if(n){k.named=n[0];k.title=n[2];k.verse=n[3];if(k.gloss)k.gloss=n[4]}return k};
const _finish=D.finish;D.finish=function(r,o){const was=r.done,out=_finish(r,o);
 if(!was&&r.done){const cl=D.clarityOf(r.pips);if(cl!=='faint')ST.wk.caves[r.cave]=1;
  const n=namedOf(r.cave,r.day),rec=S.read[S.read.length-1];if(n&&rec&&rec.cave===r.cave&&rec.day===r.day)rec.named=n[0];
  D.deskReading=r;checkRank()}
 return out};
const _quick=D.quickRead;D.quickRead=function(cv){const r=_quick(cv);if(r)D.deskReading=r;return r};
const _tell=D.tell;D.tell=function(cls,r,d){const o=_tell(cls,r,d);if(o&&o.ok){ST.tells++;checkRank()}return o};
const _dawn=D.dawn;D.dawn=function(d,opt){const r=_dawn(d,opt);
 if(ST.lastDay!==d){
  // a fresh day: yesterday's Tome hint is judged against what the river did
  if(ST.tomeRead&&ST.tomeRead.day===d-1&&ST.tome){const real=D.caveSt(ST.tome.cave).step;ST.tomeStat.n++;if(real===ST.tomeRead.guess)ST.tomeStat.exact++}
  updateEvents(d);weekly(d);checkRank();deskPost(d);ST.lastDay=d}
 if(S.fx.bell&&S.fx.bell.day===d-1)S.act.bell=S.fx.bell;
 return r};
D.workMul=()=>{const c=D.caveSt(0);if(c.step!==3)return 1;if(S.act.workers)return .875;if(S.act.mercy)return 1;if(S.act.bell)return .8125;return .75};
const _save=D.save,_load=D.load,_reset=D.reset;
D.save=()=>Object.assign(_save(),{d2:JSON.parse(JSON.stringify(ST))});
D.load=d=>{_load(d);const x=d&&d.d2,f=fresh();for(const k in ST)delete ST[k];Object.assign(ST,f,x||{});D.deskReading=null};
D.reset=()=>{_reset();for(const k in ST)delete ST[k];Object.assign(ST,fresh());D.deskReading=null};
D.deskReading=null;
// ---------- optional panels: plain DOM, no assets. The core thread binds the desk and the Tome to real objects with DIV.DESK_POS and DIV.TOME_POS ----------
function panel(kind){if(typeof document==='undefined')return null;let P=document.getElementById('divine2');
 if(!P){const st=document.createElement('style');st.textContent='#divine2{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,92vw);max-height:80vh;overflow:auto;background:rgba(14,22,32,.95);color:#e8e4d4;border:1px solid #5aa2c4;border-radius:10px;padding:14px 18px;font:15px/1.45 Georgia,serif;z-index:61}#divine2 button{background:#1d3a4a;color:#e8e4d4;border:1px solid #5aa2c4;border-radius:6px;padding:5px 10px;margin:2px 4px 2px 0;font:inherit;cursor:pointer}#divine2 button:disabled{opacity:.45;cursor:default}#divine2 .why{font-size:13px;opacity:.75}';document.head.appendChild(st);
  P=document.createElement('div');P.id='divine2';P.setAttribute('role','dialog');document.body.appendChild(P)}
 P.hidden=false;return P}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function openDesk(){const P=panel('desk');if(!P)return null;const v=deskView(),cur=D.deskReading;
 P.innerHTML=`<h3 style="margin:0 0 6px">Tower desk</h3><div class="why">${esc(v.rankName)} · ${v.open?'the clerk has '+v.requests.length+' request'+(v.requests.length===1?'':'s'):esc(v.reason)}</div>`+
  v.requests.map(q=>`<div style="margin:8px 0"><b>${esc(q.caveName)}</b>, ${esc(q.minClarity)} or better: <b>${q.fee} dr</b> ${q.open?`<button data-q="${q.id}" ${q.can.ok?'':'disabled'}>Sell my reading</button><div class="why">${q.can.ok?'':esc(q.can.why)}</div>`:'<i>sold</i>'}</div>`).join('')+
  `<div style="margin-top:8px"><button data-x="1">Close</button></div>`;
 P.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x){P.hidden=true;return}const o=sell(b.dataset.q,cur);if(o.text)say(o.text);openDesk()};return P}
function openTome(){const P=panel('tome');if(!P)return null;const h=tomeHint();
 P.innerHTML=`<h3 style="margin:0 0 6px">Ripple Tome</h3>`+(h.ok?`<div style="font-size:18px">${esc(h.text)}</div><div class="why">Faded beside it: ${esc(h.fadeLabel)}.${h.weather?' Likely weather: '+esc(h.weather)+'.':''} Tome hints cannot be told to anyone.</div>`:`<div>${esc(h.why)}</div>`)+`<div style="margin-top:8px"><button data-x="1">Close</button></div>`;
 P.onclick=e=>{if(e.target.closest('button'))P.hidden=true};return P}
// ---------- public API ----------
Object.assign(D,{desk:{post:deskPost,view:deskView,canSell,sell,requests:()=>ST.desk.requests},ST2:ST,rank:rankView,rankNow,addFavour,favour,ringBell,sharedReading,
 priceBoard,events,marketTithe,levy,tome:{bind:tomeBind,hint:tomeHint,canTell:tomeCanTell,stats:()=>ST.tomeStat,get bound(){return ST.tome}},
 named:{arm,list:NAMED,keys:NAMED_KEYS,current:()=>ST.named,of:namedOf},openDesk,openTome,feeBase:()=>ST.feeBase,seersChest:()=>ST.chest,RANKS,
 DESK_POS:null,TOME_POS:null});
return D})(typeof DIV!=='undefined'?DIV:require('./divine.js'));
// ---------- wiring in the game (guarded: does nothing headless or without the engine) ----------
(function(){
if(typeof module!=='undefined'&&module.exports)module.exports=DIV2;
if(typeof OORT==='undefined'||typeof document==='undefined'||!OORT.sub)return;
try{
 // scripts can also raise these as engine events instead of calling DIV.named.arm directly
 OORT.sub('tutorial.firstReading',()=>{DIV2.named.arm('tutorial.firstReading',0)});
 OORT.sub('festival.start',e=>{if(e&&e.id==='F13')DIV2.named.arm('festival.F13',0)});
 OORT.sub('seer.ritual',()=>{DIV2.named.arm('seer.ritual',0)});
 let done=0;OORT.sub('world.seeded',()=>{if(done)return;done=1;
  // desk and Tome acts appear only once the core thread sets a real position (DIV.DESK_POS / DIV.TOME_POS = {x,z,y,r})
  if(typeof acts!=='undefined'){
   acts.push({get x(){return DIV2.DESK_POS?DIV2.DESK_POS.x:1e9},get z(){return DIV2.DESK_POS?DIV2.DESK_POS.z:1e9},get y(){return DIV2.DESK_POS?DIV2.DESK_POS.y:0},get r(){return DIV2.DESK_POS?DIV2.DESK_POS.r:0},lab:()=>'Tower desk',fn(){DIV2.openDesk();return'A clerk looks up from a ledger of river readings.'}});
   acts.push({get x(){return DIV2.TOME_POS?DIV2.TOME_POS.x:1e9},get z(){return DIV2.TOME_POS?DIV2.TOME_POS.z:1e9},get y(){return DIV2.TOME_POS?DIV2.TOME_POS.y:0},get r(){return DIV2.TOME_POS?DIV2.TOME_POS.r:0},lab:()=>'Ripple Tome',fn(){DIV2.openTome();return'The pages ripple, a little before the water does.'}})}})
}catch(e){if(typeof console!=='undefined')console.error('divine2: wiring skipped',e)}
})();
