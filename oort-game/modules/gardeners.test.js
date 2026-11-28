// Headless tests for modules/gardeners.js. Run: node oort-game/modules/gardeners.test.js
const fs=require('fs'),path=require('path');
const RT=require('./routines.js'),GARD=require('./gardeners.js');
let fails=0;const ok=(c,t)=>{if(!c){fails++;console.log('FAIL',t)}else console.log('ok  ',t)};
GARD.register(RT);
// 1. the gardener schedule: 4 templates, 24 hours each, 6+ hours of sleep, lunch, prayer at 18:00 (except the rest-day table)
ok(['A','B','C','D'].every(t=>RT.SCHED.gd[t]&&RT.SCHED.gd[t].length===24&&RT.SCHED.gd[t].every(r=>r&&r.act&&r.loc)),'gd has A to D, 24 hours each');
ok(['A','B','C'].every(t=>RT.SCHED.gd[t].filter(r=>r.act==='sleep').length>=6),'at least 6 hours of sleep in A, B and C');
ok(['A','B','C'].every(t=>RT.SCHED.gd[t][18].act==='pray'),'prayer at 18:00');
ok(['A','B'].every(t=>RT.SCHED.gd[t].filter(r=>r.loc==='F'&&r.act==='work').length>=7),'A and B give 7 or more hours of terrace work');
ok(RT.SCHED.gd.A.some(r=>r.loc==='K'&&r.act==='work'),'A sends the basket to the market');
ok(RT.SCHED.gd.A[12].loc==='F'&&RT.SCHED.gd.A[12].act==='meal','A eats lunch on the terrace wall');
// 2. count: one gardener per two planted terraces, 0 before any, capped at 8, never from a day number
ok(GARD.gardenerCount(0)===0&&GARD.gardenerCount(1)===1&&GARD.gardenerCount(2)===1&&GARD.gardenerCount(3)===2&&GARD.gardenerCount(40)===8,'gardenerCount 0,1,2,3,40 -> 0,1,1,2,8');
// 3. assignment: every live terrace goes to exactly one gardener, runs are contiguous
const T=[];for(let i=0;i<13;i++){const y0=20+i*.2,rows=[];for(let k=0;k<10;k++){const x=-60+i*14+k*1.2,z=-150-k*.4;rows.push({p:[x,z],f:[x,z+4],wh:1})}T.push({id:i,y0,rows,D:4,crop:i%5,fallow:i%7===3})}
const dead=new Set([4]),live=GARD.liveTerraces(T,10,dead);
ok(live.length===9&&live.every(t=>t.id<10&&t.id!==4),'liveTerraces keeps planted and drops removed ('+live.length+')');
const runs=GARD.assign(live,4);ok(runs.flat().length===live.length&&new Set(runs.flat().map(t=>t.id)).size===live.length,'assign covers each live terrace once');
ok(runs.every(r=>r.every((t,i)=>i===0||t.id>r[i-1].id)),'runs are in terrace order');
ok(GARD.assign([],3).every(r=>r.length===0),'assign with no terraces is empty');
// 4. spots lie on the slab between back and front edges; the entry is on the hillside behind it
let spotBad=0;for(const t of T)for(let k=0;k<40;k++){const u=GARD.hsh(1,t.id,k,1),v=.2+GARD.hsh(1,t.id,k,2)*.7,s=GARD.spotOn(t,u,v);
 const i=Math.min(8,Math.floor(u*9)),r=t.rows[i],r2=t.rows[i+1];const zmin=Math.min(r.p[1],r2.p[1])-1e-6,zmax=Math.max(r.f[1],r2.f[1])+1e-6;if(s.z<zmin||s.z>zmax||s.ez>=s.z||s.y!==t.y0)spotBad++}
