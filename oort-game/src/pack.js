// ---------- optional private asset pack (Forest's personal build only; never inlined in a shared build) ----------
// If a folder pack/ with index.json sits beside the page, models are looked up by stable id (a node name inside a .glb,
// or a whole asset id). Anything missing falls back to the procedural models. A small built-in GLB reader handles
// meshes, textures, skins (bones) and animation clips, so no loader library is needed.
var PK={ok:0,idx:null,files:{},mined:0};
function pkFileOf(id){if(!PK.idx)return null;for(const a of PK.idx.assets){if(a.superseded)continue;if(a.id===id)return a.file;if(a.children&&a.children.some(c=>(c.id||c)===id))return a.file}return null}
async function pkGLB(file){if(PK.files[file])return PK.files[file];const p=(async()=>{// the artifact host does not serve .glb, so a pack may carry each file as base64 in <file>.json ({"b64":...})
  let buf;{const r=await fetch('pack/'+file).catch(()=>null);if(r&&r.ok&&!/html|json/.test(r.headers.get('content-type')||''))buf=await r.arrayBuffer();else{const j=await(await fetch('pack/'+file+'.json')).json(),s=atob(j.b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);buf=u.buffer}}const dv=new DataView(buf);
  let o=12,J=null,B=null;while(o<buf.byteLength){const len=dv.getUint32(o,true),ty=dv.getUint32(o+4,true);if(ty===0x4E4F534A)J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,o+8,len)));else if(ty===0x004E4942)B=o+8;o+=8+len}
  const CT={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array,5122:Int16Array,5120:Int8Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
  const acc=i=>{const a=J.accessors[i],T=CT[a.componentType],n=NC[a.type];if(a.bufferView==null)return new T(a.count*n);const v=J.bufferViews[a.bufferView],st=v.byteStride||0,off=B+(v.byteOffset||0)+(a.byteOffset||0);
   if(!st||st===n*T.BYTES_PER_ELEMENT)return new T(buf.slice(off,off+a.count*n*T.BYTES_PER_ELEMENT));const out=new T(a.count*n),src=new DataView(buf),E=T.BYTES_PER_ELEMENT;
   const rd=T===Float32Array?q=>src.getFloat32(q,true):T===Uint16Array?q=>src.getUint16(q,true):T===Uint32Array?q=>src.getUint32(q,true):T===Int16Array?q=>src.getInt16(q,true):T===Int8Array?q=>src.getInt8(q):q=>src.getUint8(q);
   for(let k=0;k<a.count;k++)for(let c=0;c<n;c++)out[k*n+c]=rd(off+k*st+c*E);return out};
  // normalised integers (colours, weights, some animation outputs) become 0..1 floats
  const accF=i=>{const a=J.accessors[i],v=acc(i);if(v instanceof Float32Array)return v;const d=a.normalized?{5121:255,5123:65535,5120:127,5122:32767}[a.componentType]||1:1;return Float32Array.from(v,x=>x/d)};
  const tex={};const texOf=i=>tex[i]||(tex[i]=(()=>{const t=new THREE.Texture();t.flipY=false;t.encoding=THREE.sRGBEncoding;const im=J.images[J.textures[i].source],v=J.bufferViews[im.bufferView];
   const url=URL.createObjectURL(new Blob([new Uint8Array(buf,B+(v.byteOffset||0),v.byteLength)],{type:im.mimeType||'image/png'})),img=new Image();img.onload=()=>{t.image=img;t.needsUpdate=true};img.src=url;return t})());
  const mats={};const matOf=(i,sk,vc)=>{const key=i+':'+(sk?1:0)+(vc?1:0);if(mats[key])return mats[key];let M;if(i==null)M=new THREE.MeshLambertMaterial({color:0x9a948a});else{const m=J.materials[i],pb=m.pbrMetallicRoughness||{},f=pb.baseColorFactor||[1,1,1,1];
   M=new THREE.MeshLambertMaterial({color:new THREE.Color(f[0],f[1],f[2]).convertLinearToSRGB().multiplyScalar(1.45),side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide});if(pb.baseColorTexture)M.map=texOf(pb.baseColorTexture.index);
   if(m.alphaMode==='MASK'){M.alphaTest=m.alphaCutoff==null?.5:m.alphaCutoff}else if(m.alphaMode==='BLEND'){M.transparent=true;M.depthWrite=false;M.opacity=f[3]}
   if(m.emissiveFactor&&m.emissiveFactor.some(x=>x>0))M.emissive=new THREE.Color().fromArray(m.emissiveFactor)}
   M.skinning=!!sk;if(vc)M.vertexColors=true;return mats[key]=M};
  const geo={};const geoOf=(i,k,pr)=>{const key=i+':'+k;if(geo[key])return geo[key];const G=new THREE.BufferGeometry(),A=pr.attributes;G.setAttribute('position',new THREE.BufferAttribute(acc(A.POSITION),3));if(A.NORMAL!=null)G.setAttribute('normal',new THREE.BufferAttribute(acc(A.NORMAL),3));
    if(A.TEXCOORD_0!=null)G.setAttribute('uv',new THREE.BufferAttribute(accF(A.TEXCOORD_0),2));
    if(A.COLOR_0!=null){const c=accF(A.COLOR_0),n=NC[J.accessors[A.COLOR_0].type],o=new Float32Array(c.length/n*3);for(let q=0,w=0;q<c.length;q+=n)o[w++]=c[q],o[w++]=c[q+1],o[w++]=c[q+2];G.setAttribute('color',new THREE.BufferAttribute(o,3))}
    if(A.JOINTS_0!=null){G.setAttribute('skinIndex',new THREE.BufferAttribute(Uint16Array.from(acc(A.JOINTS_0)),4));G.setAttribute('skinWeight',new THREE.BufferAttribute(accF(A.WEIGHTS_0),4))}
    if(pr.indices!=null)G.setIndex(new THREE.BufferAttribute(acc(pr.indices),1));if(A.NORMAL==null)G.computeVertexNormals();G.computeBoundingSphere();return geo[key]=G};
  const joints=new Set();for(const s of J.skins||[])for(const j of s.joints)joints.add(j);
  const SN=n=>THREE.PropertyBinding.sanitizeNodeName(n||'');
  // build a fresh object tree (geometry and materials are shared) and bind its skins; each call is an independent copy
  const build=(roots,top)=>{const map={},skinned=[];
   const node=(ni,tp)=>{const n=J.nodes[ni],g=joints.has(ni)?new THREE.Bone():new THREE.Group();g.name=SN(n.name);map[ni]=g;
    if(n.matrix&&!tp)new THREE.Matrix4().fromArray(n.matrix).decompose(g.position,g.quaternion,g.scale);
    if(!tp&&n.translation)g.position.fromArray(n.translation);if(n.rotation)g.quaternion.fromArray(n.rotation);if(n.scale)g.scale.fromArray(n.scale);
    if(n.mesh!=null){const sk=n.skin!=null,ms=[];J.meshes[n.mesh].primitives.forEach((pr,k)=>{const G=geoOf(n.mesh,k,pr),vc=!!G.attributes.color,m=sk?new THREE.SkinnedMesh(G,matOf(pr.material,1,vc)):new THREE.Mesh(G,matOf(pr.material,0,vc));if(sk)m.frustumCulled=false;ms.push(m);g.add(m)});if(sk)skinned.push([ms,n.skin])}
    for(const c of n.children||[])g.add(node(c,false));return g};
   let root;if(roots.length===1)root=node(roots[0],top);else{root=new THREE.Group();for(const r of roots)root.add(node(r,false))}
   if(skinned.length){root.updateMatrixWorld(true);for(const[ms,si]of skinned){const S=J.skins[si],ib=S.inverseBindMatrices!=null?acc(S.inverseBindMatrices):null;
    const bones=S.joints.map(j=>map[j]||new THREE.Bone()),inv=S.joints.map((j,q)=>ib?new THREE.Matrix4().fromArray(ib,q*16):new THREE.Matrix4());for(const m of ms)m.bind(new THREE.Skeleton(bones,inv),new THREE.Matrix4())}}// glTF: a skinned vertex is the joint matrices times the inverse binds, and the mesh node's own transform is ignored
   return root};
  // animation clips, shared by every copy (tracks bind to bones by name)
  let clips=null;const clipsOf=()=>clips||(clips=(J.animations||[]).map(an=>{const tr=[];for(const ch of an.channels){const t=ch.target;if(t.node==null||t.path==='weights')continue;const s=an.samplers[ch.sampler],P=t.path,n=P==='rotation'?4:3;
    const inp=accF(s.input);let out=accF(s.output);if(s.interpolation==='CUBICSPLINE'){const o=new Float32Array(inp.length*n);for(let k=0;k<inp.length;k++)for(let c=0;c<n;c++)o[k*n+c]=out[(k*3+1)*n+c];out=o}
    const T=P==='rotation'?THREE.QuaternionKeyframeTrack:THREE.VectorKeyframeTrack;tr.push(new T(SN(J.nodes[t.node].name)+'.'+(P==='translation'?'position':P==='rotation'?'quaternion':'scale'),inp,out,s.interpolation==='STEP'?THREE.InterpolateDiscrete:THREE.InterpolateLinear))}
   return new THREE.AnimationClip(an.name||'clip',-1,tr)}));
  const byName={};J.nodes.forEach((n,i)=>{if(n.name&&byName[n.name]==null)byName[n.name]=i});
  const find=id=>{if(byName[id]!=null)return byName[id];const k=id.indexOf('.');return k>0&&byName[id.slice(k+1)]!=null?byName[id.slice(k+1)]:null};
  return{J,get:name=>{const i=find(name);return i==null?null:build([i],true)},scene:()=>build(J.scenes[J.scene||0].nodes,false),clips:clipsOf}})();PK.files[file]=p;return p}
