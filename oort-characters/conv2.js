// VRM0 (glb) -> compact json+bin with body regions, tintable parts, elf-ear morph. usage: node conv2.js A
const fs=require('fs'),N=process.argv[2],b=fs.readFileSync(N+'.vrm');const jl=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+jl).toString()),bin=b.slice(20+jl+8);
const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function acc(i){const a=j.accessors[i],bv=j.bufferViews[a.bufferView],T=CT[a.componentType],n=NC[a.type],st=bv.byteStride||T.BYTES_PER_ELEMENT*n,o=(bv.byteOffset||0)+(a.byteOffset||0),out=new T(a.count*n),dv=new DataView(bin.buffer,bin.byteOffset);
 const rd={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];for(let k=0;k<a.count;k++)for(let c=0;c<n;c++)out[k*n+c]=dv[rd](o+k*st+c*T.BYTES_PER_ELEMENT,true);return out}
const par=new Array(j.nodes.length).fill(-1);j.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>par[c]=i));
const keepB=i=>/^J_Bip_|^J_Adj_|^Root$/.test(j.nodes[i].name)&&!/_end$/.test(j.nodes[i].name);
const used=new Set;j.skins.forEach(s=>s.joints.forEach(q=>{let x=q;while(x>=0){if(keepB(x))used.add(x);x=par[x]}}));
const order=[];const visit=i=>{if(used.has(i))order.push(i);(j.nodes[i].children||[]).forEach(visit)};j.nodes.forEach((n,i)=>{if(par[i]<0)visit(i)});
const bi=new Map(order.map((n,k)=>[n,k]));const anc=i=>{let x=i;while(!bi.has(x))x=par[x];return bi.get(x)};
const wpos=i=>{let p=[0,0,0],x=i;while(x>=0){const t=j.nodes[x].translation||[0,0,0];p=[p[0]-t[0],p[1]+t[1],p[2]-t[2]];x=par[x]}return p};
const bones=order.map(n=>{let p=par[n];while(p>=0&&!bi.has(p))p=par[p];const a=wpos(n),q=p>=0?wpos(p):[0,0,0];return{n:j.nodes[n].name.replace(/^J_(Bip|Adj)_/,''),p:p>=0?bi.get(p):-1,t:[a[0]-q[0],a[1]-q[1],a[2]-q[2]].map(v=>+v.toFixed(5))}});
const reg=n=>/Neck|Head|Eye/.test(n)?'neck':/Hips|Spine|Chest|Shoulder/.test(n)?'torso':/UpperArm/.test(n)?'uarm':/LowerArm/.test(n)?'larm':/UpperLeg/.test(n)?'uleg':/LowerLeg/.test(n)?'lleg':/Foot|Toe/.test(n)?'foot':'hand';
const P=[],Nn=[],U=[],J=[],W=[],tris={},morph={};let base=0;const want={Blink:13,A:37,Joy:3,O:41,Sorrow:4,Angry:1,Fun:2};const vp=j.extensions.VRM.materialProperties;let hairN=0;const hairMap={};
for(const m of j.meshes){const p0=m.primitives[0],pos=acc(p0.attributes.POSITION),nor=acc(p0.attributes.NORMAL),uv=acc(p0.attributes.TEXCOORD_0),jo=acc(p0.attributes.JOINTS_0),we=acc(p0.attributes.WEIGHTS_0),n=pos.length/3;
 const sk=j.skins[j.nodes.find(q=>q.mesh===j.meshes.indexOf(m)).skin].joints;
 for(let k=0;k<n;k++){P.push(-pos[k*3],pos[k*3+1],-pos[k*3+2]);Nn.push(-nor[k*3],nor[k*3+1],-nor[k*3+2]);U.push(uv[k*2],uv[k*2+1]);const acc2=new Map;let s=0;for(let c=0;c<4;c++){const w=we[k*4+c];if(w>0){const q=anc(sk[jo[k*4+c]]);acc2.set(q,(acc2.get(q)||0)+w);s+=w}}const e=[...acc2].sort((a,b)=>b[1]-a[1]);for(let c=0;c<4;c++){J.push(e[c]?e[c][0]:0);W.push(e[c]?e[c][1]/s:0)}}
 if(p0.targets)for(const[nm,ti]of Object.entries(want)){const d=acc(p0.targets[ti].POSITION),sp=[];for(let k=0;k<n;k++){const x=d[k*3],y=d[k*3+1],z=d[k*3+2];if(Math.abs(x)+Math.abs(y)+Math.abs(z)>1e-5)sp.push(base+k,-x,y,-z)}morph[nm]=sp}
 for(const p of m.primitives){const nm=j.materials[p.material].name;if(/CLOTH|EyeExtra/.test(nm))continue;const ix=acc(p.indices);const mp=vp.find(q=>q.name===nm),tex=j.images[j.textures[mp.textureProperties._MainTex].source].name;
  let key=/FaceMouth/.test(nm)?'Mouth':/EyeWhite/.test(nm)?'EyeWhite':/Eyeline/.test(nm)?'Eyeline':/Eyelash/.test(nm)?'Eyelash':/Brow/.test(nm)?'Brow':/Highlight/.test(nm)?'Highlight':/Face_00_SKIN/.test(nm)?'Face':/Iris/.test(nm)?'Iris':/HAIR/.test(nm)?(hairMap[nm]||(hairMap[nm]='Hair'+(++hairN))):/Body/.test(nm)?'Body':nm;
  for(let t=0;t<ix.length;t+=3){const v=[ix[t]+base,ix[t+1]+base,ix[t+2]+base];let k2=key;
   if(key==='Iris')k2=(P[v[0]*3]+P[v[1]*3]+P[v[2]*3])>0?'IrisL':'IrisR';
   if(key==='Body'){const sc={};for(const q of v)for(let c=0;c<4;c++){const r=reg(bones[J[q*4+c]].n);sc[r]=(sc[r]||0)+W[q*4+c]}k2=Object.entries(sc).sort((a,b)=>b[1]-a[1])[0][0]}
   (tris[k2]=tris[k2]||{tex:key==='Body'?null:tex,ix:[]}).ix.push(v[0],v[1],v[2])}}
 base+=n}
