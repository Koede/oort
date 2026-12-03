# adopt group: buildhelp. The player fetches parts from the yards, carries them to a site, stacks them into the site's
# stock, or lays a chosen ground-level piece in reach (free placement: Forest chose it on 3 Dec 2026). Runs in build.py via exec (rep, s available), inserted before the LAST "seed the city" marker,
# so acts, lots, ST, take, place and lift already exist. Everything is inside one IIFE; only window.BH is global.
# Interaction is through the existing acts list (E), so no new keys. Money: none (a player's hod is free, see ADOPT note).
# Scaffold climbing is NOT in this group: pieces whose lift is above ground are refused with a message.
_BH_JS=r"""
// ---------- adopt group: buildhelp (player fetches, carries and lays parts) ----------
(function(){try{
const BH={hold:null,mesh:null,n:0,CFG:{hodBricks:12,hodBeams:2,yardR:4.5,siteR:9}};
window.BH=BH;
const bhSay=t=>{try{if(window.OORT&&OORT.toast)OORT.toast(t,{prio:'info',kind:'build'})}catch(e){}try{say('',t)}catch(e){}};
const bhSite=()=>{if(!PL)return null;let b=null,bd=1e9;for(const L of lots){if(!L.active||L.done||!L.ps||!L.ps.length)continue;const d=Math.hypot(L.x-PL.x,L.z-PL.z),rr=(L.rad||6)+BH.CFG.siteR;if(d<rr&&d<bd){bd=d;b=L}}return b};
const bhWhat=h=>h.kind==='brick'?'bricks':'beams';
function bhMesh(){if(BH.mesh)return BH.mesh;const h=BH.hold;const geo=h.kind==='brick'?new THREE.BoxGeometry(.9,.42,.6):new THREE.BoxGeometry(2.2,.2,.22);BH.mesh=new THREE.Mesh(geo,lam(h.kind==='brick'?LIME[0]:TIMBER));scene.add(BH.mesh);return BH.mesh}
function bhDrop(){if(BH.mesh){scene.remove(BH.mesh);BH.mesh.geometry.dispose();BH.mesh=null}BH.hold=null}
function bhTake(kind){
  if(BH.hold){bhSay('You are already carrying '+bhWhat(BH.hold)+'.');return}
  const k=kind==='brick'?'ashlar':'beam',n=Math.min(kind==='brick'?BH.CFG.hodBricks:BH.CFG.hodBeams,ST[k]|0);
  if(n<1){bhSay('The yard has none of those to spare just now.');return}
  ST[k]-=n;BH.hold={kind,k,n};bhMesh();
  bhSay('You lift '+(kind==='brick'?'a hod of '+n+' bricks':n+' beams')+'. Carry it to a site and press E.');
}
function bhDeliver(L){
  const h=BH.hold;L[h.k==='ashlar'?'st':'bm']+=h.n;
  bhSay('You stack '+h.n+' '+bhWhat(h)+' into the yard at '+L.name+'. The crew will lay them.');
  bhDrop();
}
// Free placement (Forest, 3 Dec): the player picks any unplaced ground-level piece within reach, in front of them.
// The chosen piece is swapped into the build-order slot L.n, then take() lays it (and its same-kind neighbours).
function bhPlace(L){
  if(L.placed>=L.ps.length){bhSay(L.name+' is already finished.');return}
  const fx=PL.x-Math.sin(yaw)*2.5,fz=PL.z-Math.cos(yaw)*2.5;let bi=-1,bd=1e9;
  for(let k=L.n;k<L.ps.length;k++){const p=L.ps[k];if(!p||p.sc||p.strike||lift(L,p)>0)continue;const d=Math.hypot(p.x-fx,p.z-fz),dp=Math.hypot(p.x-PL.x,p.z-PL.z);if(dp>7)continue;if(d<bd){bd=d;bi=k}}
  if(bi<0){bhSay('No open spot in reach. Face a bare patch of the site, or climb is not in yet.');return}
  if(bi!==L.n){const t=L.ps[L.n];L.ps[L.n]=L.ps[bi];L.ps[bi]=t}
  const bag=take(L);
  if(!bag){bhSay('The site has no stone for the next piece. Bring a hod of bricks.');return}
  for(const q of bag)place(L,q,null);
  BH.n+=bag.length;
  try{if(window.PSK)PSK.act('craftDone')}catch(e){}
  bhSay('You lay '+bag.length+' '+(bag.length===1?'piece':'pieces')+' at '+L.name+'. '+L.placed+' of '+L.ps.length+' done.');
  if(L.done)bhSay(L.name+' is finished, and you helped.');
}
// Yards: the mason's yard holds the bricks (ST.ashlar), the sawpit holds beams (ST.beam)
acts.push({x:MY.x,z:MY.z,get y(){return undefined},r:BH.CFG.yardR,lab:()=>BH.hold?'Yard: put down your load first':'Pick up a hod of bricks',fn:()=>bhTake('brick')});
acts.push({x:SP.x,z:SP.z,get y(){return undefined},r:BH.CFG.yardR,lab:()=>BH.hold?'Yard: put down your load first':'Pick up two beams',fn:()=>bhTake('beam')});
// Site: the nearest active lot. One act that follows the nearest site, so E stacks a load or lays the next bag
acts.push({get x(){const L=bhSite();return L?L.x:1e9},get z(){const L=bhSite();return L?L.z:1e9},get y(){const L=bhSite();return L?L.y:undefined},get r(){return BH.CFG.siteR},
  lab:()=>{const L=bhSite();if(!L)return'';return BH.hold?'Stack '+bhWhat(BH.hold)+' at '+L.name:'Lay the next pieces at '+L.name},
  fn:()=>{const L=bhSite();if(!L)return;return BH.hold?bhDeliver(L):bhPlace(L)}});
// Per frame: the load follows the player's right hand, a little ahead of the camera
BH.tick=function(dt){if(!BH.hold||!BH.mesh||!PL)return;const m=BH.mesh;m.position.set(PL.x-Math.sin(yaw)*.85+Math.cos(yaw)*.35,PL.y+1.25,PL.z-Math.cos(yaw)*.85-Math.sin(yaw)*.35);m.rotation.y=yaw}
}catch(e){console.warn('buildhelp',e)}})();
if(window.BH)0;
"""
_m='// ---------- seed the city ----------';_i=s.rindex(_m)
s=s[:_i]+_BH_JS+"\n"+s[_i:]
rep("OORT.frame(dt);","OORT.frame(dt);if(window.BH)BH.tick(dt);")
