# footsink: trodden ground sinks where feet land and shows the wear stages.
# Ground waits until something steps on it; each finished footstep presses a small divot into the 4 terrain vertices round the foot
# (weighted by where the foot landed). Depth eases with total wear (cap about 4.5 cm). Dawn lets it relax by the same decay as tread.
# Pavers fill the rut: paved ground is flush at grass height.
# Texture: stages by tread (grass, patchier grass, mostly bare, fully dirt; then gravel or cobbles when paved), painted as ragged
# strips that follow the direction of the path to neighbouring worn cells (no round blobs). Speck layout is random per game, stable per cell.
# Group prefix FS. Touches only: hAt (wrapped), terT block (state + snapshot), terrain mesh (vertex Y and normals), dab/grassDab
# (routed to FSsync), walk (wrapped at runtime, so every redeclaration is covered), one tick and one dawn registration.
_FS_INIT = r"""
var FSB=null,FSDV=null,FSVW=null,FSS=null,FSst=null,FSL=null,FSmesh=null,FSVM=null,FSVK=null,FSQ=null,FSQf=null,FSQn=0,FStile=null,
 FSlastT=0,FSlastF=0,FSgpu=0,FSwrapped=0,FSseeded=0,FSsalt=0;
const FSD_MAX=.045,FSK=50,FSTX=22,FSTY=15;
// bilinear dip on the same vertex grid as hAt (171 x 116); zero until the state is set up
function FSdip(x,z){const D=FSDV;if(!D)return 0;const fx=clamp((x+170)/2,0,169.999),fz=clamp((z+230)/2,0,114.999),i=fx|0,j=fz|0,u=fx-i,v=fz-j,a=j*171+i;return(D[a]*(1-u)+D[a+1]*u)*(1-v)+(D[a+171]*(1-u)+D[a+172]*u)*v}
// texture stage of a cell: 0 grass, 1 patchier grass, 2 mostly bare, 3 fully dirt; paved: 4 gravel (tier 2), 5 cobbles (tier 3)
function FSstage(c){if(paved[c])return lvA[c]>=3?5:4;const t=tread[c];return t<6?0:t<14?1:t<40?2:3}
function FSbl(c){return solid[c]||FSst[c]?1:0}
// per-game salt: speck layout is plain random each game but stable for a cell, so repainting a tile does not shimmer
function FSh(c,k){let x=Math.imul(c+1,374761393)^Math.imul(k+7,668265263)^FSsalt;x=Math.imul(x^(x>>>13),1274126177);x^=x>>>16;return(x>>>0)/4294967296}
// ---- the sink: footsteps press the 4 vertices round the foot ----
function FSmarkV(v){if(!FSQf[v]){FSQf[v]=1;FSQ[FSQn++]=v}}
function FSmarkCell(c){const i=c%GW,j=c/GW|0,a=j*171+i;FSmarkV(a);FSmarkV(a+1);FSmarkV(a+171);FSmarkV(a+172)}
function FSstep(x,z,d){const fx=clamp((x+170)/2,0,169.999),fz=clamp((z+230)/2,0,114.999),i=fx|0,j=fz|0,u=fx-i,v=fz-j,a=j*171+i;
 FSVW[a]+=d*(1-u)*(1-v);FSVW[a+1]+=d*u*(1-v);FSVW[a+171]+=d*(1-u)*v;FSVW[a+172]+=d*u*v;FSmarkV(a);FSmarkV(a+1);FSmarkV(a+171);FSmarkV(a+172)}
// depth of a vertex: eased by wear, zero next to anything solid, steep or off the map, and scaled down by the paved share (pavers fill the rut)
function FSvdepth(v){const i=v%171,j=v/171|0;let free=0;for(let cj=j-1;cj<=j;cj++)for(let ci=i-1;ci<=i;ci++){if(ci<0||cj<0||ci>=GW||cj>=GH)return 0;const c=cj*GW+ci;if(FSbl(c))return 0;if(!paved[c])free++}
 return free?FSD_MAX*(1-Math.exp(-FSVW[v]/FSK))*free/4:0}
function FSH(i,j){i=i<0?0:i>170?170:i;j=j<0?0:j>115?115:j;const v=j*171+i;return hV[v]-FSDV[v]}
function FSnormal(v){const k=FSVK[v];if(k<0)return;const i=v%171,j=v/171|0,nx=(FSH(i-1,j)-FSH(i+1,j))/4,nz=(FSH(i,j-1)-FSH(i,j+1))/4,l=Math.hypot(nx,1,nz);FSmesh.geometry.attributes.normal.setXYZ(k,nx/l,1/l,nz/l)}
// apply queued vertices (at most 600 a tick): hAt changes at once, the GPU copy at most every 250 ms
function FSflushQ(cap){if(!FSmesh)return;const pos=FSmesh.geometry.attributes.position;let n=0;const tv=[];
 while(FSQn>0&&n<cap){const v=FSQ[--FSQn];FSQf[v]=0;n++;const d=FSvdepth(v);if(Math.abs(d-FSDV[v])>2e-4||(d===0&&FSDV[v]!==0)){FSDV[v]=d;pos.setY(FSVK[v],hV[v]-d);tv.push(v)}}
 for(const v of tv){FSnormal(v);if(v%171>0)FSnormal(v-1);if(v%171<170)FSnormal(v+1);if(v>=171)FSnormal(v-171);if(v<171*115)FSnormal(v+171)}
 if(tv.length)FSgpu=1}
// dawn: wear relaxes by the tread decay of the cells round each vertex
function FSdawn(){if(!FSVW)return;for(let v=0;v<FSVW.length;v++){if(FSVW[v]<=0)continue;const i=v%171,j=v/171|0;let s=0,m=0;
 for(let cj=j-1;cj<=j;cj++)for(let ci=i-1;ci<=i;ci++){if(ci<0||cj<0||ci>=GW||cj>=GH)continue;s+=DECAY[Math.min(3,lvA[cj*GW+ci])];m++}
 FSVW[v]*=1-(m?s/m:DECAY[0]);if(FSVW[v]<.05)FSVW[v]=0;FSmarkV(v)}}
// ---- the look: ragged strips toward worn neighbours, repainted per 8 x 8 cell tile ----
function FSmarkTiles(c){const i=c%GW,j=c/GW|0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=GW||jj>=GH)continue;FStile[(jj>>3)*FSTX+(ii>>3)]=1}}
function FSchange(c,st){FSS[c]=st;FSmarkTiles(c);FSmarkCell(c);const i=c%GW,j=c/GW|0;if(st===5&&i%6===2&&j%6===2&&lamps<150&&!solid[c]&&!FSL[c]){FSL[c]=1;lamps++;lamp(wx(i)+1.2,wz(j)+1.2)}}
function FSsync(c){if(!FSS)return;const st=FSstage(c);if(st!==FSS[c])FSchange(c,st)}
const FSLOOK=[null,null,['rgba(143,118,82,.8)',3.4],['rgba(124,99,66,.95)',4.2],['rgba(170,152,120,.93)',4.6],['rgba(198,188,168,.93)',5]];
function FSrect(x,y,s,col){pg.fillStyle=col;pg.fillRect(x-s/2,y-s/2,s,s*.8)}
function FScell(c){const st=FSS[c],i=c%GW,j=c/GW|0,cx=i*6+3,cy=j*6+3;let q=0;const r=()=>FSh(c,st*131+(q++));
 const seg=[];for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=GW||nj>=GH)continue;if(FSS[nj*GW+ni]>=1)seg.push([cx+di*3,cy+dj*3])}
 if(!seg.length){const a=r()*6.283;seg.push([cx+Math.cos(a)*2.2,cy+Math.sin(a)*2.2],[cx-Math.cos(a)*2.2,cy-Math.sin(a)*2.2])}
 const L=FSLOOK[st];
 if(!L){// patchier grass: thinning along the line, bare flecks and darker moss, no solid strip
  pg.strokeStyle='rgba(118,112,72,.16)';pg.lineCap='butt';pg.lineWidth=3;for(const[ex,ey]of seg){pg.beginPath();pg.moveTo(cx,cy);pg.lineTo(ex,ey);pg.stroke()}
  for(const[ex,ey]of seg){const dx=ex-cx,dy=ey-cy,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
   for(let k=0;k<9;k++){const t=r(),o=(r()-.5)*3.6;FSrect(cx+dx*t+nx*o,cy+dy*t+ny*o,.5+r(),'rgba(126,104,72,.5)')}
   for(let k=0;k<4;k++){const t=r(),o=(r()-.5)*3.6;FSrect(cx+dx*t+nx*o,cy+dy*t+ny*o,.8+r()*.8,'rgba(84,104,58,.45)')}}
  return}
 const[col,w0]=L;pg.strokeStyle=col;pg.lineCap='butt';
 for(const[ex,ey]of seg){pg.lineWidth=w0*(.9+.2*r());pg.beginPath();pg.moveTo(cx,cy);pg.lineTo(ex,ey);pg.stroke()}
 // hub: a jittered polygon fills the joint, so ends and bends are ragged rather than round
 pg.fillStyle=col;pg.beginPath();for(let k=0;k<9;k++){const a=k/9*6.283,rr=w0/2*(.8+.35*r());k?pg.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr):pg.moveTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr)}pg.fill();
 for(const[ex,ey]of seg){const dx=ex-cx,dy=ey-cy,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
  for(let k=0;k<7;k++){const t=r(),sd=r()<.5?-1:1;
   FSrect(cx+dx*t+nx*sd*w0/2*(.85+.4*r()),cy+dy*t+ny*sd*w0/2*(.85+.4*r()),.5+r()*.8,col);               // crumbs spilling past the edge
   FSrect(cx+dx*t+nx*sd*w0/2*(.6+.3*r()),cy+dy*t+ny*sd*w0/2*(.6+.3*r()),.4+r()*.7,'rgba(93,115,67,.45)')} // grass biting in
  for(let k=0;k<6;k++){const t=r(),o=(r()-.5)*w0*.6,x=cx+dx*t+nx*o,y=cy+dy*t+ny*o;
   if(st===2)FSrect(x,y,.6+r()*.6,'rgba(93,115,67,.6)');else if(st===3)FSrect(x,y,.4+r()*.5,r()<.7?'rgba(86,68,44,.55)':'rgba(170,158,136,.6)');
   else if(st===4)FSrect(x,y,.4+r()*.5,'rgba(140,126,100,.6)');else FSrect(x,y,.7+r()*.4,'rgba(110,102,92,.5)')}}}
function FSrepaint(t){const tx=t%FSTX,ty=t/FSTX|0,i0=tx*8,j0=ty*8,i1=Math.min(GW,i0+8),j1=Math.min(GH,j0+8),X0=i0*6,Y0=j0*6,W=(i1-i0)*6,H=(j1-j0)*6;
 pg.save();pg.setTransform(1,0,0,1,0,0);pg.drawImage(FSB,X0*2,Y0*2,W*2,H*2,X0*2,Y0*2,W*2,H*2);pg.restore();
 const list=[];for(let j=Math.max(0,j0-1);j<Math.min(GH,j1+1);j++)for(let i=Math.max(0,i0-1);i<Math.min(GW,i1+1);i++){const c=j*GW+i;if(FSS[c]>=1)list.push(c)}
 list.sort((a,b)=>FSS[a]-FSS[b]);
 pg.save();pg.beginPath();pg.rect(X0,Y0,W,H);pg.clip();for(const c of list)FScell(c);pg.restore();texDirty=1}
function FSsweep(){for(let c=0;c<NC;c++){const st=FSstage(c);if(st!==FSS[c])FSchange(c,st)}let n=0;for(let t=0;t<FStile.length&&n<30;t++)if(FStile[t]){FStile[t]=0;FSrepaint(t);n++}}
function FStick(){if(!FSS||!FSmesh)return;
 if(!FSwrapped){FSwrapped=1;const W0=walk;walk=function(x,z,amt){const c=CJ(z)*GW+CI(x),t0=tread[c];W0(x,z,amt);const d=tread[c]-t0;if(d>0)FSstep(x,z,d)}}
 if(!FSseeded){FSseeded=1;let s=0;for(let v=0;v<FSVW.length;v++)s+=FSVW[v];
  if(!s)for(let v=0;v<FSVW.length;v++){const i=v%171,j=v/171|0;let t=0;for(let cj=j-1;cj<=j;cj++)for(let ci=i-1;ci<=i;ci++)if(ci>=0&&cj>=0&&ci<GW&&cj<GH)t+=tread[cj*GW+ci];if(t>0){FSVW[v]=t/4;FSmarkV(v)}}}
 FSflushQ(600);const n=performance.now();
 if(n-FSlastT>=1000){FSlastT=n;FSsweep()}
 if(FSgpu&&n-FSlastF>=250){FSlastF=n;FSgpu=0;const g=FSmesh.geometry;g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true}}
window.__footsink={hAt:(x,z)=>hAt(x,z),walk:(x,z,a)=>walk(x,z,a),tick:FStick,dawn:FSdawn,
 flush:()=>{FSlastT=0;FSlastF=0;FStick();while(FSQn)FSflushQ(1e9);for(let t=0;t<FStile.length;t++)if(FStile[t]){FStile[t]=0;FSrepaint(t)}const g=FSmesh.geometry;g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;terT.needsUpdate=true},
 dip:(x,z)=>FSdip(x,z),stage:c=>FSstage(c),
 get tread(){return tread},get lvA(){return lvA},get paved(){return paved},get S(){return FSS},get VW(){return FSVW},get DV(){return FSDV},get steep(){return FSst},get solid(){return solid},get mesh(){return FSmesh}};
"""
_FS_INIT_SETUP = r"""
FSB=document.createElement('canvas');FSB.width=pc.width;FSB.height=pc.height;FSB.getContext('2d').drawImage(pc,0,0);
FSDV=new Float32Array(171*116);FSVW=new Float32Array(171*116);FSQ=new Int32Array(171*116);FSQf=new Uint8Array(171*116);
FSS=new Uint8Array(NC);FSst=new Uint8Array(NC);FSL=new Uint8Array(NC);FStile=new Uint8Array(FSTX*FSTY);FSsalt=(Math.random()*2147483647)|0;
for(let c=0;c<NC;c++){const i=c%GW,j=c/GW|0,h=hg[c];let s=0;
 if(i>0)s=Math.max(s,Math.abs(hg[c-1]-h));if(i<GW-1)s=Math.max(s,Math.abs(hg[c+1]-h));if(j>0)s=Math.max(s,Math.abs(hg[c-GW]-h));if(j<GH-1)s=Math.max(s,Math.abs(hg[c+GW]-h));
 FSst[c]=s>1?1:0}
"""
_FS_MESH = r"""
function FSvmap(g){const p=g.attributes.position;FSVM=new Int32Array(p.count);FSVK=new Int32Array(171*116).fill(-1);
 for(let k=0;k<p.count;k++){const v=Math.round((p.getZ(k)+230)/2)*171+Math.round((p.getX(k)+170)/2);FSVM[k]=v;FSVK[v]=k}
 for(let v=0;v<171*116;v++)FSnormal(v);g.attributes.normal.needsUpdate=true}
"""
rep("function hAt(x,z){", "function hAt(x,z){return FShAt0(x,z)-FSdip(x,z)}function FShAt0(x,z){")
rep("const terT=new THREE.CanvasTexture(pc);", _FS_INIT + "\n" + _FS_INIT_SETUP + "\n" + _FS_MESH + "\n" + "const terT=new THREE.CanvasTexture(pc);")
rep("scene.add(new THREE.Mesh(g,tm))}", "FSmesh=new THREE.Mesh(g,tm);scene.add(FSmesh);FSvmap(g)}")
rep("function dab(c,l){", "function dab(c,l){FSsync(c);return;")
rep("function grassDab(c){", "function grassDab(c){FSsync(c);return;")
rep("OORT.on('tick','ore-forge',orTick,{order:45});", "OORT.on('tick','footsink',FStick,{order:46});OORT.on('dawn','footsink',FSdawn);OORT.on('tick','ore-forge',orTick,{order:45});")
# Game decisions that compare terrain heights use the untrodden ground, so path wear never changes where ore veins are sited
# or which stair speed a gardener uses (on flat ground a few cm of wear would otherwise break the tie).
rep("for(const k of c)if(hAt(k.x,k.z)<hAt(b.x,b.z))b=k", "for(const k of c)if(FShAt0(k.x,k.z)<FShAt0(b.x,b.z))b=k")
rep("f=hAt(w[0],w[1])>hAt(a.x,a.z)?GARD.cfg.stairUp", "f=FShAt0(w[0],w[1])>FShAt0(a.x,a.z)?GARD.cfg.stairUp")