// elf ears: stretch the ear tips of the face skin outwards, up and back
{const fv=new Set(tris.Face.ix),x0=.079;let xm=0,yc=0,c=0;for(const v of fv){const x=Math.abs(P[v*3]);if(x>x0){xm=Math.max(xm,x);yc+=P[v*3+1];c++}}yc/=c;const sp=[];for(const v of fv){const x=P[v*3],ax=Math.abs(x);if(ax>x0){const t=Math.pow((ax-x0)/(xm-x0),1.3),dy=P[v*3+1]-yc;sp.push(v,Math.sign(x)*t*.17,t*.055-dy*t*.75,-t*.06-(P[v*3+2]+.02)*t*.5)}}morph.Elf=sp;console.log('ear verts',sp.length/4,'xm',xm.toFixed(3),'yc',yc.toFixed(3))}
// compact
const orderK=['neck','torso','uarm','larm','hand','uleg','lleg','foot','Face','Mouth','EyeWhite','IrisL','IrisR',...Object.keys(tris).filter(k=>/^Hair/.test(k)).sort(),'Eyeline','Brow','Eyelash','Highlight'].filter(k=>tris[k]);
const remap=new Map,I=[],groups=[],mats=[];for(const k of orderK){const st=I.length;for(const v of tris[k].ix){if(!remap.has(v))remap.set(v,remap.size);I.push(remap.get(v))}groups.push({m:mats.length,s:st,c:I.length-st});mats.push({n:k,tex:tris[k].tex})}
const nv=remap.size,inv=new Int32Array(nv);for(const[o,n]of remap)inv[n]=o;const pk=(A,n)=>{const out=[];for(let k=0;k<nv;k++)for(let c=0;c<n;c++)out.push(A[inv[k]*n+c]);return out};
const parts=[];let off=0;const meta={name:N,nv,ni:I.length,bones,groups,mats,morph:{},o:{}};
const push=(k,ta)=>{const buf=Buffer.from(ta.buffer,ta.byteOffset,ta.byteLength);meta.o[k]=[off,ta.length];parts.push(buf);off+=buf.length;if(off%4){const pad=Buffer.alloc(4-off%4);parts.push(pad);off+=pad.length}};
push('p',Int16Array.from(pk(P,3),v=>Math.round(v*16000)));push('n',Int8Array.from(pk(Nn,3),v=>Math.round(v*127)));push('u',Uint16Array.from(pk(U,2),v=>Math.round(Math.min(1,Math.max(0,v))*65535)));push('j',Uint8Array.from(pk(J,4)));push('w',Uint8Array.from(pk(W,4),v=>Math.round(v*255)));push('i',Uint16Array.from(I));
for(const[nm,sp]of Object.entries(morph)){const rows=[];for(let k=0;k<sp.length;k+=4)if(remap.has(sp[k]))rows.push([remap.get(sp[k]),sp[k+1],sp[k+2],sp[k+3]]);const c=rows.length,ix=new Uint16Array(c),d=new Int16Array(c*3);rows.forEach((r,k)=>{ix[k]=r[0];for(let q=0;q<3;q++)d[k*3+q]=Math.round(r[1+q]*32000)});push('mi_'+nm,ix);push('md_'+nm,d);meta.morph[nm]=c}
fs.writeFileSync(N+'2.bin',Buffer.concat(parts));fs.writeFileSync(N+'2.json',JSON.stringify(meta));
console.log(N,'verts',nv,'tris',I.length/3,'bones',bones.length,'bin',off,groups.map((g,i)=>mats[i].n+':'+g.c/3).join(' '));
