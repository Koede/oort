const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1000,height:620}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));p.on('console',m=>{if(/conserved|pool/.test(m.text()))console.log('WARN',m.text())});
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+(process.env.SEED||20261126));await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
await p.evaluate(()=>{for(let i=0;i<1100;i++)__oort.sim(.25)});
console.log(await p.evaluate(()=>{const o=__oort,S=o.SM;return 'arrived '+S.arrived+' day '+(Math.floor(o.T)+1)+' smith '+(S.a&&[S.a.x|0,S.a.z|0,S.a.st])}));
console.log(await p.evaluate(()=>{const o=__oort,a=o.SM.a,S=()=>document.getElementById('say').innerText.replace(/\n/g,' / ').slice(0,300),out=[];o.EC.player.v=2000;o.talk(a);out.push(S());o.dlgKey(0);out.push(S());o.dlgKey(0);o.dlgKey(2);out.push(S());return out.join('\n')}));
for(let k=0;k<3;k++){await p.evaluate(()=>{for(let i=0;i<1200;i++)__oort.sim(.25)});console.log(await p.evaluate(()=>{const o=__oort;return 'day '+(Math.floor(o.T)+1)+' pats '+Object.keys(o.SM.pat)+' made '+o.SM.made+' tiers '+o.agents.filter(a=>a.tier).map(a=>a.job).join(',')+' smith '+o.SM.a.st+' coin '+(o.SM.a.coin/10|0)}))}
await p.evaluate(()=>{const o=__oort,S=o.SM;o.PL.x=S.x+2;o.PL.z=S.z+7;o.PL.y=o.hAt(o.PL.x,o.PL.z);o.setYaw(.25,-.1);const T=o.T%1;o.sim((1.45-T)*480)});await p.waitForTimeout(7000);await p.screenshot({path:'w_forge.png'});
console.log(await p.evaluate(()=>{const o=__oort;return (o.T%1).toFixed(2)+' '+o.SM.a.st+' '+(o.SM.a.x|0)+','+(o.SM.a.z|0)}));
await b.close()})()
