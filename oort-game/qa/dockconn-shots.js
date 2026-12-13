// Visual review for the dock connectivity fix: orbit the Quay pier root and the lift landing, day and dusk. OORT_HTML=debug build; DAYS=30 default.
process.env.THREE=process.env.THREE||require('path').resolve(__dirname,'../test/three.min.js');
const {boot,begin}=require('./lib.js');const fs=require('fs'),path=require('path');
const D=path.resolve(__dirname,'../shots/dockconn');fs.mkdirSync(D,{recursive:true});
(async()=>{const {b,p}=await boot({viewport:{width:1100,height:650}});await begin(p,1500);
 await p.evaluate(g=>{__oort.FI.setQuay(1);let t=0;while(OORT.clock.day<g&&t++<300)__FF.runDays(Math.max(0,g-OORT.clock.day),4000);OORT.clock.paused=true;const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-11)>.3&&q++<80000)o.sim(.25)},+process.env.DAYS||30);
 await p.evaluate(()=>{document.querySelectorAll('body *').forEach(e=>{if(e.tagName!=='CANVAS'&&['fixed','absolute'].includes(getComputedStyle(e).position))e.style.visibility='hidden'})});
 const look=(x,z,y,tx,tz,ty)=>p.evaluate(([x,z,y,tx,tz,ty])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=y;o.PL.vy=0;const dx=tx-x,dz=tz-z;o.setYaw(Math.atan2(-dx,-dz),Math.atan2(ty-(y+1.68),Math.hypot(dx,dz)))},[x,z,y,tx,tz,ty]);
 let n=0;const shot=async nm=>{await p.waitForTimeout(600);await p.screenshot({path:`${D}/${String(n++).padStart(2,'0')}-${nm}.png`})};
 await look(0,18,-11,0,40,-11);await shot('pad-to-pier-root');
 await look(0,27,-11,0,48,-11);await shot('pier-root-mid');
 await look(0,36,-11,0,24,-11);await shot('pier-looking-back');
 await look(14,2,-6,0,28,-11);await shot('above-from-lift');
 await look(11,10.4,-11,0,26,-11);await shot('lift-landing');
 // Watergate Walk: lane end to the Watergate jetty
 await look(62,9.8,-10.4,100,9.8,-10.4);await shot('walk-east-from-lane-end');
 await look(85,9.8,-10.4,60,9.8,-10.4);await shot('walk-west-mid');
 await look(100,9.8,-10.4,109.5,9.8,-11);await shot('walk-to-watergate-jetty');
 await look(85,22,6,85,8,-10.4);await shot('walk-from-sea-above');
 await look(70,40,-3,95,8,-9);await shot('walk-wide-from-sea');
 await p.evaluate(()=>{const o=__oort;let q=0;while(Math.abs(OORT.clock.dayF*24-19.4)>.3&&q++<80000)o.sim(.25)});
 await look(0,30,-11,0,50,-11);await shot('dusk-pier');await look(85,9.8,-10.4,60,9.8,-10.4);await shot('dusk-walk');
 await b.close()})();
