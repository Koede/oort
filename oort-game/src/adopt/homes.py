# adopt group: homes (homestore.js, then houseadd.js). Scope set by the coordinator 27 Nov 2026: pierhomes.js is NOT here (another thread).
# Runs inside build.py via exec (rep, s available). Inlines both modules just before OORT.init, so both load after pierworks/shanty and
# after OORT.save exists. Both modules are self-contained IIFEs exposing window.HOME and window.HOUSEADD.
# Save sections: 'homestore' (order 65) and 'houseadd' (order 66). Money only through the econ pay() the caller passes (none wired here yet).
_HOME_DIR='/mnt/project-files/oort-game/modules/'
_HOME_JS=open(_HOME_DIR+'homestore.js',encoding='utf8').read()
_HOUSEADD_JS=open(_HOME_DIR+'houseadd.js',encoding='utf8').read()
_HOMES_BLOCK=("\n// ---------- adopt group: homes (homestore.js, then houseadd.js) ----------\n"
  +_HOME_JS+"\n"+_HOUSEADD_JS+"\n"
  +"""(function(){try{
  if(window.OORT&&OORT.save&&OORT.save.register){
    if(window.HOME)OORT.save.register('homestore',{version:HOME.VER,order:65,save:HOME.save,load:HOME.load,migrate:{0:HOME.migrate[0]}});
    if(window.HOUSEADD){HOUSEADD.init(String(typeof WORLD_SEED!=='undefined'?WORLD_SEED:''),'house');
      OORT.save.register('houseadd',{version:HOUSEADD.VER,order:66,save:HOUSEADD.save,load:HOUSEADD.load,migrate:{0:HOUSEADD.migrate[0]}})}
  }}catch(e){console.warn('homes adopt',e)}})();
(function(){try{
  // econ glue: modules take whole drips (dr); econ purses hold dr*DR. pay is all-or-nothing, player purse -> Crown Chest, so coin is conserved.
  const dr=a=>Math.round(a)*DR;
  const ok=(a,why)=>{if(typeof EC==='undefined'||!EC||!(a>=0))return false;const td=dr(a);if(td<=0)return true;if(gv(EC.player)<td)return false;return pay(EC.player,EC.chest,td,why)===td};
  // Hearth Debt: the Crown carries the stage, nothing is minted; repay() later moves purse -> Chest
  const loan=a=>typeof EC!=='undefined'&&!!EC&&a>=0;
  const H=window.HOME,A=window.HOUSEADD;
  window.__HOMES={
    purse:()=>typeof EC!=='undefined'&&EC?Math.floor(gv(EC.player)/DR):0,
    payHome:a=>ok(a,'home'),
    buy:k=>H.buy(k,a=>ok(a,'furniture')), upgrade:()=>H.upgrade(a=>ok(a,'home upgrade')),
    place:(k,x,z,r)=>H.place(k,x,z,r), move:(...a)=>H.move(...a), pick:(...a)=>H.pick(...a),
    menu:()=>A.menu(), quote:k=>A.quote(k),
    commission:(k,o)=>A.commission(k,Object.assign({pay:a=>ok(a,'house addition deposit')},o||{})),
    work:(id,o)=>A.work(id,Object.assign({pay:a=>ok(a,'house addition'),loan:loan},o||{})),
    repay:(o)=>A.repay(Object.assign({pay:a=>ok(a,'house debt')},o||{})),
    deliver:(id,m)=>A.deliver(id,m),
    _ec:{purse:()=>EC.player,sum:()=>ecSum()}  // for tests: total coin and the player's purse
  };
  window.__oort&&(window.__oort.HOMES=window.__HOMES);
}catch(e){console.warn('homes glue',e)}})();
""")
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",_HOMES_BLOCK+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
