// mainstory.js: the ten chapters of the main story (oort-design/narrative-and-quests.md, section 3), opened by town size.
// Chapters come strictly in order and one at a time: a town that is already large still starts at the first, and after a
// chapter ends the next waits for a dawn. A size once reached stays reached, so a hungry year never closes a chapter.
// Only chapters marked built can open; the story rests at the first one that is not. No coin, no failing, no day numbers.
// Pure state: the scenes and the map live in src/adopt/mainstory.py. Node-testable. Writing has no dashes.
const MAINSTORY=(function(){
'use strict';
const VER=1;
// pop: how many people the town needs. needs: words the game answers yes or no to (ctx.has).
const CHAPTERS=[
 {id:'mq01',title:'First Light',act:1,pop:1,needs:['tour'],built:1},
 {id:'mq02',title:'A Reading for the Queen',act:1,pop:1,needs:['queen']},
 {id:'mq03',title:'What the Water Wants',act:2,pop:40,needs:['reading']},
 {id:'mq04',title:'The Steward\'s Book',act:2,pop:40,needs:['q12']},
 {id:'mq05',title:'Ink in the Archive',act:3,pop:90,needs:['ilvene']},
 {id:'mq06',title:'The Four Mouths',act:3,pop:90,needs:['factions']},
 {id:'mq07',title:'The Wrong Bell',act:3,pop:250,needs:[]},
 {id:'mq08',title:'The Third Landing',act:4,pop:250,needs:['clues']},
 {id:'mq09',title:'What Imra Found',act:4,pop:250,needs:['sq06','sq07']},
 {id:'mq10',title:'The Great Reading',act:5,pop:250,needs:['tower']}];
// first light: from the first grey to the end of dawn, as a share of the day (the same dawn the townsfolk speak of)
const DAWN=[.2,.34];
function create(list){
 const L=list||CHAPTERS,ids=new Set(L.map(c=>c.id));let S;
 const fresh=()=>({done:[],on:null,rest:0,asked:0,best:0,flags:{}});S=fresh();
 // the chapter whose turn it is, whether or not the town is ready for it
 const next=()=>L.find(c=>!S.done.includes(c.id))||null;
 // the chapter that can be offered now, or null
 function ready(ctx){ctx=ctx||{};const p=+ctx.pop;if(p>S.best&&isFinite(p))S.best=Math.floor(p);
  const c=next();if(!c||!c.built||S.on||S.rest||S.best<c.pop)return null;
  return c.needs.every(n=>ctx.has&&ctx.has(n))?c:null}
 function start(id){const c=next();if(!c||c.id!==id||!c.built||S.on)return false;S.on=id;return true}
 function finish(id){if(S.on!==id)return false;S.on=null;S.done.push(id);S.rest=1;S.asked=0;return true}
 const dawn=()=>{S.rest=0};
 const flag=(k,v)=>v===undefined?S.flags[k]:(S.flags[k]=v?1:0);
 const save=()=>({v:VER,done:S.done.slice(),on:S.on,rest:S.rest,asked:S.asked,best:S.best,flags:Object.assign({},S.flags)});
 // no section (every older save) or a broken one: the story has simply not begun
 function load(d){S=fresh();if(!d||typeof d!=='object')return;
  const D=Array.isArray(d.done)?d.done:[];for(const c of L){if(!D.includes(c.id))break;S.done.push(c.id)}
  const c=next();if(ids.has(d.on)&&c&&c.id===d.on)S.on=d.on;
  S.rest=d.rest?1:0;S.asked=d.asked?1:0;S.best=isFinite(d.best)?Math.max(0,Math.floor(+d.best)):0;
  if(d.flags&&typeof d.flags==='object')for(const k of Object.keys(d.flags).slice(0,60))if(/^mq\d\d\.\w+$/.test(k))S.flags[k]=d.flags[k]?1:0}
 return{next,ready,start,finish,dawn,flag,save,load,asked:v=>v===undefined?S.asked:(S.asked=v?1:0),
  get on(){return S.on},get done(){return S.done.slice()},title:id=>(L.find(c=>c.id===id)||{}).title||''}}
const isDawn=f=>f>=DAWN[0]&&f<DAWN[1];
return{VER,CHAPTERS,DAWN,isDawn,create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MAINSTORY;
