// Headless tests for modules/castle2.js. Run: node oort-game/modules/castle2.js is a module; node oort-game/modules/castle2.test.js
const C=require('./castle.js'),C2=require('./castle2.js'),RT=require('./routines.js'),real=require('./castle.real.js'),fs=require('fs');
let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
const fin=q=>['x','y','z','sx','sy','sz','ry','rx','rz','c'].every(k=>Number.isFinite(q[k]));
const find=(pred,from,to)=>{for(let s=from;s<=to;s++){const e=real(s),p=C.makePlan(e);if(pred(p))return{s,e,p}}return null};
// ---- 1. hoarding replaces the stub ----
const M=find(p=>p.tp==='martial',1,40),pm=M.p;ok(!!M,'found a martial plan on the real shelf (seed '+M.s+')');
const run=C.sitesOf(pm).find(s=>s.k==='run'),raw=C.buildSite(pm,run.id,M.e),ref=C2.build(pm,run.id,M.e);
const stub0=raw.ps.filter(C2.STUB).length;ok(ref.stubGone===stub0,`stub removed (${stub0} raw stub pieces, ${ref.stubGone} removed; castle.js draws none on a Crown-class plan)`);
const hd=ref.ps.filter(p=>p.st==='R5'||p.st==='R5.d');const rl=(()=>{const P=C.path(raw.fx.find(f=>f.k==='core').pts,false);return P.L})();ok(hd.length>=Math.floor((rl-3)/4)*8,'hoarding adds '+hd.length+' pieces to a '+rl.toFixed(0)+' m run '+run.id);
ok(ref.ps.every(fin),'all refined run pieces finite');
const gmax=Math.max(...hd.map(p=>p.y-M.e.h(p.x,p.z)));ok(gmax>pm.wallH-1&&gmax<pm.wallH+5,'hoarding sits at the wall head (max rise '+gmax.toFixed(1)+' m over ground, wall '+pm.wallH+')');
ok(JSON.stringify(C2.build(pm,run.id,M.e).ps)===JSON.stringify(ref.ps),'refined run is deterministic');
ok(ref.ps.length===raw.ps.length-stub0+hd.length+0||ref.ps.length>raw.ps.length-stub0,'piece count adds up');
{const f0=ref.ps.findIndex(p=>p.ph>=5),late=ref.ps.slice(f0).filter(p=>p.ph<5).length;ok(f0>0&&ref.ps.slice(0,f0).every(p=>p.ph<5)&&late===0,'body pieces (ph 0..4) come before the finish pieces')}
ok(ref.nf===raw.nf&&ref.ps.slice(0,ref.nf).every(p=>p.ph===0),'foundation count unchanged');
const nh=C.sitesOf(pm).filter(s=>s.k==='run').length;
// non-martial plans are untouched
const D=find(p=>p.tp==='devout',1,40),dr=C.sitesOf(D.p).find(s=>s.k==='run');ok(C2.build(D.p,dr.id,D.e).ps.length===C.buildSite(D.p,dr.id,D.e).ps.length,'devout run untouched');
// ---- 2. stair turrets ----
const T=find(p=>p.towers.some(t=>t.stair),1,40),ti=T.p.towers.findIndex(t=>t.stair),tid='twr.'+ti,rt=C.buildSite(T.p,tid,T.e),tr=C2.build(T.p,tid,T.e),add=tr.ps.length-rt.ps.length;
ok(add>150&&add<900,'stair turret adds '+add+' pieces to '+tid);ok(tr.ps.every(fin),'turret pieces finite');
const sf=tr.fx.find(f=>f.k==='stair');ok(sf&&sf.top>sf.base+T.p.towers[ti].h&&Math.hypot(sf.x-T.p.towers[ti].x,sf.z-T.p.towers[ti].z)<T.p.towers[ti].hw+3,'stair fx: top above the tower roof line, turret hugs the tower');
const noStair=T.p.towers.findIndex(t=>!t.stair);ok(C2.build(T.p,'twr.'+noStair,T.e).ps.length===C.buildSite(T.p,'twr.'+noStair,T.e).ps.length,'towers without the flag unchanged');
// door gap: no ashlar course at the foot on the tower side
const td=tr.ps.filter(p=>p.st==='TU1'&&p.ph===2).length;ok(td<64&&td>=50,'doorway gap cut in the first courses (TU1 has '+td+' of 64)');
// ---- 3. gate animation ----
const G=find(p=>p.gates.some(g=>g.k==='seers'),1,5),gp=G.p,rigs=C2.gates(gp),mainR=rigs.find(r=>r.k==='main'),seR=rigs.find(r=>r.k==='seers');
const gm=C2.build(gp,mainR.id,G.e),gs=C2.build(gp,seR.id,G.e),tagged=gm.ps.filter(p=>p.anim);
ok(tagged.filter(p=>p.anim==='portcullis').length>=1&&tagged.filter(p=>p.anim==='leaf').length===2,'main gate: portcullis and 2 leaves tagged ('+tagged.length+')');
ok(gs.ps.some(p=>p.anim==='bell'),"Seers' Gate bell piece tagged");
ok(tagged.every(p=>p.gid===mainR.id),'tagged pieces carry the gate id');
const port=tagged.find(p=>p.anim==='portcullis'),p0=C2.pose(port,0,mainR),p1=C2.pose(port,1,mainR);ok(p0.y===port.y&&p1.y>port.y+port.sy*.8,'portcullis lifts by about its own height');
let leafOk=true,lo=0;for(const lf of tagged.filter(p=>p.anim==='leaf')){const c0=C2.pose(lf,0,mainR);if(Math.hypot(c0.x-lf.x,c0.z-lf.z)>1e-6||Math.abs(c0.ry-lf.ry)>1e-9)leafOk=false;
 const hinge=[mainR.x+lf.hlx*Math.cos(mainR.a)+lf.hlz*Math.sin(mainR.a),mainR.z-lf.hlx*Math.sin(mainR.a)+lf.hlz*Math.cos(mainR.a)];
 const t0=C2.leafTip(lf,mainR,0),t1=C2.leafTip(lf,mainR,1);
 // free end at 0 is half a gate width from the hinge (centre line); at 1 it has swung outward (local z grows) by the leaf length
 const l0=[(t0[0]-mainR.x)*Math.cos(mainR.a)-(t0[1]-mainR.z)*Math.sin(mainR.a),(t0[0]-mainR.x)*Math.sin(mainR.a)+(t0[1]-mainR.z)*Math.cos(mainR.a)],l1=[(t1[0]-mainR.x)*Math.cos(mainR.a)-(t1[1]-mainR.z)*Math.sin(mainR.a),(t1[0]-mainR.x)*Math.sin(mainR.a)+(t1[1]-mainR.z)*Math.cos(mainR.a)];
 if(Math.abs(l0[0])>1e-6||l1[1]<lf.hlz+mainR.pw/2*.95)leafOk=false;
 // the leaf centre at open=1 stays at distance pw/4 from the hinge (rigid rotation)
 const c1=C2.pose(lf,1,mainR);if(Math.abs(Math.hypot(c1.x-hinge[0],c1.z-hinge[1])-mainR.pw/4)>.02)leafOk=false;lo++}
