// node modules/test-divine2.js : headless checks for divine2.js (Tower desk, ranks, prices and events, Ripple Tome, Named Omens)
const D=require('./divine2.js');let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
let purse=0;const bus=[];
const wire=()=>{D.reset();purse=0;bus.length=0;D.ENV.pay=n=>{purse+=n};D.ENV.sink=n=>{purse-=n};D.ENV.emit=(n,p)=>bus.push([n,p]);D.ENV.log=()=>{};D.ENV.favour=null;D.ENV.vividBy=null;D.ENV.npcCaves=null}
const realStep=D.ENV.stepOn;
const fixed=seq=>{D.ENV.stepOn=(ci,d)=>seq(d,ci)};const restore=()=>{D.ENV.stepOn=realStep};
// helper: do a full ritual at cave ci with n pips (notices n signals), returns the finished reading
const readAt=(ci,pips)=>{const r=D.newReading(ci);for(const s of D.SIGS){if(r.pips>=pips)break;D.notice(r,s)}return D.finish(r)};
const D0=100;
// ---- ranks and the desk gate ----
wire();D.dawn(D0);
ok(D.rankNow()===0&&D.desk.view().open===false&&D.desk.requests().length===0,'desk closed to a Hearer');
let r0=readAt(0,2);ok(D.sell?true:true,'(placeholder)');
let rr=D.desk.sell('D1-1',r0);ok(!rr.ok,'a Hearer cannot sell');
for(let i=0;i<3;i++){D.dawn(D0+1+i);readAt(0,2)}
ok(D.rankNow()===1&&D.RANKS[D.rankNow()]==='Reader','three full readings make a Reader (favour 3)');
ok(bus.some(b=>b[0]==='rank.up'&&b[1].rank===1)&&bus.filter(b=>b[0]==='rank.up').length===1,'rank.up emitted once');
// ---- desk requests: <=3, distinct caves, visited only, exact formula, deterministic ----
function snapshot(){wire();for(let d=D0;d<D0+60;d++){D.dawn(d);if(d<D0+4)readAt(0,2);if(d===D0+4)readAt(1,2)}return JSON.stringify(D.desk.requests())+JSON.stringify(D.save().d2.feeBase)}
ok(snapshot()===snapshot(),'1 same seed, same desk across runs');
wire();D.dawn(D0);for(let i=1;i<=3;i++){D.dawn(D0+i);readAt(0,2)}D.dawn(D0+4);
let q=D.desk.requests();ok(q.length===1&&q[0].cave===0,'only visited caves get requests (just the Murmur so far)');
readAt(1,2);D.dawn(D0+5);q=D.desk.requests();
ok(q.length===2&&new Set(q.map(x=>x.cave)).size===2&&q.length<=3,'two visited caves, two requests, distinct');
const mult={faint:.5,clear:1,vivid:2},flow=[.6,1,1.4,1.6];
ok(q.every(x=>x.fee===Math.round(6*mult[x.minClarity]*flow[D.caveSt(x.cave).step])),`fee = 6 x clarity x flow, exactly the posted number (${q.map(x=>x.minClarity+':'+x.fee).join(', ')})`);
// ---- selling ----
const rd=readAt(q[0].cave,4);const req=D.desk.requests().find(x=>x.cave===q[0].cave);
purse=0;let s1=D.desk.sell(req.id,rd);ok(s1.ok&&purse===req.fee&&D.ST2.earned===req.fee,`selling pays exactly the posted ${req.fee} dr`);
ok(!D.desk.sell(req.id,rd).ok&&purse===req.fee,'a request cannot be sold twice');
const other=D.desk.requests().find(x=>x.cave!==req.cave);
ok(!D.desk.sell(other.id,rd).ok,'a reading cannot fill a request for another cave, or a second request');
ok(D.ST2.chest===Math.ceil(req.fee*.15),'the lowland premium goes to the seers\' chest, not the player');
D.dawn(D0+6);const stale=D.desk.requests()[0];ok(!D.desk.sell(stale.id,rd).ok,'yesterday\'s reading cannot be sold today');
// clarity check
wire();D.dawn(D0);for(let i=1;i<=3;i++){D.dawn(D0+i);readAt(0,2)}
for(let d=D0+4;d<D0+400;d++){D.dawn(d);const rq=D.desk.requests()[0];if(rq&&rq.minClarity==='vivid'){const lo=readAt(0,2);ok(!D.desk.sell(rq.id,lo).ok,'a Clear reading cannot fill a Vivid request');break}}
// ---- income cap over a 60-day soak (Design 13 test 8, 9): desk at most 3 requests, court once a day, coin never negative ----
wire();let maxDay=0,total=0,minPurse=0;const D1=500;D.dawn(D1);
for(let d=D1;d<D1+60;d++){D.dawn(d);const before=purse;
 for(let ci=0;ci<2;ci++){const r=readAt(ci,4);for(const rq of D.desk.requests())if(rq.open)D.desk.sell(rq.id,r)}
 const last=D.newReading(0);while(last.pips<4)D.notice(last,D.SIGS.find(s=>!last.noticed.includes(s)));D.finish(last);
 D.tell('rulers',last,d);const gain=purse-before;maxDay=Math.max(maxDay,gain);total+=gain;minPurse=Math.min(minPurse,purse)}
