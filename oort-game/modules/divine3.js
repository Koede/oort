// ---------- Divination part 3: real forecasts (weather, storms, floods, harvest) with honest errors ----------
// Forest, 27 Nov 2026: "diviner readings truly predict weather and events, with errors" (Vivid right about 90 percent of the time). Warnings stay vague signs
// (setbacks.js owns raid signs; a reading never names a raid). Inline right AFTER divine2.js (it extends DIV in place, see divine3.ADOPT.md). Nothing in src/ or
// build.py is edited. Runs headless under node (module.exports) for modules/test-divine3.js. Every number is a tuning guess (TG). No rule looks at a day number.
//
// What a reading now tells (all of it comes from the real sim, then a seeded error is applied):
//   Faint  nothing new (verse only).
//   Clear  one more sentence in the gloss: tomorrow feels wet or dry (right ~78 percent).
//   Vivid  the Forecast: tomorrow's river step and flood or bounty on a Torrent (right ~90 percent), tomorrow's weather and the two days after it
//          (90, 82, 74 percent), a storm warning, a flood warning, and in the growing months the harvest outlook (shortage called early).
// Errors are plausible, not random noise: a step is off by one, rain is called dry or the reverse, a storm is called as plain rain (a miss) or rain as a storm (a
// false alarm), a flood is called a bounty. Each draw is a pure hash of (world seed, cave, target day, horizon, topic), so reloading never rerolls a forecast, and two
// caves can disagree (a second opinion). Rank helps a little (Gauge-keeper +2 points, Roll-seer +3). The harvest outlook is not injected with error: it projects the
// stress so far plus the real planned weather to the end of the growing months, and the year's random fate (setbacks.js, +-0.15) is what it cannot see.
// The real river, the dusk warden warning and the town effects stay the truth: a wrong forecast never changes what actually happens.
const DIV3=(function(D){
'use strict';
const S=D.S,H=D.H,STEPS=D.STEPS,ENV=D.ENV;
const seed=()=>(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126)|0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else if(typeof OORT!=='undefined'&&OORT&&OORT.emit)OORT.emit(n,p)}catch(e){}};
// ---------- tuning table (TG) ----------
const C={acc:{vivid:.90,clear:.78},decay:.08,rank:[0,0,.02,.03],floor:.5,cap:.96,hDays:3,
 growFrom:2,growTo:7,                         // months of the 360-day calendar that count towards the harvest (same as setbacks.js chain)
 base:1.05,thin:.8,hard:.6,fat:1.12,          // harvest bands (same as setbacks.js)
 dryStress:.012,stormStress:.02,wetEase:.004, // per dawn, same as setbacks.js; proxied from the weather plan
 leanDays:4,                                  // stores under this many days of bread count as a lean-stores warning
 recCap:80};
// ---------- state (saved in the 'd3' block of the divine save) ----------
const fresh=()=>({ver:1,rec:[],score:{},hcall:null,lastDay:-1,last:null,issued:0});
let F3=fresh();
// ---------- how the forecast reaches the real world (override any of these; all optional) ----------
// wx: {plan(n),clockN(day)} the weather.js API. harvest(): {q,n,stress}. foodDays(): days of bread in store. month(n): calendar month of absolute day n.
const wx=()=>{try{if(ENV.wx)return ENV.wx;if(typeof WX!=='undefined'&&WX&&WX.plan)return WX;if(typeof OORT!=='undefined'&&OORT&&OORT.weatherApi&&OORT.weatherApi.plan)return OORT.weatherApi}catch(e){}return null};
const harvestNow=()=>{try{if(ENV.harvest)return ENV.harvest();const B=typeof SETB!=='undefined'?SETB:(typeof globalThis!=='undefined'?globalThis.SETB:null);if(B&&B.S&&B.S.harvest)return B.S.harvest}catch(e){}return null};
const foodDays=()=>{try{if(ENV.foodDays)return ENV.foodDays();   // game: bread + flour x1.2 + wheat x0.8 over two loaves a head, as setbacks.js reads it
 const T=typeof ST!=='undefined'?ST:null,A=typeof agents!=='undefined'?agents:null;if(!T||!A||!A.length)return null;
 const f=(+T.bread||0)+(+T.flour||0)*1.2+(+T.wheat||0)*.8;return f/(A.length*2)}catch(e){return null}};
