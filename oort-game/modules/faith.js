// faith.js: competing faiths. Five creeds beside the one foundational Temple of the Rising Water; each has seeded adherents, a fervour, a weekly-ish rite,
// a festival link, rivals, and small capped effects on mood, work, growth, harvest, omens, grief and ore. The player may favour, leave even or restrain each
// through the Court, which also hears faith petitions and disputes. Songs and prayers are instrumental only (cue ids on 'audio.cue'); words live in oort-lore/codex-faiths.md.
// Rules kept: no day-number triggers (everything is state, signals or seeded hash of seed + stable id + counter), no unseeded random calls, no game over, saves migrate.
// Inline AFTER festivals.js, court.js, divine.js and setbacks.js (all optional, every hook is guarded). Also runs under node (module.exports) for faith.test.js.
// Adoption: faith.ADOPT.md. Design: oort-design/faiths.md.
const FAITH=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:{};
const VER=1;
const cfg={on:1,baseFerv:40,decay:.03,moodCap:6,modCap:.12,tensionDispute:24,tensionHeavy:90,patronFee:6,mediateFee:20,landFee:30,festFee:25,conv:2,maxConv:400,maxPeople:3000,rite:{rising:4,still:4,comet:6,lamp:5,rock:4}};
// ---- the five faiths. cls weights bias who is drawn to them; rivals are 0..1 friction when the other is favoured over this one ----
const DEFS={
 rising:{name:'The Rising Water',short:'Risers',seat:'the Temple of the Rising Water',fest:'F13',cue:'faith_rising_bell',foundational:true,
  tenet:'The river is a ledger. What it carries was promised; read the gauge and be ready.',
  rite:'The Gauge Reading, held on the loaf day at the Temple steps and the Gauge Pillar.',w:{common:1,scholar:1.4,seer:2,warden:1,trader:1.2,noble:1.1},job:{farmer:1.2,clerk:1.4,seer:2},
  rivals:{rock:.7,comet:.4,still:.2,lamp:.1},eff:'harvest, growth'},
 still:{name:'The Still Pool',short:'Stillkeepers',seat:'the Still Pool shrine',fest:'F02',cue:'faith_still_reed',
  tenet:'Do not read the water; sit beside it. A reading sold is a reading spoiled.',
  rite:'The Hour of Stillness, kept in silence after rain at the pool.',w:{common:1,scholar:.8,seer:.6,warden:.7,trader:.5,noble:.9},job:{weaver:1.4,gardener:1.5,baker:1.2},
  rivals:{rising:.5,comet:.3,rock:.2,lamp:.1},eff:'mood, pace of work'},
 comet:{name:'The Open Eye',short:'Eyewatchers',seat:'the Tower roof and the plaza',fest:'F05',cue:'faith_comet_chime',
  tenet:'The sky blinks once and the town is changed. Keep awake for the blink.',
  rite:'The Open Eye vigil, kept on a comet night and on clear dark ones.',w:{common:.8,scholar:1.3,seer:1.6,warden:1.3,trader:.8,noble:.8},job:{watcher:2,builder:1.1,seer:1.3},
  rivals:{rising:.4,rock:.5,still:.3,lamp:.2},eff:'omens, night work'},
 lamp:{name:'The Lamp Road',short:'Lampbearers',seat:'the step lamps along the cliff stair',fest:'F03',cue:'faith_lamp_strings',
  tenet:'No one goes down the stair unremembered. Light a lamp and say the name.',
  rite:'The Lamp Walk, held when the town has lost someone and each autumn.',w:{common:1.5,scholar:.6,seer:.5,warden:1,trader:.8,noble:.4},job:{fisher:1.4,laborer:1.4,cook:1.2},
  rivals:{rising:.2,still:.2,rock:.3,comet:.3},eff:'grief, welcome, mood'},
 rock:{name:'The Holding Rock',short:'Rockholders',seat:'the cave mouth and the gorge stair',fest:'F09',cue:'faith_rock_knock',
  tenet:'The rock holds the sea out. Knock twice before you take from it.',
  rite:'The Salt Knock, a day after a reading is taken in the caves.',w:{common:.9,scholar:.4,seer:.8,warden:1.2,trader:.7,noble:.6},job:{miner:2,mason:1.6,smith:1.4,carter:1.1},
  rivals:{rising:.7,comet:.5,still:.2,lamp:.3},eff:'ore, cliff safety'}};
