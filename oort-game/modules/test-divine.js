// node modules/test-divine.js : headless checks for divine.js (Design 13 tests 1-7, 8, 10 and calibration)
const D=require('./divine.js');let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const DAYS=20000;
// 1 determinism
function run(){D.reset();const out=[];for(let d=1;d<=60;d++){D.dawn(d);out.push(D.caveSt(0).id+D.caveSt(1).id)}return out.join()}
ok(run()===run(),'1 same seed, same omens across runs');
// 2 never twice in a row, 3 Torrent agrees with the flood coin, 5 Vivid forecast equals next real step
D.reset();let rep=0,tr=0,bad=0,fc=0,fcBad=0,prev=['',''];const nDiff={},nAll={};
for(let d=1;d<=DAYS;d++){D.dawn(d);for(let ci=0;ci<2;ci++){const c=D.caveSt(ci);if(c.id===prev[ci])rep++;prev[ci]=c.id;
  if(c.step===3){tr++;if(!D.agrees(D.omenById(c.id),c.flood))bad++}
  const f=D.forecastOf(ci);fc++;const t=D.dayOf(ci,d+1,c.id);if(f.step!==t.step||(f.flood||null)!==(t.step===3?t.flood:null))fcBad++;
  const n=[...c.pat].filter(x=>x==='N').length,k=c.step+':'+n;nAll[k]=(nAll[k]||0)+1;if(c.next!==c.step)nDiff[k]=(nDiff[k]||0)+1}}
