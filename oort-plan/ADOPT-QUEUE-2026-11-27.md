# Adopt queue for the core thread (leftovers sweep, 27 Nov 2026)
Each module has its own ADOPT note in oort-game/modules/. Order matters where noted.
3. demolish.js (after paths.js, econ.js; X key; frame hook DM.update, prompt)
4. pierworks.js (the pier: crew up to 4, cap 50 m; see pierworks.ADOPT.md). The six-stage pier.js was withdrawn.
5. fishcrew.js + hoistcarry.js (after routines, fishing wiring, cliffhoist, dockhoist, carry, gardeners; needs dockhoist.py exec'd). BUG for core: engine dawn fires before day rolls, so boats plan with yesterday and sail at midnight; fix in wire-fishing.js (FCW.fixPlans is a stopgap).
6. routines2.js (right after routines.js); barks.data.js + barks.js (before function lodTick(), after dlg, qst, routines, lodperson)
7. castle2.js (after castle.js; CASTLE2.install before CASTLE.install; save 'castle2'); castle.js cellar fix applied ('bar')
8. finish1.js (after divine2, seasons, nature; before last seed marker); optional poolExtra edit in base.html
9. court.js (after tidewrack2 and divine2); qlLedger line in src/qol.js; econ.js TITHE x COURT.taxMul(); hamlet.js hmArrive x COURT.growthMul(); court.road / court.buildPriority events
10. weather/festivals: no inline step (already inlined); optional weather hook 3 (light dim)
11. data: rebuild dist/oort-data.js; econ.js prices disagree with spec (cypress_plank 0.5 vs 4, cut_stone 0.3 vs ~2.0), decide


Overrides 27 Nov 16:53 (Forest): leviathan removed (no-leviathan.test.js must pass, procedural leviathan deleted); six-stage pier.js and standins.js (shareable props) moved to modules/retired/. Shareable build is dropped. fishcrew/hoistcarry still apply.