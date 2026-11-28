// ---------- the castle on the hill: Crown Works (design: oort-design/castle.md v1.0, recipes: procedural-architecture.md 9A) ----------
// One self-contained module, original procedural geometry only, no Three.js, no day numbers. Adoption: castle.ADOPT.md.
// Inlined in the game closure like temple.js (it declares CASTLE); under node it is module.exports.
//
// What it gives the game:
//   CASTLE.makePlan(env)            the seeded castle plan (about 4 KB JSON): wall, towers, gates, wards, palace, garden, stables, parts, order
//   CASTLE.sitesOf(plan)            every build site (gate, run, tower, hall, ...) with stage, deps, weight and cost, no geometry yet
//   CASTLE.buildSite(plan,id,env)   the brick-by-brick piece stream of one site, in the live piece format (ph 0 to 6, st, ord)
//   CASTLE.ghostOf(plan,site,env)   kit pieces (oort-assets/models/castle/castle.json) that serve ONLY as the ghost target
//   CASTLE.gateOf(stage,S,CS)       state gate of a stage (population, builders, wardens, stone, surplus), never a date
//   CASTLE.lodgeEligible(S)         layer A: the Pale Lodge entry for the foundational roll (castle.md section 2)
//   CASTLE.tick(CS,S,day,envFn)     dawn step: opens stages, picks the next sites by the seeded order, returns actions
//   CASTLE.roster(plan,S)           posts that may be filled now (payroll at most 55 percent of Crown income)
//   CASTLE.install(OORT,ctx)        registers the dawn hook, lot blueprint hook and save section
// Piece scale (9A.1): curtain wall, towers and gatehouses are ashlar blocks 1.0 x 0.5 m, single skin (outer face laid, inner face
// a rendered skin, rubble core one unplaced mass per run, listed in out.fx); every other building is brick 0.5 x 0.25 m, single skin.
const CASTLE=(function(){
const PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos,hyp=Math.hypot,atan2=Math.atan2,max=Math.max,min=Math.min,abs=Math.abs,flr=Math.floor,sqrt=Math.sqrt,rnd1=v=>Math.round(v*10)/10;
const VERSION=1,DR_PER_PIECE=.46,ASHLAR_FACTOR=1.1;
// ---------------- seeded streams (castleSeed = hash(gameSeed,'castle'), streams shape towers gates palace garden order names) ----------------
function h32(s,seed){let h=(seed==null?0x811c9dc5:seed)>>>0;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function mk(seed){let a=seed|0;const f=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.get=()=>a;f.set=v=>{a=v|0};return f}
const rr=(r,a,b)=>a+(b-a)*r(),ri=(r,a,b)=>a+flr(r()*(b-a+1)),pk=(r,a)=>a[flr(r()*a.length)];
function wp(r,w){let t=0;for(const k in w)t+=w[k];let x=r()*t;for(const k in w){x-=w[k];if(x<=0&&w[k]>0)return k}for(const k in w)if(w[k]>0)return k;return null}
const STREAMS=['shape','towers','gates','palace','garden','order','names','opt','stable'];
const streams=seed=>{const o={};for(const n of STREAMS)o[n]=mk(h32(n,seed));return o};
// ---------------- geometry ----------------
const area=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return a/2};
const orient=p=>area(p)<0?p.slice().reverse():p;
const perimOf=p=>{let l=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];l+=hyp(q[0]-p[i][0],q[1]-p[i][1])}return l};
function pip(p,x,z){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c}return c}
function dSeg(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1;let t=((x-a[0])*dx+(z-a[1])*dz)/l2;t=max(0,min(1,t));return hyp(x-a[0]-dx*t,z-a[1]-dz*t)}
const dPoly=(p,x,z)=>{let d=1e9;for(let i=0;i<p.length;i++)d=min(d,dSeg(x,z,p[i],p[(i+1)%p.length]));return d};
const centroid=p=>{let a=0,x=0,z=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length],c=p[i][0]*q[1]-q[0]*p[i][1];a+=c;x+=(p[i][0]+q[0])*c;z+=(p[i][1]+q[1])*c}a*=3;return a?[x/a,z/a]:p[0]};
const scaleP=(p,c,k)=>p.map(q=>[c[0]+(q[0]-c[0])*k,c[1]+(q[1]-c[1])*k]);
const bbox=p=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of p){x0=min(x0,q[0]);x1=max(x1,q[0]);z0=min(z0,q[1]);z1=max(z1,q[1])}return{x0,x1,z0,z1}};
// arclength path (closed or open): at(s) gives [x,z,ux,uz]; outward normal of a positive-area polygon is (uz,-ux)
function path(pts,closed){const n=pts.length,cum=[0];for(let i=1;i<(closed?n+1:n);i++){const a=pts[i-1],b=pts[i%n];cum.push(cum[i-1]+hyp(b[0]-a[0],b[1]-a[1]))}
 const L=cum[cum.length-1],at=s=>{if(closed)s=((s%L)+L)%L;else s=max(0,min(L,s));let lo=0,hi=cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=s)lo=m;else hi=m}
  const a=pts[lo%n],b=pts[(lo+1)%n],l=cum[lo+1]-cum[lo]||1,t=(s-cum[lo])/l;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/l,(b[1]-a[1])/l]};return{pts,closed,L,cum,at}}
const arcD=(a,b,L)=>{const d=abs(a-b)%L;return min(d,L-d)};
// rectangles {x,z,w,d,a} (a = rotation as in the piece format: world x = cx + lx*cos a + lz*sin a, z = cz - lx*sin a + lz*cos a)
const rcor=(r,g=0)=>{const hw=r.w/2+g,hd=r.d/2+g,c=cos(r.a),s=sin(r.a);return[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(q=>[r.x+q[0]*c+q[1]*s,r.z-q[0]*s+q[1]*c])};
function rhit(A,B,gap){const pa=rcor(A,gap/2),pb=rcor(B,gap/2);for(const P of[pa,pb]){for(let i=0;i<2;i++){const e=[P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]];let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const q of pa){const d=q[0]*e[0]+q[1]*e[1];a0=min(a0,d);a1=max(a1,d)}for(const q of pb){const d=q[0]*e[0]+q[1]*e[1];b0=min(b0,d);b1=max(b1,d)}if(a1<b0||b1<a0)return false}}return true}
// ---------------- palette (pale ashlar, blue-grey slate, brass sun-ring, timber) ----------------
const PAL={ash:[0xd8d2c2,0xcec7b5,0xe0dacb,0xc9c2b1],lime:[0xe3dcc8,0xd9d1ba,0xeee7d4],slate:[0x56677a,0x4e5e70,0x607286],tim:0x6b4a2e,tim2:0x7d5f3f,brass:0xc9a24a,dark:0x1d1b24,amber:0xf2c46a,flag:0x9a9484,glass:0xbfe3f2};
const shade=(c,f)=>{const r=min(255,((c>>16)&255)*f)|0,g=min(255,((c>>8)&255)*f)|0,b=min(255,(c&255)*f)|0;return(r<<16)|(g<<8)|b};
// ---------------- environment: the ground the plan is drawn from (the game passes hAt and the path grids) ----------------
const ENV0={seed:20261126,centre:[0,-183],seersTower:[0,-196],excl:[{x:0,z:-196,r:14,in:1}],grotto:[12,-168],minH:36,maxH:45,maxGrade:.22,wind:[0,-1],corridors:[],ramp:[],lodge:null,
 h:()=>40,wear:()=>0,pathTier:()=>0,fall:null,rmax:110};
const mkEnv=e=>{const o=Object.assign({},ENV0,e||{});if(!o.grade)o.grade=(x,z)=>hyp(o.h(x+1.5,z)-o.h(x-1.5,z),o.h(x,z+1.5)-o.h(x,z-1.5))/3;return o};
const corrHit=(env,x,z)=>env.corridors.some(c=>dSeg(x,z,[c[0],c[1]],[c[2],c[3]])<(c[4]||6));
// ---------------- temperaments (castle.md section 4) ----------------
const TEMP={
 martial:{wards:[2,3],tw:[8,11],sq:.4,per:[410,460],opt:[2,5],pal:{hall:.25,court:.1,tower:.45,terrace:.2},gar:{terrace:.2,cloister:.1,knot:.3,wild:.4},merl:'square',hoard:true,hall:1,gs:.7},
 courtly:{wards:[1,2],tw:[6,8],sq:.15,per:[320,390],opt:[2,6],pal:{hall:.3,court:.45,tower:.05,terrace:.2},gar:{terrace:.35,cloister:.2,knot:.3,wild:.15},merl:'swallowtail',hoard:false,hall:1.2,gs:1.3},
 devout:{wards:[1,2],tw:[6,9],sq:.2,per:[290,360],opt:[1,4],pal:{hall:.25,court:.45,tower:.1,terrace:.2},gar:{terrace:.1,cloister:.6,knot:.2,wild:.1},merl:'rounded',hoard:false,hall:1,gs:1},
 frugal:{wards:[1,1],tw:[6,7],sq:.25,per:[240,290],opt:[0,1],pal:{hall:.45,court:.05,tower:.4,terrace:.1},gar:{terrace:0,cloister:.05,knot:.8,wild:.15},merl:'square',hoard:false,hall:.8,gs:.5}};
const NAMES={first:['Ysmeine','Corvane','Auren','Thessaly','Maren','Oriel','Halvard','Isolde','Brannoch','Elowen'],tower:['Sunring','Kestrel','Lantern','Brightwater','Pale Rose','Swallow','Comet','Gauge','Heron','Greenledge'],
 pre:['Crown','Hill','Pale','Starfall','Sunward','High']};
