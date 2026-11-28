# shops.py: adopts modules/shops.js (player-owned stalls and shops; reads CRAFT from crafting.js). exec() in src/build.py right AFTER the crafting.py exec line.
# Inlined just before OORT.init, so crafting (CRAFT), econ (EC, pay), bazaar (BZC) and the agents are already declared above it.
import os
_sj=os.environ.get('SHOPS_JS','/mnt/project-files/oort-game/modules/shops.js')
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open(_sj,encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
