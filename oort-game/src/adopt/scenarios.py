# adopt group: scenarios (modules/scenarios.js). Four new-game starts (Greenledge, Harbour, Ruins, Mill Ford), variant tours, new-game cards.
# Rules kept: everything inside closures, no new top-level names except SCEN and SCW (+ sc* functions, all prefixed), seeded only
# (FNV of world seed, scenario id and stable key), Greenledge keeps the original seed calls so its rnd() stream is unchanged.
# Save section 'scenario' (order 12, after 'world'). ADOPT notes: scenarios.adopt.md in this folder's twin under modules/.
_SC_JS=open('/mnt/project-files/oort-game/modules/scenarios.js',encoding='utf8').read()

# 1. the calendar start comes from the plan: YEAR0 in seasons, weather and festivals reads window.__OORT_Y0 (lazy getter, default 134)
assert s.count('YEAR0:134,')==3,s.count('YEAR0:134,')
s=s.replace('YEAR0:134,','get YEAR0(){return window.__OORT_Y0==null?134:window.__OORT_Y0},')

# 2. new-game cards on the start overlay (a card reloads the page with ?new&scenario=id[&seed=same world])
rep('<button id="go">ENTER THE KINGDOM</button>','<details id="scen" style="margin:10px 0;text-align:left"><summary style="cursor:pointer;opacity:.85">New game: choose a start</summary><div id="scencards" style="display:grid;gap:8px;margin-top:8px"></div></details>\n<button id="go">ENTER THE KINGDOM</button>')

