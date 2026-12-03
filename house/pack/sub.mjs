import {NodeIO} from '@gltf-transform/core';import {prune,dedup,weld} from '@gltf-transform/functions';
const [,,src,dst,keepCsv,lod]=process.argv;const keep=new Set(keepCsv.split(','));
const io=new NodeIO();const doc=await io.read(src);const root=doc.getRoot();const scene=root.listScenes()[0];
let tris=0;
for(const n of scene.listChildren()){
 if(!keep.has(n.getName())){n.dispose();continue}
 for(const c of n.listChildren()){const nm=c.getName();if(lod&&/_LOD\d/.test(nm)&&!nm.endsWith('_LOD'+lod)){c.dispose();continue}
  const m=c.getMesh();if(m)for(const p of m.listPrimitives()){const i=p.getIndices();tris+=(i?i.getCount():p.getAttribute('POSITION').getCount())/3}}}
await doc.transform(prune(),dedup());await io.write(dst,doc);console.log('tris',tris|0);
