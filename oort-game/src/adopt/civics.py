# adopt group: civics (modules/civics.js): eight more kinds of building. Runs after bldtypes (glob order), whose site helpers (ok, claim, near) and kit it reuses.
_CV_JS=open('/mnt/project-files/oort-game/modules/civics.js',encoding='utf8').read()
_CV_GLUE=r"""
(function(){try{
  Object.assign(CIVICS.ENV,BTINN.ENV);
  OORT.on('dawn','civics',()=>{try{if(lots.seeded)CIVICS.dawn()}catch(e){console.warn('[civics] dawn',e)}},{order:76});
  OORT.on('frame','civics',()=>{try{CIVICS.frame()}catch(e){}},{order:89});
  OORT.save.register('civics',{version:1,order:75,save:CIVICS.save,load:d=>{try{CIVICS.load(d)}catch(e){console.warn('[civics] load',e)}}});
  for(const a of CIVICS.acts()){const k=a.kind,front=()=>{const p=a.site();return p?{x:p.x+Math.sin(p.rot)*(k.hd+2),z:p.z+Math.cos(p.rot)*(k.hd+2)}:{x:1e9,z:1e9}};
    acts.push({get x(){return front().x},get z(){return front().z},r:2.6,lab:()=>a.site()?k.name:'',fn:()=>k.line})}
  // QA only (screenshots, tests): the game never calls these
  window.__CIVICS=CIVICS;
}catch(e){console.warn('civics adopt',e)}})();
"""
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","\n// ---------- adopt group: civics ----------\n"+_CV_JS+_CV_GLUE+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
