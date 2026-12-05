// Orbit burst and checks for the tavern group (adopt/tavern.py). OORT_HTML = built game. Frames to $OUT (default ./shots-tavern).
// Run: OORT_HTML=... QA_LIB=<oort-game>/qa/lib THREE=<oort-game>/test/three.min.js node qa/tavern-orbit.js   [N=2 taverns forced open; NATURAL=1 grows the town instead]
const {boot,begin}=require(process.env.QA_LIB||'./lib');const fs=require('fs');const OUT=process.env.OUT||'shots-tavern';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,2500);
 const adv=(d,h)=>p.evaluate(([d,h])=>{const o=__oort;OORT.clock.paused=true;let n=0;while((OORT.clock.day<d||(OORT.clock.day===d&&OORT.clock.dayF<h/24))&&n<3e6){o.sim(.25);n++}return OORT.clock.day},[d,h]);
 const shot=async n=>{await p.waitForTimeout(400);await p.screenshot({path:OUT+'/'+n+'.png'})};
 const look=(o,dist,ang,hh,ty)=>p.evaluate(([o,dist,ang,hh,ty])=>{const O=__oort;const a=o.rot+ang;const x=o.x+Math.sin(a)*dist,z=o.z+Math.cos(a)*dist;O.PL.x=x;O.PL.z=z;O.PL.y=Math.max(O.hAt(x,z),o.y-1)+(hh||0);O.PL.vy=0;const ex=o.x-x,ez=o.z-z,ey=o.y+(ty||4)-(O.PL.y+1.68);O.setYaw(Math.atan2(-ex,-ez),Math.atan2(ey,Math.hypot(ex,ez)))},[o,dist,ang,hh,ty]);
 console.log('boot state',JSON.stringify(await p.evaluate(()=>({tav:!!window.__TAV,n:__TAV.M.T.length,site:__TAV.M.T[0]&&__TAV.M.T[0].site,name:__TAV.M.T[0]&&__TAV.M.T[0].name,pop:__oort.agents?__oort.agents.length:null}))));
 const N=+process.env.N||2;
 if(process.env.NATURAL){const d0=await p.evaluate(()=>OORT.clock.day);for(let d=d0+1;d<=d0+(+process.env.DAYS||40);d+=5){await adv(d,11);console.log('day',d,JSON.stringify(await p.evaluate(()=>({pop:__oort.agents.length,open:__TAV.M.T.filter(t=>t.open).map(t=>t.name),staked:__TAV.M.T.filter(t=>t.site&&!t.open).length,line:__TAV.ledger()}))))}}
 else{await p.evaluate(n=>{__TAV.qaOpen(n)},N);await adv(await p.evaluate(()=>OORT.clock.day)+1,11)}
 const info=await p.evaluate(()=>__TAV.M.T.filter(t=>t.open).map(t=>{const L=__TAV.M.lot(t.i),g=__TAV.M.group(t.i);return{i:t.i,name:t.name,keeper:t.keeper,site:t.site,hasLot:!!L,hasGroup:!!g,vis:g&&g.visible,door:L&&L.door,y:L&&L.y,rot:L&&L.rot,stock:__TAV.M.stockList(t).map(s=>s.id+':'+s.n).join(' '),tris:g?g.children.length:0,plazaDist:Math.round(Math.hypot(t.site.x-__TAV.M.ENV.center().x,t.site.z-__TAV.M.ENV.center().z))}}));
 console.log('taverns',JSON.stringify(info,null,1));
 const DIST=[16,26];
 for(const t of info){const L={x:t.site.x,z:t.site.z,y:t.y,rot:t.rot};let i=0;
  for(const [dd,a] of [[DIST[0],0],[DIST[0],1.1],[DIST[0],2.2],[DIST[0],3.3],[DIST[0],-1.1],[DIST[1],.5],[DIST[1],-2.4]]){await look(L,dd,a,dd===DIST[1]?6:0,3);await shot(`t${t.i}-${i++}-d${dd}-a${a}`)}
  await look(L,9,0,0,2.5);await shot(`t${t.i}-door`)}
 const t0=info[0];if(t0){const L={x:t0.site.x,z:t0.site.z,y:t0.y,rot:t0.rot};await adv(await p.evaluate(()=>OORT.clock.day),19.6);await look(L,15,.5,0,3);await shot('dusk-a');await look(L,22,-.9,3,3);await shot('dusk-b');
  // inside
  const ent=await p.evaluate(()=>{const E=window.__EN;return E?Object.keys(E).slice(0,20):null});console.log('EN api',JSON.stringify(ent));}
 // evening trade: step to 20:00, let people walk, then settle
 await adv(await p.evaluate(()=>OORT.clock.day),20.5);const d1=await p.evaluate(()=>OORT.clock.day);await adv(d1+1,6);
 console.log('after a night',JSON.stringify(await p.evaluate(()=>({line:__TAV.ledger(),stats:__TAV.M.T.filter(t=>t.open).map(t=>({n:t.name,s:t.stats,till:(__oort.EC.till['bttavern'+t.i]||{}).v}))}))));
 console.log('conserved',JSON.stringify(await p.evaluate(()=>({sum:__oort.ecSum()}))));
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API/.test(e)).slice(0,8)));
 await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
