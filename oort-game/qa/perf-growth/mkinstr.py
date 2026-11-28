# Builds the instrumented copies the perf-growth scripts use, from oort-game/src/kingdom-of-oort.html (never edits it).
# Run from this folder after copying three.min.js here:  python3 mkinstr.py
# game-i.html  baseline plus timers: __AS (A* calls and ms), window.__FT (frame JS ms), __oort.ev/EV (eval inside the game scope), HC/BN pools
# game-b.html  baseline, counts A* calls only (fair comparison for pqtest2.js)
# game-p.html  baseline plus modules/pathq.js and the three simStep hooks (original kept as astarOrig for the parity test)
# game-l.html  baseline plus modules/lodbudget.js and the lodTick hook
import os
M=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','modules')
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','src','kingdom-of-oort.html')).read()
EV="ev:(c)=>(0,eval)(c),EV:(c)=>eval(c),"
FT="window.__FT={n:0,ms:0,max:0,rn:0,rms:0};function frame(now){const _t=performance.now();try{frame0(now)}finally{const d=performance.now()-_t;__FT.n++;__FT.ms+=d;if(d>__FT.max)__FT.max=d}}function frame0(now){requestAnimationFrame(frame);"
def mk(name,edits):
    s=src
    for a,b in edits:
        assert s.count(a)==1,(name,a[:60],s.count(a)); s=s.replace(a,b)
    open(name,'w').write(s)
A="function astar(sx,sz,tx,tz){";F="function frame(now){requestAnimationFrame(frame);";O="window.__oort={QH,"
mk('game-i.html',[(A,"window.__AS={n:0,ms:0,exp:0,max:0,fail:0};function astar(sx,sz,tx,tz){const _t=performance.now();try{return astar0(sx,sz,tx,tz)}finally{const d=performance.now()-_t;__AS.n++;__AS.ms+=d;if(d>__AS.max)__AS.max=d}}function astar0(sx,sz,tx,tz){"),
 (O,"window.__oort={"+EV+"AS:window.__AS,get HC(){return typeof HC!=='undefined'?HC:null},get BN(){return typeof BN!=='undefined'?BN:null},QH,"),(F,FT)])
mk('game-b.html',[(A,"window.__AS={n:0};function astar(sx,sz,tx,tz){__AS.n++;return astar0(sx,sz,tx,tz)}function astar0(sx,sz,tx,tz){"),(O,"window.__oort={"+EV+"QH,")])
pq=open(os.path.join(M,'pathq.js')).read()
mk('game-p.html',[(A,"function astarOrig(sx,sz,tx,tz){"),("function route(a,tx,tz){RB=",pq+"\nfunction route(a,tx,tz){RB="),
 ("function simStep(dt){T=OORT.clock.T;","function simStep(dt){pqStep();T=OORT.clock.T;"),
 ("(a.job?jTick:bTick)(a,wd);moveA(a,wd);continue}","if(!pqGate(a))(a.job?jTick:bTick)(a,wd);moveA(a,wd);continue}"),
 ("if(a.cls==='seer')sTick(a,dt);else wTick(a,dt);moveA(a,dt)}}","if(!pqGate(a)){if(a.cls==='seer')sTick(a,dt);else wTick(a,dt)}moveA(a,dt)}}"),
 (O,"window.__oort={PQ,"+EV+"QH,")])
lb=open(os.path.join(M,'lodbudget.js')).read()
mk('game-l.html',[("R1=QO.low?20:32","R1=lbR1()"),("function lodTick(){",lb+"\nfunction lodTick(){"),(O,"window.__oort={LB,"+EV+"QH,"),(F,FT)])
print('wrote game-i/b/p/l.html')
