// ---------- the hamlet start and organic growth of the population (Forest, 26 Nov: start small, one builder, grow) ----------
// A new game is a hamlet: one builder, a quarrier, a mason, a farmer, a baker and a porter, three cottages and one house going up.
// Newcomers arrive at dawn when there is bread and a bed, and take the job the town is shortest of. Seers, merchants, wardens,
// scholars, the Steward and at last the Queen arrive as the town reaches each size, and each arrival starts the building it needs.
const HM={civic:0};
const CIVIC=[[10,'seer'],[11,'seer'],[14,'merchant'],[17,'warden'],[20,'artisan'],[23,'scholar'],[26,'merchant'],[29,'common'],[32,'scholar'],[35,'ruler'],[38,'warden'],[41,'seer'],[44,'artisan'],[48,'queen'],[52,'ruler'],[56,'scholar'],[60,'merchant'],[64,'warden'],[68,'seer']];
// thresholds are expected values only; each world shifts them a little so no two towns grow on the same schedule
CIVIC.forEach((C,i)=>{C[0]+=Math.floor(unit32(WORLD_SEED,'civic',i)*5)-2}); // #58: hash, not the shared stream
const jobN=j=>agents.filter(a=>a.job===j).length,bldN=()=>agents.filter(a=>a.cls==='worker'&&!a.job).length;
function hmKind(homes,r0){const seers=agents.filter(a=>a.cls==='seer').length,pop=agents.length;if(homes||pop<12)return'hall';if(seers>=2&&r0<.35)return'tower';if(pop>=24&&r0<.55)return'dome';return'hall'}
function hmWorker(){const pop=agents.length,b=bldN();
 if(!jobN('cutter')&&ST.beam<200)return'cutter';if(jobN('cutter')&&!jobN('sawyer'))return'sawyer';
 if(ST.bread<pop*2.5&&jobN('farmer')<=jobN('baker'))return'farmer';if(ST.bread<pop*3&&jobN('baker')<Math.ceil(pop/18))return'baker';
 if(ST.ashlar<900&&jobN('mason')*3<=jobN('quarrier')*2+1)return'mason';if(ST.rough<12&&jobN('quarrier')<=jobN('mason')*2)return'quarrier';
 if(jobN('porter')*2<b)return'porter';if(ST.beam<120&&jobN('cutter')<=jobN('sawyer')*2)return'cutter';return b<4+pop/4?null:pickR(()=>OORT.rng('arrivals')(),['quarrier','mason','farmer','cutter'])}
function hmCivic(cls){if(cls==='queen'){const a=addAgent(queen(),73,-6,{sp:1.5});const L=startLot(1,'great',{x:0,z:-196,rot:0});if(L)need(L,0);return a}
 if(cls==='seer'){const ci=agents.filter(a=>a.cls==='seer').length,c=CAVES[ci%CAVES.length],hx=66+ci*3,hz=-9,a=addAgent(person('seer'),73,-6,{cave:c,dep:[.2,.52][ci>>1&1],st:'home',hx,hz,sp:3.1,o:0});
  if(ci===0){const L=startLot(1,'tower',{x:70,z:-17,rot:0});if(L){L.name="Seers' Lodge";need(L,0)}}return a}
 const sp={scholar:1.9,merchant:2.1,artisan:2.3,common:2.2,ruler:1.6,warden:2}[cls]||2;return addAgent(person(cls),73,-6,{sp})}
function hmArrive(){const pop=agents.length;let a,what;const C=CIVIC[HM.civic];
 if(C&&pop>=C[0]){HM.civic++;a=hmCivic(C[1]);what=C[1]==='queen'?'The Queen herself arrives with a small escort, unpaid and without a court as yet. Ground is broken for the Great Diviner Tower on the Crown.':C[1]==='seer'&&agents.filter(x=>x.cls==='seer').length===1?'A seer arrives to read the rivers. The first stones of the Seers\' Lodge are marked out.':null}
 else{const j=hmWorker();a=builder(73,-6);if(j){a.job=j;a.title=j[0].toUpperCase()+j.slice(1)}}
 if(!fast)log(`Day ${day}: ${a.name} comes through the Diviners' Gate to settle`+(a.job?` and works as a ${a.job}.`:a.cls==='worker'?' and joins the builders.':'.')+(what?' '+what:''))}
// how many sites the town can work at once grows with its builders (one site per three builders, at least one)
const hmSites=()=>Math.max(1,Math.ceil(bldN()/2));
// a full output bay stops production (design 2.4): the crew waits by the stack until porters and builders draw it down
function hmFull(a){const J=a.job,s=a.st,pop=agents.length;return J==='quarrier'&&s==='go'&&ST.rough>160||J==='cutter'&&s==='go'&&ST.log>40||J==='farmer'&&s==='go'&&ST.wheat+ST.flour>40+pop*2||J==='baker'&&s==='go'&&ST.bread>200+pop*12}
const hmCap=m=>m?ST.ashlar>2400+agents.length*60:ST.beam>300+agents.length*6;
// the stack in front of each build shows what has really been hauled there (Forest, 26 Nov)
function hmStacks(){for(const L of lots)if(L.active&&!L.done&&L.pB){const nB=Math.min(24,Math.ceil((L.st||0)/15)),nT=Math.min(9,Math.ceil((L.bm||0)/4));if(nB!==L.vB){L.vB=nB;L.pB.forEach((m,i)=>m.visible=i<nB)}if(nT!==L.vT){L.vT=nT;L.pT.forEach((m,i)=>m.visible=i<nT)}}}
