# tourreplies ADOPT: issues #44, #42, #65

One file: `src/adopt/tourreplies.py` (runs after `dialogue.py`, which sorts first). No edits to `build.py`, `dlg.js`, `opening.js` or `dialogue.json`; every change is a `rep()`.

## Problem
`dialogue.py` swaps a reactive line into the tour stop's speech, but the reply options R1/R2, follow-ups F1/F2 and the SILENT line still came from `dialogue.json`, so the S4 "timber is short" line was followed by "Why cypress and not oak?".

## What it does
- `opStopLine` now records which reactive line matched (`trpV[stop]`).
- `TRP` holds R1/R2/F1/F2 (and SILENT where the written one would clash) for each of the nine reactive lines: S1 first building, S2 rain or fog, S2 Torrent, S3 three buildings, S4 timber short, S5 hungry, S6 Still, S7 night, S8 city of 40.
- When no reactive line fires, the written `dialogue.json` set plays as before. S7 base is the exception below.
- S7 base speech and replies are rewritten: the Quiet House is gone, the stop is the Diviners' Gate at the head of the cave descent. Hesper stays as keeper of the gate (Forest's choice). R2 is now "Can I go down the cave stair?", answered with the warden-gate rule.
- The tour close no longer answers a question nobody asked: `TOUR-CLOSE-F2` is replaced by a standalone parting line.
- Tone (Forest's choice): dry and rare. About one reply in four ends on a dry joke.

## Test record
- Built from a copy of `/mnt/project-files/oort-game/src` with this file added: 7,396 K, `node qa/check.js` passes.
- Headless exchange test: for all 17 variants the reply box shows the variant's R1/R2 and picks 1 and 2 give its F1/F2. Screenshots in `qa/results/tourreplies/`.
- No dashes, no Math.random, no day-number triggers.