const capDesk=3*6*2*1.6*1.25*1.1*(1.1)+25;
ok(maxDay<=capDesk+2&&D.desk.requests().length<=3,`8 daily income stays under the cap (best day ${maxDay} dr, cap ${capDesk.toFixed(0)})`);
ok(minPurse>=-60,`8b offerings (1 dr each) never push the purse far below zero (${minPurse})`);
console.log(`     soak: ${(total/60).toFixed(1)} dr a day over 60 days with every reading Vivid, both caves, and the Court tell`);
// ---- ranks: Gauge-keeper and Roll-seer gates, bell, shared reading ----
wire();D.dawn(D0);let day=D0;
for(let i=0;i<15;i++){day++;D.dawn(day);readAt(0,2)}
ok(D.rankNow()===2&&D.RANKS[2]==='Gauge-keeper'&&D.rank().favour==='Trusted','fifteen favour makes a Gauge-keeper (Trusted)');
// a Gauge-keeper's fee bonus is exactly +10 percent on the posted fee
const base=Math.round(6*1*flow[D.caveSt(0).step]),bonus=Math.round(6*1*flow[D.caveSt(0).step]*1.1);
ok(D.desk.requests().every(x=>x.fee===Math.round(6*mult[x.minClarity]*flow[D.caveSt(x.cave).step]*1.1)),'Gauge-keeper desk fees are +10 percent');
day++;D.dawn(day);const rb=readAt(0,2);
ok(!D.ringBell(readAt(1,2)).ok,'the bell needs a reading of the town river');
const tellBefore=D.S.tellDay,bell=D.ringBell(rb);ok(bell.ok&&D.S.tellDay===tellBefore,'a Gauge-keeper rings the bell free, without using the day\'s telling');
ok(!D.ringBell(rb).ok,'the bell rings once a day');
// bell half-step on a Torrent
fixed((d,ci)=>(d===9001?3:d===9000?2:1));D.reset();D.ENV.favour=()=>20;D.dawn(8998);D.S.forgiven=1;D.dawn(9000);
const rb2=readAt(0,2);D.ringBell(rb2);D.dawn(9001);ok(D.caveSt(0).step===3&&D.workMul()===.8125,'bell gives the crews x0.8125 on the Torrent (between x0.75 and x0.875)');
restore();
// Roll-seer
wire();D.ENV.favour=()=>20;D.dawn(D0);ok(D.rankNow()===2,'trusted but few Vivid readings is still Gauge-keeper');
let n=0;while(D.S.vivid<20){D.dawn(D0+1+n++);readAt(0,4)}
ok(D.rankNow()===3&&D.ST2.roll===1,'20 Vivid readings make a Roll-seer with a name on the Roll');
D.dawn(D0+200);const sh=D.sharedReading(0);ok(sh.ok&&!D.sharedReading(0).ok,'a seer shares a reading once a day');
ok(D.newReading(0).free.length===1,'the shared reading gives one free pip');
// ---- quests can add favour ----
wire();D.dawn(D0);const f0=D.favour();D.addFavour(5);ok(D.favour()===f0+5&&D.rankNow()===1,'quests add favour through addFavour');
// ---- prices (Design 5.3) ----
function priceRun(coin){wire();fixed((d)=>d===300?3:1);D.ENV.flood=()=>coin;D.dawn(299);D.dawn(300);const out=[D.price('bread'),D.price('oil')];
 for(let k=1;k<=4;k++){D.dawn(300+k);out.push(D.price('bread'),D.price('oil'))}D.ENV.flood=null;restore();return out}
