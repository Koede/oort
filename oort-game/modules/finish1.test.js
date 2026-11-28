// Headless tests for modules/finish1.js. Run: node oort-game/modules/finish1.test.js
// Needs three r128 at ../test/three.min.js (no GL: geometry, instancing, string patches). Loads nature.js for the re-scatter test.
const fs=require('fs'),path=require('path');let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const THREE=require(process.env.THREE||path.join(__dirname,'../test/three.min.js'));
global.THREE=THREE;
const F=require('./finish1.js'),DIV=require('./divine2.js');

// ---- (a) cellar ----
{F.cellar.reset();let purse=50;const env={can:n=>purse>=n,sink:n=>{purse-=n}};
 const r=[],pp=[];for(const d of[1,2,3,3,4]){r.push(F.cellar.descend(d,env));pp.push(purse)}
 ok(r[0].waived&&r[1].waived&&r[0].paid===0&&r[1].paid===0,'first two descents are on the house');
 ok(r[2].paid===3&&pp[2]===47,'third night: rope 2 dr + oil 1 dr = 3 dr leave the purse ('+purse+')');
 ok(r[3].again&&r[3].paid===0&&pp[3]===47,'same night twice charges once');
 ok(r[4].paid===3&&purse===44,'next night charges again');
 purse=2;const o=F.cellar.descend(9,env);ok(o.ok&&o.waived&&o.paid===0&&purse===2,'gentle failure: a purse under 3 dr is waved through, nothing taken');
 const st=JSON.parse(JSON.stringify(F.cellar.state()));ok(st.rope===4&&st.oil===2&&st.paid===6,'books: 2 paid nights = rope 4, oil 2, total 6');
 // install wraps openPillar and the two acts
 F.cellar.reset();purse=50;let opened=0;const D2={openPillar(){opened++},ENV:{sink:n=>{purse-=n}}},logs=[],QHs={q:2,wall:0},A=[{x:-15.4,z:-5.5,fn:()=>'The steps are steep.'},{x:-16.4,z:-8,fn:()=>'A stair.'},{x:0,z:0,fn:()=>'other'}];
 let dayN=10;F.cellar.state().n=2;
 ok(F.cellar.install({DIV:D2,acts:A,QH:QHs,day:()=>dayN,can:env.can,sink:env.sink,log:t=>logs.push(t)})===1,'install wraps');
 const t1=A[0].fn();ok(/rope/.test(t1)&&purse===47,'cellar steps act: hire text and 3 dr');
 const t2=A[1].fn();ok(t2==='A stair.'&&purse===47,'spiral act before the wall swings: no hire');
 QHs.wall=1;const t3=A[1].fn();ok(t3==='A stair.'&&purse===47,'spiral act, same night: already hired, no second charge');
 D2.openPillar();ok(opened===1&&purse===47,'pillar opens, no double charge');
 dayN=11;D2.openPillar();ok(purse===44&&logs.length===1,'next night the Pillar settles the hire and logs it once');
 ok(A[2].fn()==='other','other acts untouched')}

// ---- home pool verse ----
{global.DIV=DIV;DIV.reset();DIV.ENV.pay=()=>{};DIV.ENV.sink=()=>{};const d=200;DIV.dawn(d);
 const v1=F.pool.extra(d,DIV),v2=F.pool.extra(d,DIV);ok(/^A verse rises through the water: ".+"\. .+/.test(v1)&&v1===v2,'pool verse is stable for the day: '+v1.slice(0,70)+'...');
 const o=DIV.omenById(DIV.caveSt(0).id);ok(v1.includes(o[3])&&v1.includes(o[2]),'it is the day\'s Murmur omen verse');
 ok(!/Forecast|clarity|pip/i.test(v1),'verse only: no forecast, no gloss');
 const st0=JSON.stringify(DIV.save());F.pool.extra(d,DIV);ok(JSON.stringify(DIV.save())===st0,'reading the pool changes no divination state (no favour, no pip)');
 const comp=F.pool.compose(()=>'Old text.',()=>d);ok(comp().endsWith('Old text.')&&comp().startsWith('A verse'),'compose keeps the old poolExtra after the verse');
 ok(F.pool.compose(null,()=>d)()===v1,'compose with no old hook is the verse alone');
 ok(F.pool.extra(d,null)===''||typeof F.pool.extra(d,null)==='string','no DIV is harmless')}

