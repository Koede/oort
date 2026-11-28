const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:650}});
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed=20261126');await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());
await p.evaluate(()=>{for(let i=0;i<1920*40;i++)__oort.sim(.25)});
for(const [n,x,z,y,yaw,pit] of [['spawn',11.5,-3.6,0,.42,-.04],['crown',5,-180,null,3.14,-.2],['street',40,-30,0,2.2,-.08]]){
 await p.evaluate(([x,z,y,yaw,pit])=>{const o=__oort;o.PL.x=x;o.PL.z=z;if(y!=null)o.PL.y=y;else o.PL.y=60;o.PL.vy=0;o.setYaw(yaw,pit)},[x,z,y,yaw,pit]);await p.waitForTimeout(3000);await p.screenshot({path:'dc_'+n+'.png'});
 console.log(n,await p.evaluate(()=>{const o=__oort,S=o.scene,cam=o.cam,F=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const g={};let tot=0;
  for(const top of S.children){let k=0;top.traverseVisible(m=>{if((m.isMesh||m.isPoints||m.isLine||m.isSprite)){if(m.frustumCulled&&m.geometry){if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();const s=m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld);if(!F.intersectsSphere(s))return}k+=Array.isArray(m.material)?m.material.length:1}});
   const key=(top.userData&&top.userData.kind)||top.name||top.type+(top.isInstancedMesh?'(inst)':'')+(top.children.length?'['+top.children.length+']':'');if(k){g[key]=(g[key]||0)+k;tot+=k}}
  return 'calls '+o.R.info.render.calls+' est '+tot+' | '+Object.entries(g).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>k+':'+v).join(', ')}))}
await b.close()})()
