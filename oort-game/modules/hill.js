// hill.js: densify the hill. Seeded meandering routes with hairpins and stairs, retaining walls, terrace gardens and bridges.
// Inlined in the game closure; hlInit runs on the first frame, hlTick(dt) each frame, hlGround(x,z,y,t) is chained into ground(). Names hl*, HL, HS*. Original procedural geometry (shareable build safe). Debug: window.__hill.
// Look plus walk surface; wear seeded under the routes (tier 1) and bit 2 set in solid under terraces so buildings keep off them. No saves needed: the plan is a pure function of WORLD_SEED and the terrain, growth is read from state.
// ---------- hill.js, part 1: the plan (pure, no Three.js; runs in Node) ----------
// hlPlan(E) draws the hill's routes, terraces and bridges once per world seed.
// E = { seed, h(x,z), river:[[x,z]...], fords:[[x,z]...], avoid:[{x,z,r}], zmin, zmax, xmin, xmax }
function hlRng(a){return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hlHash=(i,j,k)=>{let h=(Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(k|0,2246822519))>>>0;h=Math.imul(h^h>>>13,1274126177)>>>0;return((h^h>>>16)>>>0)/4294967296};
const hlVN=(x,z,s,k)=>{const fx=x/s,fz=z/s,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,su=u*u*(3-2*u),sv=v*v*(3-2*v),a=hlHash(i,j,k),b=hlHash(i+1,j,k),c=hlHash(i,j+1,k),d=hlHash(i+1,j+1,k);return a+(b-a)*su+(c-a)*sv+(a-b-c+d)*su*sv};
function hlSegDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz;let t=l2?((px-ax)*dx+(pz-az)*dz)/l2:0;t=t<0?0:t>1?1:t;return Math.hypot(px-(ax+dx*t),pz-(az+dz*t))}
function hlPlan(E){
 const R=hlRng((E.seed^0x4b1d)|0),H=E.h,X0=E.xmin??-164,X1=E.xmax??164,Z0=E.zmin??-226,Z1=E.zmax??-92,S=2,
  NX=Math.round((X1-X0)/S)+1,NZ=Math.round((Z1-Z0)/S)+1,idx=(i,j)=>j*NX+i,px=i=>X0+i*S,pz=j=>Z0+j*S,
  ht=new Float32Array(NX*NZ);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)ht[idx(i,j)]=H(px(i),pz(j));
 const slope=(i,j)=>{const a=ht[idx(Math.min(NX-1,i+1),j)]-ht[idx(Math.max(0,i-1),j)],b=ht[idx(i,Math.min(NZ-1,j+1))]-ht[idx(i,Math.max(0,j-1))];return Math.hypot(a,b)/(2*S)};
 const sl=new Float32Array(NX*NZ);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)sl[idx(i,j)]=slope(i,j);
 // distance to the river line and to the avoid circles
 const RV=E.river||[],riverD=(x,z)=>{let d=1e9;for(let k=0;k<RV.length-1;k++)d=Math.min(d,hlSegDist(x,z,RV[k][0],RV[k][1],RV[k+1][0],RV[k+1][1]));return d};
 const wet=new Float32Array(NX*NZ),bar=new Uint8Array(NX*NZ);
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=px(i),z=pz(j);wet[idx(i,j)]=riverD(x,z);for(const a of E.avoid||[])if(Math.hypot(x-a.x,z-a.z)<a.r)bar[idx(i,j)]=1}
 const noise=new Float32Array(NX*NZ);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)noise[idx(i,j)]=hlVN(px(i),pz(j),23,(E.seed|0)+3)*.7+hlVN(px(i),pz(j),9,(E.seed|0)+5)*.3;
 const used=new Float32Array(NX*NZ); // 1 where an earlier route runs, so later routes merge into it
 const N8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
 // ---- Dijkstra with a grade-aware cost: gentle ground is cheap, steep ground forces hairpins, cliffs are shut ----
 function route(a,b,opt={}){const G=opt.grade||.2,tot=NX*NZ,g=new Float32Array(tot).fill(1e9),from=new Int32Array(tot).fill(-1),hp=[],push=n=>{hp.push(n);let k=hp.length-1;while(k>0){const p=(k-1)>>1;if(g[hp[p]]<=g[n])break;hp[k]=hp[p];k=p}hp[k]=n},
  pop=()=>{const top=hp[0],n=hp.pop();if(hp.length){let k=0;for(;;){let c=2*k+1;if(c>=hp.length)break;if(c+1<hp.length&&g[hp[c+1]]<g[hp[c]])c++;if(g[hp[c]]>=g[n])break;hp[k]=hp[c];k=c}hp[k]=n}return top};
  const s=idx(a[0],a[1]),t=idx(b[0],b[1]),done=new Uint8Array(tot);g[s]=0;push(s);
  while(hp.length){const c=pop();if(done[c])continue;done[c]=1;if(c===t)break;const ci=c%NX,cj=(c/NX)|0,gc=g[c];
   for(const[dx,dz]of N8){const ni=ci+dx,nj=cj+dz;if(ni<1||nj<1||ni>=NX-1||nj>=NZ-1)continue;const n=idx(ni,nj);if(bar[n]&&n!==t)continue;
    const L=Math.hypot(dx,dz)*S,dh=Math.abs(ht[n]-ht[c]),s=dh/L;if(s>(opt.maxSlope||.62))continue;
    let k=1+Math.pow(s/G,2)*1.6;const m=(noise[n]+noise[c])*.5;k*=1+(opt.meander??.55)*(m-.35);
    const w=Math.min(wet[n],wet[c]);if(w<4.2)k*=opt.wade||9;  // wading cost; a long wet run becomes a bridge
    const sm=Math.max(sl[n],sl[c]);if(sm>.8)k*=3;
    if(used[n]&&used[c])k*=.28;                                   // follow an old route
    if(opt.low){const hh=ht[n];if(hh<opt.low)k*=1.4}
    const ng=gc+L*k;if(ng<g[n]){g[n]=ng;from[n]=c;push(n)}}}
  if(g[t]>=1e9)return null;const out=[];for(let c=t;c>=0;c=from[c])out.push([px(c%NX),pz((c/NX)|0)]);out.reverse();return{pts:out,cost:g[t]}}
 const cellOf=(x,z)=>[Math.max(1,Math.min(NX-2,Math.round((x-X0)/S))),Math.max(1,Math.min(NZ-2,Math.round((z-Z0)/S)))];
 const okCell=(i,j)=>!bar[idx(i,j)]&&wet[idx(i,j)]>8;
 // ---- anchors: foot points at the hill's skirt, summit edge points on the plateau, shelves between ----
 const feet=[],tops=[],shelf=[];
 for(let k=0;k<1500&&feet.length<6;k++){const x=-120+R()*200,z=-114+R()*18,[i,j]=cellOf(x,z);if(!okCell(i,j)||sl[idx(i,j)]>.2)continue;if(feet.some(f=>Math.hypot(f.x-x,f.z-z)<34))continue;feet.push({x:px(i),z:pz(j),i,j})}
 const srt=Array.from(ht).sort((a,b)=>a-b);const top=srt[Math.floor(srt.length*.93)];
 for(let k=0;k<2000&&tops.length<3;k++){const i=1+(R()*(NX-2)|0),j=1+(R()*(NZ-2)|0),n=idx(i,j);if(ht[n]<top-3||ht[n]>top+3||sl[n]>.1||!okCell(i,j))continue;
  // an edge cell: a lower neighbour 6 cells away by more than 5 m
  let edge=0;for(const[dx,dz]of[[6,0],[-6,0],[0,6],[0,-6]]){const ii=i+dx,jj=j+dz;if(ii>=0&&jj>=0&&ii<NX&&jj<NZ&&ht[idx(ii,jj)]<ht[n]-5)edge=1}if(!edge)continue;
  if(tops.some(f=>Math.hypot(f.x-px(i),f.z-pz(j))<60))continue;tops.push({x:px(i),z:pz(j),i,j})}
 for(let k=0;k<3000&&shelf.length<8;k++){const i=3+(R()*(NX-6)|0),j=3+(R()*(NZ-6)|0),n=idx(i,j);if(ht[n]<8||ht[n]>top-8||!okCell(i,j))continue;let flat=1;for(let dj=-2;dj<=2&&flat;dj++)for(let di=-2;di<=2;di++)if(sl[idx(i+di,j+dj)]>.1){flat=0;break}
  if(!flat||shelf.some(f=>Math.hypot(f.x-px(i),f.z-pz(j))<30))continue;shelf.push({x:px(i),z:pz(j),i,j})}
 // ---- routes ----
 const routes=[],mark=pts=>{for(const p of pts){const[i,j]=cellOf(p[0],p[1]);used[idx(i,j)]=1}};
 // main ascents: each foot goes to a different summit edge (seeded), through a shelf when one lies roughly on the way
 const tOrder=tops.slice().sort(()=>R()-.5);
 feet.forEach((f,k)=>{const t=tOrder[k%tOrder.length];if(!t)return;let leg=[[f.i,f.j]];const sh=shelf.filter(s=>R()<.7&&s.z<f.z-14&&s.z>t.z&&Math.abs(s.x-f.x)<90).sort((a,b)=>Math.hypot(a.x-f.x,a.z-f.z)-Math.hypot(b.x-f.x,b.z-f.z))[0];
  if(sh)leg.push([sh.i,sh.j]);leg.push([t.i,t.j]);let pts=[];
  for(let q=0;q<leg.length-1;q++){const r=route(leg[q],leg[q+1],{grade:.2+R()*.06,meander:.5+R()*.5});if(!r){pts=null;break}pts=pts.concat(q?r.pts.slice(1):r.pts)}
  if(!pts||pts.length<8)return;mark(pts);routes.push({kind:k<2?'main':'lane',pts,w:k<2?2.1:1.5,from:'foot',id:routes.length})});
 // far-bank lanes: cross the Murmur (a bridge where the water is wide), to a flat spot on the other side
 for(let q=0;q<2&&feet.length;q++){const f=feet.slice().sort((a,b)=>Math.abs(a.x-80)-Math.abs(b.x-80))[q%feet.length];let tg=null;for(let k=0;k<800&&!tg;k++){const i=3+(R()*(NX-6)|0),j=3+(R()*(NZ-6)|0),n=idx(i,j),x=px(i),z=pz(j);if(x>f.x+30&&x<f.x+90&&z<f.z-6&&z>f.z-80&&sl[n]<.14&&wet[n]>12&&wet[n]<45&&ht[n]>2&&okCell(i,j)){const rx=(()=>{let b=1e9,bx=0;for(const p of RV)if(Math.abs(p[1]-z)<b){b=Math.abs(p[1]-z);bx=p[0]}return bx})();if(x>rx+8)tg=[i,j]}}
  if(tg){const r=route([f.i,f.j],tg,{grade:.24,meander:.8,wade:5});if(r&&r.pts.length>6){mark(r.pts);routes.push({kind:'lane',pts:r.pts,w:1.6,id:routes.length})}}}
 // spurs: from a point partway along a route to a shelf or a lookout, ending in a bench
 for(let s=0;s<4&&routes.length;s++){const r=routes[(R()*routes.length)|0],a=r.pts[Math.floor(r.pts.length*(.25+R()*.5))],targets=shelf.filter(q=>Math.hypot(q.x-a[0],q.z-a[1])>18&&Math.hypot(q.x-a[0],q.z-a[1])<75);if(!targets.length)continue;const q=targets[(R()*targets.length)|0],[ai,aj]=cellOf(a[0],a[1]);
  const rr=route([ai,aj],[q.i,q.j],{grade:.22,meander:.9});if(rr&&rr.pts.length>5){mark(rr.pts);routes.push({kind:'spur',pts:rr.pts,w:1.3,id:routes.length,lookout:1})}}
 if(!HLCFG.routes)routes.length=0; // no pre-made routes: terraces seed from slopes instead
 return{seed:E.seed,routes,feet,tops,shelf,grid:{NX,NZ,S,X0,Z0},ht,sl,wet,bar,used,top,riverD}}

