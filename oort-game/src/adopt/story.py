# adopt group: story (modules/backgrounds.js + modules/journal.js). Coordinator task 27 Nov 2026, see modules/backgrounds-journal.ADOPT.md.
# Runs inside build.py via exec (rep, s available). Inlines both modules just before OORT.init (REP, talk, dlgSay, OORT.save, ledger all exist by then).
# Globals added: BG, JOURNAL (the two module consts), window.__BG, window.__JOURNAL, window.__bgEdge(key). Everything else lives in one IIFE.
# Save sections: 'background' (order 76), 'journal' (order 80), 'storyadopt' (order 81, {applied}: the purse edge is granted once).
# Money: the purse edge is a one-off start grant added to the Chest, not a transfer between purses, so it does not go through pay().
# Randomness: every pick is hash(WORLD_SEED, stable id, salt) through BG.hsh; no Math.random.
_ST_DIR='/mnt/project-files/oort-game/modules/'
_ST_BG=open(_ST_DIR+'backgrounds.js',encoding='utf8').read()
_ST_JN=open(_ST_DIR+'journal.js',encoding='utf8').read()
# --- STORY GLUE BEGIN (story.test.js runs this text under a stubbed browser) ---
_ST_GLUE=r"""(function(){try{
  if(typeof BG==='undefined'||typeof JOURNAL==='undefined')return;
  const O=window.OORT;if(!O)return;
  const seed=()=>typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261127;
  const dayNow=()=>{try{return(O.clock&&O.clock.day!=null)?O.clock.day:(typeof day!=='undefined'?day:0)}catch(e){return 0}};
  const emit=(t,d)=>{try{O.emit&&O.emit(t,d)}catch(e){}};
  BG.install({seed,emit});
  JOURNAL.install({seed,tier:()=>{try{return REP.tier()}catch(e){return'Newcomer'}},bg:()=>BG.current(),when:()=>'Day '+dayNow(),emit});
  const ST={applied:0,dawns:0,seen:new Set(),touched:0,sel:null};
  const who=k=>{try{if(k==null)return undefined;const a=(typeof agents!=='undefined'?agents:[]).find(q=>q&&(q.sid===k||q.name===k||q===k));return a&&a.name||(typeof k==='string'&&!/^[a-z]?\d+$/i.test(k)&&k.length<28&&/\s|^[A-Z]/.test(k)?k:undefined)}catch(e){return undefined}};
  const toast=t=>{try{if(t&&typeof say==='function')say('',t,5)}catch(e){}};
  // the starting edge, read live from the current background (multipliers and forecast are always derived; only the purse is granted once)
  window.__bgEdge=k=>{try{const v=BG.edges(BG.current())[k];return v||0}catch(e){return 0}};
  // ---------- events: the game's own names mapped to journal kinds ----------
  const sub=(n,f)=>{try{O.sub&&O.sub(n,e=>{try{f(e||{})}catch(x){}})}catch(e){}};
  sub('rep.tier',e=>JOURNAL.note('tier',{tier:e.to}));
  sub('bond.up',e=>JOURNAL.note('bond',{name:who(e.key||e.name),key:e.key}));
  sub('name.set',e=>JOURNAL.note('rename',{name:e.name}));
  sub('lot.demolished',e=>JOURNAL.note('demolish',{}));
  sub('setb.repelled',e=>JOURNAL.note('raid',{}));
  sub('setb.death',e=>{if(e.why==='raid'||e.name||e.key)JOURNAL.note('death',{name:who(e.name||e.key)})});
  sub('illness.death',e=>JOURNAL.note('death',{name:who(e.key)}));
  sub('seer.ritual',e=>JOURNAL.note('magic',{}));
  sub('story.deed',e=>{if(e.kind==='rescuer')JOURNAL.note('rescue',{name:e.a&&e.a.name?e.a.name:undefined,key:e.a&&(e.a.sid||e.a.name)})});
  // the reputation module reports acts as rep.change: map the gentle ones to town memory, and gifts to the diary
  sub('rep.change',e=>{const w=e.why;
    if(w==='gift')JOURNAL.note('gift',{key:'gift'});
    else if(w==='shortage_relief')JOURNAL.remember('bread_free',.4);
    else if(w==='wages_fair')JOURNAL.remember('fair_wage',.3)});
  O.on&&O.on('dawn','story.journal',()=>{JOURNAL.dawn();ST.dawns++;ST.seen.clear()},{order:31});
  // ---------- a finished house writes a diary line; any finished building may get a background aside ----------
  window.__stoDone=L=>{try{
    if(L&&L.kind==='hall')JOURNAL.note('house',{place:L.district||undefined,key:L.id||L.name});
    if(L&&BG.hsh(seed(),String(L.id||L.name||'lot'),'bgbuild',ST.dawns)<1/3)toast(BG.line('build',L.id||L.name))}catch(e){}};
  // ---------- recognise: the first time you speak to a townsperson each day, about 1 in 3 ----------
  if(typeof talk==='function'&&typeof dlgSay==='function'){const _t=talk;talk=function(a){
    try{if(a&&!a.own&&!a.shop&&a.cls==='common'&&typeof started!=='undefined'&&started){const k=String(a.sid||a.name||'');
      if(k&&!ST.seen.has(k)){ST.seen.add(k);if(BG.hsh(seed(),k,'recognise',ST.dawns)<1/3){const l=BG.line('recognise',k);if(l)return dlgSay(a,l)}}}}catch(e){}
    return _t.apply(this,arguments)}}
  // ---------- save ----------
  if(O.save&&O.save.register){
    O.save.register('background',{version:BG.VER,order:76,save:()=>BG.save(),load:d=>BG.load(d),migrate:{0:d=>BG.migrate[0](d)}});
    O.save.register('journal',{version:JOURNAL.VER,order:80,save:()=>JOURNAL.save(),load:d=>JOURNAL.load(d),migrate:{0:d=>JOURNAL.migrate[0](d)}});
    O.save.register('storyadopt',{version:1,order:81,save:()=>({v:1,applied:ST.applied?1:0}),load:d=>{ST.applied=d&&d.applied?1:0}});
  }
  // the purse goes into the Chest as soon as the economy exists (it may start a frame after the button)
  function grant(){if(!ST.pend)return;try{if(typeof EC!=='undefined'&&EC&&EC.chest&&EC.chest.v!=null){EC.chest.v+=ST.pend*(typeof DR==='number'?DR:10);ST.pend=0}}catch(e){}}
  O.on&&O.on('frame','story.purse',()=>{if(ST.pend)grant()},{order:77});
  window.__stoGrant=()=>({pend:ST.pend||0,applied:ST.applied});
  // ---------- new-game card: six cards above the start button, never a gate ----------
  function card(){const go=document.getElementById('go');if(!go||document.getElementById('bgCard'))return;
    const box=document.createElement('div');box.id='bgCard';box.setAttribute('role','group');box.setAttribute('aria-label','Where you came from');
    box.style.cssText='margin:14px auto;max-width:560px;text-align:left;color:#2a2118';
    const h=document.createElement('p');h.textContent='Where did you come from? A small edge, never a gate.';h.style.cssText='margin:0 0 6px;font-weight:bold';box.appendChild(h);
    const note=document.createElement('p');note.style.cssText='margin:6px 0 0;font-size:13.5px;min-height:2.6em';
    const btns=[];const paint=()=>{const cur=BG.current();btns.forEach(([b,id])=>{const on=id===cur;b.setAttribute('aria-pressed',on?'true':'false');b.style.background=on?'#d9c89a':'#efe3c2';b.style.borderColor=on?'#6b4a1e':'#a98d58'});
      const it=BG.list().find(x=>x.id===cur);note.textContent=it?it.note:''};
    for(const it of BG.list()){const b=document.createElement('button');b.type='button';b.textContent=it.name;b.title=it.blurb;
      b.style.cssText='margin:2px 4px 2px 0;padding:5px 9px;border:2px solid #a98d58;border-radius:4px;font:inherit;color:#2a2118;cursor:pointer';
      b.onclick=()=>{ST.touched=1;BG.pick(it.id);paint()};box.appendChild(b);btns.push([b,it.id])}
    box.appendChild(note);go.parentNode.insertBefore(box,go);paint();
    // starting purse: once, on a new game only (a loaded game keeps what its save holds)
    go.addEventListener('click',()=>{try{if(ST.applied)return;ST.applied=1;ST.pend=BG.edges(BG.current()).purse||0;grant()}catch(e){}});
    window.__bgPaint=paint}
  try{card()}catch(e){}
  window.__BG=BG;window.__JOURNAL=JOURNAL;
  if(window.__oort){window.__oort.BG=BG;window.__oort.JOURNAL=JOURNAL}
}catch(e){console.warn('story adopt',e)}})();
"""
# --- STORY GLUE END ---
_ST_BLOCK="\n// ---------- adopt group: story (backgrounds.js, journal.js) ----------\n"+_ST_BG+"\n"+_ST_JN+"\n"+_ST_GLUE
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",_ST_BLOCK+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
# building speed edge: the builder step divides by a product of multipliers, so the edge joins that product
rep("(window.__r1BM?window.__r1BM():1)*","(window.__r1BM?window.__r1BM():1)*(1+(window.__bgEdge?window.__bgEdge('buildSpeed'):0))*")
# haggle edge: bargaining chance scaled (capped .95), alongside any other hooks on the same function
rep("function b4Chance(S,k,H){","function b4Chance(S,k,H){return Math.min(.95,b4Chance0(S,k,H)*(1+(window.__bgEdge?window.__bgEdge('haggle'):0)))}function b4Chance0(S,k,H){")
# forecast edge: Seers' sureness
rep("const accOf=(cl,h)=>clamp((C.acc[cl]||.5)-C.decay*(h-1)+rankBonus(),C.floor,C.cap);","const accOf=(cl,h)=>clamp((C.acc[cl]||.5)-C.decay*(h-1)+rankBonus()+(window.__bgEdge?window.__bgEdge('forecast'):0),C.floor,C.cap);")
# a finished building (announced ones only) reaches the diary and the build aside
rep("L.who=L.builders.map(b=>b.name);","if(a&&window.__stoDone)window.__stoDone(L);L.who=L.builders.map(b=>b.name);")
# ledger (Town tab): background, diary lines and what the town remembers; hides itself when the modules are absent
rep("safe(()=>{const N=gv('__NAMING');","safe(()=>{const B=gv('__BG'),J=gv('__JOURNAL');if(B){const it=B.list().find(x=>x.id===B.current());if(it)add('Background',it.name,it.note)}if(J&&J.count){for(const r of J.rows(5))add('Diary',r.t,r.at);const m=J.recall(3);if(m.length)add('Remembered',m.map(x=>x.text).join(' '),'')}},0);\n  safe(()=>{const N=gv('__NAMING');")
