// standins.js - original procedural low-poly props that replace box stand-ins in the SHAREABLE build.
// No licensed data, no files, no Math.random, no DOM. Inline in the game closure (declares `const STAND`; module.exports under node).
//   STAND.names                       ['bed','anvil','barrel','crate','crates','chest','sack','bucket']
//   STAND.build(name, seed)           pure data {pos,nor,col (Float32Array), tris, bbox:{min,max}, size:{w,h,d}} (no THREE needed; cached)
//   STAND.geo(THREE, name, seed)      shared merged BufferGeometry (vertex colours, flat normals), cached per name and variant
//   STAND.make(name, THREE, o)        one Mesh (one draw call) with the shared material. o={seed, stump:true (anvil only)}
//   STAND.size[name]                  {w,d,h} metres, to put in the INTERIORS catalogue as the proc entry
//   STAND.dispose(THREE)              frees cached geometry and the material (call on exit from the shareable build only if you want to)
// Origin: centre of the footprint at floor level (y 0 = floor), x = width, z = depth. The bed head is at local -z (wall side).
// Variation: `seed` (derive it from WORLD_SEED and the item's position, e.g. INTERIORS.seedOf) picks wood tone and blanket colour, 4 variants.
const STAND=(function(){
const PI=Math.PI;
function rng(s){s=(s>>>0)||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const tint=(c,k)=>{const r=Math.min(255,Math.max(0,Math.round((c>>16&255)*k))),g=Math.min(255,Math.max(0,Math.round((c>>8&255)*k))),b=Math.min(255,Math.max(0,Math.round((c&255)*k)));return r<<16|g<<8|b};
// ---------- tiny mesh builder: tris (flat normals), transform stack, auto-orient for convex parts ----------
function Builder(){const T=[],stack=[[0,0,0,0]];let tr=[0,0,0,0];
 const P=(x,y,z)=>{const c=Math.cos(tr[3]),s=Math.sin(tr[3]);return[x*c+z*s+tr[0],y+tr[1],-x*s+z*c+tr[2]]};
 // add a part from local points + index triples; orient=1 flips faces to point away from the part centroid; flip=1 inverts after
 function part(pts,idx,col,o){o=o||{};const w=pts.map(p=>P(p[0],p[1],p[2]));let cx=0,cy=0,cz=0;for(const p of w){cx+=p[0];cy+=p[1];cz+=p[2]}cx/=w.length;cy/=w.length;cz/=w.length;
  for(let i=0;i<idx.length;i+=3){let a=w[idx[i]],b=w[idx[i+1]],c=w[idx[i+2]];
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
   if(nx*nx+ny*ny+nz*nz<1e-14)continue;
   const d=nx*((a[0]+b[0]+c[0])/3-cx)+ny*((a[1]+b[1]+c[1])/3-cy)+nz*((a[2]+b[2]+c[2])/3-cz);
   let flip=o.keep?0:d<0?1:0;if(o.flip)flip^=1;T.push(flip?[a,c,b,col]:[a,b,c,col])}}
 // loft: sections along local x (or z with ax:'z'); each {a,hw,y0,y1,ch,c} = position along axis, half width, y range, corner chamfer, centre offset across
 function loft(S,col,o){o=o||{};const pts=[],idx=[],N=8;
  for(const s of S){const ch=Math.min(s.ch||0,s.hw*.99,(s.y1-s.y0)*.49),c=s.c||0,hw=s.hw,y0=s.y0,y1=s.y1;
   const r=[[-hw+ch,y0],[hw-ch,y0],[hw,y0+ch],[hw,y1-ch],[hw-ch,y1],[-hw+ch,y1],[-hw,y1-ch],[-hw,y0+ch]];
   for(const q of r)pts.push(o.ax==='z'?[q[0]+c,q[1],s.a]:[s.a,q[1],q[0]+c])}
  for(let i=0;i<S.length-1;i++)for(let k=0;k<N;k++){const a=i*N+k,b=i*N+(k+1)%N,c=(i+1)*N+k,d=(i+1)*N+(k+1)%N;idx.push(a,b,c,b,d,c)}
  for(const [i,rev] of[[0,1],[S.length-1,0]]){const base=i*N;let m=[0,0,0];for(let k=0;k<N;k++){m[0]+=pts[base+k][0]/N;m[1]+=pts[base+k][1]/N;m[2]+=pts[base+k][2]/N}
   const ci=pts.length;pts.push(m);for(let k=0;k<N;k++)idx.push(ci,base+k,base+(k+1)%N)}
  part(pts,idx,col,o)}
 const box=(cx,cy,cz,w,h,d,col,ch,o)=>loft([{a:cx-w/2,hw:d/2,y0:cy-h/2,y1:cy+h/2,ch:ch||0,c:cz},{a:cx+w/2,hw:d/2,y0:cy-h/2,y1:cy+h/2,ch:ch||0,c:cz}],col,o);
 // lathe: profile [[r,y],...] bottom to top, n sides, optional sx,sz squash; closes both ends when r>0 there
 function lathe(pr,n,col,o){o=o||{};const sx=o.sx||1,sz=o.sz||1,cx=o.cx||0,cz=o.cz||0,pts=[],idx=[];
  for(const [r,y] of pr)for(let k=0;k<n;k++){const a=k/n*PI*2;pts.push([cx+Math.cos(a)*r*sx,y,cz+Math.sin(a)*r*sz])}
  for(let i=0;i<pr.length-1;i++)for(let k=0;k<n;k++){const a=i*n+k,b=i*n+(k+1)%n,c=(i+1)*n+k,d=(i+1)*n+(k+1)%n;idx.push(a,c,b,b,c,d)}
  for(const [i] of[[0],[pr.length-1]]){const ci=pts.length;pts.push([cx,pr[i][1],cz]);for(let k=0;k<n;k++)idx.push(ci,i*n+k,i*n+(k+1)%n)}
  part(pts,idx,col,o)}
 const at=(ox,oy,oz,ry,fn)=>{stack.push(tr);tr=[tr[0]+ox,tr[1]+oy,tr[2]+oz,tr[3]+(ry||0)];fn();tr=stack.pop()};
 function finish(){const n=T.length,pos=new Float32Array(n*9),nor=new Float32Array(n*9),col=new Float32Array(n*9);const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  T.forEach((t,i)=>{const[a,b,c,k]=t,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
   [a,b,c].forEach((p,j)=>{const o=i*9+j*3;pos[o]=p[0];pos[o+1]=p[1];pos[o+2]=p[2];nor[o]=nx;nor[o+1]=ny;nor[o+2]=nz;col[o]=(k>>16&255)/255;col[o+1]=(k>>8&255)/255;col[o+2]=(k&255)/255;for(let q=0;q<3;q++){if(p[q]<mn[q])mn[q]=p[q];if(p[q]>mx[q])mx[q]=p[q]}})});
  return{pos,nor,col,tris:n,bbox:{min:mn,max:mx},size:{w:mx[0]-mn[0],h:mx[1]-mn[1],d:mx[2]-mn[2]}}}
 return{part,loft,box,lathe,at,finish}}
// ---------- palettes (seeded variants) ----------
const WOOD=[0x7a5636,0x6b4a2e,0x866040,0x5f4430],BLANKET=[0x8c3b34,0x3f5f86,0x5f7a4a,0x9a7a3a],LINEN=0xbdb49c,IRON=0x3b3d42,DARKI=0x2a2c30;
const pal=seed=>{const r=rng((seed|0)+7),w=WOOD[r()*4|0];return{wood:w,dark:tint(w,.72),light:tint(w,1.2),blanket:BLANKET[r()*4|0]}};
// ---------- models ----------
const M={};
// BED 1.0 x 2.0 x 0.95: four turned posts, headboard and footboard, side rails, slat deck, mattress, pillow, folded blanket
M.bed=(B,p)=>{const W=1.0,D=2.0,hx=W/2-.045,hz=D/2-.045,PH=.95,FH=.62;
 const post=(x,z,h)=>{B.lathe([[.045,0],[.045,h-.1],[.032,h-.09],[.05,h-.06],[.04,h-.015],[0,h]],6,p.wood,{cx:x,cz:z})};
 for(const x of[-hx,hx]){post(x,-hz,PH);post(x,hz,FH)}
 B.box(0,.62,-hz,W-.14,.07,.05,p.dark);B.box(0,.5,-hz,W-.14,.15,.035,p.wood);B.box(0,.38,-hz,W-.14,.1,.035,p.wood);B.box(0,.86,-hz,W-.14,.07,.05,p.light); // headboard: top rail, panels
 B.box(0,.5,hz,W-.14,.07,.05,p.dark);B.box(0,.36,hz,W-.14,.1,.035,p.wood);                                       // footboard
 for(const x of[-hx,hx]){B.box(x,.32,0,.06,.1,D-.12,p.dark);B.box(x,.12,0,.05,.05,D-.12,p.wood,0)}                        // side rails, low stretcher
 for(let i=0;i<5;i++)B.box(0,.285,-.8+i*.4,W-.14,.03,.12,p.dark);                                                   // slats
 B.box(0,.38,.02,W-.16,.16,D-.2,0xc9b98e,.04);                                                                      // straw tick mattress
 B.box(0,.465,.02,W-.19,.03,D-.24,LINEN,.015);                                                                      // sheet
 B.at(0,0,-hz+.3,0,()=>B.loft([{a:-.3,hw:.15,y0:.465,y1:.51,ch:.04},{a:-.22,hw:.19,y0:.465,y1:.57,ch:.07},{a:.22,hw:.19,y0:.465,y1:.57,ch:.07},{a:.3,hw:.15,y0:.465,y1:.51,ch:.04}],tint(LINEN,1.05)));                  // pillow
 B.box(0,.5,.5,W-.2,.07,.74,p.blanket,.02);                                                                         // blanket over the feet
 B.box(0,.54,.24,W-.2,.025,.14,tint(p.blanket,1.25),.01);B.box(0,.565,.56,W-.26,.03,.5,tint(p.blanket,.9),.012);       // turned-down edge, folded blanket on top
 for(const x of[-1,1])B.box(x*(W/2-.095),.44,.5,.025,.14,.74,p.blanket)};                                           // blanket sides hang over the rail
// ANVIL: horn, face with hardy and pritchel holes, waist, base, on an iron-banded stump. Long axis x, horn to +x.
M.anvil=(B,p,o)=>{const st=o.stump===false?0:.38,y=st;
 if(st){B.lathe([[.2,0],[.215,.04],[.2,st*.5],[.185,st-.03],[.19,st]],8,p.wood);B.lathe([[.218,.03],[.218,.06],[.2,.06]],8,IRON,{});B.lathe([[.19,st-.07],[.2,st-.07],[.2,st-.04],[.19,st-.04]],8,IRON,{})}
 B.at(0,y,0,0,()=>{
  B.loft([{a:-.2,hw:.115,y0:0,y1:.05,ch:.02},{a:.2,hw:.115,y0:0,y1:.05,ch:.02}],IRON);                              // base
  B.loft([{a:-.17,hw:.085,y0:.05,y1:.07,ch:.01},{a:-.12,hw:.055,y0:.07,y1:.15},{a:.12,hw:.055,y0:.07,y1:.15},{a:.17,hw:.085,y0:.05,y1:.07,ch:.01}],IRON); // flared waist
  B.loft([{a:-.29,hw:.075,y0:.15,y1:.27,ch:.012},{a:-.14,hw:.062,y0:.15,y1:.27,ch:.012},{a:.14,hw:.062,y0:.15,y1:.27,ch:.012},{a:.2,hw:.07,y0:.15,y1:.27,ch:.012}],IRON); // body under the face (heel step, narrow neck)
  // face plate with the hardy hole near the heel and a round pritchel hole by the horn
  const fy=.27,ft=.03,fc=tint(IRON,1.6),hh=.019,hx=-.2,x0=-.29,x1=.22,hw=.075;
  B.box((x0+hx-hh)/2,fy+ft/2,0,hx-hh-x0,ft,2*hw,fc);B.box((hx+hh+x1)/2,fy+ft/2,0,x1-hx-hh,ft,2*hw,fc);
  B.box(hx,fy+ft/2,(hw+hh)/2,2*hh,ft,hw-hh,fc);B.box(hx,fy+ft/2,-(hw+hh)/2,2*hh,ft,hw-hh,fc);
  B.box(hx,fy+.004,0,2*hh,.008,2*hh,0x0e0f11);                                                                             // dark hardy hole floor
  B.box(.1,fy+ft-.002,0,.022,.004,.022,0x0e0f11);                                                                          // pritchel hole mark
  // horn: tapered cone-ish loft out to +x, curving up
  B.loft([{a:.22,hw:.07,y0:.15,y1:.3,ch:.02},{a:.34,hw:.052,y0:.17,y1:.3,ch:.02},{a:.46,hw:.032,y0:.2,y1:.305,ch:.015},{a:.55,hw:.012,y0:.25,y1:.31,ch:.006}],IRON);
  })};
// BARREL: bulged staves, two iron hoops top and bottom, lid
M.barrel=(B,p)=>{const R=.3,H=.85,pr=[[.24,0],[.28,.08],[.31,.28],[.33,.43],[.31,.6],[.28,.78],[.25,.85]];
 B.lathe(pr,10,p.wood);B.lathe([[.236,.0],[.24,.0],[.24,.06],[.236,.06]],10,IRON,{});
 for(const y of[.1,.22,.64,.76]){const r=pr.reduce((a,q,i)=>a||(q[1]>=y&&i>0?pr[i-1][0]+(q[0]-pr[i-1][0])*(y-pr[i-1][1])/(q[1]-pr[i-1][1]):0),0)+.012;B.lathe([[r,y-.025],[r,y+.025]],10,IRON,{})}
 B.lathe([[.0,.851],[.235,.851]],10,p.light,{})};
// CRATE 0.55^3, CRATES a stack of three at 0.8 wide
const crate=(B,p,cx,cy,cz,s,ry)=>B.at(cx,cy,cz,ry,()=>{const h=s/2,q=s*.09;
 for(const x of[-1,1])for(const z of[-1,1])B.box(x*(h-q/2),h,z*(h-q/2),q,s,q,p.dark);
 for(const y of[.2,.5,.8])for(const f of[-1,1]){B.box(0,y*s,f*(h-q/3),s-q,s*.22,q*.6,p.wood);B.box(f*(h-q/3),y*s,0,q*.6,s*.22,s-q,p.wood)}
 B.box(0,s*.02,0,s-q,s*.04,s-q,p.dark);B.box(0,s-.02*s,0,s-q,s*.04,s-q,p.light)});
M.crate=(B,p)=>crate(B,p,0,0,0,.55,0);
M.crates=(B,p)=>{crate(B,p,-.2,0,-.18,.4,.1);crate(B,p,.2,0,-.18,.4,-.08);crate(B,p,0,0,.2,.4,.04);crate(B,p,.01,.4,-.14,.34,.35)};
// CHEST 0.7 x 0.5 x 0.5: box body, vaulted lid, iron straps, lock plate
M.chest=(B,p)=>{const W=.7,D=.5,bh=.3;B.box(0,bh/2+.02,0,W,bh,D,p.wood,.012);B.box(0,.01,0,W-.04,.02,D-.04,p.dark);
 const arc=[0,.35,.7,1].map(t=>({a:(t-.5)*W,hw:D/2,y0:bh+.02,y1:bh+.02+.14*Math.sin(Math.max(0,.15+t*Math.PI*.7)),ch:.01}));
 const lid=[];for(let i=0;i<=4;i++){const t=i/4,a=(t-.5)*W;lid.push({a:a,hw:D/2,y0:bh+.02,y1:bh+.02+.12*(1-Math.pow(2*t-1,2))+.01,ch:.01})}B.loft(lid,p.light);
 for(const x of[-.22,.22]){B.box(x,bh/2+.02,0,.05,bh+.005,D+.012,IRON);B.loft([{a:-D/2-.006,hw:.025,y0:bh+.02,y1:bh+.03},{a:D/2+.006,hw:.025,y0:bh+.02,y1:bh+.03}],IRON,{ax:'z',c:x})}
 B.box(0,bh+.02,D/2+.012,.07,.09,.02,tint(IRON,1.8))};
// SACK 0.36 x 0.34 x 0.5: slumped belly, tied neck with a frill
M.sack=(B,p)=>{const c=0xb8a47a;B.lathe([[.0,0],[.16,.01],[.2,.12],[.19,.26],[.12,.38],[.05,.42],[.065,.45]],8,c,{sx:1.05,sz:.95});
 B.lathe([[.05,.4],[.06,.43],[.1,.49],[.12,.5],[0,.5]],8,tint(c,.9));B.lathe([[.052,.405],[.07,.405],[.07,.425],[.052,.425]],8,0x7a5a36,{})};
// BUCKET: tapered wood staves, iron rims, inside, rope handle
M.bucket=(B,p)=>{const H=.38;B.lathe([[.17,0],[.21,H]],10,p.wood);
 B.lathe([[.19,.03],[.2,H-.01]],10,p.dark,{flip:1});B.lathe([[.185,.034],[.185,.04]],10,p.dark);
 for(const y of[.06,.3]){const r=.17+.04*y/H+.008;B.lathe([[r,y-.02],[r,y+.02]],10,IRON,{})}
 B.lathe([[.215,H-.02],[.215,H]],10,IRON,{});
 for(let i=0;i<7;i++){const a=i/6*PI,b=(i+1)/6*PI;B.loft([{a:Math.cos(a)*.19,hw:.01,y0:H+Math.sin(a)*.12-.008,y1:H+Math.sin(a)*.12+.008},{a:Math.cos(b)*.19,hw:.01,y0:H+Math.sin(b)*.12-.008,y1:H+Math.sin(b)*.12+.008}],0x8a7448)}};
// ---------- registry ----------
const SIZE={bed:{w:1.0,d:2.0,h:.95},anvil:{w:.86,d:.46,h:.7},barrel:{w:.66,d:.66,h:.85},crate:{w:.55,d:.55,h:.55},crates:{w:.85,d:.85,h:.74},chest:{w:.7,d:.54,h:.5},sack:{w:.4,d:.36,h:.5},bucket:{w:.44,d:.42,h:.52}};
const cache={},gcache={};let MAT=null;
function build(name,seed,o){if(!M[name])throw new Error('STAND: unknown '+name);o=o||{};const key=name+'|'+(((seed|0)>>>0)%4)+(o.stump===false?'|ns':'');if(cache[key])return cache[key];
 const B=Builder(),p=pal(((seed|0)>>>0)%4*977+3);M[name](B,p,o);return cache[key]=B.finish()}
function geo(THREE,name,seed,o){const key=name+'|'+(((seed|0)>>>0)%4)+(o&&o.stump===false?'|ns':'');if(gcache[key])return gcache[key];
 const d=build(name,seed,o),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(d.pos,3));g.setAttribute('normal',new THREE.BufferAttribute(d.nor,3));g.setAttribute('color',new THREE.BufferAttribute(d.col,3));
 g.computeBoundingBox();g.computeBoundingSphere();g.userData.stand=name;return gcache[key]=g}
function make(name,THREE,o){o=o||{};if(!MAT)MAT=new THREE.MeshLambertMaterial({vertexColors:true});
 const m=new THREE.Mesh(geo(THREE,name,o.seed,o),MAT);m.name='stand.'+name;m.userData.stand=name;return m}
function dispose(){for(const k in gcache){gcache[k].dispose();delete gcache[k]}if(MAT){MAT.dispose();MAT=null}}
return{names:Object.keys(M),build,geo,make,dispose,size:SIZE,has:n=>!!M[n]}})();
if(typeof module!=='undefined')module.exports=STAND;
