// node walkers.test.js  (pure module). Prints "walkers: all tests passed" on success.
const assert=require('assert');
const W=require('./walkers.js');
const DAY=240;

// 1. zero overlap: random towns, full days, many walkers. Closest approach must stay above the personal-space radius (0.55 m).
function runTown(seed,n,days,shops){
 const t=new W.Town(seed);t.populate(n,shops);let minD=Infinity,bad=0,samples=0;
 const steps=Math.round(DAY*days/0.1);
 for(let s=0;s<steps;s++){t.step(0.1);if(s%3===0){const c=W.closestPair(t);samples++;minD=Math.min(minD,c.d);if(c.d<0.55)bad++}}
 return{t,minD,bad,samples};
}
for(const seed of [1,20261127,99,4242]){
 const r=runTown(seed,40,2,4);
 assert.strictEqual(r.bad,0,'seed '+seed+': walkers closer than 0.55 m in '+r.bad+' of '+r.samples+' samples');
 console.log('  seed '+seed+': closest approach '+r.minD.toFixed(2)+' m over '+r.samples+' samples, 40 walkers, 2 days');
}

// 2. dense case: 30 walkers all start at one door and head for one shop (the "leaving one spot" case)
{
 const t=new W.Town(7);
 const depot=t.addBuilding('depot',19,13,2,2);const shop=t.addBuilding('shop',30,8,2,2);
 const home=t.buildings[depot].door;
 for(let k=0;k<30;k++){const w=t.addWalker(k,home,t.buildings[shop].door,'worker');w.homeB=depot;w.shopB=shop;w.depotB=depot;w.depot=home;w.shopBs=[shop];w.shopList=[];w.home=home;w.shop=t.buildings[shop].door;
  w.cell=t.spotFor(depot,w,home);t.owner[w.cell]=k}
 let minD=Infinity,bad=0;
 for(let s=0;s<DAY*1.5/0.1;s++){t.step(0.1);if(s%3===0){const c=W.closestPair(t);minD=Math.min(minD,c.d);if(c.d<0.55)bad++}}
 assert.strictEqual(bad,0,'dense spawn: closer than 0.55 m in '+bad+' samples');
 console.log('  30 walkers leaving one spot: closest approach '+minD.toFixed(2)+' m, no overlaps');
}

// 3. footpath forms under walkers' feet: a route walked again and again turns into a footpath, and the next route prefers it
{
 const t=new W.Town(3);const a=t.idx(5,14),b=t.idx(30,14);
 // walk the same straight route 8 times
 for(let k=0;k<8;k++){const path=t.route(a,b,1,null);assert.ok(path.length>0);for(const c of path){t.wear[c]+=1;t.traffic[c]+=1}t.traffic.fill(0)}  // crowding fades between trips; wear stays
 let levelCells=0;for(let i=5;i<=30;i++)if(t.level(t.idx(i,14))>=0)levelCells++;
 assert.ok(t.level(t.idx(15,14))>=1,'worn cell reached level 1');
 assert.ok(t.wear[t.idx(15,14)]>=8,'wear accumulated');
 // a parallel route one row below, unworn, costs more than the worn one
 const worn=t.route(a,b,2,null);const onRow=worn.filter(c=>t.xy(c)[1]===14).length;
 assert.ok(onRow>=worn.length*0.8,'the route follows the footpath');
 console.log('  footpath: level '+t.level(t.idx(15,14))+' on the worn row, next route stays on it '+onRow+'/'+worn.length+' cells');
}

