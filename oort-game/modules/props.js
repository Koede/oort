// ---------- props.js: public-domain (CC0) KayKit and Kenney props dress the town, retinted to the Oort palette ----------
// Barrels, crates and sacks by the bakery, mason's yard, sawpit, mill and every Market Ring stall; lumber and stone stacks and
// a crate at each ACTIVE building site (they appear when the site opens and go when it is done); a well and benches on the Green;
// wood fences round the wheat fields; food crates on stall counters; handcarts at the mason's yard and the sites; lantern posts along paved
// paths that have no lamp yet; rocks, stumps, logs and bushes on the hills more than 30 m from any building. Every prop is repeated through InstancedMesh, one draw call per
// prop type (about 38 types, hard cap 40 calls and 150k triangles, enforced in prAdd).
// Placement is seeded from WORLD_SEED and from the lot or site position (prR), never from day numbers. Nothing is placed on a worn
// path (lvA or tread) or a solid cell, and a prop whose cell later wears into a path is retired.
// Licence: the models are KayKit CC0 (oort-assets/cc0), so this module is safe for BOTH builds. If the files are missing the module is inert.
// Where the private pack is on (PK.ok) pack.js already dresses the yards and the stall counters; those spots are skipped here.
// Inlined in the game closure. Reads: THREE, scene, PL, hAt, tread, lvA, solid, blocked, CI, CJ, GW, lots, KR, BZ, BZC, BK, MY, SP, ML, plots, RIV, WORLD_SEED, QO, PK (all optional but THREE, scene, hAt).
// Files: cc0/props/<name>.glb, or <name>.glb.json {"b64":...} when the host rejects .glb (see mkprops.py). Pure loader and tint code below has no game dependency.
const PR={act:0,on:1,base:'cc0/props/',ready:0,loading:0,T:{},tris:0,TRI_MAX:150000,DRAW_MAX:40,pts:[],t:0,sc:0,seed:1,yards:null,green:0,chk:0,n:0,why:''};
// type id -> file, cap. Food crates are heavy (1k to 3k triangles), so they are only used small and few.
const PR_FILES={barrel:['prop.barrel',90],crateAs:['prop.crate_A_small',90],crateAb:['prop.crate_A_big',70],crateBs:['prop.crate_B_small',90],crateBb:['prop.crate_B_big',60],
 crateLong:['prop.crate_long_A',40],crateLongB:['prop.crate_long_B',40],pallet:['prop.pallet',40],sack:['prop.sack',120],lumber:['prop.resource_lumber',50],stone:['prop.resource_stone',50],
 barrow:['prop.wheelbarrow',20],bucket:['prop.bucket_water',40],bucketE:['prop.bucket_empty',40],well:['prop.well',4],bench:['city.bench',16],fence:['fence.fence_wood_straight',560],gate:['fence.fence_wood_straight_gate',40],
 buns:['rest.crate_buns',30],carrots:['rest.crate_carrots',30],lettuce:['rest.crate_lettuce',30],onions:['rest.crate_onions',30],potatoes:['rest.crate_potatoes',30],tomatoes:['rest.crate_tomatoes',30],
 cart:['kenney.cart',30],lantern:['kenney.lantern',40],rockL:['kenney.stone-largeB',70],rockS:['kenney.stone-smallC',90],rockT:['kenney.stone-tallB',60],stump:['kenney.stump-old',60],bush:['kenney.plant-bushLarge',90],bushS:['kenney.plant-bushDetailed',90],log:['kenney.log-large',40],
 ham:['rest.crate_ham',30],cheese:['rest.crate_cheese',30],crateE:['rest.crate',30],bowl:['rest.bowl',30],board:['rest.cuttingboard',30]};
