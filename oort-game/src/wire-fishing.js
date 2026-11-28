// ---- fishing wiring (modules/fishing.ADOPT.md) ----
FI.seed=(typeof WORLD_SEED!=='undefined'?WORLD_SEED:0)|0;
OORT.on('dawn','fishing',()=>{FI.setContext({flow:STEP[step(omen.f)],monthIdx:(OORT.seasons?OORT.seasons.u.month:4),wx:'clear',wind:(typeof GN!=='undefined'&&GN.wind!=null?GN.wind:.2)});FIq={d:day}},{order:40});
// The engine's dawn event fires just BEFORE day and dayF roll over, so planning there used yesterday's date and sailed every boat at midnight.
// Plan on the first frame after the day has rolled (fishcrew.js stays after this at order 41 via FIq too).
let FIq=null;OORT.on('frame','fishing-plan',()=>{if(FIq&&day!==FIq.d){FIq=null;FI.dawn();if(typeof FCW!=='undefined'&&FCW.staff)try{FCW.staff()}catch(e){}}});
OORT.on('frame','fishing',dt=>FI.frame(dt));
OORT.save.register('fish',{version:1,order:47,save:()=>FI.save(),load:d=>{if(d)FI.load(d)}});
// private build: Forest's fish model replaces the drawn stand-in (QA-PACK-USAGE B2)
const FIPK={st:0,rig:null};
async function fiPack(){FIPK.st=1;
 try{const f=await pkGet('animal.fish');let m=null;if(f)f.traverse(o=>{if(o.isMesh&&!m)m=o});
  if(m){m.updateWorldMatrix(true,false);const g=m.geometry.clone();g.applyMatrix4(m.matrixWorld);FI.setFishGeometry(g)}}catch(e){console.warn('[pack] fish',e)}}
OORT.on('frame','fishing-pack',()=>{if(!FIPK.st&&typeof PK!=='undefined'&&PK.ok&&PK.idx&&FI.inited)fiPack()});
// round, soft sparkles instead of square points (glint and breach spray)
OORT.on('frame','fishing-glint',()=>{if(FIPK.gl||!FI.inited||!FI.mat)return;FIPK.gl=1;const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);const t=new THREE.CanvasTexture(c);
 for(const k of['glint','spray'])if(FI.mat[k]){FI.mat[k].map=t;FI.mat[k].alphaTest=.02;FI.mat[k].needsUpdate=true}});
window.__FI=FI;
