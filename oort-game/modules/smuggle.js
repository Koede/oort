// ---------- Smuggling routes by boat: night boats run contraband into the cove, the Court decides how hard the wardens look, strong towns get quiet trouble ----------
// Inline AFTER tidewrack2.js, court.js, fishing.js, pierworks.js (see smuggle.ADOPT.md). Also runs headless under node (module.exports) for smuggle.test.js.
// Forest, 27 Nov 2026: smuggling routes by boat for illicit goods; raiders against a strong town change tactics to theft, smuggling and sabotage; setbacks never end the game.
// Rules kept: seeded from WORLD_SEED plus stable ids (rng(name)), no unseeded randomness, no day-number triggers (state and own counters only), coin conserved (every coin move is a transfer
// between EC.player / EC.hearth / EC.chest / EC.sunk), nobody dies here, losses are capped and floored, old saves load clean. Every number is a tuning guess (TG).
const SMUG=(function(){
'use strict';
const G=typeof globalThis!=='undefined'?globalThis:window;
const cfg={on:true,
 firstShacks:3,perRoute:4,maxRoutes:4,                 // routes whispered about as Tidewrack grows (finished stalls): 1 at 3, 2 at 7, 3 at 11, 4 at 15
 cool:[2,5],heatUp:.05,heatDown:.02,heatMax:.3,        // dawns between a route's runs (seeded), heat a route gains per landing and sheds per dawn (more heat, more catches)
 catch:{protect:.03,tax:.12,expose:.35},raidAdd:.2,watchMul:1.5,catchMax:.85,   // base chance a run is caught by Court mode; open raid days add; the player's 'watch' response multiplies
 holdDays:2,fineEach:3,trustHit:1,                      // a caught boat is held this many dawns; fine in drips per unit (a counter, no coin moves); Tidewrack trust lost
 stakes:[10,20,40],backMult:1.4,backMax:2,              // player backs a run: stake (to sunk) returns stake x backMult from the Hearth Fund if it lands, nothing if caught
 tipDays:3,                                             // a tip-off darkens a route this many dawns
 grainMax:12,grainPer:3,                                // relief runs: only while bread < 2 per person; loaves per unit of cargo, capped per run
 theftGap:3,theftStock:.1,theftChest:.04,theftMax:30,chestFloor:25,   // theft: dawns between thefts, fraction of a store, fraction of the Chest, cap in dr, the Chest is never taken below this
 sabotage:[1,3],                                        // dawns a sabotaged boat stays in
 sea:-11.9,farZ:150};
const ENV={day:null,hour:null,emit:null,log:null,seed:null,mode:null,y:null};
const NAMES=['the Fogline','Gull Reach','the Salt Ledger','Lanternwater','the Quiet Channel','Moth Passage','the Slate Run','Cormorant Way','the Back Tide'];
const GOODS=[['pepper in oilcloth','spice'],['tallow candles','light'],['Selvari lace','cloth'],['casks of rum','drink'],['dream-salt','salt'],['sealed seer ink','ink'],['sacks of river-grain','grain']];
const S={routes:[],backed:{},owed:0,held:{},dawns:0,recent:[],lastTheft:-99,stats:{runs:0,landed:0,caught:0,theft:0,sabotage:0,tipped:0,backed:0,won:0,lost:0,seized:0,stolen:0,relief:0},log:[]};
const say=t=>{try{if(ENV.log)ENV.log(t);else if(typeof log==='function')log(t)}catch(e){}};
const emit=(n,p)=>{try{if(ENV.emit)ENV.emit(n,p);else if(typeof OORT!=='undefined'&&OORT.emit)OORT.emit(n,p)}catch(e){}};
const note=t=>{S.log.push(t);if(S.log.length>14)S.log.shift();say(t)};
const cause=(t,tag)=>{try{if(typeof OORT!=='undefined'&&OORT.cause&&OORT.cause.log)OORT.cause.log(t,{sys:'smuggle',tag:tag||''})}catch(e){}};
const day=()=>ENV.day?ENV.day():(typeof OORT!=='undefined'&&OORT.clock&&OORT.clock.day!=null?OORT.clock.day:(typeof G.day==='number'?G.day:0));
const hourNow=()=>ENV.hour?ENV.hour():(typeof G.hour==='function'?G.hour():(typeof hour==='function'?hour():12));
const SH=()=>(typeof SHANTY!=='undefined'?SHANTY:G.SHANTY)||null,TW=()=>G.__TW2||null,ECX=()=>(typeof EC!=='undefined'&&EC)?EC:null,DRP=()=>typeof DR==='number'?DR:10;
function rng(name){let h=(2166136261^((ENV.seed?ENV.seed():(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126))|0))>>>0;for(let i=0;i<name.length;i++){h^=name.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
 return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const pick=(r,a)=>a[Math.floor(r()*a.length)];
// ---------- the state of the cove decides everything ----------
function stalls(){const s=SH();return s&&s.shacks?s.shacks.filter(k=>k.stage>=k.doneDawns).length:0}
function want(){const n=stalls();return n>=cfg.firstShacks?Math.min(cfg.maxRoutes,1+Math.floor((n-cfg.firstShacks)/cfg.perRoute)):0}
function mkRoute(i){const r=rng('smug.route.'+i),names=NAMES.slice(),nm=[];const rn=rng('smug.names');for(let k=0;k<NAMES.length;k++){const j=Math.floor(rn()*names.length);nm.push(names.splice(j,1)[0])}
 const lands=[-17,-9,9,17,-13,13],landX=lands[(i+Math.floor(r()*lands.length))%lands.length],side=r()<.5?-1:1;
 return{id:'R'+i,name:nm[i%nm.length],landX,farX:side*(40+Math.floor(r()*80)),cool:cfg.cool[0]+Math.floor(r()*(cfg.cool[1]-cfg.cool[0]+1)),n:0,runs:0,caught:0,heat:0,held:0,dark:0,last:''}}
function grow(){const w=want();let added=0;while(S.routes.length<w){const r=mkRoute(S.routes.length);S.routes.push(r);added++;note(`Folk on the boards talk about a new way in: ${r.name}.`);cause(`Tidewrack has grown to ${stalls()} stalls, so a night route opened: ${r.name}.`,'route');emit('smuggle.route',{id:r.id,name:r.name})}return added}
// ---------- how hard the wardens look ----------
function courtMode(){try{if(ENV.mode)return ENV.mode();const C=G.COURT||(typeof COURT!=='undefined'?COURT:null);return C&&C.mode?C.mode():'protect'}catch(e){return'protect'}}
function resp(){try{const B=G.SETB||(typeof SETB!=='undefined'?SETB:null);const v=B&&B.view&&B.view();return(v&&v.responses)||{}}catch(e){return{}}}
function catchP(r){const m=courtMode();let p=cfg.catch[m]!=null?cfg.catch[m]:cfg.catch.protect;const s=SH();if(s&&s.raidDays>0)p+=cfg.raidAdd;p+=r?Math.min(cfg.heatMax,r.heat):0;
 if(resp().watch)p*=cfg.watchMul;const t=TW();if(t&&t.q&&t.q.licence)p*=.5;return Math.min(cfg.catchMax,Math.max(0,p))}
function pop(){return typeof agents!=='undefined'&&agents&&agents.length?agents.length:(G.agents&&G.agents.length)||0}
function hungry(){return typeof ST!=='undefined'&&ST&&typeof ST.bread==='number'&&ST.bread<pop()*2}
function calm(){try{const W=typeof OORT!=='undefined'&&OORT.weather;if(!W)return true;return!(W.name==='storm'||(W.rain||0)>.7)}catch(e){return true}}
// ---------- coin: every move is a transfer, so the economy sums stay true ----------
function takeStake(n){const e=ECX(),D=DRP();if(!e||!e.player||e.player.v<n*D)return false;e.player.v-=n*D;e.sunk+=n*D;if(e.led){e.led.push(`Day ${day()}: backed a night run, ${n} dr (goods bought overseas)`);if(e.led.length>400)e.led.splice(0,100)}return true}
function payOwed(){const e=ECX(),D=DRP();if(!e||!e.hearth||!e.player||S.owed<=0)return 0;const m=Math.min(S.owed,Math.floor(e.hearth.v/D));if(m<=0)return 0;e.hearth.v-=m*D;e.player.v+=m*D;S.owed-=m;S.stats.won+=m;
 if(e.led){e.led.push(`Day ${day()}: night run paid out, ${m} dr from the Hearth Fund`);if(e.led.length>400)e.led.splice(0,100)}return m}
function takeFromChest(n){const e=ECX(),D=DRP();if(!e||!e.chest||n<=0)return 0;const room=Math.floor(e.chest.v/D)-cfg.chestFloor,m=Math.max(0,Math.min(n,room));if(!m)return 0;e.chest.v-=m*D;e.sunk+=m*D;
 if(e.led){e.led.push(`Day ${day()}: stolen from the Chest, ${m} dr`);if(e.led.length>400)e.led.splice(0,100)}return m}
// ---------- a run: one boat, one night ----------
function resolveRun(r,why){const rr=rng('smug.run.'+r.id+'.'+r.n);r.n++;const gr=hungry();const g=gr?GOODS[GOODS.length-1]:pick(rr,GOODS.slice(0,-1));const qty=2+Math.floor(rr()*5);const p=catchP(r),roll=rr();
 const out={route:r.id,name:r.name,good:g[0],qty,grain:gr,caught:roll<p,p,why:why||'dawn'};S.stats.runs++;r.runs++;
 S.recent.push(out.caught?'c':'l');if(S.recent.length>8)S.recent.shift();
 const bk=S.backed[r.id];
 if(out.caught){r.caught++;S.stats.caught++;S.stats.seized+=qty;r.held=cfg.holdDays;r.heat=Math.max(0,r.heat-cfg.heatUp*2);const t=TW();if(t&&typeof t.trust==='number')t.trust-=cfg.trustHit;
  const fine=qty*cfg.fineEach;out.fine=fine;
  note(`Wardens held the night boat on ${r.name} and seized ${qty} of ${g[0]}.`);cause(`Wardens watched ${r.name} (${courtMode()} flow), so the boat was held and ${qty} units were seized.`,'caught');emit('smuggle.caught',{route:r.id,qty,fine});
  if(bk){delete S.backed[r.id];S.stats.lost+=bk;note(`Your ${bk} dr stake on ${r.name} went down with the seizure.`)}}
 else{S.stats.landed++;r.heat=Math.min(cfg.heatMax,r.heat+cfg.heatUp);r.last=g[0];
  if(gr){const add=Math.min(cfg.grainMax,qty*cfg.grainPer);ST.bread+=add;out.relief=add;S.stats.relief+=add;note(`A boat slipped in on ${r.name} in the night with river-grain. Bread is a little easier (${add} loaves).`);cause(`Bread was short, so smugglers ran grain in on ${r.name}: ${add} loaves.`,'relief')}
  else{note(`A night boat on ${r.name} unloaded ${qty} of ${g[0]} at the cove.`);cause(`A night boat on ${r.name} landed ${qty} of ${g[0]}.`,'landed')}
  emit('smuggle.run',{route:r.id,good:g[0],qty,relief:out.relief|0});
  if(bk){delete S.backed[r.id];S.stats.backed++;S.owed+=Math.round(bk*cfg.backMult);note(`Your ${bk} dr stake on ${r.name} came in: ${Math.round(bk*cfg.backMult)} dr owed to you.`)}}
 return out}
function dawn(){if(!cfg.on)return;S.dawns++;
 if(!SH()||!TW()){return}
 grow();
 for(const r of S.routes){r.heat=Math.max(0,r.heat-cfg.heatDown);if(r.held>0){r.held--;continue}if(r.dark>0){r.dark--;continue}
  if(--r.cool>0)continue;
  if(!calm()){r.cool=1;continue}                       // a storm keeps the boat in port, never loses it
  const rr=rng('smug.cool.'+r.id+'.'+r.n);r.cool=cfg.cool[0]+Math.floor(rr()*(cfg.cool[1]-cfg.cool[0]+1));resolveRun(r,'dawn')}
 for(const id in S.held){if(--S.held[id]<=0)delete S.held[id]}
 payOwed()}
// ---------- the strike API setbacks.js calls when a strong town draws quiet trouble ----------
function strike(kind,o){o=o||{};const st=Math.max(0,Math.min(1,o.strength==null?.5:+o.strength));
 if(!cfg.on)return{ok:0,why:'Smuggling is switched off.'};
 if(kind==='smuggling'){grow();if(!S.routes.length){if(!SH()||!TW())return{ok:0,why:'There is no cove to smuggle through.'};S.routes.push(mkRoute(0))}
  const rs=S.routes.filter(r=>!r.held&&!r.dark);if(!rs.length)return{ok:1,kind,text:'The boats are lying low.',idle:1};const r=pick(rng('smug.strike.s.'+S.stats.runs+'.'+S.dawns),rs);
  const out=resolveRun(r,'strike');return{ok:1,kind,text:out.caught?`Wardens caught the boat on ${r.name}.`:`A boat landed on ${r.name}.`,out}}
 if(kind==='theft'){const r=rng('smug.strike.t.'+S.stats.theft+'.'+S.dawns);
  if(S.dawns-S.lastTheft<cfg.theftGap&&S.lastTheft>-99)return{ok:1,kind,text:'The pilferers lay low.',idle:1};
  S.lastTheft=S.dawns;S.stats.theft++;const rp=resp();
  if(rp.watch&&r()<.5){note('A watcher on the stair spotted a pilferer, who ran. Nothing was taken.');cause('A watch had been set, so a theft was stopped.','theft');emit('smuggle.theft',{stopped:1});return{ok:1,kind,stopped:1,text:'Stopped by the watch.'}}
  const mit=rp.lock?.5:1,took=[];
  if(typeof ST!=='undefined'&&ST){const keys=['bread','ashlar','beam'].filter(k=>typeof ST[k]==='number'&&ST[k]>=5),k=keys.length?pick(r,keys):null;
   if(k){const n=Math.max(1,Math.floor(ST[k]*cfg.theftStock*st*mit));ST[k]-=n;took.push(`${n} ${k}`)}}
  const c=takeFromChest(Math.min(cfg.theftMax,Math.floor(((ECX()?ECX().chest.v:0)/DRP())*cfg.theftChest*st*mit)));if(c){took.push(`${c} dr from the Chest`);S.stats.stolen+=c}
  const text=took.length?`Thieves worked the stores in the night: ${took.join(' and ')}.`:'Thieves tried the stores and found little.';note(text);cause(text+(rp.lock?' The locks halved it.':''),'theft');emit('smuggle.theft',{took,coin:c});return{ok:1,kind,text,took,coin:c}}
 if(kind==='sabotage'){const r=rng('smug.strike.b.'+S.stats.sabotage+'.'+S.dawns),boats=(G.FI&&G.FI.boats||(typeof FI!=='undefined'&&FI&&FI.boats)||[]).filter(b=>b&&!S.held[b.id]);
  const pier=(typeof PW!=='undefined'&&PW&&PW.S&&typeof PW.S.since==='number')?PW:null;const opts=[];if(boats.length)opts.push('boat');if(pier)opts.push('pier');
  if(!opts.length)return{ok:1,kind,text:'The saboteurs found nothing worth the trouble.',idle:1};
  S.stats.sabotage++;const t=pick(r,opts);let text;
  if(t==='boat'){const b=pick(r,boats),days=cfg.sabotage[0]+Math.floor(r()*(cfg.sabotage[1]-cfg.sabotage[0]+1)+st*.999);S.held[b.id]=Math.min(days,cfg.sabotage[1]+1);applyHolds();text=`Someone cut the lines on boat ${b.id}. It stays in port ${S.held[b.id]} day${S.held[b.id]===1?'':'s'}.`}
  else{pier.S.since=0;text='Someone pulled stringers from the pier works in the night. The crew starts the stretch over.'}
  note(text);cause(text,'sabotage');emit('smuggle.sabotage',{target:t});return{ok:1,kind,text,target:t}}
 return{ok:0,why:'Unknown kind.'}}
function applyHolds(){const F=G.FI||(typeof FI!=='undefined'?FI:null);if(!F||!F.boats)return;for(const b of F.boats)if(S.held[b.id])b.trip=null}
// ---------- the player: back a run, tip off the wardens ----------
function back(id,stake){const r=S.routes.find(x=>x.id===id);if(!r)return{ok:0,why:'No such route.'};if(!cfg.stakes.includes(stake))return{ok:0,why:'The landing man names no such stake.'};
 if(S.backed[id])return{ok:0,why:'You already have coin on that boat.'};if(Object.keys(S.backed).length>=cfg.backMax)return{ok:0,why:'He will not carry more of your coin this week.'};
 if(r.held||r.dark)return{ok:0,why:'That boat is lying low. Ask when it moves.'};if(!takeStake(stake))return{ok:0,why:'Your purse is short.'};
 S.backed[id]=stake;emit('smuggle.backed',{id,stake});return{ok:1,text:`"Your ${stake} dr rides on ${r.name}. If she lands, you get ${Math.round(stake*cfg.backMult)}. If the wardens have her, nothing."`}}
function tip(id){const r=S.routes.find(x=>x.id===id);if(!r)return{ok:0,why:'No such route.'};if(r.held||r.dark)return{ok:0,why:'That boat is already lying low.'};
 r.dark=cfg.tipDays;S.stats.tipped++;const t=TW();if(t&&typeof t.trust==='number')t.trust-=1;if(S.backed[id]){S.stats.lost+=S.backed[id];delete S.backed[id]}
 note(`You passed a word to Warden Hale. ${r.name} goes dark for ${cfg.tipDays} days.`);cause(`The player tipped off the wardens, so ${r.name} went dark.`,'tip');emit('smuggle.tip',{id});return{ok:1,text:'Warden Hale nods and writes nothing down. The boat will not come soon, and Tidewrack will remember who spoke.'}}
function claim(){const m=payOwed();return m?{ok:1,text:`The landing man counts out ${m} dr.`,paid:m}:{ok:S.owed>0?0:1,text:S.owed>0?'The Hearth Fund is thin today. He is good for it.':'Nothing is owed.',paid:0}}
// ---------- read-outs ----------
function pressure(){const act=S.routes.filter(r=>!r.held&&!r.dark).length,rec=S.recent.filter(x=>x==='l').length;return Math.min(1,act*.2+rec*.1)}
function view(){const m=courtMode();return{routes:S.routes.map(r=>({id:r.id,name:r.name,status:r.held?`held ${r.held}d`:r.dark?`dark ${r.dark}d`:'running',heat:Math.round(r.heat*100)/100,backed:S.backed[r.id]|0,last:r.last,runs:r.runs,caught:r.caught})),
 mode:m,catchP:S.routes.length?Math.round(catchP(S.routes[0])*100)/100:catchP(null),owed:S.owed,stakes:cfg.stakes,stats:Object.assign({},S.stats),pressure:pressure(),held:Object.assign({},S.held),log:S.log.slice(-4)}}
function ledgerLine(){if(!S.routes.length)return'';const f=n=>typeof fmtC==='function'?fmtC(n*DRP()):n+' dr';const b=[`${S.routes.length} night route${S.routes.length===1?'':'s'}`];if(S.stats.caught)b.push(`${S.stats.caught} boat${S.stats.caught===1?'':'s'} caught`);if(S.stats.stolen)b.push(`${f(S.stats.stolen)} stolen`);if(S.owed)b.push(`${f(S.owed)} owed to you`);return'Tidewrack: '+b.join(' · ')+'.'}
function rumour(){if(!S.routes.length)return null;const r=pick(rng('smug.rum.'+S.stats.runs+'.'+S.dawns),S.routes);return r.caught&&r.held?`They say the wardens have the boat on ${r.name}.`:r.last?`They say something came in on ${r.name} again, ${r.last}.`:`They say ${r.name} has a boat, and nobody saw her.`}
// ---------- save, load, reset ----------
const RK=['id','name','landX','farX','cool','n','runs','caught','heat','held','dark','last'];
function save(){return{v:1,routes:S.routes.map(r=>{const o={};for(const k of RK)o[k]=r[k];return o}),backed:S.backed,owed:S.owed,held:S.held,dawns:S.dawns,recent:S.recent.slice(-8),lastTheft:S.lastTheft,stats:S.stats,log:S.log.slice(-14)}}
function load(d){if(!d||typeof d!=='object')return;
 S.routes=(Array.isArray(d.routes)?d.routes:[]).filter(r=>r&&typeof r.id==='string').slice(0,cfg.maxRoutes).map((r,i)=>{const m=mkRoute(i);for(const k of RK)if(r[k]!=null&&typeof r[k]===typeof m[k])m[k]=r[k];m.id='R'+i;return m});
 S.backed={};if(d.backed&&typeof d.backed==='object')for(const k in d.backed)if(S.routes.some(r=>r.id===k)&&cfg.stakes.includes(d.backed[k]))S.backed[k]=d.backed[k];
 S.owed=Math.max(0,d.owed|0);S.held={};if(d.held&&typeof d.held==='object')for(const k in d.held)if((d.held[k]|0)>0)S.held[k]=d.held[k]|0;
 S.dawns=d.dawns|0;S.recent=Array.isArray(d.recent)?d.recent.filter(x=>x==='c'||x==='l').slice(-8):[];S.lastTheft=d.lastTheft==null?-99:d.lastTheft|0;
 for(const k in S.stats)S.stats[k]=(d.stats&&d.stats[k]|0)||0;S.log=Array.isArray(d.log)?d.log.slice(-14).map(String):[];applyHolds()}
function reset(){S.routes=[];S.backed={};S.owed=0;S.held={};S.dawns=0;S.recent=[];S.lastTheft=-99;for(const k in S.stats)S.stats[k]=0;S.log=[]}
// ---------- the night boats (visual, browser only): each running route shows a dark skiff coming in 22 h to 04 h ----------
function boatFor(r){if(r.g!==undefined)return r.g;r.g=null;try{const t=TW();if(typeof THREE==='undefined'||!t||!t.boat||typeof scene==='undefined')return null;const g=t.boat(5,1.7,0x2a2f3a,0x4a3a2c,{});g.visible=false;scene.add(g);r.g=g}catch(e){r.g=null}return r.g}
function pathAt(r,u){const lx=r.landX,lz=23,fx=r.farX,fz=cfg.farZ,mx=lx+(fx-lx)*.25,mz=60;u=Math.max(0,Math.min(1,u));
 if(u<.5){const s=u*2,a=s<.5?[fx,fz,mx,mz,s*2]:[mx,mz,lx,lz,(s-.5)*2];return[a[0]+(a[2]-a[0])*a[4],a[1]+(a[3]-a[1])*a[4]]}return[lx,lz]}
function frame(dt){if(!cfg.on)return;const h=hourNow(),night=h>=22||h<4;
 for(const r of S.routes){const g=boatFor(r);if(!g)continue;if(!night||r.held||r.dark){g.visible=false;continue}
  const p=((h>=22?h-22:h+2)/6);let u,x,z;if(p<.35)u=p/.35*.5;else if(p<.65)u=.5;else u=(1-(p-.65)/.35)*.5;[x,z]=pathAt(r,u);
  const px=g.position.x,pz=g.position.z;g.visible=true;g.position.set(x,cfg.sea+Math.sin(p*60+r.landX)*.04,z);const dx=x-px,dz=z-pz;if(dx*dx+dz*dz>1e-6)g.rotation.y=Math.atan2(dx,dz)}}
// ---------- the Night Landing card (DOM, keyboard accessible): routes, back a run, tip off the wardens ----------
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
let P=null,back0=null,msg='';
function html(){const v=view(),f=n=>typeof fmtC==='function'?fmtC(n*DRP()):n+' dr';
 const rows=v.routes.length?v.routes.map(r=>`<div style="margin:6px 0"><b>${esc(r.name)}</b> <span class="why">${esc(r.status)}${r.backed?`, your ${r.backed} dr rides on her`:''}${r.last?`, last cargo: ${esc(r.last)}`:''}</span><br>`
  +(r.status==='running'?cfg.stakes.map(s=>`<button data-a="back" data-m="${r.id}:${s}">Back ${s} dr</button>`).join('')+`<button data-a="tip" data-m="${r.id}">Tip off the wardens</button>`:'')+`</div>`).join(''):'<p class="why">No boat has come in yet.</p>';
 return`<h3 id="smug-h">The Night Landing</h3><div class="sub">A man with a shuttered lantern, a ledger in his head, and no name he will give. The Court is set to <b>${esc(v.mode)}</b>; the wardens ${v.mode==='protect'?'look away':v.mode==='tax'?'take their cut':'are watching'}.</div>`
 +rows+(v.owed?`<p>Owed to you: ${esc(f(v.owed))}. <button data-a="claim">Ask for it</button></p>`:'')
 +`<div class="msg" role="status" aria-live="polite">${esc(msg)}</div><button data-a="close" id="sclose">Walk away</button>`}
function ui(){if(typeof document==='undefined')return null;if(P)return P;
 const st=document.createElement('style');st.textContent='#smug{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,92vw);max-height:84vh;overflow:auto;background:rgba(18,22,30,.96);color:#e4dcc8;border:1px solid #6f8aa0;border-radius:10px;padding:16px 18px;font:15px/1.45 Georgia,serif;z-index:62;box-shadow:0 8px 40px #0009}#smug h3{margin:0 0 4px;font-size:19px;color:#9fc0d8}#smug .sub,#smug .why{color:#a9b4bd;font-size:13.5px}#smug button{margin:3px 6px 3px 0;padding:6px 10px;background:#27313c;color:#e4dcc8;border:1px solid #6f8aa0;border-radius:6px;font:inherit;cursor:pointer}#smug button:focus{outline:2px solid #e0c070}#smug .msg{margin:8px 0;min-height:1.4em;color:#e0c070}';
 document.head.appendChild(st);P=document.createElement('div');P.id='smug';P.setAttribute('role','dialog');P.setAttribute('aria-modal','true');P.setAttribute('aria-labelledby','smug-h');P.hidden=true;document.body.appendChild(P);
 P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;act(b.dataset.a,b.dataset.m)});
 P.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();return}e.stopPropagation();
  if(e.key==='Tab'){const f=[...P.querySelectorAll('button:not([disabled])')];if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}});return P}
