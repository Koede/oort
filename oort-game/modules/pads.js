// ---------- pads.js: gamepad and on-screen touch buttons (Forest, Set 6: "gamepad and touch in addition to WASD plus mouse look") ----------
// Pure core: PADS.step(prevOn, gamepad) -> what the game should do this frame. Node-testable, no DOM.
// Everything goes out as the game's own key codes (canonical codes), so the Settings remap and the existing keyboard code
// work unchanged. Left stick writes joy (base.html already reads joy.x / joy.y for walking). Right stick is look.
// Hold buttons set keys[code] while held. Tap buttons fire one keydown+keyup pair on press.
// Browser wiring runs only inside the game closure (needs OORT, keys, joy). See pads.ADOPT.md.
var PADS=(function(){
 const DZ=0.18; // radial dead zone for both sticks
 const LOOK=2.6; // radians per second at full right-stick deflection (yaw), pitch uses 0.8 of it
 // Standard gamepad layout (Xbox / PlayStation / most others map to these indices in "standard" mode)
 const B={A:0,B:1,X:2,Y:3,LB:4,RB:5,LT:6,RT:7,SELECT:8,START:9,LS:10,RS:11,UP:12,DOWN:13,LEFT:14,RIGHT:15};
 // [button, code, kind]. kind 'hold' = keys[code] while held. 'tap' = one press each time.
 const MAP=[
  [B.A,'Space','hold'],      // jump
  [B.X,'KeyE','tap'],        // interact
  [B.Y,'KeyL','tap'],        // ledger
  [B.B,'KeyP','tap'],        // pause
  [B.START,'KeyO','tap'],    // settings
  [B.SELECT,'KeyM','tap'],   // minimap
  [B.LB,'Minus','tap'],      // slower time
  [B.RB,'Equal','tap'],      // faster time
  [B.LS,'ShiftLeft','hold'], // run (click the left stick)
  [B.RS,'KeyJ','tap'],       // next quest trail
  [B.LT,'KeyH','tap'],       // chronicle and keys
  [B.RT,'KeyT','tap']        // time speed
 ];
 // On-screen buttons for touch screens (coarse pointer). Walking and look stay on the canvas drag that base.html already has.
 const TOUCH=[
  {id:'jump',label:'Jump',code:'Space',kind:'hold'},
  {id:'use',label:'Use',code:'KeyE',kind:'tap'},
  {id:'run',label:'Run',code:'ShiftLeft',kind:'toggle'},
  {id:'map',label:'Map',code:'KeyM',kind:'tap'},
  {id:'book',label:'Book',code:'KeyL',kind:'tap'},
  {id:'menu',label:'Menu',code:'KeyO',kind:'tap'}
 ];

 // radial dead zone, rescaled so the stick still reaches 1.0 at the edge
 function dz(v){const a=Math.abs(+v||0);if(a<DZ)return 0;return Math.sign(v)*Math.min(1,(a-DZ)/(1-DZ))}

 // Read a Gamepad-like object: {axes:[...], buttons:[{pressed}|number]}. null or missing -> all zero.
 function read(gp){
  const out={mx:0,my:0,rx:0,ry:0,on:{}};
  if(!gp)return out;
  const ax=gp.axes||[],bt=gp.buttons||[];
  const pr=i=>{const b=bt[i];return !!(b&&(b.pressed||b.value>0.5))};
  let mx=dz(ax[0]),my=dz(ax[1]);
  // d-pad walks when the stick is still (joy.y is positive when walking backwards, so up = -1)
  if(!mx&&!my){mx=(pr(B.RIGHT)?1:0)-(pr(B.LEFT)?1:0);my=(pr(B.DOWN)?1:0)-(pr(B.UP)?1:0)}
  const m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m}
  out.mx=mx;out.my=my;out.rx=dz(ax[2]);out.ry=dz(ax[3]);
  for(const [i,code] of MAP)out.on[code]=pr(i)?1:0;
  return out;
 }

 // The frame's decision. prevOn is the on-map from last frame (or {}).
 // Returns {mx,my,rx,ry,on,taps:[codes],holds:{code:0|1}}.
 function step(prevOn,gp){
  const r=read(gp);
  const taps=[],holds={};
  for(const [i,code,kind] of MAP){
   const now=r.on[code]||0,was=(prevOn&&prevOn[code])||0;
   if(kind==='tap'){if(now&&!was)taps.push(code==='KeyL'&&r.on.ShiftLeft?'KeyC':code)}  // chord: left stick click held + Y opens the cart picker (KeyC) instead of the ledger
   else if(kind==='hold'){if(now!==was)holds[code]=now}
  }
  return {mx:r.mx,my:r.my,rx:r.rx,ry:r.ry,on:r.on,taps,holds};
 }

 // Look: yaw and pitch change for one frame. Pitch limit is the game's (±1.45).
 function look(yaw,pitch,rx,ry,dt){
  const k=Math.max(0,Math.min(dt||0,0.1));
  return {yaw:yaw-rx*LOOK*k,pitch:Math.max(-1.45,Math.min(1.45,pitch-ry*LOOK*0.8*k))};
 }

 // Touch: which on-screen button a pointer is on. Pure so it can be tested.
 function touchAction(id){return TOUCH.find(t=>t.id===id)||null}

 return {B,MAP,TOUCH,DZ,LOOK,dz,read,step,look,touchAction};
})();

