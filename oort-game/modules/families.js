// ---------- Families: couples, births, children who grow up, heirs, and generations ----------
// Forest, 27 Nov 2026: "households with births, children who grow up through age stages, heirs, and deaths with memorials". Body building is skipped, so
// this reuses what the engine has: a.kid (no wages, yard routine), a.old, npcGenome age 'child'|'adult'|'elder', routines2 households. Newborns stay indoors as
// infants (a record, not a walking agent) until they walk; then they spawn at the family door, grow in size by the dawn, and at 16 come of age.
// Inline AFTER setbacks.js and stories.js (see families.ADOPT.md). Runs headless under node too.
// Randomness: H(WORLD_SEED, ...) by stable id and a per-system counter, never Math.random, never a day number. Every number is a tuning guess (TG).
const FAM=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:window;
const GROWTH={fast:2,brisk:6,slow:24};     // dawns from birth to 18 notional years (Forest's card, 27 Nov: default brisk, about 2 play-hours)
const cfg={on:1,growth:'brisk',comeOfAge:6,yearDays:24,        // after 18 notional years, elders follow the setbacks calendar: 24 dawns a year
 infantY:3,childY:12,youthY:16,adultY:18,elderY:60,            // stage borders in notional years (infant, child, youth, grown at 16, elder at 60)
 pairMin:18,pairMax:55,pairGap:12,pairP:.3,                    // couples: adults 18 to 55, within 12 years, one new pair a dawn at most
 birthP:.2,spacing:1.2,maxKids:[1,3],kidShare:.32,minPop:11,   // births per couple per dawn after spacing (x comeOfAge); no births until the town has 11 people
 popCap:150,foodDays:3,perHome:4,moodMin:-3,graceDawns:2,      // all births need food, a free bed, no famine, mood above -3, a few quiet dawns after a load
 heirMode:'often',heirP:.6,askDawns:4,inherit:.7,              // 'often' (6 in 10 follow the parent), 'eldest', 'ask' (player picks, auto after askDawns)
 memCap:300,evCap:24};
const TRADES=['farmer','baker','quarrier','mason','porter','builder','sawyer','cutter','fisher','warden','smith'];
const ENV={};   // override: seed,snap,agents,key,spawn,remove,placeChild,homePos,regen,name,give,assignJob,cause,emit,story,age
const fresh=()=>({dawns:0,n:{},p:{},mem:[],ev:[],offers:[],st:{pairs:0,births:0,grown:0,heirs:0,orphans:0,widowed:0,crowded:0},blocked:'',nextId:1,lastBirth:-99});
let S=fresh(),grace=cfg.graceDawns;
const say=t=>{try{if(ENV.log)ENV.log(t);else if(typeof log==='function')log(t)}catch(e){}};
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit(n,p)}catch(e){}};
const seed=()=>ENV.seed?ENV.seed():(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126);
function H(...p){let h=(2166136261^(seed()|0))>>>0;const s='fam|'+p.join('|');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
 h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;h=Math.imul(h,3266489917)>>>0;h^=h>>>16;return(h>>>0)/4294967296}
const R=(sys,i)=>H(sys,i),tick=sys=>S.n[sys]=(S.n[sys]|0)+1,pick=(arr,x)=>arr[Math.min(arr.length-1,Math.floor(x*arr.length))];
const num=v=>Number.isFinite(v)?v:0;
const setGrowth=g=>{if(GROWTH[g]){cfg.growth=g;cfg.comeOfAge=GROWTH[g]}return cfg.growth};
// ---- the world ----
const people=()=>ENV.agents?ENV.agents():(typeof agents!=='undefined'?agents:[]);
const keyOf=a=>ENV.key?ENV.key(a):(a.sid||a.name||('r'+(a.rtid!=null?a.rtid:people().indexOf(a))));
const byKey=k=>people().find(a=>!a.dead&&keyOf(a)===k)||null;
function defSnap(){const A=people(),T=typeof ST!=='undefined'?ST:null,g=G,sv=g.SETB&&g.SETB.view?g.SETB.view():null,L=typeof lots!=='undefined'&&Array.isArray(lots)?lots:[];
 const homes=L.filter(l=>l&&l.done&&/house|cottage|home/i.test((l.name||'')+' '+(l.kind||''))).length;
 const food=T?num(T.bread)+num(T.flour)*1.2+num(T.wheat)*.8:0,pop=A.length;
 return{started:typeof started==='undefined'?1:!!started,pop,foodDays:pop?food/(pop*2):9,famine:sv?!!sv.famine:false,mood:sv?num(sv.mood):0,beds:Math.max(homes,1)*cfg.perHome}}