// bounds of a model as drawn: a skinned mesh sits where its bones and inverse binds put it, not where its node is
function pkBox(r){r.updateMatrixWorld(true);const b=new THREE.Box3(),t=new THREE.Box3(),M=new THREE.Matrix4(),v=new THREE.Vector3(),u=new THREE.Vector3();r.traverse(o=>{if(!o.isMesh||!o.visible&&o!==r)return;const G=o.geometry;if(!G.boundingBox)G.computeBoundingBox();
  if(o.isSkinnedMesh){// skin a sample of the vertices (each one is its weighted bones times their inverse binds); one bone alone can be far off
   const S=o.skeleton,P=G.attributes.position,I=G.attributes.skinIndex,W=G.attributes.skinWeight,n=P.count,st=Math.max(1,Math.floor(n/3000));S.bones.forEach(x=>x.updateMatrixWorld(true));
   const BM=S.bones.map((x,q)=>new THREE.Matrix4().multiplyMatrices(x.matrixWorld,S.boneInverses[q]));
   for(let i=0;i<n;i+=st){v.fromBufferAttribute(P,i);const acc=new THREE.Vector3();let ws=0;for(let c=0;c<4;c++){const w=W.array[i*4+c];if(!w)continue;acc.addScaledVector(u.copy(v).applyMatrix4(BM[I.array[i*4+c]]),w);ws+=w}if(ws>0)b.expandByPoint(acc.multiplyScalar(1/ws))}}
  else{M.copy(o.matrixWorld);b.union(t.copy(G.boundingBox).applyMatrix4(M))}});return b}
// a model by id, or null when the pack or the id is missing
// Pieces are re-centred on x and z with their base at y = 0 (some kits keep their authoring offsets). Pass ref to share
// another piece's offset, so the cut stages of one boulder stay lined up. A whole-asset id gives the full scene.
const PK_FACE={'animal.cat.rigged':-Math.PI/2,'animal.cat':-Math.PI/2,Rat1:Math.PI,Rat2:Math.PI,Rat3:Math.PI};
const pkFace=(g,id)=>{const a=PK_FACE[id];if(a)g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a))};
async function pkGet(id,ref){const f=pkFileOf(id);if(!f)return null;try{const G=await pkGLB(f),whole=PK.idx.assets.some(a=>a.id===id&&a.file===f),g=whole?G.scene():G.get(id);if(!g)return null;pkFace(g,id);const r=ref&&ref!==id?G.get(ref)||g:g;const b=pkBox(r),c=b.getCenter(new THREE.Vector3());
  g.position.x-=c.x;g.position.y-=b.min.y;g.position.z-=c.z;const w=new THREE.Group();w.add(g);w.userData.id=id;w.userData.size=b.getSize(new THREE.Vector3());w.userData.clips=G.clips();return w}catch(e){console.warn('[pack]',id,e);return null}}
// a piece of a kit by its node name (kits like the merchant set have no per-piece ids)
async function pkPart(asset,name){const f=pkFileOf(asset);if(!f)return null;try{const G=await pkGLB(f),g=G.get(name);if(!g)return null;pkFace(g,name);const b=pkBox(g),c=b.getCenter(new THREE.Vector3());g.position.set(-c.x,-b.min.y,-c.z);const w=new THREE.Group();w.add(g);w.userData.size=b.getSize(new THREE.Vector3());return w}catch(e){console.warn('[pack]',asset,name,e);return null}}
async function pkInit(){try{const r=await fetch('pack/index.json');if(!r.ok)return;PK.idx=await r.json();PK.ok=1;console.log('[pack] private asset pack found:',PK.idx.assets.length,'assets');window.__pk={PK,PKL,PKT,pkToolUp:g=>pkToolUp(g),pkGet,pkPart,pkBox,pkSize,pkOn,pkOff,pkFig,pkPlay,get QR(){return QR}};pkQuarry();pkLife()}catch(e){}}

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

// ---------- life: pack people on the nearest townsfolk, animals, birds and props (private build only) ----------
// People: the nearest townsfolk (14, or 6 in low-spec, within 24 m) wear a pack character; the procedural figure is
// hidden under it and comes back when they walk off. Their clip follows the routine: walk, carry, the work swing of the
// job (mine, hammer, haul, fish), idle. Wardens are Hoplite Chan with her own clips. Selvari wears her own model.
var PKL={pool:{},busy:{},on:new Set(),t:0,n:0,anim:[],props:0};
const PK_H={'char.guard.female':1.7,'char.hero.male':1.76,'char.hero.female':1.68,'char.body.male':1.74,'char.body.female':1.65,'char.selvari':1.72};
const PK_GUARD={idle:'STANDIND STILL',walk:'WALK 1',run:'RUN 1',carry:'WALK UNEQUIPEP',hammer:'DORY ATACK',mine:'DORY ATACK',haul:'MARCH ON GUARD',fish:'STANDIND STILL'};
function pkSize(w,h,axis){const s=w.userData.size;w.scale.setScalar(h/Math.max(.001,axis==='max'?Math.max(s.x,s.y,s.z):s.y));return w}
function pkRig(w,map){const mx=new THREE.AnimationMixer(w),A={};for(const c of w.userData.clips||[])A[c.name]=mx.clipAction(c);return{w,mx,A,map,cur:null}}
function pkPlay(f,name,fade=.25,once){const nm=f.map&&f.map[name]||name,a=f.A[nm]||f.A.idle||f.A[(f.map||{}).idle];if(!a||f.cur===a)return a;a.reset();if(once){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true}a.fadeIn(fade).play();if(f.cur)f.cur.fadeOut(fade);f.cur=a;return a}
async function pkFig(id){const p=PKL.pool[id]||(PKL.pool[id]=[]);if(p.length)return p.pop();const w=await pkGet(id);if(!w)return null;pkSize(w,PK_H[id]||1.7);w.traverse(o=>{if(o.isMesh)o.castShadow=false});
 if(PK_PROC[id]){const f=pkRig(w);f.A={};f.proc=pkProcRig(w,PK_PROC[id]);return f}return pkRig(w,id==='char.guard.female'?PK_GUARD:null)}
// Where a model's clips are missing or do not fit its bones, the walk and idle are driven straight from the bones:
// arms are lowered from the T pose, then thighs, shins and arms swing with the stride and the chest breathes.
const PK_PROC={},PK_PROC_VRM={'char.selvari':{arm:['J_Bip_L_UpperArm','J_Bip_R_UpperArm'],fore:['J_Bip_L_LowerArm','J_Bip_R_LowerArm'],leg:['J_Bip_L_UpperLeg','J_Bip_R_UpperLeg'],shin:['J_Bip_L_LowerLeg','J_Bip_R_LowerLeg'],chest:'J_Bip_C_Chest',head:'J_Bip_C_Head'}};
function pkProcRig(w,M){const q=new THREE.Quaternion,wq=w.quaternion.clone(),wi=wq.clone().invert(),R={};w.updateMatrixWorld(true);
 const prep=(n,k)=>{const b=w.getObjectByName(n);if(!b)return null;const P=b.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(wi),o={b,L:b.quaternion.clone(),P,Pi:P.clone().invert()};
  if(k){const c=b.children.find(c=>c.isBone);if(c){const a=b.getWorldPosition(new THREE.Vector3()),z=c.getWorldPosition(new THREE.Vector3()),d=z.sub(a).applyQuaternion(wi).normalize();o.drop=new THREE.Quaternion().setFromUnitVectors(d,new THREE.Vector3(Math.sign(d.x)*.2,-1,.05).normalize())}}return o};
 R.arm=M.arm.map(n=>prep(n,1));R.fore=M.fore.map(n=>prep(n));R.leg=M.leg.map(n=>prep(n));R.shin=M.shin.map(n=>prep(n));R.chest=prep(M.chest);R.head=prep(M.head);return R}
