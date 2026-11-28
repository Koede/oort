# covestair.py: adopts modules/covestair.js (Cove Stair down the sea cliff). exec() in build.py before the final write (after quiet.js hooks).
# It also removes the old cliff stair stub at the Diviners' Gate (x 66..76): ten slabs and a brass rail that dropped 1.3 m and ended in air.
rep("for(let x=66;x<76;x++){const xm=x+.5,y=LY(xm)","for(let x=66;x<66;x++){const xm=x+.5,y=LY(xm)")
rep("if(z>=0&&z<5.6&&x>66&&x<75.7)t(LY(x));","")
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open('/mnt/project-files/oort-game/modules/covestair.js',encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});csInit();")
rep("if(HF)HF(x,z,t);","if(HF)HF(x,z,t);csGround(x,z,y,t);")   # robust to whatever else is chained after it (qhGround, twGround)
