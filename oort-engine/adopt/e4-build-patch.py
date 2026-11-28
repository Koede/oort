# ---- engine E4: save and resume. Paste before the final open('kingdom-of-oort.html','w') ----
# 1) the world seed comes from the save being resumed, so terrain, trees and caves match it
rep("const WORLD_SEED=(()=>{try{","const WORLD_SEED=(()=>{const r=OORT.save.bootResume();if(r&&r.worldSeed!=null)return r.worldSeed>>>0;try{")
# 2) on resume, skip seeding the town (trails, first halls, first site, first hires); the save rebuilds it
_a=s.index('// the old trails');_b=s.index('const el=addAgent(elf()')
s=s[:_a]+'if(!OORT.save.resuming){\n'+s[_a:_b]+'}else lots.seeded=1;\n'+s[_b:]
# 3) the save sections, inlined before seeding so their wrappers see every lot and person made
rep("// ---------- seed the city ----------",open('/mnt/project-files/oort-engine/adopt/e4-game.js',encoding='utf8').read()+"\n// ---------- seed the city ----------")
# 4) at start: restore the save (async, clock paused meanwhile), then autosave at every dawn and on tab hide
rep("log('The builders are already at work.');hud();",
 "if(OORT.save.resuming){OORT.clock.paused=true;OORT.save.restore().then(env=>{OORT.clock.paused=false;hud();OORT.emit('save.resumed',{env,meta:OORT.save.resuming.meta})}).catch(e=>{console.error('[OORT save] resume failed',e);location.replace(location.pathname+'?new')})}else log('The builders are already at work.');OORT.save.autosave();hud();")
rep("window.__oort={home,","window.__oort={home,save:OORT.save,")
