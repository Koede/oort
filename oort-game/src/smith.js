// ---------- the blacksmith (Design: Blacksmith and Working Resource Sites v1.0; every number is a tuning guess) ----------
// Nasir Anvilbridge arrives, works from a forge under an awning by the mason's yard, and sells pattern unlocks. Each tool he
// forges is bought by its workplace till, handed to one worker, and multiplies that worker's work speed. Steel waits for the smithy building.
const TIER=['bronze','iron','steel'],TCOL=[0xb08d57,0x4f535c,0xd6dde6];
const TMUL={quarrier:[1,1.25,1.5],mason:[1,1.15,1.3],cutter:[1,1.33,1.67],sawyer:[1,1.25,1.5],farmer:[1,1.2,1.4]};
const TLINE={quarrier:['pick',120,36,'quarry'],mason:['chisel set',80,24,'yard'],cutter:['felling axe',100,30,'sawpit'],sawyer:['pit saw',140,60,'sawpit'],farmer:['sickle',80,20,'bakery']};
const toolM=a=>(TMUL[a.job]||[1])[a.tier|0]||1;
STN.smith=3;
let SM={x:MY.x-13,z:MY.z-1,arrived:0,pat:{},made:0,a:null,built:0};
function smBuild(){const x=SM.x,z=SM.z,y=hAt(x,z);
 put(H,x,y+.04,z,7,.08,6,0x6d6458,0,0,0,.02);for(const[dx,dz]of[[-3,-2.6],[3,-2.6],[-3,2.6],[3,2.6]])put(H,x+dx,y+1.5,z+dz,.18,3,.18,TIMBER);
 put(H,x,y+3.05,z,6.8,.08,6,0xa8473a,0,.12,0,.04);put(H,x-2.2,y+.55,z-1.6,1.6,1.1,1.3,SLATE[1]);put(H,x-2.2,y+2.2,z-2.1,.7,2.6,.7,0x8a5a44);
 put(H,x+.4,y+.35,z-.4,.5,.7,.5,0x5a3b26);put(H,x+.4,y+.8,z-.4,.8,.22,.32,0x3a3c42);put(H,x+2.2,y+.35,z-1.8,1.5,.6,.6,0x4a5560);put(H,x+2.4,y+1.4,z-2.55,1.8,1.4,.1,TIMBER);
 SM.coal=new THREE.Mesh(new THREE.BoxGeometry(1.2,.12,.9),new THREE.MeshBasicMaterial({color:0xff7a2a}));SM.coal.position.set(x-2.2,y+1.12,z-1.6);scene.add(SM.coal);
 SM.rack=[];for(let k=0;k<6;k++){const m=new THREE.Mesh(new THREE.BoxGeometry(.06,.6,.16),new THREE.MeshLambertMaterial({color:TCOL[0]}));m.position.set(x+1.7+k*.22,y+1.4,z-2.45);m.visible=false;scene.add(m);SM.rack.push(m)}
 SM.board=wsBoard(x+3.8,z+2.6,'The Forge');SM.built=1}
function smArrive(){if(SM.arrived)return;SM.arrived=day;const a=builder(73,-4.5);a.job='smith';a.name='Nasir Anvilbridge';a.title='Master Smith';a.k=0;SM.a=a;if(!SM.built)smBuild();
 if(!fast){log(`Day ${day}: Nasir Anvilbridge comes in through the Diviners' Gate, pulling a handcart with an anvil on it. He sets up a forge beside the mason's yard.`);tone(392,.6,.08)}}
// who still needs a better tool, and what the forge makes next
function smNext(){for(const j in TLINE){const t=SM.pat[j]|0;if(!t)continue;const w=agents.find(a=>a.job===j&&(a.tier|0)<t);if(w)return{j,w,t}}return null}
function smTick(a,dt){const ax=SM.x+.4,az=SM.z+.5;if(Math.hypot(a.x-ax,a.z-az)>1.2){a.path=route(a,ax,az);a.st='go';return}a.face=PI;
 if(a.st==='work'){const n=a.job_n;a.st='at';a.job_n=null;if(n&&(n.w.tier|0)<n.t){const L=TLINE[n.j],T=EC&&EC.till[L[3]],price=L[2]*(n.t>1?2.5:1)*DR;
   if(EC&&T.v<price){a.t=6;return}if(EC){pay(T,a,price,L[0]);sink(a,4*DR)}n.w.tier=n.t;SM.made++;if(!fast&&Math.hypot(PL.x-n.w.x,PL.z-n.w.z)<60)log(`Day ${day}: Nasir forges an ${TIER[n.t]} ${L[0]} for ${n.w.name}.`)}}
 const n=smNext();if(!n){a.t=4;a.st='at';return}a.job_n=n;a.st='work';a.t=DAY*.68/3/(SM.built>1?1:1)}
