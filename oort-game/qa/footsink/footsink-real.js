// Let walkers wear real paths for a few game days, then orbit the most-worn spot on the shelf. Daytime frames plus dusk.
const {boot,begin}=require('./lib');const fs=require('fs');const path=require('path');
const OUT=path.join(__dirname,'footsink-real');fs.mkdirSync(OUT,{recursive:true});
const DAYS=+process.argv[2]||5;
(async()=>{const {b,p,errs}=await boot({viewport:{width:1280,height:720}});await begin(p,800);
 const info=await p.evaluate((D)=>{const o=__oort;OORT.clock.paused=true;let n=0;
  while((OORT.clock.day<D||OORT.clock.dayF<13/24)&&n<4e6){o.sim(.25);n++}
  const F=__footsink;F.flush();let vw=0;for(const v of F.VW)vw+=v;
  // most-worn unpaved cell on the shelf, and the deepest vertex
  let best=-1,bt=0;for(let c=0;c<170*115;c++){const j=c/170|0,z=-229+2*j;if(z<-86||z>-4||F.paved[c]||F.solid[c])continue;if(F.tread[c]>bt){bt=F.tread[c];best=c}}
  let dv=0;for(const d of F.DV)if(d>dv)dv=d;
  const st=[0,0,0,0,0,0];for(const s of F.S)st[s]++;
  return{day:OORT.clock.day,steps:n,vw:+vw.toFixed(1),best,bt:+bt.toFixed(1),x:-169+2*(best%170),z:-229+2*(best/170|0),maxDip:+dv.toFixed(4),stages:st}},DAYS);
 console.log(JSON.stringify(info));
 const frames=[];
 const shoot=async(tag)=>{for(const r of[4,8,14])for(let a=0;a<6;a++){const th=a/6*Math.PI*2,x=info.x+Math.cos(th)*r,z=info.z+Math.sin(th)*r;
   await p.evaluate(([x,z,cx,cz,pt])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt(x,z);o.PL.vy=0;o.setYaw(Math.atan2(-(cx-x),-(cz-z)),pt)},[x,z,info.x,info.z,r<6?-0.55:-0.3]);
   await p.evaluate(()=>__footsink.flush());await p.waitForTimeout(700);const f=`${tag}-r${r}-${a}.png`;await p.screenshot({path:path.join(OUT,f)});frames.push(f)}};
 await shoot('day');
 await p.evaluate(()=>{const o=__oort;let n=0;while(OORT.clock.dayF<19.4/24&&n<1e6){o.sim(.25);n++}});
 for(const a of[0,3]){const th=a/6*Math.PI*2,x=info.x+Math.cos(th)*6,z=info.z+Math.sin(th)*6;
  await p.evaluate(([x,z,cx,cz])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt(x,z);o.PL.vy=0;o.setYaw(Math.atan2(-(cx-x),-(cz-z)),-0.4)},[x,z,info.x,info.z]);
  await p.evaluate(()=>__footsink.flush());await p.waitForTimeout(700);const f=`dusk-r6-${a}.png`;await p.screenshot({path:path.join(OUT,f)});frames.push(f)}
 const e=errs.filter(x=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(x));
 fs.writeFileSync(path.join(OUT,'manifest.json'),JSON.stringify({info,frames,errs:e.slice(0,5)},null,1));console.log('frames',frames.length,'errs',e.length);await b.close()})().catch(e=>{console.error(e);process.exit(1)});
