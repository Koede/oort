// wire-enter2.js: glue for modules/enter.js with modules/interiors2.js (furniture and interiors overhaul, 27 Nov 2026).
// Replaces src/wire-enter.js (same globals: ENF, EN, enFrame, enKeeper, window.__EN), inlined after enter.js and interiors2.js.
// Rooms are laid out by INTERIORS2 (Forest's pack furniture, lived-in, mix by wealth) and drawn with the private pack:
// each item is pkThing2(id) scaled to its height (pkSize .. 'y'); a missing id becomes a plain box of its size.
const ENF=(()=>{const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:40;transition:none';document.body.appendChild(d);return d})();
let ENlx=null,ENlz=null,ENe=false,ENG=null,ENK=null,ENh=-1;ENTER.tint.THREE=THREE;
const enHour=()=>((typeof dayF==='number'?dayF:.5)*24)%24;
// ---- who lives here: tier (0 poor, 1 middling, 2 rich) and story, found from the lot that owns the room's seed ----
const EN2={seeds:new Map(),n:-1,mats:{},box:null,missing:new Set()};
function en2Lot(seed){if(typeof lots==='undefined')return null;if(EN2.n!==lots.length){EN2.seeds.clear();for(const L of lots)EN2.seeds.set(INTERIORS2.seedOf(ENTER.lotKey(L),L.x,L.z),L);EN2.n=lots.length}return EN2.seeds.get(seed)||null}
const EN2_JOB=[[/fish/,'fisher'],[/hunt|trap/,'hunter'],[/farm|field|grain|garden/,'farmer'],[/wash|laund/,'laundry'],[/scribe|scholar|seer|clerk/,'scholar'],[/saw|carp|wood|mason|build|cutter|quarr/,'carpenter']];
INTERIORS2.resolve=room=>{const L=en2Lot(room.seed);if(!L)return null;const o={};
 if(L.tier!=null)o.tier=L.tier;
 else if(/^tw-|^TW-/.test(String(L.eid||L.id||''))||L.shanty||L.cove)o.tier=0;                 // Tidewrack cove: rough Slavic pieces
 else if(/villa|manor/i.test(L.name||'')||L.kind==='great')o.tier=2;
 else if(!L.biz&&/house|cottage|home/i.test((L.name||'')+' '+(L.interior||'')+' '+L.kind)){      // homes: richer nearer the Town Hall, seeded
  const th=lots.find(q=>q.own&&/hall/i.test(q.name||''))||{x:0,z:0},d=Math.hypot(L.x-th.x,L.z-th.z),r=(room.seed%100)/100;o.tier=d<45?(r<.55?2:1):d<100?(r<.3?0:r<.85?1:2):(r<.6?0:1)}
 if(typeof agents!=='undefined'){const w=agents.find(a=>a.lot===L&&a.job);if(w){const j=String(w.job);for(const[re,s]of EN2_JOB)if(re.test(j)){o.story=s;break}}}
 if(L.eid==='mill')o.story='mill';if(L.district)o.district=L.district;return o};
// ---- drawing ----
const en2Mat=c=>EN2.mats[c]||(EN2.mats[c]=new THREE.MeshLambertMaterial({color:c}));
function en2Box(it){const f=it.fb||{w:.5,d:.5,h:.5},g=new THREE.Group,m=new THREE.Mesh(EN2.box||(EN2.box=new THREE.BoxGeometry(1,1,1)),en2Mat(it.role==='f'?0x8a6a47:0xb89a6a));m.scale.set(f.w,f.h,f.d);m.position.y=f.h/2;g.add(m);return g}
async function en2Piece(it){let o=null;if(typeof PK!=='undefined'&&PK.ok&&typeof pkThing2==='function'){try{o=await pkThing2(it.id)}catch(e){o=null}}
 if(o)pkSize(o,it.h,'y');else{if(!EN2.missing.has(it.id)){EN2.missing.add(it.id);console.log('[interiors2] pack id missing, box used:',it.id)}o=en2Box(it)}
 o.position.set(it.x,it.y,it.z);o.rotation.y=it.ry||0;return o}
function en2Place(it,g){if(it.key==='light'){const l=new THREE.PointLight(it.light.color,it.light.i,it.light.d,1.6);l.position.set(it.x,it.y,it.z);g.add(l);return}
 en2Piece(it).then(o=>{if(!g.userData.dead)g.add(o)})}
// shell colours by room kind and tier (walls, floor, beams, trim)
// the inside matches the outside (exteriors thread, 27 Nov): stone districts get lime-washed stone, whitewash stays bright, timber gets warm planks
const EN2_DISTRICT={stone:{wall:0xb8b2a6,trim:0x6e665c},whitewash:{wall:0xeee8da},timber:{wall:0xa88a64,trim:0x5a4430}};
function en2Paint(group,room){const ext=INTERIORS2.resolve&&INTERIORS2.resolve(room)||{},t=ext.tier,P=Object.assign({},INTERIORS2.paletteFor(room.kind,t));
 const dk=EN2_DISTRICT[ext.district];if(dk&&!/temple|quiet|seer/.test(room.kind))Object.assign(P,dk);
 group.traverse(n=>{const r=n.userData&&n.userData.role;if(!n.isMesh||!r)return;const c=r==='wall'?P.wall:r==='floor'?P.floor:r==='beam'||r==='ceil'?P.beam:r==='trim'?P.trim:null;if(c!=null)n.material=en2Mat(c)})}
// keeper: a still copy of the lot's worker or the nearest named person, standing by the back wall facing the door (the real person keeps walking outside)
function enKeeper(L,sh){const sp=sh.keeper;if(!sp||!ENG)return;let best=null,bd=1e9;
 for(const a of agents){if(!a.g||a.gHid)continue;const own=a.lot===L?0:a.pn?20:60,d=Math.hypot(a.x-L.x,a.z-L.z)+own;if(d<bd&&d<90){bd=d;best=a}}
 if(!best)return;let k;try{k=best.g.clone(true)}catch(e){return}k.visible=true;k.position.set(sp.x,sp.y,sp.z);k.rotation.set(0,sp.h,0);k.traverse(o=>{o.frustumCulled=false});ENG.add(k);ENK={k,a:best}}
addEventListener('keydown',e=>{if(e.code==='KeyE')ENe=true});
const EN=ENTER.make({origin:{x:0,y:-120,z:0},mode:'walk',private:true,INTERIORS:INTERIORS2,hooks:{
 fade:a=>{ENF.style.opacity=a},
 prompt:t=>{if(t)say('',t,2)},
 teleport:(x,y,z,h)=>{PL.x=x;PL.z=z;PL.y=y==null?hAt(x,z):y;PL.vy=0;yaw=EN.yawOf(h);pitch=0},
 onEnter:({lot,shell})=>{enKeeper(lot,shell)},
 onExit:()=>{ENK=null;ENG=null},
 build:({room,shell,layout})=>{const B=ENTER.build(THREE,shell,layout.items,{place:en2Place});en2Paint(B.group,room);scene.add(B.group);ENG=B.group;ENh=Math.floor(enHour());ENTER.tint(B.group,enHour());
  const d0=B.dispose;return{dispose(){B.group.userData.dead=1;scene.remove(B.group);d0&&d0.call(B)}}}}});
window.__EN=EN;window.__ENTER=ENTER;
function enFrame(dt){if(!started){ENe=false;return}const vx=ENlx==null||dt<=0?0:(PL.x-ENlx)/dt,vz=ENlz==null||dt<=0?0:(PL.z-ENlz)/dt;
 EN.update(dt,PL,{x:vx,z:vz},lots,ENe);if(ENG){const h=Math.floor(enHour());if(h!==ENh){ENh=h;ENTER.tint(ENG,enHour())}}ENe=false;ENlx=PL.x;ENlz=PL.z}