const snap=()=>Object.assign({started:1,pop:0,foodDays:9,famine:false,mood:0,beds:99},ENV.snap?ENV.snap():defSnap());
// ---- age: one calendar for growing up (comeOfAge dawns to 18 years), then the setbacks calendar ----
const yearsAt=g=>g<=0?0:g<cfg.comeOfAge?cfg.adultY*g/cfg.comeOfAge:cfg.adultY+(g-cfg.comeOfAge)/cfg.yearDays;
const gAt=y=>y<=0?0:y<cfg.adultY?y/cfg.adultY*cfg.comeOfAge:cfg.comeOfAge+(y-cfg.adultY)*cfg.yearDays;
const years=r=>yearsAt(S.dawns-r.b);
const stageOf=y=>y<cfg.infantY?'infant':y<cfg.childY?'child':y<cfg.youthY?'youth':y<cfg.elderY?'adult':'elder';
const SCALE=y=>y<cfg.infantY?.55:y<cfg.childY?.55+.2*(y-cfg.infantY)/(cfg.childY-cfg.infantY):y<cfg.adultY?.75+.2*(y-cfg.childY)/(cfg.adultY-cfg.childY):1;
const isKid0=a=>!!(a.kid||a.minor||a.age<15);
// a record per tracked person. Founders (the seeded town) get one the first time they matter; their age matches setbacks' seeded age.
function rec(a){const k=keyOf(a);let r=S.p[k];if(r)return r;
 let y=num(a.age);if(!(a.age>=0)){const kid=isKid0(a),el=!kid&&!!a.old;y=ENV.age?ENV.age(a):kid?4+Math.floor(H('age0',k)*10):el?63+Math.floor(H('age0',k)*14):20+Math.floor(H('age0',k)*35);
  try{const T=G.SETB;if(!ENV.age&&T&&T.ageOf)y=T.ageOf(a)}catch(e){}}
 r=S.p[k]={n:a.name||k,b:S.dawns-gAt(y),par:null,pt:null,kids:[],gen:0,job:a.job||'',dead:0,f:1};return r}
const rk=k=>S.p[k]||null;
const live=r=>!!r&&!r.dead;
const firstName=n=>String(n||'').split(' ')[0];
const ev=(t,kind,ref)=>{S.ev.push({n:S.dawns,t,kind,ref:ref||null});if(S.ev.length>cfg.evCap)S.ev.shift()};
function cause(kind,text,mag,ref){const c={sys:'families',kind,text,mag:mag||1,ref:ref||null,n:S.dawns};try{if(ENV.cause)ENV.cause(c);else if(typeof OORT!=='undefined'&&OORT.cause&&OORT.cause.log)OORT.cause.log(c)}catch(e){}emit('fam.cause',c);ev(text,kind,ref);say(text);return c}
// ---- kin ----
const sibs=(r,k)=>{const o=[];for(const pk of r.par||[]){const p=rk(pk);if(p)for(const c of p.kids)if(c!==k&&!o.includes(c))o.push(c)}return o};
const related=(ka,kb)=>{const a=rk(ka),b=rk(kb);if(!a||!b)return false;if(a.par&&a.par.includes(kb)||b.par&&b.par.includes(ka))return true;if(sibs(a,ka).includes(kb))return true;
 for(const pa of a.par||[])for(const pb of b.par||[])if(pa===pb)return true;return false}