ok(spotBad===0,'spotOn: 520 spots on the slab, entries uphill of the back edge');
const sp0=GARD.spotOn(T[0],.5,.3);ok(Math.abs(Math.cos(sp0.face))>.99,'a gardener faces the back edge (uphill) when working');
// 5. the stair pull, against the game's own search (extracted from base.html): the same path search finds a longer, flatter route once tread is lifted
const html=fs.readFileSync(path.join(__dirname,'../base.html'),'utf8');
const a0=html.indexOf('function astar('),a1=html.indexOf('function route(');
ok(a0>0&&a1>a0,'found astar in base.html');
const GW=40,GH=40,NC=GW*GH,hg=new Float32Array(NC),tread=new Float32Array(NC),solid=new Uint8Array(NC),lvA=new Uint8Array(NC),gS=new Float32Array(NC),cameF=new Int32Array(NC),stamp=new Int32Array(NC),DX=[1,-1,0,0,1,1,-1,-1],DZ=[0,0,1,-1,1,-1,1,-1];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,CI=x=>clamp((x+170)>>1,0,GW-1),CJ=z=>clamp((z+230)>>1,0,GH-2),wx=i=>-169+2*i,wz=j=>-229+2*j;
const src=html.slice(a0,a1),astar=new Function('GW','GH','hg','tread','solid','gS','cameF','stamp','DX','DZ','CI','CJ','wx','wz','let stampN=0;'+src+';return astar')(GW,GH,hg,tread,solid,gS,cameF,stamp,DX,DZ,CI,CJ,wx,wz);
// a steep ridge (1.2 m) between the start (north) and the target (south), a flat notch through it at columns 5 to 7, and a lane (the "stairs") that runs to the notch and back
for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)hg[j*GW+i]=i>=5&&i<=7?0:Math.exp(-Math.pow((j-20)/2.2,2))*1.2;
const S0=[wx(18),wz(8)],E0=[wx(18),wz(32)];
const lenOf=p=>{let L=0,x=S0[0],z=S0[1];for(const q of p){L+=Math.hypot(q[0]-x,q[1]-z);x=q[0];z=q[1]}return L};
const maxH=p=>Math.max(...p.map(q=>hg[CJ(q[1])*GW+CI(q[0])]));
const pathCells=[];for(let j=8;j<=32;j++)pathCells.push(j*GW+6);for(let i=6;i<=18;i++){pathCells.push(8*GW+i);pathCells.push(32*GW+i)}
const base=astar(S0[0],S0[1],E0[0],E0[1]);
const sv=pathCells.map(c=>tread[c]);for(const c of pathCells)tread[c]=Math.max(tread[c],GARD.cfg.pull);
const pulled=astar(S0[0],S0[1],E0[0],E0[1]);for(let k=0;k<pathCells.length;k++)tread[pathCells[k]]=sv[k];
const after=astar(S0[0],S0[1],E0[0],E0[1]);
ok(lenOf(base)<lenOf(pulled),'without the pull the short line over the ridge is chosen ('+lenOf(base).toFixed(0)+' m); with it the longer lane ('+lenOf(pulled).toFixed(0)+' m)');
ok(maxH(pulled)<maxH(base),'the pulled route crosses lower ground ('+maxH(pulled).toFixed(1)+' m) than the short line ('+maxH(base).toFixed(1)+' m)');
ok(JSON.stringify(after)===JSON.stringify(base),'restoring tread gives back exactly the old path (nothing persists)');
// 6. route cells and stair mask from hill-style paths
const paths=[{S:[{x:-20,z:-100,steep:0},{x:-19,z:-100.5,steep:1},{x:-18,z:-101,steep:1},{x:-18.2,z:-101.2,steep:1}]}];
const cells=GARD.routeCells(paths,CI,CJ,GW,NC);ok(cells.route.length>=1&&cells.stair.reduce((a,b)=>a+b,0)>=1&&cells.saved.length===cells.route.length,'routeCells: unique route cells, stair mask');
// 7. the task machine against a stub world: 6 gardeners, 3 days; the fake route teleports there in one step
const seed=20261126;let Tt=0;const near=(a,x,z,r)=>Math.hypot(a.x-x,a.z-z)<r;
const harv=[];const ctx={T:()=>Tt,seed:()=>seed,RT,route:(a,x,z)=>[[x,z]],hAt:()=>0,far:()=>false,torrent:()=>false,rain:()=>false,festival:()=>false,hungry:()=>false,
 homes:()=>[{x:5,z:-8},{x:9,z:-9}],fallbackHome:()=>[7.7,-8.5],terraces:()=>({U:6,live:GARD.liveTerraces(T,6,new Set())}),place:(L)=>({K:{x:0,z:-66},Z:{x:0,z:-40},T:{x:-15,z:-9},N:{x:0,z:-66}}[L]||null)};