_SC_A=r'''
// ---------- scenarios (modules/scenarios.js + adopt/scenarios.py): the new-game start as seeded data ----------
'''+_SC_JS+r'''
const SCW=(()=>{
 let id='greenledge';try{const v=new URLSearchParams(location.search).get('scenario');if(v&&SCEN.data[v])id=v}catch(e){}
 const resuming=!!OORT.save.resuming;
 let plan,fired={};
 if(resuming){const m=SCEN.migrate(null,WORLD_SEED);plan=m.plan;fired=m.fired}else plan=SCEN.resolve(id,WORLD_SEED);
 window.__OORT_Y0=plan.yearDay-1;
 return{plan,hk:SCEN.hooks(plan,fired),flags:{},events:[],shift:0,ruinN0:0,fresh:!resuming}})();
// new-game cards
try{const box=document.getElementById('scencards');if(box){for(const c of SCEN.list()){const b=document.createElement('button');b.type='button';
  b.style.cssText='text-align:left;padding:8px 10px;border-radius:10px;border:1px solid '+(c.id===SCW.plan.id&&SCW.fresh?'var(--brass,#c79a4b)':'rgba(199,154,75,.35)')+';background:rgba(20,26,60,.55);color:inherit;font:inherit;cursor:pointer';
  b.innerHTML='<b>'+c.name+'</b> <span style="opacity:.7">· '+c.month+'</span><br><span style="font-size:13px;opacity:.85">'+c.blurb+'</span><br><span style="font-size:12.5px;opacity:.7">'+c.expect+'</span>';
  b.onclick=()=>{if(SCW.fresh&&c.id===SCW.plan.id)return;const q=new URLSearchParams();q.set('new','');q.set('scenario',c.id);if(SCW.fresh)q.set('seed',String(WORLD_SEED));location.search='?'+q.toString().replace('new=','new')};box.appendChild(b)}}}catch(e){}
// where seeded things go. Cove and ruins use the plan; everything is a hash of (seed, id, key), never rnd().
function scGround(x,z,rot){return{x,z,rot:rot||0}}
function scSite(site,slot){if(!site)return null;const P=SCW.plan,AN=SCEN.ANCHORS;
 if(site.anchor){const A=AN[site.anchor];return A?scGround(A.x,A.z,0):null}
 const A=AN[site.near];if(!A)return null;let best=null,bs=-1e9;const r0=site.r||20,pf=site.prefer||'flat';
 for(let t=0;t<48;t++){const ang=SCEN.roll(P.seed,'site',slot,t,'a')*6.2832,r=Math.max(7,r0*(.6+.8*SCEN.roll(P.seed,'site',slot,t,'r'))),x=A.x+Math.cos(ang)*r,z=A.z+Math.sin(ang)*r;
  if(x<-160||x>160||z<-222||z>40)continue;const ci=CJ(z)*GW+CI(x);if(!(ci>0&&ci<NC)||solid[ci]||tread[ci]>=6)continue;
  const R=4.4;let hi=-1e9,lo=1e9,bad=0;for(let dz=-R;dz<=R&&!bad;dz+=1.5)for(let dx=-R;dx<=R;dx+=1.5){const q=CJ(z+dz)*GW+CI(x+dx);if(!(q>0&&q<NC)||solid[q]||tread[q]>=6){bad=1;break}const h=hAt(x+dx,z+dz);if(h>hi)hi=h;if(h<lo)lo=h}
  if(bad||hi-lo>3.2||hi<-6)continue;if(lots.some(L=>Math.hypot(L.x-x,L.z-z)<(L.rad||KR.hall)+KR.hall+2))continue;
  const h=hAt(x,z);let sc=-(hi-lo)*.4+SCEN.roll(P.seed,'site',slot,t,'j')*.3;
  if(pf==='worn')sc+=Math.min(1,tread[ci]/20)+(tread[(ci+GW)]|0)/80;else if(pf==='shore')sc-=Math.abs(h+2)*.04;else if(pf==='terrace')sc-=(hi-lo)*.6;
  if(sc>bs){bs=sc;best={x,z,rot:Math.atan2(A.x-x,A.z-z)}}}
 return best}
// the start-of-game jobs: same hire() calls in the same order as the old hamlet start, so Greenledge keeps its rnd() stream
function scSeedJobs(hire){const P=SCW.plan,A={quarrier:[QW.x+2,QW.z],mason:[MY.x,MY.z],farmer:[105,-37],baker:[BK.x+1,BK.z+3],porter:[MY.x,MY.z+4],cutter:[SP.x,SP.z+3],sawyer:[SP.x,SP.z-1]};
 for(const j of Object.keys(P.jobs)){const n=P.jobs[j];
  if(A[j])hire(j,n,A[j][0],A[j][1]);
  else if(j==='fisher'){for(let k=0;k<n;k++){const a=builder(7.7+k*1.2,-8.5+(SCEN.roll(P.seed,'fz',k)*2));a.title='Fisher'}}   // no 'fisher' job in jTick yet: a titled worker until the crew module lands
  else if(j==='builder'&&n>1){for(let k=1;k<n;k++)builder(8.5+k*1.2,-7+(SCEN.roll(P.seed,'bz',k)*2))}}}
// the start buildings for the three non-Greenledge scenarios (Greenledge keeps the old three halls and one rising)
function scBuild(){const P=SCW.plan;let q=3;
 for(const b of P.buildings){
  if(b.kind==='quay'){SCW.quay=b.done;continue}
  if(b.kind==='bakery')continue;                                   // the Daily Loaf (BK) already stands
  let kind=b.kind,done=b.done,nm=null;
  if(kind==='ruin'){kind={watchtower:'tower',granary:'dome',chapel:'dome',bathhouse:'hall'}[b.variant];if(!kind)continue;done=.3+.25*SCEN.roll(P.seed,'ruinfrac',b.slot);nm='The old '+b.variant}
  const at=scSite(b.site,b.slot)||undefined;
  const L=done>=1?inst0(q++,kind,at):seedLot(done,kind,at);
  if(L&&nm){L.name=nm;if(!SCW.ruinL){SCW.ruinL=L;SCW.ruinN0=L.n|0}}}}
// after the world is seeded (fresh game only): stock, purses, time of day, extra people, the quay, map features
function scAfter(){const P=SCW.plan;
 for(const k of Object.keys(P.stock))ST[k]=P.stock[k];
 ecInit();const pu=P.purse;EC.chest.v=Math.round(pu.chest*DR);EC.hearth.v=Math.round(pu.hearth*DR);EC.tower.v=Math.round(pu.tower*DR);EC.granary.v=Math.round(pu.granary*DR);EC.player.v=Math.round(pu.player*DR);EC.total=ecSum();
 for(const c of P.civic)for(let k=0;k<c.n;k++){const a=hmCivic(c.cls);if(a&&c.job)a.title=c.job[0].toUpperCase()+c.job.slice(1)}
 try{OORT.clock.setT(Math.floor(OORT.clock.T)+P.dayF)}catch(e){}
 if(SCW.quay!=null&&typeof FOUND!=='undefined'&&!FOUND.done.quay){FOUND.quay=1;FOUND.quayT=Math.min(5,Math.round(SCW.quay*6))}
 for(const f of P.features)scFeature(f);
 scShiftTo(P.civicShift);scStartPos()}
function scFeature(f){try{const T=window.SCEN_FEATURES;if(T&&typeof T[f.do]==='function')T[f.do](f,SCW.plan);OORT.emit&&OORT.emit('scenario.feature',f)}catch(e){console.warn('scenario feature',f&&f.do,e)}}
function scShiftTo(n){const d=(n|0)-SCW.shift;if(d)for(const C of CIVIC)C[0]+=d;SCW.shift=n|0}
// the hourly check: hooks, soft quests, flags
const scQuestPos=id=>{const p=SCW.plan,q=(p.quests||[]).find(x=>x.id===id);return q?[SCEN.ANCHORS.plaza.x,SCEN.ANCHORS.plaza.z]:[0,0]};
function scOffer(id){const q=(SCW.plan.quests||[]).find(x=>x.id===id);if(!q||QS[id])return;
 if(!QD.find(x=>x.id===id)){QD.push({id,title:q.title,giver:'Selvari',pitch:q.hint,reward:q.reward&&q.reward.purse&&q.reward.purse.player?q.reward.purse.player+' drips':'a kind word',completion:''});QSTEPS[id]=[['act',q.hint,()=>scQuestPos(id)]]}
 if(QA.length>=5)return;QS[id]={s:0};QA.push(id);qPlace();log('New errand: '+q.title+'. '+q.hint)}
function scTick(){if(!started)return;const P=SCW.plan,F=SCW.flags;
 if(typeof FOUND!=='undefined'&&FOUND.done&&FOUND.done.quay)F['quay.done']=1;
 const R=SCW.ruinL||lots.find(L=>/^The old /.test(L.name||''));if(R){if(R.done)F['ruin.rebuilt']=1;if(((R.n|0)-SCW.ruinN0)>=Math.ceil(.1*(R.ps.length||10)))F['ruin.cleared']=1}
 const jobs={};for(const a of agents)if(a.job)jobs[a.job]=(jobs[a.job]|0)+1;
 const U=OORT.seasons&&OORT.seasons.u,st={pop:agents.length,built:lots.filter(l=>l.done).length,stock:{rough:ST.rough,ashlar:ST.ashlar,log:ST.log,beam:ST.beam,wheat:ST.wheat,flour:ST.flour,bread:ST.bread,fish:ST.fish||0},
  season:SCEN.MONTHS[(U&&U.month)|0],flow:STEP[step(omen.f)],flags:F,events:SCW.events.splice(0),jobs};
 for(const a of SCW.hk.check(st)){
  if(a.log)log(a.log);
  if(a.stock)for(const k in a.stock)ST[k]=Math.max(0,(ST[k]||0)+a.stock[k]);
  if(a.purse&&EC)for(const k in a.purse){const t=EC[k];if(!t)continue;const v=Math.round(a.purse[k]*DR);if(v>0)mint(t,v,'Scenario: '+a.hook);else sink(t,-v)}
  if(a.quest)scOffer(a.quest);
  if(a.spawn)hmCivic(a.spawn.cls);
  if(a.event)OORT.emit&&OORT.emit(a.event)}
 for(const q of P.quests||[]){const S=QS[q.id];if(!S||S.done||!QSTEPS[q.id])continue;
  if(SCEN.matches(q.done,st,SCW.hk.fired)){if(q.reward&&q.reward.stock)for(const k in q.reward.stock)ST[k]=(ST[k]||0)+q.reward.stock[k];qStep(q.id)}}}
for(const ev of['opening.done','seer.reading','shanty.lantern','story.deed'])OORT.sub&&OORT.sub(ev,()=>SCW.events.push(ev));
OORT.on('hour','scenario',scTick,{order:80});
'''
rep("const inst0=(q,kind,at)=>{",_SC_A+"\nconst inst0=(q,kind,at)=>{")

