// redev.js: redevelopment. Small houses in a busy, crowded quarter give way to an apartment block; the shrine grows into a church, a temple and a cathedral
// as the town and its faith grow; whatever stands in the way is cleared. The people who lived there are displaced, remember it, grumble, refuse to lay
// stones on the building that took their home, gossip, and forgive in time or after amends. Forest (3 Dec 2026): "Real friction", "Town decides, you soften",
// "Diviner style". No day-number triggers (every gate is population, beds, traffic, devotion, stock or a relative wait), no Math.random (hash of world seed,
// site and salt), money only through env.pay(). Pure part is node-testable (module.exports); the game glue lives in src/adopt/redev.py.
const REDEV=(function(){
'use strict';
const CFG={on:1,
 // apartment blocks
 aptPop:36,aptPer:70,aptMinHouses:2,aptMaxHouses:3,aptR:11,aptRad:9.4,aptBedsAsHalls:5,aptLV:.3,aptStone:1200,aptMinAge:6,
 // faith chain: [pop, devotion] for church, temple, cathedral; rad of each tier
 faith:[[40,12],[90,45],[170,120]],faithWait:8,
 // clearing
 notice:3,maxVictims:4,cooldown:6,
 // grudges ("Real friction")
 angerNotice:.35,angerClear:.6,decay:.033,forgive:.12,refuse:.5,refuseMaxShare:.5,
 amendsDr:8,amendsMin:16,supperBase:10,supperPer:4,delayDr:25,delayDawns:3,
 amendsCut:.45,hearthCut:.25,roomsCut:.2,supperCut:.3,delayCut:.1,moveInCut:.25,
 rumourDays:12,talkChance:.6};
// ---------- tiny seeded hash (FNV-1a mix) ----------
const strH=s=>{s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const hsh=(...a)=>{let h=2166136261;for(const x of a){h^=typeof x==='string'?strH(x):(x*1000|0);h=Math.imul(h^h>>>15,2246822519);h^=h>>>13}h=Math.imul(h^h>>>16,3266489917);h^=h>>>15;return(h>>>0)/4294967296};
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function cutI(a,b,cs){let o=[[a,b]];for(const[c0,c1]of cs){const n=[];for(const[p,q]of o){if(q<=c0||p>=c1)n.push([p,q]);else{if(p<c0)n.push([p,c0]);if(q>c1)n.push([c1,q])}}o=n}return o.filter(q=>q[1]-q[0]>.05)}
const KINDS=['apartment','church','fane','cathedral'];
const TIER_KIND=['shrine','church','fane','cathedral'],TIER_WORD=['shrine','church','temple','cathedral'];
const KR={apartment:9.4,church:10.5,fane:9.4,cathedral:16.4};
// footprint per kind for clearing: half sizes [hx, hz] in the lot's frame and the centre's offset along local z (door side +z); 'pad' is the yard round it
const FP={apartment:[8.4,5.2,0],church:[4.4,8.4,1.8],fane:[6.8,8,1.3],cathedral:[9,13.6,1.3]},PAD=1.8,STONE=[0x8f8a80,0x857f75,0x9a948a];
function inFP(kind,site,o){const f=FP[kind];if(!f)return Math.hypot(o.x-site.x,o.z-site.z)<(KR[kind]||8)+(o.rad||5);const dx=o.x-site.x,dz=o.z-site.z,c=Math.cos(site.rot),s=Math.sin(site.rot),u=dx*c-dz*s,v=dx*s+dz*c-f[2],r=(o.rad||5)*.85+PAD;return Math.abs(u)<f[0]+r&&Math.abs(v)<f[1]+r}
const NAMES={apartment:['Court','Row','Buildings','Tenement','Lofts'],church:['Church of the Quiet Bell','Bellhouse Church','Church of the Still Water'],
 fane:['Temple of the Turning Sky','Temple of Clear Water','Temple of the Long Reading'],cathedral:['Cathedral of the Rising Water','Cathedral of the Comet','Great Cathedral of Oort']};

// =====================================================================================================================
// blueprints: brick-by-brick pieces in the game's format (ph 0 foundation, 1 scaffold, 2 walls, 3 bands, 4 roof, 5 glass and trim).
// G holds the game's palette and helpers: {LIME,SLATE,VERD,BRASS,TIMBER,AMBER,INDIGO,CYAN,blk,mark,seed,floors}. Deterministic from site + kind + world seed.
// =====================================================================================================================
// Fewer pieces, same look: neighbouring bricks or tiles in one course (same size, colour and angle, end to end) become one
// piece of up to RUN[kind] bricks. It is laid as one long brick, and the bake splits it back into the original bricks
// (piece.sub = [[offset along the run, length], ...], piece.dx/dy/dz = world direction of the run), so a finished building
// is byte-for-byte the same shape. Halos, glass, scaffold and struck pieces are never merged.
const RUN={cathedral:6,apartment:4,church:4,fane:4};
function axisOf(p,ax){ax=ax||(p.sx>=p.sz?'x':'z');const cy=Math.cos(p.ry),sy=Math.sin(p.ry),cx=Math.cos(p.rx||0),sx=Math.sin(p.rx||0),cz=Math.cos(p.rz||0),sz=Math.sin(p.rz||0);
 // unit local axis rotated by Euler (rx,ry,rz) in 'YXZ' order
 let v=ax==='x'?[cz,sz*cx,sz*sx]:[0,-sx,cx];return{ax,d:[v[0]*cy+v[2]*sy,v[1],-v[0]*sy+v[2]*cy]}}
function runs(ps,run){runs1(ps,run,0);runs1(ps,run,1)}
function runs1(ps,run,other){const R=n=>Math.round(n*1000)/1000,groups=new Map();
 ps.forEach((p,i)=>{if(p.g||p.sc||p.strike||p.h||p.sub||!(p.ph===2||p.ph===4))return;const a=axisOf(p,other?(p.sx>=p.sz?'z':'x'):null),len=a.ax==='x'?p.sx:p.sz,cross=a.ax==='x'?p.sz:p.sx,s0=p.x*a.d[0]+p.y*a.d[1]+p.z*a.d[2];
  const px=p.x-a.d[0]*s0,py=p.y-a.d[1]*s0,pz=p.z-a.d[2]*s0;
  const k=[p.ph,R(p.sy),R(cross),R(p.rx||0),R(p.ry),R(p.rz||0),p.c,p.in?1:0,p.oc?R(p.oc[0])+','+R(p.oc[1]):'',a.ax,Math.round(px*50),Math.round(py*50),Math.round(pz*50)].join('|');
  if(!groups.has(k))groups.set(k,[]);groups.get(k).push({p,i,s:s0,len,d:a.d,ax:a.ax})});
 const drop=new Set();
 for(const g of groups.values()){if(g.length<2)continue;g.sort((a,b)=>a.s-b.s);let j=0;
  while(j<g.length){let e=j;const f0=g[j];f0.gp=0;while(e+1<g.length&&e-j+1<run){const gap=(g[e+1].s-g[e+1].len/2)-(g[e].s+g[e].len/2);if(gap<(f0.p.ph===4?-.06:-.01)||gap>.08)break;if(gap>.005)f0.gp=1;e++}
   if(e>j){const f=g[j],a=f.s-f.len/2,b=g[e].s+g[e].len/2,m=(a+b)/2,p=f.p,d=f.d;
    const sub=[];for(let q=j;q<=e;q++)sub.push([R(g[q].s-m),g[q].len]);
    p.x+=d[0]*(m-f.s);p.y+=d[1]*(m-f.s);p.z+=d[2]*(m-f.s);if(f.ax==='x')p.sx=b-a;else p.sz=b-a;p.sub=sub;p.dx=d[0];p.dy=d[1];p.dz=d[2];p.ax=f.ax;
    for(let q=j+1;q<=e;q++)drop.add(g[q].i)}
   j=e+1}}
 if(drop.size){let w=0;for(let i=0;i<ps.length;i++)if(!drop.has(i))ps[w++]=ps[i];ps.length=w}}
// the bake side: walk pieces with merged runs split back into their bricks
function* expand(ps){for(const p of ps){if(!p||!p.sub||p.one){yield p;continue}for(const[o,l]of p.sub){const q=Object.assign({},p);q.sub=null;q.x=p.x+p.dx*o;q.y=p.y+p.dy*o;q.z=p.z+p.dz*o;if(p.ax==='x')q.sx=l;else q.sz=l;yield q}}}
function blueprint(L,kind,G){
 const sd=(G.seed||1)+'|'+kind+'|'+Math.round(L.x*10)+','+Math.round(L.z*10),hr=k=>hsh(sd,k),pk=(arr,k)=>arr[(hr(k)*arr.length)|0];
 const cr=Math.cos(L.rot),sr=Math.sin(L.rot),ps=[],fin=[],FH=3.5,lime=pk(G.LIME,'lime'),roof=pk(G.VERD,'roof');let nsc=0;
 const W=(x,z)=>[L.x+x*cr+z*sr,L.z-x*sr+z*cr];
 const A=(arr,ph,x,y,z,sx,sy,sz,c,ry=0,rx=0,rz=0,g=0,h=0)=>{const w=W(x,z),p={ph,x:w[0],y:L.y+y,z:w[1],sx,sy,sz,c,ry:ry+L.rot,rx,rz,g,h};arr.push(p);return p};
 const plinth=(cx,cz,w,d)=>{const dep=L.y-(L.lo==null?L.y:L.lo);if(dep>.25){A(ps,0,cx,-dep/2-.4,cz,w+1.4,dep+.8,d+1.4,STONE[1]);const n=Math.ceil(dep/.3),e=cz+d/2+.7;for(let i=0;i<n;i++){const top=-dep+(i+1)*dep/n,dz=(n-i)*.36;A(ps,0,cx,(top-dep-.4)/2,e+dz/2,3.4,top+dep+.4,dz,STONE[i%2?0:2])}}};
 const slabs=(cx,cz,hw,hd)=>{for(let a=-hw+1;a<hw;a+=2)for(let b=-hd+.5;b<hd;b+=1)A(ps,0,cx+a,.2,cz+b,2.04,.4,1.02,pk(STONE,'sl'+a+','+b))};
 // scaffold ring (same shape and fields as the hall's, so builders climb and place as they do for any house)
 const rectPts=(cx,cz,hw,hd)=>{const pts=[],w=2*hw,d=2*hd;for(let x=-hw-1;x<=hw+1.01;x+=(w+2)/Math.round((w+2)/2.4))pts.push([cx+x,cz+hd+1]);for(let z=hd+1-(d+2)/3;z>-hd-.99;z-=(d+2)/3)pts.push([cx+hw+1,cz+z]);
  for(let x=hw+1;x>=-hw-1.01;x-=(w+2)/Math.round((w+2)/2.4))pts.push([cx+x,cz-hd-1]);for(let z=-hd-1+(d+2)/3;z<hd+.99;z+=(d+2)/3)pts.push([cx-hw-1,cz+z]);return pts};
 const scaf=(pts,lv)=>{const y0=.4+lv*FH,S=(...q)=>{const p=A(ps,1,...q);p.sc=1;p.sl=2*lv;nsc++};if(!lv){L.ring=pts.map(p=>W(p[0],p[1]));const q=pts[0];L.lad=[W(q[0]*1.06,q[1]*1.06),L.ring[0]];L.nd=0}L.nd=2*lv+2;
  pts.forEach((p,i)=>{S(p[0],y0+FH/2,p[1],.13,FH,.13,G.TIMBER);const q=pts[(i+1)%pts.length],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz),an=Math.atan2(-dz,dx),mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2;
   S(mx,y0+FH-.2,mz,l+.1,.07,.8,0x7d5f3f,an);S(mx,y0+FH/2-.2,mz,l+.1,.07,.8,0x7d5f3f,an);S(mx,y0+FH/2+.9,mz,l+.1,.07,.07,G.TIMBER,an);if(i%3===0)S(mx,y0+1.6,mz,Math.hypot(l,3),.07,.07,G.TIMBER,an,0,Math.atan2(3,l))})};
 // a rectangle of wall from y0 to y1: one skin of dressed blocks (bl long, ch tall), courses staggered, openings cut per face.
 // faces: 0 front (+z), 1 back (-z), 2 right (+x), 3 left (-x); ops(face,y) -> [[t0,t1],...] along the face (x for 0/1, z for 2/3)
 const rectWall=(cx,cz,hw,hd,y0,y1,ops,col,bl,ch,arr)=>{arr=arr||ps;const oc=W(cx,cz);let c=0;for(let y=y0;y<y1-.02;y+=ch,c++){const h=Math.min(ch,y1-y),ym=y+h/2,st=c%2?bl/2:0;
   for(const f of[0,1,2,3]){const alongX=f<2,half=alongX?hw:hd,inset=.17,pos=f===0?hd-inset:f===1?-hd+inset:f===2?hw-inset:-hw+inset,lo=-half+(alongX?0:.34),hi=half-(alongX?0:.34);
    for(let t=lo-st;t<hi-.01;t+=bl){const a=Math.max(t,lo),b=Math.min(t+bl,hi);if(b-a<.05)continue;for(const[p,q]of cutI(a,b,ops(f,ym))){const m=(p+q)/2,l=q-p-.03;
      const P=alongX?A(arr,2,cx+m,ym,cz+pos,l,h-.03,.34,col):A(arr,2,cx+pos,ym,cz+m,.34,h-.03,l,col);P.oc=oc}}}}};
 // a round wall (towers, drums): ring of blocks, openings by angle span
 const ringWall=(cx,cz,r,y0,y1,ops,col,ch)=>{const oc=W(cx,cz),C=2*PI*r,n=Math.max(8,Math.round(C/.8)),bl=C/n;let c=0;for(let y=y0;y<y1-.02;y+=ch,c++){const h=Math.min(ch,y1-y),ym=y+h/2;
   for(let k=0;k<n;k++){const t0=(k+(c%2?.5:0))*bl;for(const[a,b]of cutI(t0,t0+bl,ops(ym))){const an=(a+b)/2/r,P=A(ps,2,cx+Math.sin(an)*r,ym,cz+Math.cos(an)*r,b-a-.03,h-.03,.34,col,an);P.oc=oc}}}};
 const band=(cx,cz,hw,hd,y,col,t,arr)=>{arr=arr||ps;A(arr,3,cx,y,cz+hd-.15,2*hw+.14,t,.5,col);A(arr,3,cx,y,cz-hd+.15,2*hw+.14,t,.5,col);A(arr,3,cx+hw-.15,y,cz,.5,t,2*hd+.14,col);A(arr,3,cx-hw+.15,y,cz,.5,t,2*hd+.14,col)};
 // window on a face: amber pane (lit at night), arched head, brass sill. f face, t along, y0 floor base, tall pane height
 const win=(cx,cz,hw,hd,f,t,yc,tall,wid)=>{wid=wid||.86;const o=f===0?[0,1]:f===1?[0,-1]:f===2?[1,0]:[-1,0],ry=f<2?0:PI/2,px=f<2?cx+t:cx+o[0]*(hw-.12),pz=f<2?cz+o[1]*(hd-.12):cz+t;
  A(fin,5,px+o[0]*.08,yc,pz+o[1]*.08,wid,tall,.1,G.AMBER,ry,0,0,1);A(fin,5,px+o[0]*.08,yc+tall/2+.12,pz+o[1]*.08,wid*.7,wid*.7,.1,G.AMBER,ry,0,PI/4,1);A(fin,5,px+o[0]*.22,yc-tall/2-.06,pz+o[1]*.22,wid+.24,.08,.26,G.BRASS,ry)};
 const door=(px,pz,y,ry,ox,oz,big)=>{const s=big||1;A(fin,5,px+ox*.05,y+1.2*s+.4,pz+oz*.05,1.3*s,2.4*s,.12,0x5a3d24,ry);A(fin,5,px+ox*.22,y+2.5*s+.5,pz+oz*.22,.95*s,.95*s,.1,G.BRASS,ry,0,PI/4);A(fin,5,px+ox*.24,y+2.5*s+.5,pz+oz*.24,.5*s,.5*s,.1,G.AMBER,ry,0,PI/4,1);
  const tx=Math.cos(ry),tz=-Math.sin(ry);for(const k of[-1,1]){A(fin,5,px+tx*k*1.15*s+ox*.35,y+2.1*s,pz+tz*k*1.15*s+oz*.35,.1,.1,.5,G.BRASS,ry);A(fin,5,px+tx*k*1.15*s+ox*.6,y+1.9*s,pz+tz*k*1.15*s+oz*.6,.28,.4,.28,G.AMBER,ry,0,0,1,1)}};
 // gable roof, ridge along x: gable-end blocks and two slopes of teal tiles, brass ridge
 const gable=(cx,cz,hw,hd,T,a,col,ch,tile)=>{const ta=Math.tan(a),sl=(hd+.4)/Math.cos(a),m=Math.ceil(sl/.6),yE=T-.4*ta;
  for(const sx of[-1,1])for(let c=0;c<40;c++){const half=hd-(ch*c+ch)/ta-.15;if(half<.25)break;for(let t=-half-(c%2?.4:0);t<half-.01;t+=.8){const a0=Math.max(t,-half),b0=Math.min(t+.8,half);if(b0-a0<.08)continue;const P=A(ps,2,cx+sx*(hw-.17),T+ch/2+ch*c,cz+(a0+b0)/2,.34,ch-.03,b0-a0-.03,col);P.oc=W(cx,cz)}}
  const nx=Math.ceil((2*hw+1)/.6);for(let j=0;j<m;j++){const s0=(j+.5)*sl/m;for(const s of[1,-1])for(let i=0;i<nx+(j%2);i++)A(ps,4,cx-hw-.5+i*.6+.3-(j%2)*.3,yE+s0*Math.sin(a)+.1,cz+s*(hd+.4-s0*Math.cos(a)),.62,.12,sl/m*1.18,tile||((j%2)?roof:0x4a8f83),0,s*a)}
  for(let i=0;i<Math.ceil((2*hw+1)/2);i++)A(ps,4,cx-hw-.5+1+2*i,T+hd*ta+.3,cz,2.02,.22,.26,G.BRASS);return T+hd*ta};
 const cone=(cx,cz,r,y0,h,col)=>{const sl=Math.hypot(r,h),m=Math.max(3,Math.round(sl/.6)),tl=Math.atan2(r,h);for(let j=0;j<m;j++){const f=(j+.5)/m,rr=r*(1-f)+.05,n=Math.max(4,Math.round(2*PI*rr/.6)),len=2*PI*rr/n;
   for(let k=0;k<n;k++){const an=(k+(j%2)*.5)/n*2*PI;A(ps,4,cx+Math.sin(an)*rr,y0+h*f,cz+Math.cos(an)*rr,len*1.08,sl/m*1.14,.14,col||roof,an,-tl)}}A(ps,4,cx,y0+h+.4,cz,.1,1,.1,G.BRASS)};
 const pyr=(cx,cz,hw,y0,h,col)=>{const tl=Math.atan2(hw,h),sl=Math.hypot(hw,h),m=Math.max(3,Math.round(sl/.6));for(let j=0;j<m;j++){const f=(j+.5)/m,w=2*hw*(1-f)+.1;for(let q=0;q<4;q++){const an=q*PI/2,d=hw*(1-f);
   A(ps,4,cx+Math.sin(an)*d,y0+h*f,cz+Math.cos(an)*d,w,sl/m*1.15,.14,col||roof,an,-tl)}}A(ps,4,cx,y0+h+.5,cz,.12,1.2,.12,G.BRASS)};
 const dome=(cx,cz,Rd,y0,m)=>{for(let j=0;j<m;j++){const ph=(j+.5)/m*PI/2*.97,rr=Rd*Math.cos(ph),n=Math.max(6,Math.round(2*PI*rr/.7)),len=2*PI*rr/n;
   for(let k=0;k<n;k++){const an=(k+(j%2)*.5)/n*2*PI;A(ps,4,cx+Math.sin(an)*rr,y0+Rd*Math.sin(ph),cz+Math.cos(an)*rr,len*1.05,Rd*PI/2/m*1.14,.16,(j%3===2)?0x4a8f83:roof,an,-ph)}}
  A(ps,4,cx,y0+Rd*.98,cz,.8,.28,.8,G.BRASS)};
 const armil=(cx,y,cz,r)=>{A(fin,5,cx,y-r-.35,cz,.14,.9,.14,G.BRASS);for(const yaw of[0,1.2])for(let k=0;k<12;k++){const t=k/12*2*PI;A(fin,5,cx+Math.cos(t)*r*Math.cos(yaw),y+Math.sin(t)*r,cz-Math.cos(t)*r*Math.sin(yaw),2*PI*r/12*1.06,.1,.1,G.BRASS,yaw,0,t+PI/2)}A(fin,5,cx,y,cz,.36,.36,.36,G.CYAN,.78,.6,0,1,2)};
 const OPS=list=>(f,y)=>list.filter(o=>o[0]===f&&y>=o[3]&&y<=o[4]).map(o=>[o[1],o[2]]);
 let rad,ext,hgt,wt,shape,crew,name,cxS=0,czS=0,bedsK=0;
 if(kind==='apartment'){
  const w=hr('w')<.5?14:16,hw=w/2,hd=4.6,f=clamp(G.floors||4,3,5),BLK=.7,CH=.28;rad=Math.hypot(hw,hd)+.8;ext=[hw,hd];plinth(0,0,w,2*hd);slabs(0,0,hw,hd);
  const nW=Math.round(w/2.3),wx=[];for(let i=0;i<nW;i++)wx.push(-hw+w*(i+.5)/nW);const doors=[-w/4,w/4],open=[];
  for(let fl=0;fl<f;fl++){const y0=.4+fl*FH;for(const t of wx){if(fl===0&&doors.some(d=>Math.abs(d-t)<1.1))continue;open.push([0,t-.48,t+.48,y0+1.0,y0+2.6],[1,t-.48,t+.48,y0+1.0,y0+2.6])}for(const t of[-hd/2,hd/2])open.push([2,t-.48,t+.48,y0+1.0,y0+2.6],[3,t-.48,t+.48,y0+1.0,y0+2.6])}
  for(const d of doors)open.push([0,d-.72,d+.72,0,2.9]);const ops=OPS(open),pts=rectPts(0,0,hw,hd);
  for(let fl=0;fl<f;fl++){const y0=.4+fl*FH;scaf(pts,fl);rectWall(0,0,hw,hd,y0,y0+FH-.4,ops,lime,BLK,CH);band(0,0,hw,hd,y0+FH-.25,G.INDIGO,.32);band(0,0,hw,hd,y0+FH-.06,G.BRASS,.12);
   for(const t of wx){if(!(fl===0&&doors.some(d=>Math.abs(d-t)<1.1))){win(0,0,hw,hd,0,t,y0+1.8,1.5);win(0,0,hw,hd,1,t,y0+1.8,1.5)}
    if(fl>0&&wx.indexOf(t)%2===0){A(ps,3,t,y0+.92,hd+.45,1.6,.12,.9,G.TIMBER);A(ps,3,t,y0+1.45,hd+.86,1.6,.06,.06,G.BRASS);for(const k of[-.75,0,.75])A(ps,3,t+k,y0+1.2,hd+.86,.06,.55,.06,G.BRASS)}}
   for(const t of[-hd/2,hd/2]){win(0,0,hw,hd,2,t,y0+1.8,1.5);win(0,0,hw,hd,3,t,y0+1.8,1.5)}}
  for(const d of doors)door(d,hd-.2,0,0,0,1);
  const T=.4+f*FH;wt=T;const top=gable(0,0,hw,hd,T,.62,lime,CH);
  for(const k of[-1,0,1]){const cx=k*(hw-2.2);for(let c=0;c<7;c++)A(ps,4,cx,top-1.2+c*.3,0,.9,.28,.9,c===6?G.INDIGO:lime);A(ps,4,cx,top+.95,0,.6,.14,.6,G.BRASS)}
  A(fin,5,0,.4+FH*.9,hd+.2,.5,.6,.5,G.AMBER,0,0,0,1,1);hgt=top+1.4;shape=[0,hw+.95,hd+.95];crew=8;bedsK=CFG.aptBedsAsHalls;
  name=(G.last||pk(['Lantern','Quillon','Starhew','Brassward','Halewick','Dawnmere'],'nm'))+' '+pk(NAMES.apartment,'nm2');L.storeys=f}
 else if(kind==='church'){
  const hw=3.6,hd=6,WH=7,BLK=.9,CH=.29,tw=1.9,tz=hd+1.7;rad=tz+tw+.9;ext=[Math.max(hw,tw),(hd+tz+tw)/2];cxS=0;czS=(tz+tw-hd)/2;plinth(0,czS,2*hw,hd+tz+tw);slabs(0,0,hw,hd);slabs(0,tz,tw,tw);
  const open=[[1,-.5,.5,4.2,6.2]];for(const t of[-3.6,0,3.6])open.push([2,t-.5,t+.5,1.6,4.8],[3,t-.5,t+.5,1.6,4.8]);open.push([0,-.75,.75,0,3.2]);const ops=OPS(open),pts=rectPts(0,czS,Math.max(hw,tw),(hd+tz+tw)/2);
  const TT=16,topen=[[0,-.7,.7,0,3],[0,-.45,.45,6,8.2]];for(const f of[0,1,2,3])topen.push([f,-.75,.75,TT-3.4,TT-.8]);const tops=OPS(topen);
  for(let lv=0;lv*FH<WH;lv++){const y0=.4+lv*FH,y1=Math.min(.4+WH,y0+FH);scaf(pts,lv);rectWall(0,0,hw,hd,y0,y1,ops,lime,BLK,CH);rectWall(0,tz,tw,tw,y0,y1,tops,lime,BLK,CH)}
  for(const t of[-3.6,0,3.6]){win(0,0,hw,hd,2,t,3.6,3,.9);win(0,0,hw,hd,3,t,3.6,3,.9)}win(0,0,hw,hd,1,0,5.6,1.6,.9);
  band(0,0,hw,hd,.4+WH-.2,G.INDIGO,.36);const top=gable(0,0,hw,hd,.4+WH,.7,lime,CH);
  rectWall(0,tz,tw,tw,.4+WH,TT,tops,lime,BLK,CH);band(0,tz,tw,tw,TT-3.6,G.INDIGO,.36);band(0,tz,tw,tw,TT,G.BRASS,.16);
  win(0,tz,tw,tw,0,0,7.2,1.6,.8);A(ps,3,0,TT-2,tz,.9,1,.9,G.BRASS);door(0,tz+tw-.2,0,0,0,1);pyr(0,tz,tw+.3,TT+.1,5.2);armil(0,TT+5.2+1.5,tz,.6);
  hgt=TT+8;wt=.4+WH;shape=[0,hw+.95,hd+.95];crew=6;name=pk(NAMES.church,'nm')}
 else if(kind==='fane'){
  const hw=6,hd=6,WH=7.5,BLK=.9,CH=.29;rad=hd+3.4;ext=[hw,hd+1.6];czS=1.6;plinth(0,1.2,2*hw,2*hd+2.6);slabs(0,0,hw,hd);for(let a=-hw+1;a<hw;a+=2)A(ps,0,a,.2,hd+1.4,2.04,.4,2.4,STONE[0]);
  const open=[[0,-.9,.9,0,3.6]];for(const t of[-3,3])open.push([0,t-.55,t+.55,2,5.6],[1,t-.55,t+.55,2,5.6],[2,t-.55,t+.55,2,5.6],[3,t-.55,t+.55,2,5.6]);open.push([1,-.55,.55,2,5.6],[2,-.55,.55,2,5.6],[3,-.55,.55,2,5.6]);
  const ops=OPS(open),pts=rectPts(0,0,hw,hd);
  for(let lv=0;lv*FH<WH;lv++){const y0=.4+lv*FH,y1=Math.min(.4+WH,y0+FH);scaf(pts,lv);rectWall(0,0,hw,hd,y0,y1,ops,lime,BLK,CH)}
  for(const t of[-3,3])for(const f of[0,1,2,3])win(0,0,hw,hd,f,t,3.8,3.2,1);for(const f of[1,2,3])win(0,0,hw,hd,f,0,3.8,3.2,1);
  const T=.4+WH;band(0,0,hw,hd,T-.2,G.INDIGO,.4);band(0,0,hw,hd,T+.05,G.BRASS,.16);
  // flat roof deck, drum and dome, corner turrets
  for(let a=-hw+1;a<hw;a+=2)for(let b=-hd+1;b<hd;b+=2)A(ps,4,a,T+.15,b,2.04,.3,2.04,G.SLATE[2]);
  ringWall(0,0,4,T+.3,T+3.2,y=>{const o=[];for(let k=0;k<8;k++){const c=(k+.5)/8*2*PI*4;if(y>T+1&&y<T+2.6)o.push([c-.4,c+.4])}return o},lime,CH);
  for(let k=0;k<8;k++){const an=(k+.5)/8*2*PI;A(fin,5,Math.sin(an)*4.1,T+1.8,Math.cos(an)*4.1,.7,1.4,.1,G.AMBER,an,0,0,1)}
  A(ps,3,0,T+3.3,0,8.6,.3,8.6,G.INDIGO);dome(0,0,4.4,T+3.4,11);armil(0,T+3.4+4.4+1.6,0,1.1);
  for(const sx of[-1,1])for(const sz of[-1,1]){ringWall(sx*(hw-.6),sz*(hd-.6),.9,T,T+2.6,()=>[],lime,CH);cone(sx*(hw-.6),sz*(hd-.6),1.15,T+2.6,2.6)}
  // portico: four column stacks, lintel and a low pediment of tiles
  for(const x of[-4.2,-1.4,1.4,4.2]){for(let c=0;c<12;c++)A(ps,2,x,.4+c*.5+.25,hd+2.2,.62,.47,.62,c===0||c===11?G.SLATE[1]:lime,c*.4);A(ps,3,x,6.55,hd+2.2,.9,.2,.9,G.BRASS)}
  A(ps,3,0,6.85,hd+2.2,10.4,.4,1.1,G.INDIGO);A(ps,3,0,7.15,hd+2.2,10.6,.16,1.2,G.BRASS);for(let j=0;j<5;j++)A(ps,4,0,7.35+j*.3,hd+2.2,10.2-j*2,.3,1,roof);
  door(0,hd-.2,0,0,0,1,1.3);hgt=T+3.4+4.4+3;wt=T;shape=[0,hw+.95,hd+.95];crew=8;name=pk(NAMES.fane,'nm')}
 else if(kind==='cathedral'){
  const hw=4.6,hd=11.5,WH=11.5,aw=3.6,AH=5.4,BLK=1.2,CH=.3,tx=6.2,tzc=hd+.4,tw=2.3,TT=21;rad=Math.hypot(hw+aw,hd+tw)+.6;ext=[hw+aw,hd+1];
  plinth(0,0,2*(hw+aw),2*(hd+tw));slabs(0,0,hw+aw,hd);
  const open=[[0,-1.1,1.1,0,4.2],[0,-1.6,1.6,6.2,9.8]];for(let k=0;k<5;k++){const t=-hd+3+k*4.6;open.push([2,t-.6,t+.6,AH+1.4,WH-1.2],[3,t-.6,t+.6,AH+1.4,WH-1.2])}open.push([1,-.7,.7,4,9.6]);const ops=OPS(open);
  const aopen=[];for(let k=0;k<5;k++){const t=-hd+3+k*4.6;aopen.push([2,t-.55,t+.55,1.2,4.2],[3,t-.55,t+.55,1.2,4.2])}const aops=OPS(aopen);
  const topen=[[0,-.5,.5,5,7.5],[2,-.5,.5,5,7.5],[3,-.5,.5,5,7.5]];for(const f of[0,1,2,3])topen.push([f,-.7,.7,TT-4,TT-1]);const tops=OPS(topen);
  const pts=rectPts(0,0,hw+aw,hd+tw*.5);
  for(let lv=0;lv*FH<WH;lv++){const y0=.4+lv*FH,y1=Math.min(.4+WH,y0+FH);scaf(pts,lv);rectWall(0,0,hw,hd,y0,y1,(f,y)=>f>=2&&y<AH+.4?[[-hd,hd]]:ops(f,y),lime,BLK,CH);
   if(y0<.4+AH)for(const s of[-1,1])rectWall(s*(hw+aw/2),-.8,aw/2,hd-.8,y0,Math.min(y1,.4+AH),(f,y)=>(s>0?f===3:f===2)?[[-hd,hd]]:aops(f,y),lime,BLK,CH);
   for(const s of[-1,1])rectWall(s*tx,tzc,tw,tw,y0,y1,(f,y)=>(s>0&&f===3)||(s<0&&f===2)?[]:tops(f,y),lime,BLK,CH)}
  for(let k=0;k<5;k++){const t=-hd+3+k*4.6;for(const f of[2,3]){win(0,0,hw,hd,f,t,AH+3.6,4.2,1.1);win(f===2?hw+aw/2:-(hw+aw/2),-.8,aw/2,hd-.8,f,t+.8,2.7,3,1)}}
  win(0,0,hw,hd,1,0,6.8,5.4,1.3);
  // rose window: a ring of amber petals round a cyan eye above the great door
  for(let k=0;k<12;k++){const an=k/12*2*PI;A(fin,5,Math.sin(an)*1.2,8+Math.cos(an)*1.2,hd+.02,.55,.55,.1,G.AMBER,0,0,an,1)}A(fin,5,0,8,hd+.03,.7,.7,.1,G.CYAN,0,0,PI/4,1,2);A(ps,3,0,8,hd+.08,3.6,.14,.2,G.BRASS);
  const T=.4+WH;band(0,0,hw,hd,T-.2,G.INDIGO,.4);
  for(const s of[-1,1]){band(s*(hw+aw/2),-.8,aw/2,hd-.8,.4+AH,G.INDIGO,.3);const ta=Math.tan(.42);for(let j=0;j<5;j++){const sl=(aw+.3)/Math.cos(.42)/5;for(let i=0;i<Math.ceil((2*hd-1)/.6);i++)A(ps,4,s*(hw+aw+.2-(j+.5)*sl*Math.cos(.42)),.4+AH+.1+(j+.5)*sl*Math.sin(.42),-hd+1+i*.6,sl*1.15,.14,.62,(j%2)?roof:0x4a8f83,0,0,-s*.42)}
   for(let k=0;k<6;k++){const t=-hd+.7+k*4.6;A(ps,2,s*(hw+aw+.45),2.6,t,.8,5,1,lime,0,0,s*.08);A(ps,3,s*(hw+aw+.45),5.3,t,.9,.2,1.1,G.BRASS)}}
  const top=gable(0,0,hw,hd,T,.72,lime,CH);
  // crossing drum and the great dome with its armillary
  const cz0=-3.5;rectWall(0,cz0,4.1,4.1,T-.3,top-1.4,()=>[],lime,BLK,CH);A(ps,2,0,(T+top)/2-.6,cz0,7.6,top-T-.4,7.6,0x17151d);ringWall(0,cz0,4,top-1.6,top+2.6,y=>{const o=[];for(let k=0;k<10;k++){const c=(k+.5)/10*2*PI*4;if(y>top&&y<top+2)o.push([c-.4,c+.4])}return o},lime,CH);
  for(let k=0;k<10;k++){const an=(k+.5)/10*2*PI;A(fin,5,Math.sin(an)*4.1,top+1,cz0+Math.cos(an)*4.1,.7,1.6,.1,G.AMBER,an,0,0,1)}
  A(ps,3,0,top+2.75,cz0,8.8,.3,8.8,G.INDIGO);dome(0,cz0,4.6,top+2.9,12);armil(0,top+2.9+4.6+2,cz0,1.6);
  // twin spires
  for(const s of[-1,1]){rectWall(s*tx,tzc,tw,tw,.4+WH,TT,tops,lime,BLK,CH);band(s*tx,tzc,tw,tw,TT-4.3,G.INDIGO,.36);band(s*tx,tzc,tw,tw,TT,G.BRASS,.18);
   for(const f of[0,2,3])if(!((s>0&&f===3)||(s<0&&f===2)))win(s*tx,tzc,tw,tw,f,0,6.3,2.2,.9);
   for(const sx of[-1,1])for(const sz of[-1,1])A(ps,4,s*tx+sx*(tw-.2),TT+.9,tzc+sz*(tw-.2),.5,1.6,.5,lime);cone(s*tx,tzc,tw-.2,TT+.2,10.5);A(fin,5,s*tx,TT+11.6,tzc,.34,.34,.34,G.CYAN,.78,.6,0,1,2)}
  door(0,hd-.2,0,0,0,1,1.6);hgt=TT+12;wt=T;shape=[0,hw+.95,hd+.95];crew=10;name=pk(NAMES.cathedral,'nm')}
 else return false;
 for(let k=0;k<Math.ceil(nsc/2);k++){const an=k*2.4;A(fin,6,Math.sin(an)*rad,1,Math.cos(an)*rad,.5,.3,.3,G.TIMBER).strike=1}
 if(RUN[kind]>1)runs(ps,RUN[kind]);
 const nf=ps.filter(p=>p.ph===0).length;ps.sort((a,b)=>(a.ph===0?0:1)-(b.ph===0?0:1));   // foundation first, the rest in build order (stable sort)
 const e=Math.max(ext[0],ext[1])+(kind==='church'?1.4:kind==='fane'?1.6:0);
 const st=W(-(ext[0]+3.2),ext[1]*.4);
 Object.assign(L,{kind,ps:ps.concat(fin),nf,n:0,placed:0,rad,nsc,crew,wt,hgt,shape,name,sx:st[0],sz:st[1],builders:[],rd:L.rd||1,rdBeds:bedsK});
 L.b={x0:L.x-e,x1:L.x+e,z0:L.z-e,z1:L.z+e,off:true};if(G.blk)G.blk.push(L.b);if(G.mark){G.mark(L.x,L.z,e+.4,1);G.mark(L.sx,L.sz,2.6,2)}
 return true}

// =====================================================================================================================
// planning (pure): which houses make way, and where
// =====================================================================================================================
// homes: [{L,x,z,rad,key}] clearable houses; others: [{x,z,rad}] everything that must not be touched; lv(x,z) 0..1 land value (traffic + plaza)
function aptCandidates(homes,others,lv,opt){opt=Object.assign({r:CFG.aptR,rad:CFG.aptRad,min:CFG.aptMinHouses,max:CFG.aptMaxHouses,lv:CFG.aptLV},opt||{});const out=[];
 for(const h of homes){const near=homes.filter(o=>Math.hypot(o.x-h.x,o.z-h.z)<=opt.r).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z)).slice(0,opt.max);
  if(near.length<opt.min)continue;const cx=near.reduce((s,o)=>s+o.x,0)/near.length,cz=near.reduce((s,o)=>s+o.z,0)/near.length;
  // every house within the new footprint must be one of the victims; nothing else may stand there
  const rot=near[0].L&&near[0].L.rot!=null?near[0].L.rot:0,site={x:cx,z:cz,rot};
  const vic=homes.filter(o=>inFP('apartment',site,o));if(vic.length<opt.min||vic.length>opt.max)continue;
  if(others.some(o=>inFP('apartment',site,o)))continue;
  const v=lv(cx,cz);if(v<opt.lv)continue;const key=vic.map(o=>o.key).sort().join('+');if(out.some(c=>c.key===key))continue;out.push({x:cx,z:cz,rot,victims:vic,lv:v,score:v*(1+vic.length*.25),key})}
 return out.sort((a,b)=>b.score-a.score||(a.key<b.key?-1:1))}
