// ---------- hints.js: one-time contextual hints (Forest, Set 6: "one-time contextual hints") ----------
// Each hint shows once per save, as an italic parchment card (toasts.js, hint:true). Hints are not events: they are not in the ledger.
// HINT.show(id) is the only way to show one. Other modules call it when the moment comes. HINT.auto checks a few here.
// Seen hints are saved in a 'hints' section (version 1, order 98). Old saves without it start with nothing seen: that is fine.
// Deterministic. The text is plain and short. Keys named here must match the defaults in settings.js and pads.js.
// Under node: module.exports = HINT for hints.test.js. See hints.ADOPT.md.
var HINT=(function(){
 const CAT={
  walk:'WASD or the arrow keys walk. Hold Shift to run. On a controller, the left stick walks.',
  look:'Drag the mouse to look around. The right stick looks on a controller.',
  use:'Stand close to a person or a building and press E to use it. X does the same on a controller.',
  time:'T changes the speed of time. P pauses. Sleep at home to skip the night.',
  ledger:'L opens the Steward\'s Ledger: the town\'s books, and the causes behind them.',
  map:'M shows a small map with north at the top. It stays hidden until you ask for it.',
  settings:'O opens Settings. You can change keys, text size and more there.',
  toast:'Small notes in the corner are also kept in the Ledger. Only the important ones pop.',
  trail:'J moves the quest trail on to the next task.'
 };
 const IDS=Object.keys(CAT);
 const S={seen:{},on:1,t:0,start:-1,wait:4,dirty:0};
 const CFG={on:1,hintLife:12,gap:3}; // gap: seconds between two hints, so they never stack

 function seen(id){return !!S.seen[id]}
 // show(id) -> true if it was shown now. Unknown or seen ids do nothing.
 function show(id){
  if(!CFG.on||!CAT[id]||S.seen[id])return false;
  S.seen[id]=1;S.dirty++;
  try{
   if(typeof TOAST!=='undefined')TOAST.push(CAT[id],{prio:'info',hint:true,ledger:false,kind:'hint:'+id});
   else if(HINT.onShow)HINT.onShow(id,CAT[id]); // node tests and any host without toasts
  }catch(e){}
  return true;
 }
 function reset(){S.seen={};S.dirty++}
 function count(){return Object.keys(S.seen).length}

 // save: {v:1, seen:[ids]}. load: keep known ids only, ignore junk.
 function save(){return{v:1,seen:IDS.filter(i=>S.seen[i])}}
 function load(d){
  S.seen={};
  if(!d||typeof d!=='object'||!Array.isArray(d.seen))return 0;
  for(const id of d.seen)if(typeof id==='string'&&CAT[id])S.seen[id]=1;
  return count();
 }

 // A few hints that trigger by themselves. Called once per second of game time from the frame loop (browser).
 // Each check is a plain function of what the caller passes, so it can be tested. Only the first 3 seconds of play are timed here.
 const AUTO=[
  {id:'walk',when:(c)=>c.started&&c.t>=4},
  {id:'look',when:(c)=>c.started&&c.t>=10},
  {id:'time',when:(c)=>c.started&&c.t>=90},
  {id:'use',when:(c)=>c.near>0},
  {id:'toast',when:(c)=>c.toasts>0},
  {id:'map',when:(c)=>c.t>=600},
  {id:'ledger',when:(c)=>c.t>=900},
  {id:'settings',when:(c)=>c.t>=1200},
  {id:'trail',when:(c)=>c.quests>0}
 ];
 // tick(dt, ctx): ctx = {started, t (game seconds since start), near (people within reach), toasts, quests}
 // Shows at most one hint per gap, and only the first one whose condition holds, in list order.
 // Time counts only while the game has started, in real seconds of play (dt capped at 1 s per frame).
 function tick(dt,ctx){
  if(!CFG.on||!ctx||!ctx.started)return null;
  S.t+=Math.max(0,Math.min(dt||0,1));
  if(S.t<S.nextAt)return null;
  const c=Object.assign({},ctx,{t:S.t});
  for(const a of AUTO){
   if(S.seen[a.id])continue;
   if(a.when(c)){if(show(a.id)){S.nextAt=S.t+CFG.gap;return a.id}}
  }
  return null;
 }
 S.nextAt=0;

 return {CAT,IDS,CFG,S,seen,show,reset,count,save,load,tick,AUTO};
})();

// Browser wiring (inside the game closure only).
if(typeof OORT!=='undefined'&&OORT&&OORT.on){
 try{
  if(OORT.save&&OORT.save.register)OORT.save.register('hints',{version:1,order:98,save:()=>HINT.save(),load:d=>HINT.load(d)});
 }catch(e){}
 // near: the core thread should set HINT.near = number of people within 6 m of the player each frame (drives the 'use' hint)
 OORT.on('frame','hints',dt=>{
  const c={started:typeof started!=='undefined'&&started,near:HINT.near||0,toasts:typeof TOAST!=='undefined'?TOAST.live().length:0,quests:(typeof QA!=='undefined'&&QA.length)||0};
  HINT.tick(dt,c);
 });
 OORT.hint=HINT.show;
}

if(typeof module!=='undefined'&&module.exports)module.exports=HINT;
