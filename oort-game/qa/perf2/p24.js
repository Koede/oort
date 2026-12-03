const {boot}=require('./hk');
(async()=>{const {b,p}=await boot({width:480,height:300},'/tmp/new2-build.html');
await p.waitForTimeout(70000);
const r=await p.evaluate(async()=>{const q=__pf3;const m=[...q.g.entries()].find(([G,r])=>r.state==='merged');if(!m)return 'none merged';const [G,r]=m;const before={merged:q.merged,unm:q.unm,hidAll:r.hid.every(o=>o.visible===false)};r.hid[0].position.x+=0.5;await new Promise(s=>setTimeout(s,6000));return {before,after:{merged:q.merged,unm:q.unm,restored:r.hid?false:true,state:r.state,origVisible:G.children.some(c=>c.visible)}}});
console.log(JSON.stringify(r));await b.close()})()
