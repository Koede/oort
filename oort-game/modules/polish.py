# polish.js hook (ugly-parts rework thread, see oort-game/QA-UGLY.md). One line in build.py, after the Quiet House block:
#   exec(open('/mnt/project-files/oort-game/modules/polish.py',encoding='utf8').read())
_m="OORT.init({THREE,renderer:R,scene,camera:cam"   # prefix only: other patches add keys (worldSeed) to this call
assert s.count(_m)==1,('polish.py: OORT.init call',s.count(_m))
s=s.replace(_m,open('/mnt/project-files/oort-game/modules/polish.js',encoding='utf8').read()+"\n"+_m)
rep("qlFps(dt);trTick(dt);lodTick();qrTick();pkTick(dt);","qlFps(dt);trTick(dt);lodTick();qrTick();pkTick(dt);ugTick(dt);")
rep("pkInit();","pkInit();ugInit();")
# the shareable model kit (oort-assets/models/dist/oort-models.js, original and procedural): fishing.js and ore.js use its
# boats, pier, quay slab and bloomery when window.OortModels exists, else their own fallbacks
_t='<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
rep(_t,_t+'\n<script>'+open('/mnt/project-files/oort-assets/models/dist/oort-models.js',encoding='utf8').read().replace('</','<\\/')+'</script>')
