# Publish with src/publish.sh: it runs qa/check.js (compile every inline script, headless smoke, load every save in qa/saves). Never publish if it fails.
import os,subprocess
def _version():
    # Build counter: the number of commits on this checkout (monotonic, so old-save checks keep working).
    # OORT_BUILD overrides it (e.g. for a shallow clone); falls back to the last hand-set label.
    v=os.environ.get('OORT_BUILD')
    if not v:
        try:v=subprocess.check_output(['git','rev-list','--count','HEAD'],cwd=os.path.dirname(os.path.abspath(__file__)),stderr=subprocess.DEVNULL).decode().strip()
        except Exception:v=''
    return 'v'+v.lstrip('v') if v.strip('v').isdigit() and int(v.lstrip('v'))>27 else 'v27'
GAME_VER=_version();print('game version',GAME_VER)
s=open('base.html').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:50],s.count(a)); s=s.replace(a,b)
rep('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>','<script type="application/json" id="mdl">'+open('pack.json').read()+'</script>\n<script type="application/json" id="npcatlas">'+open('/mnt/project-files/oort-characters/npc/npc-atlas.json').read()+'</script>\n<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>\n<script>'+open('/mnt/project-files/oort-characters/npc/oort-npc.js',encoding='utf8').read()+'</script>')
rep('function addAgent(a,x,z,o){',open('chars.js').read()+'function addAgent(a,x,z,o){')
rep("else a.ra.rotation.z=a.la.rotation.z=0}}","else a.ra.rotation.z=a.la.rotation.z=0}hiPose(a,dt)}")
rep("a.carry=part(GB,0xe9e1d0,g,0,1.1,.42,.5,.24,.3);a.carry.visible=false}","a.carry=part(GB,0xe9e1d0,g,0,1.1,.42,.5,.24,.3);a.carry.visible=false;a.carry.keep=1}")
rep("g.add(a.orb);","g.add(a.orb);a.orb.keep=1;")
rep("a.name=nm();return a}","a.npcSeed=Math.imul((window.npcN=(window.npcN||0)+1),2654435761)>>>0;if(cls==='common'){const r=rnd();if(r<.18){a.kid=1;g.scale.multiplyScalar(.7)}else if(r<.34)a.old=1}a.name=nm();return a}")
rep('<script type="application/json" id="mdl">','<script type="application/json" id="dlgdata">'+open('dialogue.json',encoding='utf8').read().replace('</','<\\/')+'</script>\n<script type="application/json" id="mdl">')
rep("function talk(a){let s;if(a===el)return guideE();",open('dlg.js').read()+open('qst.js').read()+open('econ.js').read()+open('worksite.js').read()+open('smith.js').read()+open('paths.js').read()+open('hamlet.js').read()+open('bazaar.js').read()+"function talk0(a){let s;if(a===el)return guideE();")
rep("if(e.code>='Digit1'&&e.code<='Digit7')tp(+e.code[5]-1);","if(e.code>='Digit1'&&e.code<='Digit9'){if(!dlgKey(+e.code[5]-1)&&e.code<='Digit7')tp(+e.code[5]-1)}")
rep("if(sayT>0){sayT-=dt;if(sayT<=0)$('say').hidden=true}","dlgTick(dt);wsTick(dt);if(sayT>0){sayT-=dt;if(sayT<=0)$('say').hidden=true}")
rep('<script type="application/json" id="dlgdata">','<script>'+open('/mnt/project-files/house/oort-house.js',encoding='utf8').read().replace('const part = (x, y, z, ry = 0, parent) => { const g = pivot(x, y, z, ry, parent),','const part = (x, y, z, ry = 0, parent) => { const g = pivot(x, y, z, ry, parent);g.userData.it=spec.id;g.userData.k=kits.length;const')+'</script>\n<script type="application/json" id="dlgdata">')
rep("ST.ashlar+ST.rough*48<1000))))return null;","ST.ashlar+ST.rough*48<1000||!ecCanFund()))))return null;")
rep("lots.filter(l=>l.active&&!l.done).length>=5||ST.ashlar","lots.filter(l=>l.active&&!l.done).length>=ecMaxLots()||ST.ashlar")
rep("a.L[a.res==='ashlar'?'st':'bm']+=a.n;","a.L[a.res==='ashlar'?'st':'bm']+=a.n;ecDeliver(a.L,a.res,a.n);")
rep("if(a.st==='haul'){ST.rough+=8;","if(a.st==='haul'){ST.rough+=8;ecMade('rough',8);")
rep("if(d!==day){day=d;dawn()}","if(d!==day){day=d;dawn()}ecTick();")
rep('<div id="stat"></div>','<div id="stat"></div><div id="purse" style="opacity:.85"></div>')
rep("function hud(){","function hud(){$('purse').textContent=ecHud();")
rep(" Market today: dressed stone ${price('quarrier')} brass a load, timber ${price('cutter')}, bread ${price('farmer')}.`}}","`+(EC?ecLedger():` Market today: dressed stone ${price('quarrier')} brass a load, timber ${price('cutter')}, bread ${price('farmer')}.`)}}")
rep("window.__oort={home,","window.__oort={home,get EC(){return EC},get SM(){return SM},ecSum,get INV(){return INV},")
rep("a.swing=0;const J=a.job;","a.swing=0;const J=a.job;if(J==='smith')return smTick(a,dt);")
rep("a.st='cut';a.t=12;","a.st='cut';a.t=12/toolM(a);")
rep("if(ST[k]>=1){ST[k]--;a.t=m?7:9;","if(ST[k]>=1&&!hmCap(m)){ST[k]--;a.t=(m?7:9)/toolM(a);")
rep("a.st='chop';a.t=9;","a.st='chop';a.t=9/toolM(a);")
rep("a.st='reap';a.t=10","a.st='reap';a.t=10/toolM(a)")
rep("function dawn(){const pop=agents.length;","function dawn(){smDawn();const pop=agents.length;")
rep("const JT={quarrier:","const JT={smith:'forging iron tools by the mason\\'s yard',quarrier:")
rep("trees=[];let stampN=0,","trees=[],paved=new Uint8Array(NC),pvHold=new Uint8Array(NC),GND=[1.25,1.11,1,.91];let RB=0,PAVE=[],pvLaid=0,stampN=0,")
rep("const ng=g+((d<4?2:2.83)+(Math.abs(hg[n]-hg[c])>2.3?280:Math.abs(hg[n]-hg[c])*5))*(1-.62*Math.min(1,tread[n]/140));","const dh=Math.abs(hg[n]-hg[c]),L=d<4?2:2.83,ng=g+(dh>2.3?280+L:L*(GND[lvA[n]]+GND[lvA[c]])*.5*(1+Math.max(0,dh/L-.15)*5)*(1-.4*(1+RB)*Math.min(1,tread[n]/140)));")
rep("function route(a,tx,tz){const p=astar(a.x,a.z,tx,tz),","function route(a,tx,tz){RB=(((a.npcSeed||7)>>>3)%1000/1000-.5)*.16;const p=astar(a.x,a.z,tx,tz);RB=0;const ")
rep("function walk(x,z,amt){if(z>-1.5)return;const c=CJ(z)*GW+CI(x),t=tread[c]+=amt,l=t>140?3:t>40?2:t>6?1:0;if(l>lvA[c]){lvA[c]=l;dab(c,l)}}","")
rep("lots.seeded=1;","lots.seeded=1;pvSeed();")
rep("if(J==='smith')return smTick(a,dt);","if(J==='smith')return smTick(a,dt);if(J==='paver')return pvTick(a,dt);if(hmFull(a)){a.t=4;return}")
rep("function dawn(){smDawn();","function dawn(){smDawn();pvDawn();")
rep("if(PL.y>-2)walk(PL.x,PL.z,dt*s*1.5)","if(PL.y>-2)walk(PL.x,PL.z,dt*s*.25)")
rep("const JT={smith:","const JT={paver:'laying gravel and cobbles on the busiest paths',smith:")