// ---------------- plan: the one drawing made at the survey (stage C1), saved as JSON ----------------
function makePlan(envIn){
 const env=mkEnv(envIn),seed=h32('castle',env.seed>>>0),S=streams(seed),tpk=wp(S.order,{martial:1,courtly:1,devout:1,frugal:.8}),T=TEMP[tpk];
 let[cx,cz]=env.centre;for(const X of env.excl){if(X.in)continue;const dx=cx-X.x,dz=cz-X.z,dl=hyp(dx,dz)||1,need=X.r+14;if(dl<need){cx=X.x+dx/dl*need;cz=X.z+dz/dl*need}}
 const NR=24,ok=(x,z)=>{const h=env.h(x,z);return h>=env.minH&&h<=env.maxH&&env.grade(x,z)<=env.maxGrade};// maxH: the wall stops where the ground climbs above the plateau (the North Ridge), never buried in it
 // 1. wall: 24 rays from the shelf centre, contour of the highest flat ground on each ray, jitter, smooth, scale to the seeded perimeter
 let rad=[],ang=[];
 for(let i=0;i<NR;i++){const a=(i+rr(S.shape,-.3,.3))/NR*TAU;ang.push(a);const dx=sin(a),dz=cos(a);let r=12;while(r<env.rmax&&ok(cx+dx*(r+2),cz+dz*(r+2)))r+=2;
  for(const X of env.excl){if(X.in)continue;const ex=X.x-cx,ez=X.z-cz,b=dx*ex+dz*ez,c=ex*ex+ez*ez-(X.r+4)*(X.r+4),D=b*b-c;if(D>0&&b>0){const t=b-sqrt(D);if(t<r)r=max(10,t)}}rad.push(r+rr(S.shape,-2.5,1))}
 // the Seers' Tower stands INSIDE the wall (Forest 2026-11-27): every ray that passes near it is pushed out to clear its close by 7 m
 const encl=()=>{for(const X of env.excl)if(X.in)for(let i=0;i<NR;i++){const dx=sin(ang[i]),dz=cos(ang[i]),ex=X.x-cx,ez=X.z-cz,b=dx*ex+dz*ez,lat=abs(dx*ez-dz*ex),R=X.r+7;if(lat<R)rad[i]=max(rad[i],b+sqrt(R*R-lat*lat))}};
 const cap=rad.map((r,i)=>r-(env.h(cx+sin(ang[i])*(r+9),cz+cos(ang[i])*(r+9))>env.maxH?4:0));for(let pass=0;pass<2;pass++){rad=rad.map((r,i)=>min(cap[i],.25*rad[(i+NR-1)%NR]+.5*r+.25*rad[(i+1)%NR]));encl()}// smoothing may not push a ray past its own contour, or the wall would climb the ridge
 const mkPoly=()=>rad.map((r,i)=>[cx+sin(ang[i])*r,cz+cos(ang[i])*r]);let poly=mkPoly();const target=rr(S.shape,T.per[0],T.per[1]),per0=perimOf(poly);
 if(per0>target){rad=rad.map(r=>r*target/per0);encl()}poly=orient(mkPoly()).map(q=>[rnd1(q[0]),rnd1(q[1])]);
 const per=perimOf(poly),P=path(poly,true),A0=area(poly),cen=centroid(poly),mr=sqrt(A0/PI);
 // class: Crown (round), Tongue (long), Spur (one lobe), Terraced (stepped relief)
 let sxx=0,szz=0,sxz=0;for(const q of poly){const dx=q[0]-cen[0],dz=q[1]-cen[1];sxx+=dx*dx;szz+=dz*dz;sxz+=dx*dz}
 const tr=sxx+szz,dt=sqrt(max(0,(sxx-szz)*(sxx-szz)/4+sxz*sxz)),l1=tr/2+dt,l2=max(1e-6,tr/2-dt),elong=sqrt(l1/l2),peak=max(...rad)/(rad.reduce((a,b)=>a+b,0)/NR),hs=poly.map(q=>env.h(q[0],q[1])),relief=max(...hs)-min(...hs);
 const cls=relief>7?'terraced':peak>1.65?'spur':elong>1.6?'tongue':'crown';
 const wards=ri(S.shape,T.wards[0],T.wards[1]),wallH=rnd1(rr(S.shape,9,11)),pH=rnd1(rr(S.shape,1.2,1.5)),loopEvery=pk(S.shape,[6,9]);
 const at=s=>P.at(s),outA=q=>atan2(q[3],-q[2]);
 // 2. gates: main on the most worn crossing (top 2 only), Seers' Gate facing the Tower, path and view crossings get gates, postern, sally
 const gates=[],gAdd=(k,s,x)=>{const q=at(s),g=Object.assign({k,s:rnd1(((s%P.L)+P.L)%P.L),x:rnd1(q[0]),z:rnd1(q[1]),a:rnd1(outA(q)*100)/100},x||{});gates.push(g);return g};
 const gFar=(s,d)=>gates.every(g=>arcD(g.s,s,P.L)>=d);
 const sc=[];for(let s=0;s<P.L;s+=1){const q=at(s);sc.push([s,env.wear(q[0],q[1])+max(0,(q[1]-cz))/mr*12])}
 const sorted=sc.slice().sort((a,b)=>b[1]-a[1]),m1=sorted[0],m2=sorted.find(c=>arcD(c[0],m1[0],P.L)>=40)||m1;
 const mainS=(S.gates()<.65?m1:m2)[0];gAdd('main',mainS,{pw:rnd1(rr(S.gates,4,6)),pc:S.gates()<.3?2:1,pt:S.gates()<.5?1:0,ts:S.gates()<.5?-1:1,hw:8.4});
 const ex0=env.excl[0];
 if(ex0&&(ex0.in||S.gates()<.85)){let bs=1e9,bsS=0;for(let s=0;s<P.L;s+=1){const q=at(s),d=hyp(q[0]-ex0.x,q[1]-ex0.z);if(d<bs){bs=d;bsS=s}}if(gFar(bsS,16))gAdd('seers',bsS,{pw:2.8,pc:0,pt:1,hw:5.6})}
 // crossings of tier 2+ paths and view corridors: a wall never cuts them, it gets a gate
 let run0=null;const cross=[];for(let s=0;s<=P.L+1;s+=1){const q=at(s),hit=env.pathTier(q[0],q[1])>=2||corrHit(env,q[0],q[1]);if(hit&&run0==null)run0=s;if((!hit||s>P.L)&&run0!=null){cross.push((run0+s-1)/2);run0=null}}
 for(const c of cross)if(gFar(c,10))gAdd('path',c,{pw:3,pc:0,pt:0,hw:3.4});
 if(S.gates()<.4){const gr=env.grotto;let bs=1e9,bsS=0;for(let s=0;s<P.L;s+=1){const q=at(s),d=hyp(q[0]-gr[0],q[1]-gr[1]);if(d<bs){bs=d;bsS=s}}if(gFar(bsS,14))gAdd('postern',bsS,{pw:1.6,pc:0,pt:1,hw:2.4})}
 const G0=gates.map(g=>Object.assign({},g)),ESS=['palace','hall','kit','garden','bar','qrt','stable'];
 const compose=wards=>{const gates=G0.map(g=>Object.assign({},g));
 // 4. wards: inner polygons scaled about the palace anchor; every inner wall has a gate toward the main gate
 const mg=gates[0],south=[0,1],pcw=[cen[0]-0*mr,cen[1]-.14*mr],TW=env.excl.filter(X=>X.in);let pc=pcw;
 if(TW.length){let bsc=-1e9;const bb0=bbox(poly);for(let x=bb0.x0;x<=bb0.x1;x+=3)for(let z=bb0.z0;z<=bb0.z1;z+=3){if(!pip(poly,x,z))continue;const dp=dPoly(poly,x,z);if(dp<12)continue;let ok2=true,dt=1e9;for(const X of TW){const d=hyp(x-X.x,z-X.z);dt=min(dt,d);if(d<X.r+12)ok2=false}if(!ok2)continue;
   const sc=-hyp(x-cen[0],z-cen[1])+min(dp,20)*.5+min(dt,40)*.15-hyp(x-mg.x,z-mg.z)*.1;if(sc>bsc){bsc=sc;pc=[x,z]}}}
 else for(let k=0;k<30&&!(pip(poly,pc[0],pc[1])&&dPoly(poly,pc[0],pc[1])>14);k++)pc=[pcw[0]+(cen[0]-pcw[0])*k/30,pcw[1]+(cen[1]-pcw[1])*k/30];
 const inner=[];for(let w=1;w<wards;w++){let f=wards===2?.66:w===1?.78:.52;const clr=ip=>ip.every(q=>pip(poly,q[0],q[1]))&&TW.every(X=>!pip(ip,X.x,X.z)&&dPoly(ip,X.x,X.z)>X.r+3);let ip=null;for(let k=0;k<10;k++){ip=scaleP(poly,pc,f);if(clr(ip))break;f*=.88;ip=null}if(ip)inner.push(ip.map(q=>[rnd1(q[0]),rnd1(q[1])]))}
 // lodge yard: the Pale Lodge court, an open outer ward kept free of buildings, with the low first wall of C1
 let lodge=env.lodge?{x:env.lodge[0],z:env.lodge[1],r:13}:null;if(!lodge){const dx=mg.x-pc[0],dz=mg.z-pc[1],dl=hyp(dx,dz)||1;lodge={x:rnd1(mg.x-dx/dl*(14+max(8,min(13,mr*.22)))),z:rnd1(mg.z-dz/dl*(14+max(8,min(13,mr*.22)))),r:rnd1(max(8,min(13,mr*.22)))}}
 lodge.x=rnd1(lodge.x);lodge.z=rnd1(lodge.z);
 const plan={v:VERSION,seed,gs:env.seed>>>0,tp:tpk,cls,per:rnd1(per),wards:1+inner.length,seers:TW.length?{x:TW[0].x,z:TW[0].z,r:TW[0].r,in:1}:null,poly,wallH,pH,thick:2.4,loop:loopEvery,merl:T.merl,hoard:T.hoard&&cls!=='crown'?1:0,
  gates,inner,lodge,pc:[rnd1(pc[0]),rnd1(pc[1])],names:{queen:pk(S.names,NAMES.first),pre:pk(S.names,NAMES.pre)}};
 layoutA(plan,env,S,T);
 // 3. towers: corners first (turn over 25 degrees), then gaps (22 to 46 m apart), count round(per/38)+jitter clamped to the temperament
 const nT=max(T.tw[0],min(T.tw[1],Math.round(per/38)+ri(S.towers,-1,2))),vs=[];
 for(let i=0;i<poly.length;i++){const a=poly[(i+poly.length-1)%poly.length],b=poly[i],c=poly[(i+1)%poly.length],t=abs(atan2((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]),(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])));vs.push([P.cum[i],t])}
 const anch=gates.map(g=>g.s),tp=[];vs.sort((a,b)=>b[1]-a[1]);
 for(const[s,t]of vs){if(tp.length>=nT||t<25*PI/180)break;if(anch.every(a=>arcD(a,s,P.L)>=16)){tp.push(s);anch.push(s)}}
 const gapFill=()=>{while(tp.length<nT){const A=anch.slice().sort((a,b)=>a-b);let bg=0,bi=-1;for(let i=0;i<A.length;i++){const g=((A[(i+1)%A.length]-A[i])%P.L+P.L)%P.L||P.L;if(g>bg){bg=g;bi=i}}if(bg<(tp.length<T.tw[0]?30:44)||bi<0)break;
   const j=rr(S.towers,-4,4),s=A[bi]+bg/2+min(j,bg/2-(tp.length<T.tw[0]?14:22));tp.push(((s%P.L)+P.L)%P.L);anch.push(tp[tp.length-1])}};gapFill();tp.sort((a,b)=>a-b);
 const towers=[];let lastH=0,runK=0,lastK='',lastRoof='';const sqW=T.sq;
 tp.forEach((s,i)=>{const q=at(s);let k=wp(S.towers,{round:.6-sqW*.4,square:.25+sqW*.5,d:.15});if(k===lastK&&runK>=2)k=k==='round'?'square':'round';runK=k===lastK?runK+1:1;lastK=k;
  let h=rnd1(rr(S.towers,14,20));if(abs(h-lastH)<.8)h=rnd1(h<17?h+1.5:h-1.5);lastH=h;
  const pool=k==='round'?['cone','dome','flat','cone']:k==='square'?['hip','flat','hip']:['cone','flat','hip'];let roof=pk(S.towers,pool);if(roof===lastRoof)roof=pk(S.towers,pool.filter(x=>x!==lastRoof).concat(['flat']));lastRoof=roof;
  const t={s:rnd1(s),x:rnd1(q[0]),z:rnd1(q[1]),a:rnd1(outA(q)*100)/100,k,h,roof,hw:0};if(k==='round'){t.r=rnd1(rr(S.towers,3.5,5));t.hw=t.r}else if(k==='square'){t.w=rnd1(rr(S.towers,7,9));t.hw=t.w/2}else{t.r=4.2;t.hw=4.2}
  if(S.towers()<.3)t.mach=1;if(S.towers()<.3)t.stair=1;towers.push(t)});
 {const N=towers.length,POOL={round:['cone','dome','flat'],square:['hip','flat'],d:['cone','flat','hip']},reshape=(t,k)=>{t.k=k;delete t.r;delete t.w;if(k==='round'){t.r=rnd1(rr(S.towers,3.5,5));t.hw=t.r}else if(k==='square'){t.w=rnd1(rr(S.towers,7,9));t.hw=t.w/2}else{t.r=4.2;t.hw=4.2}t.roof=POOL[k][0]};
  for(let pass=0;pass<4;pass++)for(let i=0;i<N&&N>2;i++){const a=towers[(i+N-1)%N],b=towers[i],c=towers[(i+1)%N];
   if(b.k===a.k&&b.k===c.k){reshape(b,b.k==='round'?'square':'round')}
   if(b.roof===a.roof||b.roof===c.roof){const ok=POOL[b.k].filter(r=>r!==a.roof&&r!==c.roof);if(ok.length)b.roof=ok[0];else{reshape(b,b.k==='round'?'d':'round');const ok2=POOL[b.k].filter(r=>r!==a.roof&&r!==c.roof);b.roof=ok2[0]||POOL[b.k][0]}}
   if(abs(b.h-a.h)<.8||abs(b.h-c.h)<.8){let h=b.h+1.4;if(h>20)h=b.h-1.4;if(abs(h-a.h)<.8||abs(h-c.h)<.8)h=b.h<17?b.h+2.6:b.h-2.6;b.h=rnd1(max(14,min(20.5,h)))}}}
 // runs: between consecutive anchors, split to at most 46 m, one small site each
 const an=[];gates.forEach((g,i)=>an.push({s:g.s,hw:g.hw,id:'gate.'+(g.k==='path'?'path'+i:g.k)}));towers.forEach((t,i)=>an.push({s:t.s,hw:t.hw,id:'twr.'+i}));an.sort((a,b)=>a.s-b.s);
 const runs=[];an.forEach((a,i)=>{const b=an[(i+1)%an.length],s0=a.s+a.hw,s1=b.s-b.hw+(i===an.length-1?P.L:0),len=s1-s0;if(len<2)return;const n=Math.ceil(len/46);for(let k=0;k<n;k++)runs.push([rnd1(s0+len*k/n),rnd1(s0+len*(k+1)/n),a.id,b.id])});
 plan.towers=towers;plan.runs=runs;layoutB(plan,env,S,T);delete plan.avoid;delete plan.prot;
 return plan};
 let plan=compose(wards);for(let w=wards-1;w>=1&&plan.miss.some(m=>ESS.includes(m));w--)plan=compose(w);
 plan.cnt=countAll(plan,env);plan.est=estimate(plan);
 return plan}
// pieces of each site are counted once at the survey, so the gates and the cost lines never need the geometry again
function countAll(plan,env){const c={};for(const s of sitesOf(plan)){const b=buildSite(plan,s.id,env);c[s.id]=b.count}return c}
function estimate(plan){const e={};for(const s of sitesOf(plan))e[s.st]=(e[s.st]||0)+plan.cnt[s.id];e.total=0;for(const k in e)if(k!=='total')e.total+=e[k];return e}
// ---------------- layout A: wards, palace and the stable yard (before the towers, because the yard may need a sally port) ----------------
const toW=(c,lx,lz,a)=>[c[0]+lx*cos(a)+lz*sin(a),c[1]-lx*sin(a)+lz*cos(a)];
const wardOf=(plan,x,z)=>{let k=0;for(const ip of plan.inner)if(pip(ip,x,z))k++;return k};
const rectIn=(plan,r,ward,poly,gap)=>{const cs=rcor(r,gap||0);for(const c of cs)if(!pip(poly,c[0],c[1])||dPoly(poly,c[0],c[1])<2)return false;
 for(const ip of plan.inner)for(const c of cs)if(dPoly(ip,c[0],c[1])<2)return false;
 const w0=wardOf(plan,cs[0][0],cs[0][1]);return cs.every(c=>wardOf(plan,c[0],c[1])===w0)&&(ward==null||w0===ward)};
function placeRect(plan,env,r,avoid,w,d,a,ward,score,rots){const poly=plan.poly,bb=bbox(poly),R0=rots==='fix'?[a]:[a,a+PI/2],st=2.5,jx=rr(r,0,st),jz=rr(r,0,st);let best=null,bs=-1e9;
 for(let pass=0;pass<3&&!best;pass++){const gap=pass?1:2;
  for(const ra of R0)for(let x=bb.x0+jx;x<bb.x1;x+=st)for(let z=bb.z0+jz;z<bb.z1;z+=st){const R={x,z,w,d,a:ra};if(!pip(poly,x,z))continue;if(!rectIn(plan,R,pass===2?null:ward,poly))continue;if(avoid.some(v=>rhit(R,v,gap)))continue;
   const sc=score(x,z)+rr(r,0,2);if(sc>bs){bs=sc;best=R}}}
 if(best)avoid.push(best);return best}
