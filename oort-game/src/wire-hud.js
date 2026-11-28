// ---------- wire-hud.js: light HUD that fades when idle, parchment dialogue panels (Forest, 27 Nov) ----------
(function(){
const st=document.createElement('style');st.textContent=`
:root{--parch:#efe3c2;--parch2:#e2d2a8;--ink:#3a2a18;--inkdim:#6b5436}
#say{background:linear-gradient(180deg,var(--parch),var(--parch2));color:var(--ink);border:1px solid #a98a52;border-left:4px solid #8a5a2b;box-shadow:0 3px 14px rgba(0,0,0,.45),inset 0 0 22px rgba(120,80,30,.18);border-radius:4px;font-family:Georgia,'Iowan Old Style',serif;font-size:17px;line-height:1.4}
#say b{color:#7a4a1c;font-family:var(--display);font-size:13px;letter-spacing:.12em;border-bottom:1px solid rgba(90,60,25,.3);padding-bottom:2px;margin-bottom:4px}
#say i,#say .dopt{color:var(--inkdim)}#say .dopt{color:#7a3f12!important}#say .dopt:hover{background:rgba(120,80,30,.14)}#say .dopt b{display:inline;border:0;color:#7a3f12;letter-spacing:0}
#bark,#tag{background:var(--parch)!important;color:var(--ink)!important;border:1px solid #a98a52;font-family:Georgia,serif}
#keys{display:none!important}
#hud h1,#store,#log,#omen,#ctl{transition:opacity 1.2s}
body.hud-idle #hud h1,body.hud-idle #store,body.hud-idle #log,body.hud-idle #omen,body.hud-idle #keys,body.hud-idle #ctl{opacity:0;pointer-events:none}
body.hud-idle #hud{background:transparent;box-shadow:none}`;document.head.appendChild(st);
let t=0;const wake=()=>{t=0;document.body.classList.remove('hud-idle')};
['mousemove','keydown','pointerdown','wheel','touchstart'].forEach(e=>addEventListener(e,e2=>{if(e==='mousemove'&&!e2.movementX&&!e2.movementY&&!(e2.clientX|e2.clientY))return;wake()},true));
window.__HUDIDLE={wake,secs:7};
OORT.on('frame','hud-idle',dt=>{if(typeof started==='undefined'||!started)return;t+=dt;const say=document.getElementById('say');if(say&&!say.hidden)t=0;if(t>window.__HUDIDLE.secs)document.body.classList.add('hud-idle')});
})();