// the Oort palette (visual-bible.md section 2); brass is trim only, so no prop colour maps to it
let PR_CLS='';
const PR_PAL={tim:[.541,.416,.278],lime:[.914,.882,.816],slate:[.549,.525,.627],rust:[.643,.333,.18],terra:[.71,.396,.243],dust:[.812,.773,.682],verd:[.31,.612,.557],ind:[.106,.133,.314]};
// retint one sRGB colour (0..1) from the packs' bright cartoon palette: classify by hue, lightness and saturation, take the palette swatch,
// keep the source's light and dark so painted detail survives. No channel passes .94 (no pure white), no primaries (the swatches are muted).
function prTint(r,g,b){
 const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn,s=d<1e-4?0:d/(1-Math.abs(2*l-1));let h=0;
 if(d>1e-4){h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}
 let B,ref;
 if(s<.16){if(l>.72){B=PR_PAL.lime;ref=.88;PR_CLS='lime'}else{B=PR_PAL.slate;ref=.55;PR_CLS='grey'}}
 else if(h<8||h>=350){B=PR_PAL.rust;ref=.41;PR_CLS='rust'}
 else if(h<36){if(s>.8&&l>.6){B=PR_PAL.terra;ref=.48;PR_CLS='terra'}else{B=PR_PAL.tim;ref=.41;PR_CLS='tim'}}
 else if(h<50){if(l>.6){B=PR_PAL.dust;ref=.73;PR_CLS='dust'}else{B=PR_PAL.tim;ref=.41;PR_CLS='tim'}}
 else if(h<75){if(l>.55){B=PR_PAL.dust;ref=.73;PR_CLS='dust'}else{B=PR_PAL.tim;ref=.41;PR_CLS='tim'}}
 else if(h<180){B=PR_PAL.verd;ref=.46;PR_CLS='verd'}
 else if(h<265){if(l<.3){B=PR_PAL.ind;ref=.2;PR_CLS='ind'}else{B=PR_PAL.slate;ref=.55;PR_CLS='slate'}}
 else{B=PR_PAL.slate;ref=.55;PR_CLS='slate'}
 const k=Math.max(.38,Math.min(1.14,l/ref));let R=B[0]*k,G=B[1]*k,Bl=B[2]*k;const m=Math.max(R,G,Bl);if(m>.94){const f=.94/m;R*=f;G*=f;Bl*=f}
 return[R,G,Bl]}
const PR_IRON=[.29,.28,.376],PR_TIM2=[.476,.366,.245];
const prTim2=(k,y,c)=>k==='slate'||k==='grey'||k==='lime'?PR_TIM2:null;
const prRock=(k,y,c)=>[(c[0]+.549)*.5,(c[1]+.525)*.5,(c[2]+.58)*.5];            // hill stones: slate and limestone mixed, not lavender
const prIron=(k,y,c)=>k==='slate'||k==='grey'?PR_IRON:null;                     // metal bands and legs: dark iron (#4A4860), not lavender
const PR_FIX={barrel:prIron,bucket:prIron,bucketE:prIron,bench:prIron,barrow:prIron,
 crateBs:prTim2,crateBb:prTim2,   // the B crates were lavender: darker timber
 stone:(k,y,c)=>k==='slate'||k==='grey'?[.78,.75,.74]:null,rockL:prRock,rockS:prRock,rockT:prRock,
 cart:(k,y,c)=>k==='lime'||k==='grey'?[.55,.43,.30]:null,lantern:(k,y,c)=>y<.8?PR_IRON:null,bush:(k,y,c)=>k==='verd'?[.36,.52,.38]:null,bushS:(k,y,c)=>k==='verd'?[.36,.52,.38]:null,                                          // stacked blocks: pale limestone with a slate cast
 well:(k,y,c)=>{if(k==='slate'||k==='grey'||k==='lime')return y<.3?PR_PAL.slate:[.914*.96,.882*.96,.816*.96];                  // Moon Limestone, slate only on the shadowed lower course
  if(y>.6&&(k==='terra'||k==='rust'||k==='tim'||k==='dust')){const t=.8+.4*(c[0]+c[1]+c[2])/3;return[PR_PAL.verd[0]*t,PR_PAL.verd[1]*t,PR_PAL.verd[2]*t]}return null}};   // Verdigris roof
