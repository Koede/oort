// node crewpace.test.js  (loads crewpace.js into a sandbox; no browser needed)
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx={window:{}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname+'/crewpace.js','utf8')+';this.CP=CP;',ctx);
const CP=ctx.CP;
// crew multiplier: one builder is the baseline, each extra adds 15%, capped at four
assert.strictEqual(CP.mul(1),1);
assert.strictEqual(CP.mul(0),1);
assert.ok(Math.abs(CP.mul(4)-1.45)<1e-9);
assert.strictEqual(CP.mul(9),CP.mul(4),'crew cap at four');
// monotone: more builders never slower
for(let n=1;n<4;n++)assert.ok(CP.mul(n+1)>CP.mul(n));
// active builders: resting or airborne ones do not count
const L={};const mk=(st,extra)=>Object.assign({lot:L,st},extra||{});
L.builders=[mk('back'),mk('place'),mk('rest'),mk('idle'),mk('place',{air:1}),mk('place',{lot:{}})];
assert.strictEqual(CP.active(L),2);
// loads: handcart sizes, capped by shortfall and by yard stock
assert.strictEqual(CP.load('ashlar',500,1000),60);
assert.strictEqual(CP.load('beam',500,1000),8);
assert.strictEqual(CP.load('ashlar',12,1000),12,'never more than the site needs');
assert.strictEqual(CP.load('beam',8,3),3,'never more than the yard holds');
assert.strictEqual(CP.load('ashlar',5,0),0);
assert.strictEqual(CP.load('unknown',5,5),0);
CP.on=false;assert.strictEqual(CP.mul(4),1,'switch off restores old pace');
console.log('crewpace: all tests passed');
