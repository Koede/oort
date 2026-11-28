# Town Hall (home-customization v2.0): loft deck, level-aware colliders, hall hooks. Executed by build.py just before the page is written.
rep("function ground(x,z,y,up=.7){","let HF=null,HLV=0;function ground(x,z,y,up=.7){")
rep("(z>-34&&z<-28)))t(c.y);\n return b}","(z>-34&&z<-28)))t(c.y);\n if(HF)HF(x,z,t);return b}")
rep("function blocked(x,z){for(const b of blk)if(!b.off&&x>b.x0-.35","function blocked(x,z){for(const b of blk)if(!b.off&&(b.lv==null||b.lv===HLV)&&x>b.x0-.35")
rep("Math.abs(PL.y-a.y)<4:PL.y>-2)","Math.abs(PL.y-a.y)<(a.dy||4):PL.y>-2)")
rep("homeL.push(...home.lights);","homeL.push(...home.lights);HF=home.floor;")
rep("home.update(dt,{night,dayF,flow:fa,player:PL,focused:cur});","home.update(dt,{night,dayF,flow:fa,player:PL,focused:cur});HLV=PL.x>3.5&&PL.x<16.5&&PL.z>-21.5&&PL.z<-10.5?(PL.y>2&&PL.y<6?1:PL.y<-1&&PL.y>-5?-1:0):0;")
rep("const home=OortHouse.create(THREE,scene,{renderer:R,hooks:{getFlow:()=>omen.f,","""const petitionsText=()=>{const p=[];if(ST.ashlar+ST.rough*48<1000)p.push('Masons ask for stone: the quarry is running short.');const o=lots.filter(l=>l.active&&!l.done).length;if(o>=4)p.push(o+' sites are open and the builders are stretched.');if(typeof EC!=='undefined'&&EC&&EC.P&&EC.P.loaf*DR>9)p.push('Bakers and buyers both grumble about the price of bread.');return p.length?'Pinned this week: '+p.join(' '):''};
const home=OortHouse.create(THREE,scene,{renderer:R,hooks:{getFlow:()=>omen.f,
 hall:{ledger:()=>'Ledger of the Hall. Read only: the Keeper keeps the book, the Crown keeps the coin.'+(typeof ecLedger==='function'?ecLedger():''),
  petitions:()=>petitionsText(),
  steward:()=>{const a=agents.find(a=>/steward/i.test(a.title||a.role||''));return a?'The Steward looks up from the ledger. "'+(typeof ecLedger==='function'?ecLedger().trim():'All is in order, Keeper.')+'"':null},
  bell:()=>'The sound runs down the terraces. '+agents.filter(a=>!a.kid).length+' people hear it.'},""")
rep("homeOn&&PL.y>-2&&PL.y<4&&home.inside","homeOn&&PL.y>-5&&PL.y<4&&home.inside")

# the secretary: a standing figure at the Records Room desk by day (not an agent: no routine, no wages, never leaves the desk)
rep("homeL.push(...home.lights);HF=home.floor;","""homeL.push(...home.lights);HF=home.floor;
const SEC=person('scholar');Object.assign(SEC,{x:home.office.x,z:home.office.z,y:0,path:[],sp:0,ph:1.3,t:0,st:'idle',mv:0,o:1});SEC.g.position.set(SEC.x,0,SEC.z);SEC.g.rotation.y=home.officeRy!=null?home.officeRy:0;scene.add(SEC.g);
function secTick(dt){const on=home.hall.isOpen()&&dayF>.2&&dayF<.8;SEC.g.visible=on;if(on)pose(SEC,dt)}""")
rep("HLV=PL.x>3.5","secTick(dt);HLV=PL.x>3.5")
rep("steward:()=>{const a=agents.find(a=>/steward/i.test(a.title||a.role||''));return a?'The Steward looks up from the ledger. \"'+(typeof ecLedger==='function'?ecLedger().trim():'All is in order, Keeper.')+'\"':null},","steward:()=>{if(!SEC.g.visible)return null;return SEC.name+', your secretary, looks up from the ledger. \"Keeper. '+(petitionsText()||'No petitions are pinned.')+' '+(typeof ecLedger==='function'?ecLedger().trim():'')+'\"'},")
# v2.1 (Town Hall thread): the cellar walls and furniture block you too (colliders with lv -1 are only tested below ground)
rep("return g!==null&&g>PL.y-2.2&&!(PL.y>-2&&blocked(x,z))};","return g!==null&&g>PL.y-2.2&&!((PL.y>-2||HLV===-1)&&blocked(x,z))};")
