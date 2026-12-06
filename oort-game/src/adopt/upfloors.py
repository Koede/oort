# adopt group: upfloors (modules/upfloors.js, modules/upfloors.i2.js). Hanging Streets batch 7b: rooms on the upper storeys of shops and inns,
# and the rare household or shop that is founded on an upper storey. See modules/upfloors.ADOPT.md.
# Wires: (1) two new room kinds (guest, store) spliced into interiors2.js before `const INT=`; (2) enter.js roomFor stops putting the balcony stair door in the ground room
# of a lot whose floor 2 has a room (the door moves to the floor-2 room); (3) wire-enter: the build hook asks __UP.prep() for the right floor and a stair-edited shell and layout,
# onExit and the frame call __UP.exit() and __UP.frame(dt); (4) the glue IIFE (before OORT.init): stairs are a fade and a new room in the same pocket, a dawn hook rolls the rare
# founded storey, save section 'upfloors' (order 72). Needs modules/tall.js (src/adopt/tall.py, PR #104) for L.storeys; without it only the Inn (built-in upper floor) gets rooms.
# One IIFE; top-level names added to the game closure: none beyond the module (window.UPF). Globals: window.__UP (QA and later batches).
import os
_UD=os.environ.get('UPF_DIR','/mnt/project-files/oort-game/modules/')
_up_js=open(_UD+'upfloors.js',encoding='utf8').read()
_i2=open(_UD+'upfloors.i2.js',encoding='utf8').read()
rep("const INT={furnish,paletteFor,kinds:KINDS,",_i2+"\nconst INT={furnish,paletteFor,kinds:KINDS,")
rep("W,D:Dp,up:!!(L.upDoor&&L.upDoor.nx!=null)}}","W,D:Dp,up:!!(L.upDoor&&L.upDoor.nx!=null&&!(window.__UP&&window.__UP.moves(L)))}}")
rep("build:({room,shell,layout})=>{","build:({room,shell,layout,lot})=>{if(window.__UP)layout=window.__UP.prep({room,shell,layout,lot});")
rep("onExit:()=>{ENK=null;ENG=null},","onExit:()=>{ENK=null;ENG=null;if(window.__UP)window.__UP.exit()},")
rep("ENe=false;ENlx=PL.x;ENlz=PL.z}","if(window.__UP)window.__UP.frame(dt);ENe=false;ENlx=PL.x;ENlz=PL.z}")
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","""
// ---------- adopt group: upfloors (upfloors.js): rooms upstairs in shops and inns; the rare founded storey ----------
"""+_up_js+r"""
(function(){
if(typeof ENTER==='undefined'||typeof EN==='undefined'||typeof INTERIORS2==='undefined'||typeof en2Place!=='function'){window.__UP=null;return}
const ORG={x:0,y:-120,z:0},U={cur:null,fade:null,F:{},R:{},memo:new WeakMap(),seedMap:new Map(),n:0},FADE=.28;
const SEED=()=>String(typeof WORLD_SEED!=='undefined'?WORLD_SEED:''),lk=L=>UPF.keyOf(L);
const say_=s=>{try{if(!fast&&typeof log==='function')log(s)}catch(e){}};
const baseSeed=L=>INTERIORS2.seedOf(ENTER.lotKey(L),L.x,L.z);
// ---- who lives upstairs: the new kinds take the tier of the business below, and the story of the lot behind it ----
{const r0=INTERIORS2.resolve;INTERIORS2.resolve=room=>{const g=U.seedMap.get(room.seed),o=r0?r0(g!=null?Object.assign({},room,{seed:g}):room):null;
  if(g!=null&&(o==null||o.tier==null)){const t=room.kind==='guest'?(INTERIORS2.TIER.tavern):INTERIORS2.TIER[room.kind];return Object.assign({},o||{},{tier:t==null?1:t})}return o}}
function planOf(L){const kind=ENTER.kindOf(L,INTERIORS2),F=U.F[lk(L)]||null,sig=kind+'|'+UPF.storeysOf(L)+'|'+(F?F.f+F.kind:''),m=U.memo.get(L);if(m&&m.sig===sig)return m.p;
  const bs=baseSeed(L),p=UPF.plan(L,{groundKind:kind,founded:F,seed:SEED(),baseSeed:bs});U.memo.set(L,{sig,p});
  for(const f of p.open)if(p.floors[f].seed!==(bs>>>0))U.seedMap.set(p.floors[f].seed,bs);return p}
const moves=L=>{try{const p=planOf(L);return p.stairs&&p.open.indexOf(2)>=0}catch(e){return false}};
// ---- one floor of a lot: room, shell, layout, with the stair or the stairwell ----
function make(L,f){const p=planOf(L),sp=p.floors[f],base=ENTER.roomFor(L,{origin:ORG,INTERIORS:INTERIORS2});
  const room=Object.assign({},base,{kind:sp.kind,seed:sp.seed,up:f===2&&!!(L.upDoor&&L.upDoor.nx!=null)});
  const sh=ENTER.shell(room);let lay=ENTER.clearUp(ENTER.layout(room,{private:true,INTERIORS:INTERIORS2}),sh);
  const hasUp=p.open.indexOf(f+1)>=0,side=room.up?'E':(UPF.h01(SEED(),'side',lk(L),f)<.5?'W':'E');
  const g=UPF.geom(room,{up:hasUp,down:f>1,side});UPF.shellEdit(sh,room,g,{up:hasUp,down:f>1});
  lay=UPF.finish(room,sh,lay,g);sh.keeper=ENTER.keeperSpot(room,sh,lay);
  return{room,sh,lay,g,f,p}}
// ---- entering from outside: the build hook in wire-enter asks for the layout of the right floor, edited in place so doEnter's own room and shell are the ones used ----
function prep(I){const{room,shell,layout,lot}=I;U.cur=null;U.fade=null;
  try{const p=planOf(lot);if(!p.stairs)return layout;
    let tf=p.low;if(EN.via==='up'&&lot.upDoor&&p.open.indexOf(2)>=0)tf=2;
    const m=make(lot,tf);Object.assign(room,m.room);for(const k of Object.keys(shell))delete shell[k];Object.assign(shell,m.sh);
    EN.lay=m.lay;U.cur={L:lot,p,f:tf,m,arm:.9};U.n++;return m.lay}
  catch(e){console.warn('upfloors prep',e);U.cur=null;return layout}}
// ---- a person upstairs (inns only, about half the guest rooms): a still copy of someone from nearby, picked by seed ----
function upKeeper(L,sh,f){const sp=sh.keeper;if(!sp||!ENG)return;if(UPF.h01(SEED(),'guest',lk(L),f)>=.55)return;
  const c=[];for(const a of agents){if(!a.g||a.gHid||a.kid||a.sit)continue;const d=Math.hypot(a.x-L.x,a.z-L.z);if(d<90)c.push([d,a])}c.sort((a,b)=>a[0]-b[0]);if(!c.length)return;
  const a=c[UPF.hash(SEED(),lk(L),f,'who')%Math.min(6,c.length)][1];let k;try{k=a.g.clone(true)}catch(e){return}
  k.visible=true;k.position.set(sp.x,sp.y,sp.z);k.rotation.set(0,sp.h,0);k.traverse(o=>{o.frustumCulled=false});ENG.add(k);ENK={k,a}}
// ---- the stair: dispose this room, build the next one in the same pocket, put the player at the stair, fade back in ----
function swap(to,how){const c=U.cur;if(!c||!EN.inside())return;const L=c.L,m=make(L,to);
  const B=ENTER.build(THREE,m.sh,m.lay.items,{place:en2Place});en2Paint(B.group,m.room);scene.add(B.group);
  const old=EN.view;ENK=null;if(old&&old.dispose)old.dispose();
  ENG=B.group;ENh=Math.floor(enHour());ENTER.tint(B.group,enHour());const d0=B.dispose;
  EN.view={dispose(){B.group.userData.dead=1;scene.remove(B.group);d0&&d0.call(B)}};EN.room=m.room;EN.sh=m.sh;EN.lay=m.lay;
  const sp=how==='up'?m.sh.spawn:m.g.up.spawnDown;PL.x=sp.x;PL.z=sp.z;PL.y=sp.y;PL.vy=0;yaw=EN.yawOf(sp.h);pitch=0;
  if(to===c.p.low)enKeeper(L,m.sh);else if(m.p.floors[to].role==='guest')upKeeper(L,m.sh,to);
  c.f=to;c.m=m;c.arm=.9;U.n++;try{say('',UPF.label(m.room.kind,to),2)}catch(e){}}
function frame(dt){const c=U.cur;if(!c||!EN.inside()||EN.state!=='in'){if(!EN.inside()){U.cur=null;U.fade=null}return}
  if(U.fade){const F=U.fade;F.t+=dt;if(F.ph==='out'){ENF.style.opacity=Math.min(1,F.t/FADE);if(F.t>=FADE){try{swap(F.to,F.how)}catch(e){console.warn('upfloors swap',e)}F.ph='in';F.t=0}}
    else{ENF.style.opacity=Math.max(0,1-F.t/FADE);if(F.t>=FADE){ENF.style.opacity=0;U.fade=null}}return}
  if(c.arm>0){c.arm-=dt;return}
  const sh=EN.sh,x=PL.x,z=PL.z,at=r=>r&&x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1;
  if(at(sh.upt))U.fade={ph:'out',t:0,to:c.f+1,how:'up'};
  else if(at(sh.dnt)){if(c.f<=c.p.low)EN.leave();else U.fade={ph:'out',t:0,to:c.f-1,how:'down'}}}
function exit(){U.cur=null;U.fade=null}
// ---- the rare founded storey: once the town has the people, each lot's new storey is rolled once (a seeded hash, so the same world gives the same answer) ----
function rollAll(){const pop=agents.length;if(pop<UPF.CFG.foundPop)return 0;let n=0;
  for(const L of lots){if(!L.done||L.kind!=='hall'||L.door||L.noTall||L.tallUp)continue;const s=UPF.storeysOf(L);if(s<2)continue;const k=lk(L),done=U.R[k]|0;if(done>=s)continue;
    if(!U.F[k]){const gk=ENTER.kindOf(L,INTERIORS2);for(let f=Math.max(2,done+1);f<=s;f++){const r=UPF.rollFounded(L,f,{seed:SEED(),pop,groundKind:gk});if(r){U.F[k]=r;n++;
      say_(`Day ${day}: ${r.shop?'a shop is opening on':'a household has made its own home on'} the upper floor of <b>${L.name}</b>. The rooms below stand empty and shut; the stair goes up from the street door.`);break}}}
    U.R[k]=s}
  return n}
OORT.on('dawn','upfloors',()=>{try{rollAll()}catch(e){console.warn('upfloors dawn',e)}},{order:70});
if(OORT.save&&OORT.save.register)OORT.save.register('upfloors',{version:1,order:72,save:()=>({F:JSON.parse(JSON.stringify(U.F)),R:Object.assign({},U.R)}),load:d=>{U.F=(d&&d.F)||{};U.R=(d&&d.R)||{};U.memo=new WeakMap()},migrate:{0:()=>({F:{},R:{}})}});
// QA: found a storey on a lot now (ignores the roll), list what stands upstairs
const force=(L,f,kind,shop)=>{U.F[lk(L)]={f,kind:kind||'house',shop:shop?1:0};U.R[lk(L)]=UPF.storeysOf(L);U.memo=new WeakMap();return planOf(L)};
window.__UP={get group(){return ENG},UPF,U,planOf,make,prep,swap,frame,exit,moves,rollAll,force,kindOf:L=>ENTER.kindOf(L,INTERIORS2),get cur(){return U.cur}};
})();
OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});""")
