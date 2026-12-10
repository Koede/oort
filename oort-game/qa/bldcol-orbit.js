// Orbit burst for building collisions (src/adopt/zbldcol.py): circles the Millstead mill, the Bakery oven, halls, a market stall, a crafting station, a shop and an ore vein at three distances, then tries to WALK the player into
// each (holds W towards the building for 2 s and logs how close the player got), plus a walker sent through a worn lane. Frames to ./shots-bldcol/*.png
// Run from oort-game/qa: OORT_HTML=built.html THREE=../test/three.min.js node bldcol-orbit.js   (env DAYS=14)
const {boot,begin}=require('./lib');const fs=require('fs');fs.mkdirSync('shots-bldcol',{recursive:true});const DAYS=+process.env.DAYS||14;
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,2000);
 const adv=(d,h)=>p.evaluate(([d,h])=>{const o=__oort;OORT.clock.paused=true;let n=0;while((OORT.clock.day<d||(OORT.clock.day===d&&OORT.clock.dayF<h/24))&&n<3e6){o.sim(.25);n++}OORT.clock.paused=false;return OORT.clock.day},[d,h]);
 const shot=async n=>{await p.waitForTimeout(500);await p.screenshot({path:'shots-bldcol/'+n+'.png'})};
 const look=(o,dist,ang,hh)=>p.evaluate(([o,dist,ang,hh])=>{const O=__oort;const x=o.x+Math.sin(ang)*dist,z=o.z+Math.cos(ang)*dist;O.PL.x=x;O.PL.z=z;O.PL.y=O.hAt(x,z)+(hh||0);O.PL.vy=0;const ex=o.x-x,ez=o.z-z,ey=(o.h||3)-1.68;O.setYaw(Math.atan2(-ex,-ez),Math.atan2(ey,Math.hypot(ex,ez)));},[o,dist,ang,hh]);
 console.log('day',await adv(DAYS,12));
 await p.evaluate(()=>{const O=__oort;if(!O.BZ.stalls.length)for(const [x,z,ry] of [[-30,-66,.5],[28,-62,2.1]])O.BZ.stalls.push({x,z,ry,T:'QA'});for(const id of['ST-01','SH-02'])__SHOPS.S.shops[id]={site:id,name:'QA '+id,mk:1,price:{},till:{v:0},owed:0,stats:{}};__SHOPS.refreshProps();for(let i=0;i<80;i++)O.sim(.25)});await p.waitForTimeout(1500);
 const T=await p.evaluate(()=>{const o=__oort,B=__bldcol,f=B.foot();const hall=o.lots.find(l=>l.done&&l.kind==='hall');return f.map(q=>({id:q.id,x:q.x,z:q.z,h:q.id==='mill'?9:q.id==='bakery-oven'?1.8:/prop/.test(q.id)?1.2:4}))});
 console.log(JSON.stringify(T));
 for(const o of T.filter(t=>/mill|bakery|hall|prop:or|prop:bz0|prop:stST|prop:stSH/.test(t.id)).slice(0,9)){
  const tag=o.id.replace(/[^a-zA-Z0-9]/g,'').slice(0,12)+Math.round(o.x);
  for(const [d,a] of [[16,0],[16,1.6],[16,3.14],[16,-1.6],[9,.8],[9,-.8],[26,2.4]]){await look(o,d,a,0);await shot(`${tag}-d${d}-a${a}`)}
  // walk into it: face the centre from 8 m and hold W for 2.5 s
  await look(o,8,.4,0);const d0=await p.evaluate(([x,z])=>Math.hypot(__oort.PL.x-x,__oort.PL.z-z),[o.x,o.z]);
  await p.keyboard.down('KeyW');await p.waitForTimeout(2500);await shot(`${tag}-walkin`);await p.keyboard.up('KeyW');
  const d1=await p.evaluate(([x,z])=>({d:Math.hypot(__oort.PL.x-x,__oort.PL.z-z),b:__bldcol.blocked(__oort.PL.x,__oort.PL.z)}),[o.x,o.z]);
  console.log(o.id,'start',d0.toFixed(1),'closest after walking in',d1.d.toFixed(1),'player inside a box:',d1.b)}
 console.log('day',await adv(DAYS,19.3));await p.waitForTimeout(1200);
 for(const o of T.filter(t=>/mill|bakery/.test(t.id)).slice(0,3)){await look(o,14,.8,0);await shot('dusk-'+o.id.replace(/[^a-z]/g,'').slice(0,8))}
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|URL scheme/.test(e)).slice(0,5)));await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
