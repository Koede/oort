# dialogue adopt (issues #8, #42, #44): seeded haggle and line picks, state-driven weather lines,
# Selvari's eight-stop tour with reactive lines, and untimed tour reply boxes.
# Runs against s with rep() (each anchor must match exactly once). Note: src/adopt/dialogue.ADOPT.md
# All new helpers use the dlgE / opStop prefix so they cannot clash with other groups.

DLGE_JS = r"""
// ---- dialogue adopt (issues #8, #42, #44): seeded picks, weather state, reactive tour lines ----
// dlgERoll: a deterministic 0..1 value for (world seed, person or shop, day, extra keys). Replaces Math.random for line picks.
// The same person on the same day with the same keys gets the same line, so a reload cannot reroll a haggle or a line.
function dlgERoll(o,...k){const sd=o?(o.npcSeed!=null?o.npcSeed:(o.id||o.name||'')):'';let h=2166136261>>>0;
 const str=[typeof WORLD_SEED!=='undefined'?WORLD_SEED:0,String(sd),typeof day!=='undefined'?day:0,...k].join('|');
 for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
 h^=h>>>16;h=Math.imul(h,2246822507)>>>0;h^=h>>>13;return(h>>>0)/4294967296}
let dlgEBN=0;
// weather as dialogue sees it: the weather module has no separate fog or wind trigger, so grey rain from .5 up (below the gust threshold, which starts above .7) is fog
// and a gusting storm is wind. Lines tagged weather:rain, weather:fog and weather:wind now have a way to fire.
function dlgEWx(){const w=typeof OORT!=='undefined'&&OORT.weather;if(!w)return'weather:clear';
 if(w.gust>=.5)return'weather:wind';if(w.foggy!=null?w.foggy:w.rain>=.5)return'weather:fog';if(w.rain>=.3)return'weather:rain';return'weather:clear'}
// reactive tour lines: the first line whose condition holds is used at arrival; otherwise the written SPEECH line plays.
// Conditions read live state (rain, flow, shortage, hunger, night, buildings finished, city size). Each line is Selvari's own.
// buildings finished since this town began; the ones that stood on day 1 are not the player's
const dlgNew=()=>lots.filter(l=>l.done&&l.doneDay>1).length;
const DLGE_STOP={
 S1:[[()=>dlgNew()>=1,'The first building you finished is up on the terraces now. The gate has watched a lot of first efforts, and yours is already ahead of most.']],
 S2:[[()=>dlgEWx()==='weather:rain'||dlgEWx()==='weather:fog','It is raining, so the pillar talks through its teeth. Listen under the drops. The river is the same river in the rain, only wetter about it.'],
     [()=>STEP[step(omen.f)]==='Torrent','Torrent today. The pillar is shouting, and half the town is at the shutters shouting back. Stand well back from the gutters.']],
 S3:[[()=>dlgNew()>=3,()=>'You have finished '+dlgNew()+' buildings. The yard keeps a tally of every one, and yours are already on the post.']],
 S4:[[()=>ST.beam<12,'Timber is short, and the sawpit knows it. Listen to the saw. It is not cutting faster. It is only complaining more.']],
 S5:[[()=>hungry,'You look hungry, and Marta has noticed. Sit by the oven a moment. We will talk about the river after you have eaten.']],
 S6:[[()=>STEP[step(omen.f)]==='Still','Still water today, so the dyers are cheerful. Still water is good for dye and poor company. Do not ask me which I prefer.']],
 S7:[[()=>night>.5,'At night the grate breathes warm. Hesper lights the lamps for the diviners who come up late, and she does not thank anyone for it.']],
 S8:[[()=>!!FLAGS.city_pop_high,'Forty people or more now. From up here the city looks like a sentence someone finally finished, and then started again.']]
};
function opStopLine(st){const v=DLGE_STOP[st];if(!v)return null;
 for(const[c,t]of v){let ok=false;try{ok=!!c()}catch(e){ok=false}if(ok)return typeof t==='function'?t():t}return null}
"""

