# ADOPT: Divination at the Quiet House (`modules/divine.js`)

27 Nov 2026. Implements Design "Seers, Omens and River Flow" v1.0 build ranks 1 to 6 (plan item B2). One file, original UI (DOM card, no assets), no edits to `src/` or `build.py`. Headless tests: `node modules/test-divine.js` (all pass). Every number is a tuning guess.

## Wiring (core thread)
1. **build.py**: inline `modules/divine.js` after the quiet/E4 blocks, just before the seeding marker (use `s.rindex`, same as `grain.js`). It declares `const DIV` and registers itself through `OORT.on('dawn')`, `OORT.on('hour', ..., {at:17})`, `OORT.save.register('divine', order 47)` and one `acts.push` (the Gauge Pillar). The UI half is deferred to `OORT.sub("world.seeded")` (game consts are in their temporal dead zone at load, so even `typeof acts` throws); the core thread workaround can go. Headless or without `document` it does nothing.
2. **Effects on the sim** (small, capped, mean-neutral; the table value stays the truth). Call these where the game already applies the step:
   - build pace: multiply by `DIV.buildMul()` (1 plus the omen variance, at most plus or minus 5 points). Hook where the town step sets `mul` (`quiet.js` line 139 and the sim's step modifier).
   - harvest: multiply farm yield by `DIV.harvestMul()` (Torrent harvest is ignored, the flood or bounty coin decides).
   - weather: pass the Sim Core 4.4 weather table through `DIV.weather(table)` (keys Clear, Mist, Breeze, Wind, Rain, Storm); it multiplies the omen's word by 3 and renormalises. The module ships a stand-in base table `WX_BASE` until the real one is wired.
   - Torrent exposed work: `DIV.workMul()` (0.75 untold, 0.875 told to the Workers, 1 for the first Torrent of a save), `DIV.scaffoldAccident()`; cave and rail gate: `DIV.gateOpen(caveIdx)`; shop boards: `DIV.price('bread'|'oil')`.
   - Event `flow.dawn` carries `{day, step, mods}`; the steward line goes to `log`.
3. **Town step truth**: the module reads each cave's step through `DIV.ENV.stepOn(ci, day)`, which defaults to `qlFl(cave, day + .3)`. So that the bell, the pillar, the HUD and the forecast agree, have the town step latched at dawn from `DIV.caveSt(0).step` (or leave the sim as it is and override `DIV.ENV.stepOn` to ask it). Forecast is correct by construction: tomorrow's roll is a pure function of (seed, cave, day, yesterday's omen), so a Vivid reading shows the real thing. Optional: set `DIV.ENV.flood=(ci,d)=>...` to share the sim's flood coin (default 50/50 seeded hash).
4. **Pillar position**: `DIV.PILLAR = {x:-10, z:-10, y:-20, r:2.6}` (inside the Murmur cave, below the stair at -21,-8). Move it to the real Gauge Pillar once the cave interior exists. The act is always available; gate it with `QH.q>=2` if wanted.

## How it plays
Hold the act at the pillar: four gauge buttons (or keys 1 to 4, each fills over 0.8 s, instant with reduced motion), L listens (rings the bell, 3 s), Enter finishes, 1 dr goes in the bowl (never blocks if the purse is empty). Pips: Faint (0 or 1) shows title and verse, Clear (2 or 3) adds the gloss, Vivid (4) adds the Forecast line. A free pip comes from yesterday's Scholars telling. After 10 full readings the Quick read button gives Clear.
Each signal shows a physical description (water at notch one, even ripples, a low toll, teal glow). N reads one band off, so the player learns by counting N. One telling a day: Workers, Scholars, Rulers and seers (25 dr from `mint`, Vivid only, once a day), Wardens (Clear or better), Merchants. Only true readings can be told. The Seers' Book (inside the card) lists pattern, omen and what happened next. Dusk warden warning before every Torrent; the first untold Torrent of a save is forgiven and the steward says which reading would have helped.
Money: the Court fee is a `mint` valve into the player's purse, the offering a `sink`, both through the existing `EC` functions.

## Calibration finding (needs a decision)
The design's N-signal table (2.2) assumes a sticky Markov river. The game's river (`qlFl`, three sines) changes step far more often, so measured over 40,000 cave-days, P(tomorrow differs | N noticed 0..4) is Still 34 69 91 97 100, Steady 41 77 93 99 99, Swift 43 76 93 98 100, Torrent 38 66 86 97 99, against the spec's Still 11 33 67 89 97. The tell still works (more N means change), but "0 N means calm" is false in this river. Two fixes: slow the river (a sim change) or keep it and show these measured numbers in the Seers' Book. DECIDED by Forest 27 Nov 2026: keep the river, show measured numbers. The Seers' Book now prints this table after 10 readings (hard-coded in `bookHint`; re-measure with test-divine.js if the river changes).

## Not built (follow-ups, ranks 7 to 10)
Tower desk and fees, price and event hooks beyond `DIV.price`, Ripple Tome item and home panel (`DIV.tomeHint` exists and is tested), seer ranks and the FEE_BASE reputation. Named Omens on scripted days (needs the docs thread's mapping). Home divining pool verse (HOUSE_13).

## Tests run
Same seed gives same omens; no omen repeats in 20,000 days; Torrent omens agree with the flood coin; Vivid forecast equals the next real step (40,000 checks); tome 69.9 percent exact and within one step; variance mean-neutral; Court fee 25 dr once a day; Workers told gives x0.875 and no accident; mercy; dusk warning before 647 of 647 Torrents; save round trip. Browser smoke test of the card and telling flow: no errors. Not tested inside the live game build (the core thread owns that).
