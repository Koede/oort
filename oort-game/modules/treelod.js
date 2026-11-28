// ---------- treelod.js: far trees as crossed-quad impostors baked from the real tree models (Make far trees cheap) ----------
// Extends modules/seasons.js (its tree LOD already splits near and far at SZ.LOD_TREE). Far trees used to be a 50-triangle
// proxy per tree. Now every tree beyond the LOD radius is TWO crossed quads (4 triangles) that show a picture of its own
// model: each pack variant (family x season) is rendered once into a small atlas on first use, then instanced.
// Packed (private) build only. The shareable build keeps its cone trees (12 triangles each, 320 of them), which are already cheap.
// Felling and regrowth stay in sync because seasons.js polls t.cut each tick: a felled tree is hidden at range, a regrown one returns.
// Season changes bake the new variant tiles over a few frames (2 per frame); a tree shows its old picture until then.
// Inlined in the game closure right after seasons.js. Reads: THREE, R (renderer), SZ and the szHash/szCol helpers, pkGet, OORT.
// Cost: 1 draw call for every far tree, one 2048x1024 atlas (8 MB with mips), at most 128 tiles of 128 px, 4 triangles a tree.
// Debug handle: window.__tl ({T tiles, B bucket, stats()}). Tuning: TLOD.CELL (128) and SZ.LOD_TREE (60, set in seasons.js).
const TLOD={OFF:1,on:0,B:null,tiles:{},q:[],n:0,busy:0,CELL:128,PAD:4,AW:2048,AH:1024,per:2,rt:null,sc:null,cam:null,g:null,baked:0,ms:0,fail:0,bm:new Map()};
const _tlM=new THREE.Matrix4(),_tlV=new THREE.Vector3(),_tlW=new THREE.Color(1,1,1),_tlG=new THREE.Color(0x9fd37a);