const _pq=new THREE.Quaternion,_px=new THREE.Vector3(1,0,0),_py=new THREE.Vector3(0,1,0);
function pkBone(o,Rw){if(!o)return;o.b.quaternion.copy(o.Pi).multiply(Rw).multiply(o.P).multiply(o.L)}
function pkProc(f,a,t){const R=f.proc,mv=Math.min(1,a.mv||0),s=Math.sin(a.ph||0)*.55*mv,br=Math.sin(t*1.7),rq=new THREE.Quaternion;
 R.leg.forEach((o,i)=>pkBone(o,rq.setFromAxisAngle(_px,(i?s:-s))));R.shin.forEach((o,i)=>pkBone(o,rq.setFromAxisAngle(_px,Math.max(0,(i?-1:1)*Math.cos(a.ph||0))*.7*mv)));
 R.arm.forEach((o,i)=>{if(!o)return;const sw=(i?-s:s)*.8+(a.talk>nowT&&i?-.5-Math.max(0,Math.sin(t*2.2))*.4:0);pkBone(o,rq.setFromAxisAngle(_px,sw).multiply(o.drop||_pq))});
 R.fore.forEach((o,i)=>{if(!o)return;const arm=R.arm[i];pkBone(o,rq.setFromAxisAngle(_px,-.25-.3*mv).premultiply(arm&&arm.drop?_pq.copy(arm.drop).invert():_pq.identity()).multiply(arm&&arm.drop?arm.drop:_pq.identity()))});
 if(R.chest)pkBone(R.chest,rq.setFromAxisAngle(_px,br*.015));if(R.head)pkBone(R.head,rq.setFromAxisAngle(_py,Math.sin(t*.45)*.25))}
// QA 26 Nov: townsfolk keep their own seeded class figures (OortNPC). char.body.* are bare dark bodysuits with no face, so a
// mason or baker in them read as a black mannequin. Forest 26 Nov: wardens wear the plate armour of their sex (the same sex as
// their seeded figure), and Hoplite Chan is one person, the head of the army (a.captain), not a generic warden. Selvari wears hers.
const pkSex=a=>{if(a.pkSex)return a.pkSex;let s=null;try{if(window.OortNPC&&OortNPC.genome)s=OortNPC.genome(a.npcSeed!=null?a.npcSeed:a.seed,{cls:a.cls,age:a.kid?'child':a.old?'elder':'adult'}).sex}catch(e){}
 return a.pkSex=s||((a.pkN==null?(a.pkN=PKL.n++):a.pkN)%2?'f':'m')};
const pkWho=a=>a.captain?'char.guard.female':a.cls==='warden'&&!a.kid?(pkSex(a)==='f'?'char.hero.female':'char.hero.male'):a.cls==='guide'?'char.selvari':null;
const pkSkip=a=>!pkWho(a)||a.orb;
function pkOn(a,f){a.pk=f;a.pkHid=a.g.children.filter(c=>c.visible&&c!==a.carry);for(const c of a.pkHid)c.visible=false;a.g.add(f.w);PKL.on.add(a)}
function pkOff(a){const f=a.pk;if(!f)return;a.g.remove(f.w);for(const c of a.pkHid||[])c.visible=true;a.pk=null;a.pkHid=null;PKL.on.delete(a);f.cur&&f.cur.stop();f.cur=null;(PKL.pool[f.id]||(PKL.pool[f.id]=[])).push(f)}
function pkPick(){const cx=cam.position.x,cz=cam.position.z,R=QO.low?14:24,N=QO.low?6:14,near=[];
 for(const a of agents){if(pkSkip(a))continue;const d=Math.hypot(a.x-cx,a.z-cz);if(d<R)near.push([d,a])}near.sort((p,q)=>p[0]-q[0]);const want=new Set(near.slice(0,N).map(p=>p[1]));
 if(typeof el!=='undefined'&&el&&el.g)want.add(el);// Forest 26 Nov: the pack Selvari is canon, so she wears it at every distance
 for(const a of[...PKL.on])if(!want.has(a))pkOff(a);
 for(const a of want){if(a.pk||a.pkWait)continue;const id=pkWho(a);a.pkWait=1;pkFig(id).then(f=>{a.pkWait=0;if(!f)return;f.id=id;if(a.pk)return PKL.pool[id].push(f);pkOn(a,f)})}}
function pkClip(a){if(a.climb)return'walk';const hold=a.carry&&a.carry.visible;if(a.mv>.05)return hold?'carry':a.run?'run':'walk';
 if(a.swing||a.st==='place'||a.st==='work'&&a.job)return a.st==='cut'||a.st==='chop'?'mine':a.st==='reap'||a.st==='bake'||a.st==='load'?'haul':a.st==='fish'?'fish':'hammer';return hold?'carry':'idle'}
function pkPeople(dt){for(const a of PKL.on){const f=a.pk;if(!f||!a.g.visible)continue;if(f.proc){pkProc(f,a,nowT/1000);f.w.position.y=0;continue}const c=pkClip(a);pkPlay(f,c);if(f.cur)f.cur.timeScale=c==='walk'||c==='carry'?.75+.5*Math.min(1,a.mv):1;f.w.position.y=a.sit&&!a.mv?.36:0;f.mx.update(dt)}}

// Animals: they keep to a home ground and wander, graze, rest and sleep at night. Dogs follow a townsperson, deer keep
// their distance from you, hens peck about the fields, rats come out by the bakery after dark.
const PK_ANI=[['animal.horse.rigged',3,2.4,'pasture',1.5],['animal.chicken.rigged',6,.42,'fields',.6],['animal.dog.rigged',3,.95,'owner',1.4],['animal.cat.rigged',3,.55,'yards',.8],['animal.deer.rigged',3,1.7,'woods',1.4],['animal.rat',4,.22,'bakery',2.2]];
function pkHome(kind,k){const P=plots.length?plots:[{x:BK.x,z:BK.z}],c=P.reduce((s,p)=>[s[0]+p.x/P.length,s[1]+p.z/P.length],[0,0]),j=(k*2.39)%6.28;
 if(kind==='pasture')return{x:c[0]+6+k*3,z:Math.max(...P.map(p=>p.z))+17,r:8};if(kind==='fields')return{x:c[0]+Math.sin(j)*4,z:c[1]+Math.cos(j)*4,r:9};
 if(kind==='woods')return{x:SP.x-18+Math.sin(j)*6,z:SP.z-14+Math.cos(j)*6,r:12};if(kind==='bakery')return{x:BK.x+Math.sin(j)*3,z:BK.z+Math.cos(j)*3,r:5};
 if(kind==='yards'){const h=k===0&&typeof home!=='undefined'&&home&&home.doorstep;return h?{x:h.x+2,z:h.z+2,r:4}:{x:BK.x-6+k*5,z:BK.z+6,r:5}}return{x:BK.x,z:BK.z,r:6}}
const pkFree=(x,z)=>{const c=CJ(z)*GW+CI(x);return c>=0&&c<NC&&!(solid[c]&1)};
async function pkAnimals(){for(const[id,n,h,kind,spd]of PK_ANI)for(let k=0;k<n;k++){const w=id==='animal.rat'?await pkPart(id,'Rat'+(k%3+1)):await pkGet(id);if(!w)break;w.userData.clips=w.userData.clips||[];pkSize(w,h,'max');const f=pkRig(w),H=pkHome(kind,k),o={f,id,kind,spd,H,x:H.x,z:H.z,tx:H.x,tz:H.z,yaw:k,t:k*1.7,st:'idle',k};
  if(kind==='owner')o.own=agents.filter(a=>a.cls==='worker'||a.cls==='common'||a.cls==='artisan')[k*3]||agents[k];if(!pkFree(o.x,o.z)){o.x+=3;o.z+=3}
  w.position.set(o.x,hAt(o.x,o.z),o.z);scene.add(w);PKL.anim.push(o)}}