const nOf=d=>{const w=wx();return w?w.clockN(d):d-1+134};
const monthOf=n=>Math.floor(((n%360)+360)%360/30);
// ---------- accuracy ----------
const rankBonus=()=>{try{return C.rank[Math.max(0,Math.min(3,D.rankNow?D.rankNow():0))]||0}catch(e){return 0}};
const accOf=(cl,h)=>clamp((C.acc[cl]||.5)-C.decay*(h-1)+rankBonus(),C.floor,C.cap);
const topicId={step:1,stepDir:2,wx:3,wxDir:4,coin:5,clear:6};
const roll=(ci,t,h,topic)=>H(seed(),ci*11+topicId[topic],t,h*17+topicId[topic]);
// ---------- the weather truth for a game day ----------
// class 0 dry, 1 light (drizzle, flurries), 2 steady (rain, snow), 3 storm (storm, blizzard)
function wxTruth(t){const w=wx();if(!w)return null;const p=w.plan(nOf(t));if(!p||!p.wet)return{cls:0,snow:false,name:'dry'};
 const cls=(p.name==='storm'||p.name==='blizzard')?3:(p.name==='drizzle'||p.name==='flurries')?1:2;return{cls,snow:!!p.snow,name:p.name}}
const WORD=[['dry','dry'],['a little rain','flurries'],['steady rain','steady snow'],['a storm','a blizzard']];
const wordOf=(cls,snow)=>WORD[cls][snow?1:0];
// the called class: right with probability acc, else one class off (dry can only be called wetter, a storm only calmer)
function callCls(truth,ci,t,h,acc){const r=roll(ci,t,h,'wx');if(r<acc)return truth;const up=roll(ci,t,h,'wxDir')<.5;let c=truth+(up?1:-1);if(c<0||c>3)c=truth+(up?-1:1);return clamp(c,0,3)}
// ---------- the step and the flood coin ----------
function callStep(ci,t,h,acc){const truth=ENV.stepOn(ci,t);if(roll(ci,t,h,'step')<acc)return{step:truth,truth};const up=roll(ci,t,h,'stepDir')<.5;let s=truth+(up?1:-1);if(s<0||s>3)s=truth+(up?-1:1);return{step:clamp(s,0,3),truth}}
function callFlood(ci,t,h,acc,called){if(called!==3)return null;const real=D.floodCoin(ci,t);const right=roll(ci,t,h,'coin')<acc;return right?real:(real==='flood'?'bounty':'flood')}
// ---------- the harvest outlook ----------
// per-dawn stress proxy from the real weather plan of a day (setbacks.js samples the dawn state; this is its expectation)
function stressOf(t,prevWet){const p=wx().plan(nOf(t));if(!p.wet)return prevWet?0:C.dryStress;
 if(p.snow)return 0;if(p.name==='storm')return C.stormStress*Math.min(1,p.len/24);return-C.wetEase*Math.min(1,p.len/24)}
function harvestOutlook(t){const w=wx(),hv=harvestNow();if(!w||!hv)return null;const n0=nOf(t),m=monthOf(n0);
 if(m>=C.growFrom&&m<=C.growTo){let proj=Number.isFinite(hv.stress)?hv.stress:0,prev=w.plan(n0).wet,left=0;
  for(let n=n0+1;monthOf(n)<=C.growTo&&left<200;n++,left++){const dd=t+(n-n0),s=stressOf(dd,prev);proj+=s;prev=w.plan(n).wet}
  const q=clamp(C.base-proj,.45,1.25),band=q<C.hard?'hard':q<C.thin?'thin':q>C.fat?'fat':'fair';
  return{phase:'growing',q:+q.toFixed(2),band,left,early:left>90,shortage:band==='thin'||band==='hard'}}
 return null}
