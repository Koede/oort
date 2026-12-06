# audio: procedural soundscape (music per district, ambience, footsteps by surface, positional tool taps, volume sliders, mute key 0).
# Fixes issues #165, #135, #136. Group prefix OAUD (one const). Everything is synthesised with Web Audio; no samples, no assets, no network.
# Touches only: (1) the old tone() beep now calls OAUD.tone first (soft chime, mallet, tap or thud by pitch; falls back to the old oscillator),
# (2) the audio-context creation line also calls OAUD.init(AC,NG) (every older AC.destination connection is rerouted onto the effects bus),
# (3) the frame loop calls OAUD.frame(dt) for footsteps, (4) wsSound reports where a tool tap happened so it pans left or right.
# The Settings page (O) gains a Sound section (master, music, ambience, effects, voices, mute); key 0 mutes. OORT.audio exposes cfg and debug().
# Randomness is the module's own seeded stream; no unseeded random, no day-number triggers. Test: see src/adopt/README.md "audio".

AUDIO_JS = r"""
// ===== audio.js: the procedural soundscape of Kingdom of Oort (music, ambience, footsteps, effects, volume) =====
// Everything is synthesised with Web Audio. No recorded samples yet: sample banks can later replace single voices by name.
// Layout: make(ctx,dest,opt) builds the whole engine on any (Offline)AudioContext and takes time as an argument, so tests can
// render it offline. The live adapter (init/frame) reads the game's state into one plain object S and calls update/schedule.
// Randomness here is the module's own seeded stream: it never touches the simulation and never reads a calendar day.
const OAUD=(()=>{
const TAU2=Math.PI*2,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,mtof=m=>440*Math.pow(2,(m-69)/12);
function mkRng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const hashStr=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const MODES={ionian:[0,2,4,5,7,9,11],dorian:[0,2,3,5,7,9,10],mixolydian:[0,2,4,5,7,9,10],lydian:[0,2,4,6,7,9,11],aeolian:[0,2,3,5,7,8,10],phrygian:[0,1,3,5,7,8,10]};
// One theme per district: a key, a mode, a chord walk (scale degrees), a short signature melody (scale steps and beat lengths),
// a voice for the melody and how bright the pad is. Chord length is in seconds, bpm sets the melody pulse.
const THEMES={
 market:  {root:50,mode:'dorian',    prog:[0,3,6,4],chord:13,motif:{s:[0,2,4,2,3,1,0],r:[1,1,1.5,.5,1,1,3]},          voice:'harp',   pad:1900,bpm:58,dens:1,  reg:[64,84]},
 harbour: {root:45,mode:'aeolian',   prog:[0,5,2,6],chord:15,motif:{s:[4,2,3,1,2,0],r:[1.5,1,1.5,1,1,3]},               voice:'flute',  pad:1500,bpm:50,dens:.8, reg:[62,81]},
 farm:    {root:55,mode:'mixolydian',prog:[0,6,3,0],chord:12,motif:{s:[0,1,2,4,2,1,0],r:[.75,.75,1.5,1.5,.75,.75,3]}, voice:'harp',   pad:2300,bpm:66,dens:1.1,reg:[67,86]},
 works:   {root:52,mode:'dorian',    prog:[0,0,6,0],chord:12,motif:{s:[0,0,3,2,0,4,3],r:[.5,.5,1,1,1,.5,2.5]},         voice:'marimba',pad:1300,bpm:72,dens:.9, reg:[55,76]},
 heights: {root:48,mode:'lydian',    prog:[0,1,4,1],chord:18,motif:{s:[2,4,6,4,5,2],r:[2,1,2,1,1,4]},                   voice:'flute',  pad:2600,bpm:44,dens:.7, reg:[66,88],choir:1},
 cave:    {root:43,mode:'phrygian',  prog:[0,1,0,6],chord:22,motif:null,                                                voice:'glass',  pad:700, bpm:36,dens:.35,reg:[72,96]}
};
const DEF_S={zone:'market',hour:12,night:0,rain:0,kind:'dry',snow:0,storm:0,gust:0,wet:0,fog:0,month:4,indoors:0,cave:0,under:0,y:0,seaK:0,seaPan:0,waterK:0,waterPan:0,bellPan:0,
 crowd:0,pop:30,festival:0,strain:0,grief:0,feast:0,hope:.5,tonal:'modal',birds:1,bells:'open',bellK:0,quiet:0,warm:1};
function make(ctx,dest,opt){
 opt=opt||{};const R=mkRng(opt.seed==null?20261203:opt.seed),SR=ctx.sampleRate;
 const E={ctx,R,S:Object.assign({},DEF_S),cfg:{master:1,music:1,amb:1,sfx:1,voice:1,mute:0},nodes:{},count:{notes:0,birds:0,steps:0}};
 const N={};
 // ---- shared noise (looped, with the seam cross-faded) ----
 function mkNoise(kind,sec,seed){const r=mkRng(seed),F=Math.floor(SR*.3),n=Math.floor(SR*sec)+F,raw=new Float32Array(n);let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0,br=0;
  for(let i=0;i<n;i++){const w=r()*2-1;if(kind==='white')raw[i]=w*.6;
   else if(kind==='pink'){b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;raw[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11;b6=w*.115926}
   else{br=(br+.02*w)/1.02;raw[i]=br*3.2}}
  const m=n-F,b=ctx.createBuffer(1,m,SR),d=b.getChannelData(0);for(let i=0;i<m;i++)d[i]=raw[i];
  for(let k=0;k<F;k++){const a=k/F;d[k]=raw[k]*a+raw[m+k]*(1-a)}return b}
 N.white=mkNoise('white',3,11);N.pink=mkNoise('pink',9,12);N.brown=mkNoise('brown',9,13);
 function mkIR(sec,seed,dark){const n=Math.floor(SR*sec),b=ctx.createBuffer(2,n,SR);for(let c=0;c<2;c++){const d=b.getChannelData(c),r=mkRng(seed+c*77);let lp=0;
  for(let i=0;i<n;i++){const t=i/n,e=Math.pow(1-t,2.6)*(i<SR*.012?i/(SR*.012):1);lp+=((r()*2-1)-lp)*(.62-dark*t);d[i]=lp*e*1.4}}return b}
 // ---- helpers ----
 const gain=v=>{const g=ctx.createGain();g.gain.value=v==null?1:v;return g};
 const bq=(type,f,q)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;if(q!=null)b.Q.value=q;return b};
 const loopSrc=(k,off)=>{const s=ctx.createBufferSource();s.buffer=N[k];s.loop=true;s.start(0,(off||0)%N[k].duration);return s};
 const shot=(k,t,dur,off)=>{const s=ctx.createBufferSource();s.buffer=N[k];s.loop=true;s.start(t,(off==null?R()*N[k].duration:off)%N[k].duration);s.stop(t+dur);return s};
 const osc=(type,f,t,dur)=>{const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.start(t);o.stop(t+dur);return o};
 const panner=(p)=>{if(!ctx.createStereoPanner)return null;const s=ctx.createStereoPanner();s.pan.value=clamp(p||0,-1,1);return s};
 const setT=(p,v,now,tc)=>{p.setTargetAtTime(v,now,tc==null?1:tc)};
 // ---- buses: music, ambience, effects, voices -> master (soft compressor and clip guard) ----
 const master=gain(1.55),comp=ctx.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=14;comp.ratio.value=3.2;comp.attack.value=.012;comp.release.value=.3;
 const clip=ctx.createWaveShaper(),cv=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i-1024)/1024;cv[i]=Math.tanh(x*1.15)/Math.tanh(1.15)*.97}clip.curve=cv;
 const hpm=bq('highpass',42,.6);master.connect(hpm);hpm.connect(comp);comp.connect(clip);clip.connect(dest);
 const musicBus=gain(.5),ambBus=gain(.5),sfxBus=gain(.6),voiceBus=gain(.5);
 const musicLP=bq('lowpass',18000,.5),ambLP=bq('lowpass',18000,.5),sfxLP=bq('lowpass',18000,.5);
 musicBus.connect(musicLP);musicLP.connect(master);ambBus.connect(ambLP);ambLP.connect(master);sfxBus.connect(sfxLP);sfxLP.connect(master);voiceBus.connect(master);
 // world effects (tone() calls, tool taps) enter here so they are muffled indoors and under water; the player's own steps do not
 const sfxWorld=gain(1);sfxWorld.connect(sfxLP);
 const steps=gain(1);steps.connect(sfxBus);
 // reverb and a soft echo (music and ambience send into them)
 const verb=ctx.createConvolver();verb.buffer=mkIR(2.6,901,.5);const verbIn=gain(1),verbOut=gain(.5);verbIn.connect(verb);verb.connect(verbOut);verbOut.connect(master);
 const verbM=gain(.28),verbA=gain(.1),verbS=gain(.08);musicBus.connect(verbM);verbM.connect(verbIn);ambBus.connect(verbA);verbA.connect(verbIn);sfxLP.connect(verbS);verbS.connect(verbIn);
 const echoIn=gain(1),echo=ctx.createDelay(1.5),echoFb=gain(.34),echoLP=bq('lowpass',2400,.4),echoOut=gain(.32);echo.delayTime.value=.43;echoIn.connect(echo);echo.connect(echoLP);echoLP.connect(echoFb);echoFb.connect(echo);echoLP.connect(echoOut);echoOut.connect(musicBus);echoOut.connect(verbM);
 Object.assign(E.nodes,{master,comp,musicBus,ambBus,sfxBus,voiceBus,sfxWorld,musicLP,ambLP,sfxLP,verbM,verbA,verbS});
 E.world=sfxWorld;E.ambIn=ambBus;
 // ---- continuous beds ----
 const B={};
 // wind: two pink sources (left, right) through a drifting band-pass, plus a thin whistle for strong gusts
 {const lev=gain(0),bp=bq('bandpass',420,.7),hp=bq('highpass',90,.5);lev.connect(ambBus);bp.connect(lev);hp.connect(bp);
  for(const [off,p] of [[0,-.6],[4.1,.6]]){const s=loopSrc('pink',off),pn=panner(p);if(pn){s.connect(pn);pn.connect(hp)}else s.connect(hp)}
  for(const [f,d] of [[.06,160],[.11,90]]){const l=ctx.createOscillator(),lg=gain(d);l.frequency.value=f;l.connect(lg);lg.connect(bp.frequency);l.start()}
  const wh=gain(0),wb=bq('bandpass',1250,9);wb.connect(wh);wh.connect(ambBus);const ws=loopSrc('white',1.7);ws.connect(wb);
  const wl=ctx.createOscillator(),wlg=gain(260);wl.frequency.value=.17;wl.connect(wlg);wlg.connect(wb.frequency);wl.start();
  B.wind={lev,bp,wh}}
 // sea: two brown sources with a slow swell; wave crashes are scheduled events
 {const lev=gain(0),sw=gain(.62),lp=bq('lowpass',520,.6),hp=bq('highpass',90,.6);hp.connect(lp);lp.connect(sw);sw.connect(lev);const spn=panner(0);if(spn){lev.connect(spn);spn.connect(ambBus)}else lev.connect(ambBus);B.seaPan=spn;
  for(const [off,p] of [[0,-.5],[3.3,.5]]){const s=loopSrc('brown',off),pn=panner(p);if(pn){s.connect(pn);pn.connect(hp)}else s.connect(hp)}
  for(const [f,d] of [[.09,.16],[.043,.1]]){const l=ctx.createOscillator(),lg=gain(d);l.frequency.value=f;l.connect(lg);lg.connect(sw.gain);l.start()}
  B.sea={lev,lp}}
 // rain: white noise, a hiss band and a roof filter that closes when you are indoors
 {const lev=gain(0),hp=bq('highpass',650,.5),pk=bq('peaking',3400,.8),lp=bq('lowpass',9500,.5);pk.gain.value=2;lev.connect(ambBus);lp.connect(lev);pk.connect(lp);hp.connect(pk);
  const s=loopSrc('white',0);s.connect(hp);const s2=loopSrc('pink',2.2),g2=gain(.5);s2.connect(g2);g2.connect(hp);B.rain={lev,lp,hp}}
 // flowing water (mill race, river): a band of pink noise with a slow ripple
 {const lev=gain(0),bp=bq('bandpass',900,.6),hp=bq('highpass',300,.5);bp.connect(hp);hp.connect(lev);const wpn=panner(0);if(wpn){lev.connect(wpn);wpn.connect(ambBus)}else lev.connect(ambBus);B.waterPan=wpn;const s=loopSrc('pink',1.3);s.connect(bp);
  const l=ctx.createOscillator(),lg=gain(260);l.frequency.value=.33;l.connect(lg);lg.connect(bp.frequency);l.start();B.water={lev}}
 // crowd murmur: pink noise through three vowel-like bands that wander
 {const lev=gain(0),lp=bq('lowpass',6000,.5);lp.connect(lev);lev.connect(voiceBus);const s=loopSrc('pink',5.4);
  for(const [f,q,r] of [[480,2.2,.31],[1150,2.6,.47],[2400,3,.73]]){const b=bq('bandpass',f,q),g=gain(f<1000?1:f<2000?.7:.35);s.connect(b);b.connect(g);g.connect(lp);const l=ctx.createOscillator(),lg=gain(f*.22);l.frequency.value=r;l.connect(lg);lg.connect(b.frequency);l.start()}
  const am=ctx.createOscillator(),amg=gain(.25);am.frequency.value=.21;am.connect(amg);amg.connect(lev.gain);am.start();B.crowd={lev,lp}}
 // crickets: two high tones pulsed in soft bursts
 {const lev=gain(0),pg=gain(.5);lev.connect(ambBus);pg.connect(lev);const lp=bq('lowpass',6000,.5);lp.connect(pg);
  for(const [f,pr] of [[4320,6.1],[4650,7.3]]){const o=ctx.createOscillator();o.frequency.value=f;const g=gain(.5),pl=ctx.createOscillator(),pgn=gain(.5);pl.type='square';pl.frequency.value=pr;
   const pf=bq('lowpass',40,.5);pl.connect(pf);pf.connect(pgn);pgn.connect(g.gain);o.connect(g);g.connect(lp);o.start();pl.start()}
  B.crick={lev}}
 // deep cave air: two low tones that beat slowly
 {const lev=gain(0);lev.connect(ambBus);for(const [f,v] of [[54.5,.7],[82.4,.35],[55.2,.5]]){const o=ctx.createOscillator(),g=gain(v);o.frequency.value=f;o.connect(g);g.connect(lev);o.start()}
  const hs=loopSrc('brown',2),hb=bq('lowpass',260,.5),hg=gain(.9);hs.connect(hb);hb.connect(hg);hg.connect(lev);B.cave={lev}}
 E.B=B;
 // ---- one-shot voices ----
 function env(g,t,att,vel,dec,floor){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel,t+att);g.gain.exponentialRampToValueAtTime(floor||.0004,t+att+dec)}
 function partial(type,f,t,att,vel,dec,out,det){const o=osc(type,f,t,att+dec+.1),g=gain(0);if(det)o.detune.value=det;env(g,t,att,vel,dec);o.connect(g);g.connect(out);return o}
 // the melody voices
 function vHarp(t,f,dur,vel,out){partial('triangle',f,t,.006,vel,dur,out);partial('sine',f*2,t,.004,vel*.28,dur*.5,out);partial('sine',f*3.01,t,.003,vel*.09,dur*.3,out)}
 function vFlute(t,f,dur,vel,out){const L=Math.max(dur,.6),o1=osc('sine',f,t,L+.5),o2=osc('triangle',f,t,L+.5),g=gain(0),g2=gain(.22),lf=ctx.createOscillator(),lg=gain(f*.0045),lgn=gain(0);
  lf.frequency.value=5.1;lf.connect(lg);lg.connect(o1.frequency);lg.connect(o2.frequency);lf.start(t);lf.stop(t+L+.5);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel,t+.11);g.gain.setValueAtTime(vel*.9,t+L*.6);g.gain.exponentialRampToValueAtTime(.0004,t+L+.4);
  o1.connect(g);o2.connect(g2);g2.connect(g);g.connect(out);
  const n=shot('white',t,L+.4),nb=bq('bandpass',clamp(f*2,800,5000),1.4),ng=gain(0);ng.gain.setValueAtTime(0,t);ng.gain.linearRampToValueAtTime(vel*.12,t+.05);ng.gain.exponentialRampToValueAtTime(.0004,t+L*.5+.1);n.connect(nb);nb.connect(ng);ng.connect(out)}
 function vMarimba(t,f,dur,vel,out){partial('sine',f,t,.003,vel,Math.min(dur,1.1),out);partial('sine',f*4,t,.002,vel*.2,.12,out);partial('sine',f*9.2,t,.001,vel*.06,.05,out)}
 function vGlass(t,f,dur,vel,out){const D=Math.max(dur,2.2);partial('sine',f,t,.01,vel,D,out,3);partial('sine',f,t,.01,vel*.7,D*.9,out,-4);partial('sine',f*2.76,t,.008,vel*.2,D*.45,out);partial('sine',f*5.4,t,.006,vel*.07,D*.25,out)}
 const VOICES={harp:vHarp,flute:vFlute,marimba:vMarimba,glass:vGlass};
 const melBus=gain(1),melSend=gain(.5);melBus.connect(musicBus);melBus.connect(melSend);melSend.connect(echoIn);
 // bell for the dusk and dawn bells: inharmonic partials with long decay
 function bell(t,f,vel,pan,muffled,dest){const out=gain(1),pn=panner(pan);let tail=out;if(muffled){const l=bq('lowpass',900,.5);out.connect(l);tail=l}if(pn){tail.connect(pn);pn.connect(dest||sfxWorld)}else tail.connect(dest||sfxWorld);
  const P=[[1,1,7],[2.0,.5,5],[2.76,.45,4],[4.07,.22,2.4],[5.4,.14,1.6],[8.9,.06,.9]];for(const [m,a,d] of P)partial('sine',f*m,t,.004,vel*a,d,out,(R()-.5)*6)}
 // ---- tone(): the game's single beep, now a soft chime, mallet, tap or thud by pitch and length ----
 const off=()=>E.cfg.mute||E.cfg.master<=.001||E.dead;E.off=off;
 E.tone=(t,f,d,v,pan)=>{v=clamp(v,0,.6);if(v<=.0005||off())return true;const out=gain(1),pn=panner(pan);if(pn){out.connect(pn);pn.connect(sfxWorld)}else out.connect(sfxWorld);
  if(d<.2&&f>=250){ // a tool tap: a burst of band-passed noise with a small ping
   const n=shot('white',t,d+.05),b=bq('bandpass',f*(.9+R()*.2),2.5),g=gain(0);env(g,t,.0015,v*1.6,d*.9);n.connect(b);b.connect(g);g.connect(out);partial('sine',f*.5,t,.001,v*.5,d*.7,out);return true}
  if(f<250){ // thud or clank: a falling sine with a dull knock
   const o=osc('sine',f*1.5,t,.5),g=gain(0);o.frequency.exponentialRampToValueAtTime(f,t+.09);env(g,t,.004,v*1.7,Math.min(d+.05,.45));o.connect(g);g.connect(out);
   const n=shot('white',t,.06),b=bq('lowpass',f*5,.7),ng=gain(0);env(ng,t,.002,v*.9,.05);n.connect(b);b.connect(ng);ng.connect(out);return true}
  if(f<700){partial('triangle',f,t,.006,v,d,out);partial('sine',f*2,t,.004,v*.3,d*.4,out);return true}
  const P=[[1,1,1],[2.76,.4,.5],[5.4,.16,.28],[8.9,.07,.15]];for(const [m,a,dd] of P)if(f*m<14000)partial('sine',f*m,t,.004,v*a*.85,Math.max(.08,d*dd),out,(R()-.5)*8);return true};
 // ---- footsteps by surface ----
 E.step=(t,surf,o)=>{if(off()||E.cfg.sfx<=.001)return;o=o||{};const run=o.run?1:0,vol=(o.vol==null?1:o.vol)*(run?1.25:1),pan=(o.foot?1:-1)*.1,out=gain(1),pn=panner(pan);if(pn){out.connect(pn);pn.connect(steps)}else out.connect(steps);
  const vr=.85+R()*.3,w=o.wet||0;E.count.steps++;
  const nz=(dur,ft,fq,q,v,att)=>{const n=shot('white',t,dur+.03),b=bq(ft,fq*vr,q),g=gain(0);env(g,t,att||.004,v*vol,dur);n.connect(b);b.connect(g);g.connect(out)};
  const thump=(f,v,dur)=>{const x=osc('sine',f*vr*1.4,t,dur+.05),g=gain(0);x.frequency.exponentialRampToValueAtTime(f*vr,t+.05);env(g,t,.003,v*vol,dur);x.connect(g);g.connect(out)};
  switch(surf){
   case 'stone':nz(.05,'highpass',1700,.6,.22,.001);nz(.09,'bandpass',900,2.2,.12,.001);thump(95,.1,.07);break;
   case 'wood':thump(150,.2,.1);nz(.12,'bandpass',520,3.2,.14,.002);partial('sine',330*vr,t,.002,.05*vol,.14,out);break;
   case 'dirt':nz(.09,'lowpass',1800,.5,.2,.003);thump(78,.14,.08);break;
   case 'gravel':for(let k=0;k<6;k++){const tt=t+k*.011+R()*.01,n=shot('white',tt,.018),b=bq('bandpass',(2800+R()*2600)*vr,1.1),g=gain(0);env(g,tt,.001,(.1+R()*.08)*vol,.014);n.connect(b);b.connect(g);g.connect(out)}thump(90,.07,.06);break;
   case 'sand':nz(.13,'lowpass',1300,.4,.14,.012);thump(65,.06,.07);break;
   case 'snow':nz(.1,'bandpass',3300,1.3,.14,.003);nz(.16,'bandpass',1200,.8,.1,.02);thump(70,.07,.06);break;
   case 'rug':nz(.08,'lowpass',700,.5,.13,.004);thump(80,.1,.06);break;
   case 'water':nz(.2,'bandpass',1500,.7,.2,.006);nz(.12,'highpass',3500,.6,.1,.003);thump(110,.08,.08);break;
   default:nz(.1,'bandpass',2300,.5,.15,.007);nz(.06,'lowpass',4500,.4,.07,.003);thump(72,.07,.07)}
  if(w>.35&&surf!=='water'&&surf!=='wood'){nz(.05,'highpass',3800,.6,.07*w,.001)}};
 // ---- music ----
 const M={theme:'market',want:'market',wantSince:0,i:0,chordAt:0,chordEnd:0,pad:null,nextMel:-1,nextBeat:0,chords:[],lastPh:0,motifN:0,started:-1,nextPerc:0};
 E.M=M;
 const scaleOf=(th)=>{const S=E.S;let m=THEMES[th].mode;if(th==='cave')return MODES[S.strain>.45?'phrygian':'aeolian'];
  if(S.tonal==='minor'||S.grief>.45)m=(m==='lydian'?'dorian':'aeolian');else if(S.tonal==='major'||S.feast>.5)m=(m==='aeolian'||m==='dorian')?'ionian':m;
  if(S.strain>.55&&th!=='heights')m='phrygian';return MODES[m]};
 const degNote=(root,sc,d)=>root+sc[((d%7)+7)%7]+12*Math.floor(d/7);
 function chordMidi(th,deg){const T=THEMES[th],sc=scaleOf(th),r=T.root,c=[degNote(r,sc,deg),degNote(r,sc,deg+2),degNote(r,sc,deg+4)];if(R()<.4)c.push(degNote(r,sc,deg+6));
  const up=c.map(n=>{while(n<57)n+=12;while(n>72)n-=12;return n});return{bass:c[0]-12<34?c[0]:c[0]-12,up,root:c[0],deg}}
 function level(){const S=E.S;let q=.38+.62*clamp((S.pop-2)/28,0,1);q*=1-.5*S.quiet;q*=S.under?.5:1;return clamp(q,.15,1)}
 function startPad(t,th,deg,len,fade){const T=THEMES[th],C=chordMidi(th,deg),S=E.S,night=S.night,cut=T.pad*(1-.5*night)*(S.rain>.4?.7:1)*(S.fog>.5?.75:1),A=fade?1.6:3.6,Rl=4.2,out=gain(0),lp=bq('lowpass',cut,.6);
  const lv=level()*(S.storm?1.15:1)*.115;out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(lv,t+A);out.gain.setValueAtTime(lv,t+len);out.gain.linearRampToValueAtTime(0,t+len+Rl);lp.connect(out);out.connect(musicBus);
  const stop=t+len+Rl+.2,v=[];for(const n of C.up){for(const d of [-7,6]){const o=osc('sawtooth',mtof(n),t,stop-t),g=gain(.2);o.detune.value=d+(R()-.5)*3;o.connect(g);g.connect(lp)}}
  {const o=osc('sine',mtof(C.bass),t,stop-t),g=gain(.14);o.connect(g);g.connect(out)}
  if(T.choir&&(S.night>.3||S.pop>18)){const fl=bq('bandpass',820,2.2),f2=bq('bandpass',1150,3),cg=gain(.0);cg.gain.setValueAtTime(0,t);cg.gain.linearRampToValueAtTime(lv*.8,t+A+1);cg.gain.setValueAtTime(lv*.8,t+len);cg.gain.linearRampToValueAtTime(0,t+len+Rl);fl.connect(cg);f2.connect(cg);cg.connect(musicBus);
   const tr=ctx.createOscillator(),tg=gain(.18);tr.frequency.value=4.6;tr.connect(tg);tg.connect(cg.gain);tr.start(t);tr.stop(stop);
   for(const n of C.up.slice(0,3))for(const dt of [-5,5]){const o=osc('sawtooth',mtof(n+12),t,stop-t),g=gain(.14);o.detune.value=dt;o.connect(g);g.connect(fl);g.connect(f2)}}
  return{out,stopAt:stop,release(tt,rel){out.gain.cancelScheduledValues(tt);out.gain.setValueAtTime(out.gain.value,tt);out.gain.linearRampToValueAtTime(0,tt+rel)},C}}
 function melodyOut(th){return musicBus}
 function playPhrase(t,th){const T=THEMES[th],S=E.S;if(!T.motif&&th!=='cave')return 0;
  const ch=M.chords.filter(c=>c.t0<=t+.2).pop()||M.chords[0];if(!ch)return 0;const sc=scaleOf(th),beat=60/(T.bpm*(S.feast>.5?1.25:1)*(S.rain>.5?.85:1)*(S.night>.6?.85:1));
  let voice=T.voice;if(S.night>.65||S.snow)voice=T.voice==='marimba'?'marimba':'glass';else if(S.rain>.3&&T.voice==='flute')voice='harp';
  const fn=VOICES[voice],ds=[];let notes=[];
  if(th==='cave'){const n=1+Math.floor(R()*2);for(let k=0;k<n;k++)notes.push({d:[0,2,4,1,5][Math.floor(R()*5)]+7*(R()<.4?1:0),b:3+R()*3})}
  else{const m=T.motif;M.motifN++;const full=M.motifN%3===1,a=full?0:Math.floor(R()*3),z=full?m.s.length:Math.min(m.s.length,a+3+Math.floor(R()*3));
   const flip=!full&&R()<.3;for(let k=a;k<z;k++)notes.push({d:(flip?-m.s[k]+4:m.s[k]),b:m.r[k]});
   if(R()<.25&&notes.length>2)notes.splice(1+Math.floor(R()*(notes.length-2)),1)}
  let tt=t,vel=.06*clamp(level()*1.1,.25,1)*(voice==='flute'?.8:1)*(S.rain>.4?.8:1)*(1-.3*S.night),out=melBus;
  const lo=T.reg[0]+(S.night>.6?5:0),hi=T.reg[1]+(S.night>.6?6:0);
  for(const nt of notes){let m=degNote(T.root+12,sc,ch.deg+nt.d);while(m<lo)m+=12;while(m>hi)m-=12;const dur=nt.b*beat*(voice==='glass'?2.4:1.2),v=vel*(.8+R()*.4);
   const tj=tt+(R()-.5)*.03;fn(tj,mtof(m),dur,v,out);E.count.notes++;
   tt+=nt.b*beat}
  M.lastNote=tt;return tt-t}
 function drum(t,v){const o=osc('sine',130,t,.3),g=gain(0);o.frequency.exponentialRampToValueAtTime(62,t+.12);env(g,t,.003,v,.16);o.connect(g);g.connect(musicBus);
  const n=shot('white',t,.08),b=bq('lowpass',900,.7),ng=gain(0);env(ng,t,.002,v*.7,.06);n.connect(b);b.connect(ng);ng.connect(musicBus)}
 E.schedMusic=(now,LA)=>{const S=E.S;LA=LA||1.2;if(M.started<0)M.started=now;const cfgMusic=E.cfg.music*E.cfg.master*(E.cfg.mute?0:1);if(cfgMusic<=.001||E.dead)return;
  if(M.want!==S.zone){M.want=S.zone;M.wantSince=now}
  if(M.theme!==M.want&&now-M.wantSince>2.5){if(M.pad)M.pad.release(now,3.2);M.theme=M.want;M.i=0;M.chordEnd=now+.8;M.chords=[];M.nextMel=now+6}
  // chords: each starts one second before the last one ends so the pads breathe into each other
  while(M.chordEnd<now+LA+1.5){const T=THEMES[M.theme],deg=T.prog[M.i%T.prog.length],len=T.chord*(S.feast>.5?.8:1)*(S.rain>.5?1.15:1)*(1+.12*(R()-.5)),t0=Math.max(M.chordEnd-1,now+.05);
   const p=startPad(t0,M.theme,deg,len,M.chords.length===0);M.pad=p;M.chords.push({t0,t1:t0+len,deg});if(M.chords.length>6)M.chords.shift();M.chordEnd=t0+len;M.i++;
   const h=S.hour;if(h>5&&h<9.5&&S.rain<.3&&R()<.55&&THEMES[M.theme].voice!=='glass'){const sc=scaleOf(M.theme),T2=THEMES[M.theme];for(let k=0;k<4;k++){let m=degNote(T2.root+12,sc,deg+[0,2,4,7][k]);while(m<T2.reg[0])m+=12;while(m>T2.reg[1])m-=12;vHarp(t0+1.2+k*.32,mtof(m),1.6,.05*level(),melBus)}}}
  // melody: sparse at first, more as the town grows; none in a storm; rests between phrases
  if(M.nextMel<0)M.nextMel=now+9+R()*6;
  if(now+LA>=M.nextMel&&!S.storm){const q=level(),T=THEMES[M.theme];const len=playPhrase(Math.max(M.nextMel,now+.05),M.theme);
   const gap=lerp(34,9,q)/Math.max(.35,T.dens*(S.night>.6?.7:1)*(1-.4*S.fog))*(.7+R()*.8)*(S.feast>.5?.5:1)*(1+S.grief*.8);M.nextMel=Math.max(M.nextMel,now)+len+gap}
  else if(now+LA>=M.nextMel&&S.storm)M.nextMel=now+20;
  // a soft hand drum under a feast
  if(S.feast>.55&&S.zone!=='cave'&&now+LA>=M.nextPerc){const b=60/84;if(M.nextPerc<now)M.nextPerc=now+.1;for(let k=0;k<4&&M.nextPerc<now+LA+2;k++){drum(M.nextPerc,[.14,.07,.1,.07][k%4]*level());M.nextPerc+=b*(k%2?.5:1)}}};
 // ---- ambient events ----
 const EV={nextBird:3,nextGull:5,nextThunder:20,nextOwl:30,nextDrip:2,nextWave:4,nextBlip:3,nextBell:0,lastHour:-1};
 function chirp(t,f0,f1,dur,v,pan,vib){const o=osc('sine',f0,t,dur+.05),g=gain(0),pn=panner(pan);o.frequency.exponentialRampToValueAtTime(Math.max(300,f1),t+dur);
  if(vib){const l=ctx.createOscillator(),lg=gain(f0*.05);l.frequency.value=vib;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+dur+.05)}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+dur*.2);g.gain.exponentialRampToValueAtTime(.0003,t+dur);const lp=bq('lowpass',9000,.5);o.connect(g);g.connect(lp);if(pn){lp.connect(pn);pn.connect(ambBus)}else lp.connect(ambBus)}
 function birdPhrase(t,k){const pan=(R()*2-1)*.9,base=2200+R()*2800,kind=Math.floor(R()*3),v=.018+.02*R();E.count.birds++;
  if(kind===0){const n=2+Math.floor(R()*3);for(let i=0;i<n;i++)chirp(t+i*(.11+R()*.04),base*(1+i*.04),base*(.8+R()*.5),.07+R()*.04,v,pan,0)}
  else if(kind===1){chirp(t,base*.8,base*1.1,.16,v*1.1,pan,0);chirp(t+.24,base*1.12,base*.9,.2,v*1.1,pan,0);if(R()<.5)chirp(t+.55,base*.8,base*1.15,.14,v,pan,0)}
  else{const n=6+Math.floor(R()*6);for(let i=0;i<n;i++)chirp(t+i*.052,base*(1+.12*Math.sin(i*1.3)),base*(1.1+.1*Math.sin(i)),.04,v*.8,pan,0)}}
 function gullCry(t,v,pan){const n=2+Math.floor(R()*3),b=1500+R()*500;for(let i=0;i<n;i++){const tt=t+i*(.34+R()*.1),o=osc('sawtooth',b*.8,tt,.5),g=gain(0),bp=bq('bandpass',b*1.6,3),pn=panner(pan);
   o.frequency.linearRampToValueAtTime(b*1.35,tt+.1);o.frequency.linearRampToValueAtTime(b*.7,tt+.38);const l=ctx.createOscillator(),lg=gain(b*.04);l.frequency.value=17;l.connect(lg);lg.connect(o.frequency);l.start(tt);l.stop(tt+.5);
   g.gain.setValueAtTime(0,tt);g.gain.linearRampToValueAtTime(v*(1-i*.12),tt+.06);g.gain.exponentialRampToValueAtTime(.0003,tt+.4);o.connect(bp);bp.connect(g);if(pn){g.connect(pn);pn.connect(ambBus)}else g.connect(ambBus)}}
 function owl(t,pan){for(const [dt,f,d] of [[0,430,.28],[.42,405,.5]]){const o=osc('sine',f,t+dt,d+.1),g=gain(0),pn=panner(pan);o.frequency.exponentialRampToValueAtTime(f*.93,t+dt+d);g.gain.setValueAtTime(0,t+dt);g.gain.linearRampToValueAtTime(.05,t+dt+.05);g.gain.exponentialRampToValueAtTime(.0003,t+dt+d);o.connect(g);if(pn){g.connect(pn);pn.connect(ambBus)}else g.connect(ambBus)}}
 function wave(t,v,pan){const n=shot('pink',t,5),bp=bq('bandpass',380,.7),g=gain(0),pn=panner(pan);bp.frequency.setValueAtTime(380,t);bp.frequency.linearRampToValueAtTime(1500,t+1.5);bp.frequency.linearRampToValueAtTime(420,t+4.2);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+1.5);g.gain.exponentialRampToValueAtTime(.0005,t+4.5);n.connect(bp);bp.connect(g);if(pn){g.connect(pn);pn.connect(ambBus)}else g.connect(ambBus)}
 function thunder(t,v,pan){const pn=panner(pan),out=gain(1);if(pn){out.connect(pn);pn.connect(ambBus)}else out.connect(ambBus);
  const c=shot('white',t,.25),ch=bq('highpass',1800,.5),cg=gain(0);env(cg,t,.002,v*.5,.12);c.connect(ch);ch.connect(cg);cg.connect(out);
  const r=shot('brown',t+.2,4.5),rl=bq('lowpass',420,.6),rg=gain(0);rl.frequency.setValueAtTime(420,t+.2);rl.frequency.exponentialRampToValueAtTime(90,t+4);rg.gain.setValueAtTime(0,t+.2);rg.gain.linearRampToValueAtTime(v*1.4,t+.7);rg.gain.exponentialRampToValueAtTime(.0005,t+4.5);r.connect(rl);rl.connect(rg);rg.connect(out)}
 function drip(t,pan){const o=osc('sine',2300+R()*900,t,.2),g=gain(0),pn=panner(pan);o.frequency.exponentialRampToValueAtTime(1300,t+.07);env(g,t,.002,.05,.09);o.connect(g);if(pn){g.connect(pn);pn.connect(ambBus)}else g.connect(ambBus);const s=gain(.6);g.connect(s);s.connect(verbIn)}
 const VOW=[[730,1090],[570,840],[300,870],[440,1020],[660,1720]];
 function blip(t,v,pan,pitch){const n=2+Math.floor(R()*4),pn=panner(pan);let tt=t;for(let i=0;i<n;i++){const d=.08+R()*.1,o=osc('sawtooth',pitch*(.9+R()*.25),tt,d+.05),vw=VOW[Math.floor(R()*5)],f1=bq('bandpass',vw[0],5),f2=bq('bandpass',vw[1],7),g=gain(0);
   g.gain.setValueAtTime(0,tt);g.gain.linearRampToValueAtTime(v,tt+.02);g.gain.linearRampToValueAtTime(0,tt+d);o.connect(f1);o.connect(f2);f1.connect(g);f2.connect(g);if(pn){g.connect(pn);pn.connect(voiceBus)}else g.connect(voiceBus);tt+=d*1.15}}
 E.mumble=(t,len,pitch,v)=>{if(off()||E.cfg.voice<=.001)return 0;let tt=t;const n=Math.max(2,Math.min(22,Math.round(len*5)));for(let i=0;i<n;i++){const d=.09+R()*.08,vw=VOW[Math.floor(R()*5)],o=osc('sawtooth',pitch*(.88+R()*.3),tt,d+.05),f1=bq('bandpass',vw[0],5),f2=bq('bandpass',vw[1],7),g=gain(0);
   g.gain.setValueAtTime(0,tt);g.gain.linearRampToValueAtTime(v,tt+.02);g.gain.linearRampToValueAtTime(0,tt+d);o.connect(f1);o.connect(f2);f1.connect(g);f2.connect(g);g.connect(voiceBus);tt+=d*1.1+(R()<.2?.14:0)}return tt-t};
 E.bell=bell;
 E.schedEvents=(now,LA)=>{const S=E.S,out=(1-S.indoors)*(1-S.cave)*(1-S.under),dayK=1-S.night,dawn=clamp(1-Math.abs(S.hour-6.2)/1.9,0,1),dry=1-clamp(S.rain*1.7,0,1);LA=LA||1.2;
  const zb={market:.9,farm:1.3,heights:.8,works:.5,harbour:.4,cave:0}[S.zone];
  if(now+LA>=EV.nextBird){const k=(.2+.8*dayK)*(1+2.6*dawn)*out*dry*(1-S.grief*.6)*(S.birds==null?1:S.birds)*(zb==null?.8:zb)*S.warm*(1-.8*S.snow);
   if(k<.08)EV.nextBird=now+2.5;else{birdPhrase(Math.max(now,EV.nextBird),k);EV.nextBird=Math.max(now,EV.nextBird)+clamp(11/k,2,40)*(.5+R())}}
  if(now+LA>=EV.nextGull){const k=S.seaK*dayK*out*dry;if(k<.12)EV.nextGull=now+3;else{gullCry(Math.max(now,EV.nextGull),.05*k,S.seaPan+(R()-.5)*.6);EV.nextGull=Math.max(now,EV.nextGull)+(6+R()*16)/k}}
  if(now+LA>=EV.nextWave){const k=S.seaK*(1-S.cave)*(S.under?0:1)*(1-.7*S.indoors);if(k<.1)EV.nextWave=now+3;else{wave(Math.max(now,EV.nextWave),.2*k,clamp(S.seaPan+(R()-.5)*.5,-1,1));EV.nextWave=Math.max(now,EV.nextWave)+5+R()*6}}
  if(now+LA>=EV.nextThunder){if(S.rain>.55&&!S.snow&&S.storm){thunder(Math.max(now,EV.nextThunder),.45,(R()-.5)*1.4);EV.nextThunder=Math.max(now,EV.nextThunder)+14+R()*32}else EV.nextThunder=now+6}
  if(now+LA>=EV.nextOwl){const k=clamp((S.night-.7)*3.3,0,1)*out*dry*S.warm;if(k<.1||S.zone==='harbour')EV.nextOwl=now+10;else{owl(Math.max(now,EV.nextOwl),(R()-.5)*1.6);EV.nextOwl=Math.max(now,EV.nextOwl)+26+R()*50}}
  if(now+LA>=EV.nextDrip){if(S.cave){drip(Math.max(now,EV.nextDrip),(R()-.5)*1.6);EV.nextDrip=Math.max(now,EV.nextDrip)+1+R()*4}else EV.nextDrip=now+2}
  if(now+LA>=EV.nextBlip){const c=clamp(S.crowd/8,0,1)+S.festival*.5;if(c<.2||S.under||S.cave)EV.nextBlip=now+2;else{blip(Math.max(now,EV.nextBlip),.022*clamp(c,0,1.2)*(S.indoors?.6:1),(R()-.5)*1.6,95+R()*150);EV.nextBlip=Math.max(now,EV.nextBlip)+(1.4+R()*3.2)/clamp(c,.3,1.5)}}
  // the dusk and dawn bell, struck by the hour and not by a day count; muffled when the town grieves
  const h=S.hour;if(EV.lastHour<0)EV.lastHour=h;
  const cross=(a)=>EV.lastHour<a&&h>=a&&h-EV.lastHour<3;
  if((cross(6)||cross(18.6))&&now>=EV.nextBell&&S.bellK>.03){const n=h<12?1:3,mf=S.bells==='muffled'||S.indoors>.5;for(let i=0;i<n;i++)bell(Math.max(now,0)+.1+i*3.4,196,.09*S.bellK,S.bellPan||0,mf);EV.nextBell=now+40}
  EV.lastHour=h};
 // ---- the slow update of every bed from the state ----
 E.update=(now,dt,S)=>{if(S)E.S=S=Object.assign({},DEF_S,S);else S=E.S;const o=1-S.indoors,cave=S.cave?1:0,under=S.under?1:0,open=o*(1-cave)*(1-under),hgt=clamp(S.y/45,0,1),cfg=E.cfg,mut=cfg.mute?0:1;
  const T=(p,v,tc)=>setT(p,v,now,tc==null?.8:tc);
  // volumes
  T(musicBus.gain,.55*cfg.music*cfg.master*mut,.25);T(ambBus.gain,.55*cfg.amb*cfg.master*mut,.25);T(sfxBus.gain,.62*cfg.sfx*cfg.master*mut,.25);T(voiceBus.gain,.5*cfg.voice*cfg.master*mut,.25);
  // where you are changes how the world sounds
  T(ambLP.frequency,under?420:S.indoors>.5?1400:cave?7000:16000,.3);T(sfxLP.frequency,under?500:S.indoors>.5?2800:16000,.3);T(musicLP.frequency,under?600:S.indoors>.5?4200:cave?9000:16000,.4);
  T(verbM.gain,.22+.22*cave+.1*S.indoors+.1*S.fog,1.2);T(verbA.gain,.05+.2*cave+.05*S.indoors,1.2);T(verbS.gain,.05+.2*cave+.07*S.indoors,1.2);
  // beds
  const wind=(.07+.26*hgt+.26*S.gust+.1*S.strain)*(.18+.82*o)*(1-cave)*(1-under)*(1-.35*S.snow);T(B.wind.lev.gain,wind,1.2);T(B.wind.bp.frequency,380+260*hgt+260*S.gust,1.5);T(B.wind.wh.gain,clamp(S.gust-.45,0,1)*.07*open,1.5);
  if(B.seaPan)T(B.seaPan.pan,clamp(S.seaPan*.7,-1,1),.4);if(B.waterPan)T(B.waterPan.pan,clamp((S.waterPan||0)*.8,-1,1),.4);
  T(B.sea.lev.gain,S.seaK*.28*(.22+.78*o)*(1-cave)+under*.12,1.2);T(B.sea.lp.frequency,under?240:S.indoors>.5?380:460+520*S.seaK,1);
  const rn=S.rain*(S.snow?0:1);T(B.rain.lev.gain,rn*.13*(1-.9*cave),.9);T(B.rain.lp.frequency,S.indoors>.5?1700:7600,.5);T(B.rain.hp.frequency,S.indoors>.5?420:700,.5);
  T(B.water.lev.gain,S.waterK*.3*(.4+.6*o)*(1-under),1.2);
  const cr=clamp(S.crowd/9,0,1)+S.festival*.45;T(B.crowd.lev.gain,clamp(cr,0,1.2)*.16*(1-cave)*(1-under),1.4);T(B.crowd.lp.frequency,S.indoors>.5?1500:6000,.5);
  T(B.crick.lev.gain,clamp((S.night-.55)*2.2,0,1)*S.warm*open*(1-clamp(S.rain*2,0,1))*(S.zone==='harbour'?.2:S.zone==='works'?.5:1)*.035,2);
  T(B.cave.lev.gain,cave*.04,2)};
 E.setCfg=(c)=>{Object.assign(E.cfg,c)};
 E.schedule=(now,LA)=>{E.schedMusic(now,LA);if(!(E.cfg.mute||E.dead||E.cfg.amb*E.cfg.master<=.001))E.schedEvents(now,LA)};
 return E}
// ---- live adapter: reads the game into one state object and feeds the engine ----
let E=null,AC0=null,T0=0,pend=null,rX=1,rZ=0,lastBk=null,lx=0,lz=0,lastSay='',lastSayT=0;
const cfg={master:.85,music:.8,amb:.85,sfx:.85,voice:.85,mute:0},KEY='oort.audio.v1',S=Object.assign({},DEF_S);
const WARM=[0,0,.35,.8,1,1,1,1,.9,.6,.25,0];
function loadCfg(){try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o)for(const k in cfg)if(typeof o[k]==='number')cfg[k]=k==='mute'?(o[k]?1:0):clamp(o[k],0,1)}catch(e){}}
function saveCfg(){try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}}
function inside(){try{if(window.__EN&&window.__EN.state&&window.__EN.state!=='out')return 1}catch(e){}try{if(typeof qhIn==='function'&&qhIn())return 1}catch(e){}
 try{if(typeof home!=='undefined'&&home&&home.inside&&PL.y>-5&&PL.y<4&&home.inside(PL.x,PL.z))return 1}catch(e){}return 0}
const near=a=>a?Math.hypot(PL.x-a.x,PL.z-a.z):1e9;
function zoneOf(){
 if(S.cave)return 'cave';if(PL.z>-1.5)return 'harbour';if(PL.y>16)return 'heights';
 let mill=1e9,farm=Math.hypot(PL.x-105,PL.z+37),yard=1e9;try{mill=near(ML);yard=Math.min(near(MY),near(SP),SM&&SM.a?near(SM):1e9)}catch(e){}
 if(Math.min(mill,farm)<44)return 'farm';if(yard<32)return 'works';return 'market'}
function readS(){
 const W=(typeof OORT!=='undefined'&&OORT.weather)||{},CMd=(typeof OORT!=='undefined'&&OORT.cityMood)||null,v=(CMd&&CMd.v)||{};
 S.hour=(typeof dayF==='number'?dayF:.5)*24;S.night=typeof night==='number'?clamp(night,0,1):0;
 S.rain=W.rain||0;S.kind=W.kind||'dry';S.snow=W.snow?1:0;S.storm=(W.name==='storm'||W.name==='blizzard')?1:0;S.gust=W.gust||0;S.wet=W.wet||0;S.fog=W.foggy?1:0;
 S.month=W.month==null?4:W.month;S.warm=WARM[S.month]==null?1:WARM[S.month];
 S.indoors=inside();S.y=PL.y;S.cave=(PL.y<-4&&PL.z<-3)?1:0;
 try{S.under=(typeof WT!=='undefined'&&WT.uw&&WT.uw.k>.5)?1:0}catch(e){S.under=0}
 S.zone=zoneOf();
 const d=PL.z>-1.5?0:(-1.5-PL.z),hh=Math.max(0,PL.y+12);S.seaK=clamp(1.05*Math.exp(-Math.hypot(d,hh*1.1)/48),0,1);if(Math.abs(PL.x)>190)S.seaK*=.3;
 S.seaPan=clamp(rZ*.9,-1,1);
 try{const dx=ML.x-PL.x,dz=ML.z-PL.z,dm=Math.hypot(dx,dz);S.waterK=clamp(1-dm/42,0,1);S.waterPan=(dx*rX+dz*rZ)/Math.max(1,dm)}catch(e){S.waterK=0}
 let c=0;try{for(const a of agents){const dx=a.x-PL.x;if(dx>22||dx<-22)continue;const dz=a.z-PL.z;if(dx*dx+dz*dz<484)c++}}catch(e){}S.crowd=c;
 try{S.pop=agents.length}catch(e){}
 const fest=(typeof OORT!=='undefined'&&OORT.festival&&OORT.festival.open)?1:0;S.festival=fest;
 S.strain=v.strain||0;S.grief=v.grief||0;S.feast=Math.max(v.feast||0,fest*.9);S.hope=v.hope==null?.5:v.hope;S.tonal=(CMd&&CMd.music&&CMd.music.tonal)||'modal';
 S.birds=CMd&&CMd.ambience&&CMd.ambience.birds!=null?CMd.ambience.birds:1;S.bells=(CMd&&CMd.ambience&&CMd.ambience.bells)||'open';
 {const dx=8-PL.x,dz=-8-PL.z,dm=Math.hypot(dx,dz);S.bellK=clamp(1.2-dm/170,0,1);S.bellPan=(dx*rX+dz*rZ)/Math.max(1,dm)}
 S.quiet=clamp(1-(AC0.currentTime-T0)/300,0,1);
}
function surface(){
 if(S.cave)return 'stone';
 let gy=0;try{gy=hAt(PL.x,PL.z)}catch(e){}
 if(S.indoors)return (S.zone==='heights')?'stone':'wood';
 if(PL.z>-1.5&&PL.y>-11.8)return 'wood';
 if(PL.y>gy+.22)return S.zone==='heights'?'stone':'wood';
 let c=-1;try{c=CJ(PL.z)*GW+CI(PL.x)}catch(e){}
 if(c>=0){try{if(paved[c])return 'stone'}catch(e){}let l=0;try{l=lvA[c]}catch(e){}
  if(S.snow||((S.month<=1||S.month===11)&&S.wet>.2))return 'snow';
  if(l>=3)return 'gravel';if(l===2)return 'dirt'}
 return 'grass'}
function timer(){if(!E||!AC0||typeof started==='undefined'||!started)return;try{readS();const now=AC0.currentTime;E.update(now,.25,S);E.schedule(now,1.3)}catch(e){if(!timer.w){timer.w=1;try{console.warn('audio',e)}catch(x){}}}}
function frame(dt){if(!E||!started||!AC0)return;try{
 if(typeof cam!=='undefined'&&cam.quaternion){const q=cam.quaternion,x=q.x,y=q.y,z=q.z,w=q.w;rX=1-2*(y*y+z*z);rZ=2*(x*z-w*y)}   // camera right vector
 const bk=Math.floor(bobT/Math.PI);
 if(lastBk===null)lastBk=bk;
 if(bk!==lastBk){const moved=Math.abs(bk-lastBk)<=3&&Math.hypot(PL.x-lx,PL.z-lz)<4;lastBk=bk;
  if(moved&&PL.y>-30&&Math.abs(PL.vy||0)<2){const sp=dt>0?Math.hypot(PL.x-lx,PL.z-lz)/dt:0;E.step(AC0.currentTime+.005,surface(),{run:sp>9,foot:bk&1,wet:clamp(S.wet*1.2,0,1),vol:1})}}
 lx=PL.x;lz=PL.z;frame.n=(frame.n||0)+1}catch(e){frame.err=String(e&&e.message||e)}}
function at(x,z){pend=(x==null)?null:{x,z}}
function tone(f,d,v,t0){if(!E||!AC0)return false;let pan=0;if(pend){const dx=pend.x-PL.x,dz=pend.z-PL.z,L=Math.max(2,Math.hypot(dx,dz));pan=clamp((dx*rX+dz*rZ)/L,-1,1)*.85}
 try{return E.tone(AC0.currentTime+(t0||0),f,d==null?1.6:d,v==null?.16:v,pan)===true}catch(e){return false}}
function apply(){if(!E)return;E.setCfg(cfg);try{E.update(AC0.currentTime,0,null)}catch(e){}
 if(typeof speechSynthesis!=='undefined'&&cfg.mute)try{speechSynthesis.cancel()}catch(e){}}
function setVol(k,v){if(!(k in cfg))return;cfg[k]=k==='mute'?(v?1:0):clamp(+v||0,0,1);saveCfg();apply();if(k==='mute'&&AC0){try{if(cfg.mute)setTimeout(()=>{if(cfg.mute&&AC0.state==='running')AC0.suspend()},900);else if(AC0.state!=='running')AC0.resume()}catch(e){}}}
function toggleMute(){setVol('mute',cfg.mute?0:1);try{if(typeof log==='function')log(cfg.mute?'Sound off. Press 0 to bring it back.':'Sound on.')}catch(e){}return cfg.mute}
// ---- Settings page (O): a Sound section with four sliders, a master slider and a mute box ----
const ROWS=[['master','Master volume'],['music','Music'],['amb','Ambience (wind, sea, birds, rain)'],['sfx','Effects (footsteps, bells, tools)'],['voice','Voices (crowd murmur, speech)']];
function secHtml(){return '<h3>Sound</h3>'+ROWS.map(r=>`<div class="r"><b>${r[1]}</b><input type="range" min="0" max="100" step="1" value="${Math.round(cfg[r[0]]*100)}" data-au="${r[0]}" aria-label="${r[1]}"><span data-auv="${r[0]}">${Math.round(cfg[r[0]]*100)}%</span></div>`).join('')
 +`<label class="r"><input type="checkbox" data-au-mute ${cfg.mute?'checked':''}> Mute all sound (press 0 in the game)</label><p class="n">Music follows the district, the hour, the weather and the town's mood. It starts quiet and fills out as the town grows.</p>`}
function addSection(){const p=document.getElementById('stg');if(!p||document.getElementById('ausec'))return;
 if(!document.getElementById('aucss')){const c=document.createElement('style');c.id='aucss';c.textContent='#ausec .r{display:flex;align-items:center;gap:10px;margin:7px 0}#ausec .r>b{flex:0 0 230px;font-weight:600}#ausec input[type=range]{flex:1;min-width:120px;accent-color:#c79a4b}#ausec .r>span{min-width:3.2em;text-align:right;opacity:.85}#ausec label.r{display:flex;gap:8px;font-weight:400}@media(max-width:560px){#ausec .r{flex-wrap:wrap}#ausec .r>b{min-width:100%}}';document.head.appendChild(c)}
 const d=document.createElement('div');d.id='ausec';d.innerHTML=secHtml();
 const keys=[...p.querySelectorAll('h3')].find(h=>/^keys$/i.test(h.textContent.trim()));if(keys)keys.parentNode.insertBefore(d,keys);else p.appendChild(d)}
let ping=0;
function onInput(e){const t=e.target;if(!t||!t.dataset)return;if(t.dataset.au){e.stopPropagation();setVol(t.dataset.au,t.value/100);const s=document.querySelector(`[data-auv="${t.dataset.au}"]`);if(s)s.textContent=t.value+'%';
  clearTimeout(ping);ping=setTimeout(()=>{if(E&&AC0&&!cfg.mute&&(t.dataset.au==='master'||t.dataset.au==='sfx'))E.tone(AC0.currentTime,880,.9,.1,0)},180)}}
function onChange(e){const t=e.target;if(t&&t.dataset&&t.dataset.auMute!=null){e.stopPropagation();setVol('mute',t.checked?1:0)}}
function watchDialog(){const hook=p=>{if(p._au)return;p._au=1;p.addEventListener('input',onInput,true);p.addEventListener('change',onChange,true);new MutationObserver(()=>addSection()).observe(p,{childList:true});addSection()};
 const p=document.getElementById('stg');if(p){hook(p);return}
 const mo=new MutationObserver(()=>{const q=document.getElementById('stg');if(q){mo.disconnect();hook(q)}});mo.observe(document.body,{childList:true})}
function watchSay(){const s=document.getElementById('say');if(!s)return;new MutationObserver(()=>{if(!E||s.hidden)return;const t=(s.textContent||'').trim(),now=AC0.currentTime;if(!t||t===lastSay||now-lastSayT<2.5)return;lastSay=t;lastSayT=now;
  const nm=((s.querySelector('b')||{}).textContent||'').trim();E.mumble(now+.05,Math.min(2.2,t.length/60),85+(hashStr(nm)%125),.03)}).observe(s,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['hidden']})}
function init(ac,ng){if(E||!ac)return;try{
  loadCfg();AC0=ac;T0=ac.currentTime;const real=ac.destination;E=make(ac,real,{seed:(typeof WORLD_SEED==='number'?(WORLD_SEED>>>0):20261203)});E.setCfg(cfg);
  Object.defineProperty(ac,'destination',{get(){return E.world},configurable:true});   // every older oscillator and noise call now lands on the effects bus
  if(ng){try{ng.disconnect();ng.connect(E.ambIn)}catch(e){}}
  setInterval(timer,250);
  document.addEventListener('visibilitychange',()=>{if(!E)return;if(document.hidden){E.dead=true;try{ac.suspend()}catch(e){}}else{E.dead=false;try{if(!cfg.mute)ac.resume()}catch(e){}}});
  addEventListener('keydown',e=>{if((e.code==='Digit0'||e.code==='Numpad0')&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA'||t==='SELECT')return;if(typeof started!=='undefined'&&!started)return;toggleMute()}});
  addEventListener('pointerdown',()=>{try{if(ac.state==='suspended'&&!cfg.mute&&!document.hidden)ac.resume()}catch(e){}},{passive:true});
  watchDialog();watchSay();
  if(typeof speechSynthesis!=='undefined'&&speechSynthesis.speak&&!speechSynthesis._au){const sp=speechSynthesis.speak.bind(speechSynthesis);speechSynthesis._au=1;speechSynthesis.speak=u=>{try{u.volume=clamp(cfg.voice*cfg.master*(cfg.mute?0:1),0,1)}catch(x){}return sp(u)}}
  readS();E.update(ac.currentTime,0,S);
  if(typeof OORT!=='undefined')OORT.audio=API;
 }catch(e){E=null;try{console.warn('audio init failed',e)}catch(x){}}}
const API={get cfg(){return cfg},get engine(){return E},get state(){return S},set:setVol,mute:toggleMute,debug:()=>E?{frames:frame.n||0,ferr:frame.err||null,bk:lastBk,theme:E.M.theme,zone:S.zone,chords:E.M.chords.length,count:Object.assign({},E.count),ctx:AC0&&AC0.state,cfg:Object.assign({},cfg)}:null};
return{make,THEMES,MODES,DEF_S,mkRng,hashStr,clamp,lerp,init,frame,tone,at,API}})();

"""
rep("function tone(f,d=1.6,v=.16,t0=0){if(!AC)return;try{const o=AC.createOscillator()",AUDIO_JS+"function tone(f,d=1.6,v=.16,t0=0){if(!AC)return;try{if(OAUD.tone(f,d,v,t0))return;const o=AC.createOscillator()")
rep("NG.connect(AC.destination);s.start()}catch(e){AC=null}","NG.connect(AC.destination);s.start();OAUD.init(AC,NG)}catch(e){AC=null}")
rep("dlgTick(dt);wsTick(dt);","dlgTick(dt);wsTick(dt);OAUD.frame(dt);")
rep("function wsSound(x,z,kind,tr){if(!AC)return;","function wsSound(x,z,kind,tr){if(!AC)return;OAUD.at(x,z);try{wsSound1(x,z,kind,tr)}finally{OAUD.at()}}function wsSound1(x,z,kind,tr){")
