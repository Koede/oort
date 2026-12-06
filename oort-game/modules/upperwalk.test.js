// upperwalk.test.js: plain Node checks for upperwalk.js (no framework). Run: node upperwalk.test.js
'use strict';
const assert=require('assert');
const U=require('./upperwalk.js');
const GW=170,GH=115,NC=GW*GH;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ENV={NC,GW,cell:(x,z)=>clamp((z+230)>>1,0,GH-2)*GW+clamp((x+170)>>1,0,GW-1),wx:i=>-169+2*i,wz:j=>-229+2*j};
U.init(ENV);
const cX=c=>ENV.wx(c%GW), cZ=c=>ENV.wz((c/GW)|0);
const near=(a,b,eps=1e-4)=>Math.abs(a-b)<=eps;
let passed=0,total=0;
function check(name,fn){total++;try{fn();passed++;console.log('PASS '+name)}catch(e){console.log('FAIL '+name+': '+String((e&&e.message)||e).split('\n').join(' | '))}}

// ---- helpers: graph inspection and a reference Dijkstra over states ----
function chainOf(s){const out=[];let e=s<NC?U.st.P[s]:U.st.H[s-NC];for(;e>=0;e=U.st.EN[e])out.push(e);return out}
function nodeState(x,z,y){for(let k=0;k<U.st.N;k++)if(Math.abs(U.st.X[k]-x)<1e-3&&Math.abs(U.st.Z[k]-z)<1e-3&&(y==null||Math.abs(U.st.Y[k]-y)<1e-3))return NC+k;
 throw new Error(`no node at ${x},${z},${y}`)}
function statesWhere(pred){const out=[];for(let k=0;k<U.st.N;k++)if(pred(k))out.push(NC+k);return out}
function edgesBetween(a,b){return chainOf(a).filter(e=>U.st.ET[e]===b)}
// Floor is modelled as a clique over floor states that carry portals (plus any extra floor states), cost = euclid between cell centres.
function ref(start,q,extraFloor=[]){
 const dist=new Map(),done=new Set(),pq=[[0,start]];dist.set(start,0);
 const F=new Set(U.st.portCells);extraFloor.forEach(c=>F.add(c));if(start<NC)F.add(start);
 while(pq.length){let bi=0;for(let i=1;i<pq.length;i++)if(pq[i][0]<pq[bi][0])bi=i;
  const [d,s]=pq.splice(bi,1)[0];if(done.has(s))continue;done.add(s);
  const relax=(t,c)=>{if(!(c<1e8))return;const nd=d+c;if(nd<(dist.has(t)?dist.get(t):Infinity)){dist.set(t,nd);pq.push([nd,t])}};
  for(const e of chainOf(s))relax(U.st.ET[e],U.st.EC[e*4+q]);
  if(s<NC)for(const f of F)if(f!==s)relax(f,Math.hypot(cX(f)-cX(s),cZ(f)-cZ(s)));
 }
 return dist}
const upperReach=(start,q)=>[...ref(start,q).keys()].filter(k=>k>=NC);
// Stub builders (each clears the module first)
function stubA(){U.clear();
 U.balcony({id:'a',x:0,z:0,nx:1,nz:0,y:3.4,level:1});
 U.connector({id:'s',kind:'stair',pts:[[-2,0,0],[0.6,0,3.4]],level:1,footLevel:0});
 U.build();
 return{fs:ENV.cell(-2,0),tk:nodeState(0.6,0,3.4)}}

