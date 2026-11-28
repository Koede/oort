// node oort-game/modules/demolish.bld.test.js
const D=require('./demolish.js'),B=D.buildings;let n=0,f=0;const ok=(c,m)=>{n++;if(!c){f++;console.log('FAIL',m)}};
const GW=170,GH=115,NC=GW*GH,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const CI=x=>clamp((x+170)>>1,0,GW-1),CJ=z=>clamp((z+230)>>1,0,GH-2),wx=i=>-169+2*i,wz=j=>-229+2*j;
function world(){const W={solid:new Uint8Array(NC),lots:[],blk:[],agents:[],ST:{beam:100,ashlar:1000},t:0,day:3,dropped:[],events:[],rubbleLive:0,pop:30,rehomed:0,built:5,rngN:0.1,closed:0};
 const mark=(x,z,r,v)=>{for(let j=CJ(z-r);j<=CJ(z+r);j++)for(let i=CI(x-r);i<=CI(x+r);i++)if(Math.hypot(wx(i)-x,wz(j)-z)<=r)W.solid[j*GW+i]|=v};
 W.mark=mark;
 W.lot=(x,z,kind,name,extra)=>{const e=5,L=Object.assign({x,z,y:0,rot:0,rad:e,kind,name,done:true,active:false,sx:x-4,sz:z+5,b:{x0:x-e,x1:x+e,z0:z-e,z1:z+e,off:false}},extra||{});W.lots.push(L);W.blk.push(L.b);mark(L.x,L.z,e+.4,1);mark(L.sx,L.sz,2.6,2);return L};
 W.env={GW,GH,CI,CJ,wx,wz,solid:W.solid,blk:W.blk,mark,lots:()=>W.lots,agents:()=>W.agents,player:()=>W.PL,now:()=>W.t,inside:()=>!!W.in,
  closeRoom:L=>{W.closed++},stock:(k,v)=>{W.ST[k]+=v},population:()=>W.pop,townBeds:()=>W.lots.filter(l=>l.done&&l.kind==='hall').length*6,rehome:()=>{W.rehomed++},
  emit:(a,p)=>W.events.push(a),rng:()=>()=>W.rngN,dropMeshes:L=>W.dropped.push(L.name),lotRemoved:()=>{W.built--},
  rubble:o=>{W.rubbleLive++;return{dispose(){W.rubbleLive--}}},free:(x,z,r)=>true};
 return W}
// 1. look at a house, prompt, two-press confirm, refund
{const W=world(),h=W.lot(0,-100,'hall','Orr House');for(let k=0;k<5;k++)W.lot(40+k*20,-100,'hall','H'+k);W.pop=30;
 const S=B.make(W.env);W.PL={x:0,y:0,z:-92};S.update(W.PL,0,1);ok(S.target()&&S.target().L===h,'targets house in view');ok(/demolish Orr House/.test(S.prompt()),'prompt');
 const m1=S.press(W.PL,0);ok(/Pull down/.test(m1)&&/beams/.test(m1)&&/6 beds/.test(m1),'summary '+m1);ok(W.lots.includes(h),'not yet');
 W.t=1;const m2=S.press(W.PL,0);ok(/comes down/.test(m2),'done '+m2);ok(!W.lots.includes(h),'removed from lots');ok(W.ST.beam===127,'beam refund 27 (90% of 30): '+W.ST.beam);ok(W.ST.ashlar===1210,'stone refund 210 (70% of 300): '+W.ST.ashlar);
 ok(!W.blk.includes(h.b),'collider gone');ok(W.solid[CJ(-100)*GW+CI(0)]===0,'footprint cleared');ok(W.rehomed===1&&W.closed===1&&W.dropped[0]==='Orr House','rehome, room closed, meshes dropped');
 ok(W.built===4,'built count');ok(W.events.includes('lot.demolished'),'event');ok(W.rubbleLive===1&&S.rubble.length===1,'rubble heap');ok(h.demolished===1&&!h.done,'flags');}
// 2. confirm expires; looking away disarms
{const W=world(),h=W.lot(0,-100,'hall','Orr House'),S=B.make(W.env);W.PL={x:0,y:0,z:-92};S.update(W.PL,0,1);S.press(W.PL,0);W.t=20;ok(/Pull down/.test(S.press(W.PL,0)),'expired re-arms');ok(W.lots.includes(h),'kept');
 const far={x:0,y:0,z:-60};ok(S.press(far,0)==='','nothing in reach returns empty (path tool may answer)');}
