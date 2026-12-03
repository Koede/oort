# adopt group: perfz (named so it sorts after perfguard.py) (2026-12-03 performance fix thread; issues #116 #124 #125 #126 #127 #128).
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
_PF2A="""const PF2={t:0,n:0,ms:0};window.__pf2=PF2;
function pf2Away(a,now){if(a.pfFree)return;if(!a.hiAway){a.hiAway=now;return}if(now-a.hiAway<30000||PF2.t===now)return;PF2.t=now;const t0=performance.now(),C=a.hi;a.hi=null;a.pfFree=1;
 const keep=new Set;if(C)for(const o of agents)if(o!==a&&o.hi&&o.hi.root)o.hi.root.traverse(m=>{if(m.isMesh)for(const mt of[].concat(m.material||[]))for(const k in mt){const v=mt[k];if(v&&v.isTexture)keep.add(v)}});
 if(C&&C.root){C.root.parent&&C.root.parent.remove(C.root);C.root.traverse(m=>{if(m.isMesh){if(m.geometry)m.geometry.dispose();if(m.skeleton&&m.skeleton.dispose)m.skeleton.dispose();for(const mt of[].concat(m.material||[]))for(const k in mt){const v=mt[k];if(v&&v.isTexture&&!keep.has(v))v.dispose()}}})}
 a.g.traverse(m=>{if(m.isMesh&&m.geometry){m.geometry.dispose();if(m.skeleton&&m.skeleton.dispose)m.skeleton.dispose()}});
 PF2.n++;PF2.ms+=performance.now()-t0}
"""
rep("function lodTick(){if(!started)return;",_PF2A+"function lodTick(){if(!started)return;")
rep("if(tier===0){if(a.lz){a.lz=0;scene.add(g);g.visible=true;pose(a,.016)}else if(!g.visible)g.visible=true;continue}\n  if(!a.lz){a.lz=1;scene.remove(g)}",
    "if(tier===0){a.hiAway=0;a.pfFree=0;if(a.lz){a.lz=0;scene.add(g);g.visible=true;pose(a,.016)}else if(!g.visible)g.visible=true;continue}\n  if(!hero)pf2Away(a,now);if(!a.lz){a.lz=1;scene.remove(g)}")