function pkBeasts(dt){const cx=cam.position.x,cz=cam.position.z,dk=typeof night!=='undefined'?night:0;
 for(const o of PKL.anim){const d=Math.hypot(o.x-cx,o.z-cz),w=o.f.w,rat=o.kind==='bakery';w.visible=d<90&&(!rat||dk>.5);if(!w.visible)continue;
  o.t-=dt;let sp=0;const pd=Math.hypot(PL.x-o.x,PL.z-o.z);
  if(o.kind==='owner'&&o.own){const b=o.own,bx=b.x-Math.sin(b.g.rotation.y)*1.6,bz=b.z-Math.cos(b.g.rotation.y)*1.6,e=Math.hypot(bx-o.x,bz-o.z);o.tx=bx;o.tz=bz;o.st=e>7?'run':e>1.5?'walk':o.t<0&&e<1.5?'idle':o.st;if(e>40){o.x=bx;o.z=bz}}
  else if(o.kind==='woods'&&pd<11){o.st='run';o.tx=o.x+(o.x-PL.x)*2;o.tz=o.z+(o.z-PL.z)*2;o.t=3}
  else if(o.t<0){if(dk>.7&&!rat){o.st='sleep';o.t=8}else{const r=Math.random();if(r<.45){for(let q=0;q<6;q++){const a=Math.random()*6.28,rr=Math.random()*o.H.r,x=o.H.x+Math.sin(a)*rr,z=o.H.z+Math.cos(a)*rr;if(pkFree(x,z)){o.tx=x;o.tz=z;break}}o.st='walk';o.t=12}else{o.st=r<.8&&!rat?'eat':'idle';o.t=3+Math.random()*6}}}
  if(o.st==='walk'||o.st==='run'){const dx=o.tx-o.x,dz=o.tz-o.z,e=Math.hypot(dx,dz);if(e<.4&&o.kind!=='owner'){o.st='idle';o.t=1+Math.random()*3}else if(e>.2){sp=o.spd*(o.st==='run'?2.8:1);const st=Math.min(e,sp*dt),nx=o.x+dx/e*st,nz=o.z+dz/e*st;
   if(pkFree(nx,nz)||o.kind==='owner'){o.x=nx;o.z=nz}else o.t=-1;let y=Math.atan2(dx,dz)-o.yaw;o.yaw+=Math.atan2(Math.sin(y),Math.cos(y))*Math.min(1,dt*6)}}
  w.position.set(o.x,hAt(o.x,o.z)+(rat&&sp?Math.abs(Math.sin(nowT/45))*.02:0),o.z);w.rotation.y=o.yaw;
  if(d<60&&o.f.mx){pkPlay(o.f,o.st==='run'&&!o.f.A.run?'walk':o.st,.3);o.f.mx.update(dt)}}}

// Birds: two small flocks wheel over the town on the wind, flapping with the model's own clip; none in low-spec.
async function pkBirds(){for(let k=0;k<2;k++){const w=await pkGet('sky.birds');if(!w)return;pkSize(w,5,'max');const f=pkRig(w);for(const c of Object.values(f.A))c.play();
  w.userData.fl={cx:k?-30:20,cz:k?-110:-50,r:k?70:45,a:k*2,v:k?.09:-.12,y:k?48:38};scene.add(w);PKL.anim.push({f,bird:1,w})}}
function pkSky(dt){for(const o of PKL.anim){if(!o.bird)continue;const w=o.w,F=w.userData.fl;w.visible=!QO.low;if(!w.visible)continue;F.a+=F.v*dt;const x=F.cx+Math.sin(F.a)*F.r,z=F.cz+Math.cos(F.a)*F.r;
  w.position.set(x,Math.max(hAt(x,z),0)+F.y+Math.sin(F.a*3)*3,z);w.rotation.y=F.a+(F.v>0?PI/2:-PI/2);o.f.mx.update(dt)}}

// Props: the Crown Chest by your door (the lid opens as you come up, coins spin over it), stall goods on the Market Ring
// counters by trade, picks, shovels, a cart and a lantern at the quarry, and an armour rack with weapons by the forge.
function pkAt(w,x,z,ry,dy){if(!w)return null;w.position.set(x,hAt(x,z)+(dy||0),z);w.rotation.y=ry||0;scene.add(w);return w}
const PK_GOODS={'Bread and loaves':['decor.loaf.1','decor.loaf.2','decor.sweet_bread.1'],'Grain and flour':['@Sack1','@Sack2','decor.sack.1'],'Carved stone':['@Vase1','@Vase2','@Pot'],'Timberware':['@Stool','@Bucket1','decor.cutting_board.1'],'Ironmongery':['@Pan1','@Hammer','@Saw']};
const pkThing=n=>n[0]==='@'?pkPart('prop.merchant.set',n.slice(1)):pkGet(n);
async function pkStall(s){if(!PK.ok)return;const G=PK_GOODS[s.T]||['@Bottle1','@JarGlass','decor.jug.1'],y=hAt(s.x,s.z),cs=Math.cos(s.ry),sn=Math.sin(s.ry),P=(u,v)=>[s.x+u*cs+v*sn,s.z-u*sn+v*cs];
 for(let k=0;k<3;k++){const w=await pkThing(G[k]);if(!w)continue;pkSize(w,.34,'max');const[x,z]=P(-.9+k*.9,.5);w.position.set(x,y+1.02,z);w.rotation.y=s.ry+k;scene.add(w)}
 const b=await pkThing(s.T==='Grain and flour'?'@Sack2':pick2(['@Barrel1','@Box1','@Boxes1','@SuppliesBox1']));if(b){pkSize(b,.9);const[x,z]=P(1.95,.3);pkAt(b,x,z,s.ry)}}
const pick2=A=>A[(PKL.props++)%A.length];
async function pkProps(){
 // the quarry tools along the working floor, clear of the boulders
 const T=[['prop.mining.kit','mining.PP_Horse_Cart_Used_02',2.2,1.5,-7,1.2],['prop.mining.kit','mining.PP_Pickaxe_Used_04_Iron',1.1,-1,-2,.4],['prop.mining.kit','mining.PP_Shovel_Used_03_Iron',1.2,-1.2,5,2],['prop.mining.kit','mining.PP_Crate_Wooden_03',.8,2,3,.3],['prop.mining.kit','mining.PP_Barrel_03',.9,2.5,4.2,0],['prop.mining.kit','mining.PP_Lantern_02_Yellow_Light_Iron',.5,1.6,-.4,0],['prop.mining.kit','mining.PP_Hammer_Used_02_Iron',.5,1.2,9,1]];
 for(const[a,id,h,dx,dz,ry]of T){const w=await pkGet(id);if(w)pkAt(pkSize(w,h,'max'),QW.x+dx,QW.z+dz,ry)}
 // the Crown Chest and a coin heap by the Town Hall door
 const ds=typeof home!=='undefined'&&home&&home.doorstep;if(ds){const c=await pkGet('prop.chest.basic');if(c){pkSize(c,.8,'max');pkAt(c,ds.x+1.8,ds.z+.6,0);PKL.chest=pkRig(c);PKL.chest.open=0}
  const p=await pkGet('prop.purse.pile');if(p)pkAt(pkSize(p,.45),ds.x+2.4,ds.z+.9,1.2);const h=await pkGet('prop.coin.heap');if(h)pkAt(pkSize(h,1.3,'max'),ds.x+1.6,ds.z+1.5,.5);
  PKL.coins=[];for(const[k,id]of[[0,'prop.coin.drip'],[1,'prop.coin.shell'],[2,'prop.coin.ring']]){const m=await pkGet(id);if(!m)continue;pkSize(m,.16,'max');pkAt(m,ds.x+1.5+k*.3,ds.z+.6,0,1.1);m.visible=false;const f=pkRig(m);pkPlay(f,'spin');PKL.coins.push(f)}}
 for(const s of BZ.stalls)pkStall(s)}
async function pkForge(){if(PKL.forge||!SM.arrived)return;PKL.forge=1;const r=await pkGet('prop.armor_rack');if(r)pkAt(pkSize(r,1.8),SM.x+3.2,SM.z+2.8,-.6);const w=await pkPart('prop.weapons.pack','Spears');if(w)pkAt(pkSize(w,2,'max'),SM.x+4.4,SM.z+1.6,.3);
 pkSet(SM.x-.5,SM.z+3.4,PK_YARD.smith,'smith');
 const x=SM.x,z=SM.z,y=hAt(x,z),f=await pkPart(M_,'Furnace');
 if(f){pkSize(f,2.9,'y');pkAt(f,x-2.2,z-1.9,0);pkHideBoxes(x-3.05,x-1.35,y+.2,y+3.6,z-2.5,z-.9);if(SM.coal){SM.coal.scale.set(.42,1,.3);SM.coal.position.set(x-2.2,y+.32,z-1.9+.72)}}
 const b=await pkPart(M_,'Table3');if(b){pkSize(b,.72,'y');pkAt(b,x+2.2,z-1.8,0);pkHideBoxes(x+1.4,x+3,y+.05,y+.7,z-2.15,z-1.45);
  const sw=[['prop.sword.2',x+1.8],['@Gladius',x+2.25],['@Katana',x+2.7]];for(const[n,sx]of sw){const w=n[0]==='@'?await pkPart('prop.weapons.pack',n.slice(1)):await pkGet(n);if(!w)continue;pkSize(w,n==='@Katana'?1.0:.8,'max');w.rotation.set(PI/2,0,.2);w.position.set(sx,y+.75,z-1.8);scene.add(w)}}
 const st=await pkPart(M_,'ArmorStand');if(st)pkAt(pkSize(st,1.75,'y'),x+5.6,z+.4,-.9)}
