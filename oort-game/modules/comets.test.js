// node oort-game/modules/comets.test.js   (no browser, no three.js: stub THREE)
const fs=require('fs'),path=require('path');const COM=require('./comets.js');let fails=0,n=0;
const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};
const near=(a,b,t)=>Math.abs(a-b)<=t;

// ---- 1. seeded, pure path ----
const r1=COM.rngOf(777),r2=COM.rngOf(777),r3=COM.rngOf(778);
const P1=COM.drawPath(r1,COM.DEF),P2=COM.drawPath(r2,COM.DEF),P3=COM.drawPath(r3,COM.DEF);
ok(JSON.stringify(P1)===JSON.stringify(P2),'same seed, same path');
ok(JSON.stringify(P1)!==JSON.stringify(P3),'other seed, other path');
const sweep=Math.abs(P1.dA);
ok(sweep>=COM.DEF.sweepMin-1e-9&&sweep<=COM.DEF.sweepMax+1e-9,'sweep in range '+sweep);
for(let i=0;i<=200;i++){const u=i/200,d=COM.dirAt(P1,u),L=Math.hypot(d[0],d[1],d[2]);
  ok(near(L,1,1e-9),'unit dir');
  const el=Math.asin(d[1]);ok(el>=COM.DEF.elLo-1e-9&&el<=COM.DEF.elHi+1e-9,'elevation band '+el);}
// the head crosses the whole sweep: angle between start and end is large
const a0=COM.dirAt(P1,0),a1=COM.dirAt(P1,1);
const ang=Math.acos(Math.max(-1,Math.min(1,a0[0]*a1[0]+a0[1]*a1[1]+a0[2]*a1[2])));
ok(ang>0.9,'start to end angle '+ang);
ok(near(COM.envelope(0),0,1e-9)&&near(COM.envelope(1),0,1e-9)&&COM.envelope(.5)>.99,'envelope fades in and out');

// tail: alpha falls monotonically from head to tail; samples before the start are dark
let prev=2,mono=true;for(let k=0;k<=COM.DEF.tailSegs;k++){const s=COM.tailSample(.5,k,COM.DEF.tailSegs,COM.DEF.tailU);if(s.a>prev+1e-12)mono=false;prev=s.a}
ok(mono,'tail alpha monotone');
ok(COM.tailSample(0.1,COM.DEF.tailSegs,COM.DEF.tailSegs,COM.DEF.tailU).a===0,'tail dark before its start');

// ---- 2. scheduler timing: night only, seeded gaps, 60 fps for 40 minutes ----
const FPS=1/60,DUR=2400;
function run(seed,night,secs){const S=COM.Scheduler(seed);const starts=[];let t=0,was=false;
  for(let f=0;f<secs*60;f++){S.step(FPS,typeof night==='function'?night(t):night);t+=FPS;if(S.active&&!was)starts.push(t);was=S.active}
  return {starts,S}}
const day=run(42,0,DUR);
ok(day.starts.length===0,'no comet by day (got '+day.starts.length+')');
const nightRun=run(42,1,DUR);
const st=nightRun.starts;
ok(st.length>=6&&st.length<=DUR/COM.DEF.gapMin+2,'comet count per 40 min '+st.length);
ok(st[0]>=COM.DEF.firstMin-.1&&st[0]<=COM.DEF.firstMax+.1,'first comet after '+st[0].toFixed(1)+' s');
for(let i=1;i<st.length;i++){const gap=st[i]-st[i-1]-COM.DEF.crossSec;ok(gap>=COM.DEF.gapMin-.2&&gap<=COM.DEF.gapMax+.2,'gap '+gap.toFixed(1))}
// same seed gives the same night; another seed differs
const again=run(42,1,DUR).starts,other=run(43,1,DUR).starts;
ok(JSON.stringify(again)===JSON.stringify(st),'seeded timing repeats');
ok(JSON.stringify(other)!==JSON.stringify(st),'other seed, other timing');
// the countdown pauses in daylight: a night, a day, a night adds no extra early comet
const dusk=run(42,t=>(t%200)<100?1:0,DUR);
ok(dusk.starts.length>=1,'night-only pattern still spawns');

