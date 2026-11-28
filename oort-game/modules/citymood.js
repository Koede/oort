// City mood: one smoothed read of how the town feels (famine, strain, grief, feast, hearth).
// Sound-free and render-free. Music and ambience read OORT.cityMood; nothing here plays audio.
// No unseeded randomness, no day-number triggers: every value is a function of the town's state now.
// Node check: node modules/citymood.test.js
(function(){
const G=typeof globalThis!=='undefined'?globalThis:window;
const clamp01=x=>x!==x?0:x<0?0:x>1?1:x;            // NaN-safe
const num=(v,d)=>(typeof v==='number'&&isFinite(v))?v:d;

// ---- inputs, read through snap(): the game supplies them, or every field falls back to calm ----
const ENV={snap:()=>({})};

// ---- state: smoothed scalars, plus the cue they add up to ----
const S={v:{hope:.5,strain:0,grief:0,feast:0,famine:0},cue:'steady',held:0,last:null};
const TAU=18;                                          // seconds of real time to reach ~63% of a target

// Pure: snapshot in, targets out. Exported for tests.
function targets(s){
  s=s||{};
  const days=num(s.foodDays,10), pay=Math.max(1,num(s.payroll,20)), chest=Math.max(0,num(s.chest,pay*10));
  const cover=chest/pay;                               // days of wages in the chest
  const famine=clamp01((4-days)/4);                    // under four days of food
  const broke=clamp01((3-cover)/3)*0.8;                // under three days of wages
  const raid=s.raidOn?0.75:0;                          // a raid is under way
  const omen=s.omen==='torrent_warning'?0.5:s.omen==='frost'?0.2:0;
  const strain=clamp01(Math.max(famine,broke,raid,omen));
  const grief=clamp01(num(s.deathsRecent,0)/3);        // deaths in the last ten days
  const feast=(s.festivalOpen?1:0)*0.9+(s.stalls>0&&!s.festivalOpen?0.2:0);
  const hope=clamp01(0.4+0.3*(s.built10?1:0)+0.2*(s.festivalOpen?1:0)-strain*0.4-grief*0.3);
  return {hope:clamp01(hope),strain,grief:clamp01(grief),feast:clamp01(feast),famine};
}

// Pure: which single cue the music and ambience should lean on. Order is the priority.
function cueOf(v){
  if(v.grief>0.6)return 'grief';
  if(v.strain>0.6)return 'strain';
  if(v.feast>0.5)return 'feast';
  if(v.hope>0.65)return 'hearth';
  return 'steady';
}

// Advance the smoothed values toward the targets. dt in seconds (real time, clamped).
function update(dt,snap){
  dt=Math.min(1,Math.max(0,num(dt,0)));
  const T=targets(snap||ENV.snap()), k=1-Math.exp(-dt/TAU);
  for(const key of Object.keys(S.v))S.v[key]+=(T[key]-S.v[key])*k;
  const cue=cueOf(S.v);
  if(cue!==S.cue&&S.held>=6){S.cue=cue;S.held=0}  // a cue must hold six seconds before it switches
  else S.held+=dt;
  return U;
}

// Music and ambience hints, all in 0..1 unless named. Audio reads these; it does not decide them.
function hints(){
  const v=S.v;
  return {
    cue:S.cue,
    music:{strain:v.strain,grief:v.grief,feast:v.feast,hope:v.hope,
      tonal:v.grief>0.3?'minor':v.feast>0.4?'major':'modal'},
    ambience:{
      crowd:clamp01(v.feast*1.0),                      // market and fair chatter
      birds:clamp01(1-v.grief*0.8-v.strain*0.4),      // birdsong thins in grief and strain
      bells:v.grief>0.3?'muffled':'open',             // the dusk bell is muffled after deaths
      wind:clamp01(0.3+v.strain*0.3)
    }
  };
}

// The read-only value the core and audio share. Refreshed by update().
const U={};
function publish(){
  const h=hints();
  U.cue=h.cue;U.v=Object.assign({},S.v);U.music=h.music;U.ambience=h.ambience;
  return U;
}

// Wiring (browser only, after the game closure has OORT): the core passes its snap() via ENV.snap
// and calls CMOOD.update(dt) each frame; this block only publishes the value.
function wire(OORT){
  if(!OORT)return;
  OORT.cityMood=U;
  OORT.cityMoodApi=CM;
  publish();
}

const CM={ENV,S,TAU,targets,cueOf,hints,publish,wire,
  update:(dt,snap)=>{update(dt,snap);return publish()},
  reset:()=>{S.v={hope:.5,strain:0,grief:0,feast:0,famine:0};S.cue='steady';S.held=0;publish()}};
publish();
G.CMOOD=CM;
if(typeof module!=='undefined'&&module.exports)module.exports=CM;
if(typeof OORT!=='undefined')wire(OORT);
})();
