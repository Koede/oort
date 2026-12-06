// tall.js - houses and shops grow taller (Hanging Streets, batch 7a). Forest 3 Dec 2026: "Houses grow taller first", up to 5 storeys.
// Pure rules (node-testable): which house wants another storey, whether the neighbours or the cliff can carry it, the
// piece order for a regrown blueprint (old floors first, so only the new storey and roof are built), and the jetty timbers.
// The glue (src/adopt/tall.py) reruns the lot's own blueprint from its saved seed with one more floor, strips the roof and
// has the builders carry the real stone and beams. No day-number triggers, no rnd(): everything here is a seeded hash.
(function(root){
'use strict';
const FH=3.5,PI=Math.PI;
const CFG={
  maxStoreys:5,
  minPop:18,                       // first hour quiet: nothing grows before the town has 18 people
  popNeed:{2:18,3:30,4:55,5:90},   // people the town needs before a house may rise to this many storeys
  standDays:3,                     // a house must have stood this many game days (T difference, not a day number)
  cooldownDays:[3,8],              // after a storey is finished the same house waits this long (seeded within the range)
  maxShort:12,                     // people beyond what the halls house (6 each) before homes take every builder
  perDawn:1,                       // at most this many new storeys start at one dawn
  maxGrowing:1,                    // storeys under construction at once
  maxRising:3,                     // new buildings plus growing ones allowed under scaffold before another storey starts
  costPerStorey:90,                // drips, times the new storey number; paid by the household (or the Hearth) through econ pay()
  neighbourR:16,                   // metres: neighbours that can carry a storey
  plazaR:45,                       // houses this close to the plaza are more ambitious
  plaza:[0,-66],
  jetty:.22,                       // how far the joist ends project at each storey line (m)
  ambition:[.45,.75,.92]           // seeded thresholds for 3, 4, 5 storeys
};
function hash(){let h=2166136261>>>0;for(let i=0;i<arguments.length;i++){let v=arguments[i];if(typeof v==='string'){for(let k=0;k<v.length;k++){h^=v.charCodeAt(k);h=Math.imul(h,16777619)>>>0}}else{v=Math.round(v*10)|0;h^=v&0xffff;h=Math.imul(h,16777619)>>>0;h^=v>>>16;h=Math.imul(h,16777619)>>>0}}return h>>>0}
const h01=function(){return(hash.apply(null,arguments)%100000)/100000};
const key=L=>Math.round(L.x*10)+','+Math.round(L.z*10);
const storeysOf=L=>L.storeys!=null?L.storeys|0:(L.wt?Math.round((L.wt-.4)/FH):1);
const cost=target=>CFG.costPerStorey*Math.max(1,target-1);
// how many storeys this house would like in the end (seeded, so the same every game with the same world seed; busier near the plaza)
function ambition(L,seed){const a=h01(seed,'tall',key(L),'amb');let n=2;for(const t of CFG.ambition)if(a>t)n++;
  const near=Math.hypot(L.x-CFG.plaza[0],L.z-CFG.plaza[1])<CFG.plazaR;if(near&&h01(seed,'tall',key(L),'plaza')>.5)n++;
  return Math.min(CFG.maxStoreys,n)}
// ctx.near(L): [{storeys,d}] of finished buildings within neighbourR; ctx.backRise(L): metres the ground rises behind the house
function supported(L,target,ctx){if(target<=2)return true;
  const rise=ctx.backRise?ctx.backRise(L):0;if(rise>=1.2*(target-1))return true;                 // the hill carries the back wall
  const n=(ctx.near?ctx.near(L):[]).filter(q=>q.storeys>=target-1).length;                         // a taller or equal neighbour to lean on
  return target>=4?n>=2:n>=1}
// returns the storey count this lot should go up to now (current+1), or 0
function desire(L,ctx){ctx=ctx||{};
  if(!L||!L.done||L.kind!=='hall'||L.tallUp||L.door||L.noTall||!L.ex||L.bseed==null)return 0;
  const cur=storeysOf(L),target=cur+1;if(target>CFG.maxStoreys||cur<1)return 0;
  if((ctx.pop||0)<CFG.minPop||(ctx.pop||0)<CFG.popNeed[target])return 0;
  if(ctx.T!=null){if(L.tallSeen==null||ctx.T-L.tallSeen<CFG.standDays)return 0;if(L.tallWait!=null&&ctx.T<L.tallWait)return 0}
  if(target>ambition(L,ctx.seed||0))return 0;
  if(!supported(L,target,ctx))return 0;
  return target}
function waitAfter(L,seed,target){const r=CFG.cooldownDays;return r[0]+h01(seed,'tall',key(L),'wait',target)*(r[1]-r[0])}
// ---------- the regrown piece stream ----------
// old floors: foundation, walls, bands, windows and doors below the old wall top. Roof, gable, scaffold and everything above are rebuilt.
function isOld(p,L,f0){if(!p||p.sc||p.strike||p.ph===6||p.ph===4||p.ph===1||p.hid)return false;const T0=.4+f0*FH;
  if(p.ph===0)return true;if(p.tj)return p.y-L.y<T0-.6;return p.y-L.y<T0-.001}
function partition(ps,L,f0){const a=[],b=[];for(const p of ps){if(isOld(p,L,f0)){p.tallOld=1;a.push(p)}else b.push(p)}return{old:a,rest:b,ps:a.concat(b)}}
// ---------- jettied storeys ----------
// A timber sill beam and joist ends project from every storey line above the ground floor (the walls stay put; the timbers carry the look).
// Pieces are ph 5 (finish), no glow, so builders place them with the windows and they bake into the house mesh.
function jettyPieces(L,f,seed){const out=[];if(f<2||L.kind!=='hall'||!L.shape)return out;const hw=L.shape[1]-.95,hd=L.shape[2]-.95,cr=Math.cos(L.rot),sr=Math.sin(L.rot),J=CFG.jetty;
  const tint=.9+h01(seed,'tall',key(L),'tint')*.2,col=(c)=>{const r=Math.min(255,((c>>16)&255)*tint)|0,g=Math.min(255,((c>>8)&255)*tint)|0,b=Math.min(255,(c&255)*tint)|0;return(r<<16)|(g<<8)|b};
  const BEAM=col(0x4a3828),JOIST=col(0x5a4630);
  const A=(x,y,z,sx,sy,sz,c,ry)=>out.push({ph:5,x:L.x+x*cr+z*sr,y:L.y+y,z:L.z-x*sr+z*cr,sx,sy,sz,c,ry:(ry||0)+L.rot,rx:0,rz:0,g:0,h:0,tj:1});
  for(let fl=1;fl<f;fl++){const y=.4+fl*FH-.18;
    for(const s of[1,-1]){A(0,y,s*(hd-.005+J/2),2*hw+.5,.26,J+.1,BEAM,0);                         // front and back sill beams
      for(let x=-hw+.4;x<=hw-.3;x+=1.1)A(x,y-.22,s*(hd-.005+J*.4),.16,.18,J*.9,JOIST,0)}         // joist ends under them
    for(const s of[1,-1]){A(s*(hw-.005+J/2),y,0,J+.1,.26,2*hd+.5,BEAM,0);
      for(let z=-hd+.4;z<=hd-.3;z+=1.1)A(s*(hw-.005+J*.4),y-.22,z,J*.9,.18,.16,JOIST,0)}}
  return out}
const API={CFG,FH,hash,h01,key,storeysOf,cost,ambition,supported,desire,waitAfter,isOld,partition,jettyPieces};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.TALL=API;
})(typeof window!=='undefined'?window:this);
