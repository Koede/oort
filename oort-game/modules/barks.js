// ---------- barks.js (27 Nov 2026): bark director (H), player memory (I), conversations (J), thinking LOD tiers (C) ----------
// NPC AI build ranks H, I, J, C from routines.ADOPT.md item 6. Adoption steps: barks.ADOPT.md. Lines live in barks.data.js (BKD), and are
// merged with the written dialogue (DLG.barks and each person's own lines). Node-testable: require('./barks.js') gives BARK (pure core).
// Nothing in src/ or build.py is edited; the game wiring at the bottom wraps dlgTick, talk, dlgKey, qStep and wTick, and registers one save section.
//  H  bark director   : one ambient line at a time from people near the player, picked by tags (time, weather, season, flow, job, mood,
//                       festival, recent house, work state, near player, memory). Global gap 7 to 13 s, 90 s per person, no repeat of a
//                       line inside a window of 48 lines (and 6 per person). Choice is hash(seed, person, counter): no Math.random.
//  I  player memory   : per person flags paid, haggled, helped, ignored (0..3 each, last kind, last day). Capped at 160 people (oldest
//                       touch goes first), ignored fades after 8 days. Saved in OORT.save section 'barks'. People bring it up when you
//                       are within 8 m, at most once in 420 s each.
//  J  conversations   : two idle people within 4.5 m of each other, with the player within 14 m, exchange 2 or 3 lines as small speech
//                       bubbles (one at a time), facing each other. Gap 25 to 45 s, 180 s per person, no chat repeats in the last 10.
//  C  thinking LOD    : tier 0 (to 40 m) full, tier 1 (to 120 m) coarse, tier 2 beyond dormant. The director and chats only ever look at
//                       tier 0. thinkStep(a,dt) lets the civilian sim tick tier 1 every 2nd frame and tier 2 every 4th frame with the
//                       dt that was skipped added back. It reads lodperson's a.lz (it never draws or hides anything) and does not
//                       duplicate lodperson's render tiers: lodperson decides what is DRAWN, this decides how often it THINKS.
const BARK=(function(){
const D=typeof BKD!=='undefined'?BKD:require('./barks.data.js');
// ============================ knobs (all tuning guesses) ============================
const cfg={on:1,hear:18,dyMax:9,gapMin:7,gapJit:6,personCd:90,recent:48,personRecent:6,own:2,
 chatOn:1,chatHear:14,chatRange:4.5,chatGapMin:25,chatGapJit:20,chatPersonCd:180,chatRecent:10,
 memOn:1,memNear:8,memCd:420,memCap:160,memForget:8,memMax:3,ignoreWait:25,
 R_FULL:40,R_COARSE:120,lodThink:1,takeOver:1,scan:.5};
const TW={mem:6,state:5,job:3,festival:3,recent:3,mood:2,flow:2,weather:2,season:2,near:2,time:1};
const SEASON=['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'];
const S={ctx:null,t:0,day:0,n:0,scan:0,nextBark:4,nextChat:12,recent:[],recentChat:[],bub:[],chat:null,mem:new Map,seq:0,pend:new Map,fest:{id:null,t:-1e9},items:null,stat:{barks:0,chats:0,skipped:0},drawn:0};
const R_=new WeakMap;
// ============================ seeded hash (same as routines.js) ============================
const hsh=(a,b,c,d)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b)^Math.imul((d|0)+13,0xc2b2ae35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const strH=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
const seedOf=()=>S.ctx&&S.ctx.seed?S.ctx.seed()|0:20261126;
const keyOf=a=>S.ctx&&S.ctx.key?S.ctx.key(a):(a.pn&&a.pn.id)||a.name||('r'+a.rtid);
const R=a=>{let r=R_.get(a);if(!r){r={tier:0,d:0,cd:0,cc:0,last:[],c:hsh(seedOf(),strH(keyOf(a)),3)*4|0,acc:0};R_.set(a,r)}return r};
// ============================ lines ============================
// item: {t:text,g:[tags],own:0|1,id:string}. Static items come from barks.data.js; importDlg() adds the written dialogue.
function compile(){const it=[];for(const[g,t]of D.barks)it.push({t,g,own:0});return it}
S.items=compile();
const AMB={'amb:child':['job:child'],'amb:elder':['job:elder'],'amb:house_complete':['recent:house'],'bark:work':['job:worker'],'bark:house_complete':['recent:house'],'bark:house':['recent:house'],
 'bark:hungry':['mood:hungry'],'bark:ladder':['state:ladder'],'bark:brick':['state:brick'],'bark:hod':['state:hod'],'bark:shortage:stone':['state:short:stone'],'bark:shortage:timber':['state:short:timber'],'amb:player':['near:player']};
function mapTag(k){if(AMB[k])return AMB[k];let m=/^amb:(time|weather|flow):(\w+)$/.exec(k);if(m)return[m[1]+':'+m[2]];if(k==='idle')return[];
 m=/^(time|weather|flow):(\w+)$/.exec(k);if(m)return[k];if(k==='hungry')return['mood:hungry'];if(/^shortage:/.test(k))return['state:short:'+k.slice(9)];if(k==='house_complete')return['recent:house'];return null}
// merge the written dialogue (dialogue.json: barks [[file,tag,text]]) once; persons' own lines are mapped on the fly in ownItems()
function importDlg(dlg){if(!dlg||!dlg.barks||S.imp)return 0;S.imp=1;let n=0;const seen=new Set(S.items.map(x=>x.t));
 for(const b of dlg.barks){const g=mapTag(b[1]);if(!g||b[1]==='bark:mishap'||seen.has(b[2]))continue;seen.add(b[2]);S.items.push({t:b[2],g,own:0});n++}return n}
function ownItems(a){const p=a.pn;if(!p)return[];const c=p._bk;if(c)return c;const out=[];
 for(const l of p.lines||[]){const g=mapTag(l[0]);if(g)out.push({t:l[1],g,own:1})}for(const s of p.barks||[])out.push({t:s,g:[],own:1});p._bk=out;return out}
// ============================ context tags ============================
const timeOf=h=>h>=21||h<5?'night':h<9?'dawn':h<17?'day':'dusk';
const weatherOf=e=>e.snow?'snow':e.rain>.3?'rain':e.fog?'fog':e.wind?'wind':'clear';
function moodOf(a,e,key){const h=e.hour;if(e.hungry)return'hungry';if(h>=21||h<5)return'tired';if(e.rain>.5)return'damp';if(e.festivalOn)return'merry';if(e.flow==='torrent')return'uneasy';
 const r=hsh(seedOf(),strH(key),11);return r<.34?'cheerful':r<.6?'grumpy':'dreamy'}
function jobOf(a){return a.kid?'child':a.old?'elder':a.job||a.cls||'common'}
function memTag(key){const m=S.mem.get(key);if(!m)return null;if(m.i&&S.day-m.d>cfg.memForget&&!m.p&&!m.h&&!m.H){S.mem.delete(key);return null}
 const k=m.L==='i'&&S.day-m.d>cfg.memForget?(m.H?'H':m.p?'p':m.h?'h':null):m.L;return k?'mem:'+({p:'paid',h:'haggled',H:'helped',i:'ignored'})[k]:null}
function tagsFor(a,e,d,key,chat){const t=['time:'+timeOf(e.hour),'weather:'+weatherOf(e),'season:'+e.season,'flow:'+e.flow,'job:'+jobOf(a),'mood:'+moodOf(a,e,key)];
 if(e.festivalOn)t.push('festival:on');else if(e.festivalRecent)t.push('festival:recent');if(e.recentHouse)t.push('recent:house');
 if(S.ctx.extra){const x=S.ctx.extra(a);if(x)for(const g of x)t.push(g)}
 if(!chat){if(d<6)t.push('near:player');if(cfg.memOn&&d<=cfg.memNear){const m=memTag(key);if(m&&S.t>=(R(a).cc||0))t.push(m)}}
 return t}
const wOf=g=>{if(!g.length)return .4;let w=1;for(const x of g)w+=TW[x.slice(0,x.indexOf(':'))]||1;return w};
// pick a line for person a: tags ANDed, no repeats in the windows, weight by specificity, own lines count double
function pickLine(a,tags,ownOnly){const set=new Set(tags),key=keyOf(a),r=R(a),pool=[],gl=S.recent,loc=r.last;
 const add=list=>{for(const x of list){if(!x.g.every(g=>set.has(g)))continue;pool.push(x)}};
 if(!ownOnly)add(S.items);add(ownItems(a));if(!pool.length)return null;
 let c=pool.filter(x=>!gl.includes(x.t)&&!loc.includes(x.t));
 if(!c.length)return null;
 let tot=0;const w=c.map(x=>{const v=wOf(x.g)*(x.own?cfg.own:1);tot+=v;return v});let q=hsh(seedOf(),strH(key),S.n++,7)*tot,i=0;while(i<c.length-1&&q>=w[i]){q-=w[i];i++}
 return c[i]}
const remember=(a,line)=>{S.recent.push(line.t);if(S.recent.length>cfg.recent)S.recent.shift();const l=R(a).last;l.push(line.t);if(l.length>cfg.personRecent)l.shift()};
// ============================ I: player memory ============================
const KIND={paid:'p',haggled:'h',helped:'H',ignored:'i'};
function note(who,kind){const k=typeof who==='string'?who:keyOf(who),c=KIND[kind];if(!k||!c)return null;let m=S.mem.get(k);if(!m){m={p:0,h:0,H:0,i:0,d:S.day|0,L:c,q:0};
  if(S.mem.size>=cfg.memCap){let ok=null,oq=1e18;for(const[kk,v]of S.mem)if(v.q<oq){oq=v.q;ok=kk}if(ok!==null)S.mem.delete(ok)}S.mem.set(k,m)}
 if(c==='i'&&S.t-(m.ti||-1e9)<200)return m;if(c==='i')m.ti=S.t;m[c]=Math.min(cfg.memMax,m[c]+1);if(c!=='i'||!(m.p||m.h||m.H))m.L=c;m.d=S.day|0;m.q=++S.seq;S.pend.delete(k);if(c==='H'||c==='p')m.i=0;return m}
const mem=who=>{const m=S.mem.get(typeof who==='string'?who:keyOf(who));return m?{paid:m.p,haggled:m.h,helped:m.H,ignored:m.i,last:m.L,day:m.d}:null};
// player spoke to a (talk()): not ignored any more
function talked(a){const k=keyOf(a);S.pend.delete(k)}
function memSave(){const o=[];for(const[k,m]of S.mem)o.push([k,m.p,m.h,m.H,m.i,m.d,m.L,m.q]);o.sort((x,y)=>x[7]-y[7]);return{mem:o.slice(-cfg.memCap)}}
function memLoad(d){S.mem.clear();S.seq=0;if(!d||!Array.isArray(d.mem))return;for(const r of d.mem.slice(-cfg.memCap)){if(!Array.isArray(r)||typeof r[0]!=='string')continue;const n=x=>Math.max(0,Math.min(cfg.memMax,x|0));
  S.mem.set(r[0],{p:n(r[1]),h:n(r[2]),H:n(r[3]),i:n(r[4]),d:r[5]|0,L:'phHi'.includes(r[6])?r[6]:'p',q:S.seq=Math.max(S.seq,r[7]|0)+0})}}
// ============================ C: thinking LOD ============================
const tierOf=d=>d<=cfg.R_FULL?0:d<=cfg.R_COARSE?1:2;
// civilian sim throttle. Returns the dt to run the wrapped tick with (0 = skip this frame). Tier 0 and anyone busy/talking: every frame.
function thinkStep(a,dt){if(!cfg.lodThink||!cfg.on)return dt;const r=R(a);if(r.tier===0||S.ctx&&S.ctx.busy&&S.ctx.busy(a)){const d=r.acc+dt;r.acc=0;return d}
 r.acc+=dt;const k=r.tier===1?2:4;r.c=(r.c+1)%k;if(r.c!==0)return 0;const d=Math.min(r.acc,.25);r.acc=0;return d}
function refreshTiers(pl,people){let c=[0,0,0];for(const a of people){const r=R(a);r.d=Math.hypot(a.x-pl.x,a.z-pl.z);r.tier=tierOf(r.d);c[r.tier]++}S.stat.tiers=c}
// ============================ bubbles ============================
const dur=t=>Math.max(4.5,t.length*.06);
function showBubble(a,text,kind,secs){S.bub=S.bub.filter(b=>b.a!==a);S.bub.push({a,text,kind,age:0,dur:secs||dur(text)})}
function bubbleTick(dt){let ch=0;for(const b of S.bub){b.age+=dt}const n=S.bub.length;S.bub=S.bub.filter(b=>b.age<b.dur);
 if((S.bub.length||n||S.drawn)&&S.ctx.draw){S.ctx.draw(S.bub);S.drawn=S.bub.length}}
// ============================ H: bark director ============================
function barkStep(e,pl,people){if(S.t<S.nextBark||S.chat||S.bub.some(b=>b.kind==='bark'))return;const c=[];
 for(const a of people){const r=R(a);if(r.tier!==0||r.cd>S.t||r.d>cfg.hear||Math.abs((a.y||0)-(pl.y||0))>cfg.dyMax)continue;if(S.ctx.hidden&&S.ctx.hidden(a)||S.ctx.busy&&S.ctx.busy(a))continue;c.push(a)}
 if(!c.length)return;c.sort((x,y)=>R(x).d-R(y).d);const top=c.slice(0,3);const a=top[hsh(seedOf(),S.n++,17)*top.length|0],r=R(a),key=keyOf(a),own=S.ctx.ownOnly&&S.ctx.ownOnly(a);
 const tags=tagsFor(a,e,r.d,key,false);let line=pickLine(a,tags,own);
 if(!line){r.cd=S.t+20;S.stat.skipped++;return}
 remember(a,line);r.cd=S.t+cfg.personCd;S.nextBark=S.t+cfg.gapMin+hsh(seedOf(),S.n++,19)*cfg.gapJit;
 if(line.g.some(g=>g.startsWith('mem:')))r.cc=S.t+cfg.memCd;
 if(r.d<6&&!S.pend.has(key)&&S.ctx.ignorable!==0)S.pend.set(key,{until:S.t+cfg.ignoreWait});
 showBubble(a,line.t,'bark');S.stat.barks++;if(S.ctx.onBark)S.ctx.onBark(a,line.t)}
function pendTick(){for(const[k,v]of S.pend)if(S.t>=v.until){S.pend.delete(k);note(k,'ignored')}}
// ============================ J: conversations ============================
const isIdle=a=>S.ctx.idle?S.ctx.idle(a):!(a.path&&a.path.length)&&!(a.mv>.15);
function chatStep(e,pl,people){const C=S.chat;
 if(C){const A=C.p[0],B=C.p[1],bad=x=>S.ctx.hidden&&S.ctx.hidden(x)||S.ctx.busy&&S.ctx.busy(x)||!isIdle(x),dp=Math.hypot(A.x-pl.x,A.z-pl.z);
  if(bad(A)||bad(B)||dp>cfg.chatHear+4){S.chat=null;S.bub=S.bub.filter(b=>b.kind!=='chat');S.nextChat=S.t+cfg.chatGapMin;return}
  if(S.t>=C.next){if(C.i>=C.lines.length){S.chat=null;S.nextChat=S.t+cfg.chatGapMin+hsh(seedOf(),S.n++,23)*cfg.chatGapJit;return}
   const ln=C.lines[C.i++],sp=C.p[ln[0]];const secs=Math.max(3,ln[1].length*.06)+.3;showBubble(sp,ln[1],'chat',secs);C.next=S.t+secs+.2}
  return}
 if(!cfg.chatOn||S.t<S.nextChat||S.bub.some(b=>b.kind==='bark'))return;
 const c=[];for(const a of people){const r=R(a);if(r.tier!==0||r.d>cfg.chatHear||r.cc2>S.t||Math.abs((a.y||0)-(pl.y||0))>cfg.dyMax)continue;if(S.ctx.hidden&&S.ctx.hidden(a)||S.ctx.busy&&S.ctx.busy(a)||!isIdle(a))continue;if(S.ctx.chatOk&&!S.ctx.chatOk(a))continue;c.push(a)}
 if(c.length<2)return;const pairs=[];for(let i=0;i<c.length;i++)for(let j=i+1;j<c.length;j++){const dd=Math.hypot(c[i].x-c[j].x,c[i].z-c[j].z);if(dd<=cfg.chatRange&&Math.abs((c[i].y||0)-(c[j].y||0))<2.5)pairs.push([c[i],c[j],dd])}
 if(!pairs.length)return;pairs.sort((x,y)=>x[2]-y[2]);const P=pairs.slice(0,8),pr=P[hsh(seedOf(),S.n++,29)*P.length|0];
 const kA=keyOf(pr[0]),kB=keyOf(pr[1]),tA=tagsFor(pr[0],e,99,kA,true),tB=tagsFor(pr[1],e,99,kB,true),U=new Set(tA.concat(tB));
 let pool=D.chats.filter(x=>x.tags.every(g=>U.has(g))&&!S.recentChat.includes(x.id));if(!pool.length)pool=D.chats.filter(x=>x.tags.length===0&&!S.recentChat.slice(-4).includes(x.id));
 if(!pool.length){S.nextChat=S.t+10;return}
 let tot=0;const w=pool.map(x=>{const v=x.tags.length?3+x.tags.length*2:1;tot+=v;return v});let q=hsh(seedOf(),strH(kA+kB),S.n++,31)*tot,i=0;while(i<pool.length-1&&q>=w[i]){q-=w[i];i++}
 const ch=pool[i];let p=pr.slice(0,2);
 // speaker 0 is the person who has the first job tag the chat asks for (c18: farmer says it, baker answers)
 const jt=ch.tags.filter(g=>g.startsWith('job:'));if(jt.length){const has=(x,g)=>g==='job:'+jobOf(x);const f=p.findIndex(x=>has(x,jt[0]));if(f===1)p=[p[1],p[0]]}
 else if(hsh(seedOf(),strH(kA+kB),S.n,37)<.5)p=[p[1],p[0]];
 S.chat={p,lines:ch.lines,i:0,next:S.t,id:ch.id};S.recentChat.push(ch.id);if(S.recentChat.length>cfg.chatRecent)S.recentChat.shift();
 for(const x of p){R(x).cc2=S.t+cfg.chatPersonCd}S.stat.chats++;if(S.ctx.face){S.ctx.face(p[0],p[1]);S.ctx.face(p[1],p[0])}}
// ============================ driver ============================
function tick(dt){const c=S.ctx;if(!c||!cfg.on)return;S.t+=dt;bubbleTick(dt);S.scan-=dt;if(S.scan>0)return;S.scan=cfg.scan;
 const e=c.env(),pl=c.player(),people=c.people();S.day=e.day|0;
 if(e.festivalOn){S.fest.id=e.festivalId||'on';S.fest.t=S.t}e.festivalRecent=!e.festivalOn&&S.fest.id!==null&&S.t-S.fest.t<e.dayLen*2;
 refreshTiers(pl,people);pendTick();chatStep(e,pl,people);barkStep(e,pl,people)}
function install(ctx){S.ctx=ctx;if(ctx.dlg)importDlg(ctx.dlg);return BARK}
function reset(){S.t=0;S.n=0;S.scan=0;S.nextBark=4;S.nextChat=12;S.recent=[];S.recentChat=[];S.bub=[];S.chat=null;S.mem.clear();S.pend.clear();S.seq=0;S.fest={id:null,t:-1e9};S.stat={barks:0,chats:0,skipped:0}}
const BARK={SEASON,cfg,S,D,hsh,strH,install,tick,pickLine,tagsFor,importDlg,ownItems,note,mem,talked,memSave,memLoad,tierOf,thinkStep,refreshTiers,showBubble,reset,jobOf,moodOf,timeOf,KIND};
return BARK})();
if(typeof module!=='undefined')module.exports=BARK;
// ---- game wiring (only when inlined in the game closure after dlg.js and the other modules; skipped under node) ----
if(typeof dlgTick==='function'&&typeof OORT!=='undefined'&&typeof agents!=='undefined'&&typeof cam!=='undefined'){
 (function(){const RTc=typeof RT!=='undefined'?RT:null,pool=[];
  const mk=()=>{const b=document.createElement('div');b.style.cssText='position:fixed;z-index:1;transform:translate(-50%,-100%);max-width:240px;font-size:12.5px;line-height:1.3;background:var(--panel);padding:4px 9px;border-radius:10px;pointer-events:none;text-align:center;border-bottom:2px solid var(--cyan)';b.hidden=true;document.body.appendChild(b);return b};
  const wx=()=>OORT.weather||{},fs=()=>OORT.festival||{};
  BARK.install({seed:()=>typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,dlg:typeof DLG!=='undefined'?DLG:null,
   key:a=>a.pn&&a.pn.id||a.name||('r'+(a.rtid!=null?a.rtid:agents.indexOf(a))),
   env:()=>{const w=wx(),f=fs(),T=dlgTrig(typeof el!=='undefined'?el:agents[0]),M=OORT.seasons&&OORT.seasons.u?OORT.seasons.u.month:4;
    return{hour:dayF*24,day:typeof day!=='undefined'?day:0,dayLen:typeof DAY!=='undefined'?DAY:480,rain:w.rain||0,snow:!!w.snow,fog:/fog|mist/.test(w.name||''),wind:(w.gust||0)>.5,season:BARK.SEASON[M%12]||'spring',
     flow:STEP[step(omen.f)].toLowerCase(),hungry:!!hungry,festivalOn:!!f.on,festivalId:f.cur&&f.cur.id,recentHouse:T.includes('house_complete')}},
   player:()=>PL,people:()=>agents.filter(a=>a!==el||el.mode==='follow'),
   hidden:a=>a.qin===1||(RTc&&RTc.isHidden(a)),
   busy:a=>a.talk>nowT||!!(a.dlgA&&a.qh)||a.mode==='tour',
   ownOnly:a=>a===el,
   idle:a=>!(a.path&&a.path.length)&&!(a.mv>.15)&&!a.climb&&!(a.carry&&a.carry.visible)&&(a.cls!=='worker'&&!a.job||a.st==='idle'||a.st==='rest'),
   chatOk:a=>a!==el&&a.cls!=='queen'&&a.cls!=='guide',
   face:(a,b)=>{a.face=Math.atan2(b.x-a.x,b.z-a.z)},
   onBark:(a,t)=>{a.talk=nowT+3000},
   extra:a=>{const t=[],L=a.lot;if(a.climb)t.push('state:ladder');else if(a.st==='place')t.push('state:brick');else if(a.carry&&a.carry.visible)t.push('state:hod');
    if(L&&L.wait&&a.st==='back')t.push('state:short:'+(L.wait==='st'?'stone':'timber'));const c=window.__CL&&window.__CL.tags&&window.__CL.tags(a);if(c)for(const g of c)t.push(g);return t},
   draw:list=>{for(let i=0;i<Math.max(list.length,pool.length);i++){const b=list[i];let d=pool[i];if(!b){if(d)d.hidden=true;continue}if(!d)d=pool[i]=mk();
     v3.set(b.a.x,b.a.y+2.5,b.a.z).project(cam);const vis=v3.z<1&&Math.abs(v3.x)<1.1&&Math.abs(v3.y)<1.1;d.hidden=!vis;if(d.textContent!==b.text)d.textContent=b.text;
     d.style.left=(v3.x*.5+.5)*innerWidth+'px';d.style.top=(-v3.y*.5+.5)*innerHeight+'px';d.style.opacity=b.kind==='chat'?.92:1;d.style.fontStyle=b.kind==='chat'?'italic':'normal'}}});
  OORT.on('frame','barks',dt=>{if(typeof started!=='undefined'&&started)BARK.tick(dt)},{order:75});
  // take over the ambient barks dlgTick used to pick (it still moves its own bubble; its picker is starved). dlg.js API: dlgTick, barkT.
  const _dt=dlgTick;dlgTick=function(dt){if(BARK.cfg.takeOver&&BARK.cfg.on)barkT=1e9;return _dt(dt)};
  // player memory hooks: dlg.js talk(a) and dlgKey(i) (shop graph picks), qst.js qStep(id,a) (a step done with a person)
  if(typeof talk==='function'){const _t=talk;talk=function(a){if(a&&a.x!==undefined)BARK.talked(a);return _t(a)}}
  if(typeof dlgKey==='function'){const _k=dlgKey;dlgKey=function(i){const e=typeof exO!=='undefined'?exO:null;if(e&&e.o&&e.o[i]&&e.g&&/^SHP/.test(e.g.id)&&e.a){const l=e.o[i][0];if(l==='Haggle')BARK.note(e.a,'haggled');else if(l==='Buy one')BARK.note(e.a,'paid')}return _k(i)}}
  if(typeof qStep==='function'){const _q=qStep;qStep=function(id,a){const r=_q(id,a);if(a&&a.x!==undefined&&a!==el)BARK.note(a,'helped');return r}}
  if(typeof wTick==='function'){const _w=wTick;wTick=function(a,dt){const d=BARK.thinkStep(a,dt);if(d>0)return _w(a,d)}}
  if(OORT.save&&OORT.save.register)OORT.save.register('barks',{version:1,order:75,save:()=>BARK.memSave(),load:d=>{BARK.memLoad(d)}});
  window.__BARK=BARK})()}
