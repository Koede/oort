// FWI-285: seeded stream (mulberry32 on WORLD_SEED ^ salt) in place of the unseeded browser RNG. Same seed, same talk and barks.
let dlgS=null;const dlgSeed=n=>{dlgS=(n^0x9E3779B9)>>>0},dlgR=()=>{if(dlgS===null)dlgSeed(typeof WORLD_SEED!=='undefined'?WORLD_SEED|0:20261126);dlgS=(dlgS+0x6D2B79F5)>>>0;let t=dlgS;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
// ---------- written dialogue (data from dlg/conv.py) ----------
const DLG=JSON.parse(($('dlgdata')||{textContent:'{"npcs":[],"barks":[],"react":[]}'}).textContent);
const DFILE=a=>a.cls==='guide'?['selvari']:a.cls==='queen'||a.cls==='ruler'?['queen-and-court']:a.job==='farmer'||a.job==='baker'?['farmers-and-bakers']:a.job||a.cls==='worker'?['workers']:a.cls==='seer'?['seers']:a.cls==='scholar'?['scholars']:a.cls==='warden'?['wardens']:a.cls==='merchant'||a.cls==='artisan'?['merchants-and-artisans']:a.kid?['children']:a.old?['elders']:['visitors'];
const DTR={quarrier:/quarr/,mason:/mason/,sawyer:/saw/,cutter:/carpent|cutter|fell|wood/,porter:/porter|cart/,farmer:/farm|wheat|reap/,baker:/bak|mill|oven/};
let dlgUp=0,exO=null,FLAGS={},barkT=6,barkA=null,barkS=0;
const SV=DLG.selvari||{};
function svTourG(k,dyn){const P='TOUR-'+k+'-';return{id:'tour'+k,start:'sp',sil:SV[P+'SILENT']||'Come along.',nodes:{sp:{s:SV[P+'SPEECH']+(dyn?' '+dyn:''),o:[[SV[P+'R1'],'f1'],[SV[P+'R2'],'f2']]},f1:{s:SV[P+'F1']},f2:{s:SV[P+'F2']}}}}
function svTour(){if(!SV['TOUR-S2-SPEECH']||tour.sv)return;const T0=tour.slice(),st=(to,k,dyn)=>({to,g:()=>svTourG(k,dyn&&dyn())});tour.length=0;tour.sv=1;
 tour.push(T0[0],T0[1],st(()=>route(el,MY.x+4,MY.z+7),'S3'),st(()=>route(el,SP.x+5,SP.z+6),'S4'),st(()=>route(el,7,-56),'S2',()=>`Just now the pillar reads ${STEP[step(omen.f)]}.`),st(()=>route(el,14,-49),'S6'),
  st(()=>route(el,BK.x-3,BK.z+5),'S5'),st(()=>route(el,4,-72),'S8'),st(()=>route(el,73,-4.5),'S7'),T0[T0.length-1],{to:()=>[],g:()=>svTourG('CLOSE')})}
function svOpen(){const o=k=>SV['OPEN-'+k];return{id:'open',start:'1',end:()=>guideNext(),nodes:{1:{s:o('S3-01'),n:'2'},2:{s:o('S3-02'),n:'3'},3:{s:o('S3-03'),n:'4'},4:{s:o('S3-04'),n:'5'},5:{s:o('S3-05'),o:[[o('S3-R1'),'a'],[o('S3-R2'),'b']]},a:{s:o('S4-01'),n:'g'},b:{s:o('S4-02'),n:'g'},g:{s:o('S4-04')}}}}
const pk=x=>x[dlgR()*x.length|0];
function shopG(S){const goods=S.stock,shut=night>.5||dayF>.8||S.id==='SHP-01'&&ST.bread<=0;if(shut)return{id:S.id,start:'m',nodes:{m:{s:S.closed}}};
 const cat=S.id==='SHP-01'?(ST.bread<30?'Shortage':ST.bread>600?'Glut':'Cheap'):step(omen.f)===3?'Dear':step(omen.f)===0?'Cheap':pk(['Cheap','Dear','Glut']),pl=(DLG.prices||{})[cat]||['Prices hold.'],
  hg=S.haggle,hr=dlgR(),N={m:{s:pk(S.greet)+(dayF>.74?' '+S.warn:''),o:[['Look at the goods','g'],['How are prices today?','p'],['Haggle','h'],['Goodbye','b']]},
  g:{f:()=>`<span style="font-weight:700">${S.name}</span>. Your purse: ${fmtC(EC?EC.player.v:0)}.`,o:goods.map((x,i)=>[x[0]+(EC?' · '+fmtC(goodPrice(S,i,x[0])*(S.disc?.9:1)):''),'s'+i]).concat([['Back','m']])},
  p:{s:pk(pl).replace(/\{good\}/g,pk(goods)[0]),o:[['Back','m'],['Goodbye','b']]},h:{f:()=>{if(hr<.35||hr>=.85)S.disc=1;return(hr<.35?hg.Success:hr<.7?hg.Fail:hr<.85?hg.Rude:hg.Generous)+(S.disc?' <span style="opacity:.7">(a tenth off your next buy)</span>':'')},o:[['Back','m'],['Goodbye','b']]},b:{s:pk(S.bye)}};
 goods.forEach((x,i)=>{N['s'+i]={f:()=>x[1]+(EC?` <b style="display:inline">${fmtC(goodPrice(S,i,x[0])*(S.disc?.9:1))}</b>.`:''),o:(EC?[['Buy one','y'+i]]:[]).concat([['Back to the goods','g'],['Goodbye','b']])};N['y'+i]={f:()=>buy(S,i),o:[['Buy another','y'+i],['Back to the goods','g'],['Goodbye','b']]}});return{id:S.id,start:'m',nodes:N}}
const DUSED=new Set;let dlgN=0;
function dlgInit(){const first=!dlgUp;dlgUp=1;dlgN=agents.length;if(first)svTour();const used=DUSED;
 for(const a of agents){if(a.dlgA)continue;a.dlgA=1;const fs=DFILE(a),c=DLG.npcs.filter(n=>fs.includes(n.file));if(!c.length)continue;const tr=n=>(n.trade||'').toLowerCase();
  let p;if(a.cls==='queen')p=c.find(n=>/ysmeine|queen/i.test(n.name+n.id));else if(a.cls==='guide')p=c[0];
  else{const f=c.filter(n=>!used.has(n.id)&&!/ysmeine/i.test(n.name));p=a.job?f.find(n=>DTR[a.job]&&DTR[a.job].test(tr(n))):a.cls==='worker'?f.find(n=>!Object.values(DTR).some(r=>r.test(tr(n)))):a.cls==='merchant'||a.cls==='artisan'?f.find(n=>(a.cls==='merchant')===/merch|trad|sell|vend|shop/.test(tr(n)))||f[0]:f[0]}
  if(p){used.add(p.id);a.pn=p;a.own=1;if(a.cls!=='queen'&&a.cls!=='guide'){a.name=p.name;if(p.trade&&!a.job&&a.cls!=='worker')a.title=p.trade.split(',')[0]}}
  else{const m=a.job&&c.filter(n=>DTR[a.job]&&DTR[a.job].test(tr(n)));a.pn=m&&m.length?m[agents.indexOf(a)%m.length]:c[agents.indexOf(a)%c.length]}}
 for(const S of DLG.shops||[]){if(S.k)continue;let k=agents.find(a=>a.own&&a.name===S.keeper)||S.id==='SHP-01'&&(agents.filter(a=>a.job==='baker'&&!a.shop).pop())||agents.find(a=>(a.cls==='merchant'||a.cls==='artisan')&&!a.own&&!a.shop);if(!k)continue;k.shop=S;if(k.name!==S.keeper){k.name=S.keeper;k.own=1;k.pn=DLG.npcs.find(n=>n.name===S.keeper)||k.pn}S.k=k;k.title=S.trade+', '+S.name}
 if(!first)return;const b=document.createElement('div');b.id='bark';b.hidden=true;b.style.cssText='position:fixed;z-index:1;transform:translate(-50%,-100%);max-width:260px;font-size:13.5px;line-height:1.3;background:var(--panel);padding:5px 10px;border-radius:10px;pointer-events:none;border-bottom:2px solid var(--cyan);text-align:center';document.body.appendChild(b)}
const dlgTrig=a=>{const t=['flow:'+STEP[step(omen.f)].toLowerCase(),'time:'+(night>.5?'night':dayF<.34?'dawn':dayF<.72?'day':'dusk'),'weather:clear'];if(hungry)t.push('hungry');const L=a.lot;if(L&&L.wait)t.push('shortage:'+(L.wait==='st'?'stone':'timber'));if(ST.ashlar<40)t.push('shortage:stone');if(ST.beam<12)t.push('shortage:timber');if(day-(lots.lastDone||-9)<1)t.push('house_complete');return t};
function dlgSay(a,s){a.path=[];a.t=5;a.talk=nowT+7000;a.face=Math.atan2(PL.x-a.x,PL.z-a.z);a.lastL=s;say(a.name,s)}
const cap=t=>t?t[0].toUpperCase()+t.slice(1):t,optH=o=>'<div style="margin-top:8px;font-size:15px">'+o.map((x,i)=>`<div class="dopt" data-i="${i}" style="pointer-events:auto;cursor:pointer;padding:3px 0;color:var(--brass)"><b style="display:inline">${i+1}</b>&nbsp; ${x[0]}</div>`).join('')+'</div>';
const exG=e=>{const N={'0':{s:e.open,o:e.opts.slice(0,3).map((o,i)=>[o[0],'r'+i])}};e.opts.forEach((o,i)=>N['r'+i]={s:o[1]});return{id:'ex:'+e.open.slice(0,20),start:'0',nodes:N}};
function gShow(a,g,id,pre){const n=g.nodes[id];if(!n){exO=null;return}const o=n.o&&n.o.length?n.o.slice(0,9):n.n&&g.nodes[n.n]?[['Go on',n.n]]:null;
 exO=o?{a,g,id,o}:null;dlgSay(a,(pre||'')+cap((n.f?n.f():n.s)||'')+(o?optH(o):''));if(o)sayT=60;else{const T=Math.max(5,(n.s||'').length*.062)+1.5;if(a===el&&el.mode==='tour')el.t=T;if(g.end){const f=g.end;g.end=null;setTimeout(f,T*800)}}}
function talk(a){if(!dlgUp)dlgInit();if(a.job==='smith')return smTalk(a);const p=a.pn;if(a===el&&el.mode==='tour'){if(exO&&exO.a===el)exO=null;el.tg=null;return guideNext()}
 if(a===el&&el.mode==='greet'&&SV['OPEN-S3-01']&&!FLAGS.open&&!(exO&&exO.a===el)){FLAGS.open=1;return gShow(el,svOpen(),'1')}
 if(exO&&exO.a===a){if(exO.o.length===1)return void dlgKey(0);return void gShow(a,exO.g,exO.id)}
 if(a.qh)return void qhTalk(a);if(a!==el&&qTalk(a))return;
 if(!p||a===el&&el.mode!=='follow'&&el.mode!=='wait')return talk0(a);
 const gs=(p.graphs||[]).filter(g=>!FLAGS[g.id]),intro=gs.find(g=>g.id==='QF');if(intro&&a.own){a.tk=(a.tk||0)+1;FLAGS.QF='met';return gShow(a,intro,intro.start)}
 a.tk=(a.tk||0)+1;if(a.tk===1&&p.greet&&a.own)return dlgSay(a,p.greet);
 if(a.shop&&a.tk%2===0)return gShow(a,shopG(a.shop),'m');
 if(a.tk%3===0&&a.own&&gs.length){const g=gs[0];FLAGS[g.id]='seen';return gShow(a,g,g.start)}
 if(a.tk%3===0&&p.ex.length){const e=p.ex[(a.exI=(a.exI||0)+1)%p.ex.length];return gShow(a,exG(e),'0')}
 if(a.tk%4===2&&(!a.own||a.cls==='worker'||a.job||a.cls==='seer'||a.cls==='queen'))return talk0(a);
 const t=dlgTrig(a),hot=p.lines.filter(l=>t.includes(l[0])&&l[1]!==a.lastL),idle=p.lines.filter(l=>l[0]==='idle'&&l[1]!==a.lastL),pool=hot.length&&(dlgR()<.6||!idle.length)?hot:idle;
 if(!pool.length)return talk0(a);dlgSay(a,pool[dlgR()*pool.length|0][1])}
function dlgKey(i){if(!exO||!exO.o[i])return 0;const{a,g,o}=exO,c=o[i],pre=c[0]==='Go on'||/^SHP/.test(g.id)?'':`<i style="opacity:.7">${c[0]}</i><br>`;exO=null;if(c[0]!=='Go on')FLAGS[g.id]=c[0];if(g.onPick)g.onPick(i);
 if(c[1]&&g.nodes[c[1]])gShow(a,g,c[1],pre);else dlgSay(a,pre+'<span style="opacity:.6">…</span>');return 1}
addEventListener('click',e=>{const d=e.target.closest&&e.target.closest('.dopt');if(d)dlgKey(+d.dataset.i)});
function dlgTick(dt){if(!dlgUp){if(agents.length>3&&lots.seeded)dlgInit();return}if(agents.length!==dlgN)dlgInit();if(exO&&$('say').hidden)exO=null;const b=$('bark');
 if(barkA){barkS-=dt;v3.set(barkA.x,barkA.y+2.5,barkA.z).project(cam);if(barkS<=0||v3.z>=1){barkA=null;b.hidden=true}else{b.style.left=(v3.x*.5+.5)*innerWidth+'px';b.style.top=(-v3.y*.5+.5)*innerHeight+'px'}}
 if((barkT-=dt)>0||!started)return;barkT=8+dlgR()*7;const R=x=>x[dlgR()*x.length|0],sh=ks=>{const c=DLG.barks.filter(x=>ks.includes(x[1])&&x[2]!==b.textContent);return c.length?R(c)[2]:0},c=[];
 for(const a of agents){if(a===barkA||!a.pn&&a.cls!=='common')continue;const d=Math.hypot(a.x-PL.x,a.z-PL.z);if(d>20||Math.abs(a.y-PL.y)>9)continue;const L=a.lot,T=dlgTrig(a);let t=0;
  if(a===el){if(el.mode==='follow'&&a.pn&&dlgR()<.5){const l=a.pn.lines.filter(l=>l[0]==='idle'||T.includes(l[0]));t=l.length&&R(l)[1]}}
  else if(a.cls==='worker'||a.job){const k=L&&L.wait&&a.st==='back'?['bark:shortage:'+(L.wait==='st'?'stone':'timber')]:a.climb?['bark:ladder']:a.st==='place'?['bark:brick','bark:work','bark:work']:a.carry&&a.carry.visible?['bark:hod']:hungry?['bark:hungry']:T.includes('house_complete')?['bark:house','bark:house_complete']:a.job&&a.own&&a.pn.barks.length?0:null;t=k?sh(k):k===0?R(a.pn.barks):0}
  else if(a.own&&a.pn.barks&&a.pn.barks.length)t=R(a.pn.barks);
  else if(a.cls==='common')t=sh([a.kid?'amb:child':a.old?'amb:elder':d<6?'amb:player':'amb:'+T[1],'amb:'+T[0],'amb:'+T[1]].concat(T.includes('house_complete')?['amb:house_complete']:[]));
  if(t&&t!==b.textContent)c.push([d,a,t])}
 if(!c.length)return;c.sort((x,y)=>x[0]-y[0]);const p=R(c.slice(0,3));b.textContent=p[2];b.hidden=false;barkA=p[1];barkS=Math.max(4.5,p[2].length*.06);p[1].talk=nowT+3000}
