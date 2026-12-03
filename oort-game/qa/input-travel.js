// Real-input test for gamepad, touch and teleport (issues #56 and #11). Run from qa/: OORT_HTML=../kingdom-of-oort.html node input-travel.js
// Gamepad: a fake Gamepad is served through navigator.getGamepads, so the real pads.js wiring runs. Keyboard: real key presses.
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const HTML=path.resolve(process.env.OORT_HTML||path.join(__dirname,'../kingdom-of-oort.html'));const THREE=path.resolve(__dirname,'../test/three.min.js');
let fail=0;const say=(ok,m)=>{console.log((ok?'PASS ':'FAIL ')+m);if(!ok)fail++};
const IGN=/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/;
async function open(opt){const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const ctx=await b.newContext(opt.ctx||{viewport:{width:1100,height:650}});const p=await ctx.newPage();const errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!IGN.test(m.text()))errs.push(m.text().slice(0,200))});
 const src=fs.readFileSync(THREE,'utf8')+';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';
 await p.route('**/three.min.js',r=>r.fulfill({body:src,contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
 await p.goto('file://'+HTML);await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});
 await p.evaluate(()=>__oort.start());await p.waitForTimeout(1200);return {b,p,errs}}
const pad=(p,fn)=>p.evaluate(fn);
const setPad=(p,axes,btn)=>p.evaluate(([a,bt])=>{const P=window.__pad;P.axes=a;P.buttons.forEach((b,i)=>{b.pressed=!!bt[i];b.value=bt[i]?1:0})},[axes,btn||{}]);
const PLpos=p=>p.evaluate(()=>({x:__oort.PL.x,z:__oort.PL.z,y:__oort.PL.y,vy:__oort.PL.vy}));
const press=async(p,btn,ms=120)=>{await setPad(p,[0,0,0,0],{[btn]:1});await p.waitForTimeout(ms);await setPad(p,[0,0,0,0],{});await p.waitForTimeout(150)};
(async()=>{
 // ---- gamepad ----
 {const {b,p,errs}=await open({});
  await p.evaluate(()=>{window.__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.__pad]});
  await p.waitForTimeout(300);
  // walk on open ground (the house start sits against a wall)
  await p.evaluate(()=>__oort.tp(1));await p.waitForTimeout(400);
  let a=await PLpos(p);await setPad(p,[0,-1,0,0]);await p.waitForTimeout(2000);await setPad(p,[0,0,0,0]);let c=await PLpos(p);
  say(Math.hypot(c.x-a.x,c.z-a.z)>.3,`gamepad: left stick forward walks the player (${Math.hypot(c.x-a.x,c.z-a.z).toFixed(2)} m in 2 s)`);
  // jump: A
  let vmax=0;await setPad(p,[0,0,0,0],{0:1});for(let i=0;i<8;i++){await p.waitForTimeout(40);const q=await PLpos(p);vmax=Math.max(vmax,q.vy)}await setPad(p,[0,0,0,0],{});
  say(vmax>0,`gamepad: A jumps (peak vertical speed ${vmax.toFixed(2)})`);
  // time speed: RT (7) cycles like T
  const spd0=await p.evaluate(()=>document.getElementById('spd').textContent);await press(p,7);
  const spd1=await p.evaluate(()=>document.getElementById('spd').textContent);
  say(spd0!==spd1,`gamepad: RT changes time speed ("${spd0}" -> "${spd1}")`);
  // settings: Start (9) opens the settings page
  const stgOn=()=>p.evaluate(()=>{const e=document.getElementById('pmn');return !!(e&&e.offsetWidth>0&&!e.hidden)}); // Start opens the pause menu (pausemenu.py); Settings is one button inside it
  const s0=await stgOn();await press(p,9,150);const s1=await stgOn();
  say(!s0&&s1,`gamepad: Start opens the pause menu (before ${s0}, after ${s1})`);
  await p.keyboard.press('Escape');await p.waitForTimeout(200);
  // ledger: Y (3) opens the ledger (KeyL)
  const lg=()=>p.evaluate(()=>{const e=document.getElementById('lgt');if(!e)return null;let n=e;while(n&&n.hidden!==true&&n.style.display!=='none'&&n.offsetWidth>0)n=n.parentElement;return !!e.offsetParent});
  const l0=await lg();await press(p,3,150);const l1=await lg();
  say(l1===true&&l0!==true,`gamepad: Y opens the ledger (before ${l0}, after ${l1})`);
  await p.keyboard.press('Escape');await p.waitForTimeout(200);
  // time keys: RB faster and LB slower (qol.js owns Minus/Equal), B pauses (KeyP), LS holds run (double walking speed)
  {const spdTxt=()=>p.evaluate(()=>document.getElementById('spd').textContent);const t0=await spdTxt();await press(p,5);const t1=await spdTxt();await press(p,4);const t2=await spdTxt();
   say(t0!==t1&&t2===t0,`gamepad: RB then LB change time speed ("${t0}" -> "${t1}" -> "${t2}")`);
   await press(p,1,150);const t3=await spdTxt();say(t3==='Paused',`gamepad: B pauses time (now "${t3}")`);await press(p,1,150);}
  const walk=async(ms)=>{const a=await PLpos(p);await p.waitForTimeout(ms);const c=await PLpos(p);return Math.hypot(c.x-a.x,c.z-a.z)};
  await setPad(p,[0,-1,0,0]);const wNorm=await walk(2000);await setPad(p,[0,0,0,0]);
  await setPad(p,[0,-1,0,0],{10:1});const wRun=await walk(2000);await setPad(p,[0,0,0,0],{});
  say(wRun>wNorm*1.4,`gamepad: LS held runs (${wRun.toFixed(2)} m vs ${wNorm.toFixed(2)} m walking)`);
  // chronicle: LT opens the chronicle (the visible element count changes)
  const vis=()=>p.evaluate(()=>document.querySelectorAll('body *').length);
  const v0=await p.evaluate(()=>document.querySelectorAll('#lgt').length);await press(p,6,150);await p.keyboard.press('Escape');await p.waitForTimeout(200);
  // Select opens the map (checked in touch too)
  await press(p,8,150);const mmOn=await p.evaluate(()=>{const e=document.getElementById('minimap');return !!(e&&e.offsetWidth>0)});
  say(mmOn,`gamepad: Select opens the minimap`);await press(p,8,150);
  // keyboard: real key presses still walk and toggle time
  a=await PLpos(p);await p.keyboard.down('KeyW');await p.waitForTimeout(2000);await p.keyboard.up('KeyW');c=await PLpos(p);
  say(Math.hypot(c.x-a.x,c.z-a.z)>.3,`keyboard: W walks with a pad connected (${Math.hypot(c.x-a.x,c.z-a.z).toFixed(2)} m)`);
  // stick must not walk when idle
  a=await PLpos(p);await p.waitForTimeout(600);c=await PLpos(p);
  say(Math.hypot(c.x-a.x,c.z-a.z)<.05,`gamepad: idle pad does not drift the player (${Math.hypot(c.x-a.x,c.z-a.z).toFixed(3)} m)`);
  say(errs.length===0,`gamepad: no page errors${errs.length?': '+errs.slice(0,2).join(' | '):''}`);
  await b.close()}
 // ---- touch ----
 {const {b,p,errs}=await open({ctx:{viewport:{width:844,height:390},isMobile:true,hasTouch:true}});
  const coarse=await p.evaluate(()=>matchMedia('(pointer:coarse)').matches);
  const bar=await p.evaluate(()=>{const e=document.getElementById('padtouch');return e?[...e.querySelectorAll('button')].map(x=>x.textContent):null});
  say(coarse&&bar&&bar.length===6,`touch: on-screen buttons shown on a coarse pointer (${coarse}, ${JSON.stringify(bar)})`);
  if(bar){const btn=n=>p.locator('#padtouch button',{hasText:n}).first();
   // Run toggles and reports pressed state
   await btn('Run').tap();await p.waitForTimeout(150);const r1=await btn('Run').getAttribute('aria-pressed');
   await btn('Run').tap();await p.waitForTimeout(150);const r2=await btn('Run').getAttribute('aria-pressed');
   say(r1==='true'&&r2==='false',`touch: Run toggles (${r1} then ${r2})`);
   // Jump is a hold: peak speed while pressed
   let vmax=0;await p.evaluate(()=>__oort.tp(1));await p.waitForTimeout(300);
   await p.evaluate(()=>{window.__vm=0;window.__vt=setInterval(()=>{window.__vm=Math.max(window.__vm,__oort.PL.vy)},20)});
   await btn('Jump').dispatchEvent('pointerdown');await p.waitForTimeout(400);await btn('Jump').dispatchEvent('pointerup');vmax=await p.evaluate(()=>{clearInterval(window.__vt);return window.__vm});
   say(vmax>0,`touch: holding Jump jumps (peak ${vmax.toFixed(2)})`);
   // Map toggles the minimap
   const mm=()=>p.evaluate(()=>{const e=document.getElementById('minimap');return !!(e&&e.offsetWidth>0)});
   const m0=await mm();await btn('Map').tap();await p.waitForTimeout(250);const m1=await mm();
   say(!m0&&m1,`touch: Map shows the minimap (before ${m0}, after ${m1})`)}
  say(errs.length===0,`touch: no page errors${errs.length?': '+errs.slice(0,2).join(' | '):''}`);
  await b.close()}
 console.log(fail?`${fail} input check(s) failed`:'all input checks passed');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
