// node qa/festsite-day.js [festId] : run one whole festival day, report where the crowd stood and how much ground wore
const {boot,begin}=require('./lib');const ID=process.argv[2]||'F10';
(async()=>{const {b,p,errs}=await boot();await begin(p,1200);
 const r=await p.evaluate(async([ID,process_wear])=>{const FS=OORT.festivalApi,FSI=OORT.festsite;FS.S.pop=()=>999;FS.S.has=()=>true;
  for(let i=0;i<20000;i++)__oort.sim(.12);
  const yp=FS.yearPlan(1).find(e=>e.f.id===ID),n=360+yp.n,d=n-133;if(process_wear)FSI.api.S.hist.push({fest:'F01',year:1,venue:'plaza',kind:'plaza',season:'spring'},{fest:'F03',year:1,venue:'plaza',kind:'plaza',season:'spring'});OORT.clock.paused=true;OORT.clock.setT(d-1+5/24);
  const out={id:ID,day:d,rows:[]},A=__oort.agents;let site=null;
  const cnt=(x,z,R)=>A.filter(a=>Math.hypot(a.x-x,a.z-z)<R).length;
  for(let step=0;step<40000;step++){__oort.sim(.25);const c=OORT.clock;if(c.day>d)break;const h=c.dayF*24;
   if(OORT.festival.open&&!site)site=OORT.festsite.cur;
   if(site&&step%400===0)out.rows.push({h:+h.toFixed(1),atSite:cnt(site.x,site.z,24),atPlaza:cnt(0,-40,24),open:OORT.festival.open})}
  out.site=site;out.wear=FSI.wear;out.hist=FSI.history;out.pop=A.length;return out},[ID,!!process.argv[3]]);
 console.log(JSON.stringify(r));console.log('errors',errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e)).slice(0,5));await b.close()})()
