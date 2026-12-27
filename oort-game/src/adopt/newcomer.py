# adopt group: newcomer (file renamed from firsthour so it sorts after goals.py) (GitHub issues #107 to #112, #114, #129, #143 to #145, #159 to #161, #166, #169; review-2026-12-03).
# One IIFE inlined before the LAST "seed the city" marker (so the closure's $, el, started, QO, STG, HINT, TOAST, PL, yaw, lots, lvA, TP, cur exist).
# Only window.FH is global. Every UI fix is plain CSS plus a 250 ms tick; nothing touches the sim, money or any rnd() stream.
# See firsthour.ADOPT.md. Runs before goals.py and zones.py (sorted name): the edits below do not touch the strings those two replace.

def _fh_rep(a, b):
    global s
    assert s.count(a) >= 1, ('firsthour anchor missing', a[:60])
    s = s.replace(a, b)

# ---- #108 N: naming.js grabbed plain N in the capture phase and stopped it, so the Needs overlay (listed under N everywhere) never opened.
#      Naming moves to Shift+N; plain N now reaches qol.js (needs overlay).
_fh_rep("if(e.code!=='KeyN'||e.ctrlKey||e.metaKey||e.altKey||box||", "if(e.code!=='KeyN'||!e.shiftKey||e.ctrlKey||e.metaKey||e.altKey||box||")
# ---- #108 Ledger footer: say what G and N really do
_fh_rep(" · G plants the stake outdoors", " · G sets a snare outdoors · N shows needs · Shift+N names what you face")
# ---- #114 Ledger omen row: the brass bar shows the river's flow, so 'none read' contradicted it
_fh_rep("'The seers have not spoken.'", "'No seer has written a reading yet. The river\\'s flow today is in the brass bar at the top of the screen.'")
# ---- #111 Settings: opening focus lands on the panel, not on the first button (that put a cyan ring on 'Brisk' beside the brass ring on 'Standard')
_fh_rep("STG.open=1;stgDraw();p.hidden=false;const f=p.querySelector('button');if(f)f.focus();", "STG.open=1;stgDraw();p.hidden=false;p.tabIndex=-1;p.focus({preventScroll:true});")
# ---- #161 'Brisk' named both a day length and a build pace: the day length is now 'Short'
_fh_rep("[480,'Brisk (8 min)']", "[480,'Short (8 min)']")

# ---- #113 the cart parked at the 'your house' stop sat exactly on the spawn point, so a first-person newcomer looked down into its bed.
#      Carts now stand 3.5 m beside their stop (visual only; stops, fares and rides are unchanged).
_fh_rep("g.position.set(s.x,+y||0,s.z);", "const cxo=s.x+3.4,czo=s.z+1.6,cy=ENV.groundY?ENV.groundY(cxo,czo):0;g.position.set(cxo,+cy||0,czo);")

# ---- #107 Goals page: each 'Not yet' row says what it needs (still no percentage, no next-up list, no nag; Forest's quiet rule stays)
_fh_rep("g.done?g.text:''", "g.done?g.text:(window.FH&&FH.need?FH.need(g.id,g.title):'')")

