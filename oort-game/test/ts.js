const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1100,height:650}});
let ne=0;p.on('pageerror',e=>{if(ne++<2)console.log('ERR',e.message,(e.stack||'').split('\n').slice(1,4).join(' <- '))});
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+(process.env.SEED||20261126));await p.waitForTimeout(4000);await p.evaluate(()=>__oort.start());await p.waitForTimeout(1000);
const S=()=>p.evaluate(()=>document.getElementById('say').innerText.replace(/\n/g,' / ').slice(0,160));
await p.evaluate(()=>{const o=__oort;o.PL.x=o.el.x+1.5;o.PL.z=o.el.z+1.5;o.talk(o.el)});console.log('open',await S());
for(const k of [0,0,0,0,1,0]){await p.evaluate(k=>__oort.dlgKey(k),k);console.log(' k',k,await S())}
await p.waitForTimeout(9000);
console.log(await p.evaluate(()=>JSON.stringify(__oort.agents.filter(a=>!a.g).map(a=>[a.name,a.cls]))));for(let i=0;i<2;i++){const r=await p.evaluate(()=>{const o=__oort,e=o.el;e.path=[];o.PL.x=e.x+1.5;o.PL.z=e.z+1.5;o.PL.y=e.y;return e.mode+' '+e.i});await p.waitForTimeout(1500);console.log('stop',r,await S());if(i%2==0){await p.evaluate(()=>__oort.dlgKey(0));await p.waitForTimeout(300);console.log('   reply',await S())}await p.evaluate(()=>{const o=__oort;o.el.said=1;o.el.t=0.01});await p.waitForTimeout(400);await p.evaluate(()=>{const o=__oort;o.el.t=0.01});await p.waitForTimeout(300)}
await b.close()})()