const IDS=Object.keys(DEFS);
const STANCE={'-1':'restrained',0:'even',1:'favoured'};
// ---- hashing: hash(seed, stable key, salt), FNV-1a; mulberry32 for ordered draws ----
const OR=()=>typeof OORT!=='undefined'?OORT:G.OORT;
const hs=s=>{s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const u01=(seed,key,salt)=>hs(seed+'|'+key+'|'+salt)/4294967296;
const mb=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const ENV={lean:null,boost:null,seed:null,people:null,day:null,season:null,signals:null,take:null,mood:null,emit:null,cause:null,log:null,has:null,pop:null,rate:null};
const S={seed:20261126,F:{},tension:{},stance:{},fav:{},rite:{},pet:[],batch:0,hearings:[],conv:{},pending:[],moodNow:0,shrines:{},log:[],last:{day:-1},cnt:{},rest:{}};
function reset(){S.F={};S.tension={};S.stance={};S.fav={};S.rite={};S.pet=[];S.batch=0;S.hearings=[];S.conv={};S.pending=[];S.moodNow=0;S.shrines={};S.log=[];S.last={day:-1};S.cnt={};S.rest={};
 for(const f of IDS){S.F[f]={ferv:cfg.baseFerv+(u01(seed(),f,'ferv')*14-7)|0,adh:0,share:0};S.stance[f]=0;S.fav[f]=0;S.rite[f]={day:-99,n:0};S.cnt[f]=0;S.shrines[f]=0}
 for(const a of IDS)for(const b of IDS)if(a<b)S.tension[a+'|'+b]=0;return S}
const seed=()=>ENV.seed?ENV.seed():(G.WORLD_SEED!=null?G.WORLD_SEED:S.seed);
const day=()=>ENV.day?ENV.day():(OR()&&OR().clock&&OR().clock.day!=null?OR().clock.day:0);
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else if(OR()&&OR().emit)OR().emit(n,p)}catch(e){}};
const note=t=>{S.log.push({d:day(),t});if(S.log.length>30)S.log.shift();try{if(ENV.log)ENV.log(t)}catch(e){}};
function cause(kind,text,mag,ref){const c={sys:'faith',kind,text,mag:mag||0,ref:ref||null};try{if(ENV.cause)ENV.cause(c);else if(OR()&&OR().cause&&OR().cause.log)OR().cause.log(c)}catch(e){}emit('faith.cause',c);return c}
const pairKey=(a,b)=>a<b?a+'|'+b:b+'|'+a;
// ---- who follows what: a pure function of (seed, stable id, class, job), plus the few who converted ----
function faithOf(p){if(!p)return null;const id=p.id!=null?p.id:p.sid||p.name;if(S.conv[id])return S.conv[id];
 if(u01(seed(),id,'devout')<.18)return null;   // about one in five keeps no creed
 let best=null,bw=-1;const LN=ENV.lean?ENV.lean(p)||{}:{};for(const f of IDS){const D=DEFS[f],w=(D.w[p.cls]!=null?D.w[p.cls]:1)*(D.job[p.job]||1)*(LN[f]!=null?LN[f]:1)*(.55+u01(seed(),id,'f.'+f));if(w>bw){bw=w;best=f}}return best}
function census(){const L=(ENV.people?ENV.people():[])||[],n=Math.min(L.length,cfg.maxPeople);const c={};for(const f of IDS)c[f]=0;let none=0;
 for(let i=0;i<n;i++){const f=faithOf(L[i]);if(f)c[f]++;else none++}
 const tot=Math.max(1,n);for(const f of IDS){S.F[f].adh=c[f];S.F[f].share=c[f]/tot}S.none=none;return c}