function placeS(plan,env,r,avoid,w,d,a,ward,score,rots){for(const k of[1,.8,.66,.5]){const R=placeRect(plan,env,r,avoid,Math.round(w*k),Math.round(d*k),a,ward,score,rots);if(R)return R}return null}
const flatPad=(env,R,gmax,hmax)=>{let lo=1e9,hi=-1e9;for(const f of[[0,0],[-.45,-.45],[.45,-.45],[.45,.45],[-.45,.45],[0,.45],[0,-.45],[.45,0],[-.45,0]]){const p=toW([R.x,R.z],f[0]*R.w,f[1]*R.d,R.a);if(env.grade(p[0],p[1])>gmax)return false;const h=env.h(p[0],p[1]);lo=min(lo,h);hi=max(hi,h)}return hi-lo<=hmax};
function layoutA(plan,env,S,T){
 const poly=plan.poly,P=path(poly,true),gates=plan.gates,pc=plan.pc,avoid=[],bl=[];plan.bl=bl;plan.miss=[];for(const X of env.excl)if(X.in)avoid.push({x:X.x,z:X.z,w:X.r*2,d:X.r*2,a:0});
 const fall=env.fall?env.fall(pc[0],pc[1]):0,prot=fall+rr(S.palace,-.26,.26),inw=plan.inner.length;
 // palace style: weights from the temperament, terrace only on a wide shelf
 const A0=area(poly),ps=wp(S.palace,Object.assign({},T.pal,{terrace:(plan.cls==='tongue'||plan.cls==='spur')&&A0>6500?T.pal.terrace:0,court:A0>7500?T.pal.court:0}));
 const cw=rnd1(rr(S.palace,14,max(14,min(22,A0/600)))),wl=ri(S.palace,12,max(12,min(26,flr(A0/330)))),pal={st:ps,a:rnd1(prot*100)/100,rf:S.palace()<.5?'h':'g',dome:S.palace()<.2?1:0,spires:ri(S.palace,0,3),balc:ri(S.palace,0,4),cw,wl,dow:S.palace()<.3?1:0};
 const dims=ps==='hall'?[20+cw,wl+5]:ps==='court'?[36,36]:ps==='tower'?[14,22]:[16,34];
 const pR=placeRect(plan,env,S.palace,avoid,dims[0],dims[1],prot,inw?inw:null,(x,z)=>-hyp(x-pc[0],z-pc[1]),'fix');
 if(!pR){plan.miss.push('palace');pal.x=pc[0];pal.z=pc[1]}else{pal.x=rnd1(pR.x);pal.z=rnd1(pR.z)}pal.w=dims[0];pal.d=dims[1];plan.palace=pal;
 // the Lodge yard (open outer ward) is placed after the palace: on the gate-to-palace line, as near the gate as fits, never over the palace
 {const L0=plan.lodge,mg=gates[0],dx=pal.x-mg.x,dz=pal.z-mg.z,dl=hyp(dx,dz)||1;let placed=false;
  for(let r0=L0.r;r0>=6&&!placed;r0-=1.5)for(let off=14+r0;off>=r0+4&&!placed;off-=2){const x=mg.x+dx/dl*off,z=mg.z+dz/dl*off,Rl={x,z,w:r0*2,d:r0*2,a:0};
   if(!rcor(Rl,0).every(c=>pip(poly,c[0],c[1])&&dPoly(poly,c[0],c[1])>1.5))continue;if(pR&&rhit(Rl,pR,3))continue;L0.x=rnd1(x);L0.z=rnd1(z);L0.r=rnd1(r0);placed=true}
  avoid.push({x:L0.x,z:L0.z,w:L0.r*2,d:L0.r*2,a:0})}
 // stable yard outside the wall: 40 x 25 flat pad, downwind of the palace (flank or rear arc), 30 to 60 m from a gate, off the view corridors
 const wd=env.wind,wlen=hyp(wd[0],wd[1])||1,W=[wd[0]/wlen,wd[1]/wlen],lvl=[[70,.12,2.5],[80,.18,4],[100,.3,7],[100,9,99]];let st=null;
 for(let li=0;li<lvl.length&&!st;li++){const[lim,gmax,hmax]=lvl[li];let bs=-1e9;
  for(let s=0;s<P.L;s+=3){const q=P.at(s),nx=q[3],nz=-q[2],Y=[q[0]+nx*(1.2+3+12.5),q[1]+nz*(1.2+3+12.5)],R={x:Y[0],z:Y[1],w:40,d:25,a:0};
   R.a=atan2(-q[3],q[2]);if(pip(poly,Y[0],Y[1]))continue;if(rcor(R,2).some(c=>pip(poly,c[0],c[1])||dPoly(poly,c[0],c[1])<2.5))continue;
   const bx=Y[0]-pal.x,bz=Y[1]-pal.z,bd=hyp(bx,bz)||1,ca=(bx*W[0]+bz*W[1])/bd,bear=Math.acos(max(-1,min(1,ca)))*180/PI;if(bear>lim)continue;
   if(corrHit(env,Y[0],Y[1])||env.excl.some(X=>hyp(Y[0]-X.x,Y[1]-X.z)<X.r+22))continue;if(!flatPad(env,R,gmax,hmax))continue;
   let ramp=0;for(const r of env.ramp)ramp=max(ramp,30-hyp(r[0]-Y[0],r[1]-Y[1]));
   let gOpt=null,gd=1e9;for(const g of gates){const d=hyp(g.x-Y[0],g.z-Y[1]);if(d>=30&&d<=38&&abs(d-34)<gd){gd=abs(d-34);gOpt=g}}
   const sc=-bear*.4+ramp*.3+(gOpt?8:0)+rr(S.stable,0,4);if(sc>bs){bs=sc;st={R,s,gOpt,bear,lvl:li}}}}
 if(st){let g=st.gOpt,sally=null;
  if(!g){const s0=st.s;let bd=1e9;for(let off=16;off<=70;off+=2)for(const sg of[1,-1]){const s=((s0+sg*off)%P.L+P.L)%P.L,q=P.at(s),d=hyp(q[0]-st.R.x,q[1]-st.R.z),dd=d<30?30-d:d>34?d-34:0;
     if(gates.every(x=>arcD(x.s,s,P.L)>=10)&&(plan.towers||[]).every(t=>arcD(t.s,s,P.L)>=t.hw+4)&&d>=30&&d<=60&&dd<bd){bd=dd;sally={s,q}}}
   if(sally){const q=sally.q;g={k:'sally',s:rnd1(sally.s),x:rnd1(q[0]),z:rnd1(q[1]),a:rnd1(atan2(q[3],-q[2])*100)/100,pw:2.4,pc:0,pt:0,hw:3};gates.push(g)}}
  plan.stable={x:rnd1(st.R.x),z:rnd1(st.R.z),a:rnd1(st.R.a*100)/100,w:40,d:25,n:ri(S.stable,6,16),gate:g?g.k+(g.k==='path'?gates.indexOf(g):''):null,bear:rnd1(st.bear),lvl:st.lvl,lk:g?rnd1(hyp(g.x-st.R.x,g.z-st.R.z)):null};
  avoid.push({x:st.R.x,z:st.R.z,w:1,d:1,a:0})}
 else plan.miss.push('stable');
 plan.avoid=avoid;plan.prot=prot}
// ---------------- layout B: hall, kitchens, quarters, chapel, garden, optional parts, order (after the towers) ----------------
const OPT=[
 {id:'cellar',nm:'Cellars and cell block',c:.6,w:14,d:8,H:3.5,k:'cell',ward:null,on:'bar'},
 {id:'tilt',nm:'Tiltyard',c:.35,w:60,d:14,H:1.4,k:'rails',out:1},
 {id:'ice',nm:'Ice-house',c:.45,w:9,d:9,H:4,k:'dome',ward:null},
 {id:'mews',nm:'Mews and falconry',c:.3,w:9,d:6,H:3.5,k:'frame',ward:null},
 {id:'glass',nm:'Glasshouse',c:.25,w:12,d:5,H:3.5,k:'frame',ward:null,need:'artificer',gl:1},
 {id:'bell',nm:'Bell turret',c:.25,w:5,d:5,H:12,k:'box',rf:'h',fl:3,ward:null,need:'artificer'},
 {id:'comet',nm:'Comet terrace',c:.3,w:11,d:8,H:1.2,k:'terr',ward:null},
 {id:'queen',nm:"Queen's Terrace",c:.5,w:18,d:6,H:1.6,k:'terr',ward:null,sea:1},
 {id:'granary',nm:'Granary store',c:.35,w:10,d:8,H:5,k:'box',rf:'g',fl:1,ward:0}];
function layoutB(plan,env,S,T){
 const poly=plan.poly,pal=plan.palace,bl=plan.bl,avoid=plan.avoid,P=path(poly,true),pc=[pal.x,pal.z],prot=plan.prot,mg=plan.gates[0],inw=plan.inner.length,miss=plan.miss;
 const st=plan.stable,stg=st&&st.gate?plan.gates.find(g=>g.k+(g.k==='path'?plan.gates.indexOf(g):'')===st.gate):null;
 const add=(o,pl)=>{if(!pl){miss.push(o.id);return null}o.x=rnd1(pl.x);o.z=rnd1(pl.z);if(pl.w){o.w=pl.w;o.d=pl.d}o.a=rnd1((pl.a!==undefined?pl.a:o.a)*100)/100;bl.push(o);return o};
 const near=(x,z)=>(px,pz)=>-hyp(px-x,pz-z);
 const wd=null;
 // palace sub-buildings in the palace frame (+z the front, toward the fall line)
 const PB=[],pAdd=(id,nm,lx,lz,w,d,H,fl,rf,dr,x)=>{const p=toW([pal.x,pal.z],lx,lz,pal.a);PB.push(Object.assign({id,nm,k:'box',x:rnd1(p[0]),z:rnd1(p[1]),a:pal.a,w,d,H,fl,rf,dr,st:'C5'},x||{}))};
 if(pal.st==='hall'){const cw=pal.cw,wl=pal.wl;pAdd('pal.w','West wing',-(cw/2+5),0,10,wl,7.5,2,pal.rf,1,{lg:1});pAdd('pal.e','East wing',cw/2+5,0,10,wl,7.5,2,pal.rf,3);pAdd('pal.g','Link gallery',0,-wl/2+1.5,cw,3,5,1,'f',2,{dp:'pal.w'});pAdd('pal.t','Treasury',0,-wl/2-2.5,6,5,4,1,'f',2,{dp:'pal.g',tr:1})}
 else if(pal.st==='court'){pAdd('pal.n','North range',0,-13.5,36,9,7,2,pal.rf,2);pAdd('pal.s','South range',0,13.5,36,9,7,2,pal.rf,0,{dp:'pal.w'});pAdd('pal.w','West range',-13.5,0,9,18,7,2,pal.rf,1,{lg:1});pAdd('pal.e','East range',13.5,0,9,18,7,2,pal.rf,3,{dp:'pal.w'});pAdd('pal.a','Cloister arcade',0,0,18,18,3,1,'f',2,{k:'arc',dp:'pal.w'});pAdd('pal.t','Treasury',0,-19.5,6,5,4,1,'f',2,{dp:'pal.n',tr:1})}
 else if(pal.st==='tower'){pAdd('pal.k','Donjon',0,-3,14,14,24,6,pal.rf,2,{lg:1});pAdd('pal.p','Passage to the hall',0,8.5,6,3,4,1,'f',2,{dp:'pal.k'});pAdd('pal.t','Treasury vault',0,-12,6,5,4,1,'f',2,{dp:'pal.k',tr:1})}
 else{pAdd('pal.l','Lower hall',0,12,14,9,7,2,pal.rf,2);pAdd('pal.m','Middle hall',0,0,14,9,7,2,pal.rf,2,{lg:1,dp:'pal.l'});pAdd('pal.u','Upper hall',0,-12,14,9,7,2,pal.rf,2,{dp:'pal.m'});pAdd('pal.t','Terrace stairs and sea balcony',0,19,16,4,2,1,'f',2,{k:'terr',dp:'pal.l'});pAdd('pal.v','Treasury',0,-18,6,5,4,1,'f',2,{dp:'pal.u',tr:1})}
 for(const b of PB)bl.push(b);
 // garden: the sheltered, sea-view (south) side, never on the stable side
 const gt=wp(S.garden,T.gar),gk=area(poly)<7000?.8:1,GD={terrace:[26,20],cloister:[20,20],knot:[26,22],wild:[30,24]},gd=GD[gt].map(v=>Math.round(v*gk));plan.garden={t:gt,w:gd[0],d:gd[1]};
 const stB=st?[st.x-pal.x,st.z-pal.z]:[0,-1],stL=hyp(stB[0],stB[1])||1;
 if(gt==='cloister'&&pal.st==='court'){plan.garden.x=pal.x;plan.garden.z=pal.z;plan.garden.a=pal.a;plan.garden.w=18;plan.garden.d=18}
 else{const ga=prot,R=placeS(plan,env,S.garden,avoid,gd[0],gd[1],ga,wd,(x,z)=>(z-pal.z)*.5-((x-pal.x)*stB[0]+(z-pal.z)*stB[1])/stL*.6-abs(hyp(x-pal.x,z-pal.z)-30)*.4,0);
  if(R){plan.garden.x=rnd1(R.x);plan.garden.z=rnd1(R.z);plan.garden.w=R.w;plan.garden.d=R.d;plan.garden.a=rnd1(R.a*100)/100}else{miss.push('garden');plan.garden.x=pal.x;plan.garden.z=pal.z-20;plan.garden.a=ga}}
 // essentials and recommended parts
 const hall=add({id:'hall',nm:'Great Hall',k:'box',w:24,d:11,H:9,fl:1,rf:'g',st:'C3',dr:2,a:0,hall:1},placeS(plan,env,S.palace,avoid,24,11,pal.a,wd,(x,z)=>-abs(hyp(x-pal.x,z-pal.z)-(max(pal.w,pal.d)/2+14)),0));
  const hx=hall?hall.x:pal.x,hz=hall?hall.z:pal.z;
 const kit=add({id:'kit',nm:'Kitchens and larder',k:'box',w:14,d:10,H:6,fl:1,rf:'g',st:'C3',dr:2,a:pal.a,stk:3,dp:'hall'},placeS(plan,env,S.palace,avoid,14,10,pal.a,wd,near(hx,hz),0));
 const kx=kit?kit.x:hx,kz=kit?kit.z:hz;
 add({id:'cis',nm:'Cistern',k:'cis',w:6,d:6,H:4,fl:1,rf:'f',st:'C3',dr:2,a:0,dp:'kit'},placeS(plan,env,S.palace,avoid,6,6,0,wd,near(kx,kz),0));
 add({id:'bar',nm:'Barracks and armoury',k:'box',w:24,d:9,H:7,fl:2,rf:'g',st:'C4',dr:2,a:0,stk:2},placeS(plan,env,S.palace,avoid,24,9,pal.a,0,near(mg.x,mg.z),0));
  const qx=stg?stg.x:mg.x,qz=stg?stg.z:mg.z;
 add({id:'qrt',nm:"Knights' quarters",k:'box',w:14,d:9,H:7,fl:2,rf:'g',st:'C4',dr:2,a:pal.a,stk:1,dp:'bar'},placeS(plan,env,S.palace,avoid,14,9,pal.a,0,near(qx,qz),0));
 const chD=plan.tp==='devout'||S.palace()<.7;
 if(chD){const rd=plan.tp==='devout'&&S.palace()<.5;add({id:'chp',nm:rd?'Starfall rotunda':'Chapel',k:rd?'dome':'box',w:rd?10:12,d:rd?10:8,H:rd?5:6,fl:1,rf:'g',st:'C5',dr:2,a:pal.a,dp:'hall'},placeS(plan,env,S.palace,avoid,rd?10:12,rd?10:8,pal.a,wd,near(pal.x,pal.z),0))}
 if(S.palace()<.85){const ref=plan.gates.find(g=>g.k==='seers')||mg;add({id:'pet',nm:'Petition hall',k:'box',w:14,d:9,H:5,fl:1,rf:'g',st:'C5',dr:2,a:pal.a,dp:'bar'},placeS(plan,env,S.palace,avoid,14,9,pal.a,0,near(ref.x,ref.z),0))}
 if(pal.dow)add({id:'dow',nm:'Dower House',k:'box',w:12,d:8,H:6,fl:2,rf:pal.rf,st:'C5',dr:2,a:pal.a,stk:1,dp:PB[0].id,lg:1},placeS(plan,env,S.palace,avoid,12,8,pal.a,wd,near(pal.x,pal.z),0));
 // banner mast on the highest corner of the palace (shows when the Queen is in residence)
 bl.push({id:'mast',nm:'Banner mast',k:'mast',x:rnd1(pal.x),z:rnd1(pal.z),a:0,w:1,d:1,H:14,st:'C5',dp:'pal.'+(pal.st==='hall'?'w':pal.st==='court'?'n':pal.st==='tower'?'k':'l')});
 // optional parts (castle.md section 3): 0 to 6 by temperament and shelf size, drawn once at the survey
 const nOpt=ri(S.opt,T.opt[0],T.opt[1])+(plan.per>360?1:0),cand=OPT.map(o=>({o,w:o.c*(plan.tp==='courtly'&&o.gl?1.5:1)*(plan.tp==='martial'&&(o.id==='tilt'||o.id==='cellar')?1.6:1)*(plan.tp==='devout'&&o.id==='comet'?1.5:1)})).sort((a,b)=>b.w*S.opt()-a.w*S.opt());
 let nn=0;const opts=[];for(const c of cand){if(nn>=nOpt)break;if(S.opt()<min(.95,c.w+.15)){opts.push(c.o);nn++}}
 for(const o of opts){const base={id:o.id,nm:o.nm,k:o.k,w:o.w,d:o.d,H:o.H,fl:o.fl||1,rf:o.rf||'f',st:'C7',dr:2,a:0,need:o.need||null,gl:o.gl||0,sea:o.sea||0};
  if(o.on){const b=bl.find(x=>x.id===o.on);if(b){base.dp=b.id;add(Object.assign(base,{a:b.a}),{x:b.x,z:b.z})}continue}
  if(o.out){const q=outsideStrip(plan,env,S,o.w,o.d,avoid);add(base,q&&{x:q.x,z:q.z});if(q)base.a=rnd1(q.a*100)/100;continue}
  const sc=o.sea?(x,z)=>(z-cz0(plan))*.8-abs(dPoly(poly,x,z)-6):near(pal.x,pal.z);const pl=placeS(plan,env,S.opt,avoid,o.w,o.d,pal.a,o.ward===undefined?null:o.ward,sc,0);add(base,pl)}
 if(plan.gates.some(g=>g.k==='postern'))plan.postern=1;
 // order: a seeded mode for the wall runs (gate outward, hill side first, sea side first) and the weights draw (castle.md section 4)
 plan.ord={mode:wp(S.order,{gate:1,hill:1,sea:1}),stream:h32('order',plan.seed)}}
