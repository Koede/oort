// Screenshots of people carrying loads. OORT_HTML=<build with carry.py> OUT=<dir> node carry-shots.js
const {boot,begin,HTML}=require('./lib');const OUT=process.env.OUT||'.';const want=(process.env.KINDS||'brick,beam,cart:brick,cart:beam,cart:stone,sack,log,stone,ore').split(',');
(async()=>{const {b,p,errs}=await boot({viewport:{width:900,height:600}});await p.goto('file://'+HTML+'?seed='+(process.env.SEED||3));await p.waitForFunction(()=>!!window.__oort,null,{timeout:60000});await begin(p,2000);
 await p.evaluate(()=>document.querySelectorAll('#say,#hud,#log,#ql,#mini').forEach(e=>e.style.display='none'));
 const got=new Set();
 for(let tries=0;tries<60&&got.size<want.length;tries++){
  await p.evaluate(()=>{for(let i=0;i<120;i++)__oort.sim(.25)});
  const t=await p.evaluate(([want,got,process_side,DIST])=>{const o=__oort;for(const a of o.agents){if(!a.carry||!a.carry.visible||!a.ldk||a.air||a.mv<.3)continue;const k=a.ldk+(a.ldsub?':'+a.ldsub:'');if(!want.includes(k)||got.includes(k))continue;if(!/^(brick|beam|stone)$/.test(k)&&o.lots.some(l=>!l.done&&l.active&&Math.hypot(l.x-a.x,l.z-a.z)<(l.rad||6)+5))continue;
     const f=a.g.rotation.y,side=+(process_side);// stand ahead-right of them, looking back at them
     const px=a.x+Math.sin(f+side)*DIST,pz=a.z+Math.cos(f+side)*DIST;a.rt=1;o.PL.x=px;o.PL.z=pz;o.PL.y=a.y;o.PL.vy=0;const dx=a.x-px,dz=a.z-pz;o.setYaw(Math.atan2(-dx,-dz),-.12);window.__shotA=a;return k}return null},[want,[...got],+(process.env.SIDE||1.1),+(process.env.DIST||3.6)]);
  if(!t)continue;await p.waitForTimeout(1200);await p.screenshot({path:OUT+'/carry-'+t.replace(':','-')+'.png'});await p.evaluate(()=>{__shotA.rt=0});got.add(t);console.log('shot',t)}
 console.log('errors',errs.filter(e=>!/Fetch API|ERR_FAILED/.test(e)).slice(0,3));await b.close()})();
