# ADOPT: player skills and perks (`modules/pskills.js`)

27 Nov 2026, thread "Add player skills, perks and home". Test: `node modules/pskills.test.js` (37 checks, all pass). No edits to `build.py` or `src/`.

## What it does
- Four player skills, each 0 to 5, grow from use: **haggle** (`haggleWin` 6 xp, `haggleLose` 2), **climb** (`climbLedge` 1), **hunt** (`huntKill` 5, `huntTrack` 1), **craft** (`craftDone` 3, `craftFine` 2).
- Levels need 20, 60, 120, 200, 300 xp. Each skill gains at most 25 xp per game day, so grinding one action stops paying.
- Perks unlock at a level (`PSK.perks()` lists them; `PSK.effect(key)` reads the sum or product):
  - haggle 2 Tongue for Coin (+5 win chance); haggle 4 Old Dealer (+0.02 discount)
  - climb 2 Sure Foot (+0.05 slope speed); climb 3 Porter's Back (+10 kg carry); climb 4 Goat Stride (+1 ledge reach)
  - hunt 2 Quiet Step (flee x0.9); hunt 4 Clean Shot (+1 yield)
  - craft 3 Fine Hands (+0.1 fine chance)
- No `Math.random`. The caller seeds outcomes (`hsh`) as before.
- Save: section `pskills`, version 1. Version 0 (no section) loads with zero xp. Bad values clamp.

## Wiring (core thread)
1. Inline `pskills.js` before the first `OORT.init` (it has no dependencies). Browser global is `window.PSK`.
2. Set `PSK.ENV.day = () => <game day number>` from OORT.clock.
3. Set `PSK.ENV.craftLevel = () => Math.max(...['masonry','carpentry','glass','brass','cloth','food','light','trade'].map(l => CRAFT.skill(l)))`. The crafting lines stay the source for recipe levels; `craft` reads them and never writes them.
4. Set `PSK.ENV.emit = (n, p) => OORT.emit(n, p)`. The level-up event is `pskill.level`.
5. Call `PSK.act('haggleWin' | 'haggleLose' | 'climbLedge' | 'huntKill' | 'huntTrack' | 'craftDone' | 'craftFine')` at the moment each thing happens. Haggle: crafting.js and dlg-b4.js (b4Roll). Hunt: hunting.js. Climb: find the ledge-climb code with a grep for `climb` (not located yet).
6. Carry limit: `cfg.cap + yoke + PSK.effect('carryKg')` in crafting.js `capacity()`. Not wired yet, since crafting.js is another thread's file.
7. Register the save section: `OORT.save.register('pskills', {version: PSK.VER, order: 64, save: PSK.save, load: PSK.load, migrate: {0: PSK.migrate[0]}})`. Order 64 is free (crafting 63, dawn 62).

## Optional perk hooks (one line each, in the owning module; none is required for the build to run)
`PSK.hooks.<key>(base)` returns the base unchanged when the perk is not unlocked. Add the line where the module sets its own number:
- Haggle win chance (percent): `winPct = PSK.hooks.haggleWin(winPct)`, in crafting.js `haggle` or dlg-b4.js `b4Roll`.
- Haggle discount: `disc = PSK.hooks.haggleDisc(disc)`, same place.
- Hunt flee distance: `flee = PSK.hooks.fleeMul(flee)` in hunting.js (the `fear` set at line 64 or the flee at line 95 multiply).
- Hunt yield: `meat = PSK.hooks.yieldBonus(meat)` where a kill's meat is set in hunting.js.
- Craft fine chance: `p = PSK.hooks.fineChance(p)` in crafting.js where the "fine" roll is made (its roll stays seeded).
- Climb: see below.

## Climb hook (not yet found)
No module moves the player up a ladder or a slope with a skill check. `a.climb` is set on townsfolk only (barks.js line 149 reads it; the ladder state is `state:ladder`). The player's walk speed lives in the core build, so the climb perks (`slopeSpeed`, `reach`) need a hook in the core player code: `speed *= 1 + PSK.hooks.slopeSpeed(0)` on a slope, and `reach = PSK.hooks.reach(1)` for ledges. Until then `PSK.act('climbLedge')` has nowhere to be called from. Core thread to place it.

## Known gaps
- The perk hooks above are optional and not yet placed. Climb has no call site.
- Skill numbers are guesses; tuning is a separate pass.
