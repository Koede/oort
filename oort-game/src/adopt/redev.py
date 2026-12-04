# adopt group: redev (redevelopment: apartment blocks replace small houses, the shrine grows to church, temple and cathedral, displaced villagers remember).
# Forest's cards, 3 Dec 2026: "Real friction", "Town decides, you soften", "Diviner style". Module: oort-game/modules/redev.js (pure, node-tested).
# Prefix RD. Globals: REDEV (module), window.__RD (instance and QA). Save section 'redev' (order 86). Dawn hook order 62. Frame hook order 89.
# Reps: KR radii for the new kinds, apartment beds in EF.bl and ovTownBeds, routines homes include apartment rooms. No rnd() calls added.
_RD_MOD=open(__import__('os').environ.get('OORT_RD_MOD','/mnt/project-files/oort-game/modules/redev.js'),encoding='utf8').read()
rep("KR={hall:5,dome:4.4,tower:3.9,great:5.8}","KR={hall:5,dome:4.4,tower:3.9,great:5.8,apartment:9.4,church:10.5,fane:9.4,cathedral:16.4}")
rep("EF.bl=function(){let n=built;","EF.bl=function(){let n=built+(window.__RD?__RD.extraHalls():0);")
rep("function ovTownBeds(){return lots.filter(l=>l.done&&l.kind==='hall').length*6}","function ovTownBeds(){return lots.filter(l=>l.done&&l.kind==='hall').length*6+(window.__RD?__RD.aptBeds():0)}")
_RD_H="homes:()=>lots.filter(l=>l.done&&l.kind==='hall').map(l=>({x:l.x+Math.sin(l.rot)*(l.rad+1.4),z:l.z+Math.cos(l.rot)*(l.rad+1.4)}))"
assert s.count(_RD_H)==2, 'redev: routines homes anchor'
s=s.replace(_RD_H,"homes:()=>window.__RD?__RD.homes():lots.filter(l=>l.done&&l.kind==='hall').map(l=>({x:l.x+Math.sin(l.rot)*(l.rad+1.4),z:l.z+Math.cos(l.rot)*(l.rad+1.4)}))")

