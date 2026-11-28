// ---------- Disasters: fires, floods, rockfalls and landslides, with warning signs, builders' response, counters and a rescue that always comes ----------
// Forest, 27 Nov 2026: all three disasters. Builders and the Court respond; counters (fire breaks, flood walls, retaining walls and nets); vague warning signs the player can misread;
// setbacks never end the game; townsfolk can die (rarely, only when warnings were missed) and get a memorial through setbacks.js; night is truly dark and lit by lanterns, so
// fires are seen from far off and a lantern watch matters. Interacts with waterguard (the flood is a temporary extension of its wet mask).
// Randomness: hash of WORLD_SEED plus a stable id or a per-system counter, own stream per system. No day-number triggers: everything keys off state (weather soak, heat and wind,
// slope, roof, hearths, cuts, defences, population). Every number is a tuning guess (TG). Runs headless under node. See disasters.ADOPT.md.
const DIS=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:window;
const cfg={on:1,
 loss:'rare',                       // 'rare' (damage first, plain timber and thatch houses may burn to rubble), 'real' (any non-foundational), 'damage' (never ruin)
 minPop:14,minBuilt:8,graceDawns:3,calmHours:72,maxEpisodes:1,   // nothing under 14 people or 8 buildings; a quiet spell after each episode; one at a time
 firesPerDay:.05,fireMaxHour:.01,spreadR:7,windR:3.5,spreadP:.14,bucket:.45,well:.5,wellR:32,volunteerR:40,volunteer:.12,smoulderH:[1,3],blazeH:[2,5],outP:.5,
 caps:{ruinBase:1,ruinPerPop:70,ruinMax:4},                      // buildings a single fire may ruin: 1 + pop/70, at most 4; after that "the line holds"
 fireDeath:.05,floodDeath:.02,rockDeath:.06,                      // only when nobody was warned and it is night or the place was unwatched; at most one death an episode
 bank:1.2,soakRain:.07,melt:.03,meltMonths:[2,3],drain:.018,gain:1.1,maxStage:2.2,floodAt:.35,rise:.08,fall:.04,quant:.25,floodSpoil:.15,reach:14,
 wallH:1.3,wallWork:40,wallBeam:12,wallAshlar:20,bagH:.6,bagHours:36,bagCost:10,
 slopeMin:.62,cand:10,rockRate:.05,slideSoak:1.5,thawMonths:[2,3],thawMul:1.6,runMin:8,runMax:30,signDays:[1,3],silent:.2,falseSign:.07,
 retainWork:50,retainBeam:6,retainAshlar:14,retainP:.85,netP:.55,plantP:.3,clearPerCell:1.2,ashlarPerCell:.6,
 workHr:4,minCrew:2,emergencyMul:3,repairPer:2,
 policyCost:{fireWatch:4,floodWorks:3,slopeWatch:3},rescueFloor:4,reliefOnce:1,
 act:{bucket:{cost:8,days:2},lane:{cost:12},sandbag:{cost:10},shore:{cost:14},close:{cost:6}},
 mood:{fire:-2,flood:-1,rock:-1,held:1,rebuild:1}};
const ROOF={thatch:3,timber:1.8,shingle:1.4,tile:.8,slate:.4};
const MAT={timber:1.4,mixed:1,stone:.35};
const HEARTH={bakery:1.8,oven:1.8,inn:1.6,tavern:1.6,smith:2.6,forge:2.6,kiln:2.6,bloomery:2.6,mill:1.2};
const FOUND_RE=/temple|castle|lodge|quay|bloomery|granary|windmill|great|town hall|hall of|tower|dome|court/i;
const ENV={};          // override anything: seed,world,buildings,grid,assets,agentsNear,critical,lanterns,wells,trees,cuts,workers,take,takeMat,giveMat,spoil,
                       // damage,ruin,bury,flood,displace,die,mood,cause,log,emit,relief,crisis,plots,plant
const fresh=()=>({dawns:0,hours:0,n:{},b:{},fires:[],episode:null,calm:0,
 soak:0,stage:0,peak:0,flooded:0,floodOn:0,walls:[],bags:[],breaks:[],defs:[],debris:[],jobs:[],jid:0,
 pending:null,signs:[],resp:{},causes:[],log:[],policy:{fireWatch:0,floodWorks:0,slopeWatch:0},lessons:{fire:0,flood:0,rock:0},
 relief:0,yieldMul:1,yieldDawns:0,
 stats:{fires:0,ruined:0,scorched:0,held:0,floods:0,flooded:0,sandbags:0,rocks:0,slides:0,buried:0,repelled:0,deaths:0,falseAlarms:0,cleared:0,stone:0},
 lastId:0});
let S=fresh();
let grace=cfg.graceDawns;
const say=t=>{try{if(ENV.log)ENV.log(t);else if(typeof log==='function')log(t)}catch(e){}};
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit(n,p)}catch(e){}};
// ---- seeded streams: hash(WORLD_SEED, name) ----
const seed=()=>ENV.seed?ENV.seed():(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126);
function H(...p){let h=(2166136261^(seed()|0))>>>0;const s=p.join('|');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
 h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;h=Math.imul(h,3266489917)>>>0;h^=h>>>16;return(h>>>0)/4294967296}
const R=(sys,i)=>H('dis',sys,i);
const tick=sys=>S.n[sys]=(S.n[sys]|0)+1;
const pick=(a,x)=>a[Math.min(a.length-1,Math.floor(x*a.length))];
const num=v=>Number.isFinite(v)?v:0;
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const inM=(m,[a,b])=>a<=b?(m>=a&&m<=b):(m>=a||m<=b);
// ---- the world, read through hooks. Defaults read the game's globals guardedly ----
function defWorld(){const W=(typeof OORT!=='undefined'&&OORT.weather)||{},A=typeof agents!=='undefined'?agents:[],E=typeof EC!=='undefined'?EC:null,T=typeof ST!=='undefined'?ST:null,D=typeof DR==='number'?DR:10;
 const day=typeof OORT!=='undefined'&&OORT.clock?OORT.clock.dayF||0:0,hour=typeof OORT!=='undefined'&&OORT.clock&&OORT.clock.hour!=null?OORT.clock.hour:(day%1)*24;
 const bl=A.filter(a=>a.job==='builder'),idle=bl.filter(a=>!a.task||a.task==='idle'||a.task.type==='idle').length;
 const night=typeof OORT!=='undefined'&&OORT.sky&&typeof OORT.sky.night==='number'?OORT.sky.night:(hour>=20||hour<5?1:hour>=18||hour<6?.5:0);
 return{started:typeof started==='undefined'?1:!!started,pop:A.length,hour,night,month:W.month!=null?W.month:4,rain:num(W.rain),wet:num(W.wet),wind:W.wind!=null?num(W.wind):.3,windDir:W.windDir!=null?W.windDir:0,
  builders:bl.length,idle,porters:A.filter(a=>a.job==='porter').length,wardens:A.filter(a=>a.job==='warden'||a.cstaff==='guard').length,
  chest:E?E.chest.v/D:0,payroll:typeof ecPayroll==='function'?ecPayroll()/D:A.length*.4,beam:T?num(T.beam):0,ashlar:T?num(T.ashlar):0,bread:T?num(T.bread):0,bell:0}}
const world=()=>Object.assign({started:1,pop:0,hour:12,night:0,month:4,rain:0,wet:0,wind:.3,windDir:0,builders:0,idle:0,porters:0,wardens:0,chest:0,payroll:1,beam:0,ashlar:0,bread:0,bell:0},ENV.world?ENV.world():defWorld());
function defBuildings(){const L=typeof lots!=='undefined'?lots:[],out=[];
 for(let i=0;i<L.length;i++){const l=L[i];if(!l||!l.done||l.x==null)continue;const nm=l.name||l.kind||'house',k=String(l.kind||nm).toLowerCase();
  out.push({id:l.sid||l.id||(k+'@'+Math.round(l.x)+','+Math.round(l.z)),x:l.x,z:l.z,y:l.y||0,kind:k,name:nm,roof:l.roof||null,mat:l.mat||null,found:!!(l.found||l.lodge||FOUND_RE.test(nm)),beds:k==='hall'?6:0,rad:l.rad||(l.b&&l.b.x1!=null?(l.b.x1-l.b.x0)/2:5)})}
 return out}
