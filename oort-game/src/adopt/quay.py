# adopt group: quay (Fishers' Quay dressing, src/wire-fishing.js). Private build only.
# Adds, once the Quay stands: modeled bollards, a drying rack with a hung net, a net heap and a fish-basket stand-in (procedural),
# plus barrels, crates and a basket from the private pack when it is loaded (pack pieces are optional; the procedural set always shows).
# Everything sits in one IIFE; top-level names: none. Visibility follows FI.quay each frame, so setQuay toggles it with the pad.
# Deck top is FI_PAD_Y (-11). Positions are inside the pad footprint x -7..7, z 12..22 (covestair2 trestle). Pier untouched.
# Test: OORT_ADOPT=./adopt python3 build.py, then qa/quay-orbit.js (orbit burst) and qa/shots.js.

rep("window.__FI=FI;", """window.__FI=FI;
(function(){
const QD={grp:null,pk:0};
const qdMat=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));
const qdProc=()=>{
  const g=new THREE.Group(),Y=FI_PAD_Y;
  const tim=qdMat(0x5a4330),iron=qdMat(0x3a3f44),net=qdMat(0x9a8a62,{side:THREE.DoubleSide,transparent:true,opacity:.8}),tar=qdMat(0x2b2620);
  // bollards on the pad edges (x +-6.4, z 13 / 16.5 / 20.5): a squat post and a cap
  for(const x of[-6.4,6.4])for(const z of[13,16.5,20.5]){
    const b=new THREE.Mesh(new THREE.CylinderGeometry(.16,.2,.55,8),iron);b.position.set(x,Y+.28,z);g.add(b);
    const c=new THREE.Mesh(new THREE.SphereGeometry(.2,8,6),iron);c.position.set(x,Y+.6,z);g.add(c);
  }
  // drying rack: two uprights, two cross poles, a net hung between them
  for(const x of[4.2,6.0]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.06,.07,2.2,6),tim);p.position.set(x,Y+1.1,15.6);g.add(p)}
  for(const y of[1.5,2.1]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.9,5),tim);r.rotation.z=Math.PI/2;r.position.set(5.1,Y+y,15.6);g.add(r)}
  const hang=new THREE.Mesh(new THREE.PlaneGeometry(1.8,.6,6,2),net);hang.position.set(5.1,Y+1.8,15.6);g.add(hang);
  // net heap and a tar barrel stand-in (shown until the pack's barrels load, then both stay: the heap is a rope pile)
  const heap=new THREE.Mesh(new THREE.SphereGeometry(.7,10,6),net);heap.scale.set(1.3,.25,1);heap.position.set(-4.6,Y+.1,20.4);g.add(heap);
  const tb=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.9,10),tar);tb.position.set(-2.2,Y+.45,13.2);g.add(tb);
  scene.add(g);return g};
// pack pieces: barrels, crates and a basket where the private pack has them (node ids as in index.json)
const qdPack=async g=>{
  const set=[['prop.barrel',-5.6,15.2,.3,1.0],['prop.barrel',-5.0,16.0,1.1,1.0],
    ['slavic.EA03_Prop_Container_Crate_01a',5.4,19.4,-.4,.9],['slavic.EA03_Prop_Container_Crate_02a',6.2,19.9,.5,.9],
    ['slavic.EA03_Prop_Container_Basket_01a',-5.9,19.8,0,.6]];
  for(const[id,x,z,ry,h]of set){try{const w=await pkGet(id);if(!w)continue;pkSize(w,h,'max');w.position.set(x,FI_PAD_Y,z);w.rotation.y=ry;g.add(w)}catch(e){console.warn('[quay] pack',id,e)}}
};
OORT.on('frame','quay-dress',()=>{
  if(!QD.grp){if(!FI.inited)return;QD.grp=qdProc()}
  QD.grp.visible=!!FI.quay;
  if(!QD.pk&&FI.quay&&typeof PK!=='undefined'&&PK.ok&&PK.idx){QD.pk=1;qdPack(QD.grp)}
});
window.__QD=QD;
})();""")
