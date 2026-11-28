# adopt group: zones (modules/zones.js + modules/zpick.js). Building zones, plots, map picker (key K), cancel-with-refund. See modules/zones.ADOPT.md.
# Runs inside build.py via exec (rep, s available). Inlines both modules just before OORT.init (after steer.js, found.js, econ, OORT.save exist).
# Only globals added: ZONES, ZPICK (the module consts). All glue lives in an IIFE. Save section: 'zones' (order 67; steer keeps its own 'stake' section).
# Money: nothing here moves coin. Cancel refunds MATERIALS (bricks -> ST.ashlar, planks -> ST.beam) at demolish rates; any future coin refund must use econ pay().
_ZN_DIR='/mnt/project-files/oort-game/modules/'
_ZN_BLOCK=("\n// ---------- adopt group: zones (zones.js, zpick.js) ----------\n"
  +open(_ZN_DIR+'zones.js',encoding='utf8').read()+"\n"+open(_ZN_DIR+'zpick.js',encoding='utf8').read()+"\n"
  +r"""(function(){try{
  const Z={zones:[],plots:[],orders:[],stake:null,pend:null,panel:null,nz:1};
  const seed=()=>String(typeof WORLD_SEED!=='undefined'?WORLD_SEED:'');
  const open1=(x,z)=>{try{const c=CJ(z)*GW+CI(x);if(solid[c])return false;if(x<-160||x>160||z<-222||z>-6)return false;
    const g=Math.abs(hAt(x+3,z)-hAt(x-3,z))+Math.abs(hAt(x,z+3)-hAt(x,z-3));return g<=2.6}catch(e){return false}};
  const free=(x,z,r)=>open1(x,z)&&!lots.some(L=>Math.hypot(L.x-x,L.z-z)<(L.rad||5)+r+1.5);
  const say2=(a,b)=>{try{if(typeof fxToast==='function')fxToast(a,b||'');else if(typeof log==='function')log(a+(b?'. '+b+'.':'.'))}catch(e){}};
  // game building kind (FK) -> a module kind that scores against the zone kinds
  const KMAP={hall:'house',dome:'temple',tower:'mason'};
  function addZone(a){const z=ZONES.makeZonePoly('z'+(Z.nz++),a.kind,a.pts);if(!z)return;Z.zones.push(z);
    for(const p of ZONES.layoutPlots(z,seed(),12,{rad:6,gap:2,ground:(x,y)=>open1(x,y)}))Z.plots.push(p);say2('Zone marked',z.kind+', '+Z.plots.filter(p=>p.zone===z.id).length+' plots')}
  function onAct(a){try{
    if(a.type==='zone')addZone(a.zone);
    else if(a.type==='stake'){Z.stake={x:a.x,z:a.z};if(typeof skPlace==='function')skPlace(a.x,a.z)}
    else if(a.type==='stakePull'){Z.stake=null;if(typeof skPull==='function')skPull()}
    else if(a.type==='close'){closeP()}
  }catch(e){console.warn('zones action',e)}}
  function closeP(){if(Z.panel&&Z.panel.el&&Z.panel.el.parentNode)Z.panel.el.parentNode.removeChild(Z.panel.el);Z.panel=null}
  function openP(){if(Z.panel){closeP();return}
    const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(30,24,16,.55)';
    document.body.appendChild(host);
    const p=ZPICK.mount(document,host,onAct,{inLand:(x,z)=>x>-160&&x<160&&z>-222&&z<-6,solid:(x,z)=>{try{return !!solid[CJ(z)*GW+CI(x)]}catch(e){return true}},
      slope:(x,z)=>Math.abs(hAt(x+3,z)-hAt(x-3,z))+Math.abs(hAt(x,z+3)-hAt(x,z-3)),zones:()=>Z.zones,start:{cx:0,cz:-100,scale:2,stake:Z.stake}});
    p.el=host;Z.panel=p;
    const r=p.el.firstChild;if(r&&r.style)r.style.cssText='background:#efe6d2;color:#2b2218;padding:10px;border:2px solid #8A6A47;font:14px Georgia,serif;max-width:96vw';}
  // site choice: only when the player has zoned for this kind and a plot is open; otherwise the organic footpath search runs untouched
  if(typeof findSite==='function'){const f0=findSite;findSite=function(rad,bias){
    try{const fk=(typeof FK==='string'&&FK)||'hall',mk=KMAP[fk];
      if(mk&&Z.plots.length){const ok=Z.plots.filter(p=>p.state==='open'&&free(p.x,p.z,rad));
        const built=lots.filter(l=>l.done||l.active).map(l=>({kind:l.zkind||(l.kind==='hall'?'house':l.kind),x:l.x,z:l.z}));
        const p=ZONES.chooseSite(mk,ok,built,seed(),{stakeBonus:(typeof skBonus==='function')?skBonus:null});
        if(p){p.state='taken';Z.pend=p;return{x:p.x,z:p.z,rot:Math.atan2(-p.x,-66-p.z)}}}}catch(e){console.warn('zones site',e)}
    return f0(rad,bias)}}
  // each lot started on a zone plot gets an order
  if(typeof startLot==='function'){const s0=startLot;startLot=function(){Z.pend=null;const L=s0.apply(this,arguments),p=Z.pend;Z.pend=null;
    try{if(L&&p&&Math.hypot(L.x-p.x,L.z-p.z)<1){const o=ZONES.newOrder('o'+Z.orders.length+'.'+p.id,L.kind,p.id);L.zorder=o.id;L.zkind=KMAP[L.kind];Z.orders.push(o)}
      else if(p&&!L)p.state='open'}catch(e){}return L}}
  // cancel a build order (free before materials are used; refund at demolish rates after). Materials, not coin, so no pay() is involved.
  function cancel(L){try{const o=L&&Z.orders.find(q=>q.id===L.zorder);if(!o)return{ok:false,reason:'not a zone order'};
    if(o.used===0&&(L.n|0)>0)ZONES.useMaterials(o,L.n|0,'bricks');
    const r=ZONES.cancelOrder(o,Z.plots);if(r.ok){if(typeof ST!=='undefined'){ST.ashlar+=r.refund.bricks||0;ST.beam=(ST.beam||0)+(r.refund.planks||0)}
      L.cancelled=true;try{OORT.emit('zones.cancelled',{lot:L,refund:r.refund,refunded:r.refunded})}catch(e){}}return r}catch(e){return{ok:false,reason:String(e)}}}
  addEventListener('keydown',e=>{if(e.code!=='KeyK'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test((e.target&&e.target.tagName)||''))return;
    if(typeof started!=='undefined'&&!started)return;openP()});
  if(window.OORT&&OORT.save&&OORT.save.register)OORT.save.register('zones',{version:1,order:67,
    save:()=>ZONES.save({zones:Z.zones,plots:Z.plots,orders:Z.orders,stake:Z.stake}),
    load:v=>{const m=ZONES.migrate(v);Z.zones=m.zones||[];Z.plots=m.plots||[];Z.orders=m.orders||[];Z.stake=m.stake||null;Z.nz=Z.zones.length+1},
    migrate:{0:v=>v}});
  const ZN={Z,cancel,open:openP,skyline:()=>ZONES.skylineLine({})};window.ZN=ZN;setTimeout(()=>{try{window.__oort&&(window.__oort.ZN=ZN)}catch(e){}},0);
}catch(e){console.warn('zones adopt',e)}})();
""")
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",_ZN_BLOCK+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
rep("G plant a stake ·","G plant a stake · K zone map ·")