// fetch a GLB (raw, or base64 inside <name>.glb.json when the host rejects .glb); null when absent
async function prBytes(name){
 let r=await fetch(PR.base+name+'.glb').catch(()=>null);
 if(r&&r.ok&&!/html|json/.test(r.headers.get('content-type')||''))return r.arrayBuffer();
 r=await fetch(PR.base+name+'.glb.json').catch(()=>null);if(!r||!r.ok)return null;
 const j=await r.json().catch(()=>null);if(!j||!j.b64)return null;const s=atob(j.b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer}
// parse one prop GLB into a single merged, retinted BufferGeometry (node transforms baked in, vertex colours from the atlas via prTint, centred on x and z)
async function prGeo(name,id){
 const buf=await prBytes(name);if(!buf)return null;const dv=new DataView(buf);
 let o=12,J=null,B=0;while(o<buf.byteLength){const len=dv.getUint32(o,true),ty=dv.getUint32(o+4,true);if(ty===0x4E4F534A)J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,o+8,len)));else if(ty===0x004E4942)B=o+8;o+=8+len}
 if(!J)return null;
 const CT={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array},NC={SCALAR:1,VEC2:2,VEC3:3};
 const acc=i=>{const a=J.accessors[i],T=CT[a.componentType],n=NC[a.type],v=J.bufferViews[a.bufferView],st=v.byteStride||0,off=B+(v.byteOffset||0)+(a.byteOffset||0);
  if(!st||st===n*T.BYTES_PER_ELEMENT)return new T(buf.slice(off,off+a.count*n*T.BYTES_PER_ELEMENT));
  const out=new T(a.count*n),E=T.BYTES_PER_ELEMENT;for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){const q=off+k*st+c*E;out[k*n+c]=T===Float32Array?dv.getFloat32(q,true):T===Uint16Array?dv.getUint16(q,true):T===Uint32Array?dv.getUint32(q,true):dv.getUint8(q)}return out};
 // the atlas, read once into pixels
 const tex={};const px=async ti=>{if(tex[ti])return tex[ti];const im=J.images[J.textures[ti].source],v=J.bufferViews[im.bufferView];
  try{const bm=await createImageBitmap(new Blob([new Uint8Array(buf,B+(v.byteOffset||0),v.byteLength)],{type:im.mimeType||'image/png'})),c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const x=c.getContext('2d');x.drawImage(bm,0,0);return tex[ti]={w:c.width,h:c.height,d:x.getImageData(0,0,c.width,c.height).data}}catch(e){return tex[ti]={w:0}}};
 const P=[],N=[],C=[],I=[],K=[];let vo=0;const M=new THREE.Matrix4(),Q=new THREE.Matrix4(),NM=new THREE.Matrix3(),v3=new THREE.Vector3();
 const walk=async(ni,pm)=>{const n=J.nodes[ni];const m=n.matrix?new THREE.Matrix4().fromArray(n.matrix):new THREE.Matrix4().compose(new THREE.Vector3().fromArray(n.translation||[0,0,0]),new THREE.Quaternion().fromArray(n.rotation||[0,0,0,1]),new THREE.Vector3().fromArray(n.scale||[1,1,1]));
  const W=new THREE.Matrix4().multiplyMatrices(pm,m);
  if(n.mesh!=null)for(const pr of J.meshes[n.mesh].primitives){const A=pr.attributes,pos=acc(A.POSITION),nor=A.NORMAL!=null?acc(A.NORMAL):null,uv=A.TEXCOORD_0!=null?acc(A.TEXCOORD_0):null,mat=pr.material!=null?J.materials[pr.material]:null,pb=mat&&mat.pbrMetallicRoughness||{},f=pb.baseColorFactor||[1,1,1,1];
   const at=pb.baseColorTexture?await px(pb.baseColorTexture.index):null;NM.getNormalMatrix(W);const cnt=pos.length/3;
   for(let i=0;i<cnt;i++){v3.set(pos[i*3],pos[i*3+1],pos[i*3+2]).applyMatrix4(W);P.push(v3.x,v3.y,v3.z);
    if(nor){v3.set(nor[i*3],nor[i*3+1],nor[i*3+2]).applyMatrix3(NM).normalize();N.push(v3.x,v3.y,v3.z)}else N.push(0,1,0);
    let r=f[0],g=f[1],b=f[2];if(at&&at.w&&uv){const u=uv[i*2]-Math.floor(uv[i*2]),w=uv[i*2+1]-Math.floor(uv[i*2+1]),q=((Math.min(at.h-1,Math.floor(w*at.h))*at.w)+Math.min(at.w-1,Math.floor(u*at.w)))*4;r*=at.d[q]/255;g*=at.d[q+1]/255;b*=at.d[q+2]/255}
    const c=prTint(r,g,b);C.push(c[0],c[1],c[2]);K.push(PR_CLS)}
   if(pr.indices!=null){const ix=acc(pr.indices);for(let i=0;i<ix.length;i++)I.push(ix[i]+vo)}else for(let i=0;i<cnt;i++)I.push(vo+i);vo+=cnt}
  for(const c of n.children||[])await walk(c,W)};
 for(const r of J.scenes[J.scene||0].nodes)await walk(r,M.identity());
 // centre on x and z (props are authored off-centre in places); y stays as modelled so the base sits on the ground
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<P.length;i+=3){x0=Math.min(x0,P[i]);x1=Math.max(x1,P[i]);z0=Math.min(z0,P[i+2]);z1=Math.max(z1,P[i+2])}
 const cx=(x0+x1)/2,cz=(z0+z1)/2;for(let i=0;i<P.length;i+=3){P[i]-=cx;P[i+2]-=cz}
 // per-prop colour corrections (visual-bible): iron hoops, limestone well, Verdigris roofs; K holds each vertex's palette class
 let H=0;for(let i=1;i<P.length;i+=3)H=Math.max(H,P[i]);const fx=PR_FIX[id];if(fx)for(let i=0;i<K.length;i++){const c=fx(K[i],P[i*3+1]/Math.max(.01,H),[C[i*3],C[i*3+1],C[i*3+2]]);if(c){C[i*3]=c[0];C[i*3+1]=c[1];C[i*3+2]=c[2]}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeBoundingBox();g.userData.tris=I.length/3;return g}