// ---- effects: capped, small, strength s = fervour 0..1 times share (0.35 of the town is full weight) ----
const str=f=>clamp(S.F[f].ferv/100,0,1)*Math.min(1,S.F[f].share/.35);
function dispute(){let m=0,n=0;for(const k in S.tension){m+=S.tension[k];n++}return n?m/n:0}
function mod(){const s={};for(const f of IDS)s[f]=str(f);const cap=cfg.modCap,cl=v=>clamp(v,-cap,cap);
 let mood=1.5*s.rising+2*s.still-.5*s.comet+1*s.lamp-.5*s.rock-Math.min(3,dispute()/30)*(S.hearings.length?1:.5);
 return{mood:clamp(mood,-cfg.moodCap,cfg.moodCap),
  harvestMul:1+cl(.03*s.rising),growthMul:1+cl(.04*s.rising+.03*s.lamp),workMul:1+cl(-.02*s.still+.02*s.rock),
  omenMul:1+cl(.25*s.comet),nightWorkMul:1+cl(.05*s.comet),griefMul:1-clamp(.3*s.lamp,0,.3),oreMul:1+cl(.05*s.rock),cliffRiskMul:1-clamp(.2*s.rock,0,.2),
  tellFeeMul:1-clamp(.1*s.still,0,.1)+0,strength:s}}
// the mood level is a standing level, not an accumulating pile: each dawn the change goes out as faith.mood {delta} (core adds it to the festival mood, like court)
function pushMood(){const m=Math.round(mod().mood*10)/10,d=Math.round((m-S.moodNow)*10)/10;if(d){S.moodNow=m;if(ENV.mood)ENV.mood(d);emit('faith.mood',{delta:d,level:m})}}
// ---- rites: state-driven, never a day number. signals: {loaf,rained,riverStep,comet,clear,death,memorial,caveRead,season} ----
function riteDue(f,sg,d){const R=S.rite[f];if(d-R.day<cfg.rite[f])return false;const ten=tensionOf(f);if(ten>=cfg.tensionHeavy&&u01(seed(),f+d,'shout')<.5){return false}   // shouted down on a bad day
 if(S.stance[f]<0&&u01(seed(),f+d,'quiet')<.4)return false;
 switch(f){case'rising':return !!sg.loaf&&hasSite('rising');
  case'still':return !!sg.rained&&hasSite('still');
  case'comet':return !!sg.comet||(!!sg.clear&&u01(seed(),'vigil'+d,'o')<.12);
  case'lamp':return !!sg.death||!!sg.memorial||sg.season==='autumn';
  case'rock':return (sg.caveRead|0)>0;}return false}
function hasSite(f){try{if(ENV.has)return !!ENV.has(f);return true}catch(e){return true}}
function tensionOf(f){let m=0;for(const g of IDS)if(g!==f)m=Math.max(m,S.tension[pairKey(f,g)]||0);return m}
function holdRite(f,d){const R=S.rite[f];R.day=d;R.n++;S.cnt[f]++;S.F[f].ferv=clamp(S.F[f].ferv+4,5,100);S.fav[f]=clamp(S.fav[f]+0,-100,100);
 emit('audio.cue',{id:DEFS[f].cue,kind:'instrumental'});emit('faith.rite',{faith:f,n:R.n});note(DEFS[f].name+' held '+DEFS[f].rite.split(',')[0]+'.');
 cause('rite','The '+DEFS[f].short+' kept their rite: '+DEFS[f].rite,1,f);return f}
// ---- stance, patronage and tension ----
function setStance(f,v){if(!DEFS[f])return false;v=v>0?1:v<0?-1:0;if(S.stance[f]===v)return false;const was=S.stance[f];S.stance[f]=v;
 S.fav[f]=clamp(S.fav[f]+(v>was?6:-6),-100,100);emit('faith.stance',{faith:f,stance:STANCE[v]});
 for(const g of IDS)if(g!==f){const r=DEFS[g].rivals[f]||.2;if(v>0&&was<=0)bump(f,g,12*r);else if(v<0)bump(f,g,-4*r)}
 try{if(OR()&&OR().emit&&v>0)OR().emit('rep.change',{why:'gift',mag:.2})}catch(e){}
 cause('stance','The Court now holds the '+DEFS[f].short+' '+STANCE[v]+'.',v,f);return true}
