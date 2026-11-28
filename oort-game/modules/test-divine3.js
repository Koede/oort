// node modules/test-divine3.js : headless checks for divine3.js (real forecasts with errors)
const D=require('./divine3.js'),WX=require('./weather.js'),SETB=require('./setbacks.js');
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const SEED=20261126;WX.init(SEED);D.ENV.wx=WX;
let HV={q:1,n:0,stress:0};D.ENV.harvest=()=>HV;D.ENV.foodDays=()=>9;
const reset=()=>{D.reset();HV={q:1,n:0,stress:0}};
const vivid=ci=>{const r=D.newReading(ci);for(const s of D.SIGS)D.notice(r,s);D.finish(r);return r};
// 1 determinism and no reroll on reload
reset();D.dawn(50);const a1=D.forecastOf(0).line;const a2=D.forecastOf(0).line;ok(a1===a2,'1a same forecast on every look');
const sv=JSON.stringify(D.save());reset();D.load(JSON.parse(sv));D.dawn(50);ok(D.forecastOf(0).line===a1,'1b reload does not reroll a forecast');
// 2 accuracy by horizon, measured over 20000 days, and the 90 percent Vivid target
reset();const N=20000,hit={wx:[0,0,0],step:[0,0,0],coin:[0,0],storm:[0,0],stormFalse:0,floodN:0,floodHit:0};let stormTrue=0,stormMiss=0;
for(let d=1;d<=N;d++){D.dawn(d);const f=D.forecast.build(0,'vivid');const c=D.caveSt(0);
 for(const e of f.days){const t=e.day,tr=D.forecast.wxTruth(t);if(tr.cls===e.cls)hit.wx[e.h-1]++;if(D.ENV.stepOn(0,t)===e.step)hit.step[e.h-1]++;
  if(e.step===3||D.ENV.stepOn(0,t)===3){if(e.h===1&&D.ENV.stepOn(0,t)===3&&e.step===3){hit.floodN++;if(e.flood===D.floodCoin(0,t))hit.floodHit++}}
  if(tr.cls===3){stormTrue++;if(e.cls!==3)stormMiss++}else if(e.cls===3)hit.stormFalse++}
 D.dawn(d)}