const HLINE={hard:'The harvest looks hard: too dry or too wet. Bread will be dear.',thin:'The harvest looks thin. Watch the granary.',fair:'The harvest looks fair.',fat:'The harvest looks fat. The granary will fill.'};
// ---------- the forecast ----------
function dedupe(r){const k=`${r.ci}|${r.t}|${r.topic}|${r.h}`;if(F3.rec.some(x=>x.k===k))return;r.k=k;F3.rec.push(r);if(F3.rec.length>C.recCap)F3.rec.shift();F3.issued++}
function build(ci,cl){const c=D.caveSt(ci),d0=c.day,out={real:!!wx(),cave:ci,clarity:cl,days:[],storm:null,flood:null,harvest:null,stores:null};
 if(!out.real)return out;
 for(let h=1;h<=C.hDays;h++){const t=d0+h,acc=accOf('vivid',h),tr=wxTruth(t),cls=callCls(tr.cls,ci,t,h,acc),st=callStep(ci,t,h,acc),fl=callFlood(ci,t,h,acc,st.step);
  const e={h,day:t,acc:+acc.toFixed(2),cls,snow:tr.snow,word:wordOf(cls,tr.snow),step:st.step,stepName:STEPS[st.step],flood:fl};out.days.push(e);
  dedupe({ci,t,h,topic:'wx',call:cls,snow:tr.snow});dedupe({ci,t,h,topic:'step',call:st.step});
  if(cls===3&&!out.storm)out.storm={h,day:t};
  if(fl==='flood'&&!out.flood)out.flood={h,day:t};
  if(fl)dedupe({ci,t,h,topic:'flood',call:fl})}
 // a storm call is also scored as a storm topic
 if(out.storm)dedupe({ci,t:out.storm.day,h:out.storm.h,topic:'storm',call:1});
 const hv=harvestOutlook(d0);if(hv){out.harvest=hv;if(!F3.hcall||F3.hcall.day!==d0)F3.hcall={day:d0,band:hv.band,n:(harvestNow()||{}).n|0}}
 const fd=foodDays();if(fd!=null&&fd<C.leanDays)out.stores={days:+fd.toFixed(1)};
 return out}
const whenWord=h=>h===1?'tomorrow':h===2?'the day after':'in three days';
function compose(f){const L=[];const a=f.days[0],b=f.days[1],c3=f.days[2];if(!a)return L;
 L.push(`Tomorrow: ${STEPS[a.step]}.`+(a.flood==='flood'?' A flood on the fields.':a.flood==='bounty'?' A bounty on the fields.':'')+` ${a.word[0].toUpperCase()+a.word.slice(1)}.`+(a.step===3?' The gorge rail will close.':''));
 const nx=[b,c3].filter(Boolean).map(e=>`${whenWord(e.h)} ${e.word}`);if(nx.length)L.push('Then '+nx.join(', ')+'.');
 if(f.storm)L.push(`Storm warning for ${whenWord(f.storm.h)}: ${f.days[f.storm.h-1].snow?'a blizzard':'a storm'} may close the work.`);
 if(f.flood&&f.flood.h>1)L.push(`The water may run over the fields ${whenWord(f.flood.h)}.`);
 if(f.harvest)L.push(HLINE[f.harvest.band]+(f.harvest.early?' (It is early. Much can change.)':''));
 if(f.stores)L.push(`The stores run lean: about ${f.stores.days} days of bread.`);return L}
// ---------- wrap the card so the UI needs no change (it prints forecast.line, forecast.bread, and the gloss) ----------
const _fo=D.forecastOf;
D.forecastOf=function(ci){const base=_fo(ci);const f=build(ci,'vivid');if(!f.real)return base;
 const L=compose(f),a=f.days[0],t=a.step;
 const out=Object.assign({},base,{tomorrow:STEPS[a.step],step:a.step,flood:a.flood,weather:[a.word],line:L.join(' '),lines:L,detail:f,
  bread:a.step===3&&a.flood==='flood'?'dearer in two days':a.step===3?'cheaper in two days':a.step===0?'a little cheaper':'steady'});
 if(f.harvest&&f.harvest.shortage)out.bread=out.bread+'; after harvest, dear';
 out.why=`A seer's forecast, right about nine times in ten for tomorrow and less for the days after. It comes from the real river and weather, then the seer errs.`;return out};
const _card=D.cardOf;
D.cardOf=function(ci,rd){const k=_card(ci,rd);if(!wx())return k;
 if(k.clarity==='vivid'&&k.forecast)k.forecast=D.forecastOf(ci);   // divine.js builds its own exact line; replace it with the real, fallible one
 if(k.clarity==='clear'&&k.gloss){const c=D.caveSt(ci),t=c.day+1,tr=wxTruth(t);if(tr){const real=tr.cls>0,right=roll(ci,t,1,'clear')<clamp(accOf('clear',1),.5,C.cap),wet=right?real:!real;   // a wet or dry call: wrong means the other word
   dedupe({ci,t,h:1,topic:'clear',call:wet?1:0});k.gloss+=wet?' The water smells of rain: tomorrow may be wet.':' The air feels settled: tomorrow may be dry.';k.clearHint=wet?'wet':'dry'}}
 return k};
