// ---------- wire-perf.js: FPS, draw-call and triangle readout (Settings toggle, default off) ----------
const PERF={on:false,el:null,t:0,n:0,acc:0};
try{PERF.on=localStorage.getItem('oort.perf')==='1'}catch(e){}
function perfShow(){if(!PERF.el){const d=document.createElement('div');d.style.cssText='position:fixed;left:8px;bottom:8px;z-index:9;font:12px/1.3 monospace;color:#cfe;background:rgba(0,0,0,.55);padding:3px 7px;border-radius:4px;pointer-events:none';document.body.appendChild(d);PERF.el=d}PERF.el.style.display=PERF.on?'block':'none'}
function perfSet(v){PERF.on=!!v;try{localStorage.setItem('oort.perf',v?'1':'0')}catch(e){}perfShow()}
OORT.on('frame','perf',()=>{if(!PERF.on)return;const nw=performance.now()/1000;PERF.n++;if(!PERF.t)PERF.t=nw;PERF.acc=nw-PERF.t;if(PERF.acc<.5)return;PERF.t=nw;const i=R.info;PERF.el.textContent=Math.round(PERF.n/PERF.acc)+' fps  '+i.render.calls+' draws  '+Math.round(i.render.triangles/1000)+'k tris';PERF.n=0});
perfShow();
try{const g=stgHtml;stgHtml=function(){const h=g.apply(this,arguments),i=h.lastIndexOf('<div class="r"'),b='<div style="margin-top:8px"><label><input type="checkbox" data-perf '+(PERF.on?'checked':'')+'> Show FPS, draw calls and triangles</label></div>';return i<0?h+b:h.slice(0,i)+b+h.slice(i)}}catch(e){}
document.addEventListener('change',e=>{const t=e.target;if(t&&t.hasAttribute&&t.hasAttribute('data-perf'))perfSet(t.checked)},true);
PERF.set=perfSet;window.__PERF=PERF;
