// ---------- demolish a paved path (modules/demolish.js) ----------
// Look at or stand on gravel or cobbles, press X, press X again to confirm. The short segment (cells within 2 cells,
// connected paving, at most 12 cells) goes back to worn dirt, a small salvage comes back from the Crown Chest and the
// stock, and the cells are remembered for HOLD dawns so walkers and pavers do not at once re-pave them.
// Never touches: building footprints (solid cells, lot bodies), the Town Hall, the plaza and Green, fords, bridges,
// the boardwalks of the quay (z > -1.5) or anything the game's protect() hook names. No randomness at all.
// Works in node with a fake env (see demolish.test.js) and in the game via DEMO.fromGame().
const DEMO=(function(){
const DEF={hold:10,coldHold:4,radius:2,maxCells:12,tread:12,cap:30,confirmS:5,reach:5,key:'KeyX',
 dripGravel:10,dripCobble:20,dayCapTd:300,roughPer:2,plaza:{x:0,z:-60,r:16},fordR:5,lotPad:1.2};
function make(env,opt){
 const O=Object.assign({},DEF,opt||{}),E=env,GW=E.GW,NC=E.tread.length;
 const S={hold:new Map(),carry:0,refund:{d:-1,td:0},count:0,cells:0};
 let armed=null,tgt=null,tT=0,msgT=0;
 const now=()=>E.now?E.now():Date.now()/1000,day=()=>E.day?E.day():0;
 const cellOf=(x,z)=>E.CJ(z)*GW+E.CI(x),cx=c=>E.wx(c%GW),cz=c=>E.wz(c/GW|0);
 const isPaved=c=>E.paved[c]===1&&E.lvA[c]>=2;
 // why a cell may not be demolished (string) or '' when it may
 function why(c){const x=cx(c),z=cz(c);
  if(z>-3.5)return'the quay boardwalk';
  if(E.solid[c])return'a building';
  const p=O.plaza;if(p&&Math.hypot(x-p.x,z-p.z)<p.r)return'the plaza';
  for(const f of E.fords||[])if(Math.hypot(x-f[0],z-f[1])<O.fordR)return'a ford or bridge';
  for(const L of(E.lots?E.lots():[])){if(!L||L.x==null)continue;const hall=L.own||/town hall/i.test(L.name||'');
   const pad=O.lotPad+(hall?6:0),b=L.b;
   if(b&&!Array.isArray(b)&&b.x0!=null){if(x>b.x0-pad&&x<b.x1+pad&&z>b.z0-pad&&z<b.z1+pad)return hall?'the Town Hall':'a building'}
   else if(Math.hypot(x-L.x,z-L.z)<(L.rad||5)*.8+pad+(hall?6:0))return hall?'the Town Hall':'a building'}
  if(E.protect){const r=E.protect(x,z);if(r)return typeof r==='string'?r:'protected ground'}
  return''}
 // the paved cell the player stands on, else the first one along the view up to reach metres
 function pick(PL,yaw){const fx=-Math.sin(yaw||0),fz=-Math.cos(yaw||0);
  for(let s=0;s<=O.reach;s++){const x=PL.x+fx*s,z=PL.z+fz*s,c=cellOf(x,z);if(isPaved(c))return c}
  return-1}
 function segment(c0){const out=[],seen=new Set([c0]),q=[c0],i0=c0%GW,j0=c0/GW|0;let skipped=0,why0=why(c0);
  if(why0)return{cells:out,skipped:1,reason:why0};
  while(q.length&&out.length<O.maxCells){const c=q.shift();out.push(c);const i=c%GW,j=c/GW|0;
   for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=GW||jj>=E.GH-1)continue;
    if(Math.max(Math.abs(ii-i0),Math.abs(jj-j0))>O.radius)continue;const n=jj*GW+ii;if(seen.has(n))continue;seen.add(n);
    if(!isPaved(n))continue;if(why(n)){skipped++;continue}q.push(n)}}
  return{cells:out,skipped,reason:''}}
 function refundFor(cells){let td=0,rough=0;for(const c of cells){const t=E.lvA[c];td+=t===3?O.dripCobble:O.dripGravel;if(t===3)rough+=1/O.roughPer}
  return{td,rough}}
 const fmt=td=>E.fmt?E.fmt(td):Math.round(td/10)+' dr';
 S.settings=O;
 S.why=why;S.segment=segment;S.held=c=>S.hold.has(c);
 // per-frame: cheap, re-aims four times a second
 S.update=function(PL,yaw,dt){tT-=dt;if(msgT>0)msgT-=dt;if(tT>0)return S;tT=.25;
  const c=PL&&PL.y>-2?pick(PL,yaw):-1;tgt=c<0?null:{c,why:why(c)};if(armed&&(!tgt||tgt.c!==armed.c||now()-armed.t>O.confirmS))armed=null;return S};
 // text for the context line (null when nothing to offer); keep it out of the way next to protected ground
 S.prompt=function(){if(!tgt||tgt.why)return null;const k=O.key.replace('Key','');
  return armed?`${k} again to break up this paving`:`${k} · demolish this ${E.lvA[tgt.c]===3?'cobbled':'gravel'} path`};
 // the key: first press arms, second within confirmS seconds on the same spot does it. Returns a message or ''.
 S.press=function(PL,yaw){const c=PL&&PL.y>-2?pick(PL,yaw):-1;if(c<0)return'';const w=why(c);
  if(w)return`You cannot break up the paving here: it belongs to ${w}.`;
  const seg=segment(c);if(!seg.cells.length)return'';
  if(!armed||armed.c!==c||now()-armed.t>O.confirmS){armed={c,t:now()};const r=refundFor(seg.cells);
   return`Break up ${seg.cells.length} paving stone${seg.cells.length>1?'s':''}? Press ${O.key.replace('Key','')} again. The ground goes back to worn dirt and the pavers will leave it a while.`+(r.td?` Salvage about ${fmt(r.td)}.`:'')}
  armed=null;return S.demolish(seg.cells,seg.skipped)};
 S.demolish=function(cells,skipped){const d=day();let coin=0,rough=0,n=0,cobb=0;
  const hit=new Set(cells);
  for(const c of cells){if(why(c)||!isPaved(c))continue;const t=E.lvA[c];if(t===3)cobb++;
   E.lvA[c]=1;E.paved[c]=0;E.tread[c]=Math.min(E.tread[c],O.tread);E.pvHold[c]=0;
   S.hold.set(c,O.hold+(t===3?O.coldHold:0));n++;
   if(E.repaint)E.repaint(c);else{for(let k=0;k<3;k++)E.grassDab&&E.grassDab(c);E.dab&&(E.dab(c,1),E.dab(c,1))}}
  if(!n)return'';S.count++;S.cells+=n;
  // pending paving work on these cells is cancelled, including a paver already walking over with the job in hand
  const P=E.PAVE;if(P)for(let i=P.length-1;i>=0;i--)if(hit.has(P[i].c))P.splice(i,1);
  for(const a of(E.agents?E.agents():[]))if(a&&a.job_c&&hit.has(a.job_c.c)){a.job_c=null;if(a.st==='work')a.st='at'}
  // salvage: coin from the Crown Chest (capped per day so it cannot be farmed), rough blocks from cobbles
  if(S.refund.d!==d)S.refund={d,td:0};
  const td=Math.min(cobb*O.dripCobble+(n-cobb)*O.dripGravel,Math.max(0,O.dayCapTd-S.refund.td));
  if(td>0&&E.payCoin){coin=E.payCoin(td)||0;S.refund.td+=coin}
  S.carry+=cobb/O.roughPer;const whole=Math.floor(S.carry);if(whole>0){S.carry-=whole;if(E.addRough){E.addRough(whole);rough=whole}}
  if(E.sfx)E.sfx();
  return`You break up ${n} paving stone${n>1?'s':''}`+(skipped?` (${skipped} more under buildings or the plaza stay)`:'')+`. Worn dirt again; walkers will leave it alone for about ${O.hold} days.`+(coin||rough?` Salvage: ${[coin?fmt(coin):'',rough?rough+' rough block'+(rough>1?'s':''):''].filter(Boolean).join(' and ')}.`:'')};
 // dawn, before the pavers (order 18, paver is 20): remembered cells stay below the paving threshold
 S.dawn=function(){if(!S.hold.size)return;const P=E.PAVE;
  for(const[c,left]of[...S.hold]){if(left<=0){S.hold.delete(c);continue}
   if(E.tread[c]>O.cap)E.tread[c]=O.cap;E.pvHold[c]=0;S.hold.set(c,left-1);
   if(P)for(let i=P.length-1;i>=0;i--)if(P[i].c===c)P.splice(i,1)}
  for(const[c,l]of[...S.hold])if(l<=0)S.hold.delete(c)};
 // the paver may also ask directly (optional one-line guard in pvDawn, see ADOPT)
 S.blocked=c=>S.hold.has(c);
 S.save=()=>({v:1,hold:[...S.hold],carry:S.carry,refund:S.refund,count:S.count,cells:S.cells});
 S.load=d=>{S.hold.clear();if(!d)return;for(const[c,l]of d.hold||[])if(c>=0&&c<NC&&l>0)S.hold.set(c,l);S.carry=d.carry||0;S.refund=d.refund||{d:-1,td:0};S.count=d.count||0;S.cells=d.cells||0};
 S.target=()=>tgt;
 return S}
