// node modules/crafting.test.js  (headless checks of the crafting engine with a stub economy)
const CRAFT=require('./crafting.js');
let fails=0,n=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};
const DR=10;
function world(o){o=o||{};CRAFT.reset();const E={total:0,chest:{n:'Crown Chest',v:100000},hearth:{n:'Hearth',v:50000},player:{n:'Purse',v:o.purse!=null?o.purse:5000},till:{yard:{n:'yard',v:0},sawpit:{n:'sawpit',v:0},bakery:{n:'bakery',v:0}}};
 const agents=[];for(let i=0;i<(o.pop||120);i++)agents.push({id:i,name:'P'+i,coin:3000,job:i%9===0?'mason':i%9===1?'sawyer':i%9===2?'baker':i%9===3?'weaver':'common'});
 const sum=()=>E.chest.v+E.hearth.v+E.player.v+Object.values(E.till).reduce((s,t)=>s+t.v,0)+agents.reduce((s,a)=>s+a.coin,0);
 const pay=(from,to,td,why,neg)=>{td=Math.round(td);if(td<=0)return 0;const hv=from.v!==undefined?from.v:from.coin;if(!neg)td=Math.min(td,Math.max(0,hv));if(td<=0)return 0;
  if(from.v!==undefined)from.v-=td;else from.coin-=td;if(to.v!==undefined)to.v+=td;else to.coin+=td;return td};
 Object.assign(CRAFT.ENV,{seed:20261126,DR,day:10,hour:8,EC:E,pay,pop:agents.length,month:5,flow:1,quiet:1,ringOpen:true,landOk:()=>true,clients:()=>agents.filter(a=>a.name),courtOn:true,royal:false,fmtC:undefined});
 CRAFT.ENV.hasTrade=js=>js.some(j=>agents.some(a=>a.job===j));CRAFT.ENV.hands=(js,k)=>agents.find(a=>js.includes(a.job));
 // agents reachable through gv('agents') too
 global.agents=agents;return{E,agents,sum,pay}}
