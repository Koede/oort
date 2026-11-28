// node dockhoist.test.js : lift logic without drawing (walk surfaces, gates, motion profile, calls, rider, quay haul, hoistcarry facade)
const H=require('./dockhoist.js');const {DH,dhH,dhTick,dhCall,dhRide,dhBoard,dhGround,dhAboard,dhTalk}=H;
global.DH=DH;global.dhCall=dhCall;global.dhTick=dhTick;global.dhAboard=dhAboard;
let bad=0;const ok=(c,m)=>{if(!c){console.log('FAIL',m);bad++}else console.log('ok',m)};
global.PL={x:11,y:0,z:2,vy:0};global.fiHour=()=>12;global.FI={quay:0,today:{trips:2}};
const reset=()=>{Object.assign(DH,{y:0,floor:0,st:'idle',t:0,idle:0,want:null,dest:0,load:0,hauled:0,gp:[1,0],walk:null,rides:0,calls:0,auto:0});PL.x=11;PL.y=0;PL.z=2;PL.vy=0;FI.quay=0;global.CH=undefined};
const run=(sec,dt=.05,f)=>{for(let i=0;i<Math.round(sec/dt);i++){dhTick(dt);if(f)f(i)}};
// surfaces
reset();ok(dhH(11,2)===0&&dhH(11,5.6)===0&&dhH(11,7)===0,'jetty and car at the top are y 0, gate strip open');
ok(dhH(11,12)===-11&&dhH(8,11)===-11&&dhH(11,7.8)===-11,'foot landing and catwalk are y -11');
ok(dhH(9,3)===null&&dhH(13,6)===null&&dhH(11,-5)===null,'outside the footprints there is no floor (no walking into the sea or the shaft sides)');
DH.gp=[0,0];ok(dhH(11,5.2)===null&&dhH(11,7.2)===null&&dhH(11,6)===0,'closed gates leave a null strip, the car middle stays walkable');
let got=null;dhGround(11,6,0,h=>got=h);ok(got===0,'dhGround feeds the surface to ground()');got=undefined;dhGround(40,40,0,h=>got=h);ok(got===undefined,'dhGround ignores far points');
// a full ride down with the player aboard
reset();PL.z=6.2;ok(dhAboard(),'player on the car counts as aboard');
ok(/lever/.test(dhRide()),'lever starts a ride');
let phases=new Set(),maxV=0,lastV=0,maxA=0,t=0,gatesWhileMoving=true,py=true,monotone=true,prev=0;
run(40,.05,i=>{phases.add(DH.st);t+=.05;if(DH.st==='moving'){maxV=Math.max(maxV,Math.abs(DH.v));maxA=Math.max(maxA,Math.abs(DH.v-lastV)/.05);if(DH.gp[0]>.01||DH.gp[1]>.01)gatesWhileMoving=false;if(Math.abs(PL.y-DH.y)>.01)py=false;if(DH.y>prev+1e-9)monotone=false;prev=DH.y}lastV=DH.v});
ok(DH.floor===1&&DH.y===-11&&DH.st==='idle','arrives at y -11, gates open, idle');
ok(['closing','moving','settle','opening','idle'].every(p=>phases.has(p)),'goes through closing, moving, settle, opening: '+[...phases]);
ok(maxV<=2.41&&maxV>1.8,'top speed about 2.4 m/s ('+maxV.toFixed(2)+')');ok(maxA<2.1,'smooth start and stop: acceleration under 2.1 m/s2 ('+maxA.toFixed(2)+')');
ok(gatesWhileMoving,'both gates are shut for the whole trip');ok(py&&monotone,'rider rides with the floor and the car only goes one way');
ok(DH.gp[1]===1&&DH.gp[0]===0,'only the south gate is open at the bottom');
// a rider cannot step off a moving car: surface under the strips is null
reset();PL.z=6.2;dhRide();run(3.2);ok(DH.st==='moving'&&dhH(11,5.2)===null&&dhH(11,7.2)===null,'mid-trip the strips are closed');
// calls from the other end
reset();PL.y=-11;PL.z=12;ok(/bell/.test(dhCall(1)),'call from the landing returns the bell message');
run(40);ok(DH.floor===1&&DH.st==='idle','the empty car goes to the caller');ok(dhCall(1)==='The lift is here.','calling a car that is here answers so');
// calls while moving are queued, not lost
reset();dhRide();run(3);const m=dhCall(0);ok(DH.st==='moving'||DH.st==='closing','still moving when called');run(80);ok(DH.floor===0&&DH.st==='idle','a queued call brings it back: '+DH.floor);
// walk in
reset();PL.z=2.6;DH.floor=0;dhBoard(0);run(.3);ok(DH.walk&&PL.z>2.6&&PL.z<5.7,'E on the jetty walks the player in first');run(60);ok(DH.floor===1&&DH.st==='idle','then rides down');
// keeper hours and talk
global.fiHour=()=>12;reset();run(.1);ok(DH.keeper===1,'liftman present at noon');ok(/gate|weights|catch|bell/.test(dhTalk()),'liftman talks');
global.fiHour=()=>23;run(.1);ok(DH.keeper===0&&/night/.test(dhTalk()),'liftman off duty at night');global.fiHour=()=>12;
// quay haul cycle: down empty, up with the catch, hook called
reset();FI.quay=1;PL.x=0;PL.z=-20;let hooked=0;DH.hook.onHaul=n=>hooked+=n;run(14.2);ok(DH.st!=='idle','after 14 s at the top the quay cycle sends the car down');
let g=0;while(!DH.hauled&&g++<4000)dhTick(.05);run(15);ok(DH.hauled>0&&hooked===DH.hauled,'it hauled the catch up: '+DH.hauled+' baskets, hook saw '+hooked);
// real people (hoistcarry) switch the decoration off
reset();FI.quay=1;PL.x=0;PL.z=-20;global.CH={real:true};run(40);ok(DH.st==='idle'&&DH.floor===0&&DH.hauled===0,'CH.real: no decorative cycle');
// the old CH facade drives the new lift
reset();global.CH=require('./cliffhoist.js');CH.real=true;PL.x=0;PL.z=-20;ok(CH.atEnd(0)&&!CH.atEnd(-11)&&!CH.onPlat()&&CH.goal===null,'facade: at the top, idle');
CH.goal=-11;let steps=0;while(!CH.atEnd(-11)&&steps++<2000)CH.step(.1);ok(CH.atEnd(-11)&&CH.y===-11,'facade: CH.goal=-11 sends the lift down ('+steps+' steps)');
CH.goal=0;steps=0;while(!CH.atEnd(0)&&steps++<2000)CH.step(.1);ok(CH.atEnd(0),'facade: CH.goal=0 brings it up');
console.log(bad?bad+' FAILED':'all passed');process.exit(bad?1:0);