function bump(a,b,n){const k=pairKey(a,b);S.tension[k]=clamp((S.tension[k]||0)+n,0,100)}
function patronage(){let paid=0;for(const f of IDS)if(S.stance[f]>0){const p=ENV.take?ENV.take(cfg.patronFee):cfg.patronFee;paid+=p;if(p<cfg.patronFee){S.stance[f]=0;note('Patronage of the '+DEFS[f].short+' lapsed: the Chest could not cover it.')}}return paid}
// ---- dawn tick ----
function dawn(sg){if(!cfg.on)return;const d=day();if(S.last.day===d)return;S.last.day=d;sg=sg||(ENV.signals?ENV.signals(d):{});census();
 // fervour drift, stance pressure and conversion
 for(const f of IDS){const F=S.F[f];F.ferv+=(cfg.baseFerv-F.ferv)*cfg.decay+(S.stance[f]>0?1:S.stance[f]<0?-1:0)+(S.shrines[f]||0)*.15;F.ferv=clamp(F.ferv,5,100)}
 for(const f of IDS)if(riteDue(f,sg,d))holdRite(f,d);
 // tension: favoured faiths press on rivals; quiet days soothe; disputes cool when settled
 for(const k in S.tension){const [a,b]=k.split('|');let t=S.tension[k]*.97;const du=S.stance[a]-S.stance[b];if(du!==0){t+=Math.abs(du)*1.2*(du>0?DEFS[b].rivals[a]||.2:DEFS[a].rivals[b]||.2)}S.tension[k]=clamp(t,0,100)}
 if(sg.festival&&DEFS[sg.festival.faith])festival(sg.festival.faith);
 patronage();conversions(d);disputeCheck(d);if(!S.pet.length)S.batch++;pushMood();emit('faith.dawn',{day:d,share:IDS.map(f=>[f,+S.F[f].share.toFixed(3)])})}
function conversions(d){const L=(ENV.people?ENV.people():[])||[];if(!L.length)return;let done=0;
 for(let i=0;i<cfg.conv&&done<cfg.conv;i++){const p=L[hs(seed()+'|cv'+d+'|'+i)%L.length];if(!p)continue;const id=p.id!=null?p.id:p.sid||p.name,cur=faithOf(p);
  // pull = fervour weighted by stance; the seeded draw decides, so the same world converts the same people
  let best=null,bp=0;for(const f of IDS){if(f===cur)continue;const pull=S.F[f].ferv/100*(1+.4*S.stance[f])*(.4+u01(seed(),id+'|'+d,'p.'+f));if(pull>bp){bp=pull;best=f}}
  const need=cur?.82:.55;if(best&&bp>need&&u01(seed(),id+'|'+d,'go')<.35){if(Object.keys(S.conv).length<cfg.maxConv){S.conv[id]=best;done++;cause('convert',(p.name||'A neighbour')+' took up the '+DEFS[best].short+' rite.',1,best);emit('faith.convert',{id,from:cur,to:best})}}}}
function disputeCheck(d){if(S.hearings.length>=2)return;let top=null,tv=0;for(const k in S.tension)if(S.tension[k]>tv){tv=S.tension[k];top=k}
 if(!top||tv<cfg.tensionDispute||S.hearings.some(h=>h.k===top))return;if(u01(seed(),top+'|'+d,'dispute')>.4)return;
 const [a,b]=top.split('|');const h={id:'D'+(S.cnt.disputes=(S.cnt.disputes|0)+1),k:top,a,b,day:d,text:DEFS[a].short+' and '+DEFS[b].short+' have words over the plaza and the stair. Nobody is hurt; neighbours are weary of it.'};
 S.hearings.push(h);emit('faith.dispute',{id:h.id,a,b});cause('dispute',h.text,-1,top)}