// ---------- hill.js, part 2: geometry, walking surface, state-driven growth (runs in the game closure) ----------
// Names: hl*, HL. Reads: THREE, scene, hAt, tread, lvA, solid, lots, CI, CJ, GW, walk, WORLD_SEED, RIV, QW, ML (optional).
// cfg.routes: false (Forest, 27 Nov 2026) = no pre-made hill routes, stairs, retaining walls, benches, lookouts or route bridges. Footpaths emerge from walking. Set true to restore v1.
const HLCFG={routes:false};
const HL={cfg:HLCFG,on:0,t:0,since:0,built:-1,U:-1,seed:1,plan:null,terr:[],dead:new Set(),stats:{}};
const HSX0=-164,HSX1=164,HSZ0=-226,HSZ1=-92,HSR=.5,HSW=Math.round((HSX1-HSX0)/HSR),HSH=Math.round((HSZ1-HSZ0)/HSR);
let HS=null;
const hlCol=(hex,j,r)=>{const k=1+(j||0)*((r??.5)-.5)*2;return[((hex>>16&255)/255)*k,((hex>>8&255)/255)*k,((hex&255)/255)*k]};
function hlBuilder(){const P=[],C=[];return{P,C,
 tri(a,b,c,col){P.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);for(let k=0;k<3;k++)C.push(col[0],col[1],col[2])},
 quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)},
 mesh(){if(!P.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));m.matrixAutoUpdate=false;m.frustumCulled=false;return m}}}
