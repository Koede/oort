# look-ground.py (adopt group "G": look and ground; issues #16 #33 #35 #37 #38). build.py runs it just before the final write.
# Reads its own inputs from the project folders, so no generated data sits in the repo.
#
# 1. #37 props. The CC0 prop GLBs are read here and shipped INSIDE the page as base64 (window.__PRB64). Before this,
#    props.js fetched cc0/props/*.glb beside the page, which a single-file page never has, so every prop was skipped
#    ("no cc0 prop files found beside the page"). The loader now tries the inline copy first and keeps the old fetch
#    path as a fallback.
# 2. #33 ground. More pebbles on trodden, gravel and kicked-out path cells (gqPebbles densities). Same hash streams.
import re as _lgRe, base64 as _lgB64, json as _lgJson, os as _lgOs
_lg_props = open('/mnt/project-files/oort-game/modules/props.js', encoding='utf8').read()
_lg_names = sorted(set(_lgRe.findall(r"\['((?:prop|rest|city|fence|kenney)\.[a-z_A-Z-]+)',\d+\]", _lg_props)))
_lg_map = {}
for _n in _lg_names:
    _p = '/mnt/project-files/oort-assets/cc0/props/' + _n + '.glb'
    if _lgOs.path.exists(_p):
        _lg_map[_n] = _lgB64.b64encode(open(_p, 'rb').read()).decode()
rep("async function prBytes(name){",
    "window.__PRB64=" + _lgJson.dumps(_lg_map, separators=(',', ':')) + ";\n"
    "async function prBytes(name){if(window.__PRB64&&window.__PRB64[name]){const q=atob(window.__PRB64[name]),u=new Uint8Array(q.length);for(let i=0;i<q.length;i++)u[i]=q.charCodeAt(i);return u.buffer}")
rep("let dens=l===1?2:l===2?4.5:l===3?.6:0;", "let dens=l===1?3:l===2?6.5:l===3?1:0;")
rep("dens=1.1;break}}}", "dens=1.8;break}}}")