// ---------- instancing: one InstancedMesh per prop type, slots reused ----------
const prR=(a,b,c)=>{let h=(Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul((c|0)+PR.seed,2246822519))>>>0;h=Math.imul(h^h>>>13,1274126177)>>>0;h=Math.imul(h^h>>>15,2246822519)>>>0;return((h^h>>>16)>>>0)/4294967296};
function prMeshes(){
 PR.mat=new THREE.MeshLambertMaterial({vertexColors:true,color:0xd4d0cc});PR.m4=new THREE.Matrix4();PR.qa=new THREE.Quaternion();PR.ea=new THREE.Euler();PR.pa=new THREE.Vector3();PR.sa=new THREE.Vector3();PR.zero=new THREE.Matrix4().makeScale(0,0,0)}
function prType(id){const t=PR.T[id];return t&&t.ok?t:null}
function prAdd(id,x,z,ry,o){const t=prType(id);if(!t)return null;o=o||{};
 if(PR.tris+t.tris>PR.TRI_MAX)return null;
 if(!t.used&&PR.act>=PR.DRAW_MAX)return null;                                   // one draw call per type in use, never more than 40
 let i;if(t.free.length)i=t.free.pop();else{if(t.top>=t.cap)return null;i=t.top++}
 if(!t.used){t.used=1;PR.act++}
 const sc=o.sc||1;let y,pitch=o.pitch||0;
 if(id==='fence'||id==='gate'){ // a fence run follows the slope: tilt it to the ground at both ends
  const half=t.d*.5*sc*(o.sz||1),dx=Math.sin(ry||0)*half,dz=Math.cos(ry||0)*half,hA=hAt(x-dx,z-dz),hB=hAt(x+dx,z+dz);pitch=Math.atan2(hA-hB,2*half);y=Math.min((hA+hB)/2,Math.min(hA,hB)+.12)-.03}
 else y=o.y!=null?o.y:prGround(x,z,Math.max(t.w,t.d)*.5*sc);
 y+=o.dy||0;
 PR.ea.set(pitch,ry||0,0,'YXZ');PR.qa.setFromEuler(PR.ea);PR.m4.compose(PR.pa.set(x,y,z),PR.qa,PR.sa.set(sc*(o.sx||1),sc,sc*(o.sz||1)));
 t.im.setMatrixAt(i,PR.m4);t.im.count=t.top;t.im.instanceMatrix.needsUpdate=true;t.im.visible=true;PR.tris+=t.tris;
 const h={id,i,x,z,tr:t.tris,r:t.r*sc,wear:o.wear!==false};return h}
function prDel(h){if(!h||h.gone)return;h.gone=1;const t=PR.T[h.id];t.im.setMatrixAt(h.i,PR.zero);t.im.instanceMatrix.needsUpdate=true;t.free.push(h.i);PR.tris-=h.tr;
 const k=PR.pts.indexOf(h);if(k>=0)PR.pts.splice(k,1)}
