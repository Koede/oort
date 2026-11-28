// ---------- optional private asset pack (Forest's personal build only; never inlined in a shared build) ----------
// If a folder pack/ with index.json sits beside the page, models are looked up by stable id (a node name inside a .glb).
// Anything missing falls back to the procedural models. A small built-in GLB reader handles static meshes (no skins yet).
var PK={ok:0,idx:null,files:{},mined:0};
function pkFileOf(id){if(!PK.idx)return null;for(const a of PK.idx.assets){if(a.superseded)continue;if(a.id===id)return a.file;if(a.children&&a.children.some(c=>c.id===id))return a.file}return null}
async function pkGLB(file){if(PK.files[file])return PK.files[file];const p=(async()=>{// the artifact host does not serve .glb, so a pack may carry each file as base64 in <file>.json ({"b64":...})
  let buf;{const r=await fetch('pack/'+file).catch(()=>null);if(r&&r.ok&&!/html|json/.test(r.headers.get('content-type')||''))buf=await r.arrayBuffer();else{const j=await(await fetch('pack/'+file+'.json')).json(),s=atob(j.b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);buf=u.buffer}}const dv=new DataView(buf);
  let o=12,J=null,B=null;while(o<buf.byteLength){const len=dv.getUint32(o,true),ty=dv.getUint32(o+4,true);if(ty===0x4E4F534A)J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,o+8,len)));else if(ty===0x004E4942)B=o+8;o+=8+len}
  const CT={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
  const acc=i=>{const a=J.accessors[i],v=J.bufferViews[a.bufferView],T=CT[a.componentType],n=NC[a.type],st=v.byteStride||0,off=B+(v.byteOffset||0)+(a.byteOffset||0);
   if(!st||st===n*T.BYTES_PER_ELEMENT)return new T(buf.slice(off,off+a.count*n*T.BYTES_PER_ELEMENT));const out=new T(a.count*n),src=new DataView(buf);
   for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){const q=off+k*st+c*T.BYTES_PER_ELEMENT;out[k*n+c]=T===Float32Array?src.getFloat32(q,true):T===Uint16Array?src.getUint16(q,true):T===Uint32Array?src.getUint32(q,true):src.getUint8(q)}return out};
  const tex={};const texOf=i=>tex[i]||(tex[i]=(()=>{const t=new THREE.Texture();t.flipY=false;const im=J.images[J.textures[i].source],v=J.bufferViews[im.bufferView];
   const url=URL.createObjectURL(new Blob([new Uint8Array(buf,B+(v.byteOffset||0),v.byteLength)],{type:im.mimeType||'image/png'})),img=new Image();img.onload=()=>{t.image=img;t.needsUpdate=true};img.src=url;return t})());
  const mats={};const matOf=i=>{if(i==null)return new THREE.MeshLambertMaterial({color:0x9a948a});if(mats[i])return mats[i];const m=J.materials[i],pb=m.pbrMetallicRoughness||{},f=pb.baseColorFactor||[1,1,1,1];
   const M=new THREE.MeshLambertMaterial({color:new THREE.Color(f[0],f[1],f[2]).convertLinearToSRGB().multiplyScalar(1.45),side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide});if(pb.baseColorTexture)M.map=texOf(pb.baseColorTexture.index);return mats[i]=M};
  const geo={};const meshOf=i=>{const g=new THREE.Group();for(const pr of J.meshes[i].primitives){const k=i+':'+J.meshes[i].primitives.indexOf(pr);let G=geo[k];
    if(!G){G=new THREE.BufferGeometry();const A=pr.attributes;G.setAttribute('position',new THREE.BufferAttribute(acc(A.POSITION),3));if(A.NORMAL!=null)G.setAttribute('normal',new THREE.BufferAttribute(acc(A.NORMAL),3));
     if(A.TEXCOORD_0!=null)G.setAttribute('uv',new THREE.BufferAttribute(acc(A.TEXCOORD_0),2));if(pr.indices!=null)G.setIndex(new THREE.BufferAttribute(acc(pr.indices),1));if(A.NORMAL==null)G.computeVertexNormals();G.computeBoundingSphere();geo[k]=G}
    g.add(new THREE.Mesh(G,matOf(pr.material)))}return g};
  const node=(ni,top)=>{const n=J.nodes[ni],g=n.mesh!=null?meshOf(n.mesh):new THREE.Group();if(!top&&n.translation)g.position.fromArray(n.translation);if(n.rotation)g.quaternion.fromArray(n.rotation);if(n.scale)g.scale.fromArray(n.scale);
   for(const c of n.children||[])g.add(node(c,false));return g};
  const byName={};J.nodes.forEach((n,i)=>{if(n.name)byName[n.name]=i});return{J,get:name=>byName[name]==null?null:node(byName[name],true)}})();PK.files[file]=p;return p}