const living=r=>r.kids.filter(k=>live(rk(k)));
const kinLine=k=>{const r=rk(k);if(!r)return'';const bits=[],pt=r.pt&&rk(r.pt),ks=r.kids.map(c=>firstName(rk(c)?rk(c).n:c)).filter(Boolean);
 if(pt)bits.push((pt.dead?'Widow of ':'Wed to ')+firstName(pt.n));if(ks.length)bits.push('Parent of '+ks.slice(0,4).join(', ')+(ks.length>4?' and '+(ks.length-4)+' more':''));
 if(r.par){const ps=r.par.map(p=>rk(p)).filter(Boolean).map(p=>firstName(p.n));if(ps.length)bits.push('Child of '+ps.join(' and '))}return bits.join('. ')}
// ---- applying a stage to the live agent ----
function setScale(a,r,y){const f=SCALE(y);try{if(ENV.setScale)ENV.setScale(a,f);else if(a.g&&a.g.scale){if(a.famBase==null)a.famBase=a.g.scale.x/(a.kid&&!a.famSet?.7:1);a.g.scale.setScalar(a.famBase*f)}}catch(e){}a.famSet=1}
function regen(a,genomeAge){try{if(ENV.regen){ENV.regen(a,genomeAge);return}if(typeof OortNPC!=='undefined'&&OortNPC.genome&&a.npcSeed!=null){a.npcGenome=OortNPC.genome(a.npcSeed,{cls:a.cls,age:genomeAge});
  if(a.hi){try{a.g.remove(a.hi.root)}catch(e){}a.hi=null}}}catch(e){}}
function applyStage(a,r,st,first){const was=a.stage;a.stage=st;a.kid=st==='child'||st==='youth'||st==='infant'?1:0;a.old=st==='elder'?1:0;a.age=Math.floor(years(r));
 setScale(a,r,years(r));
 if(!first&&was!==st){const ga=st==='child'?'child':st==='elder'?'elder':'adult';if(ga!==(was==='child'?'child':was==='elder'?'elder':'adult')||st==='youth')regen(a,ga)}
 if(st==='youth'&&r.par){const p=live(rk(r.par[0]))?rk(r.par[0]):live(rk(r.par[1]))?rk(r.par[1]):null;if(p&&p.job)a.apprentice=p.job}}
// ---- couples ----
function elig(a){const r=rec(a),y=years(r);return!a.dead&&!r.dead&&!r.pt&&!r.inf&&y>=cfg.pairMin&&y<=cfg.pairMax&&!a.captain&&a.cls!=='queen'&&a.cls!=='ruler'&&a.cls!=='guide'&&a.cls!=='seer'}
function pairing(){const A=people().filter(elig);if(A.length<2||R('pair',tick('pair'))>cfg.pairP)return;
 const a=A[Math.floor(R('pair.a',S.n.pair)*A.length)],ra=rec(a),ya=years(ra);let best=null,bs=1e9;
 for(const b of A){if(b===a||related(keyOf(a),keyOf(b)))continue;const yb=years(rec(b));if(Math.abs(ya-yb)>cfg.pairGap)continue;
  const d=Math.hypot(num(a.x)-num(b.x),num(a.z)-num(b.z)),sc=d*.15+Math.abs(ya-yb)*2+H('pair.s',keyOf(a),keyOf(b))*8;if(sc<bs){bs=sc;best=b}}
 if(!best)return;const rb=rec(best);ra.pt=keyOf(best);rb.pt=keyOf(a);S.st.pairs++;
 try{if(ENV.moveIn)ENV.moveIn(a,best)}catch(e){}
 cause('pair',`${a.name||ra.n} and ${best.name||rb.n} have set up house together.`,1,keyOf(a));emit('fam.pair',{a:keyOf(a),b:keyOf(best)})}
