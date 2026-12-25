// Preview and check the civic buildings without building the game:  node qa/civics-preview.js [id ...]   (no id = all)
// Writes <out>/<id>.png (outside, room from above, room from the door) and fails if the room's furniture breaks a rule.
// OUT=dir (default qa/shots/civics). Needs playwright and test/three.min.js.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=path.join(__dirname,'..'),mod=f=>fs.readFileSync(path.join(root,'modules',f),'utf8');
const want=process.argv.slice(2),files=fs.readdirSync(path.join(root,'modules/civics')).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)).filter(id=>!want.length||want.includes(id)).sort();
const OUT=path.resolve(process.env.OUT||path.join(__dirname,'shots/civics'));fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let bad=0;
 for(const id of files){const p=await b.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text().slice(0,200))});
  await p.setContent('<body></body>');
  let r=null;
  try{await p.addScriptTag({path:path.resolve(process.env.THREE||path.join(root,'test/three.min.js'))});
   await p.addScriptTag({content:mod('inn.js')+'\n'+mod('enter.js')+'\n'+mod('civics.js')+'\n'+mod('civics/'+id+'.js')+'\nwindow.C=CIVICS;window.E=ENTER;'});
   r=await p.evaluate(id=>{const T=THREE,C=window.C,k=C.KINDS[0];if(!k)return{error:'no building registered'};
    BTINN.ENV.THREE=T;Object.assign(C.ENV,{THREE:T,hAt:()=>0,hour:()=>.5,seed:()=>7});
    const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(640,480);
    const scene=()=>{const s=new T.Scene();s.background=new T.Color(0x2b2e33);s.add(new T.HemisphereLight(0xfff2dd,0x6a6458,.8));const d=new T.DirectionalLight(0xfff0d8,.45);d.position.set(.5,1,.8);s.add(d);return s};
    const shot=(s,cam)=>{R.render(s,cam);return R.domElement.toDataURL('image/png')};
    // outside
    const out=scene();out.background.set(0xcfd6da);const g=C.build(k,{x:0,z:0,rot:0});g.position.set(0,0,0);out.add(g);const gr=new T.Mesh(new T.BoxGeometry(60,.1,60),new T.MeshLambertMaterial({color:0xb9b183}));gr.position.y=-.1;out.add(gr);
    const bb=new T.Box3().setFromObject(g),h=bb.max.y,w=Math.max(bb.max.x-bb.min.x,h*1.3),cam=new T.PerspectiveCamera(32,4/3,.1,300),d=w*1.9+6;cam.position.set(d*.45,h*.5+d*.32,d*.86);cam.lookAt(0,h*.38,0);
    const pics=[shot(out,cam)];
    // inside
    if(!k.interior)return{pics,fail:[],info:k.name+': outside only'};
    const L={eid:'civ-'+k.id,name:k.name,kind:'hall',x:0,z:0,rot:0,shape:[0,k.hw+.95,k.hd+.95]},rm=window.E.roomFor(L,{origin:{x:0,y:0,z:0}}),sh=window.E.shell(rm),W=rm.x1-rm.x0-.8,D=rm.z1-rm.z0-.8,made=C.room(k,W,D);
    const paint=Object.assign({wall:0xd9cfb8,floor:0x7a5c3c,beam:0x4a3a28,trim:0x9a948c},k.paint);
    const inside=(ceil)=>{const s=scene(),B=window.E.build(T,sh,[],{});B.group.traverse(n=>{const q=n.userData.role;if(!n.isMesh)return;const c=paint[q==='ceil'?'beam':q];if(c!=null)n.material=new T.MeshLambertMaterial({color:c});if(!ceil&&(q==='ceil'||q==='beam'))n.visible=false});s.add(B.group);made.group.position.set(0,rm.y,0);s.add(made.group);return s};
    const top=new T.PerspectiveCamera(42,4/3,.1,100),td=Math.max(W,D*1.33)*1.25+2;top.position.set(0,rm.y+td*.92,td*.62);top.lookAt(0,rm.y+.4,0);pics.push(shot(inside(false),top));
    const eye=new T.PerspectiveCamera(70,4/3,.05,100);eye.position.set(0,rm.y+1.68,D/2-.35);eye.lookAt(0,rm.y+1.0,-D/4);pics.push(shot(inside(true),eye));
    // rules
    const hx=W/2,hz=D/2,fail=[];
    for(const q of made.blocks){if(q.x0<-hx-.08||q.x1>hx+.08||q.z0<-hz-.08||q.z1>hz+.08)fail.push('collider outside the floor '+JSON.stringify(q));
     if(q.x1>-.9&&q.x0<.9&&q.z1>hz-1.6)fail.push('collider in the doorway (keep |x|<.9, z>D/2-1.6 clear) '+JSON.stringify(q))}
    if(made.blocks.length<2)fail.push('room has almost no furniture colliders');
    const st=.1,nx=Math.floor(W/st),nz=Math.floor(D/st),pad=.3,free=(i,j)=>{const x=-hx+(i+.5)*st,z=-hz+(j+.5)*st;return x>-hx+pad&&x<hx-pad&&z>-hz+pad&&z<hz-pad&&!made.blocks.some(q=>x>q.x0-pad&&x<q.x1+pad&&z>q.z0-pad&&z<q.z1+pad)};
    let total=0;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)if(free(i,j))total++;
    const s0=[Math.floor(hx/st),Math.floor((D-1)/st)],seen=new Set(),stack=[s0];if(!free(...s0))fail.push('spawn spot is blocked');else seen.add(s0.join());
    while(stack.length){const[i,j]=stack.pop();if(!seen.has(i+','+j))continue;for(const[a,b]of[[i+1,j],[i-1,j],[i,j+1],[i,j-1]])if(a>=0&&b>=0&&a<nx&&b<nz&&!seen.has(a+','+b)&&free(a,b)){seen.add(a+','+b);stack.push([a,b])}}
    const reach=total?seen.size/total:0;if(reach<.85)fail.push('only '+Math.round(reach*100)+'% of the free floor can be walked to from the door');
    let meshes=0;made.group.traverse(n=>{if(n.isMesh)meshes++});if(meshes>48)fail.push('room has '+meshes+' draw calls; reuse colours (48 max)');
    return{pics,fail,info:`${k.name}: room ${W.toFixed(1)} x ${D.toFixed(1)} m, ${made.blocks.length} colliders, ${meshes} draw calls, ${Math.round(reach*100)}% reachable`}},id)}
  catch(e){errs.push(e.message)}
  if(!r||r.error){console.log('FAIL',id,r&&r.error,errs.join(' | '));bad++;await p.close();continue}
  const q=await b.newPage({viewport:{width:1920,height:480}});await q.setContent('<body style="margin:0;display:flex">'+r.pics.map(u=>`<img src="${u}">`).join('')+'</body>');await q.screenshot({path:path.join(OUT,id+'.png')});await q.close();
  const fails=r.fail.concat(errs.filter(e=>!/GL Driver|GPU stall/.test(e)));console.log(fails.length?'FAIL':'ok  ',r.info,fails.slice(0,4).join(' | '));if(fails.length)bad++;await p.close()}
 await b.close();process.exit(bad?1:0)})();