function hlRast(q,y){ // lift a convex quad [[x,z]x4] into the walk-surface raster at height y
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of q){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}
 const i0=Math.max(0,Math.floor((x0-HSX0)/HSR)),i1=Math.min(HSW-1,Math.ceil((x1-HSX0)/HSR)),j0=Math.max(0,Math.floor((z0-HSZ0)/HSR)),j1=Math.min(HSH-1,Math.ceil((z1-HSZ0)/HSR));
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=HSX0+(i+.5)*HSR,z=HSZ0+(j+.5)*HSR;let s=0,ok=1;for(let k=0;k<4;k++){const a=q[k],b=q[(k+1)&3],c=(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);if(c!==0){if(s&&Math.sign(c)!==s){ok=0;break}s=Math.sign(c)}}
  if(ok){const n=j*HSW+i;if(!(HS[n]>=y))HS[n]=y}}}
function hlGround(x,z,y,t){if(!HS||x<HSX0||x>=HSX1||z<HSZ0||z>=HSZ1)return;const v=HS[((z-HSZ0)/HSR|0)*HSW+((x-HSX0)/HSR|0)];if(v===v)t(v)}
// a dry-stone wall face from yt down to yb along a polyline of {x,z,yt,yb}; courses of ~0.3 m, a coping on top
function hlWall(B,P,seed,old){for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],h=Math.max(a.yt-a.yb,b.yt-b.yb);if(h<.12)continue;const n=Math.max(1,Math.round(h/.3));
  for(let c=0;c<n;c++){const f0=c/n,f1=(c+1)/n,y=(f,p)=>p.yt+(p.yb-p.yt)*f;
   const r=hlHash(i*7+c,(seed|0)+c*13,5),base=r<.18?0xa59b8c:r<.55?0xb8ad9a:r<.8?0xc4b9a4:0xcdc3ae,mossy=old&&hlHash(i,c,(seed|0)+9)<.07*(1-f0)?0x8fa07a:base;
   B.quad([a.x,y(f0,a),a.z],[b.x,y(f0,b),b.z],[b.x,y(f1,b),b.z],[a.x,y(f1,a),a.z],hlCol(mossy,.2,hlHash(i,c,(seed|0)+2)))}
  // coping: a flat cap slightly proud of the face, on the open side
  const ox=(b.z-a.z),oz=-(b.x-a.x),ol=Math.hypot(ox,oz)||1,ux=ox/ol*.18,uz=oz/ol*.18,cc=hlCol(0xd8cfba,.3,hlHash(i,seed|0,4));
  B.quad([a.x-ux,a.yt+.08,a.z-uz],[b.x-ux,b.yt+.08,b.z-uz],[b.x+ux,b.yt+.08,b.z+uz],[a.x+ux,a.yt+.08,a.z+uz],cc);
  B.quad([a.x+ux,a.yt+.08,a.z+uz],[b.x+ux,b.yt+.08,b.z+uz],[b.x+ux,b.yt-.04,b.z+uz],[a.x+ux,a.yt-.04,a.z+uz],hlCol(0xc4baa5,.3,hlHash(i,seed|0,6)))}}
// ---- one route: smooth, resample to 1 m, give it a height profile with stairs on the steep parts, find bridges ----
function hlPath(r,R){let q=r.pts.map(p=>[p[0],p[1]]);for(let it=0;it<4;it++)q=q.map((p,i)=>i===0||i===q.length-1?p:[p[0]*.5+(q[i-1][0]+q[i+1][0])*.25,p[1]*.5+(q[i-1][1]+q[i+1][1])*.25]);
 const S=[];let carry=0;for(let i=0;i<q.length-1;i++){const a=q[i],b=q[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);let d=carry;for(;d<L;d+=1){S.push({x:a[0]+(b[0]-a[0])*d/L,z:a[1]+(b[1]-a[1])*d/L})}carry=d-L}
 const ph=R()*100;S.forEach((s,i)=>{const w=(hlVN(s.x,s.z,7,(HL.seed|0)+11)-.5)*.9;let dx=(S[Math.min(S.length-1,i+1)].x-S[Math.max(0,i-1)].x),dz=(S[Math.min(S.length-1,i+1)].z-S[Math.max(0,i-1)].z);const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;s.dx=dx;s.dz=dz;s.nx=-dz;s.nz=dx;if(i>2&&i<S.length-3){s.x+=s.nx*w;s.z+=s.nz*w}});
 S.forEach(s=>{s.h=hAt(s.x,s.z)});const hs=S.map((s,i)=>{let a=0,n=0;for(let k=-3;k<=3;k++){const j=i+k;if(j>=0&&j<S.length){a+=S[j].h;n++}}return a/n});
 S.forEach((s,i)=>{const g=Math.abs(hs[Math.min(S.length-1,i+3)]-hs[Math.max(0,i-3)])/6;s.g=g;s.steep=g>.27;s.y=hs[i]+.06});
 // stairs: where steep, quantise to 0.17 m risers; blend a one-step ramp at each end
 const y0=S[0].y;S.forEach(s=>{if(s.steep)s.y=Math.round((s.y-y0)/.17)*.17+y0});
 return S}
