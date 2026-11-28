# crafting.py: adopts modules/crafting.data.js + modules/crafting.js (deep crafting, gathering, open market, commissions). exec() in src/build.py right AFTER the gardeners.py exec line.
# Inlined just before OORT.init, so econ (EC, pay), bazaar (BZ, BZC), court (COURT), hill and routines are already declared above it.
import os
_cd=os.environ.get('CRD_JS','/mnt/project-files/oort-game/modules/crafting.data.js')
_cj=os.environ.get('CRAFT_JS','/mnt/project-files/oort-game/modules/crafting.js')
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open(_cd,encoding='utf8').read()+"\n"+open(_cj,encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