// lowest ground under a prop's footprint, so nothing floats on a slope
// lowest ground under the footprint (centre and eight points round it), so nothing floats on a slope; the base sinks 3 cm
function prGround(x,z,r){r=Math.min(1.8,r||.4)*.9;let y=hAt(x,z);for(let k=0;k<8;k++){const a=k*.7854;y=Math.min(y,hAt(x+Math.sin(a)*r,z+Math.cos(a)*r))}return y-.03}
// ---------- where a prop may stand ----------
function prRiver(x,z){const R=typeof RIV!=='undefined'?RIV:[];let d=1e9;for(let k=0;k<R.length-1;k++){const ax=R[k][0],az=R[k][1],bx=R[k+1][0]-ax,bz=R[k+1][1]-az,t=Math.max(0,Math.min(1,((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz))),dx=x-ax-bx*t,dz=z-az-bz*t;d=Math.min(d,Math.hypot(dx,dz))}return d}
// ok at (x,z): in the map, off paths (lvA and tread), not a solid or blocked cell, gentle ground, off the river bed, not on the cliff-lip promenade
function prOk(x,z,r,lax){
 if(z>-2.5||z<-228||x<-168||x>168)return 0;
 const c=CJ(z)*GW+CI(x);if(c<0||c>=GW*115)return 0;
 if(solid[c]&1||lvA[c]||tread[c]>3)return 0;
 if(typeof blocked==='function'&&blocked(x,z))return 0;
 if(z>-10&&z<-3.5)return 0;
 const h=hAt(x,z);if(Math.abs(hAt(x+1.2,z)-h)+Math.abs(hAt(x,z+1.2)-h)>(lax?3.2:1.1))return 0;
 if(prRiver(x,z)<3.6)return 0;
 return 1}
// not on top of another prop or on the ground of a stall
function prClear(x,z,r){for(const p of PR.pts)if(Math.hypot(p.x-x,p.z-z)<p.r+r+.12)return 0;if(typeof BZ!=='undefined')for(const s of BZ.stalls)if(Math.hypot(s.x-x,s.z-z)<2.2+r)return 0;return 1}
// try up to 14 spots around (cx,cz) and place one prop; returns its handle or null. a0/spread aim the search (radians), seeded by key
// Kenney models are toy sized, so they take a default scale when the caller gives none
const PR_SC={cart:1.5,lantern:1.75,rockL:3.4,rockS:3.2,rockT:3.2,stump:2.7,bush:3.4,bushS:3.2,log:3};
function prPlace(id,cx,cz,rmin,rmax,a0,spread,key,o,avoid){const t=prType(id);if(!t)return null;o=Object.assign({},o||{});if(o.sc==null&&PR_SC[id])o.sc=PR_SC[id];const r=t.r*(o.sc||1);
 for(let k=0;k<14;k++){const a=a0+(prR(key,k,11)-.5)*spread,d=rmin+prR(key,k,12)*(rmax-rmin),x=cx+Math.sin(a)*d,z=cz+Math.cos(a)*d;
  if(avoid&&avoid.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]))continue;
  if(!prOk(x,z)||!prClear(x,z,r))continue;
  const ry=o.ry!=null?o.ry:prR(key,k,13)*6.2832,h=prAdd(id,x,z,ry,o);if(h)PR.pts.push(h);return h}
 return null}
// ---------- loading ----------
async function prLoad(){if(PR.loading)return;PR.loading=1;prMeshes();let ok=0;const ids=Object.keys(PR_FILES);
 // all files at once (the page is busy rendering, so one at a time would take a minute); dressing waits for the whole set
 const G=await Promise.all(ids.map(id=>prGeo(PR_FILES[id][0],id).catch(e=>{console.log('[props] '+PR_FILES[id][0]+' failed: '+e.message);return null})));
 ids.forEach((id,k)=>{const cap=PR_FILES[id][1],g=G[k],t=PR.T[id]={ok:0,cap,top:0,free:[]};if(!g)return;
  const im=new THREE.InstancedMesh(g,PR.mat,cap);im.count=0;im.frustumCulled=false;im.matrixAutoUpdate=false;im.visible=false;im.name='props.'+id;scene.add(im);
  const b=g.boundingBox;Object.assign(t,{ok:1,im,tris:g.userData.tris,r:Math.max(b.max.x-b.min.x,b.max.z-b.min.z)/2,h:b.max.y,w:b.max.x-b.min.x,d:b.max.z-b.min.z});ok++});
 PR.n=ok;PR.ready=ok>0;PR.t0=performance.now();PR.why=ok?'':'no cc0 prop files found beside the page (cc0/props/*.glb or *.glb.json)';
 if(ok)console.log('[props] '+ok+'/'+ids.length+' CC0 prop types loaded')}
// ---------- dressing ----------
const PR_YARD={ // type, how many, min and max distance from the yard centre, optional stack-on-top of the previous prop of the same slot
 bakery:[['sack',3,3.6,6.2],['barrel',2,4,7],['crateAs',2,3.8,6.5],['crateAb',1,4.5,7,'buns'],['bucketE',1,3.6,6],['crateBs',1,4.2,7]],
 mason:[['stone',2,4.5,8],['crateAb',1,4.5,8,'crateBs'],['pallet',1,5,8.5,'crateAs'],['barrow',1,4.5,8],['cart',1,5,8.5],['barrel',1,4.5,8],['bucket',1,4,7]],
 sawpit:[['lumber',2,4.5,8.5],['crateLong',1,4.5,8],['pallet',1,5,8.5,'crateBs'],['barrel',1,4.5,8],['barrow',1,4.5,8],['sack',1,4.5,8]],
 mill:[['sack',4,3.4,6],['crateAs',1,3.8,6.5],['barrow',1,4,7],['barrel',1,4,7]]};
