// Hanging Streets Batch 6 visual review: orbit burst round finished balconies by day, noon, evening and dusk, close views from the deck, then a showcase
// (every prop chance 1 on one balcony). OORT_HTML = built game, TAG=name -> qa/shots/uwlife-<TAG>/NN-name.png
const {boot,begin}=require('./lib');const fs=require('fs');const TAG=process.env.TAG||'v1';const dir=__dirname+'/shots/uwlife-'+TAG;fs.mkdirSync(dir,{recursive:true});
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:650}});await begin(p,2000);
 const adv=(h,d)=>p.evaluate(([h,d])=>{const o=__oort;OORT.clock.paused=true;let n=0;while((OORT.clock.day<(d||0)||(OORT.clock.dayF*24)%24<h-.05||(OORT.clock.dayF*24)%24>h+.3)&&n<3e6){o.sim(.25);n++}return[OORT.clock.day,+(OORT.clock.dayF*24).toFixed(2)]},[h,d]);
 let n=0;const shot=async t=>{await p.waitForTimeout(500);await p.screenshot({path:`${dir}/${String(n++).padStart(2,'0')}-${t}.png`})};
 console.log('start',await adv(9.0,30));
 const info=await p.evaluate(()=>{const Bm=__BAL.BALC,B=__BAL.B,out=[];for(const L of __oort.lots){if(!L.done||!Bm.eligible(L)||B.byHouse(Bm.lotKey(L)))continue;
  const d=Bm.desire(L,{tread:()=>0,lots:__oort.lots,tier:()=>1,clear:()=>true,seed:B.seed});if(!d)continue;const r=Bm.record(L,d.fit);r.state='done';r.prog=1;r.bornT=OORT.clock.t||0;B.list.push(r);__BAL.draw(r,1);out.push(r)}
  out.forEach((r,i)=>__UWLIFE.INFO.set(r.id,{tier:[2,1,0][i%3],kind:i===1?'bakery':'house',dist:'stone'}));__UWLIFE.LF.S.cache.clear();__UWLIFE.LF.dirty();return out.map(r=>({id:r.id,x:+r.x.toFixed(1),z:+r.z.toFixed(1),y:+r.y.toFixed(1),w:r.w}))});
 console.log(JSON.stringify(info));
 const V=(m,i,a)=>p.evaluate(([m,i,a])=>{if(typeof m==='number'){const r=__BAL.list.filter(r=>r.state==='done')[i],o=__oort,cx=r.x+r.nx*r.d/2,cz=r.z+r.nz*r.d/2,dx=r.nx*Math.cos(a)-r.tx*Math.sin(a),dz=r.nz*Math.cos(a)-r.tz*Math.sin(a);
   o.PL.x=cx+dx*m;o.PL.z=cz+dz*m;o.PL.y=o.hAt(o.PL.x,o.PL.z);o.PL.vy=0;const ex=cx-o.PL.x,ez=cz-o.PL.z;o.setYaw(Math.atan2(-ex,-ez),Math.atan2(r.y+.3-(o.PL.y+1.68),Math.hypot(ex,ez)));return{x:o.PL.x,z:o.PL.z}}__BAL.view(m,i,a);const o=__oort;return{x:+o.PL.x.toFixed(1),z:+o.PL.z.toFixed(1)}},[m,i,a]);
 const stat=()=>p.evaluate(()=>({st:__UWLIFE.LF.S.stats,hour:+(OORT.clock.dayF*24).toFixed(1)}));
 const orbit=async(label,idxs,angs,modes)=>{for(const i of idxs)for(const m of modes)for(const a of angs){await V(m,i,a);await p.waitForTimeout(250);await shot(`${label}-b${i}-${m}-${a}`)}console.log(label,JSON.stringify(await stat()))};
 await orbit('9h',[0],[-.9,0,.9],[8,12,17]);
 // close views from the deck itself
 for(const i of[0]){await V('deck',i,0);await p.evaluate(()=>__oort.setYaw(__oort.cam.rotation.y,-.3));await shot(`9h-deck-b${i}`)}
 console.log('noon',await adv(13.0));await orbit('13h',[0],[-.5,.5],[9,13]);
 console.log('evening',await adv(18.0));await orbit('18h',[0],[-.5,.5],[9,13]);
 console.log('dusk',await adv(19.6));await orbit('19h',[0],[-.5,.5],[9,13]);for(const i of[0]){await V(13,i,.2);await shot(`19h-far-b${i}`)}
 console.log('dawn vendors',await adv(6.5));await orbit('6h',[0],[-.4,.4],[9,13]);
 // showcase: every prop on one balcony
 console.log('showcase',await adv(9.0));
 await p.evaluate(()=>{const C=__UWLIFE.LF.C;for(const k in C.P)C.P[k]=[1,1,1];__UWLIFE.INFO.set(__BAL.list[0].id,{tier:2,kind:'bakery',dist:'stone'});__UWLIFE.LF.S.cache.clear();__UWLIFE.LF.dirty()});
 for(const a of[-.8,0,.8]){await V(8,0,a);await shot('show-near-'+a)}await V('deck',0,0);await p.evaluate(()=>__oort.setYaw(__oort.cam.rotation.y,-.2));await shot('show-deck');
 console.log('perf',JSON.stringify(await p.evaluate(()=>{const R=window.__R;return{calls:R.info.render.calls,tris:R.info.render.triangles,stats:__UWLIFE.LF.S.stats}})));
 console.log('page errors',JSON.stringify(errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json|net::|Fetch API/.test(e)).slice(0,5)));
 await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
