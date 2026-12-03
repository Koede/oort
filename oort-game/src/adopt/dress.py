# dress.py (adopt group "dress": issues #16 #33 #37, 3 Dec round). build.py runs it before the final write. See dress.ADOPT.md.
# 1. Pebbles (#33): gqPebbles now walks the cells NEAREST FIRST, so the 900 cap trims the far edge instead of leaving a whole side bare;
#    the stones lose the lavender swatches (earth and limestone only); GNQ.dm scales density and GNQ.cap is the cap (presets below).
# 2. Dressing (#37): the placeholder boxes in each building site's pile (12 limestone boxes, one indigo box) are hidden and replaced by an
#    irregular ashlar heap with rubble chips, a draped tarp over a crate, and a tool crate with a shovel, pick, mallet and rope coil;
#    CC0 crate, sack and bucket props stand beside them. The grain stack's box "tarp" becomes a draped tarp over six sacks that rises
#    and falls with the grain. The mason's yard and sawpit get a tool kit and chips. No sim state, no saves, seeded by position only.
DRESS_JS = r'''
// ---------- dress.js: site piles, tarps, tool kits (inlined after props.js; reads THREE, scene, lots, hAt, PR, prAdd, prDel, prR, prOk, prClear) ----------
const DS={on:1,t:0,cap:24,mats:null,ready:0,free:{heap:[],tarp:[],kit:[]},top:{heap:0,tarp:0,kit:0},yards:0,gr:0,n:0};
const dsM=(x,y,z,rx,ry,rz,sx,sy,sz)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz));
// merge [geometry, matrix, hex, jitter] pieces into one flat-shaded, vertex-coloured BufferGeometry
function dsMerge(list){const P=[],N=[],C=[],col=new THREE.Color(),nm=new THREE.Matrix3(),v=new THREE.Vector3();let q=0;
 for(const[g0,m,hex,jit]of list){const g=g0.index?g0.toNonIndexed():g0;nm.getNormalMatrix(m);const pa=g.attributes.position,na=g.attributes.normal;col.setHex(hex);
  for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(m);P.push(v.x,v.y,v.z);v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);
   const k=1+(jit||0)*(((((q+i)*2654435761)>>>0)%1000)/1000-.5);C.push(col.r*k,col.g*k,col.b*k)}q+=pa.count}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g}
const dsBox=new THREE.BoxGeometry(1,1,1),dsRock=new THREE.DodecahedronGeometry(1,0),dsBall=new THREE.IcosahedronGeometry(1,1),dsTor=new THREE.TorusGeometry(1,.28,5,12);
const dsh=(a,b,c)=>prR(a*7+13,b*3+5,c);
// ashlar heap: dressed blocks in rough bond, two leaning slabs, rubble chips round the foot. About 1.7 x 1.1 m, 0.8 m high.
function dsHeapGeo(){const L=[],LIME=[0xe9e1d0,0xe2d9c6,0xdcd2bd,0xcfc6b2,0xd9cfb8],GREY=[0xa9a49a,0xb8b1a1,0x9a958d];
 const rows=[[6,-.34],[5,.0],[3,.24]];let c=0;
 rows.forEach(([n,zz],r)=>{for(let k=0;k<n;k++,c++){const x=(k-(n-1)/2)*.55+(dsh(c,1,1)-.5)*.06,z=zz+(dsh(c,2,1)-.5)*.12+(r===1?.18:0);
  for(let lv=0;lv<(r===2?2:3-(r===1?0:0));lv++){if(r===0&&lv===2&&k%2)continue;if(r===1&&lv===2&&k>2)continue;
   L.push([dsBox,dsM(x+(lv&1?.12:0),.12+lv*.25,z,0,(dsh(c,lv,3)-.5)*.22,0,.5+(dsh(c,lv,4)-.5)*.08,.24+(dsh(c,lv,5)-.5)*.03,.34+(dsh(c,lv,6)-.5)*.06),LIME[(c*3+lv)%LIME.length],.12])}}});
 L.push([dsBox,dsM(.35,.5,.62,.5,.2,.0,.06,.62,.7),0xd9cfb8,.1],[dsBox,dsM(-.3,.45,.66,.58,-.15,0,.06,.56,.66),0xe2d9c6,.1]);
 for(let i=0;i<22;i++){const a=dsh(i,7,1)*6.28,r=.95+dsh(i,8,1)*.5,s=.035+dsh(i,9,1)*.06;L.push([dsRock,dsM(Math.cos(a)*r*1.15,s*.5,Math.sin(a)*r*.75,dsh(i,1,2)*3,dsh(i,2,2)*6,0,s*1.2,s*.7,s),GREY[i%3],.2])}
 return dsMerge(L)}
// a tarp draped over a crate stack: heightfield with a plateau, folds at the edges, a seam, four weight stones. Local origin on the ground, plateau 1.1 x 0.8, 0.7 high.
const DS_TH=(x,z)=>{const dx=Math.max(0,Math.abs(x)-.55),dz=Math.max(0,Math.abs(z)-.4),d=Math.hypot(dx,dz),t=Math.min(1,d/.55);return .02+.68*(1-t*t*(3-2*t))+.05*Math.sin(x*7.3+z*3.1)*(1-t*.6)*(d>0?1:.4)+.035*Math.sin(x*3.7-z*9.1+1)*t*(1-t)*2};
function dsTarpGeo(){const NX=20,NZ=16,X=1.1,Z=.95,P=[],C=[],I=[],col=new THREE.Color();
 for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const x=-X+2*X*i/NX,z=-Z+2*Z*j/NZ;P.push(x,DS_TH(x,z),z);
  const seam=Math.abs(Math.abs(x)-.42)<.035?1.28:1,k=(.92+(dsh(i,j,4)-.5)*.14)*seam;col.setHex(0x565b72);C.push(col.r*k,col.g*k,col.b*k)}
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;I.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
 const ng=g.toNonIndexed();ng.computeVertexNormals();
 const L=[];for(const[x,z]of[[-.86,-.62],[.86,-.62],[-.86,.62],[.86,.62]]){const s=.07+dsh(x*9|0,z*9|0,5)*.03;L.push([dsRock,dsM(x,DS_TH(x,z)+s*.5,z,.4,x*4,0,s*1.3,s*.8,s),0x8f8a84,.15])}
 const st=dsMerge(L),pa=ng.attributes.position,sp=st.attributes.position,out=new THREE.BufferGeometry();
 const cat=(n)=>{const a=ng.attributes[n].array,b=st.attributes[n].array,r=new Float32Array(a.length+b.length);r.set(a);r.set(b,a.length);return new THREE.BufferAttribute(r,3)};
 out.setAttribute('position',cat('position'));out.setAttribute('normal',cat('normal'));out.setAttribute('color',cat('color'));return out}
// tool kit: a tool crate with a shovel, pick and hammer standing out of it, a shovel and a mallet on the ground, a rope coil. About 1.4 x 1.1 m.
function dsKitGeo(){const W=0x8a6a47,W2=0x7a5a3a,FE=0x4a4860,HEMP=0xb59d6e,L=[];
 L.push([dsBox,dsM(0,.16,0,0,.1,0,.62,.32,.4),W,.14]);
 L.push([dsBox,dsM(-.12,.62,.02,0,0,.42,.04,.95,.04),W2,.1],[dsBox,dsM(-.3,.32,.02,0,0,.42,.2,.26,.025),FE,.1]);          // shovel upright
 L.push([dsBox,dsM(.08,.55,-.04,.05,0,-.3,.04,.8,.04),W2,.1],[dsBox,dsM(.2,.9,-.04,.05,0,-.3,.4,.06,.06),FE,.1]);         // pick upright
 L.push([dsBox,dsM(.16,.5,.06,-.1,0,-.05,.035,.6,.035),W,.1],[dsBox,dsM(.17,.8,.06,-.1,0,-.05,.17,.1,.1),FE,.1]);        // hammer upright
 L.push([dsBox,dsM(.1,.03,.62,0,.5,0,.95,.04,.04),W2,.1],[dsBox,dsM(.57,.03,.5,0,.5,0,.22,.03,.2),FE,.1]);               // shovel on the ground
 L.push([dsBox,dsM(-.5,.04,.55,0,-.3,0,.05,.05,.46),W,.1],[dsBox,dsM(-.52,.07,.33,0,-.3,0,.16,.15,.2),W2,.1]);           // mallet
 L.push([dsTor,dsM(.62,.05,-.4,1.5708,0,0,.2,.2,.9),HEMP,.2],[dsTor,dsM(.62,.1,-.4,1.5708,.4,0,.16,.16,.9),HEMP,.2]);
 return dsMerge(L)}
// grain: six sacks under the tarp, pyramid 3 + 2 + 1
function dsSackGeo(){const L=[];[[-.55,0,0],[0,0,0],[.55,0,0],[-.28,.3,0],[.28,.3,0],[0,.6,0]].forEach(([x,y,z],i)=>L.push([dsBall,dsM(x,.2+y,z+(dsh(i,1,6)-.5)*.1,0,dsh(i,2,6)*3,0,.34,.2,.24),i%2?0xd9b25a:0xc9a24c,.15]));return dsMerge(L)}
function dsInit(){if(DS.ready)return;DS.mat=new THREE.MeshLambertMaterial({vertexColors:true});
 DS.geo={heap:dsHeapGeo(),tarp:dsTarpGeo(),kit:dsKitGeo()};DS.im={};
 for(const k in DS.geo){const im=new THREE.InstancedMesh(DS.geo[k],DS.mat,DS.cap);im.count=0;im.frustumCulled=false;im.matrixAutoUpdate=false;im.name='dress.'+k;scene.add(im);DS.im[k]=im}
 DS.zero=new THREE.Matrix4().makeScale(0,0,0);DS.ready=1}
const dsG=(x,z,r)=>{let y=hAt(x,z);for(let k=0;k<6;k++){const a=k*1.047;y=Math.min(y,hAt(x+Math.sin(a)*r,z+Math.cos(a)*r))}return y-.02};
function dsPut(kind,x,z,ry,sc,r){const im=DS.im[kind];let i=DS.free[kind].length?DS.free[kind].pop():DS.top[kind]++;if(i>=DS.cap){DS.top[kind]=DS.cap;return null}
 im.setMatrixAt(i,dsM(x,dsG(x,z,r),z,0,ry,0,sc,sc,sc));im.count=Math.max(im.count,i+1);im.instanceMatrix.needsUpdate=true;return{kind,i,x,z}}
function dsDrop(h){if(!h)return;const im=DS.im[h.kind];im.setMatrixAt(h.i,DS.zero);im.instanceMatrix.needsUpdate=true;DS.free[h.kind].push(h.i)}
// building site: pile is a Group at (L.sx, ground, L.sz); its boxes are in pile-local coordinates
function dsSite(L){const x0=L.sx,z0=L.sz,key=Math.round(L.x)*31+Math.round(L.z)*17,R=[],ry=(dsh(key,1,7)-.5)*.5;
 for(const c of L.pile.children){if(!c.isMesh||c.geometry!==GB)continue;const s=c.scale;
  if(Math.abs(s.x-.5)<.01&&Math.abs(s.y-.24)<.01&&Math.abs(s.z-.44)<.01)c.visible=false;                     // the 12 limestone boxes
  else if(Math.abs(s.x-.8)<.01&&Math.abs(s.y-.5)<.01&&Math.abs(s.z-.6)<.01)c.visible=false}                   // the indigo box
 R.push(dsPut('heap',x0-.75,z0+.45,ry,1,1.1),dsPut('tarp',x0-1.0,z0+1.4,Math.PI/2*0+ry*2,1,.9),dsPut('kit',x0+1.05,z0+2.45,.6+dsh(key,2,7)*1.2,1,.7));
 L.ds={h:R.filter(Boolean),p:null,x:x0,z:z0,key}}
function dsSiteProps(L){const d=L.ds,x0=d.x,z0=d.z,key=d.key,P=[];
 for(const[id,lx,lz,ry,sc,o]of[['crateAs',1.05,1.35,.3,1,{}],['crateBs',1.1,1.35,.9,.8,{dy:.5}],['sack',1.75,2.05,2.1,.9,{}],['bucket',.55,2.75,1.1,1,{}],['sack',2.0,1.45,.4,.8,{}]]){
  if(id==='crateBs'&&dsh(key,3,7)<.35)continue;const h=prAdd(id,x0+lx,z0+lz,ry+dsh(key,lx*9|0,8)*.6,Object.assign({sc,wear:false},o));if(h)P.push(h)}
 d.p=P}
function dsFree(L){const d=L.ds;if(!d)return;for(const h of d.h)dsDrop(h);if(d.p)for(const h of d.p)prDel(h);L.ds=null}
// grain stack at the first field: sacks under a tarp that rises and falls with the grain (grain.js sets S.m.scale.y)
function dsGrain(){const S=typeof GN!=='undefined'&&GN&&GN.stack;if(!S||!S.m||DS.gr)return;const g=S.m.parent;if(!g)return;DS.gr=1;
 for(const c of g.children)c.visible=false;
 const y=hAt(S.x,S.z)-.02,sk=new THREE.Mesh(dsSackGeo(),DS.mat);sk.position.set(0,y,0);sk.scale.set(1.15,1,1.15);g.add(sk);
 const tp=new THREE.Mesh(DS.geo.tarp,DS.mat);tp.position.set(0,y,0);tp.rotation.y=.4;g.add(tp);DS.tp=tp;DS.gm=S.m}
function dsGrainTick(){if(!DS.tp||!DS.gm)return;const k=Math.max(.35,Math.min(1.5,DS.gm.scale.y/1.2));DS.tp.scale.set(1.5,k*.95,1.3)}
// yards: a tool kit and a few chips at the mason's yard and sawpit, on open ground a few metres off the centre
function dsYards(){if(DS.yards||!PR.ready||performance.now()-PR.t0<3500)return;DS.yards=[];
 for(const[o,k]of[[typeof MY!=='undefined'&&MY,11],[typeof SP!=='undefined'&&SP,12]]){if(!o||typeof o.x!=='number')continue;
  for(let t=0;t<30;t++){const a=dsh(k,t,9)*6.28,d=4.2+dsh(k,t,10)*3,x=o.x+Math.sin(a)*d,z=o.z+Math.cos(a)*d;if(!prOk(x,z)||!prClear(x,z,.8))continue;const h=dsPut('kit',x,z,dsh(k,t,11)*6.28,1,.7);if(h)DS.yards.push(h);break}}}
function dsTick(dt){if(!DS.on)return;dsGrainTick();const now=performance.now();if(now-DS.t<600)return;DS.t=now;if(typeof lots==='undefined'||!lots.seeded||typeof THREE==='undefined')return;
 try{dsInit();dsGrain();
  for(const L of lots){if(L.active&&!L.done&&L.pile&&L.sx!=null){if(!L.ds)dsSite(L);if(L.ds&&!L.ds.p&&PR.ready&&performance.now()-PR.t0>3500)dsSiteProps(L)}else if(L.ds)dsFree(L)}
  dsYards()}catch(e){DS.on=0;console.log('[dress] off: '+e.message)}}
window.__dress={DS,tick:dsTick,at:()=>({grain:typeof GN!=='undefined'&&GN.stack?{x:GN.stack.x,z:GN.stack.z}:null,mason:typeof MY!=='undefined'?{x:MY.x,z:MY.z}:null,saw:typeof SP!=='undefined'?{x:SP.x,z:SP.z}:null,kits:(DS.yards||[]).length,kit0:DS.yards&&DS.yards[0]?{x:DS.yards[0].x,z:DS.yards[0].z}:null,kit1:DS.yards&&DS.yards[1]?{x:DS.yards[1].x,z:DS.yards[1].z}:null})};
'''
rep("window.__props={PR,tint:prTint,", DRESS_JS + "window.__props={PR,tint:prTint,")
rep("prTick(dt);", "prTick(dt);dsTick(dt);")

