const T=require('./tall.js');let f=0,n=0;const ok=(c,m)=>{n++;if(!c){f++;console.log('FAIL',m)}};
const L={x:10,z:-20,rot:.4,kind:'hall',done:true,ex:1,bseed:5,wt:.4+3.5*2,storeys:2,shape:[0,3.95,3.95],tallSeen:0};
ok(T.storeysOf(L)===2,'storeys');ok(T.storeysOf({wt:.4+3.5})===1,'wt fallback');
const a1=T.ambition(L,7),a2=T.ambition(L,7);ok(a1===a2&&a1>=2&&a1<=5,'ambition seeded');
let hist={2:0,3:0,4:0,5:0};for(let i=0;i<2000;i++)hist[T.ambition({x:i*3.1,z:i*1.7},99)]++;ok(hist[2]>700&&hist[5]>30&&hist[5]<400,'ambition spread '+JSON.stringify(hist));
const ctx={pop:40,T:10,seed:7,near:()=>[{storeys:3},{storeys:3}],backRise:()=>0};
let L2=Object.assign({},L,{x:900,z:900});let want=0;for(let i=0;i<50&&!want;i++){L2.x=i*17;want=T.desire(L2,ctx)}ok(want===3,'some house wants floor 3: '+want);
ok(T.desire(L,Object.assign({},ctx,{pop:10}))===0,'pop gate');
ok(T.desire(L,Object.assign({},ctx,{T:1}))===0,'stand days gate');
ok(T.desire(Object.assign({},L,{tallUp:true}),ctx)===0,'growing');ok(T.desire(Object.assign({},L,{door:{}}),ctx)===0,'business door');
ok(T.desire(Object.assign({},L,{kind:'tower'}),ctx)===0,'tower');ok(T.desire(Object.assign({},L,{storeys:5}),ctx)===0,'max');
ok(T.desire(Object.assign({},L,{tallWait:99}),ctx)===0,'cooldown');
ok(!T.supported(L,3,{near:()=>[],backRise:()=>0}),'no support');ok(T.supported(L,3,{near:()=>[{storeys:2}]}),'one neighbour');
ok(!T.supported(L,4,{near:()=>[{storeys:3}]}),'two neighbours for 4');ok(T.supported(L,4,{backRise:()=>4}),'cliff back');ok(T.supported(L,2,{}),'2 always');
ok(T.popNeed===undefined&&T.CFG.popNeed[5]===90,'cfg');ok(T.cost(3)===180,'cost');
// partition
const A=(ph,y,x)=>({ph,y:L.y!=null?y:y,x:x||0});L.y=100;
const ps=[{ph:0,y:100.2},{ph:1,sc:1,y:101},{ph:2,y:100.6},{ph:2,y:107.2},{ph:3,y:100+.4+3.5*2-.07},{ph:4,y:108},{ph:5,y:101.6},{ph:5,y:100+.4+3.5+1.7},{ph:5,y:100+.4+3.5*2+1.7},{ph:6,strike:1,y:100},{ph:2,y:108,hid:1}];
const pr=T.partition(ps,L,2);ok(pr.old.length===6,'old count '+pr.old.length);ok(pr.ps.length===ps.length,'no loss');ok(pr.ps.slice(0,6).every(p=>p.tallOld),'old first');
// jetty
const jp=T.jettyPieces(L,3,1);ok(jp.length>30&&jp.every(p=>p.ph===5&&!p.g),'jetty pieces '+jp.length);ok(T.jettyPieces(L,1,1).length===0,'no jetty single floor');
const jp2=T.jettyPieces(L,3,1);const old2=jp2.filter(p=>T.isOld(p,L,2));ok(old2.length>0&&old2.length<jp2.length,'jetty old/new split '+old2.length+'/'+jp2.length);
ok(jp.every(p=>Math.abs(p.y-100-(.4+3.5-.18))<.01||Math.abs(p.y-100-(.4+3.5-.4))<.01||Math.abs(p.y-100-(.4+7-.18))<.01||Math.abs(p.y-100-(.4+7-.4))<.01),'jetty at storey lines');
console.log(n-f+'/'+n+' passed');process.exit(f?1:0)
