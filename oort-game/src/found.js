// ---- foundational buildings: the one shared roll (layout 16.2b) ----
// Eligibility comes from city state (modules answer the filter 'foundational.eligible'); luck decides the moment:
// each ordinary building about to start rolls p = min(1, 6% + 5% n), n = ordinary starts since the last foundational one while
// something was eligible; pity at n = 16; any candidate marked forced (a producer missing 8 days) starts at once. Stream 'foundational'.
var FOUND={n:0,count:0,eD:0,since:{},done:{},last:'',quay:0,quayT:0,cards:[]};
const FD={base:.06,step:.05,pity:16,stall:8,early:3,eBase:.25,eStep:.10,eDawns:3};
// Forest 26 Nov: more luck early on. Until 3 foundational buildings have started, p = 25% + 10% n per ordinary site, plus a dawn roll once something has been eligible 3 dawns.
function fdP(){return FOUND.count<FD.early?Math.min(1,FD.eBase+FD.eStep*FOUND.n):Math.min(1,FD.base+FD.step*FOUND.n)}
function fdRng(){return OORT.rng('foundational')}
function fdState(){let tier=0;for(let i=0;i<NC;i++)if(lvA[i]>tier)tier=lvA[i];
 const pop=agents.length,seers=agents.filter(a=>a.cls==='seer').length;
 return{pop,seersTower:lots.some(l=>l.kind==='tower'&&l.done),seers,readingIncome:seers>0?1:0,pathTier:tier,day,waited:id=>FOUND.since[id]!=null?day-FOUND.since[id]:0,
  lots:lots.length,chest:EC?EC.chest.v:0,villas:lots.filter(l=>l.kind==='hall'&&l.done).length,market:!!(typeof BZ!=='undefined'&&BZ.open),wardensHall:agents.some(a=>a.cls==='warden'),steward:agents.some(a=>a.cls==='ruler'),crownRoadTier:tier}}
// Fishers' Quay: joins the roll; the fishing module draws it once raised
function fdQuayCand(list,S){if(!FOUND.done.quay&&!FOUND.quay&&S.pop>=100)return list.concat([{id:'quay',need:1}]);return list}
OORT.filter('foundational.eligible','temple-wait',(list,S)=>list,{order:1});
OORT.filter('foundational.eligible','quay',fdQuayCand,{order:90});
OORT.handle('foundational.start','quay',(id)=>{if(id!=='quay'||FOUND.quay)return;FOUND.quay=1;FOUND.quayT=0;log(`Day ${day}: the builders stake out the <b>Fishers' Quay</b> below the promenade.`);return true},{order:90});
function fdCandidates(S){const L=OORT.apply('foundational.eligible',[],Object.assign({},S,{waited:FOUND.since.temple!=null?day-FOUND.since.temple:0}))||[];const out=[];for(const c of L){if(!c||!c.id)continue;if(FOUND.since[c.id]==null)FOUND.since[c.id]=day;out.push(c)}
 for(const id in FOUND.since)if(!out.some(c=>c.id===id))delete FOUND.since[id];return out}
function fdPick(C,S){let tot=0;const w=C.map(c=>{const x=Math.max(.05,(c.need||1))*(1+S.waited(c.id)/FD.stall);tot+=x;return x});let r=fdRng()()*tot;for(let i=0;i<C.length;i++){r-=w[i];if(r<=0)return C[i]}return C[C.length-1]}
function fdStart(c,why){const L=OORT.first('foundational.start',c.id,c);if(L===undefined)return false;FOUND.n=0;FOUND.count++;FOUND.eD=0;FOUND.last=c.id;delete FOUND.since[c.id];
 if(L&&L.kind){L.found=c.id}return true}
function fdAnnounce(name,what,effect){const t=`${name} is finished. ${effect}`;log(`Day ${day}: the builders ring the bell. <b>New in town: ${name}</b>. ${effect}`);
 try{say('',`<b>New in town:</b> ${name}. ${effect}`,7);tone(587,.5,.18,0);tone(784,.7,.18,.35);tone(587,.5,.18,.9)}catch(e){}FOUND.cards.push({day,name,what})}
// the roll, when an ordinary site is about to start
startLot=(f=>function(quiet,kind,at){
 if(!quiet&&!kind&&!at&&lots.seeded&&!FOUND.busy){const S=fdState(),C=fdCandidates(S);if(C.length){FOUND.n++;const forced=C.find(c=>c.forced),p=fdP();
   if(forced||FOUND.n>=FD.pity||fdRng()()<p){FOUND.busy=1;try{if(fdStart(forced||fdPick(C,S)))return null}finally{FOUND.busy=0}}}}
 if(kind==='temple'&&!at)for(let i=0;i<8&&!at;i++)at=findSite(KR.temple,(x,z)=>x*.15);
 return f(quiet,kind,at)})(startLot);
