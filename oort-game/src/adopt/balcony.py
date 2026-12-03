# adopt group: balcony (modules/balcony.js). The Hanging Streets, batch 1: balcony sockets; batch 7: levels 1 to 5, houses, shops and towers. See modules/balcony.ADOPT.md.
# Wires: the module plus glue inlined before OORT.init; OORT.on('dawn') picks new sites, OORT.on('tick') builds them (work hours only, corbels -> deck -> rail),
# ground() gets the finished decks (one call next to __EN.ground), the player's move check defers to the deck while the player stands on one,
# each finished balcony sets L.upDoor so modules/enter.js puts a stair door in the room. Save section 'balcony' (order 67).
# One IIFE; top-level names: none. Globals: window.__BAL (QA and later batches), BALC (the pure module, const in the game closure).
import os
_bj=os.environ.get('BALC_JS','/mnt/project-files/oort-game/modules/balcony.js')
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","""
// ---------- adopt group: balcony (balcony.js): the Hanging Streets, batch 1 ----------
"""+open(_bj,encoding='utf8').read()+"""
(function(){
const B=BALC.make({seed:String(typeof WORLD_SEED!=='undefined'?WORLD_SEED:'')}),VIEW=new Map(),GLOW=new THREE.MeshBasicMaterial({color:0xffc86a});
const lotBy=k=>{for(const L of lots)if(BALC.lotKey(L)===k)return L;return null};
const treadAt=(x,z)=>tread[CJ(z)*GW+CI(x)];
const tierOf=L=>{try{if(typeof INTERIORS2!=='undefined'&&INTERIORS2.resolve&&INTERIORS2.seedOf){const o=INTERIORS2.resolve({seed:INTERIORS2.seedOf(ENTER.lotKey(L),L.x,L.z)});if(o&&o.tier!=null)return o.tier}}catch(e){}return 1};
// the deck must not reach into another building, and the lane under it keeps head room (terrain under the outer edge at least 2.4 m below the deck)
const clear=(L,ft)=>{const r=BALC.record(L,ft);for(const[x,z]of BALC.deckPoly(r).concat([[r.x+r.nx*(r.d+.6),r.z+r.nz*(r.d+.6)]])){if(hAt(x,z)>r.y-2.4)return false;
  for(const Q of lots){if(Q===L||!Q.b)continue;const b=Q.b;if(x>b.x0-.2&&x<b.x1+.2&&z>b.z0-.2&&z<b.z1+.2)return false}}
 for(const o of B.list){const q=lotBy(o.house);if(q&&Math.hypot(o.x-r.x,o.z-r.z)<2.2&&Math.abs(o.y-r.y)<1)return false}return true};
// money only through econ pay(): the household who works there pays if they can, else the Hearth (which pays for houses) when it has plenty; to the sawpit till
const payFor=(L,a)=>{if(typeof EC==='undefined'||!EC)return true;const td=Math.round(a)*DR;let who=null,best=-1;
 for(const g of agents)if(g.lot===L&&gv(g)>=td&&gv(g)>best){best=gv(g);who=g}
 if(!who&&EC.hearth&&EC.hearth.v>td*8)who=EC.hearth;if(!who)return false;return pay(who,EC.till.sawpit||EC.chest,td,'balcony',0)===td};
const age=r=>r.state!=='done'||r.bornT==null?0:Math.min(1,Math.max(0,(T-r.bornT)/BALC.CFG.weatherDays));
function drop(id){const v=VIEW.get(id);if(!v)return;for(const m of v.m){scene.remove(m);if(m.geometry!==GB)m.geometry.dispose()}VIEW.delete(id)}
function draw(r,force){const L=lotBy(r.house);if(!L||!L.done||!L.mesh)return false;const a=Math.round(age(r)*10)/10,all=BALC.pieces(L,r,{age:a,scaffold:r.state!=='done',groundY:hAt(r.x+r.nx*(r.d+.35),r.z+r.nz*(r.d+.35))}),vis=BALC.shown(all,r),v=VIEW.get(r.id);
 if(v&&!force&&v.n===vis.length&&v.a===a)return true;drop(r.id);const S=sculpt(),m=[];
 for(const p of vis){if(p.g){const g=new THREE.Mesh(GB,GLOW);g.position.set(p.x,p.y,p.z);g.scale.set(p.sx,p.sy,p.sz);g.rotation.set(p.rx,p.ry,p.rz,'YXZ');scene.add(g);m.push(g);continue}
  S.add(GB,p.c,p.x,p.y,p.z,p.sx,p.sy,p.sz,p.ry,p.rx,p.rz)}
 m.push(S.mesh(scene));VIEW.set(r.id,{n:vis.length,a,m});if(r.state==='done'&&r.level===1){L.upDoor=BALC.door(r);L.balcony=r.id}return true}
function sync(){for(const r of B.list)draw(r)}
// level L >= 2 also needs a finished link on level L-1 near it, when the links group is in the build (the level below is a network, not lone decks)
const dense=(lv,x,z)=>{const U=window.__UWL;if(!U||!U.links)return true;for(const k of U.links)if(k.level===lv-1&&(k.state==='done'||k.state==='closed')&&Math.hypot(k.ea[0]-x,k.ea[2]-z)<BALC.CFG.denseR)return true;return false};
const LVW=['','','second','third','fourth','fifth'],what=r=>r.level>1?`a ${LVW[r.level]}-floor balcony`:r.host==='loft'?'a loft balcony on the gable':'a balcony over the lane';
const say_=(s)=>{try{if(!fast&&typeof log==='function')log(s)}catch(e){}};
OORT.on('dawn','balcony',()=>{try{B.T=T;for(const L of lots)if(!L.done&&(L.kind==='tower'||L.kind==='great')&&L._ringLv===undefined&&Array.isArray(L.ps))BALC.ringAt(L);const st=B.dawn(lots,{tread:treadAt,lots,tier:tierOf,clear,dense,pop:agents.length,pay:(L,a)=>payFor(L,a)});
  for(const r of st){const L=lotBy(r.house);if(L)say_(`Day ${day}: the household at <b>${L.name}</b> are adding ${what(r)}.`);draw(r,1)}
  for(const r of B.list)if(r.state==='done')draw(r)}catch(e){console.warn('balcony dawn',e)}},{order:67});
// taller houses (modules/tall.js): when a storey finishes, move this lot's decks out with the new jetty and redraw them
if(OORT.sub)try{OORT.sub('tall.grown',L=>{try{if(!L)return;for(const r of B.resocket(L)){draw(r,1);if(typeof UPW!=='undefined'&&UPW.decks&&UPW.decks.has('bal:'+r.id)){UPW.remove('bal:'+r.id)}}}catch(e){console.warn('balcony tall',e)}})}catch(e){}
let acc=0;OORT.on('tick','balcony',dt=>{try{B.T=T;if(work&&B.list.some(r=>r.state!=='done')){const ev=B.work(dt/DAY,lotBy,(L,a)=>payFor(L,a));
   for(const e of ev){const L=lotBy(e.r.house);if(e.done&&L)say_(`Day ${day}: the new balcony at <b>${L.name}</b> is finished. `+(e.r.level>1?`It hangs ${BALC.CFG.level[e.r.level].toFixed(0)} m up, off the ${LVW[e.r.level+1]||'upper'} storey.`:e.r.host==='loft'?'Its door opens into the loft under the roof.':'Its door opens off the upstairs room.'))}}
  acc+=dt;if(acc>2){acc=0;sync()}}catch(e){console.warn('balcony tick',e)}},{order:68});
// a player standing on a finished deck: the deck is the whole world (inside it is free, outside it is a rail or the wall)
const block=(x,z)=>{if(typeof PL==='undefined')return undefined;const r=B.at(PL.x,PL.z,PL.y);if(!r)return undefined;return!BALC.onDeck(r,x,z,.25)};
if(OORT.save&&OORT.save.register)OORT.save.register('balcony',{version:1,order:67,save:()=>B.save(),load:d=>{for(const k of[...VIEW.keys()])drop(k);for(const L of lots){delete L.upDoor;delete L.balcony}B.load(d);sync()},migrate:{0:()=>({v:1,list:[]})}});
// QA: finish n balconies now (best desire first, threshold ignored) and stand on the Floor or on a deck to look
// QA: finishNow(n, lv) finishes n balconies of level lv (default 1); finishNow(n, 0) any level, lowest first
const finishNow=(n,lv)=>{const c=[];lv=lv==null?1:lv;for(const L of lots){if(!L.done)continue;for(const l of BALC.levels(L)){if(lv&&l!==lv)continue;if(!BALC.eligible(L,l)||B.byHouse(BALC.lotKey(L),l))continue;
  const d=BALC.desire(L,{tread:treadAt,lots,tier:tierOf,clear,seed:B.seed,taken:(Q,f,ll)=>B.list.some(r=>r.house===BALC.lotKey(Q)&&r.face===f&&r.level===ll)},l);if(d)c.push({L,d,l})}}
 c.sort((a,b)=>a.l-b.l||b.d.d-a.d.d);const out=[],seen=new Set();for(const q of c){if(out.length>=n)break;const k=BALC.lotKey(q.L)+'#'+q.l;if(seen.has(k))continue;seen.add(k);const r=BALC.record(q.L,q.d.fit,{level:q.l});r.state='done';r.prog=1;r.bornT=T;B.list.push(r);draw(r,1);out.push(r)}return out};
const view=(mode,i,a)=>{const r=B.list.filter(r=>r.state==='done')[i||0]||B.list[i||0];if(!r)return null;const ang=a||0,cx=r.x+r.nx*r.d/2,cz=r.z+r.nz*r.d/2;
 if(mode==='deck'){const D=BALC.door(r);PL.x=D.x+D.nx*1.15;PL.z=D.z+D.nz*1.15;PL.y=r.y;PL.vy=0;yaw=Math.atan2(r.nx,r.nz)+PI+ang;pitch=-.12}
 else{let dist=mode==='far'?13:7.5;const dx=r.nx*Math.cos(ang)-r.tx*Math.sin(ang),dz=r.nz*Math.cos(ang)-r.tz*Math.sin(ang);
  while(dist>3.5&&(hAt(cx+dx*dist,cz+dz*dist)<r.y-8||ground(cx+dx*dist,cz+dz*dist,r.y)===null))dist-=1;PL.x=cx+dx*dist;PL.z=cz+dz*dist;PL.y=hAt(PL.x,PL.z);PL.vy=0;
  const ex=cx-PL.x,ez=cz-PL.z,ey=r.y+.3-(PL.y+1.68);yaw=Math.atan2(-ex,-ez);pitch=Math.atan2(ey,Math.hypot(ex,ez))}return r};
window.__BAL={B,BALC,dense,block,ground:(x,z,t)=>B.ground(x,z,t),draw,sync,finishNow,view,payFor,clear,tierOf,get list(){return B.list},get views(){return VIEW.size}};
})();
OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});""")
rep("if(window.__EN)window.__EN.ground(x,z,t);","if(window.__EN)window.__EN.ground(x,z,t);if(window.__BAL)window.__BAL.ground(x,z,t);")
# the player's own movement check only (walkers keep plain blocked()): on a deck the deck decides
rep("return g!==null&&g>PL.y-2.2&&!((PL.y>-2||HLV===-1)&&blocked(x,z))};","return g!==null&&g>PL.y-2.2&&(window.__BAL&&window.__BAL.block(x,z)!==undefined?!window.__BAL.block(x,z):!((PL.y>-2||HLV===-1)&&blocked(x,z)))};")
