// Economy tests S17 to S25 (Simulation Core Spec v1.2 section 13.2) against the live build. node econ.js -> results/econ.json
// DAYS=120 (default) or FULL=1 for the spec's 400 days. Each game day is 2000 sim steps of 0.25.
const {boot,begin,Rec,save}=require('./lib');
const DAYS=process.env.FULL?400:+(process.env.DAYS||120);
(async()=>{const R=new Rec(),{b,p,errs}=await boot();await begin(p,1500);
// ---- S17 conservation + S18 baseline + S23 mobility share, one natural-flow run ----
const run=await p.evaluate(days=>{const o=__oort,E=()=>o.EC,rows=[],bad=[];let relief=0,lastMint=0,negAgents=0,hours=0,viol=0,firstEC=0;
 for(let h=0;h<days*24;h++){for(let i=0;i<80;i++)o.sim(.25);hours++;const e=E();if(!e){continue}
  const s=o.ecSum(),want=e.total+e.minted-e.sunk;if(Math.abs(s-want)>2){viol++;if(bad.length<3)bad.push('hour '+h+' diff '+(s-want))}
  for(const a of o.agents)if(!Number.isFinite(a.coin)||a.coin<0){negAgents++;if(bad.length<5)bad.push('agent purse '+a.name+' '+a.coin);break}
  if(h%24===23){const pop=o.agents.length,BAND={warden:8,scholar:10,seer:14,ruler:20,queen:120},pr=o.agents.reduce((s,a)=>s+(BAND[a.job||(a.cls==='worker'?'builder':a.cls)]||0),0),
   st4=o.agents.filter(a=>a.stn===4).length/pop,st3=o.agents.filter(a=>a.stn===3).length/pop;
   const dm=e.minted-lastMint;if(dm>0&&e.last&&e.chest.v<1e9)relief+=dm;lastMint=e.minted;
   rows.push({day:Math.floor(o.T),pop,bread:e.P.loaf,wi:e.wi,cph:o.ecSum()/10/pop,pcph:o.agents.reduce((s,a)=>s+a.coin,0)/10/pop,payroll:pr*o.EC.wi,chest:e.chest.v/10,hearth:e.hearth.v/10,tower:e.tower.v/10,tills:Object.values(e.till).map(t=>t.v/10|0),minted:e.minted/10,sunk:e.sunk/10,alms:e.last&&e.last.alms,st3,st4,act:o.lots.filter(l=>l.active&&!l.done).length,built:o.lots.filter(l=>l.done).length})}}
 return{rows,bad,viol,negAgents,hours}},DAYS);
const r=run.rows;const mn=k=>Math.min(...r.map(x=>x[k])),mx=k=>Math.max(...r.map(x=>x[k]));
R.check('S17','P0',`Conservation: ${DAYS} days, coin total equals start plus valves every game hour`,run.viol===0,`${run.hours} hourly checks, violations ${run.viol} ${run.bad.join(' | ')}`);
R.check('S17b','P0','No agent purse below zero or NaN',run.negAgents===0,'agent purse violations '+run.negAgents+' (funds and tills may go negative as logged IOUs)');
R.check('S18a','P1','Bread price stays in 0.75 to 1.5 dr',mn('bread')>=.75&&mx('bread')<=1.5,`min ${mn('bread').toFixed(2)} max ${mx('bread').toFixed(2)}`);
R.check('S18b','P1','Wage index stays in 0.9 to 1.3',mn('wi')>=.9&&mx('wi')<=1.3,`min ${mn('wi').toFixed(2)} max ${mx('wi').toFixed(2)}`);
const cph=r.slice(Math.min(5,r.length-1));R.check('S18c','P1','Coin per head (people purses only) after day 5 in 60 to 250',Math.min(...cph.map(x=>x.pcph))>=60&&Math.max(...cph.map(x=>x.pcph))<=250,`purses only: min ${Math.min(...cph.map(x=>x.pcph)).toFixed(0)} max ${Math.max(...cph.map(x=>x.pcph)).toFixed(0)}; including funds: min ${Math.min(...cph.map(x=>x.cph)).toFixed(0)} max ${Math.max(...cph.map(x=>x.cph)).toFixed(0)} (spec does not say which; ask)`);
R.check('S18d','P1','Crown Chest at least 3 days of payroll at every payday',r.every(x=>x.chest>=3*x.payroll),`days below 3 days payroll: ${r.filter(x=>x.chest<3*x.payroll).map(x=>x.day).join(',')||'none'}; min chest ${mn('chest').toFixed(0)} dr`);
R.check('S13a','P1','No fund or till runs away negative (IOU stays bounded, > -2000 dr)',Math.min(...r.flatMap(x=>[x.hearth,x.tower,...x.tills]))>-2000,`lowest ${Math.min(...r.flatMap(x=>[x.hearth,x.tower,...x.tills])).toFixed(0)} dr`);
R.check('S1a','P1','Baseline: at least 6 houses finished and 3 sites active throughout',r.at(-1).built>=6&&r.every(x=>x.act>=3),`built ${r.at(-1).built}, min active ${mn('act')}`);
R.check('S23a','P1','Station 3 at most 25 percent, Station 4 at most 6 percent of people',mx('st3')<=.25&&mx('st4')<=.06,`st3 max ${(mx('st3')*100).toFixed(0)}%, st4 max ${(mx('st4')*100).toFixed(0)}%`);
// ---- S21 wage-price shock: bread pinned at 1.5 for 14 days ----
const s21=await p.evaluate(()=>{const o=__oort,e=o.EC,wi0=e.wi,steps=[];let prev=e.wi,last=-1;
 for(let d=0;d<14;d++){for(let i=0;i<2000;i++){e.P.loaf=1.5;o.sim(.25)}if(e.wi!==prev){steps.push(+(e.wi-prev).toFixed(3));prev=e.wi}}
 let back=-1;for(let d=0;d<14;d++){for(let i=0;i<2000;i++)o.sim(.25);if(back<0&&e.P.loaf<1.2)back=d+1}
 return{steps,wi:e.wi,wi0,back}});
R.check('S21','P1','Wage-price shock: wages move at most one 3 percent step a week, never above 1.3, bread returns within 10 days',s21.steps.every(x=>Math.abs(x)<=.0301)&&s21.steps.length<=2+0&&s21.wi<=1.3&&s21.back>=0&&s21.back<=10,`wi ${s21.wi0.toFixed(2)} -> ${s21.wi.toFixed(2)}, steps ${JSON.stringify(s21.steps)}, bread under 1.2 after ${s21.back} days`);
for(const [id,t,why] of [['S19','Readings collapse','needs a hook to scale reading fees and pilgrims (payday() hard-codes them)'],['S20','Poor and hungry','needs a harvest multiplier hook; alms loaf exists but Daily Loaf Grant is not implemented'],['S22','Slow Day','Slow Day (L17) is not implemented in econ.js'],['S24','Demand and paths','shop demand to footfall to new shop is not implemented'],['S25','Home upgrade debt','Hearth Debt and wing commissions are not implemented (home customization is queued after shops and footpaths)']])R.skip(id,'P2',t,why);
R.check('ERR','P0','No page errors during economy run',errs.filter(e=>!/ERR_FAILED/.test(e)).length===0,errs.slice(0,2).join(' | '));
save('econ.json',{when:new Date().toISOString(),days:DAYS,summary:R.summary(),rows:R.rows,daily:r.filter((x,i)=>i%5===0)});console.log(JSON.stringify(R.summary()));await b.close()})()
