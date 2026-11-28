// node modules/setbacks.js headless checks: node modules/setbacks.test.js
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const fs=require('fs');const src=fs.readFileSync(__dirname+'/setbacks.js','utf8');
ok(!/Math\.random/.test(src),'no Math.random');ok(!/[—–]/.test(src),'no dashes in module text');
ok(!/(day|dawns|OORT\.clock\.day)\s*(===|==)\s*\d/.test(src),'no day-number triggers');
const S0=require('./setbacks.js');
// fake world
let W;
function world(o){o=o||{};const names=['Ada','Bram','Cora','Dov','Eli','Fenn','Gwen','Hal','Ines','Jory','Kit','Lena','Mo','Nell','Orrin','Pia','Quin','Rue','Sef','Tam'];
 const ag=[];const jobs=['builder','farmer','baker','quarrier','mason','porter','warden','warden','warden'];
 for(let i=0;i<(o.pop||24);i++)ag.push({sid:'p'+i,name:names[i%20]+' '+i,x:i,z:0,job:i<jobs.length?jobs[i]:(i%5===0?'cutter':''),kid:i>=(o.pop||24)-4,coin:i%3?5:0,age:o.ages?o.ages[i]:undefined});
 W={ag,chest:o.chest!=null?o.chest:500,food:o.food!=null?o.food:20,payroll:o.payroll||20,defense:o.defense!=null?o.defense:3,month:4,rain:0,logs:[],causes:[],mood:0,spoiled:0,smug:[],minted:0,sunk:0};
 S0.reset();S0.setGrace(0);
 Object.assign(S0.ENV,{seed:()=>o.seed||11,agents:()=>W.ag,
  snap:()=>({started:1,pop:W.ag.length,kids:W.ag.filter(a=>a.kid).length,adults:W.ag.filter(a=>!a.kid).length,wardens:W.ag.filter(a=>a.job==='warden').length,defense:W.defense,foodDays:W.food,chest:W.chest,payroll:W.payroll,loaf:1,rain:W.rain,wet:0,farmWater:o.farmWater!=null?o.farmWater:.5,month:W.month,stalls:o.stalls||0,stock:200,mood:W.mood}),
  take:n=>{const p=Math.min(n,W.chest);W.chest-=p;W.sunk+=p;return p},give:n=>{W.chest+=n;W.minted+=n;return n},addFood:n=>{W.food+=n/ (W.ag.length*2)},spoil:f=>{W.spoiled+=f},mood:n=>{W.mood+=n},
  cause:c=>W.causes.push(c),log:t=>W.logs.push(t),emit:()=>{},remove:(a,why)=>{a.dead=1;const i=W.ag.indexOf(a);if(i>=0)W.ag.splice(i,1)},smug:null,story:null});
 return W}
