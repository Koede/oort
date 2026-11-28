// ---------- toasts.js: small corner toasts in parchment and ink (Forest, Set 6) ----------
// Forest's rule: small corner toasts; every toast is also in the ledger; only the important ones pop.
// Levels: 'quiet' = ledger only (no toast). 'info' = corner toast that fades. 'important' = corner toast that pops and calls onPop (the bell hook).
// Hints use hint:true, which shows as an italic card and is NOT written to the ledger (a hint is not an event).
// Deterministic: no randomness, ids come from a counter. Not saved (a toast is a moment, not state).
// Under node: module.exports = TOAST for toasts.test.js. In the game closure it is the global TOAST. See toasts.ADOPT.md.
var TOAST=(function(){
 const CFG={on:1,max:3,ttl:{info:5,important:8,hint:12},dedupe:6,cap:60,popFor:1.2,prune:10};
 const S={list:[],seq:0,t:0,dirty:true,root:null,sink:null,onPop:null};
 const PRIO={quiet:1,info:1,important:1};

 // Ledger mirror: default is the cause log (OORT.cause.log). Tests and other hosts can replace S.sink.
 function toLedger(e){
  if(S.sink)return S.sink(e);
  try{if(typeof OORT!=='undefined'&&OORT.cause&&OORT.cause.log)OORT.cause.log({sys:'toast',kind:e.kind||'',text:e.text,mag:e.prio==='important'?2:1,ref:e.ref||''})}catch(x){}
 }
 function ttlFor(prio,hint){return hint?CFG.ttl.hint:prio==='important'?CFG.ttl.important:CFG.ttl.info}

 // push(text, {prio, kind, ref, hint, ledger}) -> the toast item, or null when nothing is shown
 function push(text,o){
  o=o||{};
  const t=String(text==null?'':text).replace(/\s+/g,' ').trim().slice(0,160);
  if(!t)return null;
  const prio=PRIO[o.prio]?o.prio:'info';
  const hint=!!o.hint;
  if(o.ledger!==false&&!hint)toLedger({text:t,kind:o.kind||'',prio,ref:o.ref||''});
  if(prio==='quiet'&&!hint)return null;
  if(!CFG.on)return null;
  // same text still on screen within the dedupe window: count it instead of stacking a copy
  const dup=S.list.find(x=>!x.gone&&x.text===t&&S.t-x.born<CFG.dedupe);
  if(dup){dup.n++;dup.until=S.t+ttlFor(dup.prio,dup.hint);dup.born=S.t;S.dirty=true;return dup}
  const it={id:++S.seq,text:t,prio:hint?'info':prio,hint,n:1,born:S.t,until:S.t+ttlFor(prio,hint),popUntil:0,gone:false,kind:o.kind||''};
  if(prio==='important'&&!hint){
   it.popUntil=S.t+CFG.popFor;
   try{if(S.onPop)S.onPop(it)}catch(x){}
  }
  S.list.push(it);
  if(S.list.length>CFG.cap)S.list.splice(0,S.list.length-CFG.cap);
  S.dirty=true;
  return it;
 }

 // what is on screen now: the newest CFG.max that have not faded
 function live(){const a=S.list.filter(x=>!x.gone);return a.slice(Math.max(0,a.length-CFG.max))}

 function dismiss(id){const it=S.list.find(x=>x.id===id);if(it&&!it.gone){it.gone=true;it.until=S.t;S.dirty=true}return!!it}

 // advance the clock; fade what has run out; forget old faded items
 function tick(dt){
  S.t+=Math.max(0,Math.min(dt||0,1));
  for(const it of S.list){
   if(!it.gone&&S.t>=it.until){it.gone=true;S.dirty=true}
   if(!it.gone&&it.popUntil&&S.t>=it.popUntil){it.popUntil=0;S.dirty=true}
  }
  const keep=S.list.filter(x=>!x.gone||S.t-x.until<CFG.prune);
  if(keep.length!==S.list.length){S.list=keep;S.dirty=true}
 }

 const CSS=
 '#toasts{position:fixed;right:12px;bottom:12px;display:flex;flex-direction:column;align-items:flex-end;gap:6px;z-index:60;max-width:min(340px,calc(100vw - 24px));pointer-events:none}'+
 '.tst{pointer-events:auto;cursor:pointer;max-width:100%;background:#efe2c4;color:#1d1a16;border:1px solid #6b5636;border-radius:3px;box-shadow:0 2px 0 #6b5636,0 6px 14px rgba(0,0,0,.25);padding:7px 11px;font:13px/1.35 Georgia,"Times New Roman",serif;animation:tstIn .25s ease-out}'+
 '.tst.imp{background:#f6e6b0;border-color:#7a4b12;font-weight:bold}'+
 '.tst.hint{font-style:italic;border-style:dashed;background:#f3ead2}'+
 '.tst.pop{animation:tstPop .6s ease-out}'+
 '@keyframes tstIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}'+
 '@keyframes tstPop{0%{transform:scale(.92)}50%{transform:scale(1.04)}100%{transform:scale(1)}}'+
 '@media (prefers-reduced-motion:reduce){.tst,.tst.pop{animation:none}}';

 // DOM: one live region in the bottom-right corner. Called only when something changed.
 function draw(){
  if(typeof document==='undefined')return;
  if(!S.root){
   let r=document.getElementById('toasts');
   if(!r){
    r=document.createElement('div');r.id='toasts';r.setAttribute('role','log');r.setAttribute('aria-live','polite');
    const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
    document.body.appendChild(r);
   }
   S.root=r;
  }
  S.dirty=false;
  S.root.textContent='';
  for(const it of live()){
   const d=document.createElement('div');
   d.className='tst'+(it.prio==='important'&&!it.hint?' imp':'')+(it.hint?' hint':'')+(it.popUntil?' pop':'');
   d.dataset.id=String(it.id);
   d.textContent=it.text+(it.n>1?' ×'+it.n:'');
   d.title='Click to dismiss';
   d.onclick=()=>{dismiss(it.id);draw()};
   S.root.appendChild(d);
  }
 }
 function frame(dt){tick(dt);if(S.dirty)draw()}
 function reset(){S.list=[];S.t=0;S.seq=0;S.dirty=true;if(S.root)S.root.textContent=''}

 return {CFG,S,push,live,dismiss,tick,draw,frame,reset,CSS};
})();

// Browser wiring (inside the game closure only). Node has no OORT, so the test file is unaffected.
if(typeof OORT!=='undefined'&&OORT&&OORT.on){
 OORT.on('frame','toasts',dt=>TOAST.frame(dt));
 OORT.toast=(t,o)=>TOAST.push(t,o);
}

if(typeof module!=='undefined'&&module.exports)module.exports=TOAST;