const cz0=plan=>centroid(plan.poly)[1];
function outsideStrip(plan,env,S,w,d,avoid){const poly=plan.poly,P=path(poly,true);let best=null,bs=-1e9;
 for(const[gm,hm]of[[.2,3],[.35,6],[9,99]]){if(best)break;for(let s=0;s<P.L;s+=4){const q=P.at(s),nx=q[3],nz=-q[2],Y=[q[0]+nx*(1.2+4+d/2),q[1]+nz*(1.2+4+d/2)],R={x:Y[0],z:Y[1],w,d,a:atan2(-q[3],q[2])};
  if(rcor(R,2).some(c=>pip(poly,c[0],c[1])||dPoly(poly,c[0],c[1])<2.5)||avoid.some(v=>rhit(R,v,3)))continue;if(corrHit(env,Y[0],Y[1])||env.excl.some(X=>hyp(Y[0]-X.x,Y[1]-X.z)<X.r+12))continue;if(!flatPad(env,R,gm,hm))continue;
  const gd=min(...plan.gates.map(g=>hyp(g.x-Y[0],g.z-Y[1])));if(gd>70)continue;const sc=-gd*.1+rr(S.opt,0,3);if(sc>bs){bs=sc;best=R}}}
 if(best)avoid.push(best);return best}
