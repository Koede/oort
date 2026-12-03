const {boot,med}=require('./hk');
(async()=>{for(const f of ['/tmp/base-build.html','/tmp/new-build.html']){const {b,p}=await boot({width:800,height:500},f);
for(const [k,v] of Object.entries({plaza:[4,0,-44,0,0],home:[5.5,0,-12.5,-.8,-.12],crown:[6,null,-176,3.14,-.22]})){await p.evaluate(v=>{const o=__oort;o.PL.x=v[0];o.PL.y=v[1]===null?o.hAt(v[0],v[2]):v[1];o.PL.z=v[2];o.PL.vy=0;o.setYaw(v[3],v[4])},v);await med(p,f.slice(5,9)+' '+k,4)}await b.close()}})()