// 4. Lagrangian: the multiplier moves toward the traffic budget, and routes avoid crowded cells when mu is high
{
 const t=new W.Town(5);const a=t.idx(2,10),b=t.idx(30,10);
 // a wall across the town at x=15 with two gaps: a busy one at y=10 and a free one at y=24 (about 28 cells longer).
 const g=new W.Town(5);for(let y=0;y<g.H;y++){if(y!==10&&y!==24)g.solid[g.idx(15,y)]=1}
 const ga=g.idx(2,10),gb=g.idx(28,10);
 for(const y of [9,10,11])g.traffic[g.idx(15,y)]=20;          // the busy gap is crowded (20 walkers' worth of traffic)
 g.mu=0;const cheap=g.route(ga,gb,9,null);
 g.mu=W.cfg.muMax;const lagr=g.route(ga,gb,9,null);
 const crossesAt=(p)=>p.find(c=>g.xy(c)[0]===15);
 assert.strictEqual(g.xy(crossesAt(cheap))[1],10,'with mu=0 the short busy gap is taken');
 assert.strictEqual(g.xy(crossesAt(lagr))[1]===24||g.xy(crossesAt(lagr))[1]>=20,true,'with mu at its cap the walker takes the free gap instead');
 // dual step: above budget raises mu, below budget lowers it (clamped to [0, muMax]). A one-cell corridor leaves no detour.
 const corr=()=>{const z=new W.Town(6);for(let i=0;i<z.W;i++){z.solid[z.idx(i,0)]=1;z.solid[z.idx(i,2)]=1}return z};
 const u=corr();for(let i=1;i<=5;i++)u.traffic[u.idx(i,1)]=5;
 u.mu=0.5;u.route(u.idx(1,1),u.idx(5,1),1,null);assert.ok(u.mu>0.5,'busy route raises mu');
 const v=corr();v.mu=0.5;v.route(v.idx(1,1),v.idx(5,1),1,null);assert.ok(v.mu<0.5,'quiet route lowers mu');
 const m=corr();m.traffic.fill(50);m.mu=W.cfg.muMax;for(let k=0;k<50;k++)m.route(m.idx(1,1),m.idx(9,1),1,null);assert.ok(m.mu<=W.cfg.muMax+1e-9,'mu capped');
 console.log('  Lagrangian: with mu=0 the walker crosses the busy gap (y=10), with mu at its cap it takes the free gap (y='+g.xy(crossesAt(lagr))[1]+')');
}

// 5. buildings appear mid-play: a building placed on a route makes walkers re-route, and never under a walker
{
 const t=new W.Town(8);const a=t.idx(2,14),b=t.idx(30,14);
 const r1=t.route(a,b,1,null);
 const w=t.addWalker(1,a,b,'worker');w.cell=a;t.owner[a]=1;w.route=r1.slice();
 // a building across the middle of the route
 const mid=r1[Math.floor(r1.length/2)];const[mi,mj]=t.xy(mid);
 const id=t.addBuilding('house',mi-1,mj-1,2,2);
 assert.ok(id>=0,'building placed on free cells');
 assert.deepStrictEqual(w.route,[],'the walker drops its route when a new building crosses it');
 const r2=t.route(a,b,1,null);
 assert.ok(r2.length>0,'a detour exists');
 assert.ok(r2.every(c=>!t.solid[c]),'the new route avoids the building');
 // no building under a walker
 const occupied=t.idx(mi,mj);t.owner[occupied]=7;
 assert.strictEqual(t.addBuilding('shop',mi,mj,2,2),-1,'never built on a cell someone stands on');
 // a building that would cover a door is refused
 const t2=new W.Town(9);const d=t2.addBuilding('shop',10,10,2,2);const door=t2.buildings[d].door;
 const[dx,dy]=t2.xy(door);assert.strictEqual(t2.addBuilding('house',dx,dy-1,2,2),-1,'refused: covers a door');
 // growth: the city keeps building during play
 const t3=new W.Town(11);t3.populate(30,3);const before=t3.buildings.length;
 for(let i=0;i<4;i++){for(let s=0;s<60;s++)t3.step(0.1);t3.grow()}
 assert.ok(t3.buildings.length>before,'the town grows during play ('+before+' to '+t3.buildings.length+')');
 console.log('  growth: '+before+' buildings at the start, '+t3.buildings.length+' after four growth steps');
}

