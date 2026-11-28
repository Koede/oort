// backgrounds.js: the player's background, chosen at the start of a new game.
// Each background gives flavour lines (townsfolk recognise where you came from) and a small starting edge.
// The edge is capped and applied once, at the start. A background never gates anything: no content is locked by it.
// Seeded only: every pick is hash(seed, background id, salt). No unseeded random calls, no day numbers. Node-testable. Writing has no dashes.
const BG=(function(){
'use strict';
const VER=1;
// caps on the starting edge. Purse is in drips (dr). Multipliers are kept within 5 percent either way.
const CAP={purse:40,mult:.05};
// edge keys: purse (dr added to the Chest at start), buildSpeed, carrySpeed, haggle (bargaining, multiplier), forecast (how clear the Seers read the sky, added to sureness)
const DATA=[
 {id:'plain',name:'Plain settler',blurb:'Came up the road with a sack and good boots. Nothing more to say about it.',note:'No starting edge. Ordinary, and that is fine.',edge:{},
  lines:{recognise:['You have the look of someone who came up the road with nothing. Good. Nothing to undo.','Plain start, plain hands. The lane needs both.'],
   haggle:['I will not pretend I know the prices. Tell me yours.','You haggle like someone who has not decided yet. That is honest.'],
   build:['A house with your own hands. Plain, and it stands.','Nothing fancy, but it will keep the rain out.']}},
 {id:'quarrier',name:'Quarry child',blurb:'Grew up under the cliff quarries. Knows which rock splits clean and which one only pretends.',note:'Stone sets a little quicker under your hands (3 percent faster building).',edge:{buildSpeed:.03},
  lines:{recognise:['You grew up under the quarries, did you not? You still look at rock as if it owes you money.','Quarry dust in your collar. My uncle worked that face too.'],
   haggle:['Cliff ashlar is cheaper than river stone, and you know it. Do not make me say it twice.','You talk about stone like a man talks about his mother. Careful, that buys you nothing.'],
   build:['Good joints. Somebody taught you to cut with the grain.','That wall will outlive both of us.']}},
 {id:'ferry',name:'Ferry hand',blurb:'Raised on the river crossing. Owes the water a few coins and a sense of balance.',note:'Starts with 20 dr more in the Chest.',edge:{purse:20},
  lines:{recognise:['A ferry hand. I can always tell by the way you stand on uneven ground.','You crossed at the ford, did you not? I saw you come in wet.'],
   haggle:['Ferry rates are fair. Your price is not, but I like the nerve.','Name a figure and I will tell you how far the river carries it.'],
   build:['Built on the water side, I see. Keep the footings wet and they hold.','The stones sit true. Somebody has been on a barge.']}},
 {id:'seer',name:"Seer's apprentice",blurb:'Learned to read the sky from the Seers. Knows the blue flame is real and says so.',note:'The Seers forecast a little clearer for you (sureness +5 percent). Magic here is open, not hidden.',edge:{forecast:.05},
  lines:{recognise:['You are one of the Seers\' people, are you not? The sky has been talking to you all morning.','You read the flame like it is a letter. I am glad someone here still does.'],
   haggle:['The Seers say the market will turn Thursday. Do not argue with the flame.','You want the honest price? The sky says it is a little lower than you hoped.'],
   build:['The Seers would call that a good stand. The flame is pleased, if flames can be.','The Tower will see this wall before the rain does. Good.']}},
 {id:'drover',name:'Drover from the Far Road',blurb:'Spent years walking carts and mules up the Far Road. Knows every hitch and grudge.',note:'Carts and mules move 5 percent quicker for you.',edge:{carrySpeed:.05},
  lines:{recognise:['You drove mules on the Far Road, did you not? You still walk like a man who is waiting for a hill.','I can smell the Far Road on you. Dust and patience.'],
   haggle:['The mule disagrees with your price, but the mule always does.','Tell the seller a drover is standing here. They will go quiet.'],
   build:['Cart lanes next, I hope. The mules will thank you.','Good, solid. Nothing here that a mule could knock down.']}},
 {id:'clerk',name:"Tithe clerk's child",blurb:'Grew up beside the tithe table, counting everything, including what people did not mean to say.',note:'Bargaining is a little sharper for you (5 percent).',edge:{haggle:.05},
  lines:{recognise:['A tithe clerk\'s child. You have the look of someone who counts the bread before it is baked.','I know your sort. You will tell me the total before I finish the sum.'],
   haggle:['I have written that down, of course. Every word of it.','Your figure is wrong by two coins. I will let you keep one.'],
   build:['Costs and labour both come out right. I checked.','That is a building I could put in a ledger with pride.']}}
];
const BY={}; for(const b of DATA)BY[b.id]=b;
const DEFAULT='plain';
const S={id:DEFAULT,ctx:null,seed:20261127};
const strH=s=>{s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const hsh=(...a)=>{let h=2166136261;for(const x of a){h^=typeof x==='string'?strH(x):x|0;h=Math.imul(h^h>>>15,2246822519);h^=h>>>13}h=Math.imul(h^h>>>16,3266489917);h^=h>>>15;return(h>>>0)/4294967296};
const seed=()=>S.ctx&&S.ctx.seed?S.ctx.seed():S.seed;
const clampM=x=>Math.max(-CAP.mult,Math.min(CAP.mult,x));
function valid(id){return typeof id==='string'&&Object.prototype.hasOwnProperty.call(BY,id)}
// the choice at the start of a new game. Unknown ids fall back to the plain settler; nothing else is ever refused.
function pick(id){S.id=valid(id)?id:DEFAULT;if(S.ctx&&S.ctx.emit)try{S.ctx.emit('background.pick',{id:S.id})}catch(e){}return S.id}
function current(){return S.id}
function get(id){return BY[valid(id)?id:S.id]}
// the list for the new-game card: no lines, no edge numbers, just what the card needs to show
function list(){return DATA.map(b=>({id:b.id,name:b.name,blurb:b.blurb,note:b.note}))}
// the starting edge, clamped to the caps. A plain copy: callers may not change the data.
function edges(id){const b=get(id),e=b.edge,o={};
 if(e.purse!=null)o.purse=Math.max(0,Math.min(CAP.purse,e.purse));
 for(const k of['buildSpeed','carrySpeed','haggle'])if(e[k]!=null)o[k]=clampM(e[k]);
 if(e.forecast!=null)o.forecast=Math.max(0,Math.min(CAP.mult,e.forecast));
 return o}
// a flavour line for the current background in one context. key (for example a person's key) varies the pick per person.
// Returns null when the background has no line for that context, so callers can simply skip it.
function line(context,key){const b=get(),pool=b.lines&&b.lines[context];if(!pool||!pool.length)return null;
 return pool[Math.floor(hsh(seed(),b.id,context,key==null?'':String(key))*pool.length)%pool.length]}
// how many lines a background has, per context (used by tests and the QA sweep)
function count(context){return DATA.reduce((n,b)=>n+(b.lines[context]?b.lines[context].length:0),0)}
// ---------- save, migrate ----------
// section 'background' v1: {v, id}. No section (old games) loads as the plain settler.
function save(){return{v:VER,id:S.id}}
const MIGRATE={0:d=>({v:1,id:typeof d==='string'?d:d&&typeof d.id==='string'?d.id:DEFAULT})};
function load(d,ver){if(d==null||typeof d!=='object'&&typeof d!=='string'){S.id=DEFAULT;return}
 if(typeof d==='string'||ver===0)d=MIGRATE[0](d);
 S.id=valid(d.id)?d.id:DEFAULT}
function install(ctx){S.ctx=ctx;return BG}
function reset(){S.id=DEFAULT}
const BG={VER,CAP,DATA,DEFAULT,pick,current,get,list,edges,line,count,save,load,migrate:MIGRATE,install,reset,valid,hsh,get value(){return S.id}};
if(typeof module!=='undefined'&&module.exports)module.exports=BG;
return BG})();