const buildings=()=>{const l=ENV.buildings?ENV.buildings():defBuildings();return l.filter(b=>b&&b.id!=null&&Number.isFinite(b.x)&&Number.isFinite(b.z))};
const roofOf=b=>b.roof&&ROOF[b.roof]!=null?b.roof:pick(['thatch','thatch','timber','timber','shingle','tile','slate'],H('roof',b.id));
const matOf=b=>b.mat&&MAT[b.mat]!=null?b.mat:(/stone|castle|temple|tower|granary/i.test(b.kind)?'stone':pick(['timber','timber','mixed','mixed','stone'],H('mat',b.id)));
const hearthOf=b=>{for(const k of Object.keys(HEARTH))if(new RegExp(k,'i').test(b.kind+' '+(b.name||'')))return HEARTH[k];return 1};
const isFound=b=>!!(b.found||FOUND_RE.test(b.name||'')||FOUND_RE.test(b.kind||''));
const bs=b=>S.b[b.id]||(S.b[b.id]={hp:100,st:'ok',since:S.hours});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// ---- grid: one cell array of ground heights and fresh water, built from ENV.grid() ----
let GR=null;
function grid(){if(GR&&!ENV.gridDirty)return GR;ENV.gridDirty=0;const g=ENV.grid?ENV.grid():null;if(!g)return GR=null;
 const W=g.GW,Hh=g.GH,h=new Float32Array(W*Hh),wet=new Uint8Array(W*Hh),riv=new Uint8Array(W*Hh);
 for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){const k=j*W+i;h[k]=g.h(i,j);wet[k]=g.water&&g.water(i,j)?1:0;riv[k]=g.river?(g.river(i,j)?1:0):wet[k]}
 GR={W,H:Hh,cs:g.cs||2,x0:g.x0||0,z0:g.z0||0,h,wet,riv,cands:null,cache:{}};return GR}
const cellOf=(g,x,z)=>{const i=Math.floor((x-g.x0)/g.cs),j=Math.floor((z-g.z0)/g.cs);return(i<0||j<0||i>=g.W||j>=g.H)?-1:j*g.W+i};
const cellXZ=(g,k)=>({x:g.x0+((k%g.W)+.5)*g.cs,z:g.z0+(Math.floor(k/g.W)+.5)*g.cs});
const hAtG=(g,x,z)=>{const k=cellOf(g,x,z);return k<0?0:g.h[k]};
function slopeAt(g,k){const i=k%g.W,j=Math.floor(k/g.W);if(i<1||j<1||i>=g.W-1||j>=g.H-1)return{s:0,dx:0,dz:0};
 const gx=(g.h[k+1]-g.h[k-1])/(2*g.cs),gz=(g.h[k+g.W]-g.h[k-g.W])/(2*g.cs),s=Math.hypot(gx,gz);return{s,dx:s?-gx/s:0,dz:s?-gz/s:0}}   // fall line points downhill
// ---- weather and the shared soak: the chain from rain to flood to slide ----
function soakStep(w){S.soak=Math.max(0,S.soak*(1-cfg.drain)+w.rain*cfg.soakRain+(inM(w.month,cfg.meltMonths)?cfg.melt*(.5+H('melt',S.hours>>3)):0)*(w.rain>.05?1:.5))}
const dryness=w=>clamp(1.15-w.rain*2-w.wet*.8-S.soak*.15,.15,1.3);
const windAlign=(w,dx,dz)=>{const wx=Math.cos(w.windDir||0),wz=Math.sin(w.windDir||0),m=Math.hypot(dx,dz)||1;return(dx*wx+dz*wz)/m};
// ---- cause log: for the Steward ledger and talk. {sys,kind,text,mag,ref,because} ----
function cause(kind,text,mag,ref,because){const c={sys:'disasters',kind,text,mag:mag||1,ref:ref||null,because:because||null,n:S.dawns,id:'dc'+(S.lastId++)};S.causes.push(c);if(S.causes.length>40)S.causes.shift();
 try{if(ENV.cause)ENV.cause(c);else if(typeof OORT!=='undefined'&&OORT.cause&&OORT.cause.log)OORT.cause.log(c)}catch(e){}emit('dis.cause',c);return c}
const note=t=>{S.log.push(t);if(S.log.length>14)S.log.shift();say(t)};
const hook=(n,...a)=>{try{return ENV[n]?ENV[n](...a):undefined}catch(e){}};
function moodAdd(n){if(!n)return;if(ENV.mood){ENV.mood(n);return}try{const F=G.FS||(typeof FS!=='undefined'?FS:null);if(F&&F.S&&typeof F.S.mood==='number')F.S.mood=clamp(F.S.mood+n,-10,10)}catch(e){}}
// ---- money, materials, workers ----
function take(n){n=Math.max(0,Math.floor(n));if(!n)return 0;if(ENV.take)return ENV.take(n)|0;return 0}
function takeMat(k,n){n=Math.max(0,Math.ceil(n));if(!n)return true;if(ENV.takeMat)return !!ENV.takeMat(k,n);if(typeof ST!=='undefined'&&ST&&num(ST[k])>=n){ST[k]-=n;return true}return false}
function giveMat(k,n){n=Math.max(0,Math.floor(n));if(!n)return;if(ENV.giveMat){ENV.giveMat(k,n);return}if(typeof ST!=='undefined'&&ST)ST[k]=num(ST[k])+n}
const haveMat=(w,k,n)=>ENV.haveMat?!!ENV.haveMat(k,n):(w[k]!=null?w[k]>=n:true);
function crew(w,emergency){const base=w.idle*1+w.porters*.4+(w.builders-w.idle)*.25;return Math.max(cfg.minCrew*(emergency?1:.5),base)}
// ---- jobs: the builders' list. work in units, one builder does cfg.workHr a game hour ----
function addJob(kind,x,z,work,o){o=o||{};const j={id:'j'+(S.jid++),kind,x,z,work,left:work,prio:o.prio!=null?o.prio:3,cost:o.cost||null,paid:0,data:o.data||null,note:o.note||''};S.jobs.push(j);return j}
function runJobs(w){if(!S.jobs.length)return;S.jobs.sort((a,b)=>a.prio-b.prio||(a.id<b.id?-1:1));
 let cap=crew(w,S.jobs[0].prio===0)*cfg.workHr;
 for(const j of S.jobs.slice()){if(cap<=0)break;
  if(j.cost&&!j.paid){const c=j.cost;if(!(haveMat(w,'beam',c.beam||0)&&haveMat(w,'ashlar',c.ashlar||0)))continue;if(c.beam&&!takeMat('beam',c.beam))continue;if(c.ashlar&&!takeMat('ashlar',c.ashlar)){giveMat('beam',c.beam||0);continue}j.paid=1}
  const mul=j.prio===0?cfg.emergencyMul:1,use=Math.min(cap,j.left/mul);j.left-=use*mul;cap-=use;if(j.left<=.001)finishJob(j)}}