function hlBridges(S,riverD){const runs=[];let i=0;while(i<S.length){const wet=riverD(S[i].x,S[i].z)<4.6;if(wet){let j=i;while(j<S.length&&riverD(S[j].x,S[j].z)<4.6)j++;runs.push({a:Math.max(0,i-3),b:Math.min(S.length-1,j+2),type:'stone'});i=j+2;continue}
  // a gully: the ground between two points 10 m apart dips more than 1.6 m below the chord
  if(i>5&&i<S.length-6&&!S[i].steep){const A=S[i-5],Bp=S[i+5],m=hAt(S[i].x,S[i].z),ch=(A.h+Bp.h)/2;if(ch-m>1.6&&Math.abs(A.h-Bp.h)<2.2){runs.push({a:i-5,b:i+5,type:'plank'});i+=8;continue}}
  i++}return runs}
// ---- build: paths, walls, bridges, benches (static) ----
function hlBuildPaths(plan,R){const B=hlBuilder(),W=hlBuilder(),segs=[];HL.paths=[];
 for(const r of plan.routes){const S=hlPath(r,R),br=hlBridges(S,plan.riverD),inBr=new Uint8Array(S.length);for(const b of br)for(let i=b.a;i<=b.b;i++)inBr[i]=1;HL.paths.push({r,S,br});const hw=r.w/2;
  // seed wear under the route so builders and walkers treat it as an old way (tier 1)
  for(let i=0;i<S.length;i+=2)if(typeof walk==='function')walk(S[i].x,S[i].z,7);
  const L=[],Rr=[];
  for(let i=0;i<S.length-1;i++){const a=S[i],b=S[i+1];if(inBr[i]&&inBr[i+1])continue;
   const aL=[a.x+a.nx*hw,a.z+a.nz*hw],aR=[a.x-a.nx*hw,a.z-a.nz*hw],bL=[b.x+b.nx*hw,b.z+b.nz*hw],bR=[b.x-b.nx*hw,b.z-b.nz*hw],y=a.y;
   const col=hlCol(0x9d8f72,.5,hlHash(i,r.id,3)),vi=B.P.length/3;segs.push({vi,r:r.id,i,x:a.x,z:a.z,tier:0});
   B.quad([aL[0],y,aL[1]],[bL[0],y,bL[1]],[bR[0],y,bR[1]],[aR[0],y,aR[1]],col);hlRast([aL,bL,bR,aR],y);
   // a one-tread riser where the step changes
   if(Math.abs(b.y-a.y)>.02){const rc=hlCol(0x948a70,.3,hlHash(i,r.id,8));B.quad([bL[0],a.y,bL[1]],[bR[0],a.y,bR[1]],[bR[0],b.y,bR[1]],[bL[0],b.y,bL[1]],rc);hlRast([[bL[0],bL[1]],[bR[0],bR[1]],[bR[0]+b.dx*.01,bR[1]+b.dz*.01],[bL[0]+b.dx*.01,bL[1]+b.dz*.01]],Math.max(a.y,b.y))}
   // grass-green verge strips either side
   const vc=hlCol(0x6a8a4c,.5,hlHash(i,r.id,12)),e=.35;
   for(const s of[1,-1]){const o=(p,k)=>[p.x+p.nx*s*(hw+k),p.z+p.nz*s*(hw+k)];const p0=o(a,0),p1=o(b,0),p2=o(b,e),p3=o(a,e);B.quad([p0[0],y+.01,p0[1]],[p1[0],b.y+.01,p1[1]],[p2[0],b.y+.0,p2[1]],[p3[0],y+.0,p3[1]],vc)}}
  // retaining walls on the downhill side (fill) and a cut bank wall on the uphill side
  for(const s of[1,-1]){const P=[];for(let i=0;i<S.length;i++){if(inBr[i]){if(P.length>1)hlWall(W,P.splice(0),r.id*3+s,1);else P.length=0;continue}
    const a=S[i],ex=a.x+a.nx*s*(hw+.12),ez=a.z+a.nz*s*(hw+.12),ht=hAt(a.x+a.nx*s*(hw+.9),a.z+a.nz*s*(hw+.9));
    if(a.y-ht>.35)P.push({x:ex,z:ez,yt:a.y,yb:ht-.25});else if(ht-a.y>.7)P.push({x:ex,z:ez,yt:Math.min(ht,a.y+1.2),yb:a.y-.1});else{if(P.length>1)hlWall(W,P.splice(0),r.id*3+s,1);else P.length=0}}
   if(P.length>1)hlWall(W,P,r.id*3+s,1)}
  // bridges
  for(const b of br)hlBridge(W,S,b,plan.riverD,r.id);
  // benches at hairpins and a lookout seat at the end of spurs
  let last=-99;for(let i=6;i<S.length-6;i++){const a=S[i-5],c=S[i+5],t=Math.atan2(c.dz,c.dx)-Math.atan2(a.dz,a.dx),turn=Math.abs(Math.atan2(Math.sin(t),Math.cos(t)));if(turn>1.9&&i-last>40&&!inBr[i]&&!S[i].steep&&HL.benches.length<7){last=i;HL.benches.push({x:S[i].x+S[i].nx*(hw+.9),z:S[i].z+S[i].nz*(hw+.9),y:S[i].y,rot:Math.atan2(-S[i].nx,-S[i].nz)})}}
  if(r.lookout){const e=S[S.length-1];HL.benches.push({x:e.x,z:e.z,y:e.y,rot:Math.atan2(-e.dx,-e.dz)+PI})}}
 HL.segs=segs;HL.Bp=B;HL.Wp=W;HL.stats.segs=segs.length}
