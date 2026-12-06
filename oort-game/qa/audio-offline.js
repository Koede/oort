// Offline check of the procedural soundscape (src/adopt/audio.py): renders scenes with OfflineAudioContext in headless Chromium
// and checks levels, clipping, NaN, spectrum balance and behaviour. Nothing here needs speakers; it cannot judge taste (see audio.ADOPT.md).
//   node qa/audio-offline.js [outDir]        (outDir gets one 16-bit WAV per scene, default qa/results/audio)
//   OORT_ADOPT_DIR=path/to/adopt node ...    (where audio.py lives, default ../src/adopt)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const OUT=path.resolve(process.argv[2]||path.join(__dirname,'results/audio'));fs.mkdirSync(OUT,{recursive:true});
const py=fs.readFileSync(path.join(process.env.OORT_ADOPT_DIR||path.join(__dirname,'../src/adopt'),'audio.py'),'utf8');
const SRC=(py.match(/AUDIO_JS = r"""\n([\s\S]*?)\n"""/)||[])[1];if(!SRC){console.log('FAIL could not find AUDIO_JS in audio.py');process.exit(1)}
const st=[],tn=[];{let t=1;for(const surf of ['grass','dirt','gravel','stone','wood','sand','snow','rug','water']){for(let k=0;k<6;k++){st.push({t:+t.toFixed(2),surf,o:{foot:k&1}});t+=.32}t+=.6}
 for(let k=0;k<8;k++){st.push({t:+t.toFixed(2),surf:'stone',o:{foot:k&1,run:1}});t+=.19}
 let u=1;for(const [f,d,v] of [[620,2.2,.2],[1240,1.2,.07],[587,.5,.18],[784,.7,.18],[988,.25,.08],[2100,.12,.06],[1700,.07,.07],[520,.09,.07],[190,.13,.09],[120,.18,.04],[110,.35,.06]]){tn.push({t:u,f,d,v});u+=1.2}}
