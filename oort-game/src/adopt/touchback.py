# adopt group: touchback (Forest 3 Dec: "Can't escape some UI in mobile mode").
# One file. No rep() anchors in the game script: it appends one standalone <script> before </body>, so it cannot clash with other adopt files.
# Test: qa/touch-dismiss.js. Notes: src/adopt/touchback.ADOPT.md.
_TB_JS = r"""
// ---------- touchback: every panel can be closed with a finger or a pad (no Escape key needed) ----------
(function(){
if(window.__TB)return;
const IGN='hud,ctl,toasts,bot,padtouch,minimap,needs,fhgoal,fxt,quest,keys,tag,dot,hb,hbo,camv,stgb,twq,bark,ophint,wtUnder,fin-live,go,tbk,tbcss,say,ctx,festcard,mdl,dlgdata'.split(',');
// panels we know: [selector, tap outside closes it]. Anything else big and fixed on screen is found by the generic scan below.
const KNOWN=[['#lg',1],['#stg',1],['#qp',1],['#carts-panel',1],['#cr',1],['#court',1],['#smug',1],['#divine',1],['#divine2',1],['#car-panel',1],['#shp',1],['#festgame',0],['#say',0]];
const TB=window.__TB={touch:false,pad:false,pushed:false,skip:false,coarse:false};
try{TB.coarse=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&navigator.maxTouchPoints>0)}catch(e){}
const vis=el=>{if(!el||!el.isConnected||el.hidden)return false;const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<.05)return false;const r=el.getBoundingClientRect();if(r.width<8||r.height<8)return false;if(r.right<0||r.bottom<0||r.left>innerWidth||r.top>innerHeight)return false;if(el.checkVisibility&&!el.checkVisibility())return false;return true};
const titleUp=()=>{const g=document.getElementById('go');return !!(g&&vis(g))};
// all open panels, lowest first
function open(){
 if(titleUp())return [];
 const out=[],seen=new Set();
 const add=(el,outside)=>{if(seen.has(el)||!vis(el))return;seen.add(el);out.push({el,outside,z:+getComputedStyle(el).zIndex||0,i:out.length})};
 for(const [sel,o] of KNOWN){const el=document.querySelector(sel);if(!el)continue;if(sel==='#say'){if(vis(el)&&el.querySelector('.dopt'))add(el,0);continue}add(el,o)}
 for(const el of document.body.children){
  if(el.id&&IGN.includes(el.id)||/^(SCRIPT|STYLE|CANVAS|LINK)$/.test(el.tagName)||el.id==='tbk')continue;
  const cs=getComputedStyle(el);if(cs.position!=='fixed'&&cs.position!=='absolute')continue;if(cs.pointerEvents==='none')continue;
  const r=el.getBoundingClientRect();if(r.width*r.height<.2*innerWidth*innerHeight)continue;if((+cs.zIndex||0)<3)continue;
  add(el,1)}
 out.sort((a,b)=>a.z-b.z||a.i-b.i);return out}
const topmost=()=>{const o=open();return o.length?o[o.length-1]:null};
const CLOSEBTN=/^\s*(✕|×|close|leave|done|back|cancel|exit|goodbye|skip|dismiss|not now|no thanks)/i;
function esc(el){const o={key:'Escape',code:'Escape',keyCode:27,which:27,bubbles:true,cancelable:true};try{(el&&el.isConnected?el:window).dispatchEvent(new KeyboardEvent('keydown',o));window.dispatchEvent(new KeyboardEvent('keyup',o))}catch(e){}}
// close the topmost panel: its own Escape handling first, then its own Close/Leave button, then hide it as the last resort
function back(){
 const t=topmost();if(!t)return false;const el=t.el;
 if(el.id==='say'){el.hidden=true;return true}
 esc(el);
 setTimeout(()=>{if(!vis(el))return;const b=[...el.querySelectorAll('button,[role=button],a')].filter(x=>vis(x)&&CLOSEBTN.test(x.textContent||x.getAttribute('aria-label')||''))[0];if(b)b.click();
  setTimeout(()=>{if(vis(el)){el.hidden=true;el.style.display='none'}},120)},100);
 return true}
TB.open=()=>open().map(o=>o.el);TB.back=back;TB.topmost=()=>{const t=topmost();return t&&t.el};
// ---- the Back button: only on touch screens, only while a panel is open ----
let btn=null;
function css(){if(document.getElementById('tbcss'))return;const s=document.createElement('style');s.id='tbcss';s.textContent='#tbk{position:fixed;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));z-index:100000;min-width:64px;min-height:48px;padding:0 16px;font:bold 16px Georgia,serif;background:#efe2c4;color:#1d1a16;border:2px solid #6b5636;border-radius:6px;box-shadow:0 2px 0 #6b5636,0 6px 14px rgba(0,0,0,.35);touch-action:manipulation;display:none}#tbk:active{background:#d9c89a}';document.head.appendChild(s)}
function ensure(){if(btn)return btn;css();btn=document.createElement('button');btn.id='tbk';btn.type='button';btn.textContent='✕ Back';btn.setAttribute('aria-label','Close this panel');
 btn.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation()});btn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();back()});document.body.appendChild(btn);return btn}
// ---- the phone Back gesture or button closes the panel instead of leaving the page ----
function hist(isOpen){
 try{if(isOpen&&!TB.pushed){history.pushState({tb:1},'');TB.pushed=true}
  else if(!isOpen&&TB.pushed){TB.pushed=false;TB.skip=true;history.back()}}catch(e){}}
addEventListener('popstate',()=>{if(TB.skip){TB.skip=false;return}TB.pushed=false;if(open().length)back()});
let was=false;
function tick(){
 const o=open(),on=o.length>0;
 if((TB.touch||TB.coarse)){const b=ensure();const show=on;if(b.style.display!==(show?'block':'none'))b.style.display=show?'block':'none'}
 if(on!==was){was=on;if(TB.touch||TB.coarse)hist(on)}
}
setInterval(tick,150);
// ---- tap outside a panel closes it (a short tap, not a camera drag) ----
let dn=null;
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen'){TB.touch=true;dn={x:e.clientX,y:e.clientY,t:performance.now(),el:e.target}}else dn=null},true);
addEventListener('pointerup',e=>{const d=dn;dn=null;if(!d||e.pointerType==='mouse')return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>12||performance.now()-d.t>450)return;
 const t=topmost();if(!t||!t.outside)return;const x=d.el;if(t.el.contains(x))return;if(x&&x.closest&&x.closest('#padtouch,#tbk,#ctl,#toasts,#hud,#stgb'))return;back()},true);
// ---- gamepad B: the pad sends a synthetic P (pause); while a panel is open, B closes it instead ----
addEventListener('keydown',e=>{if(e.isTrusted||e.code!=='KeyP'||!open().length)return;e.stopImmediatePropagation();e.preventDefault();TB.pad=true;back()},true);
addEventListener('gamepadconnected',()=>{TB.pad=true});
})();
"""
# insert FIRST (before everything): its key listeners must sit ahead of the panels' own, which swallow keys while open. It only touches the DOM at run time, so it needs nothing from the game script.
s = '<script>' + _TB_JS + '</script>\n' + s
