// reputation.js: the town's opinion of the player. One number from -100 to 100, six tiers, slow memory, a daily cap per kind of act so it cannot be ground,
// and a greeting layer: ordinary townsfolk greet you differently by tier. Each person has a seeded temperament (+/- 9) so the same standing reads
// warmer from one neighbour than another. No random calls, no day numbers; every choice is hash(seed, person key, salt). Node-testable.
const REP=(function(){
'use strict';
const cfg={on:1,start:0,decay:.03,capMul:3,greetChance:.55,temper:9,min:-100,max:100};
const S={r:cfg.start,ctx:null,today:{},log:[],seed:20261126,spoke:new Set(),stat:{acts:0,capped:0}};
// act kinds: weight per act (positive warms, negative chills). Core and modules emit OORT.emit('rep.change',{why:kind,mag:1}) or call REP.add(kind,mag).
const ACTS={house:.6,shortage_relief:2,wages_fair:.5,wages_cut:-1.5,festival_host:1.5,raid_protected:2,raid_ignored:-3,tithe_light:1,tithe_heavy:-2,
 haggle_fair:.2,haggle_cheat:-.5,demolish_home:-3,promise_kept:1.5,promise_broken:-3,gift:1,hunger:-1.5,theft:-4,rescue:2.5,exposed:-2,bell:.3};
const TIERS=[['Shunned',-100],['Wary',-40],['Newcomer',-12],['Welcome',12],['Trusted',40],['Beloved',70]];
const strH=s=>{s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const hsh=(...a)=>{let h=2166136261;for(const x of a){h^=typeof x==='string'?strH(x):x|0;h=Math.imul(h^h>>>15,2246822519);h^=h>>>13}h=Math.imul(h^h>>>16,3266489917);h^=h>>>15;return(h>>>0)/4294967296};
const seed=()=>S.ctx&&S.ctx.seed?S.ctx.seed():S.seed;
const keyOf=a=>S.ctx&&S.ctx.key?S.ctx.key(a):(a&&(a.sid||a.name))||String(a);
const clamp=x=>Math.max(cfg.min,Math.min(cfg.max,x));
function tierIndex(v){let i=0;for(let k=0;k<TIERS.length;k++)if(v>=TIERS[k][1])i=k;return i}
function tier(v){return TIERS[tierIndex(v==null?S.r:v)][0]}
// per-person temperament: some people are quicker to warm, some slower
function temper(a){const k=typeof a==='string'?a:keyOf(a);return(hsh(seed(),k,'temper')-.5)*2*cfg.temper}
function perceived(a){return clamp(S.r+(a?temper(a):0))}
function add(kind,mag){if(!cfg.on)return 0;const w=ACTS[kind];if(w==null)return 0;mag=mag==null?1:mag;const amt=w*mag,cap=Math.abs(w)*cfg.capMul;
 const t=S.today[kind]||0;let use=amt;if(Math.abs(t+amt)>cap){use=Math.sign(amt)*Math.max(0,cap-Math.abs(t));S.stat.capped++}
 if(!use)return 0;S.today[kind]=t+use;S.stat.acts++;const before=tierIndex(S.r);S.r=clamp(S.r+use);const after=tierIndex(S.r);
 S.log.push({k:kind,a:+use.toFixed(2),r:+S.r.toFixed(1)});if(S.log.length>40)S.log.shift();
 if(after!==before&&S.ctx&&S.ctx.emit)try{S.ctx.emit('rep.tier',{from:TIERS[before][0],to:TIERS[after][0],r:S.r})}catch(e){}
 return use}
// dawn: memory fades slowly toward neutral, and the daily caps reset
function dawn(){S.today={};S.spoke.clear();S.r=S.r*(1-cfg.decay);if(Math.abs(S.r)<.05)S.r=0}
// ---------- greetings ----------
// {title} is the address a person would use for the player (set by ctx.title, default 'friend')
const G={
 Shunned:['Oh. It is you.','I would rather not talk.','Keep walking, please.','Hm. The town has not forgotten.','There is nothing here for you.','Mind your own step. We mind ours.','Not today. Not for you.','Say what you want and go.'],
 Wary:['Good day. I suppose.','I am watching how you build.','We will see what you do next.','Mm. Careful with your promises.','Day. Keep it short, if you can.','You have your supporters. I am not one yet.','I have heard things. Not all good.','Evening. What do you need?'],
 Newcomer:['Good day to you.','Hello. New to the lane?','Morning. Mind the mud.','Hello there. Finding your feet?','Well met.','Day to you. Lovely weather for building.','Oh, hello. Do I know you?','Hello. The road is long today.'],
 Welcome:['Good to see you again.','There you are! The lane looks better for you.','Morning, {title}. Warm today.','Well met, {title}. Anything I can do?','Ah, hello. People speak well of you.','Welcome back, {title}.','A friendly face. Come, stand a moment.','Kind of you to stop.'],
 Trusted:['{Title}! Good to see you, truly.','You are always welcome at my door.','We are lucky to have you, {title}.','The whole lane is glad of you.','Ah, {title}. I was hoping you would pass.','Come in, come in. Tell me how the building goes.','Anything you need, {title}, you only need ask.','Hello, hello. Another good day because of you.'],
 Beloved:['{Title}! The town sings about you.','Bless the day. You are here.','My children know your name, {title}.','We would follow you anywhere, {title}.','Look who walks among us. Good morning!','Every wall here is proud of you.','You have given us a home, {title}. Thank you.','The river itself knows your step, {title}.']};
const TITLE=['friend','neighbour','steward','builder'];
function titleFor(a){const t=S.ctx&&S.ctx.title?S.ctx.title(a):null;return t||TITLE[Math.min(TITLE.length-1,hsh(seed(),keyOf(a),'title')*TITLE.length|0)]}
function fill(s,a){const t=titleFor(a);return s.replace(/\{Title\}/g,t[0].toUpperCase()+t.slice(1)).replace(/\{title\}/g,t)}
// the greeting for a person at the current standing (pure for a given seed, person, tier and visit number)
function greet(a,visit){const k=typeof a==='string'?a:keyOf(a),ti=tierIndex(perceived(a)),pool=G[TIERS[ti][0]],line=fill(pool[Math.min(pool.length-1,hsh(seed(),k,'rg',ti,visit|0)*pool.length|0)],a);
 return S.ctx&&S.ctx.say?S.ctx.say(k,line):line}
// should this person greet the player with a standing line right now? once per person per day, only sometimes at Newcomer
function wantGreet(a){if(!cfg.on)return false;const k=keyOf(a);if(S.spoke.has(k))return false;const ti=tierIndex(perceived(a));
 const ch=ti===2?cfg.greetChance*.5:cfg.greetChance+Math.min(.35,Math.abs(ti-2.5)*.1);return hsh(seed(),k,'rgw',S.stat.acts>>3,ti)<ch}
function mark(a){S.spoke.add(keyOf(a))}
// ---------- save, migrate ----------
const VER=1;
function save(){return{v:VER,r:+S.r.toFixed(2),log:S.log.slice(-20)}}
// legacy v0 shape: a bare number or {standing:n}. Anything else loads neutral.
const MIGRATE={0:d=>({v:1,r:typeof d==='number'?d:d&&isFinite(d.standing)?+d.standing:0,log:[]})};
function load(d,ver){S.log.length=0;S.today={};S.spoke.clear();if(d==null){S.r=cfg.start;return}if(typeof d==='number'||ver===0)d=MIGRATE[0](d);if(typeof d!=='object'){S.r=cfg.start;return}
 S.r=isFinite(d.r)?clamp(+d.r):cfg.start;for(const e of Array.isArray(d.log)?d.log.slice(-20):[])if(e&&ACTS[e.k]!=null&&isFinite(e.a))S.log.push({k:e.k,a:+e.a,r:+e.r||0})}
function rows(){const R=[['Standing',tier()+' ('+(S.r>=0?'+':'')+Math.round(S.r)+')','the town\'s opinion of you']];const l=S.log.slice(-3).reverse().map(e=>e.k.replace(/_/g,' ')+' '+(e.a>=0?'+':'')+e.a).join(', ');if(l)R.push(['Lately',l,''] );return R}
function install(ctx){S.ctx=ctx;return REP}
function reset(){S.r=cfg.start;S.today={};S.log.length=0;S.spoke.clear();S.stat={acts:0,capped:0}}
const REP={cfg,S,ACTS,TIERS,G,add,dawn,tier,tierIndex,temper,perceived,greet,wantGreet,mark,save,load,migrate:MIGRATE,rows,install,reset,hsh,VER,get value(){return S.r}};
return REP})();
if(typeof module!=='undefined')module.exports=REP;
// ---- game wiring (inlined after stories.js and naming.js; skipped under node) ----
if(typeof OORT!=='undefined'&&typeof agents!=='undefined'&&typeof dlgSay==='function'&&typeof talk==='function'){
 (function(){
  REP.install({seed:()=>typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,key:a=>typeof STORY!=='undefined'&&STORY.S&&STORY.S.ctx?STORY.S.ctx.key(a):(a.sid||a.name),
   say:(k,l)=>typeof STORY!=='undefined'&&STORY.say&&STORY.S.done.has(k)?STORY.say(k,l,7):l,emit:(t,d)=>OORT.emit&&OORT.emit(t,d)});
  OORT.on('dawn','reputation',()=>REP.dawn(),{order:30});
  OORT.sub('rep.change',e=>{if(e&&e.why)REP.add(e.why,e.mag)});
  OORT.sub('story.deed',e=>{if(!e||!e.kind)return;if(e.kind==='rescuer')REP.add('rescue',e.info&&e.info.mag||1)});
  // generic townsfolk greet with a standing line the first time you speak to them each day (authored cast keep their own greetings)
  const _t=talk;talk=function(a){try{if(a&&a!==(typeof el!=='undefined'?el:null)&&!a.own&&!a.shop&&a.cls==='common'&&typeof exO!=='undefined'&&!(exO&&exO.a===a)&&REP.wantGreet(a)){REP.mark(a);return dlgSay(a,REP.greet(a,a.tk||0))}}catch(e){}return _t(a)};
  if(OORT.save&&OORT.save.register)OORT.save.register('reputation',{version:REP.VER,order:79,save:()=>REP.save(),load:d=>REP.load(d),migrate:{0:d=>REP.migrate[0](d)}});
  window.__REP=REP})()}
