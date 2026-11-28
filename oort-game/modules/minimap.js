// ---------- minimap.js: north-up minimap, hidden by default, toggled with M (or Select on a controller) ----------
// Forest, Set 6: "minimap hidden by default with a toggle key". Decided 26 Nov: north-up, the map does not turn with the player.
// North is -z (the forward direction at yaw 0 in base.html). The map is centred on the player and does not turn with them.
// Pure core: MMAP.project and MMAP.dots (node-testable). Browser wiring draws a 168 px canvas at bottom-left, only while on.
// Points come from OORT.mapPoints() if the core thread provides it: [{x,z,kind}], kind 'house'|'person'|'road'|'shore'|'dot'.
// Without it the map shows only the player. Visibility is a per-viewer choice: not saved, not in the seed. See minimap.ADOPT.md.
var MMAP=(function(){
 const CFG={size:168,range:160,key:'KeyM',pad:'Select'}; // range is metres from the centre of the map to its edge
 const S={on:false,dirty:true}; // hidden by default
 function show(v){const want=!!v;if(want!==S.on){S.on=want;S.dirty=true}return S.on}
 function toggle(){return show(!S.on)}
 // world -> map pixels, north-up. c is the map centre in world metres (usually the player).
 function project(p,c,cfg){
  const size=(cfg||CFG).size,k=(size/2)/((cfg||CFG).range);
  return {x:size/2+(p.x-c.x)*k,y:size/2+(p.z-c.z)*k};
 }
 // the points inside the round map, with pixel positions. Anything outside the circle is dropped.
 function dots(points,c,cfg){
  const C=cfg||CFG,r=C.size/2,out=[];
  for(const p of points||[]){
   if(!p||!isFinite(p.x)||!isFinite(p.z))continue;
   const q=project(p,c,C),dx=q.x-r,dy=q.y-r;
   if(dx*dx+dy*dy>r*r)continue;
   out.push({x:q.x,y:q.y,kind:p.kind||'dot'});
  }
  return out;
 }
 // the player's own dot: always in the middle, because the map is centred on the player
 function self(){return {x:CFG.size/2,y:CFG.size/2,kind:'self'}}
 return {CFG,S,show,toggle,project,dots,self};
})();

// Browser wiring (inside the game closure only).
if(typeof OORT!=='undefined'&&OORT&&OORT.on&&typeof document!=='undefined'){
 let cv=null,cx=null;
 const KIND={house:'#7a4b12',person:'#1d1a16',road:'#a9925f',shore:'#4e6f7a',dot:'#1d1a16',self:'#8c2f1b'};
 function ensure(){
  if(cv)return;
  cv=document.createElement('canvas');cv.id='minimap';cv.width=MMAP.CFG.size*2;cv.height=MMAP.CFG.size*2;
  cv.setAttribute('role','img');cv.setAttribute('aria-label','Map of the town, north up. Press M to hide.');
  cv.style.cssText='position:fixed;left:10px;bottom:10px;width:'+MMAP.CFG.size+'px;height:'+MMAP.CFG.size+'px;border-radius:50%;background:#efe2c4;border:2px solid #6b5636;box-shadow:0 2px 0 #6b5636;z-index:50;display:none;pointer-events:none';
  document.body.appendChild(cv);cx=cv.getContext('2d');
 }
 // one frame: draw only while on, and only when something moved (the dots need the player's place)
 function mmFrame(){
  if(!MMAP.S.on){if(cv&&cv.style.display!=='none')cv.style.display='none';return}
  ensure();
  cv.style.display='block';
  const me=typeof PL!=='undefined'?PL:{x:0,z:0}; // base.html's player position
  const pts=typeof OORT.mapPoints==='function'?OORT.mapPoints():[];
  const k=2; // the canvas is 2x for crisp dots on high-density screens
  cx.setTransform(k,0,0,k,0,0);cx.clearRect(0,0,MMAP.CFG.size,MMAP.CFG.size);
  for(const d of MMAP.dots(pts,me,MMAP.CFG)){cx.fillStyle=KIND[d.kind]||KIND.dot;cx.fillRect(d.x-1.5,d.y-1.5,3,3)}
  const s=MMAP.self();cx.fillStyle=KIND.self;cx.beginPath();cx.arc(s.x,s.y,4,0,6.283);cx.fill();
 }
 OORT.on('frame','minimap',()=>mmFrame());
 OORT.minimap=MMAP;
}

if(typeof module!=='undefined'&&module.exports)module.exports=MMAP;