function hlBridge(W,S,b,riverD,rid){const A=S[b.a],Z=S[b.b],n=b.b-b.a,stone=b.type==='stone',hw=(stone?1.15:.85),arch=Math.min(1.1,n*.09),th=stone?.5:.14;
 const deck=t=>A.y+(Z.y-A.y)*t+(stone?arch*4*t*(1-t):-.12*4*t*(1-t)),T=[];
 for(let k=0;k<=n;k++){const s=S[b.a+k],t=k/n;T.push({x:s.x,z:s.z,nx:s.nx,nz:s.nz,y:deck(t)})}
 const cD=stone?hlCol(0xc9c1ae,.25,.5):hlCol(0x8a6a44,.3,.5);
 for(let k=0;k<n;k++){const a=T[k],c=T[k+1],aL=[a.x+a.nx*hw,a.z+a.nz*hw],aR=[a.x-a.nx*hw,a.z-a.nz*hw],cL=[c.x+c.nx*hw,c.z+c.nz*hw],cR=[c.x-c.nx*hw,c.z-c.nz*hw],col=stone?cD:hlCol(k%2?0x8a6a44:0x7a5c3a,.3,hlHash(k,rid,2));
  W.quad([aL[0],a.y,aL[1]],[cL[0],c.y,cL[1]],[cR[0],c.y,cR[1]],[aR[0],a.y,aR[1]],col);hlRast([aL,cL,cR,aR],(a.y+c.y)/2);
  W.quad([aL[0],a.y-th,aL[1]],[aR[0],a.y-th,aR[1]],[cR[0],c.y-th,cR[1]],[cL[0],c.y-th,cL[1]],hlCol(0x6b6558,.2,.5));      // soffit
  for(const s of[1,-1]){const pa=[a.x+a.nx*hw*s,a.z+a.nz*hw*s],pc=[c.x+c.nx*hw*s,c.z+c.nz*hw*s];
   W.quad([pa[0],a.y,pa[1]],[pc[0],c.y,pc[1]],[pc[0],c.y-th,pc[1]],[pa[0],a.y-th,pa[1]],stone?hlCol(0xb3ada3,.4,hlHash(k,rid,s+4)):hlCol(0x6e5236,.3,.5));
   // parapet (stone) or a rope rail (plank)
   const ph=stone?.8:.9,pw=stone?.16:.04,ox=a.nx*s*pw,oz=a.nz*s*pw,ox2=c.nx*s*pw,oz2=c.nz*s*pw;
   if(stone){W.quad([pa[0]-ox,a.y+ph,pa[1]-oz],[pc[0]-ox2,c.y+ph,pc[1]-oz2],[pc[0]+ox2,c.y+ph,pc[1]+oz2],[pa[0]+ox,a.y+ph,pa[1]+oz],hlCol(0xe2dccb,.2,.5));
    W.quad([pa[0]+ox,a.y,pa[1]+oz],[pc[0]+ox2,c.y,pc[1]+oz2],[pc[0]+ox2,c.y+ph,pc[1]+oz2],[pa[0]+ox,a.y+ph,pa[1]+oz],hlCol(0xb9b2a4,.3,hlHash(k,rid,s+9)));
    W.quad([pa[0]-ox,a.y,pa[1]-oz],[pc[0]-ox2,c.y,pc[1]-oz2],[pc[0]-ox2,c.y+ph,pc[1]-oz2],[pa[0]-ox,a.y+ph,pa[1]-oz],hlCol(0xb9b2a4,.3,hlHash(k,rid,s+11)))}
   else{W.quad([pa[0],a.y+ph,pa[1]],[pc[0],c.y+ph,pc[1]],[pc[0],c.y+ph-.05,pc[1]],[pa[0],a.y+ph-.05,pa[1]],hlCol(0xcdb98e,.2,.5));if(k%3===0)W.quad([pa[0]-.05,a.y,pa[1]],[pa[0]+.05,a.y,pa[1]],[pa[0]+.05,a.y+ph,pa[1]],[pa[0]-.05,a.y+ph,pa[1]],hlCol(0x5a4128,.2,.5))}}}
 // abutments: a block down to the ground at each end, and for plank bridges a pier under mid-span only when the dip is deep
 for(const e of[0,n]){const p=T[e],dn=Math.max(0,p.y-hAt(p.x,p.z)+.4);if(dn>.1&&(stone||dn<1.2))W.quad([p.x+p.nx*hw,p.y,p.z+p.nz*hw],[p.x-p.nx*hw,p.y,p.z-p.nz*hw],[p.x-p.nx*hw,p.y-dn,p.z-p.nz*hw],[p.x+p.nx*hw,p.y-dn,p.z+p.nz*hw],hlCol(0x8f8aa0,.3,.5))}
 HL.bridges.push({x:(A.x+Z.x)/2,z:(A.z+Z.z)/2,type:b.type,n});
 // bridged cells are crossable by walkers (river cells are solid otherwise)
 for(const s of T)for(let w=-hw;w<=hw;w+=1){const c=CJ(s.z+s.nz*w)*GW+CI(s.x+s.nx*w);if(typeof solid!=='undefined')solid[c]&=~1}}