function finishJob(j){S.jobs.splice(S.jobs.indexOf(j),1);const d=j.data||{};
 if(j.kind==='clear'){const D=S.debris.find(x=>x.id===d.id);if(D){S.debris.splice(S.debris.indexOf(D),1);hook('bury',D.cells,false);S.stats.cleared++;const st=Math.floor(D.cells.length*cfg.ashlarPerCell);giveMat('ashlar',st);S.stats.stone+=st;note('The way is clear again'+(st?`, and ${st} dressed stone came out of the fall.`:'.'));cause('cleared','Builders cleared the fall'+(st?` and kept ${st} stone`:'')+'.',1,d.id)}}
 else if(j.kind==='repair'){const b=S.b[d.id];if(b){b.hp=100;b.st='ok';hook('damage',d.bld,100,'repaired');hook('setOpen',d.bld,true);note(`${d.name||'A house'} is repaired and open again.`);moodAdd(cfg.mood.rebuild);cause('repaired',`${d.name||'A building'} was repaired.`,1,d.id)}}
 else if(j.kind==='wall'){S.walls.push({id:'w'+S.jid,x:j.x,z:j.z,len:d.len||14,h:d.h||cfg.wallH,hp:100,rot:d.rot||0});S.lessons.flood++;ENV.floodDirty=1;note('Builders finish a flood wall.');emit('dis.wall',{x:j.x,z:j.z});cause('wall','A flood wall now stands at the low ground.',1)}
 else if(j.kind==='lane'){S.breaks.push({id:'b'+S.jid,x:j.x,z:j.z,x2:d.x2,z2:d.z2,w:d.w||6});hook('clearLane',j.x,j.z,d.x2,d.z2,d.w||6);note('A fire break is cleared and kept bare.');emit('dis.break',{x:j.x,z:j.z});cause('lane','A fire break now cuts the roofs apart.',1)}
 else if(j.kind==='retain'){S.defs.push({id:'d'+S.jid,kind:d.kind||'retain',x:j.x,z:j.z,r:d.r||14,power:d.kind==='net'?cfg.netP:d.kind==='plant'?cfg.plantP:cfg.retainP,hp:100});if(ENV.gridDirty!==undefined)GR&&(GR.cands=null);note(d.kind==='net'?'A rock net is hung on the slope.':'A retaining wall is built under the cut.');emit('dis.defence',{x:j.x,z:j.z});cause('defence','The slope is held by new works.',1)}}
// ---- helpers for what stands near what ----
function neighbours(b,all,r){return all.filter(o=>o.id!==b.id&&dist(o,b)<=r)}
function inLane(a,b){for(const l of S.breaks){const d=segDist(l.x,l.z,l.x2,l.z2,(a.x+b.x)/2,(a.z+b.z)/2);if(d<=l.w/2+1.5&&crossSeg(a,b,l))return 1}return 0}
function segDist(x1,z1,x2,z2,px,pz){const dx=x2-x1,dz=z2-z1,L=dx*dx+dz*dz,t=L?clamp(((px-x1)*dx+(pz-z1)*dz)/L,0,1):0;return Math.hypot(px-(x1+t*dx),pz-(z1+t*dz))}
function crossSeg(a,b,l){const o=(p,q,r)=>(q.x-p.x)*(r.z-p.z)-(q.z-p.z)*(r.x-p.x),A={x:l.x,z:l.z},B={x:l.x2,z:l.z2};
 return o(a,b,A)*o(a,b,B)<=0&&o(A,B,a)*o(A,B,b)<=0}
function lanterns(x,z){return ENV.lanterns?num(ENV.lanterns(x,z)):0}
function wellsNear(x,z){const w=ENV.wells?ENV.wells():[];let n=0;for(const q of w)if(Math.hypot(q.x-x,q.z-z)<=cfg.wellR)n++;return n}
function agentsNear(x,z,r){return ENV.agentsNear?ENV.agentsNear(x,z,r):(typeof agents!=='undefined'?agents.filter(a=>!a.dead&&Math.hypot(a.x-x,a.z-z)<=r):[])}
function crit(x,z){return ENV.critical?!!ENV.critical(x,z):false}
const protectedPerson=a=>!!(a.own||a.pn&&a.pn.story)||['ruler','queen'].includes(a.job);
function death(a,why,where){if(!a||S.episode&&S.episode.died)return null;if(protectedPerson(a))return null;
 let m=null;try{m=ENV.die?ENV.die(a,why):(typeof SETB!=='undefined'&&SETB.die?SETB.die(a,why):null)}catch(e){}
 if(m){S.stats.deaths++;if(S.episode)S.episode.died=1;const t=`${a.name||'A neighbour'} was lost to the ${why==='fire'?'fire':why==='flood'?'flood':'fall'}${where?' at '+where:''}.`;note(t);cause('death.'+why,t,4,a.sid||a.name)}return m}
// ================= FIRE =================
function fireRisk(b,w,all){const r=ROOF[roofOf(b)]*MAT[matOf(b)]*hearthOf(b)*dryness(w)*(1+w.wind*.5)*(1+w.night*.25*(lanterns(b.x,b.z)>0?1:.4));
 const crowd=Math.min(1.5,.7+neighbours(b,all,cfg.spreadR).length*.15);return r*crowd}
function igniteChance(w,all){let sum=0,n=0;for(const b of all){const s=S.b[b.id];if(s&&s.st==='burning')continue;sum+=fireRisk(b,w,all);n++}if(!n)return{p:0,sum:0};
 const mean=sum/n,perDay=cfg.firesPerDay*(mean/1.6)*Math.min(2,n/20);return{p:Math.min(cfg.fireMaxHour,perDay/24),sum}}
function pickBuilding(w,all,i){const risk=all.map(b=>{const s=S.b[b.id];return s&&(s.st==='burning')?0:fireRisk(b,w,all)}),tot=risk.reduce((a,c)=>a+c,0);if(!tot)return null;let x=R('fire.pick',i)*tot;for(let k=0;k<all.length;k++){x-=risk[k];if(x<=0)return all[k]}return all[all.length-1]}
function detect(w,b,policy){const watch=(S.policy.fireWatch?.4:0)+Math.min(.35,lanterns(b.x,b.z)*.12)+(w.bell?.3:0)+Math.min(.2,agentsNear(b.x,b.z,22).length*.04);
 return clamp((w.night>.5?.28:.9)+watch,0,1)}
function ignite(w,all,why){const i=tick('fire'),b=pickBuilding(w,all,i);if(!b)return null;if(S.episode&&S.episode.kind!=='fire'&&cfg.maxEpisodes<=1)return null;
 const s=bs(b),sm=cfg.smoulderH,bl=cfg.blazeH,noticed=R('fire.notice',i)<detect(w,b);
 const f={id:'f'+(S.stats.fires++),bid:b.id,x:b.x,z:b.z,stage:'smoulder',hrs:0,smoulder:sm[0]+Math.floor(R('fire.sm',i)*(sm[1]-sm[0]+1)),blaze:bl[0]+Math.floor(R('fire.bl',i)*(bl[1]-bl[0]+1)),noticed,night:w.night>.5,cause:fireCause(b,w,i)};
 s.st='burning';S.fires.push(f);openEpisode('fire',w);hook('fireStart',f,b);
 const t=noticed?`Smoke at ${b.name||'a house'}. ${f.cause}`:`Fire has taken hold at ${b.name||'a house'} and nobody has seen it yet.`;
 note(t);cause('fire.start',t,3,f.id,wetChain(w));emit('dis.fire',{id:f.id,x:b.x,z:b.z,name:b.name});return f}
