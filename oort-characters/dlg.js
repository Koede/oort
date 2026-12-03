// ---------- written dialogue (data from dlg/conv.py) ----------
const DLG=JSON.parse(($('dlgdata')||{textContent:'{"npcs":[],"barks":[],"react":[]}'}).textContent);
const DFILE=a=>a.cls==='guide'?['selvari']:a.cls==='queen'||a.cls==='ruler'?['queen-and-court']:a.job==='farmer'||a.job==='baker'?['farmers-and-bakers']:a.job||a.cls==='worker'?['workers']:a.cls==='seer'?['seers']:a.cls==='scholar'?['scholars']:a.cls==='warden'?['wardens']:a.cls==='merchant'||a.cls==='artisan'?['merchants-and-artisans']:a.kid?['children']:a.old?['elders']:['visitors'];
const DTR={quarrier:/quarr/,mason:/mason/,sawyer:/saw/,cutter:/carpent|cutter|fell|wood/,porter:/porter|cart/,farmer:/farm|wheat|reap/,baker:/bak|mill|oven/};
let dlgUp=0,exO=null,barkT=6,barkA=null,barkS=0;
function dlgInit(){dlgUp=1;const used=new Set;
 for(const a of agents){const fs=DFILE(a),c=DLG.npcs.filter(n=>fs.includes(n.file));if(!c.length)continue;const tr=n=>(n.trade||'').toLowerCase();
  let p;if(a.cls==='queen')p=c.find(n=>/ysmeine|queen/i.test(n.name+n.id));else if(a.cls==='guide')p=c[0];
  else{const f=c.filter(n=>!used.has(n.id)&&!/ysmeine/i.test(n.name));p=a.job?f.find(n=>DTR[a.job]&&DTR[a.job].test(tr(n))):a.cls==='worker'?f.find(n=>!Object.values(DTR).some(r=>r.test(tr(n)))):a.cls==='merchant'||a.cls==='artisan'?f.find(n=>(a.cls==='merchant')===/merch|trad|sell|vend|shop/.test(tr(n)))||f[0]:f[0]}
  if(p){used.add(p.id);a.pn=p;a.own=1;if(a.cls!=='queen'&&a.cls!=='guide'){a.name=p.name;if(p.trade&&!a.job&&a.cls!=='worker')a.title=p.trade.split(',')[0]}}
  else{const m=a.job&&c.filter(n=>DTR[a.job]&&DTR[a.job].test(tr(n)));a.pn=m&&m.length?m[agents.indexOf(a)%m.length]:c[agents.indexOf(a)%c.length]}}
 const b=document.createElement('div');b.id='bark';b.hidden=true;b.style.cssText='position:fixed;z-index:1;transform:translate(-50%,-100%);max-width:260px;font-size:13.5px;line-height:1.3;background:var(--panel);padding:5px 10px;border-radius:10px;pointer-events:none;border-bottom:2px solid var(--cyan);text-align:center';document.body.appendChild(b)}
const dlgTrig=a=>{const t=['flow:'+STEP[step(omen.f)].toLowerCase(),'time:'+(night>.5?'night':dayF<.34?'dawn':dayF<.72?'day':'dusk'),'weather:clear'];if(hungry)t.push('hungry');const L=a.lot;if(L&&L.wait)t.push('shortage:'+(L.wait==='st'?'stone':'timber'));if(ST.ashlar<40)t.push('shortage:stone');if(ST.beam<12)t.push('shortage:timber');if(day-(lots.lastDone||-9)<1)t.push('house_complete');return t};
function dlgSay(a,s){a.path=[];a.t=5;a.talk=nowT+7000;a.face=Math.atan2(PL.x-a.x,PL.z-a.z);a.lastL=s;say(a.name,s)}
function talk(a){if(!dlgUp)dlgInit();const p=a.pn;if(!p||a===el&&el.mode!=='follow'&&el.mode!=='wait')return talk0(a);
 a.tk=(a.tk||0)+1;if(a.tk===1&&p.greet&&a.own)return dlgSay(a,p.greet);
 if(a.tk%3===0&&p.ex.length){const e=p.ex[(a.exI=(a.exI||0)+1)%p.ex.length];exO={a,e};dlgSay(a,e.open+'<div style="margin-top:8px;font-size:15px">'+e.opts.slice(0,3).map((o,i)=>`<div class="dopt" data-i="${i}" style="pointer-events:auto;cursor:pointer;padding:3px 0;color:var(--brass)"><b style="display:inline">${i+1}</b>&nbsp; ${o[0]}</div>`).join('')+'</div>');sayT=40;return}
 if(a.tk%4===2&&(!a.own||a.cls==='worker'||a.job||a.cls==='seer'||a.cls==='queen'))return talk0(a);
 const t=dlgTrig(a),hot=p.lines.filter(l=>t.includes(l[0])&&l[1]!==a.lastL),idle=p.lines.filter(l=>l[0]==='idle'&&l[1]!==a.lastL),pool=hot.length&&(Math.random()<.6||!idle.length)?hot:idle;
 if(!pool.length)return talk0(a);dlgSay(a,pool[Math.random()*pool.length|0][1])}
