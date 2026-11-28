// node qa/dockhoist-ride.js : real browser. Build first (OORT_HTML=built game, default ../kingdom-of-oort.html). Walks the real keys: jetty, E to board, ride down, try to step off a moving car, walk off at the bottom, call from the landing, ride up.
process.env.THREE=process.env.THREE||require('path').resolve(__dirname,'../test/three.min.js');
const {boot,begin,Rec}=require('./lib.js');const fs=require('fs'),path=require('path');
const D=path.resolve(__dirname,'../shots/dockhoist/');fs.mkdirSync(D,{recursive:true});
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:700}});await begin(p,2500);const R=new Rec();
 await p.evaluate(()=>{document.querySelectorAll('#say,#hud,#log,#stat,#purse').forEach(e=>e.style.display='none');__oort.FI.setQuay(1)});
 const st=()=>p.evaluate(()=>({x:__oort.PL.x,y:__oort.PL.y,z:__oort.PL.z,st:__DH.st,dy:__DH.y,fl:__DH.floor,gp:__DH.gp.slice()}));
 const until=async(f,max=300000)=>{const t0=Date.now();while(Date.now()-t0<max){await p.waitForTimeout(400);const s=await st();if(f(s))return s}return null};
 R.check('DH1','P1','lift module is alive in the built game',await p.evaluate(()=>!!window.__DH&&!!__DH.root&&__DH.acts.length===4));
 R.check('DH2','P2','lift mesh count is small (perf)',await p.evaluate(()=>{let n=0;__DH.root.traverse(o=>{if(o.isMesh)n++});window.__n=n;return n<420}),'meshes '+await p.evaluate(()=>window.__n));
 await p.evaluate(()=>{__oort.PL.x=11;__oort.PL.z=2.6;__oort.PL.y=0;__oort.setYaw(Math.PI,-.1)});await p.waitForTimeout(700);
 await p.screenshot({path:D+'/qa_1_jetty.png'});
 const lab=await p.evaluate(()=>document.body.innerText.match(/E . (Ride|Call)[^\n]*/)?.[0]||'');R.check('DH3','P2','prompt on the jetty offers the ride',/Ride the lift down/.test(lab),lab);
 await p.keyboard.press('KeyE');
 const s1=await until(s=>s.st==='moving');R.check('DH4','P1','E on the jetty walks in and the car starts',!!s1&&s1.z>5&&s1.z<7.4,JSON.stringify(s1));
 // try to run off the moving car both ways: must stay inside z 5..7.4 and follow the floor
 let esc=false,lag=0;await p.keyboard.down('KeyW');
 for(let i=0;i<10;i++){await p.waitForTimeout(300);const s=await st();if(s.st==='moving'){if(s.z<4.95||s.z>7.45)esc=true;lag=Math.max(lag,Math.abs(s.y-s.dy))}}
 await p.keyboard.up('KeyW');await p.evaluate(()=>__oort.setYaw(0,-.1));await p.keyboard.down('KeyW');
 for(let i=0;i<10;i++){await p.waitForTimeout(300);const s=await st();if(s.st==='moving'){if(s.z<4.95||s.z>7.45)esc=true;lag=Math.max(lag,Math.abs(s.y-s.dy))}}
 await p.keyboard.up('KeyW');
 R.check('DH5','P1','a rider cannot walk off a moving car',!esc);R.check('DH6','P2','the rider rides with the floor (max lag m)',lag<.35,lag.toFixed(2));
 await p.screenshot({path:D+'/qa_2_mid.png'});
 const s2=await until(s=>s.st==='idle'&&s.fl===1);R.check('DH7','P1','arrives at the foot landing, y -11, south gate open',!!s2&&Math.abs(s2.y+11)<.1&&s2.gp[1]===1,JSON.stringify(s2));
 await p.evaluate(()=>__oort.setYaw(Math.PI,-.1));await p.keyboard.down('KeyW');await p.waitForTimeout(3500);await p.keyboard.up('KeyW');const s3=await st();
 R.check('DH8','P1','walks off the lift onto the landing',s3.z>8,JSON.stringify(s3));await p.screenshot({path:D+'/qa_3_landing.png'});
 await p.evaluate(()=>{__oort.PL.x=11;__oort.PL.z=10.5;__oort.PL.y=-11;__oort.setYaw(0,-.1)});await p.waitForTimeout(500);
 await p.keyboard.press('KeyE');const s4=await until(s=>s.st==='moving');R.check('DH9','P1','E at the landing walks in and sends it up',!!s4);
 const s5=await until(s=>s.st==='idle'&&s.fl===0);R.check('DH10','P1','arrives at the jetty, y 0, north gate open',!!s5&&Math.abs(s5.y)<.1&&s5.gp[0]===1,JSON.stringify(s5));
 await p.screenshot({path:D+'/qa_4_top.png'});
 const bad=errs.filter(e=>!/pack|Failed|cc0/.test(e));R.check('DH11','P1','no page errors',bad.length===0,bad.join(' | '));
 await b.close();const sm=R.summary();console.log(JSON.stringify(sm));process.exit(sm.fail?1:0)})();