// ---------------- the piece builder: ashlar courses along a path, brick boxes, towers, gates, gardens, the stable yard ----------------
// Pieces are the live format {ph,x,y,z,sx,sy,sz,c,ry,rx,rz,g,h} plus st (stage) and ord. ph: 0 foundation, 1 scaffold (sc), 2 walls,
// 3 trim, 4 roof, 5 finish (g), 6 strike. World coordinates, no lot rotation, so a site is placed with L.rot 0 at L.x L.z.
const qy=(v,ch)=>flr(v/ch+1e-6)*ch;
function kit(plan,env,id){
 const R=mk(h32(id,plan.seed)),ps=[],fin=[],fx=[],hh=env.h;let nsc=0,ord=0,stg='';const ST=(s)=>{stg=s;ord++};
 const A=(arr,ph,x,y,z,sx,sy,sz,c,ry=0,rx=0,rz=0,g=0,h=0)=>{const p={ph,x,y,z,sx,sy,sz,c,ry,rx,rz,g,h,st:stg,ord};arr.push(p);return p};
 const tone=(o,c,k)=>{const f=((Math.imul(c*7919+k*104729+(o.sd|0),2654435761)>>>0)/4294967296);return shade(o.pal[flr(f*o.pal.length)%o.pal.length],(o.tint||1)*(c%6===5?.94:1)*(.95+f*.1))};
 // ashlar or brick courses c0..c1 along a path. visible face on the path line (normal out*(uz,-ux)), block depth behind it.
 // o: P path, out, bl block length, ch course height, sz depth, off, ph, yc fixed base or null (follows the ground), holes [{s0,s1,c0,c1}], pal, tint, sd
 function lay(o,c0,c1){const P=o.P,L=P.L,nb=max(1,Math.round(L/o.bl)),bl=L/nb;
  for(let c=c0;c<c1;c++){const half=(c&1)?.5:0,bnd=[];
   if(P.closed){for(let j=0;j<=nb;j++)bnd.push((j+half)*bl)}else{bnd.push(0);for(let j=0;j<=nb;j++){const s=(j+half)*bl;if(s>.05&&s<L-.05)bnd.push(s)}bnd.push(L)}
   for(let j=0;j<bnd.length-1;j++){const s0=bnd[j],s1=bnd[j+1],l=s1-s0;if(l<.08)continue;const sm=(s0+s1)/2;
    if(o.holes){let hit=false;for(const h of o.holes){const m=P.closed?((sm%L)+L)%L:sm;if(c>=h.c0&&c<h.c1&&m>h.s0&&m<h.s1){hit=true;break}}if(hit)continue}
    const q=P.at(sm),nx=o.out*q[3],nz=-o.out*q[2],cell=flr((((sm%L)+L)%L)/bl);let by=o.yc;
    if(by==null){const a=P.at(cell*bl),b=P.at((cell+1)*bl);by=qy(min(hh(a[0],a[1]),hh(b[0],b[1]))-.3,o.ch)}
    A(ps,o.ph||2,q[0]+nx*o.off,by+(c+.5)*o.ch,q[1]+nz*o.off,max(.1,l-.03),o.ch-.03,o.sz,tone(o,c,cell),atan2(-q[3],q[2]))}}}
 // scaffold level lv: posts every 2.4 m on a path offset outward, two plank rails, a brace every third bay (the live scaffold format)
 function scaf(P,out,off,lv,FH,yc){const y0=lv*FH,n=max(2,Math.round(P.L/2.4)),S=(...q)=>{const p=A(ps,1,...q);p.sc=1;p.sl=2*lv;nsc++};
  for(let k=0;k<(P.closed?n:n+1);k++){const s=k*P.L/n,q=P.at(s),n2=P.at(((s+P.L/n)>P.L&&!P.closed)?P.L:s+P.L/n),x=q[0]+out*q[3]*off,z=q[1]-out*q[2]*off,x2=n2[0]+out*n2[3]*off,z2=n2[1]-out*n2[2]*off,gy=yc!=null?yc:qy(hh(q[0],q[1])-.3,.5);
   S(x,gy+y0+FH/2,z,.13,FH,.13,PAL.tim);if(k<n||P.closed){const dx=x2-x,dz=z2-z,l=hyp(dx,dz)||1,an=atan2(-dz,dx),mx=(x+x2)/2,mz=(z+z2)/2;
    S(mx,gy+y0+FH-.2,mz,l+.1,.07,.8,PAL.tim2,an);S(mx,gy+y0+FH/2-.2,mz,l+.1,.07,.8,PAL.tim2,an);if(k%3===0)S(mx,gy+y0+FH/2,mz,hyp(l,3),.07,.07,PAL.tim,an,0,atan2(3,l))}}}
 const strike=()=>{ST('strike');const n=Math.ceil(nsc/2),s0=siteById(plan,id)||{x:plan.poly[0][0],z:plan.poly[0][1]};for(let k=0;k<n;k++)A(fin,6,s0.x+k*.01,hh(s0.x,s0.z)+1,s0.z,.5,.3,.3,PAL.tim).strike=1};
 const sub=(P,s0,s1)=>{const pts=[P.at(s0)],L=P.L;let a=s0,b=s1;for(let i=0;i<P.pts.length*2;i++){const cs=P.cum[i%P.pts.length]+(i>=P.pts.length?L:0);if(cs>a+.05&&cs<b-.05)pts.push(P.pts[i%P.pts.length])}pts.push(P.at(s1));return pts.map(q=>[q[0],q[1]])};
 const circ=(cx,cz,r,n,a0=0,a1=TAU)=>{const o=[];for(let k=0;k<n;k++){const an=a0+(a1-a0)*k/n;o.push([cx+sin(an)*r,cz+cos(an)*r])}return o};
 const ground=(pts)=>{let lo=1e9,hi=-1e9;for(const q of pts){const h=hh(q[0],q[1]);lo=min(lo,h);hi=max(hi,h)}return[lo,hi]};
 const mer=(x,y,z,ry,c)=>A(fin,5,x,y,z,1,.9,.6,c||PAL.ash[0],ry,0,0,1);
 const AS=plan.ash||PAL.ash,ashO=(P,out,off,extra)=>Object.assign({P,out,off,bl:1,ch:.5,sz:.5,ph:2,yc:null,pal:AS,tint:rr(R,.95,1.04),sd:h32(id,5)},extra||{});
 // roofs: cone, dome, gable and hip tile rows in the live format (ph 4)
 const cone=(cx,cz,r,y0,h,col)=>{const sl=hyp(r,h),m=max(3,Math.round(sl/.8)),tl=atan2(r,h);for(let j=0;j<m;j++){const f=(j+.5)/m,rr2=r*(1-f)+.05,n=max(4,Math.round(TAU*rr2/.8)),len=TAU*rr2/n;for(let k=0;k<n;k++){const an=(k+(j%2)*.5)/n*TAU;A(ps,4,cx+sin(an)*rr2,y0+h*f,cz+cos(an)*rr2,len*1.08,sl/m*1.14,.14,col,an,-tl)}}A(ps,4,cx,y0+h+.4,cz,.1,1,.1,PAL.brass)};
 const dome=(cx,cz,Rd,y0,m,col)=>{for(let j=0;j<m;j++){const ph=(j+.5)/m*PI/2*.97,rr2=Rd*cos(ph),n=max(6,Math.round(TAU*rr2/1.0)),len=TAU*rr2/n;for(let k=0;k<n;k++){const an=(k+(j%2)*.5)/n*TAU;A(ps,4,cx+sin(an)*rr2,y0+Rd*sin(ph),cz+cos(an)*rr2,len*1.05,Rd*PI/2/m*1.14,.16,shade(col,1+ph*.1),an,-ph)}}A(ps,4,cx,y0+Rd*.98,cz,.7,.25,.7,PAL.brass)};
 const slateOf=()=>PAL.slate[flr(R()*3)];
 // roof over a rectangle (local frame c=[x,z], a): gable ridge on local x, hip, or lean (one slope falling toward +z)
 function roofRect(c,a,w,d,T,kind,pitch){const ta=Math.tan(pitch),sl=(d/2+.4)/cos(pitch),m=Math.ceil(sl/.42),yE=T-.4*ta,W=(lx,lz)=>toW(c,lx,lz,a),col=()=>shade(slateOf(),.96+R()*.08);
  if(kind==='g'){for(let j=0;j<m;j++){const s0=(j+.5)*sl/m;for(const s of[1,-1])for(let i=0;i<Math.ceil((w+.8)/.4);i++){const p=W(-w/2-.4+i*.4+.2-(j%2)*.2,s*(d/2+.4-s0*cos(pitch)));A(ps,4,p[0],yE+s0*sin(pitch)+.1,p[1],.42,.12,sl/m*1.18,col(),a,s*pitch)}}
   for(let i=0;i<Math.ceil((w+.8)/2);i++){const p=W(-w/2-.4+1+2*i,0);A(ps,4,p[0],T+(d/2)*ta+.3,p[1],2.02,.22,.26,PAL.brass,a)}}
  else if(kind==='h'){const rowRun=sl/m*cos(pitch);for(let j=0;j<m;j++){const s0=(j+.5)*sl/m,hx=w/2+.4-s0*cos(pitch),hz=d/2+.4-s0*cos(pitch);if(hx<.2||hz<.2)break;const y=yE+s0*sin(pitch)+.1;
    for(const s of[1,-1]){for(let i=0;i<Math.ceil(2*hx/.4);i++){const p=W(-hx+i*.4+.2,s*hz);A(ps,4,p[0],y,p[1],.42,.12,sl/m*1.18,col(),a,s*pitch)}
     for(let i=0;i<Math.ceil(2*hz/.4);i++){const p=W(s*hx,-hz+i*.4+.2);A(ps,4,p[0],y,p[1],.42,.12,sl/m*1.18,col(),a+PI/2,s*pitch)}}}}
  else if(kind==='l'){const p1=.36,sl2=(d+.8)/cos(p1),m2=Math.ceil(sl2/.42);for(let j=0;j<m2;j++){const s0=(j+.5)*sl2/m2;for(let i=0;i<Math.ceil((w+.8)/.4);i++){const p=W(-w/2-.4+i*.4+.2-(j%2)*.2,-d/2-.4+s0*cos(p1));A(ps,4,p[0],T+(d+.8)*Math.tan(p1)-s0*sin(p1)+.1,p[1],.42,.12,sl2/m2*1.18,col(),a,-p1)}}}
  else{const n=Math.ceil(w),mm=Math.ceil(d);for(let i=0;i<n;i++)for(let j=0;j<mm;j++){const p=W(-w/2+(i+.5)*w/n,-d/2+(j+.5)*d/mm);A(ps,4,p[0],T+.1,p[1],w/n-.03,.2,d/mm-.03,PAL.flag,a)}}}
 // ===== a curtain run: ashlar single skin, battered base, lifts of 2 m with scaffold, walk flags, merlons and loops (instanced, laid as finish pieces) =====
 function runB(pts,H,opt){const P=path(pts,false),th=plan.thick,off=th/2-.25,nC=Math.ceil(H/.5),LIFT=4;opt=opt||{};
  ST('R1');for(let s=0;s<P.L;s+=1.6){const q=P.at(s),gy=qy(hh(q[0],q[1])-.3,.5);A(ps,0,q[0],gy-.1,q[1],1.6,.4,th+.8,PAL.flag,atan2(-q[3],q[2]))}
  for(let s=0;s<P.L;s+=.5){const q=P.at(s),gy=qy(hh(q[0],q[1])-.3,.5),nx=q[3],nz=-q[2];A(ps,0,q[0]+nx*(th/2+.15),gy+1.25,q[1]+nz*(th/2+.15),.5,2.5,.7,shade(AS[0],.9),atan2(-q[3],q[2]),.17)}
  const holes=[],lp=plan.loop,cL=Math.round(H*.55/.5);for(let s=lp*.6;s<P.L-1;s+=lp)holes.push({s0:s-.25,s1:s+.25,c0:cL,c1:cL+2,s});
  const o=ashO(P,1,off,{holes});for(let lv=0;lv*LIFT<nC;lv++){ST('R2.'+lv);scaf(P,1,th/2+1,lv,2,null);lay(o,lv*LIFT,min(nC,(lv+1)*LIFT))}
  ST('R3');const topY=s=>{const cell=flr(s/1);const a=P.at(cell),b=P.at(cell+1);return qy(min(hh(a[0],a[1]),hh(b[0],b[1]))-.3,.5)+nC*.5};
  for(let s=.3;s<P.L;s+=.625){const q=P.at(s),nx=q[3],nz=-q[2];A(ps,3,q[0]+nx*(-.2),topY(s)+.08,q[1]+nz*(-.2),.6,.14,1.6,PAL.flag,atan2(-q[3],q[2]))}
  ST('R4');for(let s=1;s<P.L-.5;s+=2){const q=P.at(s),nx=q[3],nz=-q[2];mer(q[0]+nx*(th/2-.3),topY(s)+.5,q[1]+nz*(th/2-.3),atan2(-q[3],q[2]),AS[1])}
  for(const h of holes){const q=P.at(h.s),nx=q[3],nz=-q[2];A(fin,5,q[0]+nx*(th/2+.01),qy(hh(q[0],q[1])-.3,.5)+(cL+1)*.5,q[1]+nz*(th/2+.01),.3,1,.12,PAL.dark,atan2(-q[3],q[2]),0,0,1)}
  if(plan.hoard&&opt.hoard!==false){ST('R4');for(let s=2;s<P.L-2;s+=6){const q=P.at(s),nx=q[3],nz=-q[2],y=topY(s);for(let k=0;k<3;k++)A(ps,3,q[0]+nx*(th/2+.5),y-.1+k*.5,q[1]+nz*(th/2+.5),.15,.8,.15,PAL.tim,atan2(-q[3],q[2]))}}
  fx.push({k:'core',pts,h:H-.5,th:th-.5},{k:'render',pts,h:H,off:-th/2});return P}
 // ===== a tower (ashlar, outer face only): round, square or D-shaped; roof cone, dome, flat or hip =====
 function towerB(cx,cz,a,k,r,w,H,roof,opt){opt=opt||{};let poly;const hw=(w||0)/2;
  if(k==='round')poly=orient(circ(cx,cz,r,max(12,Math.round(TAU*r))));else if(k==='d'){const n=max(8,Math.round(PI*r));const pts=[];for(let i=0;i<=n;i++){const an=PI+PI*i/n;pts.push(toW([cx,cz],r*sin(an+PI/2)*-1,r*cos(an+PI/2)*-1,a))}poly=orient(pts.map(q=>q))}
  else poly=[[-hw,-hw],[hw,-hw],[hw,hw],[-hw,hw]].map(q=>toW([cx,cz],q[0],q[1],a));
  if(k==='d'){const pts=[];const n=max(8,Math.round(PI*r));for(let i=0;i<n;i++){const an=PI*i/n;pts.push(toW([cx,cz],r*cos(an),-r*sin(an),a))}pts.push(toW([cx,cz],-r,0,a));poly=orient(pts)}
  const[glo,ghi]=ground(poly.concat([[cx,cz]])),base=qy(glo-.3,.5),extra=min(3,ghi-glo),Ht=H+extra,nC=Math.ceil(Ht/.5),LIFT=7,paths=k==='square'?[0,1,2,3].map(i=>path([poly[i],poly[(i+1)%4]],false)):[path(poly,true)];
  ST('S0');const Ptot=paths.reduce((s,p)=>s+p.L,0);
  if(k==='round'){const n=Math.round(TAU*r/1.6);for(let i=0;i<n;i++){const an=i/n*TAU;A(ps,0,cx+sin(an)*(r-.3),base-.1,cz+cos(an)*(r-.3),1.7,.4,1.5,PAL.flag,an)}}else{for(const P of paths)for(let s=0;s<P.L;s+=1.6){const q=P.at(s);A(ps,0,q[0]-q[3]*.5,base-.1,q[1]+q[2]*.5,1.6,.4,1.6,PAL.flag,atan2(-q[3],q[2]))}}
  const loopS=[],nl=k==='round'?5:4;for(let i=0;i<nl;i++)loopS.push(i);
  paths.forEach((P,pi)=>{const holes=[];for(const li of loopS)if(k==='square'?li===pi:true){const cL=Math.round(Ht*(.35+.14*(li%3))/.5);const s=k==='square'?P.L/2:(li+.5)/nl*P.L;holes.push({s0:s-.25,s1:s+.25,c0:cL,c1:cL+2,s})}
   if(!opt.gateTower&&(k==='square'?pi===2:true)){const s=k==='square'?P.L/2:P.L*.04;holes.push({s0:s-.6,s1:s+.6,c0:0,c1:5,s,door:1})}P.holes=holes});
  for(let lv=0;lv*LIFT<nC;lv++){ST('T'+lv);paths.forEach(P=>{scaf(P,1,1.2,lv,3.5,base);lay(ashO(P,1,-.25,{yc:base,holes:P.holes}),lv*LIFT,min(nC,(lv+1)*LIFT))})}
  ST('T.f');const top=base+nC*.5,fl=Math.max(1,Math.floor(Ht/5.5));
  for(let f=1;f<=fl;f++){const y=base+f*5.5-.1;for(let x=-hw-r-.5;x<=max(hw,r)+.5;x+=1)for(let z=-max(hw,r)-.5;z<=max(hw,r)+.5;z+=1){const p=toW([cx,cz],x+.5,z+.5,a);if(pip(poly,p[0],p[1])&&dPoly(poly,p[0],p[1])>.6)A(ps,3,p[0],y,p[1],.98,.2,.98,PAL.flag,a)}}
  ST('T.r');const rcol=shade(slateOf(),1);
  if(roof==='cone'&&k!=='square'){cone(cx,cz,(k==='round'?r:r)+.5,top+.1,4.5,rcol)}
  else if(roof==='dome'&&k==='round'){dome(cx,cz,r+.3,top+.2,8,rcol)}
  else if(roof==='hip'||(roof==='cone'&&k==='square')){const ww=k==='square'?w:2*r;roofRect([cx,cz],a,ww,ww,top,'h',.8)}
  else{for(let x=-r-hw;x<=r+hw;x+=1)for(let z=-max(hw,r);z<=max(hw,r);z+=1){const p=toW([cx,cz],x+.5,z+.5,a);if(pip(poly,p[0],p[1])&&dPoly(poly,p[0],p[1])>.3)A(ps,4,p[0],top+.1,p[1],.98,.2,.98,PAL.flag,a)}
   for(const P of paths)for(let s=.5;s<P.L;s+=2){const q=P.at(s);mer(q[0]-q[3]*.3*0+(-q[3])*0,top+.55,q[1],atan2(-q[3],q[2]),AS[1])}}
  if(opt.mach)for(const P of paths)for(let s=0;s<P.L;s+=1.4){const q=P.at(s);A(ps,3,q[0]+q[3]*.4,top-.4,q[1]-q[2]*.4,.5,.5,.8,PAL.ash[2],atan2(-q[3],q[2]))}
  for(const P of paths)for(const h of P.holes){const q=P.at(h.s);if(h.door){A(fin,5,q[0],base+1.3,q[1],1.2,2.4,.14,PAL.tim,atan2(-q[3],q[2]),0,0,1)}else A(fin,5,q[0]+q[3]*.03,base+(h.c0+1)*.5,q[1]-q[2]*.03,.3,1,.12,PAL.dark,atan2(-q[3],q[2]),0,0,1)}
  strike();return{hgt:Ht+extra+5,base}}
 // ===== a gatehouse (main) or a small gate (seers, sally, path, postern) =====
 function gateB(g){const small=g.k!=='main',pw=g.pw,bw=pw/2+(small?1.6:2.2),dep=small?3.6:6.4,GH=small?6.2:11,a=g.a,C=[g.x,g.z],W=(lx,lz)=>toW(C,lx,lz,a);
  const[glo,ghi]=ground([W(-bw,-dep/2),W(bw,-dep/2),W(bw,dep/2),W(-bw,dep/2)]),base=qy(glo-.3,.5),nC=Math.ceil((GH+min(2,ghi-glo))/.5),op=Math.round((small?3.2:4.4)/.5);
  ST('G0');for(let x=-bw-.5;x<=bw+.5;x+=1.6)for(let z=-dep/2-.5;z<=dep/2+.5;z+=1.6){const p=W(x,z);A(ps,0,p[0],base-.1,p[1],1.6,.4,1.6,PAL.flag,a)}
  const front=path([W(bw,dep/2),W(-bw,dep/2)],false),back=path([W(-bw,-dep/2),W(bw,-dep/2)],false),left=path([W(-bw,dep/2),W(-bw,-dep/2)],false),right=path([W(bw,-dep/2),W(bw,dep/2)],false);
  const hole=P=>[{s0:P.L/2-pw/2,s1:P.L/2+pw/2,c0:0,c1:op}];const sides=[[front,hole(front)],[back,hole(back)],[left,[]],[right,[]]];
  for(let lv=0;lv*7<nC;lv++){ST('G'+(lv+1));for(const[P,hl]of sides){scaf(P,1,1.2,lv,3.5,base);lay(ashO(P,1,-.25,{yc:base,holes:hl}),lv*7,min(nC,(lv+1)*7))}}
  ST('G.p');const pl=path([W(-pw/2,dep/2),W(-pw/2,-dep/2)],false),pr=path([W(pw/2,-dep/2),W(pw/2,dep/2)],false);lay(ashO(pl,-1,-.25,{yc:base}),0,op);lay(ashO(pr,-1,-.25,{yc:base}),0,op);
  ST('G.v');const rings=Math.round(dep/.5);for(let j=0;j<rings;j++){const z=-dep/2+.25+j*.5,nv=Math.max(6,Math.round(PI*pw/2/.9));for(let i=0;i<nv;i++){const an=PI*(i+.5)/nv,p=W(-cos(an)*pw/2,z);A(ps,3,p[0],base+op*.5+sin(an)*pw/2,p[1],.55,.5,.5,PAL.ash[2],a,0,an-PI/2)}}
  const arcs=small?10:14;for(const sz of[1,-1])for(let i=0;i<arcs;i++){const an=PI*(i+.5)/arcs,p=W(-cos(an)*(pw/2+.35),sz*(dep/2+.05));A(ps,3,p[0],base+op*.5+sin(an)*(pw/2+.35),p[1],.5,.55,.55,PAL.ash[3],a,0,an-PI/2)}
  ST('G.u');const top=base+nC*.5;for(let x=-bw+.5;x<=bw-.5;x+=1)for(let z=-dep/2+.5;z<=dep/2-.5;z+=1){const p=W(x,z);A(ps,3,p[0],base+op*.5+pw/2+.3,p[1],.98,.2,.98,PAL.flag,a);if(!small)A(ps,4,p[0],top+.1,p[1],.98,.2,.98,PAL.flag,a)}
  if(small)for(let x=-bw+.5;x<=bw-.5;x+=1)for(let z=-dep/2+.5;z<=dep/2-.5;z+=1){const p=W(x,z);A(ps,4,p[0],top+.1,p[1],.98,.2,.98,PAL.flag,a)}
  for(const P of[front,back])for(let s=.5;s<P.L;s+=2){const q=P.at(s);mer(q[0]+q[3]*(-.3),top+.5,q[1]-q[2]*(-.3),atan2(-q[3],q[2]),AS[1])}
  let tw=0;if(!small){for(const sx of[-1,1]){const c=W(sx*(bw+1.6),dep/2-1.4),r2=3.2,Th=towerB(c[0],c[1],a,'round',r2,0,14.5,'cone',{gateTower:true});tw++}}
  ST('G.f');
  const pc=W(0,.3),pc2=W(0,-.3);if(g.pc)A(fin,5,pc[0],base+2.5,pc[1],pw-.2,4.6,.1,PAL.dark,a,0,0,1).anim='portcullis';if(g.pc>1)A(fin,5,pc2[0],base+2.5,pc2[1],pw-.2,4.6,.1,PAL.dark,a,0,0,1).anim='portcullis';
  if(g.k!=='postern'){for(const s of[-1,1]){const p=W(s*pw/4,dep/2-.3);A(fin,5,p[0],base+2.2,p[1],pw/2-.05,op*.5-.2,.12,PAL.tim,a,0,0,1).anim='leaf'}}
  if(g.k==='seers'){const p=W(0,0);A(fin,5,p[0],top+1.6,p[1],.8,1.2,.8,PAL.brass,a,0,0,1)}
  strike();return{hgt:GH+3,base}}
 // ===== a brick building: foundation, walls in lifts, floors, roof, stacks, doors and windows. single skin, 8 bricks a square metre =====
 function boxB(b){const w=b.w,d=b.d,H=b.H,fl=b.fl||1,a=b.a,C=[b.x,b.z],W=(lx,lz)=>toW(C,lx,lz,a),hw=w/2,hd=d/2,FH=3.5,floorH=H/fl;let lo=1e9,hi=-1e9;
  for(const f of[[0,0],[-1,-1],[1,-1],[1,1],[-1,1],[0,1],[0,-1],[1,0],[-1,0]]){const p=W(f[0]*hw,f[1]*hd),h=hh(p[0],p[1]);lo=min(lo,h);hi=max(hi,h)}
  const y0=b.sunk?lo-b.H-.6:hi,dep=hi-lo,lime=PAL.lime[flr(R()*3)];ST('F0');
  if(!b.sunk&&dep>.25){const p=W(0,0);A(ps,0,p[0],y0-dep/2-.4,p[1],w+1.4,dep+.8,d+1.4,PAL.slate[1],a);for(const sx of[-1,1])for(const sz of[-1,1]){const q=W(sx*(hw+.9),sz*(hd+.9));A(ps,0,q[0],y0-dep/2-.2,q[1],1,dep+1.2,1,PAL.slate[0],a,sz*.2,-sx*.2)}}
  for(let i=0;i<Math.ceil(w/2);i++)for(let j=0;j<Math.ceil(d);j++){const p=W(-hw+1+2*i,-hd+.5+j);A(ps,0,p[0],y0+.2,p[1],2.04,.4,1.02,PAL.slate[flr(R()*3)],a)}
  const E=[[W(-hw,-hd),W(hw,-hd)],[W(hw,-hd),W(hw,hd)],[W(hw,hd),W(-hw,hd)],[W(-hw,hd),W(-hw,-hd)]],Ps=E.map(e=>path(e,false)),dr=b.dr==null?2:b.dr,nC=Math.ceil(H/.25),FC=Math.round(floorH/.25),LIFT=Math.round(FH/.25);
  const holes=[[],[],[],[]],winF=(P,i)=>{const len=P.L,nW=Math.max(0,Math.floor(len/5.5));for(let f=0;f<fl;f++){const cw=f*FC+(floorH>6?10:6),ch2=floorH>6?12:6;for(let k=0;k<nW;k++){const s=(k+.5)/nW*len;if(i===dr&&f===0&&abs(s-len/2)<2)continue;holes[i].push({s0:s-.45,s1:s+.45,c0:cw,c1:cw+ch2,s,w:f})}}};
  Ps.forEach(winF);if(!b.sunk)holes[dr].push({s0:Ps[dr].L/2-.7,s1:Ps[dr].L/2+.7,c0:0,c1:10,s:Ps[dr].L/2,door:1});
  const bo=(P,h)=>({P,out:1,off:-.1,bl:.5,ch:.25,sz:.2,ph:2,yc:y0+.4,holes:h,pal:b.hall||b.pal==='ash'?AS:PAL.lime,tint:1,sd:h32(id,7)});
  const scp=path([W(-hw-1,-hd-1),W(hw+1,-hd-1),W(hw+1,hd+1),W(-hw-1,hd+1),W(-hw-1,-hd-1)],false);
  for(let lv=0;lv*LIFT<nC;lv++){ST('B'+lv);scaf(scp,1,0,lv,FH,y0+.4);Ps.forEach((P,i)=>lay(bo(P,holes[i]),lv*LIFT,min(nC,(lv+1)*LIFT)))}
  ST('B.f');const T=y0+.4+H;for(let f=1;f<fl;f++)for(let x=-hw+.5;x<hw;x+=1)for(let z=-hd+.5;z<hd;z+=1){const p=W(x,z);A(ps,3,p[0],y0+.4+f*floorH,p[1],.98,.2,.98,PAL.flag,a)}
  if(b.hall){for(let x=-hw+1;x<hw-1;x+=1)for(let z=-hd+.5;z<-hd+3;z+=1){const p=W(x,z);A(ps,3,p[0],y0+.7,p[1],.98,.3,.98,PAL.ash[1],a)}}
  ST('B.r');const rf=b.rf||'g';
  if(rf==='g'){roofRect(C,a,w,d,T,'g',.55);for(const sx of[-1,1])for(let c=0;c<16;c++){const half=hd-(.25*c+.25)/Math.tan(.55)-.15;if(half<.25)break;const P=path(sx>0?[W(hw,half),W(hw,-half)]:[W(-hw,-half),W(-hw,half)],false);lay({P,out:1,off:-.1,bl:.5,ch:.25,sz:.2,ph:2,yc:T,holes:null,pal:PAL.lime,tint:1,sd:7},c,c+1)}}
  else if(rf==='h')roofRect(C,a,w,d,T,'h',.8);else if(rf==='l')roofRect(C,a,w,d,T,'l');else roofRect(C,a,w,d,T,'f');
  if((b.hall||fl>=2)&&rf==='g'){ST('B.t');const nt=Math.floor(w/3),pr=.55;for(let i=0;i<nt;i++)for(const sz of[-1,1]){const p=W(-hw+(i+.5)*w/nt,sz*hd*.5);A(ps,3,p[0],T+hd*.5*Math.tan(pr)-.25,p[1],.2,hd*.9/cos(pr),.2,PAL.tim,a,-sz*(PI/2-pr))}}
  for(let k=0;k<(b.stk||0);k++){ST('B.s');const p=W(-hw+(k+1)*w/((b.stk||0)+1),hd-1.2);for(let c=0;c<8;c++)for(let q=0;q<4;q++)A(ps,3,p[0]+(q%2?.28:-.28),T+(rf==='g'?hd*.55*.9:.8)+c*.25,p[1]+(q>1?.28:-.28),.5,.24,.5,shade(PAL.lime[0],.8),a)}
  ST('B.d');for(let i=0;i<4;i++)for(const h of holes[i]){const q=Ps[i].at(h.s),y=y0+.4+(h.door?1.2:(h.c0+(h.c1-h.c0)/2)*.25);A(fin,5,q[0]+q[3]*.04,y,q[1]-q[2]*.04,h.door?1.3:.86,h.door?2.4:(h.c1-h.c0)*.25*.9,.1,h.door?PAL.tim:(b.gl?PAL.glass:PAL.amber),atan2(-q[3],q[2]),0,0,1)}
  strike();return{hgt:H+4,base:y0}}
 // ===== round brick building (rotunda, ice-house): ring courses and a tile dome =====
 function domeB(b){const r=b.w/2,C=[b.x,b.z],[lo,hi]=ground(circ(C[0],C[1],r,12)),y0=hi;ST('F0');for(let i=0;i<Math.round(TAU*r/1.6);i++){const an=i/Math.round(TAU*r/1.6)*TAU;A(ps,0,C[0]+sin(an)*(r-.4),y0+.2,C[1]+cos(an)*(r-.4),1.7,.4,1.5,PAL.slate[1],an)}
  const poly=orient(circ(C[0],C[1],r,max(12,Math.round(TAU*r/.5)))),P=path(poly,true),nC=Math.ceil((b.H*.55)/.25),holes=[{s0:.1,s1:1.3,c0:0,c1:10}];
  for(let lv=0;lv*14<nC;lv++){ST('B'+lv);scaf(P,1,.9,lv,3.5,y0+.4);lay({P,out:1,off:-.1,bl:.5,ch:.25,sz:.2,ph:2,yc:y0+.4,holes:lv?null:holes,pal:PAL.lime,tint:1,sd:9},lv*14,min(nC,(lv+1)*14))}
  ST('B.r');dome(C[0],C[1],r+.2,y0+.4+nC*.25,9,shade(slateOf(),1.1));strike();return{hgt:b.H+3,base:y0}}
 // ===== terrace platform with a brick balustrade, a timber frame, a rail fence, a banner mast, a cloister arcade =====
 function terrB(b){const w=b.w,d=b.d,C=[b.x,b.z],a=b.a,W=(lx,lz)=>toW(C,lx,lz,a),[lo,hi]=ground([W(-w/2,-d/2),W(w/2,-d/2),W(w/2,d/2),W(-w/2,d/2)]);ST('F0');
  for(let x=-w/2+.5;x<w/2;x+=1)for(let z=-d/2+.5;z<d/2;z+=1){const p=W(x,z);A(ps,0,p[0],hi+.2,p[1],.98,.4,.98,PAL.flag,a)}
  const P=path([W(-w/2,-d/2),W(w/2,-d/2),W(w/2,d/2),W(-w/2,d/2),W(-w/2,-d/2)],false);ST('B0');lay({P,out:1,off:-.1,bl:.5,ch:.25,sz:.2,ph:2,yc:hi+.4,holes:null,pal:PAL.lime,tint:1,sd:11},0,Math.ceil(b.H/.25));
  if(hi-lo>.4)for(let s=0;s<P.L;s+=1.6){const q=P.at(s);A(ps,0,q[0],lo+(hi-lo)/2-.2,q[1],1.6,hi-lo+.4,.9,PAL.slate[1],atan2(-q[3],q[2]))}return{hgt:b.H+1,base:hi}}
 function frameB(b){const w=b.w,d=b.d,C=[b.x,b.z],a=b.a,W=(lx,lz)=>toW(C,lx,lz,a),[lo,hi]=ground([W(-w/2,-d/2),W(w/2,-d/2),W(w/2,d/2),W(-w/2,d/2)]),H=b.H;ST('F0');
  for(let x=-w/2;x<=w/2+.01;x+=2)for(const z of[-d/2,d/2]){const p=W(x,z);A(ps,0,p[0],hi+.1,p[1],.5,.3,.5,PAL.slate[1],a)}
  for(let lv=0;lv<2;lv++)ST('B'+lv);ST('B0');for(let x=-w/2;x<=w/2+.01;x+=2)for(const z of[-d/2,d/2]){const p=W(x,z);A(ps,2,p[0],hi+.3+H/2,p[1],.18,H,.18,PAL.tim,a)}
  ST('B1');for(const z of[-d/2,d/2])for(let x=-w/2;x<w/2-.01;x+=2){const p=W(x+1,z);A(ps,2,p[0],hi+.3+H,p[1],2.1,.16,.18,PAL.tim,a)}for(const x of[-w/2,w/2])for(let z=-d/2;z<d/2-.01;z+=2){const p=W(x,z+1);A(ps,2,p[0],hi+.3+H,p[1],.18,.16,2.1,PAL.tim,a)}
  if(b.gl){for(const z of[-d/2,d/2])for(let x=-w/2+.2;x<w/2-.2;x+=.8)for(let y=.5;y<H-.2;y+=.8){const p=W(x+.4,z);A(fin,5,p[0],hi+.3+y+.4,p[1],.75,.75,.05,PAL.glass,a,0,0,1)}}
  ST('B.r');roofRect(C,a,w,d,hi+.3+H,b.gl?'g':'l',b.gl?.4:.3);strike();return{hgt:H+3,base:hi}}
 function railsB(b){const w=b.w,d=b.d,C=[b.x,b.z],a=b.a,W=(lx,lz)=>toW(C,lx,lz,a);ST('B0');const lines=[[[-w/2,-d/2],[w/2,-d/2]],[[-w/2,d/2],[w/2,d/2]],[[-w/2,0],[w/2,0]],[[-w/2,-d/2],[-w/2,d/2]],[[w/2,-d/2],[w/2,d/2]]];
  for(const[p0,p1]of lines){const P=path([W(p0[0],p0[1]),W(p1[0],p1[1])],false);for(let s=0;s<=P.L+.01;s+=2){const q=P.at(s),gy=hh(q[0],q[1]);A(ps,3,q[0],gy+.6,q[1],.16,1.2,.16,PAL.tim,0)}
   for(const yy of[.5,1])for(let s=0;s<P.L;s+=2){const q=P.at(s+1),gy=hh(q[0],q[1]);A(ps,3,q[0],gy+yy,q[1],2.05,.1,.1,PAL.tim2,atan2(-q[3],q[2]))}}
  fx.push({k:'ground',x:b.x,z:b.z,w,d,a,tex:'sand'});return{hgt:1.4,base:hh(b.x,b.z)}}
 function mastB(b){const y0=hh(b.x,b.z);ST('B0');for(let k=0;k<7;k++)A(ps,3,b.x,y0+1+k*2,b.z,.22,2.02,.22,PAL.tim);A(fin,5,b.x+.9,y0+12.4,b.z,1.7,1.0,1,0xffffff,0,0,0,2);A(fin,5,b.x,y0+14.2,b.z,.3,.3,.3,PAL.brass,0,0,0,1);return{hgt:15,base:y0}}
 function arcB(b){const w=b.w,C=[b.x,b.z],a=b.a,W=(lx,lz)=>toW(C,lx,lz,a),[lo,hi]=ground([W(-w/2,-w/2),W(w/2,w/2)]);ST('B0');const P=path([W(-w/2,-w/2),W(w/2,-w/2),W(w/2,w/2),W(-w/2,w/2),W(-w/2,-w/2)],false),bays=28,n=bays;
  for(let i=0;i<n;i++){const s=(i+.5)/n*P.L,q=P.at(s),q0=P.at(i/n*P.L),y=hi+.4;A(ps,2,q0[0],y+1.5,q0[1],.4,3,.4,PAL.ash[0]);A(ps,2,q0[0],y+.1,q0[1],.6,.2,.6,PAL.slate[1]);A(ps,3,q[0],y+3.1,q[1],P.L/n,.45,.55,PAL.ash[2],atan2(-q[3],q[2]));for(let k=0;k<7;k++){const an=PI*(k+.5)/7;A(ps,3,q[0]-q[2]*cos(an)*P.L/n/2,y+2.5+sin(an)*.8,q[1]-q[3]*cos(an)*P.L/n/2*0+q[2]*0,.3,.3,.4,PAL.ash[3],atan2(-q[3],q[2]),0,an-PI/2)}}
  for(let x=-w/2+1;x<w/2-1;x+=1)for(let z=-w/2+1;z<w/2-1;z+=1){const p=W(x,z);if(abs(x)>w/2-3.2||abs(z)>w/2-3.2)A(ps,4,p[0],hi+3.6,p[1],.98,.12,.98,PAL.slate[1],a)}return{hgt:5,base:hi}}
 // ===== garden (paving and walls by the builders, then plants by the gardeners as instances listed in fx), stable yard, lodge ring =====
 const fountain=(cx,cz,r0,y)=>{   // a laid ring of curb stones in two courses and a coping, column and bowl (the old lay() path jumbled 0.5 m blocks on so small a curve)
  const n=max(12,Math.round(TAU*r0/.42)),bl=TAU*r0/n;
  for(let c=0;c<2;c++)for(let k=0;k<n;k++){const an=(k+c*.5)/n*TAU;A(ps,2,cx+Math.sin(an)*r0,y+.125+c*.25,cz+Math.cos(an)*r0,bl*1.03,.24,.32,PAL.ash[(k+c)%PAL.ash.length],an)}
  for(let k=0;k<n;k++){const an=(k+.25)/n*TAU;A(ps,3,cx+Math.sin(an)*(r0+.03),y+.56,cz+Math.cos(an)*(r0+.03),bl*1.05,.1,.44,PAL.ash[2],an)}
  A(ps,3,cx,y+.3,cz,.4,1.2,.4,PAL.ash[2]);A(ps,3,cx,y+1.0,cz,.9,.2,.9,PAL.ash[0]);A(fin,5,cx,y+.42,cz,r0*1.8,.04,r0*1.8,PAL.glass,0,0,0,1)};
 const wallRect=(c,a,w,d,H,y,gap)=>{const W=(lx,lz)=>toW(c,lx,lz,a),P=path([W(-w/2,-d/2),W(w/2,-d/2),W(w/2,d/2),W(-w/2,d/2),W(-w/2,-d/2)],false);lay({P,out:1,off:-.1,bl:.5,ch:.25,sz:.2,ph:2,yc:y,holes:gap?[{s0:P.L/2-.8,s1:P.L/2+.8,c0:0,c1:12}]:null,pal:PAL.lime,tint:1,sd:15},0,Math.ceil(H/.25))};
 function gardenB(part){const g=plan.garden,C=[g.x,g.z],a=g.a,W=(lx,lz)=>toW(C,lx,lz,a),w=g.w,d=g.d,hi=ground([W(-w/2,-d/2),W(w/2,d/2),W(-w/2,d/2),W(w/2,-d/2)])[1],y=hi+.1,tgt={terrace:2800,cloister:1500,knot:2800,wild:1800}[g.t];
  if(part==='pave'){ST('P0');const fs=max(.5,min(1.2,sqrt(w*d/tgt)));let n=0;for(let x=-w/2+fs/2;x<w/2;x+=fs)for(let z=-d/2+fs/2;z<d/2;z+=fs){if(g.t==='wild'&&Math.hypot(x+w/6,z+d/6)<4.2)continue;   // leave the wild garden's pond open
   const p=W(x,z),f=((Math.imul(n++,2654435761)>>>0)/4294967296);A(ps,0,p[0],hh(p[0],p[1])+.05,p[1],fs-.03,.12,fs-.03,shade(PAL.flag,.9+f*.2),a)}
   fx.push({k:'beds',t:g.t,x:g.x,z:g.z,a,w,d,n:g.t==='knot'?6:g.t==='terrace'?4:g.t==='cloister'?4:8});return{hgt:.2,base:y}}
  ST('W0');const lvl=(k)=>{return y+.1+k*.0};
  if(g.t==='terrace'){for(let k=0;k<3;k++)wallRect(C,a,w-k*5,3,1.2+k*.1,y+k*.35,false);for(let k=0;k<3;k++){const P=path([W(-2,d/2-1-k*3),W(2,d/2-1-k*3)],false);for(let s=0;s<P.L;s+=.8){const q=P.at(s);A(ps,0,q[0],y+k*.35+.15,q[1],.8,.3,.9,PAL.flag,atan2(-q[3],q[2]))}}
   ST('W1');fountain(...W(0,0),1.4,y);for(const s of[-1,1])for(let x=-w/2+2;x<w/2-2;x+=2){const p=W(x,s*(d/2-1));A(ps,3,p[0],y+1.2,p[1],.2,2.4,.2,PAL.tim,a);if(x<w/2-3.9){const q=W(x+1,s*(d/2-1));A(ps,3,q[0],y+2.4,q[1],2.1,.12,.16,PAL.tim2,a)}}}
  else if(g.t==='cloister'){if(plan.palace.st!=='court')arcB({w:max(w,d),x:g.x,z:g.z,a});fountain(...W(0,0),1.1,y);for(let s=0;s<4;s++){const P=path([W(0,0),W(s%2?(s===1?1:-1)*(w/2-3.3):0,s%2?0:(s===0?1:-1)*(d/2-3.3))],false);ST('W1');wallRect(W(s%2?(s===1?1:-1)*(w/2-3.3)/2:0,s%2?0:(s===0?1:-1)*(d/2-3.3)/2),a,s%2?.0+.01:.01,.01,.25,y,false)}ST('W2');wallRect(C,a,2.4,2.4,.8,y,false)}
  else if(g.t==='knot'){for(const sx of[-1,1])for(const sz of[-1,1])wallRect(W(sx*w/4,sz*d/4),a,w/2-3,d/2-3,.5,y,false);ST('W1');fountain(...W(0,0),1.2,y);for(const s of[-1,1])for(let x=-w/2+2;x<w/2-2;x+=2){const p=W(x,s*(d/2-.8));A(ps,3,p[0],y+1.1,p[1],.14,2.2,.14,PAL.tim,a)}ST('W2');for(let i=0;i<3;i++){const p=W(-w/2+2+i*1.3,d/2-2);A(ps,3,p[0],y+.5,p[1],.9,.9,.9,PAL.tim2,a)}}
  else{const c0=W(-w/6,-d/6);const MOSS=[0x8a8a7c,0x7d7f73,0x96938a,0x8f8676];for(let k=0;k<44;k++){const an=k/44*TAU+rr(R,-.04,.04),r=4+rr(R,-.2,.25),h=rr(R,.22,.36);A(ps,2,c0[0]+sin(an)*r,y+h*.35,c0[1]+cos(an)*r,rr(R,.45,.75),h,rr(R,.4,.6),MOSS[k%4],an+rr(R,-.25,.25))}   // a sunk, mossy stone edge (was 26 upright blue slate blocks)
   for(let k=0;k<4;k++)A(ps,3,c0[0],hh(c0[0],c0[1])+.06,c0[1],7.6,.05,3.1,0x3f6670,k*PI/4);ST('W1');
   for(let k=0;k<14;k++){const p=W(rr(R,-w/2+2,w/2-2),rr(R,-d/2+2,d/2-2)),h=rr(R,.5,.9);A(ps,2,p[0],hh(p[0],p[1])+h*.3,p[1],rr(R,.8,1.6),h,rr(R,.8,1.4),MOSS[k%4],rr(R,0,TAU),rr(R,-.12,.12),rr(R,-.12,.12))}
   for(let k=0;k<14;k++){const p=W(w/4+k*.5-3.5,d/4);A(ps,3,p[0],y+.4,p[1],.5,.1,1.2,PAL.tim2,a)}ST('W2');frameB({x:W(w/3,-d/3)[0],z:W(w/3,-d/3)[1],w:6,d:5,H:3,a,gl:0})}
  return{hgt:3,base:y}}
 function stableB(){const s=plan.stable,C=[s.x,s.z],a=s.a,W=(lx,lz)=>toW(C,lx,lz,a);const blk=W(-4,4);
  boxB({id:'stl',x:blk[0],z:blk[1],a,w:22,d:8,H:3.2,fl:1,rf:'l',dr:0,pal:'lime'});
  const fg=W(14,4);boxB({id:'frg',x:fg[0],z:fg[1],a,w:6,d:5,H:3.2,fl:1,rf:'g',dr:0,stk:1,pal:'lime'});
  ST('Y1');const P=path([W(-15,-13),W(9,-13),W(9,0),W(-15,0),W(-15,-13)],false);for(let q=0;q<=P.L;q+=2){const p=P.at(q);A(ps,3,p[0],hh(p[0],p[1])+.6,p[1],.16,1.2,.16,PAL.tim,0)}for(const yy of[.5,1])for(let q=0;q<P.L;q+=2){const p=P.at(q+1);A(ps,3,p[0],hh(p[0],p[1])+yy,p[1],2.05,.1,.1,PAL.tim2,atan2(-p[3],p[2]))}
  const tr=W(-6,-3);A(ps,3,tr[0],hh(tr[0],tr[1])+.45,tr[1],2.2,.5,.6,PAL.tim2,a);A(fin,5,tr[0],hh(tr[0],tr[1])+.75,tr[1],2.0,.04,.45,PAL.glass,a,0,0,1);
  const stalls=s.n;for(let k=0;k<stalls;k++){const p=W(-15+(k+.5)*22/stalls*(stalls>11?1:1)-(stalls>11?0:0),4.2);A(ps,3,p[0],hh(p[0],p[1])+1.1,p[1],.1,2.2,6.5,PAL.tim2,a)}
  fx.push({k:'muck',x:W(-18,-10)[0],z:W(-18,-10)[1],a},{k:'horses',n:s.n,x:s.x,z:s.z});return{hgt:6,base:hh(s.x,s.z)}}
 function ringB(){const L0=plan.lodge,mg=plan.gates[0],gd=atan2(mg.x-L0.x,mg.z-L0.z),gap=4.5/L0.r,pts=[],n=Math.round(TAU*L0.r/1.5);for(let k=0;k<=n;k++){const an=gd+gap+(TAU-2*gap)*k/n;pts.push([L0.x+sin(an)*L0.r,L0.z+cos(an)*L0.r])}
  const P0=path(pts,false),q=P0.at(P0.L/2),nv=[q[3],-q[2]];if(nv[0]*(q[0]-L0.x)+nv[1]*(q[1]-L0.z)<0)pts.reverse();const out=runB(pts,4.5,{hoard:false});strike();return{hgt:5,base:hh(L0.x,L0.z)}}
 const tw=(t,i)=>NAMES.tower[(h32(plan.seed+':'+i)>>>3)%NAMES.tower.length]+' Tower';
 return{runB,towerB,gateB,boxB,domeB,terrB,frameB,railsB,mastB,arcB,gardenB,stableB,ringB,sub,strike,ps,fin,fx,get nsc(){return nsc},tw,A,ST}}