function pkChest(dt){const C=PKL.chest;if(!C)return;const d=Math.hypot(PL.x-C.w.position.x,PL.z-C.w.position.z),open=d<3.2;if(open!==C.open){C.open=open;pkPlay(C,open?'open':'close',.1,1);for(const f of PKL.coins||[])f.w.visible=open}C.mx.update(dt);
 for(const f of PKL.coins||[])if(f.w.visible){f.w.position.y=C.w.position.y+.95+Math.sin(nowT/400+f.w.position.x*9)*.06;f.mx.update(dt)}}

async function pkLife(){PKL.ready=1;pkTrees();pkHouse();pkProps();pkKits();pkAnimals();pkBirds();pkYards();pkQuiet();pkLampInit();pkCover();for(const g of PKL.tools||[])pkToolUp(g)}
function pkTick(dt){if(!PK.ok||!PKL.ready)return;if(typeof el!=='undefined'&&el&&el.pk&&el.g&&!el.qin)el.g.visible=true;/* Selvari stays her pack self past the 32 m figure LOD */const g=dt*Math.min(SPD[spI],4);if((PKL.t-=dt)<0){PKL.t=.4;pkPick();pkForge();if((PKL.kt=(PKL.kt|0)+1)%3===0)pkKits();if(PKL.kt%8===0)pkLampScan();for(const g of PKL.tools||[])if(!g.userData.pk)pkToolUp(g)}pkPeople(g);pkBeasts(g);pkSky(dt);pkChest(dt);pkHouseLod()}

// ---------- the Town Hall rooms: Forest's furniture (private build only) ----------
// oort-house.js v2.1 lists furniture slots (home.slots): position, turn, the box the piece must fit (w along x, d along z,
// h tall, front facing +z) and the stand-ins to hide. Each slot gets a pack model from PKF, scaled to fit its box, so the
// colliders and walking room the house made stay true. A missing model keeps its stand-in.
const PKHF='house.furniture',PKMS='prop.merchant.set',PKSL=n=>'slavic.EA03_'+n;
// [asset, node, extra turn so the model's front faces +z (undefined: auto by long side), max scale]
var PKF={
 'hall.archive':[PKHF,PKSL('Prop_House_Shelf_01a')],'hall.kitchen':[PKHF,PKSL('Prop_House_Shelf_01c')],
 'hall.keeperChair':[PKMS,'RegalChair',0],'hall.fireChair':[PKHF,PKSL('Prop_Stool_02a'),Math.PI],'hall.sideTable':[PKHF,PKSL('Prop_Stool_01a')],
 'hall.seat0':[PKHF,PKSL('Prop_Stool_02a'),Math.PI],'hall.seat1':[PKHF,PKSL('Prop_Stool_02a'),Math.PI],'hall.seat2':[PKHF,PKSL('Prop_Stool_02a'),Math.PI],'hall.seat3':[PKHF,PKSL('Prop_Stool_02a'),Math.PI],
 'hall.table':[PKHF,PKSL('Prop_Tabble_01a')],'hall.water':[PKHF,PKSL('Prop_Container_Barrel_01d')],'hall.bench':[PKHF,PKSL('Prop_Town_Bench_01b')],
 'loft.bed':['prop.bed',null],'loft.bedside':[PKHF,PKSL('Prop_Stool_01a')],'loft.chest':[PKMS,'SmallChest',0],'loft.wardrobe':[PKMS,'Wardrobe',0],
 'loft.desk':[PKHF,PKSL('Prop_Tabble_02a')],'loft.deskChair':[PKHF,PKSL('Prop_Stool_02a'),Math.PI],
 'office.desk':[PKHF,PKSL('Prop_Tabble_01a')],'office.shelfA':[PKHF,PKSL('Prop_House_Shelf_01a')],'office.shelfB':[PKHF,PKSL('Prop_House_Shelf_01c')],
 'office.bench':[PKHF,PKSL('Prop_Town_Bench_01b')],'office.chest':[PKHF,PKSL('Prop_Container_Chest_02a'),0],'office.lamp':[PKMS,'Lamp2'],'office.stool':[PKHF,PKSL('Prop_Stool_01a')],
 'bath.bench':[PKHF,PKSL('Prop_Town_Bench_01a')],'bath.vase':[PKMS,'Vase1'],
 'cellar.barrel0':['prop.barrel',null],'cellar.barrel1':[PKHF,PKSL('Prop_Container_Barrel_01d')],'cellar.barrel2':['prop.barrel',null],'cellar.barrel3':[PKHF,PKSL('Prop_Container_Barrel_01d')],
 'cellar.crate':[PKHF,PKSL('Prop_Container_Crate_01a')],'cellar.rack':[PKHF,PKSL('Prop_House_Shelf_01a')],'cellar.table':[PKMS,'Table']};
// small things: [asset, node, size (largest side), where: slot name to sit on (level: 0 top, 1.. shelves from the top) or [x,y,z] in house space, dx, dz, turn]
var PKD=[
 [PKHF,PKSL('Items_House_BredBoard_01a'),.4,'hall.table',0,-.55,.1,.3],[PKHF,'slavic.EA_Items_House_bowl_wod',.22,'hall.table',0,.15,.15],[PKHF,'slavic.EA_Items_House_mug_01a',.12,'hall.table',0,.45,-.2],
 [PKHF,PKSL('Items_House_Apple_01a'),.08,'hall.table',0,-.5,.2],[PKHF,PKSL('Items_House_Bottle_01a'),.28,'hall.table',0,.7,.1],
 [PKHF,'slavic.EA_Items_House_kettle_01a',.3,'hall.kitchen',2,0,-.6],[PKHF,'slavic.EA_Items_House_cauldron_01a',.4,'hall.kitchen',3,0,.4],[PKHF,'slavic.EA_Items_House_bowl_wod',.22,'hall.kitchen',1,0,.1],
 [PKHF,PKSL('Items_House_Bottle_01a'),.28,'hall.kitchen',1,0,-.5],[PKHF,PKSL('Prop_Container_Basket_04a'),.4,'hall.kitchen',3,0,-.5],
 [PKHF,PKSL('Prop_Town_AnimalSkin_01c'),1.5,[-3.95,.01,0],0,0,Math.PI/2],[PKHF,PKSL('Prop_Town_AnimalSkin_01b'),1.5,[-1.45,3.31,-3.2],0,0,.25],
 [PKHF,PKSL('Prop_Pillow_01d'),.6,[5.4,3.86,.66],0,0,Math.PI/2],
 [null,'decor.book.1',.22,'office.shelfA',1,-.6,0],[null,'decor.book.5',.22,'office.shelfA',1,-.35,0],[null,'decor.book.8',.22,'office.shelfA',2,.4,0],[null,'decor.scroll.1',.25,'office.shelfA',2,-.3,0,1],
 [null,'decor.book.3',.22,'office.shelfB',1,.1,0],[null,'decor.jug.2',.25,'office.shelfB',2,-.2,0],[null,'decor.coin_purse.1',.14,'office.desk',0,0,-.6,.6],
 [null,'decor.lamp.1',.32,'loft.desk',0,.3,-.25],[null,'decor.book.3',.22,'loft.bedside',0,0,0,.3],[null,'decor.lute.1',.9,[5.5,0,4.0],0,0,-Math.PI/2],
 [PKHF,PKSL('Prop_Container_Bag_02a'),.5,[-1.72,-3.2,-2.95],0,0,.6],[PKHF,PKSL('Prop_Container_Crate_02a'),.6,[-2.0,-2.4,1.7],0,0,.2]];
