// heir.js: the line of keepers. You name an heir from the people who have come to trust you, and when the town is ready you hand on the trowel.
// The heir takes up the work. The town remembers the line: standing carries at 60 percent, skills at 70, bonds and purse stay. The old keeper
// writes letters now and then, in the voice of how the town regarded them. Gated by state (a named heir, a trusted keeper, a town of 40), never by a day number.
// Seeded only: hash(seed, key, salt). Writing has no dashes. Node-testable; the game wiring is in heir.glue.js.
const HEIR=(function(){
'use strict';
const VER=1;
const CFG={bondMin:16,tierMin:3,tierGive:4,popMin:40,repKeep:.6,skillKeep:.7,maxLine:12,maxLetters:24};
const S={gen:1,keeper:'',heir:null,line:[],letters:[],seed:1,pendingLetter:0,emit:null};
function hsh(seed,key,salt){let h=(seed^0x9e3779b9)>>>0;const s=String(key)+'|'+salt;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),2654435761)>>>0;h^=h>>>15}h=Math.imul(h^h>>>13,1274126177)>>>0;return((h^h>>>16)>>>0)/4294967296}
const VOICES=['Shunned','Wary','Newcomer','Welcome','Trusted','Beloved'];
// letters from the retired keeper: slots {heir} {town}. One pool per voice, three lines each.
const LET={
 Shunned:['{heir}, I left you a town that does not love me. Do not pay my debts of pride. Pay the ones in bread.','The lane still turns its back when I pass. Make it turn round for you.','Do not defend me, {heir}. Build something, and let them judge the stone.'],
 Wary:['{heir}, they are polite to me now, which is worse than rude. Win them quietly.','The town weighed me and found me tolerable. You can do better. You already have.','Keep your tallies honest and your door unlatched, {heir}. It is most of the trade.'],
 Newcomer:['{heir}, I am still learning the names on the lane. Learn them faster than I did.','I am an old keeper of a young town. Be a young keeper of a town that will grow old.','The river did not teach me much. I hope it teaches you more.'],
 Welcome:['{heir}, the lane greets me kindly. It will greet you kindly sooner, since you were already theirs.','I have a chair by the window and a view of your scaffolds. It is a good view.','Mind the bread, mind the wages, and mind the quiet. All three bite if you ignore them.'],
 Trusted:['{heir}, they bring me soup now, and ask after you. I tell them you are busy, which is true and also the highest praise.','I wrote down every house I raised. The list is shorter than yours will be.','The town trusted me, and it will lend that trust to you. Spend it slowly, and pay it back with interest.'],
 Beloved:['{heir}, I did not know a town could be this kind. Do not waste it. Do not hoard it either.','They still call me by the old name at the gate. Let them. You will earn your own.','I have seen the river run Torrent, and I have seen the lane come out with buckets. Trust the lane, {heir}.']};
function tierIdx(t){const i=VOICES.indexOf(t);return i<0?2:i}
// candidates: plain rows {key,name,job,pts,kid,gone}. Adults with a bond of Friend or better, strongest first.
function cands(rows){return(rows||[]).filter(r=>r&&r.key&&r.name&&!r.kid&&!r.gone&&(+r.pts||0)>=CFG.bondMin).sort((a,b)=>(b.pts-a.pts)||(a.name<b.name?-1:1))}
function canName(tier){return tierIdx(tier)>=CFG.tierMin}
function name(row,tier){if(!canName(tier))return{ok:0,why:'The town does not know you well enough to ask who should follow you.'};
 if(!row||!row.key||(+row.pts||0)<CFG.bondMin)return{ok:0,why:'They are not close enough yet. A Friend or better.'};
 S.heir={key:String(row.key),name:String(row.name),job:row.job||''};emit('heir.named',{key:S.heir.key,name:S.heir.name});return{ok:1,heir:S.heir}}
function retract(){if(!S.heir)return{ok:0,why:'No one is named.'};const n=S.heir.name;S.heir=null;emit('heir.retracted',{name:n});return{ok:1}}
function ready(tier,pop){if(!S.heir)return{ok:0,why:'Name an heir first.'};if(tierIdx(tier)<CFG.tierGive)return{ok:0,why:'The town must trust you before it will trust your heir. Standing: '+tier+'.'};
 if((pop||0)<CFG.popMin)return{ok:0,why:'The town must be at least '+CFG.popMin+' strong. It is '+(pop||0)+'.'};return{ok:1}}
