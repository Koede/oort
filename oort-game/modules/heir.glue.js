// heir glue: wires HEIR (heir.js) into the game. Inlined by src/adopt/heir.py just before OORT.init(...). Key G opens "The Line".
(function(){try{
  if(typeof HEIR==='undefined'||typeof OORT==='undefined')return;
  const O=OORT,seed=typeof WORLD_SEED!=='undefined'?WORLD_SEED:1,st={dawns:0,msg:''};
  const say=t=>{try{if(O.toast)O.toast(t);else if(typeof log==='function')log(t)}catch(e){}};
  HEIR.install({seed,emit:(k,d)=>{try{O.emit(k,d)}catch(e){}}});
  const g=n=>{try{return (0,eval)(n)}catch(e){return undefined}};
  const tier=()=>{const R=window.__REP;try{return R?R.tier():'Newcomer'}catch(e){return'Newcomer'}};
  const pop=()=>{try{return agents.length}catch(e){return 0}};
  function rowsNow(){const S=window.__STORY;if(!S||!S.bond)return[];const out=[];let A=[];try{A=agents}catch(e){}
    for(const a of A){if(!a||a.dead||a.cls!=='common'&&!a.sid)continue;const key=String(a.sid||a.name);let pts=0;try{pts=S.bond.info(key).points||0}catch(e){}
      if(pts>0)out.push({key,name:a.name,job:a.job||a.title||'',pts,kid:!!a.kid,gone:!!a.dead,a})}return out}
  function keeperName(){return HEIR.S.keeper||'You'}
  function apply(p){const R=window.__REP;if(R&&R.S)R.S.r=p.rep;
    try{const P=window.PSK;if(P&&P.save){const d=P.save();for(const k in d.xp)d.xp[k]=Math.floor(d.xp[k]*p.skillKeep);P.load(d)}}catch(e){}
    try{const row=rowsNow().find(r=>r.key===p.heirKey);if(row&&row.a){row.a.dead=1;if(row.a.g)row.a.g.visible=false}}catch(e){}
    HEIR.commit(p,{pop:pop()});say(p.line)}
  function ctxNow(){let rep=0;try{rep=window.__REP.S.r}catch(e){}return{tier:tier(),pop:pop(),rep,keeper:keeperName()}}
  O.on&&O.on('dawn','heir.dawn',()=>{st.dawns++;
    const due=HEIR.S.pendingLetter||(HEIR.S.line.length&&HEIR.hsh(seed,st.dawns,'due')<.06);
    if(due){const L=HEIR.letter(tier(),st.dawns);if(L)say('A letter from '+L.from+' (press G)')}},{order:93});
  if(O.save&&O.save.register)O.save.register('heir',{version:HEIR.VER,order:83,save:()=>HEIR.save(),load:d=>HEIR.load(d),migrate:{0:d=>d}});
  // ---- panel ----
  let P=null,back=null;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function css(){if(document.getElementById('hrcss'))return;const s=document.createElement('style');s.id='hrcss';s.textContent=
   '#hr{position:fixed;inset:0;z-index:61;display:flex;align-items:center;justify-content:center;background:rgba(30,20,10,.5);font-family:Georgia,serif}#hr[hidden]{display:none}'+
   '#hr .bk{width:min(760px,94vw);max-height:88vh;overflow:auto;background:#efe0bd;background-image:linear-gradient(#f4e8c9,#e8d5a8);color:#3a2a17;border:2px solid #6b4a26;border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,.5);padding:16px 22px}'+
   '#hr h2{margin:0}#hr h3{margin:14px 0 4px;font-size:15px;font-variant:small-caps}#hr .sub{opacity:.7;font-size:13px;margin:2px 0 8px}#hr .r{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px dotted #b79763}'+
   '#hr button{font:inherit;background:#d9c28f;color:#3a2a17;border:1px solid #8a6a3a;border-radius:3px;padding:4px 10px;cursor:pointer}#hr button:disabled{opacity:.5;cursor:default}#hr button:focus-visible{outline:2px solid #3346A8}#hr .go{background:#6b4a26;color:#f4e8c9}'+
   '#hr .msg{min-height:1.4em;margin-top:8px;font-style:italic}#hr q{display:block;margin:6px 0;font-style:italic}#hr .ft{margin-top:10px}';document.head.appendChild(s)}
  function ui(){if(P)return P;css();P=document.createElement('div');P.id='hr';P.hidden=true;P.setAttribute('role','dialog');P.setAttribute('aria-modal','true');P.setAttribute('aria-labelledby','hrt');document.body.appendChild(P);
   P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(e.target===P)close();return}const d=b.dataset;
     if(d.n){const r=rowsNow().find(x=>x.key===d.n);const x=HEIR.name(r,tier());st.msg=x.ok?r.name+' is named as your heir.':x.why}
     else if(d.u){const x=HEIR.retract();st.msg=x.ok?'The name is withdrawn.':x.why}
     else if(d.h){const p=HEIR.plan(ctxNow());if(!p)st.msg=HEIR.ready(tier(),pop()).why;else{apply(p);st.msg=p.line}}
     else if(d.x)return close();draw()});return P}
  function draw(){if(!P)return;const T=tier(),n=pop(),c=HEIR.cands(rowsNow()),S=HEIR.S,rd=HEIR.ready(T,n);
   const cr=c.length?c.map(r=>`<div class="r"><span>${esc(r.name)} <small>${esc(r.job)}, bond ${Math.round(r.pts)}</small></span><button data-n="${esc(r.key)}"${S.heir&&S.heir.key===r.key?' disabled':''}>${S.heir&&S.heir.key===r.key?'Named':'Name as heir'}</button></div>`).join(''):'<p>No one trusts you that far yet. A friend who has stood beside you at the work, talked and traded and helped.</p>';
   const ln=HEIR.rows().map(r=>`<div class="r"><span>${esc(r[0])}</span><span>${esc(r[1])}</span><span>${esc(r[2])}</span></div>`).join('');
   const lt=S.letters.slice(-3).reverse().map(l=>`<q>&ldquo;${esc(l.text)}&rdquo;</q><small>${esc(l.from)}, generation ${l.gen}</small>`).join('')||'<p>No letters yet.</p>';
   P.innerHTML=`<div class="bk" role="document"><h2 id="hrt">The Line</h2><div class="sub">Who keeps the work, and who will after. Press G or Esc to close.</div><h3>Keepers</h3>${ln}<h3>Choose an heir</h3>${cr}${S.heir?`<div class="ft"><button data-u="1">Withdraw ${esc(S.heir.name)}</button></div>`:''}<h3>Hand on the trowel</h3><p>${rd.ok?'The town is ready. Standing '+esc(T)+', '+n+' people.':esc(rd.why)}</p><button class="go" data-h="1"${rd.ok?'':' disabled'}>Hand on the trowel</button><h3>Letters from the old keeper</h3>${lt}<div class="msg" aria-live="polite">${esc(st.msg)}</div><div class="ft"><button data-x="1">Close</button></div></div>`}
  function open(){ui();back=document.activeElement;st.msg='';P.hidden=false;draw();const b=P.querySelector('button:not([disabled])');if(b)b.focus()}
  function close(){if(!P||P.hidden)return;P.hidden=true;try{back&&back.focus&&back.focus()}catch(e){}}
  addEventListener('keydown',e=>{if(typeof started!=='undefined'&&!started)return;const c=e.code;
    if(P&&!P.hidden){if(c==='Escape'||c==='KeyG'){e.preventDefault();e.stopImmediatePropagation();close();return}e.stopImmediatePropagation();return}
    if(c==='KeyG'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA')return;e.preventDefault();e.stopImmediatePropagation();open()}},true);
  window.__HEIR=HEIR;window.__heirUI={open,close,draw,apply,rowsNow,ctxNow,agents:()=>{try{return agents}catch(e){return[]}}};
  if(window.__oort)window.__oort.HEIR=HEIR;
}catch(e){console.warn('heir adopt',e)}})();
