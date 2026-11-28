// ---------- Milestones: soft goals (Forest, 27 Nov 2026: "milestones, never forced") ----------
// A milestone is a thing the town does that is worth a quiet bell: the first temple, the castle, a thousand people. Reaching one
// unlocks a story page, a small gift and (sometimes) a keepsake for the house. Nothing is gated by a milestone and nothing nags:
// no HUD counter, no failing a milestone, no deadline. They are read from city STATE, never from a day number.
// Randomness: the wording variant is hash(WORLD_SEED, milestone id). No Math.random, no day numbers.
// Behaviour: at most one bell per dawn (extras wait their turn, in act order). On the first look after a load, anything already true is
// marked done silently (a story page, no gift) so an old save never gets a pile of cards or a coin windfall.
// Inline AFTER stories.js, court.js, grain.js, setbacks.js. Hooks only. Under node: module.exports = MILE for milestones.test.js.
// Adoption: milestones.ADOPT.md. Every number is a tuning guess (TG).
const MILE=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:window;
const cfg={on:1,perDawn:1,giftCap:150};   // drips: the biggest gift a milestone may pay
const ENV={};   // override: seed, snap, give(dr,why)->paid, log, say, emit, flag, keep
const safe=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const seed=()=>ENV.seed?ENV.seed():(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126);
function H(...p){let h=(2166136261^(seed()|0))>>>0;const s=p.join('|');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
 h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;h=Math.imul(h,3266489917)>>>0;h^=h>>>16;return(h>>>0)/4294967296}
const num=(v,d)=>typeof v==='number'&&isFinite(v)?v:(d||0);
// ---- the snapshot: plain data read from the game (tests pass ENV.snap) ----
function snap(){if(ENV.snap)return ENV.snap();
 const g=name=>safe(()=>eval(name),undefined);
 const agents=g('agents')||[],lots=g('lots')||[],FOUND=g('FOUND')||{done:{},count:0},CASTLE=g('CASTLE'),SETB=g('SETB'),FS=g('FS'),GN=g('__GN'),BZ=g('BZ'),SM=g('SM'),EC=g('EC');
 const done=lots.filter(l=>l.done),kindN=k=>done.filter(l=>l.kind===k).length;
 const cs=safe(()=>CASTLE.state.stages||CASTLE.state.opened||{},{}),castleOpen=Object.keys(cs).filter(k=>cs[k]).length;
 return{pop:agents.length,houses:done.filter(l=>/hall|house|dome/.test(String(l.kind||'house'))).length,built:done.length,
  seers:agents.filter(a=>a.cls==='seer').length,wardens:agents.filter(a=>a.cls==='warden').length,
  temple:!!(FOUND.done&&FOUND.done.temple)||done.some(l=>l.found==='temple'),quay:!!(FOUND.done&&FOUND.done.quay),lodge:done.some(l=>l.lodge),
  tower:done.some(l=>l.kind==='great'&&!l.lodge),seersLodge:done.some(l=>l.kind==='tower'),
  windmill:safe(()=>GN.GN.all.some(b=>b.kind==='mill'&&b.on),false),granary:safe(()=>GN.GN.all.some(b=>b.kind==='granary'&&b.on),false),
  market:!!(BZ&&BZ.open),smithy:!!(SM&&SM.arrived),foundational:num(FOUND.count),castleStages:castleOpen,castleDone:safe(()=>CASTLE.state.sites.hall===2&&castleOpen>=6,false),
  festivals:safe(()=>FS.U?FS.U.count:FS.count,0)|0,readings:S.flags.reading|0,harvests:safe(()=>SETB.S.harvest.n,0)|0,
  famineSurvived:safe(()=>SETB.S.stats.relief>0&&!SETB.S.famine.on,false),memorials:safe(()=>SETB.S.mem.length,0)|0,
  chest:safe(()=>EC.chest.v,0),treasuryRich:safe(()=>EC.chest.v>=16*EC.payroll,false)}}
