# ADOPT: gatherfeel (src/adopt/gatherfeel.py)

Thread "Make mining and logging rewarding" (3 Dec 2026). Adopted by the core thread, which owns src/ and build.py.

## What it does
Hand gathering at a seeded node (crafting.js, `place()` in the CRAFT closure) was one press, one yield. Now a node takes a run of strikes:
- Each press is a strike. Cracks show in the label: "Gather at the River clay bank (1/3)".
- A clean strike lands about 1.1 s after the last one (plus or minus 0.2 s). Clean strikes give a bigger camera nudge and count toward the streak.
- The last strike calls the untouched `gather(i)`, so stock, carry weight, regrow, seasons and coin conservation are unchanged.
- Streak: three or more such finishes in a row add one unit of the raw good.
- Glint: a seeded 5 in 100 chance (`hsh(seed(), node, visit, 71)`) adds one unit.
- A swing left alone for 6 s starts over. Reduced motion skips the nudge.
- Strike counts are not saved (they are short-lived). Streak is not saved either.

## Anchors (rep, each matches once in modules/crafting.js)
1. `function ringAct(){` gets the helpers `gfsStrike`, `gfsLab`, `gfsNudge`, `gfsNeed`, `gfsS` put before it.
2. The node label `return(c.ok?'Gather at the ':'The ')+n.def.name.toLowerCase()}` becomes `gfsLab(n,c)`.
3. The node act `fn(){const r=gather(n.i);...}` becomes `fn(){return gfsStrike(n)}`.

## Tested
- Node stub test of the strike logic: steady beat gives clean strikes and one yield; a long pause resets; fast mashing gives chips only. Helper JS passes `node --check`.
- NOT run in the real build. The full build needs `pack.json` and several /mnt/project-files paths that are not in the repo checkout, so the core thread must run `OORT_ADOPT=./adopt python3 build.py` and `node qa/check.js`, plus the real keypress test.
- No visual review yet.

## Open for Forest (decision cards)
- Strike input: beat tap (current, one key E), hold E to swing, or a plain press with no timing.
- Sound: no sfx system yet, so the strike and yield sounds are not wired. Add when audio lands.
- Cracks: the label shows progress; a node-model stage change (s0 to s4) is not done.
