# Core status, 27 Nov 2026 (private build v62)

## In the build
demolish (X), fishcrew + hoistcarry, routines2, barks, stories, finish1, court (Protect default), ledger (L), interiors2 + furniture pack, gardeners + garden goods, gulls, covestair2, dockhoist, dressing. FPS/draw/triangle readout in Settings (off by default), light HUD (fades after 7 s idle), parchment dialogue panels, default day 20 min. Quiet House removed (quiet.js is an inert shell; old 'quiet' save section is accepted and dropped; tested with qa/saves/save-v25-quiet.json). Caves and seers are the readings system again.
Checks: src/publish.sh runs qa/check.js (compile every inline script, headless smoke, load every save in qa/saves).

## Not yet in
castle2 (needs a person-spawn hook), boats-sail-at-midnight fix (wire-fishing.js), econ price mismatch (cypress_plank 0.5 vs 4, cut_stone 0.3 vs 2).

## Answers on Forest's decisions
- Third person: does not exist (eye-height camera only). Needs a module thread (avatar, camera, collision, walk anim, rooms). Start in first person, toggle key.
- Light HUD: done for the main HUD. Minimap not covered (settings thread).
- Parchment: dialogue and barks done. Haggle and shop screens still old style: small thread.
- Randomness rule: add to build rules. New modules: hash(WORLD_SEED, stable id) for visible things, own seeded stream for generation. Known breakers: Math.random in dlg.js talk picking and the old bark picker. Sweep thread to list and fix.
- Speeds: pause, x1/x6/x24 and sleep at home exist. Forest wants 2x and 4x: I change the list and test fast speeds (quests, paving). No thread.
- Reputation: only "standing" (tier) exists. Town-wide reputation that changes greetings: small module. Per-person bonds: stories thread.
- Accessibility: text size, high contrast, reduced motion, key remap exist. Missing: colour-blind modes, sound subtitles, read-aloud. One thread.
- Difficulty: Gentle/Standard/Hard exists in options (qol.js); I move it into the new-game flow with the scenario picker. Scenario content (hamlet, harbour, ruins) needs its own thread.
- Names for people, streets, buildings: own thread (name store by stable id, saved and migrated).
- Cause log: I host a tiny OORT.cause.log API; each system writes its lines; stories owns gossip.
- Chains audit, setbacks (rescue, vague signs, death with memorials, raiders changing tactics), crafting and market, milestones, performance cap and detail scaling: own threads. Chains and milestones audits can start as read-only reviews.
- Daily snapshot autosave: I add it (one per game day, kept a week). Autosave and file export exist.