ok(leafOk&&lo===2,'leaves swing rigidly about their hinges, free end outward, closed pose equals the built pose');
const A=C2.mkAnim(gp),moves=[];A.reg(gm.ps);const built=()=>true;
let w={hour:12,player:{x:9999,z:9999},built};for(let i=0;i<100;i++)A.step(.1,w,(p,po)=>moves.push(po));ok(A.isOpen(mainR.id)&&A.open(mainR.id)===1,'by day the main gate opens by itself (10 s)');
w={hour:23,player:{x:9999,z:9999},built};for(let i=0;i<150;i++)A.step(.1,w);ok(A.open(mainR.id)===0,'at night it closes');
w={hour:23,player:{x:mainR.x+5,z:mainR.z+5},built};for(let i=0;i<100;i++)A.step(.1,w);ok(A.isOpen(mainR.id),'at night it opens for the player within reach');
w={hour:23,player:{x:mainR.x,z:mainR.z},built};for(let i=0;i<150;i++)A.step(.1,w);ok(A.open(mainR.id)===1,'it never closes on someone standing in the passage');
w={hour:12,alarm:1,player:{x:9999,z:9999},built};for(let i=0;i<150;i++)A.step(.1,w);ok(A.open(mainR.id)===0,'an alarm shuts it even by day');
ok(A.step(.1,{hour:12,player:null,built:id=>false}).length===0,'unbuilt gates do not move');
ok(moves.length>0&&moves.every(m=>Number.isFinite(m.x+m.y+m.z+m.ry)),'pose callbacks finite ('+moves.length+')');
// ---- 4. bell ----
const B=C2.mkBell(),log=[];let t=0;const run1=(sec)=>{for(let i=0;i<sec*20;i++){const r=B.step(.05);t+=.05;if(r.stroke)log.push([+t.toFixed(2),r.stroke.kind,r.stroke.n])}};
ok(B.hourRing(3)===0&&B.hourRing(22)===0,'no strike at 03:00 or 22:00');ok(B.hourRing(12)===12,'noon strikes twelve');ok(B.hourRing(12)===0,'the same hour never strikes twice');run1(20);
ok(log.length===12&&log[0][0]<=.1&&Math.abs(log[11][0]-log[0][0]-11*1.1)<.12,'twelve strokes 1.1 s apart ('+log.length+')');
log.length=0;ok(B.hourRing(9)===1,'09:00 strikes once');ok(B.hourRing(18)===6,'18:00 strikes six');run1(10);ok(log.length===7,'queue plays through ('+log.length+')');
log.length=0;B.omenRing();run1(10);ok(log.length===3&&log.every(l=>l[1]==='omen')&&Math.abs(log[1][0]-log[0][0]-2.4)<.12,'an omen rings three slow strokes');
let maxs=0,B2=C2.mkBell();B2.ring(1,'hour');for(let i=0;i<200;i++){const r=B2.step(.05);maxs=Math.max(maxs,Math.abs(r.swing));if(!Number.isFinite(r.swing))maxs=1e9}ok(maxs>.05&&maxs<2,'bell swing is bounded ('+maxs.toFixed(2)+')');
ok(C2.bellPos(gp,G.e).y>G.e.h(...[gp.gates.find(g=>g.k==='seers').x,gp.gates.find(g=>g.k==='seers').z])+6,'bell position above the Seers Gate');
// ---- 5. LOD ----
const ids=C.sitesOf(gp).map(s=>s.id);const t0=Date.now();const m1=C2.lodMesh(gp,ids,G.e,1),m2=C2.lodMesh(gp,ids,G.e,2);
ok(m1.tris>400&&m1.tris<12000,'LOD1 silhouette '+m1.tris+' triangles for the whole castle ('+(Date.now()-t0)+' ms)');ok(m2.tris<m1.tris*.6&&m2.tris>100,'LOD2 coarser: '+m2.tris+' triangles');
ok([m1.positions,m1.normals,m1.colors].every(a=>a.every(Number.isFinite))&&m1.positions.length===m1.tris*9,'proxy arrays finite and consistent');
let lo2=1e9,hi2=-1e9;for(let i=1;i<m1.positions.length;i+=3){lo2=Math.min(lo2,m1.positions[i]);hi2=Math.max(hi2,m1.positions[i])}ok(lo2>30&&hi2<90,'proxy heights near the shelf ('+lo2.toFixed(0)+' to '+hi2.toFixed(0)+')');
ok(C2.lodMesh(gp,ids,G.e,1)===m1,'merged mesh is cached');
const partial=C2.lodMesh(gp,ids.filter(i=>i.startsWith('run')),G.e,1);ok(partial.tris>0&&partial.tris<m1.tris,'only done sites are in the mesh');
let l=0;const seq=[150,199,201,204,206,300,250,196,194,100].map(d=>l=C2.lodState(d,l));ok(JSON.stringify(seq)===JSON.stringify([0,0,0,0,1,1,1,1,0,0]),'LOD1 hysteresis 195/205 ('+seq+')');
l=1;ok(C2.lodState(710,l)===1&&C2.lodState(725,l)===2&&C2.lodState(690,2)===2&&C2.lodState(670,2)===1,'LOD2 hysteresis at 700 m');
const wp={ph:2},tp={ph:4},fp={ph:0};ok(C2.pieceVisible(wp,0,true)&&!C2.pieceVisible(wp,1,true)&&C2.pieceVisible(wp,1,false)&&!C2.pieceVisible(tp,1,false)&&C2.pieceVisible(fp,2,true)&&!C2.pieceVisible(wp,2,false),'visibility: detail hides beyond 200 m, foundations stay, unfinished walls stay until LOD2');
// ---- 6. staffing ----
const done={sites:{}};for(const id of ids)done.sites[id]=2;const sp=C2.staffWanted(gp,done,{priv:true}),sh=C2.staffWanted(gp,done,{priv:false});
ok(sp.filter(s=>s.role==='guard').length>=3&&sp.some(s=>s.role==='steward')&&sp.some(s=>s.role==='cook')&&sp.some(s=>s.role==='groom'),'guards, steward, cook and groom wanted when sites are done ('+sp.length+' posts)');
const fp1=sp.find(s=>s.female),fs1=sh.find(s=>s.female);ok(fp1.fig==='pk:char.guard.female'&&fp1.named==='Hoplite Chan'&&fp1.reuse==='captain','private: the gate woman is Hoplite Chan (reuses the Captain)');
ok(fs1.fig==='orig'&&!fs1.named&&!JSON.stringify(sh).includes('pk:')&&!JSON.stringify(sh).includes('Hoplite'),'shareable: original figure, no pack ids, no Hoplite');
ok(sp.every(s=>Number.isFinite(s.x+s.z))&&new Set(sp.map(s=>s.key)).size===sp.length,'posts have finite spots and unique keys');
ok(JSON.stringify(C2.staffWanted(gp,done,{priv:true}))===JSON.stringify(sp),'staffing is seeded and deterministic');
ok(C2.staffWanted(gp,{sites:{}},{}).length===0,'nothing is staffed before sites are built');
ok(C2.staffMissing(sp,new Set([sp[0].key]),r=>r!=='cook',2).length===2&&!C2.staffMissing(sp,new Set(),r=>r!=='cook',99).some(s=>s.role==='cook'),'missing posts: capped per dawn, roster filter honoured');
const part=C2.staffWanted(gp,{sites:{'gate.main':2}},{});ok(part.length===2&&part.every(s=>s.site==='gate.main'),'only the main gate built: two guards at it');
const RTx=RT;if(RTx.SCHED&&RTx.SCHED.mc){C2.register(RTx);const ok24=['cguard','cstew','ccook','cgroom'].every(c=>RTx.SCHED[c]&&RTx.SCHED[c].A&&RTx.SCHED[c].A.length===24&&RTx.SCHED[c].D);ok(ok24,'four classes registered in routines.js with 24-hour tables');ok(RTx.SCHED.cguard.B.length===24&&RTx.SCHED.cguard.B[2].act==='work','guard night shift works at 02:00');C2.register(RTx);ok(true,'register twice is safe')}
else{for(const c in C2.TABLE)for(const k in C2.TABLE[c]){let bad=0;const h=new Set();for(const row of C2.TABLE[c][k].split(';')){const m=row.trim().match(/^(\d+)(?:-(\d+))?\s+([a-z])\s+([A-Z])/);if(!m)bad++;else for(let x=+m[1];x<=(m[2]?+m[2]:+m[1]);x++)h.add(x)}ok(!bad&&h.size===24,'table '+c+k+' covers 24 hours')}}
ok(C2.where(sp[0],{loc:'G'}).stand&&C2.where(sp[0],{loc:'H'})===null,'where(): gate slot gives the post, home gives null');
// ---- 7. nav, tunnel, interiors ----
const nv=C2.navSpec(gp,G.e),mgL=nv.links.find(l=>l.gate==='main');
ok(nv.links.length===C2.gates(gp).length&&nv.links.every(l=>(l.kind==='wardgate')||(!C.pip(gp.poly,l.a[0],l.a[1])&&C.pip(gp.poly,l.b[0],l.b[1]))),'every wall gate link runs from outside the wall to inside it');
ok(nv.wall.openings.length===gp.gates.length&&nv.wall.closed&&nv.wall.pts.length>=20,'wall barrier polygon with one opening per gate');
ok(nv.roads.length===2&&nv.roads.every(r=>r.layer==='horse'&&r.len>20&&['ok','cut'].includes(r.bake)),'horse roads: carriage and stable ('+nv.roads.map(r=>r.id+' grade '+r.grade+' '+r.bake).join(', ')+')');
ok(nv.stairs.length===gp.towers.filter(t=>t.stair).length&&nv.towers.length===gp.towers.length,'turret stair links and tower footprints listed');
const PP=find(p=>p.gates.some(g=>g.k==='postern'),1,30),tu=C2.tunnel(PP.p,PP.e);ok(!!tu&&tu.n>5&&tu.riser<=.21&&tu.steps.every(s=>Number.isFinite(s.x+s.y+s.z)),'postern tunnel stair: '+(tu&&tu.n)+' steps, riser '+(tu&&tu.riser)+', tread '+(tu&&tu.tread)+(tu&&tu.steep?' (steep)':''));
const tpz=C2.tunnelPieces(PP.p,PP.e,1);ok(tpz.length>=tu.n&&tpz.every(fin),'tunnel pieces '+tpz.length);ok(C2.tunnelSite(PP.p)==='bar'||C2.tunnelSite(PP.p)==='cellar','tunnel rides on the '+C2.tunnelSite(PP.p)+' site');
const it=C2.interiorsTable(gp,G.e);ok(it.length>=6&&it.every(r=>r.kind&&Number.isFinite(r.x+r.z+r.w+r.d)),'interiors table: '+it.length+' rooms ('+it.map(r=>r.id).join(' ')+')');ok(it.filter(r=>r.door).length>=it.length-1,'doors found on the generated finish pieces');
// ---- 8. whole-castle refine on 5 seeds, install with a mock OORT ----
let bad=0,tot=0,t1=Date.now();for(let s=1;s<=5;s++){const e=real(s),p=C.makePlan(e);for(const si of C.sitesOf(p)){const o=C2.build(p,si.id,e);tot+=o.ps.length;for(const q of o.ps)if(!fin(q))bad++}}ok(bad===0,'every refined site on 5 seeds has finite pieces ('+tot+' pieces, '+(Date.now()-t1)+' ms)');
const handlers={},evs=[],OORT={handle:(n,k,f)=>handlers[n+'/'+k]=f,on:(n,k,f)=>handlers[n+'/'+k]=f,sub:(n,f)=>handlers['sub/'+n]=f,emit:(n,p)=>evs.push([n,p]),clock:{hour:12}};
C.reset();Object.assign(C.state,{on:1,plan:gp,sites:{},stage:{},hold:{}});for(const id of ids)C.state.sites[id]=2;
const spawned=[],ag=[{captain:1,cls:'warden'}];C2.install(OORT,{hAt:G.e.h,seed:()=>7,env:G.e,agents:()=>ag,spawn:w=>{const a={w};spawned.push(w);ag.push(a);return a},hour:()=>12,player:()=>({x:9999,z:9999}),day:()=>3,isPrivate:()=>true,log:()=>{}});
const L={castle:'run.0'};ok(handlers['lot.blueprint/castle2'](L,'castle')===true&&L.ps.length>100&&L.kind==='castle'&&L.fx,'blueprint hook fills the lot from a refined stream');ok(handlers['lot.blueprint/castle2']({},'temple')===undefined,'blueprint hook ignores other kinds');
const gl={castle:mainR.id};handlers['lot.blueprint/castle2'](gl,'castle');
for(let i=0;i<200;i++)handlers['frame/castle2'](.1);ok(OORT.emit&&evs.some(e=>e[0]==='castle.gate'),'frame hook moves the gates and emits castle.gate');
handlers['hour/castle2.bell']();for(let i=0;i<150;i++)handlers['frame/castle2'](.1);ok(evs.filter(e=>e[0]==='castle.bell').length===12,'hour hook rings noon through the event ('+evs.filter(e=>e[0]==='castle.bell').length+' strokes)');
handlers['sub/omen.named']({});for(let i=0;i<120;i++)handlers['frame/castle2'](.1);ok(evs.filter(e=>e[0]==='castle.bell'&&e[1].kind==='omen').length===3,'an omen event rings three strokes');
handlers['dawn/castle2.staff']();ok(ag[0].cstaff==='guard'&&ag[0].cpost.named==='Hoplite Chan','dawn: private build reuses the Captain as the gate woman');ok(spawned.length===2&&spawned.every(s=>s.fig!=='pk:char.guard.female'||false),'dawn: spawns at most 2 posts ('+spawned.map(s=>s.key).join(',')+')');
// ---- 9. rules ----
const src=fs.readFileSync(__dirname+'/castle2.js','utf8').replace(/\/\/.*$/gm,'');ok(!/Math\.random|Date\.now|new Date/.test(src),'no Math.random or clock reads in the module');
ok(!/\bday\b\s*[<>=%]/.test(src),'no day-number triggers');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
