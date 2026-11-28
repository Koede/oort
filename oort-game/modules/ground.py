# ground.py: adopts modules/ground.js (grass tufts, wildflower drifts, pebbles). exec() it in build.py just before the final write.
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open('/mnt/project-files/oort-game/modules/ground.js',encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});gcInit();")
rep("OORT.frame(dt);qlFps(dt);","OORT.frame(dt);qlFps(dt);gcTick(dt);")
