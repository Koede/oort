// ---------- wire-setb.js: memorial stones for the dead (setbacks.js) ----------
const SBM={g:new THREE.Group,made:{}};SBM.g.name='memorials';scene.add(SBM.g);
function sbStones(){let L=[];try{L=SETB.memorials()||[]}catch(e){return}
 for(const m of L){const k=m.key||m.name;if(SBM.made[k]||!m.pos)continue;SBM.made[k]=1;const x=m.pos.x,z=m.pos.z,y=(typeof hAt==='function'?hAt(x,z):0);
  const mat=new THREE.MeshLambertMaterial({color:0x9a968c}),s=new THREE.Mesh(new THREE.BoxGeometry(.5,.9,.16),mat);s.position.set(x,y+.45,z);s.rotation.y=(((hsh(String(WORLD_SEED)+k)%1000)/1000)-.5)*.5;
  const c=new THREE.Mesh(new THREE.BoxGeometry(.62,.12,.24),mat);c.position.set(x,y+.96,z);c.rotation.y=s.rotation.y;SBM.g.add(s,c);}}
OORT.sub('setb.death',()=>setTimeout(sbStones,50));OORT.sub('save.resumed',()=>setTimeout(sbStones,2500));OORT.sub('world.seeded',()=>setTimeout(sbStones,2500));
window.__SBM=SBM;
// Estate rule (soak test, 27 Nov): anyone who leaves or dies hands their purse to the Crown Chest, so coin is conserved.
try{const rm=SETB.ENV.remove;SETB.ENV.remove=function(a,why){try{if(a&&a.coin>0&&typeof EC!=='undefined'&&EC&&EC.chest)pay(a,EC.chest,a.coin,'estate')}catch(e){}
 if(rm)return rm.apply(this,arguments);a.dead=1;try{if(a.g)a.g.visible=false}catch(e){}const i=agents.indexOf(a);if(i>=0)agents.splice(i,1);try{if(a.lot&&a.lot.builders){const j=a.lot.builders.indexOf(a);if(j>=0)a.lot.builders.splice(j,1)}}catch(e){}}}catch(e){console.warn('[setb estate]',e)}
