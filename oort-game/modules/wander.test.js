// node wander.test.js  (pure module, no browser). Prints "wander: all tests passed" on success.
const assert=require('assert');

// the sim helper: a corridor along z=0 (walls at |z|>=0.95 by default), a route along x from 0 to 30 with a waypoint every metre
const {sim,corridor,ROUTE,SEED,W}=require('./wander.sim.js');
let ok=corridor(0.95);

// 1. determinism
{
 const a=sim({starts:[{x:0,z:0}],ids:[7],maxT:8}).tracks[0];
 const b=sim({starts:[{x:0,z:0}],ids:[7],maxT:8}).tracks[0];
 assert.deepStrictEqual(a,b,'same seed and id give the same walk');
 const c=sim({starts:[{x:0,z:0}],ids:[8],maxT:8}).tracks[0];assert.notDeepStrictEqual(a,c,'another person wanders differently');
}

// 2. bounds: offset from the route stays within lane + yieldMax (single walkers, nobody to yield to)
{
 let worst=0;
 for(let id=1;id<=40;id++){
  const tr=sim({starts:[{x:0,z:0}],ids:[id],maxT:30}).tracks[0];
  for(const [x,z] of tr)if(x>0.5&&x<29.5)worst=Math.max(worst,Math.abs(z));
 }
 assert.ok(worst<=W.cfg.lane+W.cfg.yieldMax+1e-6,'offset over bound: '+worst);
 assert.ok(worst>0.25,'drift should be visible, worst offset only '+worst.toFixed(2));
 console.log('  worst single-walker offset '+worst.toFixed(2)+' m (bound '+(W.cfg.lane+W.cfg.yieldMax).toFixed(2)+')');
}

// 3. no clipping: every position of every walker is walkable, with the corridor walls close by
{
 let bad=0,n=0;
 for(let id=1;id<=40;id++){
  const tr=sim({starts:[{x:0,z:0}],ids:[id],maxT:30}).tracks[0];
  for(const [x,z] of tr){n++;if(!ok(x,z))bad++}
 }
 assert.strictEqual(bad,0,'walkers stepped into walls: '+bad+' of '+n);
}

// 4. personal space, measured. "Overlap" = a pair closer than the personal-space radius (cfg.space), sampled every 1/6 s.
//    A dense crowd in a corridor cannot reach zero with this rule alone (see the report); the test pins what it does achieve.
{
 const cases=[[4,1.2],[8,1.5],[8,0.7]];
 for(const [n,gap] of cases){
  const starts=[];for(let i=0;i<n;i++)starts.push({x:i*gap,z:0});
  const r=sim({starts,maxT:14},corridor(2));
  const base=sim({starts,maxT:14,on:false},corridor(2));
  const f=r.overlap/r.samples,fb=base.overlap/base.samples;
  console.log('  '+n+' walkers, '+gap+' m apart: close pairs '+(f*100).toFixed(1)+'% with personal space, '+(fb*100).toFixed(1)+'% without');
  assert.ok(f<fb*0.6,'personal space should cut close pairs by 40% or more ('+n+' at '+gap+' m)');
 }
 // a sparse route: 4 walkers 1.2 m apart on a 4 m corridor must stay out of each other's radius most of the time
 const r=sim({starts:[0,1.2,2.4,3.6].map(x=>({x,z:0})),maxT:14},corridor(2));
 assert.ok(r.overlap/r.samples<0.12,'sparse group: close pairs '+(r.overlap/r.samples*100).toFixed(1)+'%');
}

// 5. same-spot group (all leave one point) spreads out
{
 const same=[];for(let i=0;i<8;i++)same.push({x:0,z:0});
 const r=sim({starts:same,maxT:14,count0:1.5},corridor(2));
 const b=sim({starts:same,maxT:14,on:false,count0:1.5},corridor(2));
 console.log('  8 walkers from one spot: close pairs '+(100*r.overlap/r.samples).toFixed(1)+'% with personal space, '+(100*b.overlap/b.samples).toFixed(1)+'% without');
 assert.ok(r.overlap/r.samples<0.3*(b.overlap/b.samples)+1e-9||r.overlap/r.samples<0.15,'same-spot group should spread');
}

// 6. tight ground (stairs, doorways, bridges): the aim is the exact waypoint
{
 const st=W.init(1,1);
 assert.deepStrictEqual(W.aim(st,{x:5,z:0},[10,0],{tight:true,near:0,rest:20},ok),[10,0]);
 assert.deepStrictEqual(W.aim(st,{x:5,z:0},[10,0],{far:true,near:0,rest:20},ok),[10,0]);
}

// 7. the offset fades to zero over the last metres of the route (the stop stays exact)
{
 const st=W.init(SEED,4);st.yl=0.5;
 const end=W.aim(st,{x:28,z:0},[30,0],{near:0,rest:0},ok);assert.deepStrictEqual(end,[30,0]);
 const mid=W.aim(st,{x:10,z:0},[11,0],{near:0,rest:20},ok);assert.ok(Math.abs(mid[1])>0.1,'open ground keeps the offset');
}

// 8. crowds reduce drift
assert.strictEqual(W.scale({near:0}),1);
assert.ok(W.scale({near:4})<W.scale({near:1}));assert.ok(W.scale({near:4})>0);

// 10. the aim never points into a wall, even with the drift pushed toward it
{
 for(let id=1;id<=30;id++){
  const st=W.init(SEED,id);st.yl=W.cfg.yieldMax;
  for(let x=1;x<28;x+=0.5){const a=W.aim(st,{x:x-0.5,z:0},[x+1,0],{near:0,rest:10},ok);assert.ok(ok(a[0],a[1]),'aim in wall at x '+x+' id '+id)}
 }
}

// 11. smoothing: staircase corners drop where the line is walkable; height points and the end are kept; blocked corners stay
{
 assert.deepStrictEqual(W.smooth([[0,0],[1,0],[1,1],[2,1],[2,2],[3,2]],()=>true),[[0,0],[3,2]]);
 const s2=W.smooth([[0,0],[1,0],[2,0,1.5],[3,0],[4,0]],()=>true);
 assert.ok(s2.some(p=>p.length>2&&p[2]===1.5),'stair point kept');
 assert.deepStrictEqual(s2[s2.length-1],[4,0]);
 const wall=(x,z)=>!(Math.abs(x-0.5)<0.3&&z>-0.5&&z<0.5)||z>0.9;
 assert.strictEqual(W.smooth([[0,0],[1,0],[1,1]],wall).length,3,'corner kept when the line is blocked');
}

console.log('wander: all tests passed');
