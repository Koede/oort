# hill.py: adopts modules/hill.js (meandering hill routes, retaining walls, terrace gardens, bridges). exec() in build.py just before the final write.
import os
_hj=os.environ.get('HILL_JS','/mnt/project-files/oort-game/modules/hill.js')
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open(_hj,encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
rep("if(HF)HF(x,z,t);","if(HF)HF(x,z,t);hlGround(x,z,y,t);")
rep("pkTick(dt);","pkTick(dt);hlTick(dt);")