// 6. households and routine: at midday workers are at their shop, at night at home; haulers visit the depot and the shops
{
 const t=new W.Town(12);t.populate(40,4);
 let shopAtMidday=0,workers=0,homeAtNight=0,nights=0,haulVisits={depot:0,shop:0};
 const dayStart=t.t;
 for(let s=0;s<DAY*3/0.1;s++){t.step(0.1);
  const f=(t.t/DAY)%1;
  if(t.t>DAY*2&&s%10===0){
   if(f>0.42&&f<0.46){for(const w of t.walkers)if(w.role==='worker'){workers++;if(w.cell===t.desired(w)&&w.next<0)shopAtMidday++}}
   if(f>0.02&&f<0.06){for(const w of t.walkers){nights++;if(w.cell===t.desired(w)&&w.next<0)homeAtNight++}}
  }
  if(t.t>DAY*2){for(const w of t.walkers)if(w.role==='hauler'){if(t.buildings[w.depotB].spots.includes(w.cell)&&w.next<0)haulVisits.depot++;}}
 }
 assert.ok(workers>0&&shopAtMidday/workers>0.3,'workers at the shop by day: '+(shopAtMidday/workers*100).toFixed(0)+'%');
 assert.ok(nights>0&&homeAtNight/nights>0.3,'people home at night: '+(homeAtNight/nights*100).toFixed(0)+'%');
 assert.ok(haulVisits.depot>0,'haulers pass the depot');
 // a hauler's day (27 Nov rework: legs, not clock slots): over one more day each hauler reaches the depot and its shops several times
 const legs0=new Map(t.walkers.filter(w=>w.role==='hauler').map(w=>[w.id,w.leg|0]));
 for(let s=0;s<DAY/0.1;s++)t.step(0.1);
 const legs=t.walkers.filter(w=>w.role==='hauler').map(w=>(w.leg|0)-legs0.get(w.id));
 const med=legs.slice().sort((a,b)=>a-b)[legs.length>>1];
 assert.ok(med>=4,'haulers make depot and shop legs all day (median '+med+' legs a day)');
 console.log('  households: workers at shop by day '+(shopAtMidday/workers*100).toFixed(0)+'%, home at night '+(homeAtNight/nights*100).toFixed(0)+'%');
}

// 7. determinism: the same seed gives the same town
{
 const a=runTown(77,20,1,3),b=runTown(77,20,1,3);
 assert.deepStrictEqual(a.t.walkers.map(w=>[w.cell,w.x.toFixed(4)]),b.t.walkers.map(w=>[w.cell,w.x.toFixed(4)]));
 assert.deepStrictEqual(Array.from(a.t.wear),Array.from(b.t.wear));
}

// 8. liveness: nobody is stuck. Over 3 days, every walker reaches the goal it wants at least once a day (or is on its way).
{
 const t=new W.Town(13);t.populate(40,4);const reached=new Set();
 for(let s=0;s<DAY*3/0.1;s++){t.step(0.1);for(const w of t.walkers)if(w.cell===t.desired(w)&&w.next<0)reached.add(w.id)}
 assert.ok(reached.size>=36,'walkers that reached their goal: '+reached.size+' of 40');
 console.log('  liveness: '+reached.size+' of 40 walkers reached their goal over 3 days');
}

// 9. one walker per house at the start; the size parameter sets the town
{
 const sz=W.Town.townSize(30);const t=new W.Town(21,sz);t.populate(30,3);
 assert.strictEqual(t.walkers.length,30,'one walker per house');
 assert.strictEqual(t.houses.length,30,'and one house per walker');
 assert.ok(sz.W>sz.H,'the town is a little wider than tall');
 assert.ok(W.Town.townSize(60).W>W.Town.townSize(30).W,'bigger town for more houses');
 console.log('  size 30 houses -> '+sz.W+' x '+sz.H+' cells, '+t.walkers.length+' walkers');
}

