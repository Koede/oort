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
# 3. #38 sky, light and fog (Forest, 3 Dec: the full sky comes back, graded by hour). The sky dome, horizon and fog
#    follow the hour table in visual-bible.md section 5 (zenith, horizon, key light), instead of the old two-colour
#    day/night lerp. The horizon colour is the fog colour, so fog and sky always match. Night factor, windows and lamps
#    are unchanged. Sun disc colour is left to the old code.
_LG_SKY = """const LGSKY=[[0,0x070a22,0x1b2250,0x5c7cc0],[5,0x121a4a,0x5a5486,0x7a8cc8],[6.4,0x45609e,0xf0a47c,0xffc08a],[8.5,0x5f94d6,0xd6e2ee,0xfff0d8],[12.5,0x6a9fd8,0xdfe9f0,0xfff6e6],[16.5,0x5a88cc,0xecd9bc,0xffe2b0],[18.2,0x3a5594,0xff9a62,0xffa862],[19.6,0x232e6c,0x9a5e8c,0xb09ad4],[21.2,0x0c1038,0x26306e,0x6a8ad0],[24,0x070a22,0x1b2250,0x5c7cc0]];
function lgSkyAt(h){h=((h%24)+24)%24;let i=0;while(i<LGSKY.length-2&&h>=LGSKY[i+1][0])i++;const a=LGSKY[i],b=LGSKY[i+1],t=(h-a[0])/(b[0]-a[0]);
 const mix=(x,y)=>new THREE.Color(x).lerp(new THREE.Color(y),t);return{top:mix(a[1],b[1]),hor:mix(a[2],b[2]),key:mix(a[3],b[3])}}
"""
rep("function frame(now){requestAnimationFrame(frame);", _LG_SKY + "function frame(now){requestAnimationFrame(frame);")
rep("skyU.top.value.copy(cNight).lerp(cDay,1-night);tmp.copy(cNightH).lerp(cDayH,1-night).lerp(cWarm,w*.75);skyU.hor.value.copy(tmp);scene.fog.color.copy(tmp).multiplyScalar(.82);",
    "const lgS=lgSkyAt(dayF*24);skyU.top.value.copy(lgS.top);tmp.copy(lgS.hor);skyU.hor.value.copy(tmp);scene.fog.color.copy(tmp);")