// the real game: needs the paths.js and base.html closure names
function fromGame(opt){
 const env={GW,GH,tread,lvA,paved,pvHold,solid,PAVE,CI,CJ,wx,wz,dab,grassDab,
  day:()=>day,lots:()=>lots,agents:()=>agents,fords:typeof FORDS!=='undefined'?FORDS:[],fmt:typeof fmtC==='function'?fmtC:null,
  payCoin:td=>{if(typeof EC==='undefined'||!EC||typeof pay!=='function')return 0;return pay(EC.chest,EC.player,td,'salvaged paving')||0},
  addRough:n=>{ST.rough+=n},sfx:()=>{try{tone(196,.18,.07)}catch(e){}},
  protect:(x,z)=>{if(typeof TW_PAD!=='undefined'&&x>TW_PAD.x0-3&&x<TW_PAD.x1+3&&z>TW_PAD.z0-3)return'the quay';
   if(typeof BZ!=='undefined'&&BZ&&BZ.on&&Math.hypot(x-(BZ.x||0),z-(BZ.z||-60))<(BZ.r||0))return'the Market Ring';return''}};
 return make(env,opt)}
// ======================= demolish a BUILDING with a refund (Forest 27 Nov: "Yes, with refund") =======================
// Look at a finished building (or stand at its wall), press X, read the line (beams back, stone back, beds lost), press X again.
// The building goes: its mesh, kit, glass, halos, collider and footprint are cleared, the lot leaves `lots`, a rubble heap stays
// `rubbleDays` dawns (nobody builds on it, you can walk over it), then the plot is free; the builders may re-use the same plot
// (`reuse` chance per new building) so the city is reshaped, not emptied. Refund: beamShare of the building's beam cost into ST.beam
// (default 90%, planks), stoneShare of its dressed stone into ST.ashlar (70%, bricks). Town Hall, Quiet House and foundational buildings are
// never pulled down (`foundational:'block'`; 'warn' = allowed after a plain warning, wired but off). Seeded: no randomness here
// except the `reuse` roll, which takes env.rng() (the game passes OORT.rng('demolish')).
const BD=(function(){
const DEF={reach:7,confirmS:6,beamShare:.9,stoneShare:.7,rubbleDays:2,reuse:.5,foundational:'block',key:'KeyX',
 beams:{hall:30,dome:40,tower:36,great:120,temple:90,castle:200,_:30},stone:{hall:300,dome:360,tower:340,great:1500,temple:900,castle:3000,_:300},bedsPer:{hall:6}};
function make(env,opt){
 const O=Object.assign({},DEF,opt||{}),E=env,GW=E.GW;
 const S={rubble:[],plots:[],count:0,beams:0,stone:0,cards:[]};
 let armed=null,tgt=null,tT=0;
 const now=()=>E.now?E.now():Date.now()/1000,lots=()=>E.lots(),pl=()=>E.player?E.player():null;
 const kindOf=L=>L.kind||'hall',name=L=>L.name||('the '+kindOf(L));
 const fmt=n=>Math.round(n)+'';
 const found=L=>!!(L.found||L.lodge||L.own||/temple|castle|lodge|quay|bloomery|granary|windmill/i.test(L.name||'')||/^(temple|castle|great)$/.test(kindOf(L)));
 const hall=L=>!!(L.own||/town hall/i.test(L.name||''));
 // reason a building cannot be demolished now, or ''
 function why(L){
  if(!L||L.demolished)return'it is already gone';
  if(!L.done)return'the builders are still at work on it';
  if(hall(L))return`${name(L)} is your home and the heart of the kingdom`;
  if(L.noDemolish)return'it is protected';
  if(found(L)&&O.foundational!=='warn')return`${name(L)} is one of the kingdom's foundational buildings`;
  if(E.inside&&E.inside())return'you are indoors; step outside first';
  if(E.protect){const r=E.protect(L);if(r)return typeof r==='string'?r:'it is protected'}
  return''}
 const costB=L=>O.beams[kindOf(L)]!=null?O.beams[kindOf(L)]:O.beams._,costS=L=>O.stone[kindOf(L)]!=null?O.stone[kindOf(L)]:O.stone._;
 const refundOf=L=>({beams:Math.round(costB(L)*O.beamShare),stone:Math.round(costS(L)*O.stoneShare)});
 const bedsOf=L=>O.bedsPer[kindOf(L)]||0;
 // who loses their room: people beyond the beds that remain (the overflow rule then moves them to Tidewrack at dawn)
 function displaced(L){const b=bedsOf(L);if(!b||!E.population||!E.townBeds)return 0;return Math.max(0,E.population()-(E.townBeds()-b))-Math.max(0,E.population()-E.townBeds())}
 // the building the player stands beside or looks at
 function pick(P,yaw){if(!P||P.y<-2)return null;const fx=-Math.sin(yaw||0),fz=-Math.cos(yaw||0);let best=null,bd=1e9;
  for(const L of lots()){if(!L||!L.done||L.x==null)continue;if(Math.abs((P.y||0)-(L.y||0))>6)continue;
   const dx=L.x-P.x,dz=L.z-P.z,d=Math.hypot(dx,dz),edge=d-(L.rad||5);if(edge>O.reach)continue;
   const front=d<1e-6?1:(dx*fx+dz*fz)/d;if(!(edge<1.6||front>.55))continue;if(edge<bd){bd=edge;best=L}}
  return best}
 function summary(L){const r=refundOf(L),dp=displaced(L);
  return`${name(L)}: ${fmt(r.beams)} beams and ${fmt(r.stone)} dressed stone come back`+(bedsOf(L)?`, ${bedsOf(L)} beds are lost`+(dp>0?` (about ${dp} townsfolk will need a room; the cove takes the overflow)`:''):'')+`. Rubble stays ${O.rubbleDays} days.`}
 S.why=why;S.pick=pick;S.refundOf=refundOf;S.displaced=displaced;S.summary=summary;S.isFoundational=found;
 S.update=function(P,yaw,dt){tT-=dt;if(tT>0)return S;tT=.25;const L=pick(P,yaw);tgt=L?{L,why:why(L)}:null;if(armed&&(!tgt||tgt.L!==armed.L||now()-armed.t>O.confirmS))armed=null;return S};
 S.prompt=function(){if(!tgt||tgt.why)return null;const k=O.key.replace('Key','');return armed?`${k} again to pull down ${name(tgt.L)}`:`${k} · demolish ${name(tgt.L)}`};
 S.target=()=>tgt;
 // returns '' when no building is in reach (so the path tool may answer), else a message
 S.press=function(P,yaw){const L=pick(P,yaw);if(!L)return'';const w=why(L);
  if(w)return`You cannot pull down ${name(L)}: ${w}.`;
  const k=O.key.replace('Key','');
  if(!armed||armed.L!==L||now()-armed.t>O.confirmS){armed={L,t:now()};
   return`Pull down ${summary(L)} Press ${k} again to confirm.`+(found(L)?' This is a foundational building: the kingdom may not get another soon.':'')}
  armed=null;return S.execute(L)};
 function clearFootprint(L){const b=L.b,e=b&&b.x1!=null?(b.x1-b.x0)/2:(L.rad||5);const S1=E.solid;if(!S1)return;
  const R1=e+.4,R2=2.6,inR=(c,x,z,r)=>Math.hypot(E.wx(c%GW)-x,E.wz(c/GW|0)-z)<=r;
  for(let j=E.CJ(L.z-R1);j<=E.CJ(L.z+R1);j++)for(let i=E.CI(L.x-R1);i<=E.CI(L.x+R1);i++){const c=j*GW+i;if(inR(c,L.x,L.z,R1))S1[c]&=~1}
  if(L.sx!=null)for(let j=E.CJ(L.sz-R2);j<=E.CJ(L.sz+R2);j++)for(let i=E.CI(L.sx-R2);i<=E.CI(L.sx+R2);i++){const c=j*GW+i;if(inR(c,L.sx,L.sz,R2))S1[c]&=~2}
  // neighbours that overlapped keep their own marks
  if(E.mark)for(const O2 of lots()){if(O2===L||!O2.b||O2.x==null)continue;const e2=O2.b.x1!=null?(O2.b.x1-O2.b.x0)/2:(O2.rad||5);if(Math.hypot(O2.x-L.x,O2.z-L.z)>e+e2+8)continue;E.mark(O2.x,O2.z,e2+.4,1);if(O2.sx!=null)E.mark(O2.sx,O2.sz,2.6,2)}}
 S.execute=function(L){const w=why(L);if(w)return`You cannot pull down ${name(L)}: ${w}.`;
  const r=refundOf(L),dp=displaced(L),nm=name(L),k=kindOf(L),was=found(L),idx=lots().indexOf(L);
  if(idx<0)return'';
  // people: anyone still tied to this lot lets go of it
  for(const a of(E.agents?E.agents():[]))if(a&&a.lot===L){a.lot=null;if(a.st==='back'||a.st==='work')a.st='idle'}
  if(E.closeRoom)E.closeRoom(L);
  if(E.dropMeshes)E.dropMeshes(L);
  const blk=E.blk;if(blk&&L.b){const i=blk.indexOf(L.b);if(i>=0)blk.splice(i,1)}
  clearFootprint(L);
  lots().splice(idx,1);L.demolished=1;L.done=false;L.active=false;L.noEnter=1;
  if(E.lotRemoved)E.lotRemoved(L,idx);
  // refund
  if(E.stock){if(r.beams)E.stock('beam',r.beams);if(r.stone)E.stock('ashlar',r.stone)}
  // rubble now, free plot later
  const rad=L.rad||5,R={x:L.x,z:L.z,y:L.y||0,rad,left:O.rubbleDays,kind:k,rot:L.rot||0};
  if(E.rubble)R.h=E.rubble({x:L.x,y:L.y||0,z:L.z,rad,rot:L.rot||0});
  S.rubble.push(R);S.count++;S.beams+=r.beams;S.stone+=r.stone;
  if(was&&E.onFoundational)E.onFoundational(L);
  if(E.emit)E.emit('lot.demolished',{lot:L,name:nm,kind:k,refund:r,displaced:dp});
  if(E.rehome)E.rehome(L,dp);
  if(E.sfx)E.sfx();
  if(E.log)E.log(`${nm} is pulled down. The builders carry ${fmt(r.beams)} beams back to the sawpit.`);
  return`${nm} comes down. ${fmt(r.beams)} beams and ${fmt(r.stone)} dressed stone go back to the stores. Rubble stays ${O.rubbleDays} days, then the plot is free to build on again.`+(dp>0?` ${dp} townsfolk lose their room and will be rehomed at dawn.`:'')};
 // dawn: rubble clears, the plot becomes free (and may be used again)
 S.dawn=function(){for(let i=S.rubble.length-1;i>=0;i--){const R=S.rubble[i];if(--R.left>0)continue;
   if(R.h&&R.h.dispose)R.h.dispose();S.rubble.splice(i,1);S.plots.push({x:R.x,z:R.z,rot:R.rot,kind:R.kind,rad:R.rad})}};
 // temporarily mark rubble as solid (bit 4) so findSite skips it; call on before findSite and off after
 S.markRubble=function(on){const S1=E.solid;if(!S1)return;for(const R of S.rubble){for(let j=E.CJ(R.z-R.rad-1.5);j<=E.CJ(R.z+R.rad+1.5);j++)for(let i=E.CI(R.x-R.rad-1.5);i<=E.CI(R.x+R.rad+1.5);i++){const c=j*GW+i;if(Math.hypot(E.wx(i)-R.x,E.wz(j)-R.z)<=R.rad+1.5){if(on)S1[c]|=4;else S1[c]&=~4}}}};
 S.onRubble=(x,z)=>S.rubble.some(R=>Math.hypot(x-R.x,z-R.z)<R.rad+1.5);
 // a cleared plot for the next ordinary building, with probability reuse (seeded roll from env.rng); prefer `want` kind; the plot is checked still free
 S.takePlot=function(want){if(!S.plots.length||O.reuse<=0)return null;const r=E.rng?E.rng()():0;if(r>=O.reuse)return null;
  let i=S.plots.findIndex(p=>p.kind===want);if(i<0)i=0;const p=S.plots[i];
  if(E.free&&!E.free(p.x,p.z,p.rad)){S.plots.splice(i,1);return null}S.plots.splice(i,1);return p};
 S.giveBack=p=>{if(p)S.plots.unshift(p)};
 S.save=()=>({v:1,rubble:S.rubble.map(R=>({x:R.x,z:R.z,y:R.y,rad:R.rad,left:R.left,kind:R.kind,rot:R.rot})),plots:S.plots.slice(),count:S.count,beams:S.beams,stone:S.stone});
 S.load=d=>{for(const R of S.rubble)if(R.h&&R.h.dispose)R.h.dispose();S.rubble=[];S.plots=[];S.count=S.beams=S.stone=0;if(!d)return;
  for(const R of d.rubble||[]){if(!(R.left>0))continue;const o={x:+R.x,z:+R.z,y:+R.y||0,rad:+R.rad||5,left:R.left|0,kind:R.kind||'hall',rot:+R.rot||0};if(E.rubble)o.h=E.rubble({x:o.x,y:o.y,z:o.z,rad:o.rad,rot:o.rot});S.rubble.push(o)}
  for(const p of d.plots||[])if(p&&p.x!=null)S.plots.push({x:+p.x,z:+p.z,rot:+p.rot||0,kind:p.kind||'hall',rad:+p.rad||5});
  S.count=d.count|0;S.beams=d.beams|0;S.stone=d.stone|0};
 S.settings=O;
 return S}
return{make,DEF}})();
// the real game: needs the base.html closure names
function fromGameBuildings(opt){
 const hash=(a,b)=>{let h=2166136261^((a*100)|0);h=Math.imul(h^((b*100)|0),16777619);h^=h>>>13;return((h>>>0)%1000)/1000};
 const env={GW,GH,CI,CJ,wx,wz,solid,blk,mark,lots:()=>lots,agents:()=>agents,player:()=>PL,now:()=>Date.now()/1000,
  inside:()=>!!(window.__EN&&__EN.inside&&__EN.inside()),
  closeRoom:L=>{try{if(window.__EN&&__EN.lot===L&&__EN.state!=='out')__EN.state='out'}catch(e){}},
  stock:(k,n)=>{ST[k]=(ST[k]||0)+n},
  population:()=>agents.length,townBeds:()=>(window.__OV&&__OV.townBeds)?__OV.townBeds():lots.filter(l=>l.done&&l.kind==='hall').length*6,
  rehome:()=>{try{if(window.__OV&&__OV.assign)__OV.assign()}catch(e){}},
  emit:(n,p)=>{try{OORT.emit(n,p)}catch(e){}},rng:()=>OORT.rng('demolish'),log:s=>{try{log('Day '+day+': '+s)}catch(e){}},
  sfx:()=>{try{tone(147,.3,.1);tone(98,.5,.1,.15)}catch(e){}},
  free:(x,z,rad)=>{const R=Math.ceil((rad+1)/2);for(let dj=-R;dj<=R;dj++)for(let di=-R;di<=R;di++){const i=CI(x)+di,j=CJ(z)+dj;if(i<1||j<1||i>=GW-1||j>=GH-2)continue;if(Math.hypot(di,dj)<=R&&(solid[j*GW+i]||tread[j*GW+i]>6))return false}return true},
  lotRemoved:(L,idx)=>{built=Math.max(0,built-1);try{if(typeof FOUND!=='undefined'&&FOUND.lodge!=null){if(FOUND.lodge===idx)FOUND.lodge=null;else if(FOUND.lodge>idx)FOUND.lodge--}}catch(e){}
   try{if(window.DR&&DR.dirty)DR.dirty()}catch(e){}},
  onFoundational:L=>{try{if(typeof FOUND!=='undefined'&&L.found&&FOUND.done)delete FOUND.done[L.found]}catch(e){}},
  dropMeshes:L=>{
   const gone=o=>{if(!o)return;if(o.parent)o.parent.remove(o);else scene.remove(o);o.traverse&&o.traverse(q=>{if(q.isInstancedMesh||q.geometry&&q!==L.mesh)try{q.dispose&&q.dispose();q.geometry&&q.geometry.dispose&&q.geometry.dispose()}catch(e){}})};
   for(const k of['mesh','kitW','im','scaf','pile'])if(L[k]){gone(L[k]);L[k]=null}
   const r=(L.rad||5)+1.2,Z=new THREE.Matrix4().makeScale(0,0,0),M=new THREE.Matrix4(),v=new THREE.Vector3();
   for(const I of[G,BN]){if(!I)continue;let ch=0;for(let i=0;i<I.count;i++){I.getMatrixAt(i,M);v.setFromMatrixPosition(M);if(Math.hypot(v.x-L.x,v.z-L.z)<r&&v.y>(L.y||0)-1.5){I.setMatrixAt(i,Z);ch=1}}if(ch)I.instanceMatrix.needsUpdate=true}
   for(const P of[HN,HC]){if(!P||!P.geometry)continue;const a=P.geometry.attributes;let n=0;for(let i=0;i<P.n;i++){const x=a.position.getX(i),y=a.position.getY(i),z=a.position.getZ(i);if(Math.hypot(x-L.x,z-L.z)<r&&y>(L.y||0)-1.5)continue;
     if(n!==i){a.position.setXYZ(n,x,y,z);a.color.setXYZ(n,a.color.getX(i),a.color.getY(i),a.color.getZ(i))}n++}
    if(n!==P.n){P.n=n;a.position.needsUpdate=a.color.needsUpdate=true;P.geometry.setDrawRange(0,n)}}},
  rubble:o=>{const g=new THREE.Group(),n=14+((o.rad*2)|0);for(let k=0;k<n;k++){const a=hash(o.x+k,o.z)*6.283,d=hash(o.z+k,o.x)*o.rad*.8,s=.35+hash(k,o.rad)*.7;
    const m=new THREE.Mesh(GB,new THREE.MeshLambertMaterial({color:k%4===0?0x8a6a47:k%3===0?0x7d7a86:0xcbb68a}));m.scale.set(s,s*.6,s*.8);m.position.set(Math.sin(a)*d,s*.25,Math.cos(a)*d);m.rotation.set(hash(k,1)*.8,hash(k,2)*3,hash(k,3)*.8);g.add(m)}
   g.position.set(o.x,hAt(o.x,o.z),o.z);scene.add(g);return{dispose(){scene.remove(g);g.traverse(q=>{if(q.material)q.material.dispose()})}}}};
 return BD.make(env,opt)}
