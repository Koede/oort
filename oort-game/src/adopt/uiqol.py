# adopt group: uiqol (GitHub issues #14, #50, #53, #54, #55; #13 and #15 are checked, see uiqol.ADOPT.md).
# One file, edits only the inlined text through rep(). Prefix uq* for every new top-level name.
# Runs before wire2.py (sorted name), so wire2's colour and strip fixes still apply on top.

# ---- #14 Goals page: the list scrolls inside its own box, so Close and the key hint stay on the book ----
rep("<table><tbody>${body}</tbody></table>", '<div class="tw"><table><tbody>${body}</tbody></table></div>')
rep("#lg .ft{margin-top:10px;font-size:12px;opacity:.6}", "#lg .ft{margin-top:10px;font-size:12px;opacity:.6}#lg .tw{max-height:min(56vh,520px);overflow-y:auto;padding-right:6px}")

# ---- #50 milestones: read the live game state by name, not by eval inside the module scope ----
# The module's eval could not see agents, lots and friends (Goals showed 0 people at 32 people). Read window.__oort and window.* first.
rep("const g=name=>safe(()=>eval(name),undefined);",
    "const g=name=>{const W=typeof window!=='undefined'?window:{},O=W.__oort||{};if(O[name]!==undefined)return O[name];if(W[name]!==undefined)return W[name];if(W['__'+name]!==undefined)return W['__'+name];return safe(()=>eval(name),undefined)};")
# SETB and FS are exposed as window.__SETB and window.__FS, hence the '__'+name lookup above. Castle: the real state keys are CS.stage (stage->day opened) and CS.done (castle.js), not stages/opened/sites.hall.
rep("CASTLE.state.stages||CASTLE.state.opened||{}", "CASTLE.state.stage||{}")
rep("CASTLE.state.sites.hall===2&&castleOpen>=6", "!!CASTLE.state.done")
# festivals' FS object was not reachable by name; expose it the same way as __SETB and __GN
rep("const FS=(()=>{", "const FS=window.__FS=(()=>{")

# ---- #53 settings: slow default build pace (Relaxed x0.5) on a fresh save; a saved choice still wins ----
rep("var STG={o:{dayLen:1200,pace:2,", "var STG={o:{dayLen:1200,pace:1,")
rep("Object.assign(k,{dayLen:1200,pace:2,", "Object.assign(k,{dayLen:1200,pace:1,")

# ---- #54 subtitles for spoken lines: read-aloud lines also appear as a caption when Subtitles is on ----
rep("AX.spoke=t;", "AX.spoke=t;if(AX.o.subs){try{axCaption('“'+t+'”')}catch(e){}}")

# ---- #55 HUD: stock and shortage in the brass bar (bread, stone, timber) ----
rep('<span id="hbf"></span></div><div id="hbo"></div>', '<span id="hbf"></span><span id="hbs"></span></div><div id="hbo"></div>')
rep("function hbTick(dt){", r'''// stock chips: bread short when below 1.2 per person (the ledger's rule); stone and timber short below these counts (tunable, see uiqol.ADOPT.md)
const UQ_STONE_LOW=360,UQ_TIMBER_LOW=36;   // one lot's worth (a lot takes up to 360 dressed stone and 36 beams)
function uqStock(){const e=$('hbs');if(!e)return;const n=v=>Math.round(+v||0);const ST=(window.__oort&&window.__oort.ST)||{};
 const bread=+ST.bread||0,people=agents.length,stone=(+ST.ashlar||0)+(+ST.rough||0)*48,timber=(+ST.beam||0)+(+ST.log||0)*16;
 const chip=(lab,v,low)=>'<span style="margin-right:12px"><span class="k">'+lab+'</span><b'+(low?' style="color:var(--amber)"':'')+'>'+v+(low?' short':'')+'</b></span>';
 const h=chip('Bread',n(bread),bread<Math.max(1,people)*1.2)+chip('Stone',n(stone),stone<UQ_STONE_LOW)+chip('Timber',n(timber),timber<UQ_TIMBER_LOW);
 if(e.innerHTML!==h)e.innerHTML=h}
function hbTick(dt){''')
rep("const f=$('hbf'),fh=", "uqStock();const f=$('hbf'),fh=")