# ---- pebbles ----
# nearest cells first: the cap now trims the far edge (which also fades out), never a whole side
rep("function gqPebbles(){", "const GDO=(()=>{const a=[];for(let dj=-12;dj<=12;dj++)for(let di=-12;di<=12;di++)a.push([di,dj,di*di+dj*dj]);a.sort((p,q)=>p[2]-q[2]);return a})();\nfunction gqPebbles(){")
rep("for(let j=j0;j<=j1&&n<GNQ.cap;j++)for(let i=i0;i<=i1&&n<GNQ.cap;i++){\n  const c=j*GW+i;",
    "for(const o of GDO){if(n>=GNQ.cap||o[2]>(R/2+1)*(R/2+1))break;const i=CI(cx)+o[0],j=CJ(cz)+o[1];if(i<0||i>=GW||j<0||j>=115)continue;\n  const c=j*GW+i;")
rep("const wxm=wx(i),wzm=wz(j),cnt=Math.floor(dens)+(gcH(i,j,21)<dens%1?1:0);", "dens*=GNQ.dm;const wxm=wx(i),wzm=wz(j),cnt=Math.floor(dens)+(gcH(i,j,21)<dens%1?1:0);")
rep("const GNQ={on:1,R:20,cap:900,", "const GNQ={on:1,R:20,cap:1200,dm:1,")
# earth and limestone only: the lavender slate swatches (0x8C86A0, 0x7D7A86) go
rep("GNQ.pal=[0x8C86A0,0x9A8F86,0xB3A58E,0x7D7A86,0xA68F72,0xC2B8A0]", "GNQ.pal=[0xA39A8C,0xA8977F,0xB9A78A,0x938A7D,0xA68F72,0xC4B79A]")
