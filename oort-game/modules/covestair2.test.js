// node covestair2.test.js : footprint and structure checks for covestair2.js (no browser)
const fs=require('fs'),vm=require('vm');let fail=0;const ck=(n,ok,d='')=>{console.log((ok?'PASS ':'FAIL ')+n+(d?' :: '+d:''));if(!ok)fail++};
function load(f){const calls={n:0,minY:1e9,maxY:-1e9,pos:[]};const box=(x,y,z,sx,sy,sz)=>{calls.n++;calls.pos.push([x,y,z,sx,sy,sz])};
 const ctx={box,put:()=>0,G:{},HN:{},halo:()=>{},BRASS:1,AMBER:2,SLATE:[3],console:{log(){}},Math,THREE:{Matrix4:function(){}}};vm.createContext(ctx);
 vm.runInContext(fs.readFileSync(f,'utf8')+';this.CS=CS;this.csH=csH;this.gsH=typeof gsH!=="undefined"?gsH:null;this.csInit=csInit;this.csGround=csGround;this.CVQ=typeof CVQ!=="undefined"?CVQ:null;this.WGS=typeof WGS!=="undefined"?WGS:null',ctx);return{ctx,calls}}
const o=load(__dirname+'/covestair.js'),n=load(__dirname+'/covestair2.js');
// 1. Cove Stair footprint identical to the old one outside the new apron (x -4..4, z -1.4..1.2 y 0)
let diff=0,tot=0;for(let x=-16;x<=5;x+=.1)for(let z=-1.5;z<=22;z+=.1){const a=o.ctx.csH(x,z),b=n.ctx.csH(x,z);tot++;if(a!==b&&!(x>=-4&&x<=4&&z<1.2&&b===0))diff++}
ck('cove stair walk surface unchanged (outside the new apron)',diff===0,diff+' of '+tot+' cells differ');
// 2. no step rises more than 0.31 along a straight walk of each flight
function maxRise(f,pts){let m=0,prev=null;for(const [x,z] of pts){const h=f(x,z);if(h===null)continue;if(prev!==null)m=Math.max(m,Math.abs(h-prev));prev=h}return m}
const walk=(x0,z0,x1,z1,k=400)=>Array.from({length:k+1},(_,i)=>[x0+(x1-x0)*i/k,z0+(z1-z0)*i/k]);
ck('cove stair rise per .05 m of walking <= one step',maxRise(n.ctx.csH,[...walk(0,.5,-1.8,2.4),...walk(-1.8,2.4,-11.6,2.4,1500),...walk(-12.6,6.1,-2.6,6.1,1500),...walk(-.9,8.6,-.9,17.6,1500)])<=.32);
// 3. Watergate stair: court to jetty connected, rise per step .305, 36 steps, ends at y -11
const g=n.ctx.gsH,G=n.ctx.WGS;
ck('watergate court at y 0',g(74,1)===0);
const wp=walk(80.01,3.2,110,3.2,2000);ck('watergate rises <= .32 per 1.5 cm',maxRise(g,wp)<=.32,maxRise(g,wp).toFixed(3));
ck('watergate lands at y -11 and reaches the jetty',Math.abs(g(109,3.5)+11)<1e-6&&Math.abs(g(109.5,12)+11)<1e-6);
ck('watergate has no gap court->flight->landing along its centre line',walk(68,3.2,112,3.2,4000).every(([x,z])=>g(x,z)!==null));
// 4. other threads' keep-outs: hoist x 7..14 and pier z>=22.4, tidewrack plots stay clear of the new apron/stairs
let clash=0;for(let x=5;x<=15;x+=.25)for(let z=-1.5;z<=22;z+=.25)if(n.ctx.csH(x,z)!==null)clash++;ck('cove stair stays west of x 5 (hoist and Tidewrack are east)',clash===0,clash+' cells');
// 5. builds, and stays inside the pool budget
n.ctx.csInit();ck('csInit draws boxes',n.calls.n>600&&n.calls.n<3000,n.calls.n+' boxes');
let bad=0;for(const p of n.calls.pos)if(!p.every(Number.isFinite))bad++;ck('every box has finite numbers',bad===0);
// 5b. the Quay trestle stays inside the old pad and pier footprint (x -7.3..7.3, z 11.8..34.2) and its top is y -11.04
const Q=n.ctx.CVQ.pad;ck('quay trestle built',Q&&Q.length>150,Q&&Q.length+' boxes');
ck('quay trestle inside the old footprint',Q.every(p=>p[0]>-7.4&&p[0]<7.4&&p[2]>11.7&&p[2]<34.3));
ck('quay deck top at y -11.04',Q.some(p=>Math.abs(p[1]+.09+11.04)<.01&&p[3]===14));
// 6. nothing built over the hoist foot landing or catwalk (x 7..14)
const hoist=n.calls.pos.filter(p=>p[0]>6.5&&p[0]<14.5&&p[2]>4&&p[2]<14.5).length;ck('no pieces in the dock-lift area (x 6.5..14.5, z 4..14.5)',hoist===0,hoist+' pieces');
console.log(fail?'FAILED '+fail:'all passed');process.exit(fail?1:0)
