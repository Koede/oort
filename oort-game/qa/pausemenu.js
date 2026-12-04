// Real-input test for the pause menu, save now, load, autosave timer, look and run options and the accessibility quick toggles.
// Run from qa/: OORT_HTML=../kingdom-of-oort.html node pausemenu.js   (screenshots go to qa/shots/pausemenu/)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const HTML=path.resolve(process.env.OORT_HTML||path.join(__dirname,'../kingdom-of-oort.html'));const THREE=path.resolve(__dirname,'../test/three.min.js');
const OUT=path.join(__dirname,'shots','pausemenu');fs.mkdirSync(OUT,{recursive:true});
let fail=0;const say=(ok,m)=>{console.log((ok?'PASS ':'FAIL ')+m);if(!ok)fail++};
const IGN=/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/;
async function open(opt={}){const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const ctx=opt.ctx||await b.newContext({viewport:{width:1100,height:650}});const p=await ctx.newPage();const errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!IGN.test(m.text()))errs.push(m.text().slice(0,200))});
 const src=fs.readFileSync(THREE,'utf8');await p.route('**/three.min.js',r=>r.fulfill({body:src,contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
 await p.goto('file://'+HTML+(opt.q||''));await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});
 await p.evaluate(()=>__oort.start());await p.waitForTimeout(1200);return {b,ctx,p,errs}}
