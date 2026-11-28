// ---------- money and class economy (Simulation Core Spec v1.2, section 10A; every number is a tuning guess) ----------
// Integer tenth-drips (td). 1 drip = 10 td, 1 shell = 10 drips, 1 ring = 100 drips. Coin is conserved: only the
// valves (reading fees, pilgrims, imports and remittance, relief mint) change the total, and ecCheck() verifies it.
var EC=null;
let EC_FEE=3;const DR=10,fmtC=td=>{if(QO&&QO.money==='drips')return(td<0?'owing ':'')+Math.round(Math.abs(td)/DR)+' dr';const d=Math.round(td/DR),neg=d<0,a=Math.abs(d),r=a/100|0,s=(a%100)/10|0,p=a%10,o=[];if(r)o.push(r+' ring'+(r>1?'s':''));if(s)o.push(s+' shell'+(s>1?'s':''));if(p||!o.length)o.push(p+' drip'+(p!==1?'s':''));return(neg?'owing ':'')+o.join(' ')};
const BAND={paver:6,porter:6,cutter:6,farmer:6,quarrier:7,sawyer:8,baker:8,mason:9,builder:9,warden:8,scholar:10,seer:14,ruler:20,queen:120};
const STN={paver:1,porter:1,cutter:1,farmer:1,quarrier:1,common:1,sawyer:2,baker:2,mason:2,builder:2,warden:3,scholar:3,merchant:3,artisan:3,seer:4,ruler:5,queen:5,guide:3};
const TITHE=[0,.05,.06,.10,.15,.15],RENT=[0,1,1,2,4,0],CAP=[0,90,120,300,800,3000];
const BASEP={loaf:1,brick:.3,beam:.5,rough:.6,oil:3};
const jobOf=a=>a.job||(a.cls==='worker'?'builder':a.cls),stOf=a=>a.kid?0:STN[jobOf(a)]||1;
function purse(n,v){return{n,v:Math.round(v*DR)}}
function ecInit(){if(EC)return;EC={total:0,minted:0,sunk:0,day:-1,paid:-1,wi:1,led:[],P:{loaf:1,brick:.3,beam:.5},iou:{},
 chest:purse('Crown Chest',0),hearth:purse('Hearth Fund',900),tower:purse('Tower Fund',300),granary:purse('Granary Reserve',300),
 till:{quarry:purse('Quarry till',260),yard:purse("Mason's yard till",420),sawpit:purse('Sawpit till',300),bakery:purse('Daily Loaf till',380)},
 shops:{},player:purse('Your purse',30)};
 for(const a of agents){const s=stOf(a);a.coin=Math.round([10,30,50,120,300,1200][s]*DR*(a.cls==='queen'?2.5:1));a.stn=s}
 for(const S of DLG.shops||[])EC.shops[S.id]=purse(S.name,120);
 EC.chest.v=2000*DR;EC.total=ecSum()}
function ecSum(){let t=EC.chest.v+EC.hearth.v+EC.tower.v+EC.granary.v+EC.player.v;for(const k in EC.till)t+=EC.till[k].v;for(const k in EC.shops)t+=EC.shops[k].v;for(const a of agents)t+=a.coin||0;return t}
// a purse is {v} or an agent (coin field)
const gv=p=>p.v!==undefined?p.v:(p.coin||0),sv=(p,v)=>{if(p.v!==undefined)p.v=v;else p.coin=v};
function pay(from,to,td,why,neg){td=Math.round(td);if(td<=0)return 0;const have=gv(from);if(!neg)td=Math.min(td,Math.max(0,have));if(td<=0)return 0;sv(from,have-td);sv(to,gv(to)+td);
 if(from===EC.player||to===EC.player){const P=EC.pl||(EC.pl=[]),o=from===EC.player?to:from;P.push({d:day,v:from===EC.player?-td:td,why:why||'transfer',who:o.n||o.name||'someone'});if(P.length>80)P.shift()}
 if(why&&(from===EC.player||to===EC.player||td>=500))EC.led.push(`Day ${day}: ${from.n||from.name} paid ${to.n||to.name} ${fmtC(td)} (${why})`);if(EC.led.length>40)EC.led.shift();return td}
