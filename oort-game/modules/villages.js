// villages.js: a few visitable villages near the city (not rival cities). The player can walk to them, meet people, trade, take orders.
// World is generated from the seed (hash of WORLD_SEED and a stable village id, own streams per purpose), never from day numbers or Math.random.
// Only dynamic state is saved (stock, purse float, bond, found flag, orders, pack), so saves stay small and a new seed makes new villages.
// Pure sim (node-testable) + a draw layer that needs THREE (VIL.view) + game wiring at the bottom (skipped under node).
// Money is in tenth-drips through ctx.pay (the economy's pay with its conservation check); module prices are in drips (cfg.dr = tenth-drips per drip).
const VIL=(function(){
'use strict';
const cfg={on:1,count:[3,5],rMin:230,rMax:520,minSep:170,pad:14,dr:10,pack:16,packCart:34,margin:.25,buyBack:.82,mood:.06,bondMax:100,
 R_BUILD:560,R_DROP:760,R_NEAR:170,R_PEOPLE:150,R_FOUND:110,maxNear:2,dim:.74,nameMax:14};
const S={seed:20261126,ctx:null,list:[],by:{},st:{},pack:{},day:0,shock:[],stat:{trades:0,orders:0,found:0}};
const strH=s=>{s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const hsh=(...a)=>{let h=2166136261;for(const x of a){h^=typeof x==='string'?strH(x):x|0;h=Math.imul(h^h>>>15,2246822519);h^=h>>>13}h=Math.imul(h^h>>>16,3266489917);h^=h>>>15;return(h>>>0)/4294967296};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),pick=(arr,r)=>arr[Math.min(arr.length-1,r*arr.length|0)];
// ---------- catalogue (base prices in drips; ctx.base(g) overrides so the market thread stays the one price source) ----------
const GOODS={barley:['Barley',4],flour:['Flour',6],wool:['Wool',9],cheese:['Cheese',12],honey:['Honey',18],salt_fish:['Salt fish',8],salt:['Salt',10],rope:['Rope',7],
 cypress_plank:['Cypress plank',4],resin:['Pine resin',9],charcoal:['Charcoal',6],iron_ore:['Iron ore',14],clay:['Clay',5],cut_stone:['Cut stone',8],herbs:['Dried herbs',10],
 wine:['Hillside wine',22],pelts:['Pelts',16],amber:['Amber',40],bread:['Bread',3],cloth:['Cloth',14],iron_tools:['Iron tools',30],lamp_oil:['Lamp oil',4],ale:['Ale',6],nails:['Nails',5]};
// kind: name, size range (cottages), exports [good, rate per dawn, cap], rare (seasonal), imports (what the village lacks), season multipliers (spring..winter), roof, wall colours
const KINDS={
 farm:{n:'Farming village',size:[7,11],ex:[['barley',3,14],['wool',2,10],['cheese',1.2,8]],rare:'honey',im:['iron_tools','salt','cloth','lamp_oil'],sm:[.7,1,1.6,.3],roof:0xb59a55,wall:[0xcdb892,0xbfa67d,0xd6c6a0],work:'fields'},
 fishing:{n:'Fishing hamlet',size:[5,8],ex:[['salt_fish',3,14],['salt',1.5,10],['rope',1,8]],rare:'amber',im:['barley','flour','iron_tools','ale'],sm:[1,1.2,1,.6],roof:0x4a4036,wall:[0x8a7a62,0x7d6f5a,0x948468],work:'landing'},
 wood:{n:'Woodcutters\' hamlet',size:[5,8],ex:[['cypress_plank',2.5,16],['resin',1.2,8],['charcoal',2,12]],rare:'pelts',im:['bread','cheese','cloth','ale'],sm:[1,1,1,.8],roof:0x7a6a45,wall:[0x8a6a45,0x7c5e3c,0x96774e],work:'yard'},
 mining:{n:'Quarry village',size:[6,9],ex:[['iron_ore',1.6,10],['cut_stone',2,12],['clay',2,10]],rare:'amber',im:['bread','barley','wool','lamp_oil'],sm:[.8,1,1,.5],roof:0x5a5f66,wall:[0x9a9690,0x8c8883,0xa6a29b],work:'adit'},
 crossroads:{n:'Crossroads village',size:[6,10],ex:[['herbs',1.5,10],['wine',.8,6],['flour',2,12]],rare:'honey',im:['iron_tools','cut_stone','salt','cloth'],sm:[.9,1,1.3,.5],roof:0x9a5a3a,wall:[0xd2c4a6,0xc4b48f,0xdacdb0],work:'fields'}};
const KORDER=['farm','fishing','wood','mining','crossroads'];
const SYL=[['Ash','Bram','Cal','Dun','Elm','Fen','Gal','Hol','Ire','Kes','Lin','Mar','Nor','Oak','Pen','Rav','Sed','Tam','Wen','Yar'],['ley','by','wick','ford','stead','holm','combe','field','ridge','mere','dale','thorpe','wood','haven','moor','brook']];
const FIRST=['Ansel','Brenna','Corin','Dena','Edric','Faye','Garrow','Hana','Isolde','Jory','Kell','Lyra','Marek','Nessa','Orrin','Pell','Quill','Rhea','Sorrel','Tobin','Una','Vale','Wynn','Yeva'];
const LAST=['Marsh','Tallow','Reed','Underhill','Cartwright','Fenner','Millward','Thatcher','Weir','Barrow','Hollin','Sedge','Rowan','Fletcher','Coombs','Pike'];
const ROLE={farm:['farmer','shepherd','dairy hand','beekeeper'],fishing:['fisher','net-mender','salter','boat-builder'],wood:['feller','charcoal burner','sawyer','resin tapper'],mining:['quarrier','hauler','smith\'s hand','stone-cutter'],crossroads:['innkeeper\'s hand','carter','herbalist','vintner']};
// ---------- terrain sampling through ctx; mock-friendly. ctx.sample(x,z) -> {land,h,wet,coast,tree}  (all optional but land/h) ----------
const smp=(x,z)=>{const c=S.ctx&&S.ctx.sample?S.ctx.sample(x,z):null;return c||{land:1,h:S.ctx&&S.ctx.height?S.ctx.height(x,z):0,wet:0,coast:0,tree:0}};
const hgt=(x,z)=>S.ctx&&S.ctx.height?S.ctx.height(x,z):smp(x,z).h||0;
function flat(x,z,r){let lo=1e9,hi=-1e9,wet=0,coast=0,tree=0,land=1;for(const[dx,dz]of[[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,-r*.7]]){const s=smp(x+dx,z+dz);if(!s.land)land=0;const h=s.h||0;if(h<lo)lo=h;if(h>hi)hi=h;wet+=s.wet?1:0;coast+=s.coast?1:0;tree+=s.tree?1:0}
 return{land,slope:(hi-lo)/(2*r),h:hgt(x,z),wet:wet/7,coast:coast/7,tree:tree/7}}
function siteOf(i,N,taken){const c=S.ctx&&S.ctx.center?S.ctx.center():{x:0,z:-66};const a0=hsh(S.seed,'vil.ang')*6.2832;let best=null;
 for(let k=0;k<72;k++){const a=a0+i*6.2832/N+(hsh(S.seed,'vil.aj',i,k)-.5)*(.35+k/72*1.9),r=cfg.rMin+(cfg.rMax-cfg.rMin)*hsh(S.seed,'vil.r',i,k),x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;
  if(S.ctx&&S.ctx.reject&&S.ctx.reject(x,z))continue;let near=0;for(const t of taken)if(Math.hypot(t.x-x,t.z-z)<cfg.minSep)near=1;if(near)continue;
  const f=flat(x,z,cfg.pad);if(!f.land)continue;const score=-f.slope*5+f.wet*.5+f.coast*.8+(hsh(S.seed,'vil.sj',i,k)-.5)*.25;if(!best||score>best.score)best={x,z,f,score}}
 return best}
function kindFor(f,i,used){const pref=[];if(f.coast>.2)pref.push('fishing');if(f.slope>.14)pref.push('mining');if(f.tree>.3)pref.push('wood');if(f.wet>.2)pref.push('farm');pref.push('crossroads','farm');
 for(const k of pref)if(!used.has(k))return k;return KORDER[(hsh(S.seed,'vil.k',i)*5|0)%5]}
function nameFor(i,seed2){const r=k=>hsh(S.seed,'vil.nm',i,seed2|0,k);return pick(SYL[0],r(1))+pick(SYL[1],r(2))}
// ---------- one village: layout, people, work spots ----------
function layout(v){const st=KINDS[v.kind],R=k=>hsh(S.seed,v.id,'lay',k);const n=st.size[0]+(R('n')*(st.size[1]-st.size[0]+1)|0);
 const dir=R('dir')*6.2832,dx=Math.cos(dir),dz=Math.sin(dir),px=-dz,pz=dx,len=34+n*3,amp=3+R('amp')*5,ph=R('ph')*6.2832;
 const lane=[];for(let t=0;t<=10;t++){const u=t/10-.5,o=Math.sin(u*3.2+ph)*amp;lane.push([v.x+dx*u*len+px*o,v.z+dz*u*len+pz*o])}
 const green={x:lane[5][0],z:lane[5][1],yaw:0,d:0};const houses=[];
 for(let k=0;k<n*3&&houses.length<n;k++){const u=(R('hu'+k)),li=u*10,i0=Math.min(9,li|0),f=li-i0,lx=lane[i0][0]+(lane[i0+1][0]-lane[i0][0])*f,lz=lane[i0][1]+(lane[i0+1][1]-lane[i0][1])*f;
  const side=R('hs'+k)<.5?-1:1,off=5+R('ho'+k)*4,x=lx+px*off*side,z=lz+pz*off*side;if(Math.hypot(x-green.x,z-green.z)<7)continue;
  let ok=1;for(const h of houses)if(Math.hypot(h.x-x,h.z-z)<8.5)ok=0;if(!ok)continue;
  const w=3.6+R('hw'+k)*2.2,d=3.4+R('hd'+k)*1.8,hh=2.3+R('hh'+k)*.6,sp=smp(x,z);if(!sp.land)continue;
  houses.push({x,z,y:hgt(x,z),w,d,h:hh,yaw:Math.atan2(lx-x,lz-z)+(R('hj'+k)-.5)*.3,wall:pick(st.wall,R('hc'+k)),big:R('hb'+k)<.2?1:0,door:[lx-px*0,lz]})}
 const stall={x:green.x+px*4,z:green.z+pz*4,yaw:Math.atan2(-px,-pz)},well={x:green.x,z:green.z};stall.y=hgt(stall.x,stall.z);well.y=hgt(well.x,well.z);
 const work=[];const kw=st.work;if(kw==='fields'){for(let k=0;k<3;k++){const a=dir+1.57+(k-1)*.9,r=24+R('fr'+k)*10;work.push({x:v.x+Math.cos(a)*r,z:v.z+Math.sin(a)*r,t:'field',w:16,d:11,yaw:a})}}
 else if(kw==='landing'){const a=dir+1.57*(R('side')<.5?1:-1);work.push({x:v.x+Math.cos(a)*30,z:v.z+Math.sin(a)*30,t:'landing',yaw:a},{x:v.x+Math.cos(a)*24,z:v.z+Math.sin(a)*24+4,t:'racks',yaw:a})}
 else if(kw==='yard'){const a=dir+1.57;work.push({x:v.x+Math.cos(a)*26,z:v.z+Math.sin(a)*26,t:'yard',yaw:a},{x:v.x+Math.cos(a)*34,z:v.z+Math.sin(a)*34,t:'logs',yaw:a})}
 else{const a=dir+1.57;work.push({x:v.x+Math.cos(a)*30,z:v.z+Math.sin(a)*30,t:'adit',yaw:a},{x:v.x+Math.cos(a)*24,z:v.z+Math.sin(a)*24,t:'heap',yaw:a})}
 for(const w of work)w.y=hgt(w.x,w.z);return{houses,lane,green,stall,well,work,dir}}
// a home or the green as a point with a facing: houses have x,z,yaw,d; the green has no facing, so it gets yaw 0 and d 0
function peopleOf(v){const out=[],roles=ROLE[v.kind];let n=0;const R=(k,j)=>hsh(S.seed,v.id,'ppl',k,j);
 const mk=(home,role,keeper)=>{const j=n++;const w=v.work[j%Math.max(1,v.work.length)]||v.green;return{id:'vil:'+v.id+':'+j,name:pick(FIRST,R('f',j))+' '+pick(LAST,R('l',j)),role,keeper:keeper?1:0,home:v.houses.length?v.houses[home%v.houses.length]:v.green,work:w,tint:(R('c',j)*0xffffff|0)&0xffffff,ph:R('p',j)*6.28,hue:R('h',j),age:R('a',j)<.18?'elder':R('a',j)>.82?'child':'adult'}};
 out.push(mk(0,'keeper',1));for(let k=0;k<v.houses.length&&out.length<14;k++){const m=1+(R('m',k)*2.2|0);for(let q=0;q<m&&out.length<14;q++)out.push(mk(k,pick(roles,R('r',out.length)),0))}return out}
function track(v){const c=S.ctx&&S.ctx.center?S.ctx.center():{x:0,z:-66},pts=[],ER=S.ctx&&S.ctx.cityEdge?S.ctx.cityEdge:110;
 const d=Math.hypot(v.x-c.x,v.z-c.z),ux=(v.x-c.x)/d,uz=(v.z-c.z)/d,sx=c.x+ux*ER,sz=c.z+uz*ER,L=d-ER,n=Math.max(4,L/30|0);
 for(let k=0;k<=n;k++){const t=k/n,w=Math.sin(t*3.14159)*(10+8*hsh(S.seed,v.id,'trk',1))*Math.sin(t*5+hsh(S.seed,v.id,'trk',2)*6);pts.push([sx+ux*L*t-uz*w,sz+uz*L*t+ux*w])}return pts}
// ---------- init (deterministic from seed) ----------
function init(seed,ctx){S.seed=seed|0;S.ctx=ctx||S.ctx;S.list=[];S.by={};const N=cfg.count[0]+(hsh(S.seed,'vil.n')*(cfg.count[1]-cfg.count[0]+1)|0),used=new Set(),taken=[];
 for(let i=0;i<N;i++){const s=siteOf(i,N,taken);if(!s)continue;const kind=kindFor(s.f,i,used);used.add(kind);const id='v'+i+'_'+(strH(S.seed+':'+i)%46656).toString(36);
  const v={id,i,x:s.x,z:s.z,y:s.f.h,kind,name:nameFor(i,0),dist:0};taken.push(v);const L=layout(v);Object.assign(v,L);v.people=peopleOf(v);v.track=track(v);
  const c=S.ctx&&S.ctx.center?S.ctx.center():{x:0,z:-66};v.dist=Math.hypot(v.x-c.x,v.z-c.z);
  v.culture=(typeof SETTLE!=='undefined'&&SETTLE&&SETTLE.cultureOfVillage)?SETTLE.cultureOfVillage(id):null;v.exportsK=KINDS[kind].ex.map(e=>e[0]);v.rare=KINDS[kind].rare;v.imports=KINDS[kind].im.slice();v.k=KINDS[kind];
  S.list.push(v);S.by[id]=v;if(!S.st[id]||S.st[id].seed!==S.seed)S.st[id]=fresh(v)}
 for(const id of Object.keys(S.st))if(!S.by[id])delete S.st[id];return S.list}
function fresh(v){const st={seed:S.seed,stock:{},fl:900,vi:0,bond:0,found:0,rumour:0,wc:0,wants:[],last:-1,glut:{}};for(const e of v.k.ex)st.stock[e[0]]=Math.round(e[2]*.6);st.stock[v.rare]=0;
 for(let s=0;s<2;s++)st.wants.push(mkWant(v,st,s));return st}
function mkWant(v,st,slot){const g=pick(v.imports,hsh(S.seed,v.id,'want',slot,st.wc|0)),n=2+(hsh(S.seed,v.id,'wn',slot,st.wc|0)*5|0);st.wc=(st.wc|0)+1;return{g,n,got:0,bonus:1.25+hsh(S.seed,v.id,'wb',slot,st.wc)*.3,age:0,life:7+(hsh(S.seed,v.id,'wl',slot,st.wc)*6|0)}}
// ---------- prices and trade ----------
const base=g=>S.ctx&&S.ctx.base?S.ctx.base(g):GOODS[g]?GOODS[g][1]:6;
const goodName=g=>GOODS[g]?GOODS[g][0]:g;
const season=()=>S.ctx&&S.ctx.season?S.ctx.season()|0:0,hour=()=>S.ctx&&S.ctx.hour?S.ctx.hour():12;
function shockMul(g){let m=1;for(const s of S.shock)if(!s.g||s.g===g)m*=s.m;return m}
function mood(v){return 1+(hsh(S.seed,v.id,'mood',S.day)-.5)*2*cfg.mood}
function bondDisc(id){return 1-Math.min(.08,(S.st[id].bond||0)/cfg.bondMax*.08)}
// what the village sells: stock, price scales up as its stock runs low
function sellPrice(v,g){const st=S.st[v.id],cap=(v.k.ex.find(e=>e[0]===g)||[0,0,8])[2],f=1-clamp((st.stock[g]||0)/cap,0,1);
 return Math.max(1,Math.round(base(g)*(1+cfg.margin)*(.85+.45*f)*mood(v)*bondDisc(v.id)*shockMul(g)*(g===v.rare?1.4:1)*(.85+.3*hsh(S.seed,v.id,'pm',g))))}
// what the village pays for a good it wants (needs scale with how long it has gone without)
function buyPrice(v,g){const st=S.st[v.id],f=1+.25*clamp(1-(st.glut[g]||0)/8,0,1);return Math.max(1,Math.round(base(g)*cfg.buyBack*f*mood(v)*shockMul(g)*(.9+.2*hsh(S.seed,v.id,'bp',g))))}
function quote(id){const v=S.by[id],st=S.st[id];if(!v)return null;const sell=[],buy=[];
 for(const g of [...v.exportsK,v.rare]){const n=st.stock[g]|0;if(n>0)sell.push({g,name:goodName(g),price:sellPrice(v,g),stock:n})}
 for(const g of v.imports){const room=Math.max(0,6-(st.glut[g]|0));buy.push({g,name:goodName(g),price:buyPrice(v,g),room,want:st.wants.some(w=>w.g===g&&w.got<w.n)})}
 return{id,name:v.name,float:st.fl,sell,buy,wants:st.wants.map(w=>({g:w.g,name:goodName(w.g),n:w.n,got:w.got,bonus:+w.bonus.toFixed(2)})),bond:st.bond|0}}
const capacity=()=>S.ctx&&S.ctx.cap?S.ctx.cap(cfg.pack,cfg.packCart):cfg.pack;
const packCount=()=>{let n=0;for(const g in S.pack)n+=S.pack[g];return n};
function buy(id,g,n,payer,purse){const v=S.by[id],st=S.st[id];n=n|0;if(!v||n<1)return{ok:0,why:'bad'};if(!((st.stock[g]|0)>=n))return{ok:0,why:'stock'};if(packCount()+n>capacity())return{ok:0,why:'pack'};
 const p=sellPrice(v,g)*n;if(S.ctx&&S.ctx.have&&S.ctx.have(payer)<p*cfg.dr)return{ok:0,why:'coin',price:p};
 const paid=S.ctx&&S.ctx.pay?S.ctx.pay(payer,purse||v.purse,p*cfg.dr,'bought '+goodName(g)+' in '+v.name):p*cfg.dr;if(paid<p*cfg.dr)return{ok:0,why:'coin',price:p};
 st.stock[g]-=n;S.pack[g]=(S.pack[g]|0)+n;bond(id,.4*n);S.stat.trades++;emit('village.trade',{id,g,n,price:p,dir:'buy'});return{ok:1,price:p,n}}
function sell(id,g,n,payee,purse){const v=S.by[id],st=S.st[id];n=n|0;if(!v||n<1||!v.imports.includes(g))return{ok:0,why:'bad'};if((S.pack[g]|0)<n)return{ok:0,why:'pack'};
 const room=Math.max(0,6-(st.glut[g]|0));n=Math.min(n,room);if(n<1)return{ok:0,why:'glut'};
 let tot=0,fl=st.fl,wantBonus=0;for(let k=0;k<n;k++){let p=buyPrice(v,g);const w=st.wants.find(w=>w.g===g&&w.got<w.n);if(w){p=Math.round(p*w.bonus);w.got++;wantBonus++}tot+=p;st.glut[g]=(st.glut[g]|0)+1}
 const ask=tot*cfg.dr,paid=S.ctx&&S.ctx.pay?S.ctx.pay(purse||v.purse,payee,Math.min(ask,Math.max(0,fl*cfg.dr/1)),'sold '+goodName(g)+' to '+v.name,0):ask;const got=Math.round(paid/cfg.dr);
 S.pack[g]-=n;if(!S.pack[g])delete S.pack[g];st.fl=Math.max(0,st.fl-got);bond(id,.5*n+wantBonus*1.5);S.stat.trades++;if(wantBonus)S.stat.orders+=wantBonus;
 st.wants.forEach((w,s)=>{if(w.got>=w.n){emit('village.order.done',{id,g:w.g,n:w.n});bond(id,6);st.wants[s]=mkWant(v,st,s);emit('rep.change',{why:'promise_kept',mag:1})}});
 emit('village.trade',{id,g,n,price:got,dir:'sell'});return{ok:1,price:got,n,short:got<tot?tot-got:0}}
function bond(id,m){const st=S.st[id];if(st)st.bond=clamp((st.bond||0)+m,0,cfg.bondMax)}
function take(id,g,n){const st=S.st[id];n=Math.min(n|0,st&&st.stock[g]|0);if(n>0)st.stock[g]-=n;return n|0}   // caravans buy surplus: no coin here, the caravan thread pays through the economy
function shock(g,m,days,why){S.shock.push({g:g||null,m,left:days|0,why:why||''});cause('village','price',(g?goodName(g):'Goods')+' '+(m>1?'dearer':'cheaper')+' in the villages'+(why?' ('+why+')':''))}
function emit(t,d){try{if(S.ctx&&S.ctx.emit)S.ctx.emit(t,d)}catch(e){}}
function cause(sys,kind,text,ref){try{const c={sys,kind,text,ref};if(S.ctx&&S.ctx.cause)S.ctx.cause(c)}catch(e){}}
// ---------- dawn: restock, seasons, orders age, float top-up ----------
function dawn(day){S.day=day==null?S.day+1:day;const sea=season();for(let k=S.shock.length-1;k>=0;k--){if(--S.shock[k].left<=0)S.shock.splice(k,1)}
 for(const v of S.list){const st=S.st[v.id];const bad=S.ctx&&S.ctx.harvestBad&&S.ctx.harvestBad(v.kind)?1:0;
  for(const e of v.k.ex){const rate=e[1]*v.k.sm[sea]*(bad&&v.kind==='farm'?.5:1)*(.8+.4*hsh(S.seed,v.id,'prod',e[0],S.day)),whole=Math.floor(rate),fr=rate-whole,n=whole+(hsh(S.seed,v.id,'pf',e[0],S.day)<fr?1:0);
   const was=st.stock[e[0]]|0;st.stock[e[0]]=Math.min(e[2],was+n);if(was>=e[2]&&!st.glut['x'+e[0]]){st.glut['x'+e[0]]=1;cause('village','glut',v.name+' has more '+goodName(e[0]).toLowerCase()+' than it can store',v.id)}else if(was<e[2]*.75)delete st.glut['x'+e[0]]}
  if(hsh(S.seed,v.id,'rare',S.day)<(sea===(v.i+1)%4?.5:.08))st.stock[v.rare]=Math.min(4,(st.stock[v.rare]|0)+1);
  for(const g in st.glut)if(g[0]!=='x')st.glut[g]=Math.max(0,st.glut[g]-1);
  const tgt=900+v.people.length*40;if(st.fl<tgt){const add=Math.min(tgt-st.fl,60+v.people.length*6);st.fl+=add;emit('village.float',{id:v.id,add})}else st.fl=tgt;
  st.wants.forEach((w,s)=>{if(++w.age>=w.life)st.wants[s]=mkWant(v,st,s)});st.bond=Math.max(0,(st.bond||0)-.15);
  const surplus=[];for(const e of v.k.ex)if((st.stock[e[0]]|0)>=e[2]*.8)surplus.push({g:e[0],n:st.stock[e[0]]|0});if(surplus.length)emit('village.surplus',{id:v.id,goods:surplus,x:v.x,z:v.z})}}
// ---------- what the people say: tied to the real state, vague about trouble ----------
const LINES={greet:['Fair day to you.','You came a long way.','Mind the dogs, they like new boots.','The road from the city is kinder than it looks.','We do not see many visitors.','Welcome. Stay for a cup if you like.'],
 plenty:['The stores are full this season.','We have more than we can carry. The caravans will be glad.'],low:['We are thin on {g} until it comes round again.','Not much {g} left. Ask in a few days.'],
 want:['We are short of {g}. I would pay well for some.','If you ever carry {g} this way, bring it here first.'],near:['{city} is getting bigger. We can see the smoke on a clear day.','We hear {city} is building day and night.'],
 bond:['You have been fair with us. Not everyone is.','Come in anytime. The door is not locked.'],rumour:['They say the road is uneasy at dusk.','A cart did not come back last week. Probably nothing.','Traders talk of trouble, but then they always do.']};
function talk(pid){const v=S.by[(pid.split(':')[1])];if(!v)return null;const p=v.people.find(x=>x.id===pid);if(!p)return null;const st=S.st[v.id],k=st.vi|0,R=(a)=>hsh(S.seed,pid,'say',a,k);
 let pool=LINES.greet;const low=v.exportsK.find(g=>(st.stock[g]|0)<2),full=v.exportsK.find(g=>(st.stock[g]|0)>=(v.k.ex.find(e=>e[0]===g)[2]*.85)),w=st.wants.find(w=>w.got<w.n);
 const r=R('t');if(r<.2&&low)return fill(pick(LINES.low,R('a')),{g:goodName(low).toLowerCase()});if(r<.4&&w)return fill(pick(LINES.want,R('b')),{g:goodName(w.g).toLowerCase()});if(r<.55&&full)return pick(LINES.plenty,R('c'));
 if(r<.65&&(st.bond|0)>25)return pick(LINES.bond,R('d'));if(r<.75)return fill(pick(LINES.near,R('e')),{city:'the city'});if(r<.83&&S.ctx&&S.ctx.unrest&&S.ctx.unrest())return pick(LINES.rumour,R('f'));
 return pick(pool,R('g'))}
const fill=(s,o)=>s.replace(/\{(\w+)\}/g,(m,k)=>o[k]||'');
// ---------- discovery, markers, hooks for other systems ----------
function visit(id){const st=S.st[id];if(!st)return;st.vi=(st.vi|0)+1;if(!st.found){st.found=1;S.stat.found++;emit('village.found',{id,name:S.by[id].name,kind:S.by[id].kind})}}
function hear(id){const st=S.st[id];if(st&&!st.found&&!st.rumour){st.rumour=1;emit('village.rumour',{id})}}
function markers(){return S.list.filter(v=>S.st[v.id].found||S.st[v.id].rumour).map(v=>({id:v.id,x:v.x,z:v.z,name:S.st[v.id].found?v.name:'?',kind:v.kind,found:S.st[v.id].found|0}))}
function routes(){return S.list.map(v=>({id:v.id,name:v.name,kind:v.kind,x:v.x,z:v.z,dist:Math.round(v.dist),track:v.track,exports:v.exportsK.concat([v.rare]),imports:v.imports,stock:Object.assign({},S.st[v.id].stock)}))}
function nearest(x,z,r){let b=null,bd=r||1e9;for(const v of S.list){const d=Math.hypot(v.x-x,v.z-z);if(d<bd){bd=d;b=v}}return b}
// ---------- detail level by distance: 0 unseen, 1 far (smoke + silhouette), 2 near (full cottages), people only inside R_PEOPLE ----------
function lod(d){return d>cfg.R_DROP?0:d>cfg.R_NEAR?1:2}
// where a person is right now (null = indoors, asleep or closed). Keyframes by hour, blend between, small seeded wander. No random.
function pos(v,p,h,t){const hm=p.home,wk=p.work||v.green,gr=v.green,st=v.stall,H=[hm.x+Math.sin(hm.yaw)*(hm.d/2+1.2),hm.z+Math.cos(hm.yaw)*(hm.d/2+1.2)];
 const A=p.keeper?[[7,H],[8,[st.x,st.z]],[18,[st.x,st.z]],[19,H],[21,H]]:[[6,H],[7.5,[wk.x,wk.z]],[12,[wk.x,wk.z]],[12.6,[gr.x,gr.z]],[13.4,[gr.x,gr.z]],[14,[wk.x,wk.z]],[17.5,[wk.x,wk.z]],[18.3,[gr.x,gr.z]],[19.5,H],[21.5,H]];
 if(h<A[0][0]||h>A[A.length-1][0])return null;let i=0;while(i<A.length-2&&h>A[i+1][0])i++;const a=A[i],b=A[i+1],u=clamp((h-a[0])/(b[0]-a[0]),0,1),s=u*u*(3-2*u),w=.9*(1-Math.abs(.5-u)*0);
 const x=a[1][0]+(b[1][0]-a[1][0])*s+Math.sin(t*.21+p.ph)*w,z=a[1][1]+(b[1][1]-a[1][1])*s+Math.cos(t*.17+p.ph*1.3)*w;return{x,z,y:hgt(x,z),moving:u>0&&u<1?1:0,yaw:Math.atan2(b[1][0]-a[1][0],b[1][1]-a[1][1])}}
// ---------- save, migrate ----------
const VER=1;
function save(){const o={v:VER,seed:S.seed,day:S.day,pack:S.pack,shock:S.shock.slice(0,12),vs:{}};for(const v of S.list){const s=S.st[v.id];o.vs[v.id]={st:s.stock,fl:s.fl,vi:s.vi,bd:+(s.bond||0).toFixed(1),fd:s.found,ru:s.rumour,wc:s.wc,wn:s.wants,gl:s.glut}}return o}
// v0 never shipped; accept a bare {pack} or a null so older saves (no section) and odd data load clean
const MIGRATE={0:d=>({v:1,seed:d&&d.seed,day:0,pack:d&&d.pack&&typeof d.pack==='object'?d.pack:{},shock:[],vs:{}})};
function load(d,ver){S.pack={};S.shock=[];if(d==null||typeof d!=='object')return;if(ver===0||d.v==null)d=MIGRATE[0](d);S.day=+d.day||0;
 for(const g in d.pack||{})if(GOODS[g]&&isFinite(d.pack[g])&&d.pack[g]>0)S.pack[g]=Math.min(99,d.pack[g]|0);
 for(const s of Array.isArray(d.shock)?d.shock:[])if(s&&isFinite(s.m)&&isFinite(s.left))S.shock.push({g:s.g&&GOODS[s.g]?s.g:null,m:clamp(+s.m,.4,2.5),left:clamp(s.left|0,0,30),why:String(s.why||'').slice(0,40)});
 if(d.seed!=null&&(d.seed|0)!==S.seed)return;   // a different world seed: keep the fresh generated state
 for(const v of S.list){const r=d.vs&&d.vs[v.id];if(!r)continue;const s=S.st[v.id];for(const e of v.k.ex.concat([[v.rare,0,6]])){const n=r.st&&r.st[e[0]];if(isFinite(n))s.stock[e[0]]=clamp(n|0,0,e[2]||6)}
  if(isFinite(r.fl))s.fl=clamp(+r.fl,0,5000);s.vi=r.vi|0;s.bond=clamp(+r.bd||0,0,cfg.bondMax);s.found=r.fd?1:0;s.rumour=r.ru?1:0;s.wc=r.wc|0;
  if(Array.isArray(r.wn)){s.wants=r.wn.slice(0,2).filter(w=>w&&v.imports.includes(w.g)).map(w=>({g:w.g,n:clamp(w.n|0,1,12),got:clamp(w.got|0,0,12),bonus:clamp(+w.bonus||1.25,1,1.8),age:w.age|0,life:clamp(w.life|0,3,20)}));while(s.wants.length<2)s.wants.push(mkWant(v,s,s.wants.length))}
  if(r.gl&&typeof r.gl==='object')for(const g in r.gl)if(isFinite(r.gl[g]))s.glut[g]=clamp(r.gl[g]|0,0,20)}}
function rows(){const R=[['Villages found',S.list.filter(v=>S.st[v.id].found).length+' of '+S.list.length,'near the city, by road']];for(const v of S.list){const s=S.st[v.id];if(s.found)R.push([v.name,v.k.n,'bond '+Math.round(s.bond||0)+', '+Object.keys(s.stock).filter(g=>s.stock[g]>0).map(goodName).slice(0,3).join(', ')])}return R}
function reset(){S.list=[];S.by={};S.st={};S.pack={};S.day=0;S.shock=[];S.stat={trades:0,orders:0,found:0}}
const API={cfg,S,GOODS,KINDS,init,dawn,quote,buy,sell,take,shock,talk,visit,hear,markers,routes,nearest,lod,pos,save,load,migrate:MIGRATE,rows,reset,hsh,VER,goodName,packCount,capacity,sellPrice,buyPrice,get list(){return S.list}};
// ============ draw layer (needs THREE). VIL.view(THREE,scene) -> {update(px,pz,hour,t), dispose()} ============
function view(THREE,scene){
 const V={},near=[];const mkGeo=()=>({p:[],c:[]});
 const col=(c,k)=>{const r=(c>>16&255)/255*cfg.dim*(k||1),g=(c>>8&255)/255*cfg.dim*(k||1),b=(c&255)/255*cfg.dim*(k||1);return[r,g,b]};
 const tri=(G,a,b,c,rgb)=>{G.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);for(let i=0;i<3;i++)G.c.push(rgb[0],rgb[1],rgb[2])};
 const rot=(x,y,z,s,c,ox,oy,oz)=>[ox+x*c+z*s,oy+y,oz-x*s+z*c];
 function box(G,ox,oy,oz,w,h,d,yaw,color,sh){const s=Math.sin(yaw),c=Math.cos(yaw),x=w/2,z=d/2,P=[[-x,0,-z],[x,0,-z],[x,0,z],[-x,0,z],[-x,h,-z],[x,h,-z],[x,h,z],[-x,h,z]].map(q=>rot(q[0],q[1],q[2],s,c,ox,oy,oz));
  const f=(a,b,cc,dd,k)=>{const rgb=col(color,k*(sh||1));tri(G,P[a],P[b],P[cc],rgb);tri(G,P[a],P[cc],P[dd],rgb)};f(0,1,5,4,.9);f(1,2,6,5,.8);f(2,3,7,6,.95);f(3,0,4,7,.75);f(4,5,6,7,1.1)}
 function gable(G,ox,oy,oz,w,d,h,yaw,color,ov){const s=Math.sin(yaw),c=Math.cos(yaw),x=w/2+ov,z=d/2+ov,P=[[-x,0,-z],[x,0,-z],[x,0,z],[-x,0,z],[0,h,-z],[0,h,z]].map(q=>rot(q[0],q[1],q[2],s,c,ox,oy,oz));
  tri(G,P[0],P[4],P[5],col(color,.85));tri(G,P[0],P[5],P[3],col(color,.85));tri(G,P[1],P[2],P[5],col(color,1.05));tri(G,P[1],P[5],P[4],col(color,1.05));tri(G,P[0],P[1],P[4],col(color,.7));tri(G,P[3],P[5],P[2],col(color,.7))}
 function ribbon(G,pts,wd,color,yf){for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*wd/2,nz=dx/l*wd/2,ya=yf(a[0],a[1])+.05,yb=yf(b[0],b[1])+.05,rgb=col(color,1);
   tri(G,[a[0]-nx,ya,a[1]-nz],[a[0]+nx,ya,a[1]+nz],[b[0]+nx,yb,b[1]+nz],rgb);tri(G,[a[0]-nx,ya,a[1]-nz],[b[0]+nx,yb,b[1]+nz],[b[0]-nx,yb,b[1]-nz],rgb)}}
 const geo=G=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(G.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(G.c,3));g.computeVertexNormals();return g};
 const matL=new THREE.MeshLambertMaterial({vertexColors:true}),matB=new THREE.MeshBasicMaterial({color:0xffcf7a}),matS=new THREE.MeshBasicMaterial({color:0xb8b2a8,transparent:true,opacity:.35,depthWrite:false});
 const bodyG=(()=>{const a=new THREE.CylinderGeometry(.22,.28,1.1,6);a.translate(0,.65,0);const b=new THREE.SphereGeometry(.2,6,5);b.translate(0,1.42,0);const m=new THREE.BufferGeometry();const pa=a.toNonIndexed(),pb=b.toNonIndexed();const P=Array.from(pa.attributes.position.array).concat(Array.from(pb.attributes.position.array));m.setAttribute('position',new THREE.Float32BufferAttribute(P,3));m.computeVertexNormals();return m})();
 function build(v){const g=new THREE.Group(),far=new THREE.Group(),nr=new THREE.Group(),yf=(x,z)=>hgt(x,z);const W=mkGeo(),R=mkGeo(),Wd=mkGeo(),Gr=mkGeo(),Win=mkGeo(),FW=mkGeo(),FR=mkGeo();const k=v.k;
  for(const h of v.houses){box(W,h.x,h.y,h.z,h.w,h.h,h.d,h.yaw,h.wall);gable(R,h.x,h.y+h.h,h.z,h.w,h.d,1.2+h.w*.2,h.yaw,k.roof,.35);
   box(Wd,h.x+Math.sin(h.yaw)*h.d/2,h.y,h.z+Math.cos(h.yaw)*h.d/2,.9,1.7,.12,h.yaw,0x5a4126);box(Win,h.x+Math.sin(h.yaw)*(h.d/2+.02)+Math.cos(h.yaw)*1.2,h.y+1.2,h.z+Math.cos(h.yaw)*(h.d/2+.02)-Math.sin(h.yaw)*1.2,.55,.55,.05,h.yaw,0xffffff,1);
   box(Wd,h.x-Math.sin(h.yaw)*h.d/2*.3+Math.cos(h.yaw)*h.w/2*.6,h.y+h.h+.3,h.z-Math.cos(h.yaw)*h.d/2*.3-Math.sin(h.yaw)*h.w/2*.6,.5,1.4,.5,h.yaw,0x6a6660);
   box(FW,h.x,h.y,h.z,h.w,h.h,h.d,h.yaw,h.wall);gable(FR,h.x,h.y+h.h,h.z,h.w,h.d,1.2+h.w*.2,h.yaw,k.roof,.35)}
  const s=v.stall;box(Wd,s.x,s.y,s.z,3.4,.9,1.6,s.yaw,0x7a5a36);box(Wd,s.x,s.y+.9,s.z,3.8,.12,1.9,s.yaw,0x8a6a40);for(const dx of[-1.7,1.7])box(Wd,s.x+Math.cos(s.yaw)*dx,s.y,s.z-Math.sin(s.yaw)*dx,.14,2.4,.14,s.yaw,0x5a4126);gable(R,s.x,s.y+2.4,s.z,3.8,2.2,.9,s.yaw,0xa0453a,.2);
  box(Gr,v.well.x,v.well.y,v.well.z,1.5,.9,1.5,0,0x8a8680);box(Wd,v.well.x,v.well.y+.9,v.well.z,.14,1.2,.14,0,0x5a4126);
  for(const w of v.work){if(w.t==='field')box(Gr,w.x,w.y,w.z,w.w,.12,w.d,w.yaw,0x6c7a3a,.9);else if(w.t==='landing')box(Wd,w.x,w.y,w.z,4,.2,1.2,w.yaw,0x6a5a42);else if(w.t==='racks'){box(Wd,w.x,w.y,w.z,3,1.6,.2,w.yaw,0x6a5a42);box(Wd,w.x+1.2,w.y,w.z+.8,3,1.6,.2,w.yaw,0x6a5a42)}else if(w.t==='yard'||w.t==='logs'){box(Wd,w.x,w.y,w.z,3.6,.7,1.6,w.yaw,0x7a5a36);box(Wd,w.x,w.y+.7,w.z,3,.6,1.2,w.yaw,0x8a6a40)}else if(w.t==='adit')box(Gr,w.x,w.y,w.z,3,2.4,2,w.yaw,0x2b2a2a);else box(Gr,w.x,w.y,w.z,3,1.2,2.4,w.yaw,0x8a8680)}
  ribbon(Gr,v.lane,2.2,0x7a6a4a,yf);ribbon(Gr,v.track,2.6,0x7a6a4a,yf);
  const mk=(G,m)=>{const o=new THREE.Mesh(geo(G),m);o.frustumCulled=true;return o};
  nr.add(mk(W,matL),mk(R,matL),mk(Wd,matL),mk(Gr,matL));const wn=mk(Win,matB);wn.visible=false;nr.add(wn);v._win=wn;
  far.add(mk(FW,matL),mk(FR,matL));
  const sm=[];for(const h of v.houses.slice(0,6))sm.push(h.x,h.y+h.h+2.6,h.z);const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sm,3));const sp=new THREE.Points(sg,new THREE.PointsMaterial({size:6,color:0xb8b2a8,transparent:true,opacity:.45,depthWrite:false,sizeAttenuation:true}));far.add(sp);
  const pm=new THREE.InstancedMesh(bodyG,new THREE.MeshLambertMaterial({color:0xffffff}),v.people.length);pm.frustumCulled=false;pm.count=0;pm.visible=false;v.people.forEach((p,i)=>pm.setColorAt(i,new THREE.Color(p.tint).multiplyScalar(.7+.6*p.hue*cfg.dim)));
  g.add(far,nr,pm);scene.add(g);return{g,far,nr,pm,vid:v.id}}
 function update(px,pz,h,t){const rank=[];for(const v of S.list){const d=Math.hypot(v.x-px,v.z-pz);rank.push([d,v])}rank.sort((a,b)=>a[0]-b[0]);let nn=0;
  for(const[d,v]of rank){let e=V[v.id];if(d>cfg.R_DROP){if(e){scene.remove(e.g);e.g.traverse(o=>{if(o.geometry)o.geometry.dispose()});delete V[v.id];v._win=null}continue}
   if(!e&&d<cfg.R_BUILD)e=V[v.id]=build(v);if(!e)continue;const lv=lod(d),full=lv===2&&nn<cfg.maxNear;if(full)nn++;e.nr.visible=full;e.far.visible=!full;if(v._win)v._win.visible=full&&(h<6.5||h>18);
   const pv=full&&d<cfg.R_PEOPLE;e.pm.visible=pv;if(pv){const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),Sc=new THREE.Vector3(1,1,1),Po=new THREE.Vector3();let c=0;
    for(const p of v.people){const q=pos(v,p,h,t);if(!q)continue;const sc=p.age==='child'?.7:p.age==='elder'?.95:1;Q.setFromAxisAngle(Y,q.yaw||0);Po.set(q.x,q.y+(q.moving?Math.abs(Math.sin(t*6+p.ph))*.05:0),q.z);Sc.set(sc,sc,sc);M.compose(Po,Q,Sc);e.pm.setMatrixAt(c,M);c++}
    e.pm.count=c;e.pm.instanceMatrix.needsUpdate=true}}}
 function dispose(){for(const k in V){scene.remove(V[k].g)}}
 return{update,dispose,V}}