// 3. protected: Town Hall, foundational, unfinished, indoors
{const W=world(),S=B.make(W.env);const th=W.lot(0,-100,'hall','Town Hall',{own:1}),tm=W.lot(40,-100,'temple','Temple of the Rising Water',{found:'temple'}),u=W.lot(80,-100,'hall','Rising',{done:false}),ok1=W.lot(-40,-100,'tower','Tower');
 ok(/home/.test(S.why(th)),'town hall');ok(/foundational/.test(S.why(tm)),'temple blocked');ok(/still at work/.test(S.why(u)),'unfinished');ok(S.why(ok1)==='','ordinary ok');
 W.PL={x:40,y:0,z:-92};S.update(W.PL,0,1);ok(S.prompt()===null,'no prompt on temple');ok(/cannot pull down/.test(S.press(W.PL,0)),'refused');ok(W.lots.includes(tm),'temple stands');
 W.in=1;ok(/indoors/.test(S.why(ok1)),'indoors blocked');W.in=0;
 const S2=B.make(W.env,{foundational:'warn'});ok(S2.why(tm)==='','warn mode allows');ok(/foundational building/.test(S2.press(W.PL,0)),'warn text');
 const S3=B.make(W.env,{foundational:'warn'});ok(/home/.test(S3.why(th)),'hall never allowed even in warn');}
// 4. neighbours keep their marks; overlapping footprints
{const W=world(),a=W.lot(0,-100,'hall','A'),b=W.lot(9,-100,'hall','B'),S=B.make(W.env);W.PL={x:-8,y:0,z:-100};S.execute(a);ok(W.solid[CJ(-100)*GW+CI(9)]&1,'neighbour still solid');ok(!(W.solid[CJ(-100)*GW+CI(-3)]&1),'own footprint clear');}
// 5. rubble: marks solid for findSite, clears at dawn, plot freed, reuse roll seeded
{const W=world(),a=W.lot(0,-100,'hall','A'),S=B.make(W.env,{rubbleDays:2});S.execute(a);const c=CJ(-100)*GW+CI(0);S.markRubble(true);ok(W.solid[c]&4,'rubble blocks sites');S.markRubble(false);ok(!(W.solid[c]&4),'unmarked');
 S.dawn();ok(S.rubble.length===1,'day 1 still rubble');S.dawn();ok(S.rubble.length===0&&W.rubbleLive===0&&S.plots.length===1,'cleared, plot freed');
 W.rngN=.9;ok(S.takePlot('hall')===null&&S.plots.length===1,'roll fails above reuse');W.rngN=.1;const p=S.takePlot('hall');ok(p&&p.kind==='hall'&&p.x===0,'plot reused');ok(S.plots.length===0,'plot consumed');
 W.rngN=.1;const S2=B.make(W.env);ok(S2.takePlot()===null,'no plot none');}
// 6. save round trip and migration shape
{const W=world(),a=W.lot(0,-100,'hall','A'),S=B.make(W.env);S.execute(a);S.dawn();S.dawn();const d=JSON.parse(JSON.stringify(S.save()));const W2=world(),S2=B.make(W2.env);S2.load(d);
 ok(S2.plots.length===1&&S2.count===1&&S2.beams===27,'plots and stats restored');const b=W.lot(30,-100,'dome','D');S.execute(b);const d2=JSON.parse(JSON.stringify(S.save()));const W3=world(),S3=B.make(W3.env);S3.load(d2);ok(S3.rubble.length===1&&W3.rubbleLive===1,'rubble heap redrawn on load');
 S3.load(null);ok(S3.rubble.length===0&&W3.rubbleLive===0,'load(null) is safe (old save)');
 // the game's combined section migrates a v1 path-only blob
 const mig=d=>({v:2,path:d,bld:null});const v2=mig({v:1,hold:[],carry:0});ok(v2.path.v===1&&v2.bld===null,'v1 -> v2');S3.load(v2.bld);ok(S3.count===0,'null bld loads');}
// 7. displaced people only when beds run short; non-houses lose no beds; determinism
{const W=world(),S=B.make(W.env);const h=W.lot(0,-100,'hall','H');W.lot(60,-100,'hall','H2');W.pop=3;ok(S.displaced(h)===0,'spare beds elsewhere, nobody displaced');W.lots.pop();W.pop=3;ok(S.displaced(h)===3,'the only house: its 3 residents are displaced');W.pop=12;ok(S.displaced(h)===6,'6 displaced when 12 people and 6 beds');
 const t=W.lot(40,-100,'tower','T');ok(S.displaced(t)===0,'tower has no beds');
 const A=world(),SA=B.make(A.env),Z=world(),SZ=B.make(Z.env);SA.execute(A.lot(0,-100,'dome','D'));SZ.execute(Z.lot(0,-100,'dome','D'));ok(JSON.stringify(SA.save())===JSON.stringify(SZ.save()),'deterministic');}
console.log(`${n} checks, ${f} failed`);process.exit(f?1:0);