function mint(to,td,why){td=Math.round(td);sv(to,gv(to)+td);EC.minted+=td;EC.led.push(`Day ${day}: ${why}, ${fmtC(td)}`)}
function sink(from,td){td=Math.min(Math.round(td),Math.max(0,gv(from)));sv(from,gv(from)-td);EC.sunk+=td;return td}
const ecCourt=j=>(j==='queen'||j==='ruler')&&agents.length<300;
function ecPayroll(){let s=0;for(const a of agents){const j=jobOf(a);if(['warden','scholar','seer','ruler','queen'].includes(j)&&!ecCourt(j))s+=BAND[j]}return s}
// the Tower Fund pays for the Great Diviner Tower only; houses, halls and domes are the Hearth Fund's (spec 10A works budget)
const ecClient=L=>L&&L.kind==='great'?EC.tower:EC.hearth;
function ecPayer(a){const j=jobOf(a);if(j==='quarrier')return EC.till.quarry;if(j==='mason')return EC.till.yard;if(j==='cutter'||j==='sawyer')return EC.till.sawpit;if(j==='farmer'||j==='baker')return EC.till.bakery;
 if(j==='porter')return EC.hearth;if(j==='builder')return a.lot?ecClient(a.lot):EC.chest;if(BAND[j]&&j!=='merchant'&&j!=='artisan')return EC.chest;return null}
// materials delivered to a site are bought from the yard or sawpit at the current price; a short client pays by IOU (the balance goes negative)
function ecDeliver(L,res,n){if(res==='ashlar'&&ND)ND.ash+=n;if(!EC)return;const b=res==='ashlar',p=b?EC.P.brick:EC.P.beam;pay(ecClient(L),b?EC.till.yard:EC.till.sawpit,n*p*DR,b?'bricks':'beams',1)}
function ecMade(k,n){if(!EC)return;if(k==='rough')pay(EC.till.yard,EC.till.quarry,n*BASEP.rough*.7*DR,'rough stone',1)}
// funded admission (10A.6): a new site opens only if the Hearth Fund can pay about two days of a crew and its bricks
const ecMaxLots=()=>Math.min(hmSites(),20,1+Math.floor(agents.filter(a=>a.cls==='worker').length/8));
const ecCanFund=()=>!EC||(EC.hearth.v>2*(4*BAND.builder+2*BAND.porter+600*EC.P.brick)*DR&&!(typeof FISCAL!=='undefined'&&FISCAL.paused()));
function ecPrices(){const pop=agents.length,cover={loaf:ST.bread/Math.max(1,pop*2),brick:ST.ashlar/2400,beam:ST.beam/120};
 for(const k in cover){const m=clamp(Math.pow(Math.max(.05,cover[k]),-.35),.75,1.5),tgt=BASEP[k]*m*(typeof FISCAL!=='undefined'?FISCAL.priceMul(k):1)*(k==='loaf'?((window.__SETB&&__SETB.mods?__SETB.mods():{}).priceMul||1):1),p=EC.P[k];EC.P[k]=+clamp(tgt,p*.96,p*1.04).toFixed(3)}EC.P.loaf=clamp(EC.P.loaf,.75,2.4)}
