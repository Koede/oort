'use strict';
(function(){
const V3=THREE.Vector3, Q=THREE.Quaternion, M4=THREE.Matrix4, C3=THREE.Color;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const err=m=>{const e=document.getElementById('err');e.hidden=false;e.textContent=m};
window.addEventListener('error',e=>err('Error: '+e.message));

// ---------- GLB (exported from Anny in Python) ----------
const raw=atob(document.getElementById('glb').textContent.trim());
const u8=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)u8[i]=raw.charCodeAt(i);
const buf=u8.buffer,dv=new DataView(buf),jl=dv.getUint32(12,true);
const J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl))),BO=20+jl+8;
const acc=i=>{const a=J.accessors[i],v=J.bufferViews[a.bufferView],T={5126:Float32Array,5121:Uint8Array,5123:Uint16Array}[a.componentType],n={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[a.type];return new T(buf.slice(BO+v.byteOffset,BO+v.byteOffset+a.count*n*T.BYTES_PER_ELEMENT))};
const prim=J.meshes[0].primitives[0];
const bPos=acc(prim.attributes.POSITION),bNor=acc(prim.attributes.NORMAL),bJ=acc(prim.attributes.JOINTS_0),bW=acc(prim.attributes.WEIGHTS_0),bIdx=acc(prim.indices);
const bMorph=prim.targets.map(t=>acc(t.POSITION)),morphNames=J.meshes[0].extras.targetNames;
const NV=bPos.length/3,NB=J.skins[0].joints.length;
const bones=[],BN={};
for(let j=0;j<NB;j++){const n=J.nodes[j],b=new THREE.Bone();b.name=n.name;b.position.fromArray(n.translation);b.quaternion.fromArray(n.rotation);bones.push(b);BN[n.name]=j}
for(let j=0;j<NB;j++)(J.nodes[j].children||[]).forEach(c=>bones[j].add(bones[c]));
const ibmA=acc(J.skins[0].inverseBindMatrices),IBM=[],RW=[];
for(let j=0;j<NB;j++){const m=new M4().fromArray(ibmA,j*16);IBM.push(m);RW.push(m.clone().invert())}
const skel=new THREE.Skeleton(bones,IBM);
const restPos=j=>new V3().setFromMatrixPosition(RW[typeof j==='string'?BN[j]:j]);
const restQ=j=>new Q().setFromRotationMatrix(new M4().extractRotation(RW[typeof j==='string'?BN[j]:j]));
// dominant bone per body vertex
const dom=new Int16Array(NV);for(let v=0;v<NV;v++){let bi=0,bw=-1;for(let k=0;k<4;k++)if(bW[v*4+k]>bw){bw=bW[v*4+k];bi=bJ[v*4+k]}dom[v]=bi}
const bname=v=>bones[dom[v]].name;
const P=(v)=>new V3(bPos[v*3],bPos[v*3+1],bPos[v*3+2]);

// ---------- scene ----------
const stage=document.getElementById('stage');
const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
R.setPixelRatio(Math.min(2,devicePixelRatio));R.outputEncoding=THREE.sRGBEncoding;
stage.appendChild(R.domElement);
const scene=new THREE.Scene();scene.background=new C3(0x141947);scene.fog=new THREE.Fog(0x141947,7,16);
const cam=new THREE.PerspectiveCamera(32,1,0.05,60);
scene.add(new THREE.HemisphereLight(0xd8e2ff,0x4a3a6a,0.62));
const key=new THREE.DirectionalLight(0xfff1dc,0.78);key.position.set(2.2,4,3.2);scene.add(key);
const rim=new THREE.DirectionalLight(0x8fb2ff,0.55);rim.position.set(-2.5,2.5,-3);scene.add(rim);
const grad=(()=>{const d=new Uint8Array([105,105,105,255,178,178,178,255,240,240,240,255]);const t=new THREE.DataTexture(d,3,1,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const toon=o=>new THREE.MeshToonMaterial(Object.assign({gradientMap:grad},o));

// ground: a stone plaza disc that scrolls under her while she walks
const gC=document.createElement('canvas');gC.width=gC.height=512;{const g=gC.getContext('2d');g.fillStyle='#4b4f86';g.fillRect(0,0,512,512);let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){const ox=(y%2)*32;g.fillStyle=`hsl(${235+rnd()*12},${18+rnd()*10}%,${34+rnd()*9}%)`;g.fillRect(x*64+ox+3,y*64+3,58,58)}
 g.strokeStyle='rgba(63,199,192,.35)';g.lineWidth=3;g.beginPath();g.moveTo(256,0);g.lineTo(256,512);g.stroke()}
const gTex=new THREE.CanvasTexture(gC);gTex.wrapS=gTex.wrapT=THREE.RepeatWrapping;gTex.repeat.set(4,4);gTex.encoding=THREE.sRGBEncoding;gTex.anisotropy=4;
const ground=new THREE.Mesh(new THREE.CircleGeometry(6,64),new THREE.MeshLambertMaterial({map:gTex}));ground.rotation.x=-Math.PI/2;scene.add(ground);
const shC=document.createElement('canvas');shC.width=shC.height=128;{const g=shC.getContext('2d'),r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(5,6,25,.55)');r.addColorStop(1,'rgba(5,6,25,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}
const blob=new THREE.Mesh(new THREE.PlaneGeometry(0.9,0.7),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shC),transparent:true,depthWrite:false}));blob.rotation.x=-Math.PI/2;blob.position.y=0.003;scene.add(blob);

// ---------- palette (from the concept sheet) ----------
const COL={skin:new C3(0xb6a4ea),skinD:new C3(0x9c86d8),indigo:new C3(0x2a3aa6),indigoD:new C3(0x1d2878),white:new C3(0xe6e2f6),yellow:new C3(0xf2cc4f),brass:new C3(0xd29a3a),brassD:new C3(0x8f5f22),teal:new C3(0x3fc7c0),boot:new C3(0x5b3a24),bootL:new C3(0x7b5434),sole:new C3(0x2f1d14),belt:new C3(0x6e4425),hair:new C3(0x2b37a8),hairT:new C3(0x4a66dc),hairH:new C3(0x8ea2ff)};
[...Object.values(COL)].forEach(c=>c.convertSRGBToLinear());

// ---------- cloth atlas: hem, underskirt and cuff strips with water glyphs ----------
const AS=1024,aC=document.createElement('canvas');aC.width=aC.height=AS;const ag=aC.getContext('2d');
ag.fillStyle='#ffffff';ag.fillRect(0,0,AS,AS);
function glyph(g,x,y,s,c){g.strokeStyle=c;g.lineWidth=s*.13;g.lineCap='round';g.beginPath();
 g.moveTo(x-s*.55,y+s*.25);g.bezierCurveTo(x-s*.55,y-s*.35,x-s*.05,y-s*.45,x,y-s*.05);g.bezierCurveTo(x+s*.05,y+s*.3,x-s*.3,y+s*.25,x-s*.25,y);
 g.moveTo(x,y-s*.05);g.bezierCurveTo(x+s*.1,y-s*.5,x+s*.6,y-s*.4,x+s*.55,y+s*.05);g.bezierCurveTo(x+s*.5,y+s*.35,x+s*.2,y+s*.3,x+s*.25,y+s*.05);
 g.moveTo(x-s*.7,y+s*.42);g.lineTo(x+s*.7,y+s*.42);g.stroke()}
function strip(y0,bg,n,gc,band){ag.fillStyle=bg;ag.fillRect(0,y0,AS,128);for(let i=0;i<n;i++)glyph(ag,(i+.5)*AS/n,y0+58,62,gc);
 if(band){ag.fillStyle='#f2cc4f';ag.fillRect(0,y0+112,AS,16);ag.fillStyle='#f4f1ff';ag.fillRect(0,y0+104,AS,4)}}
strip(128,'#2a3aa6',12,'#5fe3e0',true);   // overdress hem
strip(256,'#f4f1ff',12,'#3fc7c0',true);   // underskirt hem
strip(384,'#2a3aa6',5,'#5fe3e0',true);    // sleeve cuff
const aTex=new THREE.CanvasTexture(aC);aTex.encoding=THREE.sRGBEncoding;aTex.anisotropy=4;
const TILE={white:[8,8,48,48],hem:[0,128,AS,128],under:[0,256,AS,128],cuff:[0,384,AS,128]};
const tuv=(t,u,v)=>{const r=TILE[t];v=clamp(v,.04,.96);return[(r[0]+u*r[2])/AS,1-(r[1]+(1-v)*r[3])/AS]};

// ---------- geometry builder: merges parts into one draw call ----------
class GB{constructor(){this.p=[];this.n=[];this.uv=[];this.c=[];this.si=[];this.sw=[];this.ix=[];this.mo=null}
 get count(){return this.p.length/3}
 add(geo,{mat=null,col=COL.white,colFn=null,uv=null,uvFn=null,skin=null,skinFn=null,morph=null}={}){
  geo=geo.index?geo:geo;const base=this.count,pa=geo.attributes.position,na=geo.attributes.normal,ua=geo.attributes.uv,nm=mat?new THREE.Matrix3().getNormalMatrix(mat):null;
  const p=new V3(),n=new V3();
  for(let i=0;i<pa.count;i++){p.fromBufferAttribute(pa,i);if(mat)p.applyMatrix4(mat);n.fromBufferAttribute(na,i);if(nm)n.applyMatrix3(nm).normalize();
   this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);
   const c=colFn?colFn(p,i,n):col;this.c.push(c.r,c.g,c.b);
   const t=uvFn?uvFn(p,i):uv?uv:(ua?[ua.getX(i),ua.getY(i)]:[.02,.98]);this.uv.push(t[0],t[1]);
   const s=skinFn?skinFn(p,i):skin;if(s){this.si.push(s[0],s[1],s[2],s[3]);this.sw.push(s[4],s[5],s[6],s[7])}
   if(this.mo){for(let k=0;k<this.mo.length;k++){const d=morph?morph(i,k):null;this.mo[k].push(d?d[0]:0,d?d[1]:0,d?d[2]:0)}}}
  if(geo.index){const ix=geo.index.array;for(let i=0;i<ix.length;i++)this.ix.push(ix[i]+base)}else for(let i=0;i<pa.count;i++)this.ix.push(base+i);
  return this}
 build(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
  if(this.si.length){g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(this.si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(this.sw,4))}
  if(this.mo){g.morphAttributes.position=this.mo.map(a=>new THREE.Float32BufferAttribute(a,3));g.morphTargetsRelative=true}
  g.setIndex(this.count>65535?new THREE.Uint32BufferAttribute(this.ix,1):new THREE.Uint16BufferAttribute(this.ix,1));return g}}
