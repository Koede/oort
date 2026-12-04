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
var WP_ST=12,WP_S=8,WP_NX=GW*8+1,WP_NZ=GH*8+1,WP_CH=12,WP_CX=Math.ceil(GW/12),WP_CZ=Math.ceil(GH/12),WP_R=1.26,WP_SEG=6;
var WPenvU={value:new THREE.Vector4()},WPenvO=null,WPstone=[],WPsmat=null,WPcamU={value:new THREE.Vector3()},WPE=new Map(),WPNE=[],WPstr=[],WPP=null,WPPq=null,WPdirty=new Set(),WPmesh=[],WPinst=[],WPseeded=0,WPlastB=0,WPlastI=0,WPpch=-1,WPinstDirty=1,WPpvT=0,WPim=null,WPstats={builds:0,ms:0,maxMs:0};
const WPss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
function WPh(c,k){let x=Math.imul(c+1,374761393)^Math.imul(k+7,668265263)^(typeof FSsalt==='number'?FSsalt:0)^0x5bd1e995;x=Math.imul(x^(x>>>13),1274126177);x^=x>>>16;return(x>>>0)/4294967296}
function WPvn(x,z,k){const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const h=(a,b)=>WPh((a&4095)*4096+(b&4095),k);
 const A=h(i,j),B=h(i+1,j),C=h(i,j+1),D=h(i+1,j+1);return A+(B-A)*u+(C-A)*v+(A-B-C+D)*u*v}
// ---- wear on edges between neighbouring cells ----
function WPedge(a,b,mk){if(a>b){const t=a;a=b;b=t}const k=a*NC+b;let e=WPE.get(k);if(!e&&mk){e={a,b,n:0,q:-1,pk:0,ct:0};WPE.set(k,e);(WPNE[a]||(WPNE[a]=[])).push(e);(WPNE[b]||(WPNE[b]=[])).push(e)}return e}
function WPw(e){return e.n<3?0:Math.min(1,Math.sqrt(e.n/140))}
function WPtouch(e){const w=WPw(e);if(w>e.pk)e.pk=w;const q=Math.round(w*24)*32+Math.round(Math.min(WPP[e.a],WPP[e.b])*16)+1024*(Math.round(e.pk*8)+9*Math.round(WPss(5,60,e.ct)*4));if(q!==e.q){e.q=q;WPdirtyNode(e.a);WPdirtyNode(e.b)}}
function WPdirtyNode(c){WPstr[c]=null;const i=c%GW,j=c/GW|0;for(const di of[-2,2])for(const dj of[-2,2]){const ii=Math.min(GW-1,Math.max(0,i+di)),jj=Math.min(GH-1,Math.max(0,j+dj));WPdirty.add(((jj/WP_CH)|0)*WP_CX+((ii/WP_CH)|0))}}
function WPinc(a,b,amt,cart){if(solid[a]&1||solid[b]&1||WPXc(a)||WPXc(b))return;const e=WPedge(a,b,1);e.n+=amt*(1-e.n/400);if(cart)e.ct+=amt*(1-e.ct/200);WPtouch(e)}
function WPdel(e){WPE.delete(e.a*NC+e.b);for(const c of[e.a,e.b]){const L=WPNE[c];if(L){const k=L.indexOf(e);if(k>=0)L.splice(k,1)}WPdirtyNode(c)}}
// join a worn cell to its two best worn neighbours (start of game, resume, and paved cells with no walked edge yet)
function WPlink(c,ok,n0){if(WPXc(c))return;const i=c%GW,j=c/GW|0,cand=[];
 for(let d=0;d<8;d++){const ii=i+DX[d],jj=j+DZ[d];if(ii<0||jj<0||ii>=GW||jj>=GH)continue;const n=jj*GW+ii;if(solid[n]&1||WPXc(n)||!ok(n))continue;cand.push([Math.min(tread[c],tread[n])*(d<4?1:.7)+(paved[n]?50:0),n,d])}
 cand.sort((p,q)=>q[0]-p[0]);let k=0;for(const[s,n,d]of cand){if(k>=2)break;
  if(d>=4){const o1=j*GW+i+DX[d],o2=(j+DZ[d])*GW+i;if(cand.some(q=>q[1]===o1)&&cand.some(q=>q[1]===o2))continue}
  const e=WPedge(c,n,1);if(n0)e.n=Math.max(e.n,Math.min(n0,Math.min(tread[c],tread[n])));WPtouch(e);k++}}
function WPpaveT(c){return WPXc(c)?0:paved[c]?(lvA[c]>=3?1:.62):0}
function WPseed(){WPseeded=1;for(let c=0;c<NC;c++){WPP[c]=WPpaveT(c);WPPq[c]=Math.round(WPP[c]*16)}
 for(let c=0;c<NC;c++)if(!(solid[c]&1)&&(lvA[c]>=1||paved[c]))WPlink(c,n=>lvA[n]>=1||paved[n],400);
 for(let c=0;c<NC;c++)if(WPNE[c])WPdirtyNode(c)}
// ---- strokes: quadratic curves from edge midpoints through the cell's control point (ported from the swept-path draft) ----
function WPcx(c){return wx(c%GW)+(WPh(c,11)-.5)*.72}
function WPcz(c){return wz(c/GW|0)+(WPh(c,12)-.5)*.72}
function WPmk(out,A,cx,cz,B,end){let px=A.mx,pz=A.mz,pw=A.w,pp=A.p,pk=A.k,pc=A.c;const bw=end?A.w*.78:B.w,bp=end?A.p:B.p,bk=end?A.k*.78:B.k,bc=end?A.c:B.c,bx=end?cx:B.mx,bz=end?cz:B.mz,qx=end?(A.mx+cx)/2:cx,qz=end?(A.mz+cz)/2:cz;
 for(let s=1;s<=WP_SEG;s++){const t=s/WP_SEG,u=1-t,x=u*u*A.mx+2*u*t*qx+t*t*bx,z=u*u*A.mz+2*u*t*qz+t*t*bz,w=A.w+(bw-A.w)*t,p=A.p+(bp-A.p)*t,k=A.k+(bk-A.k)*t,c=A.c+(bc-A.c)*t;out.push(px,pz,x,z,pw,w,pp,p,pk,k,pc,c);px=x;pz=z;pw=w;pp=p;pk=k;pc=c}}
