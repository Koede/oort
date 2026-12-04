# adopt group: heir (modules/heir.js + heir.glue.js). Issue #154/#157, Forest 3 Dec: build the generational heir handover now.
# Globals added: HEIR (const), window.__HEIR, window.__heirUI. Save section 'heir' (order 83). Key G opens "The Line".
# Needs story.py's __REP/__STORY/PSK to apply the handover (standing 60 percent, skills 70), and degrades to naming and letters without them.
import os
_HR_DIR=os.environ.get('OORT_MODULES','/mnt/project-files/oort-game/modules/')
_HR_JS=open(_HR_DIR+'heir.js',encoding='utf8').read().replace("if(typeof module!=='undefined'&&module.exports)module.exports=HEIR;","")
_HR_GLUE=open(_HR_DIR+'heir.glue.js',encoding='utf8').read()
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","\n// ---------- adopt group: heir ----------\n"+_HR_JS+"\n"+_HR_GLUE+"\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