// ---- terraces ----
// With no routes, terraces start from seeded points on the hill's slopes (steady grade, off the river and the avoid circles) in a pseudo path that only feeds the siting loop.
function hlSlopeSeeds(plan,R){const g=plan.grid,S=[];for(let k=0;k<6000&&S.length<1600;k++){const i=2+(R()*(g.NX-4)|0),j=2+(R()*(g.NZ-4)|0),n=j*g.NX+i;if(plan.bar[n]||plan.sl[n]<.16||plan.sl[n]>.5||plan.wet[n]<10)continue;const a=R()*6.2832;S.push({x:g.X0+i*g.S,z:g.Z0+j*g.S,nx:Math.cos(a),nz:Math.sin(a)})}return[{r:{w:0},S}]}
function hlTerraces(plan,R){const occ=new Uint8Array(328*136),ox=x=>Math.floor(x-HSX0),oz=z=>Math.floor(z-HSZ0),mk=(x,z,r)=>{for(let j=oz(z-r);j<=oz(z+r);j++)for(let i=ox(x-r);i<=ox(x+r);i++)if(i>=0&&j>=0&&i<328&&j<136)occ[j*328+i]=1},tk=(x,z)=>{const i=ox(x),j=oz(z);return i<0||j<0||i>=328||j>=136||occ[j*328+i]};
 for(const P of HL.paths)for(const s of P.S)mk(s.x,s.z,P.r.w/2+2.2);
 for(const a of plan.avoid||[])for(let ang=0;ang<6.3;ang+=.1)for(let rr=0;rr<=a.r;rr+=2)mk(a.x+Math.cos(ang)*rr,a.z+Math.sin(ang)*rr,1.2);
 const grad=(x,z)=>{const gx=(hAt(x+.8,z)-hAt(x-.8,z))/1.6,gz=(hAt(x,z+.8)-hAt(x,z-.8))/1.6,l=Math.hypot(gx,gz);return{gx,gz,l,ux:gx/(l||1),uz:gz/(l||1)}};
 const out=[],plaza=[0,-66];
 function follow(p0,y0,dir,Lmax){const pts=[],p=[p0[0],p0[1]];for(let k=0;k<Lmax;k++){const g=grad(p[0],p[1]);if(g.l<.12||g.l>.8)break;p[0]+=-g.uz*dir*1.2;p[1]+=g.ux*dir*1.2;const g2=grad(p[0],p[1]),d=(y0-hAt(p[0],p[1]))/Math.max(.1,g2.l);p[0]+=g2.ux*d;p[1]+=g2.uz*d;if(Math.abs(hAt(p[0],p[1])-y0)>.3||tk(p[0],p[1])||plan.riverD(p[0],p[1])<7)break;pts.push([p[0],p[1]])}return pts}
 let tries=0;const want=12+(R()*6|0);
 const SRC=HL.paths.length?HL.paths:hlSlopeSeeds(plan,R);
 for(const P of SRC){for(let i=8;i<P.S.length-8&&out.length<want*1.6;i+=4+(R()*6|0)){if(++tries>700)break;const s=P.S[i],side=R()<.5?1:-1,d=P.r.w/2+3+R()*11,p0=[s.x+s.nx*side*d,s.z+s.nz*side*d];if(tk(p0[0],p0[1]))continue;const g0=grad(p0[0],p0[1]);if(g0.l<.12||g0.l>.7)continue;
   const y0=hAt(p0[0],p0[1]),Lm=8+(R()*16|0);const A=follow(p0,y0,1,Lm),Bk=follow(p0,y0,-1,Lm);let pts=Bk.reverse().concat([p0],A);if(pts.length<7)continue;
   pts=pts.map((p,k)=>{let a=0,b=0,n=0;for(let q=-1;q<=1;q++){const m=pts[k+q];if(m){a+=m[0];b+=m[1];n++}}return[a/n,b/n]});
   // the downhill depth: 0.9 x the horizontal run of a 1.6 m rise, kept between 2.6 and 5.2 m
   const g=grad(p0[0],p0[1]),D=Math.max(2.6,Math.min(5.2,.9*1.6/g.l)),tier=[];
   let ok=1;const rows=pts.map(p=>{const gg=grad(p[0],p[1]),f=[p[0]-gg.ux*D,p[1]-gg.uz*D],wh=y0-hAt(f[0],f[1]);if(wh<.25||wh>3||tk(f[0],f[1])||plan.riverD(f[0],f[1])<7)ok=0;return{p,f,wh}});
   if(!ok)continue;const tt={y0,rows,D,crop:(R()*5)|0,rank:Math.hypot(p0[0]-plaza[0],p0[1]-plaza[1])+R()*40,seed:out.length*17+3,fallow:R()<.2,mid:rows[rows.length>>1].p};
   rows.forEach(r=>{mk(r.p[0],r.p[1],1.6);mk(r.f[0],r.f[1],1.6);mk((r.p[0]+r.f[0])/2,(r.p[1]+r.f[1])/2,1.6)});out.push(tt);
   // a second tier above, when the bank allows it
   if(R()<.55){const up=1.6/Math.max(.15,g.l),q0=[p0[0]+g.ux*up,p0[1]+g.uz*up];if(!tk(q0[0],q0[1])){const y1=hAt(q0[0],q0[1]),Aa=follow(q0,y1,1,Lm),Bb=follow(q0,y1,-1,Lm),pp=Bb.reverse().concat([q0],Aa);if(pp.length>=9){let ok2=1;const rows2=pp.map(p=>{const gg=grad(p[0],p[1]),f=[p[0]-gg.ux*D,p[1]-gg.uz*D],wh=y1-hAt(f[0],f[1]);if(wh<.3||wh>2.8||plan.riverD(f[0],f[1])<7)ok2=0;return{p,f,wh}});
     if(ok2){const t2={y0:y1,rows:rows2,D,crop:tt.crop,rank:tt.rank+8,seed:out.length*17+3,fallow:tt.fallow,mid:rows2[rows2.length>>1].p};rows2.forEach(r=>{mk(r.p[0],r.p[1],1.6);mk(r.f[0],r.f[1],1.6)});out.push(t2)}}}}}}
 out.sort((a,b)=>a.rank-b.rank);out.forEach((t,i)=>t.id=i);return out}
