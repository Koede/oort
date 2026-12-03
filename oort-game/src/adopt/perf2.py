# adopt group: perf2 (2026-12-03 performance fix thread; issues #116 #124 #125 #126 #127 #128).
# ONE file, runs inside build.py (rep, s available). All helper names are prefixed pf2.
# 1. terrain fragment shader: the cliff-strata block ran for every ground pixel although it only shows where rock>0
#    (about 5 of the terrain's 20 texture reads plus two sin hashes per pixel). Same colour, skipped where rock is 0.

# --- 1. terrain strata branch (polish.js shader text, appears once in the assembled page) ---
rep("   float yw=vUgW.y+(nz2-.5)*7.+","   vec3 rc=vec3(.55,.52,.5);if(rock>.0005){\n   float yw=vUgW.y+(nz2-.5)*7.+")
rep("   vec3 rc=bh<.5?vec3(.52,.5,.52)","   rc=bh<.5?vec3(.52,.5,.52)")
rep("   rc*=.82+.36*texture2D(dMap,vec2(vUgW.x+vUgW.z,vUgW.y*2.6)*.21).r;\n","   rc*=.82+.36*texture2D(dMap,vec2(vUgW.x+vUgW.z,vUgW.y*2.6)*.21).r;}\n")

# --- 2. detail noise texture dMap: anisotropy 8 -> 4. dMap is read about 11 times per ground pixel (256 px noise, no directional content);
#        anisotropic taps on it were about 28 percent of the terrain pass, with no visible change on noise.
rep("dt.wrapS=dt.wrapT=THREE.RepeatWrapping;dt.anisotropy=8;","dt.wrapS=dt.wrapT=THREE.RepeatWrapping;dt.anisotropy=4;")

# --- 3. detailed figures and the low-detail meshes of people out of range are released when their person has been out of range for 30 s (#127 texture and geometry growth).
#        Touring 11 people grew the scene by 35 textures and about 540 geometries and none came back, so a full walk through town
#        would pass the 120 texture and 2,500 geometry budgets and the heap grew with it. a.hi is rebuilt on demand by hiPose
#        (one per frame, same as the first visit). Heroes (guide, queen) keep theirs. Textures other figures still use are kept.
_PF2A="""const PF2={t:0,n:0,ms:0};
function pf2Away(a,now){if(a.pfFree)return;if(!a.hiAway){a.hiAway=now;return}if(now-a.hiAway<30000||PF2.t===now)return;PF2.t=now;const t0=performance.now(),C=a.hi;a.hi=null;a.pfFree=1;
 const keep=new Set;if(C)for(const o of agents)if(o!==a&&o.hi&&o.hi.root)o.hi.root.traverse(m=>{if(m.isMesh)for(const mt of[].concat(m.material||[]))for(const k in mt){const v=mt[k];if(v&&v.isTexture)keep.add(v)}});
 if(C&&C.root){C.root.parent&&C.root.parent.remove(C.root);C.root.traverse(m=>{if(m.isMesh){if(m.geometry)m.geometry.dispose();if(m.skeleton&&m.skeleton.dispose)m.skeleton.dispose();for(const mt of[].concat(m.material||[]))for(const k in mt){const v=mt[k];if(v&&v.isTexture&&!keep.has(v))v.dispose()}}})}
 a.g.traverse(m=>{if(m.isMesh&&m.geometry){m.geometry.dispose();if(m.skeleton&&m.skeleton.dispose)m.skeleton.dispose()}});
 PF2.n++;PF2.ms+=performance.now()-t0}
"""
rep("function lodTick(){if(!started)return;",_PF2A+"function lodTick(){if(!started)return;")
rep("if(tier===0){if(a.lz){a.lz=0;scene.add(g);g.visible=true;pose(a,.016)}else if(!g.visible)g.visible=true;continue}\n  if(!a.lz){a.lz=1;scene.remove(g)}",
    "if(tier===0){a.hiAway=0;a.pfFree=0;if(a.lz){a.lz=0;scene.add(g);g.visible=true;pose(a,.016)}else if(!g.visible)g.visible=true;continue}\n  if(!hero)pf2Away(a,now);if(!a.lz){a.lz=1;scene.remove(g)}")