// ---- the book: id, title, act, test, story variants (2), reward {dr, keep} ----
// Acts follow oort-design/narrative-and-quests.md section 3. Gifts are small on purpose: a milestone is a story beat, not a payout.
const pop=n=>s=>s.pop>=n;
const DEFS=[
 {id:'pop.12',title:'Twelve at the table',act:'I',when:pop(12),dr:6,say:['Twelve people now. The shelf holds, and the bell at the gate has stopped sounding lonely.','Twelve of you. Enough for a proper argument about where the well goes.']},
 {id:'house.1',title:'A roof of our own',act:'I',when:s=>s.houses>=1,dr:6,say:['The first house stands finished. Somebody has already hung washing in it.','A house with a door that closes. The shelf has its first real home.']},
 {id:'reading.1',title:'First reading',act:'I',when:s=>s.readings>=1,dr:8,say:['The first reading is written down. Nobody knows yet what it is worth, only that it was true.','Somebody asked the river and wrote down what it said.']},
 {id:'pop.25',title:'A street, not a track',act:'I',when:pop(25),dr:8,say:['Twenty-five. The path between the houses has been walked flat.','Twenty-five people, and the footpath has opinions of its own.']},
 {id:'mill.1',title:'Sails turning',act:'II',when:s=>s.windmill,dr:10,keep:'mill.sail',say:['The windmill turns. Flour, then bread, then a town that eats on time.','Sails up and catching the wind. The bakers look relieved.']},
 {id:'granary.1',title:'A full barn is a quiet town',act:'II',when:s=>s.granary,dr:10,say:['The granary is roofed. Bad harvests will be smaller problems now.','Grain keeps behind a good roof. Folk breathe out.']},
 {id:'pop.50',title:'Fifty',act:'II',when:pop(50),dr:12,say:['Fifty people. There are strangers now who do not know each other\'s names, and that is how a town begins.','Fifty. The market stalls would not look foolish.']},
 {id:'market.1',title:'The market opens',act:'II',when:s=>s.market,dr:12,keep:'market.token',say:['The market is open. Prices have started to argue with each other.','Stalls, a crowd, a fair price found by shouting.']},
 {id:'festival.1',title:'The first festival',act:'II',when:s=>s.festivals>=1,dr:12,keep:'festival.ribbon',say:['The first festival. Lanterns, loud music, bread given away without counting.','A feast day at last. Even the quarry went quiet for it.']},
 {id:'harvest.1',title:'The first harvest in',act:'II',when:s=>s.harvests>=1,dr:12,say:['The first harvest is in, good or thin, and it is ours.','One growing year, start to finish. The fields know their way now.']},
 {id:'smithy.1',title:'The first forge',act:'II',when:s=>s.smithy,dr:15,keep:'forge.horseshoe',say:['A smith has set up. The town can now make what it used to import.','Hammer on iron. A new sound for the shelf.']},
 {id:'pop.100',title:'A hundred',act:'III',when:pop(100),dr:20,say:['One hundred people. The first time the ledger needs a second page.','A hundred of you walking the paths. The wear shows from the cliff.']},
 {id:'quay.1',title:'Boats at the Quay',act:'III',when:s=>s.quay,dr:15,keep:'quay.buoy',say:['The Fishers\' Quay is finished. The cove has a front door.','Boats can tie up. The sea is a neighbour now.']},
 {id:'temple.1',title:'The Temple of the Rising Water',act:'III',when:s=>s.temple,dr:30,keep:'temple.lamp',say:['The Temple of the Rising Water is finished. The river has somewhere to be listened to.','Stone, water and a roof: the one temple, and it is done.']},
 {id:'seerslodge.1',title:'Seers\' Lodge',act:'III',when:s=>s.seersLodge,dr:15,say:['The Seers\' Lodge stands. Readings now have a home.','A lodge for the people who read the river.']},
 {id:'pop.250',title:'Two hundred and fifty',act:'III',when:pop(250),dr:30,say:['Two hundred and fifty. Somewhere below, the river has noticed.','A quarter of a thousand. The town needs a longer name.']},
 {id:'lodge.1',title:'The Pale Lodge',act:'IV',when:s=>s.lodge,dr:30,say:['The Crown has a house in Oort. The hill above has started to watch.','The Pale Lodge is up. The kingdom knows your address.']},
 {id:'tower.1',title:'The Great Diviner Tower',act:'IV',when:s=>s.tower,dr:60,keep:'tower.brass',say:['The Great Diviner Tower is finished. You can see it from the lowlands.','Tall enough to cast a shadow on the whole shelf.']},
 {id:'castle.1',title:'The castle breaks ground',act:'IV',when:s=>s.castleStages>=1,dr:30,say:['The castle works have begun on the hill.','First stones laid on the hill. The Crown means to stay.']},
 {id:'pop.500',title:'Five hundred',act:'IV',when:pop(500),dr:50,say:['Five hundred people. Whole streets you have never walked.','Half a thousand. The town no longer needs you to know it.']},
 {id:'castle.2',title:'The castle stands',act:'IV',when:s=>s.castleDone,dr:80,keep:'castle.banner',say:['The castle is done. The hill and the shelf finally look like one place.','Walls, hall and gate. The kingdom has a seat.']},
 {id:'lean.1',title:'Through the lean days',act:'II',when:s=>s.famineSurvived,dr:10,say:['The lean days passed. People will tell it as a story later, and make it worse.','Bread is back on the tables. Nobody has forgotten the empty ones.']},
 {id:'memorial.1',title:'A name on the wall',act:'III',when:s=>s.memorials>=1,dr:0,say:['The town keeps a memorial for someone it lost. That is also what a town is.','A first name on the memorial. The town remembers.']},
 {id:'pop.1000',title:'A thousand people',act:'V',when:pop(1000),dr:100,keep:'city.charter',say:['A thousand people walk Oort. Whoever walks into the Diviners\' Gate now arrives at a city.','One thousand. The river has company.']},
 {id:'rich.1',title:'A Chest worth its lock',act:'V',when:s=>s.treasuryRich,dr:0,say:['The Crown Chest runs deep. The Steward has begun to speak of reserves.','Coin enough to be careful with. A lovely problem.']}];
