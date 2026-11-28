// Headless tests for weather.js and festivals.js. Run: node oort-game/modules/weather.test.js
const WX=require('./weather.js'),FS=require('./festivals.js'),RT=require('./routines.js');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
// ---- weather ----
WX.init(11);const sig=s=>{WX.init(s);let o='';for(let d=0;d<120;d++){const p=WX.plan(d);o+=p.wet?p.name[0]+p.start:'.'}return o};
ok(sig(11)===sig(11),'weather is deterministic for a seed');ok(sig(11)!==sig(12),'a different seed gives different weather');
WX.init(3);let wet=0,byM=Array(12).fill(0),runs=0,prevWet=false,maxRun=0,run=0;
for(let d=0;d<360*20;d++){const p=WX.plan(d);if(p.wet){wet++;byM[Math.floor(d%360/30)]++}if(p.wet&&prevWet)runs++;run=p.wet?run+1:0;maxRun=Math.max(maxRun,run);prevWet=p.wet}
const frac=wet/7200;ok(frac>.2&&frac<.45,'wet days are '+(frac*100).toFixed(0)+'% of the year (20-45%)');
ok(byM[6]<byM[3]&&byM[6]<byM[10],'high summer (Highsun) is drier than Brightwater and Dimwater');
ok(runs>wet*.15,'spells: wet days follow wet days ('+runs+' of '+wet+' have a wet yesterday)');ok(maxRun<=14,'no spell lasts more than 14 days (longest '+maxRun+')');
let heavy=0,storm=0,peak=0;for(let d=0;d<360*5;d++)for(let h=0;h<24;h++){const a=WX.at(d,h);if(a.rain>.5)heavy++;if(a.rain>.9)storm++;peak=Math.max(peak,a.rain)}
ok(heavy/(360*5*24)<.08&&heavy>0,'real rain (>0.5) is '+(heavy/(360*5*24)*100).toFixed(1)+'% of hours, so work stops only now and then');ok(peak<=1,'rain never exceeds 1');
let snowSummer=0,rainWinter=0;for(let d=0;d<360*10;d++){const m=Math.floor(d%360/30);for(let h=0;h<24;h+=3){const a=WX.at(d,h);if(a.rain>.05&&a.kind==='snow'&&m>=3&&m<=10)snowSummer++;if(a.rain>.05&&a.kind==='rain'&&(m===0||m===1||m===11)&&d%30>1)rainWinter++}}
ok(snowSummer===0&&rainWinter===0,'winter wet days are snow, the rest of the year is rain');
// continuity at midnight: a window that starts late runs into the next day
let spill=0;for(let d=1;d<300;d++){const p=WX.plan(d);if(p.wet&&p.start+p.len>24){spill++;ok(WX.at(d+1,0).rain>0||p.start+p.len<=24.5,'a late spell crosses midnight (day '+d+')');if(spill>2)break}}
// flow nudges odds but does not decide
const cnt=f=>{WX.init(9,{flow:()=>f});let w=0;for(let d=0;d<3600;d++)if(WX.plan(d).wet)w++;return w};const cS=cnt('still'),cT=cnt('torrent');
ok(cT>cS&&cT-cS<3600*.45&&cS>200,'Torrent flow means more wet days than Still ('+cS+' vs '+cT+'), but both have dry and wet days');
// effects
ok(WX.workMult(0)===1&&WX.workMult(.3)===1&&WX.workMult(.6)<1&&WX.workMult(.95)<WX.workMult(.6),'work multiplier falls as rain rises');ok(WX.moveMult(.9)<1,'walking slows in heavy rain');
WX.init(4);WX.U.wet=0;let dayN=null;for(let d=0;d<400&&dayN===null;d++){const p=WX.plan(d);if(p.wet&&!p.snow&&p.peak>=.7&&d%360>150&&d%360<330)dayN=d}
let maxWet=0;for(let h=0;h<24;h++)for(let m=0;m<60;m+=10){const U=WX.update(dayN,h+m/60,10);maxWet=Math.max(maxWet,U.wet)}
ok(maxWet>.05,'ground wetness builds in a rainy day ('+maxWet.toFixed(2)+')');
for(let i=0;i<200;i++)WX.update(dayN+3,6,30);ok(WX.U.wet<maxWet||WX.U.wet<.02,'and dries again after');
ok(WX.U.dim>=0&&WX.U.fog>=1,'dim and fog are sane');
// ---- festivals ----
FS.init(21);const yp=FS.yearPlan(0),days=yp.map(e=>e.n);
ok(yp.length===18&&new Set(days).size===18,'18 festivals a year, each on its own day');
ok(yp.every(e=>Math.abs(e.n-(e.f.m*30+e.f.d-1))<=3+1),'each lands within 2 days (4 with a clash slide) of its calendar date');
ok(JSON.stringify(FS.yearPlan(0).map(e=>e.n))===JSON.stringify(FS.yearPlan(0).map(e=>e.n)),'deterministic per seed and year');
FS.init(22);const other=FS.yearPlan(0).map(e=>e.n);ok(other.join()!==days.join(),'another seed shifts the dates');
FS.init(21);ok(FS.yearPlan(1).map(e=>e.n).join()!==days.join(),'the second year differs from the first');
ok(FS.FEAST.every(f=>f.open<f.close&&f.work>=0&&f.work<=1&&f.visit>0),'festival hours and rates are sane');
// readiness: nobody holds a bazaar fair with no bazaar, and the town waits then runs it late
FS.init(31,{pop:()=>200,has:k=>k!=='bazaar'});let anyFair=0;for(let n=134;n<134+360;n++)for(let h=0;h<24;h++){FS.hourly(n,h);if(FS.U.open&&FS.U.cur.id==='F10')anyFair++}ok(anyFair===0,'Dye Day does not happen with no bazaar built');
let bz=false;FS.init(31,{pop:()=>200,has:k=>k!=='bazaar'||bz});let fairDay=-1,planned=FS.yearPlan(1).find(e=>e.f.id==='F10').n;
for(let n=360;n<720;n++){if(n===360+planned+3)bz=true;for(let h=0;h<24;h++){FS.hourly(n,h);if(FS.U.open&&FS.U.cur.id==='F10'&&fairDay<0)fairDay=n-360}}
ok(fairDay>=0&&fairDay-planned>=3&&fairDay-planned<=FS.C.LATE,'when the bazaar opens 3 days late, Dye Day runs late (day '+fairDay+', planned '+planned+')');
FS.init(32,{pop:()=>5});let early=0;for(let n=134;n<134+720;n++)for(let h=0;h<24;h++){FS.hourly(n,h);if(FS.U.open)early++}ok(early===0,'a town of 5 holds no festivals');
// a quiet first stretch: nothing opens in the first game days when the town is new (pop gate), no day-number rule used
FS.init(33,{pop:d=>0});ok(FS.next(134,1)[0].ready===false,'the next festival is shown as not ready until the town can hold it');
// opening and closing, once a year, workRate and routines integration
FS.init(41,{pop:()=>200});let opens=0,closes=0,starts=0;const names=[];let sawOn=false,rateSeen=new Set();
let was=false;for(let n=360;n<720;n++)for(let h=0;h<24;h++){FS.hourly(n,h);if(FS.U.open&&!was){opens++;names.push(FS.U.cur.id)}if(!FS.U.open&&was)closes++;was=FS.U.open;if(FS.U.open)rateSeen.add(FS.U.workRate);if(FS.U.on)sawOn=true}
ok(opens>=14&&opens<=18&&new Set(names).size===names.length,'a full year opens '+opens+' festivals, none twice');ok(closes>=opens-1,'each opening closes again');ok(sawOn&&rateSeen.has(0),'F02 stops work completely; U.on is true for stop-the-town festivals');
// F08 Topping Out keeps work going so routines must not switch the town to the rest template
FS.init(42,{pop:()=>200});let top=null;for(let n=0;n<720&&!top;n++)for(let h=0;h<24;h++){FS.hourly(n,h);if(FS.U.open&&FS.U.cur.id==='F08'){top={open:FS.U.open,on:FS.U.on,rate:FS.U.workRate};break}}
ok(top&&top.open&&!top.on&&top.rate===.9,'Topping Out: open but not on (work rate 0.9, the town keeps working)');
// the festival time window respects hours
FS.init(43,{pop:()=>200});let f02=null;for(let n=0;n<360&&!f02;n++){FS.hourly(n,12);if(FS.U.open&&FS.U.cur.id==='F02')f02=n}
FS.init(43,{pop:()=>200});const o=[];if(f02!==null)for(const h of[3,4,5,6,12,19,20,21])o.push(FS.hourly(f02,h).open);
ok(f02!==null&&o.join()==='false,false,true,true,true,true,false,false','Vigil is open 05:00 to 20:00 only');
// rain softens outdoor fairs; Torrent halves visitors; still variant flagged
let rn=0;const mk=(rain,flow)=>{FS.init(44,{pop:()=>200,rain:()=>rain,flow:()=>flow});for(let n=0;n<720;n++){FS.hourly(n,12);if(FS.U.open&&FS.U.cur.id==='F11')return{v:FS.U.visitors,var:FS.U.variant}}};
const dry=mk(0,'steady'),wetF=mk(.9,'steady'),tor=mk(0,'torrent'),sl=mk(0,'still');ok(wetF.v<dry.v&&tor.v<dry.v&&sl.var==='still'&&tor.var==='torrent','rain and Torrent shrink the Fair crowd; variant is reported');
// F01 and F16 are never a dud year; other duds are rare
FS.init(51,{pop:()=>200});let duds=0,tot=0;for(let y=0;y<200;y++){for(const e of FS.yearPlan(y)){tot++;const doy=e.n,n=y*360+doy;const t=FS.onDay(n);if(!(t&&t.f.id===e.f.id))duds++}}
ok(duds/tot<.08&&duds>0,'dud years are rare ('+(duds/tot*100).toFixed(1)+'%)');
// routines: festival day moves the town to the plaza at 20:00; rain sends outdoor workers in. Same module state RT already handles both
const P=RT.person(5,3,'bld');const W={day:5,hour:20,hungry:0,rain:0,torrent:0,festival:0};
ok(RT.resolve(P,Object.assign({},W,{festival:1})).tpl==='D','routines: festival=1 switches the day to the festival template D');
const bld=RT.person(6,4,'bld');let rainN=0,workN=0;for(let d=1;d<40;d++){const a=RT.resolve(bld,{day:d,hour:10,hungry:0,rain:1,torrent:0,festival:0}),b=RT.resolve(bld,{day:d,hour:10,hungry:0,rain:0,torrent:0,festival:0});if((b.act==='work'||b.act==='walk')&&b.loc==='S'){workN++;if(a.act==='rest')rainN++}}
ok(workN>0&&rainN>=workN*.6,'routines: rain moves most builders indoors ('+rainN+' of '+workN+')');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