function WPstrokes(c){if(WPstr[c])return WPstr[c];const out=[],L=WPNE[c],C0=WPcx(c),C1=WPcz(c),info=[];
 if(L)for(const e of L){const w=WPw(e),p=Math.min(WPP[e.a],WPP[e.b]);if(w<=0&&p<=0&&e.pk<.08)continue;const o=e.a===c?e.b:e.a,O0=WPcx(o),O1=WPcz(o),dx=O0-C0,dz=O1-C1,l=Math.hypot(dx,dz)||1;info.push({w,p,k:e.pk,c:WPss(5,60,e.ct),mx:(C0+O0)/2,mz:(C1+O1)/2,dx:dx/l,dz:dz/l})}
 if(info.length===1)WPmk(out,info[0],C0,C1,null,1);
 else if(info.length>1){const used=new Uint8Array(info.length),pairs=[];
  for(let i=0;i<info.length;i++)for(let j=i+1;j<info.length;j++){const d=info[i].dx*info[j].dx+info[i].dz*info[j].dz;if(info.length===2||d<=.05){pairs.push([i,j]);used[i]=used[j]=1}}
  for(let i=0;i<info.length;i++)if(!used[i]){let b=-1,bd=9;for(let j=0;j<info.length;j++)if(j!==i){const d=info[i].dx*info[j].dx+info[i].dz*info[j].dz;if(d<bd){bd=d;b=j}}pairs.push([i,b])}
  for(const[i,j]of pairs)WPmk(out,info[i],C0,C1,info[j],0)}
 return WPstr[c]=out}
// ---- the swept cross-section (distance field of the strokes), in metres ----
const WPhw=w=>.26+.46*WPss(.1,1,w),WPdw=w=>.025*WPss(.3,.6,w)+.06*WPss(.5,.8,w)+.065*WPss(.75,1,w);
var F_bare=0,F_tr=0,F_dep=0,F_P=0,F_Dw=0,F_u=9,F_w=0,F_sand=0,F_cob=0,F_rg=0,F_lip=0,F_cr=0;
function WPfield(x,z,S,list){F_bare=0;F_tr=0;F_dep=0;F_P=0;F_Dw=0;F_u=9;F_w=0;F_cob=0;F_rg=0;F_lip=0;F_cr=0;if(!list||!list.length)return;
 const wob=(WPvn(x*1.35,z*1.35,21)-.5)*.17+(WPvn(x*3.9+3.3,z*3.9+1.7,22)-.5)*.08;let ws=0,ps=0,ds=0,pm=0;
 for(let k=0;k<list.length;k++){const o=list[k],ax=S[o],az=S[o+1],ex=S[o+2]-ax,ez=S[o+3]-az,px=x-ax,pz=z-az;let t=(px*ex+pz*ez)/(ex*ex+ez*ez+1e-9);t=t<0?0:t>1?1:t;
  const qx=px-ex*t,qz=pz-ez*t,d2=qx*qx+qz*qz;if(d2>WP_R*WP_R)continue;const d=Math.sqrt(d2),w0=S[o+4]+(S[o+5]-S[o+4])*t,p=S[o+6]+(S[o+7]-S[o+6])*t,pk=S[o+8]+(S[o+9]-S[o+8])*t,cg=S[o+10]+(S[o+11]-S[o+10])*t,dig=.8*WPss(0,.4,p),w=w0>dig?w0:dig,wd=Math.max(w,.8*pk);if(wd<=.001)continue;
  // wd: the ground remembers its busiest season (rut shape); w: today's traffic (bare earth, trampling)
  const W=WPhw(wd),dn=d+wob*(wd<.6?wd/.6:1);let u=dn/W;if(u<0)u=0;let bs=.52+.16*WPss(.75,1,wd);bs=bs+(.86-bs)*WPss(0,.5,p);const D=WPdw(wd);
  const pf=WPss(0,.6,p),groove=cg>0?.035*cg*Math.exp(-((d-.46)/.09)*((d-.46)/.09))*(1-pf)*(1-WPss(.85,1.02,u)):0,dep=D*(1-WPss(bs,1.08,u))*(.86+.14*(1-Math.min(1,u*u/(bs*bs))))+groove,blo=.62+.36*WPss(.45,.8,w),bare=WPss(.2,.75,w)*(1-WPss(blo+(bs-.03-blo)*pf,1.24+(bs+.09-1.24)*pf,u)),tr=WPss(0,.35,w)*(1-WPss(.6,1.6,u));
  const bareP=bare*(1-.85*WPss(.55,1,p)),rg=WPss(.1,.4,pk-w0)*(1-pf)*(1-WPss(.85,1.2,u)),lip=.022*WPss(.45,.9,wd)*(1-pf)*WPss(.9,1.08,u)*(1-WPss(1.1,1.5,u)),cr=.014*WPss(.62,.9,p)*Math.max(0,1-(u/bs)**2);if(rg>F_rg)F_rg=rg;if(lip>F_lip)F_lip=lip;if(cr>F_cr)F_cr=cr;if(dep>F_dep)F_dep=dep;if(bareP>F_bare)F_bare=bareP;if(tr>F_tr)F_tr=tr;if(u<F_u){F_u=u;F_w=w}if(p>pm&&u<1)pm=p;
  let kk=1-u/1.25;if(kk>0){kk=kk*kk*kk;ws+=kk;ps+=kk*p;ds+=kk*D}}
 if(ws>1e-5){F_P=ps/ws;F_Dw=ds/ws}F_cob=WPss(.72,.95,pm)}
function WPsurf(){let y=-F_dep;F_sand=0;if(F_P>.001){const f=Math.min(1,F_P*2);let lvl=-F_Dw*(1-f)-.006*f;if(lvl>-.006)lvl=-.006;F_sand=WPss(-.006,.02,lvl-y)*WPss(0,.08,F_P);if(lvl>y)y=lvl}
 return y+F_lip*(1-WPss(.002,.02,F_dep))+F_cr*F_sand}
// ---- bridge ends: WPbridge({id,x,z,y,dx,dz,w,kind}) registers one end (x,z on the deck edge, y deck top, dx,dz pointing off the
// bridge onto land, w half width, kind stone|timber|stair|hl). WG river decks and UPW stair feet are found by themselves (every 4 s).
var WPlandQ;// no initialiser: hill bridges register while the world is built, before this line runs
var WPlands=[],WPlandKey='',WPlandT=0;
function WPbridge(o){if(!o||o.id==null)return;(WPlandQ||(WPlandQ=new Map())).set(String(o.id),o);WPlandT=0}
function WPlandMk(o){const l=Math.hypot(o.dx,o.dz)||1,g=FShAt0(o.x,o.z),rise=o.y-g;return{id:String(o.id),x:o.x,z:o.z,y:o.y,ox:o.dx/l,oz:o.dz/l,w:Math.max(.4,o.w||.8),kind:o.kind||'timber',g,rise,Lr:Math.min(4.5,Math.max(1.4,Math.abs(rise)*5)),apron:o.kind!=='hl'}}
function WPlandSync(){const L=[];if(WPlandQ)for(const o of WPlandQ.values())L.push(WPlandMk(o));
 try{if(typeof WG!=='undefined'&&WG.bridges)for(const B of WG.bridges){const len=B.L||(WG.T&&WG.T.deckL)||8,hw=((WG.T&&WG.T.deckW)||2.4)/2;for(const s of[1,-1])L.push(WPlandMk({id:'wg:'+B.k+':'+s,x:B.x+B.nx*len/2*s,z:B.z+B.nz*len/2*s,y:B.y+.06,dx:B.nx*s,dz:B.nz*s,w:hw,kind:'timber'}))}}catch(e){}
 try{if(typeof UPW!=='undefined'&&UPW.conns)for(const c of UPW.conns.values()){if(c.closed||c.footLevel||!c.pts||c.pts.length<2)continue;const f=c.pts[0],n=c.pts[1],dx=f[0]-n[0],dz=f[1]-n[1];if(Math.hypot(dx,dz)<.05)continue;L.push(WPlandMk({id:'uw:'+c.id,x:f[0],z:f[1],y:Math.max(f[2],FShAt0(f[0],f[1])),dx,dz,w:.6,kind:'stair'}))}}catch(e){}
 const key=L.map(l=>l.id+':'+l.x.toFixed(2)+','+l.z.toFixed(2)+','+l.y.toFixed(2)).sort().join('|');if(key===WPlandKey)return;WPlandKey=key;
 for(const l of WPlands.concat(L))for(let di=-4;di<=4;di+=4)for(let dj=-4;dj<=4;dj+=4)WPdirtyNode(CJ(l.z+dj)*GW+CI(l.x+di));WPlands=L}
