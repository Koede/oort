// ---------- carts: in-world fast travel between known stops (Forest, 27 Nov 2026: "no teleport; carts between places the player has visited") ----------
// See carts.ADOPT.md for wiring. Inline AFTER econ.js and before the seeding marker. Also runs headless under node (module.exports) for carts.test.js.
// Rules kept: no rule reads a day number (the ride's time is a game-minute count, and the seeded mishap is a hash of WORLD_SEED, the two stops and the ride count).
// No Math.random. Coin moves only through pay() (player to the Crown Chest), so ecCheck holds. Saves migrate (section 'carts', version 1).
// Stops are places the player has seen: the quarters, the Quay and any found village. A stop is seen when the player comes within 14 m, or when the game calls CARTS.seen(id).
// Every number here is a tuning guess (TG).
const CARTS=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:(typeof window!=='undefined'?window:{});
const cfg={
 near:14,                       // metres: standing this close to a stop counts as having seen it
 baseFare:1.5,perHundredM:.8,   // dr: the fare is base plus a little per 100 m, never under minFare
 minFare:1,
 cartMinBase:6,cartMinPer50:1,  // game minutes: a cart ride is base plus distance / 50 m
 mountMinBase:4,mountMinPer90:1,// a player on their own mount rides quicker and pays no fare (if the mounts thread is in)
 mishapOneIn:5,mishapMin:12,    // about one ride in five hits a stuck wheel (seeded)
 fadeOut:.6,fadeIn:.6,          // seconds of the quick fade before and after the move
 caravanHalf:true,              // a caravan camped at that stop halves the fare (its carters ride along)
 maxRideM:2200                  // beyond this the cart will not take you: go by foot
};
const ENV={
 seed:null,                     // () => WORLD_SEED
 playerXZ:null,                 // () => {x,z}
 quarters:null,                 // () => [{id,name,x,z}] city quarters the player may use
 quay:null,                     // () => {x,z} or null (FI.quay)
 villages:null,                 // () => [{id,name,x,z,found}] (VIL.markers())
 visited:null,                  // (id) => bool, if the game keeps its own visit record
 caravanAt:null,                // (stop) => bool, a caravan camped there (CAR.S().cur)
 mounted:null,                  // () => bool, the player is riding their own mount (mounts thread)
 pay:null,                      // (from,to,td,why) => paid. Default: the global pay() if present
 purse:null,                    // () => player purse {v}
 chest:null,                    // () => Crown Chest purse {v}
 DR:null,                       // tenth-drips per drip (default 10)
 place:null,                    // (x,z) => moves the player (default: PL.x/PL.z if present)
 advance:null,                  // (gameMinutes) => the clock moves on
 say:null,                      // (text) => a note on the parchment HUD / toast
 fade:null,                     // (alpha 0..1, seconds) => screen fade (default: DOM overlay in the browser)
 emit:null,                     // (event, data)
 cause:null                     // ({sys,kind,text,ref}) for the ledger
};
const S={seen:{},rides:0,lastFrom:null,lastTo:null,fares:0,mishaps:0,riding:null,pendingFade:null,at:null};
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const strH=s=>{s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const hsh=(...a)=>{let h=2166136261;for(const x of a){h^=typeof x==='string'?strH(x):(x|0);h=Math.imul(h^h>>>15,2246822519);h^=h>>>13}h=Math.imul(h^h>>>16,3266489917);h^=h>>>15;return(h>>>0)/4294967296};
const dr=()=>{const d=ENV.DR!=null?ENV.DR:(typeof DR==='number'?DR:10);return d};
const seedNow=()=>{try{return ENV.seed?ENV.seed()|0:(typeof WORLD_SEED!=='undefined'?WORLD_SEED|0:20261126)}catch(e){return 20261126}};
const playerXZ=()=>{if(ENV.playerXZ)return ENV.playerXZ();if(typeof PL!=='undefined')return{x:PL.x,z:PL.z};return null};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function emit(t,d){try{if(ENV.emit)ENV.emit(t,d);else if(G.OORT&&G.OORT.emit)G.OORT.emit(t,d)}catch(e){}}
function cause(text,ref){try{const c={sys:'carts',kind:'travel',text,ref};if(ENV.cause)ENV.cause(c);else if(G.OORT&&G.OORT.cause&&G.OORT.cause.log)G.OORT.cause.log(c)}catch(e){}}
function say(t){try{if(ENV.say)ENV.say(t);else if(G.OORT&&G.OORT.toast)G.OORT.toast(t)}catch(e){}}

// ---- the stop list: quarters, the Quay, found villages. Only seen stops are offered ----
function allStops(){
 const out=[];
 const add=(s,kind)=>{if(!s||!isFinite(s.x)||!isFinite(s.z))return;out.push({id:String(s.id||(kind+':'+s.name)),name:String(s.name||'a stop'),x:+s.x,z:+s.z,kind})};
 try{if(ENV.quarters)for(const q of ENV.quarters()||[])add(q,'quarter')}catch(e){}
 try{if(ENV.quay){const q=ENV.quay();if(q)add({id:'quay',name:'the Quay',x:q.x,z:q.z},'quay')}}catch(e){}
 try{if(ENV.villages)for(const v of ENV.villages()||[])if(v.found!==0&&v.found!==false)add(v,'village')}catch(e){}
 return out;
}
function isSeen(id){if(S.seen[id])return true;try{if(ENV.visited&&ENV.visited(id))return true}catch(e){}return false}
// the list a player can pick from: seen stops only
function stops(){return allStops().filter(s=>isSeen(s.id))}
function markSeen(id){if(!id||S.seen[id])return false;S.seen[id]=1;emit('cart.stop',{id});return true}
// the game calls this when it knows the player has been somewhere (for example a quarter gate)
function seen(id){return markSeen(String(id))}

// ---- proximity: standing near a stop marks it seen. Cheap: only called from tick() ----
function scan(){const p=playerXZ();if(!p)return;for(const s of allStops()){if(!S.seen[s.id]&&dist(p,s)<=cfg.near)markSeen(s.id)}}

// ---- fare and time (pure: the same numbers for a quote and for the ride) ----
function quote(fromId,toId){
 const from=allStops().find(s=>s.id===fromId),to=allStops().find(s=>s.id===toId);
 if(!from||!to)return{ok:0,why:'stop'};
 if(from.id===to.id)return{ok:0,why:'same'};
 if(!isSeen(from.id)||!isSeen(to.id))return{ok:0,why:'unseen'};
 const d=dist(from,to);
 if(d>cfg.maxRideM)return{ok:0,why:'far',d:Math.round(d)};
 const mounted=!!(ENV.mounted&&ENV.mounted());
 let fare=Math.max(cfg.minFare,cfg.baseFare+cfg.perHundredM*d/100);
 fare=Math.round(fare*10)/10;
 let halved=false;
 let caravan=false;
 try{caravan=!!(ENV.caravanAt&&(ENV.caravanAt(to)||ENV.caravanAt(from)))}catch(e){}
 if(caravan&&cfg.caravanHalf){fare=Math.round(fare*5)/10;halved=true}
 if(mounted)fare=0;
 const mins=mounted?Math.round(cfg.mountMinBase+d/90*cfg.mountMinPer90):Math.round(cfg.cartMinBase+d/50*cfg.cartMinPer50);
 // seeded mishap: a function of the seed, the two stops and how many rides have been taken, never of the day
 const mis=!mounted&&hsh(seedNow(),'cart.mis',from.id,to.id,S.rides|0)*cfg.mishapOneIn<1;
 return{ok:1,from,to,d:Math.round(d),fare,td:Math.round(fare*dr()),halved,caravan,mounted,mins:mins+(mis?cfg.mishapMin:0),mishap:mis?1:0};
}

// ---- booking: pays the fare, then runs a quick fade and moves the player. Returns the quote with paid and ok. ----
function ride(fromId,toId){
 if(S.riding)return{ok:0,why:'busy'};
 const q=quote(fromId,toId);
 if(!q.ok)return q;
 const purse=ENV.purse?ENV.purse():(typeof EC!=='undefined'&&EC?EC.player:null);
 const chest=ENV.chest?ENV.chest():(typeof EC!=='undefined'&&EC?EC.chest:null);
 let paid=0;
 if(q.td>0){
  if(ENV.pay){paid=ENV.pay(purse,chest,q.td,'cart fare to '+q.to.name)}
  else if(typeof pay==='function'&&purse&&chest){paid=pay(purse,chest,q.td,'cart fare to '+q.to.name)}
  else if(purse&&chest&&purse.v!=null){const x=Math.min(q.td,purse.v);purse.v-=x;chest.v=(chest.v|0)+x;paid=x}
  else paid=q.td;
  if(paid<q.td)return{ok:0,why:'coin',td:q.td,paid};
 }
 S.fares+=paid;S.rides++;S.lastFrom=q.from.id;S.lastTo=q.to.id;if(q.mishap)S.mishaps++;
 S.riding={to:q.to,mins:q.mins,mishap:q.mishap,t:0,phase:'out',fareTd:paid,halved:q.halved,mounted:q.mounted,from:q.from};
 return Object.assign({},q,{paid,ok:1,started:1});
}

// ---- the ride itself: out fade, the clock moves on, in fade, placed at the stop ----
function arrive(r){
 if(ENV.advance)ENV.advance(r.mins);
 let placed=false;
 try{if(ENV.place)ENV.place(r.to.x,r.to.z);else if(G.PL){G.PL.x=r.to.x;G.PL.z=r.to.z;placed=true}}catch(e){}
 const how=r.mounted?'You ride your own mount across':r.mishap?'The cart sticks in the ruts once on the way':'The carter rattles you across';
 const text=how+' to '+r.to.name+'. About '+r.mins+' minutes.';
 say(text);
 cause('Cart from '+r.from.name+' to '+r.to.name+(r.halved?', fare halved by a caravan':''),r.to.id);
 emit('cart.ride',{from:r.from.id,to:r.to.id,mins:r.mins,mishap:r.mishap,fare:r.fareTd});
 S.at=r.to.id;
 S.riding=null;
}
let scanT=0;
function tick(dt){
 uiTick(dt);
 scanT+=dt;if(scanT>=.5){scanT=0;scan();meshTick()}   // twice a second is plenty for a 14 m radius; keeps the frame cheap
 const r=S.riding;
 if(!r)return;
 r.t+=dt;
 if(r.phase==='out'&&r.t>=cfg.fadeOut){r.phase='in';r.t=0;arrive(r);fadeTo(0,cfg.fadeIn)}
 else if(r.phase==='in'&&r.t>=cfg.fadeIn){S.riding=null}
}
function fadeTo(a,secs){try{if(ENV.fade)ENV.fade(a,secs);else if(typeof document!=='undefined')domFade(a,secs)}catch(e){}}
let overlay=null;
function domFade(a,secs){if(!overlay){overlay=document.createElement('div');overlay.setAttribute('aria-hidden','true');overlay.style.cssText='position:fixed;inset:0;background:#1c1a16;opacity:0;pointer-events:none;transition:opacity .4s;z-index:50';document.body.appendChild(overlay)}overlay.style.transition='opacity '+secs+'s';overlay.style.opacity=String(a)}
// the game begins the ride: fade out, then arrive. A test or a menu can call this.
function start(fromId,toId){const r=ride(fromId,toId);if(r.ok){fadeTo(1,cfg.fadeOut)}return r}

// ---- saves ----
function save(){return{v:1,seen:Object.keys(S.seen),rides:S.rides|0,fares:S.fares|0,mishaps:S.mishaps|0,lastFrom:S.lastFrom,lastTo:S.lastTo,at:S.at}}
function load(d){reset();if(!d||typeof d!=='object')return;
 try{if(Array.isArray(d.seen))for(const id of d.seen)if(typeof id==='string'&&id.length<120)S.seen[id]=1;
  S.at=typeof d.at==='string'&&d.at.length<120?d.at:null;
  const n=+d.rides;S.rides=isFinite(n)&&n>=0?Math.floor(n):0;
  const f=+d.fares;S.fares=isFinite(f)&&f>=0?f:0;
  const m=+d.mishaps;S.mishaps=isFinite(m)&&m>=0?Math.floor(m):0;
  S.lastFrom=typeof d.lastFrom==='string'?d.lastFrom:null;S.lastTo=typeof d.lastTo==='string'?d.lastTo:null;
 }catch(e){}}
const MIGRATE={0:d=>{if(!d||typeof d!=='object')return null;return{v:1,seen:Array.isArray(d.seen)?d.seen:[],rides:d.rides,fares:d.fares,mishaps:0}}};
function migrate(d){if(!d||typeof d!=='object')return null;if(d.v===1)return d;const f=MIGRATE[d.v==null?0:d.v];return f?f(d):null}
function reset(){S.seen={};S.rides=0;S.lastFrom=null;S.lastTo=null;S.fares=0;S.mishaps=0;S.riding=null;S.at=null}

// ---- wiring: self-registers only inside the game (not under node) ----
function wire(){
 if(!G.OORT)return;
 if(G.OORT.on)G.OORT.on('frame','carts',dt=>tick(dt),{order:85});
 if(G.OORT.save&&G.OORT.save.register)G.OORT.save.register('carts',{version:1,order:84,save,load:(d)=>{const m=migrate(d);if(m)load(m);else reset()},migrate:{0:d=>MIGRATE[0](d)}});
 G.OORT.carts=API;
}

// ---------- stop picker (parchment panel; keyboard, mouse, gamepad) and the cart mesh ----------
// Keys: T opens the picker (not while riding); Up/Down or W/S move; Enter or Space rides; Escape or Backspace closes.
// Gamepad: Y opens; up and down on the d-pad or left stick move; A rides; B closes. Mouse: click a row.
const PANEL={open:false,rows:[],i:0,from:null,pad:{up:0,down:0,a:0,b:0,y:0},el:null,listEl:null,headEl:null};
const WHY={unseen:'You have not seen that place yet.',far:'Too far for a cart. Go on foot.',same:'You are already there.',coin:'Not enough coin for the fare.',busy:'The cart is already on the road.',stop:'That stop is unknown.'};
function fromStop(){
 if(S.at&&isSeen(S.at))return S.at;
 const list=stops();if(!list.length)return null;
 const p=playerXZ();
 if(p){let b=list[0],bd=1e9;for(const s of list){const d=dist(p,s);if(d<bd){bd=d;b=s}}return b.id}
 return list[0].id;
}
function rowsFrom(fromId){
 return stops().filter(s=>s.id!==fromId).map(s=>{const q=quote(fromId,s.id);
  return{id:s.id,name:s.name,kind:s.kind,ok:!!q.ok,why:q.ok?'':(q.why||'stop'),fare:q.ok?q.fare:null,mins:q.ok?q.mins:null,halved:!!q.halved,mounted:!!q.mounted,mishap:!!q.mishap}});
}
function openPanel(){
 if(S.riding){say(WHY.busy);return false}
 const from=fromStop();
 if(!from){say('No stop yet. Walk the city first.');return false}
 const rows=rowsFrom(from);
 if(!rows.length){say('No other stop seen yet.');return false}
 PANEL.open=true;PANEL.from=from;PANEL.rows=rows;PANEL.i=Math.max(0,rows.findIndex(r=>r.ok));renderPanel();return true;
}
function closePanel(){PANEL.open=false;if(PANEL.el)PANEL.el.style.display='none'}
function moveCursor(d){if(!PANEL.open||!PANEL.rows.length)return;const n=PANEL.rows.length;PANEL.i=(PANEL.i+d+n)%n;renderPanel()}
function pickRow(i){
 if(!PANEL.open)return{ok:0,why:'closed'};
 if(i!=null)PANEL.i=i;
 const row=PANEL.rows[PANEL.i];if(!row)return{ok:0,why:'none'};
 if(!row.ok){say(WHY[row.why]||'You cannot go there.');renderPanel();return{ok:0,why:row.why}}
 const from=PANEL.from;closePanel();
 const r=start(from,row.id);
 if(!r.ok)say(WHY[r.why]||'The cart will not take you.');
 return r;
}
// pure: turn one gamepad reading into held state and edge events (no DOM)
function padStep(prev,pad){
 const p=pad||{},b=p.buttons||[],ax=p.axes||[];
 const on=i=>!!(b[i]&&(b[i].pressed||b[i].value>.5||b[i]===1));
 const ay=+ax[1]||0;
 const st={up:on(12)||ay<-.6,down:on(13)||ay>.6,a:on(0),b:on(1),y:on(3)};
 prev=prev||{};
 return{st,ev:{up:st.up&&!prev.up,down:st.down&&!prev.down,pick:st.a&&!prev.a,close:st.b&&!prev.b,open:st.y&&!prev.y}};
}
function uiTick(dt){
 if(typeof navigator==='undefined'||!navigator.getGamepads)return;
 let pad=null;try{for(const q of navigator.getGamepads()||[])if(q){pad=q;break}}catch(e){return}
 const r=padStep(PANEL.pad,pad);PANEL.pad=r.st;
 if(!PANEL.open){if(r.ev.open)openPanel();return}
 if(r.ev.up)moveCursor(-1);
 if(r.ev.down)moveCursor(1);
 if(r.ev.pick)pickRow();
 if(r.ev.close)closePanel();
}
function ensurePanelEl(){
 if(PANEL.el||typeof document==='undefined')return;
 const el=document.createElement('div');el.id='carts-panel';el.setAttribute('role','dialog');el.setAttribute('aria-label','Cart stops');
 el.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,380px);max-height:80vh;overflow:auto;box-sizing:border-box;padding:14px 16px;background:#efe3c4;color:#3b2a14;border:2px solid #8a6a3a;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.35);font-family:Georgia,"Times New Roman",serif;font-size:15px;z-index:60;display:none';
 const h=document.createElement('h2');h.style.cssText='margin:0 0 8px;font-size:18px;font-weight:normal;letter-spacing:.02em';
 const ul=document.createElement('ul');ul.setAttribute('role','listbox');ul.style.cssText='list-style:none;margin:0;padding:0';
 const f=document.createElement('p');f.style.cssText='margin:10px 0 0;font-size:12px;opacity:.8';
 f.textContent='Up and Down or stick to choose. Enter or A to ride. Escape or B to close.';
 el.appendChild(h);el.appendChild(ul);el.appendChild(f);
 document.body.appendChild(el);PANEL.el=el;PANEL.listEl=ul;PANEL.headEl=h;
}
function renderPanel(){
 if(typeof document==='undefined')return;
 ensurePanelEl();if(!PANEL.el)return;
 if(!PANEL.open){PANEL.el.style.display='none';return}
 const from=stops().find(s=>s.id===PANEL.from);
 PANEL.headEl.textContent='Carts from '+(from?from.name:'here');
 const ul=PANEL.listEl;while(ul.firstChild)ul.removeChild(ul.firstChild);
 PANEL.rows.forEach((row,k)=>{
  const li=document.createElement('li');const on=k===PANEL.i;
  li.setAttribute('role','option');li.setAttribute('aria-selected',on?'true':'false');
  li.style.cssText='padding:7px 9px;margin:0 0 4px;border-radius:4px;cursor:'+(row.ok?'pointer':'not-allowed')+';opacity:'+(row.ok?1:.55)+';background:'+(on?'#d9c28f':'transparent')+';border:1px solid '+(on?'#8a6a3a':'transparent');
  const name=document.createElement('div');name.style.fontWeight='bold';name.textContent=row.name;
  const info=document.createElement('div');info.style.cssText='font-size:13px';
  info.textContent=row.ok?(row.mounted?'Your mount, free':row.fare.toFixed(1)+' dr'+(row.halved?' (caravan)':''))+' · about '+row.mins+' min'+(row.mishap?' · the wheel may stick':''):(WHY[row.why]||'Not today.');
  li.appendChild(name);li.appendChild(info);
  li.addEventListener('click',()=>pickRow(k));
  li.addEventListener('mouseenter',()=>{if(PANEL.i!==k){PANEL.i=k;renderPanel()}});
  ul.appendChild(li);
 });
 PANEL.el.style.display='block';
}
function onKey(e){
 if(PANEL.open){
  const c=e.code,k=e.key;
  let act=null;
  if(c==='ArrowUp'||c==='KeyW')act=()=>moveCursor(-1);
  else if(c==='ArrowDown'||c==='KeyS')act=()=>moveCursor(1);
  else if(c==='Enter'||c==='Space'||k===' ')act=()=>pickRow();
  else if(c==='Escape'||c==='Backspace')act=()=>closePanel();
  if(act){e.preventDefault();e.stopPropagation();act()}
  return;
 }
 if(e.code==='KeyT'&&!S.riding&&!(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))){e.preventDefault();openPanel()}
}
function uiWire(){if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('keydown',onKey,true)}
// the cart mesh: one small parchment-era cart at each seen stop, shown only within 260 m of the player
const MESH={groups:new Map()};
function makeCart(T){
 const g=new T.Group();
 const wood=new T.MeshLambertMaterial({color:0x7a5230}),dark=new T.MeshLambertMaterial({color:0x3a2a1a});
 const box=(w,h,d,x,y,z,m)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m||wood);b.position.set(x,y,z);g.add(b);return b};
 box(1.6,.2,2.4,0,.8,0);                       // bed
 box(1.6,.4,.12,0,1.0,1.14,dark);box(1.6,.4,.12,0,1.0,-1.14,dark);   // front and back boards
 box(.12,.4,2.4,.74,1.0,0,dark);box(.12,.4,2.4,-.74,1.0,0,dark);     // side boards
 box(.08,.08,1.9,.45,.8,2.1,dark);box(.08,.08,1.9,-.45,.8,2.1,dark); // shafts
 for(const sx of[-.95,.95]){const w=new T.Mesh(new T.CylinderGeometry(.6,.6,.16,10),dark);w.rotation.z=Math.PI/2;w.position.set(sx,.6,0);g.add(w)}
 return g;
}
function meshTick(){
 const T=ENV.THREE||(typeof THREE!=='undefined'?THREE:null);
 const sc=ENV.scene||(typeof scene!=='undefined'?scene:null);
 if(!T||!sc)return;
 const p=playerXZ();
 for(const s of stops()){
  let g=MESH.groups.get(s.id);
  if(!g){
   g=makeCart(T);
   const y=ENV.groundY?ENV.groundY(s.x,s.z):0;
   g.position.set(s.x,+y||0,s.z);
   g.rotation.y=hsh(seedNow(),'cart.yaw',s.id)*6.2832;
   sc.add(g);MESH.groups.set(s.id,g);
  }
  g.visible=!!p&&dist(p,s)<260;
 }
}
const API={cfg,ENV,S,PANEL,stops,allStops,isSeen,markSeen,seen,quote,ride,start,tick,scan,save,load,migrate,reset,hsh,wire,
 openPanel,closePanel,moveCursor,pickRow,rowsFrom,padStep,uiTick,meshTick,makeCart,onKey,
 fareFor:(d)=>Math.max(cfg.minFare,cfg.baseFare+cfg.perHundredM*d/100)};
if(typeof document!=='undefined'){uiWire()}
if(typeof document!=='undefined'||typeof G.OORT!=='undefined')wire();
return API;
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CARTS;