// player answers a hearing: mediate | side:<faith> | wait. Nothing is lethal, nothing is permanent.
function answer(id,how){const i=S.hearings.findIndex(h=>h.id===id);if(i<0)return{ok:false,why:'no such hearing'};const h=S.hearings[i];let out={ok:true,how};
 if(how==='mediate'){const p=ENV.take?ENV.take(cfg.mediateFee):cfg.mediateFee;if(p<cfg.mediateFee){out={ok:false,why:'The Chest cannot cover the mediator this week; put it off.'};return out}S.tension[h.k]=clamp(S.tension[h.k]-40,0,100);out.paid=p;note('The Court mediated between '+DEFS[h.a].short+' and '+DEFS[h.b].short+'.')}
 else if(/^side:/.test(how)){const w=how.slice(5),l=w===h.a?h.b:h.a;if(w!==h.a&&w!==h.b)return{ok:false,why:'not a party'};S.fav[w]=clamp(S.fav[w]+5,-100,100);S.fav[l]=clamp(S.fav[l]-8,-100,100);S.F[l].ferv=clamp(S.F[l].ferv-3,5,100);S.tension[h.k]=clamp(S.tension[h.k]-25,0,100);out.loser=l}
 else{S.tension[h.k]=clamp(S.tension[h.k]-10,0,100);out.how='wait'}
 S.hearings.splice(i,1);emit('faith.hearing',{id,how:out.how});pushMood();return out}
// ---- petitions for the Court card to merge (seeded per batch). Grant, Deny, Put it off ----
function makePetitions(max){max=max||2;if(S.pet.length)return S.pet;const r=mb(hs(seed()+'|faith.pet.'+S.batch)),pool=[];
 for(const f of IDS){const F=S.F[f];if(F.share>.06){pool.push({kind:'festival',faith:f,w:F.ferv/100*F.share});
  if(!S.shrines[f]||S.shrines[f]<3)pool.push({kind:'shrine',faith:f,w:F.ferv/140*F.share});
  if(S.stance[f]<=0&&S.fav[f]<20)pool.push({kind:'patron',faith:f,w:.4*F.share})}}
 for(const k in S.tension)if(S.tension[k]>40){const [a,b]=k.split('|'),w=S.F[a].ferv>=S.F[b].ferv?a:b;pool.push({kind:'restrain',faith:w,against:w===a?b:a,w:S.tension[k]/160})}
 const out=[];while(out.length<max&&pool.length){let tot=0;for(const p of pool)tot+=p.w;if(tot<=0)break;let x=r()*tot,i=0;for(;i<pool.length-1;i++){x-=pool[i].w;if(x<=0)break}
  const p=pool.splice(i,1)[0];if(out.some(o=>o.kind===p.kind&&o.faith===p.faith))continue;p.id='P'+S.batch+'.'+out.length;p.text=petText(p);out.push(p)}
 S.pet=out;return out}
function petText(p){const D=DEFS[p.faith];return p.kind==='festival'?'The '+D.short+' ask the Court to host their gathering at '+D.seat+'.':p.kind==='shrine'?'The '+D.short+' ask for a small plot to keep a shrine near '+D.seat+'.':
 p.kind==='patron'?'The '+D.short+' ask the Court to stand as their patron.':'The '+D.short+' ask the Court to hold the '+DEFS[p.against].short+' to quieter ways.'}
function petition(id,how){const i=S.pet.findIndex(p=>p.id===id);if(i<0)return{ok:false,why:'no such petition'};const p=S.pet[i];if(how==='later')return{ok:true,how:'later',kept:true};let out={ok:true,how};
 if(how==='grant'){const fee=p.kind==='festival'?cfg.festFee:p.kind==='shrine'?cfg.landFee:0;const paid=fee&&ENV.take?ENV.take(fee):fee;
  if(paid<fee)return{ok:true,how:'later',kept:true,why:'The Chest cannot cover it yet; the clerk keeps the petition.'};
  if(p.kind==='festival'){festival(p.faith);S.pending.push({k:'festival',v:DEFS[p.faith].fest})}
  else if(p.kind==='shrine'){S.shrines[p.faith]=(S.shrines[p.faith]|0)+1;S.pending.push({k:'shrine',v:p.faith});emit('faith.shrine',{faith:p.faith,n:S.shrines[p.faith]})}
  else if(p.kind==='patron')setStance(p.faith,1);else{setStance(p.against,-1)}
  S.fav[p.faith]=clamp(S.fav[p.faith]+6,-100,100)}
 else if(how==='deny'){S.fav[p.faith]=clamp(S.fav[p.faith]-4,-100,100);if(p.kind==='restrain')bump(p.faith,p.against,4)}
 S.pet.splice(i,1);emit('faith.petition',{id,how,kind:p.kind,faith:p.faith});return out}
