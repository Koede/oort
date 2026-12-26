# adopt group: civics (modules/civics.js + one file per building in modules/civics/). Runs after bldtypes (glob order), whose site helpers (ok, claim, near) and kit it reuses.
import glob
_CV_DIR='/mnt/project-files/oort-game/modules/'
_CV_JS=''.join('\n'+open(f,encoding='utf8').read() for f in [_CV_DIR+'civics.js']+sorted(glob.glob(_CV_DIR+'civics/*.js'))+[_CV_DIR+'town/kit.js']+sorted(glob.glob(_CV_DIR+'town/rows*.js')))
_CV_GLUE=r"""
(function(){try{
  Object.assign(CIVICS.ENV,BTINN.ENV);
  (window.__ENLOTS||(window.__ENLOTS=[])).push(()=>CIVICS.lots());   // the finished buildings can be walked into
  OORT.on('dawn','civics',()=>{try{if(lots.seeded)CIVICS.dawn()}catch(e){console.warn('[civics] dawn',e)}},{order:76});
  OORT.on('frame','civics',()=>{try{CIVICS.frame()}catch(e){}},{order:89});
  OORT.save.register('civics',{version:1,order:75,save:CIVICS.save,load:d=>{try{CIVICS.load(d)}catch(e){console.warn('[civics] load',e)}}});
  window.__CIVICS=CIVICS;   // QA only (screenshots, tests): the game never uses this
}catch(e){console.warn('civics adopt',e)}})();
"""
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","\n// ---------- adopt group: civics ----------\n"+_CV_JS+_CV_GLUE+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
