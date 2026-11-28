// ---------- wire-rescue.js: famine-trap rescue (audit S1, 27 Nov): a town with no farmers can always get farmers ----------
// Settlers used to need bread in stock, and farmers only ever came from settlers, so losing the farmers could never be undone.
const RES={need:()=>Math.max(1,Math.ceil(agents.length/25)),farmers:()=>agents.filter(a=>a.job==='farmer').length,
 short(){return agents.length>=3&&RES.farmers()<RES.need()}};
OORT.on('dawn','rescue',()=>{if(!lots.seeded||!RES.short())return;
 if(!(ST.bread<agents.length*2.5||hungry))return;
 const c=agents.filter(a=>a.cls==='worker'&&!a.job&&!a.pk&&a!==el&&!a.captain&&!a.carry_busy);
 if(c.length<3)return;   // never strip the last builders
 const a=c[c.length-1];a.job='farmer';a.title='Farmer';a.st=undefined;a.path=[];
 log(`Day ${day}: bread is short and the fields lack hands, so ${a.name} leaves the building crew to farm.`);try{OORT.cause&&OORT.cause.log({sys:'rescue',kind:'farmer',text:a.name+' moved from building to farming',ref:'bread'})}catch(e){}},{order:61});
window.__RES=RES;
