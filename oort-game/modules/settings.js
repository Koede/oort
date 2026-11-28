// ---------- settings.js: full settings page (O) and accessibility basics (plan item F1) ----------
// Replaces the small O panel from qol.js with one dialog: day length, build pace, fastest time speed, key remap,
// reduced motion, easy-read font, high contrast, text size, plus every option the old panel had (preset, difficulty,
// hints, money, low-spec, auto-slow). Saved in this browser only (localStorage 'oort.settings2'); never touches the seed,
// the save file or the layout. Inlined in the game closure after qol.js. See settings.ADOPT.md.
// Reads (all optional, guarded): $, started, DAY, BS, BSV, setBS, SPD, spI, qlSpeed, bobT, keys, QO, QL, qsSave, qsApply, OORT.
var STG={o:{dayLen:1200,pace:2,fast:5,rm:0,hc:0,font:0,pause:1,keys:{}},cap:null,open:0,map:null,was:null,prev:null};
const STG_K='oort.settings2';
const STG_ACT=[ // [id, label, default codes (first is canonical)]
 ['fwd','Walk forward',['KeyW']],['back','Walk back',['KeyS']],['left','Step left',['KeyA']],['right','Step right',['KeyD']],
 ['run','Run',['ShiftLeft','ShiftRight']],['jump','Jump',['Space']],['use','Interact',['KeyE']],['time','Time speed',['KeyT']],
 ['pause','Pause',['KeyP']],['menu','This settings page',['KeyO']],['ledger','Ledger',['KeyL']],['needs','Needs overlay',['KeyN']],
 ['quest','Quest trail',['KeyJ']],['hud','Full chronicle and keys',['KeyH']]];
const STG_DAYS=[[480,'Brisk (8 min)'],[1200,'Standard (20 min)'],[2400,'Long (40 min)'],[3600,'Leisurely (60 min)']];
const STG_PACE=[[1,'Relaxed ×0.5'],[2,'Steady ×1'],[3,'Brisk ×2'],[4,'Rapid ×4']]; // slider index into BSV
const STG_FAST=[[3,'×4'],[4,'×8'],[5,'×16']]; // index into SPD
const STG_RESERVED=/^(Escape|Tab|Enter|Meta|Control|Alt|F\d+|ContextMenu|CapsLock|NumLock)/;
function stgName(c){if(!c)return'none';return c.replace(/^Key/,'').replace(/^Digit/,'').replace('Space','Space bar').replace(/^Numpad/,'Pad ').replace(/(Left|Right)$/,' $1').replace(/^Arrow/,'Arrow ').trim()}
function stgKeyOf(a){return STG.o.keys[a[0]]||a[2][0]}
function stgBuildMap(){ // physical code -> canonical code the game expects ('' = swallow)
 const m={},active={};
 for(const a of STG_ACT){const c=STG.o.keys[a[0]];if(c&&c!==a[2][0]){m[c]=a[2][0];active[c]=1}else for(const d of a[2])active[d]=1}
 for(const a of STG_ACT)for(const d of a[2])if(!active[d]&&!(d in m))m[d]=''; // a default key that moved away must not also fire its old action
 STG.map=Object.keys(m).length?m:null}
function stgLoad(){try{const o=JSON.parse(localStorage.getItem(STG_K)||'null');if(o)Object.assign(STG.o,o,{keys:Object.assign({},o.keys||{})})}catch(e){}
 try{const mq=matchMedia('(prefers-reduced-motion: reduce)'),hq=matchMedia('(prefers-contrast: more)');if(localStorage.getItem(STG_K)==null){if(mq.matches)STG.o.rm=1;if(hq.matches)STG.o.hc=1}}catch(e){}}
