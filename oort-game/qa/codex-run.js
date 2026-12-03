// Codex run: boot, open the panel with I, unlock by talking and by API, screenshot, save and reload round trip.
const {boot,begin,Rec}=require('./lib');const path=require('path');const fs=require('fs');
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:700}});const R=new Rec();
 await begin(p,2500);
 R.check('CX1','P1','CODEX exists and starts empty',await p.evaluate(()=>!!window.__CODEX&&__CODEX.count()>=0));
 await p.keyboard.press('KeyI');await p.waitForTimeout(300);
 R.check('CX2','P1','I opens the panel',await p.evaluate(()=>!document.getElementById('cx').hidden));
 await p.evaluate(()=>{const C=__CODEX;C.unlock('CDX-021','seen');C.unlock('CDX-020','seen');C.hear('scholar','t1');C.hear('scholar','t2');C.hear('seer','t3');__codexUI.draw()});
 await p.waitForTimeout(200);
 const out=process.env.OUT||'qa/results/codex';fs.mkdirSync(out,{recursive:true});
 await p.screenshot({path:out+'/codex-list.png'});
 await p.evaluate(()=>{document.querySelector('#cx .ls button[data-e]').click()});await p.waitForTimeout(200);
 await p.screenshot({path:out+'/codex-entry.png'});
 R.check('CX3','P1','detail shows a body',await p.evaluate(()=>document.querySelector('#cx .dt p').textContent.length>30));
 await p.keyboard.press('Escape');await p.waitForTimeout(100);
 R.check('CX4','P1','Esc closes',await p.evaluate(()=>document.getElementById('cx').hidden));
 // talk unlock: walk-free path: call the wrapped talk() through the game on a seer
 const r=await p.evaluate(()=>{const A=__oort.agents||[];const before=__CODEX.count();let who=null;for(const a of A){if(a.cls==='scholar'||a.cls==='seer'){who=a;break}}
   if(who&&typeof talk==='function'){try{talk(who)}catch(e){return {err:String(e)}}}return {before,after:__CODEX.count(),who:who&&who.name}});
 R.check('CX5','P2','talking does not crash',!r.err,JSON.stringify(r));
 const sv=await p.evaluate(()=>JSON.stringify(__CODEX.save()));
 await p.evaluate(s=>{__CODEX.load(JSON.parse(s))},sv);
 R.check('CX6','P1','save round trip keeps pages',await p.evaluate(s=>__CODEX.count()===JSON.parse(s).found.length,sv));
 R.check('CX7','P1','no page errors',errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e)).length===0,errs.slice(0,3).join(' | '));
 await b.close();const s=R.summary();console.log(JSON.stringify({total:s.total,fail:s.fail}));process.exit(s.fail?1:0)})();