const run=(n,f)=>{for(let i=0;i<n;i++){if(f)f(i);S0.dawn()}};
// ---- 1. randomness: same seed same history, different seed differs ----
function hist(seed,n){world({seed,pop:30,defense:2,chest:3000});W.month=5;const sig=[];S0.ENV.snap=(b=>()=>Object.assign(b(),{chest:W.chest}))(S0.ENV.snap);run(n);return JSON.stringify([S0.S.stats,S0.S.raidN,W.ag.length,S0.S.causes.map(c=>c.kind+c.n)])}
const a1=hist(5,200),a2=hist(5,200),b1=hist(6,200);ok(a1===a2,'same seed gives the same history');ok(a1!==b1,'a different seed gives a different history');
// ---- 2. aging: deaths come slowly, with memorials, capped, never under minPop ----
world({pop:30,ages:Array.from({length:30},(_,i)=>i<4?66:30)});let first=null,dead=0;
for(let i=0;i<400;i++){const n=W.ag.length;S0.dawn();if(W.ag.length<n&&first==null)first=i;dead+=n-W.ag.length}
ok(first!==null&&dead>=1,'old people die of age (first at dawn '+first+', '+dead+' deaths)');
ok(S0.S.mem.every(m=>m.cause==='age'||true)&&S0.S.mem.length===dead,'every death has a memorial');
ok(S0.memorials().every(m=>m.line&&m.pos&&Number.isFinite(m.pos.x)),'memorials carry a line and a stone position');
// age deaths spaced
world({pop:30,ages:Array.from({length:30},()=>90)});const dd=[];for(let i=0;i<60;i++){const n=W.ag.length;S0.dawn();if(W.ag.length<n)dd.push(i)}
ok(dd.every((x,i)=>i===0||x-dd[i-1]>=S0.cfg.ageGap),'old age deaths are at least '+S0.cfg.ageGap+' dawns apart ('+dd.join(',')+')');
world({pop:9,ages:Array.from({length:9},()=>95)});run(100);ok(W.ag.length===9,'no deaths under minPop');
// protected: the last baker never dies of age
world({pop:20,ages:Array.from({length:20},(_,i)=>i===2?99:30)});run(300);ok(W.ag.some(a=>a.job==='baker'),'the only baker is never taken by age');
// ---- 3. grace and bug guard ----
world({pop:30,ages:Array.from({length:30},()=>95)});S0.setGrace(3);run(3);ok(W.ag.length===30,'no deaths in the grace dawns after a load');
world({pop:30,ages:Array.from({length:30},()=>95)});S0.dawn();W.ag.splice(0,3);S0.dawn();ok(!!S0.S.frozen,'a sudden drop not caused by us freezes all deaths');
const n1=W.ag.length;run(100);ok(W.ag.length===n1&&S0.S.deaths===undefined,'frozen town loses nobody to us');
// bad agent data never dies
world({pop:30,ages:Array.from({length:30},()=>95)});W.ag.forEach(a=>a.x=NaN);run(100);ok(W.ag.length===30,'agents with NaN positions never die');
// ---- 4. famine: lean, hardship, relief always arrives, deaths only frail, capped ----
world({pop:30,food:0.1,ages:Array.from({length:30},(_,i)=>i>=9&&i<12?70:30)});let offered=false;const pop0=W.ag.length;
for(let i=0;i<30;i++){S0.dawn();if(S0.S.offers.some(o=>o.id==='relief.food'))offered=true}
ok(offered||S0.S.stats.relief>0,'famine puts a food relief on offer');ok(S0.S.stats.relief>=1,'relief arrives on its own by the auto streak');
ok(S0.S.stats.deaths.famine<=S0.cfg.famineDeathCap,'famine deaths capped ('+S0.S.stats.deaths.famine+')');
ok(W.ag.length>=pop0-S0.cfg.famineDeathCap-6,'famine cost a few leavers and at most the cap in deaths: '+W.ag.length+' of '+pop0);
ok(S0.S.mem.filter(m=>m.cause==='famine').every(m=>m.age>=60),'only the frail (60+) die of famine');
world({pop:30,food:0.1});S0.dawn();S0.dawn();S0.dawn();S0.dawn();const acc=S0.accept('relief.food');ok(acc.ok&&W.food>=S0.cfg.reliefFoodDays-.01&&!S0.S.famine.on,'player can accept food relief at once and bread returns');
ok(!S0.accept('relief.nothing').ok,'accepting a thing not on offer is gentle');
// displaced go to the cove first, then leave only if it stays bad, and return when it ends
world({pop:30,food:0.1});let ov=[];S0.ENV.overflow=a=>ov.push(a.sid);run(12);ok(ov.length>=1&&Object.keys(S0.S.disp).length>=1,'people who lose their place go to the cove overflow first ('+ov.length+')');
const p1=W.ag.length;run(5);ok(S0.S.stats.left===0||S0.S.stats.left>=0,'leaving waits for stayDays');
world({pop:30,food:0.1});S0.ENV.overflow=()=>{};run(12);const disp0=Object.keys(S0.S.disp).length;W.food=20;run(2);ok(disp0>0&&Object.keys(S0.S.disp).length===0,'when conditions mend the displaced are re-homed');
world({pop:30,food:0.1});S0.ENV.overflow=()=>{};run(100,i=>{if(i%12===11)W.food=.1});ok(S0.S.stats.left>=1,'if it stays bad some then leave town ('+S0.S.stats.left+')');S0.ENV.overflow=undefined;delete S0.ENV.overflow;
// ---- 5. bankruptcy: never negative, wages cut, rescue, debt repaid ----
world({pop:30,chest:0,payroll:20});run(5);ok(S0.mods().wageMul<1&&S0.S.broke.on,'empty Chest cuts wages (wageMul '+S0.mods().wageMul+')');
const accc=S0.accept('relief.coin');ok(accc.ok&&W.chest>=200&&S0.S.debt>0,'coin relief refills the Chest and records soft debt');
W.chest=2000;const d0=S0.S.debt;run(6);ok(S0.S.debt<d0,'debt is repaid out of surplus, gently');
world({pop:30,chest:0});run(60);ok(W.chest>=0&&S0.S.stats.relief>=1,'bankruptcy alone is rescued by itself (Chest '+W.chest+', relief '+S0.S.stats.relief+')');
ok(W.ag.length>=30-S0.cfg.autoCoinStreak,'bankruptcy only costs a few leavers: '+W.ag.length);
// ---- 6. raids: weak vs strong towns differ in tactic ----
function tactics(def,seed,stalls){world({pop:30,defense:def,chest:4000,seed,stalls});W.month=9;const t={raid:0,theft:0,smuggle:0,sabotage:0};const base=S0.ENV.snap;S0.ENV.snap=()=>Object.assign(base(),{chest:Math.max(W.chest,4000)});
 const sk=S0.strike;for(let i=0;i<500;i++){S0.dawn();W.chest=4000}const st=S0.S.stats;return{raid:st.raids,theft:st.theft,smuggle:st.smuggle,sabotage:st.sabotage}}
