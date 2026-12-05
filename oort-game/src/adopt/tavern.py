# adopt group: tavern (Forest, 5 Dec 2026: "a tavern for townsfolk", named the Brass Fish; more taverns as the town grows). ONE file: modules/tavern.js inlined here, wired through the same hooks the bldtypes group uses.
# Runs inside build.py via exec (rep, s available). Inlines the module just before OORT.init (after econ, crafting, enter and the Market Ring exist). Needs the Mason's Yard till (econ) to pay the build; with no econ it only stakes the plot.
# Only new top-level name: BTTAVERN (and window.__TAV). Save section bttavern (order 75). Dawn hook order 69. The 45 m site rule is shared with the four bldtypes sites through window.BT_SITES.
_TV_DIR='/mnt/project-files/oort-game/modules/'
_TV_JS='\n'+open(_TV_DIR+'tavern.js',encoding='utf8').read()
_TV_GLUE=r"""
(function(){try{
  const CLAIMS={};   // kind -> {x,z,r,cells:[[c,oldValue]],cols:[...]}
  const gx=x=>CI(x),gz=z=>CJ(z);
  const cellOk=(x,z)=>{const c=gz(z)*GW+gx(x);return c>=0&&c<NC&&!solid[c]&&tread[c]<6};
  // a free footprint: every cell of the circle is clear (no solid bit of any kind, which includes near water, the Ring and the staging marks), off the footpath cells, on gentle ground, away from the fixed town sites
  const FIX=()=>{const a=[[MY.x,MY.z,12],[BK.x,BK.z,12],[SP.x,SP.z,14],[ML.x,ML.z,14],[QW.x,QW.z,14],[25,-24.5,12],[BZC.x,BZC.z,28]];try{if(typeof SM!=='undefined'&&SM&&SM.x!=null)a.push([SM.x,SM.z,10])}catch(e){}return a};
  function ok(x,z,r){if(x<-150||x>150||z<-205||z>-16)return false;
    for(const f of FIX())if(Math.hypot(x-f[0],z-f[1])<f[2]+r*.6)return false;
    for(let a=-r;a<=r+.01;a+=2)for(let b=-r;b<=r+.01;b+=2){if(a*a+b*b>r*r)continue;if(!cellOk(x+a,z+b))return false}
    let lo=1e9,hi=-1e9;for(let k=0;k<12;k++){const h=hAt(x+Math.cos(k*.5236)*r*.8,z+Math.sin(k*.5236)*r*.8);lo=Math.min(lo,h);hi=Math.max(hi,h)}return hi-lo<=1.1}
  function near(x,z,r){let lot=1e9;for(const L of lots)lot=Math.min(lot,Math.hypot(L.x-x,L.z-z)-(L.rad||5)-r);
    for(const k in CLAIMS){const q=CLAIMS[k];lot=Math.min(lot,Math.hypot(q.x-x,q.z-z)-q.r-r)}
    let path=null,pd=1e9;for(let a=-22;a<=22;a+=2)for(let b=-22;b<=22;b+=2){const px=x+a,pz=z+b,c=gz(pz)*GW+gx(px);if(c<0||c>=NC||tread[c]<6||(solid[c]&1))continue;const d=Math.hypot(a,b);if(d<pd&&d>r*.6){pd=d;path={x:px,z:pz,d}}}
    let lo=1e9,hi=-1e9,sum=0;for(let k=0;k<8;k++){const h=hAt(x+Math.cos(k*.785)*r*.8,z+Math.sin(k*.785)*r*.8);lo=Math.min(lo,h);hi=Math.max(hi,h)}
    for(let k=0;k<10;k++){sum+=hAt(x+Math.cos(k*.628)*16,z+Math.sin(k*.628)*16)}
    return{lot,path,slope:hi-lo,plaza:Math.hypot(x-BZC.x,z-BZC.z),h:hAt(x,z),hAround:sum/10}}
  // claim: mark the footprint circle solid (so findSite, pioneer trails and paving refuse it) and block the walls with rotated strips; release undoes exactly this
  function claim(kind,P,hw,hd,r,ext){const old=CLAIMS[kind];if(old&&old.release)old.release();
    ext=ext||{u:hw+1.5,v0:-hd-1,v1:hd+2};const cr=Math.cos(P.rot),sr=Math.sin(P.rot),R2=Math.hypot(ext.u,Math.max(Math.abs(ext.v0),Math.abs(ext.v1)))+2,cells=[];
    for(let j=gz(P.z-R2);j<=gz(P.z+R2);j++)for(let i=gx(P.x-R2);i<=gx(P.x+R2);i++){const c=j*GW+i;if(c<0||c>=NC||(solid[c]&1))continue;const dx=wx(i)-P.x,dz=wz(j)-P.z,u=dx*cr-dz*sr,v=dx*sr+dz*cr;
      if(Math.abs(u)<=ext.u&&v>=ext.v0&&v<=ext.v1){cells.push(c);solid[c]|=1}}      // the plot: a rotated rectangle round the building and its yard, so findSite, pioneer trails and paving refuse it
    const a=hw+.2,b=hd+.2,cols=[];
    for(let u=-a;u<a-.05;u+=.5){const u1=Math.min(u+.5,a),xs=[];for(const uu of[u,u1])for(const v of[-b,b]){xs.push([P.x+uu*cr+v*sr,P.z-uu*sr+v*cr])}
      const o={x0:Math.min(...xs.map(q=>q[0])),x1:Math.max(...xs.map(q=>q[0])),z0:Math.min(...xs.map(q=>q[1])),z1:Math.max(...xs.map(q=>q[1])),off:false,enter:1};cols.push(o);blk.push(o)}
    const rec={x:P.x,z:P.z,r,cells,cols,release(){for(const c of cells)solid[c]&=~1;for(const o of cols){const i=blk.indexOf(o);if(i>=0)blk.splice(i,1)}if(CLAIMS[kind]===rec)delete CLAIMS[kind]}};
    CLAIMS[kind]=rec;return rec}
  const clock=()=>OORT.clock;
  const M=BTTAVERN;
  Object.assign(M.ENV,{
    seed:()=>WORLD_SEED,THREE,scene,hAt,DR,EC:()=>EC,pay,agents:()=>agents,lots:()=>lots,
    payroll:()=>ecPayroll(),day:()=>clock().day,hour:()=>clock().dayF,center:()=>({x:BZC.x,z:BZC.z}),
    say:t=>{try{say('',t,4)}catch(e){}},cause:c=>{try{OORT.cause&&OORT.cause.log(c)}catch(e){}},
    reach:(x,z)=>{try{const p=astar(BZC.x,BZC.z+20,x,z);if(!p||!p.length)return false;const e=p[p.length-1];return Math.hypot(e[0]-x,e[1]-z)<4}catch(e){return true}},
    ok,near,claim});
  (window.__ENLOTS||(window.__ENLOTS=[])).push(()=>M.lots());
  OORT.on('dawn','bt-tavern',()=>{try{M.dawn()}catch(e){console.warn('[BT] dawn tavern',e)}},{order:69});
  OORT.save.register('bttavern',{version:1,order:75,save:M.save,load:d=>{try{M.load(d)}catch(e){console.warn('[BT] load tavern',e)}}});
  let T0=0,hooked=0;
  OORT.on('frame','tavern',dt=>{T0+=dt;try{M.frame(T0,dt)}catch(e){}
    // townsfolk routines (routines.js place N): send people to the nearest open tavern door instead of the market fallback. Chains onto whatever is there.
    if(!hooked&&window.__RT&&window.__RT.cfg&&window.__RT.cfg.places){hooked=1;const pl=window.__RT.cfg.places,pN=pl.N;pl.N=(a,R)=>{const p=M.nearest(a);return p?{x:p.x,z:p.z}:(pN&&pN(a,R))||null}}},{order:89});
  const place=()=>{try{M.place()}catch(e){console.warn('[BT] place tavern',e)}};
  OORT.sub('world.seeded',()=>{if(!OORT.save.resuming)place()});OORT.sub('save.resumed',place);
  // the doors: one E act per tavern, live once it stands (the interior itself is entered through __ENLOTS like any shop)
  for(let i=0;i<M.cfg.max;i++)acts.push({get x(){const t=M.T[i],d=t&&t.open&&M.door(t);return d?d.x+d.nx*2.6:1e9},get z(){const t=M.T[i],d=t&&t.open&&M.door(t);return d?d.z+d.nz*2.6:1e9},r:2.4,
    lab:()=>{const t=M.T[i];return t&&t.open?M.label(t):''},fn:()=>{const t=M.T[i];return t?M.sit(t):''}});
  window.__TAV={M,acts,ledger:()=>M.ledger(),qaOpen:n=>M.forceOpen(n),claims:CLAIMS};
  OORT.tavern={ledger:()=>M.ledger()};
}catch(e){console.warn('tavern adopt',e)}})();
"""
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","\n// ---------- adopt group: tavern (the Brass Fish and the taverns after it) ----------"+_TV_JS+_TV_GLUE+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
# The interior keeper: prefer the tavern's own keeper over the nearest person (enKeeper in wire-enter). Skipped quietly if another thread changed that line.
_TV_K="const own=a.lot===L?0:a.pn?20:60,d=Math.hypot(a.x-L.x,a.z-L.z)+own;if(d<bd&&d<90)"
if s.count(_TV_K)==1:
    s=s.replace(_TV_K,"const own=a.btw&&L.eid&&L.eid==='bt-'+a.btw?-500:a.lot===L?0:a.pn?20:60,d=Math.hypot(a.x-L.x,a.z-L.z)+own;if(d<bd&&d<90)")
