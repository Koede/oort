# Kingdom of Oort: game source handoff (26 Nov 2026)

Live game: https://claude.ai/artifact/G4NQkB8RGzAcpaAFL13LuE (version 19). Publish `kingdom-of-oort.html` to that URL to keep the link.

## Build

Run from this folder: `python3 build.py` writes `kingdom-of-oort.html` (about 3 MB). Never edit the built file. `build.py` reads:
- `base.html`: the game itself (world, building simulation, supply chains, hill, player, HUD, house wiring).
- `chars.js`: the anime character runtime (Selvari, the Queen, `hiPose` LOD swap; `hiPerson` calls the NPC builder).
- `pack.json`: VRoid base meshes and textures (made by `/mnt/project-files/oort-characters/pack.py`).
- `dlg.js` + `dialogue.json`: the dialogue engine and data.
- `/mnt/project-files/house/oort-house.js`: the player's house (Opus module).
- `/mnt/project-files/oort-characters/npc/oort-npc.js` + `npc-atlas.json`: the townsfolk builder (Opus module).

`build.py` patches a few exact strings in `base.html` (`rep()` asserts each matches once). Edit with exact-string replacements too.

## Money and worksites (V12, V13)

- `econ.js`: spec v1.2 section 10A. Coin in integer tenth-drips, `pay()` with a conservation check (`ecCheck`), payday at 17:00 (`ecTick` in `sim`), tills, Hearth/Tower funds, Crown Chest, valves, scarcity prices, funded admission (`ecCanFund`, `ecMaxLots` in `startLot`), shop buying (`buy`, `goodPrice`), quest coin rewards. `test/te.js` runs 16 fast days and a purchase.
- `worksite.js`: read-only visuals: tools in hand (on the `L_Hand` bone for detailed models), blocks dressed on the banker, blocks cut at the quarry face, saw strokes and a beam sliding out, toppling trees, chip particles, work sounds, tally boards at the quarry, yard, sawpit and bakery. `test/tw.js` and `tw2.js` take screenshots.

- `smith.js` (V14): Nasir Anvilbridge arrives on day 2 and works a forge awning west of the mason's yard. Iron patterns are paid by the player (talk to him) or by the Steward after 5 days. He forges 3 tools a day; the workplace till pays, the worker's `a.tier` rises, and `toolM(a)` shortens their work time. Not built yet: the smithy building, steel and Blister Steel, wear and sharpening, charcoal, hover cards. `test/tsm.js` tests it.

- `paths.js` (V15): spec section 8. Saturating wear, dawn decay per tier, hysteresis back to grass, routing cost by ground tier, slope and a 40 percent attraction cap with personal route noise. Gravel (40 for 3 dawns) and cobbles (140 for 5 dawns, 1 rough block each, lanterns on a grid) are laid by 2 pavers paid by the Crown. Seeded old streets count as paved. `test/tp.js` tests it. Not done: flagstone fifth tier, siting score (8.4), the player's "pave soon" flag.

- Terrain v2 (V16): `bake.py` resamples the layout design's prototype heightfield (/mnt/project-files/oort-design/layout/heights.npy) onto the game grid with flat pads for the works, writing `hgt.json`; `build.py` swaps `hT()` to read it. Sawpit and mill blocks are lifted with `PUTY`. The old terrace walls are off. No river water yet.
- `hamlet.js` (V16): a new game is a hamlet (1 builder, quarrier, mason, farmer, baker, porter; 3 cottages and one house rising). `hmArrive` brings one newcomer a dawn when bread and beds allow, in the most-needed job; `CIVIC` brings seers, merchants, wardens, scholars, the Steward and the Queen by population, starting their buildings. Sites at once = builders/2. Full output bays stop production. Materials are no longer teleported to a site: porters haul them to the stack in front of it, and the stack shows the real count (`hmStacks`). `test/tg2.js 40` runs 40 days and takes aerial shots.

