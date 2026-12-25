// ---------- walkers.js: footpaths that form under walkers, buildings that appear mid-play, Lagrangian routes, households (Forest, 27 Nov 2026) ----------
// Pure module. Under node: module.exports (walkers.test.js). In the game it is inlined as a classic script (const WALKERS).
// Model (1 m cells):
//  - Every cell holds at most one walker (reservations). A walker reserves the cell it steps into (and both corner cells for a diagonal step) before it moves.
//    Two walkers can therefore never stand in neighbouring cells, so the closest any two can get is one metre (cell centres, no jitter).
//    Zero overlap is a property of the model, and walkers.test.js checks it on random runs.
//  - WEAR: each step onto a cell adds wear. Level 1 at 6, level 2 (footpath) at 40, level 3 at 140 (same thresholds as paths.js). Worn cells are cheaper to walk.
//  - LAGRANGIAN ROUTES: a walker's route minimises  sum(length * (1 + kappa*traffic)) + mu * sum(traffic) + congestion, with the wear discount applied.
//    mu is the Lagrange multiplier on a traffic budget. After each route, mu moves by subgradient ascent: mu <- max(0, mu + eta*(avgTraffic - budget)).
//  - BUILDINGS: placed only on free cells (never under a walker). Routes that cross a new building are recomputed. Worn cells can be built on, so a forming path shifts.
//  - HOUSEHOLDS: every walker has a home, a role (hauler or worker) and a shop. The day is split into slots; the slot decides the goal cell.
//    Haulers cycle depot -> shop -> depot; workers stay at their shop by day and sleep at home.
// Every random number is hash(seed, id, k, ...). No Math.random.
const WALKERS=(function(){
const hsh=(a,b,c,d)=>{let h=(a^Math.imul((b|0)+1,0x9E3779B1)^Math.imul((c|0)+7,0x85ebca6b)^Math.imul((d|0)+13,0xc2b2ae35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const gcd=(a,b)=>{while(b){const t=a%b;a=b;b=t}return a};
const cfg={
 W:48,H:34,          // town size in cells (1 m each)
 kappa:0.3,           // congestion weight on short-term traffic
 footDisc:0.75,       // a fully formed footpath costs a quarter of a bare step (highways)
 footWear:25,         // wear at which a cell is a full highway cell
 mu0:0.1,             // starting Lagrange multiplier
 budget:1.0,          // traffic budget per cell (what the multiplier defends)
 eta:0.02,            // dual step size
 muMax:2,             // the multiplier is capped so routes can always reach their goal
 trafficDecay:0.1,    // per second (crowding fades in seconds)
 wearDecay:0.0003,    // per second: unused ground wears back (half-life about 40 game minutes; a path nobody uses fades over weeks)
 turnCost:0.35,       // extra cost of a turn of 90 degrees (45 degrees costs about a third of that, 180 degrees twice it): people cut corners, so paths spread sideways
 buildGap:2,        // cells of free ground kept around each building
 buildTime:60,       // s for one builder to raise a new building (more builders on a site share the work, up to 3)
 builderShare:0.3,   // share of workers who are builders (they go to a site when one is open)
 buildRate:0.6,      // share of new buildings that are houses (the rest are shops)        // cells of free ground kept between one building and the next, so streets and yards fit between them
 errandMax:1,        // errands per walker per game day (a visit to any building at a seeded slot), so desire lines form between many pairs
 speed:1.5,           // cells per second
 waitMax:0.5,         // s blocked before a reroute around the blocker
 queueCost:0.6,       // cost of entering a cell another walker holds
 // ---- work spread (27 Nov rework: workers bunched in the 3 rows in front of their shop door all day) ----
 inCap:3,             // people inside a shop or the depot at once (counter, back room); a house holds homeCap
 homeCap:6,
 block:2,             // game hours per work block: each block a worker picks inside, a post round the building, or a run
 pInside:0.45,        // share of work blocks spent inside the workplace
 pPost:0.25,          // share at an outdoor post (yard, side, back), never on the doorstep; the rest are runs
 runHouse:0.4,        // share of runs that are deliveries to a house; the others fetch stock from the depot
 // ---- builders carry real materials (27 Nov rework: sites used to rise with builders just standing there) ----
 siteNeed:24,         // material units in one 2x2 building (a unit is a hod of bricks or a beam pair)
 hod:4,               // units a builder carries per trip
 depotStock:48,       // units in the depot yard at the start
 depotMax:200,        // the yard holds no more than this
 haulDwell:5,         // s a hauler spends loading or unloading at each end of a leg
 supply:0.12,         // units per s that reach the depot from the quarry and woodlot (off the map)
 // ---- steep ground (22 Dec 2026, Forest: nobody climbs straight up the mountain; they slide back and must take switchbacks) ----
 // Only used when the Town is given a height field (opts.height: metres per cell). Without one the ground is flat and nothing changes.
 // The grade of a step is its rise over its length (a diagonal step is sqrt2 long, so a diagonal climbs at 0.71 of the straight grade).
 slideOn:true,        // false turns the mechanic off (the 'before' runs)
 slipG0:0.25,         // an uphill step steeper than this can slip
 slipG1:0.40,         // at this grade and above an uphill step always slips (slipMax)
 slipMax:1.0,         // slip chance at slipG1 and above
 slipCost:7,          // route cost of a slip (the walker is thrown back and has to try again), weighted by its chance
 slideSpeed:3.5,      // times normal speed while sliding back down
 buildGrade:0.25,     // buildings and their doors need ground at least this gentle (largest step to a neighbour)
};
// eight headings: index = the step's (dx,dy); TURN[a*8+b] is 1 - cos(angle between headings a and b), 0 for the same heading
const DIRS8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const DIR_INDEX=new Int8Array(9);for(let k=0;k<8;k++){const[x,y]=DIRS8[k];DIR_INDEX[(x+1)*3+(y+1)]=k}
const TURN=new Float64Array(64);
for(let a=0;a<8;a++)for(let b=0;b<8;b++){const[ax,ay]=DIRS8[a],[bx,by]=DIRS8[b];const cos=(ax*bx+ay*by)/(Math.hypot(ax,ay)*Math.hypot(bx,by));TURN[a*8+b]=1-cos}
// ---------- binary heap for Dijkstra ----------
function Heap(){this.k=[];this.v=[]}
Heap.prototype.push=function(key,val){const k=this.k,v=this.v;let i=k.length;k.push(key);v.push(val);while(i>0){const p=(i-1)>>1;if(k[p]<=key)break;k[i]=k[p];v[i]=v[p];i=p}k[i]=key;v[i]=val};
Heap.prototype.pop=function(){const k=this.k,v=this.v;const top=v[0],lk=k.pop(),lv=v.pop();const n=k.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&k[c+1]<k[c])c++;if(k[c]>=lk)break;k[i]=k[c];v[i]=v[c];i=c}k[i]=lk;v[i]=lv}return top};
Heap.prototype.size=function(){return this.k.length};

class Town{
 constructor(seed,opts){
  opts=opts||{};this.seed=seed|0;this.W=opts.W||cfg.W;this.H=opts.H||cfg.H;const n=this.W*this.H;
  this.solid=new Uint8Array(n);this.wear=new Float32Array(n);this.traffic=new Float32Array(n);
  this.owner=new Int32Array(n).fill(-1);this.doorZone=new Uint8Array(n);this.mu=cfg.mu0;this.buildings=[];this.walkers=[];this.doors=new Set();this.sites=[];this.depots=[];this.shops=[];this.houses=[];this.t=0;this.dayLen=opts.dayLen||240;this.built=0;this.ctr=0;
  this.muTrace=[];this.hgt=opts.height||null;this.slide=opts.slide!==undefined?!!opts.slide:cfg.slideOn;this.slips=0;this.slipAt=new Uint16Array(n);
 }
 // rise from cell a to cell b over the step length (positive = uphill); 0 on flat ground
 grade(a,b,len){return this.hgt?(this.hgt[b]-this.hgt[a])/len:0}
 // chance that an uphill step of this grade slips the walker back down
 slipP(g){if(!this.slide||g<=cfg.slipG0)return 0;return cfg.slipMax*Math.min(1,(g-cfg.slipG0)/(cfg.slipG1-cfg.slipG0))}
 // largest height step from cell c to any of its 8 neighbours (the steepness of the ground under it)
 steep(c){if(!this.hgt)return 0;const[i,j]=this.xy(c);let m=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy||!this.inside(i+dx,j+dy))continue;m=Math.max(m,Math.abs(this.hgt[this.idx(i+dx,j+dy)]-this.hgt[c])/(dx&&dy?Math.SQRT2:1))}return m}
 idx(i,j){return j*this.W+i}
 xy(c){return[c%this.W,(c/this.W)|0]}
 inside(i,j){return i>=0&&j>=0&&i<this.W&&j<this.H}
 level(c){const w=this.wear[c];return w>=140?3:w>=40?2:w>=6?1:0}
 // 8-connected neighbours with the step cost (diagonals cost sqrt2 and need both corner cells free of buildings)
 nbrs(c,who){const[i,j]=this.xy(c),out=[];for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+dx,nj=j+dy;if(!this.inside(ni,nj))continue;
  const n=this.idx(ni,nj);if(this.solid[n])continue;
  if(dx&&dy){const k1=this.idx(i+dx,j),k2=this.idx(i,j+dy);if(this.solid[k1]||this.solid[k2])continue;
   // a diagonal needs both corners free of other walkers as well (planning sees the same rule the mover checks)
   const o1=this.owner[k1],o2=this.owner[k2];if((o1>=0&&o1!==who)||(o2>=0&&o2!==who))continue}
  out.push([n,dx&&dy?Math.SQRT2:1,dx,dy])}return out}
 // edge cost for entering cell `to` from a step of length len, for walker `who`
 edge(to,len,who,from){
  // traffic is the short-term crowd (decays fast); wear is the long-term footpath (the discount grows with it, up to footWear)
  const tr=this.traffic[to];let c=len*(1+cfg.kappa*tr)*(1-cfg.footDisc*Math.min(1,this.wear[to]/cfg.footWear))+this.mu*tr;
  const ow=this.owner[to];if(ow>=0&&ow!==who)c+=cfg.queueCost;
  // steep ground: an uphill step may slip, so its expected cost includes being thrown back (a slip costs the walker the whole step again, plus the slide)
  if(this.hgt&&from>=0){const g=this.grade(from,to,len),p=this.slipP(g);if(p>0)c=c/(1-Math.min(p,0.95))+p*cfg.slipCost;else if(g>0&&this.slide)c*=1+g}
  return c;
 }
 // Lagrangian route from cell `from` to cell `to` for walker `who`. forbid: Set of cells that may not be used. Returns cell indices after `from`, or [] if none.
 route(from,to,who,forbid){
  if(from===to)return[];
  const n=this.W*this.H,S=n*8;
  const D=new Float64Array(S).fill(Infinity),P=new Int32Array(S).fill(-1);
  const h=new Heap();
  for(let d=0;d<8;d++){D[from*8+d]=0;h.push(0,from*8+d)}   // the first step has no turn cost
  let goal=-1;
  while(h.size()){const dist=h.k[0],st=h.pop();if(dist>D[st])continue;const u=(st/8)|0,d=st%8;
   if(u===to){goal=st;break}
   for(const[v,len,dx,dy]of this.nbrs(u,who)){
    if(forbid&&forbid.has(v)&&v!==to)continue;
    const nd=DIR_INDEX[(dx+1)*3+(dy+1)];
    const c=dist+this.edge(v,len,who,u)+(d===8?0:TURN[d*8+nd]*cfg.turnCost);
    const ns=v*8+nd;if(c<D[ns]){D[ns]=c;P[ns]=st;h.push(c,ns)}
   }
  }
  if(goal<0)return[];
  const cells=[];let st=goal;while(st>=0){cells.push((st/8)|0);st=P[st]}
  cells.reverse();const out=cells.slice(1);
  // Lagrangian dual step: pull mu toward the traffic budget along this route
  let sum=0;for(const c of out)sum+=this.traffic[c];const avg=sum/out.length;
  this.mu=Math.min(cfg.muMax,Math.max(0,this.mu+cfg.eta*(avg-cfg.budget)));
  return out;
 }
 // place a building footprint (w x h cells) with its top-left at (i,j). Only free cells; never under a walker. Returns id or -1.
 addBuilding(kind,i,j,w,h){
  const cells=[];for(let y=j;y<j+h;y++)for(let x=i;x<i+w;x++){if(!this.inside(x,y))return-1;const c=this.idx(x,y);if(this.solid[c]||this.owner[c]>=0||this.doors.has(c))return-1;cells.push(c)}
  const door=this.inside(i,j+h)?this.idx(i,j+h):-1;if(door<0||this.solid[door]||this.owner[door]>=0)return-1;   // a building needs its door cell free
  if(this.hgt&&this.slide){for(const c of cells)if(this.steep(c)>cfg.buildGrade)return-1;if(this.steep(door)>cfg.buildGrade)return-1}   // and gentle ground
  // keep buildGap cells of free ground around every building (spreads the town out)
  const g=cfg.buildGap;for(let y=j-g;y<j+h+g;y++)for(let x=i-g;x<i+w+g;x++){if(!this.inside(x,y))continue;if(this.solid[this.idx(x,y)])return-1}
  for(const c of cells)this.solid[c]=1;
  // standing spots: a ring one and two cells out on ALL four sides (yard, sides, back), so people at a building spread round it.
  // The doorstep is kept clear: no spot within one cell of the door (the door cell and its eight neighbours), so nobody stands where
  // people go in and out.
  const[di,dj]=this.xy(door),spots=[];
  for(let y=j-2;y<j+h+2;y++)for(let x=i-2;x<i+w+2;x++){
   if(x>=i&&x<i+w&&y>=j&&y<j+h)continue;if(!this.inside(x,y))continue;
   if(Math.abs(x-di)<=1&&Math.abs(y-dj)<=1)continue;
   spots.push(this.idx(x,y))}
  const id=this.buildings.length;this.buildings.push({id,kind,i,j,w,h,cells,door,spots,done:true,progress:1,inN:0,need:0,delivered:0});this.doors.add(door);this.built++;
  for(let y=dj-1;y<=dj+1;y++)for(let x=di-1;x<=di+1;x++)if(this.inside(x,y))this.doorZone[this.idx(x,y)]=1;   // every doorstep, whoever's ring it falls in
  // every walker whose route crosses the new building must re-route
  for(const wk of this.walkers){if(wk.route.some(c=>this.solid[c]))wk.route=[];if(wk.next>=0&&this.solid[wk.next]){wk.next=-1;wk.route=[];wk.prog=0}}
  return id;
 }
 // commission a new building: it is placed now (solid, so routes change at once) but finished only when builders have raised it.
 // Its kind is seeded: houses and shops. A finished house brings a new walker.
 grow(){
  const k=this.ctr++;const cand=[];
  // new buildings go beside existing paths: score the trodden ground in a two-cell ring around the footprint, and
  // penalise ground under the footprint itself (the path stays open, the building sits next to it)
  const ringWear=(i,j)=>{let r=0;for(let y=j-2;y<=j+3;y++)for(let x=i-2;x<=i+3;x++){if(x>=i&&x<=i+1&&y>=j&&y<=j+1)continue;if(this.inside(x,y))r+=this.wear[this.idx(x,y)]}return r};
  const footWear=(i,j)=>this.wear[this.idx(i,j)]+this.wear[this.idx(i+1,j)]+this.wear[this.idx(i,j+1)]+this.wear[this.idx(i+1,j+1)];
  // first choice: a bare footprint with a trodden cell within two cells. Before any paths exist (the first minutes), any bare spot.
  for(let pass=0;pass<2&&!cand.length;pass++)
  for(let t=0;t<300;t++){const i=(hsh(this.seed,k,t,1)*(this.W-3))|0,j=(hsh(this.seed,k,t,2)*(this.H-3))|0;
   if(!this.inside(i+1,j+1))continue;
   if(footWear(i,j)>=6)continue;                       // the footprint itself must be bare ground: paths stay open
   const rw=ringWear(i,j);if(pass===0&&rw<=0)continue;
   cand.push([rw+hsh(this.seed,k,t,3)*2,i,j])}
  cand.sort((a,b)=>b[0]-a[0]);
  const kind=hsh(this.seed,k,40,1)<cfg.buildRate?'house':'shop';
  for(const[,i,j]of cand){
   const id=this.addBuilding(kind,i,j,2,2);
   if(id>=0){const b=this.buildings[id];b.done=false;b.progress=0;b.need=cfg.siteNeed;b.delivered=0;this.sites.push(id);return id}
  }
  return-1;
 }
 // builders raise a site only with material that has been carried there. Up to three builders standing at the site share the work,
 // and the walls can never get ahead of the material on site: progress <= delivered / need. A site with no material waits.
 buildStep(dt){
  const dp=this.depots.length?this.buildings[this.depots[0]]:null;
  if(dp)dp.stock=Math.min(cfg.depotMax,(dp.stock||0)+cfg.supply*dt);     // the yard refills from the quarry and woodlot
  for(const id of this.sites.slice()){
   const b=this.buildings[id];if(b.done)continue;
   let n=0;for(const w of this.walkers)if(w.builder&&w.act==='work'&&w.actB===id&&w.next<0&&!(w.inside>=0)&&!w.load&&b.spots.includes(w.cell))n++;
   if(n===0)continue;
   const cap=b.need>0?b.delivered/b.need:1;
   if(b.progress>=cap)continue;                                           // waiting for material
   b.progress=Math.min(cap,b.progress+Math.min(n,3)*dt/cfg.buildTime);
   if(b.progress>=1-1e-9)this.finish(id);
  }
 }
 // material on a site that is carried there but not yet built in (drawn as a stack by the demo)
 onSite(b){return Math.max(0,b.delivered-b.progress*b.need)}
 // units on their way to site id: loads in builders' hands plus builders walking to the depot to fetch for it (one hod each)
 inbound(id,except){let n=0;for(const w of this.walkers){if(w===except)continue;if(w.load>0&&w.loadFor===id)n+=w.load;else if(w.fetchFor===id)n+=cfg.hod}return n}
 // a finished building: a house gets a new walker who prefers the trails already worn; a shop joins the haulers' rounds
 finish(id){
  const b=this.buildings[id];b.done=true;b.progress=1;this.sites=this.sites.filter(x=>x!==id);
  for(const w of this.walkers)if(w.fetchFor===id)w.fetchFor=-1;   // loads still in hand go to the next site (or back to the yard)
  if(b.kind==='house'){const nid=this.walkers.length?Math.max(...this.walkers.map(w=>w.id))+1:0;this.spawnFor(id,nid);this.houses.push(id)}
  else{this.shops.push(id);for(const w of this.walkers)if(w.role==='hauler'){w.shopBs.push(id);w.shopList.push(b.door)}}
 }
 // town size for a number of houses (about 110 cells per house, a little wider than tall)
 static townSize(houses){const area=Math.max(1,houses)*110,H=Math.ceil(Math.sqrt(area/1.4)),W=Math.ceil(H*1.4);return{W,H}}
