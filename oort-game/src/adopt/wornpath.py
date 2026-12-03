# wornpath: walked lines wear into real ground geometry, and pavers fill the rut back to grass level.
# (Forest, 3 Dec 2026: "progressive indent as it gets worn down, then built back up to grass level when paved";
#  "natural line based paths, not texture splats"; "real grass tufts ... along the way"; decision cards: baked depth, no
#  shadow maps; builders pave by need and cost, which is the existing paver queue in paths.js.)
#
# How it works
# - Walked lines: every person (and the player) who steps from one 2 m cell into a neighbour adds wear to that EDGE.
#   So the track follows the line people actually walked, not a blob round a cell. Old streets at start (and after a
#   resume) are linked from tread: each worn cell joins its two best worn neighbours.
# - Each cell's edges become smooth curves through a per-game jittered control point (organic, stable per cell, no new
#   random stream: uses footsink's per-game salt). A distance field of those curves gives, per 0.25 m vertex:
#   trampled grass, bare earth, rut depth (up to about 15 cm), fill (paving) and cobble share.
# - Geometry: a fine patch mesh (0.25 m) replaces the 2 m terrain only on worn cells (the terrain shader discards those
#   cells through a small cover texture). The patch edge sits exactly on the terrain triangles, so there is no seam.
#   The patch is drawn with the terrain's own material chain (same map, detail and ground shaders), plus dirt, fill and
#   cobble colouring and baked cavity shading (ambient occlusion) so ruts read deep without shadow maps.
# - Real meshes near the player: grass tufts along the edges and thinning inside young tracks, pebbles in the dirt,
#   gravel on tier-2 paving, and modelled stones set flush on tier-3 paving (stones go in progressively while paving).
# - Paving: unchanged rules (paths.js): worn cells queue for pavers by need, cobbles cost rough stone. When a cell is
#   paved the rut fills with packed fill to grass level over about 12 s of game time, then stones go in (tier 3).
# - hAt follows the rut, so feet go down into it. Game logic that compares heights keeps using the untrodden ground.
# - Footsink keeps its stage and lamp logic; its coarse 4.5 cm vertex sink and its painted strips are switched off here
#   (this module replaces both).
# Cost: chunks of 12 x 12 cells, one draw call per worn chunk, rebuilt only when a quantised wear or paving stage changes,
# at most one chunk every 90 ms (about 1 to 3 ms each). Instances: 3 draw calls, near the player only (56 m).
# Group prefix WP. Tests: qa/wornpath/ (see the ADOPT note).

