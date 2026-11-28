# hud.py: adopts modules/hud.js (thin brass bar; H toggles the full chronicle and key list). exec() before the final write.
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open('/mnt/project-files/oort-game/modules/hud.js',encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});hbInit();")
rep("OORT.frame(dt);qlFps(dt);","OORT.frame(dt);qlFps(dt);hbTick(dt);")
rep("O settings · L ledger ·","O settings · L ledger · H chronicle ·")