const flowF=()=>[.6,1,1.4,1.6][step(omen.f)];
function payday(){const pop=agents.length,shops=Object.values(EC.shops);let wages=0,fees=0,tithe=0,rent=0;if(typeof FISCAL!=='undefined')FISCAL.prepare(agents.filter(a=>!a.kid&&a.cls!=='common'&&a.cls!=='guide'),jobOf);
 // valve 1: readings sold to the lowlands (FEE_BASE scaled to this town's size; tuning guess)
 const seers=agents.filter(a=>a.cls==='seer'),fee=Math.round(EC_FEE*pop*flowF()*DR);mint(EC.chest,fee*.7,'Reading fees from the lowlands');fees=fee;
 for(const s of seers)mint(s,fee*.3/Math.max(1,seers.length),'');EC.led.pop();
 // valve 2: pilgrims pay the gate toll and spend at the stalls
 const pil=Math.round(.15*pop*(step(omen.f)===0?.8:step(omen.f)===3?.7:1)*(1+Math.min(30,.08*built)/40));mint(EC.chest,pil*2*DR,'Gate tolls');for(let i=0;i<pil;i++)mint(pick(shops),15*DR*(.7+Math.random()*.6),'');EC.pil=pil;
 // wages at 17:00, with tithe and rent taken at the same time; a short payer pays by IOU, never skipping a wage
 for(const a of agents){if(a.kid||a.cls==='common'||a.cls==='guide')continue;const j=jobOf(a);let P=ecPayer(a),w=0;a.dsp=0;if(ecCourt(j))continue;if(j==='builder'&&!a.lot)P=EC.chest;
  if(P){w=(BAND[j]||0)*EC.wi*(j==='builder'&&!a.lot?.25:1)*DR*(typeof FISCAL!=='undefined'?FISCAL.wageMul(a,j):1)*((window.__SETB&&__SETB.mods?__SETB.mods():{}).wageMul||1);if(j==='builder'&&a.lot&&a.lot.placed/a.lot.ps.length>.45)w+=DR;pay(P,a,w,'',1)}
  else if(a.shop||j==='merchant'||j==='artisan'){const S=a.shop?EC.shops[a.shop.id]:pick(shops),take=gv(S);w=clamp(take*.5,5*DR,30*DR);pay(S,a,w,'');sink(S,take*.4);pay(S,EC.chest,take*.1,'')}
  wages+=w;const t=pay(a,EC.chest,w*TITHE[a.stn||1]);tithe+=t;const rr=pay(a,EC.hearth,RENT[a.stn||1]*DR);rent+=rr;a.dsp=w-t-rr}
 // bread: two loaves a day at the counter; the alms loaf covers anyone who cannot pay (L19)
 let alms=0;for(const a of agents){const c=2*EC.P.loaf*DR;if(gv(a)>=c){pay(a,EC.till.bakery,c);a.dsp=(a.dsp||0)-c}else alms++}
 // spending: a share of what is left goes to the shops; purse caps force spending above the cap (L13)
 for(const a of agents){if(a.kid)continue;const v=gv(a),p=.35+.3*clamp((v/DR-30)/60,0,1),cap=CAP[a.stn||1]*DR;let s=Math.max(0,a.dsp||0)*p;if(v>cap)s+=(v-cap)*.05;s=Math.min(s,v);if(s>DR)pay(a,pick(shops),s)}
 // valve 3: imports and the Court's tribute leave the city; the Crown remits 3 percent of its income
 sink(EC.chest,(fee*.7+tithe)*.03);
 // works budget (L14, L15): a fifth of the Chest above an 8-day Reserve goes to houses and the Tower; the Tower never gets less than its floor
 const pr=ecPayroll()*DR,res=4*pr,wb=Math.max(0,(EC.chest.v-res)*.35);// until ground is broken for the Great Diviner Tower its share goes to houses instead of sitting idle (hamlet tuning)
 {const fl=3*(4*BAND.builder+2*BAND.porter+600*EC.P.brick)*DR;if(EC.hearth.v<fl&&EC.chest.v>pr)pay(EC.chest,EC.hearth,Math.min(fl-EC.hearth.v,(EC.chest.v-pr)*.5),'Hearth float')}  // audit S2: the Hearth never sits in a dead zone while the Chest has coin
 const twr=lots.some(l=>l.kind==='great');pay(EC.chest,EC.hearth,wb*(twr?.6:1),'');if(twr)pay(EC.chest,EC.tower,Math.max(wb*.4,250*Math.min(1,pop/300)*DR),'Tower Fund floor');
 // the food and stone chains: a till holding far more than it needs returns the surplus to the Crown as dues; a till in debt is lent to at 0 percent (L20)
 for(const k in EC.till){const T=EC.till[k];if(T.v>800*DR)pay(T,EC.chest,(T.v-800*DR)*.25,'');if(T.v<0)pay(EC.chest,T,-T.v,'Crown loan to the '+T.n)}
 // (spec: the Crown lends only to the food and stone tills; a fund in debt simply waits)
 // valve 4: relief below three days of payroll, capped at 1 percent of all coin; Jubilee above sixteen
 if(EC.chest.v<3*pr)mint(EC.chest,Math.min(3*pr-EC.chest.v,ecSum()*.01),'Relief minted by the Crown');
 if(EC.chest.v>16*pr){const j=(EC.chest.v-16*pr)*.1,ad=agents.filter(a=>!a.kid);for(const a of ad)pay(EC.chest,a,j/ad.length,'');if(!fast)log(`Day ${day}: a Jubilee. The Crown hands out festival bread and coin.`)}
 EC.last={wages,fees,tithe,rent,alms,pil};ecPrices();
 // the Steward's Review every 7 days moves wages toward the bread price, 3 percent a step at most
 if(day%7===0){EC.wi=clamp(EC.wi+clamp((EC.P.loaf-EC.wi)/2,-.03,.03),.9,1.3);if(!fast)log(`Day ${day}: the Steward's Review sets wages at ${Math.round(EC.wi*100)} percent.`)}
 if(!fast)log(`Day ${day}, payday: ${fmtC(wages)} paid in wages. Bread costs ${fmtC(EC.P.loaf*DR)} a loaf.`+(alms?` ${alms} ate the alms loaf.`:''));ecCheck()}