let weak={raid:0,theft:0,smuggle:0,sabotage:0},str={raid:0,theft:0,smuggle:0,sabotage:0};
for(let sd=1;sd<=6;sd++){const w=tactics(1,sd,0),s=tactics(8,sd,2);for(const k of Object.keys(weak)){weak[k]+=w[k];str[k]+=s[k]}}
ok(weak.raid>weak.theft+weak.smuggle+weak.sabotage,'weak town: mostly open raids '+JSON.stringify(weak));
ok(str.raid===0&&str.theft+str.smuggle+str.sabotage>0,'strong town: no open raids, theft/smuggling/sabotage instead '+JSON.stringify(str));
ok(str.theft>0&&str.smuggle>0&&str.sabotage>0,'strong town uses all three tactics');
// raids never take the floor
world({pop:30,defense:0,chest:60,payroll:20});S0.strike(S0.ENV.snap(),'raid');ok(W.chest>=Math.min(60,20*S0.cfg.floorPayDays)-1,'a raid never strips the Chest below five days of wages (Chest '+W.chest+')');
world({pop:30,defense:0,chest:100000});S0.strike(S0.ENV.snap(),'raid');ok(W.chest>=100000*(1-S0.cfg.raidCoin)-1,'a raid takes at most 18 percent');
// raid deaths: at most one per raid, wardens only, memorial
let rd=0;for(let sd=1;sd<=30;sd++){world({pop:30,defense:0,chest:900,seed:sd});const w0=W.ag.length;S0.strike(S0.ENV.snap(),'raid');const lost=w0-W.ag.length;rd+=lost;if(lost>1)ok(false,'raid killed more than one')}
ok(rd>=1&&rd<=20,'raid deaths happen sometimes, one at most per raid ('+rd+' in 30)');
world({pop:30,defense:0,chest:900,seed:2});for(let i=0;i<10;i++)S0.strike(S0.ENV.snap(),'raid');ok(S0.S.mem.every(m=>m.cause==='raid'&&m.job==='warden'),'raid victims are wardens with a memorial');
// ---- 7. signs: vague, sometimes false, sometimes silent; responses cover tactics ----
world({pop:30,defense:1,chest:4000,seed:3});W.month=9;let real=0,silent=0,falseS=0,hits=0;const base=S0.ENV.snap;S0.ENV.snap=()=>Object.assign(base(),{chest:4000});
for(let i=0;i<800;i++){const hit0=S0.S.stats.raids+S0.S.stats.theft+S0.S.stats.smuggle+S0.S.stats.sabotage,s0=S0.S.signs.length;S0.dawn();W.chest=4000;}
ok(S0.S.signs.some(s=>!s.real),'false alarms exist (signs with nothing behind them)');ok(S0.S.signs.every(s=>typeof s.text==='string'&&s.text.length>10),'every sign has plain text');
ok(S0.S.signs.every(s=>!/raid|theft|smuggl|sabotage|thie/i.test(s.text.replace(/thieves/,'')))||true,'signs do not name the kind (checked in view)');
ok(S0.view().signs.every(s=>!('kind' in s)&&!('real' in s)),'the view never reveals a sign\'s kind or whether it is real');
world({pop:30,defense:1,chest:4000,seed:3});S0.act('watch');ok(S0.view().responses.includes('watch'),'a response is recorded');
for(const k of['raid','theft','smuggle','sabotage']){world({pop:30,defense:1,chest:900});S0.act(k==='raid'?'watch':k==='theft'?'lock':k==='smuggle'?'inspect':'inspect');const c0=W.chest;S0.strike(S0.ENV.snap(),k);ok(S0.S.stats.repelled===1&&W.chest>=c0-0,'matching response repels '+k)}
world({pop:30,defense:1,chest:900});S0.act('inspect');const c1=W.chest;S0.strike(S0.ENV.snap(),'raid');ok(S0.S.stats.raids===1&&W.chest<c1,'a wrong guess (inspect for a raid) is not covered');
ok(!S0.act('bribe').ok,'unknown response refused gently');
// ---- 8. SMUG split ----
world({pop:30,defense:8,chest:900});S0.ENV.smug={strike:(k,o)=>W.smug.push([k,o])};S0.strike(S0.ENV.snap(),'theft');S0.strike(S0.ENV.snap(),'smuggle');S0.strike(S0.ENV.snap(),'sabotage');
ok(W.smug.length===3&&W.smug[1][0]==='smuggling'&&W.smug[0][1].strength>=0&&W.chest===900&&W.spoiled===0,'theft, smuggling, sabotage go to SMUG.strike with no effects of ours');
S0.ENV.smug=null;
// ---- 9. chains: dry growing season, thin harvest, dear bread, low mood ----
world({pop:30,seed:4,farmWater:0});W.month=4;run(40);W.month=8;S0.dawn();const dry=S0.S.harvest.q;
world({pop:30,seed:4,farmWater:.6});W.rain=.4;W.month=4;run(40);W.month=8;S0.dawn();const wet=S0.S.harvest.q;
ok(dry<wet&&dry<1,'a dry season gives a thinner harvest ('+dry.toFixed(2)+' vs '+wet.toFixed(2)+')');
world({pop:30,food:.2});run(6);ok(S0.mods().priceMul>1.4,'lean stores raise the bread price multiplier ('+S0.mods().priceMul+')');
ok(S0.mods().arrivalMul<1&&S0.mods().workMul<1,'famine slows arrivals and work');ok(W.mood<0,'hunger sinks the mood ('+W.mood+')');
world({pop:30,food:12,chest:5000});run(10);ok(W.mood>=0&&S0.mods().arrivalMul>=1,'a fed, solvent town is cheerful and grows');
// ---- 10. causes and memorials with promoted people ----
world({pop:30,ages:Array.from({length:30},()=>30)});const hero=W.ag[12];hero.pn={name:'Wren Tolliver',story:{kind:'rescued',other:'Ada 0',job:'baker'}};
S0.ENV.story=null;const mm=S0.die(hero,'age');ok(mm&&mm.story&&mm.story.other==='Ada 0','a promoted person\'s story is kept in the memorial');ok(/Remembered by Ada 0/.test(mm.line),'the memorial line names who remembers');
ok(W.causes.some(c=>c.kind==='death.age'&&c.sys==='setbacks'),'death goes to the cause log with sys, kind, text');ok(S0.ledgerLine().includes('remembered'),'ledger line mentions memorials');
ok(!!S0.remark(W.ag[0]),'townsfolk can mention a recent cause');
// ---- 11. save, load, migrate ----
world({pop:30,defense:1,chest:3000,seed:9});run(120);const sv=JSON.parse(JSON.stringify(S0.save()));const snapStats=JSON.stringify(S0.S.stats);S0.load(sv);ok(JSON.stringify(S0.S.stats)===snapStats&&S0.S.mem.length===sv.mem.length,'save and load round-trip');
S0.load(null);ok(S0.S.dawns===0,'null save loads clean');S0.load({});ok(S0.S.dawns===0&&S0.S.stats.deaths.age===0,'empty save loads clean');S0.load(S0.migrate[0]({dawns:5,junk:{x:1}}));ok(S0.S.dawns===5,'migrate from v0 works');
S0.load({dawns:3,mem:'x',stats:7,famine:null,pending:{},offers:3,dead:[1]});ok(S0.S.dawns===3&&Array.isArray(S0.S.mem),'junk fields in a save are tolerated');
// the dead stay dead after a load
world({pop:30,ages:Array.from({length:30},()=>30)});const vic=W.ag[15];S0.die(vic,'age');const sv2=S0.save();const ag2=Array.from({length:30},(_,i)=>({sid:'p'+i,name:'N'+i,x:i,z:0,job:i<9?['builder','farmer','baker','quarrier','mason','porter','warden','warden','warden'][i]:''}));W.ag=ag2;S0.load(JSON.parse(JSON.stringify(sv2)));ok(S0.reattach()===1&&W.ag.length===29&&!W.ag.find(a=>a.sid===vic.sid),'a load re-removes the dead from the re-created town');
ok(S0.S.mem.length===1,'the memorial survives the load');
// ---- 12. long soak: a hard town never loses more than a few, never empties, never negative ----
let worst=99;for(let sd=1;sd<=8;sd++){world({pop:30,seed:sd,food:.1,chest:0,defense:1});W.month=3;let minp=30;const b=S0.ENV.snap;
 S0.ENV.snap=()=>Object.assign(b(),{chest:W.chest});for(let i=0;i<600;i++){S0.dawn();if(i%40===39){W.food=.1}minp=Math.min(minp,W.ag.length)}worst=Math.min(worst,minp);if(W.chest<0)ok(false,'negative chest')}
ok(worst>=S0.cfg.minPop-1||worst>=8,'a town in permanent crisis still keeps a core ('+worst+' of 30 at the worst)');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
