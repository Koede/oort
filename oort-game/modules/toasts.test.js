// Node checks for modules/toasts.js. Run: node oort-game/modules/toasts.test.js
const T=require('./toasts.js');
let n=0,bad=0;
function ok(c,msg){n++;if(!c){bad++;console.log('FAIL',msg)}}
const ledger=[];
T.S.sink=e=>ledger.push(e);
// tick() caps each call at 1 s (a frame hitch must not skip a toast), so step time in slices
function wait(s){for(let k=0;k<s*10;k++)T.tick(0.1)}
const pops=[];T.S.onPop=it=>pops.push(it.text);

// every toast reaches the ledger; quiet ones only the ledger
T.push('A house is finished.',{prio:'info',kind:'build'});
ok(ledger.length===1&&ledger[0].text==='A house is finished.','info toast is mirrored to the ledger');
T.push('Quiet note.',{prio:'quiet'});
ok(ledger.length===2&&T.live().every(x=>x.text!=='Quiet note.'),'quiet goes to ledger only, not on screen');
ok(T.push('Quiet note.',{prio:'quiet'})===null,'quiet push returns null');

// important pops, info does not
T.push('The river is in flood.',{prio:'important'});
ok(pops.length===1&&pops[0]==='The river is in flood.','important calls onPop once');
ok(T.live().some(x=>x.popUntil>0),'important is marked popping');
T.push('Another ordinary note.',{prio:'info'});
ok(pops.length===1,'info never pops');

// ledger:false keeps it out of the ledger
const before=ledger.length;
T.push('Hint text.',{hint:true,ledger:true});
ok(ledger.length===before,'hints are never written to the ledger');

// max on screen is 3, newest kept
T.reset();ledger.length=0;
for(const s of['one','two','three','four'])T.push(s+' fact.',{prio:'info'});
const shown=T.live().map(x=>x.text);
ok(shown.length===3&&shown[0]==='two fact.'&&shown[2]==='four fact.','only the newest 3 show');
ok(ledger.length===4,'all 4 still in the ledger');

// dedupe within 6 s bumps a count instead of stacking
T.reset();
T.push('Bread is short.',{prio:'info'});T.push('Bread is short.',{prio:'info'});T.push('Bread is short.',{prio:'info'});
ok(T.live().length===1&&T.live()[0].n===3,'repeats within 6 s count up');
wait(7);T.push('Bread is short.',{prio:'info'});
ok(T.live().length===1&&T.live()[0].n===1,'after 6 s a repeat is a new toast');

// fade: info 5 s, important 8 s, hint 12 s
T.reset();
T.push('Fade me.',{prio:'info'});wait(4.9);ok(T.live().length===1,'info still up at 4.9 s');wait(0.2);ok(T.live().length===0,'info gone by 5 s');
T.push('Pop me.',{prio:'important'});wait(7.9);ok(T.live().length===1,'important still up at 7.9 s');wait(0.2);ok(T.live().length===0,'important gone by 8 s');
T.push('Hint.',{hint:true});wait(11);ok(T.live().length===1,'hint still up at 11 s');wait(1.5);ok(T.live().length===0,'hint gone by 12 s');

// popping ends after its window
T.reset();T.push('Ring!',{prio:'important'});wait(1.3);ok(T.live().length===1&&T.live()[0].popUntil===0,'pop class ends after 1.2 s');

// dismiss
T.reset();const it=T.push('Click away.',{prio:'info'});ok(T.dismiss(it.id)&&T.live().length===0,'dismiss removes it');
ok(T.dismiss(999)===false,'dismiss of unknown id is a no-op');

// determinism: same calls, same ids and output
function run(){T.reset();const out=[];for(let i=0;i<5;i++){const x=T.push('Note '+(i%3)+'.',{prio:i%2?'important':'info'});out.push(x?x.id:-1);wait(1)}return JSON.stringify([out,T.live().map(x=>x.text)])}
ok(run()===run(),'same input gives the same result');

// junk and overflow
ok(T.push('',{})===null&&T.push(null)===null,'empty text is refused');
T.reset();const long='x'.repeat(400);const j=T.push(long,{prio:'info'});
ok(j.text.length===160,'text is capped at 160 characters');
T.reset();T.S.sink=null;for(let i=0;i<70;i++)T.push('k'+i+' '+i,{prio:'info'});
ok(T.S.list.length<=60,'list is capped at 60 items');

// off switch
T.reset();T.CFG.on=0;ok(T.push('Off.',{prio:'info'})===null,'cfg.on=0 shows nothing');T.CFG.on=1;

// draw does not crash without a DOM
let threw=false;try{T.push('No DOM.',{prio:'info'});T.frame(0.1)}catch(e){threw=true}
ok(!threw,'frame works without a document');

console.log(`toasts.test.js: ${n-bad}/${n} checks pass`);
if(bad)process.exitCode=1;