function festival(f){const F=S.F[f];F.ferv=clamp(F.ferv+8,5,100);try{if(ENV.boost)ENV.boost(f,{boost:3})}catch(e){}S.fav[f]=clamp(S.fav[f]+3,-100,100);for(const g of IDS)if(g!==f)bump(f,g,-3);emit('audio.cue',{id:DEFS[f].cue+'_fest',kind:'instrumental'});cause('festival',DEFS[f].short+' held their gathering ('+DEFS[f].fest+').',2,f)}
// ---- hooks from other systems ----
function onEvent(n,e){e=e||{};
 if(n==='court.tithe'&&e.mode==='heavy'){S.F.lamp.ferv=clamp(S.F.lamp.ferv+2,5,100);bump('lamp','rising',2)}
 else if(n==='court.tidewrack'){if(e.mode==='expose')S.F.lamp.ferv=clamp(S.F.lamp.ferv-3,5,100);else if(e.mode==='protect')S.F.lamp.ferv=clamp(S.F.lamp.ferv+1,5,100)}
 else if(n==='court.told'){S.F.still.ferv=clamp(S.F.still.ferv-1,5,100);bump('still','rising',1.5)}
 else if(n==='temple.rite'){S.F.rising.ferv=clamp(S.F.rising.ferv+1,5,100)}
 else if(n==='comet.seen'||n==='comet'){S.F.comet.ferv=clamp(S.F.comet.ferv+3,5,100)}
 else if(n==='setbacks.death'||n==='death'){S.F.lamp.ferv=clamp(S.F.lamp.ferv+2,5,100);S.rest.death=(S.rest.death|0)+1}}
// a short, quiet line an adherent might say, picked by (seed, person, faith, favour tier); no random
function greet(p){const f=faithOf(p);if(!f)return '';const id=p.id!=null?p.id:p.sid||p.name,t=S.fav[f]>=30?'warm':S.fav[f]<=-30?'cool':'plain';
 const L={rising:{warm:['The river is kind to a Court that listens.','Read the gauge with us on loaf day.'],plain:['Mind the gauge, friend.','The water keeps its promises.'],cool:['The river is not impressed with taxes.','Some say the Court forgets the gauge.']},
  still:{warm:['Sit a while. The pool remembers kindness.','Thank you for the quiet.'],plain:['Hush, the pool is listening.','Not every water wants reading.'],cool:['They sell the readings now. The pool minds.','Quiet is not a thing to be sold.']},
  comet:{warm:['Keep your eyes open, friend; the Court does.','The sky blinks soon.'],plain:['Did you see the sky last night?','Stay awake for the blink.'],cool:['Sleep if you like. The sky will not.','The Court is blinking at the wrong time.']},
  lamp:{warm:['A lamp for you on the stair, Steward.','The Court remembers its dead. Good.'],plain:['Light a lamp, say the name.','No one goes down unremembered.'],cool:['They forget the ones who fell.','Cold stairs, cold Court.']},
  rock:{warm:['The rock holds because we knock. Thank you.','Knock twice, friend.'],plain:['Knock twice before you take.','The rock holds the sea out.'],cool:['Take, take. The rock keeps count.','The Court digs without knocking.']}};
 const a=L[f][t];return a[hs(seed()+'|'+id+'|greet|'+t)%a.length]}
// ---- card model (the DOM is thin) ----
function cardModel(){const M=mod();return{faiths:IDS.map(f=>({id:f,name:DEFS[f].name,short:DEFS[f].short,seat:DEFS[f].seat,tenet:DEFS[f].tenet,rite:DEFS[f].rite,adherents:S.F[f].adh,share:Math.round(S.F[f].share*100),fervour:Math.round(S.F[f].ferv),
  stance:STANCE[S.stance[f]],favour:Math.round(S.fav[f]),shrines:S.shrines[f]|0,foundational:!!DEFS[f].foundational})),hearings:S.hearings.map(h=>({id:h.id,text:h.text,options:['mediate','side:'+h.a,'side:'+h.b,'wait']})),petitions:makePetitions(),mood:M.mood,note:ledgerLine()}}