# Piece runs (follow-up to v118): the module merges neighbouring bricks into one piece; both bake paths split them back.
_RD_X="function* RDX(ps){for(const p of ps){if(!p||!p.sub||p.one){yield p;continue}for(const[o,l]of p.sub){const q=Object.assign({},p);q.sub=null;q.x=p.x+p.dx*o;q.y=p.y+p.dy*o;q.z=p.z+p.dz*o;if(p.ax==='x')q.sx=l;else q.sz=l;yield q}}}\n"
rep("function bake(L,all){const S=sculpt(),sh=L.shape;for(const p of L.ps){",_RD_X+"function bake(L,all){const S=sculpt(),sh=L.shape;for(const p of RDX(L.ps)){")
rep("function* bksGen(L,ps){const S=sculpt(),sh=L.shape;let k=0;","function* bksGen(L,ps){const S=sculpt(),sh=L.shape;let k=0;ps=RDX(ps);")
# Balconies: lone level-1 decks no longer protect a house (nearly every house has one); the decks come down with it.
rep("__BAL={B,BALC,dense,","__BAL={B,BALC,drop,dense,")
_RD_GLUE=r"""
// ---------- adopt group: redev (redevelopment and displacement) ----------
(function(){try{
 const RX=REDEV,C=RX.CFG,PI2=Math.PI*2;
 const keyA=a=>a&&(a.name||(a.pn&&a.pn.id)||('r'+(a.rtid!=null?a.rtid:agents.indexOf(a))));   // names are unique; persona ids (pn.id) are shared
 const keyL=L=>L.rdk||L.eid||L.id||((L.name||L.kind||'lot')+'|'+Math.round(L.x)+','+Math.round(L.z));
 const RTo=()=>typeof RT!=='undefined'?RT:null,R2o=()=>typeof R2!=='undefined'?R2:null;
 // door points of a lot (apartments: two doors and six rooms each; local +z is the front)
 const dpt=(L,lx,lz)=>({x:L.x+lx*Math.cos(L.rot)+lz*Math.sin(L.rot),z:L.z-lx*Math.sin(L.rot)+lz*Math.cos(L.rot)});
 const doorOf=L=>L.kind==='apartment'?dpt(L,-(L.shape?L.shape[1]-.95:7)/2,(L.shape?L.shape[2]-.95:4.6)+1.2):L.kind==='hall'?{x:L.x+Math.sin(L.rot)*(L.rad+1.4),z:L.z+Math.cos(L.rot)*(L.rad+1.4)}:dpt(L,0,(L.shape?L.shape[2]:6)+2);
 function homes(){const out=[];for(const l of lots){if(!l.done)continue;if(l.kind==='hall')out.push({x:l.x+Math.sin(l.rot)*(l.rad+1.4),z:l.z+Math.cos(l.rot)*(l.rad+1.4)});
   else if(l.kind==='apartment'){const hw=l.shape[1]-.95,hd=l.shape[2]-.95;for(let k=0;k<(C.aptBedsAsHalls+1);k++){const p=dpt(l,(k%2?1:-1)*hw/2+((k>>1)-1)*.7,hd+1.2);out.push(p)}}}return out}
 const homeIdx=p=>{const h=homes();let bi=-1,bd=1e9;h.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<bd){bd=d;bi=i}});return bi};
 function homeOf(a){try{const R2=R2o();if(R2&&R2.hhOf){const h=R2.hhOf(a);if(h&&h.home)return h.home}const RT=RTo();if(RT){const R=RT.stOf(a);if(R.home)return R.home}}catch(e){}return null}
 function setHome(a,p){try{const k=homeIdx(p),R2=R2o();if(R2&&R2.hhOf){const h=R2.hhOf(a);if(h)h.home={k,x:p.x,z:p.z}}const RT=RTo();if(RT){const R=RT.stOf(a);R.home={k,x:p.x,z:p.z};R.dest=null}return true}catch(e){return false}}
 function unhome(a){try{const R2=R2o();if(R2&&R2.hhOf){const h=R2.hhOf(a);if(h)h.home=null}const RT=RTo();if(RT){const R=RT.stOf(a);R.home=null;R.dest=null}}catch(e){}}
 const ordinary=a=>a&&!a.pk&&!a.qh&&a!==el&&(a.cls==='worker'||a.cls==='common')&&!a.captain&&a.name!=='Hesper Lowe';
 function residents(h){const out=[];for(const a of agents){if(!ordinary(a))continue;const p=homeOf(a);if(p&&Math.hypot(p.x-h.door.x,p.z-h.door.z)<3.5)out.push(a)}
  if(!out.length){const c=agents.filter(ordinary).map(a=>[a,Math.hypot(a.x-h.door.x,a.z-h.door.z)]).filter(q=>q[1]<30).sort((p,q)=>p[1]-q[1]||(p[0].rtid|0)-(q[0].rtid|0));for(const q of c.slice(0,3))out.push(q[0])}
  return out.slice(0,8)}
 // which houses may make way: small, finished, plain homes, not hung on the Hanging Streets, not a shop or a foundational building
 // a house is part of the Hanging Streets (never cleared) when it carries a deck above the first level; a lone level-1 deck comes down with it
 const balOf=L=>{try{if(window.__BAL&&__BAL.BALC&&__BAL.BALC.lotKey){const k=__BAL.BALC.lotKey(L);return(__BAL.list||[]).filter(r=>r.house===k)}}catch(e){}return[]};
 const hung=L=>balOf(L).some(r=>(r.level||1)>=2);
 function unBal(L){try{const rs=balOf(L);if(!rs.length)return;const li=__BAL.list;for(const r of rs){if(__BAL.drop)__BAL.drop(r.id);try{if(typeof UPW!=='undefined'&&UPW.decks&&UPW.decks.has('bal:'+r.id))UPW.remove('bal:'+r.id)}catch(e){}const i=li.indexOf(r);if(i>=0)li.splice(i,1)}L.upDoor=null;L.balcony=null}catch(e){console.warn('[RD] balcony',e)}}
 const storeys=L=>L.storeys!=null?L.storeys|0:L.wt?Math.max(1,Math.round((L.wt-.4)/3.5)):1;
 const clearable=L=>L.done&&L.kind==='hall'&&!L.rd&&!L.biz&&!L.job&&!L.trade&&!L.found&&!L.lodge&&!L.own&&!L.tallUp&&!L.pier&&!L.shanty&&!L.noDemolish&&storeys(L)<=2&&!/town hall|inn|lodge|tavern|smithy|forge|bakery/i.test(L.name||'')&&(RDS.qa||(L.doneDay||0)>1)&&!hung(L)&&(RDS.qa||(day-(L.doneDay||0))>=C.aptMinAge)&&Math.hypot(L.x,L.z+60)>20;
 const fixed=()=>{const a=[];try{for(const p of[MY,BK,SP,ML,QW])if(p&&p.x!=null)a.push({x:p.x,z:p.z,rad:12})}catch(e){}a.push({x:25,z:-24.5,rad:10},{x:0,z:-60,rad:16});try{if(typeof BZC!=='undefined')a.push({x:BZC.x,z:BZC.z,rad:24})}catch(e){}
  try{const cl=window.__BT&&__BT.claims;if(cl)for(const k in cl)a.push({x:cl[k].x,z:cl[k].z,rad:cl[k].r,claim:k,shrine:k==='shrine'})}catch(e){}return a};
 // land value: foot traffic within 12 m plus nearness to the plaza
 function lv(x,z){let n=0,t=0;for(let j=CJ(z-12);j<=CJ(z+12);j++)for(let i=CI(x-12);i<=CI(x+12);i++){const c=j*GW+i;if(c<0||c>=tread.length)continue;n++;t+=Math.min(60,tread[c])}return .6*Math.min(1,(n?t/n:0)/14)+.4*Math.exp(-Math.hypot(x,z+66)/70)}
 // the ground takes the new footprint: dry, not too steep (the plinth fills up to 3 m), the water guard does not move it
 function siteOk(kind,x,z,rot){const f=RX.FP[kind],c=Math.cos(rot),s=Math.sin(rot);let lo=1e9,hi=-1e9;
  for(let u=-f[0];u<=f[0]+.01;u+=f[0]/3)for(let v=-f[1];v<=f[1]+.01;v+=f[1]/3){const vv=v+f[2],wx2=x+u*c+vv*s,wz2=z-u*s+vv*c,h=hAt(wx2,wz2);lo=Math.min(lo,h);hi=Math.max(hi,h);if(h<-.3){RDS.why='wet '+h.toFixed(1);return false}}
  // startLot sets L.y to the highest ground in a square of half-side KR-0.6, so the plinth depth is judged the same way
  {const R=(KR[kind]||8)-.6;for(let dx=-R;dx<=R;dx+=1.5)for(let dz=-R;dz<=R;dz+=1.5){const h=hAt(x+dx,z+dz);hi=Math.max(hi,h);lo=Math.min(lo,h)}}
  if(hi-lo>(kind==='apartment'?3.5:5)){RDS.why='steep '+(hi-lo).toFixed(1);return false}return true}
 const bldN=()=>agents.filter(a=>a.cls==='worker'&&!a.job).length;
 const bedsCap=()=>8+EF.bl()*(4+Math.min(3,EF.bl()/10|0))+(window.__OV?__OV.free():0);
 const ENV={day:()=>day,seed:()=>typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,log:t=>{try{log(`Day ${day}: ${t}`)}catch(e){}},
  pop:()=>agents.length,key:keyA,lotKey:keyL,door:doorOf,residents,unhome,
  homes:()=>lots.filter(clearable).map(L=>({L,x:L.x,z:L.z,rad:L.rad||5,key:keyL(L)})),
  others:()=>lots.filter(L=>!clearable(L)).map(L=>({L,x:L.x,z:L.z,rad:L.rad||5})).concat(fixed()),
  lv,siteOk:(k,x,z,r)=>siteOk(k,x,z,r),pressure:()=>{try{if(window.__TGW&&__TGW.short())return true}catch(e){}return agents.length>=bedsCap()*.9},
  canBuild:faith=>ST.ashlar>=(faith?1500:C.aptStone)&&bldN()>=2&&(typeof ecCanFund!=='function'||ecCanFund()||!!(window.__TGW&&__TGW.idleStock&&__TGW.idleStock())),
  shrineOpen:()=>typeof BTSHRINE!=='undefined'&&!!BTSHRINE.S.open&&!!BTSHRINE.site(),
  shrineName:()=>typeof BTSHRINE!=='undefined'&&BTSHRINE.S.name||'the shrine',
  devotion:()=>{if(typeof BTSHRINE==='undefined')return 0;const t=BTSHRINE.S.stats;return(t.offered||0)+(t.rung||0)*.3+(t.visits||0)*.2},
  faithSiteBase:()=>{const s=typeof BTSHRINE!=='undefined'&&BTSHRINE.site();return s?{x:s.x,z:s.z,rot:s.rot||0}:null},
  nameFor:(kind,P)=>{const G=gG(),L={x:P.x,z:P.z,rot:P.rot,y:0,lo:0};try{RX.blueprint(L,kind,G);return L.name}catch(e){return'the new '+kind}},
  lotByKey:k=>lots.find(L=>keyL(L)===k)||null,agentByKey:k=>agents.find(a=>keyA(a)===k)||null,
  demolish:(L,force)=>{if(typeof DB==='undefined'||!DB.execute)return false;unBal(L);const f=DB.settings.foundational,nd=L.noDemolish;try{if(force){DB.settings.foundational='warn';L.noDemolish=0}DB.execute(L)}finally{DB.settings.foundational=f;if(!L.demolished)L.noDemolish=nd}return!!L.demolished},
  rubbleNear:(x,z,r)=>typeof DB!=='undefined'&&(DB.rubble||[]).some(R=>Math.hypot(R.x-x,R.z-z)<r+R.rad),
  claimPlots:(x,z,r)=>{if(typeof DB==='undefined'||!DB.plots)return;for(let i=DB.plots.length-1;i>=0;i--){const p=DB.plots[i];if(Math.hypot(p.x-x,p.z-z)<r+p.rad)DB.plots.splice(i,1)}},
  start:(kind,at,P)=>{const L=startLot(true,kind,{x:at.x,z:at.z,rot:at.rot});if(!L)return null;L.rdk='rd'+P.id;L.startDay=day;if(P.tier)L.noDemolish=1;return L},
  hideShrine:()=>{RDS.hide=1;try{const c=window.__BT&&__BT.claims&&__BT.claims.shrine;if(c&&c.release)c.release()}catch(e){}},
  shrineTo:L=>shrineTo(L),
  rehomeTo:(a,L)=>{const k=agents.indexOf(a)%(C.aptBedsAsHalls+1),hw=L.shape[1]-.95,hd=L.shape[2]-.95;return setHome(a,dpt(L,(k%2?1:-1)*hw/2+((k>>1)-1)*.7,hd+1.2))},
  lodge:a=>{const h=homes();if(!h.length)return false;const p=homeOf(a)||a;let best=null,bd=1e9;for(const q of h){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d>2&&d<bd){bd=d;best=q}}return best?setHome(a,best):false},
  payPerson:(a,dr)=>{try{return Math.round(pay(EC.player,a,dr*DR,'amends for a lost home')/DR)}catch(e){return 0}},
  payPlayer:(dr,why)=>{try{if((EC.player.v||0)<dr*DR)return 0;return Math.round(pay(EC.player,EC.till&&EC.till.bakery||EC.hearth,dr*DR,why)/DR)}catch(e){return 0}},
  hearthPays:(dr,P)=>{try{if(EC.hearth.v<dr*DR*2)return false;const per=Math.ceil(dr/Math.max(1,P.ppl.length));for(const k of P.ppl){const a=agents.find(q=>keyA(q)===k);if(a)pay(EC.hearth,a,per*DR,'Hearth amends for a lost home')}return true}catch(e){return false}},
  hearthGets:dr=>{try{if((EC.player.v||0)<dr*DR)return false;return pay(EC.player,EC.hearth,dr*DR,'a delay for the displaced')>=dr*DR}catch(e){return false}},
  rep:(why,mag)=>{try{OORT.emit('rep.change',{why,mag})}catch(e){}},
  notice:(P,on)=>notice(P,on),rumours:()=>rumours()};
 // the game palette for the blueprints
 const gG=()=>({LIME,SLATE,VERD,BRASS,TIMBER,AMBER,INDIGO,CYAN,blk,mark,seed:typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,last:null,floors:null});
 OORT.handle('lot.blueprint','redev',(L,kind)=>{if(RX.KINDS.indexOf(kind)<0)return;const G=gG();G.floors=RX.hsh(G.seed,'fl',Math.round(L.x),Math.round(L.z))<.45?5:4;return RX.blueprint(L,kind,G)});
 const RDI=RX.make(ENV),RDS={hide:0,posts:new Map(),card:null};
 // ---- shrine handover: the faith building takes the shrine's door, name, alms box and interior ----
 function shrineTo(L){try{if(typeof BTSHRINE==='undefined')return;const LOT=BTSHRINE.lot();BTSHRINE.S.name=L.name;if(!LOT)return;const d=doorOf(L);
   Object.assign(LOT,{name:L.name,x:L.x,z:L.z,y:L.y,rot:L.rot,rad:L.rad,shape:L.shape.slice(),door:{x:d.x,z:d.z,nx:Math.sin(L.rot),nz:Math.cos(L.rot),w:1.8}})}catch(e){console.warn('[RD] shrine handover',e)}}
 // ---- the notice post: a timber post with a parchment notice, nailed up at the first house's door ----
 const MP=new THREE.MeshLambertMaterial({color:0x8a6a47}),MN=new THREE.MeshLambertMaterial({color:0xeadfbd}),MS=new THREE.MeshLambertMaterial({color:0x9b2d2a});
 function notice(P,on){let g=RDS.posts.get(P.id);
  if(!on){if(g){scene.remove(g.m);const i=acts.indexOf(g.act);if(i>=0)acts.splice(i,1);RDS.posts.delete(P.id)}return}
  if(g)return;const h=P.houses[0],base=h?h.door:{x:P.x+Math.sin(P.rot)*(RX.FP[P.kind][1]+3),z:P.z+Math.cos(P.rot)*(RX.FP[P.kind][1]+3)};
  const x=base.x+Math.cos(P.rot)*1.6,z=base.z-Math.sin(P.rot)*1.6,y=hAt(x,z),m=new THREE.Group;m.position.set(x,y,z);m.rotation.y=P.rot;
  const b=(w,hh,d,mat,px,py,pz)=>{const o=new THREE.Mesh(GB,mat);o.scale.set(w,hh,d);o.position.set(px,py,pz);m.add(o)};
  b(.16,2.1,.16,MP,0,1.05,0);b(.9,.62,.05,MP,0,1.75,.09);b(.78,.5,.02,MN,0,1.75,.125);b(.12,.12,.03,MS,0,1.9,.14);b(.5,.03,.02,MS,0,1.62,.14);b(.42,.03,.02,MS,0,1.55,.14);
  scene.add(m);const act={x,z,r:2.6,lab:()=>'Read the notice: '+P.newName,fn:()=>{openCard(P.id);return''}};acts.push(act);RDS.posts.set(P.id,{m,act})}
 // ---- the card: what the notice says and what the player can do (keys 1 to 5 or click; Esc closes) ----
 const esc2=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]);
 function openCard(pid){const P=RDI.S.plans.find(p=>p.id===pid);if(!P)return;closeCard();try{document.exitPointerLock&&document.exitPointerLock()}catch(e){}
  const d=document.createElement('div');d.id='rd-card';d.style.cssText='position:fixed;right:24px;top:18%;width:min(380px,90vw);z-index:30;background:#efe4c6;color:#3b2a1a;border:2px solid #8a6a47;border-radius:6px;padding:14px 16px;font:14px/1.4 Georgia,serif;box-shadow:0 6px 24px rgba(0,0,0,.35)';
  const who=P.ppl.map(k=>RDI.S.mem[k]&&RDI.S.mem[k].n).filter(Boolean);
  const head=P.st==='notice'?`By order of the Hearth: ${esc2(P.houses.map(h=>h.name).join(', ')||'the shrine')} will be cleared in <b>${P.left} day${P.left===1?'':'s'}</b> to make room for <b>${esc2(P.newName)}</b>.`:P.st==='clearing'?`${esc2(P.houses.map(h=>h.name).join(', ')||'The old building')} has come down. Ground for <b>${esc2(P.newName)}</b> is being cleared.`:`<b>${esc2(P.newName)}</b> is going up where ${esc2(P.houses.map(h=>h.name).join(', ')||'the shrine')} stood.`;
  const opts=RDI.options(P);
  d.innerHTML=`<div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#7a5a32">Notice</div><div style="margin:6px 0 8px">${head}</div>`+(who.length?`<div style="font-size:13px;color:#5a4128">Displaced: ${esc2(who.join(', '))}${P.ppl.length?'. '+esc2((RDI.S.mem[P.ppl[0]]||{}).n||'')+' petitions for amends.':''}</div>`:'')+
   `<div style="margin-top:10px">`+(opts.length?opts.map((o,i)=>`<button data-i="${i}" style="display:block;width:100%;text-align:left;margin:4px 0;padding:6px 8px;background:#f7efd9;border:1px solid #b09060;border-radius:4px;color:#3b2a1a;font:13px Georgia,serif;cursor:pointer">${i+1}. ${esc2(o.lab)}</button>`).join(''):'<i>Nothing more you can do here.</i>')+`</div><div style="font-size:11px;color:#7a5a32;margin-top:6px">Keys 1 to ${Math.max(1,opts.length)} · Esc to close</div>`;
  document.body.appendChild(d);RDS.card={el:d,pid,opts,x:PL.x,z:PL.z};d.querySelectorAll('button').forEach(b=>b.onclick=()=>pickCard(+b.dataset.i))}
 function pickCard(i){const c=RDS.card;if(!c||!c.opts[i])return;const r=RDI.act(c.pid,c.opts[i].id);try{say('',r||'',5)}catch(e){}openCard(c.pid)}
 function closeCard(){if(RDS.card){RDS.card.el.remove();RDS.card=null}}
 addEventListener('keydown',e=>{if(!RDS.card)return;if(e.code==='Escape'){closeCard();e.stopImmediatePropagation();e.preventDefault();return}
  const m=/^Digit([1-5])$/.exec(e.code);if(m){pickCard(+m[1]-1);e.stopImmediatePropagation();e.preventDefault()}},true);
 // ---- rumours and grumbles through the bark director ----
 function rumours(){try{if(typeof BARK==='undefined'||!BARK.S||!BARK.S.items)return;const it=BARK.S.items;for(let i=it.length-1;i>=0;i--)if(it[i].rd)it.splice(i,1);
   for(const r of RDI.rumourLines())it.push({t:r.t,g:[r.tag],rd:1})}catch(e){}}
 function hookBarks(){try{if(typeof BARK==='undefined'||!BARK.S||!BARK.S.ctx||BARK.S.ctx._rd)return;const c=BARK.S.ctx,ex=c.extra;
   c.extra=a=>{const t=ex?(ex(a)||[]):[];let near=null;for(const P of RDI.live())if(P.st==='building'&&Math.hypot(a.x-P.x,a.z-P.z)<P.rad+10)near=P.id;for(const g of RDI.tagsFor(keyA(a),near))t.push(g);return t};c._rd=1;rumours()}catch(e){}}
 // ---- talking to a displaced person ----
 if(typeof talk==='function'){const _t=talk;talk=function(a){try{if(a&&a!==el&&ordinary(a)&&typeof dlgSay==='function'){const line=RDI.talk(keyA(a),(a.rdT|0)+day);if(line){a.rdT=(a.rdT|0)+1;return dlgSay(a,line)}}}catch(e){}return _t(a)}}
 // ---- work refusal: a builder with a fresh grudge will not work on the building that took the home (others still can; never stops the site) ----
 if(typeof wkPick==='function'){const _w=wkPick;wkPick=function(a){const k=keyA(a),off=[];
   for(const L of lots)if(L.rdp&&L.active&&!L.done&&RDI.refuse(k,L,agents.filter(b=>b.cls==='worker'&&!b.job).length)){off.push([L,L.crew]);L.crew=0}
   let r;try{r=_w(a)}finally{for(const[L,c]of off)L.crew=c}if(!r&&off.length)r=_w(a);return r}}
 // saves from v118 keyed people by persona id; move every memory to the person's name
 function rekey(){const S=RDI.S,mv={};for(const k of Object.keys(S.mem)){const m=S.mem[k];if(m&&m.n&&m.n!==k){mv[k]=m.n;if(!S.mem[m.n]){m.k=m.n;S.mem[m.n]=m}delete S.mem[k]}}
  for(const P of S.plans)P.ppl=[...new Set(P.ppl.map(k=>mv[k]||k))]}
 // ---- hooks ----
 OORT.on('dawn','redev',()=>{try{hookBarks();RDI.dawn()}catch(e){console.warn('[RD] dawn',e)}},{order:62});
 OORT.on('frame','redev',dt=>{try{if(RDS.hide||RDI.S.tier>0){const g=typeof BTSHRINE!=='undefined'&&BTSHRINE.group();if(g&&g.visible)g.visible=false}
   const c=RDS.card;if(c&&Math.hypot(PL.x-c.x,PL.z-c.z)>6)closeCard()}catch(e){}},{order:89});
 OORT.save.register('redev',{version:1,order:86,save:()=>RDI.save(),load:d=>{try{for(const P of RDI.S.plans)notice(P,false);RDI.load(d);rekey();
   for(const P of RDI.live())if(P.st==='notice')notice(P,true);if(RDI.S.tier>0||RDI.live().some(P=>P.tier===1&&P.st!=='notice'))RDS.hide=1;
   if(RDI.S.tier>0){const L=lots.find(l=>l.rdTier===RDI.S.tier&&l.done);if(L)shrineTo(L)}rumours()}catch(e){console.warn('[RD] load',e)}}});
 try{if(window.__BT&&__BT.ledger){const f=__BT.ledger;__BT.ledger=()=>f().concat(RDI.ledger())}}catch(e){}
 window.__RD={RX,RDI,S:RDI.S,ENV,homes,homeOf,lots:()=>lots,agents:()=>agents,openCard,closeCard,clearable,siteOk,lv,why:()=>RDS.why,
  extraHalls:()=>lots.filter(l=>l.done&&l.kind==='apartment').length*C.aptBedsAsHalls,aptBeds:()=>lots.filter(l=>l.done&&l.kind==='apartment').length*(C.aptBedsAsHalls+1)*6,
  // QA only: plan now, skipping the population and stock gates (the game never calls these)
  qaPlan:kind=>{RDS.qa=1;return window.__RD.qaPlan0(kind)},   // QA only: from here on founding and new houses may be cleared too
  qaPlan0:kind=>{const pop=ENV.pop,pr=ENV.pressure,cb=ENV.canBuild;ENV.pressure=()=>true;ENV.canBuild=()=>true;const sv=[C.aptPop,C.aptLV,C.faith,C.aptMinHouses];C.aptPop=0;C.aptLV=0;C.aptMinHouses=1;if(kind!=='apartment')C.faith=[[0,0],[0,0],[0,0]];
   const so=RDI.S.cool,st=RDI.S.tierWait;RDI.S.cool=0;RDI.S.tierWait=0;let P=null;try{if(kind==='apartment'){const t=RDI.S.tier;RDI.S.tier=3;P=RDI.plan();RDI.S.tier=t}else P=RDI.plan()}finally{ENV.pressure=pr;ENV.canBuild=cb;[C.aptPop,C.aptLV,C.faith,C.aptMinHouses]=sv}return P},
  qaLay:f=>{for(const L of lots)if(L.rdp&&!L.done){const n=Math.min(L.ps.length-1,Math.floor(L.ps.length*f));while(L.n<n){place(L,L.ps[L.n],null);L.n++}}},
  qaFill:L=>{if(!L||L.done)return;while(L.n<L.ps.length){place(L,L.ps[L.n],null);L.n++}},
  qaWhyNot:L=>{const r=[];if(!L.done)r.push('unfinished');if(L.kind!=='hall')r.push('kind');for(const f of['rd','biz','job','trade','found','lodge','own','tallUp','pier','shanty','noDemolish'])if(L[f])r.push(f);if(storeys(L)>2)r.push('storeys');if(hung(L))r.push('balcony');if(Math.hypot(L.x,L.z+60)<=20)r.push('centre');return r.join(',')},
  qaFinish:()=>{for(const L of lots)if(L.rdp&&!L.done){while(L.n<L.ps.length){place(L,L.ps[L.n],null);L.n++}}}};
}catch(e){console.warn('redev adopt',e)}})();
"""
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","\n// ---------- redev module ----------\n"+_RD_MOD.replace("if(typeof module!=='undefined'&&module.exports)","if(false)")+_RD_GLUE+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