const api={make,fromGame,DEF,buildings:BD,fromGameBuildings};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
return api})();
// game wiring (inline after paths.js and the engine): see demolish.ADOPT.md
if(typeof OORT!=='undefined'&&typeof tread!=='undefined'&&typeof GW!=='undefined'&&typeof module==='undefined'){
 var DM=DEMO.fromGame(),DB=DEMO.fromGameBuildings();
 OORT.on('dawn','demolish',()=>{DM.dawn();DB.dawn()},{order:18});
 // builders never pick a rubble heap, and re-use a cleared plot some of the time
 findSite=(f=>function(rad,bias){DB.markRubble(true);try{return f(rad,bias)}finally{DB.markRubble(false)}})(findSite);
 startLot=(f=>function(quiet,kind,at){if(!quiet&&!kind&&!at&&lots.seeded&&!(typeof FOUND!=='undefined'&&FOUND.busy)){const p=DB.takePlot(lots.filter(l=>l.done&&l.kind==='hall').length*6<agents.length?'hall':null);
   if(p){const L=f(quiet,p.kind,{x:p.x,z:p.z,rot:p.rot});if(L)return L;DB.giveBack(p)}}return f(quiet,kind,at)})(startLot);
 if(OORT.save&&OORT.save.register)OORT.save.register('demolish',{version:2,order:58,save:()=>({v:2,path:DM.save(),bld:DB.save()}),load:d=>{DM.load(d.path);DB.load(d.bld)},
  migrate:{1:d=>({v:2,path:d,bld:null})}});
 if(typeof window!=='undefined'){addEventListener('keydown',e=>{if(typeof started!=='undefined'&&started&&e.code===DM.settings.key&&!e.repeat){const b=DB.press(PL,yaw);const r=b||DM.press(PL,yaw);if(r)say('',r)}});window.DM=DM;window.DB=DB}}