// ---- births ----
const target=(ka,kb)=>cfg.maxKids[0]+Math.floor(H('target',ka,kb)*(cfg.maxKids[1]-cfg.maxKids[0]+1));
function blocked(sn,why){if(S.blocked!==why){S.blocked=why;if(why==='beds'){S.st.crowded++;cause('crowding','Couples are waiting for room. A baby needs a bed, and the houses are full.',2)}}return 1}
function births(sn){if(sn.pop<cfg.minPop||sn.pop>=cfg.popCap||grace>0)return;
 const kids=people().filter(a=>a.kid).length+Object.values(S.p).filter(r=>r.inf&&!r.dead).length;
 if(kids>=Math.max(1,sn.pop*cfg.kidShare))return;
 const infants=Object.values(S.p).filter(r=>r.inf&&!r.dead).length;
 if(sn.foodDays<cfg.foodDays||sn.famine||sn.mood<cfg.moodMin)return blocked(sn,sn.famine||sn.foodDays<cfg.foodDays?'food':'mood');
 if(sn.pop+infants>=sn.beds)return blocked(sn,'beds');S.blocked='';
 const C=Object.values(S.p).filter(r=>r.pt&&live(r)&&r.pt>keyOfRec(r)&&live(rk(r.pt)));    // each couple once: the lesser key leads
 const pairs=[];for(const k of Object.keys(S.p)){const r=S.p[k];if(!live(r)||!r.pt)continue;const q=rk(r.pt);if(!live(q)||k>r.pt)continue;pairs.push([k,r.pt,r,q])}
 pairs.sort((x,y)=>x[0]<y[0]?-1:1);
 for(const[ka,kb,ra,rb]of pairs){const a=byKey(ka),b=byKey(kb);if(!a||!b)continue;
  const have=ra.kids.filter(c=>rb.kids.includes(c)||true).length;if(have>=target(ka,kb))continue;
  const last=Math.max(ra.lastB||-99,rb.lastB||-99);if(S.dawns-last<cfg.comeOfAge*cfg.spacing)continue;
  if(R('birth',tick('birth'))>cfg.birthP)continue;return birth(a,b,ra,rb)}}
const keyOfRec=r=>'';
function birth(a,b,ra,rb){const ka=keyOf(a),kb=keyOf(b),id='fam'+(S.nextId++),sx=a.name?a.name.split(' ').slice(-1)[0]:'',sn=H('given',id);
 let given='';try{given=ENV.name?ENV.name(a,b,id):(typeof nm==='function'?String(nm()).split(' ')[0]:'')}catch(e){}if(!given)given=pick(['Wren','Pip','Tam','Ash','Lark','Rue','Bram','Mina','Oda','Fen'],sn);
 const name=given+(sx?' '+sx:'');S.p[id]={n:name,b:S.dawns,par:[ka,kb],pt:null,kids:[],gen:Math.max(ra.gen,rb.gen)+1,job:'',dead:0,inf:1};
 ra.kids.push(id);rb.kids.push(id);ra.lastB=rb.lastB=S.dawns;S.lastBirth=S.dawns;S.st.births++;
 cause('birth',`A child is born to ${a.name||ra.n} and ${b.name||rb.n}: ${name}. One more mouth at the table.`,2,id);emit('fam.birth',{id,name,parents:[ka,kb]});
 deed(a,'birth',{other:name,mag:2});deed(b,'birth',{other:name,mag:2});return id}
function deed(a,kind,info){try{if(ENV.story){ENV.story(a,kind,info);return}const T=G.STORY||(typeof STORY!=='undefined'?STORY:null);if(T&&T.deed)T.deed(a,kind,info)}catch(e){}}
// ---- infants walk, children grow, youths come of age ----
function homePos(a){if(ENV.homePos)return ENV.homePos(a);return{x:num(a.hx!=null?a.hx:a.x),z:num(a.hz!=null?a.hz:a.z)}}
function spawn(r,k){const par=(r.par||[]).map(byKey).filter(Boolean),p=par[0]||people()[0];if(!p)return null;const h=homePos(p),j=H('door',k),x=h.x+(j-.5)*1.4,z=h.z+(H('door2',k)-.5)*1.4;
 let a=null;try{if(ENV.spawn)a=ENV.spawn({key:k,name:r.n,x,z,stage:'child',par:par}) ;else if(typeof addAgent==='function'&&typeof person==='function'){a=addAgent(person('common'),x,z,{sp:1.9,sid:k,famBorn:1});a.name=r.n;a.npcSeed=Math.floor(H('seed',k)*4294967295)>>>0}}catch(e){a=null}
 if(a){a.sid=k;a.age=Math.floor(years(r));a.famBorn=1;a.famSet=0;a.famBase=null;const g=a.g&&a.g.scale?a.g.scale.x:1;a.famBase=g/(a.kid?.7:1);a.old=0;a.kid=1;
  try{if(ENV.placeChild)ENV.placeChild(a,par[0]||null);else defPlace(a,par[0])}catch(e){}
  applyStage(a,r,'child',1);regen(a,'child')}return a}
