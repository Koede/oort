// node oort-game/modules/carts.test.js   (all checks must pass; no browser, no three.js)
const C=require('./carts.js');const fs=require('fs');
let n=0,fails=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};

// ---- a tiny world: quarters, a Quay, two villages; econ purses in tenth-drips with the same conservation rule as ecCheck ----
function world(o){o=o||{};
 const W={pos:{x:0,z:0},player:{v:o.coin==null?500:o.coin},chest:{v:o.chest==null?20000:o.chest},minted:0,sunk:0,advanced:0,placed:null,said:[],causes:[],mounted:!!o.mounted,caravan:o.caravan||null,noDay:!!o.noDay,
  quarters:[{id:'q:market',name:'the Market Quarter',x:0,z:-120},{id:'q:high',name:'High Town',x:400,z:-40},{id:'q:mill',name:'the Mill',x:0,z:300},{id:'q:far',name:'the Far Road',x:2500,z:0}],
  quay:{x:-600,z:0},villages:[{id:'vil:a',name:'Ashby',x:200,z:200,found:1},{id:'vil:b',name:'Brook',x:900,z:900,found:0}]};
 W.sum=()=>W.player.v+W.chest.v;W.want=()=>W.total+W.minted-W.sunk;W.total=W.sum();W.drift=()=>Math.abs(W.sum()-W.want());
 const pay=(f,t,td)=>{td=Math.round(td);const x=Math.min(td,f.v);f.v-=x;t.v+=x;return x};
 C.reset();
 Object.assign(C.ENV,{seed:()=>o.seed==null?20261126:o.seed,playerXZ:()=>W.pos,quarters:()=>W.quarters,quay:()=>o.noQuay?null:W.quay,villages:()=>W.villages,
  visited:null,mounted:()=>W.mounted,caravanAt:s=>!!(W.caravan&&W.caravan===s.id),
  pay:(f,t,td,why)=>pay(f,t,td),purse:()=>W.player,chest:()=>W.chest,DR:10,
  place:(x,z)=>{W.placed=[x,z];W.pos={x,z}},advance:m=>{W.advanced+=m},say:t=>W.said.push(t),fade:()=>{},emit:()=>{},cause:c=>W.causes.push(c)});
 if(o.noDay)Object.defineProperty(C.ENV,'day',{get(){throw new Error('a rule read the day number')},configurable:true});
 return W}

// ---- 1. stops: only places the player has seen are offered ----
let W=world();
ok(C.stops().length===0,'nothing seen at the start');
ok(!C.quote('q:market','quay').ok,'quote refused for unseen stops');
C.seen('q:market');C.seen('quay');
ok(C.stops().map(s=>s.id).sort().join(',')==='q:market,quay','seen stops are offered: '+C.stops().map(s=>s.id).join(','));
ok(C.stops().every(s=>s.id!=='vil:b'),'an unfound village is not offered');
W.pos={x:200,z:205};C.tick(1);
ok(C.isSeen('vil:a'),'walking within 14 m of a found village marks it seen');
W.pos={x:900,z:900};C.tick(1);
ok(!C.isSeen('vil:b'),'walking to an unfound village does not mark it seen');
W.pos={x:0,z:0};C.tick(1);
ok(C.isSeen('vil:a'),'seen is kept after leaving');

// ---- 2. quote: fare, time, same and far refusals ----
W=world();C.seen('q:market');C.seen('q:high');C.seen('quay');
const q1=C.quote('q:market','q:high');
ok(q1.ok&&q1.d===Math.round(Math.hypot(400,80)),'distance is straight line');
ok(q1.fare>=C.cfg.minFare&&q1.td===Math.round(q1.fare*10),'fare in drips is fare times DR (10)');
ok(!C.quote('q:market','q:market').ok,'same stop refused');
ok(C.quote('q:market','nope').why==='stop','unknown stop refused');
C.seen('q:far');
const qf=C.quote('q:market','q:far');
ok(!qf.ok&&qf.why==='far','a ride over '+C.cfg.maxRideM+' m is refused (go by foot): '+qf.d+' m');
ok(C.fareFor(0)>=C.cfg.minFare,'fare never below the minimum');

// ---- 3. no day numbers: the same quote with a shifted calendar, and the seed decides the mishap ----
W=world({noDay:1});C.seen('q:market');C.seen('q:high');
const qd=C.quote('q:market','q:high');ok(qd.ok,'quote runs with day reads forbidden');

// ---- 4. seeded mishap: a function of seed and stops, not the day; about one in five across many pairs ----
function mishaps(seed){W=world({seed});C.reset();C.seen('q:market');C.seen('q:high');C.seen('quay');C.seen('q:mill');C.seen('vil:a');let k=0,t=0;
 for(const a of C.stops())for(const b of C.stops()){if(a.id===b.id)continue;t++;const q=C.quote(a.id,b.id);if(q.ok&&q.mishap)k++}return{k,t}}