function stgSave(){try{localStorage.setItem(STG_K,JSON.stringify(STG.o))}catch(e){}}
function stgStyle(){if(document.getElementById('stgcss'))return;const s=document.createElement('style');s.id='stgcss';s.textContent=`
:focus-visible{outline:3px solid #ffd27a;outline-offset:2px}
html.stg-hc{--panel:rgba(0,0,0,.94);--stone:#fff;--dim:#ececec;--brass:#ffd27a;--amber:#ffd27a;--cyan:#7fe6ff;--verd:#8fe3cf}
html.stg-hc button,html.stg-hc #stg button{border:2px solid #fff!important}
html.stg-font *:not(canvas){font-family:"Atkinson Hyperlegible",Verdana,Tahoma,"Trebuchet MS",sans-serif!important;letter-spacing:.015em}
html.stg-rm *{transition:none!important;animation:none!important;scroll-behavior:auto!important}
#stg{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:12;width:min(640px,94vw);max-height:86vh;overflow:auto;background:var(--panel,rgba(14,18,51,.94));color:var(--stone,#e9e1d0);border-left:3px solid var(--brass,#c79a4b);border-radius:4px;padding:14px 18px;font-size:15px;line-height:1.45;backdrop-filter:blur(3px)}
#stg h2{margin:0 0 4px;font-size:20px}#stg h3{margin:14px 0 4px;font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--brass,#c79a4b)}
#stg .r{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin:3px 0}#stg .r>b{min-width:150px;font-weight:600}
#stg button{margin:1px;padding:5px 10px;min-height:34px}#stg button[aria-pressed=true]{outline:2px solid var(--brass,#c79a4b);background:rgba(199,154,75,.22)}
#stg .n{opacity:.75;font-size:13px;margin:0 0 2px}#stg label{display:block;margin:3px 0}
#stg .k{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:2px 0}#stg .k kbd{min-width:72px;display:inline-block;text-align:center;padding:2px 8px;border:1px solid currentColor;border-radius:4px}
@media(max-width:620px){#stg .r>b{min-width:100%}}`;document.head.appendChild(s)}
function stgApply(){const h=document.documentElement;h.classList.toggle('stg-hc',!!STG.o.hc);h.classList.toggle('stg-font',!!STG.o.font);h.classList.toggle('stg-rm',!!STG.o.rm);
 if(typeof QO!=='undefined')QO.rm=STG.o.rm?1:0; // keeps the old toggle honest
 if(typeof DAY!=='undefined'){try{DAY=+STG.o.dayLen||1200}catch(e){}} // needs `let DAY` (see ADOPT)
 stgBuildMap()}
function stgPace(){if(typeof setBS==='function')try{setBS(STG.o.pace)}catch(e){}}
// ---------- key remap: a capture-phase listener turns a physical key into the canonical one before the game sees it ----------
function stgKey(e){
 if(e._stg)return;
 const t=e.target,typing=t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&!(t.type==='checkbox'||t.type==='radio'||t.type==='range'||t.type==='button');
 if(STG.cap&&e.type==='keydown'){ // waiting for the new key for one action
  e.preventDefault();e.stopImmediatePropagation();
  if(e.code==='Escape'){STG.cap=null;stgDraw();return}
  if(STG_RESERVED.test(e.code))return;
  stgAssign(STG.cap,e.code);STG.cap=null;stgDraw();return}
 if(STG.open){ // the page is open: no game key may leak through (a held W would keep walking)
  if(e.type==='keydown'&&e.code==='Escape'){e.preventDefault();stgClose();}
  else if(e.type==='keydown'&&e.code==='Tab')stgTrap(e);
  e.stopImmediatePropagation();return}
 if(typing)return;
 const c=STG.map&&e.code in STG.map?STG.map[e.code]:e.code;
 if(c==='KeyO'&&e.type==='keydown'&&typeof started!=='undefined'&&started){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)stgToggle();return}
 if(!STG.map||!(e.code in STG.map))return;
 e.stopImmediatePropagation();e.preventDefault();if(!c)return;
 const ne=new KeyboardEvent(e.type,{code:c,key:e.key,repeat:e.repeat,shiftKey:e.shiftKey,bubbles:true,cancelable:true});ne._stg=1;(t||document.body).dispatchEvent(ne)}
addEventListener('keydown',stgKey,true);addEventListener('keyup',stgKey,true);
function stgAssign(id,code){const a=STG_ACT.find(x=>x[0]===id);if(!a)return;
 const other=STG_ACT.find(x=>x[0]!==id&&stgKeyOf(x)===code);
 if(other){const mine=stgKeyOf(a);if(mine===other[2][0])delete STG.o.keys[other[0]];else STG.o.keys[other[0]]=mine}
 if(code===a[2][0])delete STG.o.keys[id];else STG.o.keys[id]=code;
 // a swap that lands an action back on its own default is stored as "default"
 for(const x of STG_ACT)if(STG.o.keys[x[0]]===x[2][0])delete STG.o.keys[x[0]];
 stgSave();stgBuildMap()}
