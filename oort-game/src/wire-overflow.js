// wire-overflow.js: overflow housing (Forest, 27 Nov). When the town is crowded or poor, people who can't get a room in town
// take a bed in a Tidewrack shack instead of the town turning them away, so poverty shows. Recomputed each dawn from the
// game state (houses, people, coin, shacks), so nothing extra is saved. No day numbers.
const OV={beds:{S1:2,S2:3,S10:6},list:[],room:0,want:0,poorDR:2,logged:new Set};
function ovShacks(){if(typeof SHANTY==='undefined'||!SHANTY.shacks)return[];return SHANTY.shacks.filter(k=>OV.beds[k.t]&&k.stage>=k.doneDawns)}
function ovRoom(){let n=0;for(const k of ovShacks())n+=OV.beds[k.t];return n}
function ovTownBeds(){return lots.filter(l=>l.done&&l.kind==='hall').length*6}
const ovCoin=a=>typeof a.coin==='number'?a.coin:1e9;
// pick who lives in the cove: first the overflow (people beyond the town's beds), then anyone destitute, poorest first; capped by cove beds
function ovAssign(){const room=ovRoom(),over=Math.max(0,agents.length-ovTownBeds()),DRu=typeof DR!=='undefined'?DR:1;
 const pool=agents.filter(a=>!a.pk&&!a.qh&&(a.cls==='worker'||a.cls==='common')&&a!==el&&!a.captain&&a.name!=='Hesper Lowe');
 pool.sort((a,b)=>ovCoin(a)-ovCoin(b)||(a.rtid||0)-(b.rtid||0));
 const poor=typeof EC!=='undefined'&&EC?pool.filter(a=>ovCoin(a)<OV.poorDR*DRu).length:0;
 OV.want=Math.max(over,poor);const n=Math.min(room,OV.want,pool.length),pick=new Set(pool.slice(0,n));
 const sh=ovShacks();let si=0,used=0;OV.list=[];
 for(const a of agents){const was=!!a.shanty;a.shanty=pick.has(a)?1:0;
  if(a.shanty){while(si<sh.length&&used>=OV.beds[sh[si].t]){si++;used=0}const k=sh[si];used++;a.shk=k?{x:k.x,z:13,id:k.id}:null;OV.list.push(a)}else a.shk=null;
  if(a.shanty&&!was&&!OV.logged.has(a.name)){OV.logged.add(a.name);if(typeof log==='function')log(`Day ${day}: ${a.name} can't find a room in town and takes a bed in Tidewrack.`)}}
 OV.room=room}
// shacks get built faster while people are waiting for a bed
const ovP0=typeof SHANTY!=='undefined'&&SHANTY.pressure;
if(ovP0)SHANTY.pressure=function(){const p=ovP0.call(SHANTY),gap=Math.max(0,OV.want-OV.room);return gap>0?Math.min(1,Math.max(p,.45+.08*gap)):p};
// people waiting for a bed raise a lean-to (or a stilt shack once several wait) even before the Quay or a big town
const ovD0=typeof SHANTY!=='undefined'&&SHANTY.dawn;
if(ovD0)SHANTY.dawn=function(){const out=ovD0.call(SHANTY);const gap=Math.max(0,OV.want-OV.room-OV.rising());
 if(!out.built&&!out.raid&&gap>0&&SHANTY.freePlots().length){const k=SHANTY.addShack(gap>=3?'S2':'S1');if(k){out.built=k.t;out.overflow=1;if(typeof log==='function')log(`Day ${day}: with no room in town, a new ${k.t==='S2'?'stilt shack':'lean-to'} goes up in Tidewrack.`)}}return out};
OV.rising=()=>typeof SHANTY==='undefined'?0:SHANTY.shacks.filter(k=>OV.beds[k.t]&&k.stage<k.doneDawns).reduce((n,k)=>n+OV.beds[k.t],0);
OORT.on('dawn','overflow',()=>ovAssign(),{order:47});
OORT.sub('world.seeded',()=>ovAssign());OORT.sub('save.resumed',()=>ovAssign());
// spare cove beds let newcomers settle even when the town's houses are full (they become the overflow at the next dawn)
function ovFree(){return Math.max(0,ovRoom()-OV.list.length)}
window.__OV={OV,free:ovFree,assign:ovAssign,room:ovRoom,townBeds:ovTownBeds,shacks:ovShacks,routeTest:(a,x,z)=>route(a,x,z)};