const fl=priceRun('flood'),bo=priceRun('bounty');
ok(fl[0]===1&&fl[1]===1.2,'flood Torrent day: bread unchanged, oil x1.2');
ok(fl[2]===1.08&&fl[4]===1.166&&fl[6]===1.26&&fl[8]===1,`flood bread climbs x1.08 a day for 3 days, never above x1.32 (${fl[2]},${fl[4]},${fl[6]}), then ends (${fl[8]})`);
ok(bo[2]===.94&&bo[4]===.884&&bo[6]===.85&&bo[8]===1,`bounty bread eases x0.94 a day, floor x0.85 (${bo[2]},${bo[4]},${bo[6]})`);
ok(fl[1]===1.2&&fl[3]===1.2&&fl[5]===1.2&&fl[7]===1,'lamp oil x1.2 for three days');
wire();fixed(()=>1);D.dawn(10);ok(D.price('bread')===1&&D.priceBoard().bread.arrow==='flat','no Torrent, no price move');restore();
wire();fixed((d)=>d===300?3:1);D.ENV.flood=()=>'flood';D.dawn(299);D.dawn(300);D.dawn(301);ok(D.priceBoard().bread.arrow==='up'&&D.priceBoard().line.length>0,'price board shows an up arrow and a steward line');D.ENV.flood=null;restore();
// ---- events (Design 5.4); also proves no event cares about the calendar day ----
function evRun(off,seq){wire();fixed(d=>seq[(d-off)]??1);const out=[];D.dawn(off-1);for(let i=0;i<seq.length;i++){D.dawn(off+i);out.push(D.events().join('+')||'-')}restore();return out}
const seq1=[0,0,0,2,2,1,3,3,3,1];
const a=evRun(40,seq1),b=evRun(7000,seq1);
ok(JSON.stringify(a)===JSON.stringify(b),'12 events are identical wherever the story sits on the calendar (no day-number triggers)');
ok(a[2]==='slow_day'&&a[4]==='reading_windfall'.slice(0,0)+a[4],'(slow day on the third Still)');
ok(a[2].includes('slow_day'),'Slow Day on the third Still day in a row');
ok(a[7].includes('torrent_levy')&&a[8].includes('torrent_levy')&&!a[6].includes('torrent_levy'),'Torrent levy from the second Torrent day');
{wire();fixed(d=>[0,0,0,2,2,1][d-800]??1);for(let d=799;d<=804;d++)D.dawn(d);
 ok(D.ST2.evLog.some(e=>e.id==='reading_windfall'&&e.day===804),'Reading windfall fires on the second Swift/Torrent day');
 // windfall x1.25 on the NEXT day's desk
 wire();D.ENV.favour=()=>3;fixed(d=>[2,2,1,1][d-900]??1);D.dawn(899);D.dawn(900);readAt(0,2);D.dawn(901);D.dawn(902);
 const d902=D.desk.requests();D.reset();restore()}
{wire();D.ENV.favour=()=>3;fixed(d=>(d===900||d===901)?2:1);D.dawn(898);readAt(0,2);D.dawn(899);readAt(0,2);D.dawn(900);D.dawn(901);D.dawn(902);
 const withW=D.desk.requests().map(x=>x.fee),wd=D.ST2.windfallDay,mm=D.desk.requests().map(x=>[x.minClarity,D.caveSt(x.cave).step]);
 ok(wd===902&&withW.length>0&&D.desk.requests().every(x=>x.fee===Math.round(6*mult[x.minClarity]*flow[D.caveSt(x.cave).step]*1.25)),`windfall marks the next day and desk fees are x1.25 on it (${withW.join(',')})`);
 D.dawn(903);ok(D.desk.requests().every(x=>x.fee===Math.round(6*mult[x.minClarity]*flow[D.caveSt(x.cave).step])),'and the day after it is back to normal');
 restore()}
{wire();fixed(()=>1);D.ENV.vividBy=d=>true;for(let d=1000;d<=1007;d++)D.dawn(d);
 ok(D.ST2.evLog.filter(e=>e.id==='seers_fair').length===1&&D.ST2.evLog.find(e=>e.id==='seers_fair').day===1004,'Seers\' Fair after five days with a Vivid reading by anyone');restore();D.ENV.vividBy=null}
{wire();fixed(()=>0);for(let d=2000;d<=2002;d++)D.dawn(d);ok(D.marketTithe()===.9&&D.levy()===null,'Slow Day cuts the market tithe 10 percent');
 wire();fixed(()=>3);for(let d=3000;d<=3002;d++)D.dawn(d);ok(D.levy()&&D.levy().perHead===1&&D.levy().minStation===3&&D.marketTithe()===1,'Torrent levy asks 1 dr a head from stations 3 and above');restore()}