# 3. the seed block: jobs from the plan (same calls for Greenledge), buildings from the plan for the other three
rep("hire('quarrier',1,QW.x+2,QW.z);hire('mason',1,MY.x,MY.z);hire('farmer',1,105,-37);hire('baker',1,BK.x+1,BK.z+3);hire('porter',1,MY.x,MY.z+4);","scSeedJobs(hire);")
rep("for(let i=0;i<3;i++){upT=-1;inst0(3+i,'hall')}upT=-1;upB=.12;built=lots.filter(l=>l.done).length;\nseedLot(.12,'hall');lots.seeded=1;pvSeed();",
    "if(SCW.plan.id==='greenledge'){for(let i=0;i<3;i++){upT=-1;inst0(3+i,'hall')}upT=-1;upB=.12;built=lots.filter(l=>l.done).length;\nseedLot(.12,'hall')}else{upT=-1;scBuild();upT=-1;upB=.12;built=lots.filter(l=>l.done).length}lots.seeded=1;pvSeed();")
rep("CIVIC.forEach((C,i)=>{C[0]+=Math.floor(unit32(WORLD_SEED,'civic',i)*5)-2}); // #58: hash, not the shared stream","CIVIC.forEach((C,i)=>{C[0]+=Math.floor(unit32(WORLD_SEED,'civic',i)*5)-2}); // #58: hash, not the shared stream\nSCW.shift=0;")
rep("OORT.emit('world.seeded');if(OORT.save.resuming)","OORT.emit('world.seeded');if(!OORT.save.resuming)scAfter();if(OORT.save.resuming)")

