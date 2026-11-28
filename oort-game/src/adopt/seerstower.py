# adopt group: seerstower. Thread "Upgrade the Seers' Tower model", 27 Nov 2026.
# Private build only (needs pack/ beside the page). A finished Seers' Lodge (lot kind 'tower') is shown as the
# private mega tower model (mega/tower/mega.tower.266.glb, 5.3 m across, 20.9 m tall) with a door and a brass
# armillary on top; the procedural shell is hidden. No pack, or a failed load: the procedural tower stays.
# Only adds top-level names prefixed SEERS_ / seers*; no rep on existing lines beyond one anchor after pkInit().
_ST_JS = r"""
var SEERS_TOWER={file:'mega/tower/mega.tower.266.glb',id:'mega.tower.266'};
function seersClearGlass(L){const M=new THREE.Matrix4(),v=new THREE.Vector3(),z=new THREE.Matrix4().makeScale(0,0,0);for(const I of[G,BN]){if(!I)continue;let ch=0;for(let i=0;i<I.count;i++){I.getMatrixAt(i,M);v.setFromMatrixPosition(M);if(Math.hypot(v.x-L.x,v.z-L.z)<3.4&&v.y>L.y-1){I.setMatrixAt(i,z);ch=1}}if(ch)I.instanceMatrix.needsUpdate=true}}
function seersKitPlace(L,GL){
  const old=scene.children.filter(o=>o.userData&&o.userData.seersTower&&Math.hypot(o.position.x-L.x,o.position.z-L.z)<.5);for(const o of old)scene.remove(o);
  const grp=new THREE.Group();grp.userData.seersTower=1;
  const g=GL.scene();pkFace(g,SEERS_TOWER.id);g.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(g),c=b.getCenter(new THREE.Vector3());
  g.position.set(-c.x,-b.min.y,-c.z);grp.add(g);
  const top=b.max.y-b.min.y,r=2.8,cy=top+1.1;
  const brass=new THREE.MeshStandardMaterial({color:0xb08a3e,metalness:.6,roughness:.4});
  const sph=new THREE.Mesh(new THREE.SphereGeometry(.32,12,10),new THREE.MeshStandardMaterial({color:0x8fb8e8,emissive:0x3a6a9a,emissiveIntensity:.6}));
  sph.position.set(0,cy,0);grp.add(sph);
  const r1=new THREE.Mesh(new THREE.TorusGeometry(.8,.05,6,28),brass);r1.position.set(0,cy,0);grp.add(r1);
  const r2=new THREE.Mesh(new THREE.TorusGeometry(.8,.05,6,28),brass);r2.position.set(0,cy,0);r2.rotation.set(0,Math.PI/2,0);grp.add(r2);
  const spire=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,cy-top,6),brass);spire.position.set(0,top+(cy-top)/2,0);grp.add(spire);
  const door=new THREE.Mesh(new THREE.BoxGeometry(1.3,2.4,.12),new THREE.MeshStandardMaterial({color:0x5a3d24,roughness:.9}));
  door.position.set(0,1.2,r-.14);grp.add(door);
  grp.position.set(L.x,L.y,L.z);grp.rotation.y=L.rot;scene.add(grp);return grp;
}
var SEERS_ST={busy:0};
function seersTick(){
  if(typeof PK==='undefined'||!PK.ok||typeof pkGLB!=='function'||typeof lots==='undefined')return;
  for(const L of lots){
    if(L.kind!=='tower'||!L.done||!/Seers/.test(L.name||''))continue;
    if(L.seerKit==='ok'){if(L.mesh&&L.mesh.visible)L.mesh.visible=false;continue}
    if(L.seerKit)continue;
    L.seerKit='loading';
    pkGLB(SEERS_TOWER.file).then(GL=>{if(!GL)throw new Error('no glb');seersKitPlace(L,GL);seersClearGlass(L);if(L.mesh)L.mesh.visible=false;L.seerKit='ok'}).catch(e=>{L.seerKit='fail';console.warn('seers tower kit',e)});
  }
}
function seersBoot(){if(typeof OORT!=='undefined'&&OORT.on)OORT.on('frame','seerstower',seersTick)}
"""
rep("async function pkInit(){", "// ---------- adopt group: seerstower ----------\n" + _ST_JS + "async function pkInit(){seersBoot();")
