// ---------- footpaths v2 (Simulation Core Spec section 8; numbers are tuning guesses) ----------
// Wear saturates, every tier decays at dawn, tiers have hysteresis, and gravel and cobbles are laid by pavers, never by magic.
const DECAY=[.10,.06,.03,.01];
function walk(x,z,amt){if(z>-1.5)return;const c=CJ(z)*GW+CI(x);tread[c]+=amt*(1-tread[c]/400);if(lvA[c]===0&&tread[c]>=6){lvA[c]=1;dab(c,1)}}
function grassDab(c){const i=c%GW,j=c/GW|0;pg.fillStyle='rgba(93,115,67,.45)';pg.beginPath();pg.arc(i*6+3+(Math.random()-.5)*2,j*6+3+(Math.random()-.5)*2,5,0,7);pg.fill();texDirty=1}
// the town at the start already has its old streets: well-trodden seeded routes count as paved
function pvSeed(){for(let c=0;c<NC;c++){const t=tread[c];if(t>=140&&!solid[c]){lvA[c]=3;paved[c]=1;dab(c,3)}else if(t>=40){lvA[c]=2;paved[c]=1;dab(c,2)}else if(t>=6&&!lvA[c]){lvA[c]=1;dab(c,1)}}
}
function pvDawn(){if(day%2===0)grPioneer();if(PAVE.length&&jobN('paver')<2&&agents.length>=18){const a=builder(73,-6);a.job='paver';a.title='Paver';if(!fast)log(`Day ${day}: ${a.name} takes up the pavers' tamper.`)}const q=new Set(PAVE.map(p=>p.c));
 for(let c=0;c<NC;c++){let t=tread[c];if(t<=0)continue;const l=lvA[c];t=tread[c]=t*(1-DECAY[l]);
  if(!paved[c]&&l===1&&t<3){lvA[c]=0;grassDab(c)}
  const want=l<=1&&t>=40?2:l===2&&t>=140?3:0;if(want&&!solid[c]){pvHold[c]=Math.min(9,pvHold[c]+1);if(pvHold[c]>=(want===2?3:5)&&!q.has(c)&&PAVE.length<240){PAVE.push({c,tier:want});q.add(c)}}else pvHold[c]=0}
 if(PAVE.length&&!fast)log(`Day ${day}: ${PAVE.length} stretches of path are worn enough to pave. The pavers are on it.`)}
function pvTick(a,dt){if(a.st==='work'&&a.job_c){const p=a.job_c;a.job_c=null;a.st='at';
  if(p.tier===3){if(ST.rough<1){PAVE.push(p);a.t=6;return}ST.rough--}lvA[p.c]=Math.max(lvA[p.c],p.tier);paved[p.c]=1;pvHold[p.c]=0;dab(p.c,p.tier);dab(p.c,p.tier);pvLaid++;
  wsChip(wx(p.c%GW),hAt(wx(p.c%GW),wz(p.c/GW|0))+.1,wz(p.c/GW|0),p.tier===3?SLATE[1]:0xb9ae95,8,1)}
 if(!PAVE.length){if(a.st!=='rest'){a.st='rest';a.path=route(a,MY.x+3+a.k*2,MY.z+6)}a.t=5;return}
 let bi=0,bd=1e9;for(let i=0;i<PAVE.length;i++){const c=PAVE[i].c,d=Math.hypot(wx(c%GW)-a.x,wz(c/GW|0)-a.z);if(d<bd){bd=d;bi=i}}
 const p=PAVE[bi],x=wx(p.c%GW),z=wz(p.c/GW|0);if(bd>1.6){a.path=route(a,x,z);a.st='go';return}PAVE.splice(bi,1);a.job_c=p;a.st='work';a.t=(p.tier===3?10:6)/toolM(a)}