// a model by id, or null when the pack or the id is missing
// Pieces are re-centred on x and z with their base at y = 0 (some kits keep their authoring offsets). Pass ref to share
// another piece's offset, so the cut stages of one boulder stay lined up.
async function pkGet(id,ref){const f=pkFileOf(id);if(!f)return null;try{const G=await pkGLB(f),g=G.get(id);if(!g)return null;const r=ref&&ref!==id?G.get(ref)||g:g,b=new THREE.Box3().setFromObject(r),c=b.getCenter(new THREE.Vector3());
  g.position.set(-c.x,-b.min.y,-c.z);const w=new THREE.Group();w.add(g);w.userData.id=id;return w}catch(e){console.warn('[pack]',id,e);return null}}
async function pkInit(){try{const r=await fetch('pack/index.json');if(!r.ok)return;PK.idx=await r.json();PK.ok=1;console.log('[pack] private asset pack found:',PK.idx.assets.length,'assets');pkQuarry()}catch(e){}}

// ---- the quarry face (Forest: the new rocks take the place of the old ones, and are mined away stage by stage) ----
// Five boulders along the face. ST.mined counts rough stone cut; each boulder gives QR_CAP stones over stages s0 to s4,
// the next boulder starts when one is spent, and when all five are stubs the crew opens a fresh face.
const QR_CAP=120;var QR=null;
async function pkQuarry(){const set=[];for(let i=1;i<=5;i++){const st=[];for(let s=0;s<5;s++){const m=await pkGet(`quarry.rock.${i}.s${s}`,`quarry.rock.${i}.s0`);if(!m)return;st.push(m)}set.push(st)}
 // hide the procedural face blocks and loose stones (instances recorded when they were placed)
 if(typeof QF0!=='undefined'){const z=new THREE.Matrix4().makeScale(0,0,0);for(let k=QF0;k<QF1;k++)H.setMatrixAt(k,z);H.instanceMatrix.needsUpdate=true}
 const spots=[[-6,-11,.4],[-7.5,-4.5,2.1],[-5.5,1.5,4],[-7.5,7.5,1],[-6,13,5.2]];QR={b:[],stage:[]};
 set.forEach((st,i)=>{const[dx,dz,ry]=spots[i],x=QW.x+dx,z=QW.z+dz,y=hAt(x,z),g=new THREE.Group();g.position.set(x,Math.min(y,hAt(x+1.5,z),hAt(x-1.5,z),hAt(x,z+1.5),hAt(x,z-1.5))-.3,z);g.rotation.y=ry;g.scale.setScalar(1.25);st.forEach((m,s)=>{m.visible=s===0;g.add(m)});scene.add(g);QR.b.push(st);QR.stage.push(0)});
 for(let k=1;k<=5;k++){const m=await pkGet('quarry.chip.'+k);if(!m)continue;const x=QW.x-5+((k*37)%7),z=QW.z-9+k*3.4;m.position.set(x,hAt(x,z),z);m.rotation.y=k*1.3;scene.add(m)}
 for(let k=1;k<=12;k++){const m=await pkGet('quarry.pebble.'+k);if(!m)continue;const x=QW.x-3+((k*53)%9)-4,z=QW.z-12+k*2;m.position.set(x,hAt(x,z),z);m.rotation.y=k*.9;scene.add(m)}
 qrTick()}
function qrTick(){if(!QR)return;const m=(ST.mined||0)%(5*QR_CAP);for(let i=0;i<5;i++){const s=Math.max(0,Math.min(4,Math.floor((m-i*QR_CAP)/QR_CAP*5)));if(s!==QR.stage[i]){QR.stage[i]=s;QR.b[i].forEach((o,k)=>o.visible=k===s);if(s&&!fast&&typeof wsChip==='function')wsChip(QR.b[i][s].parent.position.x,QR.b[i][s].parent.position.y+1.5,QR.b[i][s].parent.position.z,SLATE[1],14,2.5)}}}