var PKH={g:null,n:0};
async function pkModel(asset,name){return name?(asset?await pkPart(asset,name):await pkGet(name)):await pkGet(asset)}
function pkFit(w,s,r){const z=w.userData.size;let mw=z.x,md=z.z;
 if(r===undefined)r=((s.w>=s.d)!==(mw>=md)&&Math.abs(mw-md)>.12*Math.max(mw,md))?Math.PI/2:0;
 if(Math.abs(Math.sin(r))>.5){const t=mw;mw=md;md=t}
 let k=Math.min(s.w/mw,s.d/md,1.6);if(k*z.y>s.h*1.3)k=s.h*1.3/z.y;const ky=Math.max(k*.8,Math.min(k*1.3,s.h/z.y));
 w.scale.set(k,ky,k);w.rotation.y=(s.parent?0:s.ry)+r;w.position.set(s.parent?0:s.x,s.parent?0:s.y,s.parent?0:s.z);return w}
// heights a small thing can stand on inside a fitted model at (dx, dz) in the slot's frame: ray down, distinct hits, top first
function pkLevels(m,s,dx,dz){m.updateMatrixWorld(true);const c=Math.cos(s.ry),sn=Math.sin(s.ry),R=home.group,lx=s.x+dx*c+dz*sn,lz=s.z-dx*sn+dz*c;
 const o=R.localToWorld(new THREE.Vector3(lx,s.y+4,lz)),rc=new THREE.Raycaster(o,new THREE.Vector3(0,-1,0),0,8);
 const hs=rc.intersectObject(m,true).filter(h=>h.face&&h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.6).map(h=>R.worldToLocal(h.point.clone()).y);const L=[];
 for(const y of hs)if(!L.length||L[L.length-1]-y>.12)L.push(y);return {x:lx,z:lz,L}}
async function pkHouse(){if(typeof home==='undefined'||!home||!home.slots)return;const R=home.group,S={},M={};
 const G=PKH.g=new THREE.Group();G.name='pkFurn';R.add(G);
 for(const s of home.slots){S[s.name]=s;const f=PKF[s.name];if(!f)continue;const w=await pkModel(f[0],f[1]);if(!w)continue;pkFit(w,s,f[2]);
  (s.parent||G).add(w);for(const h of s.hide)h.visible=false;M[s.name]=w;PKH.n++}
 for(const[a,n,sz,at,lev,dx,dz,ry]of PKD){const w=await pkModel(a,n);if(!w)continue;pkSize(w,sz,'max');let p;
  if(Array.isArray(at))p=at;else{const s=S[at],m=M[at];if(!s||!m)continue;const q=pkLevels(m,s,dx,dz),y=q.L[Math.min(lev,q.L.length-1)];if(y==null)continue;p=[q.x,y,q.z];w.rotation.y=s.ry}
  w.position.set(p[0],p[1],p[2]);w.rotation.y+=ry||0;G.add(w)}
 console.log('[pack] Town Hall furniture:',PKH.n,'of',home.slots.length,'slots')}
// pack furniture hides with the rest of the interior while you are outside (qol.js interior LOD)
function pkHouseLod(){if(PKH.g&&typeof LOD!=='undefined'&&LOD.hv!==undefined)PKH.g.visible=!!LOD.hv}

// ---------- kit houses as the planned target (Forest: builders still lay every brick) ----------
// When a home (a 'hall' lot) is chalked out, the kit house it is working toward stands on the site as a faint ghost that
// firms up as the bricks go in. When the last brick is laid the house takes the kit's look: the baked bricks and their
// window glass are put away and the kit model stands in their place. Which kit house is seeded by the site.
const PK_KITH=['000','001','085','086','090','153','226','297'].map(n=>'mega.house.'+n);
function pkGhost(w,o){w.traverse(m=>{if(!m.isMesh)return;if(!m.userData.m0){m.userData.m0=m.material;m.material=m.material.clone();m.material.transparent=true;m.material.depthWrite=false}m.material.opacity=o})}
function pkSolid(w){w.traverse(m=>{if(m.isMesh&&m.userData.m0){m.material.dispose();m.material=m.userData.m0;m.userData.m0=null}})}
function pkClearGlass(L){const r=KR[L.kind]+.6,M=new THREE.Matrix4(),v=new THREE.Vector3(),z=new THREE.Matrix4().makeScale(0,0,0);for(const I of[G,BN]){if(!I)continue;let ch=0;for(let i=0;i<I.count;i++){I.getMatrixAt(i,M);v.setFromMatrixPosition(M);if(Math.hypot(v.x-L.x,v.z-L.z)<r&&v.y>L.y-1){I.setMatrixAt(i,z);ch=1}}if(ch)I.instanceMatrix.needsUpdate=true}}
const PK_KIT_ON=0;// off: the split mega kit houses are untextured slabs that read worse than the bricks (see v28 notes)
async function pkKits(){if(!PK_KIT_ON||PKL.kbusy)return;PKL.kbusy=1;try{for(const L of lots){if(L.kind!=='hall'||L.kitDone)continue;
  if(!L.kitW){const id=PK_KITH[Math.abs(hsh(Math.round(L.x)+','+Math.round(L.z)))%PK_KITH.length],w=await pkGet(id);if(!w)break;const s=w.userData.size,f=2*KR.hall*.82/Math.max(s.x,s.z);w.scale.setScalar(f);
   w.position.set(L.x,L.y,L.z);w.rotation.y=L.rot;scene.add(w);L.kitW=w;L.kit=id;pkGhost(w,.12)}
  if(L.done){pkSolid(L.kitW);if(L.mesh)L.mesh.visible=false;pkClearGlass(L);L.kitDone=1}else pkGhost(L.kitW,.1+.3*Math.min(1,(L.placed||0)/Math.max(1,L.ps.length)))}}finally{PKL.kbusy=0}}

// ---------- trees: Forest's seasonal tree families in place of the cone trees (summer variants for now) ----------
// Each tree keeps its place, size, turn and felling state (stumps when cut, regrowth after three days); the cone
// instances are hidden. One instanced mesh per family part, so 300 trees cost a couple of dozen draw calls.
// The seasons milestone swaps the variant (autumn, leaves_snow, bare...) per family.
var PKT={on:0,fam:[],of:[]};
const PK_TREES=['01','02','03','04','05','07','08','10','11','15'].map(n=>`seasonal.tree.${n}.summer`);
async function pkTrees(){const n=trees.length;if(!n)return;const fams=[];for(const id of PK_TREES){const w=await pkGet(id);if(!w)continue;w.scale.setScalar(1/Math.max(.01,w.userData.size.y));w.updateMatrixWorld(true);
  const parts=[];w.traverse(m=>{if(m.isMesh){const g=m.geometry.clone().applyMatrix4(m.matrixWorld);parts.push(new THREE.InstancedMesh(g,m.material,n))}});for(const I of parts){I.count=0;I.frustumCulled=false;scene.add(I)}fams.push({id,parts,list:[]})}
 if(!fams.length)return;PKT.fam=fams;trees.forEach((t,k)=>{const f=fams[hsh(t.x.toFixed(1)+t.z.toFixed(1))%fams.length];PKT.of[k]=[f,f.list.length];f.list.push(t);t.pk=k});for(const f of fams)for(const I of f.parts)I.count=f.list.length;
 PKT.on=1;TR.visible=false;for(const t of trees)pkTreeSet(t,t.cut?.06:1);let tri=0;for(const f of fams)for(const I of f.parts)tri+=(I.geometry.index?I.geometry.index.count:I.geometry.attributes.position.count)/3*I.count;console.log('[pack] trees',n,'families',fams.length,'triangles',tri|0)}
const _tm=new THREE.Matrix4(),_tq=new THREE.Quaternion(),_tv=new THREE.Vector3(),_ts=new THREE.Vector3();
function pkTreeSet(t,f){const o=PKT.of[t.pk];if(!o)return;const[F,i]=o,h=t.h*1.15*(f<.5?.08:1);_tq.setFromAxisAngle(_py,t.ry);_tm.compose(_tv.set(t.x,t.y-.05,t.z),_tq,_ts.set(h*(f<.5?6:1)*t.s/1.2,h,h*(f<.5?6:1)*t.s/1.2));for(const I of F.parts){I.setMatrixAt(i,_tm);I.instanceMatrix.needsUpdate=true}}

