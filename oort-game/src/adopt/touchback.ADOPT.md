# ADOPT: touchback (UI that could not be closed on a phone)

Forest, 3 Dec: "Can't escape some UI in mobile mode." Adopt file: `src/adopt/touchback.py` (adds one `<script>` at the very top of the page, no `rep()` anchors, so it cannot clash with other adopt files). Test: `qa/touch-dismiss.js`.

## What was wrong
Most panels closed only with Escape (or L, B, T, O again). Touch has no Escape. The ledger, workbench and settings had a Close button but it sat at the bottom of a tall panel, and dialogue options had no way out at all. The festival mini-game said "Esc to skip". The gamepad B button only paused.

## What it does
1. **Back button** (top right, 48 px, parchment): shown only on touch screens and only while a panel is open. It closes the top panel: first through the panel's own Escape handling, then its own Close/Leave/Done button, then it hides the panel as a last resort.
2. **Tap outside** a panel (a short tap, not a camera drag) closes it. Not for the dialogue box or the festival mini-game, where tapping the world means something else.
3. **Gamepad B** closes the open panel. B is wired to P (pause), and open panels swallow keys, so the listener sits first on the page. With nothing open B still pauses.
4. **Phone Back gesture** (Android back, iOS swipe): pushes one history entry while a panel is open and closes the panel instead of leaving the game.
5. **Future panels are covered**: any big (20% of the screen) fixed overlay with z-index 3 or more that is added to the page is found by a generic scan and gets the same Back button. A new panel needs no change here.

## Test (`qa/touch-dismiss.js`)
Phone context (844x390, coarse pointer, touch taps only, no Escape). For ledger, settings, carts, workbench, dialogue with options, festival mini-game and a fake "future" panel it checks: Back visible and at least 44 px, tapping it closes, tap outside closes (where allowed), pad B closes, the panel's own Close button is on screen and works, dialogue options are all on screen. Also: pad B with nothing open still pauses, no Back button when nothing is open, no page errors. Result file `qa/results/touch-dismiss.json`; exit code 1 on any FAIL. 30 pass, 0 fail, 2 skip (ledger and workbench fill the phone screen, so there is no outside to tap).

## Not checked
Real touch hardware and real Android back gesture (tested with Playwright taps and `history.back()` only). Panels that need a world state this run lacks (Court, smuggling ledger, Seers' Book, caravan panel, village stall, shop pitch) are found by the generic scan but were not opened one by one. Hint text still says "Esc" in a few panels (settings, carts, mini-game); the Back button covers it.
