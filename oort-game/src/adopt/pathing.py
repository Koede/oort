# adopt group: pathing (modules/pathw.js = walkers.js rules adapted to the live game). Runs inside build.py via exec (rep, s available).
# Runs AFTER the wander block, so it matches the text that block leaves in moveA. Names added to the game closure: PATHW, PWT, PW_ND, pwBlk.
# What it does: hard personal-space separation (zero overlap), Lagrangian route cost (traffic, mu, turn cost), seeded work posts.
# Not wired here, already in the live game: wear footpaths (tread), builders carrying real material (bTick fetch), routines and homes (routines.js),
# new buildings beside trodden ground (grow.js findSite), haulers as legs (porter jTick), wander lane. See modules/pathw.ADOPT.md.
_PW_JS=open('/mnt/project-files/oort-game/modules/pathw.js',encoding='utf8').read()
_PW_GLUE=r"""
const PWT=PATHW.init({GW,GH,seed:WORLD_SEED,cell:(x,z)=>CJ(z)*GW+CI(x)}),PW_ND=[1,1,1,1,.7071,.7071,.7071,.7071];
function pwBlk(a){if(a.path.length===1&&a.pwB>1.2){a.path.shift();PATHW.resetBlock(a);return}const k=PATHW.blockedAct(a);if(k==='drop'){a.path=[];PATHW.resetBlock(a)}else if(k==='back'){const p=PATHW.backPoint(a,wnOK);if(p)a.path.unshift(p)}
 else if(k==='reroute'&&a.path.length&&a.path.every(p=>p.length<3)){const g=a.path[a.path.length-1];PATHW.jam(a.pwQ);a.path=route(a,g[0],g[1])}}
"""
_PW_BLOCK="// ---------- adopt group: pathing (pathw.js) ----------\n"+_PW_JS+_PW_GLUE
# 1. module and glue go in front of moveA (after the wander block, before any tick runs)
rep("function moveA(a,dt){a.climb=0;",_PW_BLOCK+"function moveA(a,dt){a.climb=0;")
# 2. Lagrangian route cost in the pathq astar: traffic term, multiplier, turn cost
rep("const ti=t%GW,tj=(t/GW)|0,hn=PQH_N,hf=PQH_F,CAP=hn.length-8;let hl=0;","const ti=t%GW,tj=(t/GW)|0,hn=PQH_N,hf=PQH_F,CAP=hn.length-8;let hl=0;const pwk=PATHW.cfg.kappa,pwm=PATHW.mu,pwt=PATHW.cfg.turn;")
rep("const j=(c/GW)|0,i=c-j*GW,g=gS[c],hc=hg[c],gc=GND[lvA[c]];","const j=(c/GW)|0,i=c-j*GW,g=gS[c],hc=hg[c],gc=GND[lvA[c]],pc=cameF[c];let pdx=0,pdz=0,pnn=1;if(pc>=0&&pc!==c){const pj=(pc/GW)|0;pdx=i-(pc-pj*GW);pdz=j-pj;pnn=pdx&&pdz?.7071:1}")
rep("(1-.4*(1+RB)*(tr<1?tr:1)));\n   if(stamp[n]!==stampN","(1-.4*(1+RB)*(tr<1?tr:1))*(1+pwk*PWT[n])+pwm*PWT[n])+((pdx|pdz)&&dh<=2.3?pwt*(1-(pdx*DX[d]+pdz*DZ[d])*pnn*PW_ND[d]):0);\n   if(stamp[n]!==stampN")
rep("const p=astar(a.x,a.z,tx,tz);RB=0;return p}","const p=astar(a.x,a.z,tx,tz);RB=0;PATHW.dual(p);return p}")
# 3. moveA flat walking: separation, slip, wait, reroute, back off; settle for people standing overlapped
rep("if(l<=(last?s:Math.max(.6,s))){if(last){a.x=tx;a.z=tz}a.path.shift()}else{a.x+=ex/el2*Math.min(s,el2);a.z+=ez/el2*Math.min(s,el2);a.face=Math.atan2(ex,ez);a.wprog=(a.wprog||0)+s}if(!a.path.length)a.wprog=0;a.mv=1;a.ph+=dt*a.sp*3.2;if(a.y>-2)walk(a.x,a.z,dt*a.sp*.5*(a.w||1))}else a.mv=0;",
"""let mvd=1;if(a.y>-2){const sv=slideV(a.x,a.z,dt);a.x+=sv[0];a.z+=sv[1]}
  if(l<=(last?s:Math.max(.6,s))){if(!last)a.path.shift();else if(!ot.length||!PATHW.clear(a,tx,tz,ot)){a.x=tx;a.z=tz;a.path.shift();PATHW.resetBlock(a)}else{a.pwB=(a.pwB||0)+dt;a.pwQ=ot[0];if(a.pwB>1.2){a.path.shift();PATHW.resetBlock(a)}else mvd=0}}
  else{const r=PATHW.step(a,a.x+ex/el2*Math.min(s,el2),a.z+ez/el2*Math.min(s,el2),ot,wnOK,dt);if(r){a.x=r[0];a.z=r[1];a.face=Math.atan2(ex,ez);a.wprog=(a.wprog||0)+s}else{mvd=0;pwBlk(a)}if(last&&l<1.2&&ot.length&&a.path.length===1){a.pwL=(a.pwL||0)+dt;if(a.pwL>3){a.path.shift();PATHW.resetBlock(a)}}}
  if(!a.path.length)a.wprog=0;a.mv=mvd;if(mvd){a.ph+=dt*a.sp*3.2;if(a.y>-2){walk(a.x,a.z,dt*a.sp*.5*(a.w||1));PATHW.mark(a.x,a.z,dt)}}}else{a.mv=0;if(!a.rt&&a.y>-2){const o=wnNear(a);if(o.length)PATHW.settle(a,o,wnOK,dt)}}""")
# 4. traffic fades once a second of sim time
rep("wnBuild();for(const a of agents){if(a.rt)continue;","PATHW.tick(dt);wnBuild();for(const a of agents){if(a.rt)continue;")
# 5. spread: masons and sawyers take a seeded post on a ring round the yard, new post each 2-hour block; resting builders spread round the lot
rep("if(a.st!=='at'){a.path=route(a,Y.x-1.6+a.k*3.2,Y.z-.8);a.st='at';return}","if(a.st!=='at'||a.pwK!==Math.floor(T*12)){a.pwK=Math.floor(T*12);const _p=PATHW.post(a,Y.x,Y.z-.8,1.6,3.4,a.pwK,wnOK);a.path=route(a,_p[0],_p[1]);a.st='at';return}")
rep("a.path=[[L.sx-1.6+(a.k?1.4:0),L.sz+1.6]]","a.path=[PATHW.post(a,L.sx,L.sz+1.6,1.2,3.2,0,wnOK)]")