const m1=mishaps(20261126),m2=mishaps(20261126);
ok(m1.k===m2.k&&m1.t===m2.t,'same seed, same mishaps');
ok(m1.t>0&&m1.k/m1.t>=0&&m1.k/m1.t<=.6,'mishaps are rare, not every ride ('+m1.k+' of '+m1.t+')');
ok(m1.t>=6,'enough pairs to test');

// ---- 5. booking pays through the economy and conserves coin ----
W=world({coin:500,chest:20000});C.reset();C.seen('q:market');C.seen('q:high');
const total0=W.sum();
const r1=C.ride('q:market','q:high');
ok(r1.ok&&r1.paid===r1.td,'a ride is paid in full');
ok(W.player.v===500-r1.td&&W.chest.v===20000+r1.td,'the fare moves from the player purse to the Crown Chest');
ok(W.sum()===total0,'coin conserved on a ride');
ok(C.S.riding!==null,'the ride is underway');
ok(C.ride('q:market','q:high').why==='busy','a second ride is refused while one runs');
// finish the ride: out fade then in fade
C.tick(C.cfg.fadeOut+.01);C.tick(C.cfg.fadeIn+.01);
ok(C.S.riding===null,'the ride ends after both fades');
ok(W.placed&&W.placed[0]===400&&W.placed[1]===-40,'the player is placed at the stop');
ok(W.advanced===r1.mins,'the clock moves on by the ride minutes ('+r1.mins+')');
ok(W.said.length===1&&/High Town/.test(W.said[0]),'a note names the stop');
ok(W.causes.length===1&&W.causes[0].sys==='carts','a cause line is written for the ledger');
ok(C.S.rides===1,'one ride counted');

// too poor to pay: refused, no move, no coin
W=world({coin:0});C.reset();C.seen('q:market');C.seen('q:high');
const rp=C.ride('q:market','q:high');
ok(!rp.ok&&rp.why==='coin','refused when the purse is empty');
ok(W.placed===null&&W.sum()===20000,'no move and no coin when refused');
ok(W.drift()===0,'no drift after a refused ride');

// ---- 6. caravan present halves the fare; mount means no fare, quicker ----
W=world({coin:500});C.reset();C.seen('q:market');C.seen('q:high');
const plain=C.quote('q:market','q:high');
ok(!plain.caravan&&!plain.halved,'no caravan, no discount');
W=world({coin:500,caravan:'q:high'});C.reset();C.seen('q:market');C.seen('q:high');
const qc=C.quote('q:market','q:high');
ok(qc.caravan&&qc.halved,'a caravan camped at the stop is detected and halves the fare');
ok(qc.fare===Math.round(plain.fare*5)/10,'halved fare is half the plain fare ('+qc.fare+' vs '+plain.fare+')');
W=world({coin:500,mounted:1});C.reset();C.seen('q:market');C.seen('q:high');
const qm=C.quote('q:market','q:high');
ok(qm.mounted&&qm.fare===0&&qm.td===0,'riding your own mount costs nothing');
ok(qm.mins<plain.mins,'a mounted ride is quicker than a cart ('+qm.mins+' vs '+plain.mins+' min)');
const rm=C.ride('q:market','q:high');
ok(rm.ok&&W.player.v===500&&W.chest.v===20000,'a mounted ride moves no coin');

// ---- 7. save, load, migrate ----
W=world({});C.reset();C.seen('q:market');C.seen('q:high');C.seen('vil:a');
C.ride('q:market','q:high');C.tick(C.cfg.fadeOut+.01);C.tick(C.cfg.fadeIn+.01);
const sv=JSON.parse(JSON.stringify(C.save()));
C.reset();ok(C.stops().length===0,'reset forgets');
C.load(sv);
ok(C.isSeen('q:market')&&C.isSeen('q:high')&&C.isSeen('vil:a'),'seen stops survive a save');
ok(C.S.rides===1&&C.S.fares>0,'ride count and fares survive');
ok(C.S.riding===null,'no ride is resumed from a save');
const junk=[null,'x',[],{v:1,seen:'bad'},{v:1,seen:[1,{}],rides:'nope',fares:-3,mishaps:Infinity},{v:9},{seen:['a'.repeat(500)]}];
for(const j of junk){let threw=0;try{const m=C.migrate(j);C.reset();if(m)C.load(m);else C.reset()}catch(e){threw=1}ok(!threw,'junk save loads clean: '+JSON.stringify(j));}
const old0=C.migrate({seen:['q:mill'],rides:3,fares:12});
ok(old0&&old0.v===1&&old0.seen.includes('q:mill'),'a version 0 save migrates');
C.reset();C.load(old0);ok(C.isSeen('q:mill')&&C.S.rides===3,'migrated save loads');

