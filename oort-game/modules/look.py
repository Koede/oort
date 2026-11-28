# look.py: adopts modules/look.js (soft storybook look). exec() it in build.py just before the final open(...,'w').write(s).
# It only adds the module text and two calls; nothing in base.html is rewritten.
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open('/mnt/project-files/oort-game/modules/look.js',encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});lkInit();")
rep("OORT.frame(dt);qlFps(dt);","OORT.frame(dt);qlFps(dt);lkTick(dt);")
