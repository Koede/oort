// node pathw.test.js  (pure module, no browser). Prints "pathw: all tests passed" on success, exits 1 on failure.
const assert=require('assert');
const P=require('./pathw.js');

const R=P.cfg.R, EPS=1e-6, SEED=20261127;
const H=(seed,id,k,j)=>P.hsh(seed,id,k,j);
const initSeed=seed=>P.init({GW:1,GH:1,seed,cell:()=>0});

// seeded scatter: one point per box, each at least minSep from the others (rejection sampling)
function scatter(boxes,seed,minSep){
 const out=[];
 boxes.forEach((b,i)=>{
  for(let j=0;j<20000;j++){
   const x=b.x0+(b.x1-b.x0)*H(seed,i+1,j,1), z=b.z0+(b.z1-b.z0)*H(seed,i+1,j,2);
   if(out.every(p=>Math.hypot(p.x-x,p.z-z)>=minSep)){out.push({x,z});return}
  }
  throw new Error('scatter failed at '+i);
 });
 return out;
}

// the walk: every walker moves one step toward its goal per dt. ot = others within 1.2 m. Each move is checked against all walkers
// (minD is updated after every move, so the minimum covers the whole run, not just the sampled frames).
function simulate(W,o){
 const dt=o.dt,steps=Math.round(o.T/dt),ok=o.ok;
 let minD=P.minPair(W),blocks=0,reroutes=0,backs=0;
 for(let s=0;s<steps;s++){
  let live=false;
  for(const a of W){
   if(a.done)continue;
   live=true;
   const dl=Math.hypot(a.gx-a.x,a.gz-a.z);
   if(dl<0.3){
    a.reached=true;a.reachT=s*dt;
    if(o.repeat)o.newGoal(a);else a.done=true;
    continue;
   }
   const ot=W.filter(q=>q!==a&&Math.hypot(q.x-a.x,q.z-a.z)<1.2);
   const st=Math.min(a.v*dt,dl);
   const nx=a.x+(a.gx-a.x)/dl*st, nz=a.z+(a.gz-a.z)/dl*st;
   const r=P.step(a,nx,nz,ot,ok,dt);
   if(r){a.x=r[0];a.z=r[1]}
   else{
    blocks++;
    const act=P.blockedAct(a);
    if(act==='reroute'){reroutes++;if(o.onReroute)o.onReroute(a);P.resetBlock(a)}
    else if(act==='back'){backs++;const bp=P.backPoint(a,ok);if(bp){a.x=bp[0];a.z=bp[1]}P.resetBlock(a)}
   }
   for(const q of W)if(q!==a){const d=Math.hypot(q.x-a.x,q.z-a.z);if(d<minD)minD=d}
  }
  if(!live)break;
 }
 return{minD,blocks,reroutes,backs};
}

// ---- corridor: 3 m wide (z in [0,3]), 12 walkers, half east half west ----
function corridorRun(seed){
 initSeed(seed);
 const ok=(x,z)=>z>=0&&z<=3;
 const gE={x0:33,x1:39,z0:0.4,z1:2.6}, gW={x0:1,x1:7,z0:0.4,z1:2.6};
 const sE={x0:1,x1:9,z0:0.4,z1:2.6}, sW={x0:31,x1:39,z0:0.4,z1:2.6};
 const starts=scatter([...Array(6).fill(sE),...Array(6).fill(sW)],seed,0.7);
 const goalsE=scatter(Array(6).fill(gE),seed+1,0.8), goalsW=scatter(Array(6).fill(gW),seed+2,0.8);
 const W=starts.map((p,i)=>{
  const east=i<6,g=east?(goalsE[i]):goalsW[i-6];
  return{wid:i+1,x:p.x,z:p.z,gx:g.x,gz:g.z,v:2.4,east};
 });
 const zone=a=>a.east?gE:gW;
 const r=simulate(W,{dt:0.1,T:200,ok,repeat:false,onReroute:a=>{
  a.rr=(a.rr||0)+1;const z=zone(a);
  a.gx=z.x0+(z.x1-z.x0)*H(seed,a.wid,50+a.rr,1);a.gz=z.z0+(z.z1-z.z0)*H(seed,a.wid,50+a.rr,2);
 }});
 return{W,r,reached:W.filter(a=>a.reached).length};
}

