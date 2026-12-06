const RZ=()=>OORT.rng('bazaar')(); // #58
// ---------- the Great Bazaar, Stage 1: the Market Ring (Buildings and Bazaar v1.1 section 3, Layout section 16.2) ----------
// A new game has only a plain Green with the scrying basin and the armillary. The Market Ring is not on a timer: it opens the
// dawn the town is ready (four shops or workshops, 100 people, a working mill, and a worn road from the Green to the oven).
// Then the pavers lay the festival floor, the gates go up, and stalls appear one or two a dawn where the foot traffic is,
// each kind only when someone in town makes what it sells. Same trades drift into rows. Every number is a tuning guess.
const BZ={open:0,floor:0,gates:0,stalls:[],why:'',force:0},BZC={x:0,z:-66},BZ_MAX=24,BZ_MOUTH=[[0,-36],[-34,-66],[34,-66]];
// trade, canopy colour, who must exist, goods (name, price in drips), and the till that is paid
const BZT=[
 {t:'Bread and loaves',col:0xd9a441,ok:()=>jobN('baker')>0,g:[['Seed loaf',3],['Honey bun',4]],till:'bakery'},
 {t:'Grain and flour',col:0xc9b26a,ok:()=>jobN('farmer')>1,g:[['Sack of flour',6],['Bag of oats',4]],till:'bakery'},
 {t:'Carved stone',col:0x9a948a,ok:()=>jobN('mason')>0,g:[['Carved door stop',12],['Mortar and pestle',18]],till:'yard'},
 {t:'Timberware',col:0x8a5a44,ok:()=>jobN('sawyer')>0,g:[['Turned bowl',8],['Stool',22]],till:'sawpit'},
 {t:'Ironmongery',col:0x4f535c,ok:()=>SM.arrived>0,g:[['Iron nails, a dozen',6],['Hinges',14]],till:null}];
const bzShops=()=>(typeof DLG!=='undefined'&&DLG.shops||[]).filter(S=>S.k);
const bzN=()=>bzShops().length+(SM.arrived?1:0);
const bzMill=()=>jobN('farmer')>=1&&jobN('baker')>=1;
// a road counts as worn when 60% of the walking route (stall guard: 25% after 8 ready dawns, Layout 16.2) from the Green's edge to the oven has gravel-grade wear within 2 m
function bzRoad(){const P=astar(BZC.x,BZC.z+18,BK.x,BK.z);let ok=0,n=0;for(const[x,z]of P){n++;let m=0;for(let a=-2;a<=2;a+=2)for(let b=-2;b<=2;b+=2){const c=CJ(z+b)*GW+CI(x+a);if(c>=0&&c<NC)m=Math.max(m,tread[c])}if(m>=40)ok++}return n?ok/n:0}
function bzReady(){const pop=agents.length,r=bzRoad();BZ.why=`shops ${bzN()}/4, people ${pop}/100, mill ${bzMill()?'yes':'no'}, road ${Math.round(r*100)}%/60%`;const rest=bzN()>=4&&pop>=100&&bzMill();BZ.wait=rest?(BZ.wait|0)+1:0;return BZ.force||rest&&(r>=.6||BZ.wait>=8&&r>=.25)}
// the plaza's painted rings and spokes, held back from the start (base plaza painting)
function bzPaint(){pg.save();pg.lineWidth=3;for(const[r,col]of[[19,'#1b2250'],[14,'#c79a4b'],[9,'#4f9c8e']]){pg.strokeStyle=col;pg.beginPath();pg.arc(PX(0),PZ(-66),r*3,0,7);pg.stroke()}
 pg.strokeStyle='#c79a4b';pg.lineWidth=1.5;for(let k=0;k<12;k++){const a=k*PI/6;pg.beginPath();pg.moveTo(PX(0)+Math.cos(a)*27,PZ(-66)+Math.sin(a)*27);pg.lineTo(PX(0)+Math.cos(a)*57,PZ(-66)+Math.sin(a)*57);pg.stroke()}pg.restore();texDirty=1}
function bzGates(){if(BZ.gates)return;BZ.gates=1;for(const[gx,gz,al]of[[0,-36,true],[-34,-66,false],[34,-66,false]])archGate(gx,gz,al);for(const[x,z]of[[-5,-36],[5,-36],[-34,-61],[-34,-71],[34,-61],[34,-71]])mark(x,z,1.2,1);
 for(const[x,z]of[[-21,-49],[21,-49],[-21,-83],[21,-83]]){const y=hAt(x,z);put(H,x,y+.6,z,.9,1.2,.9,LIME[1]);put(G,x,y+1.5,z,.6,.6,.6,0xff9a3c,.78,0,0,0);halo(HN,x,y+1.6,z,0xff9a3c)}}
function bzOpen(){BZ.open=day;qlDrop('event','the Market Ring opens');const q=new Set(PAVE.map(p=>p.c));for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){const x=BZC.x+i*2,z=BZC.z+j*2,r=Math.hypot(x-BZC.x,z-BZC.z);if(r>18||r<5)continue;const c=CJ(z)*GW+CI(x);if(!(solid[c]&1)&&!q.has(c)&&lvA[c]<3){PAVE.push({c,tier:3,bz:1});q.add(c)}}
 if(!fast){log(`Day ${day}: the town has outgrown the Green. The Steward chalks out the Market Ring, and the pavers start on the festival floor.`);tone(523,.5,.08);tone(784,.7,.06)}}
