import os,sys
G='/mnt/project-files/oort-game/'
src=open(G+'src/kingdom-of-oort.html').read()
EV="ev:(c)=>(0,eval)(c),EV:(c)=>eval(c),"
FT="window.__FT={n:0,ms:0,max:0,rn:0,rms:0};function frame(now){const _t=performance.now();try{frame0(now)}finally{const d=performance.now()-_t;__FT.n++;__FT.ms+=d;if(d>__FT.max)__FT.max=d}}function frame0(now){requestAnimationFrame(frame);"
F="function frame(now){requestAnimationFrame(frame);";O="window.__oort={QH,"
def mk(name,edits):
    s=src
    for a,b in edits:
        assert s.count(a)==1,(name,a[:60],s.count(a)); s=s.replace(a,b)
    open(name,'w').write(s)
base=[(O,"window.__oort={"+EV+"get CL(){return typeof CL!=='undefined'?CL:null},get LB(){return typeof LB!=='undefined'?LB:null},QH,"),(F,FT)]
mk('game-i.html',base)
lb=open(G+'modules/lodbudget.js').read(); cl=open(G+'modules/crowdlod.js').read()
mk('game-c.html',base+[("R1=QO.low?20:32","R1=clR1()"),("function lodTick(){",lb+"\n"+cl+"\nfunction lodTick(){"),
 ("function pose(a,dt){const g=a.g;","function pose(a,dt){if(clSkip(a,dt))return;const g=a.g;"),
 ("trTick(dt);lodTick();qrTick();","trTick(dt);lodTick();clTick();qrTick();"),
 ("hair=pick(HAIR);let tall=1,hy=1.56,la,ra;","hair=pick(HAIR);a.sk=sk;a.hr=hair;let tall=1,hy=1.56,la,ra;")])
print('ok')
