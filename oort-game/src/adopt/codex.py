# adopt group: codex (modules/codex.js + codex.data.js + codex.glue.js). Issue #154/#157, Forest 3 Dec: "build both now" (codex and heir handover).
# Globals added: CODEX, CODEX_DATA (consts), window.__CODEX, window.__codexUI. Save section 'codex' (order 82). Key I opens the Codex.
# Anchors: one (the OORT.init call, shared with other adopt groups that only prepend to it). No edits to build.py or base.html.
import os
_CX_DIR=os.environ.get('OORT_MODULES','/mnt/project-files/oort-game/modules/')
_CX_DATA=open(_CX_DIR+'codex.data.js',encoding='utf8').read().replace("if(typeof module!=='undefined'&&module.exports)module.exports=CODEX_DATA;","")
_CX_JS=open(_CX_DIR+'codex.js',encoding='utf8').read().replace("if(typeof module!=='undefined'&&module.exports)module.exports=CODEX;","")
_CX_GLUE=open(_CX_DIR+'codex.glue.js',encoding='utf8').read()
_CX_BLOCK="\n// ---------- adopt group: codex ----------\n"+_CX_DATA+"\n"+_CX_JS+"\n"+_CX_GLUE+"\n"
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",_CX_BLOCK+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
