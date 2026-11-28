// ---------- wire-hunting.js: bow (F), snare (G), pick up or collect (H); animals drawn as instances ----------
HNT.seed=WORLD_SEED|0;
const hnCtx=()=>({hour:dayF*24,month:OORT.seasons&&OORT.seasons.u?OORT.seasons.u.month:5,wx:(OORT.weather&&(OORT.weather.key||OORT.weather.wx))||'clear',wind:typeof GN!=='undefined'&&GN.wind!=null?GN.wind:.2,windDir:0,day,pop:agents.length});
const HNV={cols:{hare:0xb59a73,quail:0x8a7a5a,goat:0xd8d0c0,deer:0x9a6a3a},sz:{hare:[.25,.22,.4],quail:[.18,.16,.24],goat:[.5,.7,.9],deer:[.55,1.0,1.4]},meshes:{},d:new THREE.Object3D};
for(const sp in HNV.cols){const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:HNV.cols[sp]}),HNT.SP[sp].vis);m.frustumCulled=false;m.count=0;scene.add(m);HNV.meshes[sp]=m}
OORT.sub('world.seeded',()=>HNT.init({player:()=>({x:PL.x,z:PL.z,speed:0,crouch:0}),ground:(x,z)=>hAt(x,z),canCure:()=>true,fine:n=>{try{if(EC&&EC.chest){const t=Math.min(EC.chest.v,n*DR);sink(EC.chest,t)}}catch(e){}}}));
OORT.on('dawn','hunting',()=>{HNT.setContext(hnCtx());HNT.dawn()},{order:42});
OORT.on('frame','hunting',dt=>{if(!HNT.inited||!started)return;HNT.setContext(hnCtx());HNT.frame(dt,dayF*24);
 const cnt={};for(const a of HNT.view()){const m=HNV.meshes[a.sp],i=cnt[a.sp]=(cnt[a.sp]||0),s=HNV.sz[a.sp];if(i>=m.instanceMatrix.count)continue;const o=HNV.d;o.position.set(a.x,hAt(a.x,a.z)+s[1]/2,a.z);o.rotation.set(0,-(a.ry||a.yaw||0),0);o.scale.set(s[0],s[1],s[2]);o.updateMatrix();m.setMatrixAt(i,o.matrix);cnt[a.sp]=i+1}
 for(const sp in HNV.meshes){const m=HNV.meshes[sp];m.count=cnt[sp]||0;m.instanceMatrix.needsUpdate=true}});
OORT.save.register('hunt',{version:1,order:49,save:()=>HNT.save(),load:d=>HNT.load(d)});
addEventListener('keydown',e=>{if(!started||e.repeat||(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName)))return;
 if(e.code==='KeyF'){const r=HNT.shoot(PL.x,PL.z,Math.atan2(-Math.cos(yaw),-Math.sin(yaw)));say('',r&&r.killed?'A clean shot. Pick it up with H.':r&&r.hit?'Hit. It runs.':r&&r.poach?'Out of season. Someone saw that.':'The arrow flies wide.',3)}
 else if(e.code==='KeyG'){const r=HNT.setSnare(PL.x,PL.z);say('',r?'You set a snare here. Check it at dawn (H).':'No more snares to set.',3)}
 else if(e.code==='KeyH'){const c=HNT.pickup(PL.x,PL.z);if(c){say('','You dress the catch.',3);return}for(const s of HNT.snares||[]){const r=HNT.collectSnare(s.id,PL.x,PL.z);if(r){say('','You empty the snare.',3);return}}}});
window.__HNV=HNV;
