// node walkers.work.test.js  (pure module). Prints "walkers work: all tests passed" on success.
// 27 Nov 2026 rework: (A) workers spread round their workplace instead of bunching at the door; (B) builders carry real material.
const assert=require('assert');
const W=require('./walkers.js');
const DAY=240;

// A1. standing spots ring the whole building and never touch a doorstep (the door and its eight neighbours)
{
 const t=new W.Town(5);const id=t.addBuilding('shop',20,10,2,2),b=t.buildings[id];const[di,dj]=t.xy(b.door);
 const sides={front:0,back:0,left:0,right:0};
 for(const c of b.spots){const[i,j]=t.xy(c);
  assert.ok(Math.max(Math.abs(i-di),Math.abs(j-dj))>1,'a spot on the doorstep at '+i+','+j);
  if(j>=b.j+b.h)sides.front++;else if(j<b.j)sides.back++;else if(i<b.i)sides.left++;else sides.right++}
 for(const k in sides)assert.ok(sides[k]>0,'no spots on the '+k+' side');
 console.log('  spots: '+b.spots.length+' round a 2x2 building (front '+sides.front+', back '+sides.back+', sides '+(sides.left+sides.right)+'), none on the doorstep');
 // a building put up later next to another keeps its neighbour's doorstep clear too
 const id2=t.addBuilding('house',20,15,2,2);
 for(const c of t.buildings[id2].spots)if(t.doorZone[c]){const w={id:1,next:-1,inside:-1,cell:-1};assert.notStrictEqual(t.spotFor(id2,w,t.buildings[id2].door,0),c)}
}

// A2. people at one workplace scatter: ten workers given the same shop pick different, spread-out posts (not filled in order from the door)
{
 const t=new W.Town(9);const id=t.addBuilding('shop',20,10,2,2),b=t.buildings[id];
 const picks=new Set();for(let k=0;k<10;k++){const w=t.addWalker(k,b.door,b.door,'worker');const c=t.spotFor(id,w,b.door,0);w.cell=c;t.owner[c]=k;picks.add(c)}
 assert.strictEqual(picks.size,10,'ten people, ten different posts');
 const[di,dj]=t.xy(b.door);let far=0;for(const c of picks){const[i,j]=t.xy(c);if(Math.hypot(i-di,j-dj)>2.5)far++}
 assert.ok(far>=5,'at least half the posts are away from the door side ('+far+'/10)');
 // the post changes with the work block, so a worker moves round the building during the day
 const w=t.walkers[0];t.owner[w.cell]=-1;const moves=new Set();for(let k=0;k<8;k++)moves.add(t.spotFor(id,w,b.door,k));
 assert.ok(moves.size>=4,'a worker uses several posts over a day ('+moves.size+')');
}

// A3. whole town, working hours: shop workers are not parked in front of the door, the doorstep is rarely blocked,
//     and people go inside their workplace (up to its capacity) and make runs
{
 let samples=0,front=0,inside=0,moving=0,doorS=0,doorBlocked=0,crowd4=0,overCap=0,minD=Infinity;
 for(const seed of [3,8]){
  const t=new W.Town(seed,W.Town.townSize(40));t.populate(40,4);
  for(let s=0;s<DAY*3/0.1;s++){t.step(0.1);const f=(t.t/DAY)%1;if(t.t<DAY||f<0.25||f>0.8||s%10)continue;
   minD=Math.min(minD,W.closestPair(t).d);
   for(const b of t.buildings){if(b.inN===undefined)continue;const n=t.insideN(b.id);if(n>t.capOf(b.id))overCap++}
   for(const b of t.shops.concat(t.depots).map(i=>t.buildings[i])){const[di,dj]=t.xy(b.door);let near=0;doorS++;
    for(const w of t.walkers){if(w.inside>=0||w.next>=0||w.route.length)continue;const[i,j]=t.xy(w.cell);if(Math.max(Math.abs(i-di),Math.abs(j-dj))<=1)near++}
    if(near>=4)crowd4++;const o=t.owner[b.door];if(o>=0){const w=t.walkers.find(x=>x.id===o);if(w&&w.next<0&&!w.route.length)doorBlocked++}}
   for(const w of t.walkers){if(w.role!=='worker'||w.builder)continue;samples++;
    if(w.inside>=0){inside++;continue}if(w.next>=0)moving++;
    else{const b=t.buildings[w.shopB];const[i,j]=t.xy(w.cell);if(j>=b.j+b.h&&j<=b.j+b.h+2&&i>=b.i-1&&i<=b.i+b.w)front++}}
  }
 }
 const pc=x=>(100*x/samples).toFixed(0)+'%';
 assert.ok(front/samples<0.10,'shop workers standing in the 3 rows in front of their shop: '+pc(front)+' (was 55% before the rework)');
 assert.ok(doorBlocked/doorS<0.02,'a doorway held by someone standing still: '+(100*doorBlocked/doorS).toFixed(1)+'%');
 assert.strictEqual(crowd4,0,'four or more people standing still round a door');
 assert.ok(inside/samples>0.08,'workers spend time inside: '+pc(inside));
 assert.ok(moving/samples>0.25,'workers walk during the day: '+pc(moving));
 assert.strictEqual(overCap,0,'a building held more people than its capacity');
 assert.ok(minD>=0.99,'no two walkers outside closer than a cell: '+minD.toFixed(2));
 console.log('  work hours: in front of their shop '+pc(front)+', inside '+pc(inside)+', walking '+pc(moving)+', doorway held '+(100*doorBlocked/doorS).toFixed(1)+'%, closest '+minD.toFixed(2)+' m');
}