// loft: rings = array of arrays of V3 (equal length). returns BufferGeometry with uv (u around, v along)
function loft(rings,{closed=true,uvs=null}={}){const nr=rings.length,nc=rings[0].length,cols=closed?nc+1:nc,pos=[],uv=[],ix=[];
 for(let r=0;r<nr;r++)for(let c=0;c<cols;c++){const p=rings[r][c%nc];pos.push(p.x,p.y,p.z);uv.push(c/(cols-1),r/(nr-1))}
 for(let r=0;r<nr-1;r++)for(let c=0;c<cols-1;c++){const a=r*cols+c,b=a+1,d=a+cols,e=d+1;ix.push(a,d,b,b,d,e)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();g.userData={nr,cols};return g}

// ---------- body measurement ----------
const ARMS=/upperarm|lowerarm|hand|index|middle|pinky|ring|thumb|clavicle/;
function profile(y,band=.02,N=40,filt=null){const r=new Float32Array(N),pts=[];let cx=0,cz=0;
 for(let v=0;v<NV;v++){const py=bPos[v*3+1];if(Math.abs(py-y)>band)continue;const nm=bname(v);if(ARMS.test(nm)||(filt&&!filt(nm)))continue;pts.push(v);cz+=bPos[v*3+2]}
 cz/=Math.max(1,pts.length);
 for(const v of pts){const x=bPos[v*3]-cx,z=bPos[v*3+2]-cz,a=Math.atan2(x,z),k=((Math.round(a/(2*Math.PI)*N)%N)+N)%N,d=Math.hypot(x,z);if(d>r[k])r[k]=d}
 for(let it=0;it<N;it++)for(let k=0;k<N;k++)if(!r[k])r[k]=Math.max(r[(k+1)%N],r[(k+N-1)%N]);
 const s=new Float32Array(N);for(let k=0;k<N;k++)s[k]=Math.max(r[k],(r[(k+1)%N]+r[(k+N-1)%N]+2*r[k])/4);
 return{cz,r:s,at:a=>{const f=((a/(2*Math.PI))*N%N+N)%N,i=Math.floor(f),t=f-i;return lerp(s[i],s[(i+1)%N],t)}}}
// nearest body vertex skin weights (proximity transfer, the usual cloth binding trick)
function nearV(p,filt){let best=-1,bd=1e9;for(let v=0;v<NV;v++){if(filt&&!filt(v))continue;const dx=bPos[v*3]-p.x,dy=bPos[v*3+1]-p.y,dz=bPos[v*3+2]-p.z,d=dx*dx+dy*dy+dz*dz;if(d<bd){bd=d;best=v}}return best}
function nearSkin(p,filt){let best=-1,bd=1e9;for(let v=0;v<NV;v++){if(filt&&!filt(v))continue;const dx=bPos[v*3]-p.x,dy=bPos[v*3+1]-p.y,dz=bPos[v*3+2]-p.z,d=dx*dx+dy*dy+dz*dz;if(d<bd){bd=d;best=v}}
 return[bJ[best*4],bJ[best*4+1],bJ[best*4+2],bJ[best*4+3],bW[best*4],bW[best*4+1],bW[best*4+2],bW[best*4+3]]}
const one=(n)=>[BN[n],0,0,0,1,0,0,0];
const mix=(pairs)=>{const s=pairs.reduce((a,b)=>a+b[1],0);const o=[0,0,0,0,0,0,0,0];pairs.slice(0,4).forEach((q,i)=>{o[i]=BN[q[0]];o[4+i]=q[1]/s});return o};

const yPel=restPos('pelvis').y,yNeck=restPos('neck_01').y,yHead=restPos('head').y,yKnee=(restPos('calf_l').y+restPos('calf_r').y)/2,ySp3=restPos('spine_03').y;
const yW=yPel+0.075,yH=yPel-0.075,yHem=yKnee+0.015,yUnder=yKnee-0.035;

// ---------- 1. Anny body: show only what clothes do not cover ----------
const SHOW=/neck_01|hand|index|middle|pinky|ring|thumb/;
const elbowL=restPos('lowerarm_l'),elbowR=restPos('lowerarm_r');
const showV=new Uint8Array(NV);for(let v=0;v<NV;v++){const n=bname(v);if(SHOW.test(n))showV[v]=1;else if(/lowerarm/.test(n)){const e=n.endsWith('_l')?elbowL:elbowR;if(P(v).distanceTo(e)>0.11)showV[v]=1}}
const bodyIdx=[];for(let i=0;i<bIdx.length;i+=3){const a=bIdx[i],b=bIdx[i+1],c=bIdx[i+2];if(showV[a]&&showV[b]&&showV[c])bodyIdx.push(a,b,c)}
const bodyGeo=new THREE.BufferGeometry();
bodyGeo.setAttribute('position',new THREE.BufferAttribute(bPos,3));bodyGeo.setAttribute('normal',new THREE.BufferAttribute(bNor,3));
bodyGeo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(Array.from(bJ),4));bodyGeo.setAttribute('skinWeight',new THREE.BufferAttribute(bW,4));
bodyGeo.morphAttributes.position=bMorph.map(a=>new THREE.BufferAttribute(a,3));bodyGeo.morphTargetsRelative=true;bodyGeo.setIndex(bodyIdx);
const bodyMat=toon({color:COL.skin,morphTargets:true,skinning:true});
const body=new THREE.SkinnedMesh(bodyGeo,bodyMat);body.name='Anny body';
const char=new THREE.Group();char.add(body);body.add(bones[0]);body.bind(skel,new M4());body.frustumCulled=false;scene.add(char);
body.morphTargetDictionary={};morphNames.forEach((n,i)=>body.morphTargetDictionary[n]=i);

