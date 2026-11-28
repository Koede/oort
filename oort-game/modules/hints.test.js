// Node checks for modules/hints.js. Run: node oort-game/modules/hints.test.js
const H=require('./hints.js');
let n=0,bad=0;
function ok(c,msg){n++;if(!c){bad++;console.log('FAIL',msg)}}
const shown=[];H.onShow=(id,text)=>shown.push([id,text]);
const fresh=()=>{H.reset();shown.length=0;H.S.t=0;H.S.nextAt=0};

// each hint shows once per save
fresh();
ok(H.show('walk')===true&&H.show('walk')===false,'a hint shows once');
ok(shown.length===1&&shown[0][0]==='walk','the host is told which hint and its text');
ok(H.seen('walk')&&!H.seen('look'),'seen is per id');

// unknown ids do nothing
ok(H.show('nope')===false&&shown.length===1,'unknown hint id is refused');

// every hint is short, plain and has no dashes (house style)
for(const id of H.IDS){
 const t=H.CAT[id];
 ok(t.length<=160,id+' is at most 160 characters');
 ok(!/[-–—]/.test(t),id+' has no dash characters');
 ok(t.endsWith('.'),id+' ends with a full stop');
}

// save and load round trip, only known ids
fresh();H.show('look');H.show('map');
const sv=H.save();
ok(sv.v===1&&sv.seen.includes('look')&&sv.seen.includes('map')&&sv.seen.length===2,'save lists the seen hints');
fresh();
const cnt=H.load(sv);
ok(cnt===2&&H.seen('look')&&H.seen('map')&&!H.seen('walk'),'load restores seen hints');
ok(H.show('look')===false,'a loaded hint does not show again');

// junk and old saves are safe
fresh();
ok(H.load(null)===0&&H.load('x')===0&&H.load({})===0,'junk load gives zero seen');
ok(H.load({v:1,seen:['walk','bogus',42,null]})===1&&H.seen('walk'),'load keeps only known string ids');

// the auto hints wait for the game to start
fresh();
ok(H.tick(0.5,{started:false,near:0,toasts:0,quests:0})===null,'nothing before the game starts');
ok(shown.length===0,'nothing shown before start');

// walk after 4 seconds of play, then a gap of 3 s before the next one
fresh();
let got=[];
for(let i=0;i<50;i++){const r=H.tick(0.1,{started:true,near:0,toasts:0,quests:0});if(r)got.push([i,r])}
ok(got.length>0&&got[0][1]==='walk','the first hint is walk');
ok(got[0][0]>=39,'walk waits until 4 s of play (fired at step '+got[0][0]+')');
ok(got.length===1,'only one hint inside the first 5 seconds (gap is 3 s)');

// one hint per gap, then the next when its condition holds
fresh();
got=[];
for(let i=0;i<200;i++){const r=H.tick(0.1,{started:true,near:0,toasts:0,quests:0});if(r)got.push(r)}
ok(got.join(',')==='walk,look','look follows walk after the gap (got '+got.join(',')+')');

// 'use' fires when someone is near; 'toast' when a toast is on screen
fresh();
const r1=H.tick(1,{started:true,near:2,toasts:0,quests:0});
ok(r1==='walk'||r1==='use'||r1===null,'near people can trigger use (list order decides)');
fresh();H.S.seen.walk=1;H.S.seen.look=1;
ok(H.tick(1,{started:true,near:1,toasts:0,quests:0})==='use','use fires when someone is near');
fresh();H.S.seen.walk=1;H.S.seen.look=1;H.S.seen.use=1;
ok(H.tick(1,{started:true,near:0,toasts:2,quests:0})==='toast','toast fires when a toast is on screen');

// the 600 s map hint waits for time
fresh();H.S.seen.walk=1;H.S.seen.look=1;H.S.seen.use=1;H.S.seen.toast=1;H.S.seen.time=1;
let mapAt=-1;for(let i=0;i<7000;i++){if(H.tick(0.1,{started:true,near:0,toasts:0,quests:0})==='map'){mapAt=i;break}}
ok(mapAt>=5990&&mapAt<6100,'map shows about 600 s in (step '+mapAt+')');

// off switch
fresh();H.CFG.on=0;ok(H.show('walk')===false,'cfg.on=0 shows nothing');H.CFG.on=1;

// determinism
fresh();const a=[];for(let i=0;i<300;i++){const r=H.tick(0.1,{started:true,near:0,toasts:0,quests:0});if(r)a.push(r)}
fresh();const b=[];for(let i=0;i<300;i++){const r=H.tick(0.1,{started:true,near:0,toasts:0,quests:0});if(r)b.push(r)}
ok(a.join()===b.join(),'the same play gives the same hints in the same order');

// save section shape: always a list, never a Set or object
ok(Array.isArray(H.save().seen),'saved seen is a plain list');

console.log(`hints.test.js: ${n-bad}/${n} checks pass`);
if(bad)process.exitCode=1;
