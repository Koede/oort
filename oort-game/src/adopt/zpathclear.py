# adopt group: pathclear (Forest 4 Dec 2026: "dont let building to be built on top of existing paths, just next to them").
# Runs inside build.py via exec (rep and s available). Sorts last on purpose: it wraps the site that findSite or the caller chose, after every other module has had its say.
# Before: findSite only refused footprint cells with tread >= 6, so faint trails (3 to 5.9) were built over, and sites handed in by callers (Seers' Lodge, civic halls) were never checked at all.
# Now: every lot (except castle, great tower and redevelopment lots, which replace what stood there) is checked against tread >= 3 over its whole footprint plus 0.6 m.
# A self-sited lot retries findSite (same growth stream, so only layouts that would have hit a path change); a caller-sited lot is nudged outward in a spiral up to 14 m to the nearest clear, level, free spot,
# and keeps its original spot only when no clear spot exists, so a story building is never lost.
rep("function startLot(quiet,kind,at){","""const PCR={castle:1,great:1};
function pcHits(x,z,R){let n=0;for(let dz=-R;dz<=R;dz+=1)for(let dx=-R;dx<=R;dx+=1){if(dx*dx+dz*dz>R*R)continue;const px=x+dx,pz=z+dz;if(px<-165||px>165||pz<-228||pz>-2)continue;if(tread[CJ(pz)*GW+CI(px)]>=3)n++}return n}
function pcFree(x,z,R,kind){if(x<-160||x>160||z<-222||z>-4)return false;if(lots.some(L=>Math.hypot(L.x-x,L.z-z)<(L.rad||KR.hall)+R+1))return false;let hi=-1e9,lo=1e9;for(let dz=-R;dz<=R;dz+=1.5)for(let dx=-R;dx<=R;dx+=1.5){if(dx*dx+dz*dz>R*R)continue;const q=CJ(z+dz)*GW+CI(x+dx);if(solid[q])return false;const h=hg[q];if(h>hi)hi=h;if(h<lo)lo=h}return hi-lo<=3.2}
function pcClear(L,kind,fixed,retry){if(!L||L.castle||L.rdk||PCR[kind])return L;const R=(KR[kind]||4)+.6;if(!pcHits(L.x,L.z,R))return L;
 if(!fixed){for(let t=0;t<12;t++){const N=retry();if(!N)break;if(!pcHits(N.x,N.z,R))return N}return null}
 for(let r=2;r<=14;r+=1.5)for(let k=0;k<12;k++){const a=k/12*Math.PI*2,x=L.x+Math.cos(a)*r,z=L.z+Math.sin(a)*r;if(pcFree(x,z,R,kind)&&!pcHits(x,z,R))return Object.assign({},L,{x,z})}
 return L}
function startLot(quiet,kind,at){""")
rep("FK=kind;const L=at||findSite(KR[kind],(x,z)=>s===1?x*.12:s===2?-x*.12:s===3?-z*.12:-Math.hypot(x-ORG.px,z-ORG.pz)*.15);if(!L)return null;",
    "FK=kind;const pcB=(x,z)=>s===1?x*.12:s===2?-x*.12:s===3?-z*.12:-Math.hypot(x-ORG.px,z-ORG.pz)*.15;let L=at||findSite(KR[kind],pcB);if(L)L=pcClear(L,kind,!!at,()=>findSite(KR[kind],pcB));if(!L)return null;")
# findSite and the bldtypes siting: the footprint test refuses faint trails too (tread >= 3, was 6), so one search finds a clear site instead of failing and retrying.
for rr in ('.6','.8'):  # findSite (.6) and bldtypes choose1 (.8)
    a="const R=rad+"+rr+";for(let dz=-R;dz<=R&&ok;dz+=1.5)for(let dx=-R;dx<=R;dx+=1.5){if(dx*dx+dz*dz>R*R)continue;const q=CJ(pz+dz)*GW+CI(px+dx);if(solid[q]||tread[q]>=6){ok=0;break}"
    rep(a,a.replace("tread[q]>=6","tread[q]>=3"))
