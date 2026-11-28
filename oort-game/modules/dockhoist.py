# dockhoist.py: adopts modules/dockhoist.js (the counterweighted Cliff Lift at the cove docks). exec() in src/build.py right AFTER cliffhoist.py.
# Inlines the module before OORT.init (after fishing.js: it reads FI and fiHour), starts it with dhInit(), drives it with dhFrame(dt) and chains dhGround into ground().
import os
_dj=os.environ.get('DH_JS','/mnt/project-files/oort-game/modules/dockhoist.js')
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open(_dj,encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});dhInit();")
rep("chFrame(dt);","chFrame(dt);dhFrame(dt);")
rep("chGround(x,z,y,t);","chGround(x,z,y,t);dhGround(x,z,y,t);")