// faith: the next tier's footprint at the shrine site; victims = clearable homes inside it; blocked by anything else
function faithSite(site,tier,homes,others,keep,ok){const kind=TIER_KIND[tier],rad=KR[kind];if(!site)return null;
 // the shrine's own facing first, then turned a quarter, then about-face; stepping back up to 10 m. Houses in the way are cleared (at most maxVictims).
 for(const turn of[0,Math.PI/2,-Math.PI/2,Math.PI])for(const back of[0,2,4,6,8,10]){const rot=site.rot+turn,x=site.x-Math.sin(rot)*back,z=site.z-Math.cos(rot)*back,P={x,z,rot};
  if(others.some(o=>o!==keep&&!o.shrine&&inFP(kind,P,o)))continue;
  const vic=homes.filter(o=>inFP(kind,P,o));if(vic.length>CFG.maxVictims)continue;
  if(ok&&!ok(kind,x,z,rot))continue;
  return{x,z,rot,rad,victims:vic}}
 for(const dd of[10,14,18,24,30,38,46,54,62])for(let q=0;q<12;q++){const an=site.rot+q*PI/6,x=site.x+Math.sin(an)*dd,z=site.z+Math.cos(an)*dd,rot=Math.atan2(site.x-x,site.z-z)+PI,P={x,z,rot};
  if(others.some(o=>o!==keep&&!o.shrine&&inFP(kind,P,o)))continue;const vic=homes.filter(o=>inFP(kind,P,o));if(vic.length>CFG.maxVictims)continue;if(ok&&!ok(kind,x,z,rot))continue;
  return{x,z,rot,rad,victims:vic,moved:dd}}
 return null}
