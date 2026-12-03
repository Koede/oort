# adopt group: readinglore (modules/readinglore.js). One of 30 cave reading lines is shown under each cave verse.
# Wiring: the card object gets `lore` (the line text), and the reading card draws it under the verse. Both anchors are in divine.js.
# Uses seed() (the world seed) and the cave/day already on the card. No save data; no Math.random.
_RL_JS=open('/mnt/project-files/oort-game/modules/readinglore.js',encoding='utf8').read()
rep("function cardOf(ci,rd){const c=caveSt(ci),o=omenById(rd.omenId||c.id),cl=clarityOf(rd.pips);\n const k={cave:ci,omenId:o[0],title:o[2],verse:o[3],clarity:cl,pips:rd.pips,mood:o[8],step:c.step};",
    _RL_JS+"\nfunction cardOf(ci,rd){const c=caveSt(ci),o=omenById(rd.omenId||c.id),cl=clarityOf(rd.pips);\n const k={cave:ci,omenId:o[0],title:o[2],verse:o[3],clarity:cl,pips:rd.pips,mood:o[8],step:c.step,lore:LOREREAD.pick(seed(),ci,rd.day==null?c.day:rd.day).text};")
rep('<div class="v">${cd.verse}</div>`','<div class="v">${cd.verse}</div>${cd.lore?`<div class="why" style="margin-top:6px">${cd.lore}</div>`:\'\'}`')