function ecCheck(){const s=ecSum(),want=EC.total+EC.minted-EC.sunk;if(Math.abs(s-want)>2)console.warn('coin not conserved',s,want)}
function ecTick(){if(!EC){if(lots.seeded)ecInit();return}for(const a of agents)if(a.coin==null){a.coin=0;a.stn=stOf(a);mint(a,(a.kid?5:25)*DR,'');EC.led.pop()}if(EC.paid!==day&&dayF>=.708){EC.paid=day;payday()}}
function ecHud(){if(!EC)return'';return`Purse ${fmtC(EC.player.v)} · bread ${fmtC(EC.P.loaf*DR)} · Crown Chest ${fmtC(EC.chest.v)}`}
function ecLedger(){if(!EC)return'';const l=EC.last||{};return` Treasury: Crown Chest ${fmtC(EC.chest.v)}, Hearth Fund ${fmtC(EC.hearth.v)}, Tower Fund ${fmtC(EC.tower.v)}. Wages at ${Math.round(EC.wi*100)} percent. Last payday: ${fmtC(l.wages||0)} in wages, ${fmtC(l.fees||0)} in reading fees, ${l.pil||0} pilgrims. Bricks ${fmtC(EC.P.brick*10*DR)} a hod, beams ${fmtC(EC.P.beam*DR)}, bread ${fmtC(EC.P.loaf*DR)}.`+(EC.led.length?' Recent: '+EC.led.slice(-3).join(' '):'')}
// shop goods: tier prices from Currency and Barter (T1 1 to 5, T2 10 to 20, T3 40 to 80 drips), fixed per good by a hash, moved by the seller's margin
const hsh=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
function goodPrice(S,i,g){if(S.id==='SHP-01'&&/bread|loaf/i.test(g))return EC.P.loaf*DR;const h=hsh(S.id+g),t=i<4?0:i<6?1:2,b=[[1,5],[10,20],[40,80]][t];let p=b[0]+h%(b[1]-b[0]+1);if(/oil/i.test(g))p=step(omen.f)===3?5:3;return Math.round(p*DR*1.08*(typeof FISCAL!=='undefined'?FISCAL.priceMul(g):1))}
const INV={};
function buy(S,i){const g=S.stock[i][0],p=Math.round(goodPrice(S,i,g)*(S.disc?.9:1));if(EC.player.v<p)return`You count your coin. ${fmtC(EC.player.v)} is not enough for the ${g.toLowerCase()} at ${fmtC(p)}.`;
 pay(EC.player,EC.shops[S.id],p,g);INV[g]=(INV[g]||0)+1;S.disc=0;tone(988,.25,.08);return`You buy the ${g.toLowerCase()} for ${fmtC(p)}. Purse: ${fmtC(EC.player.v)}.`}
