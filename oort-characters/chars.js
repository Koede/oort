// ---------- anime character models: VRoid sample avatars A, B, C as the base, tailored in code ----------
// Each base is a skinned mesh with 55 bones, split into tintable groups (body regions, face, eyes, hair parts).
// Garb is lofted cloth skinned to the same skeleton; props are rigid pieces parented to bones.
const MDL=JSON.parse(document.getElementById('mdl').textContent),HEX=c=>'#'+c.toString(16).padStart(6,'0');
const TG=(()=>{const t=new THREE.DataTexture(new Uint8Array([120,120,120,255,190,190,190,255,255,255,255,255,255,255,255,255]),4,1,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const NONE=new THREE.MeshBasicMaterial({visible:false}),ID4=new THREE.Matrix4,OLM=new THREE.MeshBasicMaterial({color:0x241a30,side:THREE.BackSide,skinning:true,morphTargets:true});
OLM.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed+=normalize(normal)*.0028;')};
function mdl(k){const M=MDL[k];if(M.geo)return M;const meta=M.meta,s=atob(M.bin),u8=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u8[i]=s.charCodeAt(i);
 const buf=u8.buffer,o=meta.o,ta=(n,T)=>new T(buf,o[n][0],o[n][1]),B=THREE.BufferAttribute,g=M.geo=new THREE.BufferGeometry,p=ta('p',Int16Array),pos=new Float32Array(p.length);for(let i=0;i<p.length;i++)pos[i]=p[i]/16000;
 g.setAttribute('position',new B(pos,3));g.setAttribute('normal',new B(ta('n',Int8Array),3,true));g.setAttribute('uv',new B(ta('u',Uint16Array),2,true));g.setAttribute('skinIndex',new B(new Uint16Array(ta('j',Uint8Array)),4));g.setAttribute('skinWeight',new B(ta('w',Uint8Array),4,true));
 g.setIndex(new B(ta('i',Uint16Array),1));for(const q of meta.groups)g.addGroup(q.s,q.c,q.m);g.morphAttributes.position=[];g.morphTargetsRelative=true;M.mi={};
 for(const nm in meta.morph){const ix=ta('mi_'+nm,Uint16Array),d=ta('md_'+nm,Int16Array),a=new Float32Array(pos.length);for(let i=0;i<ix.length;i++)for(let c=0;c<3;c++)a[ix[i]*3+c]=d[i*3+c]/32000;M.mi[nm]=g.morphAttributes.position.length;g.morphAttributes.position.push(new B(a,3))}
 M.tx={};for(const n in M.tex){const im=new Image,t=M.tx[n]=new THREE.Texture(im);t.flipY=false;t.anisotropy=4;im.onload=()=>{t.needsUpdate=true};im.src=M.tex[n]}
 M.bw={};M.bix={};M.inv=[];meta.bones.forEach((b,i)=>{const q=b.p>=0?M.bw[meta.bones[b.p].n]:[0,0,0],w=M.bw[b.n]=[q[0]+b.t[0],q[1]+b.t[1],q[2]+b.t[2]];M.bix[b.n]=i;M.inv.push(new THREE.Matrix4().makeTranslation(-w[0],-w[1],-w[2]))});
 const W=M.bw,male=k==='C';M.L={hip:W.C_Hips[1],ch:W.C_Chest[1],uc:W.C_UpperChest[1],nk:W.C_Neck[1],hd:W.C_Head[1],shx:W.L_UpperArm[0],shy:W.L_UpperArm[1],elx:W.L_LowerArm[0],wrx:W.L_Hand[0],kn:W.L_LowerLeg[1],an:W.L_Foot[1],male,
  R:male?{hip:[.158,.105],wa:[.15,.108],ch:[.168,.118],sh:[.195,.095],nk:[.066,.066],arm:.07}:{hip:[.142,.105],wa:[.108,.09],ch:[.128,.11],sh:[.14,.085],nk:[.054,.056],arm:.05}};return M}
// o: skin [r,g,b] multiplier, hair, iris / irisL / irisR, line, cols {region:colour}, hide [group names], hairFrom 'A'|'B'|'C', elf, s (scale), outline
function mkChar(k,o){const M=mdl(k),meta=M.meta,tint=o.skin||[1,1,1],skc=new THREE.Color(meta.skin[0]/255*tint[0],meta.skin[1]/255*tint[1],meta.skin[2]/255*tint[2]),fc=new THREE.Color(tint[0],tint[1],tint[2]);
 const tm=p=>new THREE.MeshToonMaterial(Object.assign({gradientMap:TG,skinning:true,morphTargets:true},p)),hide=o.hide||[],hc=o.hair==null?0x3a2a22:o.hair;
 const matOf=(MM,only)=>MM.meta.mats.map(m=>{const n=m.n,H=/^Hair/.test(n);if(hide.includes(MM.meta.name+':'+n)||(only?!H:(o.hairFrom&&H)))return NONE;if(!m.t){const c=o.cols&&o.cols[n];return tm({color:c!=null?c:skc})}
  const tr=/Eyeline|Brow|Eyelash|Highlight/.test(n),col=n==='Face'?fc:H||n==='Brow'?hc:n==='IrisL'?(o.irisL||o.iris||0x6a4a2a):n==='IrisR'?(o.irisR||o.iris||0x6a4a2a):n==='Mouth'?fc:0xffffff;
  return tm({map:MM.tx[m.t],color:col,transparent:tr,depthWrite:!tr,alphaTest:tr?0:.5,side:H?THREE.DoubleSide:THREE.FrontSide})});
 const root=new THREE.Group,bones=meta.bones.map(b=>{const q=new THREE.Bone;q.name=b.n;q.position.fromArray(b.t);return q}),b={};meta.bones.forEach((q,i)=>{b[q.n]=bones[i];if(q.p>=0)bones[q.p].add(bones[i]);else root.add(bones[i])});
 const skel=new THREE.Skeleton(bones,M.inv.map(m=>m.clone())),mesh=new THREE.SkinnedMesh(M.geo,matOf(M));root.add(mesh);mesh.bind(skel,ID4);mesh.frustumCulled=false;
 const C={root,mesh,b,M,L:M.L,skel,skc,o,k,blink:2+rnd()*4,meshes:[mesh]};
 if(o.hairFrom){const H=mdl(o.hairFrom),hs=new THREE.Skeleton(bones,H.inv.map(m=>m.clone())),hm=new THREE.SkinnedMesh(H.geo,matOf(H,1));root.add(hm);hm.bind(hs,ID4);hm.frustumCulled=false;C.hm=hm}
 {const hy=M.L.hd,c=part(GS,hc,b.C_Head,0,.105,-.045,.093,.089,.086);c.material=tm({color:hc,skinning:false,morphTargets:false})}
 if(o.elf)mesh.morphTargetInfluences[M.mi.Elf]=1;
 if(o.outline){const ol=new THREE.SkinnedMesh(M.geo,meta.mats.map((m,i)=>mesh.material[i]===NONE||/Eye|Iris|Brow|Highlight|Mouth/.test(m.n)?NONE:OLM));root.add(ol);ol.bind(skel,ID4);ol.frustumCulled=false;ol.morphTargetInfluences=mesh.morphTargetInfluences}
 for(const s of['L','R'])for(const f of['Index','Middle','Ring','Little'])for(let i=1;i<4;i++){const q=b[s+'_'+f+i];if(q)q.rotation.z=(s==='L'?-1:1)*(.22+i*.1)}
 root.scale.setScalar(o.s||1);return C}
// ----- cloth: a tube lofted through rings [cx,cy,cz,ru,rv], skinned by a weight function, with a painted texture
const GT={};function gtex(key,draw,w=512,h=512){if(GT[key])return GT[key];const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=GT[key]=new THREE.CanvasTexture(c);t.anisotropy=4;t.wrapS=THREE.RepeatWrapping;return t}
// painters share one vocabulary: u runs around the garment (0 and 1 meet at the seam), v runs top to bottom
const PT={fill:(g,c)=>{g.fillStyle=HEX(c);g.fillRect(0,0,g.canvas.width,g.canvas.height);for(let i=0;i<2600;i++){g.fillStyle=i&1?'rgba(255,255,255,.035)':'rgba(0,0,20,.045)';g.fillRect(Math.random()*g.canvas.width,Math.random()*g.canvas.height,1+Math.random()*2,3+Math.random()*9)}},
 band:(g,v0,v1,c)=>{g.fillStyle=HEX(c);g.fillRect(0,v0*g.canvas.height,g.canvas.width,(v1-v0)*g.canvas.height)},
 strip:(g,u0,u1,c,v0=0,v1=1)=>{g.fillStyle=HEX(c);g.fillRect(u0*g.canvas.width,v0*g.canvas.height,(u1-u0)*g.canvas.width,(v1-v0)*g.canvas.height)},
 // a row of water glyphs: paired curls with a drop between, the river motif of Oort
 glyph:(g,v,h,c,n,lw=3)=>{const W=g.canvas.width,H=g.canvas.height,y=v*H,s=h*H;g.strokeStyle=HEX(c);g.lineWidth=lw;g.lineCap='round';for(let i=0;i<n;i++){const x=(i+.5)/n*W,d=W/n*.36;
   for(const k of[-1,1]){g.beginPath();g.moveTo(x+k*d,y+s*.5);g.bezierCurveTo(x+k*d,y-s*.35,x+k*d*.15,y-s*.3,x+k*d*.3,y+s*.12);g.bezierCurveTo(x+k*d*.4,y+s*.4,x+k*d*.75,y+s*.3,x+k*d*.62,y+s*.02);g.stroke()}
   g.beginPath();g.moveTo(x,y-s*.5);g.quadraticCurveTo(x+d*.28,y+s*.1,x,y+s*.2);g.quadraticCurveTo(x-d*.28,y+s*.1,x,y-s*.5);g.stroke()}},
 // long flowing river lines running down the cloth
 flow:(g,u,v0,v1,c,amp=.03,lw=3)=>{const W=g.canvas.width,H=g.canvas.height;g.strokeStyle=HEX(c);g.lineWidth=lw;g.beginPath();for(let i=0;i<=40;i++){const t=i/40,y=(v0+(v1-v0)*t)*H,x=(u+Math.sin(t*9)*amp*(.4+t))*W;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()},
 wedge:(g,u,v0,v1,w0,w1,c)=>{const W=g.canvas.width,H=g.canvas.height;g.fillStyle=HEX(c);for(const x of[u,u-1,u+1]){g.beginPath();g.moveTo((x-w0)*W,v0*H);g.lineTo((x+w0)*W,v0*H);g.lineTo((x+w1)*W,v1*H);g.lineTo((x-w1)*W,v1*H);g.fill()}},
 wline:(g,u,v0,v1,w0,w1,c,lw=4)=>{const W=g.canvas.width,H=g.canvas.height;g.strokeStyle=HEX(c);g.lineWidth=lw;for(const x of[u,u-1,u+1])for(const k of[-1,1]){g.beginPath();g.moveTo((x+k*w0)*W,v0*H);g.lineTo((x+k*w1)*W,v1*H);g.stroke()}}};
const _cr=(a,b,c,d,t)=>{const t2=t*t,t3=t2*t;return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t2+(3*b-a-3*c+d)*t3)};
function loft(C,o){const R=o.rings,U=o.U||[1,0,0],V=o.V||[0,0,1],seg=o.seg||44,sub=o.sub||5,a0=o.a0||0,a1=o.a1==null?2*PI:o.a1,rows=[];
 for(let i=0;i<R.length-1;i++)for(let s=0;s<(i===R.length-2?sub+1:sub);s++){const t=s/sub,A=R[Math.max(0,i-1)],B=R[i],D=R[i+1],E=R[Math.min(R.length-1,i+2)];rows.push(B.map((_,c)=>_cr(A[c],B[c],D[c],E[c],t)))}
 const P=[],UV=[],SI=[],SW=[],I=[],nr=rows.length,bix=C.M.bix;
 for(let r=0;r<nr;r++){const q=rows[r],v=r/(nr-1);for(let s=0;s<=seg;s++){const u=s/seg,a=a0+(a1-a0)*u,f=1+(o.fold||0)*Math.sin(a*(o.nf||9))*v*v,su=Math.sin(a)*q[3]*f,cv=Math.cos(a)*q[4]*f,x=q[0]+U[0]*su+V[0]*cv,y=q[1]+U[1]*su+V[1]*cv,z=q[2]+U[2]*su+V[2]*cv;
   P.push(x,y,z);UV.push(o.uf?o.uf(u):u,1-v);const w=o.w(x,y,z).sort((m,n)=>n[1]-m[1]);let t=0;for(let c=0;c<4;c++)t+=w[c]?w[c][1]:0;for(let c=0;c<4;c++){SI.push(w[c]?bix[w[c][0]]:0);SW.push(w[c]?w[c][1]/t:0)}}}
 for(let r=0;r<nr-1;r++)for(let s=0;s<seg;s++){const a=r*(seg+1)+s,b=a+seg+1;I.push(a,b,a+1,a+1,b,b+1)}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4));g.setIndex(I);g.computeVertexNormals();
 const m=new THREE.SkinnedMesh(g,new THREE.MeshToonMaterial({map:o.tex||null,color:o.col==null?0xffffff:o.col,gradientMap:TG,skinning:true,side:THREE.DoubleSide}));C.root.add(m);m.bind(C.skel,ID4);m.frustumCulled=false;C.meshes.push(m);return m}
// weights for cloth on the trunk and skirt (legs = how much a skirt follows the thighs) and for sleeves
function wBody(C,legs=.55){const W=C.M.bw,ch=['C_Hips','C_Spine','C_Chest','C_UpperChest','C_Neck'],ys=ch.map(n=>W[n][1]);return(x,y)=>{if(y>=ys[0]){let i=0;while(i<3&&y>ys[i+1])i++;const t=clamp((y-ys[i])/(ys[i+1]-ys[i]),0,1);return[[ch[i],1-t],[ch[i+1],t]]}
  const t=clamp((ys[0]-y)/.3,0,1)*legs,l=(1+clamp(x/.08,-1,1))/2;return[['C_Hips',1-t],['L_UpperLeg',t*l],['R_UpperLeg',t*(1-l)]]}}
function wArm(C,s){const L=C.L,p=s>0?'L_':'R_';return x=>{const ax=Math.abs(x),t=clamp((ax-L.shx+.03)/.07,0,1),e=clamp((ax-L.elx+.05)/.1,0,1);return[['C_UpperChest',1-t],[p+'UpperArm',t*(1-e)],[p+'LowerArm',t*e]]}}
function wLeg(s){const p=s>0?'L_':'R_';return()=>[[p+'LowerLeg',1]]}
// garment builders, all measured from the model's own joints so they fit any base
function gown(C,o){const L=C.L,R=L.R,p=o.pad||.012,hem=o.hem,fl=o.flare,bk=o.back||0,top=o.top==null?1:o.top,r=[];
 if(top){r.push([0,L.nk+.012,-.01,R.nk[0]+p,R.nk[1]+p],[0,L.shy+.038,0,R.sh[0]*.8+p,R.sh[1]*.9+p],[0,L.shy-.03,.008,R.sh[0]+p-.004,R.sh[1]+.012+p],[0,L.uc-.03,.022,R.ch[0]+p-.004,R.ch[1]+p+.008],[0,L.ch,.026,(R.ch[0]+R.wa[0])/2+p,(R.ch[1]+R.wa[1])/2+p])}
 r.push([0,L.hip+.1,.022,R.wa[0]+p+(o.loose||0),R.wa[1]+p+(o.loose||0)],[0,L.hip,.008,R.hip[0]+p+.012+(o.loose||0),R.hip[1]+p+.014+(o.loose||0)]);const n=3;for(let i=1;i<=n;i++){const t=i/n,e=Math.pow(t,1.25);r.push([0,L.hip+(hem-L.hip)*t,-bk*e*e,R.hip[0]+.02+fl*e,R.hip[1]+.02+fl*e*.9+bk*e*e*.5])}
 return loft(C,{rings:r,w:wBody(C,o.legs==null?.55:o.legs),tex:o.tex,col:o.col,fold:o.fold==null?.05:o.fold,nf:o.nf||11,a0:o.a0,a1:o.a1,seg:o.seg||48,sub:6})}
function sleeves(C,o){const L=C.L,ra=L.R.arm,len=o.len==null?1:o.len,ex=L.shx+(L.wrx-L.shx)*len-.02,w=o.wide||0,dr=o.drop||0;for(const s of[1,-1]){const r=[[s*(L.shx+.005),L.shy,0,ra+.022,ra+.02],[s*(L.shx+.09),L.shy,0,ra+.02,ra+.018]];
  if(len>.5)r.push([s*L.elx,L.shy-.005,0,ra+.016+w*.3,ra+.014+w*.2]);r.push([s*(L.elx+(ex-L.elx)*.55),L.shy-.01-dr*.4,0,ra+.014+w*.7,ra+.012+w*.5],[s*ex,L.shy-.014-dr,0,ra+.012+w+dr,ra+.01+w*.72]);
  if(len<=.5)r.length=0,r.push([s*(L.shx+.005),L.shy,0,ra+.024,ra+.022],[s*(L.shx+.07),L.shy,0,ra+.024,ra+.022],[s*ex,L.shy,0,ra+.02+w,ra+.018+w]);
  loft(C,{rings:r,U:[0,0,1],V:[0,-1,0],w:wArm(C,s),tex:o.tex,col:o.col,seg:28,sub:4})}}
function ringBand(C,y,pad,h,o){const L=C.L,R=L.R,t=clamp((y-L.hip)/.1,0,1),rx=R.hip[0]+(R.wa[0]-R.hip[0])*t+pad,rz=R.hip[1]+(R.wa[1]-R.hip[1])*t+pad;return loft(C,Object.assign({rings:[[0,y+h/2,.018,rx,rz],[0,y-h/2,.016,rx+.002,rz+.002]],w:wBody(C,0),seg:36,sub:1},o))}
function cuffs(C,y,h,r,o){for(const s of[1,-1]){const x=s*C.M.bw.L_LowerLeg[0]*.92;loft(C,Object.assign({rings:[[x,y+h,-.012,r+.012,r+.014],[x,y,-.012,r,r+.002]],w:wLeg(s),seg:20,sub:1},o))}}
// rigid props: a sculpt() built in a bone's own space (origin at the joint)
function prop(C,bone,fn){const S=sculpt();fn((...q)=>S.add(...q));return S.mesh(C.b[bone])}
const GT2=new THREE.TorusGeometry(1,.11,10,44),ring=(Bd,col,x,y,z,r,rx=0,ry=0,th=1)=>Bd(GT2,col,x,y,z,r,r,r*th,ry,rx);
function wheel(Bd,x,y,z,r,col=BRASS,ry=0){ring(Bd,col,x,y,z,r,0,ry);ring(Bd,col,x,y,z,r*.42,0,ry);for(let i=0;i<8;i++)Bd(GB,col,x,y,z,r*1.9,r*.11,r*.11,ry,0,i*PI/8);Bd(GS,CYAN,x,y,z+.004,r*.2,r*.2,r*.12)}
function staff(C,o){const S=sculpt(),Bd=(...q)=>S.add(...q),h=o.h||2.05;Bd(GU,BRASS,0,h/2,0,.03,h,.03);for(const y of[.25,.9,1.25,h-.2])Bd(GU,0xe6c477,0,y,0,.045,.03,.045);Bd(GK,BRASS,0,-.03,0,.04,.1,.04,0,PI);o.head(Bd,h);const m=S.mesh(C.root);C.staff=m;return m}
// ----- the two leads, modelled on the concept sheets -----
function hiElf(){const C=mkChar('B',{skin:[.62,.78,1.5],hair:0x2a3796,iris:0xe4f6ff,line:0x1a1440,hide:['B:Hair6'],elf:1,s:1.13,outline:1,cols:{torso:0xf1ead8,uarm:0xf1ead8,larm:0xf1ead8,uleg:0x1b2250,lleg:0x3d2c20,foot:0x33241a}}),L=C.L,IN=0x1f2a6e,CR=0xf1ead8,GD=0xc79a4b;
 gown(C,{top:0,hem:.47,flare:.1,pad:.004,tex:gtex('elfU',g=>{PT.fill(g,CR);PT.band(g,.9,.93,0xd8cdb4)}),fold:.07,nf:13});
 gown(C,{hem:.53,flare:.135,fold:.045,nf:9,tex:gtex('elfV',g=>{PT.fill(g,IN);PT.wedge(g,0,0,.2,.075,0,CR);PT.wline(g,0,0,.2,.075,0,GD,5);PT.wedge(g,0,.4,1,0,.085,CR);PT.wline(g,0,.4,1,0,.085,GD,5);PT.band(g,.965,1,GD);PT.glyph(g,.88,.09,0x4fb8d8,9,2.5);for(const u of[.2,.8,.35,.65,.5])PT.flow(g,u,.5,.8,0x2a7fc0,.01,1.6);PT.band(g,.0,.012,GD)})});
 sleeves(C,{wide:.042,tex:gtex('elfS',g=>{PT.fill(g,CR);PT.band(g,.7,1,IN);PT.band(g,.7,.715,GD);PT.band(g,.975,1,GD);PT.glyph(g,.85,.12,0x4fb8d8,7,2.5)})});
 ringBand(C,L.hip+.1,.028,.055,{col:0x5a3d24});cuffs(C,L.kn-.09,.05,.062,{col:0x5a3d24});
 prop(C,'C_Spine',Bd=>{const y=L.hip+.1-C.M.bw.C_Spine[1];wheel(Bd,0,y,.138,.048,GD);for(const s of[-1,1])Bd(GB,GD,s*.085,y,.118,.03,.045,.02,s*.5)});
 prop(C,'C_Hips',Bd=>{Bd(GU,0x7a5236,-.185,-.06,.02,.075,.3,.075,0,.5,.12);for(const y of[-.16,.04])Bd(GU,GD,-.185,y*1.02-.0,.02+(-y-.06)*.5,.082,.03,.082,0,.5,.12);Bd(GU,CR,-.185,.085,.1,.06,.03,.06,0,.5,.12)});
 prop(C,'C_Head',Bd=>{const y=.168,z=.088;Bd(GU,0x4a3424,0,y-.012,-.012,.196,.026,.215);for(const s of[-1,1]){Bd(GC,GD,s*.045,y,z,.036,.03,.036,0,1.2);Bd(GC,0x9fe0ee,s*.045,y+.012,z+.014,.027,.02,.027,0,1.2)}Bd(GB,GD,0,y,z+.004,.03,.014,.02)});
 prop(C,'C_UpperChest',Bd=>{const h=.72;Bd(GU,0x6b4a2e,-.1,.08,-.12,.024,h,.024,0,-.12,.1);ring(Bd,GD,-.085,.47,-.14,.05,0,PI/2);Bd(GU,GD,-.035,.38,-.14,.008,.08,.008);Bd(GB,GD,-.035,.27,-.14,.075,.13,.075);Bd(GK,GD,-.035,.36,-.14,.1,.05,.1);Bd(GB,GD,-.035,.2,-.14,.085,.015,.085)});
 C.glow=part(GB,CYAN,C.b.C_UpperChest,-.035,.27,-.14,.06,.105,.06,1);return C}
function hiQueen(){const IV=0xf4efe4,IN=0x1b2250,GD=0xc79a4b,C=mkChar('A',{skin:[1,.985,1.02],hair:0xeef1f8,hairFrom:'B',iris:0x6aa8e8,hide:['B:Hair6'],s:1.15,outline:1,cols:{torso:IV,uarm:IV,larm:IV,uleg:IV,lleg:IV,foot:0xc79a4b}}),L=C.L,W=C.M.bw;
 gown(C,{hem:.03,flare:.2,fold:.05,nf:11,tex:gtex('qU',g=>{PT.fill(g,IV);PT.wedge(g,0,.2,1,.03,.055,IN);PT.wline(g,0,.2,1,.03,.055,GD,3);for(const u of[0,1])PT.flow(g,u,.3,.9,0x4fb8d8,.006,2);PT.glyph(g,.93,.05,0x4fb8d8,18,2);PT.band(g,.975,1,GD)})});
 gown(C,{hem:.02,flare:.3,back:.5,pad:.02,loose:.025,fold:.06,nf:9,a0:.42,a1:2*PI-.42,legs:.3,tex:gtex('qO',g=>{PT.fill(g,IN);PT.strip(g,0,.03,GD);PT.strip(g,.97,1,GD);PT.strip(g,.045,.052,GD);PT.strip(g,.948,.955,GD);PT.band(g,.965,1,GD);PT.band(g,.972,.985,IN);for(const u of[.14,.24,.36,.5,.64,.76,.86])PT.flow(g,u,.5,.9,0x3f9fc8,.012,1.6);PT.glyph(g,.9,.07,0x5fc8e8,12,2);PT.band(g,0,.02,GD)})});
 sleeves(C,{wide:.06,tex:gtex('qS',g=>{PT.fill(g,IV);PT.band(g,.62,.96,IN);PT.band(g,.62,.635,GD);PT.band(g,.96,1,GD);PT.glyph(g,.8,.12,0x4fb8d8,7,2)})});
 ringBand(C,L.hip+.1,.05,.07,{tex:gtex('qB',g=>{PT.fill(g,0x8a6a2c);PT.band(g,0,.2,GD);PT.band(g,.8,1,GD);PT.glyph(g,.5,.5,0xe6c477,10,3)})});
 prop(C,'C_Spine',Bd=>{const y=L.hip+.1-W.C_Spine[1];wheel(Bd,0,y,.165,.062,GD);Bd(GB,GD,0,y-.26,.165,.05,.42,.012);Bd(GB,IN,0,y-.26,.168,.03,.4,.012);for(let i=0;i<5;i++)Bd(GS,0x33c8e8,0,y-.1-i*.08,.176,.011,.011,.006);Bd(GK,GD,0,y-.5,.165,.05,.07,.02,0,PI)});
 prop(C,'C_UpperChest',Bd=>{const y=L.nk-W.C_UpperChest[1]-.012;Bd(GTo,GD,0,y,-.005,.125,.125,.085,0,PI/2-.16);Bd(GTo,0xe6c477,0,y+.006,-.005,.085,.085,.07,0,PI/2-.16);for(let i=0;i<16;i++){const a=i/16*2*PI;Bd(GB,GD,Math.sin(a)*.105,y+.004-Math.cos(a)*.017,Math.cos(a)*.105-.005,.012,.012,.06,a,.16);Bd(GS,i%2?0x33c8e8:0xe6c477,Math.sin(a)*.142,y-.004-Math.cos(a)*.023,Math.cos(a)*.142-.005,.012,.016,.012)}Bd(GS,0x33c8e8,0,y-.045,.135,.022,.03,.014)});
 prop(C,'C_Head',Bd=>{const cy=.19,cz=-.075,r=.2;ring(Bd,GD,0,cy,cz,r,0,0,.5);ring(Bd,0xe6c477,0,cy,cz,r*.82,0,0,.4);for(let i=0;i<16;i++){const a=i/16*2*PI,l=i%2?.07:.14;if(Math.cos(a)<-.75)continue;Bd(GK,GD,Math.sin(a)*(r+l/2),cy+Math.cos(a)*(r+l/2),cz,.022,l,.012,0,0,-a)}
  for(let i=0;i<13;i++){const a=(i-6)/6*1.25;Bd(GS,i%2?0xdfe3ee:0xf4f6fb,Math.sin(a)*.098,.168+Math.cos(a)*.012,.01+Math.cos(a)*.062,.021,.019,.021,a,0,i%2?.5:-.5)}Bd(GS,0x33c8e8,0,.15,.096,.011,.015,.008)});
 staff(C,{h:2.15,head:(Bd,h)=>{const y=h+.13;ring(Bd,GD,0,y,0,.13,0,0,.6);for(const k of[-1,1])Bd(GTo,GD,0,y,0,.13,.075,.05,0,0,0);Bd(GTo,GD,0,y,0,.15,.07,.05);Bd(GK,GD,0,y+.2,0,.03,.14,.03);for(const s of[-1,1])Bd(GK,GD,s*.19,y,0,.03,.1,.03,0,0,-s*PI/2);for(let i=0;i<3;i++)Bd(GS,0x33c8e8,.1+i*.07,y+.05+i*.035,0,.05-i*.012,.02-i*.004,.02,0,0,.5);for(const s of[-1,1])Bd(GU,GD,s*.07,y-.22,0,.008,.14,.008)}});
 C.glow=part(GS,0x8fd8ff,C.staff,0,2.28,0,.058,.058,.058,1);C.hold=1;return C}
// ----- townsfolk: a first pass per class; colours come from the kingdom's palette -----
if(window.OortNPC)try{OortNPC.init(MDL,JSON.parse(document.getElementById('npcatlas').textContent))}catch(e){console.warn('npc builder',e)}
function hiPerson(a){if(!window.OortNPC||!OortNPC.ready)return hiPerson0(a);const j=a.job;
 if(!a.npcGenome)a.npcGenome=OortNPC.genome(a.npcSeed,{cls:j==='baker'||j==='farmer'?'baker':a.cls,age:a.kid?'child':a.old?'elder':'adult',role:j==='farmer'||j==='baker'?j:j==='mason'||j==='quarrier'?'mason':j==='sawyer'?'sawyer':j==='cutter'?'carpenter':j==='porter'?'hodman':undefined});
 try{const C=OortNPC.forAgent(a,{lod:0});C.root.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.isMeshToonMaterial&&!m.dim){m.dim=1;m.color.setScalar(.6);const gm=m.gradientMap;if(gm&&!gm.dim){gm.dim=1;gm.image.data.set([74,74,82,255,118,118,124,255,158,158,158,255,158,158,158,255]);gm.needsUpdate=true}}});return C}catch(e){console.warn('npc builder',e);return hiPerson0(a)}}
