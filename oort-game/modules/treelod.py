# treelod.py: adopts modules/treelod.js (far trees as baked crossed-quad impostors). exec() it in build.py AFTER the seasons module is inlined (the line that inlines seasons.js).
rep("OORT.seasons={addRock:szRock,u:SZ.u};","OORT.seasons={addRock:szRock,u:SZ.u};\n// treelod module\n"+open('/mnt/project-files/oort-game/modules/treelod.js',encoding='utf8').read())