function act(a,m){if(a==='close')return close();let o;if(a==='back'){const[i,s]=m.split(':');o=back(i,+s)}else if(a==='tip')o=tip(m);else if(a==='claim')o=claim();else return;msg=o.text||o.why||'';draw()}
function draw(){const p=ui();if(!p)return;p.innerHTML=html();const b=p.querySelector('button:not([disabled])');if(b)b.focus()}
function open(){const p=ui();if(!p)return null;back0=document.activeElement;msg='';p.hidden=false;draw();return p}
function close(){if(P)P.hidden=true;if(back0&&back0.focus)try{back0.focus()}catch(e){}back0=null}
// the landing man stands at the first route's landing, only once a route exists (resolved live each frame)
function pos(){const r=S.routes[0];return r?{x:r.landX,z:21.6,y:ENV.y!=null?ENV.y:-11,r:2.4}:null}
const API={cfg,ENV,S,strike,back,tip,claim,dawn,frame,view,pressure,catchP,ledgerLine,rumour,save,load,reset,open,close,html,pos,grow,stalls,want,resolveRun,applyHolds,rng,GOODS,NAMES};
// ---------- game wiring (browser only) ----------
try{if(typeof OORT!=='undefined'&&OORT.on&&OORT.save){
 OORT.on('dawn','smuggle',dawn,{order:52});               // after court (46) and tidewrack2 (47), so Court mode and raid days are settled first
 OORT.on('frame','smuggle',frame,{order:49});
 OORT.save.register('smuggle',{version:1,order:51,save,load:d=>{load(d)}});
 if(typeof acts!=='undefined')acts.push({get x(){const p=pos();return p?p.x:1e9},get z(){const p=pos();return p?p.z:1e9},get y(){const p=pos();return p?p.y:0},get r(){const p=pos();return p?p.r:0},lab:()=>pos()?'The Night Landing':'',fn(){if(!pos())return'The cove is quiet.';open();return'A man with a shuttered lantern looks up.'}});
 const F=G.FI||(typeof FI!=='undefined'?FI:null);if(F&&F.dawn&&!F.dawn.__smug){const d=F.dawn;F.dawn=function(){const r=d.apply(this,arguments);applyHolds();return r};F.dawn.__smug=1}}}catch(e){if(typeof console!=='undefined')console.error('smuggle: wiring skipped',e)}
return API})();
if(typeof module!=='undefined'&&module.exports)module.exports=SMUG;
