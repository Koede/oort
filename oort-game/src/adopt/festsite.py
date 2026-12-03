# adopt group: festsite (modules/festsite.js). Seasonal festivals gather at a SITE chosen by rules from the layout (plaza, quay, meadow, terrace, tower, castle gate ...),
# the crowd, the 'Z' routine point, the bunting ring and the dressing centre follow it, and festival foot traffic feeds the worn paths at half weight with a per-cell cap.
# Needs festivals.js, dressing.js, crowdevents.js, routines.js and paths.js already inlined (they are: this inserts just before OORT.init, after the seed-city marker).
# Prefix: FST / festsite / 'fs_' only. No edits to the module files themselves: two small anchors below patch the built text.
_FST_JS=open('/mnt/project-files/oort-game/modules/festsite.js',encoding='utf8').read()
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","\n// ---------- adopt group: festsite (festsite.js) ----------\n"+_FST_JS+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
# the opening toast names the site ("Meet at the high meadow")
rep("'Meet at '+sc.place+'.'","'Meet at '+(E.where?E.where(f.id,sc.place):sc.place)+'.'")
# the dressing overlay (door banners, eave bunting, fair stalls) centres on the site
rep("return DRS.ctxOf({month:U.month,hour:f*24,snow:U.snow,rain:W.rain||0,kind:W.kind,gust:W.gust||0,fest:F.open&&F.cur?{id,open:1}:null,center:ctr,",
    "{const fs_=OORT.festsite&&OORT.festsite.centre();if(fs_)ctr=fs_}return DRS.ctxOf({month:U.month,hour:f*24,snow:U.snow,rain:W.rain||0,kind:W.kind,gust:W.gust||0,fest:F.open&&F.cur?{id,open:1}:null,center:ctr,")
