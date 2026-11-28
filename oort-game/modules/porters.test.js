// node porters.test.js  (pure functions; no browser)
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx={window:{},agents:[],lots:[],ST:{},MY:{x:0,z:0},day:1,fast:true,log(){}};
ctx.builder=()=>{const a={job:null,name:'x'};ctx.agents.push(a);return a};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname+'/porters.js','utf8')+';this.PT=PT;',ctx);
const PT=ctx.PT;
// short: counts each waiting delivery, only when the yard has stock
const L1={active:1,done:0,rs:5,rb:2,st:0,bm:0},L2={active:1,done:1,rs:9,rb:9};
assert.strictEqual(PT.short([L1,L2],{ashlar:3,beam:0}),1,'stone only, beams out');
assert.strictEqual(PT.short([L1,L2],{ashlar:3,beam:4}),2);
assert.strictEqual(PT.short([L2],{ashlar:3,beam:4}),0,'finished sites ignored');
// want: zero when nothing waits, at least two, never above max
assert.strictEqual(PT.want(0),0);
assert.strictEqual(PT.want(1),2);
assert.strictEqual(PT.want(8),4);
assert.strictEqual(PT.want(500),10);
PT.on=false;assert.strictEqual(PT.want(8),0,'switch off');PT.on=true;
// canSpawn: below want, and under the soft people cap
assert.strictEqual(PT.canSpawn(1,4,100),true);
assert.strictEqual(PT.canSpawn(4,4,100),false,'already at want');
assert.strictEqual(PT.canSpawn(1,4,300),false,'soft cap of 300 people stops hiring');
assert.strictEqual(PT.canSpawn(1,4,299),true);
// pick: prefers the site with more room, nothing when no yard stock
const far={active:1,done:0,rs:20,rb:0,st:0,bm:0},near={active:1,done:0,rs:20,rb:0,st:40,bm:0};
assert.strictEqual(PT.pick([near,far],{ashlar:99,beam:0},()=>0.5)[0],far);
assert.strictEqual(PT.pick([far],{ashlar:0,beam:0},()=>0.5),null);
// spawn: hires one porter when short and under want; none once at want
ctx.lots=[{active:1,done:0,rs:5,rb:0,st:0,bm:0}];ctx.ST={ashlar:9,beam:0};
assert.strictEqual(PT.spawn(),1);assert.strictEqual(ctx.agents.length,1);assert.strictEqual(ctx.agents[0].job,'porter');
assert.strictEqual(PT.spawn(),1,'one porter, want is two: hires the second');
assert.strictEqual(ctx.agents.length,2);
assert.strictEqual(PT.spawn(),0,'now at want');
console.log('porters: all tests passed');
