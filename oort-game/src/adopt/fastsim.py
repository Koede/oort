# adopt group: fastsim (modules/fastsim.js). DEBUG BUILD ONLY: does nothing unless the build runs with OORT_DEBUG=1.
# Adds an adaptive fast-forward speed (the last step of the T key cycle), a debug HUD, and checkpoint lines every N game days.
# Player build (no OORT_DEBUG) is byte-identical: this file returns before any rep. See fastsim.ADOPT.md.
import os
if os.environ.get('OORT_DEBUG')=='1':
    _fj=open('/mnt/project-files/oort-game/modules/fastsim.js',encoding='utf8').read()
    _m='// ---------- seed the city ----------';_i=s.rindex(_m)
    s=s[:_i]+"\n// ---------- adopt group: fastsim (DEBUG BUILD) ----------\n(function(){try{\n"+_fj.replace("window.__FF=(function(){","window.__FF=(function(){",1)+"\n}catch(e){console.warn('fastsim adopt',e)}})();\n"+s[_i:]
    # one more speed step on the T cycle (setSpd walks SPD, qlSpeed clamps to its length)
    rep("const SPD=[0,1,2,4,8,16]","const SPD=[0,1,2,4,8,16,32]")
    rep("function qlSpeed(i){spI=Math.max(0,Math.min(SPD.length-1,i));$('spd').textContent=spI?'Time ×'+SPD[spI]:'Paused';",
        "function qlSpeed(i){spI=Math.max(0,Math.min(SPD.length-1,i));if(window.__FF)__FF.speed(spI,SPD.length-1);$('spd').textContent=spI?(window.__FF&&__FF.on?'FAST ×'+Math.round(__FF.mult):'Time ×'+SPD[spI]):'Paused';")
    # no auto-slowdown to x1 while fast-forwarding
    rep("function qlDrop(kind,why){if(!started||spI<=1||!QL.auto[kind])return;","function qlDrop(kind,why){if(!started||spI<=1||!QL.auto[kind]||(window.__FF&&__FF.on))return;")
    # settings cap on the speed index lifted for the debug build
    rep("const cap=Math.min(STG.o.fast,STG.o.rm?3:5);if(spI>cap)qlSpeed(cap)","const cap=SPD.length-1;if(spI>cap)qlSpeed(cap)")
    # frame hooks: the multiplier is set before the engine clock advances, cost is measured after
    rep("OORT.clock.scale=SPD[spI];OORT.frame(dt);","OORT.clock.scale=SPD[spI];if(window.__FF)__FF.pre(dt);OORT.frame(dt);if(window.__FF)__FF.post(dt);")
    # the pack LOD tick clamps SPD[spI] to 4 already (Math.min), nothing to do
