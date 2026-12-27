// journal.js: the player's own diary, written automatically in the first person.
// The voice follows the town's standing (six tiers from reputation.js), so the same kind of day reads differently
// as the town warms or cools. Each entry is written once, in the voice of that moment, and kept as written.
// Towns also remember gentle choices for years (remember/remembered): weights fade very slowly, a few percent per decade of play.
// Seeded only: hash(seed, key, salt). No unseeded random calls, no day numbers (dawn() is the only clock). Node-testable. Writing has no dashes.
const JOURNAL=(function(){
'use strict';
const VER=1;
const CFG={on:1,max:150,perKindPerDay:1,memoMax:60,fade:.9995,aside:1/9,cut:.02};
// fade .9995 per dawn: half-life about 1,390 days (several years of play). A weight of 1 is a strong memory, .02 is forgotten.
const VOICES=['Shunned','Wary','Newcomer','Welcome','Trusted','Beloved'];
// where a background's place names point. The Tower and quarry are only words here, never checks.
const PLACE={plain:'the lane',quarrier:'the quarry',ferry:'the quay',seer:'the Tower',drover:'the Far Road',clerk:'the tithe table'};
// a dry aside, rare and character-driven. Only for the warmer voices, and only sometimes.
const ASIDE={quarrier:'The rock says hello.',ferry:'The river kept that joke to itself.',seer:'The sky, for once, agreed.',drover:'The mule would disagree.',clerk:'I have written that down, of course.'};
// the kinds the journal writes, with one line per voice. Slots: {name} {place} {tier}.
const TPL={
 house:{
  Shunned:'A house went up in {place}. Nobody said thank you. I did not expect them to.',
  Wary:'Another house finished in {place}. I will see who moves in and what they say.',
  Newcomer:'A house is finished in {place}. The first one I have seen all the way through.',
  Welcome:'A house finished in {place} today. I watched people come to look, and a few of them smiled.',
  Trusted:'We finished a house in {place}. The family already has bread on the table.',
  Beloved:'A house is done in {place}, and someone\'s child will sleep under it tonight. I am glad of that.'},
 tier:{
  Shunned:'The town\'s opinion of me has sunk to {tier}. I am keeping my head down.',
  Wary:'The lane calls me {tier} now. I will earn it back slowly, or not at all.',
  Newcomer:'People here call me {tier} now. I am still learning what that means.',
  Welcome:'The lane has moved me up to {tier}. I did not expect a kindness like that.',
  Trusted:'I am {tier} in this town. I want to keep it that way.',
  Beloved:'They call me {tier}. I do not know how to hold that kind of trust, so I hold it carefully.'},
 bond:{
  Shunned:'{name} spoke to me as if I might bite. Still, they spoke.',
  Wary:'{name} and I are something now, though I would not call it friendship yet.',
  Newcomer:'{name} is becoming a friend. I write it down so I do not forget how it started.',
  Welcome:'{name} and I understand each other now. It is a small thing and a large one.',
  Trusted:'{name} would stand by me, and I would stand by them.',
  Beloved:'{name} is one of the people I would walk into the sea for, and I hope they know it.'},
 rename:{
  Shunned:'I gave {name} a new name. Nobody asked me to, and nobody thanked me.',
  Wary:'I renamed {name}. Names are easy to give and hard to take back.',
  Newcomer:'I gave {name} a name of my own. It feels strange to name a place I did not found.',
  Welcome:'I named {name} today. The lane seems to like it.',
  Trusted:'I named {name}, and the town has taken it up. That is how a place starts to feel like home.',
  Beloved:'We named {name} together, and I will remember the sound of it for the rest of my life.'},
 demolish:{
  Shunned:'I pulled down a building in {place}. The bricks went to others. The people did not.',
  Wary:'A building came down in {place}. I got back most of the brick and none of the goodwill.',
  Newcomer:'I tore down a building in {place}. The stone was still good, so it will be used again.',
  Welcome:'I took down an old building in {place}, and the stone went into new walls.',
  Trusted:'We took down the old shed in {place} and reused every stone. Nobody lost a home.',
  Beloved:'We cleared {place} with care, and every usable brick is going somewhere warm.'},
 rescue:{
  Shunned:'I pulled someone out of the water. They looked at me as though I had done it for a reason.',
  Wary:'I got {name} out of trouble. I will not be thanked for it, but I am glad.',
  Newcomer:'I helped {name} when they were in trouble. It was the right thing, and it was frightening.',
  Welcome:'I brought {name} back from a bad place. They held my hand for a long time.',
  Trusted:'I pulled {name} back from the edge. The town talks about it, and I am proud of it.',
  Beloved:'{name} is alive because I went after them. I will not forget how light they felt in my arms.'},
 raid:{
  Shunned:'Raiders came to {place}. Some townsfolk blamed me for not stopping them sooner.',
  Wary:'The raid passed. I kept the wall standing, but I know who was angry about the cost.',
  Newcomer:'Raiders came to {place} and went away. My first fight here. I did not like it.',
  Welcome:'We held {place} against the raid. Everyone tells the story, and I am in it.',
  Trusted:'We stood together in {place} when the raiders came, and we held the wall.',
  Beloved:'The raid is over and nobody in {place} was lost. I keep counting them in my head.'},
 death:{
  Shunned:'{name} died this week. The lane will remember them better than it remembers me.',
  Wary:'{name} is gone. Their memorial is by the path, and I will not forget what I could have done.',
  Newcomer:'{name} died. I did not know them well, and I am sorry I did not.',
  Welcome:'{name} is gone, and the lane is quieter. We put up a small stone for them.',
  Trusted:'We buried {name} with bread and song. They were one of us, and I will keep their name.',
  Beloved:'{name} has gone. I think of them at the table, where they always sat, and I will tell their story to the children.'},
 magic:{
  Shunned:'The Seers showed me the blue flame over the Tower. It was real, and I wish it had not been me who saw it.',
  Wary:'A Seer read the sky for us. The blue flame was there, and it was real. I have written it down so I will not doubt it later.',
  Newcomer:'The Seers read the sky. I saw the blue flame over the Tower with my own eyes, and it was real.',
  Welcome:'The Seers read the sky for the town. The blue flame stood over the Tower, and it was real. I am glad I was there.',
  Trusted:'We saw the Seers\' blue flame over the Tower, and the reading came true the way they said it would.',
  Beloved:'The blue flame rose over the Tower, plain as day. The Seers spoke true, and I felt the whole town hold its breath.'},
 gift:{
  Shunned:'I gave {name} bread. They took it without a word, and that is fair.',
  Wary:'I gave {name} a gift. I want nothing back, and I do not expect it.',
  Newcomer:'{name} took a gift from me today. I think it was the first kindness I have given here.',
  Welcome:'I gave {name} a small gift, and they gave me a smile. It was worth more.',
  Trusted:'I left a gift for {name}. They will know it came from the lane.',
  Beloved:'I gave {name} what I had, and they gave it back to the town. That is how we live here.'},
 // a chapter of the main story: the words come with the event and are the same in every voice
 chapter:{Shunned:'{text}',Wary:'{text}',Newcomer:'{text}',Welcome:'{text}',Trusted:'{text}',Beloved:'{text}'}
};
// the events that write an entry when a module emits them. Core may rename the events; map them here.
const EVT={'rep.tier':'tier','bond.up':'bond','name.set':'rename','demolish.done':'demolish','raid.end':'raid','death':'death','seer.reading':'magic','house.done':'house','gift':'gift','story.deed':'rescue'};
// towns remember gentle choices: key -> a plain first-person line, written once. Weight is 0..1 and fades slowly.
const MEMO={bread_free:'I gave bread to a family that could not pay.',stray:'I let the stray dog keep to the lane.',fair_wage:'I paid the workers in full when the harvest was poor.',quiet_word:'I settled a quarrel with a quiet word, not a fine.',kept_tree:'I left the old tree standing on the lane.',shared_well:'I opened the well to everyone during the dry weeks.'};
const S={entries:[],n:0,today:{},memo:{},ctx:null,seed:20261127};
const strH=s=>{s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const hsh=(...a)=>{let h=2166136261;for(const x of a){h^=typeof x==='string'?strH(x):x|0;h=Math.imul(h^h>>>15,2246822519);h^=h>>>13}h=Math.imul(h^h>>>16,3266489917);h^=h>>>15;return(h>>>0)/4294967296};
const seed=()=>S.ctx&&S.ctx.seed?S.ctx.seed():S.seed;
const voiceOf=()=>{const t=S.ctx&&S.ctx.tier?S.ctx.tier():'Newcomer';return VOICES.includes(t)?t:'Newcomer'};
const bgOf=()=>{const b=S.ctx&&S.ctx.bg?S.ctx.bg():'plain';return PLACE[b]!=null?b:'plain'};
function fill(s,f,v,bg){return s.replace(/\{text\}/g,()=>f.text?String(f.text):'I will remember today.').replace(/\{name\}/g,f.name?String(f.name):'a neighbour').replace(/\{place\}/g,f.place?String(f.place):PLACE[bg]).replace(/\{tier\}/g,f.tier?String(f.tier):v)}
// write one entry in the voice of this moment. Returns the entry, or null when capped for the day or unknown.
function note(kind,f){if(!CFG.on||!TPL[kind])return null;f=f||{};
 const t=S.today[kind]||0;if(t>=CFG.perKindPerDay)return null;S.today[kind]=t+1;
 const v=voiceOf(),bg=bgOf(),key=String(f.name||f.key||kind);
 let text=fill(TPL[kind][v],f,v,bg);
 if(ASIDE[bg]&&kind!=='chapter'&&v!=='Shunned'&&v!=='Wary'&&hsh(seed(),key,'aside',S.n)<CFG.aside)text+=' '+ASIDE[bg];
 const e={n:++S.n,k:kind,v,bg,t:text,at:S.ctx&&S.ctx.when?String(S.ctx.when()||''):''};
 S.entries.push(e);if(S.entries.length>CFG.max)S.entries.shift();
 return e}
// events from other modules, in the same shape as OORT.emit(type, data). Unknown events are ignored.
function hear(evt,d){const k=EVT[evt];if(!k)return null;d=d||{};
 if(evt==='rep.tier')return note(k,{tier:d.to});
 if(evt==='bond.up')return note(k,{name:d.name||d.key});
 if(evt==='name.set')return note(k,{name:d.name});
 if(evt==='story.deed'&&d.kind!=='rescuer')return null;
 return note(k,{name:d.name||d.key,place:d.place})}
// towns remember gentle choices. Weight 0..1, a second remember adds (capped at 1).
function remember(key,w){if(!MEMO[key])return 0;const cur=S.memo[key]||0;const add=w==null?1:Math.max(0,Math.min(1,+w));if(!add)return cur;
 if(!(key in S.memo)&&Object.keys(S.memo).length>=CFG.memoMax)return 0;S.memo[key]=Math.min(1,cur+add);return S.memo[key]}
function remembered(key){return S.memo[key]||0}
// the choices the town still holds on to, strongest first, as plain first-person sentences
function recall(n){return Object.keys(S.memo).filter(k=>S.memo[k]>=CFG.cut&&MEMO[k]).sort((a,b)=>S.memo[b]-S.memo[a]).slice(0,n==null?3:n).map(k=>({key:k,w:+S.memo[k].toFixed(3),text:MEMO[k]}))}
// dawn: daily caps reset and memory fades. No day numbers: this is the only clock.
function dawn(){S.today={};for(const k of Object.keys(S.memo)){S.memo[k]*=CFG.fade;if(S.memo[k]<CFG.cut)delete S.memo[k]}}
// newest first, for the ledger page
function rows(n){return S.entries.slice(-(n==null?20:n)).reverse().map(e=>({at:e.at,t:e.t}))}
// ---------- save, migrate ----------
// section 'journal' v1: {v, n, entries, memo}. No section (old games) loads with an empty diary.
function save(){return{v:VER,n:S.n,entries:S.entries.slice(-CFG.max),memo:Object.assign({},S.memo)}}
const MIGRATE={0:()=>({v:1,n:0,entries:[],memo:{}})};
function load(d,ver){S.entries.length=0;S.today={};S.memo={};S.n=0;
 if(d==null||typeof d!=='object'){return}
 if(ver===0)d=MIGRATE[0](d);
 S.n=isFinite(d.n)?Math.max(0,Math.floor(d.n)):0;
 for(const e of Array.isArray(d.entries)?d.entries.slice(-CFG.max):[]){
  if(!e||!TPL[e.k]||!VOICES.includes(e.v)||typeof e.t!=='string'||e.t.length>400)continue;
  S.entries.push({n:isFinite(e.n)?+e.n:0,k:e.k,v:e.v,bg:PLACE[e.bg]!=null?e.bg:'plain',t:e.t,at:typeof e.at==='string'?e.at.slice(0,40):''})}
 if(d.memo&&typeof d.memo==='object')for(const k of Object.keys(d.memo).slice(0,CFG.memoMax))if(MEMO[k]&&isFinite(d.memo[k]))S.memo[k]=Math.max(0,Math.min(1,+d.memo[k]))}
function install(ctx){S.ctx=ctx;return JOURNAL}
function reset(){S.entries.length=0;S.n=0;S.today={};S.memo={}}
const JOURNAL={VER,CFG,VOICES,TPL,MEMO,EVT,PLACE,note,hear,remember,remembered,recall,dawn,rows,save,load,migrate:MIGRATE,install,reset,hsh,get count(){return S.entries.length},get entries(){return S.entries}};
if(typeof module!=='undefined'&&module.exports)module.exports=JOURNAL;
return JOURNAL})();