// ---------------- sites: every gate, run, tower and building with its stage, dependencies, weight and gate; geometry comes later ----------------
const SITES=new WeakMap();
const gateId=(plan,i)=>{const g=plan.gates[i];return'gate.'+(g.k==='path'?'path'+i:g.k)};
function innerGate(plan,i){const P=path(plan.inner[i],true),mg=plan.gates[0],pc=plan.pc;let bs=1e9,bsS=0;for(let s=0;s<P.L;s+=1){const q=P.at(s),d=dSeg(q[0],q[1],pc,[mg.x,mg.z]);if(d<bs){bs=d;bsS=s}}
 const q=P.at(bsS);return{k:'in',s:bsS,x:rnd1(q[0]),z:rnd1(q[1]),a:atan2(q[3],-q[2]),pw:3.2,pc:0,pt:0,hw:3.4}}
function sitesOf(plan){if(SITES.has(plan))return SITES.get(plan);const o=[];
 const add=(id,st,k,x,z,ex)=>{const s=Object.assign({id,st,k,x,z,dp:[],w:1},ex);o.push(s);return s};
 plan.gates.forEach((g,i)=>add(gateId(plan,i),g.k==='main'?'C1':g.k==='sally'?'C4':g.k==='postern'?'C7':'C2',g.k==='main'?'gatehouse':'gate',g.x,g.z,{g:i,w:g.k==='main'?6:1,dp:g.k==='main'?[]:g.k==='sally'?['bar']:g.k==='postern'?['gate.main']:['gate.main'],nm:g.k==='main'?'The Crown Gate':g.k==='seers'?"Seers' Gate":g.k==='sally'?'Sally port':g.k==='postern'?'Postern':'Road gate'}));
 add('ring','C1','ring',plan.lodge.x,plan.lodge.z,{dp:['gate.main'],w:3,nm:'The Lodge yard wall'});
 plan.towers.forEach((t,i)=>add('twr.'+i,'C2','tower',t.x,t.z,{t:i,dp:['ring'],w:1.2,nm:null}));
 const stageOf=id=>(o.find(s=>s.id===id)||{}).st;
 plan.runs.forEach((r,i)=>{const P=path(plan.poly,true),q=P.at((r[0]+r[1])/2);add('run.'+i,'C2','run',q[0],q[1],{r:i,dp:r.slice(2,4).filter(d=>{const s=stageOf(d);return!s||s<='C2'}),nm:'Curtain wall'})});
 plan.inner.forEach((ip,i)=>{const g=innerGate(plan,i),P=path(ip,true),n=Math.ceil((P.L-2*g.hw)/46);add('gate.in'+i,'C2','gate',g.x,g.z,{ig:i,gate:g,dp:['gate.main'],w:1,nm:'Ward gate'});
  for(let k=0;k<n;k++){const s0=g.s+g.hw+(P.L-2*g.hw)*k/n,s1=g.s+g.hw+(P.L-2*g.hw)*(k+1)/n,q=P.at((s0+s1)/2);add('wall.in'+i+'.'+k,'C2','iwall',q[0],q[1],{ig:i,s0,s1,dp:['gate.in'+i],w:.6,nm:'Ward wall'})}});
 for(const b of plan.bl)add(b.id,b.st,b.k,b.x,b.z,{b,dp:b.dp?[b.dp]:[],w:b.id==='bar'&&plan.tp==='martial'?2:b.id==='hall'&&plan.tp==='courtly'?2:b.id==='chp'&&plan.tp==='devout'?3:1,nm:b.nm,need:b.need||null});
 add('gar.pave','C6','gar',plan.garden.x,plan.garden.z,{part:'pave',dp:[],w:1.2,nm:'Garden paving'});add('gar.work','C6','gar',plan.garden.x,plan.garden.z,{part:'work',dp:['gar.pave'],w:1,nm:'Garden works'});
 if(plan.stable)add('stable','C4','stable',plan.stable.x,plan.stable.z,{dp:['qrt'],w:1.5,nm:'Stable yard'});
 SITES.set(plan,o);return o}
