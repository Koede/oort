// node analyze.js runs/x.json [more.json] -> per run x season table, plus first-hour and never-lose checks
const files=process.argv.slice(2);const md=[];const P=s=>md.push(s);
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,r1=x=>Math.round(x*10)/10;
for(const f of files){const d=require(require('path').resolve(f));P(`\n### ${f} ${d.cfg?JSON.stringify(d.cfg):''}`);
 P('| seed | preset | season | days | pop start>end | chest median | relief days | od paused | pil/day (no fest) | fest days | pil on fest days | coin in / head / day | alms (sum) | loaf |');
 P('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
 const sums={};
 for(const R of d.runs.sort((a,b)=>a.seed-b.seed||String(a.preset).localeCompare(b.preset))){if(!R.S){P(`| ${R.seed} | ${R.preset} | ERROR ${R.error} |`);continue}
  for(const se of ['spring','summer','autumn','winter']){const S=R.S.filter(s=>s.season===se);if(!S.length)continue;
   const nf=S.filter(s=>!s.fest),fd=S.filter(s=>s.fest),inc=S.map(s=>(s.mint.minted||0)/Math.max(1,s.pop));
   const ch=S.map(s=>s.chest).sort((a,b)=>a-b);
   const row={days:S.length,pop0:S[0].pop,pop1:S[S.length-1].pop,chest:ch[ch.length>>1],relief:S.filter(s=>s.mint.relief).length,od:S.filter(s=>s.od&&s.od!=='ok').length,
     pil:avg(nf.map(s=>s.pil)),fest:fd.length,pilF:avg(fd.map(s=>s.pil)),inc:avg(inc),alms:S.reduce((n,s)=>n+s.alms,0),loaf:avg(S.map(s=>s.loaf))};
   P(`| ${R.seed} | ${R.preset} | ${se} | ${row.days} | ${row.pop0}>${row.pop1} | ${row.chest} | ${row.relief} | ${row.od} | ${r1(row.pil)} | ${row.fest} | ${fd.length?r1(row.pilF):'-'} | ${r1(row.inc)} | ${row.alms} | ${row.loaf.toFixed(2)} |`);
   const k=R.preset+'|'+se;(sums[k]=sums[k]||[]).push(row)}
  const F=R.S.slice(0,4);R.first={pilMax:Math.max(...F.map(s=>s.pil)),fest:F.filter(s=>s.fest).length,relief:F.filter(s=>s.mint.relief).length,popEnd:F[F.length-1].pop};
  const all=R.S;R.never={minPop:Math.min(...all.map(s=>s.pop)),odDays:all.filter(s=>s.od&&s.od!=='ok').length,rescues:all[all.length-1].rescues,grants:all[all.length-1].grants,famineDays:all.filter(s=>s.famine).length,minChest:Math.min(...all.map(s=>s.chest)),errs:R.errs.length,endPop:all[all.length-1].pop,endDay:all[all.length-1].day};
 }
 P('\nMean over seeds:\n\n| preset | season | pop end | chest median | relief days | od paused | pil/day | fest days | pil on fest days | coin in / head / day | alms |');P('|---|---|---|---|---|---|---|---|---|---|---|');
 for(const k in sums){const v=sums[k],[pr,se]=k.split('|');P(`| ${pr} | ${se} | ${r1(avg(v.map(x=>x.pop1)))} | ${Math.round(avg(v.map(x=>x.chest)))} | ${r1(avg(v.map(x=>x.relief)))} | ${r1(avg(v.map(x=>x.od)))} | ${r1(avg(v.map(x=>x.pil)))} | ${r1(avg(v.map(x=>x.fest)))} | ${r1(avg(v.filter(x=>x.fest).map(x=>x.pilF)))} | ${r1(avg(v.map(x=>x.inc)))} | ${r1(avg(v.map(x=>x.alms)))} |`)}
 P('\nFirst hour (days 0 to 3) and never-lose:\n\n| seed | preset | first-hour max pil | first-hour festivals | first-hour relief | pop day 4 | min pop | end pop (day) | od paused days | famine days | Fund rescues | Crown grants | min chest | page errors |');P('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
 for(const R of d.runs)if(R.S)P(`| ${R.seed} | ${R.preset} | ${R.first.pilMax} | ${R.first.fest} | ${R.first.relief} | ${R.first.popEnd} | ${R.never.minPop} | ${R.never.endPop} (${R.never.endDay}) | ${R.never.odDays} | ${R.never.famineDays} | ${R.never.rescues} | ${R.never.grants} | ${R.never.minChest} | ${R.never.errs} |`);
}
console.log(md.join('\n'));
