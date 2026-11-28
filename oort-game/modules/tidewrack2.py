# tidewrack2.py: adopts modules/tidewrack2.js (finished cove shantytown). exec() in src/build.py AFTER the millstead.py line (or after any line that re-appends the OORT.init anchor).
# Needs shantytown.js + wire-shanty.js (SHANTY, TW_Y, twMerge...), dlg.js (gShow), econ.js (EC), base person()/pose() already in the build.
import os
_tj=os.environ.get('TW2_JS','/mnt/project-files/oort-game/modules/tidewrack2.js')
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",open(_tj,encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