// 1
check('1 balcony: centre line x=0.6, 2.4 m along z, nodes Y 3.4 L 1',()=>{
 U.clear();U.balcony({id:'a',x:0,z:0,nx:1,nz:0,y:3.4,level:1});
 const d=U.decks.get('a');assert.ok(d,'deck a missing');
 assert.ok(near(d.pts[0][0],0.6)&&near(d.pts[1][0],0.6),`centre x ${d.pts[0][0]},${d.pts[1][0]} expected 0.6`);
 assert.ok(near(Math.abs(d.pts[1][1]-d.pts[0][1]),2.4),`length along z ${Math.abs(d.pts[1][1]-d.pts[0][1])} expected 2.4`);
 U.build();const s=U.stats();assert.ok(s.nodes>=2,`nodes ${s.nodes} < 2`);
 for(let k=0;k<s.nodes;k++)assert.ok(near(U.st.Y[k],3.4)&&U.st.L[k]===1,`node ${k} Y ${U.st.Y[k]} L ${U.st.L[k]}`);
});

// 2
check('2 unlinked balconies sharing a 2 m cell stay separate; link joins them',()=>{
 U.clear();
 U.balcony({id:'a',x:0,z:0,nx:1,nz:0,y:3.4,level:1});
 U.balcony({id:'b',x:2.6,z:2.4,nx:0,nz:-1,y:3.4,level:1});
 U.build();
 const aS=statesWhere(k=>near(U.st.X[k],0.6)&&near(U.st.Y[k],3.4)&&U.st.L[k]===1);
 const bS=statesWhere(k=>near(U.st.Z[k],1.8));
 assert.ok(aS.length>=3&&bS.length>=3,`node counts a=${aS.length} b=${bS.length}`);
 const cellOf=s=>[Math.floor(U.st.X[s-NC]/2),Math.floor(U.st.Z[s-NC]/2)].join(',');
 const shared=aS.some(a=>bS.some(b=>cellOf(a)===cellOf(b)));
 assert.ok(shared,'balconies do not share a 2 m grid cell (test setup)');
 const r0=new Set(upperReach(aS[0],0));
 assert.ok(!bS.some(b=>r0.has(b)),'unlinked balcony b reachable from a');
 assert.ok(aS.every(a=>r0.has(a)),'a nodes not all connected to each other');
 U.link('a','b');U.build();
 const r1=new Set(upperReach(aS[0],0));
 assert.ok(bS.every(b=>r1.has(b)),'after link, b nodes not all reachable from a');
});

// 3
check('3 gallery through a balcony centre line merges and reaches it',()=>{
 U.clear();
 U.balcony({id:'a',x:0,z:0,nx:1,nz:0,y:3.4,level:1});
 U.deck({id:'g',level:1,kind:'gallery',pts:[[-2,0,3.4],[3,0,3.4]]});
 U.build();
 assert.strictEqual(U.stats().nodes,7,`nodes ${U.stats().nodes}, expected 7 (3 balcony + 4 gallery, one gallery sample merged)`);
 const far=nodeState(3,0,3.4);
 const r=new Set(upperReach(far,0));
 const bal=statesWhere(k=>near(U.st.X[k],0.6));
 assert.ok(bal.length===3&&bal.every(b=>r.has(b)),`balcony nodes reachable from gallery far end: ${bal.filter(b=>r.has(b)).length} of ${bal.length}`);
});

// 4
check('4 connector stair: portal at foot cell, class costs, both directions',()=>{
 const S=stubA();
 assert.ok(U.st.P[S.fs]>=0,`U.st.P[foot]=${U.st.P[S.fs]}`);
 const fwd=edgesBetween(S.fs,S.tk).filter(e=>U.st.EK[e]===1);
 assert.ok(fwd.length>=1,'no stair edge foot -> top');
 assert.ok(edgesBetween(S.tk,S.fs).some(e=>U.st.EK[e]===1),'no reverse stair edge top -> foot');
 const len=Math.hypot(2.6,0,3.4),e=fwd[0];
 const c=q=>U.st.EC[e*4+q];
 assert.ok(near(c(0),len/0.7+2,1e-3),`class0 ${c(0)} expected ${len/0.7+2}`);
 assert.ok(near(c(1),len/0.6+2,1e-3),`class1 ${c(1)} expected ${len/0.6+2}`);
 assert.ok(c(2)>=1e8,`class2 ${c(2)} should be forbidden`);
 assert.ok(near(c(3),len/1+2,1e-3),`class3 ${c(3)} expected ${len/1+2}`);
});