function hiPerson0(a){const cls=a.cls,fem=rnd()<.5,k=fem?pick(['A','B']):'C',IV=0xf1ead8,IN=0x1b2250,GD=0xc79a4b,tone=pick([[1,1,1],[.93,.88,.84],[.82,.72,.64],[.66,.54,.46],[1.02,.98,.96]]),hair=a.old?0xd4d6dc:pick([0x2a1c14,0x14121a,0x7a4a26,0xb8b4ae,0x5a3a22,0xd8c890,0x8a3a22]),iris=pick([0x6a4a2a,0x3a6a9a,0x4a7a4a,0x8a6a2a,0x5a5a7a]);
 const o={skin:k==='B'?tone.map((v,i)=>v*[1.2,1.38,1.5][i]):tone,hair,iris,hide:['B:Hair6'],s:fem?1.06:1,cols:{}},mk=cols=>{Object.assign(o.cols,cols);const C=mkChar(k,o);if(a.kid)C.b.C_Head.scale.setScalar(1.22);return C};
 if(fem&&rnd()<.4)o.hairFrom=k==='A'?'B':'A';let C;
 if(cls==='worker'){const t=pick([0xcfc4aa,0x9c4f2e,0x4a5488,0xb39a78]),tr=pick([0x5a4a3a,0x3f4560,0x6b5a48]);C=mk({torso:t,uarm:t,uleg:tr,lleg:tr,foot:0x3a2c1c});const L=C.L;
  gown(C,{hem:L.hip-.2,flare:.04,fold:.03,pad:.014,tex:gtex('wk'+t,g=>{PT.fill(g,t);PT.band(g,.93,1,0x3a2c1c)})});sleeves(C,{len:.42,wide:.012,col:t});
  loft(C,{rings:[[0,L.uc,.03,L.R.ch[0]*.8,L.R.ch[1]+.03],[0,L.hip+.1,.03,L.R.wa[0]+.03,L.R.wa[1]+.034],[0,L.hip-.3,.01,L.R.hip[0]+.05,L.R.hip[1]+.06]],a0:-1,a1:1,w:wBody(C,.5),col:0x7a5236,seg:16});ringBand(C,L.hip+.09,.034,.05,{col:0x3a2c1c});cuffs(C,L.kn-.1,.05,L.male?.075:.062,{col:0x3a2c1c});
  prop(C,'C_Head',Bd=>{const c=pick([0x8a6a47,0xc79a4b,0x6b6f7a]);Bd(GS,c,0,.2,-.01,.118,.085,.125);Bd(GC,c,0,.165,.03,.135,.012,.15)})}
 else if(cls==='scholar'){const blue=pick([0x1f2f6b,0x27386f,0x1b2250]);C=mk({torso:IV,uarm:IV,larm:IV,uleg:blue,lleg:blue,foot:0x3a2c1c});const L=C.L;
  gown(C,{hem:.08,flare:.13,tex:gtex('scU',g=>{PT.fill(g,IV);PT.band(g,.94,1,0x33c8e8);PT.band(g,.95,.99,IV);PT.glyph(g,.88,.08,0x2a7fc0,12,2)})});
  gown(C,{hem:.3,flare:.15,pad:.028,loose:.02,a0:.5,a1:2*PI-.5,tex:gtex('scO'+blue,g=>{PT.fill(g,blue);PT.strip(g,0,.035,GD);PT.strip(g,.965,1,GD);PT.band(g,.955,1,GD);PT.glyph(g,.84,.12,0x33c8e8,6,3)})});
  sleeves(C,{wide:.05,tex:gtex('scS'+blue,g=>{PT.fill(g,IV);PT.band(g,.78,1,blue);PT.band(g,.78,.8,GD)})});ringBand(C,L.hip+.1,.05,.045,{col:GD});
  prop(C,'C_Head',Bd=>{const y=C.M.bw.L_FaceEye[1]-L.hd,z=C.M.bw.L_FaceEye[2]+.085;for(const s of[-1,1])ring(Bd,GD,s*.034,y,z,.024,0,0,.6);Bd(GB,GD,0,y,z,.022,.006,.006)});prop(C,'C_Hips',Bd=>Bd(GU,0x6b4a2e,.19,-.05,0,.06,.3,.06,0,.4,0))}
 else if(cls==='seer'||cls==='ruler'){const seer=cls==='seer',main=seer?IV:IN,sec=seer?IN:IV;C=mk({torso:main,uarm:main,larm:main,uleg:main,lleg:main,foot:GD});const L=C.L,W=C.M.bw;
  gown(C,{hem:.04,flare:.17,tex:gtex('se'+main,g=>{PT.fill(g,main);PT.wedge(g,0,.15,1,.03,.06,sec);PT.wline(g,0,.15,1,.03,.06,GD,4);PT.band(g,.965,1,GD);PT.glyph(g,.9,.08,0x33c8e8,12,2)})});
  gown(C,{hem:.12,flare:.24,back:.2,pad:.03,loose:.03,a0:.6,a1:2*PI-.6,legs:.3,tex:gtex('seO'+sec,g=>{PT.fill(g,sec);PT.strip(g,0,.03,GD);PT.strip(g,.97,1,GD);PT.band(g,.96,1,GD);PT.glyph(g,.86,.1,seer?0x33c8e8:0x2a7fc0,7,3)})});
  sleeves(C,{wide:.07,tex:gtex('seS'+main,g=>{PT.fill(g,main);PT.band(g,.8,1,GD);PT.band(g,.82,.96,sec)})});ringBand(C,L.hip+.1,.05,.05,{col:GD});
  prop(C,'C_UpperChest',Bd=>{const y=L.nk-W.C_UpperChest[1]-.012;Bd(GTo,GD,0,y,-.005,.115,.115,.08,0,PI/2-.16);for(let i=0;i<12;i++){const t=i/12*2*PI;Bd(GB,GD,Math.sin(t)*.1,y,Math.cos(t)*.1-.005,.012,.012,.05,t,.16)}});
  prop(C,'C_Head',Bd=>{const cy=.19,cz=-.07,r=.17;ring(Bd,GD,0,cy,cz,r,0,0,.5);for(let i=0;i<12;i++){const t=i/12*2*PI;if(Math.cos(t)<-.7)continue;Bd(GK,GD,Math.sin(t)*(r+.04),cy+Math.cos(t)*(r+.04),cz,.02,.08,.012,0,0,-t)}});
  if(seer){staff(C,{h:2.1,head:(Bd,h)=>{ring(Bd,GD,0,h+.1,0,.1,0,0,.6);Bd(GS,CYAN,0,h+.1,0,.045,.045,.045)}});C.hold=1}}
 else if(cls==='warden'){C=mk({torso:GD,uarm:0x3a3f66,larm:0x3a3f66,uleg:IN,lleg:0x2a2438,foot:0x2a2438});const L=C.L,W=C.M.bw;
  gown(C,{hem:L.hip-.16,flare:.05,pad:.016,fold:.02,tex:gtex('wdT',g=>{PT.fill(g,GD);PT.band(g,.55,1,0x3a3f66);PT.band(g,.55,.6,0x8a6a2c);for(const v of[.15,.3,.45])PT.band(g,v,v+.012,0x8a6a2c)})});sleeves(C,{wide:.01,col:0x3a3f66});
  gown(C,{hem:.22,flare:.2,back:.12,pad:.04,loose:.04,a0:1.15,a1:2*PI-1.15,legs:.25,tex:gtex('wdC',g=>{PT.fill(g,0xe9e1d0);PT.band(g,.95,1,IN);g.strokeStyle=HEX(IN);g.lineWidth=5;g.beginPath();g.ellipse(256,230,60,34,0,0,7);g.stroke();g.beginPath();g.arc(256,230,14,0,7);g.fillStyle=HEX(GD);g.fill();g.beginPath();g.ellipse(256,230,92,60,0,0,7);g.lineWidth=2;g.stroke()})});
  cuffs(C,L.kn-.1,.06,L.male?.078:.064,{col:GD});prop(C,'C_UpperChest',Bd=>{for(const s of[-1,1])Bd(GS,GD,s*(L.shx+.035),L.shy-W.C_UpperChest[1]+.02,0,.085,.06,.085)});
  prop(C,'C_Head',Bd=>{Bd(GS,GD,0,.2,-.01,.12,.1,.128);Bd(GB,GD,0,.14,.11,.022,.1,.016);Bd(GB,IN,0,.31,-.03,.02,.07,.17)});staff(C,{h:2.2,head:(Bd,h)=>{Bd(GK,0xd8dce6,0,h+.12,0,.07,.26,.03);Bd(GB,GD,0,h,0,.16,.03,.03)}});C.hold=1}
 else if(cls==='merchant'){const teal=pick([0x2f8f8a,0x3f7f9c]),terra=pick([0xc4623f,0xb5533a]);C=mk({torso:terra,uarm:teal,larm:teal,uleg:teal,lleg:teal,foot:0x3a2c1c});const L=C.L;
  gown(C,{hem:.14,flare:.13,tex:gtex('mc'+teal+terra,g=>{PT.fill(g,teal);PT.band(g,0,.33,terra);PT.band(g,.33,.36,IV);PT.band(g,.95,1,IV);for(let i=0;i<7;i++){g.fillStyle=HEX(pick([terra,IV,0xd9a441,0x4f9c8e]));g.fillRect(Math.random()*460,200+Math.random()*250,36,36)}})});
  sleeves(C,{wide:.035,tex:gtex('mcS'+teal,g=>{PT.fill(g,teal);PT.band(g,.9,1,IV)})});ringBand(C,L.hip+.1,.035,.06,{col:IV});
  prop(C,'C_Head',Bd=>{Bd(GC,IV,0,.2,-.01,.2,.012,.2);Bd(GC,terra,0,.235,-.01,.105,.07,.11)});prop(C,'C_Hips',Bd=>Bd(GB,0x7a5236,.19,-.04,.02,.07,.2,.22))}
 else if(cls==='artisan'){const ap=pick([0x2f8f8a,0xc4623f]),tr=pick([0x4a4460,0x5a4a3a]);C=mk({torso:IV,uarm:IV,uleg:tr,lleg:tr,foot:0x3a2c1c});const L=C.L;
  gown(C,{hem:L.hip-.1,flare:.03,pad:.012,fold:.02,col:IV});sleeves(C,{len:.45,wide:.014,col:IV});
  loft(C,{rings:[[0,L.uc+.02,.03,L.R.ch[0]*.7,L.R.ch[1]+.03],[0,L.hip+.1,.03,L.R.wa[0]+.03,L.R.wa[1]+.034],[0,L.hip-.36,.01,L.R.hip[0]+.06,L.R.hip[1]+.07]],a0:-1.1,a1:1.1,w:wBody(C,.5),col:ap,seg:16});ringBand(C,L.hip+.09,.036,.04,{col:0x3a2c1c});
  prop(C,'C_Head',Bd=>{Bd(GU,0x3a2c1c,0,.21,-.005,.2,.025,.215);for(const s of[-1,1]){Bd(GC,GD,s*.045,.215,.085,.034,.03,.034,0,1.2);Bd(GC,0x8fb8e8,s*.045,.227,.098,.025,.02,.025,0,1.2)}})}
 else{const c=pick([0x8a7f9c,0x9c8a6a,0x6f8f84,0xb07a62,0x7a86a8]),long=fem||rnd()<.3;C=mk({torso:c,uarm:c,larm:c,uleg:0x4f4a44,lleg:0x4f4a44,foot:0x3a2c1c});const L=C.L;
  gown(C,{hem:long?.16:L.hip-.2,flare:long?.13:.04,tex:gtex('cm'+c+long,g=>{PT.fill(g,c);PT.band(g,.94,1,IV);PT.wedge(g,0,0,.16,.05,0,IV)})});sleeves(C,{wide:.02,col:c});ringBand(C,L.hip+.1,.034,.04,{col:0x5a3d24})}
 if(a.old)C.stoop=.16;return C}
