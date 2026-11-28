// node adopt/story.test.js : runs the story.py glue under a stubbed browser with the real backgrounds.js and journal.js
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const M='/mnt/project-files/oort-game/modules/';
const py=fs.readFileSync(path.join(__dirname,'story.py'),'utf8');
const glue=py.split('_ST_GLUE=r"""')[1].split('"""')[0];
function world(seed,pick){
  const subs={},ons={},saves={},toasts=[],says=[];
  const els={};const mk=()=>({style:{},children:[],setAttribute(){},appendChild(c){this.children.push(c);return c},addEventListener(e,f){(this.l=this.l||{})[e]=f},get parentNode(){return{insertBefore:(n)=>{els.card=n}}}});
  const go=mk();
  const ctx={window:null,WORLD_SEED:seed,day:3,say:(a,t)=>toasts.push(t),EC:{chest:{v:2000}},DR:10,started:true,
   agents:[{sid:'p1',name:'Mara Venn',cls:'common'}],REP:{tier:()=>'Welcome'},
   talk:a=>'talked:'+a.name,dlgSay:(a,l)=>{says.push(l);return l},
   document:{getElementById:i=>i==='go'?go:null,createElement:mk}};
  ctx.window=ctx;
  ctx.OORT={clock:{day:3},emit:(t,d)=>{(subs[t]||[]).forEach(f=>f(d))},sub:(n,f)=>{(subs[n]=subs[n]||[]).push(f)},on:(e,n,f)=>{ons[n]=f},save:{register:(n,o)=>{saves[n]=o}}};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(M+'backgrounds.js','utf8').replace('const BG=','globalThis.BG='),ctx);
  vm.runInContext(fs.readFileSync(M+'journal.js','utf8').replace('const JOURNAL=','globalThis.JOURNAL='),ctx);
  vm.runInContext('globalThis.BG.pick('+JSON.stringify(pick||'plain')+')',ctx);
  vm.runInContext(glue,ctx);
  return{ctx,subs,ons,saves,toasts,says,go};
}
// events map to diary lines
let w=world(11,'ferry');const J=w.ctx.JOURNAL;
w.ctx.OORT.emit('seer.ritual',{});w.ctx.OORT.emit('lot.demolished',{});w.ctx.OORT.emit('bond.up',{key:'p1',level:1});
w.ctx.OORT.emit('story.deed',{kind:'other',a:null});w.ctx.OORT.emit('nothing.here',{});
assert.strictEqual(J.count,3,'three diary lines, unknown and non-rescuer ignored');
assert(/Mara Venn/.test(J.rows(5)[0].t),'bond line names the person');
assert.strictEqual(J.rows(1)[0].at,'Day 3');
// once per kind per day, dawn resets
w.ctx.OORT.emit('seer.ritual',{});assert.strictEqual(J.count,3);w.ons['story.journal']();w.ctx.OORT.emit('seer.ritual',{});assert.strictEqual(J.count,4);
// gentle memory from rep.change
w.ctx.OORT.emit('rep.change',{why:'shortage_relief',mag:1});assert(J.remembered('bread_free')>0);
// edges: derived from current background, capped
assert.strictEqual(w.ctx.__bgEdge('purse'),20);assert.strictEqual(w.ctx.__bgEdge('forecast'),0);
let c=world(11,'clerk');assert.strictEqual(c.ctx.__bgEdge('haggle'),.05);
let s=world(11,'seer');assert.strictEqual(s.ctx.__bgEdge('forecast'),.05);
// purse once: click twice, one grant; a loaded save with applied=1 grants nothing
w.go.l.click();w.go.l.click();assert.strictEqual(w.ctx.EC.chest.v,2000+200);
let l=world(11,'ferry');l.saves.storyadopt.load({v:1,applied:1});l.go.l.click();assert.strictEqual(l.ctx.EC.chest.v,2000);
// grant waits for the economy to exist
let e=world(11,'ferry');const ec=e.ctx.EC;e.ctx.EC=null;e.go.l.click();assert.strictEqual(e.ctx.__stoGrant().pend,20);e.ctx.EC=ec;e.ons['story.purse']();assert.strictEqual(ec.chest.v,2200);
// saves round trip
const sv=JSON.parse(JSON.stringify([w.saves.background.save(),w.saves.journal.save()]));
let r=world(11,'plain');r.saves.background.load(sv[0]);r.saves.journal.load(sv[1]);assert.strictEqual(r.ctx.BG.current(),'ferry');assert.strictEqual(r.ctx.JOURNAL.count,J.count);
for(const n of['background','journal','storyadopt'])assert(w.saves[n]&&typeof w.saves[n].order==='number',n);
assert(w.saves.background.order<w.saves.journal.order);
// recognise: at most once per person per day, seeded: same seed and background gives the same outcome; some people hit over many keys
function hits(seed){let n=0;const x=world(seed,'quarrier');for(let i=0;i<60;i++){x.ctx.agents.push({sid:'q'+i,name:'Q'+i,cls:'common'});x.ctx.talk({sid:'q'+i,name:'Q'+i,cls:'common'});const before=x.says.length;x.ctx.talk({sid:'q'+i,name:'Q'+i,cls:'common'});assert.strictEqual(x.says.length,before,'second talk same day is not a recognise');}return x.says.length}
const h1=hits(5),h2=hits(5);assert.strictEqual(h1,h2,'seeded');assert(h1>5&&h1<40,'about a third: '+h1);
// a finished house writes a diary line and may toast a build aside
let b=world(9,'quarrier');for(let i=0;i<30;i++)b.ctx.__stoDone({kind:'hall',id:'L'+i,district:'Greenledge'});assert.strictEqual(b.ctx.JOURNAL.count,1,'one house line per day');assert(b.toasts.length>3&&b.toasts.length<20,'build asides: '+b.toasts.length);
// no Math.random in the glue
assert(!/Math\.random/.test(glue));
console.log('story.test.js: all passed');
