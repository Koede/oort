const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:650}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+(process.env.SEED||20261126));await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>{const o=__oort,S=()=>document.getElementById('say').innerText.replace(/\n/g,' / ').slice(0,220),H=()=>(document.getElementById('quest')||{}).innerText,out=[],ag=n=>o.agents.find(a=>a.name===n);
 const givers=['Tilda Sawpit','Dunstan Flour','Ilvene Marrowmere','Warden Taver Coldwater','Brannoc Stonehand','Lady Nerienne Frostmere','Caldris','Hob Quarryman','Moira Candlewick','Jory Cartwheel','Odalys Spice-and-Salt','Steward Halvard Oake'];out.push('missing givers: '+givers.filter(n=>!ag(n)).join(','));
 const t=ag('Tilda Sawpit');o.talk(t);o.talk(t);out.push(S());o.dlgKey(0);out.push(S());out.push('HUD '+H());
 for(let i=0;i<3;i++){const q=o.acts.find(a=>a.q);out.push('act '+q.lab+' @'+q.x.toFixed(0)+','+q.z.toFixed(0)+' -> '+q.fn());out.push('HUD '+H())}
 const od=ag('Odalys Spice-and-Salt');o.talk(od);o.talk(od);out.push(S());o.dlgKey(0);out.push('HUD '+H());for(const a of o.agents.filter(a=>a.cls==='common').slice(0,3))o.talk(a);out.push('HUD '+H());const q=o.acts.find(a=>a.q);out.push(q.fn());o.talk(od);out.push(S());
 const c=ag('Caldris');o.talk(c);o.talk(c);o.dlgKey(0);const q2=o.acts.find(a=>a.q);out.push('caldris act '+q2.lab+' y='+q2.y);return out.join('\n')}));
await p.screenshot({path:'s_quest.png'});await b.close()})()
