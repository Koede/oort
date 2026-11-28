# Builds the two test copies for the lodperson module from oort-game/src/kingdom-of-oort.html (never edits it).
#   game-b.html  baseline (lodbudget adopted, as in the next build) plus frame timers and an eval hook
#   game-n.html  baseline plus modules/lodperson.js and the two ADOPT replacements
# Run in this folder after copying test/three.min.js here:  python3 mk.py
import os
H=os.path.dirname(os.path.abspath(__file__));M=os.path.join(H,'..','..','modules')
src=open(os.path.join(H,'..','..','src','kingdom-of-oort.html')).read()
EV="ev:(c)=>(0,eval)(c),EV:(c)=>eval(c),"
FT="window.__FT={n:0,ms:0,max:0};function frame(now){const _t=performance.now();try{frame0(now)}finally{const d=performance.now()-_t;__FT.n++;__FT.ms+=d;if(d>__FT.max)__FT.max=d}}function frame0(now){requestAnimationFrame(frame);"
F="function frame(now){requestAnimationFrame(frame);";O="window.__oort={"
def mk(name,edits):
    s=src
    for a,b in edits:
        assert s.count(a)==1,(name,a[:70],s.count(a)); s=s.replace(a,b)
    open(os.path.join(H,name),'w').write(s)
lb=open(os.path.join(M,'lodbudget.js')).read();lp=open(os.path.join(M,'lodperson.js')).read()
base=[("R1=QO.low?20:32","R1=lbR1()"),("function lodTick(){",lb+"\nfunction lodTick(){"),(O,O+EV+"get PP(){return typeof PP!=='undefined'?PP:null},get LB(){return LB},"),(F,FT)]
mk('game-b.html',base)
OLD="for(const a of agents){if(a.qin===1){a.g.visible=false;continue}const d=Math.hypot(a.x-cx,a.z-cz),far=d>R1;if(a.g.visible===far)a.g.visible=!far;if(!far||d>R2||n>=400)continue;\n  LOD.o.position.copy(a.g.position);LOD.o.updateMatrix();LOD.m.setMatrixAt(n,LOD.o.matrix);LOD.m.setColorAt(n,LOD.c.setHex(LODC[a.cls]||0x8a6a47));n++}"
mk('game-n.html',base+[(OLD,"n=lpAgents(cx,cz,R1,R2);"),("function lodTick(){",lp+"\nfunction lodTick(){"),("for(const a of agents){pose(a,dt);const dx=","for(const a of agents){if(!a.lz)pose(a,dt);const dx=")])
print('wrote game-b.html game-n.html')