// ---- open field: 60x60 m, 40 walkers, goals re-drawn on arrival ----
const openOk=(x,z)=>x>=0&&x<=60&&z>=0&&z<=60;
const openGoal=a=>{a.k=(a.k||0)+1;a.gx=2+56*H(SEED,a.wid,a.k,4);a.gz=2+56*H(SEED,a.wid,a.k,5)};

// ---- square: 30 walkers on a 4x4 grid (0.8 x 0.72 m spacing) round (2,2). Goals: 30 points on a 20 m arc round (2,2), 1.3 m apart.
// A block of goals (e.g. a grid 1.5 m apart) gridlocks: parked walkers wall off the interior goals. Walkers are matched to goals in
// order of start (z, then x) so that paths do not cross.
function squareRun(seed){
 initSeed(seed);
 const starts=[];
 for(let c=0;c<5;c++)for(let r=0;r<6;r++)starts.push({x:0.4+0.8*c,z:0.2+0.72*r});
 const ord=[...starts.keys()].sort((i,j)=>starts[i].z-starts[j].z||starts[i].x-starts[j].x);
 const goals=[];
 for(let i=0;i<30;i++){const th=-0.94+i*(1.88/29);goals.push({x:2+20*Math.cos(th),z:2+20*Math.sin(th)})}
 const W=new Array(30);
 ord.forEach((si,k)=>{W[si]={wid:si+1,x:starts[si].x,z:starts[si].z,gx:goals[k].x,gz:goals[k].z,v:2.4}});
 const r=simulate(W,{dt:0.1,T:120,ok:()=>true,repeat:false});
 return{W,r,reached:W.filter(a=>a.reached).length};
}

const results=[];let failed=0;
function test(name,fn){
 try{const msg=fn();console.log('ok    '+name+(msg?' ('+msg+')':''))}
 catch(e){failed++;console.log('FAIL  '+name+': '+e.message)}
}

test('1 zero overlap, open field 60x60, 40 walkers, 300 s',()=>{
 initSeed(SEED);
 const starts=scatter(Array(40).fill({x0:2,x1:58,z0:2,z1:58}),SEED,0.7);
 const W=starts.map((p,i)=>({wid:i+1,x:p.x,z:p.z,v:2.4}));
 W.forEach(openGoal);
 const r=simulate(W,{dt:0.1,T:300,ok:openOk,repeat:true,newGoal:openGoal});
 assert.ok(r.minD>=R-EPS,'min pair '+r.minD.toFixed(4)+' below R '+R);
 return 'min pair '+r.minD.toFixed(3)+' m, '+r.blocks+' blocked steps, '+r.reroutes+' reroutes';
});

test('2 zero overlap, 3 m corridor, 12 walkers, 200 s',()=>{
 const {r,reached}=corridorRun(SEED);
 assert.ok(r.minD>=R-EPS,'min pair '+r.minD.toFixed(4)+' below R '+R);
 assert.ok(reached>=Math.ceil(0.9*12),'only '+reached+' of 12 reached their goal');
 return 'min pair '+r.minD.toFixed(3)+' m, reached '+reached+' of 12 within 200 s, '+r.blocks+' blocked steps';
});

test('3 group leaving one 4x4 m spot, 30 walkers to 30 goals 20 m away',()=>{
 const {r,reached,W}=squareRun(SEED);
 assert.ok(r.minD>=R-EPS,'min pair '+r.minD.toFixed(4)+' below R '+R);
 assert.strictEqual(reached,30,'only '+reached+' of 30 reached within 120 s');
 const last=Math.max(...W.map(a=>a.reachT));
 return 'min pair '+r.minD.toFixed(3)+' m, all 30 reached, last at '+last.toFixed(1)+' s';
});

test('4 settle nudges an overlapped larger-wid walker apart',()=>{
 initSeed(SEED);
 const ok=()=>true;
 const small={wid:1,x:0,z:0}, big={wid:2,x:0.2,z:0}, ot=[small,big];
 let tOk=null;
 for(let s=0;s<30;s++){
  P.settle(small,ot,ok,0.1);
  P.settle(big,ot,ok,0.1);
  if(tOk===null&&Math.hypot(big.x-small.x,big.z-small.z)>=0.54)tOk=(s+1)*0.1;
 }
 assert.ok(tOk!==null&&tOk<=3,'not apart within 3 s');
 assert.ok(small.x===0&&small.z===0,'smaller wid moved');
 return 'apart at '+tOk.toFixed(1)+' s, distance '+Math.hypot(big.x-small.x,big.z-small.z).toFixed(3)+' m';
});

