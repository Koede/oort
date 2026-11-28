// measure.mjs: measures every furniture piece the way the game's pack loader frames it (top node keeps its rotation and
// scale, drops its translation and its parents) and writes catalogue sizes plus "surfaces": heights where a piece has a
// broad upward face (tabletops, shelf boards, stove ledges, bench seats) with the rectangle of that face, in the piece's
// own units, re-centred on x/z with its base at y=0 (as pkPart/pkGet place it).
// Run: node measure.mjs out.json  file1.glb[:prefix|*root] file2.glb ...   (needs three@0.128 and @gltf-transform/core@3)
import {NodeIO} from '@gltf-transform/core';import * as THREE from 'three';
const [,,OUT,...SRC]=process.argv;const io=new NodeIO();const res={};
for(const spec of SRC){const[file,mode]=spec.split(':');const doc=await io.read(file);const sc=doc.getRoot().listScenes()[0];
 let tops=sc.listChildren();if(mode==='root')tops=tops[0].listChildren();
 let whole=null;if(mode&&mode.startsWith('whole=')){whole=mode.slice(6);const g=doc.createNode(whole);for(const t of tops.slice()){sc.removeChild(t);g.addChild(t)}tops=[g]} // a whole-asset id (pkGet gives the full scene)
 for(const top of tops){const name=top.getName();if(/_LOD[1-9]/.test(name))continue;
  const tl=top.getMatrix?new THREE.Matrix4().fromArray(top.getMatrix()):new THREE.Matrix4();
  const q=top.getRotation(),s=top.getScale(),RS=new THREE.Matrix4().compose(new THREE.Vector3(),new THREE.Quaternion(...q),new THREE.Vector3(...s));
  const tris=[];const walk=(n,M)=>{if(/_LOD[1-9]/.test(n.getName()))return;const m=n.getMesh();
   if(m)for(const p of m.listPrimitives()){const A=p.getAttribute('POSITION'),I=p.getIndices(),cnt=I?I.getCount():A.getCount(),v=[0,0,0];
    for(let k=0;k<cnt;k+=3){const t=[];for(let c=0;c<3;c++){A.getElement(I?I.getScalar(k+c):k+c,v);t.push(new THREE.Vector3(...v).applyMatrix4(M))}tris.push(t)}}
   for(const c of n.listChildren())walk(c,M.clone().multiply(new THREE.Matrix4().fromArray(c.getMatrix())))};
  walk(top,RS);if(!tris.length)continue;
  const b=new THREE.Box3();for(const t of tris)for(const p of t)b.expandByPoint(p);const cx=(b.min.x+b.max.x)/2,cz=(b.min.z+b.max.z)/2,y0=b.min.y;
  const size=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z];
  // upward faces by 2 cm height bins
  const bins={};const e1=new THREE.Vector3(),e2=new THREE.Vector3(),nn=new THREE.Vector3();
  for(const[a,bb,c]of tris){e1.subVectors(bb,a);e2.subVectors(c,a);nn.crossVectors(e1,e2);const ar=nn.length()/2;if(ar<1e-6)continue;nn.normalize();if(nn.y<.92)continue;
   const y=(a.y+bb.y+c.y)/3-y0,k=Math.round(y/.02);const o=bins[k]||(bins[k]={a:0,x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,y:0});o.a+=ar;o.y=Math.max(o.y,Math.max(a.y,bb.y,c.y)-y0);
   for(const p of[a,bb,c]){o.x0=Math.min(o.x0,p.x-cx);o.x1=Math.max(o.x1,p.x-cx);o.z0=Math.min(o.z0,p.z-cz);o.z1=Math.max(o.z1,p.z-cz)}}
  const foot=size[0]*size[2],surf=[];
  for(const k of Object.keys(bins).map(Number).sort((a,b)=>a-b)){const o=bins[k];if(o.y<.08*size[1]&&o.y<.12)continue;if(o.a<.12*foot||o.a<.01)continue;
   const w=o.x1-o.x0,d=o.z1-o.z0;if(w<.06||d<.06)continue;surf.push([+o.y.toFixed(3),+o.x0.toFixed(3),+o.x1.toFixed(3),+o.z0.toFixed(3),+o.z1.toFixed(3),+o.a.toFixed(3)])}
  // merge surfaces closer than 4 cm in height (keep the larger)
  const m=[];for(const s2 of surf){const l=m[m.length-1];if(l&&s2[0]-l[0]<.04){if(s2[5]>l[5])m[m.length-1]=s2}else m.push(s2)}
  res[name]={size:size.map(v=>+v.toFixed(3)),surf:m.map(s2=>s2.slice(0,5))}}}
const fs=await import('fs');fs.writeFileSync(OUT,JSON.stringify(res));console.log(Object.keys(res).length,'pieces ->',OUT);