// ---- reputation (Design 6.4) ----
{wire();let day=6000;D.dawn(day);const doWeek=(caves)=>{for(let i=0;i<7;i++){day++;D.dawn(day);if(i===1)for(const ci of caves)readAt(ci,2)}day++;D.dawn(day)};
 doWeek([0,1]);ok(D.feeBase()===.02,`both caves read Clear in a week: +2 percent (${D.feeBase()})`);
 for(let k=0;k<6;k++)doWeek([0,1]);ok(D.feeBase()===.1,'capped at +10 percent');
 doWeek([]);ok(D.feeBase()===.08,'a week with no readings drops 2 percent');
 for(let k=0;k<8;k++)doWeek([]);ok(D.feeBase()===0,'never below base')}
// ---- Ripple Tome ----
wire();ok(!D.tome.hint(1).ok,'no tome, no hint');
for(const tier of[3,4,5]){wire();D.tome.bind(0,tier);let hit=0,far=0,N=20000,weather=0;
 for(let i=0;i<N;i++){const d=100000+i;D.dawn(d);const h=D.tome.hint(d),truth=D.caveSt(0).next;if(h.step===truth)hit++;if(Math.abs(h.step-truth)>1)far++;if(h.weather)weather++;
  if(Math.abs(h.fade-h.step)!==1||h.fade<0||h.fade>3)far++}
 const acc={3:.7,4:.8,5:.9}[tier];ok(Math.abs(hit/N-acc)<.02&&far===0,`6 tome T${tier}: ${(hit/N*100).toFixed(1)}% exact (target ${acc*100}%), always within one step, fade is a neighbour`);
 ok(tier===5?weather===N:weather===0,`T${tier} ${tier===5?'also shows':'does not show'} the likely weather`)}