function wetChain(w){const a=[];if(w.rain<.05&&S.soak<.3)a.push('dry weather');if(w.wind>.6)a.push('a strong wind');return a.length?a:null}
function fireCause(b,w,i){const h=hearthOf(b);return pick(h>=2?['A forge ember caught the thatch.','A spark from the kiln found the rafters.']:h>=1.5?['The oven flue was dirty.','A spilled lamp in the kitchen.']:['A lamp was knocked over.','A hearth ember landed on the straw.','A chimney spark found the thatch.'],R('fire.cause',i))}
function openEpisode(kind,w){if(!S.episode)S.episode={kind,since:S.hours,ruined:0,scorched:0,hit:0,died:0,hrs:0,cap:Math.min(cfg.caps.ruinMax,cfg.caps.ruinBase+Math.floor(w.pop/cfg.caps.ruinPerPop))}}
function fightPower(f,b,w){const r=agentsNear(f.x,f.z,cfg.volunteerR).length*cfg.volunteer,c=(crew(w,true)*cfg.bucket*(f.noticed?1:.3)),wells=wellsNear(f.x,f.z)*cfg.well,watch=S.policy.fireWatch?.6:0,resp=S.resp.bucket?1:0;
 return (r+c+wells+watch+resp)*(f.noticed?1:.5)*(1+w.rain)}
function fireHour(w,all){const byId={};for(const b of all)byId[b.id]=b;
 for(const f of S.fires.slice()){const b=byId[f.bid];if(!b){S.fires.splice(S.fires.indexOf(f),1);continue}const s=bs(b);f.hrs++;
  if(f.stage==='smoulder'){f.noticed=f.noticed||R('fire.late',f.id+'|'+f.hrs)<detect(w,b)*.8;if(f.hrs>=f.smoulder){f.stage='blaze';f.hrs=0;if(f.night&&!f.noticed)note(`Flames show at ${b.name||'a house'}. The glow is bright against the dark.`);f.noticed=true;hook('fireBlaze',f,b)}continue}
  const power=fightPower(f,b,w),inten=ROOF[roofOf(b)]*MAT[matOf(b)]*(1+w.wind*.3),net=Math.max(0,inten-power)/Math.max(.5,inten);
  s.hp-=Math.max(0,(24*net)*(1-Math.min(.8,w.rain)));hook('damage',b,s.hp,'fire');
  // spread: a roof, a gap, a lane, the wind and the bucket line decide
  for(const o of all){if(o.id===b.id)continue;const so=S.b[o.id];if(so&&so.st==='burning'||so&&so.st==='ruin')continue;const d=dist(o,b);const reach=cfg.spreadR+Math.max(0,w.wind)*cfg.windR*Math.max(0,windAlign(w,o.x-b.x,o.z-b.z));if(d>reach)continue;
   const gap=d/reach,p=cfg.spreadP*ROOF[roofOf(o)]*MAT[matOf(o)]*dryness(w)*(1-gap*.7)*(inLane(b,o)?.1:1)*(1-clamp(power*.15,0,.6))*(isFound(o)?.5:1);
   if(R('fire.spread',f.id+'|'+o.id+'|'+f.hrs)<p){const t=bs(o);t.st='burning';const nf={id:'f'+(S.stats.fires++),bid:o.id,x:o.x,z:o.z,stage:'blaze',hrs:0,smoulder:0,blaze:3,noticed:true,night:f.night,cause:'The fire jumped the gap.',from:f.id};S.fires.push(nf);hook('fireStart',nf,o);hook('fireBlaze',nf,o);
    S.episode&&(S.episode.hit++);S.lessons.fire++;S.jumps=(S.jumps||[]).concat([{ax:b.x,az:b.z,bx:o.x,bz:o.z}]).slice(-6);note(`The fire jumps to ${o.name||'the next house'}.`);cause('fire.spread',`The fire jumped from ${b.name||'one roof'} to ${o.name||'the next'}.`,3,nf.id,[f.id])}}
  // out, ruined, or held
  const ep=S.episode,capped=ep&&ep.ruined>=ep.cap;
  if(s.hp<=0||f.hrs>=f.blaze&&net>.25&&R('fire.end',f.id+'|'+f.hrs)>cfg.outP){burnDown(f,b,s,w,all,capped)}
  else if(net<=.2&&f.hrs>=2||f.hrs>=f.blaze&&R('fire.end',f.id+'|'+f.hrs)<cfg.outP+power*.1||w.rain>.8&&R('fire.rain',f.id+'|'+f.hrs)<.4||capped&&f.hrs>=1){
   s.st=s.hp<60?'scorched':'ok';if(s.st==='scorched'){S.stats.scorched++;closeAndRepair(b,s)}else hook('damage',b,s.hp,'fire');
   S.fires.splice(S.fires.indexOf(f),1);hook('fireOut',f,b);S.stats.held++;moodAdd(cfg.mood.held);const t=capped?'The line holds. Neighbours and builders turn the fire at the last roof.':`The fire at ${b.name||'the house'} is out. The bucket line held.`;note(t);cause('fire.out',t,2,f.id)}}
 if(!S.fires.length&&S.episode&&S.episode.kind==='fire')closeEpisode(w)}
function burnDown(f,b,s,w,all,capped){S.fires.splice(S.fires.indexOf(f),1);const ep=S.episode;
 const canRuin=cfg.loss!=='damage'&&!isFound(b)&&!capped&&(cfg.loss==='real'||(roofOf(b)==='thatch'||roofOf(b)==='timber'||roofOf(b)==='shingle')&&matOf(b)!=='stone');
 if(canRuin){s.st='ruin';s.hp=0;ep&&ep.ruined++;S.stats.ruined++;hook('ruin',b);hook('fireOut',f,b);
  giveMat('beam',Math.round(6*.4));giveMat('ashlar',Math.round(matOf(b)==='stone'?5:2));
  const t=`${b.name||'A house'} has burned to the ground.`;note(t);cause('fire.ruin',t,4,f.id,[f.id]);emit('dis.ruined',{id:b.id,name:b.name});moodAdd(cfg.mood.fire);displace(b,3);hurt(f,b,w)}
 else{s.hp=Math.max(isFound(b)?25:20,s.hp);s.st='scorched';S.stats.scorched++;closeAndRepair(b,s);hook('fireOut',f,b);ep&&ep.scorched++;const t=`${b.name||'A house'} is gutted and scorched, but the walls stand. Builders will repair it.`;note(t);cause('fire.scorch',t,3,f.id,[f.id]);moodAdd(cfg.mood.fire+1);displace(b,2);hurt(f,b,w)}}
function hurt(f,b,w){if(f.noticed&&!f.night)return;if(S.resp.bucket&&f.noticed)return;
 const peo=agentsNear(b.x,b.z,b.rad||5).filter(a=>!a.dead);if(!peo.length)return;const a=peo[Math.floor(R('fire.vic',f.id)*peo.length)];
 if(R('fire.death',f.id)<cfg.fireDeath*(f.night?1.5:.5)*(f.noticed?.4:1))death(a,'fire',b.name)}
function closeAndRepair(b,s){hook('damage',b,s.hp,'fire');hook('setOpen',b,false);
 if(!S.jobs.some(j=>j.kind==='repair'&&j.data&&j.data.id===b.id))addJob('repair',b.x,b.z,Math.max(8,(100-s.hp)*cfg.repairPer/2),{prio:2,data:{id:b.id,name:b.name,bld:b}})}
function displace(b,days){hook('displace',b,days,b.beds||0)}
function closeEpisode(w){const ep=S.episode;if(!ep)return;S.episode=null;S.calm=0;rescue(ep,w)}
// lessons: after a fire jumped, builders cut a lane at that gap (the layout grows its own firebreaks)
function lessonsFire(w,all){const j=S.jumps;if(!j||!j.length||S.lessons.fire<=S.breaks.length)return;if(S.breaks.length+S.jobs.filter(x=>x.kind==='lane').length>=6)return;
 const g=j.shift(),mx=(g.ax+g.bx)/2,mz=(g.az+g.bz)/2,dx=g.bx-g.ax,dz=g.bz-g.az,L=Math.hypot(dx,dz)||1,px=-dz/L,pz=dx/L,half=Math.max(8,L*.9);
 if(S.breaks.some(l=>segDist(l.x,l.z,l.x2,l.z2,mx,mz)<4))return;
 addJob('lane',mx+px*half,mz+pz*half,18,{prio:3,data:{x2:mx-px*half,z2:mz-pz*half,w:6}})}
