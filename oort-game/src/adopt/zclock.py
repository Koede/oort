# adopt group: zclock (thread K, "Relaxed day length and core clock"). Runs LAST: the name sorts after uiqol.py and zones.py, whose edits it builds on.
# One file, only rep() on the inlined text. Every anchor must match exactly once (zcrep() states a count when it must match more).
# Prefix zc* for every new top-level name. Nothing here keys on a day number. See zclock.ADOPT.md.

def zcrep(a, b, n):  # like rep(), for an anchor that exists n times
    global s
    assert s.count(a) == n, (a[:60], s.count(a), n)
    s = s.replace(a, b)

# ---- 1. Relaxed (40 real minutes) is the default day length; a saved choice in Settings still wins ----
rep("let DAY=1200;", r"""let DAY=2400;
// WK: the work-rate factor. Every work timer counted in seconds was tuned (and every QA run measured) on a 1200 s day, so a day of any other length
// scales those timers by 1200/DAY and a game day delivers the same at any day length. Day-based systems (grain, smith, calendar, seasons, festivals,
// payday, wages, weather) already count in game days and need nothing.
const WK=()=>1200/DAY;
// ---------- zclock: seeded helpers ----------
// zcHash(key,a,b): a pure hash of (world seed, key, a, b) in [0,1). window.zcH(key) is the same with the current day and a per-key counter, for
// scripts outside the game closure (town hall, divination).
function zcHash(k,a,b){let h=1779033703^(WORLD_SEED|0),q=String(k)+'|'+a+'|'+b;for(let i=0;i<q.length;i++){h=Math.imul(h^q.charCodeAt(i),3432918353);h=h<<13|h>>>19}h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^h>>>16)>>>0)/4294967296}  // a function declaration: hoisted, FSsalt reads it while the page loads
const zcCnt={};window.zcH=key=>{const n=zcCnt[key]=(zcCnt[key]||0)+1;return zcHash(key,typeof day==='number'?day:0,n)};
// zcWith: run f with its own mulberry32 stream (OORT.rng(name)) in place of the shared rnd() stream, so changing how often one system draws never shifts
// the others. The engine saves every named stream in its 'rng' section, so a resumed game continues each stream where it stopped.
function zcWith(name,f){return function(){const r=OORT.rng(name),o=seed;seed=r.getState()|0;try{return f.apply(this,arguments)}finally{r.setState(seed);seed=o}}}
// zcAge / zcEvery: dawn counters with a seeded threshold, instead of "day >= 4" and "day % 2". Saved in section 'zclock'.
const ZC={n:{},nxt:{},c:0};
const zcPick=(k,lo,hi)=>lo+(zcHash(k,ZC.c++,0)*(hi-lo+1)|0);
function zcAge(k,lo,hi){ZC.n[k]=(ZC.n[k]||0)+1;if(ZC.nxt[k]==null)ZC.nxt[k]=zcPick(k,lo,hi);return ZC.n[k]>=ZC.nxt[k]}
function zcEvery(k,lo,hi){ZC.n[k]=(ZC.n[k]||0)+1;if(ZC.nxt[k]==null)ZC.nxt[k]=zcPick(k,lo,hi);if(ZC.n[k]>=ZC.nxt[k]){ZC.n[k]=0;ZC.nxt[k]=zcPick(k,lo,hi);return true}return false}
""")
rep("var STG={o:{dayLen:1200,pace:1,", "var STG={o:{dayLen:2400,pace:1,")
rep("Object.assign(k,{dayLen:1200,pace:1,", "Object.assign(k,{dayLen:2400,pace:1,")
rep("const STG_DAYS=[[480,'Brisk (8 min)'],[1200,'Standard (20 min)'],[2400,'Long (40 min)'],[3600,'Leisurely (60 min)']];",
    "const STG_DAYS=[[480,'Brisk (8 min)'],[1200,'Standard (20 min)'],[2400,'Relaxed (40 min)'],[3600,'Leisurely (60 min)']];")

# ---- 2. work timers run in game time (builders laying a piece, every trade's work cycle incl. the farmer copy of it in grain.js) ----
rep("else if(a.st==='place'){a.t-=dt;if(a.t<=0){place(", "else if(a.st==='place'){a.t-=dt*WK();if(a.t<=0){place(")
zcrep("if(a.t>0){a.t-=dt*(hungry?.6:1);a.swing=", "if(a.t>0){a.t-=dt*WK()*(hungry?.6:1);a.swing=", 2)

# ---- 3. no day-number triggers: the smith comes after 3 to 5 dawns, the pioneer trail every 1 to 3 dawns, ore forcing keeps only its 8-day window ----
rep("function smDawn(){if(!SM.arrived&&day>=4&&agents.length>=20&&lots.seeded)smArrive();", "function smDawn(){if(!SM.arrived&&zcAge('smith',3,5)&&agents.length>=20&&lots.seeded)smArrive();")
rep("(day>=8&&OR.impLog.filter(e=>day-e.d<8&&e.n>0).length>=6)", "(OR.impLog.filter(e=>day-e.d<8&&e.n>0).length>=6)")
rep("function pvDawn(){if(day%2===0)grPioneer();", "function pvDawn(){if(zcEvery('pioneer',1,3))grPioneer();")

# ---- 4. per-module random streams: growth (site search, pioneer trail), arrivals (who comes, name, trade), bazaar (stall sites, colours, kinds); saved dawn counters; autosave by real time ----
rep("window.__oort={", r"""findSite=zcWith('growth',findSite);grPioneer=zcWith('growth',grPioneer);hmArrive=zcWith('arrivals',hmArrive);bzSite=zcWith('bazaar',bzSite);bzBuild=zcWith('bazaar',bzBuild);bzNext=zcWith('bazaar',bzNext);
OORT.save.register('zclock',{version:1,order:61,save:()=>({n:ZC.n,nxt:ZC.nxt,c:ZC.c}),load:d=>{if(d&&typeof d==='object'){ZC.n=d.n||{};ZC.nxt=d.nxt||{};ZC.c=d.c|0}}});
// a game day is 40 real minutes: autosave every 5 real minutes as well as at dawn and when the tab hides
setInterval(()=>{try{if(started&&!OORT.clock.paused&&document.visibilityState==='visible')OORT.save.now('auto')}catch(e){}},300000);
window.__oort={""")

# ---- 5. ambient Math.random that the player can see, or that reloads differently, now comes from the world seed ----
rep("FSsalt=(Math.random()*2147483647)|0;", "FSsalt=(zcHash('fsalt',0,0)*2147483647)|0;")
rep("const n=[0,0,0,0,0].map(()=>1+(Math.random()*4|0))", "const n=[0,0,0,0,0].map(()=>1+((window.zcH?zcH('stones'):Math.random())*4|0))")
rep("CARDS[Math.random()*CARDS.length|0]", "CARDS[(window.zcH?zcH('card'):Math.random())*CARDS.length|0]")
rep("if (Math.random() < RARE) return t.rare;", "if ((window.zcH ? zcH('hall.line') : Math.random()) < RARE) return t.rare;")
rep("let clock = 0, ambT = 25 + Math.random() * 25, lastAmb = '';", "let clock = 0, ambT = 25 + (window.zcH ? zcH('hall.amb') : Math.random()) * 25, lastAmb = '';")
rep("ambT = 45 + Math.random() * 40;", "ambT = 45 + (window.zcH ? zcH('hall.amb') : Math.random()) * 40;")
rep("ok[(Math.random() * ok.length) | 0]", "ok[((window.zcH ? zcH('hall.amb') : Math.random()) * ok.length) | 0]")
