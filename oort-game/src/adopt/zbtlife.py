# adopt group: btlife (modules/btlife.js): hours at the door for the tavern, inn, market hall, workshop and trade-shop keepers, and visits to those buildings and the shrine.
# Runs after civiclife (glob order), whose CL it reads. Nothing else in src/ changes.
_BL_JS=open('/mnt/project-files/oort-game/modules/btlife.js',encoding='utf8').read()
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","\n// ---------- adopt group: btlife ----------\n"+_BL_JS+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