function faithGate(tier,pop,dev){const g=CFG.faith[tier];return!!g&&pop>=g[0]&&dev>=g[1]}

// =====================================================================================================================
// grudges and lines
// =====================================================================================================================
const LINES={
 notice:['They nailed a notice to {house}. {Days}, it says. {Days} to pack a life.','Have you read the notice on {house}? They want it for {new}.','Somebody in the Hearth office drew a line through {house} with a ruler.'],
 mad:['They pulled down {house} for {new}. I was born in the back room.','Every stone of {house} I knew by touch. Now it is rubble for {new}.','I still walk to {house} in the mornings. My feet have not heard the news.','{new}. Lovely name. My kitchen was where its wall is.','Do not ask me about {new}. Ask me about {house}, that was a home.'],
 mild:['I have a bed again. It is not {house}, but it is a bed.','{new} is coming along. I try not to look at it.','I am getting used to it. Slowly. Do not rush me.'],
 calm:['I made my peace with {new}. I still keep the old door key from {house}.','Strange. I miss {house} less than I thought, and more than I say.'],
 movein:['We got the first rooms in {new}. Too many stairs. Good light, though.','Our rooms in {new} look over where {house} stood. I cannot decide if that is kind or cruel.'],
 refuse:['I will not lay one stone of {new}. Find someone whose home it did not eat.','Build {new} without me.'],
 rumour:['They say the {fam} family had only {days} to pack.','Heard they are clearing {house} for {new}. Progress, they call it.','{new} will be grand, and somebody always pays for grand.','The {fam} family are not speaking to the Hearth clerk.'],
 amends:['The Hearth paid the {fam} family something for {house}. Fair, I suppose.','You paid amends to the {fam} family. People noticed.'],
 supper:['There was a farewell supper for {house}. Bread, songs, and a few tears.','Good of you to feed the {fam} family before {house} came down.']};
