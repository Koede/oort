# cliffhoist.py: adopts modules/cliffhoist.js (Cliff Hoist at x 11, z 6, and the daily Cove Stair walkers). exec() after covestair.py, before the final write.
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open('/mnt/project-files/oort-game/modules/cliffhoist.js',encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});chInit();")
rep("lodTick();qrTick();pkTick(dt);","lodTick();qrTick();pkTick(dt);chFrame(dt);")  # after pkTick so polish.py anchor still matches
rep("if(HF)HF(x,z,t);","if(HF)HF(x,z,t);chGround(x,z,y,t);")
