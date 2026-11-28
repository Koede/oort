// Node checks for modules/pads.js (pure core). Run: node oort-game/modules/pads.test.js
const P=require('./pads.js');
let n=0,bad=0;
function ok(c,msg){n++;if(!c){bad++;console.log('FAIL',msg)}}
const pad=(axes,pressed)=>({axes,buttons:Array.from({length:16},(_,i)=>({pressed:!!(pressed&&pressed.includes(i)),value:pressed&&pressed.includes(i)?1:0}))});
const B=P.B;

// dead zone: small drift is zero, full deflection is 1, sign kept
ok(P.dz(0.1)===0&&P.dz(-0.1)===0,'stick drift inside 0.18 is ignored');
ok(Math.abs(P.dz(1)-1)<1e-9&&Math.abs(P.dz(-1)+1)<1e-9,'full deflection reaches ±1');
ok(P.dz(0.5)>0&&P.dz(-0.5)<0,'sign kept');

// no pad -> zero, no presses
const z=P.step({},null);
ok(z.mx===0&&z.my===0&&z.taps.length===0&&Object.keys(z.holds).length===0,'no gamepad does nothing');

// left stick walks; magnitude clamped to 1 (diagonal full push)
const d=P.read(pad([1,1],[]));
ok(Math.hypot(d.mx,d.my)<=1.0000001,'diagonal walk is clamped to length 1');
ok(d.mx>0&&d.my>0,'stick right/down gives mx>0, my>0 (joy.y positive is backwards)');

// d-pad walks when the stick is still: up = forward = my negative
const up=P.read(pad([0,0],[B.UP]));
ok(up.my<0&&up.mx===0,'d-pad up is forward (my negative)');
const rt=P.read(pad([0,0],[B.RIGHT]));
ok(rt.mx>0,'d-pad right is right');

// stick beats d-pad
const both=P.read(pad([0.9,0],[B.LEFT]));
ok(both.mx>0,'a pushed stick overrides the d-pad');

// right stick is look
const r=P.read(pad([0,0,0.8,-0.5],[]));
ok(r.rx>0&&r.ry<0,'right stick gives rx and ry');
const l1=P.look(0,0,1,0,0.1),l2=P.look(0,0,-1,0,0.1);
ok(l1.yaw<0&&l2.yaw>0,'pushing right turns the view right (yaw decreases, as in base.html touch look)');
const big=P.look(0,0,1,0,5);
ok(Math.abs(big.yaw)<=P.LOOK*0.1+1e-9,'a long frame is capped at 0.1 s of look');
const pitchHi=P.look(0,1.44,0,-1,1);
ok(pitchHi.pitch<=1.45,'pitch stays within ±1.45');

// buttons: hold and tap
let s=P.step({},pad([0,0],[B.A]));
ok(s.holds.Space===1,'A press holds Space (jump)');
ok(s.taps.length===0,'a hold is not a tap');
const s2=P.step(s.on,pad([0,0],[B.A]));
ok(!s2.holds.Space&&s2.holds.Space===undefined,'a held button is not re-sent every frame');
const s3=P.step(s2.on,pad([0,0],[]));
ok(s3.holds.Space===0,'releasing A releases Space');

// tap fires once per press
let t1=P.step({},pad([0,0],[B.X]));
ok(t1.taps.length===1&&t1.taps[0]==='KeyE','X taps interact (KeyE)');
const t2=P.step(t1.on,pad([0,0],[B.X]));
ok(t2.taps.length===0,'holding X does not tap again');
const t3=P.step(t2.on,pad([0,0],[]));
const t4=P.step(t3.on,pad([0,0],[B.X]));
ok(t4.taps.length===1,'a new press taps again');

// the mapping covers the planned actions, and every code is a real game key
const codes=P.MAP.map(m=>m[1]);
for(const c of['KeyE','KeyL','KeyP','KeyO','KeyM','KeyT','KeyJ','KeyH','Minus','Equal','ShiftLeft','Space'])ok(codes.includes(c),'mapped: '+c);
ok(new Set(codes).size===codes.length,'no two buttons share one code');

// Start opens Settings, Select the minimap, Y the ledger
ok(P.step({},pad([0,0],[B.START])).taps[0]==='KeyO','Start opens Settings');
ok(P.step({},pad([0,0],[B.SELECT])).taps[0]==='KeyM','Select toggles the minimap');
ok(P.step({},pad([0,0],[B.Y])).taps[0]==='KeyL','Y opens the ledger');

// touch buttons: a known list, no duplicate ids, each has a label
const ids=P.TOUCH.map(t=>t.id);
ok(new Set(ids).size===ids.length&&P.TOUCH.every(t=>t.label&&t.code),'touch buttons are complete and unique');
ok(P.touchAction('jump').code==='Space'&&P.touchAction('nope')===null,'touchAction finds by id');

// no dash characters in player-facing labels (house style)
ok(P.TOUCH.every(t=>!/[-–—]/.test(t.label)),'touch labels have no dashes');

// pure: same input gives the same output
const a=JSON.stringify(P.step({KeyE:0},pad([0.5,-0.5],[B.X,B.A])));
const b=JSON.stringify(P.step({KeyE:0},pad([0.5,-0.5],[B.X,B.A])));
ok(a===b,'step is deterministic');

console.log(`pads.test.js: ${n-bad}/${n} checks pass`);
if(bad)process.exitCode=1;
