// audiotail glue: the river and the Gauge Bell tell the flow step by sound, and the works have a voice. Inlined by src/adopt/audiotail.py before OORT.init(...).
// Everything goes through AC.destination, which the procedural soundscape (adopt/audio.py) already routes onto its effects bus; without it, straight to the speakers.
// Gauge Bell: Still is silent, Steady one toll, Swift two tolls, Torrent a rolling peal. River rumble grows with the step, louder inside the gorge.
// Works: the mason's yard scrapes and taps while rough stone is dressed, the bakery crackles while flour is in hand. Seeded by a counter hash, no Math.random.
const ATAIL={tolls:0,peal:0,scrape:0,crackle:0,n:0,next:{mortar:0,oven:0}};
function atH(k){let h=(Math.imul(++ATAIL.n,2654435761)^k)>>>0;h=Math.imul(h^h>>>15,2246822507)>>>0;h=Math.imul(h^h>>>13,3266489909)>>>0;return((h^h>>>16)>>>0)/4294967296}
function atGauge(st){if(st<=0)return;
 if(st===1){tone(392,3.2,.2);tone(784,1.8,.06,.01);ATAIL.tolls++}
 else if(st===2){for(let i=0;i<2;i++){tone(440,2.6,.2,i*1.15);tone(880,1.4,.06,i*1.15+.01)}ATAIL.tolls+=2}
 else{const n=8;let t=0,g=.34;for(let i=0;i<n;i++){tone(494+i*14,1.6,.16+i*.006,t);tone(988+i*28,.9,.05,t+.01);t+=g;g*=.88}ATAIL.peal++}}
function atRumble(f,st,gorge){const k=[.02,.07,.16,.32][Math.max(0,Math.min(3,st))];return k*(gorge?1:.45)*(.6+.4*f)}
function atNoiseBuf(){if(atNoiseBuf.b||!AC)return atNoiseBuf.b;const b=AC.createBuffer(1,AC.sampleRate*.6,AC.sampleRate),d=b.getChannelData(0);let l=0,s=7;for(let i=0;i<d.length;i++){s=Math.imul(s,1664525)+1013904223|0;l=(l+.12*(((s>>>8)/8388608)-1))*.98;d[i]=l*4}atNoiseBuf.b=b;return b}
function atBurst(freq,q,dur,vol,delay){if(!AC||AC.state==='closed')return;try{const t=AC.currentTime+(delay||0),s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=atNoiseBuf();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0005,t+dur);s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t,atH(5)*.3);s.stop(t+dur+.05)}catch(e){}}
function atWorks(dt){if(typeof started==='undefined'||!started||!AC||typeof PL==='undefined')return;const now=AC.currentTime;
 const dm=Math.hypot(PL.x-MY.x,PL.z-MY.z),db=Math.hypot(PL.x-BK.x,PL.z-BK.z);
 if(dm<20&&ST.rough>0&&now>=ATAIL.next.mortar){const p=1-dm/20;atBurst(1800+atH(1)*900,2.2,.22,.07*p);atBurst(420,1.2,.14,.05*p,.18);if(atH(2)<.45)atBurst(2600,5,.05,.05*p,.3);ATAIL.scrape++;ATAIL.next.mortar=now+1.1+atH(3)*1.9}
 if(db<16&&ST.flour>0&&now>=ATAIL.next.oven){const p=1-db/16,n=2+Math.floor(atH(4)*4);for(let i=0;i<n;i++)atBurst(3200+atH(6+i)*2600,1.4,.05,.035*p,i*(.05+atH(9+i)*.1));ATAIL.crackle+=n;ATAIL.next.oven=now+.35+atH(7)*.9}}
OORT.on&&OORT.on('frame','audiotail',atWorks,{order:78});
window.__ATAIL=ATAIL;ATAIL.gauge=atGauge;ATAIL.rumble=atRumble;ATAIL.works=atWorks;ATAIL.go=(x,z)=>{PL.x=x;PL.z=z};