// ---------- 2. Clothes: one skinned mesh ----------
const CB=new GB();CB.mo=[[],[]];
// 2a. shells offset from the body surface (bodice, blouse arms, boots): exact body skinning and blend shapes
function shell(pick,off,colFn,uvFn){const map=new Int32Array(NV).fill(-1),vs=[];const tri=[];
 for(let i=0;i<bIdx.length;i+=3){const a=bIdx[i],b=bIdx[i+1],c=bIdx[i+2];if(pick(a)&&pick(b)&&pick(c)){for(const v of[a,b,c])if(map[v]<0){map[v]=vs.length;vs.push(v)}tri.push(map[a],map[b],map[c])}}
 const pos=[],nor=[];for(const v of vs){const o=off(v);pos.push(bPos[v*3]+bNor[v*3]*o,bPos[v*3+1]+bNor[v*3+1]*o,bPos[v*3+2]+bNor[v*3+2]*o);nor.push(bNor[v*3],bNor[v*3+1],bNor[v*3+2])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(tri);
 CB.add(g,{colFn:(p,i)=>colFn(vs[i],p),uvFn:uvFn?(p,i)=>uvFn(vs[i],p):null,skinFn:(p,i)=>{const v=vs[i];return[bJ[v*4],bJ[v*4+1],bJ[v*4+2],bJ[v*4+3],bW[v*4],bW[v*4+1],bW[v*4+2],bW[v*4+3]]},morph:(i,k)=>{const v=vs[i];return[bMorph[k][v*3],bMorph[k][v*3+1],bMorph[k][v*3+2]]}})}
const TORSO=/spine|pelvis|clavicle|upperarm/;
const yVb=ySp3+0.045;  // bottom of the V neckline
shell(v=>{const n=bname(v);if(TORSO.test(n))return n!=='pelvis'||bPos[v*3+1]>yH-0.04;if(/lowerarm/.test(n)){const e=n.endsWith('_l')?elbowL:elbowR;return P(v).distanceTo(e)<0.13}if(n==='neck_01')return bPos[v*3+1]<yNeck-0.02;return false},
 v=>/upperarm|lowerarm/.test(bname(v))?0.012:0.007,
 (v,p)=>{const n=bname(v);if(/upperarm|lowerarm/.test(n))return COL.white;
  const x=Math.abs(p.x),z=p.z;
  if(n==='neck_01'||p.y>yNeck-0.02)return COL.white;                        // small white collar
  
  return COL.indigo});
const LEGS=/thigh|calf|foot|ball/;
// boot feet: a rounded leather last from heel to toe, flat sole (replaces the sculpted toes)
for(const s of['l','r']){const ank=restPos('foot_'+s),ball=restPos('ball_'+s);let toeZ=-1,heelZ=1,minX=1,maxX=-1;
 for(let v=0;v<NV;v++){const n=bname(v);if(n!=='foot_'+s&&n!=='ball_'+s)continue;const z=bPos[v*3+2],x=bPos[v*3];if(bPos[v*3+1]<0.06){toeZ=Math.max(toeZ,z);heelZ=Math.min(heelZ,z);minX=Math.min(minX,x);maxX=Math.max(maxX,x)}}
 const len=toeZ-heelZ+0.03,cz=(toeZ+heelZ)/2+0.004,cx=(minX+maxX)/2,hw=(maxX-minX)/2+0.012;
 const g=new THREE.SphereGeometry(1,24,16),pa=g.attributes.position;
 for(let i=0;i<pa.count;i++){let x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);const front=clamp(z,0,1);let yy=y<0?y*0.02:y*(0.085-0.05*front);let xx=x*hw*(1-0.25*front*front);const zz=z*len/2;
  if(y>0&&z<0.2){yy=y*lerp(0.085,0.12,clamp(-z,0,1)*0.6+0.4)}
  pa.setXYZ(i,cx+xx,Math.max(0.004,0.012+yy),cz+zz)}
 g.computeVertexNormals();
 CB.add(g,{colFn:p=>p.y<0.022?COL.sole:COL.boot,uv:tuv('white',.5,.5),skinFn:p=>p.z>ball.z-0.01?mix([['ball_'+s,.7],['foot_'+s,.3]]):p.y>ank.y-0.02?mix([['foot_'+s,.6],['calf_'+s,.4]]):one('foot_'+s)})}
shell(v=>{const n=bname(v);if(/foot|ball/.test(n))return false;if(/calf/.test(n))return true;return /thigh/.test(n)&&bPos[v*3+1]<yKnee+0.075},
 v=>{const n=bname(v);return n==='ball_l'||n==='ball_r'?0.016:/foot/.test(n)?0.013:0.011},
 (v,p)=>p.y<0.02?COL.sole:p.y>yKnee+0.035?COL.bootL:COL.boot);