// ---------- worksite yards and the Quiet House: Forest's props in place of bare ground and box furniture (QA 26 Nov) ----------
// Each working place gets a small cluster of the merchant-set and decor pieces that fit its trade, set on free ground a few
// metres off its anchor (so it never sits on the work spot or a worn path) and solid to walkers.
const M_='prop.merchant.set';
// [piece ('@' = merchant-set part, else an id), size, axis, dx, dz, ry, dy]
const PK_YARD={
 mason:[['@Table3',.9,'y',0,0,0],['@Hammer',.32,'max',-.4,.05,.4,.9],['@Saw',.55,'max',.35,-.05,1.2,.9],['@Boxes2',1.1,'max',1.9,.3,.3],['@Barrel2',.95,'y',-1.7,.4,0],['@Bucket2',.35,'y',-1.1,-.7,0],['@SuppliesBag1',.42,'y',2.5,-.9,.6]],
 sawpit:[['@MillTable',1.05,'y',0,0,0],['@MillSaws',1.9,'max',0,1.25,0],['@Barrel3',.95,'y',2.5,0,0],['@SuppliesBox2',.8,'max',-2.5,.2,.3]],
 bakery:[['@Stove',.8,'y',0,0,0],['@Table1',.8,'y',2.3,0,0],['decor.loaf.3',.26,'max',1.8,0,.3,.8],['decor.roll.1',.18,'max',2.2,.15,0,.8],['decor.roll.3',.18,'max',2.45,-.1,0,.8],['decor.sweet_bread.2',.26,'max',2.85,.05,.6,.8],['@Sack1',.62,'y',-1.5,.35,.4],['@Sack1',.55,'y',-1.95,-.35,1.7],['prop.barrel',.9,'y',4,.5,0]],
 mill:[['@Sack1',.62,'y',0,0,0],['@Sack2',.6,'y',.65,.3,1],['@Sack2',.55,'y',.2,.85,2],['@SuppliesBag2',.42,'y',-.7,.25,0],['@Boxes1',1.0,'max',1.7,-.4,.4]],
 fields:[['@Well',2.3,'max',0,0,0],['@Bucket1',.35,'y',1.6,.3,0],['@SuppliesFrok',1.2,'max',-1.7,.5,.9]],
 smith:[['@WeaponRack',1.3,'y',0,0,0],['@Barrel4',.85,'y',-1.6,-.3,0],['mining.PP_Blacksmithing_Sign_03',1.5,'y',1.8,.6,-.4],['@SuppliesBox1',.75,'max',-2.6,.6,.5]]};
const pkThing2=n=>n[0]==='@'?pkPart(M_,n.slice(1)):pkGet(n);
// free ground near (x, z): the first spot on rings of 4 to 9 m whose footprint is clear of buildings and solid ground
const pkClear=(px,pz,r)=>{if(typeof plots!=='undefined')for(const q of plots)if(Math.hypot(q.x-px,q.z-pz)<r+3.5)return 0;if(typeof lots!=='undefined')for(const L of lots)if(Math.hypot(L.x-px,L.z-pz)<r+(typeof KR!=='undefined'&&KR[L.kind]||5)+1)return 0;return 1};
function pkSpot(x,z,r){for(let R0=6;R0<24;R0+=1.5)for(let k=0;k<12;k++){const a=(k*2.4+R0)%6.283,px=x+Math.sin(a)*R0,pz=z+Math.cos(a)*R0;let ok=1;for(let i=0;i<8&&ok;i++){const b=i*.785;if(!pkFree(px+Math.sin(b)*r,pz+Math.cos(b)*r))ok=0}if(ok&&pkFree(px,pz)&&pkClear(px,pz,r))return[px,pz,Math.atan2(x-px,z-pz)]}return null}
async function pkSet(x,z,set,tag){const sp=tag==='smith'?[x,z,0]:pkSpot(x,z,3.2);if(!sp)return;const[cx,cz,ry]=sp,c=Math.cos(ry),sn=Math.sin(ry),y0=hAt(cx,cz);
 for(const[n,h,ax,dx,dz,r,dy]of set){const w=await pkThing2(n);if(!w)continue;pkSize(w,h,ax);const px=cx+dx*c+dz*sn,pz=cz-dx*sn+dz*c;w.position.set(px,(dy?y0+dy:hAt(px,pz)),pz);w.rotation.y=ry+(r||0);scene.add(w);
  if(!dy&&h>.6){const e=Math.max(w.userData.size.x,w.userData.size.z)*w.scale.x/2;if(typeof blk!=='undefined')blk.push({x0:px-e,x1:px+e,z0:pz-e,z1:pz+e,off:false});if(typeof mark==='function')mark(px,pz,e,1)}}
 (PKL.yards||(PKL.yards=[])).push([tag,cx|0,cz|0])}
async function pkYards(){if(typeof MY!=='undefined')await pkSet(MY.x,MY.z,PK_YARD.mason,'mason');if(typeof SP!=='undefined')await pkSet(SP.x,SP.z,PK_YARD.sawpit,'sawpit');
 if(typeof BK!=='undefined')await pkSet(BK.x,BK.z,PK_YARD.bakery,'bakery');if(typeof ML!=='undefined')await pkSet(ML.x,ML.z,PK_YARD.mill,'mill');
 const P=typeof plots!=='undefined'&&plots.length?plots:null;if(P){const x=P.reduce((s,p)=>s+p.x,0)/P.length,z=P.reduce((s,p)=>s+p.z,0)/P.length;await pkSet(x,z,PK_YARD.fields,'fields')}}

// The Quiet House: its table and chairs, bed, larder jars and cellar stores were plain boxes. Each set is swapped only when
// its pack pieces load; the boxes are found by where they stand (quiet.js draws them into the shared instanced mesh H).
function pkHideBoxes(x0,x1,y0,y1,z0,z1){const M=new THREE.Matrix4(),v=new THREE.Vector3(),z=new THREE.Matrix4().makeScale(0,0,0);let n=0;for(let i=0;i<H.count;i++){H.getMatrixAt(i,M);v.setFromMatrixPosition(M);if(v.x>x0&&v.x<x1&&v.y>y0&&v.y<y1&&v.z>z0&&v.z<z1){H.setMatrixAt(i,z);n++}}if(n)H.instanceMatrix.needsUpdate=true;return n}
async function pkQuietSet(list){const got=[];for(const[n,h,ax,x,y,z,ry]of list){const w=await pkThing2(n);if(!w){got.forEach(g=>scene.remove(g));return 0}pkSize(w,h,ax);w.position.set(x,y,z);w.rotation.y=ry||0;got.push(w)}got.forEach(g=>scene.add(g));return 1}
async function pkQuiet(){if(typeof QH==='undefined'||!QH.on||typeof H==='undefined')return;const Y=.1,C=-3.3;
 // table, two chairs, a mug and a roll by the candle
 if(await pkQuietSet([['@Table2',.76,'y',-13.4,Y,-8.45,0],['@Chair2',1.0,'y',-13.4,Y,-9.45,0],['@Chair2',1.0,'y',-13.4,Y,-7.45,Math.PI],['decor.mug.1',.12,'max',-13.0,Y+.74,-8.3,0],['decor.roll.1',.16,'max',-13.9,Y+.74,-8.35,.4],['decor.crystal_ball.1',.2,'max',-12.85,Y+.74,-8.6,0],['decor.book.2',.22,'max',-13.65,Y+.74,-8.7,.3],['decor.book.4',.22,'max',-13.65,Y+.77,-8.7,.9]]))pkHideBoxes(-14.35,-12.45,.25,.95,-9.7,-7.2);
 // Hesper's bed in the north-east corner, head to the north wall
 if(await pkQuietSet([['prop.bed',1.95,'max',-11.8,Y,-10.12,0]]))pkHideBoxes(-12.6,-11.0,.2,1.0,-11.2,-9.5);
 // larder jars on the three shelves (the boards stay)
 const J=['@Pot1','@Vase3','@JarGlass','@Pot2','decor.jug.1','@Pot3','decor.bottle.2','@Cup','@Vase1','decor.jug.3','@Pot','@JarGlass','decor.loaf.3','@Pot1','@Bottle2'],L=[];
 J.forEach((n,i)=>{const y=i/5|0,k=i%5;L.push([n,.28,'y',-13.35+k*.46,[.595,1.155,1.695][y],-5.18,k*.7])});if(await pkQuietSet(L))pkHideBoxes(-13.6,-11.3,.6,1.9,-5.35,-5.05);
 // cellar stores: four barrels, sacks, a tall cask
 if(await pkQuietSet([['@Barrel2',.68,'y',-12.6,C,-8.6,0],['@Barrel3',.68,'y',-12.1,C,-8.6,.5],['@Barrel4',.68,'y',-11.6,C,-8.6,1],['@Barrel5',.68,'y',-11.1,C,-8.6,1.5],['@Sack1',.46,'y',-12.5,C,-6.8,0],['@Sack2',.42,'y',-12.05,C,-6.8,1],['@SuppliesBag2',.4,'y',-11.6,C,-6.8,2],['@Barrel1',.9,'y',-12.5,C,-4.6,0]]))pkHideBoxes(-12.75,-10.9,-3.25,-2.3,-8.85,-4.35);
 PKL.quiet=1}

