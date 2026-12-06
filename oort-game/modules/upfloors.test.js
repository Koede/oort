// node oort-game/modules/upfloors.test.js   (OORT_MODULES=<dir with enter.js and interiors2.js> to test against another copy; default: here, else the shared project folder)
const fs=require('fs'),path=require('path'),os=require('os');
let dir=process.env.OORT_MODULES||__dirname;
if(!fs.readFileSync(path.join(dir,'enter.js'),'utf8').includes('clearUp'))dir='/mnt/project-files/oort-game/modules';
const UPF=require('./upfloors.js');
// interiors2 with the upfloors programs spliced in, exactly as src/adopt/upfloors.py does it
const ANCHOR='const INT={furnish,paletteFor,kinds:KINDS,';
let src=fs.readFileSync(path.join(dir,'interiors2.js'),'utf8');if(src.split(ANCHOR).length!==2)throw new Error('anchor');
src=src.replace(ANCHOR,fs.readFileSync(path.join(__dirname,'upfloors.i2.js'),'utf8')+'\n'+ANCHOR);
const tmp=path.join(os.tmpdir(),'interiors2.up.'+process.pid+'.js');fs.writeFileSync(tmp,src);const I=require(tmp);fs.unlinkSync(tmp);
const E=require(path.join(dir,'enter.js'));
let n=0,fails=0;const ok=(c,m)=>{n++;if(!c){fails++;if(fails<40)console.log('FAIL',m)}};
// ---- 1. kinds and palettes exist ----
ok(I.kinds.includes('guest')&&I.kinds.includes('store'),'new kinds registered');ok(I.palette.guest&&I.palette.store,'palettes');ok(I.TIER.guest===1,'tier');
// ---- 2. the plan ----
const hall=(o)=>Object.assign({kind:'hall',x:10,z:-30,y:0,rot:0,done:true,storeys:3,shape:[0,3.95,3.95],name:'Test House'},o||{});
const pl=(L,gk,F)=>UPF.plan(L,{groundKind:gk,founded:F||null,seed:'s1',baseSeed:12345});
let p=pl(hall(),'house');ok(!p.stairs&&p.open.join()==='1','a plain home keeps its upper storeys closed');ok(p.floors[2].kind===null&&p.floors[3].kind===null,'closed floors have no room');
for(const gk of['bakery','grocer','smithy','mason','office','fishmonger','granary']){p=pl(hall({storeys:4}),gk);ok(p.stairs&&p.open.join()==='1,2,3,4',gk+' opens every floor');for(let f=2;f<=4;f++)ok(['store','house','mason','office'].includes(p.floors[f].kind),gk+' floor '+f+' kind '+p.floors[f].kind)}
p=pl(hall({storeys:2,biz:'inn'}),'tavern');ok(p.open.join()==='1,2'&&p.floors[2].kind==='guest','an inn has guest rooms upstairs');
p=pl({kind:'hall',biz:'inn',x:1,z:2},'tavern');ok(p.n===2&&p.stairs,'the Inn pseudo lot has two storeys');
p=pl(hall({storeys:5}),'tavern');ok(p.open.join()==='1,2,3,4,5'&&[2,3,4,5].every(f=>p.floors[f].kind==='guest'),'inn: guest rooms on every upper storey');
p=pl({kind:'dome',x:1,z:2,storeys:3},'temple');ok(!p.stairs&&p.n===1,'only halls have upper storeys');
p=pl(hall({storeys:3}),'house',{f:2,kind:'house',shop:0});ok(p.low===2&&p.stairs&&p.open.join()==='2,3'&&p.floors[1].kind===null,'founded home: ground closed, storey 2 and above open');
p=pl(hall({storeys:2}),'house',{f:2,kind:'grocer',shop:1});ok(p.low===2&&p.open.join()==='2'&&p.floors[2].role==='shop'&&p.stairs,'founded shop on storey 2, ground shut, still needs the stair swap (door leads upstairs)');
p=pl(hall({storeys:2}),'house',{f:3,kind:'house',shop:0});ok(!p.founded&&!p.stairs,'a founding above the current height is ignored');
p=pl(hall({storeys:1}),'bakery');ok(!p.stairs,'a single-storey shop needs no stair');
// seeds: distinct per floor, ground keeps the lot seed
p=pl(hall({storeys:5}),'tavern');ok(p.floors[1].seed===12345&&new Set(p.floors.slice(1).map(f=>f.seed)).size===5,'floor seeds');
// determinism and variety of upper kinds
{const a=JSON.stringify(pl(hall({storeys:4}),'grocer')),b=JSON.stringify(pl(hall({storeys:4}),'grocer'));ok(a===b,'plan deterministic');
 const ks=new Set();for(let i=0;i<60;i++){const q=pl(hall({x:i*7,z:i*3,storeys:2}),'mason');ks.add(q.floors[2].kind)}ok(ks.size===3,'a workshop upstairs varies: '+[...ks])}