// boot cuffs: a folded leather ring at the top of each boot
for(const s of['l','r']){const k=restPos('calf_'+s),pr=profile(yKnee+0.06,0.015,24,n=>n==='thigh_'+s||n==='calf_'+s);
 const cx=k.x,rings=[[yKnee+0.02,0.006],[yKnee+0.045,0.017],[yKnee+0.085,0.02],[yKnee+0.095,0.012]].map(([y,o])=>{const r=[];
  // measure this leg only: vertices on this side
  let cz=0,cnt=0,rad=new Float32Array(24);for(let v=0;v<NV;v++){if(Math.abs(bPos[v*3+1]-y)>0.015)continue;const nm=bname(v);if(!(nm==='thigh_'+s||nm==='calf_'+s))continue;cz+=bPos[v*3+2];cnt++}
  cz/=Math.max(1,cnt);for(let v=0;v<NV;v++){if(Math.abs(bPos[v*3+1]-y)>0.015)continue;const nm=bname(v);if(!(nm==='thigh_'+s||nm==='calf_'+s))continue;const dx=bPos[v*3]-cx,dz=bPos[v*3+2]-cz,a=Math.atan2(dx,dz),kk=((Math.round(a/(2*Math.PI)*24)%24)+24)%24;rad[kk]=Math.max(rad[kk],Math.hypot(dx,dz))}
  for(let it=0;it<24;it++)for(let kk=0;kk<24;kk++)if(!rad[kk])rad[kk]=Math.max(rad[(kk+1)%24],rad[(kk+23)%24]);
  for(let kk=0;kk<24;kk++){const a=kk/24*Math.PI*2,rr=rad[kk]+o;r.push(new V3(cx+Math.sin(a)*rr,y,cz+Math.cos(a)*rr))}return r});
 CB.add(loft(rings),{col:COL.bootL,uv:tuv('white',.5,.5),skinFn:p=>nearSkin(p,v=>/thigh_|calf_/.test(bname(v))&&bname(v).endsWith('_'+s))})}
// V-neck: white blouse insert with gold trim, laid over the chest surface
{const fr={};const front=(x,y)=>{let best=-9;for(let v=0;v<NV;v++){const dy=Math.abs(bPos[v*3+1]-y),dx=Math.abs(bPos[v*3]-x);if(dy>0.02||dx>0.02||bPos[v*3+2]<0)continue;if(!/spine|clavicle|neck/.test(bname(v)))continue;const z=bPos[v*3+2]-(dx+dy)*0.3;if(z>best)best=z}return best>-9?best:0.08};
 const yTop=yNeck-0.03,NSV=12,hwAt=y=>(y-yVb)*0.42+0.004;
 const chestF=v=>/spine|clavicle|neck/.test(bname(v)),nv=new Map(),near=p=>{const k=p.toArray().join();if(!nv.has(k))nv.set(k,nearV(p,chestF));return nv.get(k)};
 const sk=p=>{const v=near(p);return[bJ[v*4],bJ[v*4+1],bJ[v*4+2],bJ[v*4+3],bW[v*4],bW[v*4+1],bW[v*4+2],bW[v*4+3]]};
 const geoNear=[];const mo=(g)=>{const pa=g.attributes.position,arr=[];for(let i=0;i<pa.count;i++)arr.push(near(new V3().fromBufferAttribute(pa,i)));return(i,k)=>{const v=arr[i];return[bMorph[k][v*3],bMorph[k][v*3+1],bMorph[k][v*3+2]]}};
 const col=[];for(let i=0;i<=NSV;i++){const y=lerp(yTop,yVb,i/NSV),row=[];for(let k=0;k<=6;k++){const x=lerp(-hwAt(y),hwAt(y),k/6);row.push(new V3(x,y,front(x,y)+0.017))}col.push(row)}
 // insert: rows run top to bottom, columns left to right
 {const g=loft(col.map(r=>r),{closed:false});CB.add(g,{col:COL.white,uv:tuv('white',.5,.5),skinFn:sk,morph:mo(g)})}
 for(const sd of[-1,1]){const edge=col.map(r=>sd<0?r[0]:r[6]);const a=[],b=[];
  edge.forEach((p,i)=>{const t=edge[Math.min(NSV,i+1)].clone().sub(edge[Math.max(0,i-1)]).normalize(),side=new V3(0,0,1).cross(t).normalize();a.push(p.clone().addScaledVector(side,-0.0075).add(new V3(0,0,0.003)));b.push(p.clone().addScaledVector(side,0.0075).add(new V3(0,0,0.003)))});
  const g=loft([a,b],{closed:false});CB.add(g,{col:COL.yellow,uv:tuv('white',.5,.5),skinFn:sk,morph:mo(g)})}}
// 2b. skirt layers lofted from hip measurements; weights blend pelvis to thighs
const profW=profile(yW),profH=profile(yH,0.03),N=48;
function skirtSkin(p){const t=clamp((yH-p.y)/(yH-yUnder),0,1),side=clamp(p.x/0.12,-1,1);
 const th=t*0.55,l=th*sstep(-0.6,0.9,side),r=th*sstep(-0.6,0.9,-side);
 if(p.y>yH)return p.y>yW-0.02?mix([['spine_01',.5],['pelvis',.5]]):one('pelvis');return mix([['pelvis',1-l-r+1e-4],['thigh_l',l+1e-4],['thigh_r',r+1e-4]])}
function skirtRing(y,a0,a1,grow,cz){const ring=[];const t=clamp((yH-y)/(yH-yHem),0,1);
 for(let c=0;c<N;c++){const a=lerp(a0,a1,c/(N-1));let rr;if(y>=yH){const k=(y-yH)/(yW-yH);rr=lerp(profH.at(a)+0.02,profW.at(a)+0.012,k)}else rr=profH.at(a)+0.02+grow*Math.pow(t,1.15);
  const zz=lerp(profH.cz,profW.cz,clamp((y-yH)/(yW-yH),0,1));ring.push(new V3(Math.sin(a)*rr,y,zz+Math.cos(a)*rr))}return ring}
// underskirt (white, longer, glyph hem)
{const ys=[];for(let i=0;i<=10;i++)ys.push(lerp(yH+0.01,yUnder,i/10));
 const rings=ys.map(y=>skirtRing(y,0,2*Math.PI*(N-1)/N*1.0+2*Math.PI/N*0,0.105).map((p,i,arr)=>p));
 // close the ring: skirtRing spans 0..2pi with N points incl. both ends? make it a closed loop
 const R2=ys.map(y=>{const r=[];for(let c=0;c<N;c++){const a=c/N*2*Math.PI;r.push(a)}return r.map(a=>{const t=clamp((yH-y)/(yH-yHem),0,1);const rr=profH.at(a)+0.012+0.105*Math.pow(t,1.15)+Math.max(0,yHem-y)*0.25;return new V3(Math.sin(a)*rr,y,profH.cz+Math.cos(a)*rr)})});
 const split=8;const top=loft(R2.slice(0,split+1)),bot=loft(R2.slice(split));
 CB.add(top,{col:COL.white,uv:tuv('white',.5,.5),skinFn:skirtSkin});
 CB.add(bot,{col:COL.white,uvFn:(p,i)=>{const u=top.userData;const c=i%bot.userData.cols,r=Math.floor(i/bot.userData.cols);return tuv('under',c/(bot.userData.cols-1),1-r/(bot.userData.nr-1))},skinFn:skirtSkin})}
// overdress skirt (indigo, open at the front, glyph hem)
{const ys=[yW];for(let i=1;i<=3;i++)ys.push(lerp(yW,yH,i/3));for(let i=1;i<=9;i++)ys.push(lerp(yH,yHem,i/9));
 const rings=ys.map(y=>{const t=clamp((yH-y)/(yH-yHem),0,1),a0=0.04+0.5*Math.pow(t,0.9);return skirtRing(y,a0,2*Math.PI-a0,0.125)});
 const split=ys.length-3;const top=loft(rings.slice(0,split+1),{closed:false}),bot=loft(rings.slice(split),{closed:false});
 const edge=(c,cols)=>c<=1||c>=cols-2;
 CB.add(top,{colFn:(p,i)=>edge(i%top.userData.cols,top.userData.cols)&&p.y<yH?COL.yellow:COL.indigo,uv:tuv('white',.5,.5),skinFn:skirtSkin});
 CB.add(bot,{colFn:(p,i)=>edge(i%bot.userData.cols,bot.userData.cols)?COL.yellow:COL.white,uvFn:(p,i)=>{const c=i%bot.userData.cols,r=Math.floor(i/bot.userData.cols);return edge(c,bot.userData.cols)?tuv('white',.5,.5):tuv('hem',c/(bot.userData.cols-1),1-r/(bot.userData.nr-1))},skinFn:skirtSkin})}