// ----- per-frame: detail level, bones driven by the same walk cycle as the far model, face and idle motion -----
const _ax=new THREE.Vector3,_q1=new THREE.Quaternion,_q2=new THREE.Quaternion,_ex=new THREE.Vector3(1,0,0),_ez=new THREE.Vector3(0,0,1);let hiT=0,hiF=0,hiC=0,hiR=28;
function armPose(up,lo,sw,rz,fx,s){const th=-s*1.3+rz;up.quaternion.copy(_q1.setFromAxisAngle(_ex,sw)).multiply(_q2.setFromAxisAngle(_ez,th));lo.quaternion.setFromAxisAngle(_ax.set(Math.cos(th),-Math.sin(th),0),fx)}
function hiPose(a,dt){if(hiF!==nowT){hiF=nowT;hiR=clamp(hiR*(hiC>22?.97:hiC<16?1.02:1),9,42);hiC=0}const g=a.g,dx=PL.x-a.x,dz=PL.z-a.z,d=Math.hypot(dx,dz),hero=a.cls==='guide'||a.cls==='queen',near=d<(hero?40:hiR*(a.hi&&a.hi.on?1.15:1))&&Math.abs((PL.y||0)-a.y)<30;
 if(near&&!a.hi){if(hiT===nowT||(!hero&&window.OortNPC&&!OortNPC.ready&&performance.now()<20000))return;hiT=nowT;const C=a.hi=a.cls==='guide'?hiElf():a.cls==='queen'?hiQueen():hiPerson(a);g.add(C.root);C.on=null}
 const C=a.hi;if(!C)return;if(C.on!==near){C.on=near;for(const c of g.children)if(!c.keep)c.visible=c===C.root?near:!near}if(!near)return;if(!hero)hiC++;
 const b=C.b,t=nowT/1000+a.ph*0+a.x*.37,lo=q=>q.lo?q.lo.rotation.x:0;let lsw=a.la.rotation.x,lfx=lo(a.la);if(C.hold&&!a.climb){lsw=-.5;lfx=-1.15}
 armPose(b.R_UpperArm,b.R_LowerArm,lsw,a.la.rotation.z,lfx,-1);armPose(b.L_UpperArm,b.L_LowerArm,a.ra.rotation.x,a.ra.rotation.z,lo(a.ra),1);
 if(a.ll){b.R_UpperLeg.rotation.x=a.ll.rotation.x;b.L_UpperLeg.rotation.x=a.rl.rotation.x;b.R_LowerLeg.rotation.x=lo(a.ll);b.L_LowerLeg.rotation.x=lo(a.rl)}else{const s=Math.sin(a.ph)*.5*a.mv,c=Math.cos(a.ph)*a.mv;b.R_UpperLeg.rotation.x=s;b.L_UpperLeg.rotation.x=-s;b.R_LowerLeg.rotation.x=Math.max(0,c)*.8;b.L_LowerLeg.rotation.x=Math.max(0,-c)*.8}
 let ly=Math.sin(t*.45)*.3+Math.sin(t*1.3)*.08,lx=Math.sin(t*.7)*.05;if(d<7){const q=Math.atan2(dx,dz)-g.rotation.y;ly=clamp(Math.atan2(Math.sin(q),Math.cos(q)),-1.1,1.1);lx=-.05}
 C.ly=(C.ly||0)+(ly-(C.ly||0))*Math.min(1,dt*4);b.C_Head.rotation.set(lx,C.ly*.65,Math.sin(t*.37)*.03);b.C_Neck.rotation.y=C.ly*.35;const br=Math.sin(t*1.7);b.C_UpperChest.scale.set(1+br*.008,1+br*.004,1+br*.018);b.C_Spine.rotation.x=(C.stoop||0)+a.mv*.04;
 const inf=C.mesh.morphTargetInfluences,mi=C.M.mi;C.blink-=dt;if(C.blink<-.14)C.blink=1.5+Math.random()*4.5;inf[mi.Blink]=C.blink<0?1:0;const tk=a.talk>nowT;inf[mi.A]=tk?Math.max(0,Math.sin(nowT/70)*.55+Math.sin(nowT/31)*.3):0;inf[mi.Fun]=tk||d<5?.5:0;
 if(C.staff){if(!C.sp){g.updateMatrixWorld(true);C.sp=C.root.worldToLocal(b.R_Hand.getWorldPosition(new THREE.Vector3));C.staff.position.set(C.sp.x-.01,0,C.sp.z+.06)}}
 if(C.glow&&a.cave)C.glow.material.color.copy(a.cave.uC.value)}