// ---- Seers' Roll names ----
{const ag=[{cls:'seer',name:'Wenna Brook'},{cls:'seer',name:'Ada Reed'},{cls:'seer',name:'Ada Reed'},{cls:'baker',name:'Sam'}];
 const D2={rank:()=>({name:'Reader',points:4}),ST2:{roll:0}},a=F.roll.names_({agents:ag,DIV:D2});
 ok(a.names.length===2&&a.names[0].name==='Ada Reed'&&!a.player&&a.rank==='Reader'&&a.points===4,'roll lists each seer once, sorted, player not yet on it');
 D2.ST2.roll=1;ok(F.roll.names_({agents:ag,DIV:D2}).player,'the player appears once a Roll-seer');
 // draw with a recording stub 2d context
 const calls=[];const ctx=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:60}):(...a)=>{calls.push([k,a])},set:()=>true});
 F.roll.draw({width:512,height:384,getContext:()=>ctx},F.roll.names_({agents:ag,DIV:D2}));ok(calls.some(c=>c[0]==='fillText'&&/SEERS/.test(c[1][0]))&&calls.some(c=>c[0]==='fillText'&&c[1][0]==='Ada Reed'),'roll draws title and names');
 // install builds a plane with a canvas texture
 const scene={ch:[],add(o){this.ch.push(o)}},cv={width:0,height:0,getContext:()=>ctx},doc={createElement:()=>cv};
 ok(F.roll.install({THREE,scene,document:doc,agents:ag,DIV:D2,QH:{Z0:-11.5,x:-14}})===1&&scene.ch.length===2,'install adds board and frame');
 const m=scene.ch[1];ok(Math.abs(m.position.z-(-11.5+.4+.02))<1e-9&&m.position.y>1.2&&m.position.y<2.2,'board sits on the inner north wall at eye height')}

// ---- (b) rocks ----
{for(let v=0;v<3;v++)for(let lv=0;lv<2;lv++){const g=F.rocks.geo(THREE,v,lv),n=g.attributes.position.count/3;
  ok(n>=(lv?60:14)&&n<=(lv?200:60)&&g.attributes.color&&g.attributes.normal,`rock variant ${v} level ${lv}: ${n} triangles, coloured, flat-shaded`)}
 const a=F.rocks.geo(THREE,0,1).attributes.position.array,b=F.rocks.geo(THREE,0,1).attributes.position.array;ok(a.every((x,i)=>x===b[i]),'geometry is deterministic');
 const sc={ch:[],add(o){this.ch.push(o)}},O={seasons:{addRock(x,y,z,ry,r,set){return{kind:'rock',x,y,z,ry,r,set,m:new THREE.Matrix4().makeScale(r,r,r)}},u:{snow:0}}};
 const kn={};ok(F.rocks.adopt({OORT:O,THREE,PK:null})===1&&O.seasons.__fin1,'adopt wraps addRock');
 F.rocks.build({THREE,scene:sc});ok(sc.ch.length===6&&sc.ch.every(m=>m.isInstancedMesh),'six instanced meshes (3 variants x near/far)');
 const rocks=[];for(let i=0;i<300;i++){const q=O.seasons.addRock(-50+i%20*5,0,-30-Math.floor(i/20)*5,i*.7,.6+i%5*.2,['warm','cold','dark'][i%3]);rocks.push(q)}
 ok(rocks.every(q=>q.m.elements[0]===0&&q.m0&&q.m0.elements[0]>0),'proxy matrices zeroed (proxy draws nothing), originals kept');
 const cam={position:new THREE.Vector3(0,2,-40)};F.rocks.tick({THREE,cam,snow:0});
 const cnt=sc.ch.map(m=>m.count),tot=cnt.reduce((a,b)=>a+b,0);ok(tot===300,'all 300 rocks drawn within range ('+tot+')');
 ok(cnt[0]+cnt[2]+cnt[4]>0&&cnt[1]+cnt[3]+cnt[5]>0,'near and far tiers both used ('+cnt.join(',')+')');
 const col0=sc.ch.find(m=>m.count).instanceColor.array.slice(0,3);F.rocks.tick({THREE,cam,snow:1});const col1=sc.ch.find(m=>m.count).instanceColor.array.slice(0,3);ok(col1[0]>col0[0]&&col1[2]>col0[2],'snow whitens the rocks');
 F.rocks.tick({THREE,cam,snow:0});const c2=sc.ch.find(m=>m.count).instanceColor.array.slice(0,3);ok(c2[0]<col1[0],'and the cap melts below the threshold');
 cam.position.set(0,2,-1000);F.rocks.tick({THREE,cam,snow:0});ok(sc.ch.every(m=>m.count===0),'rocks beyond 260 m are not drawn');
 // private build: pack present, nothing taken
 const O2={seasons:{addRock(x,y,z,ry,r,set){return{x,y,z,m:new THREE.Matrix4().makeScale(r,r,r)}},u:{snow:0}}};F.rocks.adopt({OORT:O2,THREE,PK:{ok:1}});const n0=F.rocks.list().length,q=O2.seasons.addRock(0,0,0,0,1,'warm');
 ok(F.rocks.list().length===n0&&q.m.elements[0]===1,'private build (PK.ok): rock is left to the pack, matrix untouched')}

