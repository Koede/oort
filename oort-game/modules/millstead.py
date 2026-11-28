# millstead.py: adopts modules/millstead.js (the finished windmill). exec() in src/build.py AFTER the gardeners.py line (or any line that re-appends the OORT.init anchor).
# Needs grain.js (GN, ML) inlined above it. Also lets enter.js see extra enterable lots (window.__ENLOTS, a list of functions returning lot arrays) so the mill is a room.
# Also inlines millstead.pack.js (MS.skin: pack sacks in the flour store; a no-op when the private pack is absent).
import os
_mj=os.environ.get('MS_JS','/mnt/project-files/oort-game/modules/millstead.js')
_pj=os.environ.get('MS_PACK_JS','/mnt/project-files/oort-game/modules/millstead.pack.js')
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open(_mj,encoding='utf8').read()+"\n"+open(_pj,encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
if "EN.update(dt,PL,{x:vx,z:vz},lots,ENe);" in s:
    rep("EN.update(dt,PL,{x:vx,z:vz},lots,ENe);","EN.update(dt,PL,{x:vx,z:vz},window.__ENLOTS&&window.__ENLOTS.length?lots.concat(...window.__ENLOTS.map(f=>f())):lots,ENe);")
