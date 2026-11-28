const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:650}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));p.on('console',m=>{if(/pool|conserved|rror/.test(m.text()))console.log('WARN',m.text())});
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+(process.env.SEED||20261126));await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
const day=n=>p.evaluate(n=>{for(let i=0;i<1920*n;i++)__oort.sim(.25)},n);
const st=()=>p.evaluate(()=>{const o=__oort,B=o.BZ;return 'day '+(Math.floor(o.T)+1)+' pop '+o.agents.length+' open '+B.open+' floor '+B.floor+' stalls '+B.stalls.length+' ['+B.stalls.map(s=>s.T.split(' ')[0]+':'+s.score.toFixed(0)).join(',')+'] why '+B.why})
const shot=async(n,x,z,y,yaw,pit)=>{await p.evaluate(([x,z,y,yaw,pit])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=y;o.PL.vy=0;o.setYaw(yaw,pit)},[x,z,y,yaw,pit]);await p.waitForTimeout(2500);await p.evaluate(([x,z,y])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=y;o.PL.vy=0},[x,z,y]);await p.screenshot({path:'bz_'+n+'.png'})};
await day(2);console.log(await st());await shot('green',0,-20,30,0,-.6);
await p.evaluate(()=>__oort.bzForce());for(let d=0;d<18;d++){await day(1);if(d%3==2)console.log(await st(),await p.evaluate(()=>"pave "+__oort.BZ.open+" pavers "+__oort.agents.filter(a=>a.job==="paver").length))}
await shot('ring',0,-20,30,0,-.6);await shot('close',8,-40,3,.3,-.15);
console.log(await p.evaluate(()=>{const s=__oort.BZ.stalls[0];if(!s)return'none';return s.act.lab+' -> '+String(s.act.fn()).slice(0,140)}));
await b.close()})()