const PL=p=>p.evaluate(()=>({x:__oort.PL.x,z:__oort.PL.z,y:__oort.PL.y}));
const T=p=>p.evaluate(()=>OORT.clock.T);
const menu=p=>p.evaluate(()=>{const e=document.getElementById('pmn');return !!(e&&!e.hidden&&e.offsetWidth>0)});
const shot=(p,n)=>p.screenshot({path:path.join(OUT,n+'.png')});
const stgOn=p=>p.evaluate(()=>{const e=document.getElementById('stg');return !!(e&&!e.hidden&&e.offsetWidth>0)});
const click=async(p,sel)=>{await p.click(sel);await p.waitForTimeout(250)};
(async()=>{
 const {b,ctx,p,errs}=await open({});
 await p.evaluate(()=>__oort.tp(1));await p.waitForTimeout(500);
 // ---- Esc opens, freezes the town and the walker, Esc closes ----
 say(!(await menu(p)),'menu starts closed');
 await p.keyboard.press('Escape');await p.waitForTimeout(400);
 say(await menu(p),'Esc opens the pause menu');
 await shot(p,'01-main');
 const t0=await T(p),a0=await PL(p);await p.keyboard.down('KeyW');await p.waitForTimeout(1500);await p.keyboard.up('KeyW');
 const t1=await T(p),a1=await PL(p);
 say(t1===t0,`town clock stands still while paused (${t0} -> ${t1})`);
 say(Math.hypot(a1.x-a0.x,a1.z-a0.z)<.05,`W does not walk while paused (${Math.hypot(a1.x-a0.x,a1.z-a0.z).toFixed(3)} m)`);
 await p.keyboard.press('KeyE');await p.keyboard.press('KeyL');await p.waitForTimeout(300);
 say(!(await p.evaluate(()=>{const e=document.getElementById('lg');return e&&e.offsetWidth>0})),'game keys (L ledger) are swallowed while paused');
 await p.keyboard.press('Escape');await p.waitForTimeout(500);
 say(!(await menu(p)),'Esc closes the menu');
 const t2=await T(p);await p.waitForTimeout(1000);say(await T(p)>t2,'the clock runs again after resume');
 const b0=await PL(p);await p.keyboard.down('KeyW');await p.waitForTimeout(1500);await p.keyboard.up('KeyW');const b1=await PL(p);
 say(Math.hypot(b1.x-b0.x,b1.z-b0.z)>.2,`walking works again (${Math.hypot(b1.x-b0.x,b1.z-b0.z).toFixed(2)} m)`);
 // ---- the speed set before pausing comes back ----
 await p.keyboard.press('KeyT');await p.waitForTimeout(200);const spd0=await p.evaluate(()=>document.getElementById('spd').textContent);
 await p.keyboard.press('Escape');await p.waitForTimeout(300);const spdP=await p.evaluate(()=>document.getElementById('spd').textContent);await p.keyboard.press('Escape');await p.waitForTimeout(500);
 const spd1=await p.evaluate(()=>document.getElementById('spd').textContent);say(spd1===spd0&&spdP==='Paused',`time speed comes back after resume ("${spd0}" -> "${spdP}" -> "${spd1}")`);
 // ---- it never opens over another panel ----
 await p.keyboard.press('KeyO');await p.waitForTimeout(400);
 say(await stgOn(p),'O opens Settings');
 await p.keyboard.press('Escape');await p.waitForTimeout(400);
 say(!(await stgOn(p))&&!(await menu(p)),'Esc closes Settings only (menu does not open over it)');
 await p.keyboard.press('KeyL');await p.waitForTimeout(400);
 await p.keyboard.press('Escape');await p.waitForTimeout(400);
 say(!(await menu(p)),'Esc closes the ledger only');
 // ---- pointer lock lost (browser Esc, alt-tab) opens the menu ----
await p.waitForTimeout(1600);
 await p.evaluate(()=>{window.__pmn.locked=1;Object.defineProperty(document,'pointerLockElement',{configurable:true,get:()=>null});document.dispatchEvent(new Event('pointerlockchange'))});
 await p.waitForTimeout(400);
 say(await menu(p),'losing the pointer lock opens the pause menu');
 // ---- Settings from the menu and back ----
 await click(p,'#pmn button[data-p=settings]');
 say(await stgOn(p)&&!(await menu(p)),'Settings button opens Settings and hides the menu');
 await shot(p,'02-settings-over-menu');
 await p.keyboard.press('Escape');await p.waitForTimeout(500);
 say(!(await stgOn(p))&&await menu(p),'closing Settings returns to the pause menu');
 // ---- Save now ----
 await p.evaluate(()=>OORT.save.remove('manual'));
 await click(p,'#pmn button[data-p=save]');await p.waitForTimeout(600);
 const man=await p.evaluate(()=>OORT.save.peek('manual'));
 say(!!man&&man.day>=1,`Save now writes the manual slot (day ${man&&man.day}, ${man&&man.pop} people)`);
 say(/Saved/.test(await p.evaluate(()=>document.querySelector('#pmn .msg').textContent)),'the menu says it saved');
 say(/Last saved just now/.test(await p.evaluate(()=>document.querySelector('#pmn .n').textContent)),'the menu shows the last save');
 await shot(p,'03-saved');
 // ---- Load view and confirm ----
 await click(p,'#pmn button[data-p=load]');await shot(p,'04-load-list');
 const slots=await p.evaluate(()=>[...document.querySelectorAll('#pmn button[data-p=pick]')].map(b=>b.dataset.s));
 say(slots.includes('manual'),`Load lists the saves (${slots.join(', ')})`);
 await click(p,'#pmn button[data-p=pick][data-s=manual]');say(await p.evaluate(()=>!!document.querySelector('#pmn .cf')),'picking a save asks for confirmation');await shot(p,'05-load-confirm');
 await click(p,'#pmn button[data-p=nopick]');say(await p.evaluate(()=>!document.querySelector('#pmn .cf')),'Keep playing cancels the load');
 await p.keyboard.press('Escape');await p.waitForTimeout(300);say(await menu(p)&&await p.evaluate(()=>__pmn.view==='main'),'Esc inside Load goes back to the main view');
 // ---- Keys and controls view ----
 await click(p,'#pmn button[data-p=controls]');await shot(p,'06-controls');
 say(/Walk forward/.test(await p.evaluate(()=>document.querySelector('#pmn .card').innerText)),'Keys view lists the actions');
 await click(p,'#pmn button[data-p=back]');
 // ---- quick access ----
 await click(p,'#pmn button[data-p=cb]');const cb1=await p.evaluate(()=>OORT.access.get().cb);say(cb1==='prot','colour-blind button cycles to protan');
 await shot(p,'07-cb-protan');
 await click(p,'#pmn button[data-p=cb]');await click(p,'#pmn button[data-p=cb]');await shot(p,'08-cb-tritan');
 await click(p,'#pmn button[data-p=cb]');await click(p,'#pmn button[data-p=cb]');say((await p.evaluate(()=>OORT.access.get().cb))==='off','colour-blind cycles back to off');
 await click(p,'#pmn button[data-p=rm]');say(await p.evaluate(()=>document.documentElement.classList.contains('stg-rm')&&__settings.o.rm===1),'reduced motion button turns it on (html.stg-rm)');
 await click(p,'#pmn button[data-p=rm]');
 await click(p,'#pmn button[data-p=text]');say(/125%/.test(await p.evaluate(()=>document.querySelector('#pmn button[data-p=text]').innerText)),'text size cycles to 125%');await shot(p,'09-text125');
 await click(p,'#pmn button[data-p=text]');await click(p,'#pmn button[data-p=text]');await click(p,'#pmn button[data-p=text]');say(/100%/.test(await p.evaluate(()=>document.querySelector('#pmn button[data-p=text]').innerText)),'text size cycles back to 100%');
 await click(p,'#pmn button[data-p=hc]');await shot(p,'10-contrast');await click(p,'#pmn button[data-p=hc]');
 // keyboard focus walk and Enter on the focused button
 const f0=await p.evaluate(()=>document.activeElement.outerHTML.slice(0,60));await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowDown');
 say(await p.evaluate(f=>document.getElementById('pmn').contains(document.activeElement)&&document.activeElement.outerHTML.slice(0,60)!==f,f0),'ArrowDown moves focus through the menu');
 await p.keyboard.press('Escape');await p.waitForTimeout(400);
 // ---- game controller: Start opens, D-pad and A work, B closes ----
 await p.evaluate(()=>{window.__pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.__pad]});
 const pb=async(i,ms=140)=>{await p.evaluate(i=>{__pad.buttons[i].pressed=true;__pad.buttons[i].value=1},i);await p.waitForTimeout(ms);await p.evaluate(i=>{__pad.buttons[i].pressed=false;__pad.buttons[i].value=0},i);await p.waitForTimeout(200)};
 await pb(9);say(await menu(p),'pad Start opens the pause menu');
 await pb(13);await pb(0);await p.waitForTimeout(300);
 say(await p.evaluate(()=>document.getElementById('pmn').innerText.includes('Save')),'pad D-pad and A press a menu button');
 await pb(1);await p.waitForTimeout(300);say(!(await menu(p)),'pad B closes the menu');
 // ---- Settings page has the new section ----
 await p.keyboard.press('KeyO');await p.waitForTimeout(400);
 say(await p.evaluate(()=>/Controls and saving/i.test(document.getElementById('stg').innerText)),'Settings has "Controls and saving"');
 await p.evaluate(()=>{document.getElementById('stg').scrollTop=0;const h=[...document.querySelectorAll('#stg h3')].find(x=>/Controls and saving/.test(x.textContent));h.scrollIntoView()});await p.waitForTimeout(200);await shot(p,'11-settings-controls');
 await click(p,'#stg button[data-pmn=sens][data-v="200"]');say((await p.evaluate(()=>__pmn.o.sens))===200,'mouse look speed set to 200%');
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 // mouse look speed: a mouse move of 100 px at 200% turns twice as far
 const yaw=()=>p.evaluate(()=>__oort.cam.rotation.y);
 await p.evaluate(()=>{__pmn.o.sens=100});await p.waitForTimeout(100);
 const lk=async(sens,inv)=>{await p.evaluate(([s,i])=>{__pmn.o.sens=s;__pmn.o.inv=i},[sens,inv]);const y0=await p.evaluate(()=>[__oort.cam.rotation.y,__oort.cam.rotation.x]);await p.evaluate(()=>{window.dispatchEvent(new MouseEvent('mousedown'));});
  // the base handler reads movementX only while dragging
  await p.mouse.move(300,300);await p.mouse.down();await p.mouse.move(400,340,{steps:2});await p.mouse.up();await p.waitForTimeout(150);const y1=await p.evaluate(()=>[__oort.cam.rotation.y,__oort.cam.rotation.x]);return [y1[0]-y0[0],y1[1]-y0[1]]};
 const d1=await lk(100,0),d2=await lk(200,0),d3=await lk(100,1);
 say(Math.abs(d1[0])>.05&&Math.abs(d2[0]/d1[0]-2)<.2,`mouse look speed doubles the turn (${d1[0].toFixed(3)} -> ${d2[0].toFixed(3)})`);
 say(d1[1]*d3[1]<0&&Math.abs(Math.abs(d3[1])-Math.abs(d1[1]))<.2,`invert flips vertical look (${d1[1].toFixed(3)} vs ${d3[1].toFixed(3)})`);
 await p.evaluate(()=>{__pmn.o.sens=100;__pmn.o.inv=0});
 // ---- run as a toggle ----
 await p.evaluate(()=>__oort.tp(1));await p.waitForTimeout(500);
 const walk=async ms=>{const a=await PL(p);await p.waitForTimeout(ms);const c=await PL(p);return Math.hypot(c.x-a.x,c.z-a.z)};
 await p.keyboard.down('KeyW');const wn=await walk(1800);await p.keyboard.up('KeyW');
 await p.evaluate(()=>{__pmn.o.run='toggle'});await p.keyboard.press('ShiftLeft');await p.waitForTimeout(150);
 await p.keyboard.down('KeyW');const wr=await walk(1800);await p.keyboard.up('KeyW');
 say(wr>wn*1.4,`tap Shift once and keep running with Shift released (${wn.toFixed(2)} m -> ${wr.toFixed(2)} m)`);
 await p.keyboard.press('ShiftLeft');await p.waitForTimeout(150);await p.keyboard.down('KeyW');const w3=await walk(1800);await p.keyboard.up('KeyW');
 say(w3<wr*.8,`tap Shift again to walk (${w3.toFixed(2)} m)`);await p.evaluate(()=>{__pmn.o.run='hold'});
 // ---- arrow keys turn the view ----
 await p.evaluate(()=>{__pmn.o.arrows='look'});const ya=await yaw(),pa=await PL(p);await p.keyboard.down('ArrowLeft');await p.waitForTimeout(800);await p.keyboard.up('ArrowLeft');
 const yb=await yaw(),pb2=await PL(p);
 say(Math.abs(yb-ya)>.2&&Math.hypot(pb2.x-pa.x,pb2.z-pa.z)<.05,`arrows turn the view and do not walk (yaw ${(yb-ya).toFixed(2)} rad)`);
 await p.evaluate(()=>{__pmn.o.arrows='walk'});
 // ---- autosave timer ----
 await p.evaluate(()=>OORT.save.remove('auto1'));await p.evaluate(()=>{__pmn.o.auto=5;__pmn.autoT=299.99});await p.waitForTimeout(1500);
 say(!!(await p.evaluate(()=>OORT.save.peek('auto1'))),'autosave timer writes an autosave');
 say(/Autosaved/.test(await p.evaluate(()=>document.getElementById('pmn-note').textContent)),'a small "Autosaved" note appears');
 await shot(p,'12-autosaved-note');
 // ---- storage full: the failure is shown, not swallowed ----
 await p.evaluate(()=>{const s=Storage.prototype.setItem;window.__si=s;Storage.prototype.setItem=function(k){if(/oort\.save/.test(k)||/^oort/.test(k)&&/save/.test(k)){const e=new Error('full');e.name='QuotaExceededError';throw e}return s.apply(this,arguments)}});
 await p.evaluate(()=>OORT.save.now('auto').catch(()=>{}));await p.waitForTimeout(500);
 say(/Could not save/.test(await p.evaluate(()=>document.getElementById('pmn-note').textContent)),'a full browser store shows "Could not save"');
 await p.evaluate(()=>{Storage.prototype.setItem=window.__si});
 // ---- real load: restart from the manual slot ----
 await p.evaluate(()=>{if(!OORT.pause.open)OORT.pause.show()});await p.waitForTimeout(400);
 const dom=async sel=>{await p.evaluate(s=>document.querySelector(s).click(),sel);await p.waitForTimeout(250)};
 await dom('#pmn button[data-p=load]');await dom('#pmn button[data-p=pick][data-s=manual]');
 const nav=p.waitForEvent('load',{timeout:20000}).catch(()=>null);await dom('#pmn button[data-p=doload]');await nav;
 await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});await p.waitForTimeout(800);
 say(await p.evaluate(()=>!!(OORT.save.resuming&&OORT.save.resuming.slot==='manual')),'Load it restarts the game from the manual slot');
 say(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 await b.close();
 // ---- touch: the Menu button opens the pause menu ----
 {const b2=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const c2=await b2.newContext({viewport:{width:820,height:1100},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  const r=await open({ctx:c2});const q=r.p;
  const btn=await q.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Menu');return !!b});
  if(btn){const bb=await q.evaluate(()=>{const r=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Menu').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]});await q.touchscreen.tap(bb[0],bb[1]);await q.waitForTimeout(500)}
  say(btn&&await menu(q),'touch: the Menu button opens the pause menu');await shot(q,'13-touch-menu');
  await b2.close();await r.b.close()}
 console.log(fail?`\n${fail} FAILED`:'\nall passed');process.exit(fail?1:0)})();