# --- 4. renderer.info after the post pass (#128). The soft-look post stack renders the scene into a target and then draws fullscreen
#        quads, and three resets info on every render() call, so anything that reads R.info.render after a frame sees "1 call,
#        2 triangles" (the perf panel did). PF2I counts every draw of the whole frame (scene pass plus post passes) by wrapping
#        R.info.update, and is read by the perf panel and window.__pfi. R.info.render itself is left alone on purpose:
#        lodbudget.js and perfguard.js read it and have therefore never fired; real counts are 200 to 800 calls in ordinary views
#        (the static scene alone is over their 340 call line), so switching them on would shrink people's detail everywhere.
#        That is a decision for Forest, see ADOPT note.
_PF2I="""const PF2I={calls:0,tris:0,wrapped:0,pn:0,pv:0};window.__pfi=PF2I;
function pf2Reset(){if(!PF2I.wrapped){PF2I.wrapped=1;const iu=R.info.update;R.info.update=function(n,m,k){PF2I.calls++;k=k||1;if(m===4)PF2I.tris+=k*n/3;else if(m===5||m===6)PF2I.tris+=k*(n-2);return iu.call(this,n,m,k)}}PF2I.calls=0;PF2I.tris=0}
function pf2People(){if(PF2I.pn-->0)return PF2I.pv;PF2I.pn=8;let n=0;for(const a of agents){if(a.lz||!a.g.parent)continue;a.g.traverse(o=>{if(o.isMesh&&o.visible)n++})}return PF2I.pv=n}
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

# --- 6. static group merger (second part of the draw-call work). Many buildings and yards are Groups of 20 to 240 small Lambert
#        meshes sharing a handful of materials: one draw call each (crown view 800 calls, 233 of them one group). A group whose
#        meshes keep identical world matrices, visibility, material look and geometry for 4 s is baked into one world-space mesh per
#        material (originals hidden, kept). Any later change in the group (matrix, visible flag, colour, opacity, geometry, new
#        or removed mesh) restores the originals at once and the group is never merged again. Skipped: people, the house interior,
#        instanced, skinned, transparent, shader and multi-material meshes. Look is unchanged: same material, same world positions.
_PF3="""const PF3={on:1,g:new Map(),ag:new Set,agT:0,i:0,merged:0,saved:0,unm:0,ms:0};window.__pf3=PF3;
function pf3Ok(m){const g=m.geometry,a=g&&g.attributes,mt=m.material;return m.isMesh&&!m.isInstancedMesh&&!m.isSkinnedMesh&&a&&a.position&&a.normal&&mt&&!Array.isArray(mt)&&!mt.isShaderMaterial&&!mt.transparent&&!m.morphTargetInfluences&&g.drawRange.count===Infinity&&g.drawRange.start===0}
function pf3List(G){const L=[];G.traverse(o=>{if(pf3Ok(o))L.push(o)});return L}
function pf3Sig(G,L){const s=[L.length];for(const o of L){let va=1;for(let x=o.parent;x&&x!==scene;x=x.parent)if(!x.visible){va=0;break}const mt=o.material,g=o.geometry,e=o.matrixWorld.elements;
 s.push(va,o.visible?1:0,o.frustumCulled?1:0,g.id,g.index?g.index.count:-1,g.attributes.position.count,mt.id,mt.color?mt.color.getHex():0,mt.opacity,mt.emissive?mt.emissive.getHex():0,mt.emissiveIntensity||0,mt.visible?1:0,mt.map?mt.map.id:0);for(let k=0;k<16;k++)s.push(e[k])}return s}
function pf3Same(a,b){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true}
function pf3Merge(G,r){const L=r.L,by=new Map;for(const o of L){let va=1;for(let x=o.parent;x&&x!==scene;x=x.parent)if(!x.visible){va=0;break}if(!va||!o.visible)continue;const a=o.geometry.attributes,k=o.material.id+'|'+(a.uv?1:0)+(a.color?a.color.itemSize:0);let q=by.get(k);if(!q)by.set(k,q=[]);q.push(o)}
 const out=[],hid=[];const v=new THREE.Vector3,n3=new THREE.Matrix3;
 for(const q of by.values()){if(q.length<2)continue;let nv=0,ni=0;const uv=!!q[0].geometry.attributes.uv,cl=q[0].geometry.attributes.color?q[0].geometry.attributes.color.itemSize:0;for(const o of q){const g=o.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=uv?new Float32Array(nv*2):null,C=cl?new Float32Array(nv*cl):null,I=new Uint32Array(ni);let vo=0,io=0;
  for(const o of q){const g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,ca=g.attributes.color,M=o.matrixWorld;n3.getNormalMatrix(M);
   for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(M);P[(vo+i)*3]=v.x;P[(vo+i)*3+1]=v.y;P[(vo+i)*3+2]=v.z;v.fromBufferAttribute(na,i).applyMatrix3(n3).normalize();N[(vo+i)*3]=v.x;N[(vo+i)*3+1]=v.y;N[(vo+i)*3+2]=v.z;
    if(U){U[(vo+i)*2]=ua.getX(i);U[(vo+i)*2+1]=ua.getY(i)}if(C)for(let c=0;c<cl;c++)C[(vo+i)*cl+c]=ca.getComponent?ca.getComponent(i,c):ca.array[i*cl+c]}
   if(g.index){for(let i=0;i<g.index.count;i++)I[io++]=g.index.getX(i)+vo}else for(let i=0;i<pa.count;i++)I[io++]=vo+i;vo+=pa.count}
  const bg=new THREE.BufferGeometry;bg.setAttribute('position',new THREE.BufferAttribute(P,3));bg.setAttribute('normal',new THREE.BufferAttribute(N,3));if(U)bg.setAttribute('uv',new THREE.BufferAttribute(U,2));if(C)bg.setAttribute('color',new THREE.BufferAttribute(C,cl));bg.setIndex(new THREE.BufferAttribute(I,1));bg.computeBoundingSphere();
  const m=new THREE.Mesh(bg,q[0].material);m.matrixAutoUpdate=false;m.name='pf3-merged';scene.add(m);out.push(m);for(const o of q){o.visible=false;hid.push(o)}}
 if(!out.length)return false;r.out=out;r.hid=hid;r.state='merged';r.sig=pf3Sig(G,L);PF3.merged++;PF3.saved+=hid.length-out.length;return true}