# 1. the helpers go in front of the opening wiring (after dlg.js, qst.js and opening.js are inlined)
rep("const OP=OPENING.create(OPD,DLG.selvari||{},{});", DLGE_JS + "const OP=OPENING.create(OPD,DLG.selvari||{},{});")

# 2. #8 haggling: the legacy haggle roll is seeded per shop and day (the haggle2 bids already use seeded b4Roll)
rep("function shopG(S){const goods=S.stock,", "function shopG(S){const dlgV=S.vis=(S.vis||0)+1;const goods=S.stock,")
rep("hg=S.haggle,hr=Math.random(),", "hg=S.haggle,hr=dlgERoll(S,'haggle',day,dlgV),")

# 3. #8 and #42 shop lines: greeting, price mood, prices, goods and goodbye are seeded, not Math.random
rep("m:{s:pk(S.greet)+", "m:{s:S.greet[dlgERoll(S,'greet',day,dlgV)*S.greet.length|0]+")
rep("pk(['Cheap','Dear','Glut']),pl=", "['Cheap','Dear','Glut'][dlgERoll(S,'mood',day)*3|0],pl=")
rep(r"p:{s:pk(pl).replace(/\{good\}/g,pk(goods)[0]),", r"p:{s:pl[dlgERoll(S,'price',day,dlgV)*pl.length|0].replace(/\{good\}/g,goods[dlgERoll(S,'good',day,dlgV)*goods.length|0][0]),")
rep("b:{s:pk(S.bye)}", "b:{s:S.bye[dlgERoll(S,'bye',day,dlgV)*S.bye.length|0]}")

# 4. #42 class dialogue: the talk pool picks are seeded per person, day and talk count
rep("(Math.random()<.6||!idle.length)?hot:idle", "(dlgERoll(a,'hot',a.tk)<.6||!idle.length)?hot:idle")
rep("dlgSay(a,pool[Math.random()*pool.length|0][1])", "dlgSay(a,pool[dlgERoll(a,'line',a.tk)*pool.length|0][1])")

# 5. #42 barks: timing and picks are seeded by a running counter, not Math.random
rep("barkT=8+Math.random()*7;const R=x=>x[Math.random()*x.length|0],", "barkT=8+dlgERoll(null,'bt',dlgEBN++)*7;const R=x=>x[dlgERoll(null,'bk',dlgEBN++)*x.length|0],")
rep("el.mode==='follow'&&a.pn&&Math.random()<.5", "el.mode==='follow'&&a.pn&&dlgERoll(null,'fo',dlgEBN++)<.5")

# 6. #42 state: the class lines' weather tag comes from the real weather, not a constant 'weather:clear'
rep("'weather:clear'];if(hungry)t.push('hungry');", "dlgEWx()];if(hungry)t.push('hungry');")

# 7. #44 tour: the arrival line at each stop comes from live state when a reactive line fits
rep("const sp = SV[stopKeys(st, 'SPEECH')] || ''; say(stopKeys(st, 'SPEECH'), sp);",
    "const sp = opStopLine(st) || SV[stopKeys(st, 'SPEECH')] || ''; say(stopKeys(st, 'SPEECH'), sp);")

# 8. #44 no forced timer: the tour's own reply boxes never time out. They stay until the player picks, or walks away.
#    Quest offers and the skip prompt keep their timers as before.
rep("box = { id, t: timeout, onPick, onTimeout }; out.push({ k: 'box', id, text: prompt, opts, timeout });",
    "box = { id, t: Infinity, onPick, onTimeout }; out.push({ k: 'box', id, text: prompt, opts, timeout: 0 });")
rep("exO={a:el,g,id,o:opts.map(o=>[o,null])};sayT=(timeout||25)+1}",
    "exO={a:el,g,id,o:opts.map(o=>[o,null])};sayT=(id==='opq'||id==='opskip')?(timeout||25)+1:1e9}")
