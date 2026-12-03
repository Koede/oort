// Orbit burst for the Hanging Streets batch 1 (balconies). OORT_HTML = built game. Frames to qa/shots/balc-*.png.
// 1. Advance to day 30 at noon and count balconies grown naturally (seeded, state-based). 2. Finish a few more now so the orbit has subjects.
// 3. Orbit one from the Floor (two distances, five angles) and from its deck, then a build-order sequence (corbels, deck, rail), then dusk.
// 4. Walk through the balcony door into the room (stair door), walk back up the stair onto the deck.
const {boot,begin}=require('./lib');
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,2500);
 const adv=(d,h)=>p.evaluate(([d,h])=>{const o=__oort;OORT.clock.paused=true;let n=0;while((OORT.clock.day<d||(OORT.clock.day===d&&OORT.clock.dayF<h/24))&&n<2e6){o.sim(.25);n++}return OORT.clock.day},[d,h]);
 const shot=async n=>{await p.keyboard.press('Escape');await p.evaluate(()=>{for(const id of['qp'])if(document.getElementById(id))document.getElementById(id).hidden=true});await p.waitForTimeout(700);await p.screenshot({path:`qa/shots/balc-${n}.png`})};
 console.log('day',await adv(30,12));
 const nat=await p.evaluate(()=>__BAL.list.map(r=>({h:r.house,s:r.state,why:r.why})));console.log('natural balconies',JSON.stringify(nat));
 const extra=await p.evaluate(n=>__BAL.finishNow(n).map(r=>r.house),Math.max(0,4-nat.filter(r=>r.s==='done').length));console.log('finished now',JSON.stringify(extra));
 const sit=await p.evaluate(()=>{const r=__BAL.list.filter(r=>r.state==='done');return{n:r.length,views:__BAL.views,first:r[0]}});console.log('done',sit.n,'meshes',sit.views,JSON.stringify(sit.first));
 const V=(m,i,a)=>p.evaluate(([m,i,a])=>{__BAL.view(m,i,a);return{x:+__oort.PL.x.toFixed(1),y:+__oort.PL.y.toFixed(1),z:+__oort.PL.z.toFixed(1)}},[m,i,a]);
 for(const dist of['near','far'])for(const a of[-1,-.5,0,.5,1]){await V(dist,0,a);await shot(`floor-${dist}-${a}`)}
 for(const i of[1,2])if(sit.n>i){await V('near',i,.3);await shot(`floor-other-${i}`)}
 for(const a of[0,.9,-.9,Math.PI]){const pos=await V('deck',0,a);if(a===0)await p.evaluate(()=>__oort.setYaw(__oort.cam.rotation.y,-.45));await shot(`deck-${a.toFixed(1)}`);if(a===0)console.log('deck pos',JSON.stringify(pos))}
 // standing still on the deck for a second: gravity must keep the player on it
 await V('deck',0,0);await p.waitForTimeout(1200);console.log('on deck after 1.2 s',await p.evaluate(()=>({y:+__oort.PL.y.toFixed(2),deck:__BAL.list.find(r=>r.state==='done').y})));
 // build order: a fresh site, shown at three moments
 const site=await p.evaluate(()=>{const d=__BAL.list.filter(r=>r.state==='done');return d[d.length>1?1:0].id});
 if(site){for(const [st,pr,nm] of [['corbels',.7,'build-1-corbels'],['deck',.6,'build-2-deck'],['rail',.5,'build-3-rail']]){
   await p.evaluate(([id,st,pr])=>{const r=__BAL.list.find(r=>r.id===id);r.state=st;r.prog=pr;__BAL.draw(r,1);const i=__BAL.list.filter(q=>q.state==='done').length;__BAL.list.splice(__BAL.list.indexOf(r),1);__BAL.list.unshift(r)},[site,st,pr]);
   await p.evaluate(()=>{const r=__BAL.list[0],o=__oort;o.PL.x=r.x+r.nx*7-r.tx*2;o.PL.z=r.z+r.nz*7-r.tz*2;o.PL.y=o.hAt(o.PL.x,o.PL.z);const ex=r.x-o.PL.x,ez=r.z-o.PL.z;o.setYaw(Math.atan2(-ex,-ez),Math.atan2(r.y-(o.PL.y+1.68),Math.hypot(ex,ez)))});await shot(nm)}
  await p.evaluate(id=>{const r=__BAL.list.find(r=>r.id===id);r.state='done';r.prog=1;__BAL.draw(r,1)},site)}
 // walk-through: deck -> room by the balcony door, then the stair door back to the deck
 const done0=await p.evaluate(()=>{const L=__BAL.list.filter(r=>r.state==='done');return L[L.length-1].id});
 await p.evaluate(id=>{const k=__BAL.list.findIndex(r=>r.id===id);const r=__BAL.list[k];const o=__oort,D=__BAL.BALC.door(r);o.PL.x=D.x+D.nx*1.1;o.PL.z=D.z+D.nz*1.1;o.PL.y=r.y;o.PL.vy=0;o.setYaw(Math.atan2(r.nx,r.nz),0)},done0);
 OORT_resume:{await p.evaluate(()=>{OORT.clock.paused=false})}
 await p.keyboard.down('KeyW');await p.waitForTimeout(900);await p.keyboard.up('KeyW');await p.waitForTimeout(1200);
 const inRoom=await p.evaluate(()=>({st:__EN.state,inside:__EN.inside(),y:+__oort.PL.y.toFixed(1),up:!!(__EN.sh&&__EN.sh.up)}));console.log('after walking into the balcony door',JSON.stringify(inRoom));
 await p.evaluate(()=>{const o=__oort;o.setYaw(-Math.PI/2+Math.PI,-.1)});await shot('room-stair');
 // spawn faces +x (into the room); turn to face the stair (west, -x) and walk
 await p.evaluate(()=>{const o=__oort;o.setYaw(Math.PI/2,0)});await p.keyboard.down('KeyW');await p.waitForTimeout(900);await p.keyboard.up('KeyW');await p.waitForTimeout(1300);
 const back=await p.evaluate(id=>{const r=__BAL.list.find(r=>r.id===id);return{st:__EN.state,inside:__EN.inside(),y:+__oort.PL.y.toFixed(2),deckY:r.y,onDeck:__BAL.BALC.onDeck(r,__oort.PL.x,__oort.PL.z,0)}},done0);console.log('after the stair door',JSON.stringify(back));
 await shot('back-on-deck');
 await p.evaluate(()=>{OORT.clock.paused=true});
 console.log('day',await adv(30,19.3));for(const a of[-.5,.4]){await V('near',0,a);await shot(`dusk-floor-${a}`)}await V('deck',0,0);await shot('dusk-deck');
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::/.test(e)).slice(0,5)));
 await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