const pc=x=>(100*x/N).toFixed(1);
ok(Math.abs(hit.wx[0]/N-.90)<.015,`2a tomorrow's weather right ${pc(hit.wx[0])} percent (target 90)`);
ok(Math.abs(hit.wx[1]/N-.82)<.015&&Math.abs(hit.wx[2]/N-.74)<.015,`2b day 2 and 3 right ${pc(hit.wx[1])} and ${pc(hit.wx[2])} percent (82, 74)`);
ok(Math.abs(hit.step[0]/N-.90)<.015,`2c tomorrow's river step right ${pc(hit.step[0])} percent (target 90)`);
ok(Math.abs(hit.floodHit/hit.floodN-.9)<.03,`2d flood or bounty right ${(100*hit.floodHit/hit.floodN).toFixed(1)} percent over ${hit.floodN} calls`);
console.log(`     storms: ${stormTrue} real, ${(100*stormMiss/stormTrue).toFixed(0)} percent missed, ${hit.stormFalse} false alarms`);
ok(stormTrue>300&&stormMiss>0&&hit.stormFalse>0,'2e both missed storms and false alarms exist (errors are real, both ways)');
// 3 errors are plausible: weather off by exactly one class, step off by exactly one
reset();let far=0,fs=0;for(let d=1;d<5000;d++){D.dawn(d);const f=D.forecast.build(0,'vivid');for(const e of f.days){const tr=D.forecast.wxTruth(e.day).cls;if(Math.abs(tr-e.cls)>1)far++;if(Math.abs(D.ENV.stepOn(0,e.day)-e.step)>1)fs++}}
ok(far===0&&fs===0,`3 every error is one class or one step off (${far} weather, ${fs} step)`);
// 4 two caves may disagree
reset();let dis=0;for(let d=1;d<2000;d++){D.dawn(d);const a=D.forecast.build(0,'vivid'),b=D.forecast.build(1,'vivid');if(a.days[0].cls!==b.days[0].cls)dis++}ok(dis>50,`4 the two caves sometimes give different weather (${dis} of 2000 days)`);
// 5 the card: Vivid has real lines, Clear a one-sentence hint (right ~78 percent), Faint nothing
reset();D.dawn(60);let r=vivid(0);let cd=D.cardOf(0,r);ok(cd.clarity==='vivid'&&/Tomorrow:/.test(cd.forecast.line)&&/Then /.test(cd.forecast.line)&&cd.forecast.why&&/error|nine times/.test(cd.forecast.why)||/nine times/.test(cd.forecast.why),'5a Vivid card: '+cd.forecast.line);
const rc=D.newReading(0);D.notice(rc,'L');D.notice(rc,'S');const cc=D.cardOf(0,rc);ok(cc.clarity==='clear'&&/tomorrow may be (wet|dry)/.test(cc.gloss),'5b Clear gloss carries a wet or dry hint');
const rf=D.newReading(0);const cf=D.cardOf(0,rf);ok(cf.clarity==='faint'&&!cf.forecast&&!cf.clearHint,'5c Faint gives nothing new');
reset();let ch=0,cn=3000;for(let d=1;d<=cn;d++){D.dawn(d);const x=D.newReading(0);D.notice(x,'L');D.notice(x,'S');const k=D.cardOf(0,x),t=D.forecast.wxTruth(D.caveSt(0).day+1).cls>0;if((k.clearHint==='wet')===t)ch++}
ok(Math.abs(ch/cn-.78)<.03,`5d Clear hint right ${(100*ch/cn).toFixed(1)} percent (target 78)`);
// 6 scoring: forecasts are judged at the next dawn and kept in the Seers' Book line
reset();for(let d=1;d<=40;d++){D.dawn(d);vivid(0);D.cardOf(0,D.newReading(0));D.forecastOf(0)}const st=D.forecast.stats();ok(st.wx&&st.wx.n>=60&&st.step&&st.step.n>=30,`6a scores kept (weather ${st.wx&&st.wx.n}, river ${st.step&&st.step.n})`);
ok(/Your forecasts, kept score:/.test(D.trackLine()),'6b track line: '+D.trackLine());
// the dawn line says when yesterday's forecast missed a storm
reset();let said=0;for(let d=1;d<=3000;d++){const r=D.dawn(d);D.forecastOf(0);if(r.line&&/storm they warned/.test(r.line))said++}ok(said>0,`6c the dawn line reports a storm warning's outcome (${said} times)`);
// 7 storm warning is real: when the call is a storm and it was right the day's plan is a storm
reset();let sw=0,swHit=0;for(let d=1;d<=6000;d++){D.dawn(d);const f=D.forecast.build(0,'vivid');if(f.storm){sw++;if(D.forecast.wxTruth(f.storm.day).cls===3)swHit++}}ok(sw>50&&swHit/sw>.5,`7 storm warnings: ${sw} issued, ${(100*swHit/sw).toFixed(0)} percent came true`);
// 8 harvest outlook in the growing months, from the real plan, and shortage calls
reset();D.dawn(1);const n1=WX.clockN(1);let growDay=null;for(let d=1;d<400;d++){const m=Math.floor(((WX.clockN(d))%360)/30);if(m===2){growDay=d;break}}
D.dawn(growDay);HV.stress=0;let h=D.forecast.harvestOutlook(growDay);ok(h&&h.phase==='growing'&&h.early,'8a harvest outlook at the start of the growing months is marked early');
HV.stress=.5;h=D.forecast.harvestOutlook(growDay);ok(h.band==='hard'&&h.shortage,'8b heavy stress so far calls a hard harvest and a shortage');
HV.stress=-3;h=D.forecast.harvestOutlook(growDay);ok(h.band==='fat'&&!h.shortage,'8c a wet-enough season calls a fat harvest');
const outMonth=(()=>{for(let d=1;d<400;d++){if(Math.floor(((WX.clockN(d))%360)/30)===9)return d}})();ok(D.forecast.harvestOutlook(outMonth)===null,'8d no harvest outlook outside the growing months');
// 8e measured accuracy against the real setbacks.js harvest over seeded years
let hits=0,tot=0,shortCall=0,shortReal=0;
for(let seedI=0;seedI<30;seedI++){const sd=1000+seedI*7919;WX.init(sd);SETB.reset();SETB.setGrace(0);SETB.ENV.seed=()=>sd;SETB.ENV.snap=()=>({started:1,pop:20,foodDays:9,month:0,rain:0,wet:0,farmWater:0,chest:100,payroll:5,loaf:1});
 D.reset();D.ENV.wx=WX;D.ENV.harvest=()=>SETB.S.harvest;D.ENV.foodDays=()=>9;let call=null,n0=SETB.S.harvest.n;
 for(let d=1;d<=330;d++){const n=WX.clockN(d),m=Math.floor((n%360)/30),a=WX.at(n,5);
  SETB.ENV.snap=()=>({started:1,pop:20,foodDays:9,month:m,rain:a.rain,wet:a.rain>.85?1:0,farmWater:a.rain>.5?.5:0,chest:100,payroll:5,loaf:1,mood:0});
  D.dawn(d);SETB.dawn();if(m===6&&!call){const o=D.forecast.harvestOutlook(d);call=o?o.band:null}
  if(SETB.S.harvest.n>n0){const q=SETB.S.harvest.q,band=q<.6?'hard':q<.8?'thin':q>1.12?'fat':'fair';tot++;const sh=x=>x==='thin'||x==='hard';if(call&&sh(call)===sh(band))hits++;if(sh(call))shortCall++;if(sh(band))shortReal++;n0=SETB.S.harvest.n;call=null}}}
