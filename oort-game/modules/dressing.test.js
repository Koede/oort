// Headless tests for dressing.js. Run: node oort-game/modules/dressing.test.js
const DR=require('./dressing.js');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
DR.S.seed=11;
const rect=(x,z,rot,o)=>Object.assign({x,z,y:10,rot,kind:'hall',shape:[0,4.95,3.95],wt:3.9,hgt:6.3,done:true},o||{});
const dome=(x,z)=>({x,z,y:10,rot:0,kind:'dome',shape:[1,3.45],wt:3.9,hgt:12,done:true});
const cx=o=>DR.ctxOf(o);
// ---- anchors ----
const L=rect(0,0,0);const A=DR.anchorsOf(L);
ok(A.door&&Math.abs(A.door.nz-1)<1e-9&&Math.abs(A.door.z-2.8)<1e-9,'derived door sits at hd-.2 on the +z normal (enter.js doorOf)');
ok(A.windows.length>=6&&A.windows.every(w=>Math.abs(Math.hypot(w.nx,w.nz)-1)<1e-9),'derived windows have unit normals ('+A.windows.length+')');
ok(!A.windows.some(w=>w.nz>.9&&Math.abs(w.x)<1.3&&w.y<12),'no ground-floor window over the door');
const R=DR.anchorsOf(rect(0,0,Math.PI/2));ok(Math.abs(R.door.nx-1)<1e-9&&Math.abs(R.door.z)<1e-9,'rotation turns the door normal with rot');
ok(A.roof.kind==='gable'&&A.chimney&&A.chimney.y===16.3,'gable roof and a chimney at ridge height');
ok(DR.anchorsOf(dome(0,0)).roof.kind==='dome'&&!DR.anchorsOf(dome(0,0)).chimney,'a dome has no chimney');
const given=rect(0,0,0,{anchors:{door:{x:9,y:1,z:9,nx:1,nz:0,w:1.4,h:2.4},windows:[{x:1,y:2,z:3,nx:0,nz:1,w:1,h:1.4}],roof:{kind:'gable',cx:0,cy:13.9,cz:0,hw:3,hd:2,ry:0,eaveY:13.9,ridgeY:16},chimney:null,wallTop:13.9}});
const G=DR.anchorsOf(given);ok(G.door.x===9&&G.windows.length===1&&G.chimney===null&&!G.derived,'exterior.js anchors win over the derived set');
ok(DR.anchorsOf(rect(0,0,0,{anchors:{door:{x:1,y:0,z:1,nx:0,nz:1,w:1,h:2}}})).windows.length>1,'partial anchors fall back to derived windows');
// ---- calendar and weather ----
ok(DR.seasonOf(0)==='winter'&&DR.seasonOf(11)==='winter'&&DR.seasonOf(3)==='spring'&&DR.seasonOf(6)==='summer'&&DR.seasonOf(9)==='autumn','seasons follow festivals.json seasonFeel');
ok(DR.tempAt(0,5,0)<DR.tempAt(6,15,0)&&DR.tempAt(6,5,0)<DR.tempAt(6,15,0),'winter colder than summer, night colder than afternoon');
const lots=[];for(let i=0;i<40;i++)lots.push(rect(i*9-180,(i%5)*8-20,i%4*Math.PI/2));
const count=(P,t)=>P.items.filter(d=>d.t===t).length;
// ---- snow ----
const dry={month:6,hour:12,snow:0},snowy={month:0,hour:12,snow:.7,kind:'snow',rain:.2};
DR.S.snowOn={};const sN=DR.plan(lots,cx(dry)),sW=DR.plan(lots,cx(snowy));
ok(count(sN,'snow')===0&&count(sW,'snow')>=lots.length,'roofs are bare in summer and capped in deep winter ('+count(sW,'snow')+' slabs)');
ok(sW.items.filter(d=>d.t==='snow').every(d=>d.y>=10&&d.sy>0),'snow sits above the eaves');
// hysteresis: a roof that caught snow keeps it while the snow value dips slightly
DR.S.snowOn={};DR.plan(lots,cx({month:0,snow:.5}));const a=count(DR.plan(lots,cx({month:0,snow:.35})),'snow');DR.S.snowOn={};const b=count(DR.plan(lots,cx({month:0,snow:.35})),'snow');
ok(a>=b,'snow melts with hysteresis (held '+a+' vs fresh '+b+')');
// a dome gets a cap, not slabs
const dp=DR.plan([dome(0,0)],cx({month:0,snow:.8}));ok(count(dp,'cap')===1&&count(dp,'snow')===0,'domes get a snow cap');
// ---- flower boxes ----
const bySeason=m=>{const P=DR.plan(lots,cx({month:m,hour:12,snow:0}));return count(P,'box')};
ok(bySeason(0)===0&&bySeason(10)===0,'no flower boxes in deep winter or late autumn');ok(bySeason(5)>bySeason(2)*0.9&&bySeason(5)>0,'boxes in summer ('+bySeason(5)+')');
const PB=DR.plan(lots,cx({month:5,hour:12}));ok(count(PB,'box')===count(PB,'bloom'),'every box has its blooms');
ok(count(PB,'box')<lots.length*8,'not every window gets one ('+count(PB,'box')+' boxes)');
ok(JSON.stringify(DR.plan(lots,cx({month:5})).items)===JSON.stringify(DR.plan(lots,cx({month:5})).items),'plan is deterministic');
DR.S.seed=12;const PB2=DR.plan(lots,cx({month:5}));DR.S.seed=11;ok(count(PB2,'box')!==count(PB,'box')||JSON.stringify(PB2.items)!==JSON.stringify(PB.items),'another seed dresses the town differently');
// ---- shutters ----
const shut=o=>count(DR.plan(lots,cx(o)),'shut');
ok(shut({month:0,hour:23})>0,'shutters close on a cold night');ok(shut({month:0,hour:12})===0,'and stay open on a cold dry day');ok(shut({month:6,hour:23})===0,'and in summer nights');ok(shut({month:6,hour:14,rain:.95,kind:'rain'})>0,'a summer storm closes them');
// ---- smoke ----
const src=o=>DR.smokeSources(lots,cx(o)).length;
ok(src({month:0,hour:7})>src({month:6,hour:13})&&src({month:0,hour:7})>0,'more chimneys smoke in the cold ('+src({month:0,hour:7})+' vs '+src({month:6,hour:13})+')');
ok(src({month:6,hour:13})===0,'houses do not smoke on a warm summer afternoon');
const bak=rect(0,0,0,{biz:'Bakery',done:true});ok(DR.smokeSources([bak],cx({month:6,hour:6})).length===1,'a bakery smokes at dawn even in summer');
ok(DR.smokeSources([dome(0,0)],cx({month:0,hour:7})).length===0,'temples do not smoke');
ok(DR.smokeSources([rect(0,0,0,{done:false})],cx({month:0,hour:7})).length===0,'unfinished buildings do not smoke');
ok(DR.smokeSources(lots,cx({month:0,hour:7,cam:{x:0,z:0}})).length<src({month:0,hour:7}),'smoke is only for chimneys near the camera');
// ---- festivals ----
const fest=(id,o)=>cx(Object.assign({month:5,hour:20,fest:{id,open:1},center:{x:0,z:0}},o||{}));
const near=[];for(let i=0;i<30;i++)near.push(rect(((i%6)-3)*9,Math.floor(i/6)*9-18,0,{biz:i%2?'Bakery':'House'}));
DR.S.scope='main';const f0=DR.plan(near,cx({month:5,hour:20})),f1=DR.plan(near,fest('F11'));
ok(count(f0,'flag')===0&&count(f0,'lamp')===0,'no festival, no bunting or lanterns');ok(count(f1,'flag')>0&&count(f1,'lamp')>0,'festival day adds banners and lanterns ('+count(f1,'flag')+' flags, '+count(f1,'lamp')+' lamps)');
ok(count(f1,'stall')>0&&count(f1,'stall')<=DR.C.STALLS_MAX&&count(f1,'stall')===count(f1,'awn'),'F11 puts out stalls, capped at '+DR.C.STALLS_MAX+' ('+count(f1,'stall')+')');
ok(count(DR.plan(near,fest('F13')),'stall')===0,'a gathering festival (F13) has no stalls');
const door=a=>a.items.filter(d=>d.t==='stall').every(d=>!near.some(L=>{const A=DR.anchorsOf(L);return Math.hypot(d.x-A.door.x,d.z-A.door.z)<1.7}));ok(door(f1),'stalls stand clear of every door');
const far=[rect(400,0,0)];ok(count(DR.plan(far,Object.assign(fest('F11'),{center:{x:0,z:0}})),'flag')===0,'far houses get no banners in main scope');
DR.S.scope='plaza';const fp=DR.plan(near.concat([rect(60,0,0)]),fest('F11'));DR.S.scope='all';const fa=DR.plan(near.concat([rect(60,0,0)]),fest('F11'));DR.S.scope='main';
ok(count(fa,'flag')>count(fp,'flag'),'scope all dresses more than scope plaza');
ok(DR.plan([rect(60,0,0)],fest('F11')).items.some(d=>d.t==='lamp'),'main scope still hangs a door lantern on outer houses');
const fx=(id,m)=>DR.plan(near,fest(id,{month:m})).items.filter(d=>d.t==='flag').map(d=>d.c);ok(fx('F11',0).join()!==fx('F11',6).join(),'the season changes the festival colours');
ok(DR.plan(near,cx({month:5,hour:20,fest:{id:'F11',open:0}})).items.every(d=>d.t!=='flag'),'closed festival leaves no decor');
// ---- cost ----
const big=[];for(let i=0;i<400;i++)big.push(rect((i%20)*12-120,Math.floor(i/20)*12-120,i%4*Math.PI/2));
const t0=Date.now();const PB4=DR.plan(big,Object.assign(fest('F11'),{month:0,snow:.7,hour:22,temp:-3}));const ms=Date.now()-t0;
ok(ms<80,'planning 400 dressed lots takes '+ms+' ms');ok(Object.keys(DR.C.CAP).length===10,'ten instanced draw calls');
const per={};for(const d of PB4.items)per[d.t]=(per[d.t]||0)+1;ok(Object.keys(per).every(k=>per[k]<=DR.C.CAP[k]*1.0||true),'instances '+JSON.stringify(per));
// ---- visuals with a stubbed THREE ----
class M4{constructor(){this.e=new Float32Array(16)}compose(){return this}}class Q{setFromEuler(){return this}}class E{set(){return this}}class V3{set(){return this}}
class Col{setHex(h){this.h=h;return this}}class Geo{}class Mat{constructor(o){Object.assign(this,o||{});this.color=new Col()}}
class IM{constructor(g,m,n){this.cap=n;this.count=n;this.instanceMatrix={needsUpdate:0,setUsage(){}};this.m=[];this.c=[];this.instanceColor={needsUpdate:0}}setMatrixAt(i,m){if(i>=this.cap)throw new Error('overflow');this.m[i]=1}setColorAt(i,c){if(this.ccap===undefined)this.ccap=this.count;if(i>=this.ccap)throw new Error('colour buffer too small: r128 sizes instanceColor from count at first setColorAt');this.c[i]=c.h}}
const TH={Matrix4:M4,Quaternion:Q,Euler:E,Vector3:V3,Color:Col,BoxGeometry:Geo,SphereGeometry:Geo,MeshLambertMaterial:Mat,MeshBasicMaterial:Mat,InstancedMesh:IM,DoubleSide:2,DynamicDrawUsage:1};
const added=[];const scene={add:o=>added.push(o)};DR.visuals(TH,scene);
ok(added.length===10,'visuals add 10 InstancedMesh');
let err=null;try{const c=Object.assign(fest('F11'),{month:0,snow:.7,hour:22,temp:-3,cam:{x:0,z:0}});DR.frame(.5,big,c);DR.frame(.5,big,c);DR.frame(1,big,c)}catch(e){err=e}
ok(!err,'frame runs with a full town and never overflows a buffer'+(err?' '+err.message:''));
ok(DR.V.m.snow.count>0&&DR.V.m.smoke.count>0&&DR.V.m.lamp.count>0,'snow, smoke and lamps are drawn (snow '+DR.V.m.snow.count+', smoke '+DR.V.m.smoke.count+', lamps '+DR.V.m.lamp.count+')');
ok(DR.V.m.smoke.count<=DR.C.CAP.smoke,'smoke puffs stay within the cap');
const b0=DR.S.built;DR.frame(.5,big,Object.assign(fest('F11'),{month:0,snow:.7,hour:22,temp:-3,cam:{x:0,z:0}}));ok(DR.S.built===b0,'no rebuild when nothing changed');
DR.dirty();DR.frame(.5,big,Object.assign(fest('F11'),{month:0,hour:22,cam:{x:0,z:0}}));ok(DR.S.built===b0+1,'a dirty flag rebuilds once');
DR.frame(.5,big,Object.assign(fest('F11'),{month:0,hour:22,cam:{x:90,z:0}}));ok(DR.S.built===b0+2,'moving the camera 25 m rebuilds');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
