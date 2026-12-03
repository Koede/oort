// fastsim: DEBUG-ONLY fast-forward controller and checkpoint logger. Inlined only when the build runs with OORT_DEBUG=1 (see src/adopt/fastsim.py).
// Never present in the player build. Observes the game; it changes no rule and holds no day-number trigger.
// Page API (window.__FF):  on, mult, status(), runDays(n, budgetMs), log[], errors
// Frame hooks (called from the game frame loop): __FF.pre(dt) before OORT.frame, __FF.post(dt) after it.
window.__FF=(function(){
  const Q=new URLSearchParams(location.search);
  const F={
    on:false,                      // adaptive fast-forward active
    mult:8,                        // game seconds per real second right now (the adaptive multiplier)
    min:1,max:+(Q.get('ffmax')||4000),
    budget:+(Q.get('ffbudget')||30),   // ms of sim per frame we allow before backing off
    every:+(Q.get('ffevery')||5),      // checkpoint every N game days (observer only)
    log:[],errors:0,errLast:[],
    frames:0,simMs:0,simSteps:0,lastDay:0,cpMs:0,cpSteps:0,cpT:0,cpDay:0,ema:0,daysPerSec:0,hud:null,hudOn:true
  };
  // ---- errors: count page errors and console.error calls (a debug build wants to see them) ----
  const noteErr=m=>{F.errors++;F.errLast.push(String(m).slice(0,160));if(F.errLast.length>5)F.errLast.shift()};
  addEventListener('error',e=>noteErr(e.message));addEventListener('unhandledrejection',e=>noteErr('rejection '+(e.reason&&e.reason.message||e.reason)));
  const ce=console.error;console.error=function(){try{noteErr([].join.call(arguments,' '))}catch(_){}return ce.apply(console,arguments)};
  // ---- status: one object, read-only, cheap ----
  F.status=function(){
    const o=window.__oort,C=window.OORT&&OORT.clock;if(!o||!C)return null;
    const EC=o.EC,fin=x=>typeof x==='number'&&isFinite(x);
    let coin=0;for(const a of o.agents)if(fin(a.coin))coin+=a.coin;
    const SH=window.__shanty,DKw=window.__DK&&__DK.DK&&__DK.DK.S;
    return {day:C.day,pop:o.agents.length,built:o.lots.filter(l=>l.done).length,
      chestDr:EC&&EC.chest?+(EC.chest.v/10).toFixed(1):null,townCoin:+(coin/10).toFixed(0),
      shacks:SH&&SH.shacks?SH.shacks.length:0,docks:DKw?DKw.ext.E+DKw.ext.W:0,
      errors:F.errors,stepMs:F.cpSteps?+(F.cpMs/F.cpSteps).toFixed(2):0,mult:Math.round(F.mult)};
  };
  const line=s=>`[FF] day ${s.day} pop ${s.pop} built ${s.built} chest ${s.chestDr}dr town ${s.townCoin}dr shacks ${s.shacks} docks ${s.docks} err ${s.errors} step ${s.stepMs}ms x${s.mult}`+(F.daysPerSec?` (${F.daysPerSec.toFixed(2)} d/s)`:'');
  // ---- checkpoint: called when the calendar day changes, every N days ----
  F.checkpoint=function(force){
    const s=F.status();if(!s)return;
    if(!force&&(s.day===F.cpDay||s.day%F.every!==0))return;
    const now=performance.now();if(F.cpT&&s.day>F.cpDay)F.daysPerSec=(s.day-F.cpDay)/((now-F.cpT)/1000);
    s.line=line(s);F.log.push(s);if(F.log.length>400)F.log.shift();console.log(s.line);
    F.cpMs=0;F.cpSteps=0;F.cpT=now;F.cpDay=s.day;F.hudDraw();
  };
  // ---- adaptive multiplier: raise while the frame's sim cost is under budget, back off when over ----
  F.pre=function(dt){
    if(!F.on)return;const C=OORT.clock;
    C.scale=F.mult;C.maxSteps=Math.max(32,Math.ceil(Math.min(dt,.25)*F.mult/.1)+2);
    F._t0=performance.now();F._d0=C.day;
  };
  F.post=function(dt){
    if(!F.on||F._t0==null)return;const C=OORT.clock,ms=performance.now()-F._t0;F._t0=null;
    const steps=Math.max(1,Math.round(Math.min(dt,.25)*F.mult/.1));
    F.frames++;F.simMs+=ms;F.cpMs+=ms;F.cpSteps+=steps;F.ema=F.ema?F.ema*.8+ms*.2:ms;
    if(F.ema>F.budget*1.15)F.mult=Math.max(F.min,F.mult*(F.ema>F.budget*2?.5:.85));   // over budget: back off (faster when far over)
    else if(F.ema<F.budget*.7)F.mult=Math.min(F.max,F.mult*1.12);                      // headroom: speed up
    if(C.day!==F.lastDay){F.lastDay=C.day;F.checkpoint()}
    if(F.frames%15===0)F.hudDraw();
  };
  F.speed=function(i,last){F.set(i===last)};   // called from qlSpeed: the last speed step is FAST
  F.set=function(v){F.on=!!v;if(!v){OORT.clock.scale=1;OORT.clock.maxSteps=32}F.hudDraw()};
  // ---- headless: run a whole number of days or until a wall-clock budget runs out (used by qa/fastsim.js) ----
  F.runDays=function(n,budgetMs){
    const o=window.__oort,C=OORT.clock,t0=performance.now(),d0=C.day;let steps=0;
    while(C.day<d0+n&&performance.now()-t0<budgetMs){o.sim(.12);steps++}
    F.cpMs+=performance.now()-t0;F.cpSteps+=steps;return {steps,day:C.day,ms:performance.now()-t0};
  };
  F.resetStats=function(){F.cpMs=0;F.cpSteps=0};
  // ---- HUD ----
  F.hudDraw=function(){
    if(!F.hudOn)return;let h=F.hud;
    if(!h){h=F.hud=document.createElement('pre');h.id='ffhud';h.style.cssText='position:fixed;right:8px;top:72px;z-index:99999;margin:0;padding:6px 8px;background:rgba(10,12,18,.82);color:#bfe3c8;font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;border:1px solid #3d5a4a;border-radius:4px;pointer-events:none;max-width:70vw;white-space:pre-wrap';(document.body||document.documentElement).appendChild(h)}
    const s=F.status();if(!s)return;
    try{if(F.on&&document.getElementById('spd'))document.getElementById('spd').textContent='FAST ×'+Math.round(F.mult)}catch(e){}
    const tail=F.log.slice(-5).map(x=>x.line.slice(5)).join('\n');
    h.textContent='DEBUG FAST-FORWARD '+(F.on?'ON':'off')+'  (T cycles speeds; the last one is FAST, adaptive)\nx'+Math.round(F.mult)+' game-s/s  '+(F.daysPerSec?F.daysPerSec.toFixed(2):'0')+' days/s  sim '+F.ema.toFixed(1)+'/'+F.budget+' ms per frame  errors '+s.errors+(F.errLast.length?'\nlast error: '+F.errLast[F.errLast.length-1]:'')+'\nday '+s.day+'  pop '+s.pop+'  built '+s.built+'  chest '+s.chestDr+' dr  shacks '+s.shacks+'  docks '+s.docks+'\n'+tail;
  };
  // ?ff=1 (the debug preview default): begin the game by itself and fast-forward from the start; ?ff=0 leaves normal speed
  F.auto=function(){
    if(Q.get('ff')==='0')return;
    const w=setInterval(()=>{const o=window.__oort;if(!o||!window.OORT||!OORT.clock||!document.body)return;clearInterval(w);
      try{if(Q.get('begin')!=='0')o.start()}catch(e){noteErr('auto start '+e)}
      setTimeout(()=>{try{qlSpeed(SPD.length-1)}catch(e){F.set(true)}F.hudDraw()},1200)},400);
  };
  F.auto();
  return F;
})();
