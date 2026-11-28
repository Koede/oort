# steer.py: adopts modules/steer.js (the Founder's Stake: G plants a stake and the town leans toward it). exec() before the final write.
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open('/mnt/project-files/oort-game/modules/steer.js',encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});skInit();")
rep(" OORT.clock.scale=SPD[spI];OORT.frame(dt);"," OORT.clock.scale=SPD[spI];OORT.frame(dt);skTick(dt);")
rep("O settings · L ledger ·","O settings · L ledger · G plant a stake ·")