rep("window.__oort={","window.__oort={PF2,")

# --- 4. renderer.info after the post pass (#128). The soft-look post stack renders the scene into a target and then draws fullscreen
#        quads, and three resets info on every render() call, so anything that reads R.info.render after a frame sees "1 call,
#        2 triangles" (the perf panel did). PF2I counts every draw of the whole frame (scene pass plus post passes) by wrapping
#        R.info.update, and is read by the perf panel and window.__pfi. R.info.render itself is left alone on purpose:
#        lodbudget.js and perfguard.js read it and have therefore never fired; real counts are 200 to 800 calls in ordinary views
#        (the static scene alone is over their 340 call line), so switching them on would shrink people's detail everywhere.
#        That is a decision for Forest, see ADOPT note.
_PF2I="""const PF2I={calls:0,tris:0,wrapped:0};window.__pfi=PF2I;
function pf2Reset(){if(!PF2I.wrapped){PF2I.wrapped=1;const iu=R.info.update;R.info.update=function(n,m,k){PF2I.calls++;k=k||1;if(m===4)PF2I.tris+=k*n/3;else if(m===5||m===6)PF2I.tris+=k*(n-2);return iu.call(this,n,m,k)}}PF2I.calls=0;PF2I.tris=0}
"""
rep(" R.render(scene,cam);OORT.afterRender(dt)}"," pf2Reset();R.render(scene,cam);OORT.afterRender(dt)}")
rep("function pf2Away(a,now){","\n"+_PF2I+"function pf2Away(a,now){")
rep("const i=R.info;PERF.el.textContent=Math.round(PERF.n/PERF.acc)+' fps  '+i.render.calls+' draws  '+Math.round(i.render.triangles/1000)+'k tris'","PERF.el.textContent=Math.round(PERF.n/PERF.acc)+' fps  '+PF2I.calls+' draws  '+Math.round(PF2I.tris/1000)+'k tris'")

# --- 5. gv() eval lookups. crafting.js and shops.js read closure names through (0,eval)(name) inside a try, which throws on every
#        call, and did it per candidate site while generating gather nodes (about 0.9 s at load) and 4 to 6 times per shop site per
#        frame in the acts getters (about 1.5 ms a frame). Node generation now memoises lookups for its own duration only, and the
#        shop sites cache the Bazaar centre object and hAt, both constants of the game closure.
rep("const gv=n=>{if(ENV[n]!==undefined)return ENV[n];try{return(0,eval)(n)}catch(e){}try{return eval(n)}catch(e){return undefined}};",
    "let pf2C=null;const gv=n=>{if(ENV[n]!==undefined)return ENV[n];if(pf2C&&n in pf2C)return pf2C[n];let v;try{v=(0,eval)(n)}catch(e){try{v=eval(n)}catch(e2){v=undefined}}if(pf2C)pf2C[n]=v;return v};")
rep("function genNodes(){if(NODES.length)return NODES;let id=0;for(const d of NODEDEF)",
    "function genNodes(){if(NODES.length)return NODES;pf2C=Object.create(null);try{return pf2GenNodes()}finally{pf2C=null}}\nfunction pf2GenNodes(){let id=0;for(const d of NODEDEF)")
rep("const ringXZ=()=>X.ring||safe(()=>{const z=gv('BZC');return{x:z.x,z:z.z}},{x:0,z:-66});",
    "let pf2Z=null,pf2H=null;const ringXZ=()=>X.ring||safe(()=>{const z=pf2Z||(pf2Z=gv('BZC'));return{x:z.x,z:z.z}},{x:0,z:-66});")
rep("get y(){return safe(()=>gv('hAt')(siteXZ(s).x,siteXZ(s).z),0)}","get y(){return safe(()=>{const c=siteXZ(s);return(pf2H||(pf2H=gv('hAt')))(c.x,c.z)},0)}")
