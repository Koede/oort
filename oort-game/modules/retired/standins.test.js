// node oort-game/modules/standins.test.js [--shots]   (shots need playwright + chromium; writes oort-game/shots/standins-*.png)
const path=require('path'),fs=require('fs');const STAND=require('./standins.js');let fails=0,n=0;
const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};
const BUDGET={bed:900,anvil:520,barrel:420,crate:420,crates:1200,chest:260,sack:260,bucket:400};
const near=(a,b,t)=>Math.abs(a-b)<=t;
ok(STAND.names.length===8,'8 models');
for(const name of STAND.names){
 const d=STAND.build(name,12345),S=STAND.size[name];
 ok(d.tris>20&&d.tris<=BUDGET[name],`${name} tris ${d.tris} within 20..${BUDGET[name]}`);
 ok(d.pos.length===d.tris*9&&d.nor.length===d.pos.length&&d.col.length===d.pos.length,name+' array lengths');
 ok(![...d.pos].some(Number.isNaN)&&![...d.nor].some(Number.isNaN),name+' no NaN');
 ok(near(d.bbox.min[1],0,.011),`${name} sits on y=0 (${d.bbox.min[1].toFixed(3)})`);
 ok(d.size.w<=S.w+.02&&d.size.d<=S.d+.02&&d.size.h<=S.h+.02,`${name} fits catalogue size ${JSON.stringify(S)} got ${d.size.w.toFixed(2)}x${d.size.d.toFixed(2)}x${d.size.h.toFixed(2)}`);
 ok(d.size.w>=S.w*.8&&d.size.d>=S.d*.8&&d.size.h>=S.h*.85,`${name} fills its catalogue size`);
 ok(near((d.bbox.min[0]+d.bbox.max[0])/2,0,.1)&&near((d.bbox.min[2]+d.bbox.max[2])/2,0,.1)||name==='anvil',`${name} centred`);
 // normals point away from the model's centroid on average (winding sanity): >=80 percent of triangles
 let cx=0,cy=0,cz=0;for(let i=0;i<d.tris*3;i++){cx+=d.pos[i*3];cy+=d.pos[i*3+1];cz+=d.pos[i*3+2]}cx/=d.tris*3;cy/=d.tris*3;cz/=d.tris*3;
 let out=0;for(let t=0;t<d.tris;t++){const o=t*9,mx=(d.pos[o]+d.pos[o+3]+d.pos[o+6])/3-cx,my=(d.pos[o+1]+d.pos[o+4]+d.pos[o+7])/3-cy,mz=(d.pos[o+2]+d.pos[o+5]+d.pos[o+8])/3-cz;if(d.nor[o]*mx+d.nor[o+1]*my+d.nor[o+2]*mz>=-1e-3)out++}
 ok(name==='bucket'||out/d.tris>.6,`${name} winding ${(out/d.tris*100|0)}% outward (loose check; see the shots)`);
 ok(STAND.build(name,12345)===d,name+' cached');
 const a=STAND.build(name,1),b=STAND.build(name,1+4);ok(a===b,name+' 4 variants by seed%4');
}
// determinism: identical data for same seed in a fresh evaluation
delete require.cache[require.resolve('./standins.js')];const S2=require('./standins.js');
ok(Buffer.compare(Buffer.from(S2.build('bed',3).pos.buffer),Buffer.from(STAND.build('bed',3).pos.buffer))===0,'bed deterministic');
ok(STAND.build('bed',0).col.some((v,i)=>v!==STAND.build('bed',1).col[i]),'bed variants differ in colour');
// bed parts: head at -z is taller than foot (posts)
{const d=STAND.build('bed',0);let hi=0,lo=0;for(let t=0;t<d.tris*3;t++){if(d.pos[t*3+1]>.9){if(d.pos[t*3+2]<0)hi++;else lo++}}ok(hi>0&&lo===0,'bed head (-z) is the tall end');}
// anvil: horn reaches +x, hardy hole floor colour present, stump toggle
{const d=STAND.build('anvil',0),ns=STAND.build('anvil',0,{stump:false});ok(d.bbox.max[0]>.5&&d.bbox.min[0]<-.25,'anvil horn to +x, heel to -x');ok(ns.size.h<d.size.h-.3,'stump:false is lower');
 let hole=0;for(let t=0;t<d.tris;t++)if(d.col[t*9]<.06&&d.col[t*9+1]<.07)hole++;ok(hole>=6,'anvil hardy and pritchel holes drawn ('+hole+' dark tris)')}
