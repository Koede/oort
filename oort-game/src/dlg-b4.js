// ---------- dlg-b4.js: B4 dialogue engine additions (see src/dlg-b4.ADOPT.md) ----------
// when-filters, node set, option conditions, city_pop_high, graph picking, three-round haggling (haggle2).
// Wraps gShow / shopG / dlgTick; dlg.js is patched only by a few build.py rep() lines.
const B4RANKS=['Stranger','Acquainted','Known','Trusted','Sworn'];
const B4={maxFail:3,bid:[['Lowball',.30,'low'],['Fair',.15,'mid'],['Small ask',.05,'high']],
 base:{soft:[.55,.40,.80],shrewd:[.20,.45,.75],stubborn:[.10,.30,.65],vain:[.35,.50,.70],superstitious:[.20,.45,.75]},
 flowMod:{still:.05,steady:0,swift:-.05,torrent:-.10},festival:()=>false,fav:{},setDone:new Set};
FLAGS.FAV=B4.fav;
const b4RankI=a=>Math.min(4,((a&&a.tk)||0)>>2),b4Flow=()=>STEP[step(omen.f)].toLowerCase();
// condition check; same keys for graph `when` and option 3rd element
function b4Ok(w,a){if(!w)return true;const t=a?dlgTrig(a):['flow:'+b4Flow()];
 if(w.flow&&!w.flow.some(f=>t.includes('flow:'+f)))return false;if(w.time&&!w.time.some(f=>t.includes('time:'+f)))return false;
 if(w.flag&&!FLAGS[w.flag])return false;if(w.notflag&&FLAGS[w.notflag])return false;
 if(w.rank&&b4RankI(a)<Math.max(0,B4RANKS.indexOf(w.rank)))return false;return true}
const b4Gs=(a,p)=>(p.graphs||[]).filter(g=>!FLAGS[g.id]&&b4Ok(g.when,a));
const b4Pick=gs=>gs.find(g=>!FLAGS[g.id])||gs[0];
function b4Set(g,id,n){const s=n.set;if(!s)return;const k=g.id+'/'+id;
 if(s.flag)FLAGS[s.flag]=1;
 if(s.favour&&!B4.setDone.has(k)){B4.setDone.add(k);B4.fav[s.favour.faction]=(B4.fav[s.favour.faction]||0)+(s.favour.n||1)}}
// gShow wrapper: node set, dynamic options (n.oF), option conditions
const _b4gShow=gShow;
gShow=function(a,g,id,pre){const n=g.nodes&&g.nodes[id];if(!n)return _b4gShow(a,g,id,pre);b4Set(g,id,n);
 const o0=n.o,dyn=typeof n.oF==='function';if(dyn){if(n.f)n.f();n.o=n.oF()}
 if(n.o&&n.o.some(x=>x[2]))n.o=n.o.filter(x=>b4Ok(x[2],a));
 try{return _b4gShow(a,g,id,pre)}finally{n.o=dyn?undefined:o0}};
// city_pop_high: raised by the engine
const _b4dlgTick=dlgTick;
dlgTick=function(dt){if(!FLAGS.city_pop_high&&(agents.length>=40||typeof BZ!=='undefined'&&BZ&&BZ.floor))FLAGS.city_pop_high=1;return _b4dlgTick(dt)};
// discount as a fraction; S.disc===1 (old 10%) still honoured
const b4D=S=>B4.festival()?1:1-(S.dsc||(S.disc?.1:0));
// seeded haggle roll: same person, same day, same round and bid give the same result, so a reload cannot reroll it (Forest, 27 Nov)
function b4Roll(S,...k){let h=2166136261>>>0;const str=[typeof WORLD_SEED!=='undefined'?WORLD_SEED:0,S.id||S.name||S.k||'',day,...k].join('|');for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}h^=h>>>16;h=Math.imul(h,2246822507)>>>0;h^=h>>>13;return(h>>>0)/4294967296}
// three-round haggle
function b4Chance(S,k,H){const t=S.haggle2.temper,b=B4.base[t][k];let f=B4.flowMod[b4Flow()]||0;if(t==='superstitious')f*=2;
 const c=b+.10*b4RankI(S.k)+f+(t==='vain'&&H.comp?.25:0);return Math.max(.05,Math.min(.95,c))}
const b4Pct=f=>Math.round(f*100)+'% off your next buy';
function b4Haggle(S,N){const h2=S.haggle2,st=()=>{const H=S.h2=S.h2&&S.h2.day===day?S.h2:{day,fails:0,won:0,lock:0,res:{},comp:0,r:0};return H};
 const bids=r=>B4.bid.map((b,i)=>[b[0],'b'+r+i]).concat(h2.temper==='vain'?[['Compliment the stock','c'+r]]:[]).concat([['Leave it','w']]);
 const back=[['Back','m'],['Goodbye','b']];
 N.h={f:()=>{const H=st();if(H.won)return'You have haggled here today already.'+(S.dsc?' <span style="opacity:.7">('+b4Pct(S.dsc)+')</span>':'');if(H.lock)return h2.refuse;H.r=0;H.res={};H.comp=0;return h2.open+' '+(h2.flow[b4Flow()]||'')},
  oF:()=>{const H=st();return H.won||H.lock?back:bids(0)}};
 for(let r=0;r<B4.maxFail;r++){
  B4.bid.forEach((b,i)=>{N['b'+r+i]={f:()=>{const H=st();if(H.res[r+':'+i])return H.res[r+':'+i].t;
   if(H.won||H.lock)return h2.refuse;const ok=b4Roll(S,'bid',r,i,H.fails)<b4Chance(S,i,H);let t;
   if(ok){H.won=1;S.dsc=b[1];t=h2.accept+' <span style="opacity:.7">('+b4Pct(b[1])+')</span>'}
   else{H.fails++;t=h2.rounds[b[2]];if(H.fails>=B4.maxFail){H.lock=1;t+=' '+h2.refuse}}
   H.res[r+':'+i]={ok,t};return t},oF:()=>{const H=st();return H.won||H.lock?back:bids(r+1)}}});
  N['c'+r]={f:()=>{const H=st();H.comp=1;return'You praise the work, sincerely enough. They stand a little taller.'},oF:()=>bids(r)}}
 N.w={f:()=>h2.walkaway,oF:()=>back};return N}
const _b4shopG=shopG;
shopG=function(S){const g=_b4shopG(S);if(!S.haggle2||!g.nodes.m.o)return g;
 b4Haggle(S,g.nodes);const m=g.nodes.m;
 // keeper may offer 5% unasked at Known or better (once a day, only if not already haggled)
 const mf=m.s;m.f=()=>{const H=S.h2&&S.h2.day===day?S.h2:null;let t=mf;
  if(b4RankI(S.k)>=2&&!(H&&(H.won||H.lock||H.soft))&&b4Roll(S,'soft')<.25){S.h2=H=H||{day,fails:0,won:0,lock:0,res:{},comp:0,r:0};H.soft=1;H.won=1;S.dsc=.05;t+=' '+S.haggle2.soft+' <span style="opacity:.7">('+b4Pct(.05)+')</span>'}return t};
 delete m.s;return g};
