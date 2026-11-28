// ---------- Crowd reactions to big events: festivals gather in the plaza, comets stop heads, raids and fires send people home or away ----------
// Forest, 27 Nov 2026: crowds physically react. Festivals gather people in the plaza, comets make people stop and look up,
// raids send townsfolk indoors, fires and floods send them running, and a demolish draws a few eyes and a small mood shift
// (not reputation). Adoption: crowdevents.ADOPT.md. Nothing in src/ or build.py is edited by this file.
//
// Design rules:
//  - Only events start reactions. Between events the module costs one Map lookup per civilian (covers()).
//  - Every choice (who joins, where they stand, how long they look) is hash(WORLD_SEED, person id, event counter, slot):
//    no Math.random, no day numbers. Timers run on game seconds passed to tick(dt).
//  - Civilians only. Workers stay on the game's own job code (see the ADOPT note for the one extra wrapper).
//  - Reactions are transient and not saved. Saved: the town mood and the event counter.
// Under node it is module.exports (used by crowdevents.test.js). In the game it is the global CE.
const CE=(function(){
const PI=Math.PI;
// seeded hash, same formula as routines.js
const hsh=(a,b,c)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
// every number is a tuning guess (TG)
const cfg={on:1,cap:300,
 gatherShare:.8,gatherR:[3,13],plaza:[0,-40],plazaSeen:110,       // festival: plaza centre (routines 'Z'), ring 3 to 13 m
 gazeSec:[3.2,4.7],gazeShare:.65,gazeR:120,                        // comet: stop and look for the streak (3.2 s) plus jitter
 hideR:80,hideSec:40,raidGate:[120,-5],                            // raid: everyone within 80 m of the north gate goes home
 fleeSec:25,fleeMargin:20,fleeRun:30,highGround:[70,-12],          // fire and flood: run away, or to high ground
 demolishR:30,demolishSec:4,                                       // demolish: witnesses within 30 m glance at the site
 moodStep:{festival:.04,comet:.02,demolish:-.03,raid:-.10,death:-.15,fire:-.06,flood:-.08},
 moodDecay:.002,moodMin:-1,moodMax:1,
 farR:200,                                                         // beyond this from the player, reactions snap to their end point
 cueMax:12};
const S={seed:20261126,ev:0,mood:0,act:new Map(),cues:[],festId:null,ctx:null,stat:{gather:0,gaze:0,hide:0,flee:0,cues:0,demolish:0,events:0}};
const seedOf=()=>S.ctx&&S.ctx.seed?S.ctx.seed()|0:S.seed;
// stable id for people without a routine id: counter in a WeakMap (only used when rtid is missing)
const IDS=new WeakMap();let nid=0;
const idOf=a=>{if(a.rtid!=null)return a.rtid;let v=IDS.get(a);if(v==null){v=++nid;IDS.set(a,v)}return v};
const people=()=>{const c=S.ctx;return c&&c.people?c.people():[]};
const dist=(a,x,z)=>Math.hypot(a.x-x,a.z-z);
const playerAt=()=>{const c=S.ctx;const p=c&&c.player?c.player():null;return p||{x:0,z:0}};
// civilians only, not already in a reaction is checked by the caller
function eligible(a){if(!cfg.on||!S.ctx)return false;if(a.dead||a.captain||a.rt||a.cls==='worker'||a.cls==='seer'||a.cls==='queen'||a.cls==='guide')return false;return true}
function bump(k,n){const st=cfg.moodStep[k]||0;const d=st*Math.min(1+n/20,3);S.mood=Math.max(cfg.moodMin,Math.min(cfg.moodMax,S.mood+d))}
function set(a,kind,o){if(S.act.size>=cfg.cap&&!S.act.has(a))return null;const r=Object.assign({kind,t:0,dur:Infinity,x:a.x,z:a.z,face:null,go:0,key:''},o);S.act.set(a,r);return r}
function release(a){S.act.delete(a);a.sit=0;a.path=[]}
function cue(a,c){if(S.cues.length<cfg.cueMax){S.cues.push({a,cue:c});S.stat.cues++}}
// ---------- events ----------
// name: 'festival.start' {id} | 'festival.end' | 'comet.start' {az} | 'setb.raid' | 'setb.death' {why} | 'fire.start' {x,z,r} | 'flood.start' {x,z,r} | 'lot.demolished' {lot,x,z}
function event(name,p){if(!S.ctx)return 0;S.ev++;S.stat.events++;p=p||{};const n=S.ev;let hit=0;
 switch(name){
  case 'festival.start':{if(S.festId===p.id)break;S.festId=p.id==null?'F':p.id;const P=cfg.plaza;
   for(const a of people()){if(S.act.size>=cfg.cap)break;if(!eligible(a)||S.act.has(a)||dist(a,P[0],P[1])>cfg.plazaSeen)continue;
    const id=idOf(a);if(hsh(seedOf(),id,n*16+1)>cfg.gatherShare)continue;
    const an=hsh(seedOf(),id,n*16+2)*PI*2,r=cfg.gatherR[0]+hsh(seedOf(),id,n*16+3)*(cfg.gatherR[1]-cfg.gatherR[0]);
    const x=P[0]+Math.cos(an)*r,z=P[1]+Math.sin(an)*r;
    set(a,'gather',{x,z,key:'festival',face:Math.atan2(P[0]-x,P[1]-z)});S.stat.gather++;hit++;
    if(hsh(seedOf(),id,n*16+4)<.25)cue(a,'festival')}
   bump('festival',hit);break}
  case 'festival.end':{for(const [a,r] of [...S.act])if(r.kind==='gather'&&r.key==='festival')release(a);S.festId=null;break}
  case 'comet.start':{const pl=playerAt();
   for(const a of people()){if(S.act.size>=cfg.cap)break;if(!eligible(a)||S.act.has(a)||dist(a,pl.x,pl.z)>cfg.gazeR)continue;
    const id=idOf(a);if(hsh(seedOf(),id,n*16+5)>cfg.gazeShare)continue;
    const dur=cfg.gazeSec[0]+hsh(seedOf(),id,n*16+6)*(cfg.gazeSec[1]-cfg.gazeSec[0]);
    const face=p.az!=null?p.az:Math.atan2(pl.x-a.x,pl.z-a.z);
    set(a,'gaze',{dur,face,key:'comet'});S.stat.gaze++;hit++;if(hsh(seedOf(),id,n*16+7)<.2)cue(a,'comet')}
   bump('comet',hit);break}
  case 'setb.raid':case 'setb.death':{if(name==='setb.death'&&p.why!=='raid'){bump('death',1);break}
   const G=cfg.raidGate;
   for(const a of people()){if(S.act.size>=cfg.cap)break;if(!eligible(a)||S.act.has(a)||dist(a,G[0],G[1])>cfg.hideR)continue;
    const h=S.ctx.homeOf?S.ctx.homeOf(a):null;
    set(a,'hide',{x:h?h.x:a.x,z:h?h.z:a.z,dur:cfg.hideSec,key:'raid'});S.stat.hide++;hit++}
   bump(name==='setb.raid'?'raid':'death',hit);break}
  case 'fire.start':case 'flood.start':{const kind=name.split('.')[0];const x=p.x,z=p.z,R=(p.r||10)+(kind==='fire'?cfg.fleeMargin:10);
   const hi=kind==='flood'?(S.ctx.highGround?S.ctx.highGround():cfg.highGround):null;
   for(const a of people()){if(S.act.size>=cfg.cap)break;if(!eligible(a)||S.act.has(a)||dist(a,x,z)>R)continue;
    let tx,tz;if(hi){tx=hi[0];tz=hi[1]}else{let ux=a.x-x,uz=a.z-z;const d=Math.hypot(ux,uz);
     if(d<.5){const an=hsh(seedOf(),idOf(a),n*16+9)*PI*2;ux=Math.cos(an);uz=Math.sin(an)}else{ux/=d;uz/=d}   // on the spot: pick a seeded direction
     tx=a.x+ux*cfg.fleeRun;tz=a.z+uz*cfg.fleeRun}
    set(a,'flee',{x:tx,z:tz,dur:cfg.fleeSec,key:kind});S.stat.flee++;hit++}
   bump(kind,hit);break}
  case 'lot.demolished':{const L=p.lot||{};const x=p.x!=null?p.x:L.x,z=p.z!=null?p.z:L.z;if(x==null)break;
   for(const a of people()){if(S.act.size>=cfg.cap)break;if(!eligible(a)||S.act.has(a)||dist(a,x,z)>cfg.demolishR)continue;
    set(a,'gaze',{dur:cfg.demolishSec,face:Math.atan2(x-a.x,z-a.z),key:'demolish'});S.stat.demolish++;hit++;
    if(hsh(seedOf(),idOf(a),n*16+8)<.3)cue(a,'demolish')}
   bump('demolish',hit);break}
  default:return 0}
 return hit}
// ---------- per-frame ----------
// covers: true when this module owns the civilian's movement right now (wrap wTick outermost)
const covers=a=>!!(S.ctx&&S.act.has(a));
// tick: returns true when it handled the civilian this frame
function tick(a,dt){const r=S.act.get(a);if(!r)return false;const c=S.ctx;r.t+=dt;
 // timed reactions end here; gather lasts until festival.end
 if(r.kind!=='gather'&&r.t>=r.dur){release(a);return false}
 // gaze: stand still and look (comet, demolish)
 if(r.kind==='gaze'){a.path=[];a.sit=0;if(r.face!=null)a.face=r.face;return true}
 // far from the player: snap to the end point, no pathing (detail scaling)
 const pl=playerAt();
 if(dist(a,pl.x,pl.z)>cfg.farR){a.x=r.x;a.z=r.z;a.path=[];a.sit=r.kind==='hide'?1:0;if(r.face!=null)a.face=r.face;return true}
 // walk to the end point (route once, then follow the path)
 const d=dist(a,r.x,r.z);
 if(d>.6){if(!a.path.length||r.go!==2){a.path=c.route(a,r.x,r.z);r.go=2}a.sit=0;return true}
 // arrived: hold the spot (hide sits; gather and flee stand)
 a.path=[];a.sit=r.kind==='hide'?1:0;if(r.face!=null)a.face=r.face;return true}
// readers: drain cues for the bark director (each {a, cue}); the director decides the line
function drain(){const o=S.cues;S.cues=[];return o}
const mood=()=>S.mood;
function frame(dt){if(S.mood===0)return;const d=Math.min(Math.abs(S.mood),cfg.moodDecay*dt);S.mood-=Math.sign(S.mood)*d}
// dropped reactions: called when a person leaves the world (death, leave, demolish of their house)
function forget(a){S.act.delete(a)}
// ---------- save ----------
const VER=1;
function save(){return{v:VER,mood:+S.mood.toFixed(4),ev:S.ev|0}}
function load(d){S.act=new Map();S.cues=[];S.festId=null;if(!d||typeof d!=='object'){S.mood=0;return}
 S.mood=Math.max(cfg.moodMin,Math.min(cfg.moodMax,+d.mood||0));S.ev=(d.ev|0)>0?d.ev|0:0}
const migrate={0:d=>({v:1,mood:0,ev:0})};
function reset(){S.act=new Map();S.cues=[];S.festId=null;S.mood=0;S.ev=0;S.stat={gather:0,gaze:0,hide:0,flee:0,cues:0,demolish:0,events:0}}
function install(ctx){S.ctx=ctx;return CE}
const CE={cfg,S,VER,install,event,covers,tick,drain,mood,frame,forget,save,load,migrate,reset,hsh,idOf,
 active:()=>S.act.size,kindOf:a=>{const r=S.act.get(a);return r?r.kind:null}};
return CE})();
if(typeof module!=='undefined'&&module.exports)module.exports=CE;
