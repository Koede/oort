# shortage (issue #45): shortages legible on the street

Empty carts, idle crews and a bakery line show a shortage before the number does. No HUD text, no stock or money change, no save data.

## Files
- `modules/shortage.js`: one IIFE, the only top-level name is `SHORT`.
- `src/adopt/shortage.py`: inlines the module before the last "seed the city" marker, fills `SHORT.ENV`, and makes ONE edit in `jTick`.

## What the player sees (only after a shortage has lasted 25 game minutes, and it clears after 15 minutes of plenty)
- Stone short (mason has no rough blocks, or a lot waits for stone and the yard has none): an "empty crate" sign at the mason's yard.
- Timber short (sawyer has no logs, or a lot waits for beams and there are none): the same sign at the sawpit.
- Bread short (the hungry flag, bread under 60 percent of the population, or the baker has no flour with bread running low): the sign at the bakery and a line of 2 to 6 townsfolk at the door. They walk in and out; with reduced motion on they appear and go at once.
- Crews waiting on stock sit down on a low crate where they stand: mason, sawyer, baker, and an idle porter. The porter's handcart is parked in front of them, empty, tipped on its handles, wheels splayed.

## The one sim edit
`jTick` sets `a.sit=0` each tick for a working person. The adopt replaces that with `a.sit=SHORT.sit(a)` (returns 0 unless that person is waiting on stock that has stayed short). Anchor, exact and unique:
`function jTick(a,dt){if(a.path.length)return;if(!work){a.sit=1;a.swing=0;return}a.sit=0;if(a.t>0){`

## Rules kept
- No day numbers: time is read as game minutes (`OORT.clock.T*1440`), hysteresis only.
- No Math.random: the line's offsets and tints hash `WORLD_SEED` and the slot. No `rnd()` is drawn, so every existing stream is unchanged.
- No money. Nothing is saved: everything is derived from stock each time (so resume needs nothing).
- No bare `frame/tick/draw`; the frame hook is `OORT.on('frame','shortage',...,{order:90})`. `OORT.shortage` exposes the API for tests.
- Cost: 3 signs (3 draws), stools, carts, folk wool and folk fixed (4 instanced draws), only inside 75 m of the place. The crowd is scanned 4 times a second; per frame only a few matrices are written. Nothing is allocated per frame. In a low-spec session (`QO.low`) stools, carts and the line are skipped; signs stay.

## Tuning (TG, in `SHORT.cfg`)
`onMin 25`, `offMin 15` (game minutes), `range 75`, `maxQueue 6`, `breadFrac .6`, `walk 1.1`, sign places in the adopt (`MY+7.6,+5.2`; `SP+3.6,+5.4`; `BK+4.6,+3.6`).

## Not done / for later
- Quarry crews and farmers are not shown idle (they have no stock to wait for).
- The line is drawn, not real townsfolk: you cannot talk to them. A real-person line needs the routines threads.
- The bakery's existing shop sign still shows the numbers; the new signs do not add text.
