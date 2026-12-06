# ADOPT: gatherfeel (src/adopt/gatherfeel.py)

Thread "Make mining and logging rewarding" (3 Dec 2026). Forest chose the beat tap on 3 Dec. One adopt file, rep() only, no edits to build.py or base.html.

## What the player gets
Hand gathering at a seeded node (crafting.js) used to be one press, one yield, at a node with no visible model. Now, at the wood and stone nodes:
- Something to strike. Cypress grove: a cypress (trunk plus dark cone). Ironwood stand: a darker tree with a round crown. Windfall brush: a three-log pile. Brass vein: a grey rock with brass flecks. Clay banks and the cave sand drift: low mounds. Own meshes, seeded turn and size, added once the world has nodes.
- Strikes. Each E press is a strike; the node needs a few (clay 3, cypress 5, ironwood 6, brass 5, windfall 2, sand 2). The label shows progress: "Gather at the cypress grove (3/5)".
- The beat. A strike about 1.1 s after the last one (plus or minus 0.2 s) is a clean strike: a higher note, more chips, a bigger camera nudge.
- Hit feedback on every strike: a short tone (game's own tone() helper), chips that fly and fall (pale fresh wood, or the rock or clay colour), a small camera nudge, and a notch that deepens in the model (pale cut in wood, dark crack in stone).
- The payoff. The last strike calls the untouched CRAFT.gather(), then plays a two-note chime ("Clean work." is added when every strike after the first was clean). A tree falls away from the player, lies on the ground for 2.5 s (gfsS.lie) and leaves a stump; a rock or mound breaks down. The model comes back when the node regrows (gatherCheck is ok again).
- The notch turns to face the player, so the cut is always on the side you are striking.
- Streak: three or more mostly-clean finishes in a row add one unit. Glint: a seeded 5 in 100 chance (hsh(seed, node, visit, 71)) adds one unit.
- Quiet pace: a swing left alone for 20 s starts over. Reduced motion (prefers-reduced-motion): no camera nudge, no tree fall animation, two chips that drop in place.
- Not saved: strike progress and streak are short-lived. Stock, carry weight, regrow, seasons and coin stay with crafting.js.

## Anchors (each matches once in modules/crafting.js)
1. `function ringAct(){` gets the helpers (all named gfs...) put in front of it, inside the CRAFT closure.
2. Node label `return(c.ok?'Gather at the ':'The ')+n.def.name.toLowerCase()}` becomes `return gfsLab(n,c)}`.
3. Node act `fn(){const r=gather(n.i);return r.ok?r.text:r.why}` becomes `fn(){return gfsStrike(n)}`.
QA hooks: `window.__gfs` (strike progress, streak, last strike interval `dt`, `cleanLast`, nudge and sound counts, `lie`) and `window.__gfsP` (node models by node index).

## Found while testing (for the core thread)
- crafting.js place() puts its node markers into the shared instance pool H, but in the current build none of them are there (1 of 38 nodes had any instance nearby), so nodes had no visible model. Likely the pool is rebuilt after place() runs. gatherfeel adds its own models for wood and stone nodes; crops, wool, tallow, wax, dyes and water nodes still have none.
- E only picks a node when the player faces it (horizontal cone) and stands within 2.2 m; a townsperson within 3.6 m in front takes E instead.
- qa/check.js stops at its first step: the lint flags three pre-existing lines in src/e4-tsave.js, src/econ.pre-fiscal.js and src/econ.pre-tune.js that are not in qa/lint-baseline.json. Not from this group.

## Tested (3 Dec 2026, build from the /mnt/project-files working copy)
- `OORT_ADOPT=./adopt python3 build.py` builds; the compile check in qa/check.js passes for all inline scripts. qa/check.js then stops at its lint step on the three pre-existing lines above.
- qa/gatherfeel-key.js (real E keypresses): five presses on a cypress grove yield timber, strike lines show, no page errors. 4 of 4 pass.
- qa/gatherfeel-beat.js: presses 0.9 to 1.25 s apart all land as clean strikes, and the finish raises the streak.
- Tree fall checked by position: the crown tip lands on the far side of the stump from the player.
- qa/gatherfeel-orbit.js and qa/gatherfeel-shots.js: midday orbit at 3, 6 and 10 m from four sides, strike run (notch, chips, fall, stump), brass vein, windfall pile, ironwood, one dusk frame. No page errors.

## Visual review verdict
Pass. The cypress stands on the ground from every side and distance; chips fly and settle; the notch reads as a fresh pale cut on the side you strike; the felled tree lies beside its stump, crown away from you; brass flecks read on the vein rock; the log pile and dusk silhouette look right. Fixed during review: the cut was on a random side, the tree fell toward the player, brass flecks were hidden inside the rock, the first notch was a dark slab with nothing under it. Hero frames are in /mnt/project-files/oort-plan/gatherfeel-2026-12-03/.
Not judged from stills: how the beat feels in the hand and how loud the tones are; that needs a playtest.