// ---- (b) re-scatter ----
{const src=fs.readFileSync(path.join(__dirname,'nature.js'),'utf8');const trees=[];let s=11;const r=()=>(s=(Math.imul(s,1103515245)+12345)>>>0)/4294967296;
 for(let i=0;i<200;i++){const a=r()*6.283,d=15+r()*120;trees.push({x:Math.sin(a)*d,z:-60-Math.cos(a)*d*.8,y:0,h:6+r()*8,s:.6+r()*.4,ry:r()*6.28})}
 const cam={position:new THREE.Vector3(0,2,-80)},TR={visible:true},hAt=()=>0,hd={},OORT={on(e,n,f){hd[n]=f},seasons:{u:{month:6,snow:0}}},win={};
 const f=new Function('THREE','scene','cam','TR','trees','hAt','OORT','window',src+';return{NT,nInit,nTick}');
 const g=f(THREE,{add(){}},cam,TR,trees,hAt,OORT,win);g.nInit();const NT=g.NT,n0=NT.cand.length;
 let lotsA=[];const env={NT,trees,hAt,THREE,lots:lotsA,plots:[],KR:{hall:5},solid:null,tread:null,low:false};
 F.RESC.seen=trees.length;     // nature.js already scattered around these
 let o=F.rescatter(env);ok(o.added===0&&NT.cand.length===n0,'nothing planted since the scatter: no change ('+n0+' cover pieces)');
 const nt=trees.length;for(let i=0;i<30;i++)trees.push({x:-40+i*2.5,z:-40-(i%5)*3,y:0,h:8,s:.8,ry:i});
 o=F.rescatter(env);ok(o.added>30&&NT.cand.length>n0,`30 new trees: ${o.added} new cover pieces`);
 const fresh=NT.cand.slice(n0);ok(fresh.every(q=>trees.slice(nt).some(t=>Math.hypot(t.x-q.x,t.z-q.z)<=6.7&&Math.hypot(t.x-q.x,t.z-q.z)>=1.59)),'new cover stands 1.6 to 6.6 m from a new tree');
 // seeded: same world, same result
 const a1=JSON.stringify(fresh.map(q=>[q.x.toFixed(3),q.z.toFixed(3),q.kind]));
 const g2=f(THREE,{add(){}},cam,{visible:true},trees.slice(0,nt),hAt,OORT,{});g2.nInit();for(const t of trees.slice(nt))g2.NT.items.length;
 F.RESC.seen=nt;const env2={NT:g2.NT,trees,hAt,THREE,lots:[],plots:[],KR:{},low:false},n1=g2.NT.cand.length;F.rescatter(env2);
 ok(JSON.stringify(g2.NT.cand.slice(n1).map(q=>[q.x.toFixed(3),q.z.toFixed(3),q.kind]))===a1,'same trees, same cover (no randomness)');
 // a building goes up over cover: it is pruned
 const tgt=NT.cand[0];lotsA.push({x:tgt.x,z:tgt.z,kind:'hall',done:1});let pr=0;for(let k=0;k<40;k++)pr+=F.rescatter(env).pruned;
 ok(pr>=1&&!NT.cand.some(q=>Math.hypot(q.x-tgt.x,q.z-tgt.z)<6.4),'cover under a new building is pruned ('+pr+')');
 // cap: never above 1.3 x want
 for(let i=0;i<400;i++)trees.push({x:-100+i*.5,z:-100,y:0,h:8,s:.8,ry:i});for(let k=0;k<5;k++)F.rescatter(env);ok(NT.cand.length<=Math.floor(900*1.3),'cover capped at 1.3x the budget ('+NT.cand.length+')');
 g.nTick();ok(NT.stats.coverCount>0,'nature.js still draws the cover after the hook')}