// the stall guard needs no site: a forced candidate starts at dawn
OORT.on('dawn','foundational',()=>{if(!lots.seeded)return;const S=fdState(),C=fdCandidates(S),f=C.find(c=>c.forced);if(f)fdStart(f,'the stall guard');
 else if(C.length&&FOUND.count<FD.early&&++FOUND.eD>=FD.eDawns&&fdRng()()<fdP()){FOUND.busy=1;try{fdStart(fdPick(C,S),'luck')}finally{FOUND.busy=0}}
 if(FOUND.quay){FOUND.quayT++;if(FOUND.quayT>=6){FOUND.quay=0;FOUND.done.quay=1;FI.setQuay(true);fdAnnounce("the Fishers' Quay",'quay','Boats and fishers can now work the cove, and fish will be landed each day.')}}},{order:35});
complete=(f=>function(L,a,all){f(L,a,all);if(L&&L.found==='temple')fdAnnounce('the Temple of the Rising Water','temple','Rites on Loafday, offerings, and the gauge basin for the river.')})(complete);
if(typeof OREX!=='undefined')OREX.setExternal(true);
KR.temple=TEMPLE.radius();
TEMPLE.install(OORT,{startLot:(q,k)=>startLot(q,k),lots:()=>lots,isLoafday:()=>day%7===0});
OORT.save.register('found',{version:1,order:58,save:()=>({n:FOUND.n,count:FOUND.count,eD:FOUND.eD,since:FOUND.since,done:FOUND.done,last:FOUND.last,quay:FOUND.quay,quayT:FOUND.quayT,quayOn:FI.quay,lodge:FOUND.lodge,temple:TEMPLE.saveState(),rs:OORT.rng('foundational').getState()}),
 load:d=>{if(!d)return;FOUND.n=d.n|0;FOUND.count=d.count|0;FOUND.eD=d.eD|0;FOUND.since=d.since||{};FOUND.done=d.done||{};FOUND.last=d.last||'';FOUND.quay=d.quay|0;FOUND.lodge=d.lodge;FOUND.quayT=d.quayT|0;if(d.quayOn||FOUND.done.quay)FI.setQuay(true);if(d.temple)TEMPLE.loadState(d.temple);if(d.rs!=null)OORT.rng('foundational').setState(d.rs)}});
// the castle on the hill (Crown Works): joins the roll as the Pale Lodge; stages follow city state
KR.castle=4;
OORT.sub('world.seeded',()=>CASTLE.install(OORT,{agents:()=>agents,st:()=>ST,ec:()=>EC,dr:DR,day:()=>day,seed:()=>OORT.rng.seed,hAt,tread:(x,z)=>tread[CJ(z)*GW+CI(x)],tier:(x,z)=>lvA[CJ(z)*GW+CI(x)],
 lots:()=>lots,startLot:(q,k,at)=>startLot(q,k,at),KR,blk,mark,log,lodgeStands:()=>lots.some(l=>l.lodge&&l.done),env:{minH:SHELF.y-1,seersTower:[0,-196]}}));
OORT.save.register('castle',{version:1,order:56,save:()=>CASTLE.state,load:d=>{if(d)CASTLE.loadState(d)}});
// the Pale Lodge: the Crown's first house in the city (a great hall); once it stands the castle stages follow city state
OORT.handle('foundational.start','lodge',(id)=>{if(id!=='pale-lodge'||FOUND.lodge!=null)return;FOUND.busy=1;let L=null;try{L=startLot(false,'great')}finally{FOUND.busy=0}if(!L)return;
 L.lodge=1;L.name='the Pale Lodge';FOUND.lodge=lots.indexOf(L);log(`Day ${day}: the Crown sends word. Ground is broken for <b>the Pale Lodge</b>.`);return L},{order:95});
complete=(f=>function(L,a,all){f(L,a,all);if(L&&L.lodge)fdAnnounce('the Pale Lodge','lodge','The Crown has a house in the city. When the kingdom is ready, the castle works on the hill will begin.')})(complete);
OORT.sub('save.resumed',()=>{if(FOUND.lodge!=null&&lots[FOUND.lodge]){lots[FOUND.lodge].lodge=1;lots[FOUND.lodge].name='the Pale Lodge'}});
// the Captain of the Wardens: one named commander, head of the army (Forest: she wears Hoplite Chan). Arrives when the watch has two wardens.
const CAPT={name:'Captain Maren Stonewake'};
function capMark(a){a.captain=1;a.name=CAPT.name;a.dlgA=1;a.pn=a.pn||{id:'CAPTAIN',name:CAPT.name};a.pkN=null;if(a.pk&&typeof pkOff==='function')pkOff(a)}
OORT.on('dawn','captain',()=>{if(!lots.seeded||agents.some(a=>a.captain))return;if(agents.filter(a=>a.cls==='warden').length<2)return;
 const a=person('warden');addAgent(a,-6,-6,{sp:2});capMark(a);log(`Day ${day}: <b>${CAPT.name}</b> rides in to command the city's wardens.`)},{order:70});
OORT.sub('save.resumed',()=>{const a=agents.find(a=>a.cls==='warden'&&a.name===CAPT.name);if(a)capMark(a)});
