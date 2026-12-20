// ---------- festivals: seeded calendar festivals tied to the seasons (design: oort-design/festivals/festivals.json, 18 scripts) ----------
// Festivals ride the 360-day calendar (month and day), never a game-day number. Each game seed shifts every festival a day or two,
// and a festival only happens when the town is ready for it (people, buildings), so the first quiet hours of play are never interrupted.
// Exposes OORT.festival {on, open, cur, workRate, visitors, next(), today()}. routines.js already reads OORT.festival.on.
// Hooks only (no base.html or src/ edits). Adoption: weather.ADOPT.md. Node-testable: require('./festivals.js') gives FS.
const FS=(()=>{
const YEAR=360,MON=['Stillwane','Rimefall','Thawmere','Brightwater','Greenledge','Sunspill','Highsun','Lanternhaze','Reedfall','Cragharvest','Dimwater','Ashtide'];
const SEASON=['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'];
const FEAST=[
  {id:'F01',name:"New Reading",m:0,d:1,mode:'gathering',open:4.5,close:22,visit:1.2,work:0.5,pop:30,req:["temple"]},
  {id:'F02',name:"Held Breath Vigil",m:0,d:15,mode:'quiet',open:5,close:20,visit:0.5,work:0.0,pop:20,req:["stillpool"]},
  {id:'F03',name:"Night of Lamps",m:1,d:7,mode:'quiet',open:15,close:23,visit:0.6,work:0.3,pop:25,req:[]},
  {id:'F04',name:"Bread Blessing",m:1,d:28,mode:'fair',open:5,close:21,visit:1.3,work:0.5,pop:50,req:["bazaar", "windmill"]},
  {id:'F05',name:"Ice Queen's Court",m:2,d:9,mode:'gathering',open:7,close:18,visit:1.4,work:0.7,pop:60,req:["castle"]},
  {id:'F06',name:"First Cut",m:2,d:21,mode:'elsewhere',open:7,close:20,visit:1.0,work:0.6,pop:25,req:["sawpit"]},
  {id:'F07',name:"Mirror Pool Day",m:3,d:5,mode:'gathering',open:8,close:19,visit:1.2,work:0.7,pop:30,req:["stillpool"]},
  {id:'F08',name:"Topping Out",m:3,d:18,mode:'elsewhere',open:6,close:22,visit:1.0,work:0.9,pop:40,req:[]},
  {id:'F09',name:"Silver Fish Run",m:4,d:12,mode:'elsewhere',open:7,close:20,visit:1.1,work:0.6,pop:40,req:["river"]},
  {id:'F10',name:"Dye Day",m:4,d:30,mode:'fair',open:6,close:22,visit:1.3,work:0.4,pop:50,req:["bazaar"]},
  {id:'F11',name:"Rope-and-Lantern Fair",m:5,d:14,mode:'fair',open:7,close:23,visit:1.5,work:0.4,pop:80,req:["bazaar"]},
  {id:'F12',name:"Wardens' Oath",m:5,d:25,mode:'elsewhere',open:16,close:21,visit:1.0,work:0.9,pop:40,req:["wardens"]},
  {id:'F13',name:"Gauge Tolling",m:6,d:3,mode:'gathering',open:9,close:20,visit:1.2,work:0.6,pop:30,req:["temple"]},
  {id:'F14',name:"Gorge Watch",m:6,d:22,mode:'quiet',open:17,close:24,visit:0.5,work:0.3,pop:30,req:["wardens"]},
  {id:'F15',name:"Candle and Ink",m:7,d:9,mode:'elsewhere',open:8,close:22,visit:1.0,work:0.6,pop:35,req:["archive"]},
  {id:'F16',name:"Last Bell",m:11,d:30,mode:'gathering',open:17,close:24,visit:1.0,work:0.2,pop:25,req:[]},
  {id:'F17',name:"Blessing of the Boats",m:2,d:15,mode:'elsewhere',open:6,close:20,visit:1.1,work:0.5,pop:40,req:["quay"]},
  {id:'F18',name:"Herring Supper",m:9,d:12,mode:'elsewhere',open:6,close:23,visit:1.2,work:0.6,pop:45,req:["quay"]}
];
const C={YEAR0:134,SHIFT:2,LATE:6,SKIP_ODDS:.04,RAIN_FAIR:.7,RAIN_OPEN:.9,TAKES:.8};
const hsh=(...a)=>{let x=0x9e3779b1;for(const n of a){x=Math.imul((x^(n|0))>>>0,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);x^=x>>>16}return(x>>>0)/4294967296};
const S={seed:20261126,has:()=>true,pop:()=>999,flow:()=>'steady',rain:()=>0,log:null,held:new Map(),last:null,ran:null,ribbons:[],keeps:[],paidLog:[],rep:{},mood:0,items:[],sealed:[],pending:[],choices:[],mgLog:[]};
S.ran={key:'',fired:[],att:0,paid:0,chose:null,prize:0,took:0,cfired:0};
// effects the game plugs in (all optional; the defaults only record, so the scripts run headless). Wiring at the bottom fills them.
const E={toast:(a,b)=>{E.out.push(['toast',a,b])},bark:(a,b)=>{E.out.push(['bark',a,b])},omen:(k,id)=>{E.out.push(['omen',k,id])},decor:(on,kit,id,at)=>{E.out.push(['decor',on,kit,id])},pay:null,near:null,out:[],
 spend:null,bread:null,vivid:null,endUi:null,
 choice:(c,cb,o)=>{E.out.push(['choice',c[1]]);const p=S.pick?S.pick(c):null;if(p!=null)cb(p,'press');else cb(o.def,'timeout')},
 minigame:(id,cb)=>{E.out.push(['game',id]);const sc=S.mg==null?.8:typeof S.mg==='function'?S.mg(id):S.mg;cb({id,score:sc})}};
// the day in the year a festival lands for a given year: the spec date shifted by a seeded amount (-SHIFT..+SHIFT), clamped inside its month
function dateOf(f,year){const sh=Math.floor(hsh(S.seed,f.id.charCodeAt(2)*31+f.id.charCodeAt(1),year,7)*(C.SHIFT*2+1))-C.SHIFT;const d=Math.max(1,Math.min(30,f.d+sh));return f.m*30+(d-1)}
// two festivals never share a day: the later one in the list slides forward until the day is free
function yearPlan(year){const used=new Set(),out=[];for(const f of FEAST){let n=dateOf(f,year);while(used.has(n))n=(n+1)%YEAR;used.add(n);out.push({f,n})}return out}
const readyFor=f=>S.pop()>=f.pop&&f.req.every(k=>S.has(k));
// what is on at absolute day index n (0 based from year 0): null, or {f, late}. A festival the town was not ready for waits up to LATE days.
function onDay(n){const year=Math.floor(n/YEAR),doy=((n%YEAR)+YEAR)%YEAR;
 for(const e of yearPlan(year)){const gap=doy-e.n;if(gap<0||gap>C.LATE)continue;
  if(S.held.get(e.f.id)===year)continue;                                                     // already held this year
  if(e.f.id!=='F01'&&e.f.id!=='F16'&&hsh(S.seed,e.f.id.charCodeAt(2),year,9)<C.SKIP_ODDS)continue;   // a seeded dud year: some years a festival just does not take
  if(readyFor(e.f))return{f:e.f,late:gap,year}}
 return null}
// the one state the game reads
const U={on:false,open:false,cur:null,workRate:1,visitors:1,crowd:1,variant:'steady',mode:null,season:'spring',month:4,count:0,key:''};
function hourly(n,h){const doy=((n%YEAR)+YEAR)%YEAR;U.month=Math.floor(doy/30);U.season=SEASON[U.month];
 const t=onDay(n),prev=U.open,cur=prev&&U.cur;
 // a festival that has opened keeps its day even if the town stops being ready mid-day; it is marked held the moment it opens
 const run=cur&&cur.doy===doy?{f:FEAST.find(x=>x.id===cur.id),late:cur.late,year:cur.year}:t;
 if(!run||h<run.f.open||h>=(run.f.close>=24?24.01:run.f.close)){
  if(prev){const was=U.cur;U.cur=null;U.workRate=1;U.visitors=1;U.crowd=1;U.mode=null;if(E.endUi)E.endUi();if(was&&E.decor)E.decor(false,SCRIPT[was.id]&&SCRIPT[was.id].kit,was.id)}
  U.on=U.open=false;return U}
 const f=run.f,flow=S.flow(n),wet=S.rain()>.5,torrent=flow==='torrent',still=flow==='still';
 const fresh=!prev||!U.cur||U.cur.id!==f.id;
 U.cur={id:f.id,name:f.name,year:run.year,late:run.late,mode:f.mode,open:f.open,close:f.close,doy};U.variant=torrent?'torrent':still?'still':'steady';
 U.mode=f.mode;U.open=true;let vis=f.visit*(torrent?.5:1),crowd=1;
 if(wet&&f.mode!=='quiet'){vis*=f.mode==='fair'?C.RAIN_FAIR:C.RAIN_OPEN;crowd=.8}
 U.visitors=vis;U.crowd=crowd;U.workRate=f.work;U.on=f.work<C.TAKES;
 if(fresh){S.held.set(f.id,run.year);U.count++;S.last={id:f.id,year:run.year,start:n};S.log&&S.log(f,run,U)}
 script(run,h,fresh,U.variant);
 return U}

// ---------- the scripts: staged events per festival (design: oort-design/festivals/festivals.json, 18 timelines, trimmed to what the game can show) ----------
// Each script: place (words for the toast), kit (decor id, see the wiring's DECOR), keep (the keepsake), ritual (raises seer.ritual so divine2 can arm a Named Omen),
// pay (hour of the payday: Crown wage plus the player's gift plus the keepsake), T = [hour, title, sub] toasts, B = [hour, speaker, line] barks. Plain words, no day numbers.
const SCRIPT={
F01:{place:'the plaza rail',kit:'blue_rail_cloth',keep:'Blue rail cloth',pay:17,C:[6.0,"F01_omen","Your house draws its omen from the pool.",[["A","Read it aloud at the rail",{"omen":"drawn","rep_scholars":1,"mood":2}],["B","Keep it in your own house log",{"omen":"drawn","private":true}],["C","Let the Steward read it for you",{"omen":"drawn","rep_court":1}]]],T:[[4.5,'New Reading','Blue cloth on the rails. The town holds its breath before the bell.'],[6,'The omen pool','Your house draws its omen for the year.'],[8,'Bread and cider','Honey-oat bread and warm cider on the ring edge.']],B:[[5.1,'Jory Cartwheel','Two strokes, no more. The Gauge likes a short bell.'],[5.4,'Steward Halvard Oake','A new year, a new reading. Read it aloud or keep it close. Both count.'],[9,'Seer Caldris','The pool is steady. That is all a seer dares to say before noon.']]},
F02:{place:'the Still Pool',kit:'muffled_bell',keep:'Plain wool shawl',pay:17,C:[10.0,"F02_sit","The pool is sat beside, not read.",[["A","Sit by the water for an hour",{"mood":3,"hunger":0,"ribbon":true,"sound":"reed_pipe"}],["B","Carry porridge to the sitters",{"bread_stock":-5,"rep_scholars":1,"mood":2}],["C","Keep the stairs quiet for the wardens",{"rep_wardens":1}]]],ritual:1,T:[[5,'Held Breath Vigil','Shops shut, the bell is wrapped in wool. Only the water speaks.'],[10,'Sit by the water','Seers and scholars sit. You may sit with them.'],[17,'One reed pipe','A single pipe, and the town goes home slowly.']],B:[[6.2,'Seer Ysolt the Veiled','Do not count the ripples. Let them count you.'],[11,'A scholar','I have not blinked since the second hour. Is that allowed?'],[15,'A passer-by','Quiet day. I like it more every year.']]},
F03:{place:'the cliff rail',kit:'step_lamps',keep:'Step lamp',pay:22,C:[19.0,"F03_lamp","A lamp for those who did not come back up.",[["A","Place a lamp on a step",{"lamp_oil":-1,"mood":3,"ribbon":true}],["B","Light a lamp at the Still Pool",{"lamp_oil":-1,"rep_scholars":1}],["C","Carry lamp oil to the lower stairs",{"lamp_oil":-3,"rep_wardens":1,"mood":2}]]],T:[[15,'Night of Lamps','Lamp oil at cost from the chandler. Every family collects one.'],[17.5,'The procession','The Wardens lead down the stair, a lamp for every step.'],[19,'A lamp for those who did not come back up','Set one on a step, if you like.']],B:[[15.4,'Warden Taver Coldwater','Slow now. One lamp a step, and no hurry on the wet ones.'],[18.2,'A mother','This is for my brother. He took the lower stair in a Torrent.'],[20.5,'A child','The whole cliff is a staircase of little suns!']]},
F04:{place:'the windmill and the ledge tables',kit:'windmill_rope_dress',keep:'Rope-dressed windmill sail',pay:17,C:[11.0,"F04_bread","First loaves are shared on the Fourth Ledge.",[["A","Carry loaves to the ledge tables",{"bread_stock":-10,"mood":5,"rep_court":0,"ribbon":true}],["B","Join the slow round dance",{"mood":6,"game":"round_dance","win_dr":0}],["C","Buy a blessed loaf for the house",{"dr":-1,"item":"blessed_loaf","home_buff":"bread_keeps_5_days"}]]],T:[[5,'Bread Blessing','The windmill sail is dressed in rope and flour sacks. The first loaf goes up warm.'],[11,'Round dance','The ledge tables empty and the ring forms.'],[13,'Second batch','The Bakery fires a second oven for the crowd.']],B:[[5.5,'Dunstan Flour','First loaf blessed, then the rest of you may eat. In that order.'],[9,'Marta Millwheel','The sail has not turned this fast since the bad winter. Good omen.'],[12,'A baker','My arms are flour to the shoulder and I have never been happier.']]},
F05:{place:'the Tower stage',kit:'tower_banners',keep:'Pale silk ribbon',pay:17,C:[11.0,"F05_petition","The Queen hears every petition. Read yours aloud?",[["A","Petition for the wardens (rails and stairs)",{"rep_wardens":1,"rep_court":1,"queued":"works_priority:stairs"}],["B","Petition for the Archive (paper and candles)",{"rep_scholars":1,"rep_court":1,"queued":"goods:paper"}],["C","Petition for the market (Torrent levy relief)",{"rep_court":1,"queued":"levy_cut_next_torrent:5pt->3pt"}]]],T:[[7,"Ice Queen's Court",'Banners on the Tower, a pale silk crown on the dais.'],[11,'The petition','The Queen hears one petition from the town.'],[15,'Court dinner','The Court eats on the terrace and waves to the plaza.']],B:[[7.4,'Herald Tovrin Ells','Hear the Queen of the Ice. Hats off, voices down, feet wherever you like.'],[11.2,'Chancellor Ondrel Hask','The petition will be heard, weighed, and answered within the season.'],[14,'A guard','She smiled at the baker. Third time in a decade.']]},
F06:{place:'the sawpit',kit:'sawdust_stair',keep:'Saw-cut toy cypress',pay:17,C:[10.5,"F06_cut","One up, one down.",[["A","Take the top handle",{"timber":"+3 planks","mood":3,"game":"two_man_saw","win_dr":15}],["B","Take the pit handle",{"timber":"+3 planks","mood":3,"ribbon":true,"game":"two_man_saw","win_dr":15}],["C","Judge the pairs",{"rep_scholars":0,"rep_wardens":1,"mood":2}]]],T:[[7,'First Cut','The first log of the year goes onto the rope over the pit.'],[10.5,'Two-man saw','Two sawyers, one blade, and a crowd to count the strokes.'],[14,'Sawdust stair','The stair to the pit is carpeted for the day.']],B:[[7.6,'Tilda Sawpit','Top man, bottom man, and nobody blames the other. That is the rule.'],[10.8,'Gerrit Lowbrick','Seventeen strokes to the first board. Last year it was twenty.'],[13,'A sawyer','I will be finding sawdust in my boots till spring.']]},
F07:{place:'the Mirror Pool',kit:'pool_hall_candles',keep:'Candle in a basin dish',pay:17,C:[13.0,"F07_read","The pool is read in the open hall.",[["A","Argue for the seer's reading",{"rep_scholars":0,"mood":3,"result":"seer_view"}],["B","Argue for the scholar's reading",{"rep_scholars":1,"result":"scholar_view"}],["C","Tell your own Vivid reading",{"reading_to_court":true,"dr":0,"win_dr":25,"vivid":true}]]],ritual:1,T:[[8,'Mirror Pool Day','Candles in the pool hall, benches round the basin.'],[13,'Tell your reading','Anyone who read the water this week may tell it aloud.'],[18,'Candles on the water','Small lights go out across the pool.']],B:[[8.6,'Seer Ysolt the Veiled','The pool shows what it shows. We only choose to look.'],[13.3,'Maelis Inkwater','I will write down every telling. Slowly. Speak slowly.'],[16,'Seer Caldris','Faint, clear, vivid. All of them welcome today.']]},
F08:{place:'the largest wall',kit:'scaffold_garland',keep:'Garland flag',pay:18,C:[14.5,"F08_race","The loser carries the last stone.",[["A","Run the hod race",{"game":"hod_race","win_dr":20,"lose":"carry last stone (3 min walk, mood +2)"}],["B","Bet a loaf on a hodman",{"bread_stock":-1,"win_bread":3}],["C","Carry the garland up",{"mood":5,"rep_wardens":0,"ribbon":true}]]],T:[[6,'Topping Out','A garland on the highest scaffold, a flag on the cap stone.'],[14.5,'Hod race','Up the ladder and down again, a hod of rubble on each back.'],[18,'Pay and ale','The masons buy the first round.']],B:[[6.6,'Brannoc Stonehand','Last course set. Do not lean on it for an hour yet.'],[14.7,'Orrin Bricklode','Fifteen rungs and not one dropped brick. Watch me.'],[16,'Hob Quarryman','Every stone in that wall came out of my hill. You are welcome.']]},
F09:{place:'the cave mouth and the gorge stair',kit:'silver_thread_stairs',keep:'Silver thread bracelet',pay:17,C:[10.5,"F09_run","The silver fish is loose at the cave mouth.",[["A","Race the gorge stairs",{"game":"gorge_stair_race","win_dr":25,"win_item":"silver_fish_charm"}],["B","Wait at the finish with water",{"rep_wardens":1,"mood":3}],["C","Bet a shell on a runner",{"dr":-10,"win_dr":30,"odds":"3:1"}]]],T:[[7,'Silver Fish Run','Silver thread on the stairs, a wreath at the cave mouth.'],[10.5,'Stair race','The young workers line up at the top of the gorge stair.'],[14,'Fish on the rail','The first catch hangs by the rail for the town to admire.']],B:[[7.5,'Warden Taver Coldwater','Run the stair, do not run the rail. The rail is for hands.'],[10.7,'Warden Illian Seth','Four hundred steps. I counted them once and then forgot, deliberately.'],[12,'A young worker','I will beat you to the third landing and back!']]},
F10:{place:'the stall ring',kit:'blue_red_saffron_banners',keep:'Dye-day banner',pay:17,C:[13.0,"F10_dye","The town takes new colours for the season.",[["A","Choose blue (Still)",{"season_tint":"blue","mood":3}],["B","Choose red (Torrent)",{"season_tint":"red","mood":2,"rep_wardens":1}],["C","Choose saffron (hope)",{"season_tint":"saffron","mood":4}]]],T:[[6,'Dye Day','Blue, red and saffron banners across the stall ring. Canopies in the dye colours.'],[13,'Season tint','The dyers choose the colour of the coming season.'],[18,'Stained hands','Half the town has blue fingers and nobody minds.']],B:[[6.5,'Fenwick Dye','Do not touch the saffron. It never washes out. I am serious.'],[13.2,'Sabela Quickthread','This year it is a green with a little grey in it. Trust me.'],[16,'A dyer','My apron is now officially a flag.']]},
F11:{place:'the stall ring and the lantern ropes',kit:'lantern_ropes_overhead',keep:'Lantern on a rope',pay:17,C:[17.5,"F11_fair","Stalls on every step. A pitch of your own?",[["A","Rent a pitch for the day (5 dr)",{"dr":-5,"pitch":"player_pitch_ST18","sales_mult":1.2}],["B","Buy a fair token bundle (10 dr) for sweets",{"dr":-10,"item":"fair_tokens_x6","mood":4}],["C","Walk the fair and haggle",{"haggle_discount":0.1,"mood":2}]]],T:[[7,'Rope-and-Lantern Fair','Lantern ropes strung over the whole plaza. Pitches for hire.'],[17.5,'Lanterns lit','Every rope lights at once and the plaza turns gold.'],[20,'The long evening','The fair runs late. Prices rise with the dark.']],B:[[7.6,'Odalys Spice-and-Salt','Salt, spice, and a story with every purchase. Free story, paid spice.'],[12,'Bess Plankwalk','Candles by the dozen, lanterns by the rope. Come and look.'],[18,'A pedlar','I came for the fair and I am staying for the lanterns.']]},
F12:{place:'the Wardens post',kit:'cave_mouth_bare',keep:'Blue lamp',pay:20,C:[19.0,"F12_oath","The new wardens swear to keep the paths, the people and the blue lamp.",[["A","Stand with the families",{"rep_wardens":1,"mood":3}],["B","Offer lamp oil to the Post",{"lamp_oil":-2,"rep_wardens":2}],["C","Ask for a warden escort home",{"safe_walk_night":true,"rep_wardens":0}]]],T:[[16,"Wardens' Oath",'The cave mouth stands bare. The Wardens form up at the post.'],[19,'The oath','The Wardens swear to watch the river and the stair.'],[20,'Blue lamps','A blue lamp for every Warden who swore.']],B:[[16.5,'Captain Rhosyn Ironstep','Stand straight. The river likes a straight back.'],[19.2,'Warden Pell Greywater','I swear it. I swore it last year. I will swear it next year.'],[20.4,'Warden Taver Coldwater','Rest now. The stair will still be there tomorrow.']]},
F13:{place:'the Gauge Pillar',kit:'pillar_bunting',keep:'Bell-rope fob',pay:17,C:[12.166666666666666,"F13_peal","The whole town takes a turn on the rope.",[["A","Take a turn on the rope",{"game":"bell_rope_timing","win_dr":10,"mood":5,"ribbon":true}],["B","Stand with the Steward",{"rep_court":1,"mood":2}],["C","Keep the rope clear for the wardens",{"rep_wardens":1,"safe_crowd":true}]]],omenKey:'festival.F13',T:[[9,'Gauge Tolling','Bunting on the Gauge pillar. The bell crew checks every rope.'],[12.2,'The peal','The bell rings the true flow of the river across the town.'],[15,'Bell-rope timing','Anyone may try the rope. Pull on the beat.']],B:[[9.4,'Jory Cartwheel','Down on the hold, up on the swing. Listen for the beat.'],[12.3,'Steward Halvard Oake','There. The river has been announced. Make of it what you will.'],[16,'A bell hand','My palms are on fire and I want to go again.']]},
F14:{place:'the gorge rail',kit:'torches_on_rail',keep:'Sandbag stool',pay:23.5,C:[21.0,"F14_watch","Eight rail posts, two sandbag lines.",[["A","Take a rail post for two hours",{"rep_wardens":1,"mood":2,"ribbon":true}],["B","Carry sandbags to the banks",{"stone_stock":0,"rep_wardens":1,"hunger":0}],["C","Bring broth and biscuit to the posts",{"bread_stock":-8,"mood":4,"rep_wardens":1}]]],T:[[17,'Gorge Watch','Torches on the rail, sandbags on the banks. The town keeps watch.'],[21,'Rail post','Everyone takes a post along the gorge and does not speak.'],[23,'Quiet night','If the river rises, the bell will say so first.']],B:[[17.5,'Warden Illian Seth','Eyes on the water, ears on the bell. Tea is in the flask.'],[21.2,'Captain Rhosyn Ironstep','Nothing yet. That is the best news a night watch can give.'],[22.5,'A worker','I brought a stool. Nobody told me to. I regret nothing.']]},
F15:{place:'the Archive',kit:'archive_doors_open',keep:'Archive candle',pay:17,C:[14.0,"F15_copy","The Archive takes copies of the year's readings.",[["A","Copy a reading for the Archive",{"rep_scholars":1,"ribbon":true,"copy":"reading"}],["B","Carry candles to the far houses",{"rep_scholars":0,"mood":3,"houses_lit":true}],["C","Read a copied page aloud to the children",{"mood":4,"rep_scholars":1}]]],T:[[8,'Candle and Ink','The Archive doors stand open and the candles are lit.'],[14,'Copy a reading','Visitors may copy one reading into a book of their own.'],[19,'Candle end','The reading room gently empties.']],B:[[8.5,'Maelis Inkwater','Mind the ink. It stains the soul as well as the cuff.'],[14.2,'Thessaly Quill','Copy it as it is. A tidy lie is worse than a messy truth.'],[16,'Ilvene Marrowmere','I found an old reading with my grandmother in the margin.']]},
F16:{place:'the dark plaza',kit:'plaza_dark_bell_lanterns',keep:'Sealed reading wax',pay:23.5,C:[21.0,"F16_seal","Each house seals one reading, to open at the new year.",[["A","Seal the reading of your best day",{"sealed":"best_day","opens":"F01"}],["B","Seal your own Vivid reading",{"sealed":"player_vivid","opens":"F01","dr_on_open":40}],["C","Seal nothing and rest",{"mood":2}]]],ritual:1,T:[[17,'Last Bell','The plaza goes dark. Only the bell lanterns burn.'],[21,'Seal a reading','Anyone may seal one reading in wax for the year to come.'],[23,'The year turns','The bell strikes, and the stair is lit all the way down.']],B:[[17.5,'Steward Halvard Oake','We read the river all year. Tonight we let it read us.'],[21.3,'Jory Cartwheel','The last stroke of the year is the softest. Listen.'],[23.2,'A neighbour','Good year. Hard year. Both. Come in and be warm.']]},
F17:{place:"the Fishers' Quay",kit:'boat_sails',keep:'Boat token',pay:17,C:[10.0,"F17_boat","A fisher's token is on offer at the Quay.",[["A","Ride out in the skiff with the crew",{"game":"none","mood":4,"item":"fisher_token","ribbon":true}],["B","Buy festival fish at the themed pitch",{"dr":-3,"item":"festival_fish","rep_court":0,"mood":2}],["C","Give your token to the Hearth Fund",{"hearth_fund":5,"rep_court":1}]]],T:[[6,'Blessing of the Boats','Sails up and bunting along the quay. Every hull gets a ribbon.'],[10,'The blessing','The boats are blessed one by one with salt and a splash.'],[14,"Fisher's token",'A small carved boat for anyone who helped on the quay.']],B:[[6.4,'The Boatwright','Splash her bow, not her deck. The deck has feelings too.'],[10.3,'The Quay clerk','Every boat counted, every hull blessed, every ledger smudged.'],[13,'A fisher','Good water this year. I can feel it in my knees.']]},
F18:{place:"the Fishers' Quay",kit:'drying_racks_dressed',keep:'Herring tag',pay:20,C:[19.0,"F18_supper","The long supper at the Quay. A seat at the table?",[["A","Sit at the long table",{"mood":4,"ribbon":true}],["B","Carry bread from the Daily Loaf to the Quay",{"bread_stock":-10,"mood":3,"rep_wardens":0}],["C","Buy a jar of salt herring for the house",{"dr":-1,"item":"herring_jar","home_buff":"keeps_10_days"}]]],T:[[6,'Herring Supper','The drying racks are dressed with bunting. Long tables on the quay.'],[19,'The long table','Everyone eats together. Herring, bread and little pickled onions.'],[21,'Herring jar','Each guest takes home a jar and a tag.']],B:[[6.5,'The Quay clerk','Forty tables, three hundred herring. Do not ask who counted.'],[19.3,'A fisher','Salt from last year, fish from this year. That is a supper.'],[20.5,'Steward Halvard Oake','To the quay, and to all who work it. Sit, eat, argue later.']]}
};
const WAGE_DR=8,PART_DR=3,CAP_DR=45,LEAN_GIFT_DR=4,MID_AGO=1.5,CARD_MS=45000;
const mkRan=key=>({key:key||'',fired:[],att:0,paid:0,chose:null,prize:0,took:0,cfired:0});
// ---------- mini-games: pure logic (the DOM overlay is in the wiring). Short, forgiving, no penalty for failing ----------
// Timing games (round dance, bell rope, two-man saw): a marker swings across a bar, each beat is a moment it crosses the middle; press Space, Enter or click near the beat.
// Race games (hod race, gorge stair race): tap to run; rivals ease off when they are far ahead, so a casual tapper is never left behind.
const MG={
 round_dance:{kind:'timing',n:8,period:.8,zone:.3,lead:.8,title:'Round dance',how:'Press Space on each step as the marker crosses the middle.'},
 bell_rope_timing:{kind:'timing',n:6,period:1,zone:.25,lead:1,title:'Bell rope',how:'Pull on the beat: press Space as the marker crosses the middle.'},
 two_man_saw:{kind:'timing',n:10,period:.7,zone:.3,lead:.8,title:'Two-man saw',how:'Your partner pulls the other handle. Press Space on each stroke.'},
 hod_race:{kind:'race',need:55,T:24,rate:[.8,.9],title:'Hod race',how:'Tap Space (or click) to run up the ladder with your hod.'},
 gorge_stair_race:{kind:'race',need:70,T:28,rate:[.82,.95],title:'Gorge stair race',how:'Tap Space (or click) to climb. Rivals ease off if you fall behind.'}};
function Timing(cfg,assist){const z=cfg.zone*(assist?1.5:1),bt=k=>cfg.lead+(k+.5)*cfg.period,hit=[];for(let k=0;k<cfg.n;k++)hit.push(0);
 return{cfg,end:bt(cfg.n-1)+cfg.period,beat:bt,hit,press(t){let best=-1,bd=1e9;for(let k=0;k<cfg.n;k++){if(hit[k])continue;const d=Math.abs(t-bt(k));if(d<=z*cfg.period&&d<bd){bd=d;best=k}}if(best>=0){hit[best]=1;return best}return-1},
  x(t){const u=(t-cfg.lead)/cfg.period+0;return 1-Math.abs((((u%2)+2)%2)-1)},score(){return hit.reduce((a,b)=>a+b,0)/cfg.n}}}
// seeded rivals: player progress is taps/need; a rival's pace is its rate times a rubber band (slower when well ahead, a touch quicker when behind)
function Race(cfg,seed){const r=cfg.rate.map((v,i)=>v*(.92+.16*hsh(seed|0,i+1,77))),P={taps:0,pos:0,riv:cfg.rate.map(()=>0),t:0,fin:cfg.rate.map(()=>null),pf:null};
 const base=cfg.need/ (cfg.T*.6);   // a rival at rate 1 would need about 60% of the time limit
 return{cfg,P,tap(){P.taps++;P.pos=Math.min(1,P.taps/cfg.need);if(P.pf==null&&P.pos>=1)P.pf=P.t},
  step(dt){P.t+=dt;P.riv.forEach((p,i)=>{if(P.fin[i]!=null)return;const gap=p-P.pos,band=gap>.15?.55:gap<-.1?1.12:1;P.riv[i]=Math.min(1,p+r[i]/(cfg.T*.6)*dt*band);if(P.riv[i]>=1)P.fin[i]=P.t})},
  done(){return P.pf!=null||P.t>=cfg.T},
  place(){let n=1;P.riv.forEach((p,i)=>{if(P.pf!=null?(P.fin[i]!=null&&P.fin[i]<P.pf):(p>P.pos))n++});return n},
  score(){const pl=this.place();return pl===1?1:pl===2?.6:.3}}}
function raceRun(id,seed,tapTimes){const R=Race(MG[id],seed),T=tapTimes.slice().sort((a,b)=>a-b);let i=0;for(let t=0;t<MG[id].T&&!R.done();t+=.05){while(i<T.length&&T[i]<=t){R.tap();i++}R.step(.05)}return{place:R.place(),score:R.score(),pos:R.P.pos}}
// ---------- choice cards ----------
const stale=x=>x.dr<0||MG[x.game]||x.win_bread||(x.win_dr&&x.dr);
function defOf(c){const o=c[3];for(let i=0;i<o.length;i++)if(!stale(o[i][2]))return i;return 0}   // the timeout default: the first option that costs nothing and needs no play
// what each option does. Money moves only through E (purse, Chest); everything the core thread must apply later lands in S.pending.
function applyFx(run,c,o,fx,after){const f=run.f,id=c[1];
 const note=(k,v)=>{S.pending.push({id,k,v,year:run.year});if(S.pending.length>40)S.pending.shift()};
 let ok=true;
 if(fx.dr<0&&!(MG[fx.game])){if(E.spend&&!E.spend(-fx.dr)){ok=false;E.toast('Not enough in the purse','The Steward waves you on, no harm done.')}}
 if(fx.hearth_fund&&E.spend)E.spend(fx.hearth_fund,'hearth');
 if(fx.vivid&&!(E.vivid?E.vivid():true)){E.toast('No Vivid reading today','Tell it another day.');fx=Object.assign({},fx,{win_dr:0})}
 for(const k in fx){if(/^rep_/.test(k)){S.rep[k]=(S.rep[k]||0)+fx[k]}else if(k==='mood')S.mood+=fx.mood;else if(k==='ribbon'&&ok)grant(run);
  else if(k==='item'||k==='win_item'){}else if(k==='bread_stock'){if(E.bread)E.bread(fx.bread_stock)}
  else if(['dr','game','win_dr','win_bread','odds','vivid','hearth_fund','copy','houses_lit','safe_crowd','sound','omen','private','result','reading_to_court','sealed','opens','dr_on_open','lamp_oil','timber','lose','hunger','stone_stock'].includes(k)){}
  else if(ok)note(k,fx[k])}
 if(fx.item&&ok)S.items.push({item:fx.item,year:run.year,id:f.id});
 if(fx.lamp_oil&&E.lampOil)E.lampOil(fx.lamp_oil);
 if(fx.sealed&&ok)S.sealed.push({sealed:fx.sealed,dr:fx.dr_on_open||0,year:run.year});
 if(fx.timber&&E.timber)E.timber(3);
 // bets: seeded, never a day number. A loaf bet wins 3 loaves, a shell bet at 3:1 wins 30 dr
 const bet=ok&&(fx.win_bread||(fx.odds&&fx.dr<0));
 if(bet){const win=hsh(S.seed,f.id.charCodeAt(2),run.year,3)<(fx.odds?1/3:.5);if(win){if(fx.win_bread&&E.bread)E.bread(fx.win_bread);if(fx.win_dr)prize(fx.win_dr);E.toast(win?'The bet comes in':'',win?'Lucky you.':'')}else E.toast('The bet does not come in','Next year.')}
 else if(fx.win_dr&&!MG[fx.game]&&ok)prize(fx.win_dr);
 if(MG[fx.game]&&ok){S.ran.took=1;E.minigame(fx.game,res=>{const sc=res.score||0;S.mgLog.push({id:fx.game,score:+sc.toFixed(2),year:run.year});if(S.mgLog.length>30)S.mgLog.shift();
   const full=sc>=.6,part=sc>=.3;if(fx.win_dr)prize(fx.win_dr*(full?1:part?.5:0));if(!fx.win_dr&&full)grant(run);if(full&&fx.win_dr)grant(run);
   if(fx.mood)S.mood+=full?0:-fx.mood+(part?2:1);   // the card already added the full mood; a gentle miss still keeps a little
   if(fx.win_item&&full)S.items.push({item:fx.win_item,year:run.year,id:f.id});
   E.toast(MG[fx.game].title,full?'Well done.'+(fx.win_dr?' '+Math.round(fx.win_dr)+' dr is yours at payday.':''):part?'A fair showing.'+(fx.win_dr?' Half the prize.':''):'Not this time. Everyone cheers anyway.');after&&after()});return}
 after&&after()}
function grant(run){const key=runKey(run);if(!S.ribbons.includes(key)){S.ribbons.push(key);const n=S.ribbons.filter(k=>k.endsWith(':'+run.year)).length;E.toast('A ribbon','You kept the '+run.f.name+' ('+n+' this year).');
 if(run.f.id==='F16'||n>=8){if(n>=8&&!S.keeps.some(k=>k.id==='F16+')){S.keeps.push({id:'F16+',name:'Ribbon-edged lantern',year:run.year});E.toast('Faithful Year','A ribbon-edged lantern for eight festivals kept.')}}}}
function prize(dr){dr=Math.round(dr);if(dr>0)S.ran.prize=Math.min(CAP_DR,(S.ran.prize||0)+dr)}
// open the card for a festival's choice; how = 'press' (key or click) or 'timeout'. Resolves once.
function openChoice(run,sc){if(!sc.C||S.ran.chose!=null||S.ran.open)return;S.ran.open=1;const c=sc.C,key=runKey(run),def=defOf(c);
 E.choice(c,(i,how)=>{if(S.ran.key!==key||S.ran.chose!=null)return;if(!(i>=0&&i<c[3].length)){i=def;how='timeout'}S.ran.open=0;S.ran.chose=i;S.choices.push({id:c[1],k:c[3][i][0],y:run.year,how});if(S.choices.length>60)S.choices.shift();
  if(how==='press')S.ran.took=1;applyFx(run,c,c[3][i],Object.assign({},c[3][i][2]),()=>{})},{def,ms:CARD_MS})}
function stepsOf(f){const sc=SCRIPT[f.id];if(!sc)return[];const o=[];
 for(const t of sc.T)o.push({h:t[0],k:'toast',a:t[1],b:t[2]});for(const b of sc.B)o.push({h:b[0],k:'bark',a:b[1],b:b[2]});
 if(sc.C)o.push({h:sc.C[0],k:'choice'});
 o.push({h:Math.min(sc.pay,Math.ceil(f.close)-1),k:'pay'});/* the clock ticks on whole hours, so the payday is the last whole hour at the latest */return o.sort((a,b)=>a.h-b.h||(a.k==='pay'?1:-1))}
const hr=h=>{h=Math.floor(h);return h+':00'};
function runKey(run){return run.f.id+':'+run.year}
function script(run,h,fresh,vari){const f=run.f,sc=SCRIPT[f.id];if(!sc)return;const key=runKey(run);
 if(S.ran.key!==key)S.ran=mkRan(key);
 if(fresh){E.decor&&E.decor(true,sc.kit,f.id,sc.place);
  E.toast(f.name,(vari==='torrent'?'The Torrent wets the plaza but the town gathers anyway. ':vari==='still'?'The water is held still today. ':'')+'Meet at '+sc.place+'.');
  if(sc.omenKey||sc.ritual)E.omen(sc.omenKey||'seer.ritual',f.id);
  if(f.id==='F01'&&S.sealed.length){for(const s of S.sealed.splice(0)){E.toast('Your sealed reading opens','Sealed last Last Bell: '+(s.sealed==='player_vivid'?'your own Vivid reading':'the reading of your best day')+'.');prize(s.dr)}}}
 const st=stepsOf(f);
 st.forEach((s,i)=>{if(S.ran.fired.includes(i)||h<s.h)return;S.ran.fired.push(i);
  if(s.k==='pay'){payOut(run,sc);return}
  if(s.k==='choice'){S.ran.cfired=1;openChoice(run,sc);return}
  if(h-s.h>MID_AGO)return;
  if(s.k==='toast')E.toast(s.a,s.b);else E.bark(s.a,s.b)});
 if(S.ran.cfired&&S.ran.chose==null&&!S.ran.open)openChoice(run,sc);   // a resume mid-day brings the card back
 // ribbon: at least one game hour inside the festival window near its place
 if(E.near&&E.near(f.id)){S.ran.att++;if(S.ran.att>=2)grant(run)}}
// Crown wage and the player's gift come out of the Crown Chest (never minted). The gift is what the player earned today: prizes from the games and bets, plus a small thank-you (PART_DR) for taking part. Capped at CAP_DR.
// A thin Chest means a Lean Festival: no extra wage and the gift is capped at LEAN_GIFT_DR.
function payOut(run,sc){if(S.ran.paid)return;S.ran.paid=1;if(E.endUi)E.endUi();
 const took=S.ran.took||S.ribbons.includes(runKey(run)),gift=Math.min(CAP_DR,(S.ran.prize||0)+(took?PART_DR:0));
 const r=E.pay?E.pay({wageDr:WAGE_DR,giftDr:gift,leanDr:Math.min(LEAN_GIFT_DR,gift),id:run.f.id}):{wage:0,gift:0,lean:0};
 if(took&&!S.keeps.some(k=>k.id===run.f.id)){S.keeps.push({id:run.f.id,name:sc.keep,year:run.year});E.toast('Keepsake',sc.keep+(r.gift?'. '+r.gift+' dr in your purse':''))}
 else if(r.gift)E.toast('Festival gift',r.gift+' dr in your purse');
 else if(!took)E.toast('The day was yours to watch','Next time, take a turn: there is a keepsake for those who do.');
 if(r.lean)E.toast('A Lean Festival','The Chest is thin: bread and lamps only, and a smaller gift.');
 S.paidLog.push({id:run.f.id,year:run.year,wage:r.wage||0,gift:r.gift||0});if(S.paidLog.length>40)S.paidLog.shift()}
function next(n,k){const o=[];const year=Math.floor(n/YEAR);for(const y of[year,year+1]){for(const e of yearPlan(y)){if(y*YEAR+e.n>=n)o.push({id:e.f.id,name:e.f.name,day:y*YEAR+e.n,month:MON[e.f.m],mode:e.f.mode,ready:readyFor(e.f)})}}return o.sort((a,b)=>a.day-b.day).slice(0,k||3)}
// ---- save section 'festivals': what was held (so none repeats after a resume), today's open festival and which steps already fired, ribbons, keepsakes, the ground wetness ----
function save(){return{v:1,held:[...S.held],count:U.count,cur:U.open&&U.cur?Object.assign({},U.cur):null,ran:{key:S.ran.key,fired:S.ran.fired.slice(),att:S.ran.att,paid:S.ran.paid,chose:S.ran.chose,prize:S.ran.prize,took:S.ran.took,cfired:S.ran.cfired},rep:Object.assign({},S.rep),mood:S.mood,items:S.items.slice(),sealed:S.sealed.slice(),pending:S.pending.slice(),choices:S.choices.slice(),mg:S.mgLog.slice(),ribbons:S.ribbons.slice(),keeps:S.keeps.map(k=>Object.assign({},k)),paid:S.paidLog.slice(),wet:S.wetGet?+(+S.wetGet()).toFixed(3):0}}
function load(d){S.held.clear();S.ribbons=[];S.keeps=[];S.paidLog=[];S.rep={};S.mood=0;S.items=[];S.sealed=[];S.pending=[];S.choices=[];S.mgLog=[];S.ran=mkRan();U.cur=null;U.open=false;U.on=false;
 if(!d)return;for(const e of d.held||[])S.held.set(e[0],e[1]);U.count=d.count|0;S.ribbons=(d.ribbons||[]).slice();S.keeps=(d.keeps||[]).map(k=>Object.assign({},k));S.paidLog=(d.paid||[]).slice();
 S.rep=Object.assign({},d.rep);S.mood=d.mood|0;S.items=(d.items||[]).slice();S.sealed=(d.sealed||[]).slice();S.pending=(d.pending||[]).slice();S.choices=(d.choices||[]).slice();S.mgLog=(d.mg||[]).slice();
 if(d.ran)S.ran=Object.assign(mkRan(d.ran.key),{fired:(d.ran.fired||[]).slice(),att:d.ran.att|0,paid:d.ran.paid|0,chose:d.ran.chose==null?null:d.ran.chose|0,prize:d.ran.prize|0,took:d.ran.took|0,cfired:d.ran.cfired|0});
 if(d.cur&&FEAST.find(x=>x.id===d.cur.id)){U.cur=d.cur;U.open=true;const f=FEAST.find(x=>x.id===d.cur.id);U.on=f.work<C.TAKES;U.mode=f.mode;U.workRate=f.work}   // resume inside a festival: hourly() carries it on without re-firing the start
 if(S.wetSet&&d.wet!=null)S.wetSet(d.wet)}
function init(seed,opts){S.seed=seed|0;S.held.clear();S.last=null;S.ran=mkRan();S.ribbons=[];S.keeps=[];S.paidLog=[];S.rep={};S.mood=0;S.items=[];S.sealed=[];S.pending=[];S.choices=[];S.mgLog=[];E.out.length=0;Object.assign(S,opts||{});Object.assign(U,{on:false,open:false,cur:null,workRate:1,visitors:1,crowd:1,count:0})}
const API={FEAST,C,S,U,E,SCRIPT,MG,Timing,Race,raceRun,defOf,MON,SEASON,hsh,dateOf,yearPlan,onDay,hourly,next,init,save,load,stepsOf,readyFor,tick(day,dayF){return hourly(day-1+C.YEAR0,(dayF||0)*24)}};
return API})();
if(typeof module!=='undefined')module.exports=FS;
// ---- game wiring (browser only, when inlined in the game closure) ----
if(typeof OORT!=='undefined'&&typeof lots!=='undefined'&&typeof agents!=='undefined'){
 const kind=k=>lots.some(l=>l.done&&l.kind===k);
 const HAS={bazaar:()=>typeof BZ!=='undefined'&&!!BZ.floor,windmill:()=>kind('windmill')||typeof MILL!=='undefined',castle:()=>kind('castle'),sawpit:()=>typeof SP!=='undefined',
  river:()=>true,quay:()=>kind('quay')||(typeof FI!=='undefined'&&!!FI.quay),wardens:()=>agents.some(a=>a.cls==='warden'),temple:()=>kind('temple'),archive:()=>kind('library')||kind('archive'),stillpool:()=>true};
 FS.init(typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,{
  has:k=>{try{return HAS[k]?HAS[k]():true}catch(e){return true}},pop:()=>agents.filter(a=>!a.kid).length,
  flow:()=>{try{return(OORT.gauge&&OORT.gauge.flow&&OORT.gauge.flow())||'steady'}catch(e){return'steady'}},
  rain:()=>(OORT.weather&&OORT.weather.rain)||0,
  log:(f,t,u)=>{if(typeof log==='function')log(`Day ${day}: ${f.name}. ${u.variant==='torrent'?'The Torrent wets the plaza but the town gathers anyway.':'Bunting goes up and the town gathers.'}`)}});
 OORT.festival=FS.U;OORT.festivalApi=FS;
 // ---- effects: toast, barks, decor, Crown wage and gifts, ribbons, Named Omens ----
 const E=FS.E;
 E.toast=(a,b)=>{try{if(typeof fxToast==='function')fxToast(a,b);else if(typeof log==='function')log(a+(b?'. '+b:''))}catch(e){}};
 E.bark=(who,line)=>{try{const a=agents.find(x=>x.name===who||(x.name&&who.indexOf(x.name)===0));const near=!a||(typeof PL!=='undefined'&&Math.hypot(a.x-PL.x,a.z-PL.z)<90);if(typeof log==='function')log(`<b>${who}</b>: "${line}"`);if(near&&a&&typeof fxToast==='function'&&Math.hypot(a.x-PL.x,a.z-PL.z)<30)fxToast(who,line)}catch(e){}};
 E.omen=(key,id)=>{try{if(key==='seer.ritual')OORT.emit('seer.ritual',{id});else if(typeof DIV!=='undefined'&&DIV.named&&DIV.named.arm)DIV.named.arm(key,0)}catch(e){}};   // divine2 also hears festival.start {id:'F13'}
 E.pay=o=>{const r={wage:0,gift:0,lean:0};try{if(typeof EC==='undefined'||!EC||!EC.chest||!EC.player)return r;
   const pr=typeof ecPayroll==='function'?ecPayroll()*DR:0,cover=pr>0?EC.chest.v/pr:99,scale=Math.min(1,cover/6);
   if(cover<3){r.lean=1;r.gift=pay(EC.chest,EC.player,o.leanDr*DR,'Festival gift')/DR;return r}
   for(const a of agents){if(a.kid)continue;const t=pay(EC.chest,a,Math.round(o.wageDr*DR*scale*(EC.wi||1)),'');r.wage+=t/DR}
   r.gift=pay(EC.chest,EC.player,o.giftDr*DR,'Festival gift')/DR}catch(e){}return r};
 E.near=id=>{try{const D=DEC.at;return typeof PL!=='undefined'&&Math.hypot(PL.x-D.x,PL.z-D.z)<60}catch(e){return false}};
 // ---- purse and stock effects for the choices (all through the existing economy functions) ----
 E.spend=(dr,to)=>{try{if(typeof EC==='undefined'||!EC.player||EC.player.v<dr*DR)return false;pay(EC.player,to==='hearth'?EC.hearth:EC.chest,dr*DR,'Festival');return true}catch(e){return false}};
 E.bread=n=>{try{if(typeof ST!=='undefined'&&ST.bread!=null)ST.bread=Math.max(0,ST.bread+n)}catch(e){}};
 E.vivid=()=>{try{const r=DIV.S.read,x=r[r.length-1];return !!x&&x.pips>=4&&x.day===(OORT.clock&&OORT.clock.day!=null?OORT.clock.day:day)}catch(e){return false}};
 E.lampOil=n=>{try{if(typeof ST!=='undefined'&&ST.oil!=null)ST.oil=Math.max(0,ST.oil+n)}catch(e){}};
 // ---- the card: bottom of the screen, not modal (the day keeps running), keys 1 to 3 or a click, a thin timer bar, default option on timeout or when the festival ends ----
 const UI={card:null,game:null,css:0};
 const css=()=>{if(UI.css||typeof document==='undefined')return;UI.css=1;const s=document.createElement('style');s.textContent='#festcard{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);width:min(560px,94vw);background:rgba(14,22,32,.95);color:#e8e4d4;border:1px solid #c8a24a;border-radius:10px;padding:12px 16px 10px;font:15px/1.4 Georgia,serif;z-index:55;box-shadow:0 6px 30px #0008}#festcard h4{margin:0 0 2px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#c8a24a;font-weight:normal}#festcard p{margin:0 0 8px}#festcard button,#festgame button{display:block;width:100%;text-align:left;font:inherit;color:#e8e4d4;background:#1d3445;border:1px solid #5aa2c4;border-radius:6px;padding:7px 10px;margin:4px 0;cursor:pointer}#festcard button:hover,#festcard button:focus-visible,#festgame button:hover,#festgame button:focus-visible{background:#2a5a70;outline:2px solid #c8a24a}#festcard kbd{display:inline-block;min-width:1.4em;text-align:center;margin-right:8px;padding:0 4px;border:1px solid #9fd8e8;border-radius:4px;font:13px monospace;color:#9fd8e8}#festcard .tm{height:3px;background:#2a3a4a;border-radius:2px;margin-top:8px;overflow:hidden}#festcard .tm i{display:block;height:100%;background:#c8a24a;width:100%}#festcard .sm{font-size:12px;opacity:.65;margin-top:4px}#festgame{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);width:min(520px,94vw);background:rgba(14,22,32,.96);color:#e8e4d4;border:1px solid #c8a24a;border-radius:10px;padding:16px 18px;font:15px/1.45 Georgia,serif;z-index:62;box-shadow:0 8px 40px #000a}#festgame h3{margin:0 0 4px;color:#c8a24a;font-size:19px}#festgame .tr{position:relative;height:34px;background:#1a2a38;border:1px solid #5aa2c4;border-radius:6px;margin:12px 0}#festgame .zn{position:absolute;top:0;bottom:0;background:rgba(200,162,74,.35);border-left:1px solid #c8a24a;border-right:1px solid #c8a24a}#festgame .mk{position:absolute;top:2px;bottom:2px;width:10px;margin-left:-5px;background:#9fd8e8;border-radius:3px}#festgame .ln{position:relative;height:18px;background:#1a2a38;border-radius:4px;margin:6px 0;overflow:hidden}#festgame .ln i{position:absolute;left:0;top:0;bottom:0;background:#5aa2c4}#festgame .ln.me i{background:#c8a24a}#festgame .fb{min-height:1.4em;color:#9fd8e8}';document.head.appendChild(s)};
 const closeCard=how=>{const C=UI.card;if(!C)return;UI.card=null;clearTimeout(C.to);cancelAnimationFrame(C.raf);window.removeEventListener('keydown',C.key,true);C.el.remove();C.cb(C.pick,how)};
 E.choice=(c,cb,o)=>{if(typeof document==='undefined'){cb(o.def,'timeout');return}css();if(UI.card)closeCard('timeout');
  const el=document.createElement('div');el.id='festcard';el.setAttribute('role','dialog');el.setAttribute('aria-label',c[2]);el.setAttribute('aria-live','polite');
  el.innerHTML='<h4>'+FS.FEAST.find(x=>x.id===(c[1].split('_')[0])).name+'</h4><p>'+c[2]+'</p>'+c[3].map((x,i)=>'<button type="button" data-i="'+i+'" aria-keyshortcuts="'+(i+1)+'"><kbd>'+(i+1)+'</kbd>'+x[1]+(i===o.def?' <span style="opacity:.55">(default)</span>':'')+'</button>').join('')+'<div class="tm"><i></i></div><div class="sm">Press 1, 2 or 3, or click. If you do nothing the default is chosen.</div>';
  const C=UI.card={el,cb,pick:o.def,t0:performance.now(),ms:o.ms};
  const choose=i=>{C.pick=i;closeCard('press')};
  el.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b)choose(+b.dataset.i)});
  C.key=e=>{const k=e.key,i=k>='1'&&k<='9'?+k-1:-1;if(i>=0&&i<c[3].length&&!/INPUT|TEXTAREA|SELECT/.test((e.target&&e.target.tagName)||'')){e.preventDefault();e.stopImmediatePropagation();choose(i)}};
  window.addEventListener('keydown',C.key,true);document.body.appendChild(el);
  const bar=el.querySelector('.tm i'),tick=()=>{if(UI.card!==C)return;const r=1-(performance.now()-C.t0)/C.ms;bar.style.width=Math.max(0,r*100)+'%';C.raf=requestAnimationFrame(tick)};tick();
  C.to=setTimeout(()=>closeCard('timeout'),o.ms)};
 // ---- mini-games: a small overlay, Space, Enter or click; Esc skips with no penalty ----
 const endGame=res=>{const G=UI.game;if(!G)return;UI.game=null;cancelAnimationFrame(G.raf);window.removeEventListener('keydown',G.key,true);G.el.remove();G.cb(res)};
 E.minigame=(id,cb)=>{if(typeof document==='undefined'){cb({id,score:.6});return}css();if(UI.game)endGame({id,score:0});
  const cfg=FS.MG[id],el=document.createElement('div');el.id='festgame';el.setAttribute('role','dialog');el.setAttribute('aria-label',cfg.title);
  const assist=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches,G=UI.game={el,cb,done:0};
  let T=null,R=null,t0=performance.now()+1500,last=performance.now(),stage=0;
  const head='<h3>'+cfg.title+'</h3><div>'+cfg.how+' <span style="opacity:.65">Esc to skip, no penalty.</span></div>';
  if(cfg.kind==='timing'){T=FS.Timing(cfg,assist);el.innerHTML=head+'<div class="tr"><div class="zn" style="left:'+(50-cfg.zone*(assist?1.5:1)*50)+'%;width:'+(cfg.zone*(assist?1.5:1)*100)+'%"></div><div class="mk"></div></div><div class="fb" aria-live="polite">Get ready...</div><button type="button" class="go">Press</button>'}
  else{R=FS.Race(cfg,(FS.S.seed|0)+id.length);el.innerHTML=head+'<div class="ln me"><i></i></div><div class="ln"><i></i></div><div class="ln"><i></i></div><div class="fb" aria-live="polite">Get ready...</div><button type="button" class="go">Tap</button>'}
  const fb=el.querySelector('.fb'),mk=el.querySelector('.mk'),ln=[...el.querySelectorAll('.ln i')];
  const hit=()=>{const t=(performance.now()-t0)/1000;if(t<0)return;if(T){const k=T.press(t);fb.textContent=k>=0?'Good!':'Not quite, keep the beat.';}else if(R&&!R.done())R.tap()};
  G.key=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();hit()}else if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();endGame({id,score:0,skipped:1})}};
  window.addEventListener('keydown',G.key,true);el.querySelector('.go').addEventListener('click',hit);el.addEventListener('pointerdown',e=>{if(!(e.target.closest&&e.target.closest('.go')))hit()});
  document.body.appendChild(el);
  const loop=()=>{if(UI.game!==G)return;const now=performance.now(),t=(now-t0)/1000,dt=Math.min(.1,(now-last)/1000);last=now;
   if(T){if(t>=0&&mk)mk.style.left=T.x(t)*100+'%';if(t>0&&fb.textContent==='Get ready...')fb.textContent='Now!';if(t>T.end+.3){const s=T.score();fb.textContent=Math.round(s*T.cfg.n)+' of '+T.cfg.n+' on the beat.';G.done=1;setTimeout(()=>endGame({id,score:s}),900);return}}
   else if(t>=0){R.step(dt);ln[0].style.width=R.P.pos*100+'%';ln[1].style.width=R.P.riv[0]*100+'%';ln[2].style.width=R.P.riv[1]*100+'%';if(fb.textContent==='Get ready...')fb.textContent='Go!';
    if(R.done()){const s=R.score();fb.textContent='You came '+['first','second','third'][R.place()-1]+'.';G.done=1;setTimeout(()=>endGame({id,score:s,place:R.place()}),900);return}}
   G.raf=requestAnimationFrame(loop)};G.raf=requestAnimationFrame(loop)};
 E.endUi=()=>{if(UI.card)closeCard('timeout');if(UI.game)endGame({id:'x',score:0,skipped:1})};
 // decor: bunting poles and lamps in a ring (original procedural geometry, one mesh), at the plaza, or at the quay for the quay festivals
 const DEC={g:null,at:{x:0,z:-66}};
 const KITC={F01:0x4a78c8,F02:0xcfc8b8,F03:0xffc060,F04:0xe8d29a,F05:0xdfe8f2,F06:0xb08a5a,F07:0xa8d8e8,F08:0x6fae5a,F09:0xc8d4e0,F10:0xd0503c,F11:0xffb84c,F12:0x4a6cc8,F13:0x5aa2c4,F14:0xe08a3c,F15:0xf0e0a0,F16:0x7a68a8,F17:0x4a9ab8,F18:0xd8a070};
 FS.E.decor=(on,kit,id,at)=>{try{
   if(typeof THREE==='undefined'||typeof scene==='undefined')return;
   if(DEC.g){scene.remove(DEC.g);DEC.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});DEC.g=null}
   if(!on)return;
   const quay=/Quay/.test(at||'')&&typeof FI!=='undefined'&&FI.pad&&FI.pad.position,P=quay?{x:FI.pad.position.x,z:FI.pad.position.z}:(typeof BZC!=='undefined'?BZC:{x:0,z:-66});DEC.at=P;
   const R=quay?9:14,N=quay?6:10,col=new THREE.Color(KITC[id]||0xffc060),col2=new THREE.Color(0xf2ead8),g=new THREE.Group(),pos=[],cl=[],H=3.6;
   const post=[],ptop=[];for(let i=0;i<N;i++){const a=i/N*Math.PI*2+FS.hsh(FS.S.seed,id.charCodeAt(2),i)*.2,x=P.x+Math.cos(a)*R,z=P.z+Math.sin(a)*R;ptop.push([x,hAt(x,z)+H,z]);post.push([x,hAt(x,z),z,x,hAt(x,z)+H,z])}
   const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(post.flat(),3));g.add(new THREE.LineSegments(pg,new THREE.LineBasicMaterial({color:0x6a4a2a})));
   // bunting: a sagging line between neighbouring poles with a small flag every 0.9 m
   for(let i=0;i<N;i++){const A=ptop[i],B=ptop[(i+1)%N],len=Math.hypot(B[0]-A[0],B[2]-A[2]),k=Math.max(3,Math.round(len/.9));
    for(let j=0;j<k;j++){const u=(j+.5)/k,x=A[0]+(B[0]-A[0])*u,z=A[2]+(B[2]-A[2])*u,y=A[1]+(B[1]-A[1])*u-Math.sin(Math.PI*u)*.9,c=(j+i)%2?col:col2;
     pos.push(x-.2,y,z,x+.2,y,z,x,y-.45,z);for(let q=0;q<3;q++)cl.push(c.r,c.g,c.b)}}
   const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));bg.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));
   g.add(new THREE.Mesh(bg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
   const lp=[];for(const t of ptop)lp.push(t[0],t[1]+.25,t[2]);const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));
   g.add(new THREE.Points(lg,new THREE.PointsMaterial({color:0xffd890,size:.6,fog:false})));
   scene.add(g);DEC.g=g}catch(e){}};
 // ---- save section ----
 FS.S.wetGet=()=>OORT.weather&&OORT.weather.wet||0;FS.S.wetSet=v=>{if(OORT.weather)OORT.weather.wet=Math.max(0,Math.min(1,+v||0))};
 if(OORT.save&&OORT.save.register)OORT.save.register('festivals',{version:1,order:63,save:()=>FS.save(),load:d=>{FS.load(d);if(FS.U.open&&FS.U.cur){const sc=FS.SCRIPT[FS.U.cur.id];if(sc&&FS.E.decor)FS.E.decor(true,sc.kit,FS.U.cur.id,sc.place)}}});
 let _h=-1;OORT.on('hour','festivals',()=>{const C=OORT.clock,d=C?C.day:day,f=C?(C.dayF!=null?C.dayF:(C.hour||0)/24):dayF,h=Math.floor(f*24);if(h===_h)return;_h=h;const was=FS.U.open;FS.tick(d,h/24);if(was!==FS.U.open){const id=FS.U.open&&FS.U.cur?FS.U.cur.id:FS.S.last&&FS.S.last.id;OORT.emit(FS.U.open?'festival.start':'festival.end',Object.assign({},FS.U,{id}))}},{order:60});
 if(OORT.sub)OORT.sub('save.resumed',()=>{_h=-1});
}
