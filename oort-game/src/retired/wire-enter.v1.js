// wire-enter.js: glue for modules/enter.js (enterable houses, shops and towers). Inlined after enter.js, before "// foundational roll".
// Layout is always private:false so both builds lay rooms out the same; the private build swaps each item for its pack model where it has one.
const ENF=(()=>{const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:40;transition:none';document.body.appendChild(d);return d})();
let ENlx=null,ENlz=null,ENe=false,ENG=null,ENK=null,ENh=-1;ENTER.tint.THREE=THREE;
const enHour=()=>((typeof dayF==='number'?dayF:.5)*24)%24;
// keeper: a still copy of the lot's worker or the nearest named person, standing by the back wall facing the door (the real person keeps walking outside)
function enKeeper(L,sh){const sp=sh.keeper;if(!sp||!ENG)return;let best=null,bd=1e9;
 for(const a of agents){if(!a.g||a.gHid)continue;const own=a.lot===L?0:a.pn?20:60,d=Math.hypot(a.x-L.x,a.z-L.z)+own;if(d<bd&&d<90){bd=d;best=a}}
 if(!best)return;let k;try{k=best.g.clone(true)}catch(e){return}k.visible=true;k.position.set(sp.x,sp.y,sp.z);k.rotation.set(0,sp.h,0);k.traverse(o=>{o.frustumCulled=false});ENG.add(k);ENK={k,a:best}}
addEventListener('keydown',e=>{if(e.code==='KeyE')ENe=true});
async function enItem(it,g){let o=null;
 if(typeof PK!=='undefined'&&PK.ok&&typeof pkThing2==='function'){const e=INTERIORS.catalogue[it.key],p=e&&e.pk;if(p){let id=p[0];if(typeof QI!=='undefined'&&id in QI.remap)id=QI.remap[id];if(id){try{o=await pkThing2(id)}catch(x){o=null}}}}
 if(!o)o=await qiMake(it);if(!o||g.userData.dead)return;o.position.set(it.x,it.y,it.z);o.rotation.y=it.ry||0;g.add(o)}
const EN=ENTER.make({origin:{x:0,y:-120,z:0},mode:'walk',private:false,INTERIORS,hooks:{
 fade:a=>{ENF.style.opacity=a},
 prompt:t=>{if(t)say('',t,2)},
 teleport:(x,y,z,h)=>{PL.x=x;PL.z=z;PL.y=y==null?hAt(x,z):y;PL.vy=0;yaw=EN.yawOf(h);pitch=0},
 onEnter:({lot,shell})=>{enKeeper(lot,shell)},
 onExit:()=>{ENK=null;ENG=null},
 build:({shell,layout})=>{const B=ENTER.build(THREE,shell,layout.items,{place:(it,g)=>{enItem(it,g)}});scene.add(B.group);ENG=B.group;ENh=Math.floor(enHour());ENTER.tint(B.group,enHour());
  const d0=B.dispose;return{dispose(){B.group.userData.dead=1;scene.remove(B.group);d0&&d0.call(B)}}}}});
window.__EN=EN;window.__ENTER=ENTER;
function enFrame(dt){if(!started){ENe=false;return}const vx=ENlx==null||dt<=0?0:(PL.x-ENlx)/dt,vz=ENlz==null||dt<=0?0:(PL.z-ENlz)/dt;
 EN.update(dt,PL,{x:vx,z:vz},lots,ENe);if(ENG){const h=Math.floor(enHour());if(h!==ENh){ENh=h;ENTER.tint(ENG,enHour())}}ENe=false;ENlx=PL.x;ENlz=PL.z}