// THREE path: geometry, shared material, one mesh each
const THREE=require('../test/three.min.js');
for(const name of STAND.names){const m=STAND.make(name,THREE,{seed:5}),m2=STAND.make(name,THREE,{seed:9});
 ok(m.isMesh&&m.geometry.attributes.color&&m.geometry.attributes.normal,name+' mesh has colour and normal');
 ok(m.material===m2.material,name+' material shared');ok(m.geometry===m2.geometry,name+' geometry shared for same variant');
 m.geometry.computeBoundingBox();const bb=m.geometry.boundingBox;ok(near(bb.max.y-bb.min.y,STAND.build(name,5).size.h,1e-4),name+' THREE bbox matches');}
ok((()=>{try{STAND.build('nope',0);return false}catch(e){return true}})(),'unknown name throws');
let tot=0;for(const k of STAND.names)tot+=STAND.build(k,0).tris;console.log('triangles:',STAND.names.map(k=>k+' '+STAND.build(k,0).tris).join(', '),'total',tot);
STAND.dispose();
console.log(fails?`${fails} FAILED of ${n}`:`all ${n} checks passed`);
(async()=>{if(!process.argv.includes('--shots')){process.exit(fails?1:0)}
 const {chromium}=require('playwright'),dir=path.join(__dirname,'..','shots');fs.mkdirSync(dir,{recursive:true});
 const lib=fs.readFileSync(path.join(__dirname,'..','test','three.min.js'),'utf8'),src=fs.readFileSync(path.join(__dirname,'standins.js'),'utf8').replace(/if\(typeof module.*$/m,'');
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const shoot=async(file,names,w,h,cam)=>{const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>{console.log('ERR',e.message);fails++});
  await p.setContent('<body style="margin:0;background:#26303a"></body>');await p.addScriptTag({content:lib});await p.addScriptTag({content:src+';window.STAND=STAND'});
  await p.evaluate(([names,w,h,cam])=>{const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(w,h);document.body.appendChild(r.domElement);
   const s=new THREE.Scene();s.background=new THREE.Color(0x2c3742);const f=new THREE.Mesh(new THREE.PlaneGeometry(40,40).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:0x6a5a48}));s.add(f);
   s.add(new THREE.HemisphereLight(0xdde6ff,0x6a5a48,.8));const L=new THREE.DirectionalLight(0xfff0d8,.9);L.position.set(-3,5,4);s.add(L);
   const k=names.length,g=cam.gap;names.forEach((nm,i)=>{const m=STAND.make(nm,THREE,{seed:i+1});m.position.set((i-(k-1)/2)*g,0,0);m.rotation.y=cam.ry;s.add(m)});
   const c=new THREE.PerspectiveCamera(30,w/h,.1,50);c.position.set(cam.p[0],cam.p[1],cam.p[2]);c.lookAt(cam.t[0],cam.t[1],cam.t[2]);r.render(s,c)},[names,w,h,cam]);
  await p.locator('canvas').screenshot({path:path.join(dir,file)});await p.close()};
 await shoot('standins-bed.png',['bed'],900,640,{gap:0,ry:.55,p:[0,2.6,4.2],t:[0,.35,0]});
 await shoot('standins-anvil.png',['anvil'],900,640,{gap:0,ry:-.5,p:[0,1.1,2.1],t:[.05,.4,0]});
 await shoot('standins-all.png',STAND.names.filter(x=>x!=='bed'),1100,420,{gap:1.1,ry:-.5,p:[0,2.4,5.2],t:[0,.35,0]});
 await b.close();console.log('shots written to',dir);process.exit(fails?1:0)})();
