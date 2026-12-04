// Heir run: boot, open The Line with G, name an heir, hand on the trowel, check standing carry, the retired body and the letter.
const {boot,begin,Rec}=require('./lib');const fs=require('fs');
(async()=>{const {b,p,errs}=await boot({viewport:{width:1100,height:700}});const R=new Rec();await begin(p,2500);
 const out=process.env.OUT||'qa/results/heir';fs.mkdirSync(out,{recursive:true});
 R.check('HR1','P1','HEIR exists',await p.evaluate(()=>!!window.__HEIR&&!!window.__REP));
 await p.keyboard.press('KeyG');await p.waitForTimeout(300);
 R.check('HR2','P1','G opens the panel',await p.evaluate(()=>!document.getElementById('hr').hidden));
 await p.screenshot({path:out+'/line-empty.png'});await p.keyboard.press('Escape');
 const r=await p.evaluate(()=>{const H=__HEIR;H.CFG.popMin=3;__REP.S.r=80;const a=__heirUI.agents().find(x=>x.cls==='common'&&!x.kid)||__heirUI.agents()[3];
   a.cls='common';a.sid='test-heir';const key=String(a.sid||a.name);const nm=H.name({key,name:a.name,job:a.job||'',pts:20},'Trusted');
   // stand in for a bonded person: stub the bond lookup so rowsNow lists them
   const S=window.__STORY;const info=S.bond.info;S.bond.info=k=>k===key?{points:20}:info(k);
   __heirUI.draw();return{ok:nm.ok,key,name:a.name,rows:__heirUI.rowsNow().length,pop:__heirUI.agents().length}});
 R.check('HR3','P1','heir named',r.ok,JSON.stringify(r));
 await p.keyboard.press('KeyG');await p.waitForTimeout(300);await p.screenshot({path:out+'/line-ready.png'});
 await p.evaluate(()=>document.querySelector('#hr [data-h]').click());await p.waitForTimeout(300);
 const q=await p.evaluate((key)=>{const a=__heirUI.agents().find(x=>String(x.sid||x.name)===key);return{rep:__REP.S.r,gen:__HEIR.S.gen,keeper:__HEIR.S.keeper,dead:!!(a&&a.dead),heir:__HEIR.S.heir,line:__HEIR.S.line.length}},r.key);
 R.check('HR4','P1','handover applies',q.gen===2&&q.rep===48&&q.dead&&!q.heir&&q.line===1,JSON.stringify(q));
 await p.screenshot({path:out+'/line-after.png'});
 await p.keyboard.press('Escape');
 const L=await p.evaluate(()=>{const l=__HEIR.letter('Trusted','t');return l&&l.text});R.check('HR5','P2','old keeper letter',!!L,L);
 const sv=await p.evaluate(()=>JSON.stringify(__HEIR.save()));await p.evaluate(s=>__HEIR.load(JSON.parse(s)),sv);
 R.check('HR6','P1','round trip',await p.evaluate(()=>__HEIR.S.gen===2&&__HEIR.S.line.length===1));
 R.check('HR7','P1','no page errors',errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e)).length===0,errs.slice(0,3).join(' | '));
 await b.close();const s=R.summary();process.exit(s.fail?1:0)})();
