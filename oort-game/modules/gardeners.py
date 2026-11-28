# gardeners.py: adopts modules/gardeners.js (terrace gardeners, hill stairs preferred by walkers). exec() in src/build.py right AFTER the hill.py exec line.
# gardeners.js needs RT (routines.js) and HL (hill.js) already declared above it, so it goes just before OORT.init, which hill.py re-appends.
import os
_gj=os.environ.get('GARD_JS','/mnt/project-files/oort-game/modules/gardeners.js')
_gg=os.environ.get('GG_JS','/mnt/project-files/oort-game/modules/gardengoods.js')
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open(_gj,encoding='utf8').read()+"\n"+open(_gg,encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
