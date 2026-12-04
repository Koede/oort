# adopt group: pausemenu (thread "Fix controls, saves and accessibility", 3 Dec 2026). Issues #145 (Esc and pause menu), #146 and #57 (save now, load, silent autosave failures), #155 and #156 (colour-blind and reduced motion reachable from the menu), plus AAA-25 control options.
# One JS block (const PMN plus pmn* functions) injected into the game closure, and five small reps. See pausemenu.ADOPT.md. Test: qa/pausemenu.js.
PMN_JS = r"""
// ===== pausemenu.js: Esc pause menu, save now, load slots, autosave timer, look and run options, quick access to accessibility =====
// Everything here lives in the game closure. One const (PMN) and pmn* functions. Nothing touches the world, the seed or the save format.
// Esc (or the pad Start button, or the touch Menu button) opens the menu, frees the mouse, freezes the town clock and the player.
// The menu never opens over another panel: a snapshot of "is a panel open" is taken in the capture phase of the Esc keydown, before any panel can close itself.
const PMN=(()=>{
 const K='oort.controls1',D={sens:100,inv:0,run:'hold',arrows:'walk',auto:5,note:1};
 const P={o:Object.assign({},D),open:0,view:'main',ready:0,locked:0,openedAt:-9,keyAt:-9,was:0,spd:null,fromSet:0,sel:null,msg:'',escPanel:false,runOn:0,ak:{},el:null,live:null,note:null,runEl:null,autoT:0,saving:0,pad:{},lastSave:null,savedHide:0,authority:0};
 try{const j=JSON.parse(localStorage.getItem(K)||'null');if(j&&typeof j==='object')for(const k in D)if(k in j&&typeof j[k]===typeof D[k])P.o[k]=j[k]}catch(e){}
 return P})();
const PMN_SLOTS={manual:'Your save',auto1:'Autosave (latest)',auto2:'Autosave (earlier)',auto3:'Autosave (earliest)',import:'Loaded from a file'};
const PMN_SENS=[50,75,100,150,200],PMN_AUTO=[[0,'Off'],[3,'3 min'],[5,'5 min'],[10,'10 min']],PMN_TEXT=[100,125,150,200];
function pmnStore(){try{localStorage.setItem('oort.controls1',JSON.stringify(PMN.o))}catch(e){}}
function pmnSay(t){try{if(PMN.live)PMN.live.textContent='';setTimeout(()=>{if(PMN.live)PMN.live.textContent=t},40)}catch(e){}}
function pmnReduced(){try{return !!(typeof STG!=='undefined'&&STG.o&&STG.o.rm)||matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}}
function pmnCSS(){if(document.getElementById('pmncss'))return;const s=document.createElement('style');s.id='pmncss';s.textContent=`
#pmn{position:fixed;inset:0;z-index:14;display:flex;align-items:center;justify-content:center;background:rgba(6,8,24,.58);padding:12px}
#pmn[hidden]{display:none}
#pmn .card{width:min(460px,96vw);max-height:92vh;overflow:auto;background:var(--panel,rgba(14,18,51,.96));color:var(--stone,#e9e1d0);border-left:3px solid var(--brass,#c79a4b);border-radius:4px;padding:16px 18px 14px;box-shadow:0 10px 40px rgba(0,0,0,.5)}
#pmn h2{margin:0 0 2px;font-size:22px}#pmn h3{margin:14px 0 4px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--brass,#c79a4b)}
#pmn .n{opacity:.78;font-size:13px;margin:0 0 8px}
#pmn .m{display:flex;flex-direction:column;gap:6px;margin-top:8px}
#pmn[role=dialog][aria-modal=true] button{font:inherit;font-size:15px;font-weight:600;min-height:44px;padding:8px 12px;text-align:left;border-radius:4px}
#pmn[role=dialog][aria-modal=true] button:hover{background:#f1e4bd}#pmn[role=dialog][aria-modal=true] button:disabled{opacity:.5;cursor:default}
#pmn[role=dialog][aria-modal=true] button.pri{background:#d6ae57;border-color:#6d4f1e;font-weight:700}
#pmn[role=dialog][aria-modal=true] button.pri:hover{background:#e3bd68}
#pmn kbd{float:right;opacity:.8;font:inherit;font-size:12px;font-weight:600;border:1px solid currentColor;border-radius:3px;padding:0 6px}
#pmn .q{display:flex;flex-wrap:wrap;gap:6px}#pmn .q button{flex:1 1 130px;min-height:40px}
#pmn .q button b{display:block;font-size:11px;opacity:.75;font-weight:600;letter-spacing:.04em}
#pmn[role=dialog][aria-modal=true] button[aria-pressed=true]{outline:3px solid var(--brass,#c79a4b);outline-offset:-1px;background:#f3e6bf}
#pmn .msg{min-height:1.4em;margin-top:8px;font-size:13px;color:var(--amber,#ffd27a)}
#pmn .row{display:flex;justify-content:space-between;gap:10px;margin:2px 0;font-size:14px}#pmn .row kbd{float:none;min-width:70px;text-align:center}
#pmn .cf{border:1px solid var(--brass,#c79a4b);border-radius:4px;padding:8px 10px;margin:6px 0;background:rgba(199,154,75,.18)}
#pmn .cf .acts{display:flex;gap:6px;margin-top:6px}#pmn .cf .acts button{flex:1}
#pmn .ft{margin-top:10px;font-size:12px;opacity:.65}
#pmn-note,#pmn-run{position:fixed;left:14px;z-index:4;font-size:13px;padding:4px 10px;border-radius:4px;background:rgba(14,18,51,.82);color:var(--stone,#e9e1d0);border-left:3px solid var(--brass,#c79a4b);pointer-events:none;opacity:0;transition:opacity .35s}
#pmn-note{bottom:98px}#pmn-run{bottom:130px}
#pmn-note.on,#pmn-run.on{opacity:1}
html.stg-rm #pmn-note,html.stg-rm #pmn-run{transition:none}
.pmn-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media(max-width:520px){#pmn .card{padding:12px}}`;document.head.appendChild(s)}
function pmnEl(){let p=PMN.el;if(p)return p;pmnCSS();
 p=PMN.el=document.createElement('div');p.id='pmn';p.hidden=true;p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');p.setAttribute('aria-labelledby','pmnt');
 document.body.appendChild(p);p.addEventListener('click',pmnClick);
 // a polite live region (screen readers): save results, menu open and close, toasts
 const l=PMN.live=document.createElement('div');l.className='pmn-sr';l.setAttribute('role','status');l.setAttribute('aria-live','polite');l.setAttribute('aria-atomic','true');document.body.appendChild(l);
 const n=PMN.note=document.createElement('div');n.id='pmn-note';n.setAttribute('aria-hidden','true');document.body.appendChild(n);
 const r=PMN.runEl=document.createElement('div');r.id='pmn-run';r.setAttribute('aria-hidden','true');r.textContent='Running (press Shift to walk)';document.body.appendChild(r);
 return p}
// ---------- what the player sees about their game ----------
function pmnAgo(ts){const s=Math.max(0,(Date.now()-ts)/1000);if(s<45)return'just now';if(s<3600)return Math.round(s/60)+' min ago';if(s<86400)return Math.round(s/3600)+' h ago';return Math.round(s/86400)+' days ago'}
function pmnDay(){try{return Math.floor(OORT.clock.day)}catch(e){try{return +day}catch(e2){return 1}}}
function pmnInfo(){let t='Day '+pmnDay();try{if(typeof agents!=='undefined')t+=' · '+agents.length+' people'}catch(e){}return t}
function pmnLastSave(){const l=PMN.lastSave||(()=>{try{return OORT.save.latest()}catch(e){return null}})();return l}
function pmnSaveLine(){const l=pmnLastSave();if(!l)return'Not saved yet. Autosave runs at each dawn'+(PMN.o.auto?' and every '+PMN.o.auto+' minutes':'')+'.';return'Last saved '+pmnAgo(l.savedAt)+' ('+(l.slot==='manual'?'your save':'autosave')+', day '+(l.day|0)+').'}
// ---------- open and close ----------
function pmnPanelOpen(){ // a visible, input-catching panel on top of the game (not the HUD, toasts or this menu)
 try{for(const e of document.body.children){if(e.id==='pmn'||e.id==='toasts'||e.tagName==='CANVAS'||e.tagName==='SCRIPT'||e.tagName==='STYLE')continue;
   const c=getComputedStyle(e);if(c.position!=='fixed'||c.display==='none'||c.visibility==='hidden'||c.pointerEvents==='none'||e.hidden)continue;
   if((+c.zIndex||0)<10)continue;if(e.id==='padtouch'||e.offsetWidth<260||e.offsetHeight<140)continue;return true}}catch(x){}return false}
function pmnOpen(src){if(PMN.open||typeof started==='undefined'||!started)return;const p=pmnEl();
 PMN.open=1;PMN.view='main';PMN.sel=null;PMN.msg='';PMN.openedAt=performance.now();PMN.prev=document.activeElement;PMN.locked=0;
 try{if(document.pointerLockElement)document.exitPointerLock()}catch(e){}
 if(typeof keys==='object')for(const k in keys)keys[k]=0;PMN.ak={};
 // the town clock stands still; the old speed index is put back on resume
 try{if(OORT.clock&&!OORT.clock.paused){OORT.clock.paused=true;PMN.was=1}}catch(e){}
 try{if(typeof spI!=='undefined'&&spI>0&&typeof qlSpeed==='function'){PMN.spd=spI;qlSpeed(0)}}catch(e){}
 pmnDraw();p.hidden=false;const f=p.querySelector('button.pri')||p.querySelector('button');if(f)f.focus();pmnSay('Paused. '+pmnInfo()+'. '+pmnSaveLine());
 try{const q=typeof $==='function'?$('qp'):null;if(q)q.hidden=true}catch(e){}}
function pmnClose(relock){if(!PMN.open)return;PMN.open=0;PMN.fromSet=0;const p=pmnEl();p.hidden=true;PMN.sel=null;PMN.openedAt=performance.now();
 if(PMN.was){PMN.was=0;try{if(OORT.clock.paused)OORT.clock.paused=false}catch(e){}}
 if(PMN.spd!=null){try{if(typeof spI!=='undefined'&&spI===0)qlSpeed(PMN.spd)}catch(e){}PMN.spd=null}
 if(typeof keys==='object')for(const k in keys)keys[k]=0;
 try{if(PMN.prev&&PMN.prev.focus&&document.contains(PMN.prev))PMN.prev.focus()}catch(e){}PMN.prev=null;
 if(relock){try{const c=document.querySelector('canvas'),r=c&&c.requestPointerLock&&c.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
 pmnSay('Resumed.')}
// ---------- drawing ----------
function pmnAXlabel(){try{const o=OORT.access.get(),m={off:'Off',prot:'Red-weak',deut:'Green-weak',trit:'Blue-weak',grey:'Greyscale'};return m[o.cb]||'Off'}catch(e){return null}}
function pmnRow(t,k){return`<div class="row"><span>${t}</span><kbd>${k}</kbd></div>`}
function pmnDraw(){const p=pmnEl(),f=document.activeElement&&p.contains(document.activeElement)?document.activeElement.dataset:null,key=f?JSON.stringify(f):null;let h='';
 if(PMN.view==='load')h=pmnLoadHtml();else if(PMN.view==='controls')h=pmnControlsHtml();else h=pmnMainHtml();
 p.innerHTML='<div class="card">'+h+'<div class="msg" role="status">'+(PMN.msg||'')+'</div></div>';
 if(key&&key!=='{}'){const d=JSON.parse(key),sel='button'+Object.keys(d).map(k=>`[data-${k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase())}="${d[k]}"]`).join('');const n=p.querySelector(sel);if(n)n.focus()}}
function pmnMainHtml(){
 const cb=pmnAXlabel(),rm=typeof STG!=='undefined'&&STG.o&&STG.o.rm,hc=typeof STG!=='undefined'&&STG.o&&STG.o.hc,tx=typeof QO!=='undefined'?QO.text:null,sub=(()=>{try{return !!OORT.access.get().subs}catch(e){return null}})();
 let q='';
 if(cb!=null)q+=`<button type="button" data-p="cb" aria-label="Colour-blind assist: ${cb}. Press to change."><b>Colour-blind assist</b>${cb}</button>`;
 if(typeof STG!=='undefined')q+=`<button type="button" data-p="rm" aria-pressed="${!!rm}"><b>Reduced motion</b>${rm?'On':'Off'}</button>`+`<button type="button" data-p="hc" aria-pressed="${!!hc}"><b>High contrast</b>${hc?'On':'Off'}</button>`;
 if(tx!=null)q+=`<button type="button" data-p="text" aria-label="Text size ${tx} percent. Press to change."><b>Text size</b>${tx}%</button>`;
 if(sub!=null)q+=`<button type="button" data-p="subs" aria-pressed="${sub}"><b>Sound subtitles</b>${sub?'On':'Off'}</button>`;
 return`<h2 id="pmnt">Paused</h2><p class="n">${pmnInfo()}. ${pmnSaveLine()}</p>
<div class="m"><button type="button" class="pri" data-p="resume">Resume <kbd>Esc</kbd></button>
<button type="button" data-p="save"${PMN.saving?' disabled':''}>${PMN.saving?'Saving…':'Save now'}</button>
<button type="button" data-p="load">Load a save…</button>
<button type="button" data-p="settings">Settings <kbd>O</kbd></button>
<button type="button" data-p="controls">Keys and controls</button></div>
${q?'<h3>Quick access</h3><div class="q">'+q+'</div>':''}
<h3>Save file</h3><div class="q"><button type="button" data-sf="dl">Download save</button><button type="button" data-sf="ld">Load save file</button></div>
<div class="ft">Esc or Start resumes. The town and your walk stand still while this is open.</div>`}
function pmnLoadHtml(){let l=[];try{l=OORT.save.list()}catch(e){}
 let h='<h2 id="pmnt">Load a save</h2><p class="n">Loading restarts the game from that save. Anything since the save is lost.</p>';
 if(!l.length)h+='<p>No saves yet. Use Save now first.</p>';
 else{h+='<div class="m">';for(const m of l){const sel=PMN.sel===m.slot;h+=`<button type="button" data-p="pick" data-s="${m.slot}" aria-pressed="${sel}"><b>${PMN_SLOTS[m.slot]||m.slot}</b><br>Day ${m.day|0}${m.pop!=null?' · '+m.pop+' people':''}${m.built!=null?' · '+m.built+' buildings':''} · ${pmnAgo(m.savedAt)}</button>`;
   if(sel)h+=`<div class="cf" role="alertdialog" aria-label="Confirm load">Load day ${m.day|0} (${(PMN_SLOTS[m.slot]||m.slot).toLowerCase()})? The game restarts from it.<div class="acts"><button type="button" class="pri" data-p="doload" data-s="${m.slot}">Load it</button><button type="button" data-p="nopick">Keep playing</button></div></div>`}h+='</div>'}
 return h+'<div class="m"><button type="button" data-p="back">Back</button></div>'}
function pmnControlsHtml(){let h='<h2 id="pmnt">Keys and controls</h2><p class="n">Change keys, look speed and more in Settings (O).</p><h3>Keyboard</h3>';
 try{for(const a of STG_ACT)h+=pmnRow(a[1],stgName(stgKeyOf(a)))}catch(e){h+=pmnRow('Walk','W A S D')+pmnRow('Run','Shift')+pmnRow('Jump','Space')+pmnRow('Interact','E')}
 h+=pmnRow('This menu','Esc')+pmnRow('Travel stops','1 to 7')+pmnRow('Build pace','[ and ]')+pmnRow('Time slower or faster','− and +')+pmnRow('Minimap','M')+pmnRow('Mute sound','0');
 h+='<h3>Game controller</h3>'+pmnRow('Walk, look','Left stick, right stick')+pmnRow('Jump, use','A, X')+pmnRow('Ledger, pause time','Y, B')+pmnRow('Time slower or faster','LB, RB')+pmnRow('Run','Click left stick')+pmnRow('This menu, minimap','Start, Select');
 h+='<h3>Touch</h3><p class="n">Drag the left half to walk, the right half to look. The Menu button opens this menu.</p>';
 return h+'<div class="m"><button type="button" data-p="settings">Open Settings</button><button type="button" data-p="back">Back</button></div>'}
// ---------- actions ----------
function pmnSaved(slot,meta){PMN.lastSave=meta;const n=PMN.note;if(!n||!PMN.o.note||typeof started==='undefined'||!started)return;
 n.textContent=(slot==='manual'?'Saved':'Autosaved')+' · day '+((meta&&meta.day)|0);n.classList.add('on');clearTimeout(PMN.noteT);PMN.noteT=setTimeout(()=>n.classList.remove('on'),pmnReduced()?3000:2400);
 if(PMN.open)pmnDraw()}
async function pmnSaveNow(){if(PMN.saving)return;PMN.saving=1;PMN.msg='';pmnDraw();
 try{const m=await OORT.save.now('manual');PMN.msg='Saved. You can load it from this menu any time.';pmnSay('Game saved, day '+((m&&m.day)|0))}
 catch(e){const full=e&&(e.name==='QuotaExceededError'||/quota|full/i.test(String(e.message||e)));PMN.msg=full?'Could not save: this browser has no room left. Use Download save instead.':'Could not save: '+String(e&&e.message||e).slice(0,80);pmnSay(PMN.msg)}
 PMN.saving=0;if(PMN.open)pmnDraw()}
function pmnDoLoad(slot){try{OORT.save.autosave({on:false})}catch(e){} // the page-hide autosave must not rotate the slot we are about to read
 PMN.msg='Loading…';pmnDraw();
 try{OORT.save.resumeNext(slot)}catch(e){}
 const s=location.search||'';setTimeout(()=>{if(/(^|[?&])(new|resume)\b/.test(s))location.replace(location.pathname+'?resume='+encodeURIComponent(slot));else location.reload()},250)}
function pmnAX(k,v){try{OORT.access.set(k,v)}catch(e){}}
function pmnQuick(w){
 try{
  if(w==='cb'){const o=OORT.access.get(),ids=['off','prot','deut','trit','grey'],n=ids[(ids.indexOf(o.cb)+1)%ids.length];pmnAX('cb',n);if(n!=='off'&&!o.cbs)pmnAX('cbs',100);PMN.msg='Colour-blind assist: '+pmnAXlabel()+'.'}
  else if(w==='rm'){STG.o.rm=STG.o.rm?0:1;stgSave();stgApply();PMN.msg='Reduced motion '+(STG.o.rm?'on':'off')+'.'}
  else if(w==='hc'){STG.o.hc=STG.o.hc?0:1;stgSave();stgApply();PMN.msg='High contrast '+(STG.o.hc?'on':'off')+'.'}
  else if(w==='text'){const i=PMN_TEXT.indexOf(QO.text),v=PMN_TEXT[(i+1)%PMN_TEXT.length];QO.text=v;if(typeof qsSave==='function')qsSave();if(typeof qsApply==='function')qsApply();PMN.msg='Text size '+v+'%.'}
  else if(w==='subs'){const o=OORT.access.get();pmnAX('subs',o.subs?0:1);PMN.msg='Sound subtitles '+(o.subs?'off':'on')+'.'}
 }catch(e){PMN.msg='That setting is not available in this build.'}
 pmnSay(PMN.msg);pmnDraw()}
function pmnSettings(){if(typeof OORT==='undefined'||!OORT.settings)return;PMN.fromSet=1;const p=pmnEl();p.hidden=true;try{OORT.settings.open()}catch(e){p.hidden=false;PMN.fromSet=0}}
function pmnClick(e){const b=e.target.closest&&e.target.closest('button[data-p]');if(!b)return;const w=b.dataset.p;
 if(w==='resume')pmnClose(true);
 else if(w==='save')pmnSaveNow();
 else if(w==='load'){PMN.view='load';PMN.sel=null;PMN.msg='';pmnDraw()}
 else if(w==='controls'){PMN.view='controls';PMN.msg='';pmnDraw()}
 else if(w==='back'){PMN.view='main';PMN.sel=null;PMN.msg='';pmnDraw()}
 else if(w==='pick'){PMN.sel=PMN.sel===b.dataset.s?null:b.dataset.s;pmnDraw()}
 else if(w==='nopick'){PMN.sel=null;pmnDraw()}
 else if(w==='doload')pmnDoLoad(b.dataset.s);
 else if(w==='settings')pmnSettings();
 else pmnQuick(w)}
// ---------- keys: one capture listener, first in line ----------
function pmnKey(e){
 if(e.code==='Escape'&&e.type==='keydown'&&!e.repeat){PMN.escPanel=pmnPanelOpen()}
 if(typeof started==='undefined'||!started)return;
 if(PMN.open&&PMN.fromSet)return; // Settings (opened from the menu) is on screen and owns the keyboard
 if(PMN.open){ // the menu owns the keyboard: only focus movement and buttons get through
  const c=e.code;
  if(c==='Escape'){if(e.type==='keydown'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();if(performance.now()-PMN.openedAt>200){if(PMN.view!=='main'){PMN.view='main';PMN.sel=null;PMN.msg='';pmnDraw()}else pmnClose(false)}}else e.stopImmediatePropagation();return}
  if(c==='KeyO'&&e.type==='keydown'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)pmnSettings();return}
  if(c==='Tab'||c==='Enter'||c==='Space'||c==='NumpadEnter')return;
  if((c==='ArrowDown'||c==='ArrowUp')&&e.type==='keydown'){e.preventDefault();e.stopImmediatePropagation();pmnMove(c==='ArrowDown'?1:-1);return}
  e.stopImmediatePropagation();return}
 if(e.type==='keydown'&&e.code==='Escape')return; // handled after the other listeners had their say (pmnKeyLate)
 const remapped=typeof STG!=='undefined'&&STG.map&&!e._stg&&e.code in STG.map;
 // arrow keys turn the view instead of walking (keyboard-only play)
 if(PMN.o.arrows==='look'&&/^Arrow(Up|Down|Left|Right)$/.test(e.code)&&!(e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))){PMN.ak[e.code]=e.type==='keydown'?1:0;e.preventDefault();e.stopImmediatePropagation();return}
 // run as a toggle: tap Shift once to run, again to walk
 if(PMN.o.run==='toggle'&&(e.code==='ShiftLeft'||e.code==='ShiftRight')&&!remapped){
  e.stopImmediatePropagation();if(e.type==='keydown'&&!e.repeat){PMN.runOn=PMN.runOn?0:1;if(typeof keys==='object'){keys.ShiftLeft=PMN.runOn;keys.ShiftRight=0}pmnRunChip()}return}}
function pmnKeyLate(e){ // bubble phase: nobody closed a panel with this Esc, and nothing is open, so the pause menu opens
 if(e.code!=='Escape'||e.repeat||PMN.open||typeof started==='undefined'||!started)return;if(PMN.escPanel||pmnPanelOpen())return;
 if(performance.now()-PMN.openedAt<200)return;e.preventDefault();pmnOpen('key')}
function pmnRunChip(){const r=PMN.runEl;if(!r)return;r.classList.toggle('on',!!PMN.runOn&&PMN.o.run==='toggle');pmnSay(PMN.runOn?'Running':'Walking')}
function pmnMove(d){const p=PMN.el,bs=[...p.querySelectorAll('button:not(:disabled)')];if(!bs.length)return;const i=bs.indexOf(document.activeElement);bs[(i+d+bs.length)%bs.length].focus()}
// ---------- the pointer lock was lost: Esc in the browser (the key itself is never delivered), alt-tab, or a panel took the mouse ----------
function pmnLockChange(){if(document.pointerLockElement){PMN.locked=1;return}
 if(!PMN.locked)return;PMN.locked=0;if(PMN.open||typeof started==='undefined'||!started)return;
 setTimeout(()=>{if(PMN.open||document.pointerLockElement)return;if(pmnPanelOpen())return;if(performance.now()-PMN.openedAt<200)return;pmnOpen('lock')},30)}
// ---------- game controller: D-pad or left stick moves, A presses, B or Start goes back ----------
function pmnPad(dt){let g=null;try{const l=navigator.getGamepads?navigator.getGamepads():[];for(const x of l)if(x&&x.connected){g=x;break}}catch(e){}if(!g)return;
 const b=i=>!!(g.buttons[i]&&(g.buttons[i].pressed||g.buttons[i].value>.5)),ay=g.axes[1]||0,s=PMN.pad,now=performance.now();
 const edge=(k,v)=>{const r=v&&!s[k];s[k]=v;return r};
 if(edge('d',b(13)||ay>.6))pmnMove(1);else if(edge('u',b(12)||ay<-.6))pmnMove(-1);
 if(edge('a',b(0))){const f=document.activeElement;if(f&&PMN.el.contains(f)&&f.tagName==='BUTTON')f.click()}
 if(edge('b',b(1))){if(PMN.view!=='main'){PMN.view='main';PMN.sel=null;PMN.msg='';pmnDraw()}else pmnClose(false)}}
// ---------- per frame ----------
function pmnFrame(dt){
 if(!PMN.ready){try{pmnEl();PMN.ready=1;pmnWrap()}catch(e){return}}
 if(typeof started==='undefined'||!started)return;
 if(PMN.fromSet){if(typeof STG!=='undefined'&&!STG.open){PMN.fromSet=0;PMN.el.hidden=false;pmnDraw();const f=PMN.el.querySelector('button.pri');if(f)f.focus()}return} // Settings closed: back to the menu
 if(PMN.open){pmnPad(dt);return}
 // arrow keys turn the view
 if(PMN.o.arrows==='look'){const k=PMN.ak,tx=((k.ArrowRight?1:0)-(k.ArrowLeft?1:0))*1.9*dt,ty=((k.ArrowUp?1:0)-(k.ArrowDown?1:0))*1.2*dt*(PMN.o.inv?-1:1);
  if(tx||ty){try{yaw-=tx;pitch=Math.max(-1.45,Math.min(1.45,pitch+ty))}catch(e){}}}
 // autosave on a timer (the engine also saves at each dawn and when the page is hidden)
 if(PMN.o.auto>0){PMN.autoT+=dt;if(PMN.autoT>=PMN.o.auto*60){PMN.autoT=0;try{if(!(OORT.clock&&OORT.clock.paused))OORT.save.now('auto').catch(()=>{})}catch(e){}}}}
function pmnWrap(){ // every save (dawn, timer, manual) reports itself; failures are no longer silent
 try{const w0=OORT.save.write;OORT.save.write=async function(slot){try{const m=await w0.apply(this,arguments);if(m)pmnSaved(slot==='auto'?'auto':slot,m);return m}catch(e){try{if(typeof started!=='undefined'&&started&&PMN.note){PMN.note.textContent='Could not save: '+((e&&e.name==='QuotaExceededError')?'browser storage is full':'storage error')+'. Use Download save.';PMN.note.classList.add('on');clearTimeout(PMN.noteT);PMN.noteT=setTimeout(()=>PMN.note.classList.remove('on'),6000)}}catch(x){}throw e}}}catch(e){}
 try{if(OORT.toast&&!OORT.toast._pmn){const t0=OORT.toast;OORT.toast=function(t,o){try{pmnSay(String(t==null?'':t).slice(0,160))}catch(e){}return t0.apply(this,arguments)};OORT.toast._pmn=1}}catch(e){}}
// ---------- Settings page: a "Controls and saving" section ----------
function pmnBtn(k,v,label,cur){return`<button type="button" data-pmn="${k}" data-v="${v}" aria-pressed="${String(cur)===String(v)}">${label}</button>`}
function pmnSettingsHtml(){const o=PMN.o;return`<h3>Controls and saving</h3>
<div class="r" role="group" aria-label="Mouse look speed"><b>Mouse look speed</b>${PMN_SENS.map(v=>pmnBtn('sens',v,v+'%',o.sens)).join('')}</div>
<div class="r" role="group" aria-label="Vertical look"><b>Vertical look</b>${pmnBtn('inv',0,'Normal',o.inv)}${pmnBtn('inv',1,'Inverted',o.inv)}</div>
<div class="r" role="group" aria-label="Run"><b>Run</b>${pmnBtn('run','hold','Hold Shift',o.run)}${pmnBtn('run','toggle','Tap Shift to switch',o.run)}</div>
<div class="r" role="group" aria-label="Arrow keys"><b>Arrow keys</b>${pmnBtn('arrows','walk','Walk',o.arrows)}${pmnBtn('arrows','look','Turn the view (keyboard only)',o.arrows)}</div>
<div class="r" role="group" aria-label="Autosave"><b>Autosave every</b>${PMN_AUTO.map(a=>pmnBtn('auto',a[0],a[1],o.auto)).join('')}</div>
<p class="n">The game also saves at each dawn and when the tab is hidden. Esc opens the pause menu, where Save now and Load live.</p>
<div class="r" role="group" aria-label="Saved note"><b>Show a note after saving</b>${pmnBtn('note',1,'Yes',o.note)}${pmnBtn('note',0,'No',o.note)}</div>`}
function pmnSetClick(e){const b=e.target&&e.target.closest&&e.target.closest('button[data-pmn]');if(!b)return;e.preventDefault();e.stopPropagation();
 const k=b.dataset.pmn,v=b.dataset.v,n=(k==='run'||k==='arrows')?v:+v;PMN.o[k]=n;pmnStore();
 if(k==='run'){PMN.runOn=0;try{if(typeof keys==='object')keys.ShiftLeft=keys.ShiftRight=0}catch(x){}pmnRunChip()}
 if(k==='arrows')PMN.ak={};
 if(k==='auto')PMN.autoT=0;
 try{stgDraw()}catch(x){}}
function pmnWireSettings(){let done=0;
 try{const g=stgHtml;stgHtml=function(){const h=g.apply(this,arguments),i=h.indexOf('<h3>Keys</h3>');return i<0?h:h.slice(0,i)+pmnSettingsHtml()+h.slice(i)};done=1}catch(e){}
 document.addEventListener('click',pmnSetClick,true);return done}
function pmnInit(){addEventListener('keydown',pmnKey,true);addEventListener('keyup',pmnKey,true);addEventListener('keydown',pmnKeyLate,false);document.addEventListener('pointerlockchange',pmnLockChange);
 addEventListener('blur',()=>{PMN.ak={}});
 try{OORT.on('frame','pausemenu',pmnFrame)}catch(e){console.warn('[pausemenu] no frame hook',e)}
 pmnWireSettings();
 OORT.pause={get open(){return !!PMN.open},show:()=>pmnOpen('api'),hide:()=>pmnClose(false),toggle:()=>PMN.open?pmnClose(false):pmnOpen('api'),state:PMN};window.__pmn=PMN}
pmnInit();
"""
rep("let cur=null,hudT=0,last=performance.now(),nowT=0,texT=0;", PMN_JS + "let cur=null,hudT=0,last=performance.now(),nowT=0,texT=0;")
# the player stands still while the menu is open (the town clock is paused by the module itself)
rep("if(started){if(window.__EN)enFrame(dt);player(dt);guide(dt)}", "if(started){if(window.__EN)enFrame(dt);if(!PMN.open)player(dt);guide(dt)}")
# mouse look speed and inverted vertical look (Settings > Controls and saving)
rep("yaw-=e.movementX*.0023;pitch=clamp(pitch-e.movementY*.0023,-1.45,1.45)", "yaw-=e.movementX*.0023*PMN.o.sens/100;pitch=clamp(pitch-e.movementY*.0023*PMN.o.sens/100*(PMN.o.inv?-1:1),-1.45,1.45)")
# game controller Start and the touch Menu button open the pause menu (the Settings page is one button inside it)
rep("[B.START,'KeyO','tap'],    // settings", "[B.START,'Escape','tap'],  // pause menu")
rep("{id:'menu',label:'Menu',code:'KeyO',kind:'tap'}", "{id:'menu',label:'Menu',code:'Escape',kind:'tap'}")
