const {boot,begin}=require('./lib');(async()=>{const {b,p,errs}=await boot();await begin(p,1500);
console.log(await p.evaluate(()=>{const o=__oort,say=()=>document.getElementById('say').innerText.replace(/\n/g,' / ').slice(0,70),out=[];for(let i=0;i<30000;i++)o.sim(.25);
const other=o.agents.find(a=>a.pn&&a.own&&a!==o.el);out.push(o.el.mode+' '+other.name);o.PL.x=other.x+1;o.PL.z=other.z+1;o.talk(other);out.push('A '+say());
const e=o.el;o.PL.x=e.x+1.5;o.PL.z=e.z+1.5;o.talk(e);out.push('B '+say()+' mode '+e.mode);o.talk(e);out.push('C '+say());return out.join('\n')}));await b.close()})()
