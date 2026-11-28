// stories.js: generated townsfolk earn a story. Notable deeds promote a generated person (a.cls 'common', no own persona) to a
// persona (a.pn) with a seeded personal story, one of 5,760 speech voices, a greeting, idle lines and one short graph.
// No random calls and no day numbers: every choice is hash(seed, person key, salt). Node-testable; wiring at the bottom runs in the game closure.
const STORY=(function(){
'use strict';
const D=typeof require!=='undefined'?require('./stories.data.js'):window.STORIES_DATA,V=typeof require!=='undefined'?require('./stories.voices.js'):window.STORIES_VOICES;
const cfg={on:1,tone:'mixed',need:4,chance:.55,cap:30,gap:90,scan:3,serviceDays:6,bigPrice:100,minGap:90,queueCap:12,maxExtra:2,voiceOn:1};
const S={t:0,scan:0,seed:20261126,ctx:null,score:new Map(),svc:new Map(),done:new Map(),queue:[],last:-1e9,stat:{deeds:0,promoted:0,skipped:0}};
const strH=s=>{s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const hsh=(...a)=>{let h=2166136261;for(const x of a){h^=typeof x==='string'?strH(x):x|0;h=Math.imul(h^h>>>15,2246822519);h^=h>>>13}h=Math.imul(h^h>>>16,3266489917);h^=h>>>15;return(h>>>0)/4294967296};
const seed=()=>S.ctx&&S.ctx.seed?S.ctx.seed():S.seed;
const pickI=(n,...salt)=>Math.min(n-1,hsh(seed(),...salt)*n|0);
const KINDS=D.KINDS,KIND_IDS=Object.keys(KINDS);
// ---------- voices ----------
function voiceOf(key){const i=pickI(V.ARCH.length,key,'va'),q=pickI(V.QUIRK.length,key,'vq'),d=pickI(V.ADDR.length,key,'vd');return{arch:i,quirk:q,addr:d,id:i+'.'+q+'.'+d,name:V.ARCH[i][0]+(V.QUIRK[q]!=='none'?', '+V.QUIRK[q]:'')+', says "'+V.ADDR[d]+'"'}}
const lc=s=>/^(I |I'|[A-Z]{2})/.test(s)?s:s[0].toLowerCase()+s.slice(1);
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
function say(key,text,salt){if(!cfg.voiceOn||!text)return text;const v=voiceOf(key),A=V.ARCH[v.arch],mode=A[1],H=(k)=>hsh(seed(),key,'vs',salt|0,k);let s=text;
 for(const[f,t]of A[4]){if(H('sw'+f)<.5)s=s.replace(new RegExp('\\b'+f+'\\b','i'),m=>m[0]===m[0].toUpperCase()?cap(t):t)}
 if(mode==='formal')s=s.replace(/\b(I'm|I am)\b/g,'I am').replace(/\bdon't\b/gi,'do not').replace(/\bcan't\b/gi,'cannot').replace(/\bisn't\b/g,'is not').replace(/\bI've\b/g,'I have');
 else if(mode==='clip')s=s.replace(/, (and |but |so )?/g,(m)=>'. ').replace(/\. ([a-z])/g,(m,c)=>'. '+c.toUpperCase());
 else if(mode==='ramble'&&H('r')<.6)s=s.replace(/\. ([A-Z])/,(m,c)=>'. And, well, '+c.toLowerCase()).replace(/^(\w+)/,'$1');
 else if(mode==='bold'&&H('b')<.5)s=s.replace(/\.$/,'!');
 else if(mode==='soft'&&H('so')<.4&&!/^(Um|Oh|Mm|Hm)/.test(s))s='I think '+lc(s);
 const q=V.QUIRK[v.quirk],QT=V.QUIRKTXT[q];
 if(q==='trail'&&H('q')<.6)s=s.replace(/\.$/,'...');
 else if(q==='echoQ'&&H('q')<.5)s=s+' '+QT;
 else if(q==='yousee'&&H('q')<.5)s=s.replace(/\. ([A-Z])/,(m,c)=>', '+QT+'. '+c);
 else if(q==='count'&&H('q')<.4)s=s+' '+QT+'.';
 else if(q==='sorry'&&H('q')<.5)s='Sorry. '+s;
 else if(q==='river'&&H('q')<.5)s=s.replace(/\.$/,', '+QT+'.');
 else if(q==='throat'&&H('q')<.5)s='Ahem. '+s;
 else if(q==='hum'&&H('q')<.5)s='Hm hm. '+s;
 else if(q==='repeat'&&H('q')<.5){const w=s.split(/\s+/);const l=w[w.length-1].replace(/[.!?]+$/,'');if(l.length>3)s=s.replace(/[.!?]*$/,'')+', '+l+'.'}
 if(H('ad')<.35){const ad=V.ADDR[v.addr];s=s.replace(/^([^,.!?]{3,30})([,.!?])/,(m,a,p)=>p===','?a+', '+ad+',':a+p+' '+cap(ad)+',')}
 if(H('o')<.55&&!/^(Um|Oh|Mm|Hm|Sorry|Ahem|Squawk)/.test(s)){const o=A[2][pickI(A[2].length,key,'op',salt|0)];s=o+' '+(/^[A-Z]{2}|^I[ ']/.test(s)?s:lc(s))}
 if(H('c')<.45){const c=A[3][pickI(A[3].length,key,'cl',salt|0)];s=s.replace(/\s*$/,' ')+c}
 return s.replace(/\.\.\.\.+/g,'...').replace(/\s+/g,' ').replace(/,\s*,/g,',').trim()}
// ---------- builder ----------
function toneFor(key){if(cfg.tone==='w'||cfg.tone==='y'||cfg.tone==='p')return cfg.tone;return D.TONES[pickI(3,key,'tone')]}
function fillSlots(s,k,P){const kin=P.other||D.FILL.kin[pickI(D.FILL.kin.length,k,'kin')],habit=D.FILL.habit[pickI(D.FILL.habit.length,k,'habit')];
 s=s.replace(/\{first\}/g,P.first).replace(/\{job\}/g,P.job).replace(/\{home\}/g,P.home).replace(/\{kin\}/g,kin).replace(/\{habit\}/g,habit).replace(/\{thing\}/g,'it');
 return s.replace(/(^|[.!?] )([a-z])/g,(m,a,c)=>a+c.toUpperCase())}
function build(P){// P: {key,name,job,home,kind,tone,extra:[kinds],other}  -> persona (pure)
 const key=P.key,tone=P.tone||toneFor(key),first=(P.name||'Neighbour').split(/\s+/)[0],job=P.job||'neighbour',home=P.home||'the lanes',Q={key,first,job,home,other:P.other};
 const tpl=D.T[P.kind][tone],pk=(arr,s)=>arr[pickI(arr.length,key,'t'+P.kind+s)],f=(s,salt)=>say(key,fillSlots(s,key,Q),salt);
 const idle=tpl.idle.map((l,i)=>f(l,i+1)),greet=f(pk(tpl.greet,'g'),20),open=f(pk(tpl.open,'o'),21);
 const lines=idle.map(l=>['idle',l]);const extra=(P.extra||[]).filter(k=>D.T[k]&&k!==P.kind).slice(0,cfg.maxExtra);
 for(const k of extra){const t2=D.T[k][tone];lines.push(['idle',f(t2.idle[pickI(t2.idle.length,key,'x'+k)],30+KIND_IDS.indexOf(k))])}
 const ask=tpl.ask.map((a,i)=>[a[0],f(a[1],40+i)]);
 const g={id:'STY-'+key,start:'s',nodes:{s:{s:open,o:[[ask[0][0],'a'],[ask[1][0],'b']]},a:{s:ask[0][1]},b:{s:ask[1][1]}}};
 const v=voiceOf(key);
 return{id:'gen_'+key,file:'stories',name:P.name,trade:job,greet,lines,barks:idle.slice(),ex:[],graphs:[g],generated:1,
  story:{kind:P.kind,tone,voice:v.id,voiceName:v.name,extra,home,job,label:KINDS[P.kind].label,summary:cap(P.name)+' '+KINDS[P.kind].w+'.',props:homeProps(P.kind)}}}
// keepsakes that enterable homes can show (interiors thread reads a.pn.story.props)
const PROPS={service:['worn tool roll','long-handled mallet on the wall'],house:['door key on a hook','swept doorstep broom'],trade:['first finished piece on the shelf','apprentice apron'],
 rescuer:['coil of rope by the door','small thank-you loaf'],rescued:['bolted shutter, now propped open','warden lantern gift'],loss:['second cup on the table','folded cloth on the bed'],
 haggle:['tally stick','old coin scale'],bigtrade:['ledger on the table','stack of crates'],shortage:['extra sack in the corner','jar of preserves'],festival:['festival garland','lantern kept from the night']};
function homeProps(k){return PROPS[k]||[]}
// ---------- notable deeds ----------
const keyOf=a=>S.ctx&&S.ctx.key?S.ctx.key(a):(a&&(a.sid||a.name))||String(a);
const eligible=a=>a&&S.ctx&&(S.ctx.isGenerated?S.ctx.isGenerated(a):a.cls==='common'&&!a.own&&!(a.pn&&a.pn.generated));
function deed(a,kind,info){if(!cfg.on||!KINDS[kind]||!S.ctx)return 0;info=info||{};const key=typeof a==='string'?a:keyOf(a);
 const prom=S.done.get(key);if(prom){addExtra(key,kind,a);return 2}
 if(typeof a!=='string'&&!eligible(a))return 0;S.stat.deeds++;
 const sc=S.score.get(key)||{pts:0,n:0,kinds:[],best:null,other:null};sc.n++;const w=KINDS[kind].weight*(info.mag||1);sc.pts+=w;if(!sc.kinds.includes(kind))sc.kinds.push(kind);
 if(!sc.best||w>=sc.best[1])sc.best=[kind,w];if(info.other)sc.other=info.other;if(typeof a!=='string')sc.a=a;S.score.set(key,sc);if(S.score.size>400){const k0=S.score.keys().next().value;S.score.delete(k0)}
 const strong=KINDS[kind].weight>=4||sc.pts>=cfg.need;if(!strong)return 1;
 if(!(KINDS[kind].weight>=4)&&hsh(seed(),key,'gate',sc.n)>=cfg.chance){S.stat.skipped++;return 1}
 if(!S.queue.includes(key)&&S.queue.length<cfg.queueCap)S.queue.push(key);return 3}
function addExtra(key,kind,a){const st=S.done.get(key);if(!st||st.kind===kind||st.extra.includes(kind)||st.extra.length>=cfg.maxExtra)return;st.extra.push(kind);const ag=a&&typeof a!=='string'?a:findAgent(key);if(ag)apply(ag,st)}
function findAgent(key){if(!S.ctx||!S.ctx.people)return null;for(const a of S.ctx.people())if(keyOf(a)===key)return a;return null}
function record(key,a){const sc=S.score.get(key);if(!sc)return null;const k=sc.best[0];return{key,kind:k,extra:sc.kinds.filter(x=>x!==k).slice(0,cfg.maxExtra),name:S.ctx.name?S.ctx.name(a):a.name,job:S.ctx.job?S.ctx.job(a):a.job||'',home:S.ctx.home?S.ctx.home(a):'',other:sc.other||null,tone:toneFor(key),at:Math.round(S.t)}}
function apply(a,st){const p=build(st);a.pn=p;a.own=1;if(st.job&&!a.title)a.title=st.job;a.tk=0;if(S.ctx.onPromote)S.ctx.onPromote(a,p,st);return p}
function promote(a,rec){const key=typeof a==='string'?a:keyOf(a);if(S.done.has(key))return null;const ag=typeof a==='string'?findAgent(key):a;if(!ag||S.done.size>=cfg.cap)return null;
 const st=rec||record(key,ag);if(!st)return null;S.done.set(key,st);S.stat.promoted++;S.score.delete(key);return apply(ag,st)}
function promoteQueue(){if(!S.queue.length||S.t-S.last<cfg.minGap||S.done.size>=cfg.cap)return;S.queue.sort((x,y)=>(S.score.get(y)?.pts||0)-(S.score.get(x)?.pts||0));
 while(S.queue.length){const key=S.queue.shift(),sc=S.score.get(key);const ag=sc&&sc.a&&eligible(sc.a)?sc.a:findAgent(key);if(!ag)continue;if(promote(ag)){S.last=S.t;return}}}
function tick(dt){if(!cfg.on||!S.ctx)return;S.t+=dt;S.scan-=dt;if(S.scan>0)return;const step=cfg.scan-S.scan;S.scan=cfg.scan;
 const e=S.ctx.env?S.ctx.env():{dayLen:480},need=cfg.serviceDays*(e.dayLen||480),ppl=S.ctx.people?S.ctx.people():[];
 for(const a of ppl){if(!eligible(a)||!(S.ctx.working?S.ctx.working(a):a.job))continue;const k=keyOf(a),v=(S.svc.get(k)||0)+step;if(v>=need){S.svc.delete(k);deed(a,'service')}else{S.svc.set(k,v);if(S.svc.size>400)S.svc.delete(S.svc.keys().next().value)}}
 promoteQueue()}
function info(a){const k=typeof a==='string'?a:keyOf(a),st=S.done.get(k);return st?{...st,voice:voiceOf(k)}:null}
// ---------- bonds (promoted townsfolk only) ----------
// A bond is a slow friendship with one promoted person: points from talking (once a day), buying, deeds shared, kept promises. Levels: 0 Stranger, 1 Acquaintance,
// 2 Friend, 3 Confidant, 4 Sworn. Each level has bond lines in the person's own voice. Strictly for people in S.done; the crowd has only the town-wide reputation.
const BOND_LV=[['Stranger',0],['Acquaintance',6],['Friend',16],['Confidant',32],['Sworn',55]];
const BOND_ACTS={talk:1,buy:1.5,gift:4,haggle:.5,help:5,promise_kept:6,promise_broken:-8,rescue:8,festival:2};
const BOND_CAP=2.5;// points per person per game day from any one act kind (talking cannot be ground)
const B={m:new Map(),day:new Map()};
const bondLv=p=>{let l=0;for(let i=0;i<BOND_LV.length;i++)if(p>=BOND_LV[i][1])l=i;return l};
const BOND_LINES={
 1:{w:['Oh, it is you again. Good.','I know your step now.','You remember me. That is kind.'],y:['Back again. People will talk.','You are becoming a habit. A decent one.','I will not say I missed you. I will say I noticed.'],p:['You again. Fine.','I know you now.','Hello. Sit if you like.']},
 2:{w:['I saved you the warm end of the bench.','Friends should not stand on ceremony. Come in.','It is easier, with you around.'],y:['Friend. I said it. Do not make it strange.','You have earned a second cup. Do not tell the first.','Friend, you look tired. That is advice, not a compliment.'],p:['Friend. Come in.','I trust you. Mostly.','Sit. Tell me how it goes.']},
 3:{w:['I would tell you anything. I think I already have.','You see me plainly. I did not expect to like that.','Whatever you ask, I will weigh it kindly.'],y:['You know too much about me. I accept this.','If I vanish, look in the river first. Joke. Mostly.','I trust you with the ugly truths. Use them gently.'],p:['I keep few secrets from you.','Ask me for what you need.','I stand with you.']},
 4:{w:['You have my word, whatever comes.','This town is better with you in it. I am better.','Call, and I come.'],y:['Sworn, then. Do not make me regret the paperwork.','My loyalty is a heavy thing. Carry it well.','I am yours to command. Command sparingly.'],p:['Sworn. I mean it.','My word is yours.','Where you go, I stand.']}};
const BOND_UP={1:'Names carry weight here.',2:'I count you a friend now.',3:'You are one of the few I trust.',4:'I swear myself to your side.'};
function bondOf(a){const k=typeof a==='string'?a:keyOf(a);return B.m.get(k)||0}
function bondLevel(a){return bondLv(bondOf(a))}
function bondAdd(a,kind,mag){const k=typeof a==='string'?a:keyOf(a);if(!S.done.has(k))return 0;const w=BOND_ACTS[kind];if(w==null)return 0;mag=mag==null?1:mag;let amt=w*mag;
 const dk=k+'|'+kind,used=B.day.get(dk)||0;if(amt>0){amt=Math.min(amt,Math.max(0,BOND_CAP*Math.max(1,w/2)-used));if(!amt)return 0;B.day.set(dk,used+amt)}
 const before=bondLv(B.m.get(k)||0),v=Math.max(0,Math.min(100,(B.m.get(k)||0)+amt));B.m.set(k,v);const after=bondLv(v);
 if(after>before){const ag=typeof a==='string'?findAgent(k):a;if(S.ctx&&S.ctx.onBond)S.ctx.onBond(ag,after,bondUpLine(k,after))}return amt}
function bondDawn(){B.day.clear()}
function bondLine(a,visit){const k=typeof a==='string'?a:keyOf(a),lv=bondLv(B.m.get(k)||0),st=S.done.get(k);if(!st||lv<1)return null;const tone=st.tone||'p',pool=BOND_LINES[lv][tone]||BOND_LINES[lv].p;
 return say(k,pool[pickI(pool.length,k,'bl'+lv,visit|0)],90+lv)}
function bondUpLine(k,lv){const st=S.done.get(k);return say(k,BOND_UP[lv]||'',95+lv)}
function bondInfo(a){const k=typeof a==='string'?a:keyOf(a),p=B.m.get(k)||0,l=bondLv(p),n=BOND_LV[l+1];return{points:p,level:l,name:BOND_LV[l][0],next:n?n[1]:null}}
// the player renames a promoted person: the story keeps their key; the persona is rebuilt with the new name (lines read "{first}")
function rename(key,name){const st=S.done.get(key);if(!st)return 0;const nm=String(name||'').slice(0,40);if(!nm)return 0;st.name=nm;const a=findAgent(key);if(a){apply(a,st);a.name=nm}return 1}
// ---------- save, migrate ----------
const VER=2;
function save(){return{v:VER,done:[...S.done.values()].map(s=>({key:s.key,kind:s.kind,extra:s.extra,name:s.name,job:s.job,home:s.home,other:s.other,tone:s.tone,at:s.at})),svc:[...S.svc].slice(0,200).map(([k,v])=>[k,Math.round(v)]),cfgTone:cfg.tone,bonds:[...B.m].filter(([k,v])=>S.done.has(k)&&v>0).slice(0,cfg.cap).map(([k,v])=>[k,Math.round(v*10)/10])}}
// legacy shapes: v0 was a bare array of promoted keys (no stories); v1 is above. Anything else loads empty.
const MIGRATE={1:d=>Object.assign({},d,{v:2,bonds:[]}),0:d=>({v:2,bonds:[],done:(Array.isArray(d)?d:d&&d.ids||[]).filter(x=>typeof x==='string').map(k=>({key:k,kind:'service',extra:[],name:'Neighbour',job:'',home:'',other:null,tone:'p',at:0})),svc:[]})};
function load(d,ver){S.done.clear();S.svc.clear();S.score.clear();S.queue.length=0;if(d==null)return;B.m.clear();B.day.clear();if(Array.isArray(d)||ver===0)d=MIGRATE[0](d);else if(ver===1||d&&d.v===1)d=MIGRATE[1](d);if(!d||typeof d!=='object')return;
 if(['w','y','p','mixed'].includes(d.cfgTone))cfg.tone=d.cfgTone;
 for(const s of Array.isArray(d.done)?d.done.slice(0,cfg.cap):[]){if(!s||typeof s.key!=='string'||!KINDS[s.kind])continue;
  S.done.set(s.key,{key:s.key,kind:s.kind,extra:(Array.isArray(s.extra)?s.extra:[]).filter(k=>KINDS[k]&&k!==s.kind).slice(0,cfg.maxExtra),name:String(s.name||'Neighbour').slice(0,40),job:String(s.job||'').slice(0,30),home:String(s.home||'').slice(0,40),
   other:s.other?String(s.other).slice(0,30):null,tone:['w','y','p'].includes(s.tone)?s.tone:'p',at:+s.at||0})}
 for(const e of Array.isArray(d.bonds)?d.bonds:[])if(Array.isArray(e)&&typeof e[0]==='string'&&S.done.has(e[0])&&isFinite(e[1]))B.m.set(e[0],Math.max(0,Math.min(100,+e[1])));
 for(const e of Array.isArray(d.svc)?d.svc:[])if(Array.isArray(e)&&typeof e[0]==='string'&&isFinite(e[1]))S.svc.set(e[0],Math.max(0,+e[1]))}
// re-attach promoted people after a load (call once agents exist; the game wiring does this on a short timer)
function reattach(){let n=0;for(const[key,st]of S.done){const a=findAgent(key);if(a&&!(a.pn&&a.pn.generated)){apply(a,st);n++}}return n}
function install(ctx){S.ctx=ctx;return STORY}
function reset(){S.t=0;S.scan=0;S.score.clear();S.svc.clear();S.done.clear();S.queue.length=0;S.last=-1e9;S.stat={deeds:0,promoted:0,skipped:0};B.m.clear();B.day.clear()}
const STORY={bond:{add:bondAdd,of:bondOf,level:bondLevel,line:bondLine,info:bondInfo,dawn:bondDawn,LEVELS:BOND_LV,ACTS:BOND_ACTS,map:B},rename,cfg,S,D,V,KINDS,hsh,strH,voiceOf,say,build,deed,promote,tick,info,save,load,migrate:MIGRATE,reattach,install,reset,homeProps,VER,voiceCount:V.count};
return STORY})();
if(typeof module!=='undefined')module.exports=STORY;
// ---- game wiring (inlined after dlg.js, barks.js; skipped under node) ----
if(typeof dlgTick==='function'&&typeof OORT!=='undefined'&&typeof agents!=='undefined'){
 (function(){const RTc=typeof RT!=='undefined'?RT:null;
  STORY.install({seed:()=>typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,
   key:a=>a.sid||a.name||('r'+(a.rtid!=null?a.rtid:agents.indexOf(a))),
   isGenerated:a=>a.cls==='common'&&!a.own&&!(a.pn&&a.pn.generated)&&a!==(typeof el!=='undefined'?el:null),
   name:a=>a.name,job:a=>a.job||(a.cls==='common'?'':a.cls)||'',home:a=>a.homeName||(a.lot&&a.lot.district)||'',
   working:a=>!!a.job&&(!RTc||!RTc.isHidden(a)),people:()=>agents,
   env:()=>({dayLen:typeof DAY!=='undefined'?DAY:480}),
   onBond:(a,lv,line)=>{if(a&&line&&typeof say==='function')setTimeout(()=>{try{say(a.name,line)}catch(e){}},900);if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit('bond.up',{key:a&&(a.sid||a.name),level:lv})},
   onPromote:(a,p)=>{if(typeof BARK!=='undefined'&&BARK.S&&a.pn)a.pn._bk=null;if(a.pn&&a.pn.name)a.name=a.pn.name}});
  OORT.on('frame','stories',dt=>{if(typeof started!=='undefined'&&started)STORY.tick(dt)},{order:76});
  OORT.on('dawn','stories.bonds',()=>STORY.bond.dawn(),{order:77});
  OORT.sub('bond.add',e=>{if(e&&e.a&&e.kind)STORY.bond.add(e.a,e.kind,e.mag)});
  OORT.sub('story.deed',e=>{if(e&&e.a&&e.kind)STORY.deed(e.a,e.kind,e.info)});
  // talking to a promoted person grows the bond (once a day, capped); at Acquaintance or above they sometimes greet you in a bond line
  if(typeof talk==='function'&&typeof dlgSay==='function'){const _t=talk;talk=function(a){try{if(a&&a.pn&&a.pn.generated&&a.own){const k=a.sid||a.name;STORY.bond.add(a,'talk');const lv=STORY.bond.level(a);
    if(lv>=1&&STORY.hsh(STORY.S.ctx.seed(),k,'bg',a.tk||0)<.4&&!(typeof exO!=='undefined'&&exO&&exO.a===a)){a.tk=(a.tk||0)+1;const l=STORY.bond.line(a,a.tk);if(l)return dlgSay(a,l)}}}catch(e){}return _t(a)}}
  // shop deeds: a haggle that earned a discount, and a large purchase, both promote the generated keeper
  if(typeof dlgKey==='function'){const _k=dlgKey;dlgKey=function(i){const e=typeof exO!=='undefined'?exO:null,S0=e&&e.g&&/^SHP/.test(e.g.id)?e.a&&e.a.shop:null,had=S0&&S0.disc,l=e&&e.o&&e.o[i]&&e.o[i][0],r=_k(i);
   if(S0&&l==='Haggle'&&!had&&S0.disc)STORY.deed(e.a,'haggle');return r}}
  if(typeof buy==='function'&&typeof goodPrice==='function'){const _b=buy;buy=function(S1,i){const r=_b(S1,i);try{if(S1&&S1.k){STORY.bond.add(S1.k,'buy');if(goodPrice(S1,i,S1.stock[i][0])>=STORY.cfg.bigPrice)STORY.deed(S1.k,'bigtrade')}}catch(e){}return r}}
  if(OORT.save&&OORT.save.register){OORT.save.register('stories',{version:STORY.VER,order:77,save:()=>STORY.save(),load:d=>{STORY.load(d);setTimeout(()=>STORY.reattach(),1500)},migrate:{0:d=>STORY.migrate[0](d),1:d=>STORY.migrate[1](d)}})}
  window.__STORY=STORY})()}
