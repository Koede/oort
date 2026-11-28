# covestair2.py: adopts modules/covestair2.js (timber trestle Cove Stair, docks, approach walls, Watergate Stair). Replaces covestair.py: remove that exec line from build.py and put this one in its place.
rep("for(let x=66;x<76;x++){const xm=x+.5,y=LY(xm)","for(let x=66;x<66;x++){const xm=x+.5,y=LY(xm)")
rep("if(z>=0&&z<5.6&&x>66&&x<75.7)t(LY(x));","")
# open the parapet where the Cove Stair apron meets the Promenade (two 3.9 m blocks centred x -2 and 2, z -.5)
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open('/mnt/project-files/oort-game/modules/covestair2.js',encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});cvOpenParapet();csInit();")
rep("if(HF)HF(x,z,t);","if(HF)HF(x,z,t);csGround(x,z,y,t);")
