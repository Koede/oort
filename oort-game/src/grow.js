const RG=()=>OORT.rng('growth')(); // #58: growth has its own saved stream
// organic plot siting (layout design growth algorithm, growth-sim.py): plots are cut beside worn paths, set back by density,
// face the path with a little wobble, keep alleys between neighbours, and prefer the ground their kind likes.
let FK='hall';
const AFF={hall:(x,z,h)=>.5*Math.exp(-Math.hypot(x,z+66)/100)+.5*Math.exp(-Math.min(Math.hypot(x-MY.x,z-MY.z),Math.hypot(x-BK.x,z-BK.z),Math.hypot(x-105,z+37))/100),
 dome:(x,z,h)=>Math.exp(-Math.hypot(x,z+66)/45),tower:(x,z,h,cv)=>(h>4?1:.3)/(1+Math.exp(-(cv-.5)*1.5)),great:()=>1};
function findSite(rad,bias){const cand=[];for(let c=GW*4;c<NC-GW*4;c++)if(tread[c]>=6&&!(solid[c]&1))cand.push(c);if(!cand.length)return null;let best=null,bs=-1e9;
 for(let t=0;t<320;t++){const c=cand[RG()*cand.length|0],i=c%GW,j=c/GW|0;if(i<5||i>GW-6)continue;
  let sw=0,sx=0,sz=0,sxx=0,szz=0,sxz=0;for(let dj=-3;dj<=3;dj++)for(let di=-3;di<=3;di++){const v=Math.min(tread[(j+dj)*GW+i+di],80);if(v<3)continue;sw+=v;sx+=v*di;sz+=v*dj;sxx+=v*di*di;szz+=v*dj*dj;sxz+=v*di*dj}
  if(!sw)continue;const mx=sx/sw,mz=sz/sw,cxx=sxx/sw-mx*mx,czz=szz/sw-mz*mz,cxz=sxz/sw-mx*mz,th=.5*Math.atan2(2*cxz,cxx-czz),side=RG()<.5?1:-1,nx=-Math.sin(th)*side,nz=Math.cos(th)*side;
  const x=wx(i),z=wz(j),dens=Math.exp(-Math.hypot(x,z+66)/110),off=1.5+3.5*(1-dens)+RG()*1.5+rad,px=x+nx*off,pz=z+nz*off;
  if(px<-160||px>160||pz<-222||pz>-4)continue;const gap=1.5+2*(1-dens);if(lots.some(L=>Math.hypot(L.x-px,L.z-pz)<(L.rad||KR.hall)+rad+gap))continue;
  let ok=1,hi=-1e9,lo=1e9;const R=rad+.6;for(let dz=-R;dz<=R&&ok;dz+=1.5)for(let dx=-R;dx<=R;dx+=1.5){if(dx*dx+dz*dz>R*R)continue;const q=CJ(pz+dz)*GW+CI(px+dx);if(solid[q]||tread[q]>=6){ok=0;break}const h=hg[q];if(h>hi)hi=h;if(h<lo)lo=h}
  if(!ok||hi-lo>3.2)continue;if(FK==='tower'&&Math.abs(px)<7+.12*Math.abs(pz+66)&&pz<-40)continue;
  let loc=0,n=0;for(let a=0;a<8;a++){loc+=hAt(px+Math.cos(a)*14,pz+Math.sin(a)*14);n++}const h=hAt(px,pz),cv=h-loc/n;
  const nb=Math.min(5,lots.filter(L=>L.done&&Math.hypot(L.x-px,L.z-pz)<18).length),fl=1-Math.max((hi-lo)/(2*rad)-.05,0)*4;
  const s=2*(AFF[FK]||AFF.hall)(px,pz,h,cv)+nb/5+1.5*fl+RG()*.6+bias(px,pz)*.01;
  if(s>bs){bs=s;best={x:px,z:pz,rot:Math.atan2(x-px,z-pz)+(RG()-.5)*.24}}}
 return best}
// pioneer trails: every other dawn someone walks out from the edge of town to open ground, so new frontage keeps appearing
function grPioneer(){const D=lots.filter(l=>l.done);if(!D.length)return;const L=pickR(RG,D);let best=null,bs=-1;
 for(let k=0;k<60;k++){const a=RG()*PI*2,r=20+RG()*25,x=L.x+Math.cos(a)*r,z=L.z+Math.sin(a)*r;if(x<-160||x>160||z<-222||z>-6)continue;const c=CJ(z)*GW+CI(x);if(solid[c]||tread[c]>=3)continue;
  const g=Math.abs(hAt(x+2,z)-hAt(x-2,z))+Math.abs(hAt(x,z+2)-hAt(x,z-2));if(g>1.8)continue;const s=(AFF.hall(x,z,0))+RG()*.4;if(s>bs){bs=s;best=[x,z]}}
 if(!best)return;const fx=L.x+Math.sin(L.rot)*(L.rad+2),fz=L.z+Math.cos(L.rot)*(L.rad+2);for(let k=0;k<2;k++)for(const p of astar(fx,fz,best[0],best[1]))walk(p[0],p[1],6)}