function defPlace(c,p){try{const R2=G.__RT2;if(!R2||!p)return;const h=R2.hhOf(p);if(h&&!R2.S.of.has(c)){h.m.push(c);h.kd++;R2.S.of.set(c,h)}}catch(e){}}
function growth(sn){const A=people();
 for(const k of Object.keys(S.p)){const r=S.p[k];if(!live(r))continue;const y=years(r),st=stageOf(y);let a=byKey(k);
  if(r.inf){if(y>=cfg.infantY&&grace<=0){const a2=spawn(r,k);if(a2){r.inf=0;ev(`${firstName(r.n)} is walking now.`,'walk',k);emit('fam.walk',{id:k})}}continue}
  if(!a)continue;if(a.stage!==st||a.famSet!==1){const was=a.stage;applyStage(a,r,st,!a.stage);if(was&&was!=='adult'&&st==='adult')comeOfAge(a,r,k)}
  else if(st==='child'||st==='youth')setScale(a,r,y);
  if(r.f&&st==='adult')a.stage='adult'}}
function comeOfAge(a,r,k){S.st.grown++;const j=pickJob(a,r,k);if(j){r.job=j;try{if(ENV.assignJob)ENV.assignJob(a,j,'coming of age');else a.job=j}catch(e){}}
 a.apprentice=null;cause('grown',`${a.name||r.n} is grown now${j?' and takes up the '+j+'\'s trade':''}. A new hand in the town.`,2,k);emit('fam.grown',{id:k,job:j});deed(a,'trade',{mag:1})}
function pickJob(a,r,k){const par=(r.par||[]).map(rk).filter(Boolean),pj=par.map(p=>p.job).filter(j=>TRADES.includes(j));
 const follow=cfg.heirMode==='eldest'?1:H('follow',k)<cfg.heirP;
 if(pj.length&&follow)return pick(pj,H('pj',k));
 try{if(ENV.needJob){const j=ENV.needJob(a);if(j)return j}}catch(e){}return pj.length?pick(pj,H('pj',k)):''}
// ---- deaths and departures ----
function onGone(key,why){const r=rk(key);if(!r||r.dead)return;const a=byKey(key);r.dead=Math.max(1,S.dawns);r.dcause=why;r.cs=r.cs||0;
 S.mem.push({k:key,n:r.n,b:Math.round(r.b),d:S.dawns,why,par:r.par,kids:r.kids.slice(),line:kinLine(key)});if(S.mem.length>cfg.memCap)S.mem.shift();
 const pt=r.pt&&rk(r.pt);if(pt&&live(pt)){pt.pt=null;S.st.widowed++;if(why!=='leave')cause('widowed',`${firstName(pt.n)} is widowed. ${firstName(r.n)} is gone, and the house is quiet.`,2,r.pt)}
 const lost=living(r);let h=null;
 if(why!=='leave'||1){h=heirOf(key,r);if(h)inherit(key,r,h)}
 for(const c of lost){const rc=rk(c);if(!rc)continue;const stillPar=(rc.par||[]).some(p=>p!==key&&live(rk(p)));if(!stillPar)orphan(c,rc,key)}
 emit('fam.gone',{key,why,heir:h});return h}
const cands=(key,r)=>living(r).filter(c=>{const q=rk(c);return q&&!q.inf&&years(q)>=cfg.youthY});
function heirOf(key,r){if(cfg.heirMode==='ask'){const cs=cands(key,r);if(cs.length>1){S.offers.push({id:'heir.'+key,key,name:r.n,cands:cs,since:S.dawns});return null}}
 const cs=cands(key,r).sort((x,y)=>rk(x).b-rk(y).b);if(cs.length)return cs[0];return r.pt&&live(rk(r.pt))?r.pt:null}