GARD.install(ctx);GARD.reset();GARD.cfg.onHarvest=(a,i)=>harv.push([a.name,i.day]);
const mkA=i=>({name:'G'+i,x:73,y:0,z:-6,path:[],sp:2.2,g:{position:{y:0,set(){}}},gard:1,mode:'gardener'});
const ags=[];for(let i=0;i<3;i++){ags.push(mkA(i));GARD.stOf(ags[i])}
const hourObs={};const step=.05;      // game seconds per tick; 1 day is 480 s in the game, here T is advanced directly
for(let tt=0;tt<3*24*60;tt++){Tt=tt/60/24;for(const a of ags){GARD.tick(a,1/3);while(a.path.length){const w=a.path.shift();a.x=w[0];a.z=w[1]}}
 const h=Math.floor((Tt%1)*24),m=Math.round(((Tt%1)*24-h)*60);if(m===30||m===0){const key=Math.floor(Tt)+'-'+h+'-'+(m?'b':'a');hourObs[key]=ags.map(a=>({x:a.x,z:a.z,hid:!!a.gHid,sw:a.swing,sit:a.sit,b:!!(a.gBask&&a.gBask.visible)}))}}
const at=(d,h,k)=>hourObs[d+'-'+h+'-b'][k];
const terrOf=k=>GARD.myTerraces(ags[k]);
ok(ags.every((a,k)=>at(1,3,k).hid||RT.SCHED.gd[GARD.stOf(a).P.tpl][3].act!=='sleep'),'at 03:30 gardeners are parked indoors (asleep)');
let onTerr=0,tot=0;for(let d=1;d<=2;d++)for(let k=0;k<3;k++){const w=at(d,10,k);const ter=terrOf(k);if(!ter.length)continue;tot++;if(ter.some(t=>t.rows.some(r=>Math.hypot(w.x-r.p[0],w.z-r.p[1])<7)))onTerr++}
ok(tot>0&&onTerr/tot>=.6,'at 10:30 most gardeners stand on or beside their terraces ('+onTerr+' of '+tot+')');
let mkt=0,mt=0;for(let d=1;d<=2;d++)for(let k=0;k<3;k++){const P=GARD.stOf(ags[k]).P;if(P.tpl==='C')continue;mt++;if(near(at(d,16,k),0,-66,6))mkt++}
ok(mt>0&&mkt/mt>=.7,'at 16:30 gardeners on templates A and B have brought the basket to the market ('+mkt+' of '+mt+')');
ok(harv.length>=2&&harv.every(h=>h[1]>=1)&&new Set(harv.map(h=>h.join())).size===harv.length,'onHarvest fires once per gardener per day ('+harv.length+' deliveries)');
let hom=0,ht=0;for(let k=0;k<3;k++){ht++;const w=at(2,3,k);if(w.hid)hom++}
ok(hom===ht,'asleep indoors at 03:30 on day 2');
// 8. a torrent sends the gardeners home from the terrace
const torrent=Object.assign({},ctx,{torrent:()=>true});GARD.install(torrent);GARD.reset();RT.state.hn=-1;
const g2=mkA(9);GARD.stOf(g2);let torHome=0,seen=0;
for(let tt=0;tt<24*60;tt++){Tt=40+tt/60/24;GARD.tick(g2,1/3);while(g2.path.length){const w=g2.path.shift();g2.x=w[0];g2.z=w[1]}const h=Math.floor((Tt%1)*24);if(h===10&&tt%60===30){seen++;if(near(g2,7.7,-8.5,12)||g2.gHid||near(g2,5,-8,12)||near(g2,9,-9,12))torHome++}}
ok(seen===1&&torHome===1,'in a torrent the gardener shelters at home at 10:30');
// 9. say() returns readable lines; determinism: same ids and seed give the same day
GARD.install(ctx);GARD.reset();const g3=mkA(3),g4=mkA(3);GARD.stOf(g3);const trace=a=>{const o=[];for(let tt=0;tt<24*6;tt++){Tt=7+tt/6/24;GARD.tick(a,1/3);while(a.path.length){const w=a.path.shift();a.x=w[0];a.z=w[1]}o.push(a.x.toFixed(1)+','+a.z.toFixed(1))}return o.join(';')};
const t3=trace(g3);GARD.reset();GARD.stOf(g4);ok(trace(g4)===t3,'same seed and gardener id replay the same day');
ok(typeof GARD.say(g3)==='string'&&GARD.say(g3).length>2,'say(): "'+GARD.say(g3)+'"');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
