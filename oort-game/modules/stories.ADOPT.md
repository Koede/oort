# ADOPT: stories.js (generated townsfolk earn a story, 5,760 speech voices), 27 Nov 2026
Files: `modules/stories.js`, `stories.data.js`, `stories.voices.js`, `stories.test.js` (run `node oort-game/modules/stories.test.js`, all pass). Design doc: `oort-design/townsfolk-stories-voices.md` (mirrored in Notion and Google Docs). Nothing in `src/` or `build.py` is edited. Private build only.

## Steps (core thread)
1. In the game script inline `stories.data.js`, `stories.voices.js`, then `stories.js` after `dlg.js` and `barks.js`, before `function lodTick(){` (same anchor as barks). The bottom wiring runs only inside the game closure. It: ticks at order 76, registers save section `stories` (version 1, order 77, `migrate:{0}` for a bare id list), wraps `dlgKey` (a Haggle that earns a discount gives the keeper deed `haggle`) and `buy` (a purchase of 100 dr or more gives deed `bigtrade`), and subscribes to the event `story.deed`.
2. Emit deeds from your modules: `OORT.emit('story.deed',{a:agent,kind:'house'|'trade'|'rescuer'|'rescued'|'loss'|'festival'|'shortage'|...,info:{other:'name of the other person',mag:1}})`, or call `STORY.deed(agent,kind,info)`. Suggested hooks: house done (`house`), a worker gets a trade (`trade`), court raid dawn and shantytown raids (`rescued` for people the wardens clear, `rescuer` for the warden or neighbour), shortage ends (`shortage` for people who queued), festival close (`festival`).
3. `dlg.js` needs no change: a promoted person gets `a.pn` (shape lines, barks, ex, graphs) and `a.own=1`, so `talk()` already plays the greeting on first talk and the story graph on every third talk. barks.js picks up `pn.lines` and `pn.barks` (cache `pn._bk` is per persona object).
4. Interiors/routines tie-in: `a.pn.story.props` lists keepsakes (door key, tally stick, second cup...) for the home to show; `a.pn.story.home` and `job` carry the place and trade. Not wired into interiors.js (that module is another thread's).

## Settings (`STORY.cfg`)
`tone` ('mixed' default, or 'w' warm, 'y' wry, 'p' plain; open card for Forest), `need` 4, `chance` .55, `cap` 30, `minGap` 90 s, `serviceDays` 6, `bigPrice` 100, `maxExtra` 2, `voiceOn` 1 (0 turns the voice layer off).

## Save
Section `stories` v1: promoted people (key, kind, extra, name, job, home, other, tone, time) and long-service counters. The persona is rebuilt from that record, deterministic from WORLD_SEED, so saves stay small and old saves load clean. The game wiring re-attaches people 1.5 s after load.

## Not done
- Not seen live in the browser (node tests only). The `isGenerated`, `home` and `job` ctx lookups use a.cls, a.job and a.lot.district; the core thread may swap in better ones.
- `rescuer`, `rescued`, `loss`, `festival`, `shortage`, `house`, `trade` need the emit calls in step 2; only haggle and big trade are auto-wired.
- Writing is first-pass by the module author; Forest has not reviewed tone yet.