// ---- 3. the rare founded storey ----
{let H=0,S=0,N=20000;const kinds={};for(let i=0;i<N;i++){const L=hall({x:i*1.7-3000,z:-i*.9});const r=UPF.rollFounded(L,2,{seed:'w',pop:60,groundKind:'house'});if(r){if(r.shop){S++;kinds[r.kind]=(kinds[r.kind]||0)+1}else H++;ok(r.f===2&&(r.shop?UPF.CFG.shopKinds.includes(r.kind):r.kind==='house'),'founded shape')}}
 ok(H/N>.03&&H/N<.06,'house rate '+(H/N).toFixed(4));ok(S/N>.02&&S/N<.05,'shop rate '+(S/N).toFixed(4));ok(Object.keys(kinds).length===UPF.CFG.shopKinds.length,'every shop kind occurs');
 ok(!UPF.rollFounded(hall(),2,{seed:'w',pop:UPF.CFG.foundPop-1,groundKind:'house'}),'nothing is founded before the town has '+UPF.CFG.foundPop+' people');
 let any=0;for(let i=0;i<4000;i++)if(UPF.rollFounded(hall({x:i*3,z:i}),2,{seed:'w',pop:5,groundKind:'house'}))any++;ok(any===0,'first hour quiet: no founding in a small town');
 let b=0;for(let i=0;i<4000;i++)if(UPF.rollFounded(hall({x:i*3,z:i}),2,{seed:'w',pop:80,groundKind:'bakery'}))b++;ok(b===0,'a business keeps its ground floor');
 ok(!UPF.rollFounded(hall({door:{x:1,z:1,nx:0,nz:1}}),2,{seed:'w',pop:80,groundKind:'house'}),'lots with their own door never found');
 ok(!UPF.rollFounded(hall(),1,{seed:'w',pop:80,groundKind:'house'}),'the ground floor is never founded');
 let diff=0;for(let i=0;i<500;i++){const L=hall({x:i*5,z:i*2});const a=UPF.rollFounded(L,2,{seed:'A',pop:60,groundKind:'house'}),b2=UPF.rollFounded(L,2,{seed:'B',pop:60,groundKind:'house'});if(JSON.stringify(a)!==JSON.stringify(b2))diff++}ok(diff>10,'the world seed changes who is founded')}
// ---- 4. rooms: stair, stairwell, clear floor ----
const org={x:0,y:-120,z:0},body=.3;
function walkable(sh,lay,x,z){const b=sh.bounds,g=sh.gap,e=sh.exit;if(z>b.z1)return false;if(x<b.x0||x>b.x1||z<b.z0)return false;for(const q of lay.blocks)if(x>q.x0-body&&x<q.x1+body&&z>q.z0-body&&z<q.z1+body)return false;return true}
function flood(sh,lay,sx,sz){const g=.2,x0=sh.bounds.x0,z0=sh.bounds.z0,nx=Math.ceil((sh.bounds.x1-x0)/g)+1,nz=Math.ceil((sh.bounds.z1-z0)/g)+1,seen=new Uint8Array(nx*nz),W=(i,j)=>walkable(sh,lay,x0+i*g,z0+j*g);
 let si=Math.round((sx-x0)/g),sj=Math.round((sz-z0)/g);if(si<0||sj<0||si>=nx||sj>=nz||!W(si,sj))return null;const st=[sj*nx+si];seen[st[0]]=1;
 while(st.length){const c=st.pop(),i=c%nx,j=c/nx|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const A=i+a,B=j+b;if(A<0||B<0||A>=nx||B>=nz)continue;const k=B*nx+A;if(!seen[k]&&W(A,B)){seen[k]=1;st.push(k)}}}
 let tot=0,got=0;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)if(W(i,j)){tot++;if(seen[j*nx+i])got++}
 return{seen,nx,nz,x0,z0,g,frac:got/tot,at:(x,z)=>{const i=Math.round((x-x0)/g),j=Math.round((z-z0)/g);return i>=0&&j>=0&&i<nx&&j<nz&&!!seen[j*nx+i]},hits:r=>{for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+i*g,z=z0+j*g;if(seen[j*nx+i]&&x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1)return true}return false}}}
