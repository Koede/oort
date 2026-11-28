// node modules/citymood.test.js
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const fs=require('fs');const src=fs.readFileSync(__dirname+'/citymood.js','utf8');
ok(!/Math\.random/.test(src),'no Math.random');
ok(!/[—–]/.test(src),'no dashes in module text');
ok(!/(day|dawns|OORT\.clock\.day)\s*(===|==)\s*\d/.test(src),'no day-number triggers');
const M=require('./citymood.js');
const calm={foodDays:14,payroll:20,chest:800,built10:true,festivalOpen:false,deathsRecent:0,raidOn:false,omen:'none',stalls:2};

// 1. targets: calm town is hopeful, not strained
const t0=M.targets(calm);
ok(t0.strain===0&&t0.grief===0,'a calm town has no strain or grief');
ok(t0.hope>0.6,'a built calm town is hopeful ('+t0.hope.toFixed(2)+')');

// 2. famine and a raid raise strain
ok(M.targets(Object.assign({},calm,{foodDays:1})).strain>0.7,'two days of food left: strain above 0.7');
ok(M.targets(Object.assign({},calm,{raidOn:true})).strain>=0.75,'a raid under way: strain at least 0.75');
ok(M.targets(Object.assign({},calm,{chest:10})).strain>0.5,'an empty chest: strain above 0.5');

// 3. deaths raise grief, capped at 1
ok(M.targets(Object.assign({},calm,{deathsRecent:2})).grief>0.6,'two recent deaths: grief above 0.6');
ok(M.targets(Object.assign({},calm,{deathsRecent:99})).grief===1,'grief caps at 1');

// 4. festivals raise feast
ok(M.targets(Object.assign({},calm,{festivalOpen:true})).feast>=0.9,'an open festival: feast at least 0.9');

// 5. NaN and missing inputs stay finite
const bad=M.targets({foodDays:NaN,payroll:'x',chest:undefined,deathsRecent:Infinity});
ok(Object.values(bad).every(Number.isFinite),'missing or NaN inputs give finite targets');
ok(Object.values(M.targets(undefined)).every(Number.isFinite),'no snapshot at all gives finite targets');

// 6. cue priority
ok(M.cueOf({grief:.9,strain:.9,feast:.9,hope:.9})==='grief','grief outranks strain, feast and hearth');
ok(M.cueOf({grief:0,strain:.9,feast:.9,hope:.9})==='strain','strain outranks feast');
ok(M.cueOf({grief:0,strain:0,feast:.6,hope:.9})==='feast','feast outranks hearth');
ok(M.cueOf({grief:0,strain:0,feast:0,hope:.7})==='hearth','hearth when hopeful');
ok(M.cueOf({grief:0,strain:0,feast:0,hope:.5})==='steady','steady otherwise');

// 7. smoothing: one second of a raid moves strain a little, not all the way
M.reset();M.ENV.snap=()=>Object.assign({},calm,{raidOn:true});
M.update(1);
ok(M.S.v.strain>0&&M.S.v.strain<0.1,'one second in a raid moves strain only a little ('+M.S.v.strain.toFixed(3)+')');
for(let i=0;i<400;i++)M.update(0.5);
ok(M.S.v.strain>0.7,'after many seconds of raid, strain has arrived ('+M.S.v.strain.toFixed(2)+')');

// 8. cue holds for six seconds before it switches
M.reset();M.ENV.snap=()=>calm;for(let i=0;i<60;i++)M.update(0.5);
const before=M.S.cue;M.ENV.snap=()=>Object.assign({},calm,{deathsRecent:3,foodDays:0,raidOn:true});
M.update(1);ok(M.S.cue===before,'a new cue does not switch on the first second');
for(let i=0;i<40;i++)M.update(0.5);
ok(M.S.cue!==before,'the cue switches once the change has held (now '+M.S.cue+')');

// 9. hints stay in range and tonal follows grief
M.reset();M.ENV.snap=()=>Object.assign({},calm,{deathsRecent:3});for(let i=0;i<200;i++)M.update(0.5);
const h=M.hints();
ok(h.music.tonal==='minor','grief makes the music minor');
ok(h.ambience.bells==='muffled','grief muffles the dusk bell');
ok([h.ambience.crowd,h.ambience.birds,h.ambience.wind,h.music.grief].every(x=>x>=0&&x<=1),'ambience and music hints stay in 0..1');

// 10. determinism: same snapshots give the same values
const run=()=>{M.reset();M.ENV.snap=()=>Object.assign({},calm,{foodDays:2});for(let i=0;i<50;i++)M.update(0.7);return JSON.stringify(M.S.v)};
ok(run()===run(),'same inputs give the same mood');

// 11. the published value carries what audio needs
const pub=M.publish();
ok(pub.cue&&pub.v&&pub.music&&pub.ambience,'publish carries cue, v, music and ambience');

console.log(fails?fails+' FAILED':'all citymood checks pass');
process.exitCode=fails?1:0;
