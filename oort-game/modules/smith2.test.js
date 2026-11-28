// node smith2.test.js : headless stub world; checks the smithy, quest, chest, steel tools, sharpening, charcoal 2 and save/load
const vm=require('vm'),fs=require('fs');let bad=0;const ok=(c,m)=>{if(!c){console.log('FAIL',m);bad++}else console.log('ok',m)};
function world(seed){
 const H={on:[],handlers:{},filters:{},saves:{}};let s=seed;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
 const g={console,Math,Object,JSON,Array,PI:Math.PI,day:0,fast:true,log(){},tone(){},DR:1,DAY:300,work:true,nowT:0,PL:{x:0,z:0},lots:Object.assign([],{seeded:1}),MY:{x:20,z:0},
  hAt:()=>0,route:()=>[],fmtC:n=>n+'',put(){},
  OORT:{on:(n,k,f,o)=>(H.on.push({n,k,f,o}),0),handle:(n,k,f)=>{H.handlers[k]=f},filter:(n,k,f)=>{H.filters[n]=f},sub(){},rng:()=>rnd,emit(){},
   apply:(n,v,a)=>H.filters[n]?H.filters[n](v,a):v,first:(n,a,dt)=>H.handlers['smith2']?H.handlers['smith2'](a,dt):undefined,save:{register:(k,o)=>H.saves[k]=o}},
  ST:{ashlar:20000,beam:500,rough:500,log:200},agents:[],TLINE:{quarrier:['pick',120,36,'quarry'],mason:['chisel',80,24,'yard']},
  OC:{LIFE:[20,40,80]},OR:{bl:{state:3},bars:0,char:0,use:3,P:{bar:3.4,char:.5},clamp:{built:1,x:0,z:0},owed:{logs:0}}};
 const pays=[];g.pay=(f,t,a)=>{f.v-=a;t.v+=a;pays.push(a)};g.sink=()=>{};
 const till=()=>({v:5000});g.EC={chest:{v:1e6},hearth:{v:1e6},player:{v:1e5},P:{brick:.5,beam:2,rough:.4},till:{yard:till(),sawpit:till(),quarry:till(),bakery:till(),bloom:till(),char:till()}};
 g.SM={x:0,z:0,arrived:1,built:1,pat:{quarrier:1,mason:1},made:5,a:{x:0,z:0,v:0,st:'idle'}};
 g.smNext=()=>null;g.smTick=()=>{};g.jTick=()=>{};
 for(let i=0;i<220;i++)g.agents.push({job:i%2?'quarrier':'mason',tier:1,wd:0,x:2.6,z:1.6,path:[],st:'idle',t:0});
 const ctx=vm.createContext(g);vm.runInContext(fs.readFileSync(__dirname+'/smith2.js','utf8').replace(/^if\(typeof module.*$/m,'')+';this.SMX=SMX;this.sxDawn=sxDawn;this.sxQueue=sxQueue;this.SC=SC;this.getSX=()=>SX;',ctx);
 return{g,H,ctx,pays};}
function run(seed,days){const w=world(seed),g=w.g;let log=[];
 for(let d=0;d<days;d++){g.day=d;g.OR.bars+=3;g.OR.char+=6;g.ctx;w.ctx.sxDawn();const S=w.ctx.getSX();
  if(S&&S.q.stage===1&&d%7===3)w.ctx.SMX.bringStone();
  if(w.ctx.SMX.canSit())w.ctx.SMX.sitFiring();
  if(S&&S.open){w.ctx.SMX.patternOptions().forEach(j=>w.ctx.SMX.buyPattern(j))}
  g.agents.forEach(a=>a.wd=(a.wd||0)+1);w.ctx.sxQueue();for(const a of g.agents)if(a.sharp){g.agents.forEach(b=>0);a.st='sharpen';w.H.handlers.smith2(a)}
  if(S)for(const a of g.agents.filter(a=>a.job==='quarrier'&&(a.tier|0)<2&&g.SM.pat.quarrier>=2&&g.agents.filter(b=>b.tier===2).length<4&&S.steel>=1)){a.tier=2;break}
  if(S&&(S.steel<0||g.OR.bars<0||g.OR.char<0))log.push('neg@'+d)}
 return{w,S:w.ctx.getSX(),log}}
for(const seed of [1,2,3]){const r=run(seed,120),S=r.S;
 ok(S.sm.state===3,'seed '+seed+': smithy raised');ok(S.shed.state===3&&S.q.stage===4,'seed '+seed+': quest done, steel open (stage '+S.q.stage+')');
 ok(S.made.steel>=5,'seed '+seed+': steel made '+S.made.steel);ok(!r.log.length,'no negatives');ok(S.sharpened>0,'sharpened '+S.sharpened);
 ok(r.w.g.SM.pat.quarrier===2,'steel pattern bought');ok(r.w.g.agents.some(a=>a.tier===2),'a steel tool issued');ok(S.q.trowel===2,'trowel for sitting through it')}
const a=run(7,120).S,b=run(7,120).S;ok(JSON.stringify(a)===JSON.stringify(b),'same seed, same result');
// gate: no steel without the Bloomery or below pop 180
{const w=world(4);w.g.OR.bl.state=2;for(let d=0;d<60;d++){w.g.day=d;w.g.OR.bars+=3;w.g.OR.char+=6;w.ctx.sxDawn()}ok(w.ctx.getSX().q.stage===0&&!w.ctx.SMX.steelGate(),'no Bloomery, no steel')}
{const w=world(5);w.g.agents.length=100;for(let d=0;d<60;d++){w.g.day=d;w.g.OR.bars+=3;w.g.OR.char+=6;w.ctx.sxDawn()}ok(w.ctx.getSX().q.stage===0,'pop 100: quest waits')}
// clamp 2 opens when charcoal is short
{const w=world(6);for(let d=0;d<30;d++){w.g.day=d;w.g.OR.char=0;w.g.agents[0].collier=1;w.g.agents[0].job='cutter';w.ctx.sxDawn()}ok(w.ctx.getSX().clamp2.built===1,'second clamp when charcoal is short')}
// save and load
{const r=run(8,60),w=r.w,d=JSON.parse(JSON.stringify(w.H.saves.smith2.save()));w.H.saves.smith2.load(d);ok(w.ctx.getSX().q.stage===r.S.q.stage,'save/load round trip')}
process.exit(bad)