// the plan: what changes. The game applies it. Returns null when not ready.
function plan(ctx){const r=ready(ctx.tier,ctx.pop);if(!r.ok)return null;const old=S.keeper||ctx.keeper||'the old keeper';
 return{old,heir:S.heir.name,heirKey:S.heir.key,rep:Math.round((+ctx.rep||0)*CFG.repKeep*100)/100,skillKeep:CFG.skillKeep,gen:S.gen+1,tier:ctx.tier,
  line:'The trowel passes from '+old+' to '+S.heir.name+'. The town stands in the lane to watch.'}}
function commit(p,ctx){if(!p)return{ok:0};S.line.push({name:p.old,gen:S.gen,tier:p.tier,pop:(ctx&&ctx.pop)||0});if(S.line.length>CFG.maxLine)S.line.shift();
 S.keeper=p.heir;S.gen=p.gen;S.heir=null;S.pendingLetter=1;emit('heir.handed',{old:p.old,heir:p.heir,gen:p.gen});return{ok:1}}
// a letter, once per call when one is due (the glue calls it at dawn when pendingLetter or by hearth state). Seeded.
function letter(tier,key){const prev=S.line[S.line.length-1];if(!prev||!S.keeper)return null;const pool=LET[VOICES.includes(prev.tier)?prev.tier:'Newcomer'],i=Math.floor(hsh(S.seed,String(key||S.letters.length),'letter'+S.gen)*pool.length);
 const t=pool[i].split('{heir}').join(S.keeper);const L={from:prev.name,gen:S.gen,text:t};S.letters.push(L);if(S.letters.length>CFG.maxLetters)S.letters.shift();S.pendingLetter=0;emit('heir.letter',{from:L.from});return L}
function emit(k,d){try{S.emit&&S.emit(k,d)}catch(e){}}
function rows(){const R=[['Keeper',S.keeper||'You','Generation '+S.gen]];if(S.heir)R.push(['Heir',S.heir.name,S.heir.job||'named, waiting']);for(const l of S.line.slice(-3).reverse())R.push(['Before',l.name,'Generation '+l.gen]);return R}
function save(){return{v:VER,gen:S.gen,keeper:S.keeper,heir:S.heir,line:S.line,letters:S.letters,pl:S.pendingLetter?1:0}}
function load(d){S.gen=1;S.keeper='';S.heir=null;S.line=[];S.letters=[];S.pendingLetter=0;if(!d||typeof d!=='object')return;
 S.gen=Math.max(1,Math.min(999,+d.gen||1));S.keeper=typeof d.keeper==='string'?d.keeper.slice(0,24):'';
 if(d.heir&&d.heir.key&&d.heir.name)S.heir={key:String(d.heir.key),name:String(d.heir.name).slice(0,24),job:String(d.heir.job||'').slice(0,24)};
 S.line=(Array.isArray(d.line)?d.line:[]).slice(-CFG.maxLine).map(x=>({name:String(x.name||'').slice(0,24),gen:+x.gen||1,tier:String(x.tier||'Newcomer'),pop:+x.pop||0}));
 S.letters=(Array.isArray(d.letters)?d.letters:[]).slice(-CFG.maxLetters).map(x=>({from:String(x.from||'').slice(0,24),gen:+x.gen||1,text:String(x.text||'').slice(0,300)}));S.pendingLetter=d.pl?1:0}
const MIGRATE={0:d=>d};
function reset(seed){load(null);if(seed!=null)S.seed=seed>>>0||1}
function install(o){if(o.seed!=null)S.seed=o.seed>>>0||1;S.emit=o.emit||null;if(o.keeper)S.keeper=o.keeper}
return{VER,CFG,S,VOICES,LET,hsh,tierIdx,cands,canName,name,retract,ready,plan,commit,letter,rows,save,load,migrate:MIGRATE,reset,install}})();
if(typeof module!=='undefined'&&module.exports)module.exports=HEIR;