// ---- (c) live region core ----
{const L=F.live,K=L.K;K.q.length=0;K.src={};K.recent=[];K.last=-1e9;K.lastText='';
 ok(L.clean('<b>Day 3</b>: the <i>mill</i> &amp; oven')==='Day 3 : the mill & oven','html stripped');
 ok(L.push('log','Day 1: the first brick.',0)===1&&L.push('log','Day 1: the first brick.',10)===0,'an unchanged line is not queued twice');
 ok(L.next(0)==='Day 1: the first brick.','first line announced at once');
 L.push('log','Line A',100);ok(L.next(1000)===null,'throttled: nothing inside the 2.5 s gap');ok(L.next(2600)==='Line A','announced after the gap');
 L.push('log','L1',3000);L.push('log','L2',3001);L.push('toast','Bakery. is finished',3002);const j=L.next(6000);ok(j&&j.includes('L1')&&j.includes('L2')&&j.includes('Bakery'),'a flush joins up to three short lines: '+j);
 K.q.length=0;K.last=-1e9;for(let i=0;i<12;i++)L.push('log','m'+i,10000+i);ok(K.q.length<=K.MAX_Q,'queue holds at most '+K.MAX_Q);
 K.q.length=0;K.src={};L.push('omen','Omen: Still.',0);L.next(0);L.push('omen','Omen: Steady.',30000);ok(K.q.length===0,'slow sources repeat at most once a minute');L.push('omen','Omen: Swift.',70000);ok(K.q.length===1,'and speak again after it');
 K.q.length=0;K.src={};L.push('omen','low',0);for(let i=0;i<6;i++)L.push('log','hi'+i,i+1);ok(!K.q.some(x=>x.t==='low')&&K.q.length===K.MAX_Q,'overflow drops low-priority lines first');
 K.q.length=0;K.src={};K.last=-1e9;K.lastText='';const total=[];let now=0;for(let i=0;i<200;i++){L.push('log','event '+i,now);const s=L.next(now);if(s)total.push(now);now+=500}
 ok(total.every((t,i)=>i===0||t-total[i-1]>=2500),'200 events over 100 s: announcements are always 2.5 s or more apart ('+total.length+' made)');
 // DOM side with a tiny fake document
 const mk=(id,extra)=>Object.assign({id,children:[],hidden:false,textContent:'',attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},classList:{contains:()=>false},childNodes:[],observe:null},extra||{});
 const els={log:mk('log'),omen:mk('omen'),hbw:mk('hbw'),fxt:mk('fxt',{attrs:{role:'status'}})};let created=[];const cbs=[];
 const doc={head:{appendChild(){}},body:{appendChild(e){created.push(e)}},createElement:t=>mk(t),getElementById:id=>els[id]||null};
 class MO{constructor(cb){this.cb=cb;cbs.push(cb)}observe(){}disconnect(){}}
 K.el=null;K.q.length=0;K.src={};K.recent=[];K.last=-1e9;K.lastText='';let t=0;ok(L.install({document:doc,MutationObserver:MO,now:()=>t})===1&&created[0].attrs['aria-live']==='polite'&&created[0].attrs['aria-atomic']==='true','live region created, aria-live polite');
 ok(els.fxt.attrs['aria-hidden']==='true'&&!('role' in els.fxt.attrs),'#fxt toast hidden from AT (no double announcements)');
 els.log.children=[{textContent:'Day 5: the mill turns.'}];t=5000;cbs.forEach(c=>c());K.last=-1e9;const sp=K.flush();ok(sp&&/mill/.test(sp)&&created[0].textContent===sp,'a new log line reaches the region');
 els.log.children=[{textContent:'Day 5: a second line.'},{textContent:'Day 5: the mill turns.'}];t=9000;cbs.forEach(c=>c());ok(K.flush()==='Day 5: a second line.','only the new line is announced when the HUD re-renders the old ones')}

