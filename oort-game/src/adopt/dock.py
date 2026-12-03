# adopt group: dock (modules/dock.js). Tidewrack boardwalks form one connected dock network and grow by need. See modules/dock.ADOPT.md.
# Wires: the module inlined before OORT.init (after shantytown, wire-shanty, wire-overflow, pierworks); wraps SHANTY.init (bay and extension decks),
# SHANTY.dawn (one boardwalk segment per dawn when the shore is full and people wait), SHANTY.save and SHANTY.load (extension count in the shanty section).
# Everything is inside one IIFE; top-level names: none. One global for QA: window.__DK.
import os
_dj=os.environ.get('DOCK_JS','/mnt/project-files/oort-game/modules/dock.js')
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","""
// ---------- adopt group: dock (dock.js) ----------
(function(){
"""+open(_dj,encoding='utf8').read()+"""
const DK=DKmake({
  SHANTY:()=>typeof SHANTY!=='undefined'?SHANTY:null,TW_PLOTS:()=>TW_PLOTS,twG:()=>typeof twG!=='undefined'?twG:null,
  twBox:(...a)=>twBox(...a),twFlush:g=>twFlush(g),
  lamp:(g,x,y,z)=>{const l=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({color:0xffc86a}));l.position.set(x,y,z);g.add(l)},
  OV:()=>typeof OV!=='undefined'?OV:null,rng:n=>twR(n),log:m=>{if(typeof twLog==='function')twLog(m)},post:(n,d)=>{if(typeof twPost==='function')twPost(n,d)}});
const wrap=(name,fn)=>{const o=SHANTY[name];if(typeof o!=='function'||o.__dock)return;const w=fn(o);w.__dock=1;SHANTY[name]=w};
wrap('init',o=>function(){const r=o.apply(this,arguments);try{DK.buildAll()}catch(e){if(typeof log==='function')log('dock: '+e)}return r});
wrap('dawn',o=>function(){const out=o.apply(this,arguments);try{DK.dawn(out)}catch(e){if(typeof log==='function')log('dock: '+e)}return out});
wrap('save',o=>function(){const r=o.apply(this,arguments);r.dock=DK.save();return r});
wrap('load',o=>function(d){try{DK.load(d&&d.dock)}catch(e){}return o.apply(this,arguments)});
window.__DK={DK,get SH(){return typeof SHANTY!=='undefined'?SHANTY:null},get G(){return typeof twG!=='undefined'?twG:null},get P(){return typeof TW_PLOTS!=='undefined'?TW_PLOTS:null}};
})();
OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});""")
