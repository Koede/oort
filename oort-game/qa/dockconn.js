// Dock connectivity check (Forest 10 Dec: "lift to docks doesn't work", "still 2 disconnected entrances with disconnected docks").
//   OORT_HTML=<debug build with src/adopt/zzgroundqa.py; OORT_DEBUG=1 for DAYS> [DAYS=30] [QUAY=1] node qa/dockconn.js
// Samples the real walk surface (window.__GND = ground(), __BLK = colliders) on a 0.5 m grid over the cliff foot, then does what the player does:
// walks (step up <= .7 m, drop <= 2.2 m, no collider) from the Promenade at the Cove Stair head, and again through each lift terminal.
// PASS when every dock deck (any surface below y -1 that is not plain terrain) is reachable from the town on foot, with the lift counted as one hop
// (jetty <-> foot landing), and every named entrance (Cove Stair foot, Watergate Stair foot and jetty, lift jetty and landing) is reached.
// Exit code 1 on any unreached deck piece. Prints each unreached piece with its bounding box.
process.env.THREE=process.env.THREE||require('path').resolve(__dirname,'../test/three.min.js');
const {boot,begin,Rec}=require('./lib.js');
(async()=>{const R=new Rec();const {b,p,errs}=await boot();await begin(p,2000);
 if(process.env.QUAY!=='0')await p.evaluate(()=>{try{__oort.FI.setQuay(1)}catch(e){}});
 const days=+process.env.DAYS||0;
 if(days)await p.evaluate(g=>{let t=0;while(OORT.clock.day<g&&t++<300)__FF.runDays(Math.max(0,g-OORT.clock.day),4000)},days);
 const r=await p.evaluate(()=>{
  const G=window.__GND,B=window.__BLK,hAt=__oort.hAt;if(!G)return{err:'no __GND: build with src/adopt/zzgroundqa.py'};
  const X0=-70,X1=200,Z0=-12,Z1=95,S=.5,NI=Math.round((X1-X0)/S)+1,NJ=Math.round((Z1-Z0)/S)+1;
  const K=(i,j,y)=>(i*NJ+j)*400+Math.round(y*4)+200;
  // 1. the deck surfaces
  const dk=[],dkm=new Map();
  for(let i=0;i<NI;i++)for(let j=0;j<NJ;j++){const x=X0+i*S,z=Z0+j*S,seen=new Set();
   for(let y=3;y>=-16;y-=.7){const g=G(x,z,y,.7);if(g==null||g>y+.7)continue;const k=Math.round(g*4);if(seen.has(k))continue;seen.add(k);
    if(g>-1.5||g<-14)continue;if(Math.abs(g-hAt(x,z))<.35)continue;const n={i,j,x,z,y:g,id:dk.length};dk.push(n);dkm.set(K(i,j,g),n)}}
  // 2. walk from a seed: returns Set of reached deck ids
  const walk=(seeds,low)=>{const seen=new Set(),got=new Set(),q=[];got.seen=seen;
   const push=(i,j,y)=>{const k=K(i,j,y);if(seen.has(k))return;seen.add(k);q.push([i,j,y]);const d=dkm.get(k);if(d)got.add(d.id)};
   for(const [x,z,y] of seeds)push(Math.round((x-X0)/S),Math.round((z-Z0)/S),y);
   const D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
   while(q.length){const [i,j,y]=q.pop(),x=X0+i*S,z=Z0+j*S;
    for(const [di,dj] of D){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=NI||nj>=NJ)continue;const nx=X0+ni*S,nz=Z0+nj*S;
     const g=G(nx,nz,y,.7);if(g==null||g<=y-2.2||(low&&g>-1.5)||(y>-2&&B(nx,nz)))continue;push(ni,nj,g)}}
   return got};
  const home=[[0,-6,hAt(0,-6)]];
  const walkOnly=walk(home);
  // lift: jetty and foot landing are one hop (the car is the walk surface when it is there; the ride test covers the car)
  const DHs=window.__DH;const lift=[[11,3.2,0],[11,10.4,-11]];
  const near=(set,x,z,y)=>{for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++)for(let dy=-.5;dy<=.5;dy+=.25)if(set.seen.has(K(Math.round((x-X0)/S)+di,Math.round((z-Z0)/S)+dj,y+dy)))return true;return false};const jettyReached=near(walkOnly,11,3.2,0);
  const withLift=walk(home.concat(lift));
  // docks on their own: from the Quay pad walking only on decks (never climbing to the Promenade), do we reach every dock?
  const lowOnly=walk([[0,17,-11]],true),lowUn=dk.filter(a=>!lowOnly.has(a.id)&&!(()=>{for(let dy=-.75;dy<=.75;dy+=.25){const n=dkm.get(K(a.i,a.j,a.y+dy));if(n&&lowOnly.has(n.id))return true}return false})());
  const lgrp=new Map();for(const a of lowUn){const k=Math.round(a.x/8)+','+Math.round(a.z/8);let c=lgrp.get(k);if(!c)lgrp.set(k,c={n:0,x:a.x,z:a.z,y:a.y});c.n++}
  const lowBad=[...lgrp.values()].filter(c=>c.n>=4).map(c=>({n:c.n,x:c.x,z:c.z,y:c.y}));
  // 3. unreached pieces, grouped
  const par=dk.map((_,i)=>i),f=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a};
  for(const a of dk){for(const [di,dj] of [[1,0],[0,1]]){const nb=dkm.get(K(a.i+di,a.j+dj,a.y));if(nb)par[f(a.id)]=f(nb.id)}}
  const grp=new Map();const sh=a=>{for(let dy=-.75;dy<=.75;dy+=.25){const n=dkm.get(K(a.i,a.j,a.y+dy));if(n&&withLift.has(n.id))return true}return false};   // a surface under another reached one within a step (pad under a stair, landing under the bay deck) is not a separate dock
  for(const a of dk){if(withLift.has(a.id)||sh(a))continue;const r=f(a.id);let c=grp.get(r);if(!c)grp.set(r,c={n:0,x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,y:a.y});c.n++;c.x0=Math.min(c.x0,a.x);c.x1=Math.max(c.x1,a.x);c.z0=Math.min(c.z0,a.z);c.z1=Math.max(c.z1,a.z)}
  const cells=dk.filter(a=>!withLift.has(a.id)&&!sh(a)).slice(0,60).map(a=>[a.x,a.z,a.y]);const un=[...grp.values()].filter(c=>c.n>=4).map(c=>({n:c.n,x:[c.x0,c.x1],z:[c.z0,c.z1],y:+c.y.toFixed(2)}));
  const at=(x,z,y)=>{const n=dkm.get(K(Math.round((x-X0)/S),Math.round((z-Z0)/S),y));return n?{on:1,walk:walkOnly.has(n.id),lift:withLift.has(n.id)}:{on:0}};
  const ent={coveFoot:at(0,19,-11),watergateLanding:at(109.5,4,-11),watergateJetty:at(109.5,10,-11),liftJetty:{on:1,walk:jettyReached,lift:near(withLift,11,3.2,0)},liftLanding:at(11,10.4,-11)};
  return{lowBad,lowN:lowOnly.size,cells,seenW:walkOnly.seen.size,seenL:withLift.seen.size,deck:dk.length,walkReached:walkOnly.size,liftReached:withLift.size,un,ent,day:OORT.clock.day,jettyReached}});
 if(r.err){console.log(r.err);await b.close();process.exit(2)}
 if(process.env.CELLS)console.log(JSON.stringify(r.cells));console.log('seen',r.seenW,r.seenL);console.log('day',r.day,'deck cells',r.deck,'reached on foot',r.walkReached,'with lift',r.liftReached);console.log('entrances',JSON.stringify(r.ent));
 R.check('DC1','P0','every dock deck piece is reachable from the town on foot, lift counted as one hop',r.un.length===0,JSON.stringify(r.un));
 for(const [k,v] of Object.entries(r.ent))R.check('DC-'+k,'P0','entrance '+k+' is on a deck and reached from the town',v.on&&v.lift,JSON.stringify(v));
 R.check('DC2','P1','the Cove Stair side and the lift jetty are linked on foot without the lift (stair foot reaches the landing)',r.ent.liftLanding.walk===true,JSON.stringify(r.ent.liftLanding));
 R.check('DC3','P0','the docks are one network: from the Quay pad over decks alone (no stairs up) every dock piece is reached, including the Watergate jetty',r.lowBad.length===0,JSON.stringify(r.lowBad.slice(0,6)));
 await b.close();const sm=R.summary();console.log(JSON.stringify(sm));process.exit(sm.fail?1:0)})();
