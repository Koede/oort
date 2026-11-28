# pierhomes.py: adopts modules/pierhomes.js (Tidewrack grows onto the pier). exec() in src/build.py on the line AFTER pierworks.py.
# It inserts just before OORT.init, so it lands after pierworks.js (and after shantytown.js, wire-shanty.js, wire-overflow.js, which sit earlier).
import os
_hj=os.environ.get('PIERHOMES_JS','/mnt/project-files/oort-game/modules/pierhomes.js')
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open(_hj,encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
