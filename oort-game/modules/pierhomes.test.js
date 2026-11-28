// Headless tests for modules/pierhomes.js. Run: node oort-game/modules/pierhomes.test.js
const PW=require('./pierworks.js');const {SHANTY:SH,TW_PLOTS}=require('./shantytown.js');const PH=require('./pierhomes.js');
let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const W={dem:{pop:120,shacks:0,boats:2,quay:1},boats:[]};
function fresh(seed){SH.seed=seed;SH.shacks=[];SH.plots={};SH.built=0;SH.lanternBuilt=0;SH.landings=0;SH.sinceStall=0;PH.setGap(0);
  PW.install({seed:()=>seed,hour:()=>12,secPerHour:()=>20,demand:()=>W.dem,beams:()=>9999,take:()=>{},emit:()=>{},torrent:()=>false,boats:()=>W.boats});PH.install()}
const finish=it=>{it.st=2;it.work=it.need;it.paid=1;if(PW.S.built.indexOf(it)<0)PW.S.built.push(it)};
const pier=()=>SH.shacks.filter(k=>k.pier);
const fillShore=()=>{for(const p of TW_PLOTS)if(!SH.plots[p.id])SH.addShack('S3',p)};
const seeds=[1,7,20261126,99999,424242];

// 1. no pier, no plot; the shore always fills first
fresh(5);ok(PH.pierFree().length===0&&PH.candidates().length===0,'no plots before any pier piece is finished');
finish(PW.S.plan.find(p=>p.k==='M'));
const k1=SH.addShack('S1');ok(k1&&!k1.pier&&TW_PLOTS.some(p=>p.id===k1.id),'with shore plots free, a new shack goes on the shore even when the pier has room');
fillShore();ok(SH.freePlots().every(p=>p.pier),'shore full: only pier plots are offered');

// 2. shacks go only beside finished pieces
fresh(5);fillShore();ok(SH.addShack('S1')===null,'shore full and no finished pier: nothing is built (pier first)');
const m0=PW.S.plan.find(p=>p.k==='M');finish(m0);
const k2=SH.addShack('S1');ok(k2&&k2.pier&&k2.t==='S1'&&k2.y===PW.cfg.deckY,'once a stretch is finished, a home goes up beside it at deck height');
ok(Math.abs(k2.x)>PW.cfg.mainW/2&&k2.z>=m0.z0&&k2.z<=m0.z1,'it stands beside that stretch, not on it');
const d2=PH.doorPoint(k2);ok(Math.abs(d2.x)<PW.cfg.mainW/2&&Math.abs(d2.x)>=PW.cfg.mainW/2-1,'its door spot is on the deck edge ('+d2.x.toFixed(2)+')');
for(const p of PW.S.plan.filter(p=>p.k==='M').slice(1,3))finish(p);   // the first stretch may have only one free side (a finger is planned there)
const k3=SH.addShack('S4');ok(k3&&k3.pier&&k3.shop==='smuggler','shops go on the pier too');
ok(SH.addShack('S10')===null,'the Red Lantern is never built on the pier');

// 3. across seeds with the whole pier finished: no overlaps, valid water, cap holds, homes and shops both appear
let bad=[],types=new Set();
for(const s of seeds){fresh(s);fillShore();for(const p of PW.S.plan)if(p.st!==3)finish(p);
  for(let i=0;i<60;i++){const t=['S1','S2','S3','S4','S6','S8','S11'][i%7];if(!SH.addShack(t))break}
  const P=pier();if(P.length>PH.cfg.maxPlots)bad.push(s+':cap '+P.length);if(P.length<6)bad.push(s+':only '+P.length);
  for(const k of P){types.add(k.t);const r={x0:k.x-k.d/2,x1:k.x+k.d/2,z0:k.z-k.w/2,z1:k.z+k.w/2,k:'S'};
    const v=PW.valid(r,PW.cfg,null);if(v)bad.push(s+':'+k.id+':'+v);
    for(const q of PW.S.plan)if(q.st!==3&&PW.rectsHit(r,q,0))bad.push(s+':'+k.id+' on deck '+q.id);
    for(const o of P)if(o!==k&&PW.rectsHit(r,{x0:o.x-o.d/2,x1:o.x+o.d/2,z0:o.z-o.w/2,z1:o.z+o.w/2},0))bad.push(s+':'+k.id+' hits '+o.id)}}