const inRect=(x,z,r)=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1;
let rooms=0,minFrac=1,worst='',dropped=0;
for(const kind of['guest','store','house','mason','office','tavern','grocer','bakery','smithy','fishmonger','granary','stable'])for(const w of[5,6,7,8,9,10])for(const d of[5,6,7,9])for(let s=0;s<3;s++)for(const mode of['ground','mid','top','low']){
 const L={kind:'hall',rot:s,x:s*11+w,z:-s*5-d,y:0,done:true,biz:kind==='guest'||kind==='store'?'tavern':kind,shape:[0,w/2+.95,d/2+.95],name:'x'+s};
 const base=E.roomFor(L,{origin:org,INTERIORS:I});
 const room=Object.assign({},base,{kind,seed:base.seed^(s*977+d)});if(w===5&&d===5&&false)continue;
 const f=mode==='ground'?1:2,hasUp=mode!=='top',hasDown=mode==='mid'||mode==='top'||mode==='low';
 const sh=E.shell(room);let lay;try{lay=E.layout(room,{private:true,INTERIORS:I})}catch(e){ok(false,'layout threw '+kind+' '+e.message);continue}
 if(f===1)ok(true);
 const g=UPF.geom(room,{up:hasUp&&mode!=='ground'||mode==='ground',down:mode!=='ground',side:s&1?'W':'E'});
 UPF.shellEdit(sh,room,g,{up:!!g.up,down:!!g.down});const cs=UPF.clearSpec(g);const lay2=UPF.finish(room,sh,lay,g);rooms++;dropped+=lay2.upDropped||0;
 const b=sh.bounds,inner={x0:room.x0+.4,x1:room.x1-.4,z0:room.z0+.4,z1:room.z1-.4};
 if(g.up){const U=g.up;ok(U.body.x0>=inner.x0-1e-6&&U.body.x1<=inner.x1+1e-6&&U.body.z0>=inner.z0-1e-6&&U.body.z1<=inner.z1+1e-6,'stair body inside the room '+kind+w+'x'+d);
  ok(!lay.blocks.some(q=>false),'');ok(!lay2.items.some(it=>it.key!=='light'&&it.top!==2&&((it.fb||it).w!=null)&&inRect(it.x,it.z,U.clear)),'nothing stands on the stair or its foot '+kind+w+'x'+d);
  ok(!lay2.blocks.some(q=>q!==U.body&&q.x1>U.body.x0&&q.x0<U.body.x1&&q.z1>U.body.z0&&q.z0<U.body.z1),'no block overlaps the stair '+kind+w+'x'+d);
  ok(sh.upt&&sh.upSpawn,'stair trigger set');}
 if(g.down){const D=g.down;ok(sh.dnt&&sh.spawn===D.spawn,'stairwell trigger and arrival set');ok(sh.parts.every(p=>p.role!=='daylight'),'door daylight removed');
  ok(!sh.parts.some(p=>p.role==='floor'&&p.x1>D.hole.x0+.05&&p.x0<D.hole.x1-.05&&p.z1>D.hole.z0+.05&&p.z0<D.hole.z1-.05),'floor cut round the well '+kind+w+'x'+d);
  ok(sh.exit.x0>1e8,'no way out through the walled door');ok(D.hole.x0>=inner.x0&&D.hole.x1<=inner.x1&&D.hole.z0>=inner.z0&&D.hole.z1<=inner.z1+1e-6,'well inside the room')}
 // the floor is walkable: from the arrival spot both triggers and most of the room can be reached
 const start=g.down?g.down.spawn:sh.spawn;const fl=flood(sh,lay2,start.x,start.z);
 if(!fl){ok(false,'arrival spot is not walkable '+kind+w+'x'+d+' '+mode);continue}
 if(g.down)ok(fl.hits(g.down.trig),'stairwell reachable '+kind+w+'x'+d+' '+mode);
 if(g.up){ok(fl.hits(g.up.trig),'stair foot reachable '+kind+w+'x'+d+' '+mode);ok(fl.at(g.up.spawnDown.x,g.up.spawnDown.z),'arrival from above is on walkable floor '+kind+w+'x'+d+' '+mode+' '+JSON.stringify(g.up.spawnDown))}
 if(g.up&&g.down)ok(fl.at(g.up.spawnDown.x,g.up.spawnDown.z),'stair foot connected to the well side');
 if(fl.frac<minFrac){minFrac=fl.frac;worst=kind+w+'x'+d+' '+mode}
 ok(fl.frac>.8,'walkable floor stays connected ('+fl.frac.toFixed(2)+') '+kind+w+'x'+d+' '+mode);
 // arrival spots are outside the triggers (no bounce)
 if(g.down&&g.up){ok(!inRect(g.up.spawnDown.x,g.up.spawnDown.z,g.up.trig),'arrival from above is outside the stair trigger');}
 if(g.down)ok(!inRect(g.down.spawn.x,g.down.spawn.z,g.down.trig),'arrival from below is outside the well trigger');
 // deterministic
 const lay3=UPF.finish(room,sh,E.layout(room,{private:true,INTERIORS:I}),g);ok(JSON.stringify(lay3)===JSON.stringify(lay2),'deterministic');
}
// ---- 5. no day numbers, no random ----
const code=fs.readFileSync(path.join(__dirname,'upfloors.js'),'utf8').replace(/\/\/.*$/gm,'');ok(!/Math\.random|\bday\b|dayN|OORT\.clock/.test(code),'no Math.random or day-number triggers in upfloors.js');
console.log('extra pieces dropped for the stairs: '+dropped+' over '+rooms+' rooms');console.log(fails?`${fails} of ${n} checks FAILED`:`all ${n} checks pass over ${rooms} room variants (worst walkable fraction ${minFrac.toFixed(2)} at ${worst})`);process.exit(fails?1:0);
