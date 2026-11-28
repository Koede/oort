const O=require('./opening.js'),DATA=require('../dlg/opening.json'),dj=require('../dialogue.json');
const SV=dj.selvari;let n=0;const ok=(c,m)=>{if(!c){console.log('FAIL',m);process.exit(1)}n++};
const o=O.create(DATA,SV,{});const W={px:0,pz:0,sx:3,sz:0,moveDelta:0};
const run=(s,f)=>{let a=[];for(let t=0;t<s;t+=.5){a=a.concat(o.tick(.5,Object.assign(W,f&&f(t))));}return a};
let a=run(5);ok(a.some(x=>x.k==='hint'&&x.id==='H-MOVE'),'move hint after idle');ok(!a.some(x=>x.k==='say'),'Selvari silent before move');
a=run(1,()=>({moveDelta:3}));ok(a.some(x=>x.key==='OPEN-S1-01'),'S1-01 after move');
W.moveDelta=0;a=run(150);ok(a.some(x=>x.key==='OPEN-S3-04'),'intro plays slowly');ok(a.some(x=>x.k==='box'&&x.id==='open'),'choice box opens');
a=a.concat(run(45));ok(a.some(x=>x.key==='CHOICE-TIMEOUT'),'box timeout resolves');ok(o.S.stage==='walk','walks on after timeout');
ok(a.some(x=>x.k==='walk'&&x.key==='gate'),'first stop is gate');
let stops=0;for(let i=0;i<8;i++){W.atStop=true;a=run(8);W.atStop=false;a=a.concat(run(60));stops++;}
ok(o.S.stop>=7||o.S.tour==='done','tour reaches the end');
ok(o.S.quests.bread==='offered','bread offered at bakery');
let seen=JSON.stringify(a);ok(!/day\s*\d/i.test(JSON.stringify(DATA)),'no day-number triggers');
o.accept('bread');o.on('questStep',{id:'bread',last:1});a=o.tick(.1,W);ok(a.some(x=>x.k==='coin'&&x.drips===15),'bread pays 15 drips');
console.log(n,'checks pass');
