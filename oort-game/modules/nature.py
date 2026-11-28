# nature.py: adopts modules/nature.js (original procedural trees, bushes, boulders, mushrooms, tufts; instanced with LOD).
# exec() it in build.py AFTER the seasons module is inlined (it anchors on the end of seasons.js, like treelod.py). Works in both builds; stays off when the pack trees are active.
rep("OORT.seasons={addRock:szRock,u:SZ.u};","OORT.seasons={addRock:szRock,u:SZ.u};\n// nature module\n"+open('/mnt/project-files/oort-game/modules/nature.js',encoding='utf8').read())