// ---------- street lamps, mixed by street (Forest 26 Nov) ----------
// lamp() draws a 3 m post into H (0.16 x 3 x 0.16) and a glowing box into G (0.34 x 0.44 x 0.34). The red lantern stands
// (merchant Lamp2) line the main avenue and the temple approaches; everywhere else the plain post stays and one of the
// hanging lanterns (decor.lamp.1) sits on top in place of the box. "Main avenue": the lamp's street is among the most walked
// quarter of lit streets (worn ground within 2 m); "temple approach": within 32 m of the temple lot. A lamp that becomes avenue
// stays avenue. New lamps come with paving, so H and G are scanned from where the last scan stopped.
const PKLAMP={max:420,red:null,lan:null,h0:0,g0:0,L:[],dirty:0};
function pkInst(w){w.updateMatrixWorld(true);const P=[];w.traverse(m=>{if(m.isMesh){const I=new THREE.InstancedMesh(m.geometry.clone().applyMatrix4(m.matrixWorld),m.material,PKLAMP.max);I.count=0;I.frustumCulled=false;scene.add(I);P.push(I)}});return P}
async function pkLampInit(){const a=await pkPart(M_,'Lamp2'),b=await pkGet('decor.lamp.1');if(!a||!b)return;pkSize(a,3.35,'y');pkSize(b,.46,'y');PKLAMP.red=pkInst(a);PKLAMP.lan=pkInst(b);pkLampScan()}
const pkWear=(x,z)=>{if(typeof tread==='undefined'||typeof CJ!=='function')return 0;let m=0;for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const c=CJ(z+dz)*GW+CI(x+dx);if(c>=0&&c<NC&&tread[c]>m)m=tread[c]}return m};
function pkLampScan(){if(!PKLAMP.red||typeof H==='undefined'||typeof G==='undefined')return;const M=new THREE.Matrix4(),v=new THREE.Vector3(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),near=(a,b)=>Math.abs(a-b)<.005,Z=new THREE.Matrix4().makeScale(0,0,0);
 const heads=[];for(let i=PKLAMP.g0;i<G.count;i++){G.getMatrixAt(i,M);M.decompose(v,q,sc);if(near(sc.x,.34)&&near(sc.y,.44)&&near(sc.z,.34))heads.push([i,v.x,v.y,v.z])}PKLAMP.g0=G.count;
 for(let i=PKLAMP.h0;i<H.count;i++){H.getMatrixAt(i,M);M.decompose(v,q,sc);if(!(near(sc.x,.16)&&near(sc.y,3)&&near(sc.z,.16)))continue;const hd=heads.find(h=>Math.abs(h[1]-v.x)<.01&&Math.abs(h[3]-v.z)<.01);if(!hd||PKLAMP.L.length>=PKLAMP.max)continue;
  G.setMatrixAt(hd[0],Z);PKLAMP.L.push({hi:i,hm:M.clone(),x:v.x,y:v.y-1.5,z:v.z,red:0,w:0});PKLAMP.dirty=1;G.instanceMatrix.needsUpdate=true}PKLAMP.h0=H.count;
 const T=typeof lots!=='undefined'?lots.find(l=>l.kind==='temple'):null;for(const l of PKLAMP.L)l.w=pkWear(l.x,l.z);
 const W=PKLAMP.L.map(l=>l.w).filter(w=>w>0).sort((a,b)=>a-b),cut=W.length>=8?W[Math.floor(W.length*.75)]:Infinity;
 for(const l of PKLAMP.L)if(!l.red&&((T&&Math.hypot(l.x-T.x,l.z-T.z)<32)||l.w>0&&l.w>=cut)){l.red=1;PKLAMP.dirty=1}
 if(!PKLAMP.dirty)return;PKLAMP.dirty=0;let r=0,n=0;
 for(const l of PKLAMP.L){const yaw=(l.x*7.3+l.z*3.1)%6.283;if(l.red){H.setMatrixAt(l.hi,Z);M.compose(v.set(l.x,l.y,l.z),q.setFromAxisAngle(_py,yaw),sc.set(1,1,1));for(const I of PKLAMP.red)I.setMatrixAt(r,M);r++}
  else{H.setMatrixAt(l.hi,l.hm);M.compose(v.set(l.x,l.y+3.0,l.z),q.setFromAxisAngle(_py,yaw),sc.set(1,1,1));for(const I of PKLAMP.lan)I.setMatrixAt(n,M);n++}}
 for(const I of PKLAMP.red){I.count=r;I.instanceMatrix.needsUpdate=true}for(const I of PKLAMP.lan){I.count=n;I.instanceMatrix.needsUpdate=true}H.instanceMatrix.needsUpdate=true;PKL.lamps=[r,n]}

// ---------- tools in hand: the mining kit's pickaxe, hammer, axe and saw in place of the stick-and-box tools (A7) ----------
// worksite.js makes a tool hanging down from the hand (grip at 0, head near -0.5); the pack tool is turned head-down to match.
const PK_TOOL={pick:['mining.PP_Pickaxe_Used_04_Iron',.68],mallet:['mining.PP_Hammer_Used_02_Iron',.6],axe:['mining.PP_Axe_Used_07_Iron',.7],saw:['mining.PP_Saw_Used_05_Iron',.62]};
async function pkToolUp(g){if(g.userData.pk||!PK.ok)return;const T=PK_TOOL[g.userData.kind];if(!T)return;g.userData.pk=1;const w=await pkGet(T[0]);if(!w)return;
 if(g.userData.kind==='saw'){pkSize(w,T[1],'max');w.rotation.z=PI/2;w.position.y=-.05}else{pkSize(w,T[1],'y');w.rotation.x=PI;w.position.y=.12}
 for(const c of g.children)if(c.isMesh){c.material=c.material.clone();c.material.visible=false}g.add(w)}
if(typeof wsTool==='function'){const _wsTool=wsTool;wsTool=function(kind){const g=_wsTool(kind);g.userData.kind=kind;(PKL.tools||(PKL.tools=[])).push(g);pkToolUp(g);return g}}

// ---------- ground cover: Forest's mushrooms, flowers, ferns, tufts and small bushes round the trees (A8) ----------
// One instanced mesh per piece part (about 300 instances, 60k triangles; 120 in low-spec), on free ground 1.5 to 4.5 m from
// a tree, off fields, lots and worn paths.
const PK_COVER=[['mushroom.red_spotted_2',.2],['mushroom.cluster_2',.22],['nature.cozy.FernLarge',.45],['nature.cozy.Daisy',.3],['nature.flower.blue_tulip.1',.45],['lowpoly.Flower02',.4],['nature.cozy.GrassTuftA',.35],['nature.cozy.BushRound',.7],['nature.cozy.BushBerries',.75],['lowpoly.Stone02',.35]];
async function pkCover(){if(typeof trees==='undefined'||!trees.length)return;const N=QO.low?120:300,fams=[];
 for(const[id,h]of PK_COVER){const w=await pkGet(id);if(!w)continue;pkSize(w,h,'y');w.updateMatrixWorld(true);const parts=[];w.traverse(m=>{if(m.isMesh){const I=new THREE.InstancedMesh(m.geometry.clone().applyMatrix4(m.matrixWorld),m.material,N);I.count=0;I.frustumCulled=false;parts.push(I)}});fams.push(parts)}
 if(!fams.length)return;const M=new THREE.Matrix4(),q=new THREE.Quaternion(),v=new THREE.Vector3(),sc=new THREE.Vector3(),cnt=fams.map(()=>0);let n=0,k=0;
 const worn=(x,z)=>{try{if(typeof tread!=='undefined'&&tread&&typeof CJ==='function'){const c=CJ(z)*GW+CI(x);return(tread[c]||0)>.5}}catch(e){}return 0};
 while(n<N&&k<N*6){const t=trees[(k*7919)%trees.length],a=k*2.399,r=1.5+((k*37)%30)/10;k++;if(t.cut)continue;const x=t.x+Math.sin(a)*r,z=t.z+Math.cos(a)*r;if(!pkFree(x,z)||!pkClear(x,z,.3)||worn(x,z))continue;
  const f=(k*13)%fams.length,s=.75+((k*17)%10)/20;M.compose(v.set(x,hAt(x,z)-.02,z),q.setFromAxisAngle(_py,a*3),sc.set(s,s,s));for(const I of fams[f]){I.setMatrixAt(cnt[f],M)}cnt[f]++;n++}
 fams.forEach((P,i)=>P.forEach(I=>{I.count=cnt[i];I.instanceMatrix.needsUpdate=true;if(cnt[i])scene.add(I)}));PKL.cover=n;console.log('[pack] ground cover',n)}