test('5 Lagrangian dual: mu bounded, traffic decays',()=>{
 const path=[[1.5,1.5],[2.5,1.5],[3.5,1.5],[4.5,1.5],[5.5,1.5]];
 const mkGrid=()=>{P.init({GW:10,GH:10,seed:5,cell:(x,z)=>(z|0)*10+(x|0)})};
 const {muMax}=P.cfg;
 // traffic 5 on every cell: mu rises, never above muMax
 mkGrid();
 for(let gz=0;gz<10;gz++)for(let gx=0;gx<10;gx++)P.mark(gx+0.5,gz+0.5,5);
 let prev=P.S.mu;
 for(let i=0;i<200;i++){
  P.dual(path);
  assert.ok(P.S.mu<=muMax+EPS,'mu over muMax: '+P.S.mu);
  assert.ok(P.S.mu>=prev-EPS,'mu fell under traffic');
  prev=P.S.mu;
 }
 assert.ok(Math.abs(P.S.mu-muMax)<1e-9,'mu did not reach muMax: '+P.S.mu);
 // zero traffic: mu falls, never below 0
 mkGrid();
 const start=P.S.mu;prev=start;
 for(let i=0;i<20;i++){
  P.dual(path);
  assert.ok(P.S.mu>=0,'mu below 0: '+P.S.mu);
  assert.ok(P.S.mu<=prev+EPS,'mu rose with no traffic');
  prev=P.S.mu;
 }
 assert.ok(P.S.mu<start,'mu did not fall');
 const floor=P.S.mu;
 // decay: 20 s of tick(1) takes traffic 5 under 2.5
 mkGrid();
 for(let gz=0;gz<10;gz++)for(let gx=0;gx<10;gx++)P.mark(gx+0.5,gz+0.5,5);
 for(let i=0;i<20;i++)P.tick(1);
 const maxT=Math.max(...P.T);
 assert.ok(maxT<2.5,'traffic did not decay: max '+maxT);
 return 'mu to '+muMax+', floor '+floor.toFixed(2)+', max traffic after 20 s '+maxT.toFixed(2);
});

test('6 post(): seeded ring spots, distinct per key, avoids rejected cells, spreads 20 agents',()=>{
 initSeed(SEED);
 const cx=50,cz=50,r0=2,r1=5;
 const onRing=p=>{const d=Math.hypot(p[0]-cx,p[1]-cz);return d>=r0-EPS&&d<=r1+EPS};
 const a={wid:7};
 const p1=P.post(a,cx,cz,r0,r1,1,null),p2=P.post(a,cx,cz,r0,r1,1,null),p3=P.post(a,cx,cz,r0,r1,2,null);
 assert.deepStrictEqual(p1,p2,'same agent and key differ');
 assert.ok(Math.hypot(p1[0]-p3[0],p1[1]-p3[1])>1e-9,'different key gave the same point');
 assert.ok(onRing(p1)&&onRing(p3),'point off the ring');
 let n=0;const rej=()=>{n++;return n>5};
 const p4=P.post(a,cx,cz,r0,r1,1,rej);
 assert.strictEqual(n,6,'ok not consulted for 6 candidates: '+n);
 assert.ok(onRing(p4)&&!(p4[0]===cx&&p4[1]===cz),'no ok point after 5 rejections');
 const pts=[];for(let i=1;i<=20;i++)pts.push(P.post({wid:i},cx,cz,r0,r1,1,null));
 let pairs=0,far=0;
 for(let i=0;i<20;i++)for(let j=i+1;j<20;j++){pairs++;if(Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1])>=0.3)far++}
 assert.ok(far>=0.9*pairs,'only '+far+' of '+pairs+' pairs at least 0.3 m apart');
 return far+' of '+pairs+' pairs at least 0.3 m apart';
});

test('7 determinism: corridor run twice gives identical positions',()=>{
 const a=corridorRun(SEED),b=corridorRun(SEED);
 const pos=x=>x.W.map(w=>[w.x,w.z]);
 assert.deepStrictEqual(pos(a),pos(b),'final positions differ between runs');
 assert.strictEqual(a.reached,b.reached);
 return 'identical final positions for 12 walkers';
});

if(failed){console.log('pathw: '+failed+' test(s) failed');process.exitCode=1}
else console.log('pathw: all tests passed');
