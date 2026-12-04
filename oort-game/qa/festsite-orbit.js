// orbit burst round a festival site: node qa/festsite-orbit.js F10 [worn]   -> qa/shots-fest/*.png
const {boot,begin}=require('./lib');const fs=require('fs');const ID=process.argv[2]||'F10',OUT=__dirname+'/shots-fest/';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const {b,p,errs}=await boot();await begin(p,1200);
 const site=await p.evaluate(([ID,w])=>{const FS=OORT.festivalApi;FS.S.pop=()=>999;FS.S.has=()=>true;for(let i=0;i<20000;i++)__oort.sim(.12);
  if(w)OORT.festsite.api.S.hist.push({fest:'F01',year:1,venue:'plaza',kind:'plaza',season:'spring'},{fest:'F03',year:1,venue:'plaza',kind:'plaza',season:'spring'});
  const yp=FS.yearPlan(1).find(e=>e.f.id===ID),d=360+yp.n-133;OORT.clock.paused=true;OORT.clock.setT(d-1+5/24);for(let i=0;i<1500&&!(OORT.festival.open&&OORT.festival.cur.id===ID);i++)__oort.sim(.25);for(let i=0;i<200;i++)__oort.sim(.25);
  return OORT.festsite.cur},[ID,!!process.argv[3]]);
 console.log(JSON.stringify(site));let k=0;
 const shot=async(r,hgt,ang,tag)=>{await p.evaluate(([s,r,hgt,ang])=>{const o=__oort,x=s.x+Math.cos(ang)*r,z=s.z+Math.sin(ang)*r;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt(x,z)+hgt;o.PL.vy=0;const dx=s.x-x,dz=s.z-z;o.setYaw(Math.atan2(-dx,-dz),-.12-hgt*.02)},[site,r,hgt,ang]);
  for(let i=0;i<8;i++)await p.evaluate(()=>__oort.sim(.25));await p.waitForTimeout(250);await p.screenshot({path:OUT+ID+'-'+(k++)+'-'+tag+'.png'})};
 const dist=[14,26,44];for(let i=0;i<9;i++)await shot(dist[i%3],i%2?6:0,i*.7,'day');
 await p.evaluate(()=>{OORT.clock.setT(Math.floor(OORT.clock.T)+19.2/24)});for(let i=0;i<3;i++)await shot(dist[i],i?3:0,i*2.1,'dusk');
 console.log('errors',errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e)).slice(0,5));await b.close()})()
