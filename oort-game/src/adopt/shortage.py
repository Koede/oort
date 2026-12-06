# adopt group: shortage (modules/shortage.js, issue #45). Shortages legible on the street: empty parked carts, crews waiting on stock sit down, a bakery line, a small empty-crate sign at the yard gate.
# Runs in build.py via exec (rep, s available). Inlined just before the LAST "seed the city" marker, so after econ and the yards (ST, lots, agents, MY, SP, BK are in scope).
# One edit in the sim: jTick sets a.sit=0 every tick for a person who is working; this asks SHORT.sit(a) instead (0 unless that person is waiting on stock that has stayed short for a while).
# Money: none. Randomness: none (looks hash WORLD_SEED). Day numbers: none (the clock is read in game minutes through OORT.clock.T). Top-level names: SHORT only (module IIFE) and the SH block below is one IIFE.
_SH_DIR='/mnt/project-files/oort-game/modules/'
_SH_JS=open(_SH_DIR+'shortage.js',encoding='utf8').read()
rep("function jTick(a,dt){if(a.path.length)return;if(!work){a.sit=1;a.swing=0;return}a.sit=0;if(a.t>0){",
    "function jTick(a,dt){if(a.path.length)return;if(!work){a.sit=1;a.swing=0;return}a.sit=SHORT.sit(a);if(a.t>0){")
_SH_BLOCK=("\n// ---------- adopt group: shortage (shortage.js) ----------\n"+_SH_JS+"""
(function(){try{
  const _an=()=>({
    stone:{x:MY.x+7.6,z:MY.z+5.2,ry:0},
    timber:{x:SP.x+3.6,z:SP.z+5.4,ry:0},
    bread:{x:BK.x-4.6,z:BK.z+3.9,ry:.3},
    door:{x:BK.x,z:BK.z}
  });
  Object.assign(SHORT.ENV,{
    THREE:THREE,scene:scene,
    ST:()=>ST,lots:()=>lots,agents:()=>agents,
    hungry:()=>!!hungry,
    now:()=>OORT.clock.T*1440,
    player:()=>PL,
    seed:()=>WORLD_SEED,
    ground:(x,z)=>hAt(x,z),
    anchors:_an,
    keepOut:(x,z)=>Math.hypot(x-0,z+62.5)<8,   // the plaza fountain: idle porters stand in its pool
    low:()=>!!(typeof QO!=='undefined'&&QO&&QO.low),
    reduced:()=>!!(typeof QO!=='undefined'&&QO&&QO.rm)
  });
  SHORT.wire();
}catch(e){console.warn('shortage adopt',e)}})();
""")
_SH_I=s.rindex("// ---------- seed the city ----------")
s=s[:_SH_I]+_SH_BLOCK+s[_SH_I:]
