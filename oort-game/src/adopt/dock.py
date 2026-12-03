# adopt group: dock (modules/shantytown.js boardwalks joined to the Quay pad). See modules/dock.ADOPT.md.
# Wires: a short boardwalk bay across the 2.6 m water gap between the Quay pad and the east boardwalk, so the
# Tidewrack lane (z 13) runs unbroken from the west stub, over the pad, to the east stub. Built on SHANTY.init
# (wraps it, so the bay goes up with the boardwalks). Everything lives in one IIFE; top-level names: none.
# Test: node oort-game/modules/dock.test.js (geometry), then OORT_ADOPT=./adopt python3 build.py and qa/check.js.

rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});", """
// ---------- adopt group: dock (Tidewrack boardwalks joined to the Quay pad) ----------
(function(){
const DK={cfg:{x0:9.6,x1:12.8,z:13,w:1.6,deckY:-10.4,pilesX:[9.9,12.5]},done:0};
const dkBuild=()=>{
  if(typeof twG==='undefined'||!twG||DK.done)return;
  const c=DK.cfg,mx=(c.x0+c.x1)/2;
  twBox(twG,mx,c.deckY-.1,c.z,c.x1-c.x0,.12,c.w,0x6a5640);                 // the bay deck, same plank tone as the boardwalks
  for(let x=c.x0+.2;x<c.x1;x+=.9)twBox(twG,x,c.deckY-.02,c.z,.08,.02,c.w+.02,0x4a3a28);   // plank seams
  for(const x of c.pilesX)for(const dz of[-.55,.55])twBox(twG,x,c.deckY-1.5,c.z+dz,.14,2.8,.14,0x3b2f26);   // stilts down to the sea
  twBox(twG,mx,c.deckY+.55,c.z-c.w/2+.03,c.x1-c.x0,.06,.06,0x3b2f26);     // rail, water side
  twBox(twG,mx,c.deckY+.55,c.z+c.w/2-.03,c.x1-c.x0,.06,.06,0x3b2f26);     // rail, lane side
  const l=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({color:0xffc86a}));
  l.position.set(mx,c.deckY+1.1,c.z+c.w/2-.1);twG.add(l);
  twFlush(twG);DK.done=1;
};
if(typeof SHANTY!=='undefined'&&SHANTY.init&&!SHANTY.init.__dock){
  const dkInit=SHANTY.init;
  SHANTY.init=function(){const r=dkInit.apply(this,arguments);try{dkBuild()}catch(e){if(typeof log==='function')log('dock bay: '+e)}return r};
  SHANTY.init.__dock=1;
}
})();
OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});""")
