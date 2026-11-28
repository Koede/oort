const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:650}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+(process.env.SEED||20261126));await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>{const o=__oort,S=()=>document.getElementById('say').innerText.replace(/\n/g,' / ').slice(0,230),out=[];
 const run=(f,n,keys)=>{const a=o.agents.find(f);if(!a){out.push('none');return}for(let i=0;i<n;i++){o.talk(a);out.push(a.name+': '+S())}for(const k of keys){o.dlgKey(k);out.push('  k'+k+': '+S())}};
 run(a=>a.cls==='queen',1,[0,0,0,0,1,0,0]);run(a=>a.name.startsWith('Steward'),3,[1]);run(a=>a.pn&&a.pn.id==='FARM_JORY',3,[1]);run(a=>a.pn&&/Odalys/.test(a.name),3,[0,1,0]);run(a=>a.pn&&a.pn.id==='caldris',3,[2]);return out.join('\n')}));
await b.close()})()