// ---- (d) town tint ----
{const L=F.look;const lots=[{x:0,z:-20,kind:'hall',done:1},{x:12,z:-24,kind:'hall',done:1},{x:100,z:-150,kind:'hall',done:0,active:0},{x:-60,z:-60,kind:'hall',done:0,active:1}];
 const W=64,H=48,m=L.townMask(lots,{hall:5},W,H,-192,-240,6),at=(x,z)=>m[Math.floor((z+240)/6)*W+Math.floor((x+192)/6)];
 ok(at(0,-20)>230&&at(6,-22)>230,'town centre is fully tinted ('+at(0,-20)+')');ok(at(0,-60)<=1&&at(150,-200)===0,'meadow beyond is untouched');
 ok(at(100,-150)===0,'an unstarted lot adds nothing');const sp=at(-60,-60);ok(sp>120&&sp<200,'a building site counts at 0.6 ('+sp+')');
 let mono=true,prev=255;for(let x=0;x<=40;x+=3){const v=at(x,-20);if(v>prev+1)mono=false;prev=v}ok(mono,'tint fades monotonically with distance');
 ok(m.every(v=>v>=0&&v<=255)&&L.K.TOWN_K<=.2,'bytes in range, strength knob subtle ('+L.K.TOWN_K+')');
 // install against a fake terrain material
 const tt={};const mt={map:tt,onBeforeCompile:sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',' diffuseColor.rgb*=.62')}};const ter={isMesh:true,material:mt};
 ok(L.townTint.install({THREE,scene:{children:[ter]},terT:tt,lots:[],KR:{}})===1,'install chains onto the terrain material');
 const sh={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>\nvoid main(){\n#include <color_fragment>\n}'};mt.onBeforeCompile(sh);
 ok(sh.uniforms.fnMask&&sh.uniforms.fnK&&/vFnW/.test(sh.vertexShader)&&/fnMask/.test(sh.fragmentShader)&&sh.fragmentShader.indexOf('vec3(.81,.77,.68)')<sh.fragmentShader.indexOf('diffuseColor.rgb*=.62'),'shader gets the mask before the 0.62 dim, and the previous hook still ran');
 ok(L.townTint.update({lots,KR:{hall:5}})===1&&L.K.rgba[(Math.floor(-20+240)/6|0)*W*4+((0+192)/6|0)*4]>230,'mask texture refreshes from the lots')}

// ---- (d) Standard banding ----
{const src0=THREE.ShaderChunk.lights_physical_pars_fragment;ok(F.look.bandStandard(THREE)===true,'bandStandard patches the physical light chunk');
 const c=THREE.ShaderChunk.lights_physical_pars_fragment;ok(/fnBand/.test(c)&&/smoothstep\( \.43, \.55, fnH \)/.test(c)&&/vec3 irradiance = fnBand \* directLight\.color;/.test(c),'irradiance is banded (half-Lambert cuts .49 and .75, like look.js)');
 ok(F.look.bandStandard(THREE)===false,'second call does nothing (idempotent)');
 ok(c.length>src0.length&&(c.match(/void RE_Direct_Physical/g)||[]).length===1&&c.indexOf('RE_IndirectDiffuse_Physical')>0,'rest of the chunk intact');
 ok(/float dotNL = saturate\( fnRaw \)/.test(c),'dotNL still defined for the specular and clearcoat code')}

console.log(fails?`${fails} FAILED`:'all passed');process.exit(fails?1:0);
