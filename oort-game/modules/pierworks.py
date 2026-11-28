# pierworks.py: adopts modules/pierworks.js (the pier grows, raised by its own crew). exec() in src/build.py AFTER fishing, shanty (tidewrack2.py), routines and gardeners.py.
# pierworks.js needs FI (fishing.js), jTick, moveA, builder, ST, agents, OORT already declared above it, so it goes just before OORT.init, which earlier hooks re-append.
import os
_pj=os.environ.get('PIER_JS','/mnt/project-files/oort-game/modules/pierworks.js')
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open(_pj,encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