// ---------- the page ----------
function stgBtn(k,v,label,cur){return`<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(cur)===String(v)}">${label}</button>`}
function stgTog(label,k,on,src){return`<label><input type="checkbox" data-t="${k}" ${on?'checked':''}${src?` data-s="${src}"`:''}> ${label}</label>`}
function stgHtml(){const O=STG.o,q=typeof QO!=='undefined'?QO:null,L=typeof QL!=='undefined'?QL:null;
 const bs=typeof $==='function'&&$('bs')?+$('bs').value:O.pace;
 let h=`<h2 id="stgt">Settings</h2><p class="n">Saved in this browser only. Nothing here changes your city's seed or save. Esc closes.</p>
<h3>Time and pace</h3>
<div class="r" role="group" aria-label="Day length"><b>Day length</b>${STG_DAYS.map(d=>stgBtn('dayLen',d[0],d[1],O.dayLen)).join('')}</div>
<div class="r" role="group" aria-label="Build pace"><b>Build pace</b>${STG_PACE.map(d=>stgBtn('pace',d[0],d[1],bs)).join('')}</div><p class="n">Build pace is the same as the slider (and the [ ] keys) and is remembered next visit.</p>
<div class="r" role="group" aria-label="Fastest time speed"><b>Fastest time speed</b>${STG_FAST.map(d=>stgBtn('fast',d[0],d[1],O.rm?Math.min(O.fast,3):O.fast)).join('')}</div>
${stgTog('Pause time while this page is open','pause',O.pause)}`;
 if(L&&L.auto)h+=`<div style="margin-top:4px">Slow time to ×1 automatically for:</div>${stgTog('conversations','talk',L.auto.talk,'a')}${stgTog('big town events','event',L.auto.event,'a')}${stgTog('the first Torrent','torrent',L.auto.torrent,'a')}${stgTog('new warnings','warn',L.auto.warn,'a')}`;
 h+=`<h3>Reading and seeing</h3>
${q?`<div class="r" role="group" aria-label="Text size"><b>Text size</b>${[90,100,125,150,200,250].map(v=>stgBtn('text',v,v+'%',q.text)).join('')}</div>`:''}
${stgTog('Easy-read font (Atkinson Hyperlegible if installed, else Verdana)','font',O.font)}
${stgTog('High contrast (black panels, white text, brighter accents)','hc',O.hc)}
${q?stgTog('Hints','hints',q.hints,'q')+`<div class="r" role="group" aria-label="Money"><b>Money shown as</b>${['coins','drips'].map(v=>stgBtn('money',v,v,q.money)).join('')}</div>`:''}
<h3>Comfort</h3>
${stgTog('Reduced motion: no head bob, no screen-flash day cycle (time speed capped at ×4), no UI fades','rm',O.rm)}
${q?stgTog('Low-spec mode (sharper frame rate, fewer particles)','low',q.low,'q'):''}
${q&&q.diff!=null?`<div class="r" role="group" aria-label="Difficulty"><b>Difficulty</b>${['Gentle','Standard','Hard'].map(v=>stgBtn('diff',v,v,q.diff)).join('')}</div><p class="n">Gentle: nothing you build is ever lost and nobody leaves while there is food.</p>`:''}
<h3>Keys</h3><p class="n">Choose Change, then press the new key. Esc cancels. Arrow keys always walk; 1 to 7 travel; Esc and Tab cannot be bound. A key already in use swaps places.</p>`;
 for(const a of STG_ACT){const c=stgKeyOf(a),cap=STG.cap===a[0];h+=`<div class="k"><span>${a[1]}</span><span><kbd>${cap?'press a key…':stgName(c)}</kbd> <button type="button" data-c="${a[0]}" aria-label="Change key for ${a[1]}">${cap?'Cancel':'Change'}</button></span></div>`}
 h+=`<div class="r" style="margin-top:12px"><button type="button" data-a="keys">Reset keys</button><button type="button" data-a="all">Reset everything</button><button type="button" data-a="close" style="margin-left:auto">Close</button></div>`;
 return h}
function stgEl(){let p=document.getElementById('stg');if(!p){p=document.createElement('div');p.id='stg';p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');p.setAttribute('aria-labelledby','stgt');p.hidden=true;document.body.appendChild(p);
 p.addEventListener('click',stgClick);p.addEventListener('change',stgChange)}return p}
function stgDraw(){const p=stgEl(),y=p.scrollTop,f=document.activeElement&&p.contains(document.activeElement)?(document.activeElement.dataset.c?'c':document.activeElement.dataset.k?'k:'+document.activeElement.dataset.k:null):null,fid=document.activeElement&&document.activeElement.dataset?JSON.stringify(document.activeElement.dataset):'';
 p.innerHTML=stgHtml();p.scrollTop=y;
 if(fid&&fid!=='{}'){const d=JSON.parse(fid),sel=Object.keys(d).map(k=>`[data-${k}="${d[k]}"]`).join('');const n=p.querySelector('button'+sel+',input'+sel);if(n)n.focus()}}