function inherit(key,r,h){const rh=rk(h);if(!rh)return;S.st.heirs++;rh.heirOf=key;const a=byKey(h),amt=Math.floor(num(r.cs)*cfg.inherit);
 if(a&&amt>0){try{if(ENV.give)ENV.give(a,amt,'inheritance');else if(typeof mint==='function')mint(a,amt*(typeof DR==='number'?DR:10),'inheritance')}catch(e){}}
 if(a&&r.job&&TRADES.includes(r.job)&&!a.job&&!rh.job&&years(rh)>=cfg.youthY&&H('heirjob',h)<(cfg.heirMode==='eldest'?1:cfg.heirP)){rh.job=r.job;try{if(ENV.assignJob)ENV.assignJob(a,r.job,'heir');else a.job=r.job}catch(e){}}
 cause('heir',`${rh.n} is heir to ${r.n}${amt>0?', and receives '+amt+' dr':''}${a&&a.job&&rh.job===r.job?', and takes the trade':''}.`,2,h);emit('fam.heir',{from:key,heir:h,coin:amt})}
function orphan(c,rc,gone){S.st.orphans++;const a=byKey(c);const gp=[];for(const p of rc.par||[]){const q=rk(p);if(q)for(const g of q.par||[])if(live(rk(g)))gp.push(g)}
 const sb=sibs(rc,c).filter(s=>{const q=rk(s);return live(q)&&!q.inf&&years(q)>=cfg.youthY});
 let g=gp[0]||sb[0]||null;if(!g){const aunt=[];for(const p of rc.par||[]){const q=rk(p);if(q)for(const s of sibs(q,p))if(live(rk(s)))aunt.push(s)}g=aunt[0]||null}
 if(!g){const hs=people().filter(x=>!x.dead&&!x.kid&&x.stage!=='infant'&&elig0(x)).sort((x,y)=>(rec(x).kids.length-rec(y).kids.length)||(H('orph',keyOf(x),c)-H('orph',keyOf(y),c)));if(hs.length)g=keyOf(hs[0])}
 rc.guard=g;const ga=g&&byKey(g);if(a&&ga){try{if(ENV.placeChild)ENV.placeChild(a,ga);else defPlace(a,ga)}catch(e){}}
 cause('orphan',`${firstName(rc.n)} has lost ${(rc.par||[]).every(p=>!live(rk(p)))?'both parents':'a parent'}${ga?' and goes to live with '+firstName(ga.name||g):''}. The town takes note.`,3,c)}
const elig0=a=>{const r=rec(a);return live(r)&&years(r)>=cfg.pairMin};
// the player's pick when heirMode is 'ask': offer id 'heir.<key>', choice is a candidate key. Auto-resolves after askDawns.
function chooseHeir(id,h){const i=S.offers.findIndex(o=>o.id===id);if(i<0)return{ok:0,why:'Nothing is waiting to be decided.'};const o=S.offers[i];if(!o.cands.includes(h))return{ok:0,why:'That one is not of the house.'};
 S.offers.splice(i,1);inherit(o.key,rk(o.key),h);return{ok:1,heir:h}}
function resolveOffers(){for(const o of S.offers.slice()){if(S.dawns-o.since<cfg.askDawns)continue;const cs=o.cands.filter(c=>live(rk(c))).sort((x,y)=>rk(x).b-rk(y).b);S.offers=S.offers.filter(x=>x!==o);if(cs.length)inherit(o.key,rk(o.key),cs[0])}}
// ---- snapshots so heirs can inherit coin after the agent has gone ----
function snapshot(){for(const a of people()){const r=S.p[keyOf(a)];if(r&&r.kids.length&&a.coin!=null)r.cs=Math.max(0,Math.floor(num(a.coin)/(typeof DR==='number'?DR:10)))}}
// ---- the dawn ----
function dawn(){if(!cfg.on)return;S.dawns++;if(grace>0)grace--;const sn=snap();if(!sn.started)return;
 // anyone we track that vanished with no death or leave event: note it quietly (a bug in another module must not look like a family event)
 growth(sn);pairing();births(sn);resolveOffers();snapshot();return view()}