// ================= FLOOD =================
function floodCells(stage,key){const g=grid();if(!g||stage<=0.05)return new Set();const q=Math.round(stage/cfg.quant)*cfg.quant,ck=q.toFixed(2);if(g.cache[ck])return g.cache[ck];
 const out=new Set(),qu=[];for(let k=0;k<g.riv.length;k++)if(g.riv[k]){qu.push(k);out.add(k)}
 const surf=new Map();for(const k of qu)surf.set(k,g.h[k]+q);let head=0;
 while(head<qu.length){const k=qu[head++],sf=surf.get(k),i=k%g.W,j=Math.floor(k/g.W);
  for(const [di,dj] of[[1,0],[-1,0],[0,1],[0,-1]]){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=g.W||nj>=g.H)continue;const n=nj*g.W+ni;if(out.has(n)||g.wet[n]&&!g.riv[n])continue;if(g.h[n]<=sf&&(sf-g.h[n])<q+4){out.add(n);surf.set(n,sf);qu.push(n)}}}
 g.cache[ck]=out;return out}
function wallHeld(cx,cz,stage){for(const wl of S.walls){if(wl.hp>0&&Math.hypot(wl.x-cx,wl.z-cz)<=wl.len/2+cfg.reach*.5&&wl.h+.2>=stage)return 1}for(const bg of S.bags){if(Math.hypot(bg.x-cx,bg.z-cz)<=10&&cfg.bagH+.1>=stage)return 1}return 0}
function currentFlood(){const g=grid();if(!g||S.stage<=cfg.floodAt)return new Set();const base=floodCells(S.stage),out=new Set();for(const k of base){if(g.riv[k]){out.add(k);continue}const p=cellXZ(g,k);if(!wallHeld(p.x,p.z,S.stage))out.add(k)}return out}
let FL=new Set();const flooded=k=>FL.has(k);
function floodHour(w,all){soakStep(w);const g=grid();const target=Math.min(cfg.maxStage,Math.max(0,S.soak-cfg.bank)*cfg.gain);
 const prev=S.stage;S.stage+=clamp(target-S.stage,-cfg.fall,cfg.rise);if(S.stage<.001)S.stage=0;S.peak=Math.max(S.peak,S.stage);
 const was=S.floodOn;
 if(!was&&S.stage>=cfg.floodAt&&g&&canStart('flood')){S.floodOn=1;S.peak=S.stage;S.stats.floods++;openEpisode('flood',w);note('The river is over its banks.');cause('flood.start','The river has risen over its banks after the long rain.',3,null,['sustained rain']);emit('dis.flood.start',{stage:S.stage});moodAdd(cfg.mood.flood)}
 if(S.floodOn){if(Math.abs(S.stage-prev)>=.04||ENV.floodDirty){ENV.floodDirty=0;FL=currentFlood();hook('flood',FL,S.stage)}
  affect(w,all);
  if(S.stage<cfg.floodAt*.5&&target<cfg.floodAt*.5){S.floodOn=0;FL=new Set();hook('flood',FL,0);recede(w,all)}}
 for(const b of S.bags.slice()){b.left--;if(b.left<=0)S.bags.splice(S.bags.indexOf(b),1)}}
function affect(w,all){const g=grid();if(!g)return;let n=0;
 for(const b of all){const k=cellOf(g,b.x,b.z);if(k<0)continue;const s=bs(b);if(FL.has(k)){if(s.st==='ok'){s.st='flooded';s.since=S.hours;hook('setOpen',b,false);n++;S.stats.flooded++;
    s.wasFlooded=1;
    if(/granary|bakery|oven|store|market|shop/i.test(b.kind+' '+(b.name||''))){hook('spoil',cfg.floodSpoil);S.yieldMul=Math.min(S.yieldMul,.9);S.yieldDawns=Math.max(S.yieldDawns,10)}
    displace(b,2);if(w.night>.5&&S.stage>1.5&&R('flood.hurt',b.id+'|'+S.hours)<cfg.floodDeath&&!S.resp.close&&!S.policy.floodWorks){const p=agentsNear(b.x,b.z,b.rad||5);if(p.length)death(p[0],'flood',b.name)}}}}
 if(n){const t=`${n} building${n>1?'s are':' is'} standing in water.`;note(t);cause('flood.hit',t,3,null,['the river over its banks'])}
 if(!S.floodNoted&&S.stage>=1.4){S.floodNoted=1;note('The river runs high and fast. Folk are moving what they can to the upper terraces.')}}
function recede(w,all){S.floodNoted=0;let n=0;const g=grid();
 for(const b of all){const s=S.b[b.id];if(s&&s.st==='flooded'){s.st='ok';hook('setOpen',b,true);n++}}
 const t=n?`The river is back in its bed. ${n} building${n>1?'s are':' is'} dry and open again; the silt will be swept out.`:'The river is back in its bed.';note(t);cause('flood.end',t,2,null,null);emit('dis.flood.end',{peak:S.peak});S.lessons.flood++;
 lessonFlood(all,w);S.peak=0;if(S.episode&&S.episode.kind==='flood')closeEpisode(w)}
function lessonFlood(all,w){const g=grid();if(!g||S.walls.length+S.jobs.filter(x=>x.kind==='wall').length>=4)return;
 const hit=all.filter(b=>{const s=S.b[b.id];return s&&s.st==='ok'&&s.since>S.hours-80&&s.wasFlooded});if(!hit.length)return;
 let cx=0,cz=0;for(const b of hit){cx+=b.x;cz+=b.z}cx/=hit.length;cz/=hit.length;
 addJob('wall',cx,cz,cfg.wallWork,{prio:3,cost:{beam:cfg.wallBeam,ashlar:cfg.wallAshlar},data:{len:14+Math.min(16,hit.length*3),h:clamp(S.peak+.4,cfg.wallH,2.4)}})}
// ================= ROCKFALL AND LANDSLIDE =================
function candidates(){const g=grid();if(!g)return[];if(g.cands)return g.cands;const out=[],st=Math.max(2,Math.round(cfg.cand/g.cs));
 for(let j=2;j<g.H-2;j+=st)for(let i=2;i<g.W-2;i+=st){const k=j*g.W+i,sl=slopeAt(g,k);if(sl.s<cfg.slopeMin)continue;const p=cellXZ(g,k);if(g.wet[k])continue;
  out.push({k,x:p.x,z:p.z,s:sl.s,dx:sl.dx,dz:sl.dz,len:cfg.runMin+Math.min(1,(sl.s-cfg.slopeMin)/.6)*(cfg.runMax-cfg.runMin)})}
 return g.cands=out}
function exposure(c,all){let n=0;for(let t=4;t<=c.len;t+=4){const x=c.x+c.dx*t,z=c.z+c.dz*t;for(const b of all)if(Math.hypot(b.x-x,b.z-z)<(b.rad||5)+3){n+=isFound(b)?1.5:1}
  if(ENV.pathAt&&ENV.pathAt(x,z))n+=.6;if(crit(x,z))n+=1.5}return n}
function defCover(x,z){let p=0;for(const d of S.defs){if(Math.hypot(d.x-x,d.z-z)<=d.r)p=Math.max(p,d.power*(d.hp/100))}return p}
function rockRisk(c,all){const trees=ENV.trees?clamp(ENV.trees(c.x,c.z),0,1):.3,cuts=ENV.cuts?ENV.cuts(c.x,c.z):0;
 return c.s*(1+Math.min(2,cuts*.5))*(1-trees*.5)*(1-defCover(c.x,c.z))*Math.min(3,exposure(c,all))}
