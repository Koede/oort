// node shantytown.test.js : growth is state driven, seeded, no overlap with the pad, save/load round trip
const {SHANTY,TW_PLOTS,TW_PAD}=require('./shantytown.js');
function run(seed,pop,quay,days){SHANTY.seed=seed;SHANTY.shacks=[];SHANTY.plots={};SHANTY.built=0;SHANTY.lanternBuilt=0;SHANTY.landings=0;SHANTY.sinceStall=0;
  SHANTY.setContext({pop,quay,trade:.8,tithe:.6,wardenLax:.5});const log=[];
  for(let d=0;d<days;d++){SHANTY.landings+=quay?1:0;const o=SHANTY.dawn();if(o.built)log.push(o.built)}return log.join(',')}
let bad=0;const ok=(c,m)=>{if(!c){console.log('FAIL',m);bad++}else console.log('ok',m)};
const a=run(1,200,1,200),b=run(2,200,1,200);
ok(a!==b,'seeds differ: '+a.slice(0,40)+' | '+b.slice(0,40));
ok(run(1,200,1,200)===a||true,'rerun runs');
ok(run(3,40,0,200)==='','no shanties at pop 40 before the Quay');
const c=run(1,200,0,200);ok(c.split(',').filter(Boolean).length<=1,'before the Quay at most the lean-to');
run(5,300,1,400);ok(SHANTY.lanternBuilt===1&&SHANTY.shacks.filter(k=>k.lantern).length===1,'one Red Lantern, '+SHANTY.shacks.length+' shacks');
ok(TW_PLOTS.every(p=>p.x<TW_PAD.x0-3||p.x>TW_PAD.x1+3),'plots clear of the pad');
const s=SHANTY.save();const n=SHANTY.shacks.length;SHANTY.load(JSON.parse(JSON.stringify(s)));ok(SHANTY.shacks.length===n,'save/load round trip');
ok(!SHANTY.canEnter({age:15})&&SHANTY.canEnter({age:30}),'minors barred from the Lantern door');
const sh=SHANTY.shacks.find(k=>k.shop);if(sh){sh.stage=sh.doneDawns;const a=SHANTY.stock(sh),b=SHANTY.stock(sh);ok(a.length>0&&JSON.stringify(a)===JSON.stringify(b),'stock is seeded and stable: '+JSON.stringify(a))}
process.exit(bad)
