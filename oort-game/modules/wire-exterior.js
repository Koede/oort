// wire-exterior.js - glue for modules/exterior.js (building exteriors). Inline AFTER exterior.js and BEFORE the
// "// ---------- seed the city ----------" marker, in the same script as base.html (it reassigns blueprint, place, bake, put, sculpt).
// Debug handle: window.__EX = {W (tracked window glass), n (lots restyled), off()}.
const EXW=[];let EXN=-1,EXD=0,EXn=0;
const GTRI=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0],3));g.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));g.setIndex([0,1,2]);return g})();
function exTrack(i,p){if(i<0)return;EXW.push({i,lit:p.lit!==false,j:((EXTERIOR.hash(p.x,p.z,p.y)%100)/100-.5)*.3});if(p.anc)p.anc.glass=i;EXD=1}
function exCtx(){return{force:window.__EX&&__EX.force,shape:window.__EX&&__EX.shape,seed:typeof WORLD_SEED!=='undefined'?WORLD_SEED:0,temples:lots.filter(l=>l.kind==='temple'),C:{LIME,SLATE,BRASS,INDIGO,AMBER,TIMBER,CYAN}}}
// 1. restyle the piece stream right after blueprint() makes it
{const bp0=blueprint;blueprint=function(L,kind){if(kind==='hall'&&!(window.__EX&&__EX.disabled))L.noTur=!EXTERIOR.keepTurret(L.x,L.z,typeof WORLD_SEED!=='undefined'?WORLD_SEED:0);const r=bp0(L,kind);try{if(L&&L.kind===kind&&!(window.__EX&&__EX.disabled)&&EXTERIOR.restyle(L,kind,exCtx()))EXn++}catch(e){console.warn('exterior restyle',e)}return r}}
// 2. track window glass instances in G as builders set them
{const pl0=place;place=function(L,p,a){if(!p||!p.xw)return pl0(L,p,a);let gi=-1;const put0=put;put=function(m,...q){const i=put0(m,...q);if(m===G&&gi<0)gi=i;return i};try{return pl0(L,p,a)}finally{put=put0;if(gi>=0)exTrack(gi,p)}}}
// 3. bake: smooth plaster, gable faces and rain streaks join the building's one mesh; glass re-put on load is tracked
{const bk0=bake;bake=function(L,all){if(!L||!L.ex)return bk0(L,all);
 const q=all?L.ps.filter(p=>!p.sc&&!p.strike&&p.g&&p.g!==2):null;let k=0;const put0=put,sc0=sculpt;
 if(all)put=function(m,...a){const i=put0(m,...a);if(m===G){const p=q[k++];if(p&&p.xw)exTrack(i,p)}return i};
 sculpt=function(){const S=sc0(),m0=S.mesh;S.mesh=function(par){try{exAdd(S,L)}catch(e){console.warn('exterior bake',e)}return m0.call(S,par)};return S};
 try{return bk0(L,all)}finally{put=put0;sculpt=sc0}}}
function exAdd(S,L){const R=EXTERIOR.plasterRects(L,L.ps);L.ex.nRects=R.length;L.ex.nPl=L.ps.filter(p=>p.pl).length;
 for(const q of R){if(q.arc){const n=Math.max(2,Math.ceil((q.a1-q.a0)/.2)),geo=new THREE.CylinderGeometry(1,1,1,n,1,true,q.a0,q.a1-q.a0);S.add(geo,q.c,q.cx,q.y,q.cz,q.r,q.h,q.r,0,0,0,q.sh);geo.dispose()}else S.add(GQ,q.c,q.x,q.y,q.z,q.w,q.h,1,q.ry,0,0,q.sh)}
 for(const q of(L.ex.streaks||[]))S.add(GQ,q.c,q.x,q.y,q.z,q.w,q.h,1,q.ry,0,0,q.sh);
 const g=L.ex.gable;if(g){const ang=(L.rot||0)+(g.turn?Math.PI/2:0),cr=Math.cos(ang),sr=Math.sin(ang);for(const sx of[-1,1]){const lx=sx*(g.hw+.015);
  S.add(GTRI,g.col,L.x+lx*cr,L.y+g.T-.02,L.z-lx*sr,2*g.hd+.06,g.hd*Math.tan(.72)+.04,1,ang+sx*Math.PI/2)}}}
// 4. dark glass by day, warm light at night (G's material is scaled by .3+.7*night in base.html)
function exNight(){if(!EXW.length)return;if(!EXD&&Math.abs(night-EXN)<.012)return;EXN=night;EXD=0;const a=G.instanceColor;let lo=1e9;
 for(const w of EXW){if(w.i>=G.count)continue;const c=EXTERIOR.nightColor(night,w.lit,w.j);a.setXYZ(w.i,c[0],c[1],c[2]);if(w.i<lo)lo=w.i}
 if(lo<1e9)G.d0=Math.min(G.d0,lo)}
OORT.on('frame','exterior',()=>exNight());
window.__EX={W:EXW,get n(){return EXn},setHour(h){OORT.clock.setT(Math.floor(OORT.clock.T)+h)},get night(){return night},make(kind,x,z,rot){const L=startLot(1,kind,{x,z,rot:rot||0});if(!L)return -1;L.n=L.placed=L.ps.length;L.b.off=false;complete(L,null,1);return lots.indexOf(L)}};
// 5. smith2.js: swap the smithy and Steel Shed box groups for stone-and-slate and brick-and-tile buildings (same stages and handles).
if(typeof sxSmithyGroup==='function'){sxSmithyGroup=function(){return EXTERIOR.smithyGroup(THREE,typeof WORLD_SEED!=='undefined'?WORLD_SEED:0)};sxShedGroup=function(){return EXTERIOR.shedGroup(THREE,typeof WORLD_SEED!=='undefined'?WORLD_SEED:0)}}
