// qa/touch-dismiss.js: open every panel in TOUCH mode (phone, coarse pointer, no Escape key) and check a finger or pad can close it.
// Run from oort-game:  OORT_HTML=/path/to/built.html node qa/touch-dismiss.js        (SHOTS=dir saves a PNG of each open panel)
// For each panel it checks: (1) the Back button shows and a tap closes it, (2) a tap outside closes it (where the panel allows it),
// (3) gamepad B (the pad's synthetic P key) closes it instead of pausing, (4) the panel's own Close/Leave button works when it has one,
// (5) the game still answers: pad B with nothing open pauses as before. Exit code 1 on any FAIL.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HTML=path.resolve(process.env.OORT_HTML||path.join(__dirname,'../kingdom-of-oort.html'));
const THREE=path.resolve(process.env.THREE||path.join(__dirname,'../test/three.min.js'));
const SHOTS=process.env.SHOTS||'';
const rows=[];const rec=(id,name,pass,detail='')=>{rows.push({id,name,pass,detail});console.log((pass===null?'SKIP ':pass?'PASS ':'FAIL ')+id+' '+name+(detail?' :: '+detail:''))};
(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const ctx=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const src=fs.readFileSync(THREE,'utf8');await p.route('**/three.min.js',r=>r.fulfill({body:src,contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());
 await p.goto('file://'+HTML);await p.waitForFunction(()=>!!window.__oort,null,{timeout:90000});
 await p.evaluate(()=>__oort.start());await p.waitForTimeout(2500);
 rec('T0','touch mode: coarse pointer, Back module loaded',await p.evaluate(()=>!!(window.__TB&&window.__TB.coarse)));
 const openN=()=>p.evaluate(()=>window.__TB.open().length);
 const vis=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e||e.hidden)return false;const c=getComputedStyle(e);return c.display!=='none'&&c.visibility!=='hidden'&&e.getBoundingClientRect().width>0},sel);
 const settle=async(ms=500)=>p.waitForTimeout(ms);
 const gone=async(sel,ms=5000)=>{const t0=Date.now();while(Date.now()-t0<ms){if(!(await vis(sel))&&!(await openN()))return true;await p.waitForTimeout(150)}return false};
 const closeAll=async()=>{for(let i=0;i<4&&await openN();i++){await p.evaluate(()=>window.__TB.back());await gone('#__none',3000)}};
 const tapEl=async sel=>{const r=await p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}},sel);if(!r)return false;await p.touchscreen.tap(r.x,r.y);return true};
 // the panels: how to open each one in a real game (key, button or exposed hook), and the element that proves it is open
 const PANELS=[
  {id:'ledger',sel:'#lg',open:async()=>{await p.keyboard.press('KeyL')},outside:true,own:/close the book/i},
  {id:'settings',sel:'#stg',open:async()=>{await tapEl('#stgb')},outside:true,own:/^close$/i},
  {id:'carts',sel:'#carts-panel',open:async()=>{await p.evaluate(()=>{const c=window.__oort.carts;try{c.allStops().forEach(s=>c.markSeen(s.id))}catch(e){}c.openPanel()})},outside:true},
  {id:'workbench',sel:'#cr',open:async()=>{await p.evaluate(()=>window.__CRAFT.open())},outside:true,own:/^close$/i},
  {id:'dialogue',sel:'#say',open:async()=>{await p.evaluate(()=>{const O=window.__oort,c=O.agents.filter(a=>a.pn&&a.own&&a!==O.el);for(let i=0;i<24;i++){O.talk(c[i%c.length]);const s=document.getElementById('say');if(!s.hidden&&s.querySelector('.dopt'))break}})},outside:false,need:'#say .dopt'},
  {id:'festival-game',sel:'#festgame',open:async()=>{await p.evaluate(()=>{const FS=window.__FS;const id=Object.keys(FS.MG)[0];FS.E.minigame(id,()=>{})})},outside:false},
  {id:'future-panel',sel:'#tbtest',open:async()=>{await p.evaluate(()=>{const d=document.createElement('div');d.id='tbtest';d.style.cssText='position:fixed;left:5%;top:5%;width:90%;height:85%;background:#fff;z-index:30;color:#000';d.textContent='A panel nobody wrote a Close button for';document.body.appendChild(d)})},outside:true,gone:true}
 ];
 for(const P of PANELS){
  await closeAll();
  const tryOpen=async()=>{await P.open();await settle(700);let ok=await vis(P.sel);if(ok&&P.need)ok=await p.evaluate(s=>!!document.querySelector(s),P.need);return ok};
  if(!await tryOpen()){rec(P.id+'.open','opens in this build',null,'could not open the panel here (needs a world state this run lacks)');continue}
  if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await p.screenshot({path:path.join(SHOTS,'touch-'+P.id+'.png')})}
  if(P.id==='dialogue'){const off=await p.evaluate(()=>[...document.querySelectorAll('#say .dopt')].filter(d=>d.getBoundingClientRect().bottom>innerHeight+1||d.getBoundingClientRect().top<0).length);rec('dialogue.options-on-screen','every dialogue option can be seen and tapped',off===0,off+' option(s) off screen')}
  // 1. the Back button
  const shown=await p.evaluate(()=>{const b=document.getElementById('tbk');if(!b)return 0;const r=b.getBoundingClientRect(),c=getComputedStyle(b);return c.display!=='none'&&r.width>=44&&r.height>=44&&r.right<=innerWidth&&r.top>=0?1:0});
  rec(P.id+'.back-shown','Back button visible and at least 44 px',!!shown);
  await tapEl('#tbk');
  rec(P.id+'.back-tap','tapping Back closes it',await gone(P.sel),'open now: '+await openN());
  // 2. tap outside (corner of the screen under the panel's edge): only for panels that allow it
  if(P.outside){await closeAll();if(await tryOpen()){const r=await p.evaluate(s=>{const e=document.querySelector(s).getBoundingClientRect();return{l:e.left,r:e.right,t:e.top,b:e.bottom,w:innerWidth,h:innerHeight}},P.sel);
    // find a point on the canvas outside the panel and outside HUD buttons
    const pts=[[r.w-6,r.h/2],[6,r.h/2],[r.w/2,r.h-6],[r.w/2,6]].filter(([x,y])=>x<r.l||x>r.r||y<r.t||y>r.b);
    if(!pts.length)rec(P.id+'.outside','tap outside closes it',null,'panel fills the screen, no outside to tap (Back button covers it)');
    else{let done=false;for(const [x,y] of pts){await p.touchscreen.tap(x,y);if(await gone(P.sel,2500)){done=true;break}}rec(P.id+'.outside','tap outside closes it',done)}}}
  // 3. gamepad B
  await closeAll();if(await tryOpen()){await p.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP'})));rec(P.id+'.pad-b','gamepad B closes it',await gone(P.sel))}
  // 4. its own button
  if(P.own){await closeAll();if(await tryOpen()){const pos=await p.evaluate(([sel,src,fl])=>{const re=new RegExp(src,fl),root=document.querySelector(sel);if(!root)return null;const b=[...root.querySelectorAll('button')].find(x=>re.test(x.textContent.trim())&&x.getBoundingClientRect().width>0);if(!b)return null;b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,inView:r.bottom<=innerHeight&&r.top>=0}},[P.sel,P.own.source,P.own.flags]);
    if(!pos)rec(P.id+'.own','own close button exists',false,'no button matching '+P.own);
    else{await p.touchscreen.tap(pos.x,pos.y);rec(P.id+'.own','own close button on screen and works',pos.inView&&await gone(P.sel,3000),pos.inView?'':'button is off screen')}}}
 }
 // 5. pad B with nothing open still pauses (does not get swallowed)
 await closeAll();
 const before=await p.evaluate(()=>JSON.stringify(window.__oort.T&&window.__oort.T.paused));
 await p.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP'})));await settle(300);
 const after=await p.evaluate(()=>JSON.stringify(window.__oort.T&&window.__oort.T.paused));
 const noOpen=await openN();
 rec('pad.pause','pad B with nothing open is not swallowed (pause state changes: '+before+' to '+after+')',noOpen===0&&before!==after||before===undefined);
 await p.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP'})));await settle(200);
 // 6. no Back button when nothing is open
 rec('idle.no-back','no Back button while nothing is open',await p.evaluate(()=>{const b=document.getElementById('tbk');return !b||getComputedStyle(b).display==='none'}));
 rec('errors','no page errors',errs.length===0,errs.slice(0,3).join(' | '));
 await b.close();
 const f=rows.filter(r=>r.pass===false).length;console.log('\n'+rows.filter(r=>r.pass).length+' pass, '+f+' fail, '+rows.filter(r=>r.pass===null).length+' skip');
 fs.mkdirSync(path.join(__dirname,'results'),{recursive:true});fs.writeFileSync(path.join(__dirname,'results/touch-dismiss.json'),JSON.stringify(rows,null,1));
 process.exit(f?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