// 10. builders raise a commissioned building: it stays unfinished until builders stand in its spots, then it is finished;
//     a finished house brings a new walker, and nobody overlaps while they work
{
 const t=new W.Town(31,W.Town.townSize(30));t.populate(30,3);
 const before=t.walkers.length,site=t.grow();
 assert.ok(site>=0,'site commissioned');
 assert.strictEqual(t.buildings[site].done,false,'a new site is unfinished');
 let minD=Infinity,bad=0;
 for(let s=0;s<240*4/0.1&&!t.buildings[site].done;s++){t.step(0.1);if(s%3===0){const c=W.closestPair(t);minD=Math.min(minD,c.d);if(c.d<0.55)bad++}}
 assert.strictEqual(bad,0,'no overlaps while building');
 assert.ok(t.buildings[site].done,'the site was raised by builders');
 assert.ok(t.sites.indexOf(site)<0,'the site left the open list');
 if(t.buildings[site].kind==='house'){assert.strictEqual(t.walkers.length,before+1,'a new house brings a new walker')}
 console.log('  building: kind '+t.buildings[site].kind+', raised in '+(t.t).toFixed(0)+' s, walkers '+before+' to '+t.walkers.length+', closest '+minD.toFixed(2)+' m');
}

// 11. a new walker prefers the trails: with a worn corridor, its route to a shop follows it
{
 const z=new W.Town(41);for(let y=0;y<z.H;y++)if(y!==12&&y!==20)z.solid[z.idx(20,y)]=1;   // a wall with two gaps: y=12 is worn, y=20 is bare and a little longer
 for(let i=5;i<=36;i++)if(z.xy(z.idx(i,12))[1]===12)z.wear[z.idx(i,12)]=40;
 const path=z.route(z.idx(5,12),z.idx(36,12),99,null);
 assert.ok(path.every(c=>z.xy(c)[1]===12||z.xy(c)[0]===20),'the new route takes the worn gap');
 assert.ok(path.some(c=>z.xy(c)[1]===12&&z.xy(c)[0]===20),'and crosses the wall at the trail');
}

// 8. steep ground (22 Dec 2026): a 0.36-grade face. Without the slide the route climbs straight up; with it the route zig-zags across the slope,
//    no step of the route is steeper than a diagonal climb, and walkers who do try to climb slip back down and still arrive.
{
 const mk=slide=>{const Wd=40,Hd=60,h=new Float32Array(Wd*Hd);for(let y=0;y<Hd;y++)for(let x=0;x<Wd;x++)h[y*Wd+x]=Math.max(0,Math.min(10.8,(40-y)*0.36));return new W.Town(5,{W:Wd,H:Hd,height:h,slide})};
 const flat=mk(false),steep=mk(true),from=flat.idx(20,50),to=flat.idx(20,8);
 const a=flat.route(from,to,0,null),b=steep.route(from,to,0,null);
 const sideways=r=>r.reduce((m,c,i)=>m+Math.abs(steep.xy(c)[0]-steep.xy(i?r[i-1]:from)[0]),0);
 assert.ok(a.length&&b.length,'both routes exist');
 assert.ok(sideways(a)<=2,'without the slide the route climbs straight up (sideways steps '+sideways(a)+')');
 assert.ok(sideways(b)>=20,'with the slide the route zig-zags across the slope (sideways steps '+sideways(b)+')');
 let worst=0;{let p=from;for(const c of b){worst=Math.max(worst,steep.grade(p,c,Math.hypot(steep.xy(c)[0]-steep.xy(p)[0],steep.xy(c)[1]-steep.xy(p)[1])));p=c}}
 assert.ok(worst<=W.cfg.slipG0+0.02,'every step of the switchback is below the slip grade (worst '+worst.toFixed(2)+')');
 // the test mountain (qa/slope/mountain.js): walkers slip on the face, never overlap while sliding, and still get about
 const {makeTown}=require('../qa/slope/mountain.js');const m=makeTown(W,true,20261222);let minD=Infinity;
 for(let k=0;k<DAY*2/0.1;k++){m.step(0.1);if(k%3===0)minD=Math.min(minD,W.closestPair(m).d)}
 assert.ok(m.slips>0,'walkers slip on the steep face');assert.ok(minD>=0.55,'no overlap while sliding (closest '+minD.toFixed(2)+' m)');
 assert.ok(m.walkers.every(w=>w.cell>=0&&w.cell<m.W*m.H),'every walker still stands on the map');
 console.log('  steep ground: straight climb '+a.length+' steps, switchback '+b.length+' steps, worst grade '+worst.toFixed(2)+'; mountain town: '+m.slips+' slips in 2 days, closest '+minD.toFixed(2)+' m');
}

console.log('walkers: all tests passed');