function prYard(kind,o){if(!o||typeof o.x!=='number')return[];const cx=o.x+(kind==='bakery'?1:0),cz=o.z+(kind==='bakery'?.4:0),key=Math.round(cx*3)+Math.round(cz*7),out=[],ax=prR(key,1,1)*6.28;
 const avoid=[];for(const n of['r','a','l','b'])if(o[n]&&typeof o[n].x==='number')avoid.push([o[n].x,o[n].z,2.8]);if(kind==='mason'||kind==='sawpit'){avoid.push([o.x-4.4,o.z+2.3,3],[o.x+4.4,o.z+2.3,3])}
 let s=0;for(const[id,n,r0,r1,top]of PR_YARD[kind]){for(let k=0;k<n;k++,s++){const h=prPlace(id,cx,cz,r0,r1,ax+s*1.9,1.5,key*7+s,{},avoid);if(h&&top){const t=PR.T[id],t2=prType(top);if(t2){const y=hAt(h.x,h.z)+t.h*(h.r/t.r)-.02,hh=prAdd(top,h.x,h.z,prR(key,s,14)*6.28,{y,sc:top==='buns'?.9:1});if(hh)out.push(hh)}}if(h)out.push(h)}}
 return out}
// lumber and stone at an active site, beside its material pile, leaning away from the building
function prSite(L){const px=L.sx!=null?L.sx:L.x+6,pz=L.sz!=null?L.sz:L.z,key=Math.round(L.x)*31+Math.round(L.z)*17,a0=Math.atan2(px-L.x,pz-L.z),out=[],avoid=[[L.x,L.z,(KR[L.kind]||5)+1.5]];
 const want=[['lumber',1+(prR(key,1,2)>.55?1:0)],['stone',1+(prR(key,2,2)>.5?1:0)],['crateAb',1],['cart',1],['barrel',prR(key,3,2)>.4?1:0],['sack',prR(key,4,2)>.5?1:0],['crateBs',prR(key,5,2)>.5?1:0]];let s=0;
 for(const[id,n]of want)for(let k=0;k<n;k++,s++){const h=prPlace(id,px,pz,2.6,5.4,a0,2.6,key*5+s,{ry:id==='lumber'||id==='stone'?a0+(prR(key,s,3)-.5)*1.3:undefined},avoid);if(h)out.push(h)}
 return out}
// the Green: a well on the open grass at the edge of the plaza and benches facing the basin
function prGreen(){const C=typeof BZC!=='undefined'?BZC:{x:0,z:-66},key=Math.round(C.x)+Math.round(C.z)*3,a0=prR(key,1,5)*6.28,out=[];
 if(prType('well')){let best=null;for(let k=0;k<28&&!best;k++){const a=a0+k*.2244*(k%2?1:-1),d=9.4+prR(key,k,6)*2.2,x=C.x+Math.sin(a)*d,z=C.z+Math.cos(a)*d;if(prOk(x,z)&&prClear(x,z,1.2)){const h=prAdd('well',x,z,a+3.14159,{});if(h){PR.pts.push(h);out.push(h);best=[x,z,a]}}}
  if(best){const b=prPlace('bucket',best[0],best[1],1.7,2.3,best[2]+.9,1.2,key+3,{});if(b)out.push(b)}}
 if(prType('bench')){const n=3+(prR(key,9,6)>.5?1:0);for(let k=0;k<n;k++){for(let j=0;j<12;j++){const a=a0+2.1+k*(6.28/n)+(j%2?1:-1)*(j>>1)*.14+(prR(key,k,7)-.5)*.3,d=6.9+prR(key,k,8)*.5,x=C.x+Math.sin(a)*d,z=C.z+Math.cos(a)*d;
   if(prOk(x,z)&&prClear(x,z,.9)){const h=prAdd('bench',x,z,Math.atan2(C.x-x,C.z-z),{sc:1.3});if(h){PR.pts.push(h);out.push(h)}break}}}}
 return out}
// wood fence round a wheat field with a gate on one side; segments over a worn path are left out, so the fence opens where people actually cross
function prField(p){const key=Math.round(p.x)*13+Math.round(p.z)*5,hx=6.3,hz=5.6,L=2.31,out=[],gs=Math.floor(prR(key,1,9)*4),sides=[[0,-hz,hx*2,0],[0,hz,hx*2,0],[-hx,0,hz*2,1],[hx,0,hz*2,1]];
 sides.forEach(([ox,oz,len,alongZ],si)=>{const n=Math.max(1,Math.round(len/L)),k=len/n/L;for(let q=0;q<n;q++){const u=-len/2+(q+.5)*len/n,x=p.x+ox+(alongZ?0:u),z=p.z+oz+(alongZ?u:0);
   if(!prOk(x,z)||!prType('fence'))continue;const gate=si===gs&&q===(n>>1)&&prType('gate');
   // the model runs along z: rotate a quarter turn for the sides that run along x
   const h=prAdd(gate?'gate':'fence',x,z,alongZ?0:Math.PI/2,{sz:k,wear:true});if(h)out.push(h)}});return out}
