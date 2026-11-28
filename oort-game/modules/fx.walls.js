// fx.walls.js (27 Nov 2026, "Draw disasters, rubble and walls"): meshes for player-ordered walls from orders.js.
// orders.js sets solid bit 8 on each built wall cell and calls E.drawWall(c) once per cell. It does not call anything when a
// wall is taken down (ORD.wallDown), so this module reconciles from the solid array: call sync() at dawn, or let update() do it.
// Gates are simply the cells left open (orders.js never walls a worn path or a paved road). A wall cell with at most one wall
// neighbour (a wall end, next to a gate or the end of a run) gets a tall gate post, so every opening reads as a gate.
// One InstancedMesh per part (body, cap, post). Instance count = built cells, capped at maxWalls. No Math.random.
// Node: `node modules/fx.test.js`. Browser: wire as in fx.ADOPT.md (E.drawWall = FXW.drawWall).
(function(root){
'use strict';

const DEF={cs:2,h:1.2,capH:.14,capW:1.06,postH:1.9,postW:.9,bit:8,colours:[0x9d9585,0x8b8476,0xaaa191],capColour:0xb9b1a0,maxWalls:12000,debounce:.25};

function hash(s){let h=2166136261>>>0;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,1274126177);h^=h>>>16;return(h>>>0)/4294967296}
function putMat(a,i,x,y,z,sx,sy,sz){const o=i*16;for(let q=0;q<16;q++)a[o+q]=0;a[o]=sx;a[o+5]=sy;a[o+10]=sz;a[o+12]=x;a[o+13]=y;a[o+14]=z;a[o+15]=1}

function make(opt){
 opt=opt||{};
 const T=opt.THREE,scene=opt.scene;
 if(!T||!scene)throw new Error('fx.walls: needs THREE and scene');
 const C=Object.assign({},DEF,opt.cfg||{});
 const GW=opt.GW,GH=opt.GH;
 if(!(GW>0)||!(GH>0))throw new Error('fx.walls: needs GW and GH');
 const NC=opt.NC||GW*GH;
 const solid=opt.solid;                    // the game's solid array (E.solid), read every sync
 const ground=opt.ground||(()=>0);
 // cell c = j*GW + i, centre at ((i+.5)*cs, (j+.5)*cs) unless the game gives its own cellXY
 const cellXY=opt.cellXY||(c=>({x:((c%GW)+.5)*C.cs,z:(Math.floor(c/GW)+.5)*C.cs}));
 const cap=Math.min(C.maxWalls,NC);
 const root_=new T.Group();root_.name='fx.walls';scene.add(root_);

 function part(mat){
  const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,cap);m.frustumCulled=false;
  for(let i=0;i<cap;i++)m.setColorAt(i,new T.Color(0xffffff));
  m.count=0;root_.add(m);return m;
 }
 const bodyM=part(new T.MeshLambertMaterial({color:0xffffff}));
 const capM=part(new T.MeshLambertMaterial({color:0xffffff}));
 const postM=part(new T.MeshLambertMaterial({color:0xffffff}));

 const isWall=c=>c>=0&&c<NC&&!!solid&&((solid[c]|0)&C.bit)!==0;
 // orthogonal wall neighbours of c
 function wallN(c){
  const i=c%GW;let n=0;
  if(i>0&&isWall(c-1))n++;
  if(i<GW-1&&isWall(c+1))n++;
  if(c-GW>=0&&isWall(c-GW))n++;
  if(c+GW<NC&&isWall(c+GW))n++;
  return n;
 }

 let dirty=true,acc=0,built=0,posts=0,dropped=0,rebuilds=0;

 function rebuild(){
  const cs=C.cs,bA=bodyM.instanceMatrix.array,cA=capM.instanceMatrix.array,pA=postM.instanceMatrix.array;
  let n=0,p=0,dr=0;
  for(let c=0;c<NC;c++){
   if(!isWall(c))continue;
   if(n>=cap){dr++;continue}
   const q=cellXY(c);if(!q)continue;
   const x=q.x,z=q.z,g=ground(x,z),hh=C.h*(.94+.12*hash('wh|'+c));
   const colour=new T.Color(C.colours[Math.floor(hash('wc|'+c)*C.colours.length)%C.colours.length]);
   putMat(bA,n,x,g+hh/2,z,cs,hh,cs);bodyM.setColorAt(n,colour);
   putMat(cA,n,x,g+hh+C.capH/2,z,cs*C.capW,C.capH,cs*C.capW);capM.setColorAt(n,new T.Color(C.capColour));
   if(wallN(c)<=1){
    if(p<cap){putMat(pA,p,x,g+C.postH/2,z,C.postW,C.postH,C.postW);postM.setColorAt(p,colour);p++}
   }
   n++;
  }
  bodyM.count=n;capM.count=n;postM.count=p;
  bodyM.instanceMatrix.needsUpdate=true;capM.instanceMatrix.needsUpdate=true;postM.instanceMatrix.needsUpdate=true;
  for(const m of[bodyM,capM,postM])if(m.instanceColor)m.instanceColor.needsUpdate=true;
  built=n;posts=p;dropped=dr;dirty=false;rebuilds++;
 }

 // orders.js calls drawWall(c) as each wall cell goes up; the mesh is rebuilt on the next update (debounced)
 function drawWall(c){dirty=true;return c>=0&&c<NC}
 function undrawWall(c){dirty=true;return c>=0&&c<NC}
 // full reconcile: call at dawn, and after ORD.wallDown
 function sync(){rebuild();return{walls:built,posts,dropped}}
 function update(dt){
  acc+=Math.max(0,dt||0);
  if(dirty&&acc>=C.debounce){acc=0;rebuild()}
 }
 function stats(){return{walls:built,posts,dropped,rebuilds,dirty}}
 function dispose(){scene.remove(root_)}

 return{drawWall,undrawWall,sync,update,stats,dispose,cfg:C,root:root_,wallN,isWall};
}

const FXW={make,hash,DEF};
if(typeof module!=='undefined')module.exports=FXW;
if(typeof window!=='undefined')window.FXW=FXW;
})(typeof globalThis!=='undefined'?globalThis:this);
