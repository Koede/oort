# adopt group: orders (modules/orders.js + modules/fx.walls.js). Player-ordered roads and walls. See modules/orders.ADOPT.md and fx.ADOPT.md.
# Runs inside build.py via exec (rep, s available). Inlines both modules just before OORT.init (after paths, waterguard, econ, OORT.save exist).
# Keys: Y road, Shift+Y cobbled road, U wall (R is the read-aloud key, T is time speed). Escape cancels an armed order only.
# Save section: 'orders' (order 92, after 'paths' at 40 and 'bridges' at 91). Stone moves through ST (ashlar) only; no coin is spent, so no pay() call.
# Dawn: no rep on dawn(); a tick hook watches `day` change and calls ORD.dawn(idle) then FXW sync. Globals added: ORD, FXW_ (everything else is in IIFEs).
_OR_DIR='/mnt/project-files/oort-game/modules/'
_OR_JS=open(_OR_DIR+'orders.js',encoding='utf8').read()
_OR_FX=open(_OR_DIR+'fx.walls.js',encoding='utf8').read()
_OR_BLOCK=("\n// ---------- adopt group: orders (orders.js + fx.walls.js) ----------\n"+_OR_JS+"\n"+_OR_FX+"\n"+r"""var ORD=null,FXW_=null;
(function(){try{
  FXW_=FXW.make({THREE,scene,GW,GH,NC,solid,ground:(x,z)=>hAt(x,z),cellXY:c=>({x:wx(c%GW),z:wz(c/GW|0)})});
  const env={GW,GH,CI,CJ,wx,wz,tread,lvA,paved,solid,PAVE,quayZ:-3.5,now:()=>Date.now()/1000,lots:()=>lots,fords:FORDS,
    have:k=>ST[k]||0,stock:(k,n)=>{ST[k]=Math.max(0,(ST[k]||0)+n)},protect:()=>null,drawWall:c=>FXW_.drawWall(c)};
  ORD=ORDERS.make(env,{keys:{road:'Y',cobble:'Shift+Y',wall:'U'}});
  const _wd=ORD.wallDown;ORD.wallDown=function(c){const r=_wd.call(ORD,c);if(r)FXW_.sync();return r};
  const talk=m=>{try{if(m)say('',m,5)}catch(e){}};
  addEventListener('keydown',e=>{try{
    if(typeof started==='undefined'||!started||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName||''))return;
    if(e.code==='KeyY')talk(ORD.press(e.shiftKey?'cobble':'road',PL));
    else if(e.code==='KeyU')talk(ORD.press('wall',PL));
    else if(e.code==='Escape'&&(ORD.status())){talk(ORD.cancel())}
  }catch(err){console.warn('orders key',err)}});
  // once per dawn: idle builders are workers with no job and no unfinished lot; if all are busy one crew still raises wall cells (else walls would never rise in a busy town)
  let lastDay=typeof day==='number'?day:0;
  OORT.on('tick','orders',dt=>{try{
    if(typeof day==='number'&&day!==lastDay){lastDay=day;
      const bl=agents.filter(a=>a.cls==='worker'&&!a.job),idle=bl.filter(a=>!a.lot||a.lot.done).length||(bl.length?1:0);  // no idle builder at dawn: one wall crew still works
      ORD.dawn(idle);FXW_.sync()}
    FXW_.update(dt)}catch(err){console.warn('orders tick',err)}},{order:47});
  if(window.OORT&&OORT.save&&OORT.save.register)OORT.save.register('orders',{version:1,order:92,
    save:()=>ORD.save(),load:d=>{ORD.load(d);FXW_.sync()},migrate:{}});
  window.__ORD=ORD;window.__FX=Object.assign(window.__FX||{},{W:FXW_});
}catch(e){console.warn('orders adopt',e)}})();
""")
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",_OR_BLOCK+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