// ---- views for the ledger, talk and hover ----
function info(a){const k=keyOf(a),r=rk(k);if(!r)return null;const pt=r.pt&&rk(r.pt);return{key:k,name:r.n,stage:a.stage||stageOf(years(r)),age:Math.floor(years(r)),gen:r.gen,partner:pt&&pt.n||null,parents:(r.par||[]).map(p=>rk(p)&&rk(p).n).filter(Boolean),children:r.kids.map(c=>rk(c)).filter(Boolean).map(c=>({name:c.n,age:Math.floor(years(c)),dead:!!c.dead,infant:!!c.inf})),kin:kinLine(k)}}
function view(){const ps=Object.values(S.p),L=ps.filter(live),inf=L.filter(r=>r.inf).length,maxGen=ps.reduce((m,r)=>Math.max(m,r.gen),0);
 return{couples:L.filter(r=>r.pt).length/2|0,infants:inf,children:people().filter(a=>a.stage==='child'||a.stage==='youth').length,gen:maxGen,births:S.st.births,grown:S.st.grown,heirs:S.st.heirs,orphans:S.st.orphans,blocked:S.blocked,offers:S.offers.map(o=>({id:o.id,name:o.name,cands:o.cands.map(c=>({key:c,name:rk(c)&&rk(c).n}))})),recent:S.ev.slice(-5).map(e=>e.t)}}
function ledgerLine(){const v=view(),bits=[];if(v.infants)bits.push(v.infants>1?`${v.infants} babies in arms`:'a baby in arms');if(v.children)bits.push(`${v.children} children growing up`);if(v.couples)bits.push(`${v.couples} couple${v.couples>1?'s':''}`);
 if(v.gen>=2)bits.push(`generation ${v.gen+1}`);if(v.blocked==='beds')bits.push('couples waiting for room');if(v.blocked==='food')bits.push('no babies while bread is short');if(v.offers.length)bits.push('an heir to choose');
 const last=S.ev.slice(-1)[0];if(last&&S.dawns-last.n<6&&['birth','grown','heir','orphan','walk'].includes(last.kind))bits.push(last.t);return bits.length?'Families: '+bits.join('; ')+'.':''}
// one line a townsperson may say about their own family; the dialogue thread calls it (null when there is nothing to say)
function remark(a){const k=keyOf(a),r=rk(k);if(!r)return null;const out=[],kn=r.kids.map(rk).filter(c=>c&&live(c)),y=years(r);
 for(const c of kn){const cy=years(c);if(c.inf)out.push(`Our little ${firstName(c.n)} is hardly a month old and already running us ragged.`);else if(cy<cfg.childY)out.push(`${firstName(c.n)} is up before the sun these days. Where do they get it?`);else if(cy<cfg.adultY)out.push(`${firstName(c.n)} is learning ${c.job||(r.job?'my':'a')} trade. Faster than I did, I think.`)}
 if(r.heirOf){const f=rk(r.heirOf);if(f)out.push(`${firstName(f.n)} left the house to me. I hope I keep it as well.`)}
 if(r.pt&&rk(r.pt)&&live(rk(r.pt))&&y>=cfg.pairMin)out.push(`${firstName(rk(r.pt).n)} and I are making a life of it here.`);
 if(r.pt==null&&r.kids.some(c=>live(rk(c)))&&r.kids.length&&Object.values(S.p).some(q=>q.pt===null&&q.dead&&q.kids&&q.kids.includes(r.kids[0])))out.push('It is quiet at the table now. The little ones keep me going.');
 if(r.guard&&rk(r.guard))out.push(`${firstName(rk(r.guard).n)} took me in when I needed it.`);
 return out.length?pick(out,H('remark',k,S.dawns)):null}
// ---- save, load, migrate, reattach ----
const VER=1;
function save(){const p={};for(const k of Object.keys(S.p)){const r=S.p[k];p[k]=[r.n,+r.b.toFixed(3),r.par,r.pt,r.kids,r.gen,r.job,r.dead,r.inf?1:0,r.f?1:0,r.lastB==null?null:+r.lastB.toFixed(2),r.heirOf||null,r.guard||null,r.cs|0,r.dcause||null]}
 return{v:VER,dawns:S.dawns,n:S.n,p,mem:S.mem.slice(-cfg.memCap),ev:S.ev.slice(-cfg.evCap),offers:S.offers,st:S.st,nextId:S.nextId,lastBirth:S.lastBirth,blocked:S.blocked,growth:cfg.growth}}
