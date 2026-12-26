// ---------- NPC daily routines: sleep, work, eat, market, pray, social, home (NPC AI design B3; Content: NPC Schedules and Traits v1.0) ----------
// One self-contained module. Inlined inside the game closure (after grain.js, ore.js and the other modules that wrap jTick) it declares RT;
// under node it is module.exports (pure part, used by routines.test.js). Adoption: routines.ADOPT.md. Nothing in src/ or build.py is edited.
//
// What it does (schedule-spine, design npc-ai.md sections 3 to 6):
//  1. The 9 class tables x 4 templates (A standard, B early, C split, D rest or festival) are compiled below from the Notion page.
//  2. Each person gets a seeded template, 2 or 3 traits and a home door, all pure functions of hash(worldSeed, personId, ...).
//  3. Once per game hour (staggered by up to half an hour per person) the slot resolver runs: schedule row, trait time shifts,
//     interrupts in strict priority Torrent > Hunger > Rain > Festival, then a small utility nudge on FREE slots only.
//  4. A task machine walks the person to the place, then dwells (sleep hides them indoors, pray and meals sit, social drifts about).
//  5. Civilians are driven through the wTick wrapper. Workers (builders, quarriers, farmers...) are driven by jTick/bTick wrappers that take
//     the worker only while the slot is NOT 'work'; on a work slot the game's own job code runs untouched.
// Every number is a tuning guess (TG). No Math.random and no day-number triggers: the weekly rest day is hash(seed, id, week).
const RT=(function(){
const PI=Math.PI;
// ============================ seeded hash ============================
const hsh=(a,b,c,d)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b)^Math.imul((d|0)+13,0xc2b2ae35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
// ============================ compiled schedule data ============================
// Row syntax: "hours act loc label". Hours "0-5" or "7". Acts: z sleep, w wake, p walk, k work, m meal, r pray, s social, e rest, b browse, x market, f festival.
// Locations: H home, P path, S work site, Y yard, M mill, B bakery, K market, Z plaza, T temple, L library, E lecture steps, W tower, C court, V cave mouth, G gate, N tavern, F field, X workshop, O wardens' post.
const ACT={z:'sleep',w:'wake',p:'walk',k:'work',m:'meal',r:'pray',s:'social',e:'rest',b:'browse',x:'market',f:'festival'};
const LOCN={H:'home',P:'path',S:'work site',Y:'yard',M:'mill',B:'bakery',K:'market',Z:'plaza',T:'temple',L:'library',E:'lecture steps',W:'tower',C:'court',V:'cave mouth',G:'gate',N:'tavern',F:'field',X:'workshop',O:"wardens' post"};
function parse(spec){const out=new Array(24).fill(null);
 for(const part of spec.split(';')){const m=part.trim().match(/^(\d+)(?:-(\d+))?\s+([a-z])\s+([A-Z])(?:\s+(.*))?$/);if(!m)throw new Error('bad schedule row: '+part);
  const a=+m[1],b=m[2]!==undefined?+m[2]:a;for(let h=a;h<=b;h++)out[h]={act:ACT[m[3]],loc:m[4],label:m[5]||''}}
 for(let h=0;h<24;h++)if(!out[h])throw new Error('schedule hour '+h+' missing in: '+spec.slice(0,40));
 return out}
// the common evening and the shared rest-or-festival template D (the Notion D tables differ by one or two cells per class; one shared table is used)
const EVE='18 r T Prayer;19 m H Supper;20 s N Social;21 p H Walk home;22 e H Rest;23 z H';
const D='0-7 z H;8 w H Wake, breakfast;9 p Z Walk to Plaza;10-11 b Z Talk and browse;12 m N Lunch;13-14 x K Market;15-16 e T Quiet at the Still Pool;17 p H Walk home;18 r T Prayer;19 m H Supper;20 f Z Festival or social;21 p H Walk home;22 e H Rest;23 z H';
const TABLES={
 // scholars
 sc:{A:'0-5 z H;6 w H Wake, wash;7 m H Breakfast;8 p L Walk to the library;9 k E Teach class;10-11 k L Copy readings;12 m N Lunch;13 k L Archive;14-15 k W Record readings;16 k E Lecture steps;17 k L Archive;'+EVE.replace('22 e H Rest','22 e H Write at desk'),
     B:'0-4 z H;5 w H Wake, wash;6 m H Breakfast;7 p L Walk to the library;8-9 k L Copy readings;10-11 k E Teach class;12 m N Lunch;13 k L Archive;14-15 k W Record readings;16 k L Archive;17 p H Walk home;'+EVE.replace('22 e H Rest','22 e H Write at desk'),
     C:'0-7 z H;8 w H Wake, breakfast;9 p L Walk to the library;10 k E Teach class;11 k L Archive;12 m N Lunch;13-14 e H Rest;15 p L Walk to the library;16-17 k L Archive;'+EVE.replace('22 e H Rest','22 e H Write at desk'),D},
 // builders
 bld:{A:'0-5 z H;6 w H Wake, wash;7 m H Breakfast;8 p S Walk to site;9-11 k S Lay brick;12 m N Lunch;13-15 k S Lay brick;16 k Y Hod runs;17 p H Walk home;'+EVE,
     B:'0-4 z H;5 w H Wake, wash;6 m H Breakfast;7 p S Walk to site;8-11 k S Lay brick;12 m S Lunch;13-15 k S Lay brick;16 k Y Hod runs;17 r T Prayer;18 m H Supper;19-20 s N Social;21 p H Walk home;22 e H Rest;23 z H',
     C:'0-7 z H;8 w H Wake, breakfast;9 p S Walk to site;10-11 k S Lay brick;12 m N Lunch;13-14 e H Rest;15 p S Walk to site;16-18 k S Lay brick;19 m H Supper;20 s N Social;21 p H Walk home;22 e H Rest;23 z H',D},
 // quarriers, sawyers, cutters
 qs:{A:'0-5 z H;6 w H Wake, breakfast;7 p Y Walk to the quarry;8-9 k Y Cut stone;10-11 k P Haul stone;12 m N Lunch;13-15 k Y Sawpit pairs;16 k Y Stack planks;17 p H Walk home;'+EVE,
     B:'0-4 z H;5 w H Wake, wash;6 p Y Walk to the quarry;7-9 k Y Cut stone;10-11 k P Haul stone;12 m Y Lunch;13-15 k Y Sawpit pairs;16 k Y Stack planks;17 p H Walk home;'+EVE,
     C:'0-6 z H;7 w H Wake, breakfast;8 p Y Walk to the Sawpit;9-11 k Y Saw cypress;12 m N Lunch;13-14 e H Rest;15-16 k P Haul planks;17 k Y Stack planks;'+EVE.slice(EVE.indexOf('18 r')),D},
 // farmers and millers
 fm:{A:'0-5 z H;6 w H Wake, breakfast;7 p F Walk to the field;8-9 k F Tend wheat;10-11 k P Carry sacks;12 m F Lunch;13-14 k M Grind grain;15 k M Sack flour;16 k P Carry flour;17 p H Walk home;'+EVE,
     B:'0-4 z H;5 w H Wake, wash;6 p F Walk to the field;7-9 k F Tend wheat;10-11 k P Carry sacks;12 m F Lunch;13-14 k M Grind grain;15 k M Sack flour;16 k P Carry flour;17 p H Walk home;'+EVE,
     C:'0-6 z H;7 w H Wake, breakfast;8 p F Walk to the field;9-11 k F Tend wheat;12 m N Lunch;13-14 e H Rest;15-16 k M Grind grain;17 k M Sack flour;'+EVE.slice(EVE.indexOf('18 r')),D},
 // bakers (up at 03:00, asleep through the afternoon)
 bk:{A:'0-2 z H;3 w H Wake, wash;4 p B Walk to the bakery;5 k B Fire the oven;6 k B Mix and shape dough;7 k B Open the counter;8-9 k B Sell bread;10 m H Breakfast;11 e H Rest;12 m H Lunch;13-23 z H',
     B:'0-3 z H;4 w H Wake, wash;5 p B Walk to the bakery;6 k B Fire the oven;7 k B Mix and shape dough;8-9 k B Sell bread;10 m H Breakfast;11 e H Rest;12 m H Lunch;13-17 z H;18 r T Prayer;19 m H Supper;20 e H Rest;21-23 z H',
     C:'0-5 z H;6 w H Wake, breakfast;7 p B Walk to the bakery;8-9 k B Bake;10-11 k B Sell bread;12 m N Lunch;13-14 e H Rest;15 p B Walk to the bakery;16-17 k B Mix dough;18 r T Prayer;19 m H Supper;20 s N Social;21 p H Walk home;22-23 z H',D},
 // court
 ct:{A:'0-5 z H;6 w H Wake, wash;7 m H Breakfast;8 p C Walk to Court;9-10 k C Court duty;11 k C Audience;12 m C Lunch;13-14 e H Rest;15-16 k C Audience;17 p H Walk home;18 r T Prayer;19 m C Supper;20 s C Social;21 p H Walk home;22 e H Rest;23 z H',
     B:'0-5 z H;6 w H Wake, wash;7 m H Breakfast;8 p W Walk to the Tower;9-11 k W Tower crown watch;12 m W Lunch;13-14 e H Rest;15-16 k C Court duty;17 p H Walk home;18 r T Prayer;19 m H Supper;20 s C Social;21 p H Walk home;22 e H Rest;23 z H',
     C:'0-6 z H;7 w H Wake, breakfast;8 p C Walk to Court;9-10 k C Court duty;11 k C Audience;12 m C Lunch;13-14 e H Rest;15 k C Court duty;16 k C Audience;17 p H Walk home;18 r T Prayer;19 m C Supper;20 s C Social;21 p H Walk home;22 e H Rest;23 z H',D},
 // wardens
 wd:{A:'0-5 z H;6 w H Wake, wash;7 m H Breakfast;8 p G Walk to the gate;9 k G Gate duty;10-11 k P Patrol;12 m G Lunch;13-14 k V Cave mouth duty;15-16 k P Patrol;17 k G Gate duty;18 r T Prayer;19 m O Supper;20 s N Social;21 p H Walk home;22-23 z H',
     B:'0-5 k P Night patrol;6-7 k G Gate duty;8-9 k V Cave mouth duty;10-11 k P Patrol;12 m G Lunch;13-14 e H Rest;15 k P Patrol;16-17 k G Gate duty;18 r T Prayer;19 m O Supper;20 e H Rest;21-23 z H',
     C:'0-6 z H;7 w H Wake, breakfast;8 p G Walk to the gate;9 k G Gate duty;10-11 k P Patrol;12 m G Lunch;13-14 e H Rest;15 p G Walk to the gate;16-17 k G Gate duty;18 r T Prayer;19 m O Supper;20 s N Social;21 p H Walk home;22-23 z H',D},
 // merchants, artisans, ordinary townsfolk
 mc:{A:'0-6 z H;7 w H Wake, breakfast;8 k K Open stall;9-11 k K Sell;12 m N Lunch;13-16 k K Sell;17 k K Close stall;'+EVE.replace('22 e H Rest','22 e H Count coin'),
     B:'0-5 z H;6 w H Wake, wash;7 m H Breakfast;8-9 k K Open stall;10-11 k X Work;12 m X Lunch;13-14 k X Work;15-16 k K Sell;17 k K Close stall;'+EVE,
     C:'0-7 z H;8 w H Wake, breakfast;9 p X Walk to the workshop;10-11 k X Work;12 m N Lunch;13-14 e H Rest;15-17 k X Work;'+EVE.slice(EVE.indexOf('18 r')),D},
 // children: not in the Notion tables; a simple day of play (TG)
 kid:{A:'0-6 z H;7 w H Wake, breakfast;8 p Z Run to the plaza;9-11 b Z Play;12 m H Lunch;13-15 b K Play at the market;16-17 b Z Play;18 r T Prayer;19 m H Supper;20 e H Rest;21-23 z H'}};
TABLES.kid.B=TABLES.kid.C=TABLES.kid.A;TABLES.kid.D=D;
const SCHED={};for(const c in TABLES){SCHED[c]={};for(const t in TABLES[c])SCHED[c][t]=parse(TABLES[c][t])}
// template weights at spawn (A 55, B 15, C 20; D is the weekly rest day and festival days, not a life template) per class (TG)
const TPLW={sc:[.55,.15,.30],bld:[.55,.25,.20],qs:[.55,.25,.20],fm:[.55,.30,.15],bk:[.60,.30,.10],ct:[.55,.15,.30],wd:[.50,.20,.30],mc:[.55,.15,.30],kid:[1,0,0]};
const OUTDOOR={S:1,Y:1,F:1,P:1,K:1,G:1,V:1};          // work places that rain and Torrent stop
// ============================ traits (30, Notion section 6) ============================
// wake: shifts the morning (-1 an hour earlier), late: shifts the evening, s: score multipliers by candidate key, trig: trigger responses (r = replace, i = ignore)
const TRAITS=[null,
 {n:'Shy',s:{N:.4,Z:.45,bench:2.2,H:1.4},rain:'home'},{n:'Boastful',s:{Z:1.4,K:1.3}},{n:'Superstitious',torrent:'pray'},{n:'Early riser',wake:-1},
 {n:'Night owl',wake:1,late:1,s:{N:1.2}},{n:'Greedy',s:{K:1.5}},{n:'Generous'},{n:'Curious',s:{V:1.8},torrent:'watch'},{n:'Gossipy',s:{N:1.3,K:1.3,Z:1.2}},
 {n:'Pious',s:{T:1.8,bench:1.6},torrent:'pray'},{n:'Cynical',torrent:'ignore'},{n:'Cheerful'},{n:'Grumpy'},{n:'Proud'},{n:'Forgetful'},
 {n:'Nervous',torrent:'home',rain:'home'},{n:'Brave',torrent:'work'},{n:'Stubborn',rain:'ignore'},{n:'Kind'},{n:'Lazy',wake:1,s:{H:1.5}},
 {n:'Hard worker',s:{N:.5,Z:.6,H:.7}},{n:'Romantic',s:{scenic:1.8,Z:1.1}},{n:'Jealous'},{n:'Honest'},{n:'Sly'},{n:'Glutton'},{n:'Melancholic',s:{bench:1.8,scenic:1.4,N:.8}},
 {n:'Musical',s:{Z:1.4,N:1.2}},{n:'Loyal'},{n:'Sceptical of authority',torrent:'ignore'}];
const EXCL={4:5,5:4};
function traitsOf(seed,id){const n=2+(hsh(seed,id,901)<.35?1:0),out=[];for(let k=0;out.length<n&&k<20;k++){const t=1+(hsh(seed,id,910+k)*30|0);if(out.includes(t))continue;if(out.some(o=>EXCL[o]===t))continue;out.push(t)}return out}
const hasTr=(P,name)=>P.traits.some(t=>TRAITS[t].n===name);
function tplOf(seed,id,cls){const w=TPLW[cls]||TPLW.mc,r=hsh(seed,id,950);return r<w[0]?'A':r<w[0]+w[1]?'B':'C'}
// ============================ classes ============================
function classOf(a){if(a.kid)return'kid';const c=a.cls,j=a.job;
 if(c==='seer'||c==='queen'||c==='guide')return null;
 if(c==='worker'){if(!j)return'bld';if(j==='farmer'||j==='miller')return'fm';if(j==='baker')return'bk';if(j==='mason'||j==='porter'||j==='builder')return'bld';return'qs'}
 if(c==='warden')return'wd';if(c==='scholar')return'sc';if(c==='ruler')return'ct';return'mc'}
// ============================ slot resolution (pure) ============================
// P = person {id,seed,cls,tpl,traits,rest(weekday)}, W = world {day,hour,hungry,rain,torrent,festival,fed}, returns {act,loc,label,why,tplUsed}
function rowAt(P,tpl,hour){const tab=SCHED[P.cls]||SCHED.mc,t=tab[tpl]||tab.A;let h=hour;
 for(const k of P.traits){const T=TRAITS[k];if(!T)continue;
  if(T.wake&&hour>=3&&hour<=10)h=(h-T.wake+24)%24;            // early riser reads the row an hour on, lazy and night owl an hour back
  if(T.late&&(hour===22||hour===23)&&P.cls!=='bk')h=(hour-1+24)%24}
 return t[h]}
function resolve(P,W){const hour=W.hour,why=[];let tpl=P.tpl,base;
 const restDay=hsh(P.seed,P.id,977,Math.floor(W.day/7))<1/7;                                // each person rests one day in seven, seeded by week
 if(W.festival){tpl='D';why.push('festival')}else if(restDay&&P.cls!=='bk'&&P.cls!=='kid'){tpl='D';why.push('rest day')}
 const row=rowAt(P,tpl,hour);base={act:row.act,loc:row.loc,label:row.label,why:why[0]||'schedule',tpl};
 const first=(x,w,l)=>{x.why=w;if(l)x.label=l;return x};
 // ---- interrupts: Torrent, then Hunger, then Rain, then Festival (festival is already the template D switch above) ----
 if(W.torrent){const tt=traitTorrent(P);
  if(hour===18&&P.cls!=='wd'&&tt!=='ignore')return first({act:'pray',loc:'T',label:'Prayer, the river is a torrent',tpl},'torrent');
  if(base.act==='work'&&OUTDOOR[base.loc]||base.act==='walk'&&base.loc!=='H'){
   if(tt==='ignore')return base;
   if(tt==='work'&&(P.cls==='bld'||P.cls==='qs'))return first({act:'work',loc:'Y',label:'Working under cover',tpl},'torrent');
   if(tt==='pray')return first({act:'pray',loc:'T',label:'Praying through the torrent',tpl},'torrent');
   if(tt==='watch')return first({act:'idle',loc:'V',label:'Watching the river',tpl},'torrent');
   if(tt==='home'||P.cls==='mc'||P.cls==='kid')return first({act:'rest',loc:'H',label:'Sheltering at home',tpl},'torrent');
   if(P.cls==='wd')return first({act:'work',loc:'G',label:'At the gorge rail',tpl},'torrent');
   if(P.cls==='bld'||P.cls==='qs')return first({act:'work',loc:'Y',label:'Under cover at the yard',tpl},'torrent');
   if(P.cls==='fm')return first({act:'work',loc:'M',label:'Under cover at the mill',tpl},'torrent');
   return first({act:'rest',loc:'H',label:'Sheltering',tpl},'torrent')}
  return base}
 if(W.hungry&&(base.act==='social'||base.act==='browse'||base.act==='market'||base.act==='festival')&&!W.festival)
  return first({act:'meal',loc:P.cls==='bk'?'H':'B',label:'Hungry, to the bakery first',tpl},'hunger');
 if(W.rain&&(base.act==='work'||base.act==='walk')&&OUTDOOR[base.loc]&&P.cls!=='wd'&&!(P.cls==='bk')){
  const rt=traitRain(P);if(rt==='ignore')return base;
  return first({act:'rest',loc:rt==='home'?'H':'N',label:rt==='home'?'Out of the rain at home':'Waiting out the rain',tpl},'rain')}
 // ---- utility nudge on FREE slots only (social, browse, market, evening rest); work, prayer, meals and sleep are protected ----
 if(base.act==='social'||base.act==='browse'||base.act==='market'||base.act==='festival'||(base.act==='rest'&&hour>=20)){
  const alt=nudge(P,W,base);if(alt)return alt}
 return base}
const traitTorrent=P=>{for(const k of P.traits){const t=TRAITS[k].torrent;if(t)return t}return''};
const traitRain=P=>{for(const k of P.traits){const t=TRAITS[k].rain;if(t)return t}return''};
function nudge(P,W,base){
 const tr=key=>P.traits.reduce((m,k)=>m*((TRAITS[k].s&&TRAITS[k].s[key])||1),1),hr=W.hour;
 const C=[{k:'base',loc:base.loc,act:base.act,label:base.label,u:1.0*(base.loc==='N'?tr('N'):base.loc==='Z'?tr('Z'):base.loc==='K'?tr('K'):1)}];
 if(base.act==='social'||base.act==='festival'||base.act==='browse'){
  if(base.loc!=='Z')C.push({k:'Z',loc:'Z',act:base.act==='festival'?'festival':'social',label:'Social at the plaza',u:.6*tr('Z')});
  if(base.loc!=='N'&&!W.festival)C.push({k:'N',loc:'N',act:'social',label:'Social at the tavern',u:.55*tr('N')});
  C.push({k:'H',loc:'H',act:'rest',label:'Staying in tonight',u:(W.tired?.8:.25)*tr('H')});
  C.push({k:'bench',loc:'T',act:'rest',label:'A quiet bench at the Still Pool',u:.3*tr('bench')});
  if(hr>=18&&hr<=21)C.push({k:'scenic',loc:'V',act:'rest',label:'A walk to the cave mouth at dusk',u:.2*tr('scenic')*tr('V')})}
 if(base.act==='market'){C.push({k:'Z',loc:'Z',act:'browse',label:'Browsing at the plaza',u:.5*tr('Z')});C.push({k:'N',loc:'N',act:'social',label:'A cup at the tavern',u:.4*tr('N')})}
 if(base.act==='rest'){C.push({k:'bench',loc:'T',act:'rest',label:'Sitting by the Still Pool',u:.15*tr('bench')});C.push({k:'scenic',loc:'V',act:'rest',label:'Sitting at the cave mouth',u:.12*tr('scenic')*tr('V')})}
 let best=null,bu=-1;for(const c of C){const u=c.u*(1+.15*(c.k==='base'?1:0))+.05*hsh(P.seed,P.id,1000+W.day*24+hr,c.k.charCodeAt(0)+c.k.length);if(u>bu){bu=u;best=c}}
 if(!best||best.k==='base')return null;return{act:best.act,loc:best.loc,label:best.label,why:'utility',tpl:base.tpl}}
// the next hours of the day, to find where a 'walk' row is heading
function nextLoc(P,W,from){for(let k=1;k<=4;k++){const r=resolve(P,Object.assign({},W,{hour:(from+k)%24}));if(r.loc!=='P'&&!(r.act==='walk'))return r.loc}return'H'}
// ============================ person record ============================
function person(seed,id,cls){const P={id,seed,cls,traits:traitsOf(seed,id)};P.tpl=tplOf(seed,id,cls);return P}
// ============================ world, places, task machine (game side) ============================
const cfg={workers:'strict',                  // 'strict' (Notion tables, Forest's choice 27 Nov), 'light' (daylight hours, lunch and night at home) or 'off'
 civilians:true,hide:true,stagger:.5,         // hide: sleepers vanish into their house; stagger: people move up to half an hour off the hour
 stuckSnap:true,stuckFactor:2.5,places:{}};
const R_=new WeakMap();                        // per-agent routine state (never saved; rebuilt from the clock in one hour)
const S={ctx:null,W:{},occ:new Map(),hn:-1,stat:{slots:0,snaps:0,asleep:0},ids:0};
const dayOfT=T=>Math.floor(T)+1;
const seedOf=()=>S.ctx&&S.ctx.seed?S.ctx.seed()|0:20261126;
function resync(){const L=S.ctx&&S.ctx.agents?S.ctx.agents():typeof agents!=='undefined'?agents:[];for(const b of L)if(b.rtid!=null&&b.rtid>=S.ids)S.ids=b.rtid+1}   // R1 H2: ids continue after the highest saved a.rtid, rescanned on every new id (a resume restores agents after the module loads)
function stOf(a){let R=R_.get(a);if(!R){if(a.rtid==null){resync();a.rtid=S.ids++}const c=classOf(a);R={cls:c,P:c?person(seedOf(),a.rtid,c):null,key:-1,slot:null,dest:null,go:0,t:0,hid:0,div:0,dw:0,off:hsh(seedOf(),a.rtid,980)*cfg.stagger,home:null};R_.set(a,R)}return R}
function refreshW(){const c=S.ctx,T=c.T(),W=S.W;if(W.T===T)return W;W.T=T;W.day=dayOfT(T);W.dayF=((T%1)+1)%1;W.hungry=!!(c.hungry&&c.hungry());W.rain=!!(c.rain&&c.rain());W.torrent=!!(c.torrent&&c.torrent());W.festival=!!(c.festival&&c.festival());W.work=c.work?!!c.work():true;return W}
// homes: door points of finished houses, 6 to a house (spec: hall = 6). Fallback is the hamlet green until a house stands.
function homesList(){const c=S.ctx,h=c.homes?c.homes():[];if(h.length!==S.hn){S.hn=h.length;S.occ=new Map()}return h}
function homeFor(a,R){const h=homesList();
 if(R.home&&R.home.k>=0&&R.home.k<h.length)return R.home;
 if(!h.length){const f=S.ctx.fallbackHome?S.ctx.fallbackHome():[7.7,-8.5];const r=2+hsh(seedOf(),a.rtid,31)*7,an=hsh(seedOf(),a.rtid,32)*PI*2;return R.home={k:-1,x:f[0]+Math.cos(an)*r,z:f[1]+Math.sin(an)*r}}
 let bk=0,bo=1e9;for(let t=0;t<3;t++){const k=(hsh(seedOf(),a.rtid,40+t)*h.length)|0,o=S.occ.get(k)||0;if(o<bo){bo=o;bk=k}}
 S.occ.set(bk,(S.occ.get(bk)||0)+1);const d=h[bk];const off=hsh(seedOf(),a.rtid,33)*1.4-.7;return R.home={k:bk,x:d.x+off,z:d.z+off*.6}}
// place resolver: location letter -> point. cfg.places[letter](a,R) overrides; ctx.place(letter,a) comes next; then the built-in fallbacks.
function placeOf(L,a,R,P,W){const ov=cfg.places[L];let p=ov&&ov(a,R);if(p)return p;const c=S.ctx;if(c.place){p=c.place(L,a);if(p)return p}
 if(L==='H')return homeFor(a,R);
 const g=c.where||{};const pick=(k)=>g[k]?(typeof g[k]==='function'?g[k](a):g[k]):null;
 const spread=(x,z,r)=>({x:x+(hsh(seedOf(),a.rtid,50+L.charCodeAt(0))-.5)*2*r,z:z+(hsh(seedOf(),a.rtid,60+L.charCodeAt(0))-.5)*2*r});
 const q=pick(L);if(q)return q.x!==undefined?q:spread(q[0],q[1],2.2);
 const fb={N:'K',L:'Z',E:'Z',O:'G',X:'K',C:'Z',W:'Z',V:'Z',T:'Z'};if(fb[L])return placeOf(fb[L],a,R,P,W);
 if(L==='P'||L==='Z'||L==='K'||L==='G'||L==='S'||L==='Y'||L==='M'||L==='B'||L==='F'){const f=S.ctx.fallbackHome?S.ctx.fallbackHome():[7.7,-8.5];return spread(f[0],f[1],6)}
 return homeFor(a,R)}
// ---- the per-agent decision and walk ----
function decide(a,R,W,key){const hour=((key%24)+24)%24,day=Math.floor(key/24)+1;const w2=Object.assign({},W,{hour,day,tired:hour>=21||hour<4});
 let slot;
 if(R.cls&&R.P.cls!==R.cls)R.P.cls=R.cls;
 if(a.cls==='worker'&&cfg.workers==='light'){slot=lightSlot(a,R,w2)}else slot=resolve(R.P,w2);
 if(cfg.slotHook){const s2=cfg.slotHook(a,R,slot,w2);if(s2)slot=s2}   // routines2.js hook: shopping, household and children overrides (return a slot or null)
 // 'walk' rows head to the next real place
 let L=slot.loc;if(slot.act==='walk'&&L==='P')L=nextLoc(R.P,w2,hour);
 R.slot=slot;R.L=L;R.key=key;R.hour=hour;R.t=0;S.stat.slots++;
 const pt=placeOf(L,a,R,R.P,w2);const mv=!R.dest||Math.hypot(R.dest.x-pt.x,R.dest.z-pt.z)>.4;R.dest=pt;R.go=mv;R.why=slot.why;R.next=0;
 return slot}
// light mode (Forest's other option): workers keep the game's daylight hours; lunch at 12, the night at home
function lightSlot(a,R,W){if(!W.work)return{act:W.hour>=22||W.hour<5?'sleep':'rest',loc:'H',label:'Home for the night',why:'schedule',tpl:'A'};
 if(W.hour===12)return{act:'meal',loc:R.cls==='bk'?'H':R.cls==='fm'?'F':'N',label:'Lunch',why:'schedule',tpl:'A'};
 return{act:'work',loc:'S',label:'Working',why:'schedule',tpl:'A'}}
// Indoors = parked far below the ground. g.visible is NOT used: qol.js lodTick rewrites it every frame, and its far proxy copies g.position.
// moveA is skipped while parked (wiring below), so ground() does not pull the person back up. dlg.js already ignores anyone more than 9 m off the player's height.
const HIDE_Y=-400;
function hideA(a,R){R.hid=1;R.y0=a.y;a.y=HIDE_Y;if(a.g)a.g.position.y=HIDE_Y;S.stat.asleep++}
function wake(a,R){if(R.hid){R.hid=0;const c=S.ctx;a.y=c.hAt?c.hAt(a.x,a.z):R.y0;if(a.g)a.g.position.y=a.y;S.stat.asleep--}a.sit=0}
function tickRoutine(a,dt,R,W){
 const c=S.ctx;
 // hourly decision, staggered per person
 const key=Math.floor(W.T*24-R.off);if(key!==R.key){if(R.hid&&!(R.slot&&R.slot.act==='sleep'))wake(a,R);decide(a,R,W,key);
  if(R.slot.act==='sleep'&&R.dest&&R.go&&Math.hypot(a.x-R.dest.x,a.z-R.dest.z)<1.5)R.go=0}
 const d=R.dest,s=R.slot;if(!d)return;
 if(R.go){a.sit=0;if(R.hid)wake(a,R);
  if(!a.path.length||R.go===1){a.path=c.route(a,d.x,d.z);R.go=2;R.tExp=Math.hypot(a.x-d.x,a.z-d.z)/Math.max(.8,a.sp||2.4)*cfg.stuckFactor+20;R.tw=0}
  R.tw+=dt/(c.timeScale?c.timeScale():1);
  if(!a.path.length){R.go=0;a.swing=0;R.t=0;R.dw=0}
  else if(cfg.stuckSnap&&R.tw>R.tExp&&c.far&&c.far(a)){a.x=d.x;a.z=d.z;a.y=c.hAt?c.hAt(a.x,a.z):a.y;if(a.g)a.g.position.set(a.x,a.y,a.z);a.path=[];R.go=0;S.stat.snaps++}
  return}
 // arrived: dwell
 const act=s.act;
 if(act==='sleep'||act==='inside'){if(!R.hid&&cfg.hide&&a.g)hideA(a,R);a.sit=1;return}
 a.sit=act==='meal'||act==='rest'||act==='pray'?1:0;
 if(act==='pray')a.face=PI;
 R.t-=dt;if(R.t<=0&&(act==='social'||act==='browse'||act==='festival'||act==='idle'||act==='market'||act==='rest'&&R.L==='V')){
  R.t=5+hsh(seedOf(),a.rtid,70+(R.dw++))*9;const r=1.5+hsh(seedOf(),a.rtid,90+R.dw)*2.2,an=hsh(seedOf(),a.rtid,110+R.dw)*PI*2;
  if(act!=='rest'){a.sit=0;a.path=c.route(a,d.x+Math.cos(an)*r,d.z+Math.sin(an)*r)}}}
// workers: take the person only on non-work slots. Returns true when this call handled the agent.
function divert(a,dt){if(cfg.workers==='off'||!S.ctx)return false;const R=stOf(a);if(!R.cls||a.cls!=='worker'||a.rt||a.captain)return false;
 const W=refreshW();if(a.climb&&!R.div)return false;
 const key=Math.floor(W.T*24-R.off);
 if(key!==R.key){decide(a,R,W,key);if(R.div&&R.slot.act==='work')resume(a,R)}
 if(R.slot.act==='work'&&!R.div)return false;
 if(R.slot.act==='work'){return false}
 if(!R.div){R.div=1;R.keep=!!(a.carry&&a.carry.visible)||a.st==='place'||a.st==='haul'||a.st==='bring'||a.st==='fetched'||a.st==='tomill'||a.st==='tobake';R.go=1;a.path=[]}
 tickRoutine(a,dt,R,W);return true}
function resume(a,R){R.div=0;wake(a,R);a.path=[];a.sit=0;R.go=1;
 if(!R.keep){if(a.plot){a.plot.tk=0;a.plot=null}a.st=a.job?'idle':'rest';a.t=0}}
// civilians: replaces wTick for everyone this module covers
function covers(a){if(!cfg.civilians||!S.ctx)return false;if(a.rt||a.captain||a.dlgA&&a.qh||a.mode||a.cls==='worker'||a.cls==='seer'||a.cls==='queen'||a.cls==='guide')return false;return !!classOf(a)}
function tick(a,dt){const R=stOf(a),W=refreshW();tickRoutine(a,dt,R,W)}
// readable description for the hover card, roleOf and the debug view
const isHidden=a=>{const R=R_.get(a);return !!(R&&R.hid)};
function say(a){const R=R_.get(a);if(!R||!R.slot)return'';const s=R.slot,w=R.hid?(s.act==='sleep'&&!s.why.startsWith('alms')?'asleep at home':s.label||'indoors'):(R.go?'on the way: ':'')+(s.label||s.act).toLowerCase();return w+(R.why&&R.why!=='schedule'?' ('+R.why+')':'')}
// ============================ install ============================
// ctx: {T(), seed(), route(a,x,z), homes()->[{x,z}], hungry(), rain(), torrent(), festival(), work(), where:{K,Z,T,...: [x,z] or fn(a)}, far(a), hAt, fallbackHome()}
function install(ctx,hooks){S.ctx=ctx;if(hooks&&hooks.wrap)hooks.wrap(RT);return RT}
const RT={cfg,SCHED,TABLES,TRAITS,ACT,LOCN,hsh,parse,classOf,person,resolve,rowAt,nudge,traitsOf,tplOf,install,resync,divert,resume,covers,tick,say,isHidden,stOf,refreshW,decide,state:S,reset(){S.stat={slots:0,snaps:0,asleep:0};S.occ=new Map();S.hn=-1;S.ids=0;S.idsOk=0}};
return RT})();
if(typeof module!=='undefined')module.exports=RT;
// ---- game wiring (only when inlined in the game closure; skipped under node) ----
if(typeof wTick==='function'&&typeof jTick==='function'&&typeof bTick==='function'&&typeof OORT!=='undefined'){
 RT.install({T:()=>T,seed:()=>typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,route:(a,x,z)=>route(a,x,z),hAt:(x,z)=>hAt(x,z),
  hungry:()=>hungry,work:()=>work,torrent:()=>CAVES.some(c=>step(c.f)===3),
  rain:()=>!!(OORT.weather&&OORT.weather.rain>.5||typeof WX!=='undefined'&&WX&&WX.rain>.5),festival:()=>!!(OORT.festival&&OORT.festival.on),
  far:a=>Math.hypot(a.x-PL.x,a.z-PL.z)>45,timeScale:()=>1,
  homes:()=>lots.filter(l=>l.done&&l.kind==='hall').map(l=>({x:l.x+Math.sin(l.rot)*(l.rad+1.4),z:l.z+Math.cos(l.rot)*(l.rad+1.4)})),
  fallbackHome:()=>[7.7,-8.5],
  where:{K:()=>[0,-66],Z:[0,-40],P:a=>pick(POI),Y:a=>a.job==='sawyer'||a.job==='cutter'?{x:SP.x+(a.rtid%5)-2,z:SP.z+4}:a.job==='quarrier'?{x:QW.x+2+(a.rtid%6),z:QW.z+(a.rtid%9)-4}:{x:MY.x+(a.rtid%5)-2,z:MY.z+4},
   M:[ML.x+3,ML.z+3],B:[BK.x+.5,BK.z+2.6],F:a=>{const p=plots.length?plots[a.rtid%plots.length]:{x:ML.x-20,z:ML.z+30};return[p.x,p.z]},
   S:a=>{const L=a.lot&&!a.lot.done?a.lot:lots.find(l=>l.active&&!l.done);return L?[L.sx,L.sz+1.4]:[MY.x,MY.z+3]},
   T:()=>{const L=lots.find(l=>l.kind==='temple'&&l.done);return L?[L.x+Math.sin(L.rot)*(L.rad+2),L.z+Math.cos(L.rot)*(L.rad+2)]:[-15.4,-9.3]},
   W:[70,-12],V:[73,-4],G:[120,-5],C:()=>{const L=lots.find(l=>l.kind==='great');return L?[L.x,L.z+L.rad+2]:[0,-190]},N:()=>null}});
 const _wT=wTick,_jT=jTick,_bT=bTick,_mA=moveA;
 moveA=function(a,dt){if(RT.isHidden(a))return;return _mA(a,dt)};
 wTick=function(a,dt){if(RT.covers(a))return RT.tick(a,dt);return _wT(a,dt)};
 jTick=function(a,dt){if(RT.divert(a,dt))return;return _jT(a,dt)};
 bTick=function(a,dt){if(RT.divert(a,dt))return;return _bT(a,dt)};
 window.__RT=RT}
