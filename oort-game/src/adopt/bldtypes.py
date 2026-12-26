# adopt group: bldtypes (issue #52: workshop, inn, shrine, market; modules/workshop.js, inn.js, shrine.js, market.js). One adoption file for four building types.
# Runs inside build.py via exec (rep, s available). Inlines the four modules just before OORT.init, after econ, crafting, enter and the Market Ring exist (their game names are only read inside functions that run later).
# Each type: a seeded lot (hash of WORLD_SEED and the type, no Math.random), a footprint marked solid so no later lot lands on it, a modelled exterior, an interior through window.__ENLOTS, a dawn hook, a save section, and a ledger line (OORT.cause).
# Open conditions are population and coin (never a day number). Money moves only through the econ pay(); each till is registered in EC.till so ecSum counts it. The clock moves only through OORT.clock.setT (the inn's bed).
# Save sections: btworkshop, btinn, btshrine, btmarket (orders 71 to 74, after econ at 50). All helper names stay inside the IIFE below; the only new top-level names are BTWORKSHOP, BTINN, BTSHRINE, BTMARKET.
_BT_DIR='/mnt/project-files/oort-game/modules/'
_BT_JS=''.join('\n'+open(_BT_DIR+n+'.js',encoding='utf8').read() for n in ('workshop','inn','shrine','market'))
_BT_GLUE=r"""
(function(){try{
  const MODS=[['workshop',BTWORKSHOP,71],['inn',BTINN,72],['shrine',BTSHRINE,73],['market',BTMARKET,74]];
  const CLAIMS={};   // kind -> {x,z,r,cells:[[c,oldValue]],cols:[...]}
  const gx=x=>CI(x),gz=z=>CJ(z);
  const cellOk=(x,z)=>{const c=gz(z)*GW+gx(x);return c>=0&&c<NC&&!solid[c]&&tread[c]<6};
  // a free footprint: every cell of the circle is clear (no solid bit of any kind, which includes near water, the Ring and the staging marks), off the footpath cells, on gentle ground, away from the fixed town sites
  const FIX=()=>{const a=[[MY.x,MY.z,12],[BK.x,BK.z,12],[SP.x,SP.z,14],[ML.x,ML.z,14],[QW.x,QW.z,14],[25,-24.5,12],[BZC.x,BZC.z,28]];try{if(typeof SM!=='undefined'&&SM&&SM.x!=null)a.push([SM.x,SM.z,10])}catch(e){}return a};
  function ok(x,z,r,tol){if(x<-150||x>150||z<-205||z>-16)return false;
    for(const f of FIX())if(Math.hypot(x-f[0],z-f[1])<f[2]+r*.6)return false;
    for(let a=-r;a<=r+.01;a+=2)for(let b=-r;b<=r+.01;b+=2){if(a*a+b*b>r*r)continue;if(!cellOk(x+a,z+b))return false}
    let lo=1e9,hi=-1e9;for(let k=0;k<12;k++){const h=hAt(x+Math.cos(k*.5236)*r*.8,z+Math.sin(k*.5236)*r*.8);lo=Math.min(lo,h);hi=Math.max(hi,h)}return hi-lo<=(tol||1.1)}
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
  const common={
    seed:()=>WORLD_SEED,THREE,scene,hAt,DR,EC:()=>EC,pay,agents:()=>agents,
    payroll:()=>ecPayroll(),day:()=>clock().day,hour:()=>clock().dayF,center:()=>({x:BZC.x,z:BZC.z}),
    anchor:k=>({mason:{x:MY.x,z:MY.z},gate:{x:73,z:-6},pool:{x:25,z:-24.5}})[k],
    say:t=>{try{say('',t,4)}catch(e){}},cause:c=>{try{OORT.cause&&OORT.cause.log(c)}catch(e){}},
    price:id=>CRAFT.price(id),itemName:id=>CRAFT.ITEM[id]?CRAFT.ITEM[id].name:id,items:()=>Object.values(CRAFT.ITEM),
    addItem:(id,n)=>CRAFT.add(id,n,0,CRAFT.now())>0,
    wind:()=>{try{return typeof GN!=='undefined'&&GN.wind!=null?Math.max(0,Math.min(1,GN.wind)):.25}catch(e){return .25}},
    // sleep to first light: the clock moves only through OORT.clock.setT; the next dawn roll then fires in the normal sim
    sleep:()=>{try{const c=clock(),f=c.dayF;if(!(f>=.79||f<.22))return false;c.setT((f>=.5?Math.floor(c.T)+1:Math.floor(c.T))+.215);return true}catch(e){return false}},
    // can people walk there from the plaza? (the game's own A* ends on the target cell when a route exists)
    reach:(x,z)=>{try{const p=astar(BZC.x,BZC.z+20,x,z);if(!p||!p.length)return false;const e=p[p.length-1];return Math.hypot(e[0]-x,e[1]-z)<4}catch(e){return true}},
    ok,near,claim};
  for(const[k,M,ord]of MODS){Object.assign(M.ENV,common);
    (window.__ENLOTS||(window.__ENLOTS=[])).push(()=>M.lots());
    OORT.on('dawn','bt-'+k,()=>{try{M.dawn()}catch(e){console.warn('[BT] dawn '+k,e)}},{order:66+ord%10});
    OORT.save.register('bt'+k,{version:1,order:ord,save:M.save,load:d=>{try{M.load(d)}catch(e){console.warn('[BT] load '+k,e)}}})}
  let T0=0;OORT.on('frame','bldtypes',dt=>{T0+=dt;for(const m of MODS){try{m[1].frame(T0,dt)}catch(e){}}},{order:88});
  const placeAll=()=>{for(const m of MODS){try{if(!m[1].S.site||!m[1].group())m[1].place()}catch(e){console.warn('[BT] place '+m[0],e)}}};
  OORT.sub('world.seeded',()=>{if(!OORT.save.resuming)placeAll()});OORT.sub('save.resumed',placeAll);
  // the doors and counters: one E act per place, only live once the building stands
  const front=(M,d)=>{const l=M.lot();if(!l||!M.S.open)return{x:1e9,z:1e9};return{x:l.door.x+l.door.nx*d,z:l.door.z+l.door.nz*d}};
  const act=(M,d,lab,fn,r)=>acts.push({get x(){return front(M,d).x},get z(){return front(M,d).z},r:r||2.2,lab:()=>M.S.open?lab():'',fn:()=>fn()});
  act(BTWORKSHOP,2.4,()=>BTWORKSHOP.label(),()=>BTWORKSHOP.buy());
  act(BTINN,2.6,()=>BTINN.label(),()=>BTINN.rest());
  act(BTMARKET,3.6,()=>BTMARKET.label(),()=>BTMARKET.buy(),2.6);
  act(BTSHRINE,8.2,()=>BTSHRINE.offerLabel(),()=>BTSHRINE.offer());
  act(BTSHRINE,6.5,()=>BTSHRINE.bellLabel(),()=>BTSHRINE.ring());
  window.__BT={W:BTWORKSHOP,I:BTINN,S:BTSHRINE,M:BTMARKET,claims:CLAIMS,ledger:()=>MODS.map(m=>m[1].ledger()).filter(Boolean),
    // QA only: open every building without the population and coin test (screenshots, tests); the game never calls it
    qaOpen:()=>{for(const m of MODS)m[1].forceOpen()}};
  OORT.bldtypes={ledger:()=>window.__BT.ledger()};
}catch(e){console.warn('bldtypes adopt',e)}})();
"""
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","\n// ---------- adopt group: bldtypes (workshop, inn, shrine, market) ----------"+_BT_JS+_BT_GLUE+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