// 2c. bell sleeves from the elbow, flaring past the wrist, glyph cuffs
for(const s of['l','r']){const e=restPos('lowerarm_'+s),w=restPos('hand_'+s),ax=w.clone().sub(e),L=ax.length();ax.normalize();
 const up=new V3(0,1,0),u=new V3().crossVectors(ax,up).normalize(),v=new V3().crossVectors(u,ax).normalize();
 const ts=[0.05,0.3,0.55,0.75,0.9,1.02,1.12,1.2],rings=ts.map(t=>{const c=e.clone().addScaledVector(ax,t*L),r=lerp(0.048,0.105,sstep(0.15,1.2,t));const ring=[];for(let k=0;k<24;k++){const a=k/24*Math.PI*2;ring.push(c.clone().addScaledVector(u,Math.cos(a)*r).addScaledVector(v,Math.sin(a)*r*0.92))}return ring});
 const split=4,top=loft(rings.slice(0,split+1)),bot=loft(rings.slice(split));
 const sk=p=>{const t=p.clone().sub(e).dot(ax)/L;return t<0.15?mix([['lowerarm_'+s,.6],['upperarm_'+s,.4]]):one('lowerarm_'+s)};
 CB.add(top,{col:COL.white,uv:tuv('white',.5,.5),skinFn:sk});
 CB.add(bot,{col:COL.white,uvFn:(p,i)=>{const c=i%bot.userData.cols,r=Math.floor(i/bot.userData.cols);return tuv('cuff',c/(bot.userData.cols-1),r/(bot.userData.nr-1))},skinFn:sk})}
// 2d. belt, brass sun emblem and a hip pouch (rigid on the pelvis)
{const rings=[yW-0.035,yW-0.012,yW+0.012,yW+0.03].map((y,i)=>{const o=(i===0||i===3)?0.024:0.03;const r=[];for(let c=0;c<N;c++){const a=c/N*Math.PI*2,rr=lerp(profH.at(a),profW.at(a),clamp((y-yH)/(yW-yH),0,1))+o+0.012;r.push(new V3(Math.sin(a)*rr,y,lerp(profH.cz,profW.cz,.9)+Math.cos(a)*rr))}return r});
 CB.add(loft(rings),{col:COL.belt,uv:tuv('white',.5,.5),skinFn:p=>mix([['pelvis',.7],['spine_01',.3]])});
 const fz=rings[1][0].z+0.008,cy=yW-0.002,sk=mix([['pelvis',.7],['spine_01',.3]]),M=new M4();
 const disc=new THREE.CylinderGeometry(0.036,0.036,0.012,28);M.makeRotationX(Math.PI/2).setPosition(0,cy,fz);CB.add(disc,{mat:M.clone(),col:COL.brass,uv:tuv('white',.5,.5),skin:sk});
 const inner=new THREE.CylinderGeometry(0.019,0.019,0.012,20);M.makeRotationX(Math.PI/2).setPosition(0,cy,fz+0.006);CB.add(inner,{mat:M.clone(),col:COL.teal,uv:tuv('white',.5,.5),skin:sk});
 const tor=new THREE.TorusGeometry(0.036,0.005,6,28);M.makeTranslation(0,cy,fz+0.007);CB.add(tor,{mat:M.clone(),col:COL.brassD,uv:tuv('white',.5,.5),skin:sk});
 for(let k=0;k<8;k++){const sp=new THREE.BoxGeometry(0.004,0.03,0.004);M.makeRotationZ(k*Math.PI/4).setPosition(0,cy,fz+0.012);CB.add(sp,{mat:M.clone(),col:COL.brassD,uv:tuv('white',.5,.5),skin:sk})}
 const a=1.75,rr=profW.at(a)+0.05,pouch=new THREE.BoxGeometry(0.075,0.085,0.045,2,2,2);M.makeRotationY(a).setPosition(Math.sin(a)*rr,yW-0.075,profW.cz+Math.cos(a)*rr);CB.add(pouch,{mat:M.clone(),col:COL.bootL,uv:tuv('white',.5,.5),skin:one('pelvis')});
 const flap=new THREE.BoxGeometry(0.08,0.035,0.05);M.makeRotationY(a).setPosition(Math.sin(a)*(rr+0.002),yW-0.045,profW.cz+Math.cos(a)*(rr+0.002));CB.add(flap,{mat:M.clone(),col:COL.boot,uv:tuv('white',.5,.5),skin:one('pelvis')});}
const clothGeo=CB.build();
const clothMat=toon({map:aTex,vertexColors:true,skinning:true,morphTargets:true,side:THREE.DoubleSide});
const cloth=new THREE.SkinnedMesh(clothGeo,clothMat);cloth.name='Clothes';cloth.bind(skel,new M4());cloth.frustumCulled=false;char.add(cloth);

// ---------- 3. Our anime head (not Anny's): one mesh with ears, face texture with blink frame ----------
const HW=0.088,HH=0.114,HD=0.1;          // half width, height, depth (m)
function headShape(x,y,z){let X=x,Y=y,Z=z;
 if(Y<0){const s=-Y,front=clamp((Z+0.3)/1.3,0,1);X*=1-0.52*Math.pow(s,1.7)*(0.3+0.7*front);Z=Z>0?Z*(1-0.22*s*s)+0.05*s*s*front:Z*(1-0.3*s)}
 else{X*=1+0.04*Y;Z*=1+0.02*Y}
 if(Z>0)Z*=0.93;
 const nose=Math.exp(-((X/0.07)**2+((Y+0.45)/0.1)**2));if(Z>0)Z+=0.06*nose;
 return new V3(X*HW,Y*HH,Z*HD)}
const head=new GB();
{const g=new THREE.SphereGeometry(1,56,42),pa=g.attributes.position;for(let i=0;i<pa.count;i++){const p=headShape(pa.getX(i),pa.getY(i),pa.getZ(i));pa.setXYZ(i,p.x,p.y,p.z)}g.computeVertexNormals();
 head.add(g,{col:COL.white,uvFn:p=>{const xn=clamp(p.x/HW,-1,1),yn=clamp(p.y/HH,-1,1),front=p.z>0.2*HD;const u=front?0.5+xn*0.5:(xn>0?0.985:0.015);return[u*0.5,0.5+yn*0.5]}})}
// long elf ears, swept out and slightly up
for(const sd of[-1,1]){const rings=[];const base=new V3(sd*HW*0.86,-0.2*HH,-0.12*HD),tip=new V3(sd*(HW+0.135),0.2*HH,-0.3*HD);
 const NS=10;for(let i=0;i<=NS;i++){const t=i/NS,c=base.clone().lerp(tip,t);c.y+=Math.sin(t*Math.PI)*0.008;const dir=tip.clone().sub(base).normalize(),upv=new V3(0,1,0).addScaledVector(dir,-dir.y).normalize(),th=new V3().crossVectors(dir,upv).normalize();
  const h=0.03*Math.pow(1-t,0.75)+0.0015,w=0.007*(1-t)+0.0012;const ring=[];for(let k=0;k<10;k++){const a=k/10*Math.PI*2;ring.push(c.clone().addScaledVector(upv,Math.cos(a)*h).addScaledVector(th,Math.sin(a)*w+(Math.cos(a)>0?0:-0.004*(1-t))))}rings.push(ring)}
 const eg=loft(rings);head.add(eg,{colFn:(p,i,n)=>n.z>0.25?COL.skinD:COL.white,uv:[sd>0?0.4925:0.0075,0.5]})}
