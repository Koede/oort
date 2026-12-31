# adopt group: chars (rigged character base, issues #31 and #78). Runs inside build.py via exec (rep and s available).
# Inlines modules/charpose.js, the one set of poses (idle, walk, carry, climb, work, sit) that the skinned figures (hiPose in
# src/chars.js) and the far puppets (modules/lodperson.js) share. Every rep asserts exactly one match, so a drifted anchor fails loudly.
rep("function hiPose(a,dt){",open('/mnt/project-files/oort-game/modules/charpose.js',encoding='utf8').read()+"\nfunction hiPose(a,dt){")
# the old box figure: a knee bends while its leg comes forward (it bent on the way back), and people in robes have no legs to climb with
rep("a.ll.lo.rotation.x=st?1.35:a.climb?1:Math.max(0,c);a.rl.lo.rotation.x=st?1.35:a.climb?1:Math.max(0,-c)","a.ll.lo.rotation.x=st?1.35:a.climb?1:Math.max(0,-c);a.rl.lo.rotation.x=st?1.35:a.climb?1:Math.max(0,c)")
rep("a.ra.rotation.x=-2.5-c*.5;a.ll.rotation.x=-.5-c*.5;a.rl.rotation.x=-.5+c*.5}","a.ra.rotation.x=-2.5-c*.5;if(a.ll){a.ll.rotation.x=-.5-c*.5;a.rl.rotation.x=-.5+c*.5}}")