// two unit squares crossed at 90 degrees, standing on y=0, centred on the trunk; up normals so the lighting matches the ground
function tlGeo(cap){const P=[],U=[],N=[],C=[],I=[];
  [0,Math.PI/2].forEach((a,q)=>{const c=Math.cos(a)*.5,s=Math.sin(a)*.5,b=q*4;
    P.push(-c,0,s, c,0,-s, c,1,-s, -c,1,s);U.push(0,0,1,0,1,1,0,1);for(let i=0;i<4;i++)N.push(0,1,0);C.push(.7,.7,.7,.7,.7,.7,1,1,1,1,1,1);I.push(b,b+1,b+2,b,b+2,b+3)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
  g.setAttribute('aT',new THREE.InstancedBufferAttribute(new Float32Array(cap*2),2));return g}

function tlSetup(){const T=TLOD;if(T.rt||typeof R==='undefined'||!THREE.WebGLRenderTarget)return !!T.rt;
  T.rt=new THREE.WebGLRenderTarget(T.AW,T.AH,{minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,generateMipmaps:true,depthBuffer:true,stencilBuffer:false});
  T.sc=new THREE.Scene();T.cam=new THREE.OrthographicCamera(-.5,.5,1,0,.1,60);T.cam.position.set(0,0,20);return true}

function tlMat(){const T=TLOD,UW=(T.CELL-2*T.PAD)/T.AW,UH=(T.CELL-2*T.PAD)/T.AH;
  const m=new THREE.MeshLambertMaterial({map:T.rt.texture,vertexColors:true,alphaTest:.4,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('( gl_FrontFacing ) ? vLightFront : vLightBack','vLightFront').replace('( gl_FrontFacing ) ? vIndirectFront : vIndirectBack','vIndirectFront');
    sh.vertexShader='attribute vec2 aT;\n'+sh.vertexShader.replace('#include <uv_vertex>','vUv=aT+uv*vec2('+UW.toFixed(6)+','+UH.toFixed(6)+');')};
  m.customProgramCacheKey=()=>'treelod';return m}

// the bucket the seasons LOD files every far tree into (seasons.js szProxy('proxy.tree') returns it)
function tlProxy(){const T=TLOD;if(T.B)return T.B;if(T.OFF)return null;   // 27 Nov: Forest, the far impostor trees look terrible; TLOD.OFF=1 keeps them off (set 0 to bring them back)
  if(!SZ.packed||!tlSetup())return null;
  const cap=Math.max(1,SZ.items.length),I=new THREE.InstancedMesh(tlGeo(cap),tlMat(),cap);I.count=0;I.frustumCulled=false;I.instanceColor=new THREE.BufferAttribute(new Float32Array(cap*3),3);scene.add(I);
  T.B=SZ.B['proxy.tree']={kind:'proxy',ready:1,dead:0,parts:[I],items:[],write:tlWrite};T.on=1;return T.B}

function tlTile(id){const T=TLOD;let t=T.tiles[id];if(!t){t=T.tiles[id]={id,st:0,idx:-1,u:0,v:0,L:1};T.q.push(t)}return t}

function tlWrite(B){const I=B.parts[0],n=Math.min(B.items.length,I.instanceMatrix.count),A=I.geometry.attributes.aT.array;
  for(let i=0;i<n;i++){const it=B.items[i],k=it.rk||'',tint=k.indexOf('|g')>0;let T=k?tlTile(k.split('|')[0]):null;
    if(T&&T.st===1)it._tl=T;else T=it._tl&&it._tl.st===1?it._tl:null;                       // a tile still baking: keep the last picture, or hide
    if(!T||it.cut){_tlM.makeScale(0,0,0).setPosition(it.t.x,it.t.y,it.t.z);A[i*2]=A[i*2+1]=0}
    else{_tlM.copy(it.m).scale(_tlV.set(T.L,T.L,T.L));A[i*2]=T.u;A[i*2+1]=T.v}
    I.setMatrixAt(i,_tlM);I.setColorAt(i,tint?_tlG:_tlW)}
  I.count=n;I.instanceMatrix.needsUpdate=true;I.instanceColor.needsUpdate=true;I.geometry.attributes.aT.needsUpdate=true}

// render one pack variant, unit height, into its atlas cell: albedo only (the runtime material lights it like the ground)
function tlBake(t,w){const T=TLOD,s=w.userData.size,a=Math.max(s.x,s.z)/Math.max(.01,s.y),L=Math.max(1,a)*1.04,per=T.AW/T.CELL,idx=T.n;
  if(idx>=per*(T.AH/T.CELL)){t.st=2;T.fail++;return}
  const cx=(idx%per)*T.CELL,cy=Math.floor(idx/per)*T.CELL,sc=T.sc;
  w.updateMatrixWorld(true);const made=[];
  w.traverse(m=>{if(!m.isMesh)return;const sm=Array.isArray(m.material)?m.material[0]:m.material;let bm=T.bm.get(sm);
    if(!bm){bm=new THREE.MeshBasicMaterial({map:sm.map||null,color:sm.color?sm.color.clone():new THREE.Color(1,1,1),vertexColors:!!sm.vertexColors,side:THREE.DoubleSide,alphaTest:(sm.transparent||sm.alphaTest)?Math.max(.3,sm.alphaTest||0):0});T.bm.set(sm,bm)}
    const q=new THREE.Mesh(m.geometry,bm);q.matrixAutoUpdate=false;q.matrix.copy(m.matrixWorld);q.frustumCulled=false;sc.add(q);made.push(q)});
  const cam=T.cam;cam.left=-L/2;cam.right=L/2;cam.top=L;cam.bottom=0;cam.updateProjectionMatrix();
  const m=/seasonal\.tree\.\d+\.([a-z_]+)/.exec(t.id),bg=szCol(m?m[1]:'summer'),
    prev=R.getRenderTarget(),pc=R.getClearColor(new THREE.Color()),pa=R.getClearAlpha(),pac=R.autoClear,rt=T.rt;
  rt.scissorTest=true;rt.scissor.set(cx,cy,T.CELL,T.CELL);rt.viewport.set(cx,cy,T.CELL,T.CELL);R.setRenderTarget(rt);R.setClearColor(bg,0);R.autoClear=false;R.clear();
  rt.viewport.set(cx+T.PAD,cy+T.PAD,T.CELL-2*T.PAD,T.CELL-2*T.PAD);R.setRenderTarget(rt);R.render(sc,cam);
  rt.scissorTest=false;R.setRenderTarget(prev);R.setClearColor(pc,pa);R.autoClear=pac;
  for(const q of made)sc.remove(q);
  t.idx=idx;t.u=(cx+T.PAD)/T.AW;t.v=(cy+T.PAD)/T.AH;t.L=L;t.st=1;T.n++;T.baked++}

async function tlPump(){const T=TLOD;if(T.busy||!T.q.length||!T.rt)return;T.busy=1;
  try{for(let k=0;k<T.per&&T.q.length;k++){const t=T.q.shift(),t0=performance.now();let w=null;
    try{w=await pkGet(t.id)}catch(e){}
    if(!w){t.st=2;T.fail++;continue}
    w.scale.setScalar(1/Math.max(.01,w.userData.size.y));tlBake(t,w);T.ms+=performance.now()-t0}}
  catch(e){console.warn('[treelod]',e)}
  T.busy=0;if(T.B)SZ.dirty.add(T.B)}

function tlFrame(){if(TLOD.on)tlPump()}

// numbers for the report: near trees with full meshes, far trees as impostors
function tlStats(){let near=0,nearTri=0,far=0,drawn=0;
  for(const k in SZ.B){const B=SZ.B[k];if(B.kind!=='tree')continue;let tpi=0;for(const I of B.parts)tpi+=(I.geometry.index?I.geometry.index.count:I.geometry.attributes.position.count)/3;near+=B.items.length;nearTri+=tpi*B.items.length}
  if(TLOD.B){far=TLOD.B.items.length;drawn=TLOD.B.items.filter(i=>!i.cut&&i._tl&&i._tl.st===1).length}
  return{near,nearTri:nearTri|0,far,farDrawn:drawn,farTri:drawn*4,tiles:TLOD.n,baked:TLOD.baked,failed:TLOD.fail,bakeMs:Math.round(TLOD.ms)}}

OORT.on('frame','treelod',tlFrame);
window.__tl={T:TLOD,tlStats,get B(){return TLOD.B},SZ};