// crops: type 0 vines, 1 lavender and herbs, 2 vegetables, 3 orchard, 4 flowers
const HLCROP=[{sp:.7,row:1.5,col:[0x4f7a3a,0x5f8a40],sz:[.45,.7,.45]},{sp:.45,row:.8,col:[0x8a7fb8,0x7d9a74,0x9c8ac4],sz:[.3,.24,.3]},{sp:.5,row:.7,col:[0x86a85a,0x6f9a4a,0xb4c66a],sz:[.3,.22,.3]},{sp:3.2,row:3.4,col:[0x4f7a3a],sz:[1.7,1.5,1.7]},{sp:.45,row:.7,col:[0xe0a3b8,0xf0d070,0xffffff,0xd47a5a],sz:[.2,.2,.2]}];
function hlBuildTerraces(){const B=hlBuilder(),inst=[],T=HL.terr;
 for(const t of T){if(HL.dead.has(t.id))continue;const rows=t.rows;
  // wall at the front edge, slab and soil between
  const P=rows.map(r=>({x:r.f[0],z:r.f[1],yt:t.y0,yb:hAt(r.f[0],r.f[1])-.3}));hlWall(B,P,t.seed,1);
  for(let i=0;i<rows.length-1;i++){const a=rows[i],b=rows[i+1],soil=hlCol(t.fallow?0x6f6842:0x5c432e,.4,hlHash(i,t.seed,1));B.quad([a.p[0],t.y0,a.p[1]],[b.p[0],t.y0,b.p[1]],[b.f[0],t.y0,b.f[1]],[a.f[0],t.y0,a.f[1]],soil);hlRast([a.p,b.p,b.f,a.f],t.y0)}
  const c=HLCROP[t.crop],tot=rows.length;let acc=0;
  for(let v=.6;v<t.D-.4;v+=c.row){for(let i=0;i<tot-1;i++){const a=rows[i],b=rows[i+1],L=Math.hypot(b.p[0]-a.p[0],b.p[1]-a.p[1]);acc+=L;if(acc<c.sp)continue;acc=0;const f=v/t.D,x=(a.p[0]+(a.f[0]-a.p[0])*f),z=(a.p[1]+(a.f[1]-a.p[1])*f);
    inst.push({x,z,y:t.y0,t:t.crop,id:t.id,rank:t.rank,r:hlHash(i,Math.round(v*9),t.seed),fallow:t.fallow})}}
  // a short stair across the wall every other terrace, so the garden can be reached
 }
 return{wall:B.mesh(),inst}}
function hlBox(B,cx,cy,cz,sx,sy,sz,rot,col){const c=Math.cos(rot),s=Math.sin(rot),v=(x,y,z)=>[cx+x*c+z*s,cy+y,cz-x*s+z*c],hx=sx/2,hz=sz/2,y0=-sy/2,y1=sy/2,
 a=v(-hx,y0,-hz),b=v(hx,y0,-hz),d=v(hx,y0,hz),e=v(-hx,y0,hz),f=v(-hx,y1,-hz),g=v(hx,y1,-hz),h=v(hx,y1,hz),i=v(-hx,y1,hz);
 B.quad(f,g,h,i,col);B.quad(a,b,g,f,col);B.quad(b,d,h,g,col);B.quad(d,e,i,h,col);B.quad(e,a,f,i,col)}
const HLTIER=[0x9d8f72,0xaea284,0xa59d92,0xb9b19e];
function hlInit(){if(HL.on)return;HL.on=1;HL.seed=(typeof WORLD_SEED==='number'?WORLD_SEED:1)|0;HS=new Float32Array(HSW*HSH).fill(NaN);HL.bridges=[];HL.benches=[];HL.root=new THREE.Group();scene.add(HL.root);
 const R=hlRng(HL.seed^0x77),avoid=[{x:0,z:-185,r:20}];if(typeof QW!=='undefined')avoid.push({x:QW.x,z:QW.z,r:26});
 const plan=hlPlan({seed:HL.seed,h:hAt,river:typeof RIV!=='undefined'?RIV:[],avoid,xmin:-164,xmax:164,zmin:-226,zmax:-92});HL.plan=plan;
 hlBuildPaths(plan,R);
 const bb=hlBuilder();for(const b of HL.benches){hlBox(bb,b.x,b.y+.45,b.z,1.5,.08,.42,b.rot,hlCol(0x8a6a44,.3,.5));for(const s of[-.6,.6]){const c=Math.cos(b.rot),sn=Math.sin(b.rot);hlBox(bb,b.x+s*c,b.y+.22,b.z-s*sn,.12,.44,.36,b.rot,hlCol(0xa39db4,.3,.5))}}
 for(const m of[HL.Bp.mesh(),HL.Wp.mesh(),bb.mesh()])if(m)HL.root.add(m);HL.pathMesh=plan.routes.length?HL.root.children[0]:null;
 // every candidate is kept, but only terraces that something needs are built (hlPromote; Forest 27 Nov: no terraces just for the slope)
 HL.cand=hlTerraces(plan,R);HL.terr=[];hlRebuildTerr();
 HL.stats.routes=plan.routes.length;HL.stats.bridges=HL.bridges.length;HL.stats.benches=HL.benches.length;HL.stats.terraces=HL.terr.length}
