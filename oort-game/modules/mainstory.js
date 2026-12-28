// mainstory.js: the ten chapters of the main story (oort-design/narrative-and-quests.md, section 3), opened by town size, and the short side
// stories that feed them: the clues, and Selvari's own (Quests: Selvari Arc).
// Chapters come strictly in order. One story runs at a time, chapter or side, and the next waits for a dawn. A size once reached stays reached,
// so a hungry year never closes a chapter. Only what is marked built can open. No coin, no failing, no day numbers.
// Also kept here: Candour (does the player tell the town the truth), Selvari's trust, the clues, and what the town's houses think of the player.
// Pure state: the scenes and the map live in src/adopt/mainstory.py, the words in dlg/mainstory.json. Node-testable. Writing has no dashes.
const MAINSTORY=(function(){
'use strict';
const VER=1;
// pop: how many people the town needs. needs: words the game answers yes or no to (ctx.has).
const CHAPTERS=[
 {id:'mq01',title:'First Light',act:1,pop:1,needs:['tour'],built:1},
 {id:'mq02',title:'A Reading for the Queen',act:1,pop:1,needs:['queen','crown'],built:1},
 {id:'mq03',title:'What the Water Wants',act:2,pop:40,needs:['reading'],built:1},
 {id:'mq04',title:'The Steward\'s Book',act:2,pop:40,needs:['q12'],built:1},
 {id:'mq05',title:'Ink in the Archive',act:3,pop:90,needs:['ilvene'],built:1},
 {id:'mq06',title:'The Four Mouths',act:3,pop:90,needs:['factions'],built:1},
 {id:'mq07',title:'The Wrong Bell',act:3,pop:90,needs:['bell'],built:1},
 {id:'mq08',title:'The Third Landing',act:4,pop:250,needs:['clues'],built:1},
 {id:'mq09',title:'What Imra Found',act:4,pop:250,needs:['sq06','sq07'],built:1},
 {id:'mq10',title:'The Great Reading',act:5,pop:250,needs:['tower','sq08'],built:1}];
// side stories: open once `after` is done, in any order, and never hold up a chapter that is ready
const SIDES=[
 {id:'cl02',title:'The Pillar\'s Second Voice',after:'mq03',built:1},
 {id:'cl03',title:'The Cave That Runs Backwards',after:'mq04',built:1},
 {id:'cl04',title:'A Shaded Verse',after:'mq04',built:1},
 {id:'cl05',title:'The Iron Doors',after:'mq05',built:1},
 {id:'cl07',title:'Cold Breath',after:'mq05',built:1},
 {id:'cl06',title:'The Missing Warden',after:'mq06',built:1},
 {id:'sq06',title:'The Crown Stair',after:'mq08',built:1},
 {id:'sq07',title:'Still Water',after:'sq06',built:1},
 {id:'sq08',title:'The Last Stair Down',after:'mq09',built:1}];
const CLUES=['01','02','03','04','05','06','07','08'],NEED=5;
// the town's houses. Errands of the first twelve count one each for the house of whoever asked; story choices add their own
const HOUSES={CRT:'the Pale Court',SEE:'the Tower',STW:'the Steward',ARC:'the Archive',MAS:'the Masons',SAW:'the Sawyers and Millers',WAR:'the Wardens',BRA:'the Brass Fish'};
const ERRAND={q01:'SAW',q02:'SAW',q03:'ARC',q04:'WAR',q05:'MAS',q06:'CRT',q07:'SEE',q08:'MAS',q09:'BRA',q10:'SAW',q11:'BRA',q12:'STW'};
const RANKS=[['Stranger',0],['Known',3],['Trusted',9],['Kin',15],['Sworn',24]];
const TIERS=[['Wary',0],['Friendly',4],['Close',7],['Trusted',9]];
const at=(T,v)=>{let r=T[0][0];for(const[n,m]of T)if(v>=m)r=n;return r};
// first light: from the first grey to the end of dawn, as a share of the day (the same dawn the townsfolk speak of)
const DAWN=[.2,.34];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=(v,d)=>v!=null&&isFinite(v)?+v:d;
function create(list,sides){
 const L=list||CHAPTERS,X=sides||SIDES,all=[...L,...X],by=id=>all.find(c=>c.id===id)||null;let S;
 const fresh=()=>({done:[],on:null,rest:0,wait:0,asked:[],best:0,flags:{},words:{},candour:0,trust:2,clues:[],fav:{}});S=fresh();
 // the chapter whose turn it is, whether or not the town is ready for it
 const next=()=>L.find(c=>!S.done.includes(c.id))||null;
 const can=(c,ctx)=>(c.needs||[]).every(n=>ctx.has&&ctx.has(n));
 const grow=ctx=>{const p=+ctx.pop;if(p>S.best&&isFinite(p))S.best=Math.floor(p)};
 // the chapter that can be offered now, or null
 function ready(ctx){ctx=ctx||{};grow(ctx);const c=next();if(!c||!c.built||S.on||S.rest||S.best<c.pop)return null;return can(c,ctx)?c:null}
 const openSide=c=>c.built&&!S.done.includes(c.id)&&S.done.includes(c.after);
 // everything that can be offered now: the chapter first, then the side stories
 function open(ctx){ctx=ctx||{};const c=ready(ctx);if(S.on||S.rest)return[];return(c?[c]:[]).concat(X.filter(x=>openSide(x)&&can(x,ctx)))}
 // what the next chapter still waits for: 'done', 'soon' (nothing), 'pop' or one of its needs
 function waits(ctx){ctx=ctx||{};grow(ctx);const c=next();if(!c||!c.built)return'done';if(S.best<c.pop)return'pop';return(c.needs||[]).find(n=>!(ctx.has&&ctx.has(n)))||'soon'}
 function start(id){if(S.on)return false;const c=next(),x=X.find(q=>q.id===id);if(!(c&&c.id===id&&c.built)&&!(x&&openSide(x)))return false;S.on=id;S.wait=0;return true}
 function finish(id){if(S.on!==id)return false;S.on=null;S.done.push(id);S.rest=1;S.wait=0;return true}
 const dawn=()=>{S.rest=0;S.wait=0};
 const flag=(k,v)=>v===undefined?S.flags[k]:(S.flags[k]=v?1:0);
 const word=(k,v)=>v===undefined?S.words[k]:(S.words[k]=String(v).slice(0,40));
 const candour=n=>n?(S.candour=clamp(S.candour+n,-10,10)):S.candour,trust=n=>n?(S.trust=clamp(S.trust+n,0,10)):S.trust;
 const clue=k=>{if(CLUES.includes(k)&&!S.clues.includes(k))S.clues.push(k)};
 const favour=(h,n)=>{if(HOUSES[h]&&n)S.fav[h]=(S.fav[h]||0)+n;return S.fav[h]||0};
 // favour with a house: the story's own plus one for each finished errand of theirs. did(id) says whether an errand is done
 const standing=(h,did)=>(S.fav[h]||0)+(did?Object.keys(ERRAND).filter(q=>ERRAND[q]===h&&did(q)).length:0);
 const known=did=>Object.keys(HOUSES).filter(h=>standing(h,did)>=RANKS[1][1]);
 const save=()=>({v:VER,done:S.done.slice(),on:S.on,rest:S.rest,wait:S.wait,asked:S.asked.slice(),best:S.best,flags:{...S.flags},words:{...S.words},
  candour:S.candour,trust:S.trust,clues:S.clues.slice(),fav:{...S.fav}});
 // no section (every older save) or a broken one: the story has simply not begun
 function load(d){S=fresh();if(!d||typeof d!=='object')return;
  const D=Array.isArray(d.done)?d.done:[];for(const c of L){if(!D.includes(c.id))break;S.done.push(c.id)}
  for(let i=0;i<X.length;i++)for(const x of X)if(D.includes(x.id)&&!S.done.includes(x.id)&&S.done.includes(x.after))S.done.push(x.id);
  const c=next(),x=X.find(q=>q.id===d.on);if(c&&c.id===d.on||x&&!S.done.includes(x.id)&&S.done.includes(x.after))S.on=d.on;
  S.rest=d.rest?1:0;S.wait=d.wait&&S.on?1:0;S.best=Math.max(0,Math.floor(num(d.best,0)));
  // stage one kept a single yes or no: had she asked about the chapter whose turn it was
  S.asked=Array.isArray(d.asked)?d.asked.filter(by):d.asked&&c?[c.id]:[];
  if(d.flags&&typeof d.flags==='object')for(const k of Object.keys(d.flags).slice(0,90))if(/^(mq|cl|sq)\d\d\.\w+$/.test(k))S.flags[k]=d.flags[k]?1:0;
  if(d.words&&typeof d.words==='object')for(const k of Object.keys(d.words).slice(0,20))if(/^[a-z]+$/.test(k)&&typeof d.words[k]==='string')S.words[k]=d.words[k].replace(/[<>&]/g,'').slice(0,40);
  S.candour=clamp(Math.round(num(d.candour,0)),-10,10);S.trust=clamp(Math.round(num(d.trust,2+(S.flags['mq01.asked']?1:0))),0,10);
  if(Array.isArray(d.clues))d.clues.forEach(clue);
  if(d.fav&&typeof d.fav==='object')for(const h of Object.keys(HOUSES))if(num(d.fav[h],0)>0)S.fav[h]=Math.min(99,Math.floor(+d.fav[h]))}
 return{next,ready,open,waits,start,finish,dawn,flag,word,candour,trust,clue,favour,standing,known,save,load,
  asked:(id,v)=>{const i=S.asked.indexOf(id);if(v===undefined)return i>=0;if(v&&i<0)S.asked.push(id);if(!v&&i>=0)S.asked.splice(i,1);return !!v},
  hold:()=>{if(S.on)S.wait=1},tier:()=>at(TIERS,S.trust),
  get on(){return S.on},get waiting(){return !!S.wait},get done(){return S.done.slice()},get clues(){return S.clues.slice()},has:id=>S.done.includes(id),title:id=>(by(id)||{}).title||''}}
const isDawn=f=>f>=DAWN[0]&&f<DAWN[1];
// how the town puts it, never the number
const plain=c=>c>=4?'The town thinks you plain-spoken, sometimes to a fault.':c>=1?'The town thinks you plain-spoken.':c<=-4?'The town finds you very pleasant, and checks what you tell it.':c<=-1?'The town finds you tactful.':'';
return{VER,CHAPTERS,SIDES,CLUES,NEED,HOUSES,ERRAND,RANKS,TIERS,DAWN,isDawn,plain,rank:v=>at(RANKS,v),create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MAINSTORY;
