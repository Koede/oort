// top-down clip of the live sim: runs DAYS days, then films a day from the sky, agents as dots (gold = carts/mounts)
const {boot,begin}=require('../lib');const fs=require('fs');const path=require('path');
const OUT=process.env.OUT||'/home/claude/work/qa/simclip';fs.mkdirSync(OUT,{recursive:true});for(const f of fs.readdirSync(OUT))fs.unlinkSync(path.join(OUT,f));
const DAYS=+process.env.DAYS||8,FR=+process.env.FRAMES||140,STEP=+process.env.STEP||22;
(async()=>{const {b,p,errs}=await boot({viewport:{width:960,height:540}});await begin(p,800);if(process.env.LINE)await p.evaluate(()=>{window.__LINE=1});
 const info=await p.evaluate(([D])=>{const o=__oort;OORT.clock.paused=true;const n=D*480/.25;for(let k=0;k<n;k++)o.sim(.25);
  const d=OORT.clock.day;let g=0;while(g++<4e4){o.sim(.25);if(OORT.clock.dayF>.27&&OORT.clock.dayF<.3)break}
  const A=o.agents.filter(a=>a.z<-1.5&&a.y>-2);let x=0,z=0;for(const a of A){x+=a.x;z+=a.z}return{day:OORT.clock.day,people:o.agents.length,cx:x/Math.max(1,A.length),cz:z/Math.max(1,A.length)}},[DAYS]);
 if(process.env.CX){info.cx=+process.env.CX;info.cz=+process.env.CZ}console.log(JSON.stringify(info));
 for(let f=0;f<FR;f++){const d=await p.evaluate(([cx,cz,STEP,F])=>{const o=__oort,W=__wornpath;if(F===0&&window.__LINE){W.line(-20,-70,16,-62,300,0);W.line(-10,-90,6,-50,60,0);W.line(-24,-60,22,-76,300,3);W.flush()}for(let k=0;k<STEP;k++)o.sim(.25);
   const H=62,c=new THREE.PerspectiveCamera(50,960/540,.5,900);c.position.set(cx,H+o.hAt(cx,cz),cz);c.up.set(0,0,-1);c.lookAt(cx,o.hAt(cx,cz),cz);
   __R.render(W.scene(),c);const cv=document.createElement('canvas');cv.width=960;cv.height=540;const g=cv.getContext('2d');g.drawImage(__R.domElement,0,0,960,540);
   c.updateMatrixWorld();const v=new THREE.Vector3();for(const a of o.agents){if(a.y<=-2||a.z>-1.5)continue;v.set(a.x,a.y+1.2,a.z).project(c);if(v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1)continue;const sx=(v.x+1)*480,sy=(1-v.y)*270;g.fillStyle=(a.cart||a.mounted||a.mount)?'#ffd23f':'#ff3b5c';g.strokeStyle='#fff';g.lineWidth=1.2;g.beginPath();g.arc(sx,sy,3.4,0,6.3);g.fill();g.stroke()}
   g.fillStyle='rgba(0,0,0,.55)';g.fillRect(8,8,250,26);g.fillStyle='#fff';g.font='14px sans-serif';const t=OORT.clock.dayF*24;g.fillText('Day '+OORT.clock.day+'  '+String(t|0).padStart(2,'0')+':'+String(((t%1)*60)|0).padStart(2,'0')+'   people '+o.agents.length,14,26);
   return cv.toDataURL('image/jpeg',.88)},[info.cx,info.cz,STEP,f]);fs.writeFileSync(path.join(OUT,'f'+String(f).padStart(4,'0')+'.jpg'),Buffer.from(d.split(',')[1],'base64'))}
 console.log('errs',errs.length);await b.close()})();