// face texture: two frames (eyes open | closed)
const fC=document.createElement('canvas');fC.width=1024;fC.height=512;
{const g=fC.getContext('2d');const SK='#b6a4ea';
 for(const f of[0,1]){const ox=f*512,X=x=>ox+256+x*256,Y=y=>256-y*256;g.fillStyle=SK;g.fillRect(ox,0,512,512);
  // blush
  for(const s of[-1,1]){const r=g.createRadialGradient(X(s*.52),Y(-.42),2,X(s*.52),Y(-.42),46);r.addColorStop(0,'rgba(226,128,196,.55)');r.addColorStop(1,'rgba(226,128,196,0)');g.fillStyle=r;g.fillRect(ox,0,512,512)}
  // brows
  g.strokeStyle='#2b2a7a';g.lineCap='round';g.lineWidth=7;for(const s of[-1,1]){g.beginPath();g.moveTo(X(s*.16),Y(.13));g.quadraticCurveTo(X(s*.4),Y(.21),X(s*.62),Y(.12));g.stroke()}
  for(const s of[-1,1]){const cx=X(s*.38),cy=Y(-.17),w=64,h=74;
   if(f===0){g.save();g.beginPath();g.ellipse(cx,cy,w*.72,h*.62,0,0,Math.PI*2);g.fillStyle='#fbf8ff';g.fill();g.clip();
    const ir=g.createLinearGradient(0,cy-h*.55,0,cy+h*.55);ir.addColorStop(0,'#7a4b10');ir.addColorStop(.45,'#e0a230');ir.addColorStop(1,'#ffe48a');g.fillStyle=ir;g.beginPath();g.ellipse(cx+s*3,cy+4,w*.48,h*.6,0,0,Math.PI*2);g.fill();
    g.fillStyle='#3a1d08';g.beginPath();g.ellipse(cx+s*3,cy+6,w*.13,h*.33,0,0,Math.PI*2);g.fill();
    g.strokeStyle='rgba(90,50,10,.8)';g.lineWidth=3;g.beginPath();g.ellipse(cx+s*3,cy+4,w*.48,h*.6,0,0,Math.PI*2);g.stroke();
    g.fillStyle='rgba(43,42,122,.45)';g.fillRect(cx-w,cy-h,w*2,h*.42);g.restore();
    g.fillStyle='#fff';g.beginPath();g.ellipse(cx-s*10-6,cy-14,11,13,0,0,Math.PI*2);g.fill();g.beginPath();g.arc(cx+s*12+4,cy+22,5,0,Math.PI*2);g.fill();
    g.strokeStyle='#1c1550';g.lineWidth=11;g.beginPath();g.moveTo(cx-s*w*.78,cy-h*.12);g.quadraticCurveTo(cx-s*w*.1,cy-h*.78,cx+s*w*.78,cy-h*.36);g.lineTo(cx+s*w*.98,cy-h*.5);g.stroke();
    g.lineWidth=3;g.beginPath();g.moveTo(cx-s*w*.5,cy+h*.52);g.quadraticCurveTo(cx,cy+h*.66,cx+s*w*.55,cy+h*.44);g.stroke()}
   else{g.strokeStyle='#1c1550';g.lineWidth=9;g.beginPath();g.moveTo(cx-s*w*.75,cy+4);g.quadraticCurveTo(cx,cy+h*.38,cx+s*w*.8,cy-4);g.lineTo(cx+s*w*.98,cy-14);g.stroke()}}
  // nose and mouth
  g.strokeStyle='rgba(110,80,170,.8)';g.lineWidth=3;g.beginPath();g.moveTo(X(.015),Y(-.42));g.lineTo(X(-.01),Y(-.47));g.stroke();
  g.strokeStyle='#7a3f8f';g.lineWidth=4;g.beginPath();g.moveTo(X(-.09),Y(-.66));g.quadraticCurveTo(X(0),Y(-.71),X(.09),Y(-.66));g.stroke()}}
const fTex=new THREE.CanvasTexture(fC);fTex.encoding=THREE.sRGBEncoding;fTex.anisotropy=4;fTex.wrapS=THREE.RepeatWrapping;
const headMat=toon({map:fTex,vertexColors:true});
const headMesh=new THREE.Mesh(head.build(),headMat);headMesh.name='Anime head';
// mount: a child of Anny's head bone whose axes match the character's
const HO=new V3(0,0.082,0.02);
const mount=new THREE.Object3D();mount.quaternion.copy(restQ('head')).invert();bones[BN.head].add(mount);
headMesh.position.copy(HO);mount.add(headMesh);
const headRest=new M4().compose(restPos('head').add(HO),new Q(),new V3(1,1,1)); // head-local -> character rest space

// ---------- 4. Hair and goggles: one skinned mesh (head bone, long hair blends to the upper spine) ----------
const HB=new GB();
const dirTP=(th,ph)=>new V3(Math.sin(th)*Math.sin(ph),Math.cos(th),Math.sin(th)*Math.cos(ph));
const surf=(th,ph,k)=>{const d=dirTP(th,ph);return headShape(d.x,d.y,d.z).multiplyScalar(k)};
const toChar=p=>p.clone().applyMatrix4(headRest);
const backZ=(()=>{const cache={};return(y,x)=>{const key=Math.round(y*50);if(!cache[key]){const pr=profile(y,0.02);cache[key]=pr}const pr=cache[key];return pr.cz-pr.at(Math.PI)-0.0}})();
const hairSkin=p=>{const y=p.y;if(y>yNeck+0.03)return one('head');const t=sstep(yNeck+0.03,yNeck-0.12,y);return mix([['head',1-t+1e-4],['neck_01',t*0.35+1e-4],['spine_03',t*0.65+1e-4]])};
function hairCol(t,th){const c=COL.hair.clone().lerp(COL.hairT,clamp(t,0,1));const hl=Math.exp(-(((th-0.27*Math.PI)/0.06)**2));return c.lerp(COL.hairH,hl*0.55)}
// cap
{const NP=48,NS=16,rings=[];for(let s=0;s<=NS;s++){const ring=[];for(let c=0;c<NP;c++){const ph=c/NP*Math.PI*2,back=(1-Math.cos(ph))/2,side=Math.abs(Math.sin(ph));
   const thMax=lerp(lerp(0.36,0.6,side*(1-back)),0.88,back)*Math.PI;ring.push(toChar(surf(Math.max(0.0001,s/NS*thMax),ph,1.075)))}rings.push(ring)}
 const g=loft(rings);const thOf=i=>{const r=Math.floor(i/g.userData.cols);return r/NS};
 HB.add(g,{colFn:(p,i)=>{const r=Math.floor(i/g.userData.cols),c=i%g.userData.cols,ph=c/(g.userData.cols-1)*Math.PI*2,back=(1-Math.cos(ph))/2,side=Math.abs(Math.sin(ph));const thMax=lerp(lerp(0.36,0.6,side*(1-back)),0.88,back)*Math.PI;return hairCol(0.15,r/NS*thMax)},skinFn:hairSkin})}
