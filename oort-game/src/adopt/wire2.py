# integrator wiring (core): MILE.install, rich-Chest payroll, ledger colours/scroll, bottom strip vs right hint cards. Runs last (sorted name).
rep("#lg td{padding:5px 8px 5px 0;","#lg td{color:#3a2a17;font-size:14px;line-height:1.25;padding:2px 8px 2px 0;")
rep("#lg .bk{width:min(820px,94vw);max-height:88vh;","#lg .bk{width:min(820px,94vw);max-height:94vh;")
rep("#lg .acts{margin-top:12px;display:flex;gap:6px;flex-wrap:wrap}","#lg .acts{margin-top:12px;display:flex;gap:6px;flex-wrap:wrap;position:sticky;bottom:-18px;background:#e8d5a8;padding:8px 0}")
rep("padding:0 16px;pointer-events:none}","padding:0 min(364px,28vw);pointer-events:none}")
rep("EC.chest.v>=16*EC.payroll","EC.chest.v>=16*ecPayroll()")
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});\ntry{if(typeof MILE!=='undefined'&&MILE.install)MILE.install(OORT)}catch(e){console.warn('MILE.install',e)}")
# Forest 27 Nov: Town Hall bricks too shiny in the cracks. Matte the wall materials (higher roughness, softer bump, almost no env reflection).
rep("lime: std({ map: tLime.map, bumpMap: tLime.bump, bumpScale: .035, roughness: .9 })","lime: std({ map: tLime.map, bumpMap: tLime.bump, bumpScale: .005, roughness: 1 })")
rep("flag: std({ map: tFlag.map, bumpMap: tFlag.bump, bumpScale: .025, roughness: .8, envMap: true, envMapIntensity: .08 })","flag: std({ map: tFlag.map, bumpMap: tFlag.bump, bumpScale: .005, roughness: 1 })")
rep("slate: std({ map: tSlate.map, bumpMap: tSlate.bump, bumpScale: .03, roughness: .85 })","slate: std({ map: tSlate.map, bumpMap: tSlate.bump, bumpScale: .006, roughness: 1 })")
# Forest 27 Nov: no random money on the front step (keep the Crown Chest, drop the loose purse pile and coin heap).
rep("const p=await pkGet('prop.purse.pile');if(p)pkAt(pkSize(p,.45),ds.x+2.4,ds.z+.9,1.2);const h=await pkGet('prop.coin.heap');if(h)pkAt(pkSize(h,1.3,'max'),ds.x+1.6,ds.z+1.5,.5);","")
# Forest 27 Nov: a sign floated where the Quiet House was. The Seers' Roll plaque hung on its inner wall; install it only if that house is built.
rep("if(!T||!sc||!doc||ROLL.mesh)return 0;","if(!T||!sc||!doc||ROLL.mesh||!(env.QH||(typeof QH!=='undefined'?QH:{})).built)return 0;")
# The "Hearth Fund too low" notice showed on day 1 while the Chest could still top the Hearth up at the next payday. Say it only when the Chest cannot cover it either.
rep("if(EC&&!ecCanFund())return' · Slowed: the Hearth Fund is too low to start new building'","if(EC&&!ecCanFund()&&EC.chest.v<2*(4*BAND.builder+2*BAND.porter+600*EC.P.brick)*DR)return' · Slowed: the Hearth Fund is too low to start new building'")
# named handles for the shots tool (sweep 27 Nov): animals, carts, boats. Mounts do not exist in the build yet.
rep("get WANDER(){return WANDER},","get WANDER(){return WANDER},get animals(){try{return PKL.anim}catch(e){return[]}},get carts(){try{return CARTS}catch(e){return null}},get boats(){try{return FI.boats}catch(e){return[]}},get mounts(){return null},")
# Zone picker map drew a bare parchment (no land, coast or buildings). Paint terrain, sea, cliffs, buildings and the player over it (translucent, so zones stay visible).
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});\ntry{if(typeof MILE","OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});\ntry{(function(){if(typeof ZONES==='undefined'||!ZONES.drawPicker)return;const dp=ZONES.drawPicker;ZONES.drawPicker=function(ctx,view,W,H,items){dp.apply(this,arguments);try{\n const st=8;for(let py=0;py<H;py+=st)for(let px=0;px<W;px+=st){const w=ZONES.pxToWorld(view,px+st/2,py+st/2,W,H),x=w.x,z=w.z;\n  if(!(x>-160&&x<160&&z>-222&&z<-6)){ctx.fillStyle='rgba(70,120,160,.38)';ctx.fillRect(px,py,st,st);continue}\n  let s=0;try{s=solid[CJ(z)*GW+CI(x)]}catch(e){}const h=hAt(x,z);ctx.fillStyle=s?'rgba(90,70,50,.38)':'rgba(110,150,80,'+(.12+Math.min(.22,Math.max(0,h)/260))+')';ctx.fillRect(px,py,st,st)}\n ctx.fillStyle='rgba(60,40,25,.75)';for(const l of lots){if(!l||l.x===undefined)continue;const q=ZONES.worldToPx(view,l.x,l.z,W,H),r=Math.max(3,((l.shape&&l.shape[1])||3)*view.scale);ctx.fillRect(q.px-r,q.py-r,2*r,2*r)}\n const pp=ZONES.worldToPx(view,PL.x,PL.z,W,H);ctx.fillStyle='#3346A8';ctx.beginPath();ctx.arc(pp.px,pp.py,5,0,6.3);ctx.fill();\n}catch(e){}}})()}catch(e){console.warn('zone map',e)}\ntry{if(typeof MILE")
# 3 Dec (core): a builder or worker hurt in a Torrent scaffold accident (a.hurt = day to rest until) stands idle for the day
for _fn in ('bTick','jTick'):
    rep("function %s(a,dt){"%_fn,"function %s(a,dt){if(a.hurt&&day<a.hurt){a.sit=1;a.swing=0;return}"%_fn)
# 3 Dec (core): nobody wades in the plaza pool: the pond is a keep-out for walkers and carts (blocked() is what routing and the player test against)
rep("function blocked(x,z){","function blocked(x,z){if(typeof WT!=='undefined'&&WT.pond&&WT.pond.rx&&wtPondU(x,z).u<1.02)return true;")