# ---- terrain v2: baked landforms from the layout design (bake.py writes hgt.json) ----
_hl=[l for l in s.split('\n') if l.startswith('function hT(x,z){')][0]
rep(_hl,"const HGT=(()=>{const j=JSON.parse(document.getElementById('hgt').textContent),b=atob(j.d),a=new Int16Array(b.length/2);for(let i=0;i<a.length;i++)a[i]=(b.charCodeAt(2*i)|b.charCodeAt(2*i+1)<<8)<<16>>16;return a})();\nfunction hT(x,z){const fx=clamp((x+170)/2,0,169.999),fz=clamp((z+230)/2,0,114.999),i=fx|0,j=fz|0,u=fx-i,v=fz-j,a=j*171+i,H=HGT;return((H[a]*(1-u)+H[a+1]*u)*(1-v)+(H[a+171]*(1-u)+H[a+172]*u)*v)/100}")
rep("if(z>-88)continue;const gx=hT(x+1,z)","continue;const gx=hT(x+1,z)")
rep("function put(m,x,y,z,sx,sy,sz,col,ry=0,rx=0,rz=0,j=.06){","let PUTY=0;function put(m,x,y,z,sx,sy,sz,col,ry=0,rx=0,rz=0,j=.06){y+=PUTY;")
rep("function lamp(x,z){const y=hAt(x,z);put(H,x,y+1.5,z,.16,3,.16,0x9a7a3c,0,0,0,0);put(G,x,y+3.1,z,.34,.44,.34,AMBER,0,0,0,0);halo(HN,x,y+3.1,z,AMBER)}","function lamp(x,z){const py=PUTY;PUTY=0;const y=hAt(x,z);put(H,x,y+1.5,z,.16,3,.16,0x9a7a3c,0,0,0,0);put(G,x,y+3.1,z,.34,.44,.34,AMBER,0,0,0,0);halo(HN,x,y+3.1,z,AMBER);PUTY=py}")
rep("heap=(x,z,col,w,d)=>{const m=part(GB,col,scene,x,.5,z,w,1,d);return v=>{const h=clamp(v,.03,1)*2.4;m.scale.y=h;m.position.y=h/2}};","heap=(x,z,col,w,d)=>{const m=part(GB,col,scene,x,.5,z,w,1,d),y0=PUTY;return v=>{const h=clamp(v,.03,1)*2.4;m.scale.y=h;m.position.y=y0+h/2}};")
rep("put(H,SP.x,.04,SP.z,12,.08,8,0x8a7a5a,0,0,0,.02);","PUTY=hAt(SP.x,SP.z);put(H,SP.x,.04,SP.z,12,.08,8,0x8a7a5a,0,0,0,.02);")
rep("lamp(SP.x+5.5,SP.z-4);","lamp(SP.x+5.5,SP.z-4);PUTY=0;")
rep("{const d=new THREE.Mesh(new THREE.CylinderGeometry(1.9,2.7,9,14)","{const n0=scene.children.length;PUTY=hAt(ML.x,ML.z);const d=new THREE.Mesh(new THREE.CylinderGeometry(1.9,2.7,9,14)")
rep("lamp(ML.x+4,ML.z+4)}","lamp(ML.x+4,ML.z+4);for(let k=n0;k<scene.children.length;k++)scene.children[k].position.y+=PUTY;PUTY=0}")
rep('<script type="application/json" id="dlgdata">','<script type="application/json" id="hgt">'+open('hgt.json').read()+'</script>\n<script type="application/json" id="dlgdata">')