// stall score: 0.30 x min(frontTread,160) + 6 x same trade within 10 m + 4 x near a gate mouth - 10 x blocking a path + noise
function bzSite(T){let best=null,bs=-1e9;for(let a=0;a<48;a++)for(const r of[18,21,24,27,30]){const an=a*PI/24+(r%2)*.07,x=BZC.x+Math.sin(an)*r,z=BZC.z+Math.cos(an)*r,c=CJ(z)*GW+CI(x);
  if(c<0||c>=NC||solid[c]&1||Math.abs(hAt(x,z)-hAt(BZC.x,BZC.z))>2.5)continue;let near=0,same=0;for(const s of BZ.stalls){const d=Math.hypot(s.x-x,s.z-z);if(d<(s.T===T?3.4:4.6))near=1;if(d<10&&s.T===T)same++}if(near)continue;
  if(BZ_MOUTH.some(([mx,mz])=>Math.hypot(mx-x,mz-z)<7.5))continue;
  let ft=0,fy=0;for(let k=0;k<8;k++){const u=k*PI/4,fx=x+Math.sin(u)*2.5,fz=z+Math.cos(u)*2.5,fc=CJ(fz)*GW+CI(fx);if(fc>=0&&fc<NC&&tread[fc]>ft){ft=tread[fc];fy=u}}
  const mouth=BZ_MOUTH.some(([mx,mz])=>Math.hypot(mx-x,mz-z)<10)?1:0,s=.3*Math.min(ft,160)+6*same+4*mouth-10*(tread[c]>=40?1:0)+RZ()*3;
  if(s>bs){bs=s;best={x,z,ry:ft>0?fy:Math.atan2(BZC.x-x,BZC.z-z),T,score:s}}}return best}
function bzBuild(s){const col=s.col||(BZT.find(t=>t.t===s.T)||{col:0x6a4c8c}).col,y=hAt(s.x,s.z),cs=Math.cos(s.ry),sn=Math.sin(s.ry),P=(u,v)=>[s.x+u*cs+v*sn,s.z-u*sn+v*cs];
 for(const u of[-1.4,1.4])for(const v of[-.9,.9]){const[x,z]=P(u,v);put(H,x,y+1.1,z,.12,2.2,.12,TIMBER)}
 {const[x,z]=P(0,0);put(H,x,y+2.35,z,3.4,.1,2.4,col,s.ry,.18)}{const[x,z]=P(0,.5);put(H,x,y+.5,z,2.8,1,1.2,0x8a6a44,s.ry)}
 for(let k=0;k<4;k++){const[x,z]=P(-1+k*.66,.5);put(H,x,y+1.12,z,.34,.24,.34,pickR(RZ,[BRASS,0x4f9c8e,0xe9e1d0,col]),RZ())}
 const[ax,az]=P(0,1.9);s.act={x:ax,z:az,r:2.4,lab:'Browse the '+s.T.toLowerCase()+' stall',fn(){return bzBuy(s)}};acts.push(s.act)}
function bzBuy(s){if(s.T==='Bread and loaves'){const S=bzShops().find(S=>S.id==='SHP-01');if(S)s.shop=S}if(s.shop&&s.shop.k)return gShow(s.shop.k,shopG(s.shop),'m');const T=BZT.find(t=>t.t===s.T);if(!T)return;s.i=((s.i|0)+1)%T.g.length;const[g,p0]=T.g[s.i],p=p0*DR;
 if(!EC)return`The stallholder holds up a ${g.toLowerCase()}.`;if(EC.player.v<p)return`"${g}, ${fmtC(p)}." You have ${fmtC(EC.player.v)}. The stallholder smiles and waits for the next customer.`;
 const till=T.till&&EC.till[T.till];if(till)pay(EC.player,till,p,g);else if(SM.a)pay(EC.player,SM.a,p,g);else sink(EC.player,p);INV[g]=(INV[g]||0)+1;tone(1318,.25,.06);return`You buy a ${g.toLowerCase()} for ${fmtC(p)}. Press again for the next thing on the counter.`}
// which trade opens next: the one with fewest stalls for what the town makes; shops with a keeper get a stall too
function bzNext(){const kinds=BZT.filter(t=>t.ok()).map(t=>({t:t.t}));for(const S of bzShops())if(S.id!=='SHP-01')kinds.push({t:S.trade||S.name,shop:S});if(!kinds.length)return null;
 const cnt=k=>BZ.stalls.filter(s=>s.T===k.t).length;kinds.sort((a,b)=>cnt(a)-cnt(b)||RZ()-.5);return kinds[0]}
function bzDawn(){if(!lots.seeded)return;if(!BZ.open){if(bzReady())bzOpen();return}
 if(!BZ.floor&&!PAVE.some(p=>p.bz)){BZ.floor=day;bzPaint();bzGates();if(!fast)log(`Day ${day}: the festival floor is laid and the three gates stand. The first stallholders arrive with their awnings.`)}
 if(!BZ.floor)return;for(let n=0;n<2&&BZ.stalls.length<BZ_MAX;n++){const k=bzNext();if(!k)break;const s=bzSite(k.t);if(!s)break;s.shop=k.shop;if(k.shop)s.col=0x6a4c8c+(hsh(k.t)%5)*0x101010;bzBuild(s);BZ.stalls.push(s);
  if(!fast)log(`Day ${day}: a ${k.t.toLowerCase()} stall opens in the Market Ring.`)}}
