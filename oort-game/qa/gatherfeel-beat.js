// gatherfeel QA (thread "Make mining and logging rewarding"). Run from oort-game with OORT_HTML set to a fresh build.
const {boot,begin}=require('./lib');
(async()=>{const {b,p}=await boot();await begin(p,2500);
 const n=await p.evaluate(()=>{const n=__CRAFT.nodes().find(n=>n.kind==='trunk');const o=__oort;o.PL.x=n.x+1.2;o.PL.z=n.z;o.PL.y=o.hAt(o.PL.x,o.PL.z);o.PL.vy=0;return n});
 await p.waitForTimeout(1500);await p.evaluate(()=>__oort.setYaw(Math.PI/2,0));await p.waitForTimeout(400);
 const out=[];const t0=Date.now();
 for(let i=0;i<5;i++){const tgt=t0+i*1100;const w=tgt-Date.now();if(w>0)await p.waitForTimeout(w);await p.keyboard.press('KeyE');out.push(await p.evaluate(()=>({dt:__gfs.dt,clean:__gfs.cleanLast,say:document.getElementById('say').textContent,streak:__gfs.streak})))}
 console.log(JSON.stringify(out));await b.close()})();
