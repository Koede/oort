# adopt group: buildhelp. The player fetches parts from the yards, carries them to a site, stacks them into the site's
# stock, or lays a chosen ground-level piece in reach (free placement: Forest chose it on 3 Dec 2026). Runs in build.py via exec (rep, s available), inserted before the LAST "seed the city" marker,
# so acts, lots, ST, take, place and lift already exist. Everything is inside one IIFE; only window.BH is global.
# Interaction is through the existing acts list (E), so no new keys. Money: none (a player's hod is free, see ADOPT note).
# Scaffold climbing is NOT in this group: pieces whose lift is above ground are refused with a message.
_BH_JS=r"""
// ---------- adopt group: buildhelp (player fetches, carries and lays parts) ----------
(function(){try{
const BH={level:0,lot:null,hold:null,mesh:null,n:0,streak:0,bonus:0,last:0,fx:[],lastXZ:null,CFG:{hodBricks:12,hodBeams:2,kg:{brick:1.8,beam:6},yardR:4.5,siteR:9,beat:1.1,win:.25,gap:.35,slowFrom:.75,slowTo:.6}};
window.BH=BH;BH.stock=()=>ST;BH.siteIdx=()=>lots.indexOf(bhSite());BH.ladderXZ=()=>{const g=bhLadder();return g?[g.x,g.z]:null}; // test hook: the yard stock object
const bhNow=()=>performance.now()/1000;
const bhSay=t=>{try{if(window.OORT&&OORT.toast)OORT.toast(t,{prio:'info',kind:'build'})}catch(e){}try{say('',t)}catch(e){}};
const bhCap=()=>{const C=window.__CRAFT;try{return C?C.capacity():40}catch(e){return 40}};
const bhPack=()=>{const C=window.__CRAFT;try{return C?C.weight():0}catch(e){return 0}};
const bhHeldKg=()=>BH.hold?BH.hold.n*BH.CFG.kg[BH.hold.kind]:0;
const bhSite=()=>{if(!PL)return null;if(BH.level>0&&BH.lot&&BH.lot.active&&!BH.lot.done)return BH.lot;let b=null,bd=1e9;for(const L of lots){if(!L.active||L.done||!L.ps||!L.ps.length)continue;const d=Math.hypot(L.x-PL.x,L.z-PL.z),rr=(L.rad||6)+BH.CFG.siteR;if(d<rr&&d<bd){bd=d;b=L}}return b};
const bhWhat=h=>h.kind==='brick'?'bricks':'beams';
function bhMesh(){if(BH.mesh)return BH.mesh;const h=BH.hold;const geo=h.kind==='brick'?new THREE.BoxGeometry(.9,.42,.6):new THREE.BoxGeometry(2.2,.2,.22);BH.mesh=new THREE.Mesh(geo,lam(h.kind==='brick'?LIME[0]:TIMBER));scene.add(BH.mesh);return BH.mesh}
function bhDrop(){if(BH.mesh){scene.remove(BH.mesh);BH.mesh.geometry.dispose();BH.mesh=null}BH.hold=null}
// Weight rules (Forest 27 Nov: weight-limited carrying): a load counts against the pack's capacity (crafting.js CRAFT.capacity) and slows the walk like a heavy pack does.
function bhTake(kind){
  if(BH.hold){bhSay('You are already carrying '+bhWhat(BH.hold)+'.');return}
  const k=kind==='brick'?'ashlar':'beam',kg=BH.CFG.kg[kind],room=Math.floor((bhCap()-bhPack())/kg+1e-9);
  const n=Math.min(kind==='brick'?BH.CFG.hodBricks:BH.CFG.hodBeams,ST[k]|0,room);
  if((ST[k]|0)<1){bhSay('The yard has none of those to spare just now.');return}
  if(n<1){bhSay('Your pack is too heavy to lift more. Stash something at the Hall.');return}
  ST[k]-=n;BH.hold={kind,k,n};bhMesh();
  bhSay('You lift '+(kind==='brick'?'a hod of '+n+' bricks':n+' beams')+' ('+(n*kg).toFixed(1)+' kg). Carry it to a site and press E.');
}
function bhDeliver(L){
  const h=BH.hold;L[h.k==='ashlar'?'st':'bm']+=h.n;BH.stacked=(BH.stacked||0)+h.n;
  bhSay('You stack '+h.n+' '+bhWhat(h)+' into the yard at '+L.name+'. The crew will lay them.');
  bhDrop();
}
// Feel, matching gatherfeel: a camera nudge on each lay (bigger when clean, none under reduced motion) and a short hold; a few puffs of dust
function bhNudge(k){try{if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;pitch-=k;setTimeout(()=>{try{pitch+=k*.6}catch(e){}},90)}catch(e){}}
function bhPuff(x,y,z,n){for(let i=0;i<n;i++){let f=BH.fx.find(q=>q.life<=0);if(!f){if(BH.fx.length>=24)return;const m=new THREE.Mesh(new THREE.BoxGeometry(.07,.07,.07),new THREE.MeshBasicMaterial({color:0xd8cfb8,transparent:true,opacity:.8}));scene.add(m);BH.fx.push(f={m,life:0,vx:0,vy:0,vz:0})}
  f.life=.7;f.vx=(Math.sin(i*2.4+x)*.9);f.vz=(Math.cos(i*2.4+z)*.9);f.vy=1+(i%3)*.4;f.m.position.set(x,y,z);f.m.visible=true;f.m.material.opacity=.8}}
// Scaffold climbing (Forest, 3 Dec: climb at ladder points). E at the site ladder climbs one deck (decks 1..L.nd, DK(j) above the site base, like the builders);
// on the top deck E climbs back down. Walking off the scaffold footprint, or the site finishing, drops you to the ground.
const bhDK=j=>.2+j*1.75;
// the ladder belongs to whichever site's ladder is nearest (not just the site whose centre is nearest), so two close sites do not hide each other's ladders
function bhLadder(){let L=BH.level>0?BH.lot:null;if(!L){let bd=1e9;for(const M of lots){if(!M.active||M.done||!M.lad||!M.nd)continue;const d=Math.hypot(M.lad[0][0]-PL.x,M.lad[0][1]-PL.z);if(d<bd){bd=d;L=M}}}
  if(!L||!L.lad||!L.nd||L.done)return null;const q=BH.level>0?L.lad[1]:L.lad[0];return{L,x:q[0],z:q[1]}}
// at a yard with empty hands the yard wins over a site that happens to stand near it (found as a flaky test: a site beside the mason yard hid the pickup)
const bhNearYard=()=>!BH.hold&&[MY,SP].some(y=>Math.hypot(y.x-PL.x,y.z-PL.z)<BH.CFG.yardR);
const bhNearLadder=()=>{const g=bhLadder();return !!g&&Math.hypot(g.x-PL.x,g.z-PL.z)<2.2};
function bhClimb(){
  const g=bhLadder();if(!g)return;const L=g.L;
  if(BH.level>=L.nd){const q=L.lad[0];PL.x=q[0];PL.z=q[1];BH.level=0;BH.lot=null;PL.vy=0;BH.rise=0;bhSay('You climb down to the ground.');return}
  if(BH.level===0){const q=L.lad[1];PL.x=q[0];PL.z=q[1]}
  if(BH.level===0)BH.cy=PL.y;BH.lot=L;BH.level++;BH.rise=1;try{if(window.PSK)PSK.act('climbLedge')}catch(e){}
  bhSay(BH.level>=L.nd?'You climb to the top deck. Lay the high pieces, then press E at the ladder to come down.':'You climb to deck '+BH.level+' of '+L.nd+'.');
}
function bhReach(L,p){const j=lift(L,p);if(j>BH.level&&!(BH.level>=L.nd&&L.nd>0&&j>L.nd))return false;return Math.hypot(p.x-PL.x,p.z-PL.z,(p.y||0)-PL.y)<=7.5}
// Free placement (Forest, 3 Dec): the player picks any unplaced ground-level piece within reach, in front of them.
// The chosen piece is swapped into the build-order slot L.n, then take() lays it (and its same-kind neighbours).
function bhPlace(L){
  const now=bhNow();if(now-BH.last<BH.CFG.gap)return;
  if(L.placed>=L.ps.length){bhSay(L.name+' is already finished.');return}
  const fx=PL.x-Math.sin(yaw)*2.5,fz=PL.z-Math.cos(yaw)*2.5;let bi=-1,bd=1e9;
  for(let k=L.n;k<L.ps.length;k++){const p=L.ps[k];if(!p||p.sc||p.strike||!bhReach(L,p))continue;const d=Math.hypot(p.x-fx,p.z-fz);if(d<bd){bd=d;bi=k}}
  if(bi<0){bhSay('No open spot in reach. Face a bare patch of the site'+(BH.level?'.':', or climb the ladder for the high pieces.'));return}
  if(bi!==L.n){const t=L.ps[L.n];L.ps[L.n]=L.ps[bi];L.ps[bi]=t}
  let bag=take(L);
  if(!bag){bhSay('The site has no stone for the next piece. Bring a hod of bricks.');return}
  const first=bag[0],clean=BH.last>0&&Math.abs(now-BH.last-BH.CFG.beat)<=BH.CFG.win;
  BH.streak=clean?BH.streak+1:(BH.last>0&&now-BH.last<6?BH.streak:0);if(!clean&&now-BH.last>=6)BH.streak=0;
  if(BH.bonus){BH.bonus=0;const more=!L.done&&L.n<L.ps.length&&take(L);if(more)bag=bag.concat(more)}
  BH.last=now;
  for(const q of bag)place(L,q,null);
  BH.n+=bag.length;
  bhPuff(first.x,first.y+.2,first.z,clean?9:5);bhNudge(clean?.012:.005);
  try{if(window.PSK)PSK.act('craftDone')}catch(e){}
  try{if(window.__REP)__REP.add('house',.2)}catch(e){}
  let line='You lay '+bag.length+' '+(bag.length===1?'piece':'pieces')+' at '+L.name+'. '+L.placed+' of '+L.ps.length+' done.';
  if(BH.streak>=3){BH.streak=0;BH.bonus=1;line+=' You find your rhythm: the next lay brings extra pieces.'}else if(clean)line='Clean lay. '+line;
  bhSay(line);
  if(L.done)bhSay(L.name+' is finished, and you helped.');
}
// Yards: the mason's yard holds the bricks (ST.ashlar), the sawpit holds beams (ST.beam)
acts.push({x:MY.x,z:MY.z,get y(){return undefined},r:BH.CFG.yardR,lab:()=>BH.hold?'Yard: put down your load first':'Pick up a hod of bricks',fn:()=>bhTake('brick')});
acts.push({x:SP.x,z:SP.z,get y(){return undefined},r:BH.CFG.yardR,lab:()=>BH.hold?'Yard: put down your load first':'Pick up two beams',fn:()=>bhTake('beam')});
// Site: the nearest active lot. One act that follows the nearest site, so E stacks a load or lays the next bag
// the act sits just ahead of the player whenever a site is in reach, so E works whichever way they face (free placement aims by view, not by the site centre)
acts.push({get x(){return bhSite()&&!bhNearLadder()&&!bhNearYard()?PL.x-Math.sin(yaw)*.5:1e9},get z(){return bhSite()&&!bhNearLadder()&&!bhNearYard()?PL.z-Math.cos(yaw)*.5:1e9},get y(){return bhSite()&&!bhNearLadder()&&!bhNearYard()?PL.y:undefined},get r(){return BH.CFG.siteR},
  lab:()=>{const L=bhSite();if(!L)return'';return BH.hold?'Stack '+bhWhat(BH.hold)+' at '+L.name:'Lay the next pieces at '+L.name},
  fn:()=>{const L=bhSite();if(!L)return;return BH.hold?bhDeliver(L):bhPlace(L)}});
acts.push({get x(){const g=bhLadder();return g?g.x:1e9},get z(){const g=bhLadder();return g?g.z:1e9},get y(){const g=bhLadder();return g?(BH.level>0?g.L.y+bhDK(BH.level):hAt(g.x,g.z)):undefined},r:2.6,
  lab:()=>{const g=bhLadder();if(!g)return'';return BH.level>=g.L.nd?'Climb down the scaffold ladder':'Climb the scaffold ladder'},fn:()=>bhClimb()});
// Per frame: the load follows the player's hand, a load slows the walk, dust puffs fall and fade
BH.tick=function(dt){
  if(BH.level>0){const L=BH.lot;if(!L||!L.active||L.done||Math.hypot(PL.x-L.x,PL.z-L.z)>(L.rad||6)+5){BH.level=0;BH.lot=null}
   else{const ty=L.y+bhDK(BH.level);if(BH.rise&&BH.cy<ty-.02){BH.cy=Math.min(ty,BH.cy+1.7*dt)}else{BH.cy=ty;BH.rise=0}PL.y=BH.cy;PL.vy=0;try{cam.position.y=PL.y+1.68}catch(e){}}}
  for(const f of BH.fx){if(f.life<=0)continue;f.life-=dt;f.vy-=3*dt;f.m.position.x+=f.vx*dt;f.m.position.y+=f.vy*dt;f.m.position.z+=f.vz*dt;f.m.material.opacity=Math.max(0,f.life/.7)*.8;if(f.life<=0)f.m.visible=false}
  if(!BH.hold||!BH.mesh||!PL){BH.lastXZ=null;return}
  const m=BH.mesh;m.position.set(PL.x-Math.sin(yaw)*.95+Math.cos(yaw)*.55,PL.y+.95,PL.z-Math.cos(yaw)*.95-Math.sin(yaw)*.55);m.rotation.y=yaw;
  const f=(bhPack()+bhHeldKg())/Math.max(1,bhCap()),C=BH.CFG,mul=f<=C.slowFrom?1:1-(1-C.slowTo)*Math.min(1,(f-C.slowFrom)/(1-C.slowFrom));
  if(BH.lastXZ&&mul<1){const dx=PL.x-BH.lastXZ[0],dz=PL.z-BH.lastXZ[1];if(Math.hypot(dx,dz)<2){PL.x-=dx*(1-mul);PL.z-=dz*(1-mul)}}
  BH.lastXZ=[PL.x,PL.z]};
}catch(e){console.warn('buildhelp',e)}})();
if(window.BH)0;
"""
_m='// ---------- seed the city ----------';_i=s.rindex(_m)
s=s[:_i]+_BH_JS+"\n"+s[_i:]
rep("OORT.frame(dt);","OORT.frame(dt);if(window.BH)BH.tick(dt);")
