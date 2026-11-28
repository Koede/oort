# feel.py: adopts modules/feel.js (footstep dust, sprint view, finished-building toast and motes). exec() before the final write.
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open('/mnt/project-files/oort-game/modules/feel.js',encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});fxInit();")
rep("OORT.frame(dt);qlFps(dt);","OORT.frame(dt);qlFps(dt);fxTick(dt);")