API.view=view;
// ============ game wiring (skipped under node) ============
if(typeof OORT!=='undefined'&&typeof PL!=='undefined'&&typeof scene!=='undefined'&&typeof hT==='function'&&typeof EC!=='undefined'){(function(){
 const D=typeof DAYF!=='undefined'?DAYF:null;
 VIL.init(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,{center:()=>({x:0,z:-66}),cityEdge:110,height:(x,z)=>hT(x,z),
  sample:(x,z)=>{const h=hT(x,z),sea=typeof SEA_Y!=='undefined'?SEA_Y:-12,land=h>sea+1.5&&Math.abs(x)<(typeof WORLD_HALF!=='undefined'?WORLD_HALF*10:2000)&&(typeof wetAt==='function'?!wetAt(x,z):1);let wet=0,coast=0;if(land){for(const[dx,dz]of[[12,0],[-12,0],[0,12],[0,-12]]){if(hT(x+dx,z+dz)<=sea+1.5)coast=1}}return{land,h,wet,coast,tree:typeof treeDensity==='function'?treeDensity(x,z):0}},
  season:()=>typeof SEASON!=='undefined'&&SEASON.idx!=null?SEASON.idx:(typeof OORT.season==='function'?OORT.season():0),hour:()=>typeof dayF!=='undefined'?dayF*24:12,
  base:null,have:p=>p.v!==undefined?p.v:(p.coin||0),pay:(f,t,td,why,neg)=>pay(f,t,td,why,neg),emit:(t,d)=>OORT.emit&&OORT.emit(t,d),cause:c=>OORT.cause&&OORT.cause.log&&OORT.cause.log(c)});
 for(const v of VIL.list){const nm='VIL-'+v.id;EC.shops[nm]=purse('Village of '+v.name,VIL.S.st[v.id].fl*10);v.purse=EC.shops[nm]}   // village purses are real economy purses, so ecCheck stays true
 OORT.on('dawn','villages',()=>{VIL.dawn(typeof day!=='undefined'?day:null);for(const v of VIL.list){const P=v.purse,want=VIL.S.st[v.id].fl*10;if(P.v<want)mint(P,want-P.v,'outside trade reaches '+v.name);else if(P.v>want)sink(P,P.v-want);VIL.S.st[v.id].fl=P.v/10}},{order:60});
 OORT.sub('price.shock',e=>{if(e)VIL.shock(e.g,e.m||1,e.days||5,e.why)});
 let vw=null,acc=0;OORT.on('frame','villages',dt=>{if(!started)return;if(!vw)vw=VIL.view(THREE,scene);acc+=dt;vw.update(PL.x,PL.z,(typeof dayF!=='undefined'?dayF*24:12),performance.now()/1000);
  const n=VIL.nearest(PL.x,PL.z,VIL.cfg.R_FOUND);if(n&&acc>1){acc=0;VIL.visit(n.id)}},{order:74});
 OORT.save&&OORT.save.register&&OORT.save.register('villages',{version:VIL.VER,order:81,save:()=>VIL.save(),load:(d,v)=>VIL.load(d,v),migrate:{0:d=>VIL.migrate[0](d)}});
 // trade panel: E near a village stall (keeper hours) opens it; E near a villager talks. Esc closes.
 const css='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#e8dcc0;color:#3a2c18;border:2px solid #7a5f36;border-radius:6px;padding:14px 18px;font:15px Georgia,serif;z-index:50;min-width:340px;max-width:92vw;box-shadow:0 6px 30px #0008';
 let panel=null,open=null;const close=()=>{if(panel){panel.remove();panel=null;open=null}};
 function draw(id){const q=VIL.quote(id);if(!panel){panel=document.createElement('div');panel.style.cssText=css;document.body.appendChild(panel)}open=id;const f=td=>fmtC(td*VIL.cfg.dr),pk=Object.keys(VIL.S.pack);
  let h='<b>'+q.name+'</b> <small>bond '+q.bond+'</small><div style="margin:6px 0">Your purse: '+fmtC(EC.player.v)+' &middot; Pack '+VIL.packCount()+'/'+VIL.capacity()+'</div><u>Buy</u><br>';
  h+=q.sell.length?q.sell.map(r=>r.name+' x'+r.stock+' '+f(r.price)+' <button data-b="'+r.g+'">buy 1</button>').join('<br>'):'<i>nothing to spare today</i>';h+='<br><u>They pay for</u><br>';
  h+=q.buy.map(r=>r.name+' '+f(r.price)+(r.want?' (ordered)':'')+' <button data-s="'+r.g+'">sell 1 ('+(VIL.S.pack[r.g]|0)+')</button>').join('<br>');
  h+='<br><button data-x="1">Close</button>';panel.innerHTML=h;panel.onclick=e=>{const b=e.target.dataset;if(b.b){VIL.buy(id,b.b,1,EC.player);draw(id)}else if(b.s){VIL.sell(id,b.s,1,EC.player);draw(id)}else if(b.x)close()}}
 const _i=interact;interact=function(){try{const v=VIL.nearest(PL.x,PL.z,60);if(v){const s=v.stall;if(Math.hypot(PL.x-s.x,PL.z-s.z)<4){VIL.visit(v.id);draw(v.id);return}
   const h=(typeof dayF!=='undefined'?dayF*24:12),t=performance.now()/1000;for(const p of v.people){const q=VIL.pos(v,p,h,t);if(q&&Math.hypot(q.x-PL.x,q.z-PL.z)<2.6){const line=VIL.talk(p.id);if(line&&typeof say==='function'){say(p.name+' ('+p.role+')',line);return}}}}}catch(e){}return _i.apply(this,arguments)};
 addEventListener('keydown',e=>{if(e.code==='Escape')close()});window.__VIL=VIL})()}
if(typeof module!=='undefined')module.exports=API;
return API})();