ok(bad.length===0,seeds.length+' seeds, full pier: every pier shack on open water, off every deck and mooring, no overlaps, cap holds'+(bad.length?' '+bad.slice(0,4):''));
ok(types.has('S1')&&types.has('S2')&&types.has('S3'),'homes and shops both stand on the pier ('+[...types].join(',')+')');

// 4. pier first: a bed gap with the shore full raises pier demand; with shore room it does not
fresh(5);const base=PW.demand(PW.S.ctx.demand());PH.setGap(4);
ok(PW.demand(PW.S.ctx.demand())===base,'bed gap with shore plots free: pier demand unchanged');
fillShore();const up=PW.demand(PW.S.ctx.demand());
ok(Math.abs(up-base-4*PH.cfg.bedDemand)<1e-9,'shore full and 4 waiting for a bed: pier demand +'+(up-base).toFixed(1));
ok(PW.unlocked(PW.S.plan,up)>=PW.unlocked(PW.S.plan,base),'more pier pieces unlock');

// 5. pier crew never lays a deck through a standing pier shack
fresh(5);fillShore();finish(PW.S.plan.find(p=>p.k==='M'));const kk=SH.addShack('S2');
ok(PW.S.ctx.boats().some(o=>o.n==='shack'),'standing pier shacks are pier obstacles');
const fake={k:'F',x0:kk.x-1,x1:kk.x+1,z0:kk.z-1,z1:kk.z+1};ok(PW.valid(fake,PW.cfg,PW.S.ctx.boats())==='shack','a deck over a shack is refused');

// 6. a walk from the Quay pad to the door ends at the door and stays on the pier lane
const path=PH.pathTo({x:0,z:15},kk),end=path[path.length-1],dp=PH.doorPoint(kk);
ok(path[0][1]>22&&Math.abs(end[0]-dp.x)<1e-9&&Math.abs(end[1]-dp.z)<1e-9,'path: pad, pier root, along the pier, door');

// 7. save and load keep pier shacks, their place and turn
fresh(7);fillShore();for(const p of PW.S.plan)if(p.st!==3)finish(p);for(let i=0;i<8;i++)SH.addShack(i%2?'S1':'S3');
const sig=()=>pier().map(k=>[k.id,k.t,k.x,k.z,k.y,k.yaw,k.stage].join(':')).sort().join('|');
const before=sig(),n=SH.shacks.length,sv=JSON.parse(JSON.stringify(SH.save()));SH.load(sv);
ok(sig()===before&&SH.shacks.length===n&&pier().length===8,'save/load round trip ('+pier().length+' pier shacks)');
// 8. the real dawn roll: shore full, pier half built, then finished; shacks follow the pier, never ahead of it
fresh(20261126);fillShore();SH.setContext({pop:300,quay:1,trade:.8,tithe:.6,wardenLax:.5});
const Ms=PW.S.plan.filter(p=>p.k==='M');for(const p of Ms.slice(0,2))finish(p);
for(let i=0;i<200;i++){SH.landings++;SH.dawn()}const early=pier().length,okEarly=pier().every(k=>Ms.slice(0,2).some(p=>p.id===k.piece));
for(const p of PW.S.plan)if(p.st!==3)finish(p);for(let i=0;i<400;i++){SH.landings++;SH.dawn()}
ok(early>0&&okEarly&&pier().length>early&&!pier().some(k=>k.lantern),'dawn roll: '+early+' pier shacks on the first two stretches, '+pier().length+' once the pier is done, no Lantern');
process.exit(fails?1:0);