const siteById=(plan,id)=>sitesOf(plan).find(s=>s.id===id);
// ---------------- build one site ----------------
function buildSite(plan,id,env){env=mkEnv(env);const s=siteById(plan,id);if(!s)throw new Error('castle: no site '+id);const K=kit(plan,env,id);let r;
 const P=path(plan.poly,true);
 switch(s.k){
  case'gatehouse':case'gate':r=K.gateB(s.gate||plan.gates[s.g]);break;
  case'ring':r=K.ringB();break;
  case'run':{const q=plan.runs[s.r],pts=K.sub(P,q[0],q[1]);r=K.runB(pts,plan.wallH);K.strike();break}
  case'iwall':{const ip=path(plan.inner[s.ig],true),pts=K.sub(ip,s.s0,s.s1);r=K.runB(pts,7,{hoard:false});K.strike();break}
  case'tower':{const t=plan.towers[s.t];let cx=t.x,cz=t.z;const nx=sin(t.a),nz=cos(t.a);if(t.k==='round'){cx+=nx*t.r*.3;cz+=nz*t.r*.3}else if(t.k==='square'){cx+=nx*t.w*.15;cz+=nz*t.w*.15}
   r=K.towerB(cx,cz,t.a,t.k,t.r||0,t.w||0,t.h,t.roof,{mach:t.mach});s.nm=K.tw(t,s.t);break}
  case'box':r=K.boxB(s.b);break;case'cis':r=K.boxB(Object.assign({},s.b,{rf:'f'}));break;case'cell':r=K.boxB(Object.assign({},s.b,{sunk:1,rf:'f',nobake:1}));break;
  case'dome':r=K.domeB(s.b);break;case'terr':r=K.terrB(s.b);break;case'frame':r=K.frameB(s.b);break;case'rails':r=K.railsB(s.b);break;case'mast':r=K.mastB(s.b);break;case'arc':r=K.arcB(s.b);break;
  case'gar':r=K.gardenB(s.part);K.strike();break;
  case'stable':r=K.stableB();K.strike();break;
  default:throw new Error('castle: unknown site kind '+s.k)}
 const all=K.ps.concat(K.fin);let nf=0;while(nf<all.length&&all[nf].ph===0)nf++;
 if(s.k==='cell')for(const p of all)p.nobake=1;
 return{id,kind:'castle',st:s.st,name:s.nm||s.id,ps:all,nf,nsc:K.nsc,hgt:r.hgt,base:r.base,x:s.x,z:s.z,fx:K.fx,count:all.filter(p=>!p.sc&&!p.strike).length}}
// kit pieces serve ONLY as the ghost target (castle.json): the final silhouette drawn before the first brick
function ghostOf(plan,site,env){env=mkEnv(env);const P=path(plan.poly,true),y=(x,z)=>env.h(x,z);
 if(site.k==='tower'){const t=plan.towers[site.t];return[{glb:t.k==='round'?'tower_round':t.k==='square'?'tower_square':'tower_d',x:t.x,y:y(t.x,t.z),z:t.z,ry:t.a,sx:1,sy:t.h/17,sz:1}]}
 if(site.k==='gatehouse'||site.k==='gate'){const g=site.gate||plan.gates[site.g];return[{glb:g.k==='main'?'gatehouse':'gate_seers',x:g.x,y:y(g.x,g.z),z:g.z,ry:g.a,sx:1,sy:1,sz:1}]}
 if(site.k==='run'||site.k==='iwall'){const q=site.k==='run'?plan.runs[site.r]:null,pp=site.k==='run'?P:path(plan.inner[site.ig],true),s0=q?q[0]:site.s0,s1=q?q[1]:site.s1,H=site.k==='run'?plan.wallH:7,o=[];
  for(let s=s0;s<s1-.1;s+=8){const e=min(s+8,s1),a=pp.at(s),b=pp.at(e),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,l=hyp(b[0]-a[0],b[1]-a[1]);const gl={x:mx,y:y(mx,mz),z:mz,ry:atan2(-(b[1]-a[1]),b[0]-a[0]),sx:l/8,sy:H/10,sz:1};o.push(Object.assign({glb:'curtain_run'},gl),Object.assign({glb:'wall_walk',sy:1},gl,{y:gl.y+H-1.25}))}return o}
 if(site.b)return[{box:[site.b.w,site.b.H,site.b.d],x:site.b.x,y:y(site.b.x,site.b.z),z:site.b.z,ry:site.b.a}];
 return[]}