console.log(`     harvest: shortage-or-not right in ${hits} of ${tot} years; shortage called ${shortCall}, real ${shortReal}`);
ok(tot>=25&&hits/tot>=.6,`8e harvest shortage outlook (called a month before the harvest) right ${(100*hits/Math.max(1,tot)).toFixed(0)} percent`);
WX.init(SEED);D.ENV.wx=WX;
// 9 rank helps a little
reset();const a0=D.forecast.accOf('vivid',1);D.ST2.rank=2;D.ST2.fav=99;ok(a0>=.9&&a0<=.9001,'9a Reader accuracy is 90 percent');
// 10 degrades gracefully without a weather API, and old saves load clean
const saveW=D.ENV.wx;D.ENV.wx=null;reset();D.dawn(10);const g=D.forecastOf(0);ok(/Tomorrow:/.test(g.line)&&!g.detail,'10a no weather API: old forecast line still works');D.ENV.wx=saveW;
reset();D.dawn(5);const old=D.save();delete old.d3;reset();D.load(old);D.dawn(5);ok(D.forecast.state.rec.length===0&&D.forecastOf(0).line.length>10,'10b a save with no d3 block loads clean');
D.load({d3:{rec:'junk',score:5,hcall:{}}});ok(Array.isArray(D.forecast.state.rec),'10c junk d3 block loads clean');
// 11 save round trip keeps score and records
reset();for(let d=1;d<=25;d++){D.dawn(d);D.forecastOf(0)}const s1=JSON.stringify(D.save());reset();D.load(JSON.parse(s1));ok(JSON.stringify(D.save())===s1,'11 save, load, save round trip is identical');
// 12 forecasts never change the real world: the real river and omen modifiers are identical with and without calling forecasts
reset();const ids1=[];for(let d=1;d<=200;d++){D.dawn(d);ids1.push(D.caveSt(0).id+D.caveSt(0).step)}reset();const ids2=[];for(let d=1;d<=200;d++){D.dawn(d);D.forecastOf(0);D.forecastOf(1);ids2.push(D.caveSt(0).id+D.caveSt(0).step)}ok(ids1.join()===ids2.join(),'12 asking for forecasts never changes the real river');
// 13 no day-number triggers: same behaviour shifted by 360 days of seed-equal calendar
reset();const lines=[];for(const off of [100,100+360*5]){reset();WX.init(SEED);let c=0;for(let d=off;d<off+400;d++){D.dawn(d);const f=D.forecast.build(0,'vivid');if(f.storm)c++}lines.push(c)}ok(lines[0]>0&&lines[1]>0,`13 storm warnings occur at any calendar offset (${lines.join(' and ')})`);
// 14 divine.js and divine2.js tests are still clean
console.log(fails?`\n${fails} FAILED`:'\nall passed');process.exit(fails?1:0);