function stgClick(e){const b=e.target.closest('button');if(!b)return;
 if(b.dataset.c){STG.cap=STG.cap===b.dataset.c?null:b.dataset.c;stgDraw();return}
 if(b.dataset.a==='close'){stgClose();return}
 if(b.dataset.a==='keys'){STG.o.keys={};stgSave();stgBuildMap();stgDraw();return}
 if(b.dataset.a==='all'){const k=STG.o;Object.assign(k,{dayLen:1200,pace:2,fast:5,rm:0,hc:0,font:0,pause:1,keys:{}});stgSave();stgApply();stgPace();if(typeof QO!=='undefined'){Object.assign(QO,{text:100,hints:1,money:'coins',low:0,diff:'Gentle',preset:'Standard'});if(typeof qsSave==='function')qsSave();if(typeof qsApply==='function')qsApply()}stgDraw();return}
 const k=b.dataset.k,v=b.dataset.v;if(!k)return;
 if(k==='dayLen')STG.o.dayLen=+v;else if(k==='pace'){STG.o.pace=+v;stgPace()}else if(k==='fast')STG.o.fast=+v;
 else if(typeof QO!=='undefined'&&(k==='text'||k==='money'||k==='diff')){QO[k]=k==='text'?+v:v;if(typeof qsSave==='function')qsSave();if(typeof qsApply==='function')qsApply()}
 stgSave();stgApply();stgDraw()}
function stgChange(e){const t=e.target,k=t.dataset.t;if(!k)return;const on=t.checked?1:0;
 if(t.dataset.s==='a'&&typeof QL!=='undefined'&&QL.auto){QL.auto[k]=on;if(typeof qsSave==='function')qsSave()}
 else if(t.dataset.s==='q'&&typeof QO!=='undefined'){QO[k]=on;if(typeof qsSave==='function')qsSave();if(typeof qsApply==='function')qsApply()}
 else STG.o[k]=on;
 stgSave();stgApply();stgDraw()}
function stgTrap(e){const p=stgEl(),f=[...p.querySelectorAll('button,input')].filter(x=>!x.disabled);if(!f.length)return;const i=f.indexOf(document.activeElement);
 if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}else if(i<0){e.preventDefault();f[0].focus()}}
function stgOpen(){if(STG.open)return;stgStyle();const p=stgEl();STG.prev=document.activeElement;if(document.pointerLockElement)document.exitPointerLock();
 if(typeof keys==='object')for(const k in keys)keys[k]=0; // nothing may keep walking
 if(typeof $==='function'&&$('qp'))$('qp').hidden=true;
 STG.open=1;stgDraw();p.hidden=false;const f=p.querySelector('button');if(f)f.focus();
 if(STG.o.pause&&typeof OORT!=='undefined'&&OORT.clock&&!OORT.clock.paused){OORT.clock.paused=true;STG.was=1}
 try{if(typeof log==='function'){}}catch(e){}}
function stgClose(){if(!STG.open)return;STG.open=0;STG.cap=null;const p=stgEl();p.hidden=true;
 if(STG.was){STG.was=0;if(typeof OORT!=='undefined'&&OORT.clock&&OORT.clock.paused)OORT.clock.paused=false}
 if(typeof keys==='object')for(const k in keys)keys[k]=0;
 try{if(STG.prev&&STG.prev.focus)STG.prev.focus()}catch(e){}STG.prev=null}
function stgToggle(){STG.open?stgClose():stgOpen()}
// ---------- per-frame: reduced motion and the time-speed cap ----------
function stgFrame(){
 if(!STG.ready){try{stgApply();stgPace();STG.ready=1}catch(e){return}} // DAY and setBS are declared after this module runs, so apply on the first frame
 if(STG.o.rm&&typeof bobT!=='undefined')bobT=0; // player() adds a few milliradians after this, so the eye stays level (no head bob)
 if(typeof spI!=='undefined'&&typeof qlSpeed==='function'){const cap=Math.min(STG.o.fast,STG.o.rm?3:5);if(spI>cap)qlSpeed(cap)}}
function stgInit(){stgLoad();stgStyle();
 // a button for touch screens only (Forest: desktop stays minimal), next to the time and build controls
 const touch=matchMedia('(pointer: coarse)').matches||('ontouchstart' in window&&navigator.maxTouchPoints>0),c=document.getElementById('ctl');if(touch&&c&&!document.getElementById('stgb')){const b=document.createElement('button');b.id='stgb';b.type='button';b.textContent='⚙ Settings';b.title='Settings (O)';b.setAttribute('aria-label','Open settings');b.onclick=()=>stgToggle();c.appendChild(b)}
 if(typeof OORT!=='undefined'&&OORT.on)OORT.on('frame','settings',stgFrame);
 OORT.settings={get:()=>JSON.parse(JSON.stringify(STG.o)),open:stgOpen,close:stgClose,keyFor:id=>{const a=STG_ACT.find(x=>x[0]===id);return a?stgKeyOf(a):null}};
 window.__settings=STG}
stgInit();
