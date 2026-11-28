const {chromium}=require('playwright');(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1100,height:650}});
p.on('console',m=>{if(m.type()=='error'||m.type()=='warning')console.log('C',m.type(),m.text().slice(0,300))});p.on('pageerror',e=>console.log('ERR',e.message,e.stack.split('\n')[1]));
await p.route('**/three.min.js',r=>r.fulfill({path:'three.min.js',contentType:'text/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.abort());await p.goto('file://'+process.cwd()+'/kingdom-of-oort.html?seed='+(process.env.SEED||20261126));await p.waitForTimeout(4000);
await p.evaluate(()=>__oort.start());await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>{const o=__oort,say=()=>document.getElementById('say').innerText.replace(/\n/g,' / ');const out=[];
 const w=o.agents.filter(a=>a.pn&&a.own);out.push('named '+w.map(a=>a.name+':'+(a.job||a.cls)).join(', '));out.push('pool '+o.agents.filter(a=>a.pn&&!a.own).length+' none '+o.agents.filter(a=>!a.pn).length);
 const a=w[0];for(let i=0;i<7;i++){o.talk(a);out.push(i+' '+say());if(i==2){out.push('key '+o.dlgKey(1));out.push('  '+say())}}
 out.push(o.agents.filter(a=>a.own).map(a=>a.cls[0]+(a.job?a.job[0]:'')+':'+a.name).join(', '));for(const c of ['queen','seer','scholar','warden','merchant','common','ruler']){const q=o.agents.find(a=>a.cls===c&&a.pn);if(!q){out.push(c+' NONE');continue}for(let i=0;i<3;i++){o.talk(q);out.push(c+' '+say().slice(0,170))}}return out.join('\n')}));
const v=await p.evaluate(()=>{const o=__oort,a=o.agents.filter(a=>a.pn&&a.own)[1];o.PL.x=a.x+2;o.PL.z=a.z+2;o.PL.y=o.hAt(o.PL.x,o.PL.z);o.setYaw(Math.PI/4,0);o.talk(a);o.talk(a);o.talk(a)});
await p.waitForTimeout(1500);await p.screenshot({path:'s_dlg.png'});
for(let i=0;i<14;i++){await p.waitForTimeout(2000);const t=await p.evaluate(()=>{const b=document.getElementById('bark');return b&&!b.hidden?b.textContent:''});if(t){console.log('bark',t);await p.screenshot({path:'s_bark.png'});break}}
await b.close()})()
