// node modules/court.test.js : headless checks for court.js (flows, fees, shield, tell, save, keyboard card via a tiny fake DOM)
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const mkSH=()=>({ctx:{courtMode:'fee'},raidDays:0,raids:0,shacks:[{stage:3,doneDawns:3},{stage:3,doneDawns:3},{stage:3,doneDawns:3,home:1}],raid(n){this.raidDays=n||3;this.raids++}});
let D=100,player=100,hearth=50,sunk=0,logs=[],bus=[];
function world(){global.SHANTY=mkSH();global.__TW2={court:'fee',q:{},bag:{rope:2,'fish stew':1},trust:0,warn:0};player=100;hearth=50;sunk=0;logs=[];bus=[];
 global.DIV={COURT_FEE:25,S:{read:[{day:D,pips:4,cave:0,omenId:'OM-X'}]},omenById:()=>({name:'Crowned Pale'}),canTell:(c,r,d)=>r.pips<4?{ok:0,why:'The Court pays only for a Vivid reading.'}:{ok:1},tell:()=>{player+=25;return{ok:1,fee:25,text:'A steward counts out 25 drips.'}}}}
const C=require('./court.js');
C.ENV.day=()=>D;C.ENV.log=t=>logs.push(t);C.ENV.emit=(n,p)=>bus.push([n,p]);
C.ENV.take=n=>{const m=Math.min(n,player);player-=m;sunk+=m;return m};
C.ENV.reclaim=n=>{const m=Math.min(n,hearth);hearth-=m;sunk+=m;return m};
const total=()=>player+hearth+sunk;
// default is protect
world();C.reset();ok(C.cfg.tidewrack==='protect'&&C.mode()==='protect','default flow is protect (Forest)');
// protect
let r=C.setMode('protect');ok(r.ok&&player===90&&C.S.purse===10&&C.shielded(),'protect: shield fee 10 dr, shielded');
ok(__TW2.court==='fee'&&SHANTY.raidDays===0,'protect: court=fee, no raid');
SHANTY.raidDays=3;C.dawn();ok(SHANTY.raidDays===0,'protect: a raid from another source is called off while shielded');
const p0=player;C.setMode('protect');ok(player===p0,'protect: renewing while shielded costs nothing');
D+=8;C.dawn();ok(!C.shielded()&&C.S.lapsed===1&&logs.some(l=>/lapsed/.test(l)),'protect: lapses gently, with one note');
SHANTY.raidDays=2;C.dawn();ok(SHANTY.raidDays===2,'after lapse, quest raids run their course');
player=3;r=C.setMode('protect');ok(r.ok&&C.shielded()&&/credit/.test(r.text)&&player===0,'protect: short purse is gentle (credit days, never negative)');
// tax
world();C.reset();C.setMode('tax');ok(__TW2.court==='fee','tax: no raid hook');const t0=total();
C.onBought({good:'rope',price:30,shop:'rope'});ok(hearth===47&&C.S.purse===3&&total()===t0,'tax: 10 percent dock fee moves Hearth to Court purse, coin conserved');
__TW2.q.licence=1;C.onBought({price:30});ok(C.S.purse===9,'tax: licensed rate 20 percent');
SHANTY.ctx.courtMode='raid';ok(C.onBought({price:30})===0,'tax: nothing when not in fee mode');
C.cfg.reclaim=false;SHANTY.ctx.courtMode='fee';ok(C.onBought({price:30})===0,'tax: reclaim knob off');C.cfg.reclaim=true;
ok(C.dockFee(4)===4&&C.S.purse===13,'dockFee() for tidewrack2 to call');
// protect does not tax
world();C.reset();C.setMode('protect');C.onBought({price:30});ok(hearth===50,'protect: dock fee stays with the Hearth');
// expose
world();C.reset();r=C.setMode('expose');ok(r.ok&&SHANTY.raidDays===C.cfg.raidDays&&__TW2.court==='raid','expose: raid started, court=raid');
ok(C.S.fines===9&&!Object.keys(__TW2.bag).length&&__TW2.trust===-1,'expose: fence stock fined (9), trust -1');
world();__TW2.q.licence=1;C.reset();r=C.setMode('expose');ok(SHANTY.raidDays===0&&/roll/.test(r.text),'expose: licensed Tidewrack cannot be raided, gentle');
world();SHANTY.shacks=[];C.reset();r=C.setMode('expose');ok(SHANTY.raidDays===0&&r.ok,'expose: no stalls, no raid, no error');
world();C.reset();C.setMode('expose');C.setMode('tax');ok(__TW2.court==='fee','switching away from expose clears the raid hook');
ok(!C.setMode('burn').ok,'unknown flow refused');
// no SHANTY / TW2 at all
delete global.SHANTY;delete global.__TW2;C.reset();ok(C.setMode('expose').ok===1&&C.setMode('protect').ok===1&&C.view().stalls===0,'no Tidewrack in the build: nothing throws');
// tell
world();C.reset();ok(C.view().tell.ok&&C.tell().ok&&player===125&&C.S.told===1,'tell: Vivid reading today, Court pays 25');
DIV.S.read[0].pips=2;ok(!C.canTell().ok,'tell: Faint refused with a reason');DIV.S.read[0].pips=4;DIV.S.read[0].day=D-1;ok(/today/.test(C.canTell().why),'tell: stale reading refused');
delete global.DIV;ok(!C.canTell().ok&&C.view().omen.length>0,'tell: no DIV, gentle');
// save / load
world();C.reset();C.setMode('tax');C.dockFee(7);const sv=JSON.parse(JSON.stringify(C.save()));C.reset();C.load(sv);ok(C.mode()==='tax'&&C.S.purse===7,'save and load round trip');C.load(null);C.load({mode:'zz'});ok(C.mode()==='protect','bad or old save falls back to protect');
// determinism: no randomness
ok(!/Math\.random/.test(require('fs').readFileSync(__dirname+'/court.js','utf8')),'no Math.random');
// hall position and ledger line
delete global.CASTLE;ok(C.pos().src==='townhall'&&C.pos().x===14&&C.pos().z===-12.28,'pos: Town Hall Records Room desk by default');
global.CASTLE={state:{plan:{},sites:{hall:1}},siteById:()=>({x:5,z:-190})};ok(C.pos().src==='townhall','pos: castle hall unfinished, still the Town Hall');
CASTLE.state.sites.hall=2;ok(C.pos().src==='castle'&&C.pos().x===5&&C.pos().z===-190,'pos: falls to the castle Great Hall once done');
C.POS={x:1,z:2,y:0,r:1};ok(C.pos().x===1,'pos: explicit COURT.POS wins');C.POS=null;delete global.CASTLE;
world();C.reset();ok(C.ledgerLine()==='','ledgerLine: empty before any Court business');
C.setMode('protect');ok(/Court quiet purse 10 dr · Tidewrack shielded to day \d+\.$/.test(C.ledgerLine()),'ledgerLine: purse and shield');
C.setMode('tax');ok(/pays the dock fee/.test(C.ledgerLine()),'ledgerLine: tax');world();C.reset();C.setMode('expose');ok(/exposed/.test(C.ledgerLine())&&/fines 9 dr/.test(C.ledgerLine()),'ledgerLine: expose with fines');
// ---- royal Court: gate, taxes, petitions ----
world();C.reset();let royal=false,moods=0,chest=100,spent=0;C.ENV.royal=()=>royal;C.ENV.mood=n=>{moods+=n};C.ENV.chest=n=>{if(chest<n)return false;chest-=n;spent+=n;return true};C.ENV.seed=()=>20261126;
ok(!C.royalSits()&&C.petitions().length===0&&!C.setTax('heavy').ok&&C.taxMul()===1&&C.growthMul()===1,'royal gate closed: no petitions, tax locked at fair, cove stays protect');
ok(C.mode()==='protect','cove default stays protect before the royal Court');
{global.CASTLE={state:{plan:{},sites:{hall:2}},siteById:()=>({x:0,z:0})};delete C.ENV.royal;global.agents=[];ok(!C.royalSits(),'gate: hall done but no steward posted yet is not enough');global.agents=[{cstaff:'steward'}];ok(C.royalSits(),'gate: hall done and steward posted opens the Court');global.agents=[];delete global.CASTLE;C.ENV.royal=()=>royal}
royal=true;let a1=C.setTax('light');ok(a1.ok&&C.taxMul()===.8&&C.growthMul()>1&&moods===1,'light tax: tithe x0.8, growth up, mood +1');
C.setTax('heavy');ok(C.taxMul()===1.25&&C.growthMul()<1&&moods===-1,'heavy tax: tithe x1.25, growth down, mood -1 net');C.setTax('fair');ok(C.taxMul()===1&&moods===0,'back to fair, mood back to 0');ok(!C.setTax('zz').ok,'unknown rate refused');
world();C.reset();royal=true;C.ENV.royal=()=>royal;const p1=C.petitions().map(x=>x.id);ok(p1.length>=1&&p1.length<=3&&new Set(p1).size===p1.length,'petitions: 1 to 3, distinct');
C.ENV.seed=()=>20261126;world();C.reset();ok(JSON.stringify(C.petitions().map(x=>x.id))===JSON.stringify(p1),'petitions: same seed, same batch');
C.ENV.seed=()=>777;world();C.reset();const seeds=new Set();for(let s=1;s<30;s++){C.ENV.seed=()=>s*7919;C.reset();seeds.add(C.petitions().map(x=>x.id).join())}ok(seeds.size>3,'petitions: vary with WORLD_SEED');C.ENV.seed=()=>20261126;
// licence / pardon only when they make sense
world();C.reset();ok(!C.petitions().some(x=>x.id==='pardon'),'no pardon petition when nothing to pardon');SHANTY.raids=1;
let all=new Set();for(let s=1;s<60;s++){C.ENV.seed=()=>s;C.reset();C.petitions().forEach(x=>all.add(x.id))}ok(['licence','road','festival','pardon','build'].every(k=>all.has(k)),'all five petition kinds appear across seeds');C.ENV.seed=()=>20261126;
global.__TW2.q={};C.reset();C.S.pet=['licence'];C.S.batch=1;chest=100;let o=C.answer('licence','grant');ok(o.ok&&__TW2.q.licence===1&&C.mode()==='tax'&&C.S.granted===1&&!C.S.pet.length,'grant licence: Tidewrack licensed, tax flow, petition cleared');
C.S.pet=['festival'];chest=100;spent=0;moods=0;o=C.answer('festival','grant');ok(spent===40&&moods===2&&C.S.pending.some(p=>p.k==='festival'),'grant festival: Chest pays 40, mood +2, pending entry for the core thread');
C.S.pet=['road'];C.S.pending=[];chest=100;C.answer('road','grant');ok(C.S.pending[0].k==='road'&&bus.some(b=>b[0]==='court.road'),'grant road: pending + court.road event');
C.S.pet=['build'];chest=5;spent=0;o=C.answer('build','grant');ok(o.ok&&o.kept&&C.S.pet.length===1&&spent===0,'gentle failure: Chest short, petition kept, nothing lost');
o=C.answer('build','later');ok(o.ok&&o.kept&&C.S.pet.length===1,'put it off is always available and free');
moods=0;C.S.pet=['festival'];o=C.answer('festival','deny');ok(o.ok&&moods===-1&&C.S.denied===1&&!C.S.pet.length,'deny festival: small mood cost, no dead end');
C.S.pet=['pardon'];__TW2.trust=-2;SHANTY.raidDays=2;C.answer('pardon','grant');ok(__TW2.trust===0&&SHANTY.raidDays===0,'grant pardon: trust restored, raid ended');
ok(!C.answer('road','grant').ok,'petition not before the Court refused politely');
C.S.nextAt=C.S.dawns+1;C.S.pet=[];ok(C.petitions().length===0,'no new batch until a dawn after answering');C.dawn();ok(C.petitions().length>0,'next dawn brings the next batch');
royal=false;ok(!C.answer('road','grant').ok&&C.petitions().length===0,'petitions close if the royal Court is not sitting');royal=true;
// expose is the cove raid in royal mode too
world();C.reset();C.setMode('expose');ok(__TW2.court==='raid','royal cove raid sets __TW2.court=raid');
// save round trip
world();C.reset();royal=true;C.setTax('heavy');C.petitions();C.S.pending.push({k:'road',v:1});const sv2=JSON.parse(JSON.stringify(C.save()));C.reset();C.load(sv2);ok(C.S.tax==='heavy'&&C.S.pet.length>0&&C.S.pending.length===1&&C.S.batch===1,'save keeps tax, open petitions, pending, batch');C.load({tax:'zz',pet:['zz']});ok(C.S.tax==='fair'&&!C.S.pet.length,'bad save data falls back');
ok(/tithe heavy/.test((C.reset(),C.setTax('heavy'),C.ledgerLine())),'ledgerLine shows a non-fair tithe');
// card via fake DOM
function El(tag){const e={tag,children:[],l:{},hidden:false,_h:'',attrs:{},id:'',set innerHTML(v){this._h=v;this.btns=[...v.matchAll(/<button([^>]*)>/g)].map(m=>{const a=m[1],b={dis:/disabled/.test(a)&&!/disabled=false/.test(a),id:(a.match(/id="([^"]+)"/)||[])[1],a:(a.match(/data-a="([^"]+)"/)||[])[1],m:(a.match(/data-m="([^"]+)"/)||[])[1],focus(){document.activeElement=b},closest(){return b}};return b})},get innerHTML(){return this._h},setAttribute(k,v){this.attrs[k]=v},appendChild(){},addEventListener(t,f){this.l[t]=f},querySelector(s){if(s[0]==='#')return this.btns.find(b=>b.id===s.slice(1))||null;return this.btns.find(b=>!b.dis)||null},querySelectorAll(){return this.btns.filter(b=>!b.dis)},focus(){}};return e}
global.document={activeElement:{focus(){global.__f=1}},head:El('h'),body:El('b'),createElement:El};
royal=false;world();C.reset();const card=C.open();ok(card&&!card.hidden&&card.attrs.role==='dialog'&&card.attrs['aria-modal']==='true','card opens as a modal dialog');
ok(/Protect Tidewrack/.test(card.innerHTML)&&!/Expose Tidewrack/.test(card.innerHTML)&&/aria-pressed="true"/.test(card.innerHTML),'card: protect shown first, pressed; expose and tax fold away');
card.l.click({target:{closest:()=>({dataset:{a:'more'}})}});ok(/Tax the dock/.test(card.innerHTML)&&/Expose Tidewrack/.test(card.innerHTML),'card: other answers reachable');
card.l.click({target:{closest:()=>({dataset:{a:'set',m:'tax'}})}});ok(C.mode()==='tax'&&/dock fee/.test(card.innerHTML),'card: choosing tax sets it and says so in a status line');
card.l.click({target:{closest:()=>({dataset:{a:'tell'}})}});ok(player===125,'card: tell button works');
let esc=0;card.l.keydown({key:'Escape',stopPropagation(){esc=1}});ok(card.hidden&&esc&&__f===1,'card: Esc closes, focus returns');
// royal card
world();C.reset();royal=true;const rc=C.open();ok(/The Crown's tithe/.test(rc.innerHTML)&&/Petitions/.test(rc.innerHTML)&&/Put it off/.test(rc.innerHTML)&&/Expose Tidewrack/.test(rc.innerHTML),'royal card: tithe, petitions with always-available Put it off, cove raid shown');
rc.l.click({target:{closest:()=>({dataset:{a:'tax',m:'light'}})}});ok(C.S.tax==='light','royal card: tax button works');
royal=false;C.reset();const nc=C.open();ok(!/Crown's tithe/.test(nc.innerHTML),'card without the royal Court shows no tithe or petitions');C.close();
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0)
