// Orbit burst over a footpath at five wear stages (grass, patchier grass, mostly bare, fully dirt, paved flush), daytime and dusk.
// Writes qa/footsink-orbit/<time>-r<radius>-<n>.png and a manifest.
const {boot,begin,save}=require('./lib');const fs=require('fs');const path=require('path');
const OUT=path.join(__dirname,'footsink-orbit');fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const {b,p,errs}=await boot({viewport:{width:1280,height:720}});await begin(p,800);
 const setup=await p.evaluate(()=>{
   const F=__footsink,t=F.tread,lv=F.lvA,pv=F.paved,solid=F.solid,steep=F.steep;
   // find a clean strip of 20 cells (5 blocks of 4) on the flat shelf, z between -80 and -6
   let J=-1,I0=-1;
   for(let jj=40;jj<=110&&J<0;jj++)for(let ii=5;ii<150&&J<0;ii++){let ok=true;for(let q=0;q<20&&ok;q++){const c=jj*170+ii+q;if(solid[c]||steep[c]||t[c]>0||pv[c]||lv[c])ok=false}if(ok){J=jj;I0=ii}}
   if(J<0)return{err:'no strip'};
   const stages=[0,1,2,3,4];
   for(let k=0;k<5;k++)for(let q=0;q<4;q++){const c=J*170+I0+k*4+q;t[c]=0;lv[c]=0;pv[c]=0;
     if(k===1)t[c]=8;if(k===2)t[c]=20;if(k===3)t[c]=60;if(k===4){pv[c]=1;lv[c]=2;t[c]=50}}
   return{J,I0,z:-229+2*J,x0:-169+2*I0,x1:-169+2*(I0+20)};
 });
 if(setup.err){console.log(setup.err);process.exit(1)}
 await p.waitForTimeout(1100);
 await p.evaluate(()=>__footsink.tick());
 const cx=(setup.x0+setup.x1)/2, cz=setup.z;
 const sweep=[];
 const times=[['day',13],['dusk',19.5]];
 for(const [tn,h] of times){
   await p.evaluate(([hh])=>{const o=__oort;OORT.clock.paused=true;let n=0;const d=OORT.clock.day;const f=hh/24;
     while((OORT.clock.day<d+(hh<12?1:0)||OORT.clock.dayF<f)&&n<2e6){o.sim(.25);n++;if(OORT.clock.day>d&&OORT.clock.dayF>=f)break}},[h]).catch(()=>{});
   // stand on a ring round the strip mid-point, look at the strip; three radii, six angles each
   for(const r of [3,6,11]){
     for(let a=0;a<6;a++){
       const th=a/6*Math.PI*2;const x=cx+Math.cos(th)*r,z=cz+Math.sin(th)*r;
       await p.evaluate(([x,z,cx,cz])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt(x,z);o.PL.vy=0;const dx=cx-x,dz=cz-z;o.setYaw(Math.atan2(-dx,-dz),-0.32)},[x,z,cx,cz]);
       await p.waitForTimeout(700);
       const f=`${OUT}/${tn}-r${r}-${a}.png`;await p.screenshot({path:f});
       sweep.push({tn,r,a,x:+x.toFixed(1),z:+z.toFixed(1),file:path.basename(f)});
     }
   }
 }
 fs.writeFileSync(path.join(OUT,'manifest.json'),JSON.stringify({strip:setup,frames:sweep,errs:errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e)).slice(0,5)},null,1));
 console.log('frames',sweep.length,'strip',JSON.stringify(setup));
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