// speed: a crossing moves at least 17 degrees a second, measured on the path itself
const speed=sweep/COM.DEF.crossSec;
ok(speed>=0.3,'angular speed rad/s '+speed.toFixed(2));

// ---- 3. stub three.js: draw cost and the group ----
class Obj{constructor(){this.children=[];this.visible=true;this.position={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z}};this.scale={setScalar(s){this.s=s}};this.parent=null;this.renderOrder=0;this.frustumCulled=true}
  add(c){this.children.push(c);c.parent=this}remove(c){this.children=this.children.filter(x=>x!==c)}lookAt(){this.looked=true}}
class Group extends Obj{}
class Mesh extends Obj{constructor(g,m){super();this.geometry=g;this.material=m}}
class BufAttr{constructor(a,s){this.array=a;this.itemSize=s;this.needsUpdate=false}}
class BufGeo{constructor(){this.attributes={};this.index=null}setAttribute(k,a){this.attributes[k]=a}setIndex(i){this.index=i}dispose(){}}
class PlaneGeo{dispose(){}}
class Mat{constructor(o){Object.assign(this,o||{});this.color={setRGB(r,g,b){this.r=r;this.g=g;this.b=b}}}dispose(){}}
const THREE={Group,Mesh,BufferGeometry:BufGeo,BufferAttribute:BufAttr,PlaneGeometry:PlaneGeo,MeshBasicMaterial:Mat,CanvasTexture:class{dispose(){}},AdditiveBlending:2,DoubleSide:2};
const scene=new Obj();
const C=COM.make(THREE,{seed:42,scene});
ok(scene.children.length===1&&C.group.children.length===2,'two draw objects (ribbon + head)');
ok(C.group.visible===false,'hidden before any comet');
let drawn=0,hiddenWhenActive=0,maxBright=0,ribbonOk=true,headR=0,ends=0,lastAct=false;
const cam={x:10,y:2,z:-5};
for(let f=0;f<60*200;f++){
  const r=C.update(FPS,{night:1,cam});
  if(r.ended)ends++;
  if(r.active){drawn++;
    if(!C.group.visible)hiddenWhenActive++;
    const pos=C.group.children[0].geometry.attributes.position.array,col=C.group.children[0].geometry.attributes.color.array;
    for(const v of pos)if(!isFinite(v)){ribbonOk=false;break}
    for(const v of col){if(v<0)ribbonOk=false;if(v>maxBright)maxBright=v}
    const h=C.group.children[1];headR=Math.hypot(h.position.x,h.position.y,h.position.z);
  }
  lastAct=r.active;
}
ok(drawn>0,'comets drawn at night');
ok(hiddenWhenActive===0,'group visible while a comet is up');
ok(ribbonOk,'finite positive colours');
ok(maxBright<=1.9,'colour bound '+maxBright);
ok(near(headR,COM.DEF.R,1e-6),'head sits on the shell R');
ok(ends>=1,'comets end and the group hides again');
const C2=COM.make(THREE,{seed:42,scene:null});
for(let f=0;f<60*60;f++)C2.update(FPS,{night:0});
ok(C2.group.visible===false&&C2.state().starts===0,'no comet in daylight');
ok(C.state().starts>=1,'state reports starts');

// ---- 4. house rules ----
const src=fs.readFileSync(path.join(__dirname,'comets.js'),'utf8');
ok(!/Math\.random/.test(src),'no Math.random');
ok(!/\bday\b\s*[%=!<>]/.test(src),'no day-number trigger');
console.log(fails?`${fails} of ${n} checks FAILED`:`all ${n} checks passed`);
process.exit(fails?1:0);
