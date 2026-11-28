# ADOPT: player backgrounds and the reputation journal (27 Nov 2026)

Forest's decisions: the player picks a background at the start of a new game (flavour dialogue lines and a small starting edge, never a gate). The player's journal is an auto-written first-person diary whose voice shifts with town standing. Towns remember gentle moral choices for years. Humour is rare and character-driven. Magic in this world is overt (the blue flame is real, said plainly).

Files: `backgrounds.js`, `backgrounds.test.js`, `journal.js`, `journal.test.js`. Run `node oort-game/modules/backgrounds.test.js` and `node oort-game/modules/journal.test.js` (both pass). Nothing in `src/` or `build.py` is edited. Pure: no DOM, no Three.js, no unseeded random calls, no day numbers (`dawn()` is the only clock). No dashes in any text.

## 1. Backgrounds (backgrounds.js)
Six choices: Plain settler (no edge, the default), Quarry child (building 3 percent quicker), Ferry hand (20 dr more in the Chest), Seer's apprentice (forecast sureness +5 percent, magic stays open), Drover from the Far Road (carts and mules 5 percent quicker), Tithe clerk's child (bargaining 5 percent sharper).

- Edges are capped (purse 40 dr, multipliers within 5 percent). A test checks that no background has a key that locks or requires anything.
- API: `BG.list()` (for the card: id, name, blurb, note), `BG.pick(id)` (unknown ids become Plain settler, never refused), `BG.edges(id)` (clamped copy), `BG.line(context, key)` (seeded flavour line, or null), `BG.current()`.
- Contexts: `recognise` (a townsperson remarks on where you came from), `haggle` (an aside during a bargain), `build` (a building you finished).
- Save: section `background` v1, order 76: `{v, id}`. Old games load as Plain settler. `migrate:{0}` accepts a bare string.

### Core wiring
1. **New-game screen.** Show `BG.list()` as cards next to the scenario picker. On start: `BG.pick(id)`, then apply `BG.edges(id)` ONCE, at the start only (a loaded game does not re-apply it, the effect is already in the save):
   - `purse` -> `EC.chest.v += purse * DR`
   - `buildSpeed` -> the builder step multiplier (same place the weather workMult goes)
   - `carrySpeed` -> cart and mule travel multiplier
   - `haggle` -> the bargaining multiplier in `b4Roll`
   - `forecast` -> add to the Seers' sureness (90 percent base stays the same)
2. **Lines.** Recognise: in `talk`, the first time you speak to a townsperson each day, with about a 1 in 3 chance: `const l = BG.line('recognise', a.sid || a.name)`; say it through their voice if promoted. Haggle: `BG.line('haggle', shop.id)` as an aside. Build: `BG.line('build', lot.id)` when a building finishes. A null return means skip.
3. **Install.** `BG.install({ seed: () => WORLD_SEED, emit: OORT.emit })`.
4. **Save.** `svMod('background', 1, () => BG.save(), d => BG.load(d))`, order 76 (before naming 78).

## 2. Reputation journal (journal.js)
The diary is written in the first person. Each entry is written once, in the voice of that moment (the six standing tiers: Shunned, Wary, Newcomer, Welcome, Trusted, Beloved), so the same kind of day reads differently as the town warms or cools. Each kind writes at most once per game day. The place word in a line follows the background (the quarry, the quay, the Tower, the Far Road, the tithe table, the lane). A dry aside is sometimes added in the warm voices only, never in Shunned or Wary.

Ten kinds: `house`, `tier`, `bond`, `rename`, `demolish`, `rescue`, `raid`, `death`, `magic`, `gift`. The magic lines are overt (the blue flame over the Tower, real).

- Auto-wiring: `JOURNAL.hear(evt, data)` maps these events: `rep.tier` (tier), `bond.up` (bond), `name.set` (rename), `demolish.done` (demolish), `raid.end` (raid), `death` (death), `seer.reading` (magic), `house.done` (house), `gift` (gift), `story.deed` with kind `rescuer` (rescue). Unknown events are ignored. The core should call `JOURNAL.hear(type, data)` from its `OORT.emit` wrapper, or rename the events in `EVT` to match what it emits.
- Towns remember gentle choices for years. `JOURNAL.remember(key, weight)` with keys `bread_free`, `stray`, `fair_wage`, `quiet_word`, `kept_tree`, `shared_well` (weight 0 to 1, adds up, capped at 1). The weight fades by 0.9995 per dawn, a half-life of about 1,390 game days. `JOURNAL.recall(3)` gives the strongest remaining choices as plain sentences, for townsfolk talk or the ledger. Faint memories (below 0.02) drop away.
- API: `JOURNAL.note(kind, facts)` (facts: `name`, `place`, `tier`), `hear`, `remember`, `remembered(key)`, `recall(n)`, `rows(n)` (newest first, for a ledger page: `{at, t}`), `dawn()`, `count`.
- Entry `at` is a label from `ctx.when()` (the core's calendar string). Leave it empty if the core has none.

### Core wiring
1. **Install.** `JOURNAL.install({ seed: () => WORLD_SEED, tier: () => REP.tier(), bg: () => BG.current(), when: () => calendarLabel(), emit: OORT.emit })`. Call `install` after `BG.install`.
2. **Dawn.** Call `JOURNAL.dawn()` wherever `REP.dawn()` is called.
3. **Events.** Call `JOURNAL.hear(type, data)` from the `OORT.emit` wrapper (one line). Core emits for the kinds that have no event yet (`house.done`, `raid.end`, `death`, `seer.reading`, `demolish.done`, `gift`) can be added with the owning threads (setbacks has `death` and `raid.end`).
4. **Gentle choices.** Call `JOURNAL.remember('bread_free', .6)` when the player gives bread to a family that cannot pay, `stray` when they let a stray keep to the lane, `fair_wage` when wages are paid in full during a poor harvest, `quiet_word` for a settled quarrel without a fine, `kept_tree` for an old tree left standing, `shared_well` when the well is opened during dry weeks.
5. **Ledger (optional).** A Journal page using `JOURNAL.rows(10)` and `JOURNAL.recall(3)`. Guard it like the naming rows (hidden if the module is absent).
6. **Save.** `svMod('journal', 1, () => JOURNAL.save(), d => JOURNAL.load(d))`, order 80 (after reputation 79). Old saves load with an empty diary and no memory.

## Not done / for Forest
- Background choice is data plus API only. The new-game card and the flavour line placement in dialogue are the core's (it is not yet run in a browser; node tests only).
- The journal's lines are first-pass writing. Forest should read the six voices (Shunned to Beloved) and the six backgrounds' lines for tone before they ship.
- Event names in `EVT` are suggestions. The core can keep its own names and map them.