function WPlandsNear(x0,z0,x1,z1){return WPlands.filter(l=>l.x>x0-6&&l.x<x1+6&&l.z>z0-6&&l.z<z1+6)}
function WPlandTouch(LS,i,j){const x=wx(i),z=wz(j);for(const l of LS){if(!l.apron)continue;const dx=x-l.x,dz=z-l.z,u=dx*l.ox+dz*l.oz,v=-dx*l.oz+dz*l.ox;if(u>-2.2&&u<l.Lr+2.2&&Math.abs(v)<l.w+2.2)return 1}return 0}
// blend the apron into the rut field: weight across (feathered sides) and along (ramp from the deck end to the ground)
function WPland(LS,x,z,y,gy){for(const l of LS){if(!l.apron)continue;const dx=x-l.x,dz=z-l.z,u=dx*l.ox+dz*l.oz,v=-dx*l.oz+dz*l.ox;if(u<-.8||u>l.Lr+.9||Math.abs(v)>l.w+.7)continue;
  const wgt=(1-WPss(l.w,l.w+.6,Math.abs(v)))*(1-WPss(-.8,-.45,-u)*0)*WPss(-.8,-.4,u)*(1-WPss(l.Lr,l.Lr+.9,u));if(wgt<=0)continue;
  const tgt=(l.y-gy)*(1-WPss(0,l.Lr,Math.max(0,u)))-.004*WPss(0,.4,u);y=y*(1-wgt)+tgt*wgt;
  const pv=wgt*(1-WPss(l.Lr*.65,l.Lr+.6,u));if(pv>F_sand)F_sand=pv;if(l.kind!=='timber'&&pv*.9>F_cob)F_cob=pv*.9;if(wgt*.7>F_bare)F_bare=wgt*.7;F_rg*=1-wgt}return y}
function WPbox(SM,cx,cz,ax,az,hl,hw,yt,yb,col,top){const b=SM.P.length/3,bx=-az,bz=ax,C=[[-1,-1],[1,-1],[1,1],[-1,1]];
 for(const yy of[yt,yb])for(const[s,t]of C){SM.P.push(cx+ax*hl*s+bx*hw*t,yy,cz+az*hl*s+bz*hw*t);SM.N.push(0,yy===yt?1:-1,0);const k=yy===yt?(top||1):.55;SM.C.push(col[0]*k,col[1]*k,col[2]*k)}
 SM.I.push(b,b+2,b+1,b,b+3,b+2);
 for(let q=0;q<4;q++){const a=q,c=(q+1)%4,s0=SM.P.length/3,nx=(C[a][0]+C[c][0])/2,nz=(C[a][1]+C[c][1])/2,ex=ax*nx+bx*nz,ez=az*nx+bz*nz,el=Math.hypot(ex,ez)||1;
  for(const k of[a,c])for(const yy of[yt,yb]){const P=b*3+((yy===yt?0:4)+k)*3;SM.P.push(SM.P[P],SM.P[P+1],SM.P[P+2]);SM.N.push(ex/el,0,ez/el);const f=yy===yt?.8:.45;SM.C.push(col[0]*f,col[1]*f,col[2]*f)}
  SM.I.push(s0,s0+2,s0+1,s0+1,s0+2,s0+3,s0,s0+1,s0+2,s0+1,s0+3,s0+2)}}
// abutment cheeks and worn threshold stones (stone and stair ends), or a sleeper and two posts (timber)
function WPlandMesh(l,SM){const ax=l.ox,az=l.oz,bx=-az,bz=ax,g=WPtri(Math.min(GW-1,(l.x+170)/2|0),Math.min(GH-1,(l.z+230)/2|0),((l.x+170)/2)%1,((l.z+230)/2)%1),k=CJ(l.z)*GW+CI(l.x),stone=[.66,.62,.56],wood=[.48,.36,.24];
 if(l.kind==='timber'){WPbox(SM,l.x+ax*.12,l.z+az*.12,ax,az,.11,l.w+.12,l.y-.01,Math.min(g,l.y)-.25,wood,1.05);
  for(const s of[1,-1])WPbox(SM,l.x+ax*.12+bx*(l.w+.16)*s,l.z+az*.12+bz*(l.w+.16)*s,ax,az,.08,.08,l.y+.55,Math.min(g,l.y)-.3,[.4,.3,.2],1)}
 else{for(const s of[1,-1])WPbox(SM,l.x+ax*.2+bx*(l.w+.17)*s,l.z+az*.2+bz*(l.w+.17)*s,ax,az,.42+.06*WPh(k,61+s),.17,l.y+(l.kind==='hl'?.04:.1),Math.min(g,l.y)-.35,stone,1.08);
  const n=Math.max(2,Math.round(l.w*2/.55));for(let q=0;q<n;q++){const t=-l.w+(q+.5)*2*l.w/n,wv=l.w/n-.02,c=[.7+.08*WPh(k,70+q),.66+.06*WPh(k,70+q),.6];WPbox(SM,l.x+ax*.17+bx*t,l.z+az*.17+bz*t,ax,az,.15,wv,l.y-.002,l.y-.14,c,1.12)}}}
