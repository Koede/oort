# Adopt group "smithy" (Upgrade the Smithy model). Private build only.
# 1. pack props on the forge yard (pkForge in pack.js, renamed pkForgeBase and wrapped here)
# 2. procedural anvil and bellows on the awning forge (fallback until the smithy is roofed)
# 3. the roofed smithy building (sxSmithyGroup replaces the box group; the box group is kept as sxSmithyGroupBox)
# 4. QA-only: window.__QA_SMITHY (set by qa/smithy-orbit.js) forces arrival and the roofed stage in a headless town.
rep('async function pkForge(){', 'async function pkForgeBase(){')
rep('function sxSmithyGroup(){const g=new THREE.Group();', 'function sxSmithyGroupBox(){const g=new THREE.Group();')
rep('function sxVis(){', 'function sxVisBase(){')
rep('function sxShedGroup(){', r'''// ---- smithy dressing: procedural anvil and bellows (no pack piece is a standalone anvil or bellows) ----
function smyMat(c){return new THREE.MeshLambertMaterial({color:c})}
function smyAnvilMesh(){const g=new THREE.Group(),M=smyMat(0x3b3e46);
 const stump=new THREE.Mesh(new THREE.BoxGeometry(.55,.7,.45),smyMat(0x4a4d55));stump.position.y=.35;
 const face=new THREE.Mesh(new THREE.BoxGeometry(1,.22,.4),M);face.position.set(0,.91,0);
 const horn=new THREE.Mesh(new THREE.ConeGeometry(.17,.5,8),M);horn.rotation.z=-PI/2;horn.position.set(.75,.99,0);
 const heel=new THREE.Mesh(new THREE.BoxGeometry(.3,.2,.4),M);heel.position.set(-.62,.87,0);
 g.add(stump,face,horn,heel);return g}
function smyAnvil(x,z){const y=hAt(x,z),g=smyAnvilMesh();g.position.set(x,y,z);g.rotation.y=-.5;scene.add(g);window.__smyAwningAnvil=g;return g}
function smyBellows(x,z){const y=hAt(x,z),g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(.95,.44,.42),smyMat(0x7a5632));body.position.y=.62;body.rotation.z=.16;
 const nozzle=new THREE.Mesh(new THREE.CylinderGeometry(.05,.09,.3,8),smyMat(0x4a4d55));nozzle.rotation.z=PI/2;nozzle.position.set(.62,.5,0);
 const pole=new THREE.Mesh(new THREE.BoxGeometry(.08,1.3,.08),smyMat(0x5a3b26));pole.position.set(-.55,.65,0);pole.rotation.z=.4;
 g.add(body,nozzle,pole);g.position.set(x,y,z);g.rotation.y=.2;scene.add(g);return g}
function smyDress(){if(!SM||!SM.arrived)return;window.__smy=SM;const x=SM.x,z=SM.z;if(!window.__smyAwningAnvil)smyAnvil(x-.4,z+1.1);if(!window.__smyBellows)window.__smyBellows=smyBellows(x-2.4,z-.4)}
// ---- roofed smithy: stone hearth with chimney, timber frame, open front with the anvil bay, tool rack ----
// Local frame: forge centre at 0,0; back wall at z=-3.2, open front at z=+3.2. Parts reveal by build stage (userData.s), as before.
function sxSmithyGroup(){const g=new THREE.Group();
 sxBox(g,[[7.2,3,.3,0,1.5,-3.2,0xcfc3a8,.2],[.3,3,6.4,-3.6,1.5,0,0xcfc3a8,.3],[.3,3,2.4,3.6,1.5,-2,0xcfc3a8,.4],
  [.25,3.1,.25,-3.6,1.55,3.2,0x5a3b26,.35],[.25,3.1,.25,3.6,1.55,3.2,0x5a3b26,.35],[7.4,.25,.25,0,3.0,3.2,0x5a3b26,.5],
  [7.6,.3,6.8,0,3.25,0,0x8c3a2e,.6],[7.6,.25,.4,0,3.55,0,0x6b3f2e,.62],
  [2.2,1.3,1.5,-2.2,.65,-2.1,0x77706a,.65],[1.1,.25,.8,-2.2,1.4,-2.1,0x2a1a10,.66],[.7,3.4,.7,-2.2,3.6,-2.1,0x8a5a44,.7],
  [.2,1.6,2.6,3.2,1.2,-1.2,0x5a3b26,.8],[1.4,.8,.9,3,.4,-2.2,0x5a3b26,.95]]);
 for(let k=0;k<5;k++){const t=new THREE.Mesh(new THREE.BoxGeometry(.06,.8,.06),smyMat(0x8a8f96));t.position.set(3.12,1.25,-1.9+k*.45);t.userData.s=.85;g.add(t)}
 const sign=new THREE.Group();sxBox(sign,[[.1,1.4,.1,0,0,0,0x3a2a1c,0],[1.1,.08,.08,.5,.65,0,0x3a2a1c,0],[.7,.5,.06,1,.3,0,0x9c7a52,0]]);sign.position.set(3.3,2.2,3.1);g.add(sign);
 const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.14,12),smyMat(0x8d8f94));wheel.rotation.z=1.57;wheel.position.set(2.6,1.25,1.6);wheel.userData.s=.75;g.add(wheel);g.wheel=wheel;
 const a=smyAnvilMesh();a.position.set(-.4,0,1.1);a.rotation.y=-.5;a.userData.s=.75;g.add(a);
 return g}
// the awning anvil gives way to the roofed smithy's anvil once the roof is on; the awning forge stays the fallback
function sxVis(){sxVisBase();const roofed=!!(SX&&SX.sm&&SX.sm.state===3);if(window.__smyAwningAnvil)window.__smyAwningAnvil.visible=!roofed;
 // the awning's posts, roof and bench boxes (instanced H) sit inside the roofed walls: clear them once the roof is on (floor slab kept)
 if(roofed&&!window.__smyCleared&&typeof SM!=='undefined'&&SM.built&&typeof pkHideBoxes==='function'&&typeof H!=='undefined'){const y=hAt(SM.x,SM.z);window.__smyCleared=pkHideBoxes(SM.x-3.7,SM.x+3.7,y+.2,y+3.5,SM.z-3.6,SM.z+3.6)}}
function sxShedGroup(){''')
# the forge yard wrapper (pack props + procedural anvil/bellows) and the QA-only arrival and roofed stage
rep('function pkChest(dt){', r'''// QA only: window.__QA_SMITHY is set by qa/smithy-orbit.js through addInitScript, never by the game.
// It makes the smithy arrive and roof in a headless town that has not grown to the gates. Normal play never sets the flag.
async function pkForge(){if(window.__QA_SMITHY&&typeof SM!=='undefined'){if(!SM.arrived&&typeof smArrive==='function'){try{smArrive()}catch(e){console.warn('[smithy] qa arrive failed',e)}}
 if(SM.arrived&&typeof SX!=='undefined'&&SX&&SX.sm&&SX.sm.state!==3){SX.sm.state=3;SX.sm.prog=1}}
 await pkForgeBase();try{smyDress()}catch(e){console.warn('[smithy] dressing failed',e)}}
function pkChest(dt){''')
