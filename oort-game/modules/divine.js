// ---------- Divination at the Quiet House (Design: Seers, Omens and River Flow v1.0, build ranks 1 to 6) ----------
// One module, inlined inside the game closure (see divine.ADOPT.md). Nothing in oort-game/src is edited. It also runs headless under node
// (module.exports) for modules/test-divine.js. Every number is a tuning guess (TG).
//
// What it does: each cave rolls four signals at dawn (Level, Speed, Sound, Light), each reading Y (today's band) or N (one band off).
// N is likelier when the river is about to change, so counting N signals IS the forecast. The four signals pick one of 16 omens for
// that flow step (64 in all, the Omen Library). The player reads at the Gauge Pillar below the Quiet House, notices signals (one Clarity
// pip each), listens for the bell, and gets a card: Faint (title, verse), Clear (plus plain meaning), Vivid (plus a Forecast line).
// Then they TELL one class, which acts at the next dawn. The sim stays the only truth: omens only add a capped, mean-neutral variance.
const DIV=(function(){
'use strict';
const OM=[["OM-ST-01", "YYYY", "The Grey Ledger", "The river keeps its accounts in silence.", "Debts and records are due, but nobody is asking yet.", -10, "mist", -10, "scholars catch up on records"],
 ["OM-ST-02", "NYYY", "Rising Mist", "The water thinks of rising, and the mist goes with it.", "Something will stir soon. Be ready.", -5, "mist", -5, "town on edge"],
 ["OM-ST-03", "YNYY", "Shuttered Lantern", "A lamp unlit is still a lamp.", "Wait for the light. Patience is worth more than action today.", -10, "calm", -10, "markets quiet"],
 ["OM-ST-04", "YYNY", "Muffled Bell", "The bell is wrapped in wool, and the town hears only the wool.", "Public news is held back. Ask a warden.", -10, "calm", -5, "rumours grow"],
 ["OM-ST-05", "YYYN", "Dim Glass", "The pool is pale and clouded, but it is still water.", "Clarity is poor. A reading may mislead.", -5, "mist", -10, "pool readers doubt"],
 ["OM-ST-06", "NNYY", "First Brass Kiss", "The water touches the first notch and does not stay.", "A brief chance. Act quickly or lose it.", -5, "calm", 0, "scholars note the touch"],
 ["OM-ST-07", "NYNY", "Sleeping Pulley", "The rope runs slack, the hoist is still, the lift waits.", "Hoists are idle. Repair them before you need them.", -10, "calm", -10, "porters idle"],
 ["OM-ST-08", "NYYN", "Pale Reflection", "The water shows a face that is not yet ready.", "Hidden truth stays hidden. Look again tomorrow.", -10, "mist", -5, "scholars restless"],
 ["OM-ST-09", "YNNY", "Still Hands Rest", "The masons set down their chisels and wait.", "Work pauses, and the crew uses the time to mend tools.", -5, "calm", -10, "workers mend"],
 ["OM-ST-10", "YNYN", "Silent Quarry", "The quarry is quiet, and the stone sits where it lies.", "Stone is slow to arrive. Sites wait for cut blocks.", -10, "mist", -10, "stone shortage"],
 ["OM-ST-11", "YYNN", "Hush Over Stairs", "Footsteps fall soft on the steps today.", "Traffic is light. Good for quiet errands.", -5, "calm", 0, "market steps quiet"],
 ["OM-ST-12", "NNNY", "Slow Turning Wheel", "The mill turns, but only just.", "Flour comes slowly and the bakery waits.", -10, "calm", -5, "bakery queue slow"],
 ["OM-ST-13", "NNYN", "Unlit Gauge", "The gauge is clear, and the bell is not yet cast.", "The public reading is delayed.", -5, "mist", -5, "plaza waits"],
 ["OM-ST-14", "NYNN", "Smoke Without Fire", "Smoke rises from the caves though no one lit them.", "False alarms are common. Check before you act.", -5, "mist", -10, "rumours"],
 ["OM-ST-15", "YNNN", "Quiet Sail", "The sail hangs limp and the boat waits in the bay.", "Trade is slow. Good for planning, poor for profit.", -10, "calm", -10, "merchants idle"],
 ["OM-ST-16", "NNNN", "The Empty Pool", "No reading today, only still water.", "Nothing is clear. The river keeps its counsel.", -10, "mist", -10, "town waits"],
 ["OM-SD-01", "YYYY", "Honest Weights", "The scale rests level, and so does the debt.", "Fair dealing. Contracts hold.", 0, "fair", 5, "trade brisk"],
 ["OM-SD-02", "NYYY", "Half Notch Up", "The water thinks about rising, then decides against it.", "Good fortune, but not enough to plan on.", 5, "breeze", 5, "trade steady"],
 ["OM-SD-03", "YNYY", "Steady Hands on the Rope", "The rope is taut, the load is light, the hand is patient.", "Teamwork runs smoothly on every site.", 0, "fair", 10, "workers content"],
 ["OM-SD-04", "YYNY", "The Measured Toll", "One stroke, then the next, and nothing wasted.", "The plaza rings true. Scholars are orderly.", 0, "fair", 5, "scholars orderly"],
 ["OM-SD-05", "YYYN", "Dull Gold Glint", "Something shines faintly in the stone and is not gold.", "A false promise in the market. Be careful.", -5, "fair", 0, "merchants wary"],
 ["OM-SD-06", "NNYY", "Ferry at the Brink", "The boat drifts toward the bank and loiters.", "A deal is nearly settled. A small push closes it.", 5, "breeze", 10, "merchants lively"],
 ["OM-SD-07", "NYNY", "Second Rope Slack", "A rope loosens and is retied before anyone falls.", "A small setback, quickly fixed.", 0, "fair", 0, "crews grumble, then hold"],
 ["OM-SD-08", "NYYN", "Hearth Smoke Straight", "Smoke rises straight with no wind to bend it.", "Households settle into routine.", 5, "fair", 5, "families calm"],
 ["OM-SD-09", "YNNY", "Ripple on the Wheel", "The mill turns twice for every pour of grain.", "Milling runs efficiently.", 5, "breeze", 5, "bakers busy"],
 ["OM-SD-10", "YNYN", "Quiet Swell", "A long slow wave passes under the floor.", "Lasting good order, no sudden change.", 0, "fair", 5, "town steady"],
 ["OM-SD-11", "YYNN", "Warm Lantern Oil", "The lamps burn evenly all night.", "Night work and the bakery keep their hours.", 0, "fair", 10, "tavern full"],
 ["OM-SD-12", "NNNY", "Two Bells, Soft", "A second toll rings from far down, as if answering.", "News from elsewhere arrives in time.", 5, "breeze", 5, "rumours light"],
 ["OM-SD-13", "NNYN", "Brighter Teal", "The glow runs bright at the edge and stays calm in the middle.", "A craft prospers. Dyers and glassblowers profit.", 0, "fair", 5, "artisans buoyant"],
 ["OM-SD-14", "NYNN", "Steady Through Fog", "Sound carries clear through the mist.", "Good news travels slowly.", 0, "mist", 5, "gossip spreads"],
 ["OM-SD-15", "YNNN", "Ferry Waiting", "The boat stands at the dock, patient and well kept.", "Goods hold their value. Sell later.", 0, "fair", 0, "merchants patient"],
 ["OM-SD-16", "NNNN", "Dry Well, Full Bell", "The water is low but the toll is steady.", "A calm town with thin supplies.", -5, "fair", 5, "stores run low"],
 ["OM-SW-01", "YYYY", "Early Word", "A rumour runs ahead of the water.", "A change is near. Be ready to move.", 15, "wind", 15, "merchants stock up"],
 ["OM-SW-02", "NYYY", "Almost Over the Notch", "The water is one finger from the brass.", "Change is close. Prepare within a day.", 10, "bright cloud", 10, "rumours spread"],
 ["OM-SW-03", "YNYY", "Scaffold Sing", "The ropes sing a note they never sang before.", "Work moves fast, but watch the scaffolds.", 10, "bright cloud", 15, "workers keen, scaffold accident chance"],
 ["OM-SW-04", "YYNY", "Unlatched Door", "Fast water rattles every unlatched door.", "An opportunity with a price.", 15, "wind", 10, "merchants bargain"],
 ["OM-SW-05", "YYYN", "Cyan Noon", "Bright as midday in the caves.", "Clear days for craft and building.", 10, "bright cloud", 15, "craftsfolk busy"],
 ["OM-SW-06", "NNYY", "Low Water, High Wind", "The river runs fast with little to carry.", "Speed without much to show for it.", 5, "wind", 15, "workers restless"],
 ["OM-SW-07", "NYNY", "Upstream Bell", "The toll rings from above, not below.", "A signal from the court. Watch the Seers.", 10, "wind", 10, "court rumours"],
 ["OM-SW-08", "NYYN", "Glimmer Shoal", "A shoal of light where no fish lives.", "A rumour of luck. Some will chase it.", 15, "bright cloud", 5, "tavern boasting"],
 ["OM-SW-09", "YNNY", "Mill Race", "The wheel spins faster than the bread can rise.", "Flour comes quickly, but the bakery struggles.", 15, "wind", 15, "bakery queue grows"],
 ["OM-SW-10", "YNYN", "Spray at the Stair", "Mist climbs the steps and wets the lowest rung.", "A slippery opportunity. Go carefully.", 10, "spray", 15, "stairs wet, workers cautious"],
 ["OM-SW-11", "YYNN", "Gusting Bread", "Loaves rise and tumble on the ledges.", "A bakery bounty if carried in time.", 15, "wind", 10, "bakers busy"],
 ["OM-SW-12", "NNNY", "Hidden Current Below", "A roar under the rush that does not yet show.", "Danger, not yet here.", 10, "bright cloud", 10, "wardens alert"],
 ["OM-SW-13", "NNYN", "Paying Out Line", "The line pays out fast. Hold tight.", "Fast trade with a small risk.", 10, "wind", 15, "merchants haggle"],
 ["OM-SW-14", "NYNN", "Flat Rush", "The rush sounds loud but the water stays low.", "Noise without flood. Court bluster.", 5, "wind", 5, "court nervous"],
 ["OM-SW-15", "YNNN", "Chop on Still Pool", "Even the quiet water is startled.", "Scholars and pool readers see surprising change.", 10, "bright cloud", 10, "scholars excited"],
 ["OM-SW-16", "NNNN", "Bridge Wind", "The gusts pull at every bridge in town.", "Crossings are busy and porters hurry.", 10, "wind", 10, "porters hurried"],
 ["OM-TR-01", "YYYY", "Deep Voice", "The mountain clears its throat, and the town goes quiet.", "A great event is beginning. Nothing stays the same.", -30, "storm", -25, "temples full"],
 ["OM-TR-02", "NYYY", "Brim Not Breached", "The water stands near the lip and does not spill.", "Danger held back. Keep walls high.", -5, "storm", -15, "wardens tense"],
 ["OM-TR-03", "YNYY", "Foam at the Head of the Table", "The foam has taken the chair, and no one asked it to.", "Power shifts. Watch the court.", 0, "storm", -25, "court in session"],
 ["OM-TR-04", "YYNY", "Flood Market", "The water comes to the market and takes the stalls.", "Flood below. Grain spoils.", -30, "storm", -25, "markets flooded"],
 ["OM-TR-05", "YYYN", "Blinding Glare", "White so bright the caves blink.", "Poor visibility. A day for watchers, not climbers.", 0, "storm", -20, "wardens on watch"],
 ["OM-TR-06", "NNYY", "Late Surge", "The river waits, then surges once.", "One sharp flood after the roar.", -30, "storm", -25, "workers scramble"],
 ["OM-TR-07", "NYNY", "Spray Over Rail", "The rail is wet and the drop is tall.", "Gorge rail closes. Stay back from the edge.", 0, "spray", -25, "wardens on rail"],
 ["OM-TR-08", "NYYN", "Crowned Pale", "The white crest glows like a pale crown.", "A grand event. Temple and court gather.", 10, "storm", -10, "temples full"],
 ["OM-TR-09", "YNNY", "Drowned Stair", "The lowest stair is now a fountain.", "Lower paths flood. Move goods up.", -30, "storm", -25, "lower path floods"],
 ["OM-TR-10", "YNYN", "Sharp Shower on the Fields", "Rain falls on the fields in hard, cold strokes.", "A flood bounty, if the channels hold.", 15, "storm", -15, "farmers clear channels"],
 ["OM-TR-11", "YYNN", "Lanterns Hold", "The lamps shake and do not fall.", "Storm weathered. The town is calmer than it looks.", 5, "storm", -15, "workers resilient"],
 ["OM-TR-12", "NNNY", "Torn Sails", "The windmill sails tear loose in the wind.", "The bakery shuts for days.", -15, "storm", -25, "bakery closed"],
 ["OM-TR-13", "NNYN", "Bell Rope Flails", "The bell rope whips and the peal goes wrong.", "A public warning is mistimed.", 0, "storm", -10, "town confused"],
 ["OM-TR-14", "NYNN", "Quiet Roar", "The noise is deep but the water is clear.", "Danger is far off. No flood here.", 10, "bright cloud", -10, "calm"],
 ["OM-TR-15", "YNNN", "Foam Ledger", "The foam writes every debt across the stone.", "Public records reveal hidden losses.", 0, "storm", -20, "scholars publish"],
 ["OM-TR-16", "NNNN", "Storm Over Gorge", "Rain falls up the gorge and no one knows why.", "Strange weather closes the rail.", 0, "storm", -25, "gorge closed"]];
const STEPS=['Still','Steady','Swift','Torrent'],PAT=['YYYY','NYYY','YNYY','YYNY','YYYN','NNYY','NYNY','NYYN','YNNY','YNYN','YYNN','NNNY','NNYN','NYNN','YNNN','NNNN'];
const SIGS=['L','S','So','Li'];
// what the player sees at the pillar for each signal and band (Design 2.1); a signal reads N when it shows the band one off
const SEE={L:['Water below the first brass notch','Water between notch one and two','Water at the third notch','Water at the brim'],
 S:['The surface is glassy','Even ripples cross the pool','The pool is chopped and the paddle wheel races','Spray flies off the water'],
 So:['A hush','A low toll','A rush','A roar'],Li:['The glow on the walls is a pale blue-grey','The walls glow a steady teal','The walls glow bright cyan','The walls glow near white']};
const SIGNAME={L:'Level',S:'Speed',So:'Sound',Li:'Light'};
const TOLL=['The bell is silent.','The bell tolls once.','The bell tolls twice.','The bell peals and rolls.'];
// Omen Library step means for the capped variance (Design 3.4). Torrent harvest is decided by the flood or bounty coin, never by an omen.
const MEAN={h:[-7.8,.9,10.9,0],b:[-7.2,5,11.6,-19.7]};
const CAP=5,WXW=3,DESK_BASE=6;              // TG: variance cap (points), weather weight, desk base (desk is a follow-up, see ADOPT)
const COURT_FEE=25;                         // Forest, 26 Nov 2026 (Sim Core 10A.7 still says 40)
const P_CHANGING=.5,P_SAME=.2;              // TG: chance each signal reads N
const FLOOD_OK=new Set(['01','02','03','04','05','06','07','09','12','13','15','16']),BOUNTY_OK=new Set(['03','05','07','08','10','11','13','14','15','16']);
const WXMAP={mist:'Mist',calm:'Clear',fair:'Clear','bright cloud':'Clear',breeze:'Breeze',wind:'Wind',storm:'Storm',spray:'Rain'};
const WX_BASE=[{Clear:.45,Mist:.3,Breeze:.15,Wind:.04,Rain:.05,Storm:.01},{Clear:.5,Mist:.1,Breeze:.25,Wind:.08,Rain:.06,Storm:.01},
 {Clear:.3,Mist:.03,Breeze:.25,Wind:.3,Rain:.09,Storm:.03},{Clear:.1,Mist:.02,Breeze:.1,Wind:.2,Rain:.38,Storm:.2}];   // TG, Sim Core 4.4 stand-in
const CLASSES=['workers','scholars','rulers','wardens','merchants'];
const TELL={workers:'Workers: the exposed crews work at x0.875 in a Torrent instead of x0.75, and no scaffold accident. Replaces the Court tell today.',
 scholars:'Scholars: they lend you one free pip at that cave tomorrow. Pays nothing.',
 rulers:`Rulers and seers: the Court pays ${COURT_FEE} dr for a Vivid reading, once a day. After Swift or Torrent a tower commission may join the queue.`,
 wardens:'Wardens: cave mouths and the gorge rail open or close a day early. Needs a Clear reading or better.',
 merchants:'Merchants and artisans: they stock up. Bread cheapens after Still, lamp oil dearer after Torrent. They remember who told them.'};
// ---------- seeded hashing: every roll is a pure function of the world seed, cave, day and try, so replays are exact ----------
const seed=()=>(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126)|0;
const H=(a,b,c,d)=>{let h=(a^Math.imul(b+1,0x9E3779B1)^Math.imul(c+7,0x85EBCA6B)^Math.imul((d|0)+13,0xC2B2AE35))>>>0;h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// ---------- the environment: how the sim says which step a cave is on. Defaults match qol.js (qlFl) so the omen follows the river ----------
const ENV={
 caves:()=>typeof CAVES!=='undefined'?CAVES:[{n:'the Murmur',ph:0},{n:'the Deep Roar',ph:2.1}],
 // the settled step of cave ci on day d (read at dawn plus a little, as qlForecast does)
 stepOn(ci,d){const c=this.caves()[ci]||{ph:ci*2.1},f=typeof qlFl==='function'?qlFl(c,d+.3):clamp(.5+.33*Math.sin((d+.3)*1.9+c.ph)+.22*Math.sin((d+.3)*.63+c.ph*2)+.08*Math.sin((d+.3)*6.1+c.ph),.03,1);return Math.min(3,f*4|0)},
 pay:null,sink:null,now:()=>0};
// ---------- state (saved) ----------
const S={ver:1,rolled:-1,cave:[],read:[],full:0,vivid:0,tellDay:-1,courtDay:-1,court:0,fx:{},act:{},forgiven:0,missed:0,quick:0,lastWarn:-1,log:[]};
const caveSt=ci=>S.cave[ci]||(S.cave[ci]={day:-1,step:0,next:0,pat:'',id:'',flood:null,last:''});
// ---------- the roll (Design 2.2) ----------
const omenOf=(step,pat)=>OM[step*16+PAT.indexOf(pat)];
function floodCoin(ci,d){return ENV.flood?ENV.flood(ci,d):(H(seed(),ci,d,991)<.5?'flood':'bounty')}
// an omen must agree with a flood or bounty coin on a Torrent day
const agrees=(o,coin)=>{if(o[0].slice(3,5)!=='TR')return true;const n=o[0].slice(6);return coin==='flood'?FLOOD_OK.has(n):BOUNTY_OK.has(n)};
function rollPattern(ci,d,step,changing,lastId,coin){const pN=changing?P_CHANGING:P_SAME;let pat='';
 for(let tr=0;tr<4;tr++){pat=SIGS.map((s,i)=>H(seed(),ci*5+i,d,tr+1)<pN?'N':'Y').join('');const o=omenOf(step,pat);if(o[0]===lastId)continue;if(step===3&&!agrees(o,coin))continue;return pat}
 // safety net: flip the last signal until the rules hold
 for(let k=3;k>=0;k--){const a=pat.split('');a[k]=a[k]==='Y'?'N':'Y';const p=a.join(''),o=omenOf(step,p);if(o[0]!==lastId&&(step!==3||agrees(o,coin)))return p}
 return pat}
// a pure preview of day d for cave ci given the omen id of day d-1 (the forecast uses this for tomorrow, so it is the real thing)
function dayOf(ci,d,lastId){const step=ENV.stepOn(ci,d),next=ENV.stepOn(ci,d+1),coin=step===3?floodCoin(ci,d):null,pat=rollPattern(ci,d,step,next!==step,lastId||'',coin),o=omenOf(step,pat);
 return{day:d,step,next,pat,id:o[0],flood:coin,nextFlood:next===3?floodCoin(ci,d+1):null}}
function rollDay(d){const n=ENV.caves().length;for(let ci=0;ci<n;ci++){const c=caveSt(ci);
  if(c.day===d)continue;let last=c.day===d-1?c.id:'';
  const r=dayOf(ci,d,last);Object.assign(c,{day:r.day,step:r.step,next:r.next,pat:r.pat,id:r.id,flood:r.flood,nextFlood:r.nextFlood,last:last})}
 S.rolled=d}
// ---------- clarity and the card (Design 4.1, 4.2) ----------
const clarityOf=p=>p>=4?'vivid':p>=2?'clear':'faint';
const omenById=id=>OM.find(o=>o[0]===id);
function weatherWeights(base,o){const out={};let t=0;for(const k in base){let w=base[k];if(o&&WXMAP[o[6]]===k)w*=WXW;out[k]=w;t+=w}for(const k in out)out[k]/=t;return out}
function likelyWeather(step,o){const w=weatherWeights(WX_BASE[step],o);return Object.keys(w).sort((a,b)=>w[b]-w[a]).slice(0,2)}
// the Forecast line: tomorrow's step, flood or bounty on a Torrent, likely weather, a bread note. Built from the sim, never from the verse.
function forecastOf(ci){const c=caveSt(ci),t=dayOf(ci,c.day+1,c.id),o=omenById(t.id),w=likelyWeather(t.step,o);
 const f={cave:ci,tomorrow:STEPS[t.step],step:t.step,flood:t.step===3?t.flood:null,weather:w,bread:t.step===3&&t.flood==='flood'?'dearer in two days':t.step===3?'cheaper in two days':t.step===0?'a little cheaper':'steady'};
 f.line=`Tomorrow: ${f.tomorrow}.`+(f.flood==='flood'?' A flood on the fields.':f.flood==='bounty'?' A bounty on the fields.':'')+` ${w[0]} likely.`+(t.step===3?' The gorge rail will close.':'');
 return f}
function cardOf(ci,rd){const c=caveSt(ci),o=omenById(rd.omenId||c.id),cl=clarityOf(rd.pips);
 const k={cave:ci,omenId:o[0],title:o[2],verse:o[3],clarity:cl,pips:rd.pips,mood:o[8],step:c.step};
 if(cl!=='faint')k.gloss=o[4];if(cl==='vivid')k.forecast=forecastOf(ci);return k}
// ---------- reading state machine (the UI drives it; tests call it directly) ----------
function newReading(ci){const c=caveSt(ci),free=(S.fx.scholars&&S.fx.scholars.cave===ci&&S.fx.scholars.day===c.day)?1:0;
 const r={cave:ci,day:c.day,noticed:[],listened:0,free:[],omenId:c.id,pips:0,told:null,done:0,step:c.step};
 if(free){const pick=SIGS[(H(seed(),ci,c.day,555)*4)|0];r.free.push(pick)}
 r.pips=r.free.length;return r}
function notice(r,sig){if(r.done||r.noticed.includes(sig)||r.free.includes(sig))return false;r.noticed.push(sig);r.pips=Math.min(4,r.noticed.length+r.free.length);return true}
function listen(r){r.listened=1;return TOLL[r.step]}
// what a signal shows: Y shows the day's band, N the band one off (up for Still and Steady, down for Swift and Torrent)
function signalSee(ci,sig){const c=caveSt(ci),i=SIGS.indexOf(sig),n=c.pat[i]==='N',band=n?(c.step<2?c.step+1:c.step-1):c.step;return{sig,name:SIGNAME[sig],text:SEE[sig][band],band}}
function finish(r,opts){opts=opts||{};if(r.done)return r;const c=caveSt(ci(r));r.done=1;
 if(!opts.free&&ENV.sink&&opts.offering!==false)ENV.sink(1);   // the offering is the ritual's only cost, 1 dr
 S.full++;const cl=clarityOf(r.pips);if(cl==='vivid')S.vivid++;
 S.read.push({day:r.day,cave:r.cave,pips:r.pips,noticed:r.noticed.slice(),step:c.step,pat:c.pat,omenId:c.id,clarity:cl,told:null,next:null});if(S.read.length>60)S.read.shift();
 return r}
const ci=r=>r.cave;
// the quick read (Design D3): after 10 full readings the player may skip the ritual and takes a Clear reading
function quickRead(cv){if(S.full<10)return null;const r=newReading(cv);r.quick=1;while(r.pips<2)notice(r,SIGS.find(s=>!r.noticed.includes(s)&&!r.free.includes(s)));return finish(r,{offering:false})}
// ---------- telling (Design 5.2) ----------
function canTell(cls,r,d){if(!r||!r.done)return{ok:0,why:'Read the water first.'};const lastR=S.read[S.read.length-1];
 if(S.tellDay===d)return{ok:0,why:'You have already told someone today.'};
 if(r.quick&&cls==='rulers')return{ok:0,why:'The Court wants a full, Vivid reading.'};
 if(cls==='rulers'){if(r.pips<4)return{ok:0,why:'The Court pays only for a Vivid reading.'};if(S.courtDay===d)return{ok:0,why:'The Court has paid you today.'}}
 if(cls==='wardens'&&r.pips<2)return{ok:0,why:'The wardens want a Clear reading or better.'};
 return{ok:1}}
function tell(cls,r,d){const k=canTell(cls,r,d);if(!k.ok)return k;S.tellDay=d;const rec=S.read[S.read.length-1],c=caveSt(r.cave);if(rec)rec.told=cls;r.told=cls;
 let out={ok:1,cls,fee:0,text:''};
 // effects wait for the next dawn; they are stored with the day they were told
 if(cls==='workers'){S.fx.workers={day:d,torrent:c.next===3&&r.cave===0};out.text='The foremen pass it along. The crews will be ready.'}
 if(cls==='scholars'){S.fx.scholars={cave:r.cave,day:d+1};out.text='A scholar nods and writes it in the margin. Tomorrow they will help you look.'}
 if(cls==='rulers'){S.courtDay=d;S.court++;out.fee=COURT_FEE;if(ENV.pay)ENV.pay(COURT_FEE);out.text=`A steward counts out ${COURT_FEE} drips and does not say who will use the news.`}
 if(cls==='wardens'){S.fx.wardens={day:d,cave:r.cave,open:c.next<2,close:c.next>=2};out.text='The wardens will walk the cave mouths and the gorge rail at first light.'}
 if(cls==='merchants'){S.fx.merchants={day:d,still:c.next===0,torrent:c.next===3,who:'you'};out.text='The market hears, and a few shutters go up early.'}
 return out}
// ---------- dawn: roll the caves, apply yesterday's tellings, settle what happened ----------
function dawn(d,opt){opt=opt||{};const prev=S.rolled;
 // from a long jump (a load, the clock moved) roll only the last two days: the no-repeat rule needs yesterday
 if(prev<0||d-prev>2){rollDay(d-1)}
 rollDay(d);
 // record what happened after yesterday's readings (the Seers' Book table)
 for(const rec of S.read)if(rec.next==null&&rec.day===d-1)rec.next=STEPS[caveSt(rec.cave).step];
 S.act={};const f=S.fx;
 if(f.workers&&f.workers.day===d-1)S.act.workers=f.workers;
 if(f.wardens&&f.wardens.day===d-1)S.act.wardens=f.wardens;
 if(f.merchants&&f.merchants.day===d-1)S.act.merchants=f.merchants;
 if(f.scholars&&f.scholars.day===d)S.act.scholars=f.scholars;
 // mercy: the first Torrent that arrives with no warning at all is forgiven, and the steward names the reading that would have helped
 const c0=caveSt(0);if(c0.step===3&&!(S.act.workers||S.act.wardens)){S.missed++;if(!S.forgiven){S.forgiven=1;S.act.mercy=1}}
 return{day:d,town:c0.step,line:stewardLine(d)}}
// ---------- the dawn steward line and the dusk warden warning ----------
function stewardLine(d){const c=caveSt(0),o=omenById(c.id);if(!o)return'';
 let s=`The bell: ${STEPS[c.step]}. ${o[8][0].toUpperCase()+o[8].slice(1)}.`;
 if(S.act.mercy)s+=' (The steward adds: "A Vivid reading yesterday would have warned us of this Torrent. No harm done this time.")';return s}
function dusk(d){if(S.lastWarn===d)return null;const c=caveSt(0);if(c.next!==3)return null;S.lastWarn=d;return'The wardens ring the dusk warning: the water will run high by morning.'}
// ---------- effects on the sim (Design 3.4): all capped and mean-neutral; the table value stays the truth ----------
function mods(ci){ci=ci||0;const c=caveSt(ci),o=omenById(c.id);if(!o)return{h:0,b:0,wx:null,mood:''};
 const dh=c.step===3?0:clamp(o[5]-MEAN.h[c.step],-CAP,CAP),db=clamp(o[7]-MEAN.b[c.step],-CAP,CAP);
 return{h:dh/100,b:db/100,wx:o[6],mood:o[8],omenId:o[0],step:c.step}}
const harvestMul=()=>1+mods(0).h,buildMul=()=>1+mods(0).b;
const weather=base=>weatherWeights(base||WX_BASE[caveSt(0).step],omenById(caveSt(0).id));
// exposed work in a Torrent: x0.75 untold, x0.875 told to the workers, forgiven once
const workMul=()=>{const c=caveSt(0);if(c.step!==3)return 1;if(S.act.workers)return .875;if(S.act.mercy)return 1;return .75};
const scaffoldAccident=()=>caveSt(0).step===3&&!S.act.workers&&!S.act.mercy;
const gateOpen=ci=>{const c=caveSt(ci||0);if(c.step!==3)return true;return!!(S.act.wardens&&S.act.wardens.cave===(ci||0)&&S.act.wardens.open)};
const price=g=>{const c=caveSt(0);let m=1;if(S.act.merchants&&S.act.merchants.still&&g==='bread')m=.95;if(c.step===3&&g==='oil')m=1.2;return m};
// ---------- the Tome hint (Design 7); small, here because the tests want it ----------
function tomeHint(truth,acc,rnd){if(rnd()<acc)return truth;const off=rnd()<.5?-1:1,g=truth+off;return g<0||g>3?truth-off:g}
// ---------- save ----------
function save(){return{ver:1,rolled:S.rolled,cave:S.cave,read:S.read,full:S.full,vivid:S.vivid,tellDay:S.tellDay,courtDay:S.courtDay,court:S.court,fx:S.fx,forgiven:S.forgiven,missed:S.missed,quick:S.quick,lastWarn:S.lastWarn}}
function load(d){if(!d)return;Object.assign(S,{rolled:d.rolled==null?-1:d.rolled,cave:d.cave||[],read:d.read||[],full:d.full|0,vivid:d.vivid|0,tellDay:d.tellDay==null?-1:d.tellDay,courtDay:d.courtDay==null?-1:d.courtDay,court:d.court|0,fx:d.fx||{},forgiven:d.forgiven|0,missed:d.missed|0,quick:d.quick|0,lastWarn:d.lastWarn==null?-1:d.lastWarn})}
function reset(){Object.assign(S,{rolled:-1,cave:[],read:[],full:0,vivid:0,tellDay:-1,courtDay:-1,court:0,fx:{},act:{},forgiven:0,missed:0,quick:0,lastWarn:-1})}
return{OM,STEPS,PAT,SIGS,SEE,TELL,CLASSES,COURT_FEE,S,ENV,caveSt,dayOf,rollDay,dawn,dusk,rollPattern,omenOf,omenById,newReading,notice,listen,signalSee,finish,quickRead,cardOf,forecastOf,clarityOf,
 canTell,tell,mods,harvestMul,buildMul,weather,weatherWeights,workMul,scaffoldAccident,gateOpen,price,tomeHint,stewardLine,save,load,reset,agrees,floodCoin,MEAN,SIGNAME,TOLL,H,likelyWeather,WX_BASE}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=DIV;

// ---------- Divination: the Gauge Pillar, the reading card, the telling card, the Seers' Book, and the wiring into the game ----------
// Guarded: does nothing if the game globals are missing (headless tests, the E2 engine alone).
// Deferred to 'world.seeded': at load time the game's own consts (acts, omen, EC...) may still be in their temporal dead zone, and even
// typeof throws there. Nothing below touches a game global until the world exists.
(function(){
if(typeof OORT==='undefined'||typeof document==='undefined'||!OORT.sub)return;
let done=0;const boot=()=>{if(done)return;done=1;try{divUI()}catch(e){if(typeof console!=='undefined')console.error('divine: ui not started',e)}};
OORT.sub('world.seeded',boot);
function divUI(){
if(typeof acts==='undefined'||typeof omen==='undefined')return;
const D=()=>OORT.clock&&OORT.clock.day!=null?OORT.clock.day:day;
const PILLAR=DIV.PILLAR={x:-10,z:-10,y:-20,r:2.6};       // inside the Murmur cave (CAVES[0] spans x -30..10, z -15..-5, floor y -20)
if(typeof EC!=='undefined'){DIV.ENV.pay=n=>{if(EC&&EC.player)mint(EC.player,n*DR,'The Court paid for a reading')};
 DIV.ENV.sink=n=>{if(EC&&EC.player&&EC.player.v>=n*DR)sink(EC.player,n*DR)}}
OORT.save.register('divine',{version:1,order:47,save:()=>DIV.save(),load:d=>{DIV.load(d)}});
OORT.on('dawn','divine',()=>{const r=DIV.dawn(D());if(r.line&&typeof log==='function')log(`Day ${D()}: ${r.line}`);OORT.emit('flow.dawn',{day:D(),step:r.town,mods:DIV.mods(0)})},{order:35});
OORT.on('hour','divine-dusk',()=>{const w=DIV.dusk(D());if(w&&typeof log==='function')log(`Day ${D()}: ${w}`)},{at:17});
// ---- the panel ----
let P=null,R=null,sel=null,view='read';
const css='#divine{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,92vw);max-height:86vh;overflow:auto;background:rgba(14,22,32,.94);color:#e8e4d4;border:1px solid #5aa2c4;border-radius:10px;padding:16px 18px;font:15px/1.45 Georgia,serif;z-index:60;box-shadow:0 8px 40px #0008}'
 +'#divine h3{margin:0 0 4px;font-size:19px;color:#9fd8e8}#divine .sub{opacity:.7;font-size:13px;margin-bottom:8px}#divine button{font:inherit;color:#e8e4d4;background:#1d3445;border:1px solid #5aa2c4;border-radius:6px;padding:6px 10px;margin:3px 4px 3px 0;cursor:pointer}'
 +'#divine button[disabled]{opacity:.4;cursor:default}#divine .pip{display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid #9fd8e8;margin-right:5px}#divine .pip.on{background:#9fd8e8}'
 +'#divine .sig{display:block;width:100%;text-align:left;position:relative;overflow:hidden}#divine .sig i{position:absolute;left:0;top:0;bottom:0;background:#2a5a70;opacity:.55;width:0}#divine .sig span{position:relative}'
 +'#divine .v{font-style:italic;margin:6px 0}#divine .why{opacity:.65;font-size:13px}#divine table{border-collapse:collapse;font-size:13px;width:100%}#divine td{border-bottom:1px solid #2a3a4a;padding:2px 4px}';
function ensure(){if(P)return;const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);P=document.createElement('div');P.id='divine';P.hidden=true;document.body.appendChild(P)}
const pips=n=>[0,1,2,3].map(i=>`<span class="pip${i<n?' on':''}"></span>`).join('');
const rm=()=>typeof QO!=='undefined'&&QO&&QO.rm;
function close(){if(P)P.hidden=true;R=null;view='read'}
function openPillar(ci){ensure();const c=DIV.caveSt(ci);if(c.day!==D())DIV.rollDay(D());
 const done=DIV.S.read.find(x=>x.day===D()&&x.cave===ci);
 R=done&&R&&R.cave===ci?R:DIV.newReading(ci);if(done&&!R.done){R.noticed=done.noticed.slice();R.pips=done.pips;R.done=1}
 view=R.done?'card':'read';draw();P.hidden=false}
function draw(){const ci=R.cave,c=DIV.caveSt(ci),name=DIV.ENV.caves()[ci].n;
 if(view==='book'){P.innerHTML=`<h3>The Seers' Book</h3><div class="sub">Each reading, the pattern, the omen, and what came next. N signals tell of change: ${bookHint()}${DIV.trackLine?' '+DIV.trackLine():''}</div><table>`+DIV.S.read.slice().reverse().map(x=>`<tr><td>Day ${x.day}</td><td>${DIV.ENV.caves()[x.cave].n}</td><td>${x.pat}</td><td>${DIV.omenById(x.omenId)[2]}</td><td>${DIV.STEPS[x.step]} → ${x.next||'?'}</td></tr>`).join('')+`</table><p><button id="dvx">Back</button></p>`;
  P.querySelector('#dvx').onclick=()=>{view=R.done?'card':'read';draw()};return}
 if(view==='read'){
  P.innerHTML=`<h3>The Gauge Pillar of ${name}</h3><div class="sub">Look at each of the four gauges. Each one you notice is one pip of clarity. Then listen for the bell.</div>`
   +DIV.SIGS.map(s=>{const k=R.noticed.includes(s)||R.free.includes(s),see=DIV.signalSee(ci,s);return`<button class="sig" data-s="${s}" ${k?'disabled':''}><i></i><span>${k?`<b>${see.name}:</b> ${see.text}`+(R.free.includes(s)?' <em>(a scholar pointed it out)</em>':''):`Look at the ${see.name.toLowerCase()} gauge`}</span></button>`}).join('')
   +`<div style="margin:8px 0">${pips(R.pips)} <span class="why">${R.listened?DIV.TOLL[R.step]:'You have not listened for the bell yet.'}</span></div>`
   +`<button id="dvl" ${R.listened?'disabled':''}>Listen for the bell (3 s)</button><button id="dvf">Finish the reading (offering: 1 dr in the bowl)</button>`
   +(DIV.S.full>=10?`<button id="dvq">Quick read (Clear)</button>`:'')+`<button id="dvc">Leave</button><div class="why">Keys 1 to 4 look, L listens, Enter finishes, Esc leaves.</div>`;
  P.querySelectorAll('.sig').forEach(b=>b.onclick=()=>look(b));P.querySelector('#dvl').onclick=listenB;P.querySelector('#dvf').onclick=fin;P.querySelector('#dvc').onclick=close;
  const q=P.querySelector('#dvq');if(q)q.onclick=()=>{R=DIV.quickRead(ci);view='card';draw()};return}
 // card
 const cd=DIV.cardOf(ci,R),can=cls=>DIV.canTell(cls,R,D());
 P.innerHTML=`<h3>${cd.title}</h3><div class="sub">${name} · ${cd.clarity.toUpperCase()} · ${pips(cd.pips)}</div><div class="v">${cd.verse}</div>`
  +(cd.gloss?`<div><b>The seer's gloss:</b> ${cd.gloss} <span class="why">(a seer's best guess, not a promise)</span></div>`:'<div class="why">Only the verse. Look at more of the gauges next time to learn what it means.</div>')
  +(cd.forecast?`<div style="margin-top:6px"><b>Forecast.</b> ${cd.forecast.line}<br><span class="why">Bread: ${cd.forecast.bread}. ${cd.forecast.why||'This line comes from the river, not the verse.'}</span></div>`:'')
  +`<hr style="opacity:.2"><div><b>Tell someone?</b> <span class="why">One telling a day. Only a true reading can be told.</span></div>`
  +DIV.CLASSES.map(k=>{const c2=can(k);return`<div><button data-t="${k}" ${c2.ok?'':'disabled'}>${k[0].toUpperCase()+k.slice(1)}</button> <span class="why">${c2.ok?DIV.TELL[k]:c2.why}</span></div>`}).join('')
  +`<p><button id="dvb">Seers' Book</button><button id="dvc">Leave</button></p><div id="dvr" class="why"></div>`;
 P.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const o=DIV.tell(b.dataset.t,R,D());if(o.ok&&typeof log==='function')log(`Day ${D()}: ${o.text}`);draw();const e=P.querySelector('#dvr');if(e)e.textContent=o.text||o.why||''});
 P.querySelector('#dvb').onclick=()=>{view='book';draw()};P.querySelector('#dvc').onclick=close}
function bookHint(){const n=DIV.S.read.length;if(n<10)return'read ten times and the Book will show you what the N signals mean.';
 const T={0:[34,69,91,97,100],1:[41,77,93,99,99],2:[43,76,93,98,100],3:[38,66,86,97,99]};return'chance the river changes tomorrow, by N signals noticed (0 to 4): '+DIV.STEPS.map((x,i)=>x+' '+T[i].join(', ')+' percent').join('; ')+'. Measured on this river; even with no N, change is far from rare.'}
function look(b){const s=b.dataset.s,fill=b.querySelector('i'),t0=performance.now(),dur=rm()?1:800;
 const go=()=>{const k=Math.min(1,(performance.now()-t0)/dur);fill.style.width=k*100+'%';if(k<1&&P&&!P.hidden&&view==='read')requestAnimationFrame(go);else if(k>=1){DIV.notice(R,s);if(!P.hidden&&view==='read')draw()}};go()}
function listenB(){const t=DIV.listen(R);if(typeof log==='function')log(t);setTimeout(()=>{if(P&&!P.hidden&&view==='read')draw()},rm()?0:3000);const b=P.querySelector('#dvl');if(b){b.disabled=true;b.textContent='Listening…'}}
function fin(){DIV.finish(R);view='card';draw()}
addEventListener('keydown',e=>{if(!P||P.hidden)return;if(e.code==='Escape')close();if(view==='read'){const i='Digit1 Digit2 Digit3 Digit4'.split(' ').indexOf(e.code);if(i>=0){const b=P.querySelector(`.sig[data-s="${DIV.SIGS[i]}"]`);if(b&&!b.disabled)look(b)}if(e.code==='KeyL')listenB();if(e.code==='Enter')fin()}});
// ---- the act at the pillar (the cellar stair leads down to it) ----
acts.push({x:PILLAR.x,z:PILLAR.z,y:PILLAR.y,r:PILLAR.r,lab:()=>'Read the Gauge Pillar',fn(){openPillar(0);return'Brass notches, a paddle wheel, a bronze bell. The river waits.'}});
DIV.openPillar=openPillar;DIV.closePanel=close;
}
})();