// food crates and goods on a stall counter, a barrel or sack beside it
const PR_COUNTER={'Bread and loaves':['buns','board'],'Grain and flour':['sack','potatoes'],'Carved stone':['stone','bowl'],'Timberware':['bowl','board']};
const PR_FOOD=['carrots','lettuce','onions','potatoes','tomatoes','cheese','ham'];
function prStall(s){const cs=Math.cos(s.ry),sn=Math.sin(s.ry),P=(u,v)=>[s.x+u*cs+v*sn,s.z-u*sn+v*cs],key=Math.round(s.x*2)*19+Math.round(s.z*2)*7,out=[],y=hAt(s.x,s.z);
 const slots=[-.67,-.01,.65],set=PR_COUNTER[s.T]||[PR_FOOD[Math.floor(prR(key,1,4)*PR_FOOD.length)],PR_FOOD[Math.floor(prR(key,2,4)*PR_FOOD.length)]];
 set.forEach((id,i)=>{if(!prType(id))return;const sl=i===0?slots[prR(key,3,4)>.5?0:2]:slots[1],[x,z]=P(sl,.5),sc=id==='sack'?.5:id==='stone'?.3:id==='bowl'?.75:id==='board'?.5:.4,h=prAdd(id,x,z,s.ry+(prR(key,i,5)-.5)*.5,{y:y+1,sc,wear:false});if(h)out.push(h)});
 for(const[u,v,j]of[[1.95,.3,1],[-1.95,.4,2]]){if(j===2&&prR(key,6,4)>.55)continue;const[x,z]=P(u,v);if(!prOk(x,z))continue;const id=['barrel','sack','crateBs','crateAs'][Math.floor(prR(key,j,4)*4)],t=prType(id);if(!t||!prClear(x,z,t.r))continue;
  const h=prAdd(id,x,z,s.ry+prR(key,j,6)*6.28,{});if(h){PR.pts.push(h);out.push(h)}}
 return out}
// ---------- lantern posts on paved paths, and the hill scatter ----------
// props.py hooks lamp(x,z) so every lamp the game already stands is remembered here (window, because lamps are placed before this module runs)
function prLamp(x,z){(window.__prLamps||(window.__prLamps=[])).push([x,z])}
// a Kenney lantern post at the edge of a paved path where no lamp stands within 12 m (seeded per path cell, at most 26)
function prLanterns(){if(!prType('lantern')||typeof paved==='undefined')return;const A=PR.lan||(PR.lan=[]),L=window.__prLamps||[];
 for(let c=0;c<GW*115&&A.length<26;c++){if(!paved[c]||lvA[c]<2||prR(c,PR.seed,21)>.05)continue;
  const i=c%GW,j=(c/GW)|0,x0=wx(i),z0=wz(j);
  for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=c+dx+dz*GW;if(n<0||n>=GW*115||lvA[n]||solid[n]&1)continue;
   const x=x0+dx*1.7,z=z0+dz*1.7;if(L.some(q=>Math.hypot(q[0]-x,q[1]-z)<12)||A.some(q=>Math.hypot(q.x-x,q.z-z)<14)||!prOk(x,z)||!prClear(x,z,.3))continue;
   const h=prAdd('lantern',x,z,prR(c,3,22)*6.28,{sc:PR_SC.lantern,wear:false});if(h){PR.pts.push(h);A.push(h)}break}}}
// the built town as circles [x,z,r], for the 30 m rule on the hills
function prTown(){const A=[[10,-16,7]];if(typeof BZC!=='undefined')A.push([BZC.x,BZC.z,14]);for(const o of[typeof MY!=='undefined'&&MY,typeof BK!=='undefined'&&BK,typeof SP!=='undefined'&&SP,typeof ML!=='undefined'&&ML,typeof QW!=='undefined'&&QW])if(o&&typeof o.x==='number')A.push([o.x,o.z,6]);
 if(typeof lots!=='undefined')for(const L of lots)if(L.active||L.done)A.push([L.x,L.z,(KR[L.kind]||5)+1]);if(typeof plots!=='undefined')for(const p of plots)A.push([p.x,p.z,7]);return A}