# ---- hamlet start ----
rep("inst0(20,'tower',{x:70,z:-17,rot:0}).name=\"Seers' Lodge\";","")
rep("seedLot(.3,'great',{x:0,z:-196,rot:0});","")
rep("for(let f=1;f<=5;f++){let pv=null;","for(let f=1;f<=0;f++){let pv=null;")
rep("for(let k=0;k<460;k++){const a=pick(POI),b=k%3?pick(POI.slice(0,12)):pick(POI);if(a!==b)for(const p of astar(a[0],a[1],b[0],b[1]))walk(p[0],p[1],4)}","{const HP=[[7.7,-8.5],[MY.x,MY.z+5],[BK.x+1.5,BK.z+3],[SP.x,SP.z+5],[QW.x+2,QW.z],[ML.x+3,ML.z+4],[105,-37],[73,-5],[0,-66],[-59,-27]];for(let k=0;k<70;k++){const a=pick(HP),b=pick(HP);if(a!==b)for(const p of astar(a[0],a[1],b[0],b[1]))walk(p[0],p[1],4)}}")
rep("for(let i=0;i<64;i++){upT=i%4?7*(1+i%5):-1;inst0(3+i,i%3?0:'hall')}upT=-1;upB=.6;","for(let i=0;i<3;i++){upT=-1;inst0(3+i,'hall')}upT=-1;upB=.12;")
rep("[.8,.5,.16].forEach(fr=>seedLot(fr));","seedLot(.12,'hall');")
rep("for(let k=0;k<L.crew;k++){const a=builder(","for(let k=0;k<Math.min(L.crew,1);k++){const a=builder(")
rep("hire('quarrier',5,QW.x+2,QW.z);hire('mason',3,MY.x,MY.z);hire('cutter',2,SP.x,SP.z+3);hire('sawyer',1,SP.x,SP.z-1);hire('farmer',3,105,-37);hire('baker',2,BK.x+1,BK.z+3);hire('porter',6,MY.x,MY.z+4);","hire('quarrier',1,QW.x+2,QW.z);hire('mason',1,MY.x,MY.z);hire('farmer',1,105,-37);hire('baker',1,BK.x+1,BK.z+3);hire('porter',1,MY.x,MY.z+4);")
rep("CAVES.forEach((c,ci)=>[.2,.52].forEach((dep,k)=>{const hx=66+ci*5+k*2.5,hz=-7.5+k;addAgent(person('seer'),hx,hz,{cave:c,dep,st:'home',hx,hz,sp:3.1,o:0})}));","")
rep("for(let i=0;i<5;i++)addAgent(person('scholar'),-10+rnd()*20,-54-rnd()*5,{sp:1.9});","")
rep("for(let i=0;i<4;i++)addAgent(person('merchant'),-16+rnd()*32,-50-rnd()*6,{sp:2.1});","")
rep("for(let i=0;i<4;i++)addAgent(person('artisan'),-16+rnd()*32,-78-rnd()*6,{sp:2.3});","")
rep("for(let i=0;i<6;i++)addAgent(person('common'),-20+rnd()*40,-46-rnd()*4,{sp:2.2});","")
rep("for(let i=0;i<2;i++)addAgent(person('ruler'),-6+rnd()*12,-56-rnd()*3,{sp:1.6});","")
rep("for(let i=0;i<3;i++)addAgent(person('warden'),-80+i*80,-6,{sp:2});","")
rep("addAgent(queen(),8,-58,{sp:1.5});","")
rep("ST={rough:20,ashlar:3600,log:6,beam:520,wheat:8,flour:14,bread:110}","ST={rough:10,ashlar:900,log:4,beam:160,wheat:6,flour:6,bread:40}")
rep("if(!hungry&&ST.bread>pop*.7&&pop<76&&pop<16+built*4){const a=rnd()<.55?builder(73,-6):addAgent(person(pick(['common','artisan','merchant','scholar'])),73,-6,{sp:2.2});if(!fast)log(`Day ${day}: ${a.name} comes through the Diviners' Gate to settle.`)}}","if((!hungry&&ST.bread>pop*.7||(window.__RES&&__RES.short()))&&pop<320&&pop<8+EF.bl()*4)for(let k=1+Math.floor(pop/25),b=8+EF.bl()*(4+Math.min(3,EF.bl()/10|0));k>0&&agents.length<Math.min(320,b);k--)hmArrive()}")
rep("kind=kind||(homes?'hall':r0<.4?'tower':r0<.6?'dome':'hall');","kind=kind||hmKind(homes,r0);")
rep("L.st=Math.min(L.rs,360,free?1e9:ST.ashlar|0);L.rs-=L.st;L.bm=Math.min(L.rb,36,free?1e9:ST.beam|0);L.rb-=L.bm;if(!free){ST.ashlar-=L.st;ST.beam-=L.bm}}","L.st=free?Math.min(L.rs,360):0;L.rs-=L.st;L.bm=free?Math.min(L.rb,36):0;L.rb-=L.bm}")
rep("for(let k=0;k<12;k++)part(GB,pick(LIME),g,-1.3+(k%3)*.55,.14+(k/6|0)*.26,.2+((k/3|0)%2)*.5,.5,.24,.44);for(let k=0;k<3;k++)part(GB,k?0x7d5f3f:TIMBER,g,.2,.08+k*.14,.5,.16,.13,3.2);","L.pB=[];L.pT=[];for(let k=0;k<24;k++)L.pB.push(part(GB,pick(LIME),g,-1.3+(k%3)*.55,.14+(k/6|0)*.26,.2+((k/3|0)%2)*.5,.5,.24,.44));for(let k=0;k<9;k++)L.pT.push(part(GB,k%2?0x7d5f3f:TIMBER,g,-.05+(k%3)*.25,.08+(k/3|0)*.14,.5,.16,.13,3.2));")
rep("// ---------- seed the city ----------",open('river.js').read()+"riverInit();\n// ---------- seed the city ----------")
_i=s.index('function findSite(rad,bias){');_j=s.index('return best}',_i)+len('return best}')
s=s[:_i]+open('grow.js').read()+s[_j:]
rep("const L=at||findSite(KR[kind],","FK=kind;const L=at||findSite(KR[kind],")

# ---- Great Bazaar stage 1 (bazaar.js): plain Green at the start, ring unlocks on conditions ----
_a=s.index("pg.fillStyle='#c9bfa8';pg.fill();");_b=s.index("\n",s.index("pg.strokeStyle='#c79a4b';pg.lineWidth=1.5;for(let k=0;k<12;k++)"))
s=s[:_a]+"pg.fillStyle='rgba(124,150,86,.5)';pg.fill();"+s[_b:]
rep("archGate(0,-36,true);archGate(-34,-66,false);archGate(34,-66,false);for(const[x,z]of[[-5,-36],[5,-36],[-34,-61],[-34,-71],[34,-61],[34,-71]])mark(x,z,1.2,1);","")
_a=s.index("for(const[x,z]of[[-21,-49],[21,-49],[-21,-83],[21,-83]]){put(H,x,.6,z");_b=s.index("const plazaL=",_a)
s=s[:_a]+s[_b:]
rep("function dawn(){smDawn();pvDawn();","function dawn(){smDawn();pvDawn();bzDawn();")
rep("window.__oort={home,","window.__oort={home,get PKL(){return PKL},get QL(){return QL},get QR(){return QR},awResumed,get scene(){return scene},get R(){return R},get cam(){return cam},setFee(v){EC_FEE=v},qForce(id){QS[id]={s:0};QA.push(id);qPlace()},qlClick,qlSpeed,qlDrop,get BZ(){return BZ},bzForce(){BZ.force=1},bzRoad,bzReady,")

# ---- engine E0+E1 ----
TAG='<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
rep(TAG,TAG+'\n<script>'+open('/mnt/project-files/oort-engine/dist/oort-engine.js',encoding='utf8').read()+'</script>')
rep("c.save = () => ({ v: 1, base, steps, TICK });","c.setDay = (s) => { s = +s; if (!(s > 0) || s === DAY) return; base = T; steps = 0; DAY = s; c.DAY = s; };\n    c.save = () => ({ v: 1, base: T, steps: 0, TICK });")  # wire-r1 H1
rep("function sim(dt){T+=dt/DAY;","function sim(dt){return OORT.clock.run(dt,{step:dt})}\nfunction simStep(dt){T=OORT.clock.T;")
rep(" let s=dt*SPD[spI];while(s>0){const d=Math.min(.12,s);sim(d);s-=d}"," OORT.clock.scale=SPD[spI];OORT.frame(dt);")
rep(" R.render(scene,cam)}"," R.render(scene,cam);OORT.afterRender(dt)}")
rep("log('The builders are already at work.');hud();requestAnimationFrame(frame);","OORT.init({THREE,renderer:R,scene,camera:cam});OORT.on('tick','sim',simStep);\nlog('The builders are already at work.');hud();requestAnimationFrame(frame);")
rep("let seed=20261126;","const WORLD_SEED=(()=>{try{const q=new URLSearchParams(location.search).get('seed');if(q)return +q}catch(e){}return(Date.now()^Math.random()*1e9)>>>0})();console.log('Oort world seed',WORLD_SEED);let seed=WORLD_SEED;")