const BYID={};for(const d of DEFS)BYID[d.id]=d;
// ---- state ----
let S={done:{},queue:[],flags:{},fresh:1};   // done: id -> story variant index; queue: ids reached but not yet announced; fresh: first look after a load pending
const fresh=()=>({done:{},queue:[],flags:{},fresh:1});
const logIt=t=>{try{if(ENV.log)ENV.log(t);else if(typeof log==='function')log(t)}catch(e){}};
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else if(typeof OORT!=='undefined'&&OORT&&OORT.emit)OORT.emit(n,p)}catch(e){}};
const variant=d=>Math.floor(H('milestone',d.id)*d.say.length);
function give(d){const dr=Math.max(0,Math.min(cfg.giftCap,d.dr|0));if(!dr)return 0;
 try{if(ENV.give)return ENV.give(dr,d.title)||0;return typeof pay==='function'&&typeof EC!=='undefined'&&EC?Math.round(pay(EC.chest,EC.player,dr*DR,d.title)/DR):0}catch(e){return 0}}
function ring(d,quiet){S.done[d.id]=variant(d);
 if(quiet){emit('milestone.reached',{id:d.id,title:d.title,act:d.act,quiet:1});return}
 const paid=give(d),txt=d.say[S.done[d.id]];
 logIt(`<b>${d.title}.</b> ${txt}`+(paid?` <span style="opacity:.75">A gift from the Chest: ${paid} dr.</span>`:''));
 try{if(ENV.say)ENV.say(`<b>${d.title}</b><br>${txt}`);else if(typeof say==='function')say('',`<b>${d.title}</b><br>${txt}`,7)}catch(e){}
 if(d.keep)emit('milestone.keepsake',{id:d.id,keep:d.keep});
 try{if(ENV.flag)ENV.flag('ms.'+d.id);else if(typeof FLAGS!=='undefined')FLAGS['ms.'+d.id]=1}catch(e){}
 emit('milestone.reached',{id:d.id,title:d.title,act:d.act,gift:paid,keep:d.keep||null})}
// ---- the check: state only. Call at dawn (and it is cheap enough to call from events) ----
function check(){if(!cfg.on)return[];const s=snap(),hit=[];
 for(const d of DEFS){if(S.done[d.id]!=null||S.queue.includes(d.id))continue;if(safe(()=>d.when(s),false))hit.push(d)}
 if(S.fresh){S.fresh=0;for(const d of hit)ring(d,true);return[]}                     // after a load: silent catch-up, no gifts
 for(const d of hit)S.queue.push(d.id);
 const out=[];while(S.queue.length&&out.length<cfg.perDawn){const d=BYID[S.queue.shift()];if(d&&S.done[d.id]==null){ring(d,false);out.push(d.id)}}
 return out}
// ---- reading side: for the Steward's ledger (a Goals tab) and the journal ----
function list(){return DEFS.map(d=>({id:d.id,title:d.title,act:d.act,done:S.done[d.id]!=null,text:S.done[d.id]!=null?d.say[S.done[d.id]]:'',keep:d.keep||null}))}
function view(){const l=list(),n=l.filter(x=>x.done).length;return{done:n,total:l.length,next:l.filter(x=>!x.done).slice(0,3),list:l}}
function save(){return{v:1,done:Object.assign({},S.done),queue:S.queue.slice(),flags:Object.assign({},S.flags)}}
function load(d){S=fresh();if(!d)return;S.done=Object.assign({},d.done||{});S.queue=(d.queue||[]).filter(id=>BYID[id]&&S.done[id]==null);S.flags=Object.assign({},d.flags||{});S.fresh=0}
function reset(){S=fresh()}
// reading and festival counts come from events when the game has no counter of its own
function note(k){S.flags[k]=(S.flags[k]|0)+1}
function install(OORTX){const O=OORTX||(typeof OORT!=='undefined'?OORT:null);if(!O)return;
 O.on('dawn','milestones',()=>{check()},{order:80});
 for(const ev of['divine.read','reading.logged','tutorial.firstReading'])O.sub(ev,()=>note('reading'));
 O.sub('save.resumed',()=>{S.fresh=1});
 if(O.save&&O.save.register)O.save.register('milestones',{version:1,order:62,save,load})}
const API={cfg,ENV,DEFS,BYID,S:()=>S,check,list,view,save,load,reset,note,install,snap,variant,H};
G.MILE=API;
return API})();
if(typeof module!=='undefined'&&module.exports)module.exports=MILE;
