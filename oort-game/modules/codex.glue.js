// codex glue: wires CODEX (codex.js) into the game. Inlined by src/adopt/codex.py just before OORT.init(...).
// Unlocks: talk to a named person; talk to a class; townsfolk tell one new thing (scholar, seer, elder, guide, merchant, artisan, warden);
// finish and stand near a building; walk up to a place. Panel on key I. Save section 'codex'.
(function(){try{
  if(typeof CODEX==='undefined'||typeof OORT==='undefined')return;
  const O=OORT,st={dawns:0,seen:new Set(),t:0,first:1,open:0};
  const seed=typeof WORLD_SEED!=='undefined'?WORLD_SEED:1;
  const say=t=>{try{if(O.toast)O.toast(t);else if(typeof log==='function')log(t)}catch(e){}};
  CODEX.install({seed,emit:(k,d)=>{try{O.emit(k,d)}catch(e){}},toast:t=>{say(t+(st.first?' (press I to open the Codex)':''));st.first=0;if(P&&!P.hidden)draw()}});
  // ---- unlocks ----
  const CLASS_ENTRY={scholar:'CDX-005',worker:'CDX-006',seer:'CDX-007',warden:'CDX-008',merchant:'CDX-009',artisan:'CDX-009'};
  const TELLERS={scholar:1,seer:1,guide:1,warden:.34,merchant:.5,artisan:.5,common:.3,worker:.25};
  function onTalk(a){if(!a)return;const nm=a.name||'';CODEX.meet(nm);const cls=a.cls||'common';if(CLASS_ENTRY[cls])CODEX.unlock(CLASS_ENTRY[cls],'met');
    const key=String(a.sid||nm)+'#'+st.dawns;if(st.seen.has(key))return;st.seen.add(key);
    const who=a.old?'elder':cls,p=a.old?1:(TELLERS[who]==null?.3:TELLERS[who]);
    if(CODEX.hsh(seed,key,'tell')<p)CODEX.hear(who,key)}
  if(typeof talk==='function'){const _t=talk;talk=function(a){try{if(typeof started!=='undefined'&&started)onTalk(a)}catch(e){}return _t.apply(this,arguments)}}
  const BUILD_ALIAS={bakery:'CDX-026',windmill:'CDX-025',smithy:'CDX-052',smith:'CDX-052',tower:'CDX-020',temple:'CDX-022',archive:'CDX-023',post:'CDX-027',auction:'CDX-069',bindery:'CDX-100',orrery:'CDX-110'};
  const POI=[['CDX-028',73,-4.5,11],['CDX-021',8,-8,9],['CDX-020',0,-66,16],['CDX-065',0,-30,30]];
  function poll(){const PLr=typeof PL!=='undefined'?PL:null;if(!PLr)return;
    for(const [id,x,z,r] of POI)if(!CODEX.has(id)&&Math.hypot(PLr.x-x,PLr.z-z)<r)CODEX.unlock(id,'seen');
    const L=typeof lots!=='undefined'?lots:[];for(const l of L){if(!l.done||Math.hypot(PLr.x-l.x,PLr.z-l.z)>26)continue;
      const txt=String(l.label||l.kind||'');const id=BUILD_ALIAS[txt.toLowerCase()];if(id)CODEX.unlock(id,'seen');else CODEX.see(txt,['Building','Place'])}}
  O.on&&O.on('frame','codex.poll',()=>{const n=performance.now();if(n-st.t<1200)return;st.t=n;if(typeof started==='undefined'||!started)return;try{poll()}catch(e){}},{order:79});
  O.on&&O.on('dawn','codex.dawn',()=>{st.dawns++;st.seen.clear()},{order:92});
  if(O.save&&O.save.register)O.save.register('codex',{version:CODEX.VER,order:82,save:()=>CODEX.save(),load:d=>CODEX.load(d),migrate:{}});
  // ---- panel ----
  let P=null,back=null,tab='All',pick=null,q='';
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function css(){if(document.getElementById('cxcss'))return;const s=document.createElement('style');s.id='cxcss';s.textContent=
   '#cx{position:fixed;inset:0;z-index:61;display:flex;align-items:center;justify-content:center;background:rgba(30,20,10,.5);font-family:Georgia,serif}#cx[hidden]{display:none}'+
   '#cx .bk{width:min(940px,96vw);height:min(620px,90vh);display:flex;flex-direction:column;background:#efe0bd;background-image:linear-gradient(#f4e8c9,#e8d5a8);color:#3a2a17;border:2px solid #6b4a26;border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,.5);padding:14px 20px}'+
   '#cx h2{margin:0;font-weight:600;letter-spacing:.04em}#cx .sub{opacity:.7;font-size:13px;margin:2px 0 8px}'+
   '#cx .cols{display:flex;gap:14px;flex:1;min-height:0}#cx .nv{width:170px;overflow:auto;border-right:1px solid #b79763;padding-right:8px}#cx .ls{width:240px;overflow:auto;border-right:1px solid #b79763;padding-right:8px}#cx .dt{flex:1;overflow:auto;line-height:1.5}'+
   '#cx button{font:inherit;display:block;width:100%;text-align:left;background:transparent;color:#3a2a17;border:1px solid transparent;border-radius:3px;padding:4px 8px;cursor:pointer}#cx button:hover{background:#e1cd9a}#cx button[aria-pressed=true]{background:#6b4a26;color:#f4e8c9}#cx button:focus-visible{outline:2px solid #3346A8}'+
   '#cx .lk{opacity:.55;font-style:italic}#cx .nw{color:#a3401c;font-weight:bold;margin-left:4px}#cx .hint{opacity:.7;font-size:13px;margin:6px 0}#cx .dt h3{margin:0 0 2px}#cx .dt p{margin:8px 0}#cx .see button{display:inline-block;width:auto;border:1px solid #8a6a3a;margin:2px 4px 2px 0}'+
   '#cx input{font:inherit;width:100%;box-sizing:border-box;margin:0 0 6px;padding:4px 6px;border:1px solid #8a6a3a;background:#f7ecd0;color:#3a2a17}#cx .ft{font-size:12px;opacity:.6;margin-top:8px}@media(max-width:640px){#cx .nv{display:none}#cx .ls{width:40%}}';
   document.head.appendChild(s)}
  function ui(){if(P)return P;css();P=document.createElement('div');P.id='cx';P.hidden=true;P.setAttribute('role','dialog');P.setAttribute('aria-modal','true');P.setAttribute('aria-labelledby','cxt');document.body.appendChild(P);
   P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(e.target===P)close();return}const a=b.dataset;if(a.t){tab=a.t;pick=null}else if(a.e){pick=a.e;if(a.c)tab='All'}else if(a.x)return close();draw()});
   P.addEventListener('input',e=>{if(e.target.id==='cxq'){q=e.target.value;const i=e.target.selectionStart;draw();const n=P.querySelector('#cxq');if(n){n.focus();try{n.setSelectionRange(i,i)}catch(x){}}}});return P}
  function draw(){if(!P)return;const cs=CODEX.cats(),rows=CODEX.list(tab,q);if(pick&&!CODEX.has(pick))pick=null;
   const nav=['All'].concat(cs.map(c=>c.cat)).map(c=>{const m=cs.find(x=>x.cat===c);return `<button data-t="${esc(c)}"${tab===c?' aria-pressed="true"':''}>${esc(c)}${m?` <small>${m.found}/${m.all}</small>`:` <small>${CODEX.count()}/${CODEX.total()}</small>`}</button>`}).join('');
   const ls=rows.map(r=>r.found?`<button data-e="${r.id}"${pick===r.id?' aria-pressed="true"':''}>${esc(r.title)}${r.fresh?'<span class="nw">new</span>':''}</button>`:`<button class="lk" disabled>${esc(r.title)}</button>`).join('')||'<p class="hint">Nothing matches.</p>';
   let dt='<p class="hint">Pick an entry on the left. Locked ones open as you meet people, see places and hear what the town knows.</p>';
   if(pick){const g=CODEX.get(pick);if(g)dt=`<h3>${esc(g.title)}</h3><div class="hint">${esc(g.cat)}${g.trig?' &middot; learned: '+esc(g.trig):''}</div>`+g.body.split(/\n\n+/).map(p=>`<p>${esc(p.trim())}</p>`).join('')+
     (g.see.length?`<div class="see"><div class="hint">See also</div>${g.see.map(s=>s.found?`<button data-e="${s.id}" data-c="1">${esc(s.title)}</button>`:`<button class="lk" disabled>Unknown entry</button>`).join('')}</div>`:'')}
   else{const lk=rows.filter(r=>!r.found)[0];if(lk&&!q)dt+=`<p class="hint">A locked page says: ${esc(lk.trig)}</p>`}
   P.innerHTML=`<div class="bk" role="document"><h2 id="cxt">The Codex</h2><div class="sub">${CODEX.count()} of ${CODEX.total()} pages found. Press I or Esc to close.</div><div class="cols"><div class="nv" role="navigation" aria-label="Chapters">${nav}</div><div class="ls"><input id="cxq" type="search" placeholder="Search found pages" aria-label="Search the Codex" value="${esc(q)}">${ls}</div><div class="dt" aria-live="polite">${dt}</div></div><div class="ft"><button data-x="1" style="width:auto;display:inline-block;border:1px solid #8a6a3a">Close</button></div></div>`}
  function open(){if(typeof document==='undefined')return;ui();back=document.activeElement;P.hidden=false;st.open=1;draw();const b=P.querySelector('.ls button:not([disabled])')||P.querySelector('[data-x]');if(b)b.focus()}
  function close(){if(!P||P.hidden)return;P.hidden=true;st.open=0;try{back&&back.focus&&back.focus()}catch(e){}}
  addEventListener('keydown',e=>{if(typeof started!=='undefined'&&!started)return;const c=e.code;
    if(P&&!P.hidden){if(c==='Escape'||(c==='KeyI'&&!/INPUT/.test(e.target.tagName||''))){e.preventDefault();e.stopImmediatePropagation();close();return}e.stopImmediatePropagation();return}
    if(c==='KeyI'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA')return;e.preventDefault();e.stopImmediatePropagation();open()}},true);
  window.__CODEX=CODEX;window.__codexUI={open,close,draw,get open(){return st.open}};
  if(window.__oort)window.__oort.CODEX=CODEX;
}catch(e){console.warn('codex adopt',e)}})();
