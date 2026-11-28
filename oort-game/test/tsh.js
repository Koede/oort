const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:650}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+(process.env.SEED||20261126));await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>[__oort.agents.filter(a=>a.cls==='merchant'||a.cls==='artisan').map(a=>a.name+(a.own?'*':'')).join(',')].join(' | ')));console.log(await p.evaluate(()=>{const o=__oort,S=()=>document.getElementById('say').innerText.replace(/\n/g,' / ').slice(0,300),out=[];
 out.push(o.agents.filter(a=>a.shop).map(a=>a.name+' ['+a.title+']').join('; '));
 const a=o.agents.find(a=>a.shop&&a.shop.id==='SHP-02');o.talk(a);o.talk(a);out.push(S());for(const k of [0,2,8,1,0,2,3]){o.dlgKey(k);out.push(' k'+k+' '+S())}
 const d=o.agents.find(a=>a.shop&&a.shop.id==='SHP-01');o.talk(d);o.talk(d);out.push(S());return out.join('\n')}));
await p.evaluate(()=>{const o=__oort,a=o.agents.find(a=>a.shop&&a.shop.id==='SHP-02');o.PL.x=a.x+1.6;o.PL.z=a.z+1.6;o.PL.y=a.y;o.setYaw(Math.atan2(1.6,1.6),0);a.tk=1;o.talk(a);o.dlgKey(0)});await p.waitForTimeout(1500);await p.screenshot({path:'s_shop.png'});
await b.close()})()
