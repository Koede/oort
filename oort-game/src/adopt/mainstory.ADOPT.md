# ADOPT: mainstory (the ten-chapter main story, opened by town size)

Forest, 27 Dec 2026: the ten chapters go in as designed, opened by town size (`oort-design/narrative-and-quests.md`, section 3). Built in stages; this is stage one.

| File | What it holds |
|---|---|
| `modules/mainstory.js` | the chapter list with its town sizes, the order, the save state. Pure, no page |
| `dlg/mainstory.json` | every line a chapter speaks |
| `src/adopt/mainstory.py` | the scene of chapter 1, the hooks, the save section `mainstory` |
| `qa/mainstory-play.js` | plays chapter 1 in the built game with no browser |

## Rules
- Strictly in order, one at a time. A large old town starts at chapter 1 too, and the next chapter waits for a dawn.
- A size once reached stays reached. No day numbers, no coin, no way to fail.
- A chapter opens only when its entry has `built:1`. To add one: write its lines and its scene, add what it `needs` to `HAS`, then set `built:1`.
- A chapter runs as an ordinary errand (`QD`, `QSTEPS`, `QS`, `QA`). After a load the `mainstory` section decides, so the two can never disagree.

## Source edits (rep, each must match once)
| Anchor | Change |
|---|---|
| the last `seed the city` marker | module and glue go in before it |
| qst.js `lab:st[1],fn(){return qStep(id)}}` | at the pillar this errand plays its scene instead of ticking its step |
| ledger `safe(()=>{const N=gv('__NAMING');` | Town page gains a Story row for each chapter begun |

Two small changes outside the group: `modules/journal.js` has a `chapter` kind whose words come with the event, and `sleep()` in `base.html` runs long enough for the 40 minute day (it stopped at deep night, before first light, when the player went to bed at nightfall).