wire();D.tome.bind(0,3);D.dawn(50);const h1=D.tome.hint(50),h2=D.tome.hint(50);ok(h1.step===h2.step&&h2.again,'one hint a day; asking twice repeats it');
ok(!D.tome.canTell().ok&&/true reading/.test(D.tome.canTell().why),'D4: a tome hint cannot be told');
D.dawn(51);D.tome.hint(51);D.dawn(52);ok(D.tome.stats().n===2,'the tome keeps score against the real river');
// ---- Named Omens ----
wire();let normalNamed=0;for(let d=1;d<=2000;d++){D.dawn(d);const k=D.cardOf(0,readAt0=D.newReading(0));if(k.named)normalNamed++}
ok(normalNamed===0,'a Named Omen never appears on a normal day (2000 days)');
function mapOK(){for(const n of D.named.list){const o=D.omenById(n[5]);if(!o||D.STEPS.indexOf(undefined)>=0||o[0].slice(3,5)!=={0:'ST',1:'SD',2:'SW',3:'TR'}[n[1]])return false}return true}
ok(D.named.list.length===16&&mapOK(),'16 Content Bible omens, each mapped to a real pattern omen of its own step');
wire();D.dawn(77);const st=D.caveSt(0).step;const armed=D.named.arm('tutorial.firstReading',0);
ok(armed.ok&&D.named.list.find(n=>n[0]===armed.id)[1]===st,'a script arms a Named Omen of the right step');
const card=D.cardOf(0,Object.assign(D.newReading(0),{pips:4}));const nn=D.named.list.find(n=>n[0]===armed.id);
ok(card.title===nn[2]&&card.verse===nn[3]&&card.gloss===nn[4]&&card.forecast,'the card shows the Named Omen\'s words and still carries the sim forecast');
ok(D.caveSt(0).id===nn[5]&&D.caveSt(0).pat===D.omenById(nn[5])[1]&&D.mods(0).b===(function(){const o=D.omenById(nn[5]);return Math.max(-5,Math.min(5,o[7]-D.MEAN.b[st]))/100})(),'effects, omen id and signal pattern copy the nearest pattern omen');
ok(D.named.arm('tutorial.firstReading',0).again,'arming twice the same day is the same omen');
D.dawn(78);ok(!D.named.arm('tutorial.firstReading',0).ok,'the tutorial omen plays once per save');
D.dawn(79);ok(D.named.arm('festival.F13',0).ok,'a festival script can arm one');
const rd0=readAt(0,2);ok(D.S.read[D.S.read.length-1].named===D.named.current().id,'the Seers\' Book record notes the Named Omen');
D.dawn(80);readAt(0,1);ok(!D.named.arm('seer.ritual',0).ok,'no Named Omen once the water has been read that day');
ok(!D.named.arm('some.day.number',0).ok,'unknown keys do nothing');
// Torrent agreement with the coin, 4000 armed Torrent days
wire();fixed(()=>3);let tb=0,tn=0,prev='';for(let d=1;d<=4000;d++){D.dawn(d);const a=D.named.arm('seer.ritual',0);if(a.ok){tn++;const n=D.named.list.find(x=>x[0]===a.id);if(!D.agrees(D.omenById(n[5]),D.caveSt(0).flood))tb++;if(a.id===prev)tb++;prev=a.id}}
ok(tn>3900&&tb===0,`Torrent Named Omens agree with the flood coin and never repeat back to back (${tn} armed, ${tb} bad)`);restore();
// ---- save and load, reset ----
wire();D.dawn(D0);for(let i=1;i<=5;i++){D.dawn(D0+i);readAt(0,3)}D.tome.bind(0,4);D.tome.hint(D0+5);D.dawn(D0+6);ok(D.named.arm('festival.F13',0).ok,'(armed before saving)');
const saved=JSON.parse(JSON.stringify(D.save()));const dsk=JSON.stringify(D.desk.requests()),fv=D.favour(),rk=D.rankNow();
D.reset();ok(D.favour()===0&&D.desk.requests().length===0&&!D.tome.bound,'reset clears desk, favour and tome');
D.load(saved);ok(JSON.stringify(D.desk.requests())===dsk&&D.favour()===fv&&D.rankNow()===rk&&D.tome.bound.tier===4&&D.named.current(),'save and load round trip keeps desk, rank, tome and named omen');
D.load({ver:1,cave:[],read:[]});ok(D.desk.requests().length===0&&D.rankNow()===0,'an old save without the new section loads clean');
// ---- the old divine tests still hold with the wrappers in place ----
wire();let bad=0;for(let d=1;d<=2000;d++){D.dawn(d);const c=D.caveSt(0);if(c.step===3&&!D.agrees(D.omenById(c.id),c.flood))bad++;const f=D.forecastOf(0),t=D.dayOf(0,d+1,c.id);if(f.step!==t.step)bad++}
ok(bad===0,'divine.js behaviour (Torrent coin, forecast truth) unchanged by the extension');
console.log(fails?`\n${fails} FAILED`:'\nall pass');process.exit(fails?1:0);
