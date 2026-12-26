# adopt group: civiclife (modules/civiclife.js): jobs, visits, illness and effects for buildings. Runs after civics (glob order), whose CIVICS it reads.
_CL_JS=open('/mnt/project-files/oort-game/modules/civiclife.js',encoding='utf8').read()
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","\n// ---------- adopt group: civiclife ----------\n"+_CL_JS+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