_WP_JS = r"""
// ---------- wornpath: walked lines sink into ruts, pavers fill them flush (adopt group wornpath) ----------
var WPtm,WPdtx;// set by the terrain block above (no initialiser here, or it would reset them)
var WPD=null,WPinP=0,WPmat=null,WPcov=null,WPcovD=null,WPon=0;
function WPoff(x,z){if(!WPD)return 0;const S=2/WP_S,fx=Math.min(Math.max((x+170)/S,0),WP_NX-1.001),fz=Math.min(Math.max((z+230)/S,0),WP_NZ-1.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j,a=j*WP_NX+i;
 return(WPD[a]*(1-u)+WPD[a+1]*u)*(1-v)+(WPD[a+WP_NX]*(1-u)+WPD[a+WP_NX+1]*u)*v}
var WP_S=8,WP_NX=GW*8+1,WP_NZ=GH*8+1,WP_CH=12,WP_CX=Math.ceil(GW/12),WP_CZ=Math.ceil(GH/12),WP_R=1.26,WP_SEG=6;
var WPstone=[],WPsmat=null,WPcamU={value:new THREE.Vector3()},WPE=new Map(),WPNE=[],WPstr=[],WPP=null,WPPq=null,WPdirty=new Set(),WPmesh=[],WPinst=[],WPseeded=0,WPlastB=0,WPlastI=0,WPpch=-1,WPinstDirty=1,WPpvT=0,WPim=null,WPstats={builds:0,ms:0,maxMs:0};
const WPss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
function WPh(c,k){let x=Math.imul(c+1,374761393)^Math.imul(k+7,668265263)^(typeof FSsalt==='number'?FSsalt:0)^0x5bd1e995;x=Math.imul(x^(x>>>13),1274126177);x^=x>>>16;return(x>>>0)/4294967296}
function WPvn(x,z,k){const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const h=(a,b)=>WPh((a&4095)*4096+(b&4095),k);
 const A=h(i,j),B=h(i+1,j),C=h(i,j+1),D=h(i+1,j+1);return A+(B-A)*u+(C-A)*v+(A-B-C+D)*u*v}
// ---- wear on edges between neighbouring cells ----
function WPedge(a,b,mk){if(a>b){const t=a;a=b;b=t}const k=a*NC+b;let e=WPE.get(k);if(!e&&mk){e={a,b,n:0,q:-1};WPE.set(k,e);(WPNE[a]||(WPNE[a]=[])).push(e);(WPNE[b]||(WPNE[b]=[])).push(e)}return e}
function WPw(e){return e.n<3?0:Math.min(1,Math.sqrt(e.n/140))}
function WPtouch(e){const q=Math.round(WPw(e)*24)*32+Math.round(Math.min(WPP[e.a],WPP[e.b])*16);if(q!==e.q){e.q=q;WPdirtyNode(e.a);WPdirtyNode(e.b)}}
function WPdirtyNode(c){WPstr[c]=null;const i=c%GW,j=c/GW|0;for(const di of[-2,2])for(const dj of[-2,2]){const ii=Math.min(GW-1,Math.max(0,i+di)),jj=Math.min(GH-1,Math.max(0,j+dj));WPdirty.add(((jj/WP_CH)|0)*WP_CX+((ii/WP_CH)|0))}}
function WPinc(a,b,amt){if(solid[a]||solid[b])return;const e=WPedge(a,b,1);e.n+=amt*(1-e.n/400);WPtouch(e)}
function WPdel(e){WPE.delete(e.a*NC+e.b);for(const c of[e.a,e.b]){const L=WPNE[c];if(L){const k=L.indexOf(e);if(k>=0)L.splice(k,1)}WPdirtyNode(c)}}
// join a worn cell to its two best worn neighbours (start of game, resume, and paved cells with no walked edge yet)
function WPlink(c,ok,n0){const i=c%GW,j=c/GW|0,cand=[];
 for(let d=0;d<8;d++){const ii=i+DX[d],jj=j+DZ[d];if(ii<0||jj<0||ii>=GW||jj>=GH)continue;const n=jj*GW+ii;if(solid[n]||!ok(n))continue;cand.push([Math.min(tread[c],tread[n])*(d<4?1:.7)+(paved[n]?50:0),n,d])}
 cand.sort((p,q)=>q[0]-p[0]);let k=0;for(const[s,n,d]of cand){if(k>=2)break;
  if(d>=4){const o1=j*GW+i+DX[d],o2=(j+DZ[d])*GW+i;if(cand.some(q=>q[1]===o1)&&cand.some(q=>q[1]===o2))continue}
  const e=WPedge(c,n,1);if(n0)e.n=Math.max(e.n,Math.min(n0,Math.min(tread[c],tread[n])));WPtouch(e);k++}}
function WPpaveT(c){return paved[c]?(lvA[c]>=3?1:.62):0}
function WPseed(){WPseeded=1;for(let c=0;c<NC;c++){WPP[c]=WPpaveT(c);WPPq[c]=Math.round(WPP[c]*16)}
 for(let c=0;c<NC;c++)if(!solid[c]&&(lvA[c]>=1||paved[c]))WPlink(c,n=>lvA[n]>=1||paved[n],400);
 for(let c=0;c<NC;c++)if(WPNE[c])WPdirtyNode(c)}
// ---- strokes: quadratic curves from edge midpoints through the cell's control point (ported from the swept-path draft) ----
function WPcx(c){return wx(c%GW)+(WPh(c,11)-.5)*.72}
function WPcz(c){return wz(c/GW|0)+(WPh(c,12)-.5)*.72}
function WPmk(out,ax,az,wa,pa,cx,cz,bx,bz,wb,pb){let px=ax,pz=az,pw=wa,pp=pa;for(let s=1;s<=WP_SEG;s++){const t=s/WP_SEG,u=1-t,x=u*u*ax+2*u*t*cx+t*t*bx,z=u*u*az+2*u*t*cz+t*t*bz,w=wa+(wb-wa)*t,p=pa+(pb-pa)*t;out.push(px,pz,x,z,pw,w,pp,p);px=x;pz=z;pw=w;pp=p}}
function WPstrokes(c){if(WPstr[c])return WPstr[c];const out=[],L=WPNE[c],C0=WPcx(c),C1=WPcz(c),info=[];
 if(L)for(const e of L){const w=WPw(e),p=Math.min(WPP[e.a],WPP[e.b]);if(w<=0&&p<=0)continue;const o=e.a===c?e.b:e.a,O0=WPcx(o),O1=WPcz(o),dx=O0-C0,dz=O1-C1,l=Math.hypot(dx,dz)||1;info.push({w,p,mx:(C0+O0)/2,mz:(C1+O1)/2,dx:dx/l,dz:dz/l})}
 if(info.length===1){const a=info[0];WPmk(out,a.mx,a.mz,a.w,a.p,(a.mx+C0)/2,(a.mz+C1)/2,C0,C1,a.w*.78,a.p)}
 else if(info.length>1){const used=new Uint8Array(info.length),pairs=[];
  for(let i=0;i<info.length;i++)for(let j=i+1;j<info.length;j++){const d=info[i].dx*info[j].dx+info[i].dz*info[j].dz;if(info.length===2||d<=.05){pairs.push([i,j]);used[i]=used[j]=1}}
  for(let i=0;i<info.length;i++)if(!used[i]){let b=-1,bd=9;for(let j=0;j<info.length;j++)if(j!==i){const d=info[i].dx*info[j].dx+info[i].dz*info[j].dz;if(d<bd){bd=d;b=j}}pairs.push([i,b])}
  for(const[i,j]of pairs){const p=info[i],q=info[j];WPmk(out,p.mx,p.mz,p.w,p.p,C0,C1,q.mx,q.mz,q.w,q.p)}}
 return WPstr[c]=out}
// ---- the swept cross-section (distance field of the strokes), in metres ----
const WPhw=w=>.26+.46*WPss(.1,1,w),WPdw=w=>.025*WPss(.3,.6,w)+.06*WPss(.5,.8,w)+.065*WPss(.75,1,w);
var F_bare=0,F_tr=0,F_dep=0,F_P=0,F_Dw=0,F_u=9,F_w=0,F_sand=0,F_cob=0;
function WPfield(x,z,S,list){F_bare=0;F_tr=0;F_dep=0;F_P=0;F_Dw=0;F_u=9;F_w=0;F_cob=0;if(!list||!list.length)return;
 const wob=(WPvn(x*1.35,z*1.35,21)-.5)*.17+(WPvn(x*3.9+3.3,z*3.9+1.7,22)-.5)*.08;let ws=0,ps=0,ds=0,pm=0;
 for(let k=0;k<list.length;k++){const o=list[k],ax=S[o],az=S[o+1],ex=S[o+2]-ax,ez=S[o+3]-az,px=x-ax,pz=z-az;let t=(px*ex+pz*ez)/(ex*ex+ez*ez+1e-9);t=t<0?0:t>1?1:t;
  const qx=px-ex*t,qz=pz-ez*t,d2=qx*qx+qz*qz;if(d2>WP_R*WP_R)continue;const d=Math.sqrt(d2),w0=S[o+4]+(S[o+5]-S[o+4])*t,p=S[o+6]+(S[o+7]-S[o+6])*t,dig=.8*WPss(0,.4,p),w=w0>dig?w0:dig;if(w<=.001)continue;
  const W=WPhw(w),dn=d+wob*(w<.6?w/.6:1);let u=dn/W;if(u<0)u=0;let bs=.52+.16*WPss(.75,1,w);bs=bs+(.86-bs)*WPss(0,.5,p);const D=WPdw(w);
  const dep=D*(1-WPss(bs,1.08,u))*(.86+.14*(1-Math.min(1,u*u/(bs*bs)))),pf=WPss(0,.6,p),blo=.62+.36*WPss(.45,.8,w),bare=WPss(.2,.75,w)*(1-WPss(blo+(bs-.03-blo)*pf,1.24+(bs+.09-1.24)*pf,u)),tr=WPss(0,.35,w)*(1-WPss(.6,1.6,u));
  const bareP=bare*(1-.85*WPss(.55,1,p));if(dep>F_dep)F_dep=dep;if(bareP>F_bare)F_bare=bareP;if(tr>F_tr)F_tr=tr;if(u<F_u){F_u=u;F_w=w}if(p>pm&&u<1)pm=p;
  let kk=1-u/1.25;if(kk>0){kk=kk*kk*kk;ws+=kk;ps+=kk*p;ds+=kk*D}}
 if(ws>1e-5){F_P=ps/ws;F_Dw=ds/ws}F_cob=WPss(.72,.95,pm)}
function WPsurf(){let y=-F_dep;F_sand=0;if(F_P>.001){const f=Math.min(1,F_P*2);let lvl=-F_Dw*(1-f)-.006*f;if(lvl>-.006)lvl=-.006;F_sand=WPss(-.006,.02,lvl-y)*WPss(0,.08,F_P);if(lvl>y)y=lvl}return y}
// ---- coarse terrain height on its own triangles (PlaneGeometry split: (i,j)(i,j+1)(i+1,j) and (i,j+1)(i+1,j+1)(i+1,j)) ----
function WPcy(i,j){i=i<0?0:i>170?170:i;j=j<0?0:j>115?115:j;const v=j*171+i,k=FSVK?FSVK[v]:-1;return k>=0?FSmesh.geometry.attributes.position.array[k*3+1]:hV[v]}
function WPcn(i,j,o){i=i<0?0:i>170?170:i;j=j<0?0:j>115?115:j;const k=FSVK[j*171+i],n=FSmesh.geometry.attributes.normal.array;o[0]=n[k*3];o[1]=n[k*3+1];o[2]=n[k*3+2]}
function WPtri(i,j,u,v){const ha=WPcy(i,j),hb=WPcy(i,j+1),hc=WPcy(i+1,j+1),hd=WPcy(i+1,j);return u+v<=1?ha+(hd-ha)*u+(hb-ha)*v:hc+(hb-hc)*(1-u)+(hd-hc)*(1-v)}
// ---- one chunk: field on 0.25 m vertices of every cell a stroke reaches, patch mesh, cover texels, instance lists ----
function WPbuild(ch){const t0=performance.now(),cx=ch%WP_CX,cz=ch/WP_CX|0,i0=cx*WP_CH,j0=cz*WP_CH,i1=Math.min(GW,i0+WP_CH),j1=Math.min(GH,j0+WP_CH),S=WP_S,BW=i1-i0+2,BH=j1-j0+2;
 const SG=[],B=new Array(BW*BH);
 for(let j=Math.max(0,j0-3);j<Math.min(GH,j1+3);j++)for(let i=Math.max(0,i0-3);i<Math.min(GW,i1+3);i++){const c=j*GW+i;if(!WPNE[c]||!WPNE[c].length)continue;const st=WPstrokes(c);
  for(let o=0;o<st.length;o+=8){const s0=SG.length;for(let q=0;q<8;q++)SG.push(st[o+q]);const x0=Math.min(st[o],st[o+2])-WP_R,x1=Math.max(st[o],st[o+2])+WP_R,z0=Math.min(st[o+1],st[o+3])-WP_R,z1=Math.max(st[o+1],st[o+3])+WP_R;
   const a0=Math.max(i0,Math.floor((x0+170)/2)),a1=Math.min(i1,Math.floor((x1+170)/2)),b0=Math.max(j0,Math.floor((z0+230)/2)),b1=Math.min(j1,Math.floor((z1+230)/2));
   for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const k=(b-j0)*BW+(a-i0);(B[k]||(B[k]=[])).push(s0)}}}
 const VX=(i1-i0)*S+1,VZ=(j1-j0)*S+1,NV=VX*VZ,off=new Float32Array(NV),at=new Float32Array(NV*4),done=new Uint8Array(NV),cov=[];
 for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){const L=B[(j-j0)*BW+(i-i0)];if(!L)continue;let any=0;
  for(let b=0;b<=S;b++)for(let a=0;a<=S;a++){const vi=(i-i0)*S+a,vj=(j-j0)*S+b,v=vj*VX+vi;if(!done[v]){done[v]=1;const x=-170+(i*S+a)*2/S,z=-230+(j*S+b)*2/S;
    // a vertex on a cell border sits in two cells: read the bucket of the cell that owns it whole (the lower-left one)
    const oi=Math.min(i1-1,i0+((vi/S)|0)),oj=Math.min(j1-1,j0+((vj/S)|0)),LL=B[(oj-j0)*BW+(oi-i0)]||L;WPfield(x,z,SG,LL);const y=WPsurf();off[v]=y;at[v*4]=F_bare;at[v*4+1]=F_sand;at[v*4+2]=F_tr;at[v*4+3]=F_cob*F_sand}
   if(off[v]<-.002||at[v*4]>.02||at[v*4+1]>.02||at[v*4+2]>.03)any=1}
  if(any)cov.push(j*GW+i)}
 // write offsets and cover (cells no longer covered go back to the plain terrain)
 for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){WPcovD[(j*GW+i)*4]=0;for(let b=0;b<=S;b++)for(let a=0;a<=S;a++)WPD[(j*S+b)*WP_NX+i*S+a]=0}
 const isC=new Uint8Array(NV);for(const c of cov){const i=c%GW,j=c/GW|0;WPcovD[c*4]=255;for(let b=0;b<=S;b++)for(let a=0;a<=S;a++){const v=((j-j0)*S+b)*VX+(i-i0)*S+a;isC[v]=1;WPD[(j*S+b)*WP_NX+i*S+a]=off[v]}}
 // neighbours of the chunk share border vertices: keep the value a neighbouring covered cell already wrote
 WPcov.needsUpdate=true;
 if(WPmesh[ch]){scene.remove(WPmesh[ch]);WPmesh[ch].geometry.dispose();WPmesh[ch]=null}
 const inst={t:[],p:[],s:[]},SM={P:[],N:[],C:[],I:[]};
 if(cov.length){const map=new Int32Array(NV).fill(-1),P=[],N=[],UV=[],A=[],AO=[],I=[],nn=[0,0,0],n2=[0,0,0],n3=[0,0,0],n4=[0,0,0];
  const O=(vi,vj)=>{vi=vi<0?0:vi>=VX?VX-1:vi;vj=vj<0?0:vj>=VZ?VZ-1:vj;const v=vj*VX+vi;return done[v]?off[v]:0};
  for(let v=0;v<NV;v++){if(!isC[v])continue;const vi=v%VX,vj=v/VX|0,gi=i0*S+vi,gj=j0*S+vj,ci=Math.min(GW-1,(gi/S)|0),cj=Math.min(GH-1,(gj/S)|0),u=gi/S-ci,w=gj/S-cj,x=-170+gi*2/S,z=-230+gj*2/S;
   map[v]=P.length/3;const y=WPtri(ci,cj,u,w)+off[v];P.push(x,y,z);UV.push((x+170)/340,1-(z+230)/230);A.push(at[v*4],at[v*4+1],at[v*4+2],at[v*4+3]);
   WPcn(ci,cj,nn);WPcn(ci+1,cj,n2);WPcn(ci,cj+1,n3);WPcn(ci+1,cj+1,n4);let nx=0,ny=0,nz=0;for(let q=0;q<3;q++){const m=(nn[q]*(1-u)+n2[q]*u)*(1-w)+(n3[q]*(1-u)+n4[q]*u)*w;if(q===0)nx=m;else if(q===1)ny=m;else nz=m}
   const dox=(O(vi+1,vj)-O(vi-1,vj))/(4/S),doz=(O(vi,vj+1)-O(vi,vj-1))/(4/S);ny=Math.max(.2,ny);let gx=nx/ny-dox,gz=nz/ny-doz;const l=Math.hypot(gx,1,gz);N.push(gx/l,1/l,gz/l);
   // baked cavity shade: lower than the ring round it, and a little darker the deeper it sits
   let r=0;for(const[dx,dz]of[[2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,-2],[2,-2],[-2,2]])r+=O(vi+dx,vj+dz);const cav=r/8-off[v];AO.push(Math.max(.5,1-Math.max(0,cav)*5.5-Math.max(0,-off[v])*1.6))}
  for(const c of cov){const i=c%GW,j=c/GW|0;for(let b=0;b<S;b++)for(let a=0;a<S;a++){const v=((j-j0)*S+b)*VX+(i-i0)*S+a,p=map[v],q=map[v+1],r=map[v+VX],s=map[v+VX+1];if((a+b)&1)I.push(p,r,q,q,r,s);else I.push(p,r,s,p,s,q)}}
  // skirts: a short flap down along every side that meets plain terrain, so no hairline shows at the seam
  const cS=new Set(cov),cvr=n=>cS.has(n)||(WPcovD[n*4]>0&&!(n%GW>=i0&&n%GW<i1&&(n/GW|0)>=j0&&(n/GW|0)<j1));
  const skirt=(vs)=>{let pb=-1;for(const v of vs){const k=map[v],nb=P.length/3;P.push(P[k*3],P[k*3+1]-.07,P[k*3+2]);N.push(N[k*3],N[k*3+1],N[k*3+2]);UV.push(UV[k*2],UV[k*2+1]);A.push(A[k*4],A[k*4+1],A[k*4+2],A[k*4+3]);AO.push(AO[k]);
    if(pb>=0){const ka=map[pb],kb=nb-1;I.push(ka,k,kb,k,nb,kb,ka,kb,k,k,kb,nb)}pb=v}};
  for(const c of cov){const i=c%GW,j=c/GW|0,bx=(i-i0)*S,bz=(j-j0)*S,row=(b0,a0,da,db)=>{const L=[];for(let t=0;t<=S;t++)L.push((bz+b0+db*t)*VX+bx+a0+da*t);return L};
   if(j===0||!cvr(c-GW))skirt(row(0,0,1,0));if(j===GH-1||!cvr(c+GW))skirt(row(S,0,1,0));if(i===0||!cvr(c-1))skirt(row(0,0,0,1));if(i===GW-1||!cvr(c+1))skirt(row(0,S,0,1))}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));
  g.setAttribute('wpA',new THREE.Float32BufferAttribute(A,4));g.setAttribute('wpO',new THREE.Float32BufferAttribute(AO,1));g.setIndex(I);g.computeBoundingSphere();
  const m=new THREE.Mesh(g,WPmat);m.matrixAutoUpdate=false;m.name='wornpath';scene.add(m);WPmesh[ch]=m;
  // real meshes: tufts on the edges and thinning in young tracks, pebbles in dirt, gravel on fill, stones set flush on cobbles
  for(const c of cov){const i=c%GW,j=c/GW|0,L=B[(j-j0)*BW+(i-i0)];if(!L)continue;
   for(let k=0;k<34;k++){const x=wx(i)-1+2*WPh(c,100+k),z=wz(j)-1+2*WPh(c,200+k);WPfield(x,z,SG,L);const y=WPsurf(),gy=WPtri(i,j,(x+170)/2-i,(z+230)/2-j),r=WPh(c,300+k);
    if(F_w>.12&&F_sand<.2){const edge=F_u>.86&&F_u<1.32,inner=F_u<.8&&F_bare<.35&&F_tr>.15;
     if((edge&&r<.62)||(inner&&r<.2)){const s=.2+.16*WPh(c,400+k);inst.t.push(x,gy+y,z,WPh(c,500+k)*6.283,s,s*(inner?.45:.8+.5*WPh(c,600+k)),s,.85+.25*WPh(c,700+k))}}
    if(F_bare>.45&&F_sand<.3&&r<.34+.3*WPss(.6,1,F_u))inst.p.push(x,gy+y+.006,z,r*40,.018+.03*WPh(c,800+k),.012+.014*WPh(c,801+k),.016+.026*WPh(c,802+k),.55+.4*WPh(c,803+k));
    if(F_sand>.5&&F_cob<.3&&r<.55)inst.p.push(x,gy+y+.004,z,r*40,.012+.016*WPh(c,804+k),.008+.008*WPh(c,805+k),.012+.016*WPh(c,806+k),.75+.25*WPh(c,807+k))}
   const pv=WPP[c];if(pv>.62)WPstones(i,j,c,pv,SG,L,SM)}}
 if(WPstone[ch]){scene.remove(WPstone[ch]);WPstone[ch].geometry.dispose();WPstone[ch]=null}
 if(SM.I.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(SM.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(SM.N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(SM.C,3));g.setIndex(SM.I);g.computeBoundingSphere();
  const m=new THREE.Mesh(g,WPsmat||(WPsmat=new THREE.MeshLambertMaterial({vertexColors:true})));m.matrixAutoUpdate=false;m.name='wornpath-stones';m.visible=WPnear(ch);scene.add(m);WPstone[ch]=m}
 WPinst[ch]=inst;WPinstDirty=1;const ms=performance.now()-t0;WPstats.builds++;WPstats.ms+=ms;if(ms>WPstats.maxMs)WPstats.maxMs=ms}

// ---- modelled stones: a global jittered grid cut into Voronoi slabs (thin grout), set flush in the filled rut ----
const WP_G=.34;
function WPgp(gx,gz,o){const k=((gx+4096)&8191)*8192+((gz+4096)&8191);o[0]=(gx+.2+.6*WPh(k,31))*WP_G;o[1]=(gz+.2+.6*WPh(k,32))*WP_G;return o}
function WPclip(poly,px,pz,nx,nz,d){const out=[];for(let k=0;k<poly.length;k+=2){const ax=poly[k],az=poly[k+1],bx=poly[(k+2)%poly.length],bz=poly[(k+3)%poly.length],sa=(ax-px)*nx+(az-pz)*nz+d,sb=(bx-px)*nx+(bz-pz)*nz+d;
 if(sa<=0)out.push(ax,az);if((sa<=0)!==(sb<=0)){const t=sa/(sa-sb);out.push(ax+(bx-ax)*t,az+(bz-az)*t)}}return out}
function WPnear(ch){const cx=(ch%WP_CX)*WP_CH*2-170+WP_CH,cz=((ch/WP_CX)|0)*WP_CH*2-230+WP_CH;return Math.hypot(cx-PL.x,cz-PL.z)<78}
function WPstones(i,j,c,pv,SG,L,SM){const x0=wx(i)-1,z0=wz(j)-1,p=[0,0],q=[0,0],tint=[[.7,.64,.56],[.6,.57,.53],[.74,.68,.58],[.55,.51,.46],[.68,.62,.53],[.63,.58,.5]];
 for(let gz=Math.floor(z0/WP_G)-1;gz<=Math.floor((z0+2)/WP_G)+1;gz++)for(let gx=Math.floor(x0/WP_G)-1;gx<=Math.floor((x0+2)/WP_G)+1;gx++){WPgp(gx,gz,p);const px=p[0],pz=p[1];if(px<x0||px>=x0+2||pz<z0||pz>=z0+2)continue;
  const k=((gx+4096)&8191)*8192+((gz+4096)&8191);if(WPh(k,33)>(pv-.62)/.38)continue;
  let poly=[px-.6,pz-.6,px+.6,pz-.6,px+.6,pz+.6,px-.6,pz+.6];
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;WPgp(gx+dx,gz+dz,q);const ex=q[0]-px,ez=q[1]-pz,l=Math.hypot(ex,ez);poly=WPclip(poly,(px+q[0])/2,(pz+q[1])/2,ex/l,ez/l,.012+.008*WPh(k,34+dx*3+dz))}
  const n=poly.length/2;if(n<3)continue;let ok=1;const Y=[];
  for(let v=0;v<n&&ok;v++){const x=poly[v*2],z=poly[v*2+1];WPfield(x,z,SG,L);const y=WPsurf();if(F_sand<.3||F_cob<.12)ok=0;else Y.push(WPtri(Math.min(GW-1,(x+170)/2|0),Math.min(GH-1,(z+230)/2|0),((x+170)/2)%1,((z+230)/2)%1)+y)}
  if(!ok)continue;let cx=0,cz=0,cy=0;for(let v=0;v<n;v++){cx+=poly[v*2];cz+=poly[v*2+1];cy+=Y[v]}cx/=n;cz/=n;cy/=n;
  const T=tint[Math.floor(WPh(k,35)*tint.length)],br=.82+.2*WPh(k,36),lift=.006+.006*WPh(k,37),dome=.008+.01*WPh(k,38),b0=SM.P.length/3;
  SM.P.push(cx,cy+lift+dome,cz);SM.N.push(0,1,0);SM.C.push(T[0]*br*1.04,T[1]*br*1.04,T[2]*br*1.04);
  for(let v=0;v<n;v++){const x=poly[v*2],z=poly[v*2+1],ox=x-cx,oz=z-cz,l=Math.hypot(ox,oz)||1;SM.P.push(x,Y[v]+lift,z);const nl=Math.hypot(ox/l*.45,1,oz/l*.45);SM.N.push(ox/l*.45/nl,1/nl,oz/l*.45/nl);SM.C.push(T[0]*br*.9,T[1]*br*.9,T[2]*br*.9)}
  for(let v=0;v<n;v++)SM.I.push(b0,b0+1+((v+1)%n),b0+1+v);
  const s0=SM.P.length/3;for(let v=0;v<n;v++){const x=poly[v*2],z=poly[v*2+1],ox=x-cx,oz=z-cz,l=Math.hypot(ox,oz)||1;SM.P.push(x,Y[v]+lift,z,x,Y[v]-.035,z);SM.N.push(ox/l,0,oz/l,ox/l,0,oz/l);SM.C.push(T[0]*br*.62,T[1]*br*.62,T[2]*br*.62,T[0]*br*.4,T[1]*br*.4,T[2]*br*.4)}
  for(let v=0;v<n;v++){const a=s0+v*2,b=s0+((v+1)%n)*2;SM.I.push(a,b,a+1,b,b+1,a+1)}}}
// ---- instanced meshes round the player ----
function WPgeoStone(){const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position,C=[];for(let k=0;k<p.count;k++){let y=p.getY(k);y=y>0?Math.min(y,.55)*.6:y*.7;p.setY(k,y);const t=.55+.45*Math.max(0,y/.33);C.push(t,t,t)}
 g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g}
function WPgeoPeb(){const g=new THREE.IcosahedronGeometry(1,0),p=g.attributes.position,C=[];for(let k=0;k<p.count;k++){const t=.7+.3*Math.max(0,p.getY(k));C.push(t,t,t)}g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g}
function WPgeoTuft(){const P=[],C=[],N=[],base=[.2,.29,.13],tip=[.44,.56,.27];
 for(let b=0;b<7;b++){const a=b*.8976+.2*(b%3),ca=Math.cos(a),sa=Math.sin(a),w=.03+.012*(b%3),h=.75+.25*((b*5)%7)/6,lean=.22+.12*(b%2),px=-sa*w,pz=ca*w,mid=base.map((v,i)=>v+(tip[i]-v)*.55),
   A=[-px,0,-pz],Bv=[px,0,pz],M1=[ca*lean*.45-px*.6,h*.55,sa*lean*.45-pz*.6],M2=[ca*lean*.45+px*.6,h*.55,sa*lean*.45+pz*.6],T=[ca*lean,h,sa*lean];
  for(const[v,c]of[[A,base],[Bv,base],[M2,mid],[A,base],[M2,mid],[M1,mid],[M1,mid],[M2,mid],[T,tip]]){P.push(...v);C.push(...c);N.push(0,1,0)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g}
function WPimesh(geo,cap,ds){const m=new THREE.MeshLambertMaterial({vertexColors:true,side:ds?THREE.DoubleSide:THREE.FrontSide});
 if(ds)m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('( gl_FrontFacing ) ? vLightFront : vLightBack','vLightFront').replace('( gl_FrontFacing ) ? vIndirectFront : vIndirectBack','vIndirectFront')};
 const im=new THREE.InstancedMesh(geo,m,cap);im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3);im.count=0;im.frustumCulled=false;im.name='wornpath-inst';scene.add(im);return im}
function WPinstAll(){if(!WPim)WPim={t:(typeof gcMesh==='function'&&typeof gcTuftGeo==='function')?gcMesh(WPgeoTuft(),7000,'.05'):WPimesh(WPgeoTuft(),7000,1),p:WPimesh(WPgeoPeb(),5000)};
 const px=PL.x,pz=PL.z,R=56,m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),sc=new THREE.Vector3(),cnt={t:0,p:0};
 const tint={t:[[.92,1,.86],[1,1,1],[1.06,1.04,.9]],p:[[.62,.56,.47],[.7,.66,.6],[.52,.47,.4]],s:[[.8,.74,.64],[.72,.7,.66],[.86,.8,.7]]};
 for(let ch=0;ch<WPinst.length;ch++){const L=WPinst[ch];if(!L)continue;const cx=(ch%WP_CX)*WP_CH*2-170+WP_CH,cz=((ch/WP_CX)|0)*WP_CH*2-230+WP_CH;if(Math.hypot(cx-px,cz-pz)>R+WP_CH*1.5)continue;
  for(const k of['t','p']){const A=L[k],im=WPim[k],cap=im.instanceMatrix.count;for(let o=0;o<A.length&&cnt[k]<cap;o+=8){if(Math.hypot(A[o]-px,A[o+2]-pz)>R)continue;
    e.set(k==='t'?0:(A[o+3]%1)*.3,A[o+3],k==='t'?0:(A[o+3]*7%1)*.2);q.setFromEuler(e);v.set(A[o],A[o+1],A[o+2]);sc.set(A[o+4],A[o+5],A[o+6]);m4.compose(v,q,sc);im.setMatrixAt(cnt[k],m4);
    const T=tint[k][Math.floor(A[o+3]*13)%3],b=A[o+7];im.instanceColor.setXYZ(cnt[k],T[0]*b,T[1]*b,T[2]*b);cnt[k]++}}}
 for(let ch=0;ch<WPstone.length;ch++)if(WPstone[ch])WPstone[ch].visible=WPnear(ch);
 for(const k of['t','p']){const im=WPim[k];im.count=cnt[k];im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true}}
// ---- material: the terrain's own shader chain, then wear colours and baked shade ----
function WPmakeMat(){const m=new THREE.MeshLambertMaterial({map:terT});
 m.onBeforeCompile=(sh,r)=>{sh.uniforms.wpCam=WPcamU;if(WPtm&&WPtm.onBeforeCompile){WPinP=1;try{WPtm.onBeforeCompile(sh,r)}finally{WPinP=0}}
  sh.vertexShader='attribute vec4 wpA;attribute float wpO;varying vec4 vWpA;varying float vWpO;varying vec3 vWpW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vWpA=wpA;vWpO=wpO;vWpW=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader='uniform vec3 wpCam;varying vec4 vWpA;varying float vWpO;varying vec3 vWpW;\n'+
  'float wpH(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}\n'+
  'float wpN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wpH(i),wpH(i+vec2(1.,0.)),f.x),mix(wpH(i+vec2(0.,1.)),wpH(i+vec2(1.,1.)),f.x),f.y);}\n'+
  'vec3 wpV(vec2 p){vec2 i=floor(p),f=fract(p);float d1=9.,d2=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=vec2(wpH(i+g),wpH(i+g+vec2(31.7,17.3)))*.8+.1;vec2 r=g+o-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;id=wpH(i+g+vec2(5.3,9.1));}else if(d<d2)d2=d;}return vec3(sqrt(d1),id,sqrt(d2)-sqrt(d1));}\n'+
  sh.fragmentShader.replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
  {vec2 w=vWpW.xz;float nA=wpN(w*1.3),nB=wpN(w*4.1+11.),nC=wpN(w*11.+5.),nD=wpN(w*29.+3.);float bare=vWpA.x,sand=vWpA.y,tr=vWpA.z,cob=vWpA.w;
   vec3 g=diffuseColor.rgb;g=mix(g,g*vec3(.96,.92,.7)+vec3(.05,.035,0.),clamp(tr*.7*(.45+nC),0.,1.));
   float bm=smoothstep(.3,.62,bare+(nB-.5)*.45+(nC-.5)*.22);
   vec3 dd=mix(vec3(.33,.245,.16),vec3(.47,.37,.25),smoothstep(.25,.85,bare+(nC-.5)*.3));dd=mix(dd,vec3(.56,.47,.34),smoothstep(.55,1.,bare+(nA-.5)*.35)*(.35+.4*nA));dd*=.82+.3*nC;dd*=.9+.2*nD;
   float pk=smoothstep(.83,.9,nD)*bm;dd=mix(dd,vec3(.6,.57,.52),pk*.6);
   vec3 sv=wpV(w*9.);vec3 sd=mix(vec3(.62,.57,.48),vec3(.52,.48,.4),nB)*(.88+.22*nC);sd=mix(sd,sd*mix(.7,1.3,fract(sv.y*13.7)),smoothstep(.3,.18,sv.x)*.6);
   vec3 cv=wpV(w*3.3);vec3 cs=mix(vec3(.5,.49,.48),vec3(.66,.62,.56),cv.y)*(.85+.25*nC);float gap=smoothstep(.03,.1,cv.z);cs=mix(vec3(.3,.27,.22),cs,gap);float far=smoothstep(58.,72.,length(vWpW-wpCam));sd=mix(sd,mix(sd*vec3(.84,.8,.74),cs,far),cob);
   float sm=smoothstep(.3,.7,sand+(nC-.5)*.35);vec3 col=mix(g,dd,bm);col=mix(col,sd,sm);diffuseColor.rgb=col*vWpO;}`)};
 m.customProgramCacheKey=()=>'wornpath';return m}
function WPcovInit(){WPcovD=new Uint8Array(GW*GH*4);WPcov=new THREE.DataTexture(WPcovD,GW,GH,THREE.RGBAFormat);WPcov.magFilter=WPcov.minFilter=THREE.NearestFilter;WPcov.generateMipmaps=false;WPcov.needsUpdate=true;
 const prev=WPtm.onBeforeCompile;WPtm.onBeforeCompile=(sh,r)=>{if(prev)prev.call(WPtm,sh,r);if(WPinP)return;sh.uniforms.wpCov={value:WPcov};
  sh.fragmentShader='uniform sampler2D wpCov;\n'+sh.fragmentShader.replace('#include <map_fragment>','{vec2 wq=vec2(vUv.x,1.-vUv.y),we=vec2(.0035/170.,.0035/115.);if(texture2D(wpCov,wq+we).r>.5&&texture2D(wpCov,wq-we).r>.5&&texture2D(wpCov,wq+vec2(we.x,-we.y)).r>.5&&texture2D(wpCov,wq+vec2(-we.x,we.y)).r>.5)discard;}\n#include <map_fragment>')}}
// ---- ticks ----
function WPtick(dt){if(!WPon)return;if(!WPseeded)WPseed();
 const st=(a,x,z,mv)=>{if(z>-1.5){a.WPc=-1;return}const c=CJ(z)*GW+CI(x);const p=a.WPc;if(p===undefined||p<0||!mv){a.WPc=c;return}if(c!==p){const di=c%GW-p%GW,dj=(c/GW|0)-(p/GW|0);if(di>=-1&&di<=1&&dj>=-1&&dj<=1)WPinc(p,c,1);a.WPc=c}};
 for(const a of agents){if(a.y<=-2)continue;st(a,a.x,a.z,a.mv)}st(PL,PL.x,PL.z,1);
 // paving: the rut fills to grass level once a cell is paved, then stones go in; a demolished pavement opens the rut again
 if((WPpvT-=dt)<=0){WPpvT=.5;for(let c=0;c<NC;c++){const tg=WPpaveT(c);let p=WPP[c];if(p===tg)continue;if(tg>0&&!(WPNE[c]&&WPNE[c].length))WPlink(c,n=>paved[n]||lvA[n]>=1,0);
  p+=Math.sign(tg-p)*Math.min(Math.abs(tg-p),.04);WPP[c]=p;const q=Math.round(p*16);if(q!==WPPq[c]){WPPq[c]=q;if(WPNE[c])for(const e of WPNE[c])WPtouch(e);WPdirtyNode(c)}}}}
function WPdawn(){for(const e of[...WPE.values()]){e.n*=1-(DECAY[Math.min(3,lvA[e.a])]+DECAY[Math.min(3,lvA[e.b])])/2;if(e.n<1&&!WPP[e.a]&&!WPP[e.b])WPdel(e);else WPtouch(e)}}
function WPframe(){if(!WPon)return;const n=performance.now();WPcamU.value.copy(cam.position);
 if(WPdirty.size&&n-WPlastB>=90){WPlastB=n;const pc=((CJ(PL.z)/WP_CH)|0)*WP_CX+((CI(PL.x)/WP_CH)|0);let best=-1,bd=1e9;
  for(const ch of WPdirty){const d=Math.abs(ch%WP_CX-pc%WP_CX)+Math.abs((ch/WP_CX|0)-(pc/WP_CX|0));if(d<bd){bd=d;best=ch}}WPdirty.delete(best);WPbuild(best)}
 const pch=((CJ(PL.z)/6)|0)*1000+((CI(PL.x)/6)|0);if(pch!==WPpch){WPpch=pch;WPinstDirty=1}
 if(WPinstDirty&&n-WPlastI>=400){WPlastI=n;WPinstDirty=0;WPinstAll()}}
function WPinit(){if(WPon||!FSmesh||!WPtm)return;WPD=new Float32Array(WP_NX*WP_NZ);WPP=new Float32Array(NC);WPPq=new Int8Array(NC);WPcovInit();WPmat=WPmakeMat();WPon=1}
window.__wornpath={get on(){return [WPon,!!FSmesh,!!WPtm]},get E(){return WPE},get P(){return WPP},get dirty(){return WPdirty},stats:WPstats,off:(x,z)=>WPoff(x,z),
 // tests and visual review: wear a straight walked line from (x0,z0) to (x1,z1) n times, optionally pave it (tier 2 or 3)
 line:(x0,z0,x1,z1,n,tier)=>{if(!WPseeded)WPseed();const L=Math.hypot(x1-x0,z1-z0),k=Math.ceil(L/.5);let p=-1;const cells=[];for(let s=0;s<=k;s++){const x=x0+(x1-x0)*s/k,z=z0+(z1-z0)*s/k,c=CJ(z)*GW+CI(x);if(c!==p){if(p>=0)WPinc(p,c,n);cells.push(c);p=c}}
  for(const c of cells){tread[c]=Math.max(tread[c],n);const l=n>=140?3:n>=40?2:n>=6?1:0;if(l>lvA[c])lvA[c]=l;if(tier){paved[c]=1;lvA[c]=Math.max(lvA[c],tier)}}return cells},
 setPave:(cells,p)=>{for(const c of cells){WPP[c]=p;WPPq[c]=Math.round(p*16);if(WPNE[c])for(const e of WPNE[c])WPtouch(e);WPdirtyNode(c)}},
 flush:()=>{if(!WPseeded)WPseed();let g=0;while(WPdirty.size&&g++<400){const ch=WPdirty.values().next().value;WPdirty.delete(ch);WPbuild(ch)}WPinstAll()},
 field:(x,z)=>{const c=CJ(z)*GW+CI(x),i=c%GW,j=c/GW|0,SG=[],L=[];for(let jj=j-2;jj<=j+2;jj++)for(let ii=i-2;ii<=i+2;ii++){const st=WPstrokes(jj*GW+ii);for(let o=0;o<st.length;o+=8){L.push(SG.length);for(let q=0;q<8;q++)SG.push(st[o+q])}}WPfield(x,z,SG,L);const y=WPsurf();return{off:WPoff(x,z),y,bare:F_bare,sand:F_sand,P:F_P,u:F_u,w:F_w,cob:F_cob,dep:F_dep}},scene:()=>scene,cam:()=>cam,mesh:()=>WPmesh.filter(Boolean),stoneTris:()=>WPstone.filter(Boolean).reduce((s,m)=>s+m.geometry.index.count/3,0),inst:()=>WPim,cover:c=>WPcovD?WPcovD[c*4]:0,stroke:c=>WPstrokes(c)};
"""

# 1. footsink: its coarse 4.5 cm vertex sink and its painted strips are replaced by the rut mesh; hAt follows the rut.
rep("const FSD_MAX=.045,", "const FSD_MAX=0,")
rep("function FScell(c){", "function FScell(c){return;")
rep("function hAt(x,z){return FShAt0(x,z)-FSdip(x,z)}", "function hAt(x,z){return FShAt0(x,z)+WPoff(x,z)}")
# 2. the module sits right after the terrain block, where the terrain material and its detail texture are in scope
rep("FSmesh=new THREE.Mesh(g,tm);scene.add(FSmesh);FSvmap(g)}", "FSmesh=new THREE.Mesh(g,tm);scene.add(FSmesh);FSvmap(g);WPtm=tm;WPdtx=dt}\n" + _WP_JS + "\nWPinit();\n")
# 3. one tick (walked edges, paving fill), one dawn (wear relaxes with tread), one frame hook (chunk rebuilds, instances)
rep("OORT.on('tick','footsink',FStick,{order:46});", "OORT.on('tick','footsink',FStick,{order:46});OORT.on('tick','wornpath',WPtick,{order:47});OORT.on('dawn','wornpath',WPdawn);OORT.on('frame','wornpath',WPframe);")