const fill=(t,o)=>t.replace(/\{(\w+)\}/g,(m,k)=>o[k]!=null?o[k]:m);
function lineFor(m,salt,seed){const set=m.mv?LINES.movein:m.a>=.55?LINES.mad:m.a>=CFG.forgive?LINES.mild:LINES.calm;return fill(set[(hsh(seed||1,m.k,salt|0)*set.length)|0],{house:m.lost,new:m.by})}

// =====================================================================================================================
// the running instance (game or test env)
// =====================================================================================================================
function make(env){
 const E=env,S={plans:[],mem:{},pid:0,tier:0,tierWait:0,cool:0,apts:0,stat:{plans:0,cleared:0,displaced:0,amends:0,supper:0,delays:0,rooms:0,refused:0,forgiven:0,movein:0},log:[]};
 const say=t=>{S.log.push(t);if(S.log.length>40)S.log.shift();try{E.log&&E.log(t)}catch(e){}};
 const day=()=>E.day?E.day():0,seed=()=>E.seed?E.seed():1;
 const live=()=>S.plans.filter(p=>p.st!=='done'&&p.st!=='void');
 const famOf=n=>String(n||'').split(' ').slice(-1)[0]||'old';
 // ---- choose the next plan (one at a time) ----
 function plan(){if(!CFG.on||live().length||S.cool>0)return null;const pop=E.pop();
  const homes=E.homes(),others=E.others();
  // faith first: the shrine grows when the town and its devotion are ready
  if(S.tier<3&&S.tierWait<=0&&E.shrineOpen()&&faithGate(S.tier,pop,E.devotion())&&E.canBuild(true)){
   const keep=S.tier>0?others.find(o=>o.L&&o.L.rdTier===S.tier):null,site=E.faithSiteBase();
   let f=faithSite(site,S.tier+1,homes,others,keep,E.siteOk);
   if(f)return mk({kind:TIER_KIND[S.tier+1],tier:S.tier+1,x:f.x,z:f.z,rot:f.rot,rad:f.rad,victims:f.victims,old:keep?keep.L:null});
   if(!S.faithBlocked){S.faithBlocked=1;say(`The faithful want a ${TIER_WORD[S.tier+1]}, but there is no room for it beside ${E.shrineName()} yet.`)}}
  // apartments: a crowded, busy quarter of small houses while beds run short
  const want=1+Math.floor(pop/CFG.aptPer);
  if(pop>=CFG.aptPop&&S.apts<want&&E.pressure()&&E.canBuild(false)){const c=aptCandidates(homes,others,E.lv).filter(q=>!E.siteOk||E.siteOk('apartment',q.x,q.z,q.rot));if(c.length){const b=c[0];return mk({kind:'apartment',x:b.x,z:b.z,rot:b.rot,rad:CFG.aptRad,victims:b.victims,lv:b.lv})}}
  return null}
 function mk(o){const P=Object.assign({id:++S.pid,st:'notice',left:CFG.notice,d0:day(),delayed:0,did:{},ppl:[],houses:[]},o);
  P.houses=o.victims.map(v=>({key:v.key,name:v.L.name||'a house',x:v.x,z:v.z,door:E.door(v.L)}));delete P.victims;
  P.newName=E.nameFor(P.kind,P);
  // who lives there: people whose home is at one of these doors
  const seen=new Set();for(const h of P.houses)for(const a of E.residents(h)){const k=E.key(a);if(seen.has(k))continue;seen.add(k);P.ppl.push(k);
   const m=S.mem[k]||(S.mem[k]={k,n:a.name,lost:h.name,by:P.newName,pid:P.id,a:0,d0:day(),f:0,mv:0,rf:0,am:[]});Object.assign(m,{lost:h.name,by:P.newName,pid:P.id,f:0,mv:0,rf:0,cl:0});m.a=Math.max(m.a,CFG.angerNotice)}
  P.fam=P.ppl.length?famOf(S.mem[P.ppl[0]].n):famOf(P.houses[0]&&P.houses[0].name);
  S.plans.push(P);S.stat.plans++;S.faithBlocked=0;
  const hn=P.houses.map(h=>h.name).join(', ')||E.shrineName();
  say(`A notice is nailed up at ${hn}: the Hearth will clear ${P.houses.length>1?'them':'it'} in ${P.left} days for ${P.newName}. ${P.ppl.length===0?'Nobody lives there, but the faithful grumble about the noise.':P.ppl.length===1?'One person lives there.':P.ppl.length+' townsfolk live there.'} Read it at the notice post to soften the blow.`);
  E.notice&&E.notice(P,true);E.rumours&&E.rumours();return P}
 // ---- clearing day ----
 function clear(P){P.st='clearing';let n=0;
  for(const h of P.houses){const L=E.lotByKey(h.key);if(L&&E.demolish(L))n++}
  if(P.old)E.demolish(P.old,true);if(P.tier===1)E.hideShrine();
  for(const k of P.ppl){const a=E.agentByKey(k),m=S.mem[k];if(!m)continue;m.a=clamp(m.a+CFG.angerClear,0,1);m.d0=day();m.f=0;m.cl=1;if(a){E.unhome(a);E.deed&&E.deed(a,m)}}
  S.stat.cleared+=n;S.stat.displaced+=P.ppl.length;E.rep&&E.rep('demolish_home',.3*Math.max(1,P.houses.length));
  if(P.ppl.length){const k0=P.ppl[0],m0=S.mem[k0];say(`${P.houses.map(h=>h.name).join(' and ')||'The old '+TIER_WORD[P.tier-1]} ${P.houses.length>1?'come':'comes'} down for ${P.newName}. ${P.ppl.length===1?'One person is':P.ppl.length+' townsfolk are'} displaced; ${m0.n} petitions the Hearth for amends.`)}
  else say(`The old ${TIER_WORD[Math.max(0,(P.tier||1)-1)]} comes down to make way for ${P.newName}.`);
  E.rumours&&E.rumours()}
 function start(P){if(E.rubbleNear(P.x,P.z,P.rad))return false;const L=E.start(P.kind,{x:P.x,z:P.z,rot:P.rot},P);
  if(!L){P.st='void';E.notice&&E.notice(P,false);say(`The ground for ${P.newName} would not take a foundation; the cleared plots go back to ordinary building.`);S.cool=CFG.cooldown;return true}
  L.rdp=P.id;if(P.tier)L.rdTier=P.tier;P.lot=E.lotKey(L);P.st='building';E.claimPlots&&E.claimPlots(P.x,P.z,P.rad);E.notice&&E.notice(P,false);
  say(`Ground is broken for ${P.newName}.`);return true}
 function finish(P,L){P.st='done';S.cool=CFG.cooldown;
  if(P.kind==='apartment'){S.apts++;const doors=E.door(L);let moved=0;for(const k of P.ppl){const a=E.agentByKey(k),m=S.mem[k];if(!a||!m)continue;if(E.rehomeTo(a,L)){m.mv=1;m.a=clamp(m.a-CFG.moveInCut,0,1);moved++}}
   S.stat.movein+=moved;say(`${P.newName} is finished: rooms for ${(CFG.aptBedsAsHalls+1)*6} people.`+(moved?` The ${P.fam} family and the others who lost their homes get the first rooms, and complain about the stairs.`:''))}
  else{S.tier=P.tier;S.tierWait=CFG.faithWait;E.shrineTo&&E.shrineTo(L);say(P.moved?`${P.newName} rises below the old hill shrine, where the ground could hold it. The faithful walk down to it now.`:`${P.newName} stands where the little shrine once was. The bell is louder now.`)}
  E.rumours&&E.rumours()}
 // ---- dawn: plans advance, grudges fade ----
 function dawn(){if(S.cool>0)S.cool--;if(S.tierWait>0)S.tierWait--;
  for(const P of live()){
   if(P.st==='notice'){if(--P.left<=0)clear(P);else E.notice&&E.notice(P,true)}
   else if(P.st==='clearing')start(P);
   else if(P.st==='building'){const L=E.lotByKey(P.lot);if(!L){P.st='void';S.cool=CFG.cooldown}else if(L.done)finish(P,L)}}
  for(const k in S.mem){const m=S.mem[k];if(m.f)continue;m.a=Math.max(0,m.a-CFG.decay);if(m.a<CFG.forgive&&m.cl!==0&&day()-m.d0>=3){m.f=1;S.stat.forgiven++;say(`${m.n} has made peace with losing ${m.lost}, though not forgotten it.`)}}
  if(!live().length)plan();E.rumours&&E.rumours()}
 // ---- the notice card: what the player can do ----
 function options(P){if(!P)return[];const n=P.ppl.length,o=[];
  const amends=Math.max(CFG.amendsMin,CFG.amendsDr*n);
  if(n&&!P.did.amends)o.push({id:'amends',lab:`Pay amends from your purse (${amends} dr to the displaced)`,dr:amends});
  if(n&&!P.did.hearth&&!P.did.amends)o.push({id:'hearth',lab:`Ask the Hearth Fund to pay them (${amends} dr, smaller comfort)`,dr:amends});
  if(n&&!P.did.rooms)o.push({id:'rooms',lab:`Find them rooms with neighbours (free; they squeeze in)`,dr:0});
  if(n&&!P.did.supper)o.push({id:'supper',lab:`Hold a farewell supper (${CFG.supperBase+CFG.supperPer*n} dr for bread and ale)`,dr:CFG.supperBase+CFG.supperPer*n});
  if(P.st==='notice'&&!P.did.delay)o.push({id:'delay',lab:`Buy them ${CFG.delayDawns} more days (${CFG.delayDr} dr to the Hearth)`,dr:CFG.delayDr});
  return o}
 function act(pid,id){const P=S.plans.find(p=>p.id===pid);if(!P)return'That notice has come down.';const op=options(P).find(o=>o.id===id);if(!op)return'That is already done.';
  const cut=k=>{for(const q of P.ppl){const m=S.mem[q];if(m&&!m.f){m.a=clamp(m.a-k,0,1);m.am.push(id)}}};
  if(id==='amends'){const per=Math.ceil(op.dr/Math.max(1,P.ppl.length));let paid=0;for(const k of P.ppl){const a=E.agentByKey(k);if(a)paid+=E.payPerson(a,per)}if(paid<=0)return'Your purse is too light for amends.';cut(CFG.amendsCut);E.rep&&E.rep('gift',1);S.stat.amends++;P.did.amends=1;say(`You pay ${paid} dr in amends to the ${P.fam} family and their neighbours. It does not rebuild ${P.houses[0]?P.houses[0].name:'the house'}, but it helps.`)}
  else if(id==='hearth'){if(!E.hearthPays(op.dr,P))return'The Hearth Fund cannot spare it today.';cut(CFG.hearthCut);S.stat.amends++;P.did.hearth=1;say(`The Hearth Fund pays the ${P.fam} family ${op.dr} dr. They take it, and remember who signed it.`)}
  else if(id==='rooms'){let n=0;for(const k of P.ppl){const a=E.agentByKey(k);if(a&&E.lodge(a))n++}cut(CFG.roomsCut);S.stat.rooms++;P.did.rooms=1;say(`Neighbours take in ${n} of the displaced. Crowded, but nobody sleeps under the sky.`)}
  else if(id==='supper'){if(E.payPlayer(op.dr,'farewell supper')<op.dr)return'Your purse is too light for a supper.';cut(CFG.supperCut);E.rep&&E.rep('festival_host',.5);S.stat.supper++;P.did.supper=1;say(`A farewell supper for ${P.houses[0]?P.houses[0].name:'the old place'}: bread, ale, songs and a few tears.`)}
  else if(id==='delay'){if(!E.hearthGets(op.dr))return'Your purse is too light for a delay.';P.left+=CFG.delayDawns;P.delayed++;cut(CFG.delayCut);S.stat.delays++;P.did.delay=1;say(`You buy the ${P.fam} family ${CFG.delayDawns} more days before ${P.houses[0]?P.houses[0].name:'the old place'} comes down.`)}
  E.rumours&&E.rumours();return S.log[S.log.length-1]}
 // ---- queries for the glue ----
 const memOf=k=>S.mem[k]||null;
 const grudge=k=>{const m=S.mem[k];return m&&!m.f&&m.a>=.3?m:null};
 // refuse: a builder with a fresh grudge will not work on the building that took the home, while others can (never stops the site)
 function refuse(k,L,crewN){const m=grudge(k);if(!m||!L||!L.rdp||L.rdp!==m.pid||m.a<CFG.refuse||(m.a<CFG.refuse+.25&&hsh(seed(),k,'rf')>.5))return false;if(crewN!=null&&crewN<2)return false;
  if(!m.rf){m.rf=1;S.stat.refused++;say(`${m.n} will not lay a stone on ${m.by}, the building that took ${m.lost}.`)}return true}
 function talk(k,salt){const m=S.mem[k];if(!m)return null;if(m.f&&hsh(seed(),k,salt|0,'calm')>.25)return null;if(hsh(seed(),k,salt|0,'t')>CFG.talkChance)return null;return lineFor(m,salt,seed())}
 function rumourLines(){const out=[];const now=day();for(const P of S.plans){if(P.st==='void')continue;const age=now-P.d0;if(P.st==='done'&&age>CFG.rumourDays+20)continue;if(age>CFG.rumourDays+(P.st==='done'?20:30))continue;
   const o={house:P.houses[0]?P.houses[0].name:'the shrine',new:P.newName,fam:P.fam,k:Math.max(1,P.left),Days:(n=>n===1?'One day':n+' days')(P.st==='notice'?Math.max(1,P.left):CFG.notice+(P.delayed||0)*CFG.delayDawns),days:(n=>n===1?'a day':n+' days')(P.st==='notice'?Math.max(1,P.left):CFG.notice+(P.delayed||0)*CFG.delayDawns)};
   const sets=[P.st==='notice'?LINES.notice:LINES.rumour];if(P.did.amends||P.did.hearth)sets.push(LINES.amends);if(P.did.supper)sets.push(LINES.supper);
   for(const set of sets)for(const t of set)out.push({t:fill(t,o),tag:'rd:talk'});
   for(const t of LINES.mad)out.push({t:fill(t,o),tag:'rd:mad'+P.id});for(const t of LINES.refuse)out.push({t:fill(t,o),tag:'rd:near'+P.id})}
  return out}
 function tagsFor(k,near){const t=[],m=S.mem[k];if(m&&!m.f&&m.a>=.55){t.push('rd:mad'+m.pid);if(near===m.pid)t.push('rd:near'+m.pid)}else if(S.plans.some(P=>P.st!=='void'&&day()-P.d0<=CFG.rumourDays))t.push('rd:talk');return t}
 function ledger(){const L=[];for(const P of live())L.push(P.st==='notice'?`${P.newName}: notice up, ${P.left} days to clearing, ${P.ppl.length} to rehome`:P.st==='clearing'?`${P.newName}: rubble being carted away`:`${P.newName}: under construction`);
  const mad=Object.values(S.mem).filter(m=>!m.f&&m.a>=.3).length;if(mad)L.push(`${mad===1?'One person':mad+' townsfolk'} still bitter about losing their homes`);if(S.tier)L.push(`Faith: the ${TIER_WORD[S.tier]} stands`);return L}
 function save(){return{v:1,plans:S.plans.filter(p=>p.st!=='void'||day()-p.d0<40),mem:S.mem,pid:S.pid,tier:S.tier,tierWait:S.tierWait,cool:S.cool,apts:S.apts,stat:S.stat,faithBlocked:S.faithBlocked|0}}
 function load(d){S.plans=[];S.mem={};S.pid=0;S.tier=0;S.tierWait=0;S.cool=0;S.apts=0;if(!d||typeof d!=='object')return;
  if(Array.isArray(d.plans))for(const p of d.plans)if(p&&typeof p.id==='number'&&KINDS.includes(p.kind))S.plans.push(Object.assign({did:{},ppl:[],houses:[]},p));
  if(d.mem&&typeof d.mem==='object')for(const k in d.mem){const m=d.mem[k];if(m&&typeof m.a==='number')S.mem[k]=Object.assign({am:[]},m)}
  S.pid=d.pid|0;S.tier=clamp(d.tier|0,0,3);S.tierWait=d.tierWait|0;S.cool=d.cool|0;S.apts=d.apts|0;S.faithBlocked=d.faithBlocked|0;if(d.stat)Object.assign(S.stat,d.stat)}
 return{S,CFG,plan,dawn,clear,start,finish,options,act,refuse,talk,memOf,grudge,rumourLines,tagsFor,ledger,save,load,live}}
const API={RUN,runs,expand,axisOf,CFG,KR,FP,inFP,KINDS,TIER_KIND,TIER_WORD,NAMES,LINES,hsh,cutI,blueprint,aptCandidates,faithSite,faithGate,lineFor,fill,make};
if(typeof module!=='undefined'&&module.exports)module.exports=API;
return API})();
