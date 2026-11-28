# Adopt group "smithy" (Upgrade the Smithy model). Private build only: pack props on the forge yard, plus a modeled anvil and bellows.
# Anchors: pkForge (pack.js) is renamed to pkForgeBase and wrapped; the new helpers sit just before pkChest.
rep('async function pkForge(){', 'async function pkForgeBase(){')
rep('function pkChest(dt){', r'''// ---- smithy dressing (procedural anvil and bellows: no pack piece is a standalone anvil or bellows) ----
function smyMat(c){return new THREE.MeshLambertMaterial({color:c})}
function smyAnvil(x,z){const y=hAt(x,z),g=new THREE.Group();
 const stump=new THREE.Mesh(new THREE.BoxGeometry(.5,.62,.42),smyMat(0x4a4d55));stump.position.y=.31;
 const face=new THREE.Mesh(new THREE.BoxGeometry(.92,.22,.36),smyMat(0x3b3e46));face.position.set(-.04,.73,0);
 const horn=new THREE.Mesh(new THREE.ConeGeometry(.15,.46,8),smyMat(0x3b3e46));horn.rotation.z=-PI/2;horn.position.set(.56,.78,0);
 const heel=new THREE.Mesh(new THREE.BoxGeometry(.3,.16,.36),smyMat(0x3b3e46));heel.position.set(-.5,.7,0);
 g.add(stump,face,horn,heel);g.position.set(x,y,z);g.rotation.y=-.5;scene.add(g);return g}
function smyBellows(x,z){const y=hAt(x,z),g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(.95,.44,.42),smyMat(0x7a5632));body.position.y=.62;body.rotation.z=.16;
 const nozzle=new THREE.Mesh(new THREE.CylinderGeometry(.05,.09,.3,8),smyMat(0x4a4d55));nozzle.rotation.z=PI/2;nozzle.position.set(.62,.5,0);
 const pole=new THREE.Mesh(new THREE.BoxGeometry(.08,1.3,.08),smyMat(0x5a3b26));pole.position.set(-.55,.65,0);pole.rotation.z=.4;
 g.add(body,nozzle,pole);g.position.set(x,y,z);g.rotation.y=.2;scene.add(g);return g}
function smyDress(){if(!SM||!SM.arrived)return;window.__smy=SM;const x=SM.x,z=SM.z;smyAnvil(x-.4,z+1.1);smyBellows(x-3.6,z-.6)}
// QA only: window.__QA_SMITHY is set by qa/smithy-orbit.js through addInitScript, never by the game. It makes the smithy arrive
// in a headless town that has not grown to the arrival gate (20 people, lots seeded). Normal play never sets the flag.
async function pkForge(){if(window.__QA_SMITHY&&typeof SM!=='undefined'&&!SM.arrived&&typeof smArrive==='function'){try{smArrive()}catch(e){console.warn('[smithy] qa arrive failed',e)}}
 await pkForgeBase();try{smyDress()}catch(e){console.warn('[smithy] dressing failed',e)}}
function pkChest(dt){''')