# 4. the opening: start place, variant tours, save section
_SC_B=r'''
// ---- scenarios: start place, variant tour (3 stops + first errand), save section ----
const SCPL={plaza:()=>[9.6,-7.2],quay:()=>[SCEN.ANCHORS.quay.x,SCEN.ANCHORS.quay.z-4],sea:()=>[SCEN.ANCHORS.quay.x,SCEN.ANCHORS.quay.z+3],mill:()=>[ML.x+3,ML.z+4],farm:()=>[105,-37],quarry:()=>[QW.x+2,QW.z],
 ruin:()=>{const R=SCW.ruinL||lots.find(L=>/^The old /.test(L.name||''));return R?[R.x+6,R.z+6]:[SCEN.ANCHORS.crown.x,SCEN.ANCHORS.crown.z+20]}};
for(const k of['quay','sea','mill','farm','quarry','ruin','plaza'])if(!OPPL[k])OPPL[k]=SCPL[k];
function scStartPos(){const f=SCPL[SCW.plan.player.at];if(!f||SCW.plan.player.at==='plaza')return;const p=f();PL.x=p[0];PL.z=p[1];PL.y=hAt(p[0],p[1]);el.x=p[0]+2;el.z=p[1]+1.5}
function scApplyTour(plan){const T=plan.tour;if(!T||T.full||!T.stops||!DLG.selvari)return;const SV=DLG.selvari,ids=T.stops.map((_,i)=>'V'+(i+1));
 OPENING.STOPS.length=0;ids.forEach(i=>OPENING.STOPS.push(i));for(const k of Object.keys(OPENING.STOP_PLACE))delete OPENING.STOP_PLACE[k];
 ids.forEach((id,i)=>{OPENING.STOP_PLACE[id]=T.stops[i].place;SV['TOUR-'+id+'-SPEECH']=T.stops[i].line;SV['TOUR-'+id+'-R1']='Go on.';SV['TOUR-'+id+'-R2']='I will see for myself.';
  SV['TOUR-'+id+'-F1']='Then you have the measure of it.';SV['TOUR-'+id+'-F2']='Fair. Eyes open, then.';SV['TOUR-'+id+'-SILENT']='Quiet is fine. Come along.'});
 SV['TOUR-CLOSE-SPEECH']=T.close;SV['TOUR-CLOSE-F2']='Ask me anything, any time.';
 const q=(plan.quests||[]).find(x=>x.id===T.firstQuest);
 if(q){OPD.firstQuest=q.id;OPD.questOrder=[q.id];OPD.lines['SC-ASK']=q.hint;OPD.lines['COURSE-ASK']=q.hint;OPD.lines['SC-DONE']='Well done. That is the first errand of this place, and it will not be the last.';
  OPD.quests[q.id]={title:q.title,offerAt:T.stops[Math.min(1,T.stops.length-1)].place,reward:{drips:0,loaves:0},doneLine:'SC-DONE',hints:[]};OPQ[q.id]=q.id;OPQR[q.id]=q.id;
  if(!QD.find(x=>x.id===q.id)){QD.push({id:q.id,title:q.title,giver:'Selvari',pitch:q.hint,reward:q.reward&&q.reward.purse&&q.reward.purse.player?q.reward.purse.player+' drips':'a kind word',completion:''});QSTEPS[q.id]=[['act',q.hint,()=>scQuestPos(q.id)]]}}}
scApplyTour(SCW.plan);
OORT.save.register('scenario',{version:1,order:12,save:()=>({...SCEN.save(SCW.plan,SCW.hk),flags:SCW.flags,ruinN0:SCW.ruinN0,shift:SCW.shift}),
 load:d=>{const r=SCEN.load(d);SCW.plan=r.plan;SCW.hk=SCEN.hooks(r.plan,r.fired);SCW.flags=(d&&d.flags)||{};SCW.ruinN0=(d&&d.ruinN0)|0;window.__OORT_Y0=r.plan.yearDay-1;scShiftTo(r.plan.civicShift);scApplyTour(r.plan)}});
window.__scenario={SCEN,SCW,scTick,scOffer};
'''
rep("OORT.on('frame','opening',dt=>opFrame(dt));",_SC_B+"OORT.on('frame','opening',dt=>opFrame(dt));")
