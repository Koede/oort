// Save round-trip (issue #60): every save section must come back unchanged after write, resume and reload.
//   node roundtrip.js      prints a table (section, round-trips yes/no, first differing key) and writes results/roundtrip-<date>.json
// Method, same write/resume path as check.js: play 10 game days, snapshot (A), OORT.save.write('import', A), resumeNext('import'),
// reload, pause the clock, snapshot again (B), compare section by section. The clock is paused so the sim does not move
// between the two snapshots. Nothing in the game is changed; a failing section is reported, not fixed.
// Env: OORT_HTML, THREE (as lib.js), RT_DAYS [10] game days played before the snapshot.
const fs=require('fs'),path=require('path');const {boot,begin,save,HTML}=require('./lib');
const DAYS=+(process.env.RT_DAYS||10);
const IGN=/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/;

// first place where two JSON-like values differ, as a dotted path with both values
function firstDiff(a,b,p){
  if(a===b||(typeof a==='number'&&typeof b==='number'&&Number.isNaN(a)&&Number.isNaN(b)))return null;
  const show=v=>{const s=JSON.stringify(v);return s===undefined?'undefined':s.length>60?s.slice(0,60)+'...':s};
  if(a===null||b===null||typeof a!=='object'||typeof b!=='object'){
    if(typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<1e-9)return null;
    return {key:p||'(value)',was:show(a),now:show(b)}}
  if(Array.isArray(a)!==Array.isArray(b))return {key:p||'(value)',was:show(a),now:show(b)};
  const ks=new Set([...Object.keys(a),...Object.keys(b)]);
  for(const k of ks){const r=firstDiff(a[k],b[k],p?p+'.'+k:k);if(r)return r}
  return null;
}

(async()=>{
  const {b,p,errs}=await boot();
  let bad=[];
  try{
    await begin(p,1500);
    const played=await p.evaluate(days=>{const d0=OORT.clock.day;let n=0;while(OORT.clock.day<d0+days&&n<400000){__oort.sim(.12);n++}return{d0,day:OORT.clock.day,steps:n}},DAYS);
    // A is the snapshot that is written, taken with the clock paused so the frame loop cannot move it
    const A=await p.evaluate(async()=>{OORT.clock.paused=true;const e=OORT.save.snapshot();await OORT.save.write('import',e);OORT.save.resumeNext('import');return{day:e.day,sections:e.sections}});
    await p.reload();await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});
    await p.evaluate(()=>{OORT.clock.paused=true});            // the sim must not move between the two snapshots
    await begin(p,1000);
    await p.evaluate(()=>{OORT.clock.paused=true});
    const B=await p.evaluate(()=>{const e=OORT.save.snapshot();return{day:e.day,sections:e.sections}});
    const names=Object.keys(A.sections);const rows=[];
    for(const k of names){
      if(!(k in B.sections)){rows.push({section:k,ok:false,key:'(section missing after resume)',was:'',now:''});continue}
      const d=firstDiff(JSON.parse(JSON.stringify(A.sections[k]===undefined?null:A.sections[k])),JSON.parse(JSON.stringify(B.sections[k]===undefined?null:B.sections[k])),'');
      rows.push(d?{section:k,ok:false,key:d.key,was:d.was,now:d.now}:{section:k,ok:true,key:'',was:'',now:''});
    }
    const failN=rows.filter(r=>!r.ok).length;
    console.log(`played ${played.steps} sim steps, day ${played.d0} to ${played.day}; ${names.length} sections; resume ${B.day===A.day?'same day':'DAY CHANGED '+A.day+' to '+B.day}`);
    console.log('\nsection'.padEnd(22)+'round-trips  first differing key (was -> now)');
    for(const r of rows)console.log(r.section.padEnd(22)+(r.ok?'yes':'NO ').padEnd(13)+(r.ok?'':r.key+': '+r.was+' -> '+r.now));
    const ign=errs.filter(e=>!IGN.test(e));
    console.log(`\n${names.length-failN} of ${names.length} sections round-trip; ${failN} do not; page errors ${ign.length}${ign.length?': '+ign.slice(0,3).join(' | '):''}`);
    const date=new Date().toISOString().slice(0,10);const dir=path.join(__dirname,'results');fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,'roundtrip-'+date+'.json'),JSON.stringify({date,html:HTML,days:DAYS,sections:rows,pageErrors:ign.slice(0,10)},null,1));
    bad=rows.filter(r=>!r.ok).map(r=>r.section);
  }finally{await b.close()}
  process.exit(bad.length?1:0);
})().catch(e=>{console.error('roundtrip failed to run:',e&&e.stack||e);process.exit(2)});