// ---------------- state gates (castle.md section 2 and 5): population, builders, wardens, stone, surplus, the Court's own state; never a date ----------------
const STAGES=['C1','C2','C3','C4','C5','C6','C7'];
const WAGES={knights:204,garden:38,cap:.55};
const STAGE_TXT={C1:'Survey and first ring',C2:'Wall runs and towers',C3:'Hall and kitchens',C4:'Quarters and stable yard',C5:'Palace wings and royal lodgings',C6:'Garden and courtyard works',C7:'Optional parts'};
function progress(plan,CS,kind){if(!plan||!CS.sites)return 0;let a=0,b=0;for(const s of sitesOf(plan)){const sel=kind==='walls'?(s.k==='run'||s.k==='tower'||s.k==='iwall'||s.id==='gate.main'):kind==='all'?1:s.st===kind;if(!sel)continue;const n=plan.cnt[s.id]||1;b+=n;if(CS.sites[s.id]===2)a+=n}return b?a/b:0}
const done=(CS,id)=>CS.sites&&CS.sites[id]===2;
function gateOf(st,S,CS){const why=[],need=(c,t)=>{if(!c)why.push(t)},plan=CS&&CS.plan,opened=k=>CS&&CS.stage&&CS.stage[k]!=null,sur=(S.surplus||0)-(S.payroll||0);
 switch(st){
  case'C1':need(S.lodgeStands,'the Lodge stands');need(S.pop>=360,'population 360');need(S.builders>=40,'40 builders');need((S.surplus||0)>=1.5*(S.payroll||0)&&(S.surplus||0)>0,'surplus 1.5 times Court payroll');break;
  case'C2':need(opened('C1'),'stage C1 open');need(S.pop>=450,'population 450');need(S.wardens>=8,'8 wardens');need(S.stone>=120,'dressed stone 120');need(S.steward,'Steward in office');break;
  case'C3':need(opened('C2'),'stage C2 open');need(S.pop>=500,'population 500');need(S.hearthOk,'Hearth Fund healthy');need(progress(plan,CS,'walls')>=.6,'wall at 60 percent');break;
  case'C4':need(opened('C3'),'stage C3 open');need(S.pop>=550,'population 550');need(sur>=WAGES.knights,'surplus covers the knights\' wages');break;
  case'C5':need(opened('C4'),'stage C4 open');need(S.pop>=650,'population 650');need(done(CS,'hall'),'great hall roofed');break;
  case'C6':need(opened('C5'),'stage C5 open');need(S.pop>=700,'population 700');need(done(CS,'cis'),'cistern built');need(S.gardenersHoused,'gardeners housed');break;
  case'C7':need(opened('C5'),'stage C5 open');need(sur>=30,'surplus for small parts');break}
 return{ok:!why.length,why}}
// layer A (the old Court row): the entry for the foundational roll in layout 16.2b
function lodgeEligible(S){const why=[],n=(c,t)=>{if(!c)why.push(t)};n(S.pop>=300,'population 300');n(S.villas>=3,'three villas');n(S.market,'a working market');n(S.wardensHall&&S.steward,"Wardens' hall and the Steward's Office");n(S.chest>=2160,'12 days of Court payroll in the Chest');n(S.crownRoadTier>=3,'Crown road at tier 3');return{ok:!why.length,why,id:'pale-lodge'}}
// ---------------- roster: posts fill as income allows, payroll at most 55 percent of Crown income, nobody is ever dismissed ----------------
const ROLES=[['cook','kitchens',6,8,'kit'],['groom','stable',6,6,'stable'],['stablemaster','stable',1,12,'stable'],['farrier','stable',1,10,'stable'],['marshal','knights',1,16,'qrt'],['knight','knights',10,14,'qrt'],['squire','knights',6,8,'qrt'],['guard','guard',12,8,'bar'],
 ['chancellor','court',3,20,'pal.t'],['royal','court',4,50,'pal.lodge'],['servant','household',8,6,'pal.lodge'],['gardener','garden',5,7.6,'gar.work'],['chaplain','chapel',1,10,'chp'],['armourer','guard',1,11,'bar']];
function roster(plan,S,CS){const cap=WAGES.cap*(S.crownIncome||0),room=cap-(S.payroll||0),posts=[];let pay=0;
 const lodged=plan.bl.some(b=>b.lg&&done(CS,b.id)),tre=plan.bl.some(b=>b.tr&&done(CS,b.id));
 for(const[role,grp,n,w,need]of ROLES){const ok=need==='pal.lodge'?lodged:need==='pal.t'?tre:done(CS,need);if(!ok)continue;const have=(S.filled&&S.filled[role])||0;for(let k=have;k<n&&pay+w<=room;k++){pay+=w;posts.push(role)}}
 return{posts,cap,room,add:pay}}
// ---------------- dawn step ----------------
function pickSite(plan,CS,S,day){const rs=mk(CS.os);const open=sitesOf(plan).filter(s=>CS.stage[s.st]!=null&&!CS.sites[s.id]&&s.dp.every(d=>CS.sites[d]>=1)&&!(s.need&&!S[s.need]));
 if(!open.length)return null;const mg=plan.gates[0],cz=centroid(plan.poly)[1],ex=S.recent||{},ws=open.map(s=>{let w=s.w;const dist=hyp(s.x-mg.x,s.z-mg.z);
  if(s.k==='run'||s.k==='tower'||s.k==='iwall'){const m=plan.ord.mode;w*=m==='gate'?Math.exp(-dist/60):m==='hill'?Math.exp(-(s.z-(cz-60))/40):Math.exp(-((cz+60)-s.z)/40);if(ex.torrent)w*=2}
  if((s.id==='bar'||s.id==='qrt')&&ex.incident)w*=2;if((s.id==='hall'||s.k==='gar')&&ex.festival)w*=2;if(s.id==='cis'&&ex.torrent)w*=2;return max(w,1e-6)});
 let t=0;for(const w of ws)t+=w;let x=rs()*t,pick=open[open.length-1];for(let i=0;i<open.length;i++){x-=ws[i];if(x<=0){pick=open[i];break}}CS.os=rs.get();return pick}
const siteCost=(plan,s)=>(plan.cnt[s.id]||0)*DR_PER_PIECE*(s.st<='C2'?ASHLAR_FACTOR:1);
function tick(CS,S,day,envFn){const act={opened:[],start:[],done:[],log:[],survey:false};
 if(!CS.on){if(!S.lodgeStands)return act;Object.assign(CS,{on:1,t0:day,seed:(S.seed>>>0)||20261126,stage:{},hold:{},sites:{},nextOpt:0});act.log.push('works')}
 for(const id of S.finished||[])if(CS.sites[id]!==2){CS.sites[id]=2;act.done.push(id)}
 for(const st of STAGES){if(CS.stage[st]!=null)continue;const g=gateOf(st,S,CS);
  if(g.ok){const h=CS.hold[st]||(CS.hold[st]={d:day,w:1+flr(mk(h32('pause'+st,CS.seed))()*4)});
   if(day-h.d>=h.w){if(st==='C1'&&!CS.plan){CS.plan=makePlan(envFn?envFn():{seed:CS.seed});CS.plan.builders=S.builders;CS.os=CS.plan.ord.stream;act.survey=true}CS.stage[st]=day;act.opened.push(st)}}
  else CS.hold[st]=null}
 const plan=CS.plan;if(!plan)return act;
 const active=sitesOf(plan).filter(s=>CS.sites[s.id]===1).length,cap=Math.min(2,Math.max(1,Math.floor(.25*(S.builders||0)/4)));let room=cap-active;
 for(let guard=0;room>0&&guard<4;guard++){const s=pickSite(plan,CS,S,day);if(!s)break;
  if(s.st==='C7'&&day<(CS.nextOpt||0))break;const cost=siteCost(plan,s);if((S.chest||0)-(S.reserve||0)<.2*cost)break;
  CS.sites[s.id]=1;act.start.push(s.id);room--;if(s.st==='C7')CS.nextOpt=day+2+flr(mk(CS.os)()*4)}
 if(!CS.done&&sitesOf(plan).every(s=>CS.sites[s.id]===2)){CS.done=day;act.log.push('castle.done')}
 return act}
// ---------------- hooks: the game closure supplies what it owns through ctx; nothing here reads a global ----------------
// ctx: agents() st() ec() dr day() seed() hAt tread(x,z) tier(x,z) startLot lots() log(txt) KR blk mark crownSurplus() courtPayroll() artificer() gardenersHoused() lodgeStands() recent() env (overrides for makePlan)
const CS={};
const saveState=()=>JSON.parse(JSON.stringify(CS)),loadState=s=>{for(const k of Object.keys(CS))delete CS[k];if(s)Object.assign(CS,JSON.parse(JSON.stringify(s)));SITES.delete(CS.plan)},reset=()=>{for(const k of Object.keys(CS))delete CS[k]};
function install(OORT,ctx){ctx=ctx||{};if(ctx.KR)ctx.KR.castle=4;
 const gEnv=()=>Object.assign({seed:ctx.seed?ctx.seed():20261126,h:ctx.hAt,wear:ctx.tread||(()=>0),pathTier:ctx.tier||(()=>0)},ctx.env||{});
 const mkS=()=>{const ag=ctx.agents(),ST=ctx.st(),EC=ctx.ec&&ctx.ec(),DR=ctx.dr||1,lots=ctx.lots(),chest=EC?EC.chest.v/DR:0,d=ctx.day();
  const hist=CS.hist||(CS.hist=[]);hist.push([d,chest]);while(hist.length>11)hist.shift();const h0=hist[0],sur=ctx.crownSurplus?ctx.crownSurplus():Math.max(0,(chest-h0[1])/Math.max(1,d-h0[0]));
  return{seed:ctx.seed?ctx.seed():20261126,pop:ag.length,builders:ag.filter(a=>a.cls==='worker'&&!a.job).length,wardens:ag.filter(a=>a.cls==='warden').length,stone:ST.ashlar|0,steward:ag.some(a=>a.cls==='ruler'),
   chest,reserve:EC&&EC.reserve!=null?EC.reserve/DR:8*(ctx.courtPayroll?ctx.courtPayroll():120),surplus:sur,payroll:ctx.courtPayroll?ctx.courtPayroll():120,crownIncome:sur+(ctx.courtPayroll?ctx.courtPayroll():120),hearthOk:EC?EC.hearth.v>0:true,
   gardenersHoused:ctx.gardenersHoused?ctx.gardenersHoused():true,artificer:ctx.artificer?ctx.artificer():ag.some(a=>a.cls==='artisan'),lodgeStands:ctx.lodgeStands?ctx.lodgeStands():lots.some(l=>l.kind==='lodge'&&l.done),
   finished:lots.filter(l=>l.castle&&l.done).map(l=>l.castle),recent:ctx.recent?ctx.recent():{}}};
 OORT.on('dawn','castle',()=>{const S=mkS(),act=tick(CS,S,ctx.day(),gEnv);
  if(act.survey&&ctx.log)ctx.log(`Day ${ctx.day()}: the surveyors drive pegs and run rope on the Crown shelf. The plan of the castle is drawn: a ${CS.plan.tp} ${CS.plan.cls} ward of ${Math.round(CS.plan.per)} m with ${CS.plan.towers.length} towers (${S.builders} builders in town).`);
  for(const st of act.opened)if(ctx.log&&st!=='C1')ctx.log(`Day ${ctx.day()}: the Crown Works open a new stage: ${STAGE_TXT[st]}.`);
  for(const id of act.start){const s=siteById(CS.plan,id),L=ctx.startLot(0,'castle',{x:s.x,z:s.z,rot:0,castle:id,noLog:1});if(!L)CS.sites[id]=0;else if(ctx.log)ctx.log(`Day ${ctx.day()}: ground is broken for <b>${s.nm||id}</b> at the castle.`)}
  if(act.log.includes('castle.done')&&ctx.log)ctx.log(`Day ${ctx.day()}: the castle is finished. The banner goes up when the Queen is in residence.`);
  if(CS.plan&&OORT.emit){const r=roster(CS.plan,S,CS);if(r.posts.length)OORT.emit('castle.posts',r)}},{order:80});
 // the lot blueprint hook: blueprint(L,kind) must start with  if(OORT.first('lot.blueprint',L,kind))return;
 OORT.handle('lot.blueprint','castle',(L,kind)=>{if(kind!=='castle'||!CS.plan)return;const b=buildSite(CS.plan,L.castle,gEnv()),s=siteById(CS.plan,L.castle),pc=CS.plan.pc,dx=pc[0]-s.x,dz=pc[1]-s.z,dl=hyp(dx,dz)||1;
  Object.assign(L,{kind:'castle',x:s.x,z:s.z,rot:0,y:b.base,lo:b.base-.5,shape:[1,1],ps:b.ps,nf:b.nf,n:0,placed:0,rad:6,nsc:b.nsc,crew:s.k==='tower'||s.k==='gatehouse'?6:4,hgt:b.hgt,name:b.name,fx:b.fx,ghost:ghostOf(CS.plan,s,gEnv()),builders:[],
   sx:s.x+dx/dl*7,sz:s.z+dz/dl*7});L.b={x0:L.sx-2,x1:L.sx+2,z0:L.sz-2,z1:L.sz+2,off:true};if(ctx.blk)ctx.blk.push(L.b);if(ctx.mark)ctx.mark(L.sx,L.sz,2.6,2);return true});
 OORT.filter('foundational.eligible','castle',(list,s)=>{if(CS.on||!s)return list;const e=lodgeEligible({pop:s.pop,villas:s.villas,market:s.market,wardensHall:s.wardensHall,steward:s.steward,chest:s.chest,crownRoadTier:s.crownRoadTier});return e.ok?list.concat([{id:'pale-lodge',need:1}]):list});
 return CASTLE}
const CASTLE={VERSION,STAGES,STAGE_TXT,TEMP,ENV0,WAGES,makePlan,sitesOf,siteById,buildSite,ghostOf,gateOf,lodgeEligible,roster,progress,tick,pickSite,siteCost,install,saveState,loadState,reset,state:CS,path,rhit,pip,mk,h32};
return CASTLE})();
if(typeof module!=='undefined')module.exports=CASTLE;