// 1. tables
ok(CRAFT.REC.length===61,'61 recipes');for(const r of CRAFT.REC){ok(CRAFT.WS[r.ws],'ws '+r.ws);for(const i of r.inp.concat(r.out))ok(CRAFT.ITEM[i.id],'item '+i.id+' in '+r.id);if(r.tool)ok(CRAFT.ITEM[r.tool],'tool '+r.tool)}
// 2. carry weight
let W=world();ok(CRAFT.add('trunk',2)===2,'two trunks fit');ok(CRAFT.add('ST-001',50)<50,'weight caps pickups');ok(CRAFT.weight()<=CRAFT.capacity()+1e-9,'never over cap');ok(CRAFT.speedMul()<1,'heavy pack slows');
CRAFT.take('trunk',2,0);CRAFT.take('ST-001',CRAFT.count(CRAFT.S.inv,'ST-001'),0);ok(CRAFT.weight()===0,'empty');
// 3. craft: planks from trunk at the sawpit, coin conserved, output seeded
W=world();const sum0=W.sum();CRAFT.add('trunk',2);let r=CRAFT.start('CR-015',2,true);ok(r.ok,'start planks '+(r.why||''));ok(CRAFT.count(CRAFT.S.inv,'trunk')===0,'trunk consumed');
ok(!CRAFT.collect(CRAFT.S.jobs[0].id).ok,'not ready yet');CRAFT.ENV.hour=8+40;const j=CRAFT.S.jobs[0];ok(CRAFT.ready(j),'ready after hours');r=CRAFT.collect(j.id);ok(r.ok&&!r.partial,'collect');ok(CRAFT.count(CRAFT.S.inv,'TM-001')>=8,'planks made '+CRAFT.count(CRAFT.S.inv,'TM-001'));
ok(CRAFT.xpOf('carpentry')>0,'xp gained');ok(W.sum()===sum0,'coin conserved by crafting');
// 4. skill gate and unknown workshop
W=world();ok(!CRAFT.start('CR-004',1,false).ok,'master recipe locked');CRAFT.S.xp.masonry=CRAFT.cfg.M;ok(CRAFT.lvl('masonry')===2,'xp to Master');CRAFT.add('ST-002',1);ok(CRAFT.start('CR-004',1,false).ok,'keystone after Master (needs ST-002 + master)');
// 5. same seed gives the same outputs
function outs(){const w=world();CRAFT.S.xp.carpentry=200;CRAFT.add('trunk',1);const r=CRAFT.start('CR-016',1,true);return JSON.stringify(r.job.out)}
ok(outs()===outs(),'seeded outputs repeat');
// 6. market: sells, price falls with glut, till pays, coin conserved, day cap
W=world();const s1=W.sum();CRAFT.S.inv={};CRAFT.add('BR-001',20);const m0=CRAFT.mult('BR-001');r=CRAFT.sell('BR-001',20);ok(r.ok,'sell bricks '+(r.why||''));ok(W.E.player.v>5000,'player got paid');ok(CRAFT.mult('BR-001')<=m0,'glut does not raise price');ok(W.sum()===s1,'coin conserved by sale');
const before=W.E.player.v;CRAFT.S.inv={};CRAFT.add('TL-006',3);r=CRAFT.sell('TL-006',3);ok(CRAFT.S.sold.v<=CRAFT.cfg.sellCap+CRAFT.cfg.sellCapStep*2+.01,'day cap holds');
// 7. market day: townsfolk buy player stock, repaying the till; conserved
W=world();CRAFT.add('FD-001',10);CRAFT.sell('FD-001',10);const sA=W.sum(),stock=CRAFT.count(CRAFT.S.mk,'FD-001');CRAFT.dawn();ok(CRAFT.count(CRAFT.S.mk,'FD-001')<stock,'townsfolk bought loaves');ok(W.sum()===sA,'coin conserved at market dawn');
// 8. spoilage: bread goes off, bricks do not
W=world();CRAFT.add('FD-001',5);CRAFT.add('BR-001',5);ok(CRAFT.count(CRAFT.S.inv,'FD-001',.9)===5,'fresh bread');CRAFT.ENV.day=14;ok(CRAFT.count(CRAFT.S.inv,'FD-001',.5)===0,'stale bread fails fresh check');CRAFT.dawn();ok(CRAFT.count(CRAFT.S.inv,'FD-001')===0&&CRAFT.count(CRAFT.S.inv,'BR-001')===5,'spoiled bread gone, bricks stay');
// 9. haggle seeded and once a day
W=world();CRAFT.add('CL-005',1);const h1=CRAFT.haggle('CL-005');ok(CRAFT.haggle('CL-005').ok===0,'one haggle a day');const a=JSON.stringify(h1);W=world();CRAFT.add('CL-005',1);ok(JSON.stringify(CRAFT.haggle('CL-005'))===a,'haggle is seeded');
let wins=0;for(let d=0;d<200;d++){W=world();CRAFT.ENV.day=d;if(CRAFT.haggle('CL-005').ok)wins++}ok(wins>40&&wins<120,'haggle win rate plausible '+wins+'/200');
// 10. commissions: deliver pays from client or Court, conserved
W=world();CRAFT.S.xp.masonry=CRAFT.cfg.J;let got=0;for(let d=0;d<30&&got<3;d++){CRAFT.ENV.day=d;CRAFT.dawn();}ok(CRAFT.S.board.length>0,'board fills '+CRAFT.S.board.length);
const c=CRAFT.S.board[0];CRAFT.add(c.item,c.n);const p0=W.E.player.v,s2=W.sum();r=CRAFT.deliver(c.id);ok(r.ok||/need/.test(r.why||''),'deliver '+(r.why||''));if(r.ok){ok(W.E.player.v>p0,'commission pays');ok(W.sum()===s2,'coin conserved by commission')}
// 11. gather needs season and regrows
W=world();CRAFT.genNodes();const nd=CRAFT.nodes();ok(nd.length>20,'nodes seeded '+nd.length);const wheat=nd.find(n=>n.kind==='wheat');CRAFT.ENV.month=1;ok(!CRAFT.gather(wheat.i).ok,'wheat out of season');CRAFT.ENV.month=6;ok(CRAFT.gather(wheat.i).ok,'wheat in season');ok(!CRAFT.gather(wheat.i).ok,'node recovering');
const nd2=JSON.stringify(nd.map(n=>[n.kind,n.x,n.z]));CRAFT.reset();CRAFT.genNodes();ok(JSON.stringify(CRAFT.nodes().map(n=>[n.kind,n.x,n.z]))===nd2,'nodes are seeded');
// 12. events move prices
W=world();const b=CRAFT.mult('FD-001');CRAFT.event('food',1.5,3,'famine');ok(CRAFT.mult('FD-001')>b*1.4,'famine raises food');
// 13. save round trip and old shapes
W=world();CRAFT.add('BR-001',4);CRAFT.S.xp.masonry=33;const sv=JSON.parse(JSON.stringify(CRAFT.save()));CRAFT.reset();CRAFT.load(sv);ok(CRAFT.count(CRAFT.S.inv,'BR-001')===4&&CRAFT.xpOf('masonry')===33,'round trip');
CRAFT.load(undefined);CRAFT.load({});CRAFT.load({inv:{nonsense:[{n:3}],'BR-001':'bad'},jobs:[{rid:'zzz'}],board:[null]});ok(CRAFT.weight()===0,'old and bad saves load clean');
// 14. UI renders every tab without throwing
W=world();CRAFT.add('BR-001',3);for(const t of['pack','craft','market','board','skills']){try{CRAFT.UI.tab=t;const h=CRAFT.render();ok(h.length>200,'render '+t)}catch(e){ok(false,'render '+t+' '+e.message)}}
// 15. own workshop plot
W=world({purse:5000});let s15=W.sum(),cap0=CRAFT.capacity(),pp0=W.E.player.v;r=CRAFT.claimPlot();ok(r.ok,'claim plot '+(r.why||''));ok(CRAFT.S.plot&&CRAFT.S.plot.x!=null,'plot recorded');
ok(W.sum()===s15,'coin conserved by plot');ok(pp0-W.E.player.v===CRAFT.cfg.plotCost*DR,'plot paid from purse');ok(CRAFT.capacity()===cap0+CRAFT.cfg.plotCap,'plot adds carry');
ok(!CRAFT.claimPlot().ok,'second plot refused');
W=world({purse:100});ok(!CRAFT.claimPlot().ok,'too poor for a plot');
W=world({purse:5000,pop:30});ok(!CRAFT.claimPlot().ok,'town too small for a plot');CRAFT.ENV.pop=120;
W=world({purse:5000});CRAFT.claimPlot();CRAFT.S.xp.carpentry=0;CRAFT.add('trunk',2);
const pl=CRAFT.plan('CR-015',1,true,'own');ok(pl.ok&&pl.hands===0&&pl.rent>0,'own bench: no hands, rent at plot rate');
const r2=CRAFT.start('CR-015',1,false,'own');ok(r2.ok&&r2.job.ws==='own','own bench job');
const r3=CRAFT.start('CR-015',1,true,null);ok(r3.ok&&r3.job.ws==='yard'||r3.ok&&r3.job.ws==='sawpit','hall bench runs alongside own bench');ok(CRAFT.S.jobs.length===2,'two jobs at once');
ok(!CRAFT.start('CR-016',1,false,'own').ok,'own bench still respects skill (Journeyman needed)');
W=world({purse:5000});CRAFT.claimPlot();const sv15=JSON.parse(JSON.stringify(CRAFT.save()));CRAFT.reset();ok(!CRAFT.S.plot,'reset drops plot');CRAFT.load(sv15);ok(CRAFT.S.plot&&CRAFT.S.plot.x===sv15.plot.x,'plot survives save');
CRAFT.load({plot:{x:'bad'}});ok(!CRAFT.S.plot,'bad plot save loads clean');
ok(!CRAFT.start('CR-015',1,false,'own').ok,'no own bench without a plot');
console.log(`${n-fails}/${n} checks passed`);process.exit(fails?1:0);
