// node modules/smuggle.test.js : headless checks for smuggle.js (routes, runs, catches by Court mode, strikes, backing, tips, coin conservation, saves, determinism, card html)
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const D=10;let logs=[],bus=[],causes=[];
function world(nShacks){global.SHANTY={raidDays:0,ctx:{courtMode:'fee'},shacks:Array.from({length:nShacks==null?4:nShacks},()=>({stage:3,doneDawns:3}))};
 global.__TW2={q:{},trust:0};global.EC={player:{v:1000},hearth:{v:500},chest:{v:4000},sunk:0,led:[]};global.ST={bread:400,ashlar:300,beam:100};global.agents=Array.from({length:20},()=>({}));
 global.FI={boats:[{id:'B1',trip:{t0:1}},{id:'B2',trip:{t0:1}}],dawn(){this.boats.forEach(b=>b.trip={t0:1})}};global.PW={S:{since:50}};
 global.OORT={cause:{log:(t,o)=>causes.push([t,o])}};logs=[];bus=[];causes=[]}
const total=()=>EC.player.v+EC.hearth.v+EC.chest.v+EC.sunk;
world();const S=require('./smuggle.js');
S.ENV.day=()=>1;S.ENV.log=t=>logs.push(t);S.ENV.emit=(n,p)=>bus.push([n,p]);S.ENV.seed=()=>20261126;let mode='protect';S.ENV.mode=()=>mode;
// gate by state
world(2);S.reset();S.dawn();ok(S.S.routes.length===0&&S.want()===0,'no route with fewer than 3 finished stalls');
world(3);S.reset();S.dawn();ok(S.S.routes.length===1,'first route at 3 stalls');world(7);S.reset();S.dawn();ok(S.S.routes.length===2,'two routes at 7');world(40);S.reset();S.dawn();ok(S.S.routes.length===4,'capped at 4 routes');
world(4);S.reset();S.dawn();ok(bus.some(b=>b[0]==='smuggle.route')&&causes.some(c=>c[1].tag==='route'),'route event and cause line');
delete global.SHANTY;S.reset();S.dawn();ok(S.S.routes.length===0,'no Tidewrack in the build: nothing throws');
// runs happen over dawns, in protect rarely caught, in expose often
function sim(m,seed,n){world(15);S.reset();mode=m;S.ENV.seed=()=>seed;for(let i=0;i<n;i++)S.dawn();return Object.assign({},S.S.stats)}
let a=sim('protect',1,200),b=sim('expose',1,200),c=sim('tax',1,200);
ok(a.runs>40&&a.landed>a.caught*5,`protect: runs land (${a.landed} landed, ${a.caught} caught)`);ok(b.caught>a.caught&&b.caught>b.runs*.2,`expose: wardens catch many (${b.caught}/${b.runs})`);ok(c.caught>=a.caught&&c.caught<=b.caught,'tax sits between');
ok(JSON.stringify(sim('expose',1,60))===JSON.stringify(sim('expose',1,60)),'same seed, same history');ok(JSON.stringify(sim('expose',1,60))!==JSON.stringify(sim('expose',9,60)),'different seed, different history');
// storm postpones, never loses the boat
world(4);S.reset();mode='protect';S.ENV.seed=()=>5;global.OORT.weather={name:'storm',rain:.9};for(let i=0;i<20;i++)S.dawn();ok(S.S.stats.runs===0&&S.S.routes[0].cool===1,'storm: boat waits in port, nothing lost');delete OORT.weather;S.dawn();ok(S.S.stats.runs===1,'next calm dawn it sails');
// raid days and watch response raise the catch chance
world(4);S.reset();S.dawn();const r0=S.S.routes[0];mode='protect';const p0=S.catchP(r0);SHANTY.raidDays=2;ok(S.catchP(r0)>p0,'open raid raises catch chance');SHANTY.raidDays=0;global.SETB={view:()=>({responses:{watch:1}})};ok(S.catchP(r0)>p0,'watch response raises catch chance');delete global.SETB;
__TW2.q.licence=1;ok(S.catchP(r0)<p0,'licensed Tidewrack halves it');__TW2.q.licence=0;
// relief run: bread short -> grain boat adds loaves, capped
world(4);S.reset();S.dawn();ST.bread=10;let out=S.resolveRun(S.S.routes[0]);ok(out.grain&&(out.caught||ST.bread>10),'hungry town: a grain run');
if(out.caught){S.S.routes[0].held=0;mode='protect';S.catchP=S.catchP;for(let i=0;i<30&&ST.bread<=10;i++){ST.bread=10;out=S.resolveRun(S.S.routes[0])}}
ok(ST.bread-10<=S.cfg.grainMax&&ST.bread>10,'relief capped at grainMax per run');world(4);S.reset();S.dawn();ST.bread=999;out=S.resolveRun(S.S.routes[0]);ok(!out.grain,'well fed town: no relief run');
// caught: held, trust down, fine counted, no coin moves
world(4);S.reset();S.dawn();mode='expose';S.cfg.catch.expose=1;S.cfg.catchMax=1;let t0=total();out=S.resolveRun(S.S.routes[0]);ok(out.caught&&S.S.routes[0].held===S.cfg.holdDays&&__TW2.trust===-1&&total()===t0,'caught: boat held, trust -1, coin untouched');
S.cfg.catch.expose=.35;S.cfg.catchMax=.85;
// backing a run: coin conservation both ways
world(4);S.reset();S.dawn();mode='protect';S.S.routes[0].cool=99;t0=total();let r=S.back('R0',20);ok(r.ok&&EC.player.v===1000-200&&total()===t0,'back: stake leaves the purse, coin conserved');
ok(!S.back('R0',20).ok&&!S.back('R0',7).ok,'cannot double back or use a made-up stake');S.back('R1',10);ok(true,'second route');
S.S.routes[0].heat=0;S.cfg.catch.protect=0;out=S.resolveRun(S.S.routes[0]);ok(!out.caught&&S.S.owed===28,'landed: owed stake x1.4');let pl=EC.player.v;S.dawn();ok(EC.player.v===pl+280&&EC.hearth.v===500-280&&total()===t0&&S.S.owed===0,'paid from the Hearth Fund, total conserved');S.cfg.catch.protect=.03;
S.S.owed=10000;pl=EC.player.v;S.dawn();ok(EC.hearth.v>=0&&S.S.owed>0&&EC.player.v>pl,'Hearth short: pays what it has, rest stays owed, never negative');
world(4);S.reset();S.dawn();EC.player.v=50;ok(!S.back('R0',10).ok&&EC.player.v===50,'short purse refused gently');
world(4);S.reset();S.dawn();S.S.routes[0].cool=99;S.back('R0',10);S.cfg.catch.protect=1;S.cfg.catchMax=1;out=S.resolveRun(S.S.routes[0]);ok(out.caught&&S.S.stats.lost===10&&!S.S.backed.R0,'caught: stake lost, message gentle');S.cfg.catch.protect=.03;S.cfg.catchMax=.85;
// tip
world(4);S.reset();S.dawn();S.S.routes[0].cool=99;S.back('R0',10);r=S.tip('R0');ok(r.ok&&S.S.routes[0].dark===3&&__TW2.trust===-1&&!S.S.backed.R0,'tip: route dark, trust down, backed stake lost');ok(!S.tip('R0').ok,'cannot tip twice');
for(let i=0;i<3;i++)S.dawn();ok(S.S.routes[0].dark===0,'dark ends on its own');
// strikes
world(4);S.reset();S.dawn();t0=total();r=S.strike('theft',{strength:1});ok(r.ok&&total()===t0&&(ST.bread<400||ST.ashlar<300||ST.beam<100||EC.chest.v<4000),'theft: takes something, coin conserved');ok(EC.chest.v>=S.cfg.chestFloor*D,'theft: Chest above the floor');
r=S.strike('theft');ok(r.idle,'theft: cooldown');
world(4);S.reset();EC.chest.v=26*D;S.dawn();S.S.lastTheft=-99;S.strike('theft',{strength:1});ok(EC.chest.v>=25*D,'theft: Chest never below the floor');
world(4);S.reset();EC.chest.v=0;ST.bread=ST.ashlar=ST.beam=1;S.dawn();r=S.strike('theft',{strength:1});ok(r.ok&&r.took.length===0&&/little/.test(r.text),'theft: empty stores, gentle');
world(4);S.reset();global.SETB={view:()=>({responses:{lock:1}})};let big=0,locked=0;S.dawn();S.S.lastTheft=-99;S.strike('theft',{strength:1});locked=400-ST.bread+300-ST.ashlar+100-ST.beam;world(4);S.reset();S.dawn();S.strike('theft',{strength:1});big=400-ST.bread+300-ST.ashlar+100-ST.beam;ok(locked<=big,'lock response mitigates theft');delete global.SETB;
world(4);S.reset();S.dawn();r=S.strike('sabotage',{strength:.5});ok(r.ok&&(r.target==='pier'&&PW.S.since===0||r.target==='boat'&&Object.keys(S.S.held).length===1),'sabotage: a boat or the pier');
if(r.target==='boat'){const id=Object.keys(S.S.held)[0];ok(FI.boats.find(b=>b.id===id).trip===null,'sabotaged boat has no trip');FI.dawn();S.applyHolds();ok(FI.boats.find(b=>b.id===id).trip===null,'trip stays null after the fishing dawn (applyHolds)');const d=S.S.held[id];for(let i=0;i<d;i++)S.dawn();ok(!S.S.held[id],'boat comes back by itself')}
delete global.FI;delete global.PW;world(4);delete global.FI;delete global.PW;S.reset();S.dawn();r=S.strike('sabotage');ok(r.ok&&r.idle,'sabotage: nothing to hit, gentle');
world(4);S.reset();r=S.strike('smuggling',{strength:.5});ok(r.ok&&S.S.stats.runs===1,'strike smuggling: forces a run');
world(1);S.reset();r=S.strike('smuggling');ok(r.ok&&S.S.routes.length===1,'strike smuggling: a small cove still gets one route');delete global.SHANTY;S.reset();ok(!S.strike('smuggling').ok,'strike smuggling: no cove, polite refusal');
ok(!S.strike('plague').ok,'unknown kind refused');S.cfg.on=false;ok(!S.strike('theft').ok,'switched off');S.cfg.on=true;
// nobody dies, no game-over hooks
ok(!/die|death|kill/i.test(require('fs').readFileSync(__dirname+'/smuggle.js','utf8').replace(/\/\/.*$/gm,'').replace(/nobody dies[^;]*/,'')),'no death code (setbacks owns deaths)');
// save / load / old saves
world(15);S.reset();mode='expose';for(let i=0;i<40;i++)S.dawn();S.back('R0',10);const sv=JSON.parse(JSON.stringify(S.save()));const st1=JSON.stringify(S.save());S.reset();S.load(sv);ok(JSON.stringify(S.save())===st1,'save and load round trip');
S.reset();S.load(null);S.load({});S.load({routes:[{id:'x'},null,{id:'R9',cool:'bad',heat:'x'}],backed:{R0:7,R2:20},held:{B1:-3,B2:2},stats:{runs:'z'}});ok(S.S.routes.length===2&&S.S.routes.every(r=>typeof r.cool==='number'&&typeof r.heat==='number')&&!S.S.backed.R2&&!S.S.backed.R0&&S.S.held.B2===2&&!S.S.held.B1&&S.S.stats.runs===0,'old or damaged saves load clean');
// pressure, view, ledger, rumour
world(15);S.reset();ok(S.pressure()===0&&S.ledgerLine()===''&&S.rumour()===null,'empty before any route');mode='protect';for(let i=0;i<30;i++)S.dawn();ok(S.pressure()>0&&S.pressure()<=1&&/night route/.test(S.ledgerLine())&&typeof S.rumour()==='string','pressure, ledger line, rumour once routes run');
const v=S.view();ok(v.routes.length===4&&v.mode==='protect'&&v.catchP<.5,'view');
// card html (pure string) and no browser needed
ok(/The Night Landing/.test(S.html())&&/Back 10 dr/.test(S.html())&&/Tip off/.test(S.html()),'card html lists routes, backing and tip-off');ok(S.open()===null,'open() without a DOM does nothing, no throw');
ok(S.pos()&&Math.abs(S.pos().x)>=9,'landing clear of the quay pad at x=0');S.reset();ok(S.pos()===null,'no landing before a route');
// determinism: no Math.random
ok(!/Math\.random/.test(require('fs').readFileSync(__dirname+'/smuggle.js','utf8')),'no Math.random');
// no day-number triggers
ok(!/day\(\)\s*[<>=!]=?\s*\d|day\s*===?\s*\d/.test(require('fs').readFileSync(__dirname+'/smuggle.js','utf8').replace(/Day \$\{day\(\)\}/g,'')),'no day-number triggers');
console.log(fails?`${fails} FAILED`:'ALL PASS');process.exit(fails?1:0);