function load(d){const f=fresh();grace=cfg.graceDawns;if(!d||typeof d!=='object'||Array.isArray(d)){S=f;return}
 if(GROWTH[d.growth]&&cfg.growth!==d.growth)setGrowth(d.growth);
 const p={};if(d.p&&typeof d.p==='object')for(const k of Object.keys(d.p)){const e=d.p[k];if(!Array.isArray(e)||typeof e[0]!=='string'||!Number.isFinite(e[1]))continue;
  const kids=Array.isArray(e[4])?e[4].filter(x=>typeof x==='string'):[];p[k]={n:e[0].slice(0,40),b:e[1],par:Array.isArray(e[2])?e[2].filter(x=>typeof x==='string').slice(0,2):null,pt:typeof e[3]==='string'?e[3]:null,kids,gen:e[5]|0,job:typeof e[6]==='string'?e[6]:'',dead:e[7]|0,inf:e[8]?1:0,f:e[9]?1:0,lastB:Number.isFinite(e[10])?e[10]:undefined,heirOf:e[11]||undefined,guard:e[12]||undefined,cs:e[13]|0,dcause:e[14]||undefined}}
 for(const k of Object.keys(p)){const r=p[k];if(r.par&&!r.par.length)r.par=null;r.kids=r.kids.filter(c=>p[c]);if(r.pt&&!p[r.pt])r.pt=null}
 const nid=Math.max(1,d.nextId|0);let mx=0;for(const k of Object.keys(p)){const m=/^fam(\d+)$/.exec(k);if(m)mx=Math.max(mx,+m[1])}
 S=Object.assign(f,{dawns:Math.max(0,d.dawns|0),n:d.n&&typeof d.n==='object'?Object.assign({},d.n):{},p,mem:Array.isArray(d.mem)?d.mem.slice(-cfg.memCap):[],ev:Array.isArray(d.ev)?d.ev.slice(-cfg.evCap):[],
  offers:Array.isArray(d.offers)?d.offers.filter(o=>o&&typeof o.id==='string'&&Array.isArray(o.cands)):[],st:Object.assign({},f.st,d.st),nextId:Math.max(nid,mx+1),lastBirth:Number.isFinite(d.lastBirth)?d.lastBirth:-99,blocked:''})}
const migrate={0:d=>Object.assign({v:1},d||{})};
// after a load the game rebuilds its townsfolk from the seed: respawn the born children who are walking, and re-apply stages and sizes
function reattach(){let n=0;for(const k of Object.keys(S.p)){const r=S.p[k];if(!live(r)||r.inf||r.f)continue;if(!byKey(k)){if(spawn(r,k))n++}}
 for(const k of Object.keys(S.p)){const r=S.p[k];if(!live(r)||r.inf)continue;const a=byKey(k);if(a){a.famSet=0;a.stage=null;applyStage(a,r,stageOf(years(r)),1)}}return n}
function reset(){S=fresh();grace=cfg.graceDawns}
const api={cfg,ENV,get S(){return S},H,dawn,view,ledgerLine,remark,info,kinLine,rec,years,stageOf,yearsAt,gAt,setGrowth,chooseHeir,onGone,births,pairing,growth,save,load,migrate,reattach,reset,VER,setGrace:n=>{grace=n|0},get grace(){return grace}};
return api})();
if(typeof module!=='undefined')module.exports=FAM;
// ---- game wiring (inlined after setbacks.js and stories.js; skipped under node) ----
if(typeof OORT!=='undefined'&&typeof agents!=='undefined'&&typeof document!=='undefined'){
 (function(){
  OORT.on('dawn','families',()=>FAM.dawn(),{order:62});
  if(OORT.sub){OORT.sub('setb.death',e=>{if(e&&e.key)FAM.onGone(e.key,e.why||'age')});OORT.sub('setb.left',e=>{if(e&&e.key)FAM.onGone(e.key,'leave')})}
  if(OORT.save&&OORT.save.register)OORT.save.register('families',{version:FAM.VER,order:79,save:()=>FAM.save(),load:d=>{FAM.load(d);setTimeout(()=>FAM.reattach(),1900)},migrate:{0:d=>FAM.migrate[0](d)}});
  window.__FAM=FAM})()}
