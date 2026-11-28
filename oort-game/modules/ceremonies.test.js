// Headless tests for ceremonies.js. Run: node oort-game/modules/ceremonies.test.js
const C=require('./ceremonies.js');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
C.S.seed=7;
const L=(o)=>Object.assign({x:10,z:20,y:5,rot:0,shape:[0,4,3.5],done:false},o);
// tiers
ok(C.tierOf(L({kind:'house'}))==='quiet'&&C.tierOf(L({kind:'cottage'}))==='quiet','houses are quiet');
ok(C.tierOf(L({kind:'hall',name:'Town Hall'}))==='civic'&&C.tierOf(L({kind:'bakery'}))==='civic'&&C.tierOf(L({kind:'windmill'}))==='civic','shops and halls are civic');
ok(C.tierOf(L({kind:'temple',found:'temple'}))==='grand'&&C.tierOf(L({kind:'castle',castle:'run.0'}))==='grand','temple and castle are grand');
ok(C.tierOf(L({kind:'dome',name:'the Temple of the Rising Water'}))==='grand','named temple is grand');
ok(C.tierOf(L({kind:'tower',name:'Castle Tower'}))==='civic','a tower inside the walls is civic');
ok(C.tierOf(L({kind:'shrine',found:'stillpool',name:'the Still Pool'}))==='civic','Still Pool shrine is civic');
ok(C.tierOf(null)==='quiet','null is quiet');
// plans
const q=C.plan(L({kind:'house',name:'a house'}));ok(q.bells.length===0&&!q.card&&q.crowd.length===0&&!q.banner&&q.log,'quiet: log line only');
const c=C.plan(L({kind:'bakery'}));ok(c.bells.length===1&&!c.card&&c.crowd.length===0,'civic: one chime, no card, no crowd');
const t=C.plan(L({kind:'temple',id:3}));ok(t.bells.length>=5&&t.bells.length<=8&&t.card&&t.crowd.length===C.DEF.crowdTemple&&t.banner,'temple: peal, card, crowd, banner');
const k=C.plan(L({kind:'castle',castle:'run.0',id:4}));ok(k.bells.length>=9&&k.bells.length<=12&&k.crowd.length===C.DEF.crowdCastle&&k.crowd.length<=C.DEF.maxCrowd,'castle: bigger peal and crowd, within cap');
ok(JSON.stringify(C.plan(L({kind:'temple',id:3})))===JSON.stringify(t)||JSON.stringify(C.plan(L({kind:'temple',id:3})).bells)===JSON.stringify(t.bells),'plan is deterministic');
C.S.seed=8;const t2=C.plan(L({kind:'temple',id:3}));C.S.seed=7;ok(JSON.stringify(t2.bells)!==JSON.stringify(t.bells)||JSON.stringify(t2.crowd)!==JSON.stringify(t.crowd),'another seed rings and gathers differently');
ok(t.bells.every((b,i,a)=>i===0||b[3]>a[i-1][3]),'bell strokes are in time order');
// crowd stands outside, on the door side
const d=C.doorOf(L({rot:0}));ok(Math.abs(d.nz-1)<1e-9&&Math.abs(d.z-(20+3.5-.2))<1e-9,'derived door on +z at rot 0');
ok(t.crowd.every(p=>(p.x-d.x)*d.nx+(p.z-d.z)*d.nz>0),'every crowd member is on the outward side of the door');
ok(t.crowd.every(p=>Math.hypot(p.x-d.x,p.z-d.z)>=4.5),'nobody blocks the doorstep');
const dr=C.doorOf(L({rot:Math.PI/2}));ok(Math.abs(dr.nx-1)<1e-9,'rotation turns the door normal');
ok(C.doorOf(L({anchors:{door:{x:1,y:2,z:3,nx:0,nz:-1}}})).z===3,'exterior anchors win');
// running, once only, never for lots already standing
C.S.out.length=0;C.E.log=x=>C.S.out.push(['log',x]);C.E.say=(x)=>C.S.out.push(['say',x]);C.E.tone=(f)=>C.S.out.push(['tone',f]);
const lots=[L({kind:'house',done:true,id:1}),L({kind:'temple',id:2,done:false})];
C.scan(lots);ok(C.S.primed&&C.S.out.length===0,'first scan only primes: lots already done get no ceremony');
C.scan(lots);ok(C.S.out.length===0,'nothing changes, nothing rings');
lots[1].done=true;let r=C.scan(lots);ok(r.length===1&&r[0].tier==='grand'&&C.S.out.some(o=>o[0]==='say')&&C.S.out.filter(o=>o[0]==='tone').length>=5,'a temple finishing rings bells and raises a card');
const n=C.S.out.length;C.scan(lots);C.notify(lots[1]);ok(C.S.out.length===n,'a lot is celebrated once only');
const h=L({kind:'house',id:9,done:true});C.S.out.length=0;C.scan(lots.concat([h]));ok(C.S.out.length===1&&C.S.out[0][0]==='log','a new house gets a log line and nothing else');
ok(C.S.count.grand===1&&C.S.count.quiet===1,'counts per tier');
// saves/load do not re-ceremony: seen is rebuilt from lots
C.S.seen=new WeakSet();C.S.primed=false;C.S.out.length=0;C.prime(lots);C.scan(lots);ok(C.S.out.length===0,'after a load every done lot is primed, none replayed');
// step: fade in/out, reduced motion skips fades, ends and clears
C.S.live=null;C.S.rm=()=>false;C.run(L({kind:'temple',id:5}));let s=C.step(0.1);ok(s.live&&s.crowd>0&&s.crowd<1&&s.banner===0,'crowd fades in, banner waits its beat');
s=C.step(5);ok(s.crowd===1&&s.banner>0,'crowd and banner up');
s=C.step(C.DEF.crowdSecs);ok(s.crowd===0&&s.live,'crowd gone after its time while the banner still flies');
s=C.step(C.DEF.bannerSecs);ok(!s.live&&C.S.live===null,'all cleared and state released');
C.S.rm=()=>true;C.run(L({kind:'castle',castle:'r',id:6}));s=C.step(0.05);ok(s.crowd===1,'reduced motion: crowd appears with no fade');
ok(C.step(C.DEF.crowdSecs).crowd===0,'reduced motion: crowd vanishes at the end');C.S.rm=()=>false;C.S.live=null;
// cap and save state
const big=C.plan(L({kind:'castle',castle:'x',id:1}),'grand');ok(big.crowd.length<=C.DEF.maxCrowd,'crowd capped at '+C.DEF.maxCrowd);
const sv=C.saveState();C.S.cards=[];C.loadState(JSON.parse(JSON.stringify(sv)));ok(C.S.cards.length===sv.cards.length,'save state round-trips');
C.loadState(null);C.loadState({cards:'x'});ok(Array.isArray(C.S.cards),'bad save data is ignored');
// emit hook and failing effects never throw
let ev=null;C.E.emit=(k,d)=>{ev=k};C.E.tone=()=>{throw new Error('x')};C.S.live=null;C.run(L({kind:'temple',id:8}));ok(ev==='ceremony','emits "ceremony" for other modules');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