ok(rep===0,`2 no omen repeats back to back in a cave over ${DAYS} days (${rep})`);
ok(tr>200&&bad===0,`3 Torrent omens agree with the flood coin (${tr} torrent days, ${bad} bad)`);
ok(fcBad===0,`5 forecast equals the next day's real step (${fc} checked, ${fcBad} off)`);
console.log('calibration: P(tomorrow differs | N noticed), measured on the game river');
for(const s of [0,1,2,3]){let row=[];for(let n=0;n<=4;n++){const k=s+':'+n;row.push(nAll[k]?Math.round(100*(nDiff[k]||0)/nAll[k])+'%':'-')}console.log(' ',D.STEPS[s].padEnd(8),row.join('  '))}
// 6 tome hints
let seedr=12345;const rnd=()=>(seedr=(seedr*1664525+1013904223)>>>0)/4294967296;let hit=0,far=0,N=100000;for(let i=0;i<N;i++){const t=(rnd()*4)|0,g=D.tomeHint(t,.7,rnd);if(g===t)hit++;if(Math.abs(g-t)>1||g<0||g>3)far++}
ok(Math.abs(hit/N-.7)<.01&&far===0,`6 tome hint exact ${(hit/N*100).toFixed(1)}% and always within one step`);
// 7 variance mean-neutral per step
for(const s of [0,1,2]){let sh=0,sb=0;for(const o of D.OM.slice(s*16,s*16+16)){sh+=Math.max(-5,Math.min(5,o[5]-D.MEAN.h[s]));sb+=Math.max(-5,Math.min(5,o[7]-D.MEAN.b[s]))}ok(Math.abs(sh/16)<1.2&&Math.abs(sb/16)<1.2,`7 variance near zero for ${D.STEPS[s]} (h ${(sh/16).toFixed(2)}, b ${(sb/16).toFixed(2)})`)}
// long-run town mean of the modifiers over the real river
D.reset();let mh=0,mb=0;for(let d=1;d<=DAYS;d++){D.dawn(d);const m=D.mods(0);mh+=m.h;mb+=m.b}ok(Math.abs(mh/DAYS)<.01&&Math.abs(mb/DAYS)<.01,`7b long-run mean variance ${(mh/DAYS*100).toFixed(2)} / ${(mb/DAYS*100).toFixed(2)} points`);
// reading, clarity, card, telling, fee, daily cap
D.reset();let paid=0,sunk=0;D.ENV.pay=n=>paid+=n;D.ENV.sink=n=>sunk+=n;D.dawn(10);
let r=D.newReading(0);ok(D.cardOf(0,r).clarity==='faint'&&!D.cardOf(0,r).gloss,'faint card has no gloss');
D.notice(r,'L');D.notice(r,'S');ok(D.cardOf(0,r).gloss&&!D.cardOf(0,r).forecast,'two pips give Clear and a gloss');
D.notice(r,'So');D.notice(r,'Li');D.finish(r);const cd=D.cardOf(0,r);ok(cd.clarity==='vivid'&&cd.forecast&&/Tomorrow:/.test(cd.forecast.line),'four pips give Vivid with a Forecast line: '+cd.forecast.line);ok(sunk===1,'offering costs 1 dr');
ok(!D.canTell('rulers',D.newReading(0),10).ok,'cannot tell from an unfinished reading');
let t=D.tell('rulers',r,10);ok(t.ok&&t.fee===25&&paid===25,'Court tell pays 25 dr');ok(!D.tell('workers',r,10).ok,'only one telling a day');
D.dawn(11);r=D.newReading(0);for(const s of D.SIGS)D.notice(r,s);D.finish(r);ok(D.tell('rulers',r,11).ok&&paid===50,'Court pays again next day');
let r2=D.newReading(1);for(const s of D.SIGS)D.notice(r2,s);D.finish(r2);ok(!D.tell('rulers',r2,11).ok,'Court pays once a day (cap)');
// workers told: exposed work gets x0.875 on the next dawn; scholars give a free pip
D.reset();D.dawn(1);let day=1,found=null;for(let d=2;d<400&&!found;d++){D.dawn(d);if(D.caveSt(0).next===3){found=d}}
ok(!!found,'a Torrent comes within 400 days');D.reset();for(let d=1;d<=found;d++)D.dawn(d);r=D.newReading(0);for(const s of D.SIGS)D.notice(r,s);D.finish(r);ok(D.tell('workers',r,found).ok,'tell workers the day before the Torrent');D.dawn(found+1);
ok(D.caveSt(0).step===3&&D.workMul()===.875&&!D.scaffoldAccident(),'told Torrent: workers x0.875, no scaffold accident');
D.reset();let f1=0;for(let d=1;d<400&&!f1;d++){D.dawn(d);if(D.caveSt(0).step===3)f1=d}ok(f1&&D.workMul()===1&&!D.scaffoldAccident(),'first untold Torrent is forgiven (mercy)');found=f1-1;
let g=null;for(let d=f1+1;d<f1+2000&&!g;d++){D.dawn(d);if(D.caveSt(0).step===3)g=d}ok(g&&D.workMul()===.75&&D.scaffoldAccident(),'a later untold Torrent costs x0.75 and risks an accident');
// 10 warden warning the dusk before every Torrent
D.reset();let miss=0,T=0;for(let d=1;d<3000;d++){D.dawn(d);const w=D.dusk(d);if(D.caveSt(0).next===3){if(!w)miss++}if(D.caveSt(0).step===3){T++}}ok(miss===0&&T>20,`10 dusk warning before every Torrent (${T} Torrents, ${miss} missed)`);
// save and load round trip
D.reset();for(let d=1;d<30;d++)D.dawn(d);r=D.newReading(0);for(const s of D.SIGS)D.notice(r,s);D.finish(r);const sv=JSON.stringify(D.save());D.reset();D.load(JSON.parse(sv));ok(JSON.stringify(D.save())===sv,'save and load round trip');
// pattern table sanity
ok(D.OM.length===64&&D.OM.every((o,i)=>o[0].slice(3,5)===['ST','SD','SW','TR'][i>>4]&&o[1]===D.PAT[i%16]),'64 omens in step and pattern order');
console.log(fails?`\n${fails} FAILED`:'\nall passed');process.exit(fails?1:0);