const SIGNS={any:['A few stones lie in the road that were not there yesterday.','Dust hung on the cliff face at noon.','The river sounds different tonight.','A dog would not cross the lower yard.','A hearth smoked back for no reason.','Gulls wheeled inland all morning.'],
 fire:['The thatch is dry as paper on the high row.','A smell of old smoke after the wind turned.','Someone found a scorch on a doorpost and cannot say how.'],
 flood:['The river runs brown and loud under the ford.','Fish are rising where there is no weed.','The stepping stones at the Bend are covered.','The old high-water mark on the quay stone is wet again.'],
 rock:['Small stones are trickling down the north cut.','A crack has opened behind the upper terrace wall.','Goats refuse the grass under the north face.','A tree on the slope leans a little more each day.']};
function addSign(kind,real,src){const i=tick('sign'),pool=real&&R('sign.kind',i)<.4?SIGNS[kind]:SIGNS.any,t=pick(pool,R('sign.text',i));
 S.signs.push({id:'ds'+i,text:t,n:S.dawns,real:real?1:0,kind:real?kind:null,src:src||null});if(S.signs.length>8)S.signs.shift();cause('sign',t,1,'ds'+i);note(t)}
function rockDawn(w,all){const g=grid();if(!g||!canStart('rock'))return;const cs=candidates();if(!cs.length)return;
 if(S.pending&&S.pending.kind==='rock'){const P=S.pending;if(!P.silent&&!P.signed){addSign('rock',1,P.src);P.signed=1}P.left--;if(P.left<=0){S.pending=null;rockStrike(P,w,all)}return}
 const thaw=inM(w.month,cfg.thawMonths)?cfg.thawMul:1,wet=.3+S.soak/cfg.bank,rate=cfg.rockRate*wet*thaw,hi=S.soak>=cfg.slideSoak;
 if(R('rock.roll',tick('rr'))>=rate){if(R('rock.false',tick('rf'))<cfg.falseSign*(1+(S.policy.slopeWatch?-.5:0)))addSign(null,0);return}
 let tot=0;const wts=cs.map(c=>{const r=rockRisk(c,all);tot+=r;return r});if(tot<=0)return;let x=R('rock.pick',tick('rp'))*tot,c=cs[cs.length-1];for(let k=0;k<cs.length;k++){x-=wts[k];if(x<=0){c=cs[k];break}}
 const kind=hi&&R('rock.kind',tick('rk'))<.5?'slide':'rock',i=S.stats.rocks+S.stats.slides+S.stats.repelled;
 S.pending={kind:'rock',slide:kind==='slide',src:{x:c.x,z:c.z,dx:c.dx,dz:c.dz,len:c.len*(kind==='slide'?1.4:1),s:c.s},left:cfg.signDays[0]+Math.floor(R('rock.lead',i)*(cfg.signDays[1]-cfg.signDays[0]+1)),silent:R('rock.silent',i)<cfg.silent*(S.policy.slopeWatch?.4:1),signed:0}}
function rockStrike(P,w,all){const g=grid(),s=P.src,id='x'+(S.stats.rocks+S.stats.slides),cells=[];
 const covered=S.resp.shore||defCover(s.x,s.z)>R('rock.cover',id),closed=S.resp.close;
 const wd=P.slide?3:1,len=s.len;
 for(let t=2;t<=len;t+=g.cs)for(let o=-wd;o<=wd;o++){const x=s.x+s.dx*t-s.dz*o*g.cs*.9,z=s.z+s.dz*t+s.dx*o*g.cs*.9,k=cellOf(g,x,z);if(k>=0&&!g.wet[k]&&!cells.includes(k)&&R('rock.cell',id+'|'+t+'|'+o)<(P.slide?.8:.65))cells.push(k)}
 if(covered){S.stats.repelled++;const st=Math.round(cells.length*.3);giveMat('ashlar',st);const t=`Stones came down the ${P.slide?'slope':'cut'} and the ${S.resp.shore?'shoring':'retaining wall'} held them. ${st?`${st} stone to be salvaged.`:''}`;note(t);cause('rock.repelled',t,2,id);moodAdd(cfg.mood.held);return}
 if(!cells.length)return;if(P.slide)S.stats.slides++;else S.stats.rocks++;openEpisode('rock',w);
 const D={id,cells,slide:P.slide,x:s.x+s.dx*len*.5,z:s.z+s.dz*len*.5};S.debris.push(D);S.stats.buried+=cells.length;hook('bury',cells,true,D);
 // buildings under the line
 let hit=0;for(const b of all){const d=segDist(s.x,s.z,s.x+s.dx*len,s.z+s.dz*len,b.x,b.z);if(d<(b.rad||5)+wd*g.cs){const st=bs(b);if(st.st==='ruin')continue;st.hp-=P.slide?70:35;hit++;
   if(st.hp<=0&&cfg.loss!=='damage'&&!isFound(b)&&(cfg.loss==='real'||/hut|shed|shack|cottage|house|hall/i.test(b.kind))&&S.episode.ruined<S.episode.cap){st.st='ruin';S.episode.ruined++;S.stats.ruined++;hook('ruin',b);note(`${b.name||'A house'} lies under the slide.`);cause('rock.ruin',`${b.name||'A house'} was buried by the ${P.slide?'landslide':'rockfall'}.`,4,id);displace(b,3)}
   else{st.hp=Math.max(15,st.hp);st.st='scorched';closeAndRepair(b,st);hook('damage',b,st.hp,'rock')}}}
 const t=`${P.slide?'A landslide':'A rockfall'} came down in the night. ${cells.length} paths and yards are buried${hit?`, and ${hit} building${hit>1?'s are':' is'} damaged`:''}.`;note(t);cause(P.slide?'rock.slide':'rock.fall',t,4,id,['long rain and thaw']);emit('dis.rock',{x:s.x,z:s.z,cells:cells.length,slide:P.slide});moodAdd(cfg.mood.rock);
 // who was on the path
 if(!closed&&(w.night>.5||P.silent)){const mid=D;const p=agentsNear(mid.x,mid.z,Math.max(6,len*.5)).filter(a=>!a.dead);if(p.length&&R('rock.death',id)<cfg.rockDeath*(P.slide?2:1))death(p[0],'rock','the lower path')}
 // clearing: critical routes first, and a way is always dug through by the next dawn
 const crits=cells.some(k=>{const q=cellXZ(g,k);return crit(q.x,q.z)});
 addJob('clear',D.x,D.z,Math.max(6,cells.length*cfg.clearPerCell),{prio:crits?0:1,data:{id}});
 if(crits){note('Neighbours begin digging a way through at once.');cause('rescue','A way through the fall is being dug first, for the main route.',2,id)}
 S.lessons.rock++;lessonRock(s,P.slide,all)}
function lessonRock(s,slide,all){if(S.defs.length+S.jobs.filter(j=>j.kind==='retain').length>=5)return;if(S.defs.some(d=>Math.hypot(d.x-s.x,d.z-s.z)<d.r))return;
 addJob('retain',s.x,s.z,cfg.retainWork,{prio:3,cost:{beam:cfg.retainBeam,ashlar:cfg.retainAshlar},data:{kind:slide?'retain':'net',r:14}})}
// ================= episodes, rescue, calm =================
function canStart(kind){if(!cfg.on||grace>0)return false;if(S.calm<cfg.calmHours)return false;if(S.episode&&S.episode.kind!==kind&&cfg.maxEpisodes<=1)return false;
 try{if(ENV.crisis?ENV.crisis():(typeof SETB!=='undefined'&&SETB.crisis&&SETB.crisis()))return false}catch(e){}   // misfortunes do not pile on a town already in famine or without wages
 return true}