// 5
check('5 ladder: classes 1 and 2 forbidden, class 0 = len/0.4+mountK, land at deck node',()=>{
 U.clear();
 U.balcony({id:'a',x:0,z:0,nx:1,nz:0,y:3.4,level:1});
 U.connector({id:'l',kind:'ladder',pts:[[-2,0,0],[0.6,0,3.4]],level:1,footLevel:0});
 U.build();
 const fs=ENV.cell(-2,0),tk=nodeState(0.6,0,3.4);
 const es=edgesBetween(fs,tk).filter(e=>U.st.EK[e]===2);
 assert.ok(es.length>=1,'no ladder edge');
 const e=es[0],len=Math.hypot(2.6,0,3.4);
 assert.ok(U.st.EC[e*4+1]>=1e8,`class1 ${U.st.EC[e*4+1]} should be forbidden`);
 assert.ok(U.st.EC[e*4+2]>=1e8,`class2 ${U.st.EC[e*4+2]} should be forbidden`);
 assert.ok(near(U.st.EC[e*4+0],len/0.4+2,1e-3),`class0 ${U.st.EC[e*4+0]} expected ${len/0.4+2}`);
 assert.strictEqual(U.st.ladders.length,1,`ladders ${U.st.ladders.length}`);
 const land=U.st.ladders[0].land,k=tk-NC;
 assert.ok(near(land[0],U.st.X[k])&&near(land[1],U.st.Z[k])&&near(land[2],U.st.Y[k]),`land ${land} != node ${U.st.X[k]},${U.st.Z[k]},${U.st.Y[k]}`);
 assert.ok(near(land[0],0.6)&&near(land[2],3.4),`land ${land} not the deck node at 0.6,0,3.4`);
});

// 6
check('6 level-2 deck: reachable by class 0 via stair+ladder(footLevel 1), not class 1',()=>{
 U.clear();
 U.balcony({id:'d1',x:0,z:0,nx:1,nz:0,y:3.4,level:1});
 U.balcony({id:'d2',x:0,z:0,nx:1,nz:0,y:6.8,level:2});
 U.connector({id:'s',kind:'stair',pts:[[-2,0,0],[0.6,0,3.4]],level:1,footLevel:0});
 U.connector({id:'l',kind:'ladder',pts:[[0.6,0,3.4],[0.6,0,6.8]],level:2,footLevel:1});
 U.build();
 const fs=ENV.cell(-2,0);
 const d2=statesWhere(k=>near(U.st.Y[k],6.8));
 assert.ok(d2.length>=3,`level-2 nodes ${d2.length}`);
 assert.ok(d2.every(k=>U.st.L[k-NC]===2),'level-2 nodes not tagged L 2');
 const r0=new Set(upperReach(fs,0));
 assert.ok(d2.some(k=>r0.has(k)),'class 0 cannot reach level 2 from the floor');
 const r1=new Set(upperReach(fs,1));
 assert.ok(!d2.some(k=>r1.has(k)),'class 1 (porter) reaches level 2 without a usable ladder');
});

// 7
check('7 close/reopen connector portal; remove deck drops its nodes',()=>{
 const S=stubA();
 assert.ok(U.st.P[S.fs]>=0,'portal missing before close');
 U.close('s');U.build();
 assert.strictEqual(U.st.P[S.fs],-1,`portal after close = ${U.st.P[S.fs]}`);
 U.close('s',false);U.build();
 assert.ok(U.st.P[S.fs]>=0,`portal after reopen = ${U.st.P[S.fs]}`);
 U.clear();
 U.balcony({id:'a',x:0,z:0,nx:1,nz:0,y:3.4,level:1});
 U.balcony({id:'b',x:5,z:0,nx:1,nz:0,y:3.4,level:1});
 U.build();const n0=U.stats().nodes;
 assert.strictEqual(n0,6,`nodes before remove ${n0}`);
 assert.ok(U.remove('a'),'remove(a) returned false');
 U.build();
 assert.strictEqual(U.stats().nodes,3,`nodes after remove ${U.stats().nodes}`);
 const bad=statesWhere(k=>near(U.st.X[k],0.6));
 assert.strictEqual(bad.length,0,'nodes of removed deck still present');
});