# ---- QoL first cut (qol.js): sprint, click-to-walk, time controls ----
rep("const SPD=[1,6,24],","const SPD=[0,1,2,4,8,16],")
rep("let spI=0;const setSpd=()=>{spI=(spI+1)%3;$('spd').textContent='Time ×'+SPD[spI]};","let spI=1;const setSpd=()=>qlSpeed(spI%(SPD.length-1)+1);")
rep("function player(dt){const s=keys.ShiftLeft||keys.ShiftRight?13:6.5;","function player(dt){const s=(keys.ShiftLeft||keys.ShiftRight)&&!exO?11.7:6.5;")
rep("-(keys.KeyS||keys.ArrowDown?1:0)-joy.y;","-(keys.KeyS||keys.ArrowDown?1:0)-joy.y;if(mx||mz)qlStop();else{const r=qlSteer();if(r){mx=r[0];mz=r[1]}}")
rep("function gShow(a,g,id,pre){","function gShow(a,g,id,pre){qlDrop('talk');")
rep("function interact(){if(cur&&cur.fn){","function interact(){if(cur&&cur.fn){if(/^(Talk|Ask)/.test(cur.lab||''))qlDrop('talk');")
rep("WASD move · mouse look · Shift run · Space jump<br>E interact · T time speed ·","WASD move · mouse look · Shift sprint · click to walk there · Space jump<br>E interact · T time speed · P pause · - and + slower, faster ·")
rep("Math.sin(bobT)*.045","Math.sin(bobT)*(QO.rm?0:.045)")
rep("· ${agents.length} townsfolk`;","· ${agents.length} townsfolk`+qlWhy();")
rep("Next ground: ${WHERE[step(omen.f)]}.`;","Next ground: ${WHERE[step(omen.f)]}.`+qlForecast();")
rep(" OORT.clock.scale=SPD[spI];OORT.frame(dt);"," OORT.clock.scale=SPD[spI];OORT.frame(dt);qlFps(dt);")
rep("E interact · T time speed · P pause · - and + slower, faster ·","E interact · T time speed · P pause · - and + slower, faster · O settings · L ledger ·")
rep("function dawn(){smDawn();pvDawn();bzDawn();","function dawn(){smDawn();pvDawn();bzDawn();ndDawn();")
rep("function hud(){","function hud(){if(started){ndDraw();if(QA.length)qHud()}")
rep(" OORT.clock.scale=SPD[spI];OORT.frame(dt);qlFps(dt);"," OORT.clock.scale=SPD[spI];OORT.frame(dt);qlFps(dt);trTick(dt);lodTick();")
rep("O settings · L ledger ·","O settings · L ledger · N needs · J quest trail ·")
rep("OORT.init({THREE,renderer:R,scene,camera:cam});",open('qol.js').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam});qlInit();")
# ---- QA: cap A* so an unreachable target can't stall a sim step (QA smoke: 128 ms steps) ----
rep("let found=false;\n while(hp.length){const c=pop();if(c===t){found=true;break}","let found=false,ex=0,bn=s,bh=1e9;\n while(hp.length){const c=pop();if(c===t){found=true;break}if(++ex>7000)break;{const h=Math.hypot(c%GW-ti,(c/GW|0)-tj);if(h<bh){bh=h;bn=c}}")
rep("if(!found)return[[tx,tz]];const out=[[tx,tz]];let c=cameF[t];","if(!found){const out=[];let c=bn;while(c>=0&&c!==s){out.push([wx(c%GW),wz(c/GW|0)]);c=cameF[c]}out.reverse();out.push([tx,tz]);return out}const out=[[tx,tz]];let c=cameF[t];")
rep("let seed=WORLD_SEED;","let seed=WORLD_SEED;const GAME_VERSION=window.OORT_GAME_VERSION||'"+GAME_VER+"';")
# ---- private asset pack (pack.js): loaded only when pack/index.json sits beside the page ----
rep("{const y=hAt(QW.x-8,QW.z);for(let t=0;t<4;t++)","{var QF0=H.count;const y=hAt(QW.x-8,QW.z);for(let t=0;t<4;t++)")
rep("\n put(H,QW.x-4,y+3,QW.z+9,.25,6,.25,TIMBER);","\nvar QF1=H.count; put(H,QW.x-4,y+3,QW.z+9,.25,6,.25,TIMBER);")
rep("if(a.st==='haul'){ST.rough+=8;","if(a.st==='haul'){ST.rough+=8;ST.mined=(ST.mined||0)+8;")
rep("qlFps(dt);trTick(dt);lodTick();","qlFps(dt);trTick(dt);lodTick();qrTick();pkTick(dt);")
rep("TR.setMatrixAt(t.i,_m);if(t.i<TR.d0)TR.d0=t.i}","TR.setMatrixAt(t.i,_m);if(t.i<TR.d0)TR.d0=t.i;if(PKT.on)pkTreeSet(t,f)}")
rep("acts.push(s.act)}\nfunction bzBuy","acts.push(s.act);if(PK.ok)pkStall(s)}\nfunction bzBuy")
rep("OORT.init({THREE,renderer:R,scene,camera:cam});qlInit();",open('pack.js').read()+"\nOORT.init({THREE,renderer:R,scene,camera:cam});qlInit();pkInit();")
# ---- engine E4: save and resume. Paste before the final open('kingdom-of-oort.html','w') ----
# 1) the world seed comes from the save being resumed, so terrain, trees and caves match it
rep("const WORLD_SEED=(()=>{try{","const WORLD_SEED=(()=>{const r=OORT.save.bootResume();if(r&&r.worldSeed!=null)return r.worldSeed>>>0;try{")
rep("const WORLD_SEED=(()=>{const r=OORT.save.bootResume();",("window.OORT_GAME_VERSION='"+GAME_VER+"';\n")+open('savefile.js',encoding='utf8').read()+"\nconst WORLD_SEED=(()=>{const r=OORT.save.bootResume();")  # A2 save file
# 2) on resume, skip seeding the town (trails, first halls, first site, first hires); the save rebuilds it
_a=s.index('// the old trails');_b=s.index('const el=addAgent(elf()')
s=s[:_a]+'if(!OORT.save.resuming){\n'+s[_a:_b]+'}else lots.seeded=1;\n'+s[_b:]
# 3) the save sections, inlined before seeding so their wrappers see every lot and person made
rep("// ---------- seed the city ----------",open('/mnt/project-files/oort-engine/adopt/e4-game.js',encoding='utf8').read()+"\n// seasons module\n"+open('/mnt/project-files/oort-game/modules/seasons.js',encoding='utf8').read()+"\n// fishing module\n"+open('/mnt/project-files/oort-game/modules/fishing.js',encoding='utf8').read()+open('wire-fishing.js',encoding='utf8').read()+open('/mnt/project-files/oort-game/modules/shantytown.js',encoding='utf8').read()+open('wire-shanty.js',encoding='utf8').read()+"\n// ore module\n"+open('/mnt/project-files/oort-game/modules/ore.js',encoding='utf8').read()+open('/mnt/project-files/oort-game/modules/smith2.js',encoding='utf8').read()+open('/mnt/project-files/oort-game/modules/divine.js',encoding='utf8').read()+open('/mnt/project-files/oort-game/modules/divine2.js',encoding='utf8').read()+open('wire-divine2.js',encoding='utf8').read()+open('/mnt/project-files/oort-game/modules/settings.js',encoding='utf8').read()+open('/mnt/project-files/oort-game/modules/access.js',encoding='utf8').read()+open('/mnt/project-files/oort-game/modules/econ-fix/econ-fix.js',encoding='utf8').read()+open('/mnt/project-files/oort-game/modules/weather.js',encoding='utf8').read()+open('/mnt/project-files/oort-game/modules/festivals.js',encoding='utf8').read()+open('wire-weather.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/interiors.js',encoding='utf8').read()+"\n"+open('wire-interiors.js',encoding='utf8').read()+"\n// grain module\n"+open('/mnt/project-files/oort-game/modules/grain.js',encoding='utf8').read()+"\n// temple module\n"+open('/mnt/project-files/oort-game/modules/temple.js',encoding='utf8').read()+"\n// castle module\n"+open('/mnt/project-files/oort-game/modules/castle.js',encoding='utf8').read()+open('/mnt/project-files/oort-game/modules/routines.js',encoding='utf8').read()+"\n// foundational roll\n"+open('found.js',encoding='utf8').read()+"\n// ---------- seed the city ----------")
# 4) at start: restore the save (async, clock paused meanwhile), then autosave at every dawn and on tab hide
rep("log('The builders are already at work.');hud();",
 "OORT.emit('world.seeded');if(OORT.save.resuming){OORT.clock.paused=true;OORT.save.restore().then(env=>{OORT.clock.paused=false;hud();OORT.emit('save.resumed',{env,meta:OORT.save.resuming.meta})}).catch(e=>{console.error('[OORT save] resume failed',e);location.replace(location.pathname+'?new')})}else log('The builders are already at work.');OORT.save.autosave();hud();")
