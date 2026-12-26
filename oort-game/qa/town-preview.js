// Contact sheets of the town-kit buildings, without building the game:  node qa/town-preview.js
// Writes <out>/town-<n>.png, twenty buildings a sheet, with names; also fails on a building that throws.
// OUT=dir (default qa/shots/town). ONLY=regex on the building id (e.g. ONLY='^hm' for the homes) draws just those. Needs playwright and test/three.min.js.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=path.join(__dirname,'..'),mod=f=>fs.readFileSync(path.join(root,'modules',f),'utf8');
const rows=fs.readdirSync(path.join(root,'modules/town')).filter(f=>/^rows.*\.js$/.test(f)).sort();
const ONLY=process.env.ONLY||'';const OUT=path.resolve(process.env.OUT||path.join(__dirname,'shots/town'));fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:1600,height:900}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.setContent('<body style="margin:0;background:#222"></body>');
 await p.addScriptTag({path:path.resolve(process.env.THREE||path.join(root,'test/three.min.js'))});
 await p.addScriptTag({content:[mod('inn.js'),mod('enter.js'),mod('civics.js'),mod('town/kit.js'),...rows.map(f=>mod('town/'+f)),'window.C=CIVICS;window.E=ENTER;'].join('\n')});
 const total=await p.evaluate(ONLY=>{const T=THREE,C=window.C;BTINN.ENV.THREE=T;Object.assign(C.ENV,{THREE:T,hAt:()=>0,hour:()=>.5,seed:()=>7});
  window.R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(400,270);if(ONLY)C.KINDS.splice(0,C.KINDS.length,...C.KINDS.filter(k=>new RegExp(ONLY).test(k.id)));return C.KINDS.length},ONLY);
 for(let n=0;n*20<total;n++){
  await p.evaluate(n=>{const T=THREE,C=window.C,list=C.KINDS.slice().sort((a,b)=>a.id<b.id?-1:1).slice(n*20,n*20+20),out=document.createElement('canvas');out.width=1600;out.height=1350;const g=out.getContext('2d');
   list.forEach((k,i)=>{const s=new T.Scene();s.background=new T.Color(0xcfd6da);s.add(new T.HemisphereLight(0xfff2dd,0x6a6458,.8));const d=new T.DirectionalLight(0xfff0d8,.45);d.position.set(.5,1,.8);s.add(d);
    const m=C.build(k,{x:0,z:0,rot:0});m.position.set(0,0,0);s.add(m);const gr=new T.Mesh(new T.BoxGeometry(80,.1,80),new T.MeshLambertMaterial({color:0xb9b183}));gr.position.y=-.12;s.add(gr);
    const bb=new T.Box3().setFromObject(m),h=bb.max.y,w=Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z,h*1.35),cam=new T.PerspectiveCamera(32,400/270,.1,300),dist=w*1.55+5;cam.position.set(dist*.45,h*.45+dist*.34,dist*.83);cam.lookAt(0,h*.36,0);
    R.render(s,cam);const x=(i%4)*400,y=(i/4|0)*270;g.drawImage(R.domElement,x,y);g.fillStyle='rgba(20,18,16,.72)';g.fillRect(x,y+244,400,26);g.fillStyle='#fff';g.font='600 17px sans-serif';g.fillText(k.name,x+10,y+263);g.strokeStyle='#222';g.strokeRect(x,y,400,270)});
   document.body.innerHTML='';out.style.width='1600px';document.body.appendChild(out)},n);
  await p.setViewportSize({width:1600,height:1350});await p.screenshot({path:path.join(OUT,'town-'+(n+1)+'.jpg'),type:'jpeg',quality:86});console.log('sheet',n+1)}
 // the walk-in rooms: furniture inside the walls, doorway and the spot you arrive on clear
 const rooms=await p.evaluate(()=>{const C=window.C,E=window.E,fail=[];let n=0;for(const k of C.KINDS){if(!k.interior)continue;n++;
   const rm=E.roomFor({eid:'civ-'+k.id,name:k.name,kind:'hall',x:0,z:0,rot:0,shape:[0,k.hw+.95,k.hd+.95]},{origin:{x:0,y:0,z:0}}),W=rm.x1-rm.x0-.8,D=rm.z1-rm.z0-.8,hx=W/2,hz=D/2,made=C.room(k,W,D);
   for(const q of made.blocks){if(q.x0<-hx-.1||q.x1>hx+.1||q.z0<-hz-.1||q.z1>hz+.1)fail.push(k.id+' furniture outside the floor');if(q.x1>-.7&&q.x0<.7&&q.z1>hz-1.3)fail.push(k.id+' furniture in the doorway')}}
  return{n,fail:[...new Set(fail)]}});
 console.log(rooms.n,'rooms',rooms.fail.length?'FAIL '+rooms.fail.join(', '):'ok');
 console.log(total,'buildings',errs.length?'ERRORS '+errs.slice(0,4).join(' | '):'ok');await b.close();process.exit(errs.length||rooms.fail.length?1:0)})();
