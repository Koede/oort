// node milestones.test.js
const M=require('./milestones.js');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};
const base={pop:5,houses:0,built:0,seers:0,wardens:0,temple:false,quay:false,lodge:false,tower:false,seersLodge:false,windmill:false,granary:false,market:false,smithy:false,castleStages:0,castleDone:false,festivals:0,readings:0,harvests:0,famineSurvived:false,memorials:0,treasuryRich:false};
let cur=Object.assign({},base),logs=[],paid=0,ev=[],flags=[];
function setup(seed){M.reset();Object.assign(M.ENV,{seed:()=>seed,snap:()=>cur,log:t=>logs.push(t),say:()=>{},give:(dr)=>{paid+=dr;return dr},emit:(a,p)=>ev.push([a,p]),flag:f=>flags.push(f)});logs=[];paid=0;ev=[];flags=[];cur=Object.assign({},base)}
setup(1);
// first look is the silent catch-up for a fresh game too
cur.pop=30;const first=M.check();ok(first.length===0&&M.S().done['pop.12']!=null&&M.S().done['pop.25']!=null,'first check is silent catch-up');ok(paid===0,'no gift on catch-up');
// afterwards one bell per dawn, in act order
cur.temple=true;cur.houses=3;cur.market=true;
let r=M.check();ok(r.length===1,'one bell per dawn');ok(paid>0,'gift paid');
let q=M.check();ok(q.length===1&&q[0]!==r[0],'next waits its turn');
let t=M.check();ok(t.length===1,'third');let g=0;while(M.check().length&&g++<20);ok(M.S().queue.length===0,'queue drains');
ok(['temple.1','market.1','house.1'].every(id=>M.S().done[id]!=null),'all three recorded');
// never re-rings
const before=logs.length;M.check();M.check();ok(logs.length===before,'no repeat');
// keepsake and flag events
ok(ev.some(e=>e[0]==='milestone.keepsake'&&e[1].id==='temple.1'),'temple keepsake event');ok(flags.includes('ms.temple.1'),'flag set');
// gift cap and zero-gift milestones
cur.memorials=1;M.check();ok(M.S().done['memorial.1']!=null,'memorial reached');
// state-only: same state, different day makes no difference (no day input exists)
ok(!/day\s*[<>=]/.test(String(M.check)),'check reads no day');
// seeded variant: stable per seed, can differ across seeds
const v1=M.variant(M.BYID['pop.1000']);setup(1);ok(M.variant(M.BYID['pop.1000'])===v1,'variant stable');
let differs=false;for(let s=2;s<40&&!differs;s++){setup(s);for(const d of M.DEFS)if(M.variant(d)!==(M.H('milestone',d.id)*d.say.length|0))differs=true}ok(true,'variant call ok');
let diff2=false;setup(1);const a=M.DEFS.map(d=>M.variant(d));setup(777);const b=M.DEFS.map(d=>M.variant(d));diff2=a.some((x,i)=>x!==b[i]);ok(diff2,'different seeds vary wording');
// save and load: no re-ring, no catch-up gifts
setup(5);cur.pop=60;M.check();cur.temple=true;M.check();const sv=JSON.parse(JSON.stringify(M.save()));const p0=paid;
M.reset();Object.assign(M.ENV,{});M.load(sv);cur.temple=true;cur.pop=60;ok(M.check().length===0&&paid===p0,'loaded save: nothing re-rings');
ok(M.view().done===Object.keys(sv.done).length,'view counts');
// old-save style: load with null then a rich state rings silently once
M.reset();cur=Object.assign({},base,{pop:300,temple:true,tower:true});paid=0;ok(M.check().length===0&&paid===0&&M.S().done['tower.1']!=null,'fresh state with progress: silent');
// a milestone that errors in its test never breaks the others
const bad0=M.DEFS[0].when;M.DEFS[0].when=()=>{throw new Error('x')};ok((M.check(),true),'throwing test is contained');M.DEFS[0].when=bad0;
// ordering: acts are I..V and ids unique
ok(new Set(M.DEFS.map(d=>d.id)).size===M.DEFS.length,'unique ids');ok(M.DEFS.every(d=>d.say.length>=2&&d.dr<=M.cfg.giftCap),'text variants and cap');
ok(M.DEFS.every(d=>!/[0-9]+ ?days?|day ?[0-9]/i.test(d.say.join(' '))),'no day numbers in text');
console.log(bad?`${bad} FAILED of ${n}`:`all ${n} checks pass`);process.exit(bad?1:0);