// strand: loft along a path with a flat lens cross-section; width faces along the head surface
function strand(pts,w0,t0,{tipW=0.0012,taper=1.3,out=null}={}){const curve=new THREE.CatmullRomCurve3(pts,false,'centripetal'),NS=14,rings=[],ts=[];
 const hc=toChar(new V3());
 for(let i=0;i<=NS;i++){const t=i/NS,c=curve.getPoint(t),tan=curve.getTangent(t).normalize();let n=(out?out(c):c.clone().sub(hc)).normalize();n.addScaledVector(tan,-n.dot(tan)).normalize();const b=new V3().crossVectors(tan,n).normalize();
  const w=lerp(w0,tipW,Math.pow(t,taper)),th=lerp(t0,0.0008,Math.pow(t,1.2));const ring=[];
  for(const [cw,ct] of[[1,0],[0.5,1],[-0.5,1],[-1,0],[-0.5,-1],[0.5,-1]])ring.push(c.clone().addScaledVector(b,cw*w).addScaledVector(n,ct*th+(Math.abs(cw)<1?0:-th*0.6)));rings.push(ring);ts.push(t)}
 const g=loft(rings);HB.add(g,{colFn:(p,i)=>hairCol(Math.floor(i/g.userData.cols)/NS*0.9+0.1,0),skinFn:hairSkin})}
// bangs
{const n=11;for(let i=0;i<n;i++){const u=i/(n-1)*2-1,ph=u*1.15,outer=Math.abs(u);const thEnd=(0.41+0.045*(i%3===1?1:0)+0.2*Math.pow(outer,2.2))*Math.PI;
  const pts=[];for(let k=0;k<=5;k++){const s=k/5,th=lerp(0.12*Math.PI,thEnd,s);pts.push(toChar(surf(th,ph*(1-0.12*s),lerp(1.07,1.16+0.04*outer,s))))}
  strand(pts,0.024+0.008*(1-outer),0.007)}}
// side locks in front of the ears, down to the collarbone
for(const sd of[-1,1]){for(const [ph,len,w] of[[1.2,0.27,0.026],[1.38,0.22,0.022]]){const p0=toChar(surf(0.3*Math.PI,sd*ph,1.08)),p1=toChar(surf(0.6*Math.PI,sd*ph,1.14)),p2=p1.clone().add(new V3(sd*0.008,-len*0.45,0.012)),p3=p1.clone().add(new V3(sd*0.016,-len,0.03));
  strand([p0,p1,p2,p3],w,0.008)}}
// back hair: a curtain to mid-back, kept clear of the back and shoulders
{const n=15;for(let i=0;i<n;i++){const u=i/(n-1)*2-1,ph=Math.PI+u*0.5*Math.PI,len=0.36-0.12*Math.abs(u)**1.5;
  const p0=toChar(surf(0.12*Math.PI,ph,1.06)),p1=toChar(surf(0.5*Math.PI,ph,1.12)),p2=toChar(surf(0.78*Math.PI,ph,1.16));
  const pts=[p0,p1,p2];for(const f of[0.45,1]){const q=p2.clone().add(new V3(Math.sin(ph)*0.03*f,-len*f,-0.02*f));const bz=backZ(q.y,q.x)-0.035;if(q.z>bz)q.z=bz;if(Math.abs(q.x)>0.11&&q.y<yNeck){q.x=Math.sign(q.x)*0.11}pts.push(q)}
  strand(pts,0.034,0.009,{out:c=>new V3(c.x*0.4,0,c.z-toChar(new V3()).z)})}}
// goggles on the brow
{const sk=one('head'),M=new M4(),q=new Q();
 for(const sd of[-1,1]){const c=surf(0.19*Math.PI,sd*0.36,1.14),n=c.clone().normalize();const cc=toChar(c);
  q.setFromUnitVectors(new V3(0,0,1),n);M.compose(cc,q,new V3(1,1,1));HB.add(new THREE.TorusGeometry(0.027,0.008,8,24),{mat:M.clone(),col:COL.brass,skin:sk});
  q.setFromUnitVectors(new V3(0,1,0),n);M.compose(cc.clone().addScaledVector(n,-0.004),q,new V3(1,1,1));HB.add(new THREE.CylinderGeometry(0.03,0.03,0.016,24),{mat:M.clone(),col:COL.brassD,skin:sk});
  M.compose(cc.clone().addScaledVector(n,0.004),q,new V3(1,1,1));HB.add(new THREE.CylinderGeometry(0.022,0.022,0.006,24),{mat:M.clone(),col:COL.teal,skin:sk})}
 const a=toChar(surf(0.19*Math.PI,-0.15,1.15)),b=toChar(surf(0.19*Math.PI,0.15,1.15));HB.add(new THREE.CylinderGeometry(0.005,0.005,a.distanceTo(b),8),{mat:new M4().compose(a.clone().lerp(b,.5),new Q().setFromUnitVectors(new V3(0,1,0),b.clone().sub(a).normalize()),new V3(1,1,1)),col:COL.brassD,skin:sk});
 const ring=[];for(let c=0;c<40;c++){const ph=c/40*Math.PI*2;const th=lerp(0.2,0.42,(1-Math.cos(ph))/2)*Math.PI;ring.push(toChar(surf(th,ph,1.11)))}
 const r2=ring.map(p=>p.clone().add(new V3(0,0.013,0)));HB.add(loft([ring,r2]),{col:COL.boot,skin:sk})}
const hairGeo=HB.build();
const hairMat=toon({vertexColors:true,skinning:true,side:THREE.DoubleSide});
const hair=new THREE.SkinnedMesh(hairGeo,hairMat);hair.name='Hair and goggles';hair.bind(skel,new M4());hair.frustumCulled=false;char.add(hair);

// ---------- animation: the game's walk formula on Anny's skeleton ----------
const restL={},restW={};bones.forEach((b,i)=>{restL[b.name]=b.quaternion.clone();restW[b.name]=restQ(i)});
const rootRestPos=bones[0].position.clone();
const _q=new Q(),_q2=new Q(),_ex=new V3(1,0,0),_ey=new V3(0,1,0),_ez=new V3(0,0,1);
// apply a rotation D (given in character axes, relative to the parent) to a bone
function drive(n,D){const W=restW[n];const b=bones[BN[n]];b.quaternion.copy(restL[n]).multiply(_q2.copy(W).invert().multiply(D).multiply(W))}
const rx=a=>new Q().setFromAxisAngle(_ex,a),ry=a=>new Q().setFromAxisAngle(_ey,a),rz=a=>new Q().setFromAxisAngle(_ez,a);
// the game's armPose: swing about X, lift about Z, elbow bend about the swung axis
const straight={};for(const s of['l','r']){const sh=restPos('upperarm_'+s),el=restPos('lowerarm_'+s),wr=restPos('hand_'+s);
 const up=el.clone().sub(sh).normalize(),fo=wr.clone().sub(el).normalize();straight[s]=new Q().slerp(new Q().setFromUnitVectors(fo,up),0.92)}
function armPose(s,sw,rzA,fx){const side=s==='l'?1:-1,down=-side*0.5;drive('upperarm_'+s,rx(sw).multiply(rz(down+side*rzA)));drive('lowerarm_'+s,rx(fx).multiply(straight[s]))}

