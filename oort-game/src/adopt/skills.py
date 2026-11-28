# adopt group: skills (modules/pskills.js). Player skills haggle, climb, hunt, craft grow from use; perks unlock at levels. See modules/pskills.ADOPT.md.
# Runs inside build.py via exec (rep, s available). Inlines pskills.js just before OORT.init (after OORT.save, crafting, hunting and dlg-b4 exist).
# Save section: 'pskills' (order 64). No money moves here, so nothing goes through pay(). Helper names live in IIFEs; the only global added is PSK.
_SK_JS=open('/mnt/project-files/oort-game/modules/pskills.js',encoding='utf8').read()
_SK_BLOCK=("\n// ---------- adopt group: skills (pskills.js) ----------\n"+_SK_JS+"\n"+r"""(function(){try{
  const P=window.PSK;if(!P)return;
  P.ENV.day=()=>(window.OORT&&OORT.clock&&OORT.clock.day)||0;
  P.ENV.craftLevel=()=>{const C=window.__CRAFT;if(!C||!C.alias||!C.alias.skill)return 0;return Math.max(0,...['masonry','carpentry','glass','brass','cloth','food','light','trade'].map(l=>+C.alias.skill(l)||0))};
  P.ENV.emit=(n,p)=>{try{OORT.emit(n,p)}catch(e){}};
  if(window.OORT&&OORT.save&&OORT.save.register)OORT.save.register('pskills',{version:P.VER,order:64,save:P.save,load:P.load,migrate:{0:P.migrate[0]}});
  // hunting: a bow kill is a hunt kill, a hit that does not kill is a track. Wrapped here, not edited in hunting.js
  if(typeof HNT!=='undefined'&&HNT.shoot&&!HNT.__psk){HNT.__psk=1;const _sh=HNT.shoot;HNT.shoot=function(){const r=_sh.apply(this,arguments);if(r&&r.killed)P.act('huntKill');else if(r&&r.hit)P.act('huntTrack');return r}}
  // levelling toast, once per level
  if(window.OORT&&OORT.sub)OORT.sub('pskill.level',e=>{try{if(typeof say==='function'&&e)say('',({haggle:'Haggling',climb:'Climbing',hunt:'Hunting',craft:'Crafting'})[e.skill]+' is now level '+e.level+'.',4)}catch(_){}});
  // for the console and the ledger: PSK.summary() lists skills, PSK.perks() the perks
  window.__oort&&(window.__oort.PSK=P);
}catch(e){console.warn('skills adopt',e)}})();
""")
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});",_SK_BLOCK+"OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
# haggle (dlg-b4.js b4Roll): win chance gets the Tongue for Coin points, win/loss give xp, Old Dealer adds to the discount
rep("const ok=b4Roll(S,'bid',r,i,H.fails)<b4Chance(S,i,H);let t;","const ok=b4Roll(S,'bid',r,i,H.fails)<Math.min(.95,PSK.hooks.haggleWin(b4Chance(S,i,H)*100)/100);let t;")
rep("if(ok){H.won=1;S.dsc=b[1];","if(ok){PSK.act('haggleWin');H.won=1;S.dsc=PSK.hooks.haggleDisc(b[1]);")
rep("else{H.fails++;t=h2.rounds[b[2]];","else{PSK.act('haggleLose');H.fails++;t=h2.rounds[b[2]];")
# haggle, crafting market sale
rep("if(roll<haggleChance()){","if(roll<PSK.hooks.haggleWin(haggleChance()*100)/100){")
rep("S.stats.haggleWon++;addXp('trade',2);","S.stats.haggleWon++;PSK.act('haggleWin');addXp('trade',2);")
rep("S.stats.haggleLost++;addXp('trade',1);","S.stats.haggleLost++;PSK.act('haggleLose');addXp('trade',1);")
# crafting: a started job gives craft xp (fine outputs give more); fine chance perk; carry perk
rep("S.jobs.push(job);emit('craft.started',{rid,qty});","S.jobs.push(job);emit('craft.started',{rid,qty});PSK.act('craftDone');if(out.some(o=>o.fine>0))PSK.act('craftFine');")
rep("<.08+.12*over)fine++","<PSK.hooks.fineChance(.08+.12*over))fine++")
rep("const capacity=()=>cfg.cap+(has('TL-012')?cfg.yokeBonus:0)+(S.plot?cfg.plotCap:0);","const capacity=()=>cfg.cap+(has('TL-012')?cfg.yokeBonus:0)+(S.plot?cfg.plotCap:0)+PSK.effect('carryKg');")
# hunting: Clean Shot adds meat to the player's own kills; Quiet Step shortens how long an animal flees
rep("m=Math.round(sp.meat*(.9+.2*hnR('dress',c.id)())*10)/10;","m=Math.round(sp.meat*(.9+.2*hnR('dress',c.id)())*10)/10+(c.byPlayer?PSK.effect('yieldBonus'):0);")
rep("a.fear=a.rnd()*(HNT.TUNE.fleeT[1]-HNT.TUNE.fleeT[0])+HNT.TUNE.fleeT[0]}","a.fear=PSK.hooks.fleeMul(a.rnd()*(HNT.TUNE.fleeT[1]-HNT.TUNE.fleeT[0])+HNT.TUNE.fleeT[0])}")