// Browser wiring (inside the game closure). Needs OORT, keys, joy, yaw, pitch from base.html.
if(typeof OORT!=='undefined'&&OORT&&OORT.on&&typeof window!=='undefined'){
 const PS={on:{},held:{},run:false,btns:null};
 const fire=code=>{
  window.dispatchEvent(new KeyboardEvent('keydown',{code}));
  window.dispatchEvent(new KeyboardEvent('keyup',{code}));
 };
 function pad(){
  if(typeof navigator==='undefined'||!navigator.getGamepads)return null;
  for(const p of navigator.getGamepads()||[])if(p&&p.connected)return p;
  return null;
 }
 function padFrame(dt){
  const gp=pad();
  const s=PADS.step(PS.on,gp);
  PS.on=s.on;
  if(!gp){ // no controller: let go of anything it was holding, and leave joy to the touch drag
   if(PS.wrote&&typeof joy!=='undefined'){joy.x=0;joy.y=0;PS.wrote=false}
   for(const c in PS.held)if(PS.held[c]){keys[c]=0;PS.held[c]=0}
   return;
  }
  // write the stick only while it is pushed, so the touch joystick in base.html keeps working when the pad is idle
  if(typeof joy!=='undefined'&&(s.mx||s.my||PS.wrote)){joy.x=s.mx;joy.y=s.my;PS.wrote=!!(s.mx||s.my)}
  if(typeof yaw!=='undefined'&&typeof pitch!=='undefined'&&(s.rx||s.ry)){const l=PADS.look(yaw,pitch,s.rx,s.ry,dt);yaw=l.yaw;pitch=l.pitch}
  for(const c in s.holds){PS.held[c]=s.holds[c];keys[c]=s.holds[c]}
  for(const c of s.taps)fire(c);
 }
 OORT.on('frame','pads',(dt)=>padFrame(dt));
 if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('gamepadconnected',()=>{if(OORT.toast)OORT.toast('Controller connected.',{kind:'input',ledger:false})});

 // On-screen buttons, only on touch screens
 function touchButtons(){
  if(typeof document==='undefined'||!window.matchMedia||!matchMedia('(pointer:coarse)').matches)return;
  if(document.getElementById('padtouch'))return;
  const box=document.createElement('div');box.id='padtouch';box.setAttribute('role','group');box.setAttribute('aria-label','Touch controls');
  box.style.cssText='position:fixed;left:10px;bottom:10px;display:grid;grid-template-columns:repeat(3,auto);gap:6px;z-index:55;touch-action:none';
  for(const t of PADS.TOUCH){
   const b=document.createElement('button');b.type='button';b.textContent=t.label;b.setAttribute('aria-label',t.label);
   b.style.cssText='min-width:58px;min-height:44px;font:13px Georgia,serif;background:#efe2c4;color:#1d1a16;border:1px solid #6b5636;border-radius:4px;opacity:.9';
   if(t.kind==='hold'){
    b.addEventListener('pointerdown',e=>{e.preventDefault();keys[t.code]=1});
    const up=()=>{keys[t.code]=0};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);
   }else if(t.kind==='toggle'){
    b.addEventListener('pointerdown',e=>{e.preventDefault();PS.run=!PS.run;keys[t.code]=PS.run?1:0;b.setAttribute('aria-pressed',String(PS.run))});
   }else{
    b.addEventListener('pointerdown',e=>{e.preventDefault();fire(t.code)});
   }
   box.appendChild(b);
  }
  document.body.appendChild(box);
 }
 touchButtons();
}

if(typeof module!=='undefined'&&module.exports)module.exports=PADS;