// ---------- scoring: at each new dawn, judge the forecasts that came due ----------
function judge(d){const out=[];const keep=[];for(const r of F3.rec){if(r.t>d){keep.push(r);continue}if(r.t<d)continue;
  let hit=false,truth=null,tr;
  if(r.topic==='wx'||r.topic==='storm'||r.topic==='clear'){tr=wxTruth(d);if(!tr)continue;
   hit=r.topic==='wx'?tr.cls===r.call:r.topic==='storm'?tr.cls===3:(r.call===1)===(tr.cls>0);truth=tr.cls}
  else if(r.topic==='step'){const real=D.caveSt(r.ci);if(real.day!==d)continue;hit=real.step===r.call;truth=real.step}
  else if(r.topic==='flood'){const real=D.caveSt(r.ci);if(real.day!==d)continue;const coin=real.step===3?D.floodCoin(r.ci,d):null;hit=coin===r.call;truth=coin}
  const s=F3.score[r.topic]||(F3.score[r.topic]={n:0,hit:0});s.n++;if(hit)s.hit++;out.push({topic:r.topic,hit,h:r.h,ci:r.ci,call:r.call,truth})}
 F3.rec=keep;
 // the harvest settles when setbacks.js bumps its harvest counter
 const hv=harvestNow();if(F3.hcall&&hv&&(hv.n|0)>F3.hcall.n){const q=hv.q,band=q<C.hard?'hard':q<C.thin?'thin':q>C.fat?'fat':'fair';const hit=band===F3.hcall.band||(band!=='fat'&&F3.hcall.band!=='fat'&&(band==='thin'||band==='hard')===(F3.hcall.band==='thin'||F3.hcall.band==='hard'));
  const s=F3.score.harvest||(F3.score.harvest={n:0,hit:0});s.n++;if(hit)s.hit++;out.push({topic:'harvest',hit,call:F3.hcall.band,truth:band});F3.hcall=null}
 return out}
function lineFor(res){const w=res.filter(x=>x.topic==='wx'&&x.h===1),s=res.filter(x=>x.topic==='storm'),h=res.find(x=>x.topic==='harvest');const bits=[];
 if(h)bits.push(h.hit?'The seers\' harvest forecast held.':'The harvest came otherwise than the seers said.');
 if(s.length)bits.push(s.some(x=>x.hit)?'The storm they warned of has come.':'The storm they warned of never came.');
 else if(w.length&&!w.every(x=>x.hit)){const x=w[0];bits.push(x.truth===0?'The forecast was wrong: it is dry.':'The forecast was wrong: it is wet.')}
 return bits.join(' ')}
const _dawn=D.dawn;
D.dawn=function(d,opt){const r=_dawn(d,opt);
 if(F3.lastDay!==d){const res=judge(d);F3.last=res.length?{day:d,res}:F3.last;F3.lastDay=d;const l=lineFor(res);if(l){r.line=(r.line?r.line+' ':'')+l;r.forecast=res}
  if(res.length)emit('forecast.judged',{day:d,res})}
 return r};
// ---------- stats and the Seers' Book line ----------
const NAMES={wx:'weather',step:'river',storm:'storms',flood:'floods',clear:'Clear hints',harvest:'harvests'};
const stats=()=>{const o={};for(const k in F3.score)o[k]={n:F3.score[k].n,hit:F3.score[k].hit,pct:F3.score[k].n?Math.round(100*F3.score[k].hit/F3.score[k].n):null};return o};
const trackLine=()=>{const s=stats(),k=Object.keys(NAMES).filter(x=>s[x]&&s[x].n>=3);return k.length?'Your forecasts, kept score: '+k.map(x=>`${NAMES[x]} ${s[x].hit} of ${s[x].n}`).join(', ')+'. A forecast is a seer\'s best guess.':''};
// ---------- save, load, reset ----------
const _save=D.save,_load=D.load,_reset=D.reset;
D.save=()=>Object.assign(_save(),{d3:JSON.parse(JSON.stringify(F3))});
D.load=d=>{_load(d);const x=d&&d.d3,f=fresh();F3=f;if(x&&typeof x==='object'){F3=Object.assign(f,{rec:Array.isArray(x.rec)?x.rec.filter(r=>r&&Number.isFinite(r.t)).slice(-C.recCap):[],score:x.score&&typeof x.score==='object'?x.score:{},hcall:x.hcall&&x.hcall.band?x.hcall:null,lastDay:Number.isFinite(x.lastDay)?x.lastDay:-1,last:x.last&&typeof x.last==='object'?x.last:null,issued:x.issued|0})}};
D.reset=()=>{_reset();F3=fresh()};
Object.assign(D,{forecast:{build,accOf,wxTruth,harvestOutlook,compose,judge,stats,trackLine,C,get state(){return F3}},trackLine});
return D})(typeof DIV!=='undefined'?DIV:require('./divine2.js'));
if(typeof module!=='undefined'&&module.exports)module.exports=DIV3;