// 8
check('8 ground(): deck height, stair interpolation, nothing 1 m off the side; on()',()=>{
 stubA();
 const hs=(x,z)=>{const r=[];U.ground(x,z,h=>r.push(h));return r};
 assert.ok(hs(0.6,0).some(h=>near(h,3.4,1e-4)),`deck point heights ${hs(0.6,0)}`);
 const mid=hs(-0.7,0);
 assert.ok(mid.some(h=>near(h,1.7,0.05)),`stair midpoint heights ${mid}, expected about 1.7`);
 const side=hs(1.6,0);
 assert.strictEqual(side.length,0,`1 m off the deck side gave heights ${side}`);
 assert.strictEqual(U.on(0.6,0,3.4),true,'on() false on the deck');
 assert.strictEqual(U.on(0.6,0,0),false,'on() true at y 0');
});

// 9
check('9 emit(): forward waypoint format, and reverse ends on floor point',()=>{
 const S=stubA();
 const k2=nodeState(0.6,1.2,3.4);
 const out=U.emit(S.fs,[S.tk,k2],0.6,1.5,3.4,1,1,0);
 assert.strictEqual(out[0].length,2,`first point ${JSON.stringify(out[0])} not 2-element`);
 for(let i=1;i<out.length;i++){
  assert.strictEqual(out[i].length,6,`point ${i} ${JSON.stringify(out[i])} not 6-element`);
  assert.strictEqual(out[i][4],1,`point ${i} layer w[4]=${out[i][4]}`);
 }
 assert.strictEqual(out[1][5],1,`stair point w[5]=${out[1][5]}`);
 assert.strictEqual(out[1][3],0.7,`stair point w[3]=${out[1][3]}`);
 assert.deepStrictEqual(out[out.length-1],[0.6,1.5,3.4,1,1,0],`last point ${JSON.stringify(out[out.length-1])}`);
 const rv=U.emit(k2,[S.tk,S.fs],-2.5,0,null,null,1,0);
 const last=rv[rv.length-1];
 assert.strictEqual(last.length,2,`reverse final point ${JSON.stringify(last)} not 2-element`);
 assert.deepStrictEqual(last,[-2.5,0],'reverse final point is not the target');
 const cp=rv[rv.length-2];
 assert.strictEqual(cp.length,6,`reverse connector point ${JSON.stringify(cp)}`);
 assert.strictEqual(cp[4],0,`reverse last connector point w[4]=${cp[4]}, expected 0`);
});

// 10
check('10 determinism: rebuilding the same decks gives identical arrays',()=>{
 const snap=()=>{const N=U.st.N,NE=U.st.NE;return JSON.stringify({N,NE,
  X:Array.from(U.st.X.slice(0,N)),Z:Array.from(U.st.Z.slice(0,N)),Y:Array.from(U.st.Y.slice(0,N)),
  ET:Array.from(U.st.ET.slice(0,NE)),EC:Array.from(U.st.EC.slice(0,NE*4)),EN:Array.from(U.st.EN.slice(0,NE)),
  EK:Array.from(U.st.EK.slice(0,NE)),EX:Array.from(U.st.EX.slice(0,NE))})};
 const build=()=>{U.clear();
  U.balcony({id:'a',x:0,z:0,nx:1,nz:0,y:3.4,level:1});
  U.balcony({id:'b',x:2.6,z:2.4,nx:0,nz:-1,y:3.4,level:1});
  U.balcony({id:'c',x:5,z:0,nx:1,nz:0,y:3.4,level:1});
  U.connector({id:'s',kind:'stair',pts:[[-2,0,0],[0.6,0,3.4]],level:1,footLevel:0});
  U.build();return snap()};
 const s1=build(),s2=build();
 assert.ok(s1===s2,'arrays differ between two identical builds');
});