function pf3Unmerge(G,r){for(const o of r.hid)o.visible=true;for(const m of r.out){scene.remove(m);m.geometry.dispose()}PF3.saved-=r.hid.length-r.out.length;PF3.merged--;PF3.unm++;r.out=r.hid=null;r.state='dynamic'}
function pf3Tick(){if(!PF3.on||!started)return;const now=performance.now();
 if(now-PF3.agT>2000){PF3.agT=now;PF3.ag=new Set;for(const a of agents)PF3.ag.add(a.g)}
 const kids=scene.children;let done=0;const t0=performance.now();
 for(let n=0;n<8&&kids.length;n++){PF3.i=(PF3.i+1)%kids.length;const G=kids[PF3.i];if(!G||G.type!=='Group'||PF3.ag.has(G)||G.name==='OortHouse'||G.name==='pf3-merged')continue;
  let r=PF3.g.get(G);if(r&&r.state==='dynamic')continue;if(r&&now-r.t<500)continue;
  const L=pf3List(G);if(L.length<6){if(r)PF3.g.delete(G);continue}
  if(!r){PF3.g.set(G,{state:'watch',L,sig:pf3Sig(G,L),t:now,t0:now,ch:0});continue}
  const sg=pf3Sig(G,L);r.t=now;
  if(r.state==='merged'){if(!pf3Same(sg,r.sig)){pf3Unmerge(G,r)}continue}
  if(!pf3Same(sg,r.sig)){r.sig=sg;r.t0=now;r.L=L;if(++r.ch>4)r.state='dynamic';continue}
  if(now-r.t0>4000&&!done){r.L=L;if(pf3Merge(G,r))done=1;else r.state='dynamic'}}
 PF3.ms+=performance.now()-t0}
"""
rep("function pf2Away(a,now){","\n"+_PF3+"function pf2Away(a,now){")
rep(" pf2Reset();R.render(scene,cam);OORT.afterRender(dt)}"," pf3Tick();pf2Reset();R.render(scene,cam);OORT.afterRender(dt)}")

# --- 7. lodbudget.js and perfguard.js on the real counter. They compare against a 340 call line meant for crowds, but the static
#        scene alone is 100 to 550 calls, so they now read the calls the PEOPLE cost (visible meshes of figures that are in the scene,
#        sampled every 8 frames; line 260, about 25 full figures) and the real whole-frame triangles. In ordinary views nothing
#        changes (R1 stays 32); a crowd of 40+ near figures shrinks R1 and perfguard's pressure as the modules intended.
rep("const LB={calls:340,","const LB={pcalls:260,calls:340,")
rep("const i=R.info.render,p=Math.max(i.calls/LB.calls,i.triangles/LB.tris);","const p=Math.max(pf2People()/LB.pcalls,PF2I.tris/LB.tris);")
rep("PG.calls=R.info.render.calls;PG.tris=R.info.render.triangles","PG.calls=pf2People();PG.tris=PF2I.tris")
rep("lbc=typeof LB!=='undefined'?LB.calls:400","lbc=typeof LB!=='undefined'?LB.pcalls:260")
