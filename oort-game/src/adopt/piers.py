# adopt group: piers (modules/pierhomes.js; Tidewrack homes and shops on finished pier pieces). See modules/pierhomes.ADOPT.md.
# Wires: module inline before OORT.init (after pierworks/shanty/overflow), overflow bed door point, homeFor no-jitter on piers,
# routine walk onto the pier. Everything new lives in the module IIFE or the __PH global; no new top-level names.
import os
_hj=os.environ.get('PIERHOMES_JS','/mnt/project-files/oort-game/modules/pierhomes.js')
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","\n// ---------- adopt group: piers (pierhomes.js) ----------\n"+open(_hj,encoding='utf8').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
# overflow beds on the pier point at the door on the deck, not the boardwalk lane
rep("a.shk=k?{x:k.x,z:13,id:k.id}:null","a.shk=k?(k.pier&&window.__PH?Object.assign(__PH.doorPoint(k),{id:k.id,pier:1}):{x:k.x,z:13,id:k.id}):null")
# no x jitter on pier residents (it would put them in the water)
rep("return{k:-2,x:a.shk.x+(hsh(seedOf(),a.rtid,33)-.5)*1.4,z:a.shk.z}","return a.shk.pier?{k:-2,x:a.shk.x,z:a.shk.z}:{k:-2,x:a.shk.x+(hsh(seedOf(),a.rtid,33)-.5)*1.4,z:a.shk.z}")
# routine walk home: once down on the pad (z>=20), a pier resident follows the pier path (astar ignores ground at z>0)
rep("a.path=c.route(a,d.x,d.z);R.go=2;","a.path=(a.shanty&&a.shk&&a.shk.pier&&window.__PH&&a.z>=20&&d.x===a.shk.x&&d.z===a.shk.z&&SHANTY.shacks.find(q=>q.id===a.shk.id))?__PH.pathTo(a,SHANTY.shacks.find(q=>q.id===a.shk.id)):c.route(a,d.x,d.z);R.go=2;")