// [name, seconds, state, extras, checks]
const day={hour:10,night:0,pop:4,quiet:.7,seaK:.7},busy={hour:12,pop:70,crowd:12,seaK:.5};
const SC=[
 {name:'first-minutes-market-day',secs:40,state:Object.assign({zone:'market'},day),rms:[-34,-22],notes:[1,40]},
 {name:'busy-market-noon',secs:40,state:Object.assign({zone:'market'},busy),rms:[-30,-18],notes:[3,60]},
 {name:'dawn-farm',secs:40,state:{zone:'farm',hour:6.2,night:.15,pop:30,waterK:.7,seaK:.1,y:4},rms:[-32,-18],birds:[4,200]},
 {name:'harbour-dusk',secs:40,state:{zone:'harbour',hour:18.4,night:.2,pop:30,seaK:1,seaPan:.6,bellK:.5,y:-10},timeline:[{t:4,s:{hour:18.7}}],rms:[-30,-16]},
 {name:'heights-night',secs:40,state:{zone:'heights',hour:1,night:1,pop:30,seaK:.2,gust:.15,y:28},rms:[-30,-16]},
 {name:'storm',secs:40,state:{zone:'market',hour:15,rain:.9,kind:'rain',storm:1,gust:.8,wet:.8,pop:30,seaK:.6,fog:1},rms:[-28,-12],notes:[0,0]},
 {name:'indoors-rain',secs:40,state:{zone:'market',hour:15,rain:.7,kind:'rain',wet:.7,pop:30,indoors:1,crowd:4},rms:[-32,-16],hf:-25},
 {name:'cave',secs:40,state:{zone:'cave',hour:12,cave:1,pop:30,y:-20},rms:[-32,-16]},
 {name:'feast',secs:40,state:{zone:'market',hour:14,pop:60,crowd:14,feast:.9,festival:1,tonal:'major',seaK:.4},rms:[-30,-16]},
 {name:'grief-dusk',secs:40,state:{zone:'market',hour:19,night:.4,pop:40,grief:.9,tonal:'minor',bells:'muffled',bellK:.8,seaK:.5},rms:[-32,-16]},
 {name:'underwater',secs:20,state:{zone:'harbour',hour:12,under:1,seaK:1,pop:30,y:-14},rms:[-32,-14],hf:-25},
 {name:'district-walk',secs:120,state:{zone:'market',hour:11,pop:50,crowd:3,seaK:.5},timeline:[{t:30,s:{zone:'harbour',seaK:1,y:-10}},{t:60,s:{zone:'farm',seaK:.05,waterK:.6,y:2}},{t:90,s:{zone:'heights',y:28,seaK:.1,waterK:0}}],rms:[-32,-16],theme:'heights'},
 {name:'footsteps',secs:Math.ceil(st[st.length-1].t+3),cfg:{music:0,amb:0},state:{zone:'market',hour:12,pop:30},steps:st,rms:[-45,-20],steps_n:[60,100]},
 {name:'effects-tones',secs:Math.ceil(tn[tn.length-1].t+4),cfg:{music:0,amb:0},state:{zone:'market',hour:12,pop:30},tones:tn,rms:[-45,-20]},
 {name:'muted',secs:12,cfg:{mute:1},state:Object.assign({zone:'market'},busy),rms:[-200,-55],notes:[0,0]}
];
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('FAIL page error',e.message));
await p.setContent('<html><body></body></html>');await p.addScriptTag({content:SRC+';window.OAUD=OAUD;'});
let fail=0;const say=(ok,m)=>{console.log((ok?'PASS ':'FAIL ')+m);if(!ok)fail++};const res={};
for(const sc of SC){
 const r=await p.evaluate(async(sc)=>{const SR=44100,T=sc.secs,oc=new OfflineAudioContext(2,SR*T,SR),E=OAUD.make(oc,oc.destination,{seed:20261203});if(sc.cfg)E.setCfg(sc.cfg);
  const at=t=>{const s=Object.assign({},sc.state);if(sc.timeline)for(const k of sc.timeline)if(t>=k.t)Object.assign(s,k.s);return s};
  for(let t=0;t<T;t+=.25){E.update(t,.25,at(t));E.schedule(t,1.3)}
  for(const x of sc.steps||[])E.step(x.t,x.surf,x.o);for(const x of sc.tones||[])E.tone(x.t,x.f,x.d,x.v,0);
  const buf=await oc.startRendering(),L=buf.getChannelData(0),R=buf.getChannelData(1),n=L.length;let pk=0,clip=0,nan=0,ss=0;
  for(let i=0;i<n;i++){const l=L[i],r=R[i];if(l!==l||r!==r){nan++;continue}const a=Math.max(Math.abs(l),Math.abs(r));if(a>pk)pk=a;if(a>=.99)clip++;ss+=l*l+r*r}
  const NF=4096,w=new Float32Array(NF);for(let i=0;i<NF;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/NF);
  function fft(re,im){const N=re.length;for(let i=1,j=0;i<N;i++){let bit=N>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}for(let len=2;len<=N;len<<=1){const an=-2*Math.PI/len,wr=Math.cos(an),wi=Math.sin(an);for(let i=0;i<N;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const ur=re[i+k],ui=im[i+k],vr=re[i+k+len/2]*cr-im[i+k+len/2]*ci,vi=re[i+k+len/2]*ci+im[i+k+len/2]*cr;re[i+k]=ur+vr;im[i+k]=ui+vi;re[i+k+len/2]=ur-vr;im[i+k+len/2]=ui-vi;const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr}}}}
  const acc=new Float64Array(NF/2);for(let s0=SR;s0+NF<n;s0+=NF*3){const re=new Float32Array(NF),im=new Float32Array(NF);for(let i=0;i<NF;i++)re[i]=(L[s0+i]+R[s0+i])*.5*w[i];fft(re,im);for(let k=0;k<NF/2;k++)acc[k]+=re[k]*re[k]+im[k]*im[k]}
  let tot=0,hi=0;for(let k=1;k<NF/2;k++){tot+=acc[k];if(k*SR/NF>=3000)hi+=acc[k]}
  const pcm=new Int16Array(n*2);for(let i=0;i<n;i++){pcm[2*i]=Math.max(-32768,Math.min(32767,L[i]*32767));pcm[2*i+1]=Math.max(-32768,Math.min(32767,R[i]*32767))}
  let bin='';const u=new Uint8Array(pcm.buffer);for(let i=0;i<u.length;i+=32768)bin+=String.fromCharCode.apply(null,u.subarray(i,i+32768));
  return{rms:10*Math.log10(ss/(2*n)+1e-12),peak:20*Math.log10(pk+1e-9),clip,nan,hfDb:10*Math.log10(hi/(tot||1)+1e-12),notes:E.count.notes,birds:E.count.birds,steps:E.count.steps,theme:E.M.theme,pcm:btoa(bin)}},sc);
 const pcm=Buffer.from(r.pcm,'base64'),h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(44100,24);h.writeUInt32LE(176400,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);
 fs.writeFileSync(path.join(OUT,sc.name+'.wav'),Buffer.concat([h,pcm]));delete r.pcm;res[sc.name]=r;
 const tag=`${sc.name}: rms ${r.rms.toFixed(1)} dBFS, peak ${r.peak.toFixed(1)}, notes ${r.notes}, birds ${r.birds}, steps ${r.steps}`;
 say(r.nan===0&&r.clip===0,tag+', no NaN and no clipping');
 say(r.peak<=-3||sc.name==='muted',`${sc.name}: peak ${r.peak.toFixed(1)} dBFS leaves 3 dB headroom`);
 if(sc.rms)say(r.rms>=sc.rms[0]&&r.rms<=sc.rms[1],`${sc.name}: level ${r.rms.toFixed(1)} dBFS inside [${sc.rms}]`);
 if(sc.notes)say(r.notes>=sc.notes[0]&&r.notes<=sc.notes[1],`${sc.name}: melody notes ${r.notes} inside [${sc.notes}]`);
 if(sc.birds)say(r.birds>=sc.birds[0]&&r.birds<=sc.birds[1],`${sc.name}: bird phrases ${r.birds} inside [${sc.birds}]`);
 if(sc.steps_n)say(r.steps>=sc.steps_n[0]&&r.steps<=sc.steps_n[1],`${sc.name}: steps ${r.steps} inside [${sc.steps_n}]`);
 if(sc.hf!=null)say(r.hfDb<=sc.hf,`${sc.name}: muffled, ${r.hfDb.toFixed(1)} dB of energy above 3 kHz (limit ${sc.hf})`);
 if(sc.theme)say(r.theme===sc.theme,`${sc.name}: music ends in the ${sc.theme} theme (${r.theme})`)}
say(res['first-minutes-market-day'].rms<res['busy-market-noon'].rms,'a young town is quieter than a busy one ('+res['first-minutes-market-day'].rms.toFixed(1)+' < '+res['busy-market-noon'].rms.toFixed(1)+')');
say(res['indoors-rain'].hfDb<res['storm'].hfDb,'indoors is duller than outdoors in the same rain');
console.log(fail?'AUDIO CHECK FAILED ('+fail+')':'all audio checks passed');await b.close();process.exit(fail?1:0)})();