// B1. no material, no building: a site with builders standing on it but nothing delivered does not rise
{
 const t=new W.Town(31,W.Town.townSize(30));t.populate(30,3);t.buildings[t.depots[0]].stock=0;W.cfg.supply_save=W.cfg.supply;W.cfg.supply=0;
 const site=t.grow();assert.ok(site>=0);
 for(let s=0;s<DAY*1.5/0.1;s++)t.step(0.1);
 W.cfg.supply=W.cfg.supply_save;
 assert.strictEqual(t.buildings[site].delivered,0,'nothing could be carried');
 assert.strictEqual(t.buildings[site].progress,0,'an empty site does not rise');
 console.log('  empty yard: site stays at 0% after '+(1.5)+' days');
}

// B2. builders carry it: every unit in the finished building left the depot in a builder's hands, walked to the site and was put down there.
//     Progress never runs ahead of the material on site, and builders are seen walking with loads.
{
 const t=new W.Town(31,W.Town.townSize(30));t.populate(30,3);
 const dp=t.buildings[t.depots[0]];W.cfg.supply_save=W.cfg.supply;W.cfg.supply=0;   // no refill, so the books must balance exactly
 const stock0=dp.stock,site=t.grow(),b=t.buildings[site];
 let ahead=0,loadedSteps=0,loadedCells=new Set(),minD=Infinity,maxCarry=0;
 for(let s=0;s<DAY*4/0.1&&!b.done;s++){t.step(0.1);
  if(b.progress>b.delivered/b.need+1e-9)ahead++;
  for(const w of t.walkers){if(w.load>0){maxCarry=Math.max(maxCarry,w.load);if(w.next>=0){loadedSteps++;loadedCells.add(w.cell)}}}
  if(s%5===0)minD=Math.min(minD,W.closestPair(t).d)}
 W.cfg.supply=W.cfg.supply_save;
 assert.ok(b.done,'the site was finished');
 assert.strictEqual(b.delivered,b.need,'all '+b.need+' units were delivered');
 assert.strictEqual(ahead,0,'the walls never got ahead of the material');
 const inHands=t.walkers.reduce((s,w)=>s+w.load,0);
 assert.strictEqual(stock0-dp.stock,b.need+inHands,'units out of the yard = units in the building + units still in hands');
 assert.ok(maxCarry<=W.cfg.hod,'nobody carries more than a hod ('+maxCarry+')');
 assert.ok(loadedCells.size>=10,'loads were walked along a route ('+loadedCells.size+' cells)');
 assert.ok(minD>=0.99,'no overlaps while hauling');
 const trips=t.walkers.reduce((s,w)=>s+(w.carried||0),0)/W.cfg.hod;
 console.log('  hauling: '+b.need+' units carried from the yard in about '+Math.ceil(trips)+' trips, '+loadedCells.size+' cells walked loaded, finished at '+t.t.toFixed(0)+' s');
}

// B3. a steady town keeps building with carried material: several sites over 4 days, the yard refills, and the books balance
{
 const t=new W.Town(44,W.Town.townSize(40));t.populate(40,4);const dp=t.buildings[t.depots[0]];
 let last=0;for(let s=0;s<DAY*4/0.1;s++){t.step(0.1);if(t.t-last>90&&t.sites.length<3){t.grow();last=t.t}}
 const done=t.buildings.filter(b=>b.need>0&&b.done).length;
 assert.ok(done>=3,'sites finished in 4 days: '+done);
 const put=t.buildings.reduce((s,b)=>s+b.delivered,0);
 assert.strictEqual(put,t.dropped||0,'every delivered unit was dropped by a builder');
 for(const b of t.buildings)if(b.need>0)assert.ok(b.progress<=b.delivered/b.need+1e-9,'site '+b.id+' ahead of its material');
 console.log('  steady town: '+done+' buildings raised with carried material in 4 days, yard holds '+dp.stock.toFixed(0)+' units');
}

// C. determinism survives the rework
{
 const run=()=>{const t=new W.Town(77,W.Town.townSize(20));t.populate(20,3);t.grow();for(let s=0;s<DAY*1.5/0.1;s++)t.step(0.1);return t};
 const a=run(),b=run();
 assert.deepStrictEqual(a.walkers.map(w=>[w.cell,w.inside,w.load]),b.walkers.map(w=>[w.cell,w.inside,w.load]));
 assert.deepStrictEqual(a.buildings.map(x=>x.delivered),b.buildings.map(x=>x.delivered));
}

console.log('walkers work: all tests passed');
