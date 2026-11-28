// Walk test for covestair2: real W key, steering by yaw. Cove Stair promenade->dock and back, Watergate Stair gate->jetty and back.
// Run: OORT_HTML=/path/to/built.html THREE=/path/three.min.js node covestair2-walk.js
const {boot,begin}=require('./lib.js');
(async()=>{const {b,p,errs}=await boot();await begin(p,2000);let fail=0;
 const run=async(name,start,way)=>{await p.evaluate(([x,z])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=0;o.PL.vy=0},start);const log=[];
  for(const [tx,tz] of way){let n=0,ok=false;for(;n<600;n++){const r=await p.evaluate(([tx,tz])=>{const o=__oort,P=o.PL;const dx=tx-P.x,dz=tz-P.z;o.setYaw(Math.atan2(-dx,-dz),0);return [P.x,P.y,P.z,Math.hypot(dx,dz)]},[tx,tz]);
    if(r[3]<.5){log.push(tx+','+tz+' y='+r[1].toFixed(1));ok=true;break}await p.keyboard.down('KeyW');await p.waitForTimeout(60)}
   await p.keyboard.up('KeyW');if(!ok){log.push(tx+','+tz+' STUCK');fail++;break}}
  console.log((log.some(l=>/STUCK/.test(l))?'FAIL ':'PASS ')+name+' :: '+log.join(' | '))};
 await run('cove stair down and up',[0,-6],[[0,.5],[-1.8,2.4],[-11.6,2.4],[-12.6,6.1],[-2.6,6.1],[-0.9,8.6],[-0.9,17.6],[0,19.5],[-0.9,17],[-0.9,8.6],[-2.6,6.1],[-12.6,6.1],[-12.6,2.4],[-2,2.4],[0,0.5],[0,-6]]);
 await run('watergate stair down and up',[74,-6],[[74,1],[80.5,3.2],[100,3.2],[109,3.5],[109.5,11],[109,3.5],[100,3.2],[80.5,3.2],[74,1],[74,-6]]);
 const bad=errs.filter(e=>!/pack|Failed to load|Fetch API cannot load/.test(e));console.log('page errors:',bad.slice(0,5));
 const pool=await p.evaluate(()=>{try{return 'ok'}catch(e){return 'n/a'}});
 await b.close();process.exit(fail||bad.length?1:0)})();