// ---- 7b. stop picker: rows, cursor wrap, refusals, ride from the panel, save keeps the last stop ----
W=world({coin:500});C.reset();C.seen('q:market');C.seen('q:high');C.seen('quay');C.seen('q:mill');
ok(C.openPanel()===true,'the picker opens with seen stops');
ok(C.PANEL.open&&C.PANEL.from!=null,'picker knows where you start');
const rowsN=C.PANEL.rows.length;
ok(rowsN===3,'picker lists the other seen stops (3), not the one you stand at: '+rowsN);
ok(C.PANEL.rows.every(r=>r.id!==C.PANEL.from),'the start stop is not listed');
C.moveCursor(-1);ok(C.PANEL.i===rowsN-1,'cursor wraps upward');
C.moveCursor(1);ok(C.PANEL.i===0,'cursor wraps downward');
C.closePanel();ok(!C.PANEL.open,'closing the picker');
C.openPanel();
const freeOk=C.PANEL.rows.findIndex(r=>r.ok);
ok(freeOk>=0,'at least one row can be ridden to from the start');
C.closePanel();
// refused row: a stop too far (add it, seen), the panel keeps open and the ride does not start
C.seen('q:far');C.openPanel();
const fi=C.PANEL.rows.findIndex(r=>r.id==='q:far');
if(fi>=0){const r=C.pickRow(fi);ok(!r.ok&&!C.S.riding,'a far stop is refused from the panel and no ride starts')}
else ok(false,'far stop listed in picker');
C.closePanel();
// a good pick: the ride starts and the picker closes
C.openPanel();const gi=C.PANEL.rows.findIndex(r=>r.ok&&r.id==='q:high');
if(gi>=0){C.moveCursor(gi-C.PANEL.i);const pr=C.pickRow();ok(pr.ok&&!C.PANEL.open,'a pick from the panel rides and closes');
 C.tick(C.cfg.fadeOut+.01);C.tick(C.cfg.fadeIn+.01);
 ok(C.S.at==='q:high','the picker remembers the stop you arrived at');
 const sv2=JSON.parse(JSON.stringify(C.save()));C.reset();C.load(sv2);ok(C.S.at==='q:high','save keeps the last stop');
}else ok(false,'high town listed');
// the gamepad reading: edges fire once; A picks; B closes; Y opens
let st={};let e1=C.padStep(st,{buttons:[{pressed:true}],axes:[]});ok(e1.ev.pick&&!e1.ev.close,'A is a pick edge');
let e2=C.padStep(e1.st,{buttons:[{pressed:true}],axes:[]});ok(!e2.ev.pick,'a held button fires once');
ok(C.padStep({},{buttons:[{},{pressed:true}]}).ev.close,'B is a close edge');
ok(C.padStep({},{buttons:[{},{},{},{pressed:true}]}).ev.open,'Y is an open edge');
ok(C.padStep({},{buttons:[],axes:[0,-.9]}).ev.up,'left stick up moves up');
ok(C.padStep({},{buttons:[{},{},{},{},{},{},{},{},{},{},{},{},{pressed:true}]}).ev.up,'d-pad up moves up');
ok(C.padStep({},null).ev.pick===false,'no pad, no events');
// keyboard: arrow keys move, Escape closes, and the game keys are swallowed while the picker is open
W=world({coin:500});C.reset();C.seen('q:market');C.seen('q:high');C.seen('quay');C.openPanel();
let stopped=0,prevented=0;const kev=(code)=>({code,key:code,target:{tagName:'BODY'},preventDefault(){prevented++},stopPropagation(){stopped++}});
C.onKey(kev('ArrowDown'));ok(C.PANEL.open&&prevented===1&&stopped===1,'arrow keys are handled and swallowed while the picker is open');
C.onKey(kev('Escape'));ok(!C.PANEL.open,'Escape closes the picker');
C.onKey(kev('KeyT'));ok(C.PANEL.open,'T opens the picker');
C.closePanel();
// nothing to pick from: a fresh game with no seen stops says so and does not open
C.reset();ok(C.openPanel()===false&&!C.PANEL.open,'no seen stops, no picker');
// the cart mesh is skipped without three.js (node) and does not throw
C.meshTick();ok(true,'meshTick is safe without three.js');

// ---- 8. the module keeps no randomness and reads no day number ----
const src=fs.readFileSync(__dirname+'/carts.js','utf8');
const code=src.replace(/\/\/.*$/mg,'');   // code only, comments may say what is avoided
ok(!/Math\.random/.test(code),'no Math.random');
ok(!/\bDAYF\b|\bday\b\s*[<>=]/.test(code),'no day-number comparison');
ok(!/\bOORT\.day\b|ENV\.day\b/.test(code),'no day read');

console.log('carts.test.js: '+(n-fails)+' of '+n+' checks passed'+(fails?' ('+fails+' failed)':''));
if(fails)process.exit(1);