function ledgerLine(){const t=IDS.map(f=>[f,S.F[f].share]).sort((a,b)=>b[1]-a[1]);if(!S.F[t[0][0]].adh)return '';const hl=S.hearings.length?' '+S.hearings.length+' dispute'+(S.hearings.length>1?'s':'')+' before the Court.':'';
 return 'Faiths: '+DEFS[t[0][0]].short+' lead ('+Math.round(t[0][1]*100)+'%), then '+DEFS[t[1][0]].short+' ('+Math.round(t[1][1]*100)+'%).'+hl}
// ---- save: {v, F, tension, stance, fav, rite, pet, batch, hearings, conv, pending, moodNow, shrines, cnt, rest, last, log}; every field tolerant, unknown or missing means defaults ----
function save(){return JSON.parse(JSON.stringify({v:VER,F:S.F,tension:S.tension,stance:S.stance,fav:S.fav,rite:S.rite,pet:S.pet,batch:S.batch,hearings:S.hearings,conv:S.conv,pending:S.pending.slice(-40),moodNow:S.moodNow,shrines:S.shrines,cnt:S.cnt,rest:S.rest,last:S.last,log:S.log.slice(-30)}))}
const MIGRATE={0:d=>({v:1})};   // v0 means "no section": fresh start
function load(d){reset();if(!d||typeof d!=='object')return S;if(!d.v)d=MIGRATE[0](d);
 for(const f of IDS){const F=d.F&&d.F[f];if(F){S.F[f].ferv=clamp(+F.ferv||cfg.baseFerv,5,100);S.F[f].adh=F.adh|0;S.F[f].share=clamp(+F.share||0,0,1)}
  S.stance[f]=clamp(d.stance&&d.stance[f]|0,-1,1);S.fav[f]=clamp(+(d.fav&&d.fav[f])||0,-100,100);const R=d.rite&&d.rite[f];if(R)S.rite[f]={day:R.day|0,n:R.n|0};S.shrines[f]=Math.max(0,d.shrines&&d.shrines[f]|0);S.cnt[f]=d.cnt&&d.cnt[f]|0}
 for(const f of IDS)if(!S.shrines[f])S.shrines[f]=0;
 for(const k in S.tension)S.tension[k]=clamp(+(d.tension&&d.tension[k])||0,0,100);
 S.pet=(Array.isArray(d.pet)?d.pet:[]).filter(p=>p&&DEFS[p.faith]).slice(0,4);S.batch=d.batch|0;S.hearings=(Array.isArray(d.hearings)?d.hearings:[]).filter(h=>h&&DEFS[h.a]&&DEFS[h.b]).slice(0,2);
 S.conv={};if(d.conv)for(const k in d.conv)if(DEFS[d.conv[k]])S.conv[k]=d.conv[k];S.pending=Array.isArray(d.pending)?d.pending.slice(-40):[];S.moodNow=+d.moodNow||0;if(d.cnt&&d.cnt.disputes)S.cnt.disputes=d.cnt.disputes|0;S.rest=d.rest||{};S.last=d.last&&typeof d.last.day==='number'?{day:d.last.day}:{day:-1};S.log=Array.isArray(d.log)?d.log.slice(-30):[];return S}
reset();
const FAITH={cfg,DEFS,IDS,S,ENV,VER,faithOf,census,mod,dawn,setStance,answer,makePetitions,petition,onEvent,greet,cardModel,ledgerLine,save,load,reset,migrate:MIGRATE,hs,festival,holdRite,str};
// ---- game wiring (skipped under node and when OORT is missing) ----
try{if(OR()&&OR().on&&OR().save){const O=OR();
 O.on('dawn','faith',()=>FAITH.dawn(),{order:48});
 for(const n of['court.tithe','court.tidewrack','court.told','temple.rite','comet.seen','setbacks.death'])O.sub(n,e=>FAITH.onEvent(n,e));
 O.save.register('faith',{version:VER,order:52,save:()=>FAITH.save(),load:d=>FAITH.load(d),migrate:{0:d=>MIGRATE[0](d)}});G.__FAITH=FAITH}}catch(e){}
if(typeof module!=='undefined'&&module.exports)module.exports=FAITH;
return FAITH})();