// ---- coarse terrain height on its own triangles (PlaneGeometry split: (i,j)(i,j+1)(i+1,j) and (i,j+1)(i+1,j+1)(i+1,j)) ----
function WPcy(i,j){i=i<0?0:i>170?170:i;j=j<0?0:j>115?115:j;const v=j*171+i,k=FSVK?FSVK[v]:-1;return k>=0?FSmesh.geometry.attributes.position.array[k*3+1]:hV[v]}
function WPcn(i,j,o){i=i<0?0:i>170?170:i;j=j<0?0:j>115?115:j;const k=FSVK[j*171+i],n=FSmesh.geometry.attributes.normal.array;o[0]=n[k*3];o[1]=n[k*3+1];o[2]=n[k*3+2]}
function WPtri(i,j,u,v){const ha=WPcy(i,j),hb=WPcy(i,j+1),hc=WPcy(i+1,j+1),hd=WPcy(i+1,j);return u+v<=1?ha+(hd-ha)*u+(hb-ha)*v:hc+(hb-hc)*(1-u)+(hd-hc)*(1-v)}
// ---- one chunk: field on 0.25 m vertices of every cell a stroke reaches, patch mesh, cover texels, instance lists ----
function WPbuild(ch){const t0=performance.now(),cx=ch%WP_CX,cz=ch/WP_CX|0,i0=cx*WP_CH,j0=cz*WP_CH,i1=Math.min(GW,i0+WP_CH),j1=Math.min(GH,j0+WP_CH),S=WP_S,BW=i1-i0+2,BH=j1-j0+2;
 const SG=[],B=new Array(BW*BH);
 for(let j=Math.max(0,j0-3);j<Math.min(GH,j1+3);j++)for(let i=Math.max(0,i0-3);i<Math.min(GW,i1+3);i++){const c=j*GW+i;if(!WPNE[c]||!WPNE[c].length)continue;const st=WPstrokes(c);
  for(let o=0;o<st.length;o+=WP_ST){const s0=SG.length;for(let q=0;q<WP_ST;q++)SG.push(st[o+q]);const x0=Math.min(st[o],st[o+2])-WP_R,x1=Math.max(st[o],st[o+2])+WP_R,z0=Math.min(st[o+1],st[o+3])-WP_R,z1=Math.max(st[o+1],st[o+3])+WP_R;
   const a0=Math.max(i0,Math.floor((x0+170)/2)),a1=Math.min(i1,Math.floor((x1+170)/2)),b0=Math.max(j0,Math.floor((z0+230)/2)),b1=Math.min(j1,Math.floor((z1+230)/2));
   for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const k=(b-j0)*BW+(a-i0);(B[k]||(B[k]=[])).push(s0)}}}
 const VX=(i1-i0)*S+1,VZ=(j1-j0)*S+1,NV=VX*VZ,off=new Float32Array(NV),at=new Float32Array(NV*4),ex=new Float32Array(NV*2),done=new Uint8Array(NV),cov=[],LS=WPlandsNear(wx(i0)-1,wz(j0)-1,wx(i1)+1,wz(j1)+1),EMPTY=[];
 for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){let L=B[(j-j0)*BW+(i-i0)];if(!L){if(!LS.length||!WPlandTouch(LS,i,j))continue;L=EMPTY}let any=0;
  for(let b=0;b<=S;b++)for(let a=0;a<=S;a++){const vi=(i-i0)*S+a,vj=(j-j0)*S+b,v=vj*VX+vi;if(!done[v]){done[v]=1;const x=-170+(i*S+a)*2/S,z=-230+(j*S+b)*2/S;
    // a vertex on a cell border sits in two cells: read the bucket of the cell that owns it whole (the lower-left one)
    const oi=Math.min(i1-1,i0+((vi/S)|0)),oj=Math.min(j1-1,j0+((vj/S)|0)),LL=B[(oj-j0)*BW+(oi-i0)]||L;WPfield(x,z,SG,LL);let y=WPsurf();if(LS.length){const gi=i*S+a,gj=j*S+b,ci=Math.min(GW-1,(gi/S)|0),cj=Math.min(GH-1,(gj/S)|0);y=WPland(LS,x,z,y,WPtri(ci,cj,gi/S-ci,gj/S-cj))}off[v]=y;ex[v*2]=Math.max(0,-y);ex[v*2+1]=F_rg;at[v*4]=F_bare;at[v*4+1]=F_sand;at[v*4+2]=F_tr;at[v*4+3]=F_cob*F_sand}
   if(Math.abs(off[v])>.002||at[v*4]>.02||at[v*4+1]>.02||at[v*4+2]>.03)any=1}
  if(any)cov.push(j*GW+i)}
 // write offsets and cover (cells no longer covered go back to the plain terrain)
 for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){WPcovD[(j*GW+i)*4]=0;for(let b=0;b<=S;b++)for(let a=0;a<=S;a++)WPD[(j*S+b)*WP_NX+i*S+a]=0}
 const isC=new Uint8Array(NV);for(const c of cov){const i=c%GW,j=c/GW|0;WPcovD[c*4]=255;for(let b=0;b<=S;b++)for(let a=0;a<=S;a++){const v=((j-j0)*S+b)*VX+(i-i0)*S+a;isC[v]=1;WPD[(j*S+b)*WP_NX+i*S+a]=off[v]}}
 // neighbours of the chunk share border vertices: keep the value a neighbouring covered cell already wrote
 WPcov.needsUpdate=true;
 if(WPmesh[ch]){scene.remove(WPmesh[ch]);WPmesh[ch].geometry.dispose();WPmesh[ch]=null}
 const inst={t:[],p:[],s:[],f:[]},SM={P:[],N:[],C:[],I:[]};
 for(const l of LS)if(l.x>=wx(i0)-1&&l.x<wx(i1)-1&&l.z>=wz(j0)-1&&l.z<wz(j1)-1)WPlandMesh(l,SM);
 if(cov.length){const map=new Int32Array(NV).fill(-1),P=[],N=[],UV=[],A=[],AO=[],I=[],nn=[0,0,0],n2=[0,0,0],n3=[0,0,0],n4=[0,0,0];
  const O=(vi,vj)=>{vi=vi<0?0:vi>=VX?VX-1:vi;vj=vj<0?0:vj>=VZ?VZ-1:vj;const v=vj*VX+vi;return done[v]?off[v]:0};
  for(let v=0;v<NV;v++){if(!isC[v])continue;const vi=v%VX,vj=v/VX|0,gi=i0*S+vi,gj=j0*S+vj,ci=Math.min(GW-1,(gi/S)|0),cj=Math.min(GH-1,(gj/S)|0),u=gi/S-ci,w=gj/S-cj,x=-170+gi*2/S,z=-230+gj*2/S;
   map[v]=P.length/3;const y=WPtri(ci,cj,u,w)+off[v];P.push(x,y,z);UV.push((x+170)/340,1-(z+230)/230);A.push(at[v*4],at[v*4+1],at[v*4+2],at[v*4+3]);
   WPcn(ci,cj,nn);WPcn(ci+1,cj,n2);WPcn(ci,cj+1,n3);WPcn(ci+1,cj+1,n4);let nx=0,ny=0,nz=0;for(let q=0;q<3;q++){const m=(nn[q]*(1-u)+n2[q]*u)*(1-w)+(n3[q]*(1-u)+n4[q]*u)*w;if(q===0)nx=m;else if(q===1)ny=m;else nz=m}
   const dox=(O(vi+1,vj)-O(vi-1,vj))/(4/S),doz=(O(vi,vj+1)-O(vi,vj-1))/(4/S);ny=Math.max(.2,ny);let gx=nx/ny-dox,gz=nz/ny-doz;const l=Math.hypot(gx,1,gz);N.push(gx/l,1/l,gz/l);
   // baked cavity shade: lower than the ring round it, and a little darker the deeper it sits
   let r=0;for(const[dx,dz]of[[2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,-2],[2,-2],[-2,2]])r+=O(vi+dx,vj+dz);const cav=r/8-off[v];AO.push(Math.max(.5,1-Math.max(0,cav)*5.5-Math.max(0,-off[v])*1.6),ex[v*2],ex[v*2+1])}
  const I2=[];for(const c of cov){const i=c%GW,j=c/GW|0;for(let b=0;b<S;b++)for(let a=0;a<S;a++){const v=((j-j0)*S+b)*VX+(i-i0)*S+a,p=map[v],q=map[v+1],r=map[v+VX],s=map[v+VX+1];if((a+b)&1)I.push(p,r,q,q,r,s);else I.push(p,r,s,p,s,q)}
   for(let b=0;b<S;b+=2)for(let a=0;a<S;a+=2){const v=((j-j0)*S+b)*VX+(i-i0)*S+a,p=map[v],q=map[v+2],r=map[v+2*VX],s=map[v+2*VX+2];I2.push(p,r,s,p,s,q)}}
  const nI=I.length;
  // skirts: a short flap down along every side that meets plain terrain, so no hairline shows at the seam
  const cS=new Set(cov),cvr=n=>cS.has(n)||(WPcovD[n*4]>0&&!(n%GW>=i0&&n%GW<i1&&(n/GW|0)>=j0&&(n/GW|0)<j1));
  const skirt=(vs)=>{let pb=-1;for(const v of vs){const k=map[v],nb=P.length/3;P.push(P[k*3],P[k*3+1]-.07,P[k*3+2]);N.push(N[k*3],N[k*3+1],N[k*3+2]);UV.push(UV[k*2],UV[k*2+1]);A.push(A[k*4],A[k*4+1],A[k*4+2],A[k*4+3]);AO.push(AO[k*3],AO[k*3+1],AO[k*3+2]);
    if(pb>=0){const ka=map[pb],kb=nb-1;I.push(ka,k,kb,k,nb,kb,ka,kb,k,k,kb,nb)}pb=v}};
  for(const c of cov){const i=c%GW,j=c/GW|0,bx=(i-i0)*S,bz=(j-j0)*S,row=(b0,a0,da,db)=>{const L=[];for(let t=0;t<=S;t++)L.push((bz+b0+db*t)*VX+bx+a0+da*t);return L};
   if(j===0||!cvr(c-GW))skirt(row(0,0,1,0));if(j===GH-1||!cvr(c+GW))skirt(row(S,0,1,0));if(i===0||!cvr(c-1))skirt(row(0,0,0,1));if(i===GW-1||!cvr(c+1))skirt(row(0,S,0,1))}
  const sk=I.slice(nI),i1a=new THREE.Uint32BufferAttribute(I,1),i2a=new THREE.Uint32BufferAttribute(I2.concat(sk),1);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));
  g.setAttribute('wpA',new THREE.Float32BufferAttribute(A,4));g.setAttribute('wpO',new THREE.Float32BufferAttribute(AO,3));const nr=WPnear(ch,70);g.setIndex(nr?i1a:i2a);g.computeBoundingSphere();
  const m=new THREE.Mesh(g,WPmat);m.matrixAutoUpdate=false;m.name='wornpath';m.userData.lod=[i1a,i2a,nr?0:1];scene.add(m);WPmesh[ch]=m;
  // real meshes: tufts on the edges and thinning in young tracks, pebbles in dirt, gravel on fill, stones set flush on cobbles
  for(const c of cov){const i=c%GW,j=c/GW|0,L=B[(j-j0)*BW+(i-i0)];if(!L)continue;
   for(let k=0;k<34;k++){const x=wx(i)-1+2*WPh(c,100+k),z=wz(j)-1+2*WPh(c,200+k);WPfield(x,z,SG,L);const y=WPsurf(),gy=WPtri(i,j,(x+170)/2-i,(z+230)/2-j),r=WPh(c,300+k);
    if((F_w>.12||F_rg>.2)&&F_sand<.2){const edge=F_u>.86&&F_u<1.32,inner=F_u<.8&&F_bare<.35&&F_tr>.15;
     const regrow=F_rg>.2&&F_u<.95&&r<.55*F_rg;if(regrow&&WPh(c,900+k)<.18)inst.f.push(x,gy+y,z,WPh(c,500+k)*6.283,.55,.55+.4*WPh(c,600+k),.55,WPh(c,700+k));
     else if((edge&&r<.62)||(inner&&r<.2)||regrow){const s=.2+.16*WPh(c,400+k);inst.t.push(x,gy+y,z,WPh(c,500+k)*6.283,s,s*(inner?.45:.8+.5*WPh(c,600+k)),s,.85+.25*WPh(c,700+k))}}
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
function WPnear(ch,R){const cx=(ch%WP_CX)*WP_CH*2-170+WP_CH,cz=((ch/WP_CX)|0)*WP_CH*2-230+WP_CH;return Math.hypot(cx-PL.x,cz-PL.z)<(R||78)}
function WPstones(i,j,c,pv,SG,L,SM){const x0=wx(i)-1,z0=wz(j)-1,p=[0,0],q=[0,0],tint=[[.7,.64,.56],[.6,.57,.53],[.74,.68,.58],[.55,.51,.46],[.68,.62,.53],[.63,.58,.5]];
 for(let gz=Math.floor(z0/WP_G)-1;gz<=Math.floor((z0+2)/WP_G)+1;gz++)for(let gx=Math.floor(x0/WP_G)-1;gx<=Math.floor((x0+2)/WP_G)+1;gx++){WPgp(gx,gz,p);const px=p[0],pz=p[1];if(px<x0||px>=x0+2||pz<z0||pz>=z0+2)continue;
  const k=((gx+4096)&8191)*8192+((gz+4096)&8191);if(WPh(k,33)>(pv-.62)/.38)continue;
  let poly=[px-.6,pz-.6,px+.6,pz-.6,px+.6,pz+.6,px-.6,pz+.6];
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;WPgp(gx+dx,gz+dz,q);const ex=q[0]-px,ez=q[1]-pz,l=Math.hypot(ex,ez);poly=WPclip(poly,(px+q[0])/2,(pz+q[1])/2,ex/l,ez/l,.012+.008*WPh(k,34+dx*3+dz))}
  const n=poly.length/2;if(n<3)continue;let ok=1;const Y=[];
  for(let v=0;v<n&&ok;v++){const x=poly[v*2],z=poly[v*2+1];WPfield(x,z,SG,L);const y=WPsurf();if(F_sand<.3||F_cob<.12)ok=0;else Y.push(WPtri(Math.min(GW-1,(x+170)/2|0),Math.min(GH-1,(z+230)/2|0),((x+170)/2)%1,((z+230)/2)%1)+y)}
  if(!ok)continue;let cx=0,cz=0,cy=0;for(let v=0;v<n;v++){cx+=poly[v*2];cz+=poly[v*2+1];cy+=Y[v]}cx/=n;cz/=n;cy/=n;
  WPfield(cx,cz,SG,L);const kerb=pv>.9&&F_u>.62;let T=tint[Math.floor(WPh(k,35)*tint.length)];if(kerb)T=[.58,.57,.55];if(F_u>.45&&WPh(k,39)<.3)T=[T[0]*.8+.08,T[1]*.8+.13,T[2]*.8+.03];
  const br=.82+.2*WPh(k,36),lift=.006+.006*WPh(k,37)+(kerb?.02:0),dome=.008+.01*WPh(k,38),b0=SM.P.length/3;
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
function WPinstAll(){if(!WPim)WPim={t:(typeof gcMesh==='function'&&typeof gcTuftGeo==='function')?gcMesh(WPgeoTuft(),7000,'.05'):WPimesh(WPgeoTuft(),7000,1),p:WPimesh(WPgeoPeb(),5000),f:(typeof gcMesh==='function'&&typeof gcFlowerGeo==='function')?gcMesh(gcFlowerGeo(),1200,'.08'):null};
 const px=PL.x,pz=PL.z,R=56,m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),sc=new THREE.Vector3(),cnt={t:0,p:0,f:0};
 const tint={t:[[.92,1,.86],[1,1,1],[1.06,1.04,.9]],p:[[.62,.56,.47],[.7,.66,.6],[.52,.47,.4]],f:[[1,1,1],[1,.86,.45],[.8,.7,1]],s:[[.8,.74,.64],[.72,.7,.66],[.86,.8,.7]]};
 for(let ch=0;ch<WPinst.length;ch++){const L=WPinst[ch];if(!L)continue;const cx=(ch%WP_CX)*WP_CH*2-170+WP_CH,cz=((ch/WP_CX)|0)*WP_CH*2-230+WP_CH;if(Math.hypot(cx-px,cz-pz)>R+WP_CH*1.5)continue;
  for(const k of['t','p','f']){const A=L[k],im=WPim[k];if(!im||!A)continue;const cap=im.instanceMatrix.count;for(let o=0;o<A.length&&cnt[k]<cap;o+=8){if(Math.hypot(A[o]-px,A[o+2]-pz)>R)continue;
    e.set(k==='t'?0:(A[o+3]%1)*.3,A[o+3],k==='t'?0:(A[o+3]*7%1)*.2);q.setFromEuler(e);v.set(A[o],A[o+1],A[o+2]);sc.set(A[o+4],A[o+5],A[o+6]);m4.compose(v,q,sc);im.setMatrixAt(cnt[k],m4);
    const T=tint[k][Math.floor(A[o+3]*13)%3],b=A[o+7];im.instanceColor.setXYZ(cnt[k],T[0]*b,T[1]*b,T[2]*b);cnt[k]++}}}
 for(let ch=0;ch<WPstone.length;ch++)if(WPstone[ch])WPstone[ch].visible=WPnear(ch);
 for(let ch=0;ch<WPmesh.length;ch++){const m=WPmesh[ch];if(!m)continue;const L=m.userData.lod,f=WPnear(ch,70)?0:1;if(L[2]!==f){L[2]=f;m.geometry.setIndex(L[f])}}
 for(const k of['t','p','f']){const im=WPim[k];if(!im)continue;im.count=cnt[k];im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true}}
// ---- material: the terrain's own shader chain, then wear colours and baked shade ----
function WPmakeMat(){const m=new THREE.MeshLambertMaterial({map:terT});
 m.onBeforeCompile=(sh,r)=>{sh.uniforms.wpCam=WPcamU;sh.uniforms.wpEnv=WPenvU;if(WPtm&&WPtm.onBeforeCompile){WPinP=1;try{WPtm.onBeforeCompile(sh,r)}finally{WPinP=0}}
  sh.vertexShader='attribute vec4 wpA;attribute vec3 wpO;varying vec4 vWpA;varying vec3 vWpO;varying vec3 vWpW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vWpA=wpA;vWpO=wpO;vWpW=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader='uniform vec3 wpCam;uniform vec4 wpEnv;varying vec4 vWpA;varying vec3 vWpO;varying vec3 vWpW;\n'+
  'float wpH(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}\n'+
  'float wpN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wpH(i),wpH(i+vec2(1.,0.)),f.x),mix(wpH(i+vec2(0.,1.)),wpH(i+vec2(1.,1.)),f.x),f.y);}\n'+
  'vec3 wpV(vec2 p){vec2 i=floor(p),f=fract(p);float d1=9.,d2=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=vec2(wpH(i+g),wpH(i+g+vec2(31.7,17.3)))*.8+.1;vec2 r=g+o-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;id=wpH(i+g+vec2(5.3,9.1));}else if(d<d2)d2=d;}return vec3(sqrt(d1),id,sqrt(d2)-sqrt(d1));}\n'+
  sh.fragmentShader.replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
  {vec2 w=vWpW.xz;float nA=wpN(w*1.3),nB=wpN(w*4.1+11.),nC=wpN(w*11.+5.),nD=wpN(w*29.+3.);float bare=vWpA.x,sand=vWpA.y,tr=vWpA.z,cob=vWpA.w,ao=vWpO.x,dep=vWpO.y,rg=vWpO.z,wet=wpEnv.x,sn=wpEnv.y,nS=wpN(w*.045+7.);
   vec3 g=diffuseColor.rgb;g=mix(g,g*vec3(.96,.92,.7)+vec3(.05,.035,0.),clamp(tr*.7*(.45+nC),0.,1.));
   float bm=smoothstep(.3,.62,bare+(nB-.5)*.45+(nC-.5)*.22)*(1.-rg*smoothstep(.25,.6,nB*.7+nD*.3+rg*.35));
   vec3 dd=mix(vec3(.33,.245,.16),vec3(.47,.37,.25),smoothstep(.25,.85,bare+(nC-.5)*.3));dd=mix(dd,vec3(.56,.47,.34),smoothstep(.55,1.,bare+(nA-.5)*.35)*(.35+.4*nA));dd*=.82+.3*nC;dd*=.9+.2*nD;
   float pk=smoothstep(.83,.9,nD)*bm;dd=mix(dd,vec3(.6,.57,.52),pk*.6);dd*=mix(vec3(1.07,.95,.84),vec3(.93,.95,1.),smoothstep(.3,.7,nS));dd*=1.-.34*wet*(.6+.4*nA);
   vec3 sv=wpV(w*9.);vec3 sd=mix(vec3(.62,.57,.48),vec3(.52,.48,.4),nB)*(.88+.22*nC);sd=mix(sd,sd*mix(.7,1.3,fract(sv.y*13.7)),smoothstep(.3,.18,sv.x)*.6);
   vec3 cv=wpV(w*3.3);vec3 cs=mix(vec3(.5,.49,.48),vec3(.66,.62,.56),cv.y)*(.85+.25*nC);float gap=smoothstep(.03,.1,cv.z);cs=mix(vec3(.3,.27,.22),cs,gap);float far=smoothstep(58.,72.,length(vWpW-wpCam));vec3 gr=mix(sd*vec3(.84,.8,.74),vec3(.33,.4,.2)*(.8+.4*nC),smoothstep(.55,.8,nB)*.55);sd=mix(sd,mix(gr,cs,far),cob);sd*=1.-.16*wet;
   float sm=smoothstep(.3,.7,sand+(nC-.5)*.35);vec3 col=mix(g,dd,bm);col=mix(col,sd,sm);
   col=mix(col,vec3(.3,.38,.17)*(.8+.4*nC),rg*.3*smoothstep(.5,.8,nD));
   float nP=wpN(w*.55+3.7);float pl=dep*(1.-.92*smoothstep(.32,.62,nP+(nC-.5)*.08))-.05+.015*wet;float pm=smoothstep(0.,.012,pl)*smoothstep(.3,.75,wet)*(1.-sm);
   col=mix(col,col*vec3(.78,.74,.7),smoothstep(-.03,0.,pl)*smoothstep(.3,.75,wet)*(1.-sm));
   vec3 pc=mix(vec3(.2,.24,.27),vec3(.55,.62,.7),smoothstep(.35,.75,nA)*.55+smoothstep(.006,.03,pl)*.15);pc=mix(pc,vec3(.72,.78,.84),smoothstep(.0,.006,pl)*(1.-smoothstep(.006,.014,pl))*.5);
   col=mix(col,pc,pm);
   float cmp=max(bm*smoothstep(.25,.6,bare),sm*.85);float st=clamp(sn*1.6-.25+(1.-ao)*1.2+dep*4.-(nC-.5)*.5,0.,1.)*step(.02,sn);
   vec3 sc=mix(vec3(.9,.92,.96)*(.93+.07*nB),vec3(.66,.64,.62)*(.9+.15*nC),cmp*.75);st*=1.-cmp*.35*smoothstep(.5,.85,nB*.8+nC*.2);col=mix(col,sc,st*.92);
   diffuseColor.rgb=col*mix(ao,1.,max(max(pm*.6,st*.7),rg*.55));}`)};
 m.customProgramCacheKey=()=>'wornpath';return m}
function WPcovInit(){WPcovD=new Uint8Array(GW*GH*4);WPcov=new THREE.DataTexture(WPcovD,GW,GH,THREE.RGBAFormat);WPcov.magFilter=WPcov.minFilter=THREE.NearestFilter;WPcov.generateMipmaps=false;WPcov.needsUpdate=true;
 const prev=WPtm.onBeforeCompile;WPtm.onBeforeCompile=(sh,r)=>{if(prev)prev.call(WPtm,sh,r);if(WPinP)return;sh.uniforms.wpCov={value:WPcov};
  sh.fragmentShader='uniform sampler2D wpCov;\n'+sh.fragmentShader.replace('#include <map_fragment>','{vec2 wq=vec2(vUv.x,1.-vUv.y),we=vec2(.0035/170.,.0035/115.);if(texture2D(wpCov,wq+we).r>.5&&texture2D(wpCov,wq-we).r>.5&&texture2D(wpCov,wq+vec2(we.x,-we.y)).r>.5&&texture2D(wpCov,wq+vec2(-we.x,we.y)).r>.5)discard;}\n#include <map_fragment>')}}
// ---- ticks ----
function WPtick(dt){if(!WPon)return;if(!WPseeded)WPseed();
 const st=(a,x,z,mv)=>{if(z>-1.5){a.WPc=-1;return}const c=CJ(z)*GW+CI(x);const p=a.WPc;if(p===undefined||p<0||!mv){a.WPc=c;return}if(c!==p){const di=c%GW-p%GW,dj=(c/GW|0)-(p/GW|0);if(di>=-1&&di<=1&&dj>=-1&&dj<=1)WPinc(p,c,1,a.cart||a.mounted||a.mount);a.WPc=c}};
 for(const a of agents){if(a.y<=-2)continue;st(a,a.x,a.z,a.mv)}st(PL,PL.x,PL.z,1);
 // paving: the rut fills to grass level once a cell is paved, then stones go in; a demolished pavement opens the rut again
 if((WPpvT-=dt)<=0){WPpvT=.5;for(let c=0;c<NC;c++){const tg=WPpaveT(c);let p=WPP[c];if(p===tg)continue;if(tg>0&&!(WPNE[c]&&WPNE[c].length))WPlink(c,n=>paved[n]||lvA[n]>=1,0);
  p+=Math.sign(tg-p)*Math.min(Math.abs(tg-p),.04);WPP[c]=p;const q=Math.round(p*16);if(q!==WPPq[c]){WPPq[c]=q;if(WPNE[c])for(const e of WPNE[c])WPtouch(e);WPdirtyNode(c)}}}}
function WPdawn(){for(const e of[...WPE.values()]){const f=1-(DECAY[Math.min(3,lvA[e.a])]+DECAY[Math.min(3,lvA[e.b])])/2;e.n*=f;e.ct*=f;e.pk*=.996;if(e.n<1&&e.pk<.06&&!WPP[e.a]&&!WPP[e.b])WPdel(e);else WPtouch(e)}}
function WPframe(){if(!WPon)return;const n=performance.now();WPcamU.value.copy(cam.position);
 {const E=WPenvO||{},Wt=OORT.weather||{},sz=typeof SZ!=='undefined'&&SZ.u?SZ.u.snow||0:0;WPenvU.value.set(E.wet!=null?E.wet:Wt.wet||0,E.snow!=null?E.snow:sz,0,0)}
 if(n-WPlandT>4000){WPlandT=n;WPlandSync()}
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
 flush:()=>{if(!WPseeded)WPseed();WPlandSync();let g=0;while(WPdirty.size&&g++<400){const ch=WPdirty.values().next().value;WPdirty.delete(ch);WPbuild(ch)}WPinstAll()},
 field:(x,z)=>{const c=CJ(z)*GW+CI(x),i=c%GW,j=c/GW|0,SG=[],L=[];for(let jj=j-2;jj<=j+2;jj++)for(let ii=i-2;ii<=i+2;ii++){const st=WPstrokes(jj*GW+ii);for(let o=0;o<st.length;o+=WP_ST){L.push(SG.length);for(let q=0;q<WP_ST;q++)SG.push(st[o+q])}}WPfield(x,z,SG,L);const y=WPsurf();return{off:WPoff(x,z),y,bare:F_bare,sand:F_sand,P:F_P,u:F_u,w:F_w,cob:F_cob,dep:F_dep,rg:F_rg,lip:F_lip}},scene:()=>scene,cam:()=>cam,mesh:()=>WPmesh.filter(Boolean),stoneTris:()=>WPstone.filter(Boolean).reduce((s,m)=>s+m.geometry.index.count/3,0),inst:()=>WPim,cover:c=>WPcovD?WPcovD[c*4]:0,stroke:c=>WPstrokes(c),bridge:o=>WPbridge(o),lands:()=>WPlands,set env(o){WPenvO=o},edge:(a,b)=>WPedge(a,b,0),dawn:()=>WPdawn()};
"""

# 1. footsink: its coarse 4.5 cm vertex sink and its painted strips are replaced by the rut mesh; hAt follows the rut.
rep("const FSD_MAX=.045,", "const FSD_MAX=0,")
rep("function FScell(c){", "function FScell(c){return;")
rep("function hAt(x,z){return FShAt0(x,z)-FSdip(x,z)}", "function hAt(x,z){return FShAt0(x,z)+WPoff(x,z)}")
# 2. the module sits right after the terrain block, where the terrain material and its detail texture are in scope
rep("FSmesh=new THREE.Mesh(g,tm);scene.add(FSmesh);FSvmap(g)}", "FSmesh=new THREE.Mesh(g,tm);scene.add(FSmesh);FSvmap(g);WPtm=tm;WPdtx=dt}\n" + _WP_JS + "\nWPinit();\n")
# 3. one tick (walked edges, paving fill), one dawn (wear relaxes with tread), one frame hook (chunk rebuilds, instances)
rep("OORT.on('tick','footsink',FStick,{order:46});", "OORT.on('tick','footsink',FStick,{order:46});OORT.on('tick','wornpath',WPtick,{order:47});OORT.on('dawn','wornpath',WPdawn);OORT.on('frame','wornpath',WPframe);")
# 4. hill bridges (hill.js paths) tell wornpath where their ends are: threshold stones and abutment cheeks there.
rep("for(let k=0;k<=n;k++){const s=S[b.a+k],t=k/n;T.push({x:s.x,z:s.z,nx:s.nx,nz:s.nz,y:deck(t)})}",
    "for(let k=0;k<=n;k++){const s=S[b.a+k],t=k/n;T.push({x:s.x,z:s.z,nx:s.nx,nz:s.nz,y:deck(t)})}"
    "if(typeof WPbridge==='function'&&n>=1)for(const[e0,e1,sfx]of[[T[0],T[1],'a'],[T[n],T[n-1],'b']])WPbridge({id:'hl:'+rid+':'+b.a+':'+sfx,x:e0.x,z:e0.z,y:e0.y,dx:e0.x-e1.x,dz:e0.z-e1.z,w:hw,kind:'hl'});")

# ---- round 3 (Forest, 3 Dec): walkers prefer existing paths, more strongly the higher the tier ----
# Each townsperson route gets a path tolerance tau in [0,1]: 60% fixed per person (npcSeed), 40% per trip (destination cell
# and day), from a hash, so no new random stream and no wobble while walking. Cost of a path cell of tier t is
# GND[0]*(1-S[t]*(1-V[t]*tau)): dirt (tier 1) varies widely (some people cut across the grass), gravel less, cobbles hardly
# at all (everyone keeps to the road). Other astar callers (seeding, builders, quest arrows) keep the old GND table.
_WP_PREF = r"""
var WPtau=-1,WPG=new Float32Array(4),WPPREF={S:[0,.7,.72,.75],V:[0,.55,.35,.1],trip:.4,diag:.2};
function WPhash(n){n=(n^61)^(n>>>16);n=Math.imul(n,9);n^=n>>>4;n=Math.imul(n,0x27d4eb2d);n^=n>>>15;return (n>>>0)/4294967296}
function WPtauOf(a,tx,tz){const s=(a&&a.npcSeed||7)>>>0,d=(typeof OORT!=='undefined'&&OORT.clock&&OORT.clock.day)|0,c=(CJ(tz)*GW+CI(tx))|0;
 return (1-WPPREF.trip)*WPhash(s*7919+13)+WPPREF.trip*WPhash((s^Math.imul(c+1,2654435761)^Math.imul(d+1,40503))>>>0)}
function WPgnd(){if(!(WPtau>=0))return GND;const S=WPPREF.S,V=WPPREF.V;WPG[0]=GND[0];for(let t=1;t<4;t++)WPG[t]=GND[0]*(1-S[t]*(1-V[t]*WPtau));return WPG}
window.__wppref={cfg:WPPREF,tauOf:(a,x,z)=>WPtauOf(a,x,z),gnd:t=>{const o=WPtau;WPtau=t;const g=Array.from(WPgnd());WPtau=o;return g},set tau(t){WPtau=t},get tau(){return WPtau}};
"""
rep("function route(a,tx,tz,ty){RB=(((a.npcSeed||7)>>>3)%1000/1000-.5)*.16;", _WP_PREF + "function route(a,tx,tz,ty){RB=(((a.npcSeed||7)>>>3)%1000/1000-.5)*.16;WPtau=WPtauOf(a,tx,tz);")
rep("RB=0;PATHW.dual(", "RB=0;WPtau=-1;PATHW.dual(")
rep("const pwk=PATHW.cfg.kappa,pwm=PATHW.mu,pwt=PATHW.cfg.turn;", "const pwk=PATHW.cfg.kappa,pwm=PATHW.mu,pwt=PATHW.cfg.turn,GNDw=typeof WPgnd==='function'?WPgnd():GND;")
rep("gc=GND[lvA[c]]", "gc=GNDw[lvA[c]]")
rep("(GND[lvA[n]]+gc)", "(GNDw[lvA[n]]+gc)")
rep("const dh=Math.abs(hg[n]-hc),L=PQ_L[d],tr=tread[n]/140,", "const dh=Math.abs(hg[n]-hc),L=PQ_L[d],tr=tread[n]/140,dg=d>=4&&WPtau>=0&&(lvA[c]>=2)!==(lvA[n]>=2)?WPPREF.diag*L*(1-.5*WPtau):0,")
rep("ng=g+(dh>2.3?280+L:L*(GNDw[lvA[n]]+gc)", "ng=g+dg+(dh>2.3?280+L:L*(GNDw[lvA[n]]+gc)")

# ---- round 3b (Forest, 3 Dec: "paving may be happening too fast"): pavers queue a stretch later and only after longer use ----
# Was: tread 40 held 3 dawns for gravel, tread 140 held 5 dawns for cobbles. Knobs live in window.__wppave (g/c = tread needed, hg/hc = dawns held, max 9).
rep("function route(a,tx,tz,ty){RB=", "var WPPV={g:90,c:260,hg:6,hc:9,sx:0,sz:-66,sr:0};window.__wppave=WPPV;function WPXc(c){const dx=-169+2*(c%GW)-WPPV.sx,dz=-229+2*((c/GW)|0)-WPPV.sz;return dx*dx+dz*dz<WPPV.sr*WPPV.sr}\nfunction route(a,tx,tz,ty){RB=")
rep("const want=l<=1&&t>=40?2:l===2&&t>=140?3:0;", "const want=WPXc(c)?0:l<=1&&t>=WPPV.g?2:l===2&&t>=WPPV.c?3:0;")
rep("pvHold[c]>=(want===2?3:5)", "pvHold[c]>=(want===2?WPPV.hg:WPPV.hc)")
rep("if(want&&!solid[c]){pvHold[c]", "if(want&&!(solid[c]&1)){pvHold[c]")