function rescue(ep,w){const severe=ep.ruined>=2||ep.scorched>=3||ep.hit>=3||S.stats.flooded>=6&&ep.kind==='flood';S.stats.severe=(S.stats.severe|0)+(severe?1:0);
 if(severe){const floor=w.payroll*cfg.rescueFloor;if(w.chest<floor&&S.relief<cfg.reliefOnce+1){S.relief++;let t='';try{if(ENV.relief)ENV.relief('coin',1);else if(typeof SETB!=='undefined'&&SETB.relief){SETB.relief('coin',1)}}catch(e){}
   t='A merchant house in the river towns lends the Chest a purse to rebuild. No hard terms.';note(t);cause('rescue',t,2,ep.kind)}
  else{const t='Neighbours give time and beams. The rebuilding begins at once.';note(t);cause('rescue',t,2,ep.kind)}}
 emit('dis.episode.end',{kind:ep.kind,ruined:ep.ruined,scorched:ep.scorched,severe})}
// ================= policy and responses (Court and Steward) =================
function setPolicy(k,on){if(!(k in S.policy))return{ok:0,why:'The Court has no such ordinance.'};S.policy[k]=on?1:0;note({fireWatch:on?'The Court orders a fire watch: bells, buckets and lanterns kept ready.':'The fire watch is stood down.',floodWorks:on?'The Court orders flood works: walls and sandbags before the river rises.':'The flood works are stood down.',slopeWatch:on?'The Court posts slope watchers under the cuts.':'The slope watchers are stood down.'}[k]);return{ok:1}}
function policyDawn(w){for(const k of Object.keys(S.policy)){if(!S.policy[k])continue;const c=cfg.policyCost[k],paid=take(Math.min(c,Math.floor(w.chest)));if(paid<c){S.policy[k]=0;note('The Chest could not pay the '+({fireWatch:'fire watch',floodWorks:'flood works',slopeWatch:'slope watchers'}[k])+'; it is stood down for now.')}}
 if(S.policy.floodWorks&&S.stage<cfg.floodAt&&S.walls.length+S.jobs.filter(j=>j.kind==='wall').length<3&&grid()){const g=grid(),all=buildings(),low=all.filter(b=>{const k=cellOf(g,b.x,b.z);return k>=0&&floodCells(1.2).has(k)});if(low.length){let cx=0,cz=0;for(const b of low){cx+=b.x;cz+=b.z}addJob('wall',cx/low.length,cz/low.length,cfg.wallWork,{prio:3,cost:{beam:cfg.wallBeam,ashlar:cfg.wallAshlar},data:{len:16,h:1.5}})}}
 if(S.policy.slopeWatch&&S.defs.length+S.jobs.filter(j=>j.kind==='retain').length<3&&grid()){const all=buildings(),cs=candidates();let best=null,bw=0;for(const c of cs){const r=rockRisk(c,all);if(r>bw){bw=r;best=c}}if(best)addJob('retain',best.x,best.z,cfg.retainWork,{prio:3,cost:{beam:cfg.retainBeam,ashlar:cfg.retainAshlar},data:{kind:'retain',r:14}})}}
const COVERS={bucket:'fire',lane:'fire',sandbag:'flood',shore:'rock',close:'rock'};
function act(k,at){const A=cfg.act[k];if(!A)return{ok:0,why:'Nothing like that is in the Steward\'s power.'};const w=world();const paid=take(Math.min(A.cost,Math.floor(w.chest)));let text='';
 if(k==='bucket'){S.resp.bucket=A.days;text='You send buckets and ladders to every hearth row and put a bell on the green.'}
 else if(k==='lane'){const g=at||(S.fires[0]?{x:S.fires[0].x,z:S.fires[0].z}:null);if(!g)return{ok:0,why:'Say where the lane should be cut.'};addJob('lane',g.x-6,g.z,14,{prio:1,data:{x2:g.x+6,z2:g.z,w:6}});text='Builders begin cutting a fire lane through the roofs.'}
 else if(k==='sandbag'){const g=at||(S.floodOn?lowestWet():null);if(!g)return{ok:0,why:'The river is not up. Sandbags would only be in the way.'};S.bags.push({x:g.x,z:g.z,left:cfg.bagHours});S.stats.sandbags++;ENV.floodDirty=1;text='Folk fill sacks and stack them along the low yards.'}
 else if(k==='shore'){S.resp.shore=cfg.act.bucket.days;text='You have the north cut shored with timber and stone, for now.'}
 else if(k==='close'){S.resp.close=A.days||2;text='You close the lower paths under the cut and set a warden at each end.'}
 note(text);emit('dis.act',{k});return{ok:1,text,paid}}
function lowestWet(){const g=grid();if(!g)return null;const all=buildings();let best=null,bh=1e9;for(const b of all){const h=hAtG(g,b.x,b.z);if(h<bh&&FL.has(cellOf(g,b.x,b.z))){bh=h;best=b}}return best?{x:best.x,z:best.z}:null}
// ================= the clock =================
function hour(){if(!cfg.on)return;const w=world();if(!w.started)return;S.hours++;S.calm=S.episode?S.calm:S.calm+1;
 const all=buildings();if(w.pop<cfg.minPop||all.length<cfg.minBuilt){soakStep(w);runJobs(w);return}
 floodHour(w,all);fireHour(w,all);
 if(!S.fires.length&&canStart('fire')){const c=igniteChance(w,all);if(c.p>0&&R('fire.roll',tick('fr'))<c.p)ignite(w,all,'start')}
 lessonsFire(w,all);runJobs(w);
 if(S.resp.bucket&&(S.hours%24===0))delete S.resp.bucket}
function dawn(){if(!cfg.on)return;S.dawns++;if(grace>0)grace--;const w=world();if(!w.started)return;
 for(const k of Object.keys(S.resp)){if(typeof S.resp[k]==='number'){S.resp[k]--;if(S.resp[k]<=0)delete S.resp[k]}}
 const all=buildings();policyDawn(w);
 if(w.pop>=cfg.minPop&&all.length>=cfg.minBuilt){rockDawn(w,all);floodSign(w);
  if(S.yieldDawns>0&&--S.yieldDawns===0)S.yieldMul=1}
 // bury: debris in the critical route is dug through by next dawn, whatever the crew
 for(const D of S.debris){const g=grid();if(!g)continue;if(D.cells.some(k=>{const p=cellXZ(g,k);return crit(p.x,p.z)})){const j=S.jobs.find(x=>x.kind==='clear'&&x.data&&x.data.id===D.id);if(j&&j.prio!==0){j.prio=0}}}
 for(const [id,s] of Object.entries(S.b)){if(s.st==='scorched'&&!S.jobs.some(j=>j.kind==='repair'&&j.data&&j.data.id===id))s.st='ok'}
 emit('dis.mods',mods());return mods()}
function floodSign(w){if(S.stage>=cfg.floodAt||S.floodOn)return;if(S.soak>=cfg.bank*.55&&S.soak<cfg.bank+.4&&!(S.signs.length&&S.signs[S.signs.length-1].kind==='flood'&&S.dawns-S.signs[S.signs.length-1].n<2)){
  if(R('flood.sign',tick('fs'))<.6)addSign('flood',1)}else if(R('flood.false',tick('ff'))<cfg.falseSign*.5)addSign(null,0)}