function dlgKey(i){if(!exO||!exO.e.opts[i])return 0;const{a,e}=exO;exO=null;dlgSay(a,`<i style="opacity:.7">${e.opts[i][0]}</i><br>`+e.opts[i][1]);return 1}
addEventListener('click',e=>{const d=e.target.closest&&e.target.closest('.dopt');if(d)dlgKey(+d.dataset.i)});
function dlgTick(dt){if(!dlgUp){if(agents.length>20)dlgInit();return}if(exO&&$('say').hidden)exO=null;const b=$('bark');
 if(barkA){barkS-=dt;v3.set(barkA.x,barkA.y+2.5,barkA.z).project(cam);if(barkS<=0||v3.z>=1){barkA=null;b.hidden=true}else{b.style.left=(v3.x*.5+.5)*innerWidth+'px';b.style.top=(-v3.y*.5+.5)*innerHeight+'px'}}
 if((barkT-=dt)>0||!started)return;barkT=8+Math.random()*7;const R=x=>x[Math.random()*x.length|0],sh=ks=>{const c=DLG.barks.filter(x=>ks.includes(x[1])&&x[2]!==b.textContent);return c.length?R(c)[2]:0},c=[];
 for(const a of agents){if(a===barkA||!a.pn&&a.cls!=='common')continue;const d=Math.hypot(a.x-PL.x,a.z-PL.z);if(d>20||Math.abs(a.y-PL.y)>9)continue;const L=a.lot,T=dlgTrig(a);let t=0;
  if(a===el){if(el.mode==='follow'&&a.pn&&Math.random()<.5){const l=a.pn.lines.filter(l=>l[0]==='idle'||T.includes(l[0]));t=l.length&&R(l)[1]}}
  else if(a.cls==='worker'||a.job){const k=L&&L.wait&&a.st==='back'?['bark:shortage:'+(L.wait==='st'?'stone':'timber')]:a.climb?['bark:ladder']:a.st==='place'?['bark:brick','bark:work','bark:work']:a.carry&&a.carry.visible?['bark:hod']:hungry?['bark:hungry']:T.includes('house_complete')?['bark:house','bark:house_complete']:a.job&&a.own&&a.pn.barks.length?0:null;t=k?sh(k):k===0?R(a.pn.barks):0}
  else if(a.own&&a.pn.barks&&a.pn.barks.length)t=R(a.pn.barks);
  else if(a.cls==='common')t=sh([a.kid?'amb:child':a.old?'amb:elder':d<6?'amb:player':'amb:'+T[1],'amb:'+T[0],'amb:'+T[1]].concat(T.includes('house_complete')?['amb:house_complete']:[]));
  if(t&&t!==b.textContent)c.push([d,a,t])}
 if(!c.length)return;c.sort((x,y)=>x[0]-y[0]);const p=R(c.slice(0,3));b.textContent=p[2];b.hidden=false;barkA=p[1];barkS=Math.max(4.5,p[2].length*.06);p[1].talk=nowT+3000}
