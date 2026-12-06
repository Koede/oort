// Real keypress test for gather strikes: teleport next to a clay node, press E three times at the beat, check yield.
const {boot,begin,Rec,save}=require('./lib');
(async()=>{const R=new Rec();const {b,p,errs,bootMs}=await boot();
 await begin(p,2000);
 const info=await p.evaluate(()=>{const C=window.__CRAFT||null;return{hasCRAFT:!!C,hasNodes:!!(C&&C.nodes),pl:[__oort.PL.x,__oort.PL.z]}});
 R.check('GF-01','P0','CRAFT is reachable from the page',info.hasCRAFT&&info.hasNodes,JSON.stringify(info));
 const node=await p.evaluate(()=>{const n=__CRAFT.nodes().find(n=>n.kind==='trunk');if(!n)return null;__oort.PL.x=n.x+1.2;__oort.PL.z=n.z;return{x:n.x,z:n.z,kind:n.kind}});
 await p.waitForTimeout(2500);
 const before=await p.evaluate(()=>__CRAFT.inv.count('trunk'));
 const keys=[];
 for(let i=0;i<5;i++){await p.keyboard.press('KeyE');keys.push(await p.evaluate(()=>{const t=document.getElementById('say');return t&&!t.hidden?t.textContent:''}));if(i<4)await p.waitForTimeout(1100)}
 const after=await p.evaluate(()=>__CRAFT.inv.count('trunk'));
 R.check('GF-02','P0','Five beat-timed E presses on a cypress grove yield timber',after-before>=1,`before ${before} after ${after} node ${JSON.stringify(node)}`);
 R.check('GF-03','P1','Strike feedback shows in the subtitle',keys.some(k=>/Clean strike|Chip/.test(k)),keys.join(' | '));
 await p.screenshot({path:'qa/shots/gatherfeel-after-strikes.png'});
 const e1=errs.filter(e=>!/ERR_FAILED|fonts\.g|pack\/index\.json/.test(e));
 R.check('GF-04','P0','No page errors',e1.length===0,e1.slice(0,3).join(' | '));
 console.log(JSON.stringify(R.summary()));
 await b.close();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
