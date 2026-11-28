// ---------- player orders: roads and walls (modules/orders.js) ----------
// Footpaths still form from walking (paths.js). The player may also order a road or a wall between two points.
// Stand on the start and press the key (R road, Shift+R cobbles, T wall); walk to the end and press again;
// press a third time within 8 s to order. The route is planned on buildable ground (BFS, 8 neighbours in a fixed
// order, so the same inputs always give the same route), so nothing here is random.
// Roads are paid up front and join the paver queue (E.PAVE entries with o:1). Walls are paid per cell as they go up,
// at dawn, by an idle builder. A wall never blocks a worn path or a paved road: those cells become gates, and
// diagonal steps are closed so a wall line has no holes.
// Refused: water (solid bit 1), buildings and other solid cells, lots, the plaza, fords, the quay boardwalk, and
// anything protect() names. Near-water ground (bit 4) is allowed. Walls use solid bit 8 (free in the game today).
// Works in node with a fake env (orders.test.js); the game wires it with the adapter in orders.ADOPT.md.
const ORDERS=(function(){
const DEF={
 cost:{road:{item:'ashlar',n:1},cobble:{item:'ashlar',n:2},wall:{item:'ashlar',n:2}},
 tier:{road:2,cobble:3},keys:{road:'KeyR',cobble:'KeyR',wall:'KeyT'},
 confirmS:8,maxCells:160,margin:8,worn:6,perDawn:24,pave:240,
 plaza:{x:0,z:-60,r:16},fordR:5,quayZ:-3.5,lotPad:1.2,refund:.7,wallBit:8,label:{road:'Road',cobble:'Cobbled road',wall:'Wall'}
};

function make(env,opt){
 const O=Object.assign({},DEF,opt||{}),E=env,GW=E.GW,GH=E.GH,NC=E.tread.length;
 const S={roads:[],walls:[],mark:null,armed:null,msg:'',msgT:0};
 const cellOf=(x,z)=>E.CJ(z)*GW+E.CI(x),cx=c=>E.wx(c%GW),cz=c=>E.wz(c/GW|0);
 const now=()=>E.now?E.now():Date.now()/1000;
 const say=m=>{S.msg=m;S.msgT=now();return m};
 const have=k=>E.have?E.have(k):0;
 const spend=(k,n)=>{if(have(k)<n)return false;E.stock(k,-n);return true};

 // why a cell may not take an order of this kind ('' when it may)
 function why(c){
  if(!(c>=0&&c<NC))return'off the map';
  const x=cx(c),z=cz(c),b=E.solid[c]|0;
  if(b&1)return'water';
  const qz=E.quayZ!=null?E.quayZ:O.quayZ;if(z>qz)return'the quay boardwalk';
  if(b&O.wallBit)return'a wall';
  if(b&~4)return'a building';
  const p=O.plaza;if(p&&Math.hypot(x-p.x,z-p.z)<p.r)return'the plaza';
  for(const f of E.fords||[])if(Math.hypot(x-f[0],z-f[1])<O.fordR)return'a ford';
  for(const L of(E.lots?E.lots():[])){if(!L||L.x==null)continue;const bx=L.b,pad=O.lotPad+(L.own?6:0);
   if(bx&&!Array.isArray(bx)&&bx.x0!=null){if(x>bx.x0-pad&&x<bx.x1+pad&&z>bx.z0-pad&&z<bx.z1+pad)return'a building'}
   else if(Math.hypot(x-L.x,z-L.z)<(L.rad||5)*.8+pad)return'a building'}
  if(E.protect){const r=E.protect(x,z);if(r)return typeof r==='string'?r:'protected ground'}
  return''}

 // least-cost route on buildable cells inside the box around a and b (orthogonal step 1, diagonal 1.414, so
 // straight lines win over zigzags of the same step count); null when there is none. Heap order is fixed, so it is deterministic
 function route(a,b){
  const i0=a%GW,j0=a/GW|0,i1=b%GW,j1=b/GW|0,m=O.margin;
  const li=Math.max(0,Math.min(i0,i1)-m),hi=Math.min(GW-1,Math.max(i0,i1)+m),lj=Math.max(0,Math.min(j0,j1)-m),hj=Math.min(GH-2,Math.max(j0,j1)+m);
  const dist=new Map([[a,0]]),prev=new Map([[a,-1]]),heap=[[0,a]];
  const push=(d,c)=>{heap.push([d,c]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let k=i;
   if(l<heap.length&&heap[l][0]<heap[k][0])k=l;if(r<heap.length&&heap[r][0]<heap[k][0])k=r;if(k===i)break;[heap[k],heap[i]]=[heap[i],heap[k]];i=k}}return top};
  while(heap.length){const [d,c]=pop();if(c===b)break;if(d>dist.get(c))continue;
   const i=c%GW,j=c/GW|0;
   for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ii=i+di,jj=j+dj;
    if(ii<li||ii>hi||jj<lj||jj>hj)continue;const n=jj*GW+ii;if(why(n))continue;
    const nd=d+(di&&dj?1.41421:1);if(nd<(dist.has(n)?dist.get(n):1e18)){dist.set(n,nd);prev.set(n,c);push(nd,n)}}}
  if(!prev.has(b))return null;
  const out=[];for(let c=b;c!==-1;c=prev.get(c))out.push(c);return out.reverse()}

 // a wall line with no diagonal holes: where a step is diagonal, add one buildable orthogonal neighbour
 function closeDiag(cells){const set=new Set(cells),out=[];
  for(let k=0;k<cells.length;k++){const c=cells[k];
   if(k>0){const p=cells[k-1],pi=p%GW,pj=p/GW|0,ci=c%GW,cj=c/GW|0;
    if(pi!==ci&&pj!==cj){const o1=pj*GW+ci,o2=cj*GW+pi;const add=!why(o1)?o1:(!why(o2)?o2:-1);
     if(add>=0&&!set.has(add)){set.add(add);out.push(add)}}}
   out.push(c)}
  return out}

 // what an order would do, without changing anything
 function preview(kind,a,b){
  const bad=why(a)||why(b);if(bad)return{err:bad};
  const path=route(a,b);if(!path)return{err:'no way round'};
  if(path.length>O.maxCells)return{err:'longer than '+(O.maxCells*2)+' m'};
  const c=O.cost[kind];
  if(kind==='wall'){const cells=closeDiag(path),build=[];let gates=0;
   for(const x of cells){if(E.tread[x]>=O.worn||E.lvA[x]>0){gates++;continue}build.push(x)}
   return{kind,a,b,cells:build,gates,tier:0,item:c.item,total:build.length*c.n,err:''}}
  const tier=O.tier[kind]||O.tier.road,build=path.filter(x=>!(E.paved[x]&&E.lvA[x]>=tier));
  return{kind,a,b,cells:build,gates:0,tier,item:c.item,total:build.length*c.n,err:''}}

 function label(pv){return O.label[pv.kind]+' '+(pv.cells.length*2)+' m'}
 function queueRoad(r){if(!E.PAVE)return;const q=new Set(E.PAVE.map(p=>p.c));
  for(const c of r.cells){if(E.paved[c]&&E.lvA[c]>=r.tier)continue;if(q.has(c))continue;if(E.PAVE.length>=O.pave)break;E.PAVE.push({c,tier:r.tier,o:1});q.add(c)}}

 function commit(pv){
  if(!pv.cells.length){return say('That is already done.')}
  if(pv.kind==='wall'){S.walls.push({cells:pv.cells.slice(),next:0,gone:[]});
   return say('Wall ordered, '+(pv.cells.length*2)+' m with '+pv.gates+' gates. Builders raise it at dawn as '+O.cost.wall.item+' arrives.')}
  if(!spend(pv.item,pv.total))return say('Short of '+pv.item+': '+pv.total+' needed, '+have(pv.item)+' in stock.');
  const r={tier:pv.tier,cells:pv.cells.slice(),paid:pv.total};S.roads.push(r);queueRoad(r);
  return say(label(pv)+' ordered for '+pv.total+' '+pv.item+'. The pavers take it up.')}

 // one press of a key: the first press marks the start, the second previews the end, a third within confirmS orders
 S.press=function(kind,PL){
  const c=cellOf(PL.x,PL.z),t=now(),name=O.label[kind];
  if(!S.mark||S.mark.kind!==kind){const bad=why(c);if(bad)return say("Can't start here: "+bad+'.');
   S.mark={kind,a:c};S.armed=null;return say(name+' starts here. Walk to the end and press '+O.keys[kind]+' again.')}
  if(S.armed&&S.armed.kind===kind&&c===S.armed.b&&t-S.armed.t<=O.confirmS){const pv=S.armed.pv;S.armed=null;S.mark=null;return commit(pv)}
  const pv=preview(kind,S.mark.a,c);
  if(pv.err){S.armed=null;return say("Can't go there: "+pv.err+'.')}
  S.armed={kind,b:c,pv,t};
  if(kind==='wall')return say('Wall to here, '+(pv.cells.length*2)+' m, '+pv.gates+' gates. Press again within 8 s to order. Stone is paid as it goes up.');
  return say(label(pv)+' to here, '+pv.total+' '+pv.item+' (you have '+have(pv.item)+'). Press again within 8 s to order.')};

 S.cancel=function(){S.mark=null;S.armed=null;return say('Order cancelled.')};
 S.status=function(){if(S.armed)return(O.label[S.armed.kind])+': press again to order';if(S.mark)return'Start marked. Walk to the end and press again.';return''};

 // call once per dawn from the game's dawn hook; idle is the number of idle builders this dawn
 S.dawn=function(idle){
  S.roads=S.roads.filter(r=>{if(r.cells.every(c=>E.paved[c]&&E.lvA[c]>=r.tier))return false;queueRoad(r);return true});
  if(!(idle>0))return;
  let budget=O.perDawn,skipped=0;
  for(const w of S.walls){
   while(w.next<w.cells.length&&budget>0){const c=w.cells[w.next];const bad=why(c);
    if(bad==='a wall'){w.next++;continue}
    if(bad){w.next++;skipped++;continue}
    if(!spend(O.cost.wall.item,O.cost.wall.n)){if(!S.waiting){S.waiting=true;say('The wall waits for '+O.cost.wall.item+'.')}return}
    S.waiting=false;E.solid[c]|=O.wallBit;if(E.drawWall)E.drawWall(c);w.next++;budget--}
   if(budget<=0)break}
  return skipped};

 // demolish one built wall cell; the stone comes back at refund. Returns the amount back (0 when none is a wall here)
 S.wallDown=function(c){for(const w of S.walls){const i=w.cells.indexOf(c);if(i<0||i>=w.next||w.gone.indexOf(c)>=0)continue;
   E.solid[c]&=~O.wallBit;w.gone.push(c);const back=Math.floor(O.cost.wall.n*O.refund);if(back>0)E.stock(O.cost.wall.item,back);
   say('The wall comes down. '+back+' '+O.cost.wall.item+' back.');return back}
  return 0};

 S.save=()=>({v:1,roads:S.roads.map(r=>({tier:r.tier,cells:r.cells.slice(),paid:r.paid})),
  walls:S.walls.map(w=>({cells:w.cells.slice(),next:w.next,gone:w.gone.slice()}))});

 // older saves have no orders section: load(undefined) leaves everything empty and returns false
 S.load=function(o){S.roads=[];S.walls=[];S.mark=null;S.armed=null;if(!o||!(o.v>=1))return false;
  for(const r of o.roads||[])S.roads.push({tier:r.tier|0,cells:(r.cells||[]).map(Number),paid:r.paid||0});
  for(const w of o.walls||[]){const cells=(w.cells||[]).map(Number),next=Math.min(w.next|0,cells.length),gone=(w.gone||[]).map(Number);
   S.walls.push({cells,next,gone});
   for(let i=0;i<next;i++){const c=cells[i];if(gone.indexOf(c)<0&&c>=0&&c<NC)E.solid[c]|=O.wallBit}}
  for(const r of S.roads)queueRoad(r);
  return true};

 S.preview=preview;S.why=why;S.route=route;S.O=O;
 return S}

return{make,DEF};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=ORDERS;
