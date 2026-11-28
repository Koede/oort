const {boot,begin}=require('./lib');
(async()=>{const {b,p}=await boot({viewport:{width:1280,height:720}});await begin(p,800);
 await p.evaluate(()=>{const F=__footsink,t=F.tread,lv=F.lvA,pv=F.paved;const J=40,I0=67;
  for(let k=0;k<5;k++)for(let q=0;q<4;q++){const c=J*170+I0+k*4+q;t[c]=0;lv[c]=0;pv[c]=0;if(k===1)t[c]=8;if(k===2)t[c]=20;if(k===3)t[c]=60;if(k===4){pv[c]=1;lv[c]=2;t[c]=50}}});
 await p.waitForTimeout(1100);await p.evaluate(()=>__footsink.tick());
 await p.evaluate(()=>{const o=__oort;const x=-6,z=-144;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt(x,z);o.PL.vy=0;const tx=1,tz=-149;o.setYaw(Math.atan2(-(tx-x),-(tz-z)),-0.45)});
 await p.waitForTimeout(900);await p.screenshot({path:'footsink-orbit/paved-close.png'});await b.close();console.log('ok')})().catch(e=>{console.error(e);process.exit(1)});