const prTownD=(A,x,z)=>{let d=1e9;for(const a of A)d=Math.min(d,Math.hypot(a[0]-x,a[1]-z)-a[2]);return d};
// rocks, stumps, logs and bushes on the open hills, more than 30 m from any building: a hash per 11 m cell (same every visit, different per seed), instanced
function prWild(){const out=[],T=prTown();
 for(let iz=-20;iz<=-1;iz++)for(let ix=-15;ix<=15;ix++){if(prR(ix,iz,31)>.5)continue;
  const x=(ix+prR(ix,iz,32))*11,z=(iz+prR(ix,iz,33))*11;if(prTownD(T,x,z)<30)continue;
  const r=prR(ix,iz,34),id=r<.2?'rockL':r<.34?'rockT':r<.5?'rockS':r<.64?'stump':r<.74?'log':r<.9?'bush':'bushS',t=prType(id);
  if(!t||!prOk(x,z,0,true)||!prClear(x,z,t.r*1.5))continue;
  const h=prAdd(id,x,z,prR(ix,iz,36)*6.28,{sc:PR_SC[id]*(.75+.7*prR(ix,iz,35)),wear:true});if(h){h.wild=1;PR.pts.push(h);out.push(h)}}
 return out}
// ---------- per-frame ----------
const prWait=()=>performance.now()-PR.t0>3000; // real seconds, so a slow frame rate cannot stall it; gives pack.js time to announce itself first
const prPk=()=>typeof PK!=='undefined'&&PK&&PK.ok;
function prRefresh(){
 const pk=prPk();
 // private pack on: it dresses the yards and stall counters itself, so drop ours
 if(pk&&PR.yards){for(const k in PR.yards)for(const h of PR.yards[k])prDel(h);PR.yards=null;PR.skipYards=1}
 if(!PR.green){PR.green=prGreen();}
 if(!PR.skipYards&&!pk&&!PR.yards&&prWait()){PR.yards={};const Y={bakery:typeof BK!=='undefined'?BK:null,mason:typeof MY!=='undefined'?MY:null,sawpit:typeof SP!=='undefined'?SP:null,mill:typeof ML!=='undefined'?ML:null};for(const k in Y)PR.yards[k]=prYard(k,Y[k])}
 // building sites: stacks while the site is active
 if(typeof lots!=='undefined'){for(const L of lots){if(L.active&&!L.done&&!L.prp)L.prp=prSite(L);else if((L.done||!L.active)&&L.prp){for(const h of L.prp)prDel(h);L.prp=null}}}
 // wheat fields
 if(typeof plots!=='undefined')for(const p of plots)if(!p.prp)p.prp=prField(p);
 // stalls
 if(!pk&&typeof BZ!=='undefined'&&prWait())for(const s of BZ.stalls)if(!s.prp)s.prp=prStall(s);
 if(!PR.wild&&prWait())PR.wild=prWild();
 if(prWait()&&performance.now()-(PR.lt||0)>5000){PR.lt=performance.now();prLanterns()}
 // sites that are gone from the lot list (a reload) cannot linger: lots own their handles, nothing else to sweep
}
// retire props whose cell has since worn into a path (a few per call)
function prWear(){const all=[];if(PR.yards)for(const k in PR.yards)for(const h of PR.yards[k])all.push(h);if(typeof lots!=='undefined')for(const L of lots)if(L.prp)for(const h of L.prp)all.push(h);if(typeof plots!=='undefined')for(const p of plots)if(p.prp)for(const h of p.prp)all.push(h);
 if(PR.wild){const T=prTown();for(const h of PR.wild)if(!h.gone&&prTownD(T,h.x,h.z)<30)prDel(h);for(const h of PR.wild)if(!h.gone)all.push(h)}
 if(!all.length)return;for(let n=0;n<40;n++){const h=all[PR.chk++%all.length];if(h.gone||!h.wear)continue;const c=CJ(h.z)*GW+CI(h.x);if(lvA[c]||tread[c]>7)prDel(h)}}
function prInit(){PR.seed=(typeof WORLD_SEED==='number'?WORLD_SEED:1)|0;prLoad();return true}
function prTick(dt){if(!PR.on||!PR.ready)return;PR.t+=dt;PR.sc+=dt;const ins=typeof PL!=='undefined'&&PL.y<-2;for(const id in PR.T){const t=PR.T[id];if(t.ok)t.im.visible=!ins&&t.top>0}
 if(PR.sc>.6){PR.sc=0;prRefresh()}if(Math.floor(PR.t*.4)!==Math.floor((PR.t-dt)*.4))prWear()}
window.__props={PR,tint:prTint,add:prAdd,del:prDel,ok:prOk,refresh:prRefresh,stats:()=>({types:PR.n,drawCalls:PR.act,triangles:PR.tris,pts:PR.pts.length})};