rep("window.__oort={home,","window.__oort={home,save:OORT.save,")

rep("OORT.init({THREE,renderer:R,scene,camera:cam});qlInit();","OORT.init({THREE,renderer:R,scene,camera:cam});qlInit();OORT.sub('save.resumed',e=>awResumed(e&&e.meta));")
rep("OORT.init({THREE,renderer:R,scene,camera:cam});","OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
rep("OORT.save.register('rng', { version: 1, order: 99, save: () => seed, load: d => { seed = d; } });","OORT.save.register('rnd',{version:1,order:99,save:()=>seed,load:d=>{if(typeof d==='number')seed=d}});")
rep("sea.position.y=-64;","sea.position.y=-12;")
rep("new THREE.MeshLambertMaterial({color:0x0e1233})","new THREE.MeshLambertMaterial({color:0x0e1233,transparent:true,opacity:.8})")
rep("mist.position.set(0,-50,300);","mist.position.set(0,-11,300);")
rep("hV[j*171+i]=hT(-170+2*i,-230+2*j);","hV[j*171+i]=hT(-170+2*i,-230+2*j);\n"+open('shelf.js',encoding='utf8').read())
rep('function blueprint(L,kind){L.kind=kind;','function blueprint(L,kind){if(OORT.first(\'lot.blueprint\',L,kind))return;if(kind===\'temple\')return TEMPLE.blueprint(L,{rnd,LIME,SLATE,BRASS,TIMBER,AMBER,INDIGO,CYAN,blk,mark});L.kind=kind;')
rep('if(!quiet)log(homes?','if(!quiet&&!L.noLog)log(homes?')
rep('if(p.sc||p.strike)continue;','if(p.sc||p.strike||p.nobake)continue;')
exec(open('townhall.py',encoding='utf8').read())  # Town Hall patches (threads: edit townhall.py, not build.py)
exec(open('hallup.py',encoding='utf8').read())  # Town Hall upgrades, civic stages, Steward's Review
# ---- the Quiet House (quiet.js): the Gauge House of Shelf Row, replaces the cliff-face caves ----
rep("window.__oort={home,","window.__oort={QH,get WANDER(){return WANDER},player:(d)=>player(d),enFrame:(d)=>enFrame(d),guide:(d)=>guide(d),get started(){return started},get keys(){return keys},get exO(){return typeof exO!=='undefined'?exO:null},get CASTLE(){return CASTLE},get FI(){return FI},get FOUND(){return FOUND},get TEMPLE(){return TEMPLE},startLot:(a,b,c)=>startLot(a,b,c),get qhSeer(){return qhSeer},home,")
rep("qlInit();OORT.sub('save.resumed',e=>awResumed(e&&e.meta));","qhInit();qlInit();OORT.sub('save.resumed',e=>awResumed(e&&e.meta));")
rep("function talk0(a){let s;if(a===el)return guideE();",open('quiet.js',encoding='utf8').read()+"\nfunction talk0(a){let s;if(a===el)return guideE();")
rep("for(const a of agents){const d=Math.hypot(a.x-cx,a.z-cz),far=d>R1;","for(const a of agents){if(a.qin===1){a.g.visible=false;continue}if(a.pk&&a.cls==='guide')continue;const d=Math.hypot(a.x-cx,a.z-cz),far=d>R1;")
rep("if(HF)HF(x,z,t);return b}","if(HF)HF(x,z,t);qhGround(x,z,y,t);twGround(x,z,t);if(typeof wtFloor==='function'){const wb=wtFloor(x,z);if(wb!=null)t(wb)}return b}")
rep("home.update(dt,{night,dayF,flow:fa,player:PL,focused:cur});","qhTick(dt);home.update(dt,{night,dayF,flow:fa,player:PL,focused:cur});")
exec(open('/mnt/project-files/oort-game/modules/covestair2.py',encoding='utf8').read())
exec(open('/mnt/project-files/oort-game/modules/cliffhoist.py',encoding='utf8').read())
exec(open('/mnt/project-files/oort-game/modules/dockhoist.py',encoding='utf8').read())  # Cove Stair down the sea cliff
exec(open('/mnt/project-files/oort-game/modules/polish.py',encoding='utf8').read())
exec(open('/mnt/project-files/oort-game/modules/treelod.py',encoding='utf8').read())  # far trees (private build)
exec(open('/mnt/project-files/oort-game/modules/nature.py',encoding='utf8').read())  # shareable trees, bushes, boulders
exec(open('/mnt/project-files/oort-game/modules/look.py',encoding='utf8').read())  # storybook shading (broad-improvement thread)
exec(open('/mnt/project-files/oort-game/modules/ground.py',encoding='utf8').read())
exec(open('/mnt/project-files/oort-game/modules/props.py',encoding='utf8').read())  # CC0 props (KayKit)
exec(open('/mnt/project-files/oort-game/modules/feel.py',encoding='utf8').read())  # footstep dust, sprint view, done toasts
exec(open('/mnt/project-files/oort-game/modules/hud.py',encoding='utf8').read())  # almost-nothing HUD (Forest's choice)  # grass, flowers, pebbles near the player  # looks-only restyle (Rethink ugly parts thread)
exec(open('/mnt/project-files/oort-game/modules/steer.py',encoding='utf8').read())  # Founder's Stake
exec(open('/mnt/project-files/oort-game/modules/carry.py',encoding='utf8').read())  # visible loads, real trip limits
exec(open('/mnt/project-files/oort-game/modules/water.py',encoding='utf8').read())  # carved river beds, Town Hall pond, underwater view
rep("return gShow(a,{id:'SMITH'","if(typeof SMX!=='undefined')SMX.talkNodes(N,a);return gShow(a,{id:'SMITH'")  # smith2 talk options
rep("window.OORT_WATER={set:wtSet,","window.OORT_WATER={bridgeAt:()=>WT.bridgeAt,set:wtSet,")
rep("const DUSED=new Set;let dlgN=0;",open('dlg-b4.js').read()+"const DUSED=new Set;let dlgN=0;")  # B4 dialogue engine
rep("const gs=(p.graphs||[]).filter(g=>!FLAGS[g.id]),intro=","const gs=b4Gs(a,p),intro=")
rep("const g=gs[0];FLAGS[g.id]='seen'","const g=b4Pick(gs);FLAGS[g.id]='seen'")
assert s.count("(S.disc?.9:1)")==3; s=s.replace("(S.disc?.9:1)","b4D(S)")
rep("INV[g]=(INV[g]||0)+1;S.disc=0;","INV[g]=(INV[g]||0)+1;S.disc=0;S.dsc=0;")
rep("qhRegister();qhBuild();qhActs();","qhRegister();qhBuild();qhActs();qiBuild();")  # Quiet House interiors
rep("async function pkQuietSet(list){","async function pkQuietSet(list){if(typeof qiSkip==='function'&&qiSkip(list))return 1;")
exec(open('/mnt/project-files/oort-game/modules/hill.py',encoding='utf8').read())  # hill dressing
exec(open('/mnt/project-files/oort-game/modules/gardeners.py',encoding='utf8').read())  # gardeners
exec(open('/mnt/project-files/oort-game/modules/crafting.py',encoding='utf8').read())  # crafting
exec(open('/mnt/project-files/oort-game/modules/shops.py',encoding='utf8').read())  # shops

# ---- batch 2 (27 Nov leftovers sweep): demolish, fishcrew, routines2, barks, finish1, court, ledger, castle2
rep("function lodTick(){",open('/mnt/project-files/oort-game/modules/barks.data.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/barks.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/stories.data.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/stories.voices.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/stories.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/crowdevents.js',encoding='utf8').read()+"\nfunction lodTick(){")  # barks
rep("const txt=best?'E · '","if(typeof DM!=='undefined'&&typeof DB!=='undefined'){DM.update(PL,yaw,dt);DB.update&&DB.update(PL,yaw,dt);if(!best&&!info)info=DB.prompt()||DM.prompt()||info}\nconst txt=best?'E · '")  # demolish prompt
_A="OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});"
rep(_A,open('/mnt/project-files/oort-game/modules/finish1.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/court.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/demolish.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/routines2.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/hoistcarry.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/fishcrew.js',encoding='utf8').read()+"\n"+open('wire-cause.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/setbacks.js',encoding='utf8').read()+"\n"+open('wire-rescue.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/smuggle.js',encoding='utf8').read()+"\n"+open('wire-setb.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/hunting.js',encoding='utf8').read()+"\n"+open('wire-hunting.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/faith.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/fiscal.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/caravans.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/citymood.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/illness.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/disasters.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/upgrades.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/milestones.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/naming.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/reputation.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/ceremonies.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/ledger.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/steward.data.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/steward.js',encoding='utf8').read()+"\n"+open('wire-steward.js',encoding='utf8').read()+"\n"+_A)  # hoistcarry, fishcrew, ledger
rep("R1=QO.low?20:32","R1=lbR1()")
rep("function route(a,tx,tz){RB=",open('/mnt/project-files/oort-game/modules/pathq.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/lodbudget.js',encoding='utf8').read()+"\nfunction route(a,tx,tz){RB=")  # F2 perf
rep("function simStep(dt){T=OORT.clock.T;","function simStep(dt){pqStep();T=OORT.clock.T;")
rep("(a.job?jTick:bTick)(a,wd);moveA(a,wd);continue}","if(!pqGate(a))(a.job?jTick:bTick)(a,wd);moveA(a,wd);continue}")
rep("if(a.cls==='seer')sTick(a,dt);else wTick(a,dt);moveA(a,dt)}}","if(!pqGate(a)){if(a.cls==='seer')sTick(a,dt);else wTick(a,dt)}moveA(a,dt)}}")
# opening, tour and first quests (wire-opening.ADOPT.md)
rep("if(first)svTour();const used=DUSED;","const used=DUSED;")
rep("if(a===el&&el.mode==='greet'&&SV['OPEN-S3-01']&&!FLAGS.open&&!(exO&&exO.a===el)){FLAGS.open=1;return gShow(el,svOpen(),'1')}","if(a===el&&typeof opTalk==='function'&&opTalk())return;")
rep("else if(el.mode==='follow'){folT-=dt;","else if(el.mode==='opw'){if(el.path.length&&d<=14)moveA(el,dt);else{el.mv=0;el.face=Math.atan2(dx,dz)}}\n else if(el.mode==='follow'){folT-=dt;")
rep("qhOnStep(id,S.s);qPlace();","qhOnStep(id,S.s);if(typeof opStep==='function')opStep(id,S.s>=QSTEPS[id].length);qPlace();")
rep(" say(el.name,'There you are! I am Selvari. Welcome to Oort, the city that never stops building. Walk up and press E to speak with me, and I will show you around.',9)};","};")
rep("near===el?(el.mode==='greet'?","near===el?(el.mode==='opw'?'Talk to Selvari':el.mode==='greet'?")
rep('<script type="application/json" id="mdl">','<script type="application/json" id="opdata">'+open('/mnt/project-files/oort-game/dlg/opening.json',encoding='utf8').read().replace('</','<\\/')+'</script>\n<script type="application/json" id="mdl">')
rep("function talk0(a){let s;if(a===el)return guideE();","// opening module\n"+open('/mnt/project-files/oort-game/modules/opening.js',encoding='utf8').read()+"\n"+open('wire-opening.js',encoding='utf8').read()+"\nfunction talk0(a){let s;if(a===el)return guideE();")
LODPERSON=True
if LODPERSON:
  rep("function lodTick(){",open('/mnt/project-files/oort-game/modules/lodperson.js',encoding='utf8').read().replace("for(const a of agents){const g=a.g,dx=a.x-cx","for(const a of agents){if(a.pk&&a.cls==='guide')continue;const g=a.g,dx=a.x-cx",1)+"\nfunction lodTick(){")  # lodperson (after lodbudget)
  rep("for(const a of agents){if(a.qin===1){a.g.visible=false;continue}if(a.pk&&a.cls==='guide')continue;const d=Math.hypot(a.x-cx,a.z-cz),far=d>R1;if(a.g.visible===far)a.g.visible=!far;if(!far||d>R2||n>=400)continue;\n  LOD.o.position.copy(a.g.position);LOD.o.updateMatrix();LOD.m.setMatrixAt(n,LOD.o.matrix);LOD.m.setColorAt(n,LOD.c.setHex(LODC[a.cls]||0x8a6a47));n++}","n=lpAgents(cx,cz,R1,R2);")
  rep("for(const a of agents){pose(a,dt);const dx=","for(const a of agents){if(!a.lz)pose(a,dt);const dx=")
rep("\n// foundational roll\n","\n"+open('wire-r1.js',encoding='utf8').read()+"\n// foundational roll\n")  # wire-r1
rep("gnStore(6);a.carry.visible=false","gnStore(window.__r1H6?window.__r1H6():6);a.carry.visible=false")  # M2 harvestMul
rep("a.t=(p.ph===2?.36:p.ph===4?.45:1)/(mul*(hungry?.6:1))","a.t=(p.ph===2?.36:p.ph===4?.45:1)/(mul*(window.__divWM?window.__divWM():1)*(hungry?.6:1))")  # divine2 workMul
rep("*(window.__divWM?window.__divWM():1)*(hungry?.6:1))","*(window.__divWM?window.__divWM():1)*(window.__r1BM?window.__r1BM():1)*(hungry?.6:1))")
rep("*(window.__r1BM?window.__r1BM():1)*(hungry?.6:1))","*(window.__r1BM?window.__r1BM():1)*(OORT.weather&&OORT.weather.workMult||1)*((window.__SETB&&__SETB.mods?__SETB.mods():{}).workMul||1)*(hungry?.6:1))")  # weather Gentle work rate (Forest)  # M2 buildMul
rep("p.grow+dt/230*","p.grow+dt/230*(480/DAY)*")  # field growth per game day
# enterable houses and shops (modules/enter.js + wire-enter.js)
rep("\n// foundational roll\n","\n"+open('/mnt/project-files/oort-game/modules/enter.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/interiors2.js',encoding='utf8').read()+"\n"+open('wire-enter.js',encoding='utf8').read()+"\n// foundational roll\n")
rep("qhGround(x,z,y,t);twGround(x,z,t);","qhGround(x,z,y,t);twGround(x,z,t);if(window.__EN)window.__EN.ground(x,z,t);")
rep("const under=lv!=null&&p.y<lv-.03,U=WT.uw;","const under=lv!=null&&p.y<lv-.03&&!(window.__EN&&window.__EN.state!=='out'),U=WT.uw;")
rep("if(started){player(dt);guide(dt)}","if(started){if(window.__EN)enFrame(dt);player(dt);guide(dt)}")
# waterguard (keep paths, paving and sites out of water; footbridges at busy fords)
_m='// ---------- seed the city ----------';_i=s.rindex(_m);s=s[:_i]+open('/mnt/project-files/oort-game/modules/waterguard.js',encoding='utf8').read()+"\nwgInstall();\nOORT.save.register('bridges',{version:1,order:91,save:()=>OORT_WG.bridgeSave(),load:d=>{if(d)OORT_WG.bridgeLoad(d)}});\nOORT.sub('save.resumed',()=>{OORT_WG&&OORT_WG.purge()});\n"+s[_i:]
rep("function startLot(quiet,kind,at){","function startLot(quiet,kind,at){if(at&&window.OORT_WG){at=OORT_WG.nudge(kind,at,(typeof KR!=='undefined'&&KR[kind])||4);if(!at)return null}")
rep("if(HF)HF(x,z,t);hlGround(","if(HF)HF(x,z,t);if(typeof wgFloor==='function'){const wgb=wgFloor(x,z);if(wgb!=null)t(wgb)}hlGround(")
exec(open('/mnt/project-files/oort-game/modules/millstead.py',encoding='utf8').read())
exec(open('/mnt/project-files/oort-game/modules/tidewrack2.py',encoding='utf8').read())
# house siting (Forest 27 Nov): walking traffic sets the area, nearby producers break ties
rep("const s=2*(AFF[FK]||AFF.hall)(px,pz,h,cv)+nb/5+1.5*fl+RG()*.6+bias(px,pz)*.01;","const tr=Math.min(1,sw/1200),pr=FK==='hall'?hsProd(px,pz):0;const s=2*(AFF[FK]||AFF.hall)(px,pz,h,cv)+nb/5+1.5*fl+2*tr+.35*pr+RG()*.3+bias(px,pz)*.01;")
rep("function findSite(rad,bias){","function hsProd(x,z){let n=0;const P=[];if(typeof MY!=='undefined')P.push(MY);if(typeof BK!=='undefined')P.push(BK);if(typeof GN!=='undefined'&&GN.all)for(const b of GN.all)if(b.st>=1||b.on)P.push(b);for(const L of lots)if(L.done&&(L.biz||L.job))P.push(L);for(const p of P){const d=Math.hypot(p.x-x,p.z-z);if(d<40)n+=1-d/40}return Math.min(1,n/1.5)}\nfunction findSite(rad,bias){")
# overflow housing in Tidewrack (Forest 27 Nov)
rep("\n// foundational roll\n","\n"+open('wire-overflow.js',encoding='utf8').read()+"\n// foundational roll\n")
rep("function homeFor(a,R){const h=homesList();","function homeFor(a,R){if(a.shanty&&a.shk)return{k:-2,x:a.shk.x+(hsh(seedOf(),a.rtid,33)-.5)*1.4,z:a.shk.z};const h=homesList();")
rep("&&pop<8+EF.bl()*4)for(let k=1+Math.floor(pop/25),b=8+EF.bl()*(4+Math.min(3,EF.bl()/10|0));","&&pop<(8+EF.bl()*4+(window.__OV?__OV.free():0))*((window.__SETB&&__SETB.mods?__SETB.mods():{}).arrivalMul||1))for(let k=1+Math.floor(pop/25),b=8+EF.bl()*(4+Math.min(3,EF.bl()/10|0))+(window.__OV?__OV.free():0);")
# comets that cross the sky (modules/comets.js); the old loop's 20 rnd() calls are kept so seeded worlds and saves stay identical
rep("const cometM=new THREE.MeshBasicMaterial({map:(()=>{const c=document.createElement('canvas');c.width=256;c.height=32;const g=c.getContext('2d'),r=g.createLinearGradient(0,0,256,0);r.addColorStop(0,'rgba(143,184,232,0)');r.addColorStop(.85,'rgba(200,225,255,.55)');r.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=r;g.beginPath();g.moveTo(0,16);g.lineTo(240,6);g.arc(244,16,10,-1.57,1.57);g.lineTo(0,16);g.fill();return new THREE.CanvasTexture(c)})(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide});","")
rep('for(let i=0;i<5;i++){const m=new THREE.Mesh(PLG,cometM),t=rnd()*2*PI,e=.25+rnd()*.7;m.position.set(Math.cos(t)*Math.cos(e)*1600,Math.sin(e)*1600,Math.sin(t)*Math.cos(e)*1600);m.lookAt(0,0,0);m.rotateZ(.4+rnd()*.6);m.scale.set(200+rnd()*220,16,1);heaven.add(m)}',"for(let i=0;i<5;i++){rnd();rnd();rnd();rnd()}  // old static comets: keep the RNG stream\nconst COMETS=COM.make(THREE,{seed:WORLD_SEED,scene});window.__COMETS=COMETS;")
rep("const heaven=new THREE.Group;scene.add(heaven);","const heaven=new THREE.Group;scene.add(heaven);\n"+open('/mnt/project-files/oort-game/modules/comets.js',encoding='utf8').read().replace("if(typeof module","if(false&&typeof module")+"\n")
rep("oort.material.opacity=.25+night*.75;cometM.opacity=.15+night*.85;","oort.material.opacity=.25+night*.75;COMETS.update(dt,{night,cam:cam.position});")
exec(open('/mnt/project-files/oort-game/modules/pierworks.py',encoding='utf8').read())  # pier grows, pier crew
rep("const wgb=wgFloor(x,z);if(wgb!=null)t(wgb)}","const wgb=wgFloor(x,z);if(wgb!=null)t(wgb)}if(typeof pwGround==='function'){const pwb=pwGround(x,z);if(pwb!=null)t(pwb)}")
# seagulls (modules/gulls.js) replace the black flock
import re as _re
rep("\n// foundational roll\n","\n"+open('/mnt/project-files/oort-game/modules/gulls.js',encoding='utf8').read()+"\n"+open('wire-gulls.js',encoding='utf8').read()+"\n// foundational roll\n")  # GU clashes with a base geometry const
rep("\n// foundational roll\n","\n"+open("wire-perf.js",encoding="utf8").read()+"\n"+open('/mnt/project-files/oort-game/modules/divine3.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/exterior.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/wire-exterior.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/crewpace.js',encoding='utf8').read()+"\n"+__import__('re').sub(r'\bPT\b','PTH',open('/mnt/project-files/oort-game/modules/porters.js',encoding='utf8').read())+"\n"+open('wire-porters.js',encoding='utf8').read()+"\n// foundational roll\n")  # perf readout
rep("\n// foundational roll\n","\n"+open("wire-hud.js",encoding="utf8").read()+"\n// foundational roll\n")  # light HUD, parchment
rep("async function pkBirds(){","async function pkBirds(){{const w=await pkGet('sky.birds');if(w&&typeof GLS!=='undefined')GLS.init({THREE,scene,template:w,hAt,low:QO.low,seed:WORLD_SEED});return}")
# season and festival dressing on buildings (modules/dressing.js); last seed-city marker, after seasons, weather, festivals
_m='// ---------- seed the city ----------';_i=s.rindex(_m);import re as _re2
_dr=open('/mnt/project-files/oort-game/modules/dressing.js',encoding='utf8').read()
if _re2.search(r'^const DR\b',_dr,_re2.M):_dr=_re2.sub(r'\bDR\b','DRS',_dr)  # DR is the game's drip unit
s=s[:_i]+_dr+"\n"+s[_i:]
rep("a.t=(p.ph===2?.36:p.ph===4?.45:1)/(mul*", "a.t=(p.ph===2?.36:p.ph===4?.45:1)/(window.__CPM?window.__CPM(a.lot):1)/(mul*")  # crewpace: crew speed
rep("window.__oort={QH,",open('/mnt/project-files/oort-game/modules/tpcam.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/shopui.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/toasts.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/pads.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/minimap.js',encoding='utf8').read()+"\n"+open('/mnt/project-files/oort-game/modules/hints.js',encoding='utf8').read()+"\nwindow.__oort={QH,")  # third-person camera, shop UI

# ---- wander.js: lane + personal space for walkers (Forest 27 Nov: new pathing rules). Replaces the a.o route offset (a per-agent lane). Keeps the rnd() call in addAgent.
rep("RB=0;const o=(a.o||0)*.22;for(let k=0;k<p.length-1;k++){p[k][0]+=o;p[k][1]+=o}return p}","RB=0;return p}")
_W=open('/mnt/project-files/oort-game/modules/wander.js',encoding='utf8').read().split("if(typeof module!=='undefined'")[0]
_W+=r"""
let WNID=0;const WNG=new Map(),wnOK=(x,z)=>!blocked(x,z)&&!solid[CJ(z)*GW+CI(x)],wnK=(i,j)=>(i+2048)*4096+j+2048;
const WNP={x:0,z:0,y:0,wprog:1e6,sp:99,wid:-7},WNPL=p=>{WNP.x=p.x;WNP.z=p.z;WNP.y=p.y||0;return WNP}; // the player counts as always ahead, so walkers step aside for them
function wnBuild(){WNG.clear();for(const q of agents){if(q.rt)continue;const k=wnK(Math.floor(q.x/2),Math.floor(q.z/2));let c=WNG.get(k);if(!c)WNG.set(k,c=[]);c.push(q)}}
function wnNear(a){const o=[],cx=Math.floor(a.x/2),cz=Math.floor(a.z/2);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const c=WNG.get(wnK(cx+i,cz+j));if(c)for(const q of c)if(q!==a&&Math.abs(q.x-a.x)<1.1&&Math.abs(q.z-a.z)<1.1&&Math.abs(q.y-a.y)<1.5)o.push(q)}if(typeof PL!=='undefined'&&PL&&Math.abs(PL.x-a.x)<1.1&&Math.abs(PL.z-a.z)<1.1&&Math.abs((PL.y||0)-a.y)<1.5)o.push(WNPL(PL));return o}
"""
rep("function moveA(a,dt){a.climb=0;",_W+"function moveA(a,dt){a.climb=0;")
rep("a.air=0;const s=a.sp*dt;if(l<=s){a.x=tx;a.z=tz;a.path.shift()}else{a.x+=dx/l*s;a.z+=dz/l*s;a.face=Math.atan2(dx,dz)}a.mv=1;",
"""a.air=0;if(!a.wnd)a.wnd=WANDER.init(WORLD_SEED,a.wid||(a.wid=++WNID));
  const last=a.path.length===1,ot=l>.01?wnNear(a):[];let ax=tx,az=tz;
  if(l>.01){if(ot.length||Math.abs(a.wnd.yl)>.01)WANDER.avoid(a.wnd,a,dx/l,dz/l,ot.map(q=>({x:q.x,z:q.z,prog:q.wprog||0,sp:q.sp,id:q.wid||0})),dt,wnOK);else a.wnd.slow+=(1-a.wnd.slow)*Math.min(1,dt*4);const ap=WANDER.aim(a.wnd,a,w,{near:ot.length,rest:a.path.length-1},wnOK);ax=ap[0];az=ap[1]}
  const s=a.sp*(a.wnd.slow||1)*(l>.01&&a.y>-2?traction(a.x,a.z,dx/l,dz/l):1)*dt,ex=ax-a.x,ez=az-a.z,el2=Math.hypot(ex,ez)||1;
  if(l<=(last?s:Math.max(.6,s))){if(last){a.x=tx;a.z=tz}a.path.shift()}else{a.x+=ex/el2*Math.min(s,el2);a.z+=ez/el2*Math.min(s,el2);a.face=Math.atan2(ex,ez);a.wprog=(a.wprog||0)+s}if(!a.path.length)a.wprog=0;a.mv=1;""")
rep("for(const a of agents){if(a.rt)continue;if(a.cls==='worker')","wnBuild();for(const a of agents){if(a.rt)continue;if(a.cls==='worker')")
import glob  # parallel adoption groups: each writes src/adopt/<group>.py (reps against s, same rules as build.py)
_hold=set(open('/mnt/project-files/oort-game/src/adopt/HOLD.txt').read().split()) if __import__('os').path.exists('/mnt/project-files/oort-game/src/adopt/HOLD.txt') else set()  # files the owner has not marked ready
for _f in sorted(glob.glob(__import__('os').environ.get('OORT_ADOPT','/mnt/project-files/oort-game/src/adopt')+'/*.py')):
    if __import__('os').path.basename(_f) in _hold: continue
    exec(open(_f,encoding='utf8').read())
open('kingdom-of-oort.html','w').write(s);print(len(s)//1024,'K')

