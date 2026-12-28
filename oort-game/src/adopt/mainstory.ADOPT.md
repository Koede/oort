# ADOPT: mainstory (the ten-chapter main story, opened by town size)

Forest, 27 Dec 2026: the ten chapters go in as designed, opened by town size (`oort-design/narrative-and-quests.md`, section 3). The side stories that feed them (the eight clues, and Selvari's own from the page "Quests: Selvari Arc") go in beside them.

| File | What it holds |
|---|---|
| `modules/mainstory.js` | the chapters and side stories, their order and town sizes, and the save state: flags, clues, Candour, trust, favour. Pure, no page |
| `dlg/mainstory.json` | every line, as steps and scenes |
| `src/adopt/mainstory.py` | plays the steps and scenes, finds the people and places, the hooks, the save section `mainstory` |
| `src/adopt/mainstory.gear.js` | the shapes: the iron doors, the ledge, the third landing, the stair below it (`RUN`, `floor`, `cut`, `dig`), the footing, the fallen cypress, the crown room, what each Charter adds to the Tower, and the price of the Long Stair (`price`, `due`, `pay`) |
| `modules/mainstory.test.js` | order, saves, and that every scene can be walked to its end |
| `qa/mainstory-play.js` | plays every built story in the built game with no browser |

## Rules
- Chapters strictly in order, one story at a time, a dawn between. A large old town starts at chapter 1 too.
- A size once reached stays reached. No day numbers, no coin, no way to fail.
- A story opens only when its entry has `built:1`. Selvari brings each one up once, then keeps it in her menu.
- A story runs as an ordinary errand (`QD`, `QSTEPS`, `QS`, `QA`). After a load the `mainstory` section decides, so the two can never disagree.
- Leaving a scene halfway changes nothing: its effects are applied together at its end, and it can be heard again.

## Adding a story
1. Give it an entry in `CHAPTERS` or `SIDES` (a side story names the story it comes `after`), and add anything new it `needs` to `HAS` and `HOPE`.
2. In the JSON: `menu`, `offer`, `accept`, `decline`, `reward`, `diary`, `steps`, `scenes`.
   - Step `talk`: `who` (a key of `CAST`). Step `act`: `at` (a key of `PLACE`), and if wanted `when` (dawn, evening, night, with `early`), `with` (Selvari must be there), `alone` (she waits behind), `bring` (people who must be in town), `rest` (the next step needs a new day; the words are said until then).
   - A `talk` step with `room: "crown"` is played in the crown room, the Tower's ground floor, once that storey is walled (`walled()`), with `way` as its journal line. Before that it is an ordinary talk where the person stands, so a chapter begun without the room carries on. The room opens itself (`court()` sets `openFloor`, `interiorLayout` and `host` on the Tower's lot) and is furnished by `G.court`.
   - A scene is a map of nodes: `s` text, `by` who speaks (left out: the person of the step), `n` the next node, `o` choices, `do` effects, `snd` a bell. A node with neither `n` nor `o` ends the step.
   - Text, `who`, `say` and `start` may be a list of `[condition, value]` pairs; the first that holds counts. Conditions: `flag:mq03.plain`, `clue:07`, `done:sq06`, `flow:0`, `cave:2`, `room` (inside the crown room), `candour>=1`, `trust>=9`, `SEE>=3`, `!` in front for not.
   - `{price}` is what the Long Stair costs, fixed the first time it is said. `{flow}`, `{cave}`, `{people}`, `{stone}`, `{timber}`, `{bread}` are read from the town; `word heard {cave}` keeps one, `{w.heard}` says it later.
3. Set `built:1`, run both tests.

## The stair and the world's chance
`put()` and `box()` draw from the world's seeded stream, so a new call at boot changes every town. The doorways through the two cave walls therefore shorten the wall boxes that are already there and set separate pieces beside them.

## Source edits (rep, each must match once)
| Anchor | Change |
|---|---|
| the last `seed the city` marker | module and glue go in before it |
| qst.js `lab:st[1],fn(){return qStep(id)}}` | the place of a story step plays its scene instead of ticking its step |
| qol.js `y:p===CAVE?CAVE[2]:null` | the compass knows any place below ground, not only the Murmur |
| build.py `if(window.__EN)window.__EN.ground(x,z,t);` | the stair below the third landing is ground, once flag `mq08.open` is set (`__MSfloor`) |
| tpcam.js `inRoom=` | first person on that stair, as indoors (`__MSinside`) |
| base.html `const flow=c=>` and qol.js `const qlFl=` | the river leans a little after the Great Reading (`window.__MSflow`, 0 until then) |
| ledger `safe(()=>{const N=gv('__NAMING');` | Town page gains the story, what the next chapter waits for, the clues, and what the town thinks of you |

Changes outside the group for the crown room (28 Dec 2026): `modules/enter.js` lets the player into an unfinished lot marked `openFloor`; `src/wire-enter.js` puts `L.host()` in the room instead of a neighbour; `oort-engine/adopt/e4-game.js` saves the doorstep when the player is inside a house, since the room itself is gone after a load.

Two small changes outside the group: `modules/journal.js` has a `chapter` kind whose words come with the event, and `sleep()` in `base.html` runs long enough for the 40 minute day (it stopped at deep night, before first light, when the player went to bed at nightfall).