function smDawn(){if(!SM.arrived&&day>=4&&agents.length>=20&&lots.seeded)smArrive();if(!SM.arrived||!EC)return;
 // the Steward pays a pattern fee on the Crown's behalf when a line has waited long enough (TG: 5 days here, 20 in the design for a larger town)
 if(day-SM.arrived>=5)for(const j in TLINE)if(!SM.pat[j]&&EC.chest.v>TLINE[j][1]*DR*4){pay(EC.chest,SM.a,TLINE[j][1]*DR,'iron '+TLINE[j][0]+' pattern');SM.pat[j]=1;if(!fast)log(`Day ${day}: the Steward pays Nasir for the iron ${TLINE[j][0]} pattern.`);break}}
function smVis(dt){if(!SM.built)return;const t=nowT/1000,w=SM.a&&SM.a.st==='work'&&!SM.a.mv;SM.coal.material.color.setHex(0xff6a1a).multiplyScalar(.75+.25*Math.sin(t*3.1)+(w?.15:0));
 const done=[];for(const j in TLINE)for(const a of agents)if(a.job===j&&a.tier)done.push(a.tier);SM.rack.forEach((m,i)=>{const k=Object.keys(SM.pat).length;m.visible=i<Math.min(6,k*2);m.material.color.setHex(TCOL[1])});
 if(w&&SM.a){const s=Math.sin(nowT/110+SM.a.ph),p=SM.hit||0;SM.hit=s;if(s>.93&&p<=.93){wsChip(SM.x+.4,hAt(SM.x,SM.z)+.95,SM.z-.4,0xffb347,8,2.2);if(AC){const d=Math.hypot(SM.x-PL.x,SM.z-PL.z);if(d<30){tone(2100+Math.random()*200,.12,.06*(1-d/30));tone(3300,.06,.03*(1-d/30))}}}}
 SM.bt=(SM.bt||0)-dt;if(SM.bt<=0&&Math.hypot(SM.board.x-PL.x,SM.board.z-PL.z)<50){SM.bt=1;const pats=Object.keys(SM.pat).map(j=>TLINE[j][0]+'s');
  const tally=j=>{const all=agents.filter(a=>a.job===j);return`${all.filter(a=>a.tier).length} of ${all.length}`};
  wsDraw(SM.board,[pats.length?'Iron patterns: '+pats.join(', '):'No iron patterns paid yet',`Iron picks ${tally('quarrier')}, chisels ${tally('mason')}`,`Iron axes ${tally('cutter')}, saws ${tally('sawyer')}`,`Tools forged: ${SM.made}`])}}
function smTalk(a){const lines=Object.keys(TLINE),N={m:{s:SM.made?'Bronze bends. Iron argues back. Pay for a pattern and every worker on that line gets one, in turn.':"Heard your picks were snapping. Heard right. Who sharpens them, a goat?",
  o:lines.filter(j=>!SM.pat[j]).map(j=>[`Iron ${TLINE[j][0]} pattern · ${fmtC(TLINE[j][1]*DR)}`,'p_'+j]).concat([['How goes the forge?','q'],['Goodbye','b']])},
  q:{f:()=>{const n=smNext();return(n?`Next on the anvil: an iron ${TLINE[n.j][0]} for ${n.w.name}. `:'Nothing on the anvil. Buy me a pattern. ')+`${SM.made} tools forged so far. Steel needs a proper smithy and a chest to bake it in. Give me a roof and I'll give you steel.`},o:[['Back','m'],['Goodbye','b']]},
  b:{s:'Swing it like you mean it. It will.'}};
 for(const j of lines)N['p_'+j]={f:()=>{const fee=TLINE[j][1]*DR;if(SM.pat[j])return'Already paid. The iron is on its way.';if(!EC||EC.player.v<fee)return`Come back with the coin. ${fmtC(fee)}, and you have ${fmtC(EC?EC.player.v:0)}. The stone isn't going anywhere. That's the problem.`;
  pay(EC.player,a,fee,'iron '+TLINE[j][0]+' pattern');SM.pat[j]=1;tone(1568,.4,.08);return`Done. Every ${j} in Oort gets an iron ${TLINE[j][0]}, one by one, as fast as I can beat them out. Watch their hands.`},o:[['Back','m'],['Goodbye','b']]};
 return gShow(a,{id:'SMITH',start:'m',nodes:N},'m')}