// place the starting town: one depot, `shops` shops and enough houses for the walkers, then spawn walkers on their home doors
 populate(nWalkers,shops){
  // one house per walker to start, so the town opens with one person per house
  const put=(kind,i,j)=>this.addBuilding(kind,i,j,2,2);
  const depot=put('depot',Math.floor(this.W/2)-1,Math.floor(this.H/2)-1);if(depot<0)throw new Error('no room for depot');
  this.depots.push(depot);this.buildings[depot].stock=cfg.depotStock;
  const shopIds=[];for(let k=0;k<shops;k++){const i=4+((hsh(this.seed,k,7,1)*(this.W-10))|0),j=4+((hsh(this.seed,k,7,2)*(this.H-10))|0);let id=put('shop',i,j);if(id>=0)shopIds.push(id)}
  this.shops=shopIds;
  const houseIds=[];
  for(let k=0;k<nWalkers*6&&houseIds.length<nWalkers;k++){const i=2+((hsh(this.seed,k,8,1)*(this.W-6))|0),j=2+((hsh(this.seed,k,8,2)*(this.H-6))|0);const id=put('house',i,j);if(id>=0)houseIds.push(id)}
  this.houses=houseIds;
  for(let k=0;k<houseIds.length;k++)this.spawnFor(houseIds[k],k);
 }
 // a walker living in house bid. Home and shop come from the town's current lists; roles and builders are seeded by walker id.
 spawnFor(bid,id){
  const depot=this.depots[0],doorOf=b=>this.buildings[b].door;
  const shopIds=this.shops.length?this.shops:[depot];
  const role=hsh(this.seed,id,9,1)<0.45?'hauler':'worker';
  const shopB=shopIds[id%shopIds.length];
  const w=this.addWalker(id,doorOf(bid),doorOf(shopB),role);
  w.homeB=bid;w.depotB=depot;w.depot=doorOf(depot);w.shopB=shopB;w.shop=doorOf(shopB);
  w.shopBs=shopIds.slice();w.shopList=shopIds.map(doorOf);
  w.builder=role==='worker'&&hsh(this.seed,id,30,1)<cfg.builderShare;
  const c=this.spotFor(bid,w,w.home);w.cell=c;this.owner[c]=id;
  return w;
 }
 // a free standing cell in building bid's spots (the walker's own cell if it already stands in one); falls back to fallback
 // key: changes the preferred spot (a work block, a purpose), so a worker moves to a new post now and then instead of standing all day.
 // Each walker's preference is hashed (seed, walker, building, key), so people at one building scatter round its ring instead of
 // filling it in id order from the door outward. A walker already on one of the spots stays there if its preferred spot is taken.
 spotFor(bid,w,fallback,key){
  if(bid<0)return this.owner[fallback]<0||this.owner[fallback]===w.id?fallback:this.freeNear(fallback);
  const sp=this.buildings[bid].spots,n=sp.length;if(!n)return this.freeNear(fallback);
  const free=c=>!this.solid[c]&&!this.doorZone[c]&&(this.owner[c]<0||this.owner[c]===w.id);
  const p=(hsh(this.seed,w.id,bid*131+(key|0),61)*n)|0;
  if(free(sp[p]))return sp[p];
  if(w.next<0&&!(w.inside>=0)&&this.owner[w.cell]===w.id&&!this.doorZone[w.cell]&&sp.includes(w.cell))return w.cell;
  let st=7;while(st>1&&gcd(st,n)!==1)st-=2;                // a stride coprime with n visits every spot, spread round the ring
  for(let k=1;k<n;k++){const c=sp[(p+k*st)%n];if(free(c))return c}
  return this.freeNear(sp[p]);   // all spots taken: the nearest free cell, never a shared one
 }
 // people inside building b right now (not counting walker `except`)
 insideN(b,except){let n=0;for(const w of this.walkers)if(w!==except&&w.inside===b)n++;return n}
 capOf(b){const B=this.buildings[b];return B.kind==='house'?cfg.homeCap:cfg.inCap}
 // go inside building b if there is room (the goal is its door cell; on arrival the walker steps in and frees the cell)
 enter(b,w,act){if(!this.buildings[b].done||this.insideN(b,w)>=this.capOf(b))return null;return{c:this.buildings[b].door,act:act||'inside',b}}
 // nearest walkable, unowned cell to c (breadth first)
 freeNear(c){const seen=new Set([c]),q=[c];while(q.length){const u=q.shift();if(!this.solid[u]&&this.owner[u]<0&&!this.doorZone[u]||(!this.solid[u]&&this.owner[u]<0&&u===c))return u;const[i,j]=this.xy(u);for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const ni=i+dx,nj=j+dy;if(!this.inside(ni,nj))continue;const n=this.idx(ni,nj);if(!seen.has(n)){seen.add(n);q.push(n)}}}return c}
 // seeded spawn of a walker: home and shop are free cells (houses and shops are built first, so they exist)
 addWalker(id,home,shop,role){
  const w={id,home,shop,role,depot:-1,shopList:[],cell:-1,next:-1,route:[],prog:0,wait:0,x:0,y:0,ox:0,oy:0,arrived:0,ctr:0,moving:false,corners:null,
   inside:-1,load:0,loadFor:-1,fetchFor:-1,act:'',actB:-1};
  this.walkers.push(w);return w;
 }
 // the cell a walker wants at this point of the day (households and routine)
 desired(w){return this.plan(w).c}
 // what a walker wants now: {c: goal cell, act, b: building}. Acts: inside (step in through the door), post (stand at a spot round a
 // building), run (a trip to the depot or a house), fetch / drop / work (builders), home (inside at night).
 plan(w){
  const f=(this.t/this.dayLen)%1;
  const slot=(f*8)|0;   // 8 slots a day
  const day=Math.floor(this.t/this.dayLen),hour=day*24+((f*24)|0);
  const B=b=>this.buildings[b];
  const post=(b,key,act)=>({c:this.spotFor(b,w,B(b).door,key),act:act||'post',b});
  const homeP=()=>this.enter(w.homeB,w,'home')||post(w.homeB,day,'home');
  // a builder carrying a load at night or on an errand keeps it; it is dropped on the next work trip
  // errand: one seeded visit to any building per day, in the working part of the day (inside if it has room, else round it)
  if(cfg.errandMax>0&&f>=0.22&&f<0.82&&slot===((hsh(this.seed,w.id,day,21)*8)|0)&&this.buildings.length){
   const bid=(hsh(this.seed,w.id,day,22)*this.buildings.length)|0;
   return (B(bid).kind!=='depot'&&this.enter(bid,w,'errand'))||post(bid,day,'errand');
  }
  if(w.role==='hauler'){
   if(f<0.12||f>=0.92)return homeP();
   // a hauler walks legs, not clock slots: depot, a shop, depot, the next shop... and stays only a few seconds at each end to load
   // or unload (cfg.haulDwell). Half start at a shop, and each goes round the shops from its own seeded first shop, so they do not
   // all arrive at one shop, or all wait at the depot, at the same time.
   if(w.leg===undefined)w.leg=w.id&1;
   const n=w.shopBs.length,k=w.leg%2===0?w.depotB:w.shopBs[((w.leg>>1)+((hsh(this.seed,w.id,0,62)*n)|0))%n];
   return post(k,w.leg,'haul');
  }
  // worker: home (indoors) at night
  if(f<0.22||f>=0.82)return homeP();
  if(w.builder){const p=this.builderPlan(w);if(p)return p}
  // a shop worker's day is a string of blocks: inside at the counter, at a post round the building, or a run (depot or a house)
  const blk=Math.floor(hour/cfg.block),r=hsh(this.seed,w.id,blk,51);
  if(r<cfg.pInside){const p=this.enter(w.shopB,w,'inside');if(p)return p}
  if(r<cfg.pInside+cfg.pPost||r<cfg.pInside)return post(w.shopB,blk,'post');
  const toHouse=hsh(this.seed,w.id,blk,52)<cfg.runHouse&&this.houses.length;
  const dest=toHouse?this.houses[(hsh(this.seed,w.id,blk,53)*this.houses.length)|0]:w.depotB;
  return post(dest,blk,'run');
 }
 // builders: carry material from the depot yard to their site, then build with it. Returns null when there is no site.
 builderPlan(w){
  const B=b=>this.buildings[b];
  const open=this.sites.filter(id=>!B(id).done);
  if(w.load>0){
   // deliver: to the site the load is for, else any open site, else back to the yard
   const to=open.includes(w.loadFor)?w.loadFor:open.length?open[w.id%open.length]:-1;
   if(to<0)return{c:this.spotFor(w.depotB,w,B(w.depotB).door,0),act:'return',b:w.depotB};
   w.loadFor=to;return{c:this.spotFor(to,w,B(to).door,1),act:'drop',b:to};
  }
  if(!open.length)return null;
  const site=open[w.id%open.length],b=B(site),dp=B(w.depotB);
  const short=b.delivered+this.inbound(site,w)<b.need;
  if(short&&(dp.stock||0)>=1)return{c:this.spotFor(w.depotB,w,dp.door,2),act:'fetch',b:site};
  return{c:this.spotFor(site,w,b.door,3),act:'work',b:site};
 }
 // the walker stands at its goal: do what the act says (step indoors, pick up or put down material)
 arrive(w,p,dt){
  if(p.act==='haul'){   // load or unload, then the next leg; a hauler leaving the depot carries a crate of goods to the shop
   if(w.dw===undefined)w.dw=cfg.haulDwell*(0.75+0.5*hsh(this.seed,w.id,w.leg,63));
   w.dw-=dt||0;if(w.dw<=0){w.dw=undefined;w.goods=p.b===w.depotB?1:0;w.leg++}return}
  if((p.act==='inside'||p.act==='home'||p.act==='errand')&&p.c===this.buildings[p.b].door&&w.cell===p.c){
   this.owner[w.cell]=-1;if(w.corners)w.corners=null;w.inside=p.b;w.route=[];return}
  if(p.act==='fetch'){const dp=this.buildings[w.depotB],site=this.buildings[p.b];
   const want=Math.min(cfg.hod,Math.max(1,site.need-site.delivered-this.inbound(p.b,w))),take=Math.min(want,Math.floor(dp.stock||0));
   if(take>0){dp.stock-=take;w.load=take;w.loadFor=p.b;w.fetchFor=-1;w.carried=(w.carried||0)+take}}
  else if(p.act==='drop'){const b=this.buildings[p.b],put=Math.min(w.load,Math.max(0,b.need-b.delivered));b.delivered+=put;this.dropped=(this.dropped||0)+put;w.load-=put;if(!w.load)w.loadFor=-1;else w.loadFor=-2}   // a surplus stays in hand for the next site or the yard
  else if(p.act==='return'){const dp=this.buildings[w.depotB];dp.stock=(dp.stock||0)+w.load;w.load=0;w.loadFor=-1}
 }
 // one simulation step of length dt (s)
 step(dt){
  this.t+=dt;
  const decay=Math.exp(-cfg.trafficDecay*dt);for(let c=0;c<this.traffic.length;c++)this.traffic[c]*=decay;
  const wd=Math.exp(-cfg.wearDecay*dt);for(let c=0;c<this.wear.length;c++)this.wear[c]*=wd;
  for(const w of this.walkers)this.tick(w,dt);
  this.buildStep(dt);
  for(const w of this.walkers)this.place(w,dt);
 }
 tick(w,dt){
  if(w.next>=0){
   // moving: progress along the edge
   const[ax,ay]=this.xy(w.cell),[bx,by]=this.xy(w.next);const len=Math.hypot(bx-ax,by-ay);
   w.prog+=cfg.speed*dt/len*(w.sliding?cfg.slideSpeed:1/(1+1.5*Math.max(0,w.stepG||0)));w.moving=true;
   if(w.prog>=1){
    // arrive: release the cell left and the corners of a diagonal, keep the new cell
    this.owner[w.cell]=-1;if(bx!==ax&&by!==ay){this.owner[this.idx(ax,by)]=-1;this.owner[this.idx(bx,ay)]=-1}
    w.cell=w.next;w.next=-1;w.prog=0;w.route.shift();
    if(!w.sliding){this.wear[w.cell]+=1;this.traffic[w.cell]+=1}w.sliding=false;w.stepG=0;w.moving=false;
   }
   return;
  }
  const p=this.plan(w),goal=p.c;
  w.act=p.act;w.actB=p.b;w.fetchFor=p.act==='fetch'?p.b:-1;
  if(w.inside>=0){
   // indoors: stay while the plan keeps this walker in this building; otherwise step out when the door cell is free
   if(goal===this.buildings[w.inside].door&&p.b===w.inside){w.moving=false;return}
   const d=this.buildings[w.inside].door;
   if(this.owner[d]<0){this.owner[d]=w.id;w.cell=d;w.inside=-1;w.route=[];w.wait=0}else{w.wait+=dt;return}
  }
  if(w.cell===goal&&!w.route.length){w.moving=false;w.wait=0;this.arrive(w,p,dt);return}
  if(!w.route.length){w.route=this.route(w.cell,goal,w.id,null);if(!w.route.length){w.wait+=dt;return}}
  const n=w.route[0];
  if(this.solid[n]){w.route=[];return}
  // the step needs the new cell (and both corners of a diagonal) free
  const[ax,ay]=this.xy(w.cell),[bx,by]=this.xy(n);const need=[n];
  if(bx!==ax&&by!==ay)need.push(this.idx(ax,by),this.idx(bx,ay));
  if(need.every(c=>this.owner[c]<0||this.owner[c]===w.id)){
   // steep ground: an uphill step can slip. The walker is thrown back down the steepest free neighbour, then re-plans from there.
   if(this.hgt&&this.slide){const g=this.grade(w.cell,n,Math.hypot(bx-ax,by-ay)),p=this.slipP(g);
    if(p>0&&hsh(this.seed,w.id,w.slipN=(w.slipN|0)+1,77)<p){
     let best=-1,bd=0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const ni=ax+dx,nj=ay+dy;if(!this.inside(ni,nj))continue;const k=this.idx(ni,nj);
      if(this.solid[k]||(this.owner[k]>=0&&this.owner[k]!==w.id))continue;const d=this.hgt[w.cell]-this.hgt[k];if(d>bd+1e-9){bd=d;best=k}}
     this.slips++;this.slipAt[w.cell]++;w.slips=(w.slips|0)+1;w.route=[];w.wait=0;
     if(best>=0){this.owner[best]=w.id;w.next=best;w.prog=0;w.sliding=true;w.corners=null}
     return}
    w.stepG=g}
   for(const c of need)this.owner[c]=w.id;w.next=n;w.prog=0;w.wait=0;
   if(need.length>1)w.corners=need.slice(1);else w.corners=null;
  }else{
   w.wait+=dt;
   if(w.wait>cfg.waitMax){
    const forbid=new Set();for(const c of need)if(this.owner[c]>=0&&this.owner[c]!==w.id)forbid.add(c);
    w.route=this.route(w.cell,goal,w.id,forbid);w.wait=0;
    if(!w.route.length){w.wait=-cfg.waitMax}      // no way round for now: wait longer before trying again
   }
  }
 }
 // position: the cell centre, lerped along the current step. No jitter: the organic look comes from the routes and the worn ground.
 place(w,dt){
  if(w.inside>=0){const b=this.buildings[w.inside];w.x=b.i+b.w/2;w.y=b.j+b.h/2;return}   // indoors: not drawn, not counted for spacing
  const[ax,ay]=this.xy(w.cell);let x=ax+0.5,y=ay+0.5;
  if(w.next>=0){const[bx,by]=this.xy(w.next);x=x+(bx-ax)*w.prog;y=y+(by-ay)*w.prog}
  w.x=x;w.y=y;
 }
}
// the centre-to-centre distance check used by the tests and the demo: smallest distance between any two walkers
function closestPair(town){let best=Infinity,pair=null;const W=town.walkers;
 for(let i=0;i<W.length;i++)for(let j=i+1;j<W.length;j++){if(W[i].inside>=0||W[j].inside>=0)continue;const d=Math.hypot(W[i].x-W[j].x,W[i].y-W[j].y);if(d<best){best=d;pair=[i,j]}}
 return{d:best,pair}}
return{cfg,Town,Heap,closestPair,hsh};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WALKERS;
