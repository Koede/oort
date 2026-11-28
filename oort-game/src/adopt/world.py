# adopt group: world (animals seeded wander, castle2 install plus person spawn). Fish boats: see node test qa/world-fish.js, wire-fishing.js already plans after the day rolls.
# Names prefixed wld/WLD. No money moves. Footpath grass dab (paths.js), sparks, bubbles and snow stay plain random on purpose.
# 1. Animal wander: pkBeasts used Math.random for the pick of a wander spot, the walk-or-idle roll and the pause lengths. Each animal now owns a stream
#    seeded from WORLD_SEED + id + index (lazy, first use, so the seed is final), so a seed gives the same herd habits every run.
rep("async function pkAnimals(){","""const wldRn=(id,k)=>{let h=1779033703^(typeof WORLD_SEED!=='undefined'?WORLD_SEED|0:0),q=String(id)+'|'+k;for(let i=0;i<q.length;i++){h=Math.imul(h^q.charCodeAt(i),3432918353);h=h<<13|h>>>19}
 let a=(h^h>>>16)>>>0||1;return()=>{a=a+1831565813|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const wldR=o=>(o.rn||(o.rn=wldRn(o.id,o.k)))();
async function pkAnimals(){""")
rep("const r=Math.random();if(r<.45){for(let q=0;q<6;q++){const a=Math.random()*6.28,rr=Math.random()*o.H.r,","const r=wldR(o);if(r<.45){for(let q=0;q<6;q++){const a=wldR(o)*6.28,rr=wldR(o)*o.H.r,")
rep("o.st=r<.8&&!rat?'eat':'idle';o.t=3+Math.random()*6}","o.st=r<.8&&!rat?'eat':'idle';o.t=3+wldR(o)*6}")
rep("o.st='idle';o.t=1+Math.random()*3}","o.st='idle';o.t=1+wldR(o)*3}")
# 2. castle2 (gates, bell, turrets, hoarding, LOD, staffing). Inlined before the castle install; installed before CASTLE so its blueprint hook claims castle lots first.
_C2=open('/mnt/project-files/oort-game/modules/castle2.js',encoding='utf8').read()
_OLD="OORT.sub('world.seeded',()=>CASTLE.install(OORT,{agents:()=>agents,"
rep("// the castle on the hill (Crown Works): joins the roll as the Pale Lodge; stages follow city state\n","// ---- castle2 module ----\n"+_C2+"\n"+"""// castle staff spawn: a person like a settler at the Diviners' Gate; the Captain is reused for Hoplite Chan's post
const wldSpawn=sp=>{try{if(sp.reuse==='captain'){const c=agents.find(a=>a.captain);if(c)return c}
 if(agents.length>=300)return null;const a=addAgent(person(sp.cls==='warden'?'warden':'common'),73,-6,{sp:2.2});if(sp.name&&!sp.named)a.name=sp.name;if(sp.sex)a.pkSex=sp.sex==='f'?'f':'m';a.castleStaff=1;return a}catch(e){return null}};
window.__wld={get rn(){return wldRn},spawn:wldSpawn,get c2(){return CASTLE2}};
// the castle on the hill (Crown Works): joins the roll as the Pale Lodge; stages follow city state
""")
rep(_OLD,"OORT.sub('world.seeded',()=>{const cx={agents:()=>agents,")
rep("lots:()=>lots,startLot:(q,k,at)=>startLot(q,k,at),KR,blk,mark,log,lodgeStands:()=>lots.some(l=>l.lodge&&l.done),env:{minH:SHELF.y-1,seersTower:[0,-196]}}));",
 "lots:()=>lots,startLot:(q,k,at)=>startLot(q,k,at),KR,blk,mark,log,lodgeStands:()=>lots.some(l=>l.lodge&&l.done),env:{minH:SHELF.y-1,seersTower:[0,-196]}};\n CASTLE2.install(OORT,Object.assign({spawn:wldSpawn,hAt,isPrivate:()=>typeof PK!=='undefined'&&!!PK.ok,player:()=>({x:PL.x,z:PL.z})},cx));CASTLE.install(OORT,cx)});\nOORT.save.register('castle2',{version:1,order:57,save:()=>CASTLE2.saveState(),load:d=>{if(d)CASTLE2.loadState(d)}});")
