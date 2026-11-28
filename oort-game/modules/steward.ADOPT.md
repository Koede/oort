# ADOPT: Steward tutoring (`modules/steward.js` + `steward.data.js`), 27 Nov 2026

Forest chose that the Steward (Halvard Oake) teaches the systems in character after the opening; the 12 step Selvari tour stays optional from the menu. Pure state machine, no DOM, no Three.js, no `Math.random`, no day numbers. Test: `node modules/steward.test.js` (166 checks pass). Nothing in `src/` or `build.py` was edited. Global is `STEW` (data is `STWD`).

## What it does
- 31 tips, each tied to a STATE (first house, beds short, first amber need, bread red, stone or timber short, bad harvest, Torrent ended, seer arrived, shop opened, first haggle, crafting, Court seated, petition, raid warning, after a raid, a death, feast, milestone, footpath tier, mounts, sleep, save, rename and more). Each shows once, ever. 1 to 2 phrasings per tip, picked per game by `hash(seed, id)`.
- Nothing fires during the opening (`openingActive`), a dialogue, a Torrent, a ride, a scripted scene or a pause. The quiet clock only counts free time, so the first tip comes 150 s after the opening ends, then at least 120 to 180 s between tips (first hour stays quiet). One tip at a time, lowest `pri` first (ties: list order).
- If the player already did the thing (`done` conditions, e.g. opened the ledger), the tip is retired silently and never shown.
- Output actions from `STEW.tick(dt, snap)`: `say` (Steward within about 6 m: show as his speech in the parchment dialogue box) or `note` (not near: parchment note card, non-blocking, bottom left), both `{id,topic,title,from,text,ms}`; `hide` after 14 s; `journal` `{id,topic,text}` for the "How Oort works" page. Levels: Full, Light (pri 1 and 2 only), Off (`STEW.setLevel`, wire to settings Hints).
- `STEW.ask(snap)` (talking to the Steward, or a "Remind me" button in the ledger) replays the last 3 tips, or says there is nothing urgent. `STEW.book()` returns seen tips by topic for the journal page. `STEW.reset()` clears seen flags (settings "Reset hints").
- Does not duplicate barks.js (ambient chatter by workers) or opening.js (Selvari's gate and tour hints H-MOVE, H-SPRINT, H-TALK, H-FLOW, H-LOG, H-PICKUP, H-COIN). Steward tips use ids `T-*`; the tutorial design hints H-HUNGER, H-OVERLAY, H-SHOP, H-HAGGLE, H-SPEED, H-SEER and the U-* ladder cards overlap in topic, so wire ONE of the two systems for those topics (recommend this one: it speaks in voice, the H-* ones are plain UI text).

## Wiring (core thread), exact
1. Inline `steward.data.js` then `steward.js` in the game closure after dlg.js, opening.js, court.js and ledger.js.
2. `const ST_=STEW.create({seed:()=>WORLD_SEED, keys:{key_ledger:'L',key_log:'J',key_speed:'.',key_pin:'P'}})` (use the real bound keys from settings.js).
3. Each frame call `for(const a of ST_.tick(dt,snap))` and handle `say` (Steward dialogue box), `note` (parchment card, show `title` bold, `text`, auto hide after `ms`), `hide`, `journal` (append to the journal page). `snap` fields (all optional, missing means false):
   `openingActive` (OP.S.stage is not 'free'/'close' and tour on), `inDialogue`, `torrent`, `ride`, `scene`, `paused`, `stewardNear` (Steward within 6 m), `houses` (finished), `sites`, `people`, `beds`, `cove` (people sleeping in the cove), `amber` (count of amber needs), `bread` ('red'|'amber'|'ok'), `short` ('stone'|'timber'|'none'), `granary`, `purse`, `shops`, `court` (1 once seated), `seers`, `pathTier` (highest tread tier in view).
4. Events, call `ST_.on(name)` from the owning module: `ledger` (L opened), `demolish`, `stake`, `badharvest`, `torrentEnded`, `forecast`, `comet`, `shopOpened`, `haggled` (barks.js already sees "Haggle": reuse), `craft`, `petition`, `bond`, `raidWarning`, `raidDone`, `death`, `festival` (festival starts), `milestone`, `mount`, `sleep`, `speed`, `autosave`, `rename`.
5. Talk to the Steward: `for(const a of ST_.ask(snap))` as dialogue lines. Wake the Steward's own existing lines (STW_G01 etc., queen-and-court.md) unchanged; this only adds the tutoring.
6. Save: `OORT.save.register('steward',{order:96,save:()=>ST_.state(),load:v=>ST_.load(v)})` (about 600 bytes, junk safe). Settings: Hints Full/Light/Off to `ST_.setLevel`, Reset hints to `ST_.reset()`.

## Tuning knobs (guesses): `STWD.pace` `firstDelay` 150, `gapMin` 120, `gapJit` 60, `showFor` 14, `recall` 3.

## Not done
No browser run (not inlined in a build, no DOM). The `note` card styling is the core thread's call (use the parchment panel). The `raidWarning`, `raidDone`, `death`, `bond`, `milestone`, `mount`, `craft` events need the owning modules (setbacks and deaths, naming and bonds, mounts and carts, deep crafting threads) to call `STEW.on`; until then those tips just never fire. Lines are my drafts in Halvard's voice: Forest or the dialogue thread should tune them.