// 11
check('11 cap: 300 balconies in a row build without overflow',()=>{
 U.clear();
 for(let i=0;i<300;i++)U.balcony({id:'b'+i,x:i*3,z:0,nx:1,nz:0,y:3.4,level:1});
 U.build();
 const s=U.stats();
 assert.strictEqual(s.over,0,`st.over=${s.over}`);
 assert.strictEqual(s.nodes,900,`nodes ${s.nodes}, expected 900`);
});

// 12
check('12 decks on levels 3, 4, 5 keep their level; level 9 clamps to 5, level 0 to 1',()=>{
 U.clear();
 const hs={3:10.2,4:13.6,5:17};
 for(const lv of [3,4,5])U.balcony({id:'d'+lv,x:(lv-3)*3,z:0,nx:1,nz:0,y:hs[lv],level:lv});
 U.deck({id:'hi',level:9,pts:[[40,0,21],[42,0,21]]});
 U.deck({id:'lo',level:0,pts:[[60,0,21],[62,0,21]]});
 U.build();
 for(const lv of [3,4,5]){const ks=statesWhere(k=>near(U.st.Y[k],hs[lv])&&near(U.st.X[k],0.6+(lv-3)*3));
  assert.ok(ks.length>=3,`level ${lv} nodes ${ks.length} < 3`);
  assert.ok(ks.every(k=>U.st.L[k-NC]===lv),`level ${lv} nodes tagged ${ks.map(k=>U.st.L[k-NC])}`)}
 assert.strictEqual(U.decks.get('hi').level,5,`level 9 deck stored as ${U.decks.get('hi').level}`);
 assert.strictEqual(U.decks.get('lo').level,1,`level 0 deck stored as ${U.decks.get('lo').level}`);
 const hi=statesWhere(k=>U.st.X[k]>39&&U.st.X[k]<43),lo=statesWhere(k=>U.st.X[k]>59&&U.st.X[k]<63);
 assert.ok(hi.length>=3&&hi.every(k=>U.st.L[k-NC]===5),`level 9 nodes tagged ${hi.map(k=>U.st.L[k-NC])}`);
 assert.ok(lo.length>=3&&lo.every(k=>U.st.L[k-NC]===1),`level 0 nodes tagged ${lo.map(k=>U.st.L[k-NC])}`);
});

// 13
check('13 level-5 chain: class 0 walker reaches a level-5 deck via stair 0>1 and ladders 1>2, 2>3, 3>4, 4>5',()=>{
 U.clear();
 const hs=[3.4,6.8,10.2,13.6,17];
 hs.forEach((y,i)=>U.balcony({id:'d'+(i+1),x:0,z:0,nx:1,nz:0,y,level:i+1}));
 U.connector({id:'s',kind:'stair',pts:[[-2,0,0],[0.6,0,3.4]],level:1,footLevel:0});
 for(let lv=1;lv<5;lv++)U.connector({id:'l'+lv,kind:'ladder',pts:[[0.6,0,hs[lv-1]],[0.6,0,hs[lv]]],level:lv+1,footLevel:lv});
 U.build();
 const fs=ENV.cell(-2,0);
 const d5=statesWhere(k=>near(U.st.Y[k],17));
 assert.ok(d5.length>=3,`level-5 nodes ${d5.length}`);
 assert.ok(d5.every(k=>U.st.L[k-NC]===5),'level-5 nodes not tagged L 5');
 const r0=new Set(upperReach(fs,0));
 assert.ok(d5.some(k=>r0.has(k)),'class 0 walker cannot reach level 5 from the floor');
});

console.log(`${passed} of ${total} passed`);
process.exitCode=passed===total?0:1;
