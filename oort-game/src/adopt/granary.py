# Granary group (thread "Upgrade the Granary model"). One file, rep() only.
# 1. gnView keeps the procedural builder as gnViewProc (fallback when the private pack is missing).
# 2. gnView then dresses a granary with real pack pieces (sacks, barrels, a crate, a cart) when PK.ok.
# 3. Debug hooks on window.__oort: gnDbgMake places a finished granary, gnDbgSite finds a free granary site.
def _g_rep(a,b):
    global s
    assert s.count(a)==1,('granary anchor',a[:60],s.count(a)); s=s.replace(a,b)

_G_NEW = r"""function gnView(B){if(B.kind==='granary'){try{gnModelGranary(B);gnPackDress(B);return}catch(e){console.warn('[granary] model failed, procedural kept',e)}}gnViewProc(B)}
// Modeled raised granary (three.js only): timber store on stone staddles with mouse-guard caps, plank walls, steep shingled roof with eaves,
// loading hatch with hoist beam, ladder to the door, two round grain bins. Local space: +Z is the front (door side), ground at y = 0.
// Parts are tagged userData.s = 2 (below the final stage 3), so gnShow shows the store once it is finished.
function gnModelGranary(B){if(!GNV[B.id]){const g=new THREE.Group,y=hAt(B.x,B.z);g.position.set(B.x,y,B.z);g.rotation.y=B.rot;scene.add(g);GNV[B.id]={g,fill:[]}}
 const V=GNV[B.id],g=V.g,S=(m)=>{m.userData.s=2;return m},P=(geo,col,x,y,z,sx,sy,sz,rx)=>{const m=S(part(geo,col,g,x,y,z,sx,sy,sz));if(rx)m.rotation.x=rx;return m};
 const STONE=0x8f877a,STONE2=0x7a7468,GUARD=0x5d5c66,PL=0xa8835a,PL2=0x8c6a44,DARK=0x3f2c1c,TIMB=0x6b4a2b,ROOF=0x7a6a50,ROOF2=0x6a5b45,BIN=0xb49560,BIN2=0x8d6f3e;
 // staddles and mouse-guard caps (the round caps stop rats climbing the posts)
 for(const[dx,dz]of[[-2.4,-1.5],[0,-1.5],[2.4,-1.5],[-2.4,1.5],[0,1.5],[2.4,1.5]]){P(GU,(dx+dz)&1?STONE:STONE2,dx,.45,dz,.9,.9,.9);P(GU,GUARD,dx,.98,dz,1.85,.12,1.85)}
 // floor: two sills along z, cross joists, planked floor
 for(const dx of[-2.6,2.6])P(GB,TIMB,dx,1.0,0,.32,.3,4.8);for(const dz of[-1.5,0,1.5])P(GB,TIMB,0,1.02,dz,6.6,.22,.3);
 P(GB,PL2,0,1.2,0,6.6,.12,4.8);
 // walls: plank body, board lines on front and back, corner posts
 P(GB,PL,0,2.45,0,6.0,2.5,4.2);
 for(let k=-4;k<=4;k++){for(const sz of[-1,1])P(GB,DARK,k*.68,2.45,sz*2.11,.04,2.5,.03)}
 for(const sx of[-1,1])for(const sz of[-1,1])P(GB,TIMB,sx*2.95,2.45,sz*2.05,.28,2.56,.28);
 // front door, loading hatch above it and the hoist beam over the hatch
 P(GB,DARK,0,2.1,2.13,1.5,1.85,.06);P(GB,TIMB,0,3.12,2.15,1.8,.14,.1);
 P(GB,DARK,0,3.6,2.13,1.1,.8,.05);P(GB,TIMB,0,4.05,2.2,1.4,.14,.14);P(GB,TIMB,0,3.95,2.6,.12,.12,1.8);
 const pul=P(GC,GUARD,0,4.0,3.5,.28,.12,.28);pul.rotation.x=PI/2;
 // ladder from the ground up to the door sill (rails and rungs)
 const LA=-.8,ax=[0,.69,-.72],cy=.575,cz=2.7;
 for(const sx of[-.42,.42])P(GB,TIMB,sx,cy,cz,.07,1.7,.07,LA);
 for(let k=-2;k<=2;k++){const t=k*.32;P(GB,TIMB,ax[0]*t,cy+ax[1]*t,cz+ax[2]*t,.9,.05,.06,LA)}
 // roof: steep shingled slopes with eaves, ridge beam, rafters at the eaves
 for(const sz of[-1,1]){const r=P(GB,sz>0?ROOF:ROOF2,0,4.62,sz*1.15,6.8,.13,3.32,sz*.7);r.userData.roof=1}
 P(GB,TIMB,0,5.6,0,6.9,.22,.22);
 for(const dx of[-3.2,-1.6,0,1.6,3.2])for(const sz of[-1,1])P(GB,DARK,dx,4.4,sz*2.2,.1,.1,.1);
 // round grain bins on the back side, with plinth and cone roofs
 for(const[bx,bz]of[[-5.0,-1.2],[5.1,-1.2]]){P(GC,STONE2,bx,.12,bz,1.7,.24,1.7);P(GC,BIN,bx,1.42,bz,1.25,2.6,1.25);
  for(let k=0;k<3;k++)P(GC,BIN2,bx,.7+k*.9,bz,1.27,.05,1.27);P(GK,ROOF,bx,3.5,bz,1.45,1.1,1.45)}
 // fill: sacks visible inside the store when the grain stock rises (grain.js toggles these)
 for(let k=0;k<14;k++){const m=part(GB,k%3?0xd9b25a:0xc9a24c,g,-2.6+(k%7)*.8,1.4+(k/7|0)*.34,-.1+(k%2)*.3,.6,.3,.42);m.userData.fill=k;V.fill.push(m)}
 return V}
// private pack dressing: sacks and barrels by the door, a crate and a cart in the yard (local space of the granary group)
const GNPK=[['decor.sack.1',.62,0,2.1,3.3,.3],['decor.sack.1',.62,0,2.9,3.6,1.1],['decor.sack.1',.62,0,1.5,3.9,2.2],['prop.barrel',.95,0,-3.1,3.4,0],['prop.barrel',.95,0,-2.4,3.9,0],['mining.PP_Crate_Wooden_03',.75,0,3.7,-2.9,0],['mining.PP_Horse_Cart_Used_02',1.7,0,-6.2,-3.9,.5]];
async function gnPackDress(B){if(typeof PK==='undefined'||!PK.ok)return;const V=GNV[B.id];if(!V)return;
 for(const[id,h,ax,dx,dz,ry]of GNPK){const w=await pkGet(id);if(!w)continue;if(GNV[B.id]!==V)return;pkSize(w,h,'y');
  w.position.set(dx,0,dz);w.rotation.y=ry;V.g.add(w);(V.pk||(V.pk=[])).push(w)}}
function gnDbgMake(kind,x,z,rot){const B=gnMk(kind,x,z,rot||0,{});B.on=1;B.go=0;B.st=GNS[kind].length;gnShow(B);return B.id}
function gnDbgSite(){return gnSite('granary',[[ML.x,ML.z],...plots.map(p=>[p.x,p.z])],{L:30,reach:45,slope:2.2,tries:600})}
"""

_g_rep("function gnView(B){", _G_NEW + "function gnViewProc(B){")
_g_rep("get PKL(){return PKL},", "get PKL(){return PKL},gnDbgMake,gnDbgSite,")
