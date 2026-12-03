# adopt group: uwpier (modules/uwpier.js). The Hanging Streets, batch 7: roof decks and rope bridges over Tidewrack's boardwalk and pier shacks.
# Wires: the module plus glue inlined before OORT.init (after shantytown, dock, pierhomes, and the balcony and upperwalk groups when present);
# OORT.on('dawn') grows decks and bridges (one stage a dawn, after the shanty's own roll), one merged mesh for the whole pier tier (plus one for
# the lantern glows), ground() gets the deck and bridge surfaces, the player cannot step off a roof deck or a bridge except down a ladder,
# finished decks, bridges and ladders join the layered path grid (UPW) when it is in the build. Save section 'uwpier' (order 70).
# One IIFE; top-level names: none. Globals: window.__TWU (QA), UWP (the pure module, const in the game closure). See modules/uwpier.ADOPT.md.
import os
_pj=os.environ.get('UWP_JS','/mnt/project-files/oort-game/modules/uwpier.js')
if 'const SHANTY=' not in s:
    print('uwpier: skipped (no shantytown in the build)')
else:
    rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","""
// ---------- adopt group: uwpier (uwpier.js): the Hanging Streets over Tidewrack, batch 7 ----------
"""+open(_pj,encoding='utf8').read()+"""
(function(){
const S=UWP.make({seed:String(typeof WORLD_SEED!=='undefined'?WORLD_SEED:'')}),GLOW=new THREE.MeshBasicMaterial({color:0xffc86a});let MESH=[],gver=-1;
const shacks=()=>typeof SHANTY!=='undefined'&&SHANTY.shacks?SHANTY.shacks:[];
// the Red Lantern is tall: no span crosses it
const tall=()=>shacks().filter(k=>k.lantern||k.t==='S10').map(k=>({x:k.x,z:k.z,r:Math.max(k.w,k.d)/2+.8}));
const ctx=()=>({pop:agents.length,pressure:(typeof SHANTY!=='undefined'&&SHANTY.pressure)?SHANTY.pressure():0,tall:tall(),T,laneZ:13,baseY:typeof TW_Y!=='undefined'?TW_Y:-10.4});
const age=b=>b==null?0:Math.min(1,Math.max(0,(T-b)/40));
function drop(){for(const m of MESH){scene.remove(m);m.geometry.dispose()}MESH=[]}
function draw(){drop();const A=sculpt(),G=sculpt();let na=0,ng=0;
 const put=p=>{if(p.g){G.add(GB,p.c,p.x,p.y,p.z,p.sx,p.sy,p.sz,p.ry,p.rx,p.rz);ng++}else{A.add(GB,p.c,p.x,p.y,p.z,p.sx,p.sy,p.sz,p.ry,p.rx,p.rz);na++}};
 for(const r of S.decks)for(const p of UWP.deckPieces(r,{bridges:S.bridges,age:Math.round(age(r.bornT)*10)/10}))put(p);
 for(const q of S.bridges)for(const p of UWP.bridgePieces(q,{age:Math.round(age(q.bornT)*10)/10}))put(p);
 if(na)MESH.push(A.mesh(scene));if(ng){const m=G.mesh(scene);m.material=GLOW;MESH.push(m)}}
// the path grid: finished decks (a centre line along the long side), their ladders, finished bridges
const ids=new Set();
function graph(){if(typeof UPW==='undefined'||!UPW.deck)return;for(const id of ids)UPW.remove(id);ids.clear();
 for(const r of S.decks){if(r.state<UWP.CFG.deckDawns)continue;const c=Math.cos(r.yaw),s=Math.sin(r.yaw),lx=r.hx>=r.hz,e=Math.max(0,(lx?r.hx-r.hz:r.hz-r.hx)),hw=Math.min(r.hx,r.hz)-.05,
   W=(a,b)=>[r.x+a*c+b*s,r.z-a*s+b*c],p0=lx?W(-e,0):W(0,-e),p1=lx?W(e,0):W(0,e);
  ids.add(UPW.deck({id:'twp:'+r.id,level:1,kind:'deck',hw,owner:'tw:'+r.shack,pts:[[p0[0],p0[1],r.y],[r.x,r.z,r.y],[p1[0],p1[1],r.y]]}));
  const L=UWP.ladder(r);ids.add(UPW.connector({id:'twl:'+r.id,kind:'ladder',level:1,footLevel:0,pts:[L.foot,L.top]}))}
 for(const q of S.bridges)if(q.state>=UWP.CFG.bridgeDawns)ids.add(UPW.deck({id:'twb:'+q.id,level:1,kind:'rope',hw:UWP.CFG.hwRope,pts:q.walk}));
 try{if(typeof uwSync==='function')uwSync()}catch(e){}}
function sync(){draw();graph()}
// surfaces for ground() and the player's step check
const onBridge=(q,x,z,pad)=>{const w=q.walk;for(let i=1;i<w.length;i++){const a=w[i-1],b=w[i],vx=b[0]-a[0],vz=b[1]-a[1],ll=vx*vx+vz*vz,u=ll>1e-9?Math.max(0,Math.min(1,((x-a[0])*vx+(z-a[1])*vz)/ll)):0,
  dx=a[0]+vx*u-x,dz=a[1]+vz*u-z;if(dx*dx+dz*dz<=(UWP.CFG.hwRope-pad)*(UWP.CFG.hwRope-pad))return a[2]+(b[2]-a[2])*u}return null};
const ground_=(x,z,t)=>{S.ground(x,z,t);for(const q of S.bridges){if(q.state<UWP.CFG.bridgeDawns)continue;const y=onBridge(q,x,z,0);if(y!=null)t(y)}};
const upHere=(x,z,y,pad)=>{for(const r of S.decks)if(r.state>=UWP.CFG.deckDawns&&Math.abs(y-r.y)<.6&&UWP.onDeck(r,x,z,pad))return true;
 for(const q of S.bridges){if(q.state<UWP.CFG.bridgeDawns)continue;const h=onBridge(q,x,z,pad);if(h!=null&&Math.abs(h-y)<.6)return true}return false};
// the player on a roof deck or a bridge stays on the walk (the ladder is climbed with E, like every Overwalk ladder)
const block=(x,z)=>{if(typeof PL==='undefined'||!upHere(PL.x,PL.z,PL.y,-.05))return undefined;return!upHere(x,z,PL.y,.18)};
const say_=s=>{try{if(!fast&&typeof log==='function')log(s)}catch(e){}};
OORT.on('dawn','uwpier',()=>{try{if(typeof SHANTY==='undefined')return;const ev=S.dawn(shacks(),ctx());let ch=0;
  for(const e of ev){ch=1;const nm=k=>{const s=shacks().find(q=>q.id===k);return s?s.name:'a shack'};
   if(e.deck&&e.started)say_(`Day ${day}: in Tidewrack, the people of the ${nm(e.deck.shack)} are raising a deck over their roof.`);
   if(e.bridge&&e.done)say_(`Day ${day}: a rope bridge now hangs between two Tidewrack roofs.`)}
  if(ch||!MESH.length&&S.decks.length)sync()}catch(e){console.warn('uwpier dawn',e)}},{order:76});
if(OORT.save&&OORT.save.register)OORT.save.register('uwpier',{version:1,order:70,save:()=>S.save(),load:d=>{S.load(d);sync()},migrate:{0:()=>({v:1,decks:[],bridges:[]})}});
// QA: raise n decks now (and every bridge that fits), look at the tier
const now=n=>{const o=S.now(shacks(),ctx(),n);sync();return o};
const view=(mode,i,a)=>{const r=S.decks[i||0];if(!r)return null;const ang=a||0,dist=mode==='far'?16:mode==='deck'?0:8;
 if(mode==='deck'){PL.x=r.x;PL.z=r.z;PL.y=r.y;PL.vy=0;yaw=ang;pitch=-.15;return r}
 PL.x=r.x+Math.sin(ang)*dist;PL.z=r.z+Math.cos(ang)*dist;PL.y=Math.max(hAt(PL.x,PL.z),-10.4);PL.vy=0;const ex=r.x-PL.x,ez=r.z-PL.z;yaw=Math.atan2(-ex,-ez);pitch=Math.atan2(r.y-(PL.y+1.68),Math.hypot(ex,ez));return r};
window.__TWU={S,UWP,draw,graph,sync,now,view,block,ground:ground_,upHere,get decks(){return S.decks},get bridges(){return S.bridges},get meshes(){return MESH.length}};
// chain into the balcony group's step check, if it is in the build
if(window.__BAL&&typeof window.__BAL.block==='function'){const b0=window.__BAL.block;window.__BAL.block=(x,z)=>{const b=b0(x,z);return b!==undefined?b:block(x,z)}}
})();
OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});""")
    rep("if(window.__EN)window.__EN.ground(x,z,t);","if(window.__EN)window.__EN.ground(x,z,t);if(window.__TWU)window.__TWU.ground(x,z,t);")