_FH_JS = r"""
// ---------- adopt group: firsthour (first-hour guidance, legibility, layout) ----------
(function(){try{
const FH={goal:null,did:{},steps:[],t:0,shown:0,CFG:{tick:.25,goalHold:22}};
window.FH=FH;
const g$=id=>document.getElementById(id);
const zoomF=()=>Math.max(.5,((typeof QO!=='undefined'&&QO&&QO.text)||100)/100);
const isIn=()=>typeof started!=='undefined'&&started;
const esc=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));

// ===== CSS =====
const CSS=`
/* #129 #169 speech, bark and toasts are ink on parchment in every mode; high contrast is white on black */
#say{background:linear-gradient(180deg,#efe3c2,#e2d2a8)!important;color:#3a2a18!important;border:1px solid #a98a52!important;border-left:4px solid #8a5a2b!important}
#say b{color:#6a3f14!important}
#bark,#tag{background:#efe3c2!important;color:#3a2a18!important}
html.stg-hc #say,html.stg-hc #bark,html.stg-hc #tag,html.stg-hc .tst,html.stg-hc .tst.imp,html.stg-hc .tst.hint,html.stg-hc #fhgoal{background:#000!important;color:#fff!important;border:2px solid #fff!important;text-shadow:none!important}
html.stg-hc #say b,html.stg-hc #say .dopt,html.stg-hc #say .dopt b,html.stg-hc #say i{color:#ffd27a!important;border-color:#ffd27a!important}
html.stg-hc #say .dopt:hover{background:#2a2a2a!important}
html.stg-hc #ctx{background:#000!important;color:#fff!important;border:2px solid #fff!important}
/* #111 every small parchment dialog (name box, prompts): readable buttons and field */
[role=dialog][aria-modal=true]:not(#stg) button{background:#e4d3a6;color:#3a2a14;border:1px solid #8a6a3a;border-radius:3px;padding:5px 12px;font:600 14px Georgia,serif;cursor:pointer}
[role=dialog][aria-modal=true]:not(#stg) button:hover,[role=dialog][aria-modal=true]:not(#stg) button:focus-visible{background:#f3e7c3;outline:3px solid #8a5a2b}
[role=dialog][aria-modal=true]:not(#stg) input{background:#fffaf0;color:#2a1c0c;border:1px solid #8a6a3a;border-radius:2px;font:16px Georgia,serif}
html.stg-hc [role=dialog][aria-modal=true]:not(#stg){background:#000!important;color:#fff!important;border-color:#fff!important}
html.stg-hc [role=dialog][aria-modal=true]:not(#stg) button{background:#000;color:#fff;border:2px solid #fff}
html.stg-hc [role=dialog][aria-modal=true]:not(#stg) input{background:#000;color:#fff;border:2px solid #fff}
/* #111 #160 Settings: one clear selected choice (filled brass and a tick), opaque panel */
#stg{background:rgba(14,18,51,.985)!important}
html.stg-hc #stg{background:#000!important}
#stg button[aria-pressed=true]{background:#c79a4b!important;color:#1b1608!important;font-weight:700;outline:none!important}
#stg button[aria-pressed=true]::before{content:"\\2713\\00a0"}
#stg button:focus-visible{outline:3px solid #fff!important;outline-offset:1px}
#stg:focus{outline:none}
/* #112 #159 title screen: dim wall, readable text, four starts shown, centred */
body:not(.fh-in) #hud,body:not(.fh-in) #ctl,body:not(.fh-in) #fhgoal,body:not(.fh-in) #toasts,body:not(.fh-in) #minimap{visibility:hidden!important}
#start{background:rgba(10,12,34,.82)!important;overflow-y:auto;padding:18px 12px;justify-content:safe center}
#start{gap:8px!important}#start #go{position:sticky;bottom:10px;z-index:2;background:#1b2250!important;box-shadow:0 0 0 8px rgba(10,12,34,.9)}
#start .fhset{display:none}
@media(max-height:860px){#start p{font-size:15px}#start svg{width:64px;height:64px}#start h2{margin:6px 0}#start #scencards button{font-size:13px;padding:7px 10px}}
#start p{color:#efe6cf!important;text-shadow:0 1px 3px rgba(0,0,0,.8)}
#start #scen{width:min(760px,94vw);margin:8px auto!important;text-align:left}
#start #scen>summary{display:none}
#start #scencards{grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}
#start #scencards button{font-size:14px}
#start #bgCard{width:min(760px,94vw);margin:6px auto!important;text-align:left}
#start .fhhd{font:700 13px/1.2 var(--display,Georgia,serif);letter-spacing:.14em;text-transform:uppercase;color:#e9c987;margin:10px auto 2px;width:min(760px,94vw);text-align:left}
#start .fhcont{width:min(760px,94vw);margin:8px auto;padding:10px 14px;border:1px solid #c79a4b;border-radius:4px;background:rgba(199,154,75,.18);color:#fff;text-align:left}
#start .fhcont button{margin-left:10px}
#start .fhset{opacity:.9;font-size:13px}
#start #scencards button>span:nth-of-type(3){display:none}#start #scencards button:hover>span:nth-of-type(3),#start #scencards button:focus-visible>span:nth-of-type(3){display:inline}
/* #109 #169 the HUD, controls, toasts and goal never overlap; text size reflows */
#ctl{flex-wrap:wrap;justify-content:flex-end}
#fhgoal{position:fixed;z-index:3;left:12px;max-width:min(420px,calc(100vw - 24px));background:linear-gradient(180deg,#efe3c2,#e2d2a8);color:#3a2a18;border:1px solid #a98a52;border-left:4px solid #8a5a2b;border-radius:3px;padding:6px 12px 7px;font:15px/1.35 Georgia,'Iowan Old Style',serif;box-shadow:0 2px 10px rgba(0,0,0,.35);pointer-events:none;transition:opacity .8s}
#fhgoal b{font:700 11.5px var(--display,Georgia,serif);letter-spacing:.12em;text-transform:uppercase;color:#7a4a1c;display:block;margin-bottom:1px}
#fhgoal[hidden]{display:none}
#toasts{right:auto!important;left:12px;align-items:flex-start!important;max-width:min(340px,calc(100vw - 24px))!important}
body.fh-narrow #toasts{bottom:auto!important}
body.fh-full:not(.fh-narrow) #toasts{left:auto!important;right:12px;align-items:flex-end!important}
#hud #fhkeys{margin-top:8px;padding-top:6px;border-top:1px solid rgba(199,154,75,.4);font-size:13px;line-height:1.5}
#hud.hbm #fhkeys{display:none}
#fhkeys h4{margin:0 0 2px;font:700 11.5px var(--display,Georgia,serif);letter-spacing:.12em;text-transform:uppercase;color:var(--brass,#c79a4b)}
#fhkeys .r{display:flex;justify-content:space-between;gap:10px}
#fhkeys kbd{font:600 12px ui-monospace,Menlo,monospace;padding:0 6px;border:1px solid currentColor;border-radius:3px;white-space:nowrap}
#fhkeys p{margin:5px 0 0;color:var(--dim,#a9a58f);font-size:12.5px}
#keys{display:none!important}
/* #166 minimap sits bottom-right, clear of the HUD */
#minimap{left:auto!important;top:auto!important;right:12px!important;bottom:12px!important;z-index:6!important}
`;
const st=document.createElement('style');st.id='fhcss';st.textContent=CSS;document.head.appendChild(st);

// ===== layout: one top column, HUD first; controls drop under the HUD when they would overlap it; text-size zoom never pushes anything off screen =====
function fhLayout(){
 const z=zoomF(),W=innerWidth-24,hud=g$('hud'),ctl=g$('ctl'),bot=g$('bot'),gl=g$('fhgoal'),ts=g$('toasts');
 const narrow=innerWidth<900||z>1.25;document.body.classList.toggle('fh-full',!!(hud&&!hud.classList.contains('hbm')));document.body.classList.toggle('fh-narrow',narrow);
 if(hud){const hbm=hud.classList.contains('hbm');hud.style.maxWidth=Math.min(hbm?680:350,W/z)+'px';hud.style.maxHeight=(innerHeight-24)/z+'px';hud.style.overflowY=hbm?'':'auto'}
 if(ctl){ctl.style.maxWidth=(W/z)+'px'}
 if(bot){const pad=narrow?12:Math.min(364,.28*innerWidth);bot.style.paddingLeft=bot.style.paddingRight=(pad/z)+'px'}
 let y=10;const hr=hud&&hud.getBoundingClientRect();if(hr&&hr.height)y=hr.bottom+8;
 if(ctl){const cr=ctl.getBoundingClientRect();const stack=hr&&hr.right+10+cr.width+12>innerWidth;
  ctl.style.top=stack?(y/z)+'px':'';if(stack){y+=cr.height+8}}
 if(gl&&!gl.hidden){gl.style.zoom=z;gl.style.maxWidth=Math.min(420,W/z)+'px';gl.style.top=(y/z)+'px';y+=gl.getBoundingClientRect().height+8}
 if(ts){if(narrow)ts.style.top=y+'px';else ts.style.top=''}
}

// ===== #108 key help, in the H panel, built from the live key bindings =====
function kn(id,def){try{if(typeof STG!=='undefined'&&typeof stgKeyOf==='function'){const a=STG_ACT.find(x=>x[0]===id);if(a)return stgName(stgKeyOf(a))}}catch(e){}return def}
function fhKeysHTML(){
 const rows=[
  ['Walk','W A S D · mouse looks'],['Run · jump',kn('run','Shift').replace(/ (Left|Right)$/,'')+' · '+kn('jump','Space bar')],
  ['Interact',kn('use','E')],['Ledger',kn('ledger','L')],['Next task',kn('quest','J')],['Needs overlay',kn('needs','N')],['Name street, person or building','Shift+N'],
  ['Minimap','M'],['Time speed · pause',kn('time','T')+' · '+kn('pause','P')],['Settings',kn('menu','O')],['Travel stops','1 to 7'],['Set a snare outdoors','G'],['This list',kn('hud','H')]];
 return '<h4>Keys</h4>'+rows.map(r=>'<div class="r"><span>'+r[0]+'</span><kbd>'+esc(r[1])+'</kbd></div>').join('')+
  '<p>Money: 10 drips make a shell, 10 shells make a ring. Bread, stone and timber in the stores are loaves, dressed stone blocks and beams.</p>';
}
let keysFor='';
function fhKeys(){const hud=g$('hud');if(!hud)return;let k=g$('fhkeys');if(!k){k=document.createElement('div');k.id='fhkeys';hud.appendChild(k)}
 if(hud.classList.contains('hbm'))return;const h=fhKeysHTML();if(h!==keysFor){keysFor=h;k.innerHTML=h}}

// ===== #107 #110 first-hour guidance: one quiet goal line, one hint at a time =====
const GOALS=[
 {id:'talk',text:()=>'Walk up to Selvari beside your door and press '+kn('use','E')+' when the prompt appears.',done:()=>typeof el!=='undefined'&&el&&el.mode!=='greet'&&el.mode!=='opw'},
 {id:'tour',text:()=>'Follow Selvari round the town. Press '+kn('use','E')+' at each stop to move on.',done:()=>typeof el!=='undefined'&&el&&(el.mode==='follow'||el.mode==='wait')},
 {id:'ledger',text:()=>'Press '+kn('ledger','L')+' to read the Steward\'s Ledger. It keeps the town\'s books; page 6 lists what the town can become.',done:()=>!!FH.did.ledger},
 {id:'free',text:()=>'The town grows by itself, slowly, along the footpaths people wear. '+kn('time','T')+' makes time run faster. Go where you like. '+kn('quest','J')+' repeats your next task.',done:()=>FH.shown>FH.CFG.goalHold}
];
FH.GOALS=GOALS;
let seenTour=false;
function fhGoalTick(dt){
 if(!isIn())return;const gl=g$('fhgoal');if(!gl)return;
 // a resumed city has had its first hour: no goal line
 let resumed=false;try{resumed=!!(OORT.save&&OORT.save.resuming)}catch(e){}
 if(resumed&&!FH.did.__r){FH.did.__r=1;FH.steps=GOALS.map(x=>x.id)}
 const open=!!(g$('lg')&&!g$('lg').hidden&&g$('lg').offsetParent)||!!g$('stg')&&!g$('stg').hidden;
 let cur=null;for(const x of GOALS){if(FH.steps.includes(x.id))continue;let d=false;try{d=x.done()}catch(e){}if(d){FH.steps.push(x.id);continue}cur=x;break}
 FH.goal=cur;
 if(!cur){if(!gl.hidden){gl.hidden=true}return}
 if(cur.id==='free')FH.shown+=dt;
 const t=cur.text();if(gl.dataset.t!==t){gl.dataset.t=t;gl.innerHTML='<b>Next</b>'+esc(t)}
 const sy=g$('say');gl.hidden=false;gl.style.opacity=(open||(document.body.classList.contains('fh-narrow')&&sy&&!sy.hidden))?'0':'1';
}
// J with no quest running used to do nothing
addEventListener('keydown',e=>{if(!isIn()||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;if(/INPUT|TEXTAREA|SELECT/.test((e.target&&e.target.tagName)||''))return;
 if(e.code==='KeyL')FH.did.ledger=1;
 if(e.code==='KeyJ'){let n=0;try{n=(typeof QA!=='undefined'&&QA.length)|0}catch(x){}
  if(!n&&typeof TOAST!=='undefined'){TOAST.push(FH.goal?FH.goal.text():'No task is set. The town grows by itself; the Ledger (L), page 6, lists what it can become.',{prio:'info',kind:'goal',ledger:false})}}
},true);
// hints: one at a time, in teaching order (walk, look, use, then the rest), gentle gap
try{if(typeof HINT!=='undefined'){HINT.CFG.gap=16;HINT.CAT.use='Stand close to a person or a building. A line at the bottom of the screen says what '+kn('use','E')+' will do.';
 HINT.AUTO.length=0;
 HINT.AUTO.push({id:'walk',when:c=>c.started&&c.t>=3},{id:'look',when:c=>c.started&&c.t>=20},
  {id:'use',when:c=>c.near>0&&HINT.seen('walk')},{id:'toast',when:c=>c.toasts>0&&HINT.seen('use')},{id:'time',when:c=>c.t>=150},
  {id:'map',when:c=>c.t>=600},{id:'ledger',when:c=>c.t>=900},{id:'settings',when:c=>c.t>=1200},{id:'trail',when:c=>c.quests>0})}}catch(e){}
try{if(typeof TOAST!=='undefined'){TOAST.CFG.max=2;TOAST.CFG.ttl.hint=14}}catch(e){}

// ===== #107 Goals page: what each goal needs, in plain words (read from state; nothing is gated by it) =====
const NEED={'pop.12':'Reach 12 people in town.','house.1':'Finish one house.','reading.1':'Have a seer write a first reading (the divining pool in your house shows the river).','pop.25':'Reach 25 people.',
 'mill.1':'Build the windmill.','granary.1':'Build the granary.','pop.50':'Reach 50 people.','market.1':'Open the market on the plaza.','festival.1':'Hold a festival (they follow the calendar).','harvest.1':'Bring in a full harvest from the wheat fields.',
 'smithy.1':'Wait for a smith to settle and set up a forge near the mason\'s yard.','pop.100':'Reach 100 people.','quay.1':'Build the Fishers\' Quay at the cove.','temple.1':'Build the Temple of the Rising Water.','seerslodge.1':'Build a Seers\' Lodge.',
 'pop.250':'Reach 250 people.','lodge.1':'Build the Pale Lodge.','tower.1':'Finish the Great Diviner Tower on the hill crown.','castle.1':'Break ground on the castle.','pop.500':'Reach 500 people.','castle.2':'Finish every stage of the castle.',
 'lean.1':'Get the town through a famine.','memorial.1':'Raise a memorial name on the wall.','pop.1000':'Reach 1,000 people.','rich.1':'Fill the Crown Chest to sixteen payrolls.'};
FH.need=(id,title)=>NEED[id]||'';
// ===== #112 title screen =====
let titleDone=false;
function fhTitle(){
 const sc=g$('start');if(!sc||titleDone||isIn())return;
 const d=g$('scen');if(d){d.open=true}
 if(!sc.querySelector('.fhhd')&&d){
  const h1=document.createElement('div');h1.className='fhhd';h1.textContent='Choose where the story begins';d.parentNode.insertBefore(h1,d);
  let r=null;try{r=OORT.save&&OORT.save.resuming}catch(e){}
  if(r&&r.meta){const c=document.createElement('div');c.className='fhcont';c.innerHTML='Your city continues from day '+esc(r.meta.day||'?')+'. Press the button below to carry on.<button type="button">Start a new city instead</button>';
   c.querySelector('button').onclick=()=>{try{location.search='?new'}catch(e){}};d.parentNode.insertBefore(c,h1)}
  const go=g$('go');if(go){const n=document.createElement('p');n.className='fhset';n.textContent='Settings (O) open once you are in: text size, high contrast, keys and day length. Hold nothing back: everything is saved in this browser.';go.parentNode.insertBefore(n,go)}
 }
}

// ===== #143 #144 digits typed in a field must not travel; a lost focus drops held keys =====
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test((e.target&&e.target.tagName)||'')&&/^Digit/.test(e.code))e.stopImmediatePropagation()},true);
addEventListener('blur',()=>{try{if(typeof keys!=='undefined')for(const k in keys)keys[k]=false}catch(e){}});
document.addEventListener('visibilitychange',()=>{try{if(document.hidden&&typeof keys!=='undefined')for(const k in keys)keys[k]=false}catch(e){}});

// ===== #166 minimap: ground, cliffs, footpaths, houses, travel stops, north and a facing arrow =====
const MM={c:null,t:0,cell:4};
function mmUnder(me,size,range){
 if(!MM.c){MM.c=document.createElement('canvas');MM.c.width=MM.c.height=size*2}
 const cx=MM.c.getContext('2d'),k=size*2/(range*2);cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,MM.c.width,MM.c.height);
 const C=MM.cell,px=C*k+.6;
 for(let wz=-range;wz<range;wz+=C)for(let wx0=-range;wx0<range;wx0+=C){
  const x=me.x+wx0+C/2,z=me.z+wz+C/2;if(wx0*wx0+wz*wz>range*range)continue;
  if(x<-169||x>169||z<-229||z>0){cx.fillStyle='#6f8fa0';cx.fillRect((wx0+range)*k,(wz+range)*k,px,px);continue} // beyond the map: sea or sky
  const h=hAt(x,z),sl=Math.abs(hAt(x+3,z)-hAt(x-3,z))+Math.abs(hAt(x,z+3)-hAt(x,z-3)),i=CJ(z)*GW+CI(x);
  let col;if(solid[i]&1&&sl>3)col='#8d8a80';else if(sl>5)col='#9b9486';else{const t=Math.max(0,Math.min(1,h/40));col='rgb('+Math.round(176-t*40)+','+Math.round(188-t*30)+','+Math.round(122-t*30)+')'}
  if(lvA[i]>0)col=lvA[i]>2?'#d9c89a':lvA[i]>1?'#cdb98a':'#bfae7e';
  cx.fillStyle=col;cx.fillRect((wx0+range)*k,(wz+range)*k,px,px)}
 // houses and building sites
 for(const L of lots){if(!L.done&&!L.active)continue;const q=((L.x-me.x)+range)*k,r=((L.z-me.z)+range)*k,w=Math.max(4,(L.rad||3)*k*1.3);
  if(L.done){cx.fillStyle='#7a4b12';cx.fillRect(q-w/2,r-w/2,w,w)}else{cx.strokeStyle='#7a4b12';cx.lineWidth=1.5;cx.strokeRect(q-w/2,r-w/2,w,w)}}
 MM.t=0}
function fhMap(dt){
 const cv=g$('minimap');if(!cv||cv.style.display==='none')return;
 if(typeof MMAP==='undefined')return;const C=MMAP.CFG,me=PL,size=C.size,range=C.range;
 MM.t-=dt;if(MM.t<=0||!MM.c){MM.t=.5;mmUnder(me,size,range)}
 const cx=cv.getContext('2d'),k=2,kk=size/(range*2);
 cx.save();cx.setTransform(1,0,0,1,0,0);cx.globalCompositeOperation='destination-over';cx.drawImage(MM.c,0,0);cx.restore();
 cx.setTransform(k,0,0,k,0,0);
 // travel stops, numbered
 cx.font='700 9px Georgia,serif';cx.textAlign='center';cx.textBaseline='middle';
 TP.forEach((t,i)=>{const q=size/2+(t[0]-me.x)*kk,r=size/2+(t[2]-me.z)*kk,dx=q-size/2,dy=r-size/2;if(dx*dx+dy*dy>(size/2-7)*(size/2-7))return;
  cx.fillStyle='#fff7e0';cx.strokeStyle='#5a3a12';cx.lineWidth=1;cx.beginPath();cx.arc(q,r,5.5,0,6.283);cx.fill();cx.stroke();cx.fillStyle='#3a2a14';cx.fillText(String(i+1),q,r+.5)});
 // Selvari
 try{if(el){const q=size/2+(el.x-me.x)*kk,r=size/2+(el.z-me.z)*kk;if((q-size/2)**2+(r-size/2)**2<(size/2-4)**2){cx.fillStyle='#2f5fb0';cx.beginPath();cx.arc(q,r,3,0,6.283);cx.fill()}}}catch(e){}
 // you, with the way you face (north is up; forward is -z at yaw 0)
 const fx=-Math.sin(yaw),fz=-Math.cos(yaw),m=size/2;cx.fillStyle='#8c2f1b';cx.strokeStyle='#fff';cx.lineWidth=1.2;cx.beginPath();
 cx.moveTo(m+fx*8,m+fz*8);cx.lineTo(m-fz*4.5-fx*4,m+fx*4.5-fz*4);cx.lineTo(m+fz*4.5-fx*4,m-fx*4.5-fz*4);cx.closePath();cx.fill();cx.stroke();
 // north
 cx.fillStyle='#3a2a14';cx.font='700 11px Georgia,serif';cx.fillText('N',m,8);cx.beginPath();cx.moveTo(m,16);cx.lineTo(m-3,12);cx.lineTo(m+3,12);cx.fill();
}
if(typeof OORT!=='undefined'&&OORT.on){let mmWarned=0;OORT.on('frame','fhmap-z',dt=>{try{fhMap(dt)}catch(e){if(!mmWarned++)console.warn('[firsthour] minimap',e)}},{order:90})}

// ===== the 250 ms tick: layout, title, key list, goal =====
FH.map=fhMap;FH.under=mmUnder;let acc=0,lastT=performance.now();
function fhTick(){
 const now=performance.now(),dt=Math.min(1,(now-lastT)/1000);lastT=now;
 document.body.classList.toggle('fh-in',isIn());
 if(!g$('fhgoal')){const gl=document.createElement('div');gl.id='fhgoal';gl.hidden=true;gl.setAttribute('role','status');document.body.appendChild(gl)}
 fhTitle();fhGoalTick(dt);fhKeys();fhLayout();
}
setInterval(fhTick,FH.CFG.tick*1000);addEventListener('resize',fhLayout);
fhTick();
}catch(e){console.warn('[firsthour]',e)}})();
"""
_m = '// ---------- seed the city ----------'
_i = s.rindex(_m)
s = s[:_i] + _FH_JS + "\n" + s[_i:]