// ---- views and talk ----
const mods=()=>({yieldMul:S.yieldMul,flooded:FL.size,fires:S.fires.length,debris:S.debris.length,episode:S.episode?S.episode.kind:'',calm:S.calm>=cfg.calmHours});
function lights(){const out=[];for(const f of S.fires)if(f.stage==='blaze')out.push({x:f.x,z:f.z,i:1,r:42,kind:'fire',id:f.id});else out.push({x:f.x,z:f.z,i:.35,r:14,kind:'smoulder',id:f.id});return out}
function view(){return{fires:S.fires.map(f=>({id:f.id,x:f.x,z:f.z,stage:f.stage,noticed:f.noticed})),stage:+S.stage.toFixed(2),flooding:!!S.floodOn,flooded:FL.size,debris:S.debris.length,walls:S.walls.length,bags:S.bags.length,breaks:S.breaks.length,defences:S.defs.length,jobs:S.jobs.map(j=>({id:j.id,kind:j.kind,left:Math.ceil(j.left),prio:j.prio})),policy:Object.assign({},S.policy),signs:S.signs.slice(-3).map(x=>({id:x.id,text:x.text})),stats:Object.assign({},S.stats),mods:mods()}}
function ledgerLine(){const b=[];if(S.fires.length)b.push(`${S.fires.length} fire${S.fires.length>1?'s':''} burning`);if(S.floodOn)b.push(`river ${S.stage.toFixed(1)} m over its banks`);if(S.debris.length)b.push(`${S.debris.length} fall${S.debris.length>1?'s':''} to clear`);
 const r=S.jobs.filter(j=>j.kind==='repair').length;if(r)b.push(`${r} repair${r>1?'s':''} under way`);const last=S.causes.slice(-1)[0];if(last&&S.dawns-last.n<8&&!/^sign/.test(last.kind)&&b.length<2)b.push(last.text);return b.length?'Hazards: '+b.join('; ')+'.':''}
const causes=()=>S.causes.slice();
function remark(a){const c=S.causes.slice(-6).filter(x=>x.kind!=='sign'&&S.dawns-x.n<24);const sg=S.signs.slice(-1)[0];const pool=c.map(x=>x.text);if(sg&&S.dawns-sg.n<6)pool.push(sg.text);return pool.length?pick(pool,H('remark',a&&(a.sid||a.name),S.dawns)):null}
// site hints for the layout: hazard-aware placement without hard rules (houses sited by traffic and jobs, nudged off the river bed and the slide run)
function siteRisk(x,z){const g=grid();if(!g)return 0;const k=cellOf(g,x,z);let r=0;if(k>=0&&floodCells(1.4).has(k))r+=.5;if(k>=0&&S.peak>0&&FL.has(k))r+=.3;
 for(const c of candidates()){const t=(x-c.x)*c.dx+(z-c.z)*c.dz;if(t<0||t>c.len)continue;const d=Math.abs((x-c.x)*-c.dz+(z-c.z)*c.dx);if(d<8)r+=.3*Math.min(1,c.s)*(1-defCover(c.x,c.z))}return Math.min(1,r)}
function keepClear(x,z,rad){for(const l of S.breaks)if(segDist(l.x,l.z,l.x2,l.z2,x,z)<l.w/2+(rad||0))return true;return false}
// ---- save, load, migrate ----
const VER=1;
function save(){return{v:VER,dawns:S.dawns,hours:S.hours,n:S.n,b:S.b,fires:S.fires,episode:S.episode,calm:S.calm,soak:+S.soak.toFixed(3),stage:+S.stage.toFixed(3),peak:+S.peak.toFixed(3),floodOn:S.floodOn,walls:S.walls,bags:S.bags,breaks:S.breaks,defs:S.defs,
 debris:S.debris,jobs:S.jobs.map(j=>{const c=Object.assign({},j);if(c.data&&c.data.bld){c.data=Object.assign({},c.data);delete c.data.bld}return c}),jid:S.jid,pending:S.pending,signs:S.signs.slice(-8),resp:S.resp,causes:S.causes.slice(-40),log:S.log.slice(-14),policy:S.policy,lessons:S.lessons,relief:S.relief,yieldMul:S.yieldMul,stats:S.stats,lastId:S.lastId,jumps:S.jumps||[]}}
function load(d){const f=fresh();if(!d||typeof d!=='object'){S=f;FL=new Set();grace=cfg.graceDawns;return}
 const o=(x,def)=>(x&&typeof x==='object'&&!Array.isArray(x))?Object.assign({},def,x):def,a=(x,m)=>Array.isArray(x)?x.slice(-m):[];
 S=Object.assign(f,{dawns:d.dawns|0,hours:d.hours|0,n:o(d.n,{}),b:o(d.b,{}),fires:a(d.fires,40),episode:d.episode&&d.episode.kind?d.episode:null,calm:d.calm!=null?d.calm|0:cfg.calmHours,soak:Math.max(0,num(d.soak)),stage:Math.max(0,num(d.stage)),peak:num(d.peak),floodOn:d.floodOn?1:0,
  walls:a(d.walls,12),bags:a(d.bags,12),breaks:a(d.breaks,12),defs:a(d.defs,12),debris:a(d.debris,12),jobs:a(d.jobs,40),jid:d.jid|0,pending:d.pending&&d.pending.kind?d.pending:null,signs:a(d.signs,8),resp:o(d.resp,{}),causes:a(d.causes,40),log:a(d.log,14),
  policy:o(d.policy,f.policy),lessons:o(d.lessons,f.lessons),relief:d.relief|0,yieldMul:d.yieldMul!=null?clamp(num(d.yieldMul),.4,1.2):1,stats:Object.assign({},f.stats,d.stats),lastId:d.lastId|0,jumps:a(d.jumps,6)});
 FL=new Set();grace=cfg.graceDawns;ENV.floodDirty=1}
const migrate={0:d=>Object.assign({v:1},d||{})};
// after load, put the world back: ruins stay ruins, closed buildings stay closed, debris and flood cells are re-applied once the buildings exist
function restore(){const all=buildings(),byId={};for(const b of all)byId[b.id]=b;let n=0;
 for(const [id,s] of Object.entries(S.b)){const b=byId[id];if(!b)continue;if(s.st==='ruin'){hook('ruin',b);n++}else if(s.st==='scorched'||s.st==='flooded'){hook('setOpen',b,false);hook('damage',b,s.hp,'restore');
   if(s.st==='scorched'&&!S.jobs.some(j=>j.kind==='repair'&&j.data&&j.data.id===id))addJob('repair',b.x,b.z,Math.max(8,(100-s.hp)*cfg.repairPer/2),{prio:2,data:{id,name:b.name,bld:b}})}}
 for(const j of S.jobs)if(j.kind==='repair'&&j.data&&!j.data.bld)j.data.bld=byId[j.data.id]||null;
 for(const D of S.debris)hook('bury',D.cells,true,D);
 if(S.floodOn){FL=currentFlood();hook('flood',FL,S.stage)}
 for(const f of S.fires){const b=byId[f.bid];if(b){hook('fireStart',f,b);if(f.stage==='blaze')hook('fireBlaze',f,b)}}
 return n}
function reset(){S=fresh();FL=new Set();grace=cfg.graceDawns;GR=null}
const api={cfg,ENV,get S(){return S},H,R,hour,dawn,mods,view,lights,ledgerLine,causes,remark,act,setPolicy,siteRisk,keepClear,flooded,floodCells,candidates,fireRisk,igniteChance,ignite,addJob,addSign,save,load,migrate,restore,reset,VER,
 setGrace:n=>{grace=n|0},grid,world,buildings,currentFlood,soakStep,runJobs,roofOf,matOf,isFound,rockStrike};
return api})();
if(typeof module!=='undefined')module.exports=DIS;
// ---- game wiring (inlined after setbacks.js, waterguard.js, weather.js, demolish.js; skipped under node) ----
if(typeof OORT!=='undefined'&&typeof agents!=='undefined'&&typeof document!=='undefined'){
 (function(){
  OORT.on('hour','disasters',()=>DIS.hour(),{order:40});
  OORT.on('dawn','disasters',()=>DIS.dawn(),{order:62});
  if(OORT.save&&OORT.save.register)OORT.save.register('disasters',{version:DIS.VER,order:80,save:()=>DIS.save(),load:d=>{DIS.load(d);setTimeout(()=>DIS.restore(),1900)},migrate:{0:d=>DIS.migrate[0](d)}});
  window.__DIS=DIS})()}