- `river.js` (V17): the Murmur on the surface along the layout design's river line, level by flow step, banks clamp it, solid to walkers except three fords, the Swallow sinkhole. Injected before the seed block.
- `grow.js` (V18): replaces `findSite` with the layout thread's growth algorithm (growth-sim.py): plots cut beside worn paths using the path's local direction, setback by density, door facing the path with wobble, alleys between neighbours, kind affinity (homes near plaza and yards, domes near the plaza, towers on convex high ground). `grPioneer` wears a new trail out from the edge of town every other dawn. tg2.js prints nearest-gap CV and yaw dispersion.

- V19: engine E0+E1 adopted (step 1 of ADOPT-E0-E1.md: fixed 0.1 s clock, `simStep` on the tick hook, F3 overlay). Each new game gets a random world seed (`WORLD_SEED`, logged to the console); `?seed=N` in the URL fixes it, and every test passes `?seed=20261126` (or `SEED=` env). Civic arrival thresholds shift by -2 to +2 per world. Not done: rng step 2 (named streams), E2 hooks.

## Dialogue

`python3 dlg/conv.py /mnt/project-files/oort-dialogue/ dialogue.json` converts the 16 Game Bible pages. Wired now: 73 named people with greetings, state-aware lines (flow, time, hunger, shortages, finished houses), simple reply choices (keys 1 to 3, or click), and speech-bubble barks. `dlg.js` gives each agent `a.pn` (a persona) and `a.own` (1 when the agent is that named person). The old dynamic lines stay as `talk0`.

## Not done (Forest's latest ask, 26 Nov, "code all of that into the game")

Nothing was coded on these yet. Order planned for stability, republishing after each milestone:
1. Node-graph conversations: Queen (QF first meeting, QX1 to QX6), court (STW, HER, CHA), farmers (EXCH_*), merchants (branches A to D), seers (exchanges 1 to 4). `dlg/graph-rows-sample.txt` holds every graph row, which shows the five table shapes. The current converter skips them.
2. Selvari's staged opening (OPEN-S1 to S5) and tour (TOUR-S1 to S8 and CLOSE), in `selvari.md`. The game's own tour is `guideE`/`guideNext` in `base.html`.
3. Shops from `shops.md` (names, keepers, stock, prices, haggling, closing times) and quests and HUD prompts from `interactions-prompts-and-quests.md`.
4. Footpath design: https://app.notion.com/p/424cdca3772a81c8b86dd4f484019ee5 (not yet read). Trails today are in `base.html` under "footpaths" (Helbing active-walker wear, A* preferring worn ground).
5. Quality-of-life design: https://app.notion.com/p/424cdca3772a81038d9cd6bd6b52f65c (not yet read; `/mnt/project-files/oort-design/qol-and-synergy.md` has Forest's decisions: cart or lift fast travel with skip, gentle failure by default, offline cap of 8 game days).
6. Still open from before: Opus architecture review steps 2 onward (seeded RNG per lot), simulation core spec, save/load (must save `a.npcSeed`).

## Testing

Copy `test/*.js` and `test/three.min.js` next to the built file. `node t.js home plaza night ...` takes named screenshots and runs a fast simulation check; `node td.js` checks dialogue; `node c.js warden:1.6:0:0:0:1 ...` takes character close-ups; `node tn.js` checks the NPC builder. They need Playwright's Chromium (pre-installed in cloud sessions) and serve three.js locally because the sandbox cannot reach the CDN.

## Gotchas

- Game daylight is about twice a normal scene (sun about 1.15 plus sky 0.84, no tone mapping). Imported modules need their materials dimmed: the NPC builder's toon ramp is darkened in `hiPerson`, and the house's materials are scaled by 0.74 in `base.html`. Daylight also dims while the player is indoors (`inK`).
- `hiPose` creates at most one detailed character per frame, and waits up to 20 s for the NPC builder's atlas to decode.
- The VRoid base licence is still unconfirmed by Forest.

