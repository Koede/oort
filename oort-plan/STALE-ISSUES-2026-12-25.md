# Stale-issue check, 25 Dec 2026

Checked against main at 44c7756 (headless QA passes). Nothing here changes game code.

| Issue | Finding | Evidence |
|---|---|---|
| #22 famine trap | Already handled | `oort-game/src/wire-rescue.js` |
| #123 idle NPCs at y = -400 | By design, not a bug: -400 is the "indoors" park height | `modules/routines.js` HIDE_Y, `modules/gardeners.js`, `modules/pierworks.js` |
| #139 "divining coins" | Shipped `dialogue.json` already says "drips"; `src/qst.js` pays both wordings. Only `data/strings/en.json` and `data/dist/*` (the derived data pipeline) still say "divining coins" | `oort-game/dialogue.json`, `data/tools/oortdata.py` line 112 |
| #141 duplicate dialogue strings | None left in `dialogue.json` (0 duplicates) | script count |
| #142 "Night elf" label | Gone; only a note in `src/adopt/greenlife.ADOPT.md` mentions it | grep |
| #175 interact prompt at 30-40 m | Not in main: the prompt lives in `src/adopt/buildhelp.py`, which is not applied to the built game. When it is, `BH.CFG.siteR` is 9 m, so the 30-40 m report predates it | `src/adopt/buildhelp.py` lines 9 and 16 |

Still open and unverified: #121, #122, #162, #164 (need a playtest with the private pack), #173, #163, #151, #152.
