# adopt group: audiotail (modules/audiotail.glue.js). Todoist audio tail (Forest 3 Dec): river rumble by flow step, Gauge Bell patterns, mortar and bakery ambience.
# Works with or without adopt/audio.py: sounds use AC.destination, which audio.py reroutes onto its effects bus.
# Reps: the bell ring line in the river frame loop (tone(620...) trio) and the river rumble volume line. Both anchors match once in base.html.
import os
_AT_DIR=os.environ.get('OORT_MODULES','/mnt/project-files/oort-game/modules/')
_AT=open(_AT_DIR+'audiotail.glue.js',encoding='utf8').read()
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","\n// ---------- adopt group: audiotail ----------\n"+_AT+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
rep("if(inC&&started){tone(620,2.2,.2);tone(1240,1.2,.07);tone(930,1.6,.05,.02)}","if(inC&&started)atGauge(st);")
rep("vol=Math.max(vol,(PL.z<-1?.06+.3*f:.03+.14*f))","vol=Math.max(vol,atRumble(f,st,PL.z<-1))")
