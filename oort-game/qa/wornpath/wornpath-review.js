// wornpath visual review: a strip of eight wear and paving stages on clean flat meadow, shot with our own camera
// (top-down close-ups per stage, orbit burst day, one dusk frame, plus in-game player views).
const {boot,begin}=require('../lib');const fs=require('fs');const path=require('path');
const OUT=process.env.OUT||path.join(__dirname,'wornpath-shots');fs.mkdirSync(OUT,{recursive:true});
const STAGES=[['Trodden',8,0],['Worn',22,0],['Bare',45,0],['Rut',90,0,'bt'],['Deep rut',300,0,'bs'],['Cart road',300,0,'cart'],['Disused',300,0,'old'],['Filling',300,.35],['Filled (gravel)',300,.62],['Stones going in',300,.82],['Paved, grass level',300,1]];
(async()=>{const {b,p,errs}=await boot({viewport:{width:1280,height:720}});await begin(p,800);
 const adv=h=>p.evaluate(hh=>{const o=__oort;OORT.clock.paused=true;let n=0;const d=OORT.clock.day,f=hh/24;while(n<4e5){o.sim(.25);n++;if((OORT.clock.day>d||hh>=12)&&OORT.clock.dayF>=f&&OORT.clock.dayF<f+.02)break}},h);
 await adv(13);
 const setup=await p.evaluate((ST)=>{const W=__wornpath,F=__footsink,t=F.tread,lv=F.lvA,pv=F.paved,solid=F.solid,steep=F.steep;
  // a clean flat block of 9 x 10 cells
  let J=-1,I0=-1;for(let jj=30;jj<=100&&J<0;jj++)for(let ii=5;ii<150&&J<0;ii++){let ok=true;for(let q=0;q<15&&ok;q++)for(let r=-1;r<ST.length*2&&ok;r++){const c=(jj+r)*170+ii+q;if(solid[c]||steep[c]||t[c]>0||pv[c]||lv[c])ok=false}if(ok){J=jj;I0=ii}}
  if(J<0)return{err:'no block'};const lines=[];
  ST.forEach(([nm,n,pp],k)=>{const z0=-229+2*(J+2*k),x0=-169+2*I0+.5,x1=x0+19;const pts=[];for(let s=0;s<=40;s++){const x=x0+(x1-x0)*s/40,z=z0+.6*Math.sin(s/40*Math.PI*2);pts.push([x,z])}
   let cells=[];for(let s=0;s<40;s++)cells=cells.concat(W.line(pts[s][0],pts[s][1],pts[s+1][0],pts[s+1][1],n/1,pp>=.9?3:pp>0?2:0));
   cells=[...new Set(cells)];if(pp>0){for(const c of cells){pv[c]=1;lv[c]=pp>.62?3:2}W.setPave(cells,pp)}
   const ex=ST[k][3];if(ex==='cart'||ex==='old'){if(W.edge){for(let q=1;q<cells.length;q++){const e=W.edge(cells[q-1],cells[q]);if(!e)continue;if(ex==='cart')e.ct=150;else{e.pk=1;e.n=4}}W.setPave(cells,0)}}
   if((ex==='bs'||ex==='bt')&&W.bridge){const g=__oort.hAt(x1+.3,z0),y=g+.45;W.bridge({id:'review'+k,x:x1+.3,z:z0,y,dx:-1,dz:0,w:1.1,kind:ex==='bs'?'stone':'timber'});
    const m=new THREE.Mesh(new THREE.BoxGeometry(6,.12,2.2),new THREE.MeshLambertMaterial({color:ex==='bs'?0xb9b2a2:0x8a6a45}));m.position.set(x1+.3+3,y-.06,z0);W.scene().add(m)}
   lines.push({nm,z:z0,x0,x1})});
  
  W.flush();return{J,I0,lines}},STAGES);
 if(setup.err){console.log(setup.err);process.exit(1)}
 await p.waitForTimeout(4500);await p.evaluate(()=>__wornpath.flush());
 const L=setup.lines,cx=(L[0].x0+L[0].x1)/2,cz=(L[0].z+L[L.length-1].z)/2;
 const shot=async(name,pos,look,fov=50,pl)=>{const d=await p.evaluate(([pos,look,fov,pl])=>{const W=__wornpath,o=__oort;if(pl){o.PL.x=pl[0];o.PL.z=pl[1];o.PL.y=o.hAt(pl[0],pl[1]);o.PL.vy=0}
   const c=new THREE.PerspectiveCamera(fov,1280/720,.05,800);c.position.set(pos[0],pos[1],pos[2]);if(pos[3])c.up.set(0,0,-1);c.lookAt(look[0],look[1],look[2]);
   __R.render(W.scene(),c);return __R.domElement.toDataURL('image/png')},[pos,look,fov,pl]);fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(d.split(',')[1],'base64'));return name+'.png'};
 // stand the player in the middle so the near instances (tufts, pebbles, stones) are built round the strip
 await p.evaluate(([x,z])=>{const o=__oort;o.PL.x=x;o.PL.z=z+30;o.PL.y=o.hAt(x,z+30);o.PL.vy=0;window.__wornpath.flush()},[cx,cz]);await p.waitForTimeout(600);
 await p.evaluate(([x,z])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt(x,z);o.PL.vy=0},[cx,cz]);await p.waitForTimeout(900);
 const files=[];const y0=await p.evaluate(([x,z])=>__oort.hAt(x,z),[cx,cz]);
 // top-down: whole strip, then a close-up of each stage
 files.push(await shot('top-all',[cx,y0+26,cz,1],[cx,y0,cz],50));
 for(let k=0;k<L.length;k++){const x=cx,z=L[k].z;files.push(await shot('top-'+k+'-'+L[k].nm.replace(/[^a-z]/gi,''),[x,y0+4.2,z+.01,1],[x,y0,z],50))}
 // orbit burst, day: three radii, heights, eight angles
 let n=0;for(const[r,h]of[[5,1.7],[10,4],[18,9]])for(let a=0;a<8;a++){const th=a/8*Math.PI*2;files.push(await shot(`orbit-day-${n++}`,[cx+Math.cos(th)*r,y0+h,cz+Math.sin(th)*r],[cx,y0,cz],55))}
 // in-game camera from the player
 for(let a=0;a<3;a++){const th=a/3*Math.PI*2+.4,x=cx+Math.cos(th)*7,z=cz+Math.sin(th)*7;await p.evaluate(([x,z,cx,cz])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt(x,z);o.PL.vy=0;o.setYaw(Math.atan2(-(cx-x),-(cz-z)),-.38)},[x,z,cx,cz]);await p.waitForTimeout(900);const f=`game-${a}.png`;await p.screenshot({path:path.join(OUT,f)});files.push(f)}
 for(const k of[3,4]){const x=L[k].x1+.3,z=L[k].z;files.push(await shot('bridge-'+k+'-side',[x-3.2,y0+1.6,z+3.4],[x,y0+.2,z],55));files.push(await shot('bridge-'+k+'-top',[x-.8,y0+4,z+.01,1],[x-.8,y0,z],55))}
 await p.evaluate(()=>{__wornpath.env={wet:1,snow:0}});for(const k of[3,4,5]){const z=L[k].z;files.push(await shot('rain-'+k,[cx,y0+3.2,z+.01,1],[cx,y0,z],50))}files.push(await shot('rain-orbit',[cx+6,y0+2,cz+5],[cx,y0,cz],55));
 await p.evaluate(()=>{__wornpath.env={wet:0,snow:.75}});for(const k of[2,4]){const z=L[k].z;files.push(await shot('snow-'+k,[cx,y0+3.2,z+.01,1],[cx,y0,z],50))}files.push(await shot('snow-orbit',[cx+6,y0+2,cz+5],[cx,y0,cz],55));
 await p.evaluate(()=>{__wornpath.env=null});
 await p.evaluate(([x,z])=>{const o=__oort;o.PL.x=x;o.PL.z=z;o.PL.y=o.hAt(x,z)},[cx,cz]);
 await adv(19.4);await p.waitForTimeout(500);
 files.push(await shot('dusk-orbit',[cx+9,y0+4,cz+6],[cx,y0,cz],55));files.push(await shot('dusk-top',[cx,y0+14,cz,1],[cx,y0,cz],50));
 const st=await p.evaluate(()=>({stats:__wornpath.stats,inst:{t:__wornpath.inst().t.count,p:__wornpath.inst().p.count,s:__wornpath.stoneTris()},tris:__wornpath.mesh().reduce((s,x)=>s+x.geometry.index.count/3,0),meshes:__wornpath.mesh().length}));
 fs.writeFileSync(path.join(OUT,'manifest.json'),JSON.stringify({setup,files,st,errs:errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e))},null,1));
 console.log(JSON.stringify(st),'errs',errs.filter(e=>!/ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/.test(e)).slice(0,4));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