function hlRebuildTerr(){if(HL.tm)for(const m of HL.tm){HL.root.remove(m);m.geometry.dispose()}HL.tm=[];const r=hlBuildTerraces();if(r.wall){HL.root.add(r.wall);HL.tm.push(r.wall)}
 // instanced plants in terrace order, so the first N terraces' plants are the first instances
 const I=r.inst.filter(p=>!p.fallow).sort((a,b)=>a.id-b.id||a.t-b.t),trees=I.filter(p=>p.t===3);
 const mk=(geo,n)=>{const m=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({flatShading:true}),Math.max(1,n));m.instanceColor=new THREE.BufferAttribute(new Float32Array(Math.max(1,n)*3),3);m.frustumCulled=false;m.count=0;return m};
 const crop=mk(new THREE.IcosahedronGeometry(.5,0),I.length),trunk=mk(new THREE.CylinderGeometry(.07,.11,1,5),trees.length),M=new THREE.Matrix4,Q=new THREE.Quaternion,E=new THREE.Euler,S=new THREE.Vector3,P=new THREE.Vector3,C=new THREE.Color;
 HL.cropIds=I.map(p=>p.id);HL.treeIds=trees.map(p=>p.id);let ti=0;
 I.forEach((p,i)=>{const c=HLCROP[p.t],sz=c.sz,k=.8+.5*p.r;E.set(0,p.r*6.28,0);Q.setFromEuler(E);
  if(p.t===3){S.set(sz[0]*k,sz[1]*k,sz[2]*k);M.compose(P.set(p.x,p.y+1.3+sz[1]*k*.35,p.z),Q,S);crop.setMatrixAt(i,M);C.setHex(c.col[0]).offsetHSL(0,0,(p.r-.5)*.08);
   S.set(1,1.4,1);M.compose(P.set(p.x,p.y+.7,p.z),Q,S);trunk.setMatrixAt(ti,M);C.setHex(0x6a5236);trunk.setColorAt(ti,C);ti++;C.setHex(c.col[0]).offsetHSL(0,0,(p.r-.5)*.08)}
  else{S.set(sz[0]*k,sz[1]*k,sz[2]*k);M.compose(P.set(p.x,p.y+sz[1]*k*.35,p.z),Q,S);crop.setMatrixAt(i,M);C.setHex(c.col[(p.r*77|0)%c.col.length]).offsetHSL(0,0,(p.r-.5)*.1)}
  crop.setColorAt(i,C)});
 crop.instanceMatrix.needsUpdate=true;crop.instanceColor.needsUpdate=true;trunk.instanceMatrix.needsUpdate=true;trunk.instanceColor.needsUpdate=true;HL.crop=crop;HL.trunk=trunk;HL.root.add(crop,trunk);
 // mark terrace cells so new buildings keep off them (bit 2; walkers ignore it)
 if(typeof solid!=='undefined')for(const t of HL.terr)if(!HL.dead.has(t.id))for(const r of t.rows)for(let f=0;f<=1;f+=.34){const c=CJ(r.p[1]+(r.f[1]-r.p[1])*f)*GW+CI(r.p[0]+(r.f[0]-r.p[0])*f);solid[c]|=2}
 HL.U=-1;hlGrow()}
// Need rule (Forest, 27 Nov 2026: "too many terraces built for no reason other than cliff gradient"). A candidate is built only when
// a house lot (planned or placed) lies within HLNEED.house m of its middle, or a worn footpath cell (tread >= wearMin) lies under its front or back edge.
// The slope alone never makes one. Once built a terrace stays. Ids are promotion order, so existing dead sets still mean the same terraces.
const HLNEED={on:1,house:26,wearMin:2};
function hlNeeded(t){if(!HLNEED.on)return true;const m=t.mid;if(!m)return false;
 if(typeof lots!=='undefined')for(const l of lots){if(!l||!l.b)continue;const cx=(l.b.x0+l.b.x1)/2,cz=(l.b.z0+l.b.z1)/2,half=Math.max(l.b.x1-l.b.x0,l.b.z1-l.b.z0)/2;if(Math.hypot(cx-m[0],cz-m[1])<=HLNEED.house+half)return true}
 if(typeof tread!=='undefined'&&typeof CI==='function'&&typeof CJ==='function')for(const r of t.rows)for(const q of[r.p,r.f]){if(tread[CJ(q[1])*GW+CI(q[0])]>=HLNEED.wearMin)return true}
 return false}
// promote needed candidates in rank order; a promoted terrace takes the next id (its planting order). Returns how many were promoted.
function hlPromote(){let n=0;for(const t of HL.cand){if(t.on||t.skip||!hlNeeded(t))continue;t.on=1;t.id=HL.terr.length;HL.terr.push(t);n++}return n}
// growth from state, never from days: gardens are taken up as houses finish
function hlGrow(){if(hlPromote())hlRebuildTerr();const built=HL.force!=null?HL.force:lots.filter(l=>l.done).length,U=Math.max(0,Math.min(HL.terr.length,Math.floor((built-3)/2)));if(U===HL.U)return;HL.U=U;HL.built=built;
 let nc=0,nt=0;HL.cropIds.forEach(id=>{if(id<U)nc++});HL.treeIds.forEach(id=>{if(id<U)nt++});if(HL.crop)HL.crop.count=nc;if(HL.trunk)HL.trunk.count=nt}
function hlTick(dt){if(!HL.on){hlInit();return}HL.t+=dt;HL.since+=dt;if(HL.since<3)return;HL.since=0;hlGrow();
 // a lot placed by other means on a terrace removes that terrace
 let kill=0;for(const l of lots){if(!l.b||l.hlSeen)continue;l.hlSeen=1;for(const t of HL.cand){if(t.skip||(t.on&&HL.dead.has(t.id)))continue;if(t.rows.some(r=>r.p[0]>l.b.x0-2&&r.p[0]<l.b.x1+2&&r.p[1]>l.b.z0-2&&r.p[1]<l.b.z1+2)){if(t.on){HL.dead.add(t.id);kill=1}else t.skip=1}}}
 if(kill)hlRebuildTerr();
 // path surfaces follow the tier the builders have laid
 const col=HL.pathMesh&&HL.pathMesh.geometry.attributes.color;if(col){let ch=0;for(const s of HL.segs){const tr=lvA[CJ(s.z)*GW+CI(s.x)];if(tr!==s.tier){s.tier=tr;const c=hlCol(HLTIER[Math.min(3,tr)],.4,hlHash(s.i,s.r,3));for(let k=0;k<6;k++){col.array[(s.vi+k)*3]=c[0];col.array[(s.vi+k)*3+1]=c[1];col.array[(s.vi+k)*3+2]=c[2]}ch=1}}if(ch)col.needsUpdate=true}}
window.__hill={HL,hlGround};
