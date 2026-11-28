# props.py: adopts modules/props.js (CC0 KayKit props, retinted). exec() it in build.py just before the final write, after ground.py.
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open('/mnt/project-files/oort-game/modules/props.js',encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});prInit();")
rep("OORT.frame(dt);qlFps(dt);","OORT.frame(dt);qlFps(dt);prTick(dt);")
rep("function lamp(x,z){","function lamp(x,z){if(typeof prLamp==='function')prLamp(x,z);")