let mode='walk',mv=1,ph=0,turn=false,yaw=0,blink=2,tAll=0,speed=1.4,ly=0,scroll=0;
function animate(dt){tAll+=dt;const t=tAll;if(window.__rest){bones.forEach(b=>b.quaternion.copy(restL[b.name]));return}
 const target=mode==='walk'?1:0;mv+=(target-mv)*Math.min(1,dt*4);
 ph+=dt*speed*3.2*Math.max(mv,0.0001);
 bones.forEach(b=>b.quaternion.copy(restL[b.name]));
 // game: pose(a,dt)
 const s=Math.sin(ph)*0.7*mv,c=Math.cos(ph)*mv;
 const ll=s,rl=-s,llo=Math.max(0,c),rlo=Math.max(0,-c);
 let la=-s,ra=s,laz=0,raz=0,lalo=-0.22-mv*0.4,ralo=lalo;
 const br=Math.sin(t*1.7);
 if(mv<0.98){const k=1-mv;const gs=Math.max(0,Math.sin(t*0.55)-0.5)*2*0.55;ra=lerp(ra,-gs*1.05,k);ralo=lerp(ralo,-0.25-gs*1.25,k);raz=lerp(0,0.07+gs*0.2,k);laz=lerp(0,-0.07-br*0.015,k);la=lerp(la,br*0.02,k)}
 // game -> Anny bone map: ll/la are the character's right side, rl/ra the left
 drive('thigh_r',rx(ll));drive('thigh_l',rx(rl));drive('calf_r',rx(llo));drive('calf_l',rx(rlo));
 drive('foot_r',rx(-llo*0.5+Math.max(0,-ll)*0.3));drive('foot_l',rx(-rlo*0.5+Math.max(0,-rl)*0.3));
 armPose('r',la,laz,lalo);armPose('l',ra,-raz,ralo);
 // game: hiPose head look and breathing
 let lyT=Math.sin(t*0.45)*0.3+Math.sin(t*1.3)*0.08;ly+=(lyT-ly)*Math.min(1,dt*4);
 drive('head',ry(ly*0.65*0.6).multiply(rx(Math.sin(t*0.7)*0.05)).multiply(rz(Math.sin(t*0.37)*0.03)));drive('neck_01',ry(ly*0.35*0.6));
 drive('spine_01',rx(mv*0.04));
 drive('pelvis',ry(Math.sin(ph)*0.06*mv).multiply(rz(Math.cos(ph)*0.025*mv)));
 bones[0].position.copy(rootRestPos);char.position.y=Math.abs(Math.sin(ph))*0.04*mv;
 const breath=(0.5+0.5*br)*0.55;body.morphTargetInfluences[0]=breath;cloth.morphTargetInfluences[0]=breath;
 const build=+document.getElementById('sBuild').value;body.morphTargetInfluences[1]=build;cloth.morphTargetInfluences[1]=build;
 // blink (game timing)
 blink-=dt;if(blink<-0.14)blink=1.5+Math.random()*4.5;fTex.offset.x=blink<0?0.5:0;
 // ground scrolls at walking speed
 scroll+=dt*speed*mv;gTex.offset.y=scroll/(12/4);
}

// ---------- orbit camera ----------
let az=0.5,el=0.12,dist=3.1;const tgt=new V3(0,0.95,0);
const cv=R.domElement,ptrs=new Map();let pinch=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY})});
cv.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const p=ptrs.get(e.pointerId);
 if(ptrs.size===1){az-=(e.clientX-p.x)*0.008;el=clamp(el+(e.clientY-p.y)*0.006,-0.25,1.2)}
 else{const o=[...ptrs.entries()].find(([k])=>k!==e.pointerId)[1];const d0=Math.hypot(p.x-o.x,p.y-o.y),d1=Math.hypot(e.clientX-o.x,e.clientY-o.y);dist=clamp(dist*d0/Math.max(1,d1),0.9,7)}
 ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY})});
const up=e=>ptrs.delete(e.pointerId);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();dist=clamp(dist*Math.exp(e.deltaY*0.001),0.9,7)},{passive:false});
function placeCam(){const d=dist;tgt.y=lerp(1.45,0.95,clamp((d-1)/2,0,1));cam.position.set(tgt.x+Math.sin(az)*Math.cos(el)*d,tgt.y+Math.sin(el)*d,tgt.z+Math.cos(az)*Math.cos(el)*d);cam.lookAt(tgt)}

// ---------- UI ----------
const bW_=document.getElementById('bWalk'),bI=document.getElementById('bIdle'),bT=document.getElementById('bTurn');
const setMode=m=>{mode=m;bW_.setAttribute('aria-pressed',m==='walk');bI.setAttribute('aria-pressed',m==='idle')};
bW_.onclick=()=>setMode('walk');bI.onclick=()=>setMode('idle');bT.onclick=()=>{turn=!turn;bT.setAttribute('aria-pressed',turn)};
document.getElementById('sSpeed').oninput=e=>speed=+e.target.value;
if(matchMedia('(max-width:560px)').matches)document.getElementById('spec').open=false;
const triCount=g=>(g.index?g.index.count:g.attributes.position.count)/3;
const parts=[['Anny body (visible part)',body,'CC0 mesh'],['Clothes',cloth,'ours'],['Anime head and ears',headMesh,'ours'],['Hair and goggles',hair,'ours']];
const charTris=parts.reduce((a,p)=>a+triCount(p[1].geometry),0);
document.getElementById('parts').innerHTML='<tr><td>Part</td><td>Triangles</td><td>Calls</td></tr>'+parts.map(p=>`<tr><td>${p[0]}</td><td>${Math.round(triCount(p[1].geometry)).toLocaleString('en-US')}</td><td>1</td></tr>`).join('')+
 `<tr class="tot"><td>Selvari total</td><td>${Math.round(charTris).toLocaleString('en-US')}</td><td>${parts.length}</td></tr>`+
 `<tr><td colspan="3" style="color:var(--muted);text-align:left;padding-top:6px">Anny body: ${J.extras.tris_full_body_minus_head.toLocaleString('en-US')} → ${J.extras.tris.toLocaleString('en-US')} triangles after decimation, ${bodyIdx.length/3|0} drawn (the rest is under clothes). ${NB} bones, ${morphNames.length} blend shapes.</td></tr>`;
const live=document.getElementById('live');
window.__stats={charTris,calls:parts.length,body:bodyIdx.length/3,full:J.extras.tris_full_body_minus_head};

function resize(){const w=stage.clientWidth,h=stage.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?44:32;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
let last=performance.now(),fr=0,facc=0;
function frame(now){const dt=Math.min(0.05,(now-last)/1000);last=now;
 if(!window.__freeze){animate(dt);if(turn)az+=dt*0.35}
 placeCam();R.render(scene,cam);
 fr++;facc+=dt;if(facc>0.5){live.textContent=`Live frame: ${R.info.render.triangles.toLocaleString('en-US')} triangles, ${R.info.render.calls} draw calls (incl. ground and shadow) · ${Math.round(fr/facc)} fps`;fr=0;facc=0}
 requestAnimationFrame(frame)}
window.__dbg={drive,rx,ry,rz,bones,restL,restW,BN};window.__anim=animate;window.__setCam=(a,e,d)=>{az=a;el=e;dist=d};window.__mode=setMode;
requestAnimationFrame(frame);
})();