## Version 20 (26 Nov 2026): Great Bazaar stage 1, the Market Ring
- bazaar.js (injected after hamlet.js). A new game has a plain Green (basin and armillary only); rings and spokes, the three arch gates and the four lamps are held back.
- Unlock at dawn (no timer): shops with a keeper + forge >= 4, 100 people, a working mill (farmer and baker), and 60% of the A* route from the Green's edge to the oven at gravel wear (>=40). Stall guard: after 8 dawns with everything else ready, 25% road is enough.
- On unlock the festival floor (r 5-18 m) is queued as cobble PAVE cells (bz flag) for the pavers; when laid, bzPaint + bzGates, then 2 stalls per dawn up to 24, sited by the stall score in the 18-30 m ring, trade picked by the fewest stalls among trades the town supplies (BZT: bread, grain, carved stone, timberware, ironmongery; plus each keeper shop except SHP-01). Stall acts sell goods (paid to the matching till) or open the keeper's shop menu.
- Growth: arrivals per dawn 1+pop/25, beds 8+built*(4+min(3,built/10)), builder share 4+pop/4, immigration cap 160. On seed 20261126 the town reaches 100 around day 65, the ring opens about day 72, 24 stalls by day 91.
- Tests: test/tbz.js (forced ring, shots), test/tg2.js N (growth, prints BZ.why, g_bz.png). __oort.BZ, bzForce(), bzRoad(), bzReady().
- Known: bread stockpiles (the baker cap in hmFull doesn't bite); pop hits the 160 cap by ~day 86; keeper-shop stall canopies are all violet tones.

## Queue after v20 (coordinator, 26 Nov)
1. QoL v1.2 section 9 first-playable cut (Notion 424cdca3772a81c29fa9f7d3756a8d0c88).
2. Economy: apply oort-game/econ/CHANGE-LIST.md section B (12 items) to econ.js; read oort-game/econ/REPORT.md (reading fee 8 vs 3 dr, Tower floor 60 vs 250, hamlet and seasons food stall growth).
3. QA bugs in oort-game/qa/ (draw calls over budget, 128 ms sim hitch, Crown Chest starts at 0).
4. Engine E2 plug-in step, oort-engine/ADOPT-E2.md (replaces fragile build.py patches).

## Version 21 (26 Nov 2026): QoL first cut (qol.js, injected just before OORT.init, qlInit() after it)
- Done: sprint x1.8 (not in conversation); click-to-walk (ray march to terrain, astar route, ring marker, stops 1.15 m from a clicked NPC, any move key cancels, gives up after 1.5 s stuck); time Pause/x1/x2/x4/x8/x16 (SPD, spI=0 is pause; T cycles, P pause, -/+), auto-drop to x1 for talk (interact + gShow), Market Ring opening, first Torrent, new slowdown warning; omen forecast line (qlForecast, 90% right, hash of seed and day); slowdown cause on the status line (qlWhy); Settings panel O (preset, difficulty stored only, text size zoom, money coins/drips via fmtC, hints flag, reduced motion head bob, low-spec pixel ratio 1 and no chips, auto-drop toggles; localStorage 'oort.settings'); Ledger panel L from EC.pl (player transfers recorded in pay()); low-spec suggestion under 30 fps for 20 s.
- Name clash: QS is the quest state (qst.js). Settings are QO.
- Not done: autosave/resume/away summary (needs a full save format; engine E4 or our own), quest next step, waypoint trail, needs overlay, simple figures above x4, pillar/journal forecast spots, the Hard/Standard difficulty effects (no bad events exist yet).

## Version 22 (26 Nov 2026): needs overlay, quest next step, waypoint trail
- Needs panel N (ndRows/ndDraw): Water (no water system yet, always ok with a note), Food (bread / pop days), Bricks (ashlar / 3-dawn average delivered, ND.ash counted in ecDeliver), Workers (sites short of builders vs free builders). Word + mark + colour, hover title gives the number, pulses once on first amber.
- Quest HUD: distance and compass word to the step, a wait note when the person hasn't arrived or no site is open, max 5 active (was 3), pin marker, J cycles the pinned quest. __oort.qForce(id) for tests.
- Trail (trTick): 20 glow motes every 2 m along astar for the next 40 m to the pinned quest's target, re-routed each second, hidden in caves (y target) and within 3 m; screen-edge arrow when the target is off screen. Not yet: saved pins list, "last seen near" for unmet people.
- Autosave waits for engine E4 (coordinator, 26 Nov): ADOPT-E4.md will arrive from the engine thread.

## Version 23 (26 Nov 2026): economy aligned with econ/CHANGE-LIST.md section B
- Applied: 1 reading fee 3 dr a head (EC_FEE, __oort.setFee for tests); 2 Tower floor 250 x min(1,pop/300), capped by what the Chest holds; 3 pilgrims x(1+min(30,.08 built)/40); 4 spending = share of the day's disposable income (a.dsp = wage - tithe - rent - bread) plus 5% over the purse cap; 5 Chest starts at 2,000 dr (fixes QA "Crown Chest starts at 0"); 6 Queen and rulers unpaid and out of payroll below 300 people; 7 idle builders get 25% of band from the Chest; 8 ecMaxLots = min(hmSites, 12, 1+workers/15); 11 the Crown no longer covers the Hearth and Tower Funds.
- Fixed a bug: ecClient charged every hall, dome and tower to the Tower Fund. Now only the 'great' lot is the Tower Fund's.
- Hamlet tuning (ours): until the 'great' lot exists the whole works budget goes to the Hearth Fund (no idle Tower pile).
- Not applicable / deferred: 9 Court tell fee (no Court-tell code exists yet; use 25 dr when it does), 10 seasons food model (separate milestone, Forest wants full seasons), 12 the python scenario run (game check instead: test/tec.js, coin per head 89 to 135 dr over 70 days, inside the 60 to 250 band).
- Effect on pace (seed 20261126): 65 people at day 66, 100 at about day 90, Market Ring opens day 99 (was 72). Money is now a real limit on building.
- Queued (coordinator, 26 Nov): optional private asset-pack loader. Index JSON in /mnt/project-files/oort-assets/private-pack/ (3D modeling thread will message). Look up models by stable id, fall back to procedural models when missing. Personal-use licence: never inline the pack into the public build; load it as a separate private bundle. After the QoL list and E4 save.

## Version 24 (26 Nov 2026): QA performance fixes
- Sim hitches (QA smoke: max 128 ms, 5 steps over 20 ms): all were astar searching the whole grid for unreachable targets. astar now stops after 7,000 expansions and returns the path to the closest cell reached, then a straight line. test/tprof.js: no step over 15 ms in 30 days.
- Draw calls (QA: 405 at spawn, 505 at crown, budget 400): agents were 8.6 meshes each. lodTick() draws people beyond 32 m (20 low-spec) as one InstancedMesh of class-coloured figures, hidden past 220 m; house furniture (small meshes inside the footprint, not roof or ceiling) hides while the player is outside and over 6 m from the door. Day 41: spawn 562 -> 231, crown 766 -> 312, street 190 (test/tdc.js).
- Asset pack ready (modeling thread, 26 Nov): /mnt/project-files/oort-assets/private-pack/ README.md + index.json, 22 assets (char.guard.female 14 clips, char.hero.*, char.body.*, animals without clips, sky.birds, creature.sea_leviathan, props incl. prop.bed CC-BY credit Jordan F, prop.merchant.set). Never inline in shared artifacts.
- Forest (26 Nov): render the quarry face rocks with the pack's nature rock models and let them shrink or fade as stone is taken; fall back to the procedural quarry without the pack. Forest's upload: free_pack_rocks_stylized.zip (the modeling thread converted it into the pack).
- Pack update (modeling thread, 26 Nov): quarry/quarry.rocks.glb nodes quarry.rock.1..5 with stages s0 (full) to s4 (stub), plus quarry.chip.1..5 rubble; swap stage as the quarry's mined amount rises. nature/nature.kit.glb (62), nature/forest.kit.glb (61), village/slavic.* (213, heavy, needs decimation). Kits are grids of top-level nodes; look pieces up by node name.
- Forest (26 Nov): the pack's quarry rocks REPLACE the previous quarry rocks (not beside them).

## Version 25 (26 Nov 2026): engine E4 save and resume adopted, away summary
- build.py applies oort-engine/adopt/e4-build-patch.py (inlines e4-game.js before seeding). GAME_VERSION='v25' (declared after WORLD_SEED). Autosave after each dawn and on tab hide; resume newest on load; ?new skips; ?resume=manual.
- awResumed(meta) on 'save.resumed' (qol.js): catch-up of real time away at x1 (DAY=480 s a day), capped 8 days, run sliced with step 1 s and fast=true (about 4 s in headless SwiftShader for 8 days; the spec's under 2 s is not met there), then a card of up to 6 lines (built, newcomers, events, short needs, quest or place). Shows only after >= 1 game day away.
- test/e4-tsave.js passes with the small drift the engine thread described (a few real-time frames before the snapshot); test/taw.js forces an 8-day away card.
- Not done: Download and Load from file buttons (E4 has an import slot; the artifact viewer blocks downloads without the downloads capability), resume screen with picture, house save hooks.
- Layout spec 16.2b (layout thread, 26 Nov): 12 foundational buildings, each eligible from city state; each new site rolls p=min(1, 6%+5% x n) for n ordinary buildings since the last while something is eligible, forced at n=16, 8-day stall guard forces a missing producer, seeded stream 'foundational'; completion bell, "New in town" card, journal, map marker, barks. 16.1 opening state hamlet of 11 people, one builder. Build-order additions 16.11 (2a, 5a, 5b, 5c). Not yet implemented.

## Incoming design notes (26 Nov, not yet built)
- Town Hall house: home-customization.md section 0 v2.0, build order 0.10 (loft mezzanine for HOUSE_03/04/07/08, hall grows H0 to H3, wings via Selvari). Start with step 1: loft, stair, level-aware inside() and cutaway.
- Terrain spec v1.1 section 7: no cave or river mouths in cliffs; Quiet House at about (-14,-8) with trapdoor, cellar, 20 m spiral stair to the Murmur; Deep Roar via 100 m gallery; Swallow grate at (22,-24); discovery by day 6; diviner visits. Drop the Murmur and Deep Roar mouths.
- Ore chain: blacksmith-and-resource-sites.md section 13 v1.1, build order 13.10 (ore goods, seeded 'ore' stream, miner sub-role, charcoal, Bloomery as foundational, forge on local bars, tool-less workers at 0.5x). Starts after Nasir arrives.
- UI kit from Forest at oort-design/ui/_private-unlicensed/ (CATALOGUE.md): no licence, prototype only, do not embed in the published game.
- Pack additions: props/mining.kit.glb (mining.PP_*), prop.swords and prop.weapons.rpg recoloured with PP palette, nature/flower.blue_tulips.glb, nature/cozy.kit.glb (licence forbids sharing raw files), quarry/quarry.ore.glb (ore stages). Render note from the modeling thread: palette colours look dark without sRGB handling.

## Version 26 (26 Nov 2026): private asset pack loader, quarry rocks
- pack.js (injected before OORT.init; pkInit() after). If pack/index.json is beside the page, pkGet(id, ref) returns a Group for a node id from the asset that lists it (superseded assets skipped). Built-in GLB reader (static meshes, Lambert, baseColor texture/factor, colours lifted x1.45 for the game's linear lighting); no skins or clips yet. Pieces are re-centred (x, z centre, base y=0) because quarry.rocks.glb keeps authoring offsets; ref shares s0's offset so stages line up.
- The artifact host does not serve .glb: each pack file is published as <file>.json {"b64":...}; the loader tries the raw file, then the .json.
- Quarry: with the pack, the procedural face blocks and loose stones (H instances QF0..QF1) are zeroed and five boulders stand at the foot of the face, scaled 1.25. ST.mined counts rough stone hauled (saved with ST); each boulder yields QR_CAP=120 over stages s0..s4, the next one starts after; after all five, the face starts fresh. Chips and pebbles are scattered statically.
- Two builds: the public game (https://claude.ai/artifact/G4NQkB8RGzAcpaAFL13LuE) has the loader but no pack. Forest's private build is a separate artifact, https://claude.ai/artifact/4BvGemMtMkJc69XfzFCN9G, published from scratch private/oort-private.html with files pack/index.json and pack/quarry/quarry.rocks.glb.json. Never add pack files to the public artifact.
- Next for the pack: characters with clips need a skinned loader (GLTFLoader can't be fetched in the sandbox; the jsdelivr r128 examples/js/loaders/GLTFLoader.js can be loaded at runtime in the browser instead), animals with procedural gaits, props by fit tag, ore stages for the ore chain.
- Castle spec v1.0 (oort-design/castle.md, castle thread 26 Nov): seeded castle generator + castle.json headless (tests section 12), royal ground, nav 'horse' layer and carriage ramp in the terrain bake; Pale Lodge at pop 300 via 16.2b chance, Crown Works stages gated on state (max 2 sites, 35% surplus, 55% payroll cap); stables outside the wall downwind. Build order section 11. Not started.
- Forest (26 Nov): the farm has a windmill that mills the grain. At the seasons milestone route farm grain through the windmill (grain, flour, bread) and place the windmill on or beside the farm (today ML is at 112,-82, fields near 86..111,-18..-37).
- Forest (26 Nov): processors sit near their source: bakery near the windmill and farm, mason's yard near the quarry (today MY is far from QW -128,-150). The layout thread is writing siting rules; apply when they land.
- Assets (modeling thread, 26 Nov): PRIVATE animal.fish (+ animals/fish.swim.js vertex shader, fish.species.json tints, draw schools instanced), prop.coin.drip/shell/ring (spin and pickup clips), prop.purse.pile, prop.coin.heap. SHAREABLE kit oort-assets/models/dist/oort-models.js: mine (ADIT, MINE_SUPPORT, RAILS, RAILS_CURVE, ORECART, BLOOMERY), fishing (PIER deck y .9, BOAT, NET_RACK, NET_PILE, FISH_STALL), temple (T_COLUMN v0-2, T_TYMPANUM, T_ACROTERION v0-1, T_ALTAR, T_DOOR, T_BELLCOTE, T_HOIST).
- Fishing spec v1.0 (oort-design/fishing.md): build order section 13 G1..G9 (G1: world/fish.json + pure daily stock step, tests FT1..FT4). Fisher Station 1 job 6 dr; Fishers' Quay foundational at pop 100; fish unit = half a loaf, max 40% of food, fish crew max 25% of food crew; save section 'fish' (section 9); shoals instanced, <=8 draw calls. Econ sim SF0..SF3 before dish prices. Cove water level open (world thread).
- Terrain spec v1.2 section 6.4: sea surface y=-12.0 (not -1.3), cliff foot -14; sea patch grid 4 m cells x -200..200, z 8..120 (-14 foot, -22 at 45 m, -30 at 180 m). Fishers' Cove notch at x=0, z 12..22 (28 m wide) below Promenade gate (0,4); quay pad y=-11, x -7..7, pier to z 34; Cove Stair 36-step switchback; Cliff Hoist x=+10 z=8, 11 m lift (nav link cost 4); notch real mesh at 2 m cells plus hero rocks; boats at y=-12.
- Pack additions (26 Nov 17:48): nature/mushrooms.kit.glb (+mushrooms.seasons.json; older mushrooms superseded), nature/seasonal.trees.glb (64 variants by season) and seasonal.rocks.glb (66, .snow variants; map in seasonal.seasons.json) for the seasons milestone, crystals.kit, snow.kit, winter.kit, lowpoly.nature.kit, castle/castle.stonewall.glb, village/mega.kit.glb (unsplit). Shareable kit fishing group grew (F_FISH 0-2, SKIFF, COVE_BOAT, LUGGER, FISH_STAGE, QUAY_SLAB, BASKET, ROD, NET_POLES, DRYING_RACKS, SMOKEHOUSE, DISH_*).

## v27 (26 Nov 2026): pack models move (private build only)
- pack.js GLB reader now does skins, bones and clips (no loader library). Skins bind with an identity bind matrix (glTF rule: mesh node transform ignored); this fixed Selvari's raised arms, the clips were fine. pkBox measures skinned bounds.
- People: the 14 nearest townsfolk within 24 m (6 within 14 m in low-spec) wear pack characters (hero/body male/female); wardens are Hoplite Chan with her own clips; Selvari wears char.selvari. Seers, rulers and the queen stay procedural. Clip follows the routine: walk, carry, mine (cut/chop), haul (reap/bake/load), hammer (place/work), idle. a.carry box stays visible.
- Animals (index.d/animals-rigged clips): 3 horses on a pasture south of the fields, 6 hens in the fields, 3 dogs that follow a townsperson, 3 cats (one at your door), 3 deer by the woods that run from you, 4 rats by the bakery after dark (no rig, slide and bob). Sleep at night.
- Two bird flocks (sky.birds Scene clip) circle the town; hidden in low-spec.
- Props: Crown Chest by the Town Hall door opens as you come up, drip/shell/ring coins spin over it; coin heap and purse pile; stall goods by trade on every Market Ring counter plus a barrel or sack; mining kit cart, tools, crate, barrel, lantern at the quarry; armour rack and spears by the forge once the smith arrives.
- Procedural bone driver (pkProcRig/pkProc, PK_PROC map) kept for rigs with no usable clips; unused now.
- Not yet: seasonal trees and rocks (seasons milestone), fish schools (fishing milestone), mega kit houses and stalls, castle kit.
- mkpack.py builds pack/ (index + base64 .glb.json, 26 MB) for the private artifact only.

## v28 and v29 (26 Nov 2026): furniture, trees; handoff to the Sonnet core thread
- v28: the Town Hall rooms are re-skinned (pkHouse in pack.js). The pack bed replaces the rope bed (HOUSE_03 parts 0 and 1 hidden). The Wardrobe from the merchant set replaces HOUSE_08. Chair1 x4 replaces the dining chairs. Also added: BookShelf1, Shelf, Stool, RegalChair, and decor items (lamp, books, crystal ball, purse, scroll, lute, jugs, mug, roll, cutting board, bottle).
- How the re-skin works: build.py tags each house part group with userData.it (the action id) and userData.k (the part index), and pack.js hides those groups. Actions are unchanged.
- v29: the seasonal tree families (10 summer variants) replace the cone trees, through instanced meshes per family part (pkTrees and pkTreeSet). Felling and regrowth are synced through the setTree rep. The cost is about 294k triangles for 300 trees, so a cheaper LOD is still needed.
- Mega-kit houses: wired as a ghost plan that swaps on completion (pkKits). They are turned off (PK_KIT_ON=0) because the split kit houses are untextured grey and white slabs (shots/v29-kit-house-rejected.png). Forest's rule: kits are only a planned target, builders still lay every brick.
- Full source mirror: oort-game/src/. It holds everything build.py reads, plus three.min.js and private/oort-private.html.
- Build: cd src && python3 build.py gives kingdom-of-oort.html. Then sed the title to "Oort Private Build" into private/oort-private.html.
- Pack: python3 mkpack.py makes pack/ (index plus <file>.glb.json in base64; the host rejects .glb). Edit the want list in mkpack.py to add assets.
- Publish: Artifact url https://claude.ai/artifact/4BvGemMtMkJc69XfzFCN9G, file_path private/oort-private.html, root src/, files {pack/index.json, pack/<changed>.glb.json}. Pack files never go in the public artifact G4NQkB8RGzAcpaAFL13LuE.
- Tests (oort-game/test): tpk2.js (people), tpk2g.js (guards), tph.js (inside the house), tkit.js (lots). They route http://oort.test/** from disk, so run them from src/ with three.min.js there.
- Note: another thread is writing oort-assets/private-pack/oort-pack.js, a loader that duplicates pack.js. Pick one. pack.js already handles skins, clips, people, animals, birds, props, the house and trees.
- Next in the queue: the Quiet House and Gauge House cave front, the foundational chance rule (16.2b), the windmill grain chain with processors near their source, seasons (swap tree variants, then seasonal rocks), ore veins at the quarry (quarry.ore is already in pack/), fish shoals (fish.swim.js), the temple, the castle (kit as ghost target only), and the leviathan.
- Correction (18:23): the modeling thread dropped oort-pack.js, so keep pack.js. The gaps it lists are in oort-assets/private-pack/INTEGRATION-NOTES.md: fish swim shader, season variant names, and superseded mushroom ids. Selvari's root rotation is already handled: the loader binds skins with an identity matrix.

## v30 (26 Nov 2026): Town Hall loft (private build v5)
- oort-house.js v2.0: loft is the attic (deck top y 3.3), stone stair on the hall east wall, HOUSE_03/04/07/08 live upstairs, colliders carry lv (0 ground, 1 loft), actions carry dy. house.floor(x,z,t) gives the game level surfaces; HALL_01 to HALL_07 and the Steward desk added; door hours.
- Game side lives in src/townhall.py (exec'd at the end of build.py, one line). pack.js bed and wardrobe moved to loft coords. Build from a copy of src with hgt.json beside build.py (it is in oort-game/, not src/).
- Test: scratchpad-style climb test (hold W at stair foot, local (0.4, 4.2)) reaches y 3.3.

## Town Hall v2.1 (26 Nov 2026, Town Hall thread): walkable rooms, Forest's furniture
- oort-house.js v2.1: furniture slots (home.slots: name, x, y, z, ry, box w/d/h, front +z, stand-ins to hide); colliders come from the slot box, so walking room is the same with or without the pack. Rooms re-laid with about 1 m aisles; loft knee walls +1 m (outside footprint unchanged, Forest's choice). Office desk faces the door, secretary behind it (home.office, home.officeRy). Cellar walls and furniture now block (townhall.py: HLV===-1 test). Open front door leaf and the hanging basket have colliders.
- pack.js pkHouse is slot-driven: PKF maps slot -> pack model, PKD places small things on tables and shelves by raycast. 34 of 34 slots filled. Pack furniture hides with the interior LOD (pkHouseLod in pkTick).
- New pack asset house.furniture (33 slavic pieces, LOD0, 11k tris) lives in /mnt/project-files/house/pack/; mkpack.py appends it. Any private publish must send pack/index.json from mkpack (it lists house.furniture) and keep pack/props/house.furniture.glb.json.
- Walk test: flood fill with the game's own movement rules (Town Hall thread's an.js): every interior use spot reachable, no reachable cell inside furniture (only the stair itself shows), with and without the pack, with all upgrades built. Room screenshots: /mnt/project-files/house/townhall-v2.1-rooms.jpg.
