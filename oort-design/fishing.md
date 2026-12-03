> Version 1.1, 26 Nov 2026. Design only, nothing here edits the live game. Forest's request: add fish to the game. Schools of fish can be seen, there are fishermen, and they catch, cook, then sell what they caught. Every number is a tuning guess (TG) to check with the economy simulator (`oort-game/econ/econ_sim.py`). Anything marked (proposed) needs Forest or the owning thread.
>
> Reads with: Simulation Core Spec v1.2 (5.5, 7.5, 10A), Economy Report (`oort-game/econ/REPORT.md`), Living World spec (3, 5, 7, 7A, 9, 10, 11A), World and Terrain spec (sea, gorge), Buildings and Bazaar (catalogue, stalls 3.6, markets 3.9), NPC and AI (7.3, 8), Organic City Layout 16.2b, Seers, Omens and the River, Blacksmith and Resource Sites (tool tiers), Creatures lore.

## 0. Summary

- **Where fish live.** Four waters: the river pools in the Murmur Gorge, the cove banks under the promenade (shallows, 0 to 45 m out), the outer shelf (45 to 180 m) and deep water (180 to 300 m). Boats never go beyond 300 m, so they never meet Hillback (350 to 650 m).
- **Schools you can see.** Shoals are real objects: they move, shimmer, scatter when the player, a boat, a heron or a gull comes close, thin out when the water is overfished, and are seen best from the promenade, the Fishing Pier and the river bridges. Seasonal runs, weather, time of day and the river's step change them. In the evening the river shoals give a folk forecast of tomorrow (a hint, never a fact).
- **Eleven species.** Ten new (ANI-38 to ANI-47, proposed) plus the existing Silver Carp (ANI-05), each with a Codex hook and a month-by-month availability.
- **Fishermen.** A new job class in Station 1 (fisher, 6 dr a day) with a Station 2 boatman (8) and roper (8) and a Station 3 quay clerk (8). Tools: hook and line (smith, three tiers), nets (roper), boats (boatwright). Five new buildings: Fishing Stage, **Fishers' Quay** (foundational, see 4.3), Boat Shed, Drying Racks, Net Loft and Ropewalk.
- **The chain.** Fish are caught at dawn, hauled, gutted, then sold fresh, grilled, smoked, salted or dried. Fresh fish is a relish and a **buffer for the hungry gap** (Thawmere to Greenledge), not a second staple. It cannot stall the city: bread stays canonical, fish crew counts inside the food crew, and people only switch to fish when bread is dear.
- **Numbers at 300 people.** About 130 fresh-fish units a day landed, 8 to 10 people in the fish trade (under 3 percent of the city), about 65 dr a day wholesale, 17 dr a day to the Crown in tithe. Fish price moves at most 4 percent a day like every other price.
- **Player.** Buy fish dishes, read the shoals from the promenade, and later fish with a rod. Bad catches show in the needs panel with plain causes. Two festival proposals and a hook into F09.
- **Cost.** Shoals are instanced and shader-swum: at most 6 extra draw calls and 60,000 triangles in view on High, inside the living-world budget of 60 draw calls and 400,000 triangles.

### Adopted defaults (coordinator, 26 Nov 2026; Forest may still change them)

1. **Fishers' Quay is a foundational building** (unlocks boats and sea fishing), the Fishing Stage is an ordinary building.
2. **Fresh fish is a relish, not a staple**: one fish counts as half a loaf, and fish can never be more than 40 percent of one person's food.
3. **Sea level is y = -12.0 m** (World spec v1.2). The cove notch is at x = 0, z 12 to 22 below the Promenade gate. The Quay landing pad is at y = -11 (14 by 10 m) with a 12 m pier, a 36-step Cove Stair, and the Cliff Hoist (LG09) at x = +10, z = 8.
4. Silver Carp are **never sold**: a caught one is released, and F09 is their day.
5. Folk forecast from shoals: **80 percent right, only a hint, cannot be "told" to classes.**
6. Both festival proposals (Blessing of the Boats, Thawmere 15; Herring Supper, Cragharvest 12) are adopted.

## 1. Where fish live

| Zone id | Water | Distance and depth | K0 (fresh-fish units) | Regrowth r a day | Seen from | Who fishes it |
| --- | --- | --- | --- | --- | --- | --- |
| Z-R | River pools: Murmur Reach (East Meadow bank), Murmur Bend, the Still Pool run, below the two falls | Bed +0.3 to +1.6 m of water (Living World 7), pools to 1.2 m | 1,500 | 0.12 | Bridges, the Bend ford, bank paths, the Fishing Stage | Bank fishers, Fish Weir (FM07), Fishing Stage |
| Z-C | Cove banks under the promenade | 0 to 45 m seaward of the cliff line, 3 to 10 m deep | 8,000 | 0.08 | Promenade, Shelf Row, Seers' terrace, Fishing Pier | Pier and quay fishers, skiffs and cove boats |
| Z-O | Outer shelf | 45 to 180 m, 10 to 40 m deep | 12,000 | 0.07 | Crown lookouts (glints only) | Cove boats |
| Z-D | Deep water | 180 to 300 m | 8,000 | 0.05 | Nowhere (boats only) | Luggers (boat tier 2) |

The hard rule: no boat leaves the 300 m limit (the sim clamps the route). Hillback's band starts 350 m out (Living World 7A.1), so a sighting is something the fishers watch, not a danger.

**Stocks, not fish counts.** Each zone holds a stock `S` in fresh-fish units (`fe`, one standard gutted fish, about half a loaf of food). The carrying level `K` follows the month (table below). Stocks regrow logistically and are never allowed below 30 percent of `K` (gentle failure, no extinction).

```
K_z(month)  = K0_z × seasonK[z][month]
S_z        += r_z × S_z × (1 − S_z / K_z)  + runIn_z(day)  − landed_z(yesterday)      // at dawn
S_z         = max(S_z, 0.30 × K_z)
stockFactor = clamp(S_z / K_z / 0.6, 0.35, 1.2)     // multiplies every catch in the zone
```

| Zone | Stillwane | Rimefall | Thawmere | Brightwater | Greenledge | Sunspill | Highsun | Lanternhaze | Reedfall | Cragharvest | Dimwater | Ashtide |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Z-R | 0.6 | 0.6 | 1.0 | 1.2 | 1.3 | 1.1 | 0.8 | 0.8 | 0.9 | 1.0 | 0.8 | 0.7 |
| Z-C | 0.5 | 0.5 | 0.6 | 0.8 | 1.0 | 1.3 | 1.4 | 1.4 | 1.2 | 1.0 | 0.7 | 0.5 |
| Z-O | 0.8 | 0.8 | 0.8 | 0.8 | 0.9 | 1.1 | 1.2 | 1.2 | 1.2 | 1.3 | 1.0 | 0.9 |
| Z-D | 1.3 | 1.3 | 1.0 | 0.7 | 0.5 | 0.8 | 1.3 | 1.3 | 1.0 | 0.8 | 1.0 | 1.2 |

A small stock script (grown from these numbers, 3 game years, fishing effort following demand) gave: at 100 people the cove never drops under 0.7 of its level; at 300 it dips to about 0.4 in the spring hungry gap and recovers by summer; at 1,000 and above the cove and outer shelf sit on the 30 percent floor and the catch stops growing (about 310 to 580 fe a day landed). The sea feeds a large city's relish but not its bread, which is the intended shape. The simulator should confirm (section 12).

**The river is small on purpose** (about 45 fe a day sustainable): it feeds the hamlet and gives the Bend something to look at. The sea is where a city's fish comes from, and it needs the Quay.

## 2. Schools you can see

### 2.1 The idea

A school is a **shoal object**, not a particle effect: `{ id, zone, species, n, cx, cz, depth, heading, speed, radius, panic, glint }`. The sim does not simulate individual fish. The shoal count in a zone comes from the stock (`S/K`), so **an overfished cove shows fewer and thinner shoals**: the player can read the state of the water without a number. Fishers and the Steward use the same shoals to choose where to work (a crew goes to the biggest shoal in its zone at that hour).

| Zone | Shoals resident (at `S/K = 1`) | Fish per shoal | Visible window |
| --- | --- | --- | --- |
| Z-R | 6 to 10 | 8 to 25 | camera within 60 m |
| Z-C | 8 to 14 | 20 to 200 (sprat bait balls 200) | camera within 120 m |
| Z-O | 4 to 8 | 30 to 120 | glints only beyond 120 m (shimmer quads, no fish) |
| Z-D | not drawn | | |

Shoal count scales as `round(max × stockFactor)` and each shoal is placed from `rng('fish.shoal.' + zone + '.d' + day)`, so the same seed gives the same sea.

### 2.2 What they do (4 states, same pattern as Living World 9.3)

| State | What the player sees |
| --- | --- |
| drift | Slow loose cloud, lazy turns, a dark patch from above |
| stream | Tight, fast, one heading (river on Swift, sprat when chased) |
| flee | Shoal splits into 2 or 3 clusters and a ripple ring marks the scare, regroups in 6 to 10 s |
| hide | Shoal drops out of sight under the foam (river on Torrent) or deep (sea at the Hillback sighting) |

- **Scare sources** (set `panic` to 1, decaying over 8 s): the player inside 6 m of the water edge on a pier or bank (running scares from 10 m), a boat inside 8 m, a heron strike (ANI-01, river), a gull dive (ANI-gulls, sea), a wading NPC. Wardens and fishers who stand still do not scare. A thrown or dropped item makes a ripple, nothing else.
- **Gulls and herons are the pointers.** A bait ball (sprat or herring boiling at the surface) draws gulls (Creatures lore, CDX-118) and the Mist Heron stands over a river shoal. Both are free "look here" cues for fishers and for the player. Gulls steal 3 percent a day of fresh fish left on an uncovered slab (a covered slab halves it, a Ledge Cat on the slab removes it).
- **Shimmer.** Shoals carry a `glint` value that drives sparkle flecks on the water surface: strongest at dawn and dusk (low sun), reduced in haze, none in overcast (the shape stays visible as a dark patch), none at night. At night squid and sprat gather under the pier and quay lanterns and light the water (lamp oil is burned, see 6.8).

### 2.3 Seasonal runs, weather, time and flow

| Factor | Effect on shoals (TG) |
| --- | --- |
| Run | One abundance index per species per month (table in 3.2). A **run** is index 3: that species fills `runIn` into its zone, shoals are the biggest and densest of the year, and the Codex records "seen in a run" |
| Dawn and dusk | Shoals come shallow and are most visible and most catchable: ×1.3 catch from 05:00 to 08:00 and 17:00 to 19:30 |
| Midday | Shoals sit deeper, ×0.8 catch, fewer glints |
| Night | Only squid (lantern light), eel (river) and cod (deep) are active |
| Clear and haze | Glints, good views; haze 0.5 glints |
| Mist | Shoals 20 percent fewer visible, wardens' sight 0.9 (Living World 11A.5) |
| Overcast | Catch ×1.1 (fish bite in dull light), no glints |
| Rain | Surface dimpled by rain particles, shoals drift deeper, catch ×0.9 |
| Downpour | Outdoor work stops (11A.2). Shoals hide |
| Wind over 0.7 | Boats stay in. Over 0.85 pier work above the rocks stops |
| Flow Still | River shoals sit in the pools, tight and slow, weir catch ×0.6. Sea calm, glassy, best views (and best Hillback odds) |
| Flow Steady | Normal |
| Flow Swift | River shoals stream upstream, weir catch ×1.4, Silver Carp leap at the falls. Sea chop ×0.8 |
| Flow Torrent | River shoals hide under the foam, weir and stage closed, low-bank stock lost unless a Flood Wall (DF06) stands. Sea too rough: boats in, ×0 |
| Hillback sighting (7A) | All sea shoals hide for the length of the sighting (60 to 120 s), pier fishers stop and watch (a "watch sky" task), gulls go quiet first. Boats are recalled only if the sighting lasts beyond its hour |

### 2.4 The river link (omens)

- **Telling is untouched.** Omens and readings stay as in Seers, Omens and the River. The shoals add one **folk forecast**, the Shoal Sign: at 17:00 to 19:30 the Murmur Reach shoals take on the posture of **tomorrow's** step (Still: stacked and slow in the pool; Steady: loose; Swift: facing upstream and streaming; Torrent: gone from the pool entirely). It is rolled as `rng('fish.sign.d' + day) < 0.80` true, otherwise it shows a step off, so it is a hint a seer can improve on and never a fact.
- It is **a Faint hint only** (no Clarity pip, no omen card). It cannot be told to a class (Seers spec rule: only a true reading or the warden's dusk warning can be told). Fishers act on it: they skip the weir and bring in the nets the day after a Torrent sign, and bark about it ("The dace are stacked up. Swift tomorrow.").
- **Silver Carp** (ANI-05) are the river's omen fish: seen only in Swift weather at the falls and in the Greenledge run (F09), and never caught for sale. The Silver Fish Grotto bonus (Cave Shrines) and the Silver Fish Pond (GN05) keep their own rules.
- **Lore canon** (decided 26 Nov): the river slept because Oort stopped reading it honestly. Fish folklore follows: in a long Still the shoals face downstream and do not move ("the fish are listening"). This is a visual state of the Still posture, nothing in the sim.

## 3. Fish species

### 3.1 The list (ten new, one existing)

All ANI and CDX ids are proposed (project files hold ANI up to 37 and CDX up to 119 on 26 Nov). `fe` is fish units per animal, `price` is the retail raw price per animal at stalls at index 1.0 (0.6 dr per fe times the species factor).

| Id | Species | Zone | fe | Price (dr) | Time | Method | Shoal look | Codex hook (one line, lore thread writes the entry) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ANI-38 | Pale Dace | Z-R | 0.4 | 0.2 | day | line, net, weir | small grey shoals in pools, flick away from a shadow | CDX-120 "Gorge dace stand in the pools in a line, like a queue for the bridge." Unlock: see a shoal in the Reach |
| ANI-05 | Silver Carp | Z-R | n/a | not sold | Swift days, F09 | released | big bright fish, leap at falls | existing entry. F09 star. Seeing a run unlocks "seen in a run" |
| ANI-39 | Bend Eel | Z-R | 1.0 | 1.2 | night | pots, weir | one long dark body, never a shoal, seen as a ripple line | CDX-121 "Edda's eels come to the Bend in the dark months." Unlock: eat smoked eel or see one |
| ANI-40 | Cliffwater Trout | Z-R (upper reach) | 1.0 | 0.8 | day | line | speckled, hold in cold current | CDX-122 "Spring trout are the first fresh thing after Ashtide's stores." Unlock: catch or buy |
| ANI-41 | Cove Sprat | Z-C | 0.2 | 0.1 | day | net | huge bait balls, silver flicker, gulls above | CDX-123 "Gulls and sprat want the same water." Unlock: see a bait ball |
| ANI-42 | Bluestripe Mackerel | Z-C, Z-O | 1.0 | 0.6 | day | net, boat | fast, tight, streaming | CDX-124 "A mackerel is gone before you see it, the old fishers say." Unlock: see a stream |
| ANI-43 | Ledge Bream | Z-C | 1.0 | 0.8 | day | line, pier | pairs and small groups against the cliff ledges | CDX-125 "The bream that lives under the promenade has been cursed at by three generations." Unlock: catch or grill plate |
| ANI-44 | Cragrun Herring | Z-O, Z-C | 0.6 | 0.5 | day | boat net | the largest autumn shoals, dark moving islands | CDX-126 "Herring week sets the winter's salt." Unlock: see a run |
| ANI-45 | Lantern Squid | Z-C | 0.8 | 0.7 | night | lamp, line | pale glow under pier lanterns | CDX-127 "They come for the lamps, and so do the children." Unlock: night at the pier in season |
| ANI-46 | Greysail Tunny | Z-O, Z-D | 6.0 | 5.0 | day | long line, lugger | a single dark shape, rarely seen (a glint beyond the cove) | CDX-128 "A tunny week is a feast week. A tunny is two men's bread." Unlock: see one landed |
| ANI-47 | Winterback Cod | Z-D | 3.0 | 1.8 | night, cold | long line, lugger | not drawn | CDX-129 "Cod is what the dark months taste of." Unlock: buy stockfish or salted cod |

Also proposed: CDX-130 The Shoal Sign (the evening river posture) and CDX-131 Fishers' Quay (building). Gulls and heron keep CDX-118 and ANI-01.

### 3.2 Seasonal abundance (0 absent, 1 few, 2 common, 3 run)

| Species | Stillwane | Rimefall | Thawmere | Brightwater | Greenledge | Sunspill | Highsun | Lanternhaze | Reedfall | Cragharvest | Dimwater | Ashtide |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pale Dace | 1 | 1 | 2 | 3 | 3 | 3 | 2 | 2 | 2 | 2 | 1 | 1 |
| Silver Carp | 0 | 0 | 1 | 1 | 3 (F09 on day 12) | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| Bend Eel | 3 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 2 | 3 | 3 |
| Cliffwater Trout | 0 | 1 | 3 | 3 | 2 | 1 | 0 | 0 | 1 | 2 | 1 | 0 |
| Cove Sprat | 0 | 0 | 0 | 1 | 2 | 3 | 3 | 3 | 2 | 1 | 0 | 0 |
| Bluestripe Mackerel | 0 | 0 | 0 | 1 | 2 | 3 | 3 | 3 | 2 | 0 | 0 | 0 |
| Ledge Bream | 1 | 1 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 1 |
| Cragrun Herring | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 3 | 3 | 1 | 0 |
| Lantern Squid | 0 | 0 | 0 | 0 | 0 | 1 | 3 | 3 | 1 | 0 | 0 | 0 |
| Greysail Tunny | 0 | 0 | 0 | 0 | 0 | 1 | 3 | 3 | 2 | 0 | 0 | 0 |
| Winterback Cod | 3 | 3 | 2 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 2 | 3 |

The spring gap (Thawmere to Greenledge, the same months the grain stock is lowest, Living World 11A.3) is covered by dace, trout, bream, the first sprat and the Silver Run. Winter is eel and cod. Autumn is herring, and the herring is salted for the year.

**Catch mix.** A shift in a zone catches species in proportion to `abundance[species][month] × timeFactor`. The spec's job is one table, `world/fish.json`, with the ten rows above.

## 4. Fishermen and their buildings

### 4.1 Job classes and wages (Sim Core 10A.4 bands, nothing new in the wage table)

| Role | Band (dr/day) | Station | Closest existing role | Notes |
| --- | --- | --- | --- | --- |
| Fisher | 6 | 1 | Porter (as already set in Buildings 1.2) | Line, net, pot, weir. The only role in the hamlet |
| Boatman | 8 | 2 | Sawyer, baker | Skippers a boat, one per boat |
| Roper | 8 | 2 | Sawyer | Rope and nets from Rope Reed, mends nets |
| Boatwright | 9 | 2 | Carpenter | Builds and mends boats. Needs Boat Shed |
| Cook (fish) | 8 | 2 | Baker | Smokehouse and Quay Grill |
| Quay clerk | 8 | 3 | Clerk | Landing book, price board, tithe |

Tithe follows the Station table already in the sim: 5 percent (S1), 6 (S2), 10 (S3) of wages.

### 4.2 Tools and boats

| Item | Source | Effect | Cost, life (TG) |
| --- | --- | --- | --- |
| Hook and line, bronze | smith, everyone starts with it | base catch (the 28 fe below) | in the town kit |
| Hook and line, iron | Smithy iron tier | ×1.25 catch | pattern fee 300 dr (proposed, blacksmith thread to confirm) |
| Hook and line, steel | Steel tier | ×1.5 catch | pattern fee 900 dr (proposed) |
| Cast net and set net | Net Loft (roper), 4 rope units each | pier and bank catch 36 fe a shift (×1.3 over line) | about 12 dr, 60 work days |
| Eel pot | roper, 1 rope unit | night catch, river only | about 4 dr, 30 days |
| Skiff | Boat Shed | crew 2 (boatman and a fisher), 70 fe a trip, cove only | about 150 dr, 600 days, 0.3 dr a day of repairs |
| Cove boat | Boat Shed | crew 3, drift net, 135 fe a trip, cove and outer shelf | about 300 dr (40 planks, 8 rope, pitch, 12 boatwright days), 600 days, 0.5 dr a day |
| Lugger | Boat Shed, needs 2 boats built first and Iron fittings | crew 4, long line, 160 fe a trip with large fish, outer shelf and deep | about 520 dr, 800 days |

Boats are paid by the Quay's till and topped up by the Brass Fish Company chest (it already fronts Stall Rows, Buildings, who builds stalls), so the player never has to pay. The tool tiers follow the same multipliers as the blacksmith page (Bronze 1.0, Iron 1.25, Steel 1.5) so no new mechanism is needed.

### 4.3 Buildings

New ids continue the Buildings catalogue (costs use its 0.46 dr a piece, 69 percent materials, 31 percent wages). Existing entries that this design uses: FM07 Fish Weir, CR06 Smokehouse, LG03 Cold Cellar, LG09 Cliff Hoist, HM13 Stilt House (fishers' homes), DF06 Flood Wall, ST02 Hot food, ST05 Fish stall, MK04 Brass Fish Company House, CR04 Cooperage.

| ID | Name | Footprint, tier | Cost dr (mat + wages) | Crew | Jobs | What it does | Pop gate |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FM10 | Fishing Stage | 6 x 4 stakes over the river, T0 1,100 pcs. Lv2 net racks | 510 (350 + 160) | 2 x 7 d | Fisher 3 (6) = 18 dr/day | River net and line platform, eel pots, a place to see the Reach shoals from the water. Closes on Torrent. Also called the Fishing Stage in older text | 40 |
| FM11 | **Fishers' Quay** | 14 x 10 landing and slab with a 12 m Fishing Pier, T2 3,400 pcs. Lv2 hoist, ice room, Quay Grill. Lv3 second pier and covered slab | 1,560 (1,080 + 480) | 7 x 6.5 d | Fisher 4 (6), Boatman 1 (8), Clerk 1 (8) = 40 dr/day, plus 8 for the Grill cook at Lv2 | Landing, price board, ice room, grill, tithe point. Moors boats. The sea fishing function | 100 |
| FM12 | Boat Shed and Slip | 12 x 8 at the quay, T1 2,800 pcs | 1,290 (890 + 400) | 6 x 6.2 d | Boatwright 1 (9) = 9 dr/day | Builds and mends boats. 1 boat per 12 days | 100 |
| FM13 | Drying Racks | 12 x 4 open, T0 700 pcs | 320 (220 + 100) | 2 x 4.7 d | Hand 1 (6) = 6 dr/day | Stockfish: cod and herring dried in the wind, best Ashtide to Rimefall | 150 |
| CR14 | Net Loft and Ropewalk | 16 x 6 long shed, T1 2,400 pcs. Lv2 tarring pot | 1,100 (760 + 340) | 5 x 6.4 d | Roper 2 (8) = 16 dr/day | Rope from Rope Reed (Reedfall cut), nets, pots. Also sells rope at ST08 | 60 |

**Is the Quay foundational under 16.2b?** Recommended **yes**. It meets the test: when completed it unlocks new functionality (boats, sea fishing, the sea zones, fish landing and ice) and new jobs, and arrives as a "New in town" card. The Fishing Stage, Net Loft, Boat Shed, Drying Racks and Smokehouse are ordinary buildings.

| Foundational building | Eligible when (state, TG) | Unlocks for the city | What residents get |
| --- | --- | --- | --- |
| **Fishers' Quay** | Population 100 or more, the Promenade gate path at tier 2 or better, the Cove Stair and Cliff Hoist sites free, and either a Net Loft exists or bread cover has been under 1.5 days twice | Boats and sea fishing, fish landing and ice, a fish price board, the Quay Grill | Fisher, boatman, boatwright and roper jobs, fish stalls on Shelf Row, a new smell on the promenade |

The standard chance rule applies (6 percent plus 5 percent per ordinary building, forced at 16, weighted by shortage). Weighting for the Quay is `fish demand not met ÷ days waited`. The "New in town" text: "Boats can go out to the cove. There will be fresh fish at the Quay." Before the Quay the hamlet fishes only the river (the Stage, the Weir, or bank fishing with a rod and no building).

**Siting.** The Quay sits in the cove notch of the sea cliff below the Promenade gate (0, 4), under Shelf Row where the fish stalls already stand, joined to the shelf by a 36-step Cove Stair (paving tread 6) and the Cliff Hoist at x = +10, z = 8 for baskets. The landing pad is at y = -11 (14 by 10 m) with the 12 m pier, in the cove notch at x = 0, z 12 to 22 below the Promenade gate. The Stage sits on a river bank cell with a pool depth of 1 m or more and a path within 20 m, preferably on the East Meadow reach or the Bend. A second Stage is not needed.

## 5. The fisher's day

The fisher uses the NPC and AI spec's schedule spine (utility only runs at free slots). New template `fisher`:

| Time | Slot | Task |
| --- | --- | --- |
| 04:30 | Wake | Eat, check the weather chip and the Shoal Sign |
| 05:00 | Path | Walk to the stage or quay (desire paths, mud costs apply) |
| 05:30 to 09:00 (line, net) or 06:00 to 10:00 (boats) | Work | `fish`: wait, cast, bite events from `hash(seed, agentId, day, hour)`, catch drops into the basket. Boat crews go out, work a shoal, come back |
| 09:00 to 10:30 | Work | Haul baskets to the slab, gut (gulls gather), weigh with the clerk |
| 10:30 | Market | Quay slab sale to cooks and the stallkeepers, ST05 opens, the Fish Desk routes the remainder (6.4) |
| 11:00 to 14:00 | Work | Mend nets, scrub the slab, caulk, cook at the Quay Grill |
| 12:30 | Free | Lunch: a fisher eats their own catch (a grilled bream) |
| 14:00 to 16:00 | Work | Net Loft or smokehouse errands |
| 16:00 | Free | Home, inn, Shelf Row (utility choices) |
| Night, in season | Work | `lamp`: squid and eel (see 6.8). Only with lamp oil in stock and the weather chip not Torrent |

Interrupts use the strict priority in the NPC spec: Torrent warning (boats recalled, gear stowed, fishers go to cover), Hunger, Rain (the downpour rule stops outdoor work), Festival. Fishers at the quay stop and watch during a Hillback sighting.

**Boats and the sim.** A boat trip is a three-state timed task (`out`, `fishing`, `back`), with crew parented to the boat transform (like the cart's walkers). Crew on a boat are not on the surface nav grid, the same trick the underground interior uses (World spec 7.2). They are drawn only when the boat is within 120 m of the camera. The rest of the time the trip is a number.

## 6. The chain: catch, cook, sell

### 6.1 Catch per shift (before multipliers, fe)

| Method | Who | Yield per shift | Notes |
| --- | --- | --- | --- |
| Bank rod, no building | Hamlet fisher | 14 | Z-R only. One or two people from day 1 |
| Line from stage or pier | Fisher with line | 28 | Bronze tool. Iron 35, steel 42 |
| Cast or set net from stage or pier | Fisher with net | 36 | Needs a net (Net Loft) |
| Weir | Passive, FM07 (2 fishers tend it) | 25 a day at Steady | Flow table in 2.3 |
| Cove boat (3 crew) | Boatman and 2 fishers | 135 a trip (45 each) | Cove and outer shelf |
| Skiff (2 crew) | Boatman and a fisher | 70 a trip | Cove only |
| Lugger (4 crew) | Boatman and 3 | 160 a trip with tunny and cod | Needs the Quay and iron fittings |

```
catch = baseYield(method) × toolTier × stockFactor(zone)
      × weather_mult(wx) × season_mult(month) × flow_mult(zone) × timeFactor(hour) × trait_mult
```

`weather_mult` and `season_mult` are clamped 0.5 to 1.2 and together never under 0.4 (the Living World 11A.2 rule). New rows for the existing tables:

| Trade | Winter | Spring | Summer | Autumn | clear | haze | mist | overcast | rain | downpour |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Fisher (season / weather) | 0.85 | 1.10 | 1.00 | 1.15 | 1.00 | 1.00 | 0.90 | 1.10 | 0.90 | stops |

Fishers join the access-rules table of 11A.4: **Wind** over 0.7 keeps boats in, over 0.85 stops pier work; **Torrent** stops the stage and the weir and sends boats in; **Daylight** shifts run from dawn plus 30 minutes to dusk minus 30 minutes except night work; **Mud and snow** apply to the path to the quay as for any walker.

### 6.2 Gutting, waste and units

Every `fe` is counted after gutting. A fisher's shift includes 1 hour of hauling and gutting (their shift is about 5 h of fishing and 1.5 h of hauling, 1.5 h of mending). Offal goes to the gulls, the Ledge Cats and the quay.

### 6.3 Landing, the price board and the Fish Desk

The quay clerk keeps a landing book: what came in, the wholesale price, and the Crown's tithe. The Fish Desk is a rule, not a person, run once at 10:30 and again at 15:00:

1. **Sell fresh first.** Quay slab, ST05 fish stall, cookshops and inns, the Quay Grill, in that order by queue and by distance.
2. **Cook** what the cookshops ordered (6.5).
3. **Smoke** the remainder up to the Smokehouse's free capacity (120 fe a batch).
4. **Salt** up to the cask stock (Cooperage casks, salt on hand).
5. **Dry** cod and herring at the Drying Racks in dry windy months.
6. The rest spoils or goes to the gulls (a bark: "The gulls ate well today").

### 6.4 Spoilage (per day, % of the stock)

| State | Winter | Spring and Autumn | Summer | Notes |
| --- | --- | --- | --- | --- |
| Fresh, open air | 20 | 30 | 45 | Doubled while `moist` is above 0.6 (as grain) |
| Fresh, Cold Cellar (LG03) | 10 | 15 | 22 | LG03 halves spoilage (Buildings spec). An ice room at the Quay (Lv2) matches it |
| Smoked | 1 | 1 | 1.5 | 2 days to make, keeps about 20 days |
| Salted | 0.3 | 0.3 | 0.5 | 3 days to cure, keeps about 60 days |
| Dried (stockfish) | 0.1 | 0.1 | 0.1 | 14 days to dry, keeps 120 days |

Fish is conserved: `landed = eaten + processed + spoiled + gull loss + tithe-in-kind (none, tithe is coin)`. A unit test checks this.

### 6.5 Dishes, cooking times and prices

Hot meals follow a rule of `ingredient cost × 2.2` (labour, rent, margin), rounded. Ingredient prices use `0.6 dr per fe` as the retail raw base. Item ids are proposed (FD-F01 to FD-F10) for the docs thread to assign.

| Id | Dish | Ingredients | Time | Price (dr) | Sold at |
| --- | --- | --- | --- | --- | --- |
| FD-F01 | Fried sprats (paper cone) | 0.3 fe sprat, oil | 10 min | 0.8 | Street food ST02 |
| FD-F02 | Grilled bream plate | 1 fe bream, charcoal, 0.2 loaf | 20 min | 2.0 | Cookshop, Quay Grill, inn |
| FD-F03 | Fish chowder (bowl) | 0.5 fe, 0.5 loaf, herbs | 90 min for a pot of 12 | 1.6 | Cookshop, inn |
| FD-F04 | Fish pie | 0.8 fe, flour, egg | 60 min plus oven | 2.6 | Ondine's Pastry, bakery stalls |
| FD-F05 | Smoked mackerel roll | 0.6 fe smoked, 0.5 loaf | 5 min | 1.4 | ST02, Shelf Row |
| FD-F06 | Smoked eel plate (existing "smoked eel") | 1 fe smoked eel | 5 min | 3.4 | Edda's Eel Smoke, ST02 |
| FD-F07 | Tunny steak | 2 fe | 15 min | 5.0 | Inn, festival days |
| FD-F08 | Squid on a stick (night) | 0.8 fe squid | 8 min | 1.2 | Night Market, Quay |
| FD-F09 | Salt herring (jar) | 1 fe, salt, cask share | 3 days cure | 0.9 per fe | Cookshops, shops |
| FD-F10 | Stockfish bundle | 3 fe dried cod | 14 days | 3.6 | Shops, caravan export |

Raw prices at the stall: a species price from 3.1 (0.6 dr per fe times a species factor: bream 1.3, trout 1.3, eel 2.0, squid 1.2, tunny 1.4, herring 0.8, dace 0.8, sprat 0.7, cod 1.0, mackerel 1.0). Smoked fish is 1.2 dr per fe (cost 0.86 plus margin: 0.5 fe fresh ÷ 0.7 yield, wood chips from the sawpit's offcuts, salt, a cook's day over 120 fe).

**Salt is imported** (caravans, valve 3): 0.1 salt per fe cured, at the caravan's price. A salt shortage stops the salting and shows in the needs panel.

### 6.6 How fish relates to bread, the granary and the food model

The seasons food model is delicate (Economy Report finding 1: the city stalls if food is short). Fish is built so it **cannot** stall it:

1. **Bread stays the staple and the only thing the granary counts.** One fresh fish is half a loaf (`1 fe = 0.5 LE`, loaf-equivalents). A person needs 2 LE a day, and fish can supply at most **40 percent** of that (0.8 LE, 1.6 fe). Hunger, the newcomer cover rule (1.5 days of bread) and the granary target are unchanged: fish only **reduces bread draw** when eaten.
2. **Fish crew counts inside the food crew** (`food_share` 18 percent of the population in the econ sim). The Steward's normal dead band moves workers between bread and fish by cover. Fish crew is capped at 25 percent of the food crew, so the bread chain can never be starved of workers by a fish boom.
3. **People choose fish because bread is dear, not because the game says so.** Fish demand per person per day:

```
fishDemand(person) = (0.3 + 1.2 × clamp((breadPriceIndex − 1.0) / 0.5, 0, 1))
                   × stationFactor × affordabilityFactor × (shelfRow ? 2 : 1)       // fe, capped at 1.6
```

   Bread price index runs 0.75 to 1.5 (Living World 11A.6). At 1.0 the demand is 0.3 fe (variety, about 7 percent of the food). At 1.5 (the hungry gap) it rises to 1.5 fe, so fish soaks up the gap while it lasts. Retail fish costs 1.2 dr per LE against bread's 1.0, so fish becomes the cheaper food only when bread passes about 1.2. The price formula does the rest.
4. **Fish is a buffer exactly where the grain is thin.** The spring gap, Thawmere to Greenledge, is the same window that dace, trout, bream, the first sprat and the Silver Run fill. Winter has eel and cod, autumn has herring.
5. **Surplus** goes through the existing surplus valve at 0.5 of base (as grain, Living World 11A.3): dried and salted fish only, sold to the caravan. No new coin valve is needed.
6. **Seasonal price** for fish uses the same clamp. No spike: see 6.7.

**Work out for a city of 300** (hand check, all TG):

| Line | Number |
| --- | --- |
| Base fish demand (0.3 fe a person) | 90 fe a day. In the gap, up to about 330 fe a day wanted, supply capped near 150 |
| Landed on a typical day (after weather and runs) | about 130 fe |
| Crew for that | 2 line fishers, 1 cove boat (3 crew), the Quay clerk, a smoker or Grill cook = 8 to 10 people, 2.7 to 3.3 percent of the city, inside the 54-person food crew |
| Fish LE vs bread LE | 65 LE of 600 LE total need (about 11 percent) |
| Labour per LE | 8 LE per worker, against about 11 LE per food worker in the bread chain. Fish is slightly dearer in labour, which is why it is a buffer and not the plan |

At 100, 300, 1,000 and 2,000 people the base demand is 30, 90, 300 and 600 fe a day, which needs about 2, 5, 16 and 31 people in the trade (all about 1.6 to 2 percent). At 1,000 and above the sea stocks are the limit (about 310 to 580 fe a day, the stock script in section 1), so the rest of the city's fish comes as salted and dried imports at 1.2 times base, or it is not eaten. Fish never gets above 5 to 11 percent of food in a big city.

### 6.7 Prices, the step cap and the Crown's share

Fish prices follow Sim Core 10A.5 with the same limits: cost-derived on first listing, **PRICE_STEP 4 percent a day**, clamp 0.75 to 1.5 of base.

```
target   = clamp((demandWanted / supplyLanded) ^ 0.8, 0.75, 1.5)
index   += clamp(target − index, −0.04 × index, +0.04 × index)            // once a day, at dawn
price    = base[species] × index × seasonDemand(month)
```

Three days of Torrent that keep the boats in raise the index by at most 1.04³ = 1.125. The rest of the shortfall shows as **sold-out stalls** and a needs-panel line, not a price spike, and as a switch to bread. Wholesale at the quay is 0.5 dr per fe (cost 0.40, a cost-plus margin), retail 0.6.

**Money at 300 people, a typical day (TG).** The Quay till takes about 65 dr in sales at wholesale (130 fe × 0.5) and pays about 52 dr in wages (5 fishers and boatman and clerk and cook) plus 4 dr in upkeep, so it roughly breaks even. Stalls take about 78 dr, of which the market tithe (10 percent, Buildings, market tithe) is 7.8 dr. The **landing tithe** is 10 percent of wholesale value paid in coin by the Quay till to the Crown Chest (about 6.5 dr). Wage tithes add about 3 dr. The Crown's fish income is about 17 dr a day at 300 people, under 1 percent of its income. All coin stays conserved (`ecCheck`).

### 6.8 Lamp oil and night work

Night fishing (squid at the pier, eel pots) burns lamp oil at the Night Market rate: 0.1 flask per lit lantern per night, 4 lanterns at the pier. In winter oil is dear (Living World 11A.6) and night fishing slows. The Steward does not order night shifts when oil cover is under 5 days.

## 7. The player

| What | How |
| --- | --- |
| Buy fish dishes | At ST05, ST02, cookshops, inns, the Quay Grill, Night Market (prices above). A fish meal gives the usual hunger relief plus mood +1 once a day ("fresh fish") |
| Read the water | Stand on the promenade, the pier or a bridge. A shoal within 25 m and in view unlocks its Codex blurb (Living World 9.3 rule, 12 m on the river). A Fisher's Notebook page lists species seen and the month they run |
| Fish yourself (later) | Buy a Fisher's Rod (bronze, about 12 dr) at the smithy or the Net Loft. Hold to cast at a shoal's glint, click when it dips. A small timing game, optional, rewards: a fish of the species under the cast, sold to the Quay at 72 percent of base within the 50 dr a day player sale limit (Buildings 3.8), no tithe for the player. Rod tiers follow the smith tiers |
| Silver Carp | Never sold. If hooked, it is released and gives a Silver Fish Charm once a year (F09 reward). Hooks into the Silver Fish Grotto bonus unchanged |
| Needs panel | Slow-downs show as plain causes, see below |
| Festivals | F09 Silver Fish Run, plus two proposals |

**Needs panel causes** (new, each only shows when fish cover is under half a day and demand exceeded supply):

| Cause line | Condition |
| --- | --- |
| "Boats are in: Torrent." | Torrent warning or flow Torrent for the last 24 h |
| "Wind is too high for the boats." | Wind over 0.7 at launch time |
| "The cove is thin: overfished." | Z-C `S/K` under 0.5 for 5 days (a "rest" hint, optional) |
| "No nets: the Net Loft is missing or short on rope." | Net stock zero |
| "Salt has run out." | Salt stock zero while herring is in run |
| "No oil for the night lamps." | Oil cover under 5 days in squid or eel season |
| "The gulls ate well." | Gull loss over 10 percent of the day's landing |
| "The ice room is empty." | Cold Cellar or ice room has no space |

**Festivals.** F09 Silver Fish Run (Greenledge 12): its "fish stock +10 on Still" becomes +10 percent of Z-R stock that day, with the Silver Carp shoal visible at the falls, the Bend and the Still Pool. The Silver Run is the only index-3 river event. Proposed (not yet in the calendar): **Blessing of the Boats** (Thawmere 15): the first boats of the year, a free fisher's token, boats dressed with sails, fish stalls with a themed pitch. **Herring Supper** (Cragharvest 12): salted herring and bread, Salt demand peak, a longer supper at the Quay. Neither changes the wage rules. Both avoid existing dates (F05 Thawmere 9, F06 Thawmere 21, Cragharvest is free).

## 8. Performance and crowd budget

Inside the Living World budget (60 draw calls, 400,000 triangles for all living things in view, 0.8 ms CPU).

| Item | High | Mid | Low | Notes |
| --- | --- | --- | --- | --- |
| Shoal entities resident | 48 | 32 | 16 | CPU struct of arrays, ticked at 4 Hz within 120 m of the camera, not beyond |
| Fish instances in view | 1,200 | 700 | 250 | `InstancedMesh` per species |
| LOD0 (within 25 m) | 40 tris a fish | 28 | 18 | 12 fish per shoal maximum at this level |
| LOD1 (25 to 80 m) | 14 tris | 10 | 8 | |
| LOD2 (over 80 m) | a flat shoal shadow decal (1 quad) plus sparkle flecks | same | decal only | Dark patch, no fish |
| Triangles in view | 60,000 | 30,000 | 8,000 | Counted in the 400,000 total |
| Draw calls | at most 6 species meshes plus 1 decal batch plus 1 glint batch | 5 + 1 + 1 | 3 + 1 + 0 | One draw call per species. Boats and piers add to the buildings budget |
| CPU | 0.1 ms | 0.07 ms | 0.04 ms | 48 shoals at 4 Hz |
| Memory | under 2 MB | | | One shared 256 atlas for species colours, plus instance buffers |

- **Swimming is in the vertex shader.** Every fish has a spine coordinate (a vertex attribute, 0 at the nose to 1 at the tail). The shader waves the body with `sin(t × freq + id × 1.7 + spine × 5)`, offsets each fish from the shoal centre with a hashed offset plus a cheap curl-like drift from two sines, and applies `panic` as a scatter (outward push plus a speed burst). No per-fish CPU.
- **Water.** Fish are drawn in the opaque queue below the water plane. The river ribbon and the sea plane are alpha-blended with the baked depth ramp (the Living World water plan has no depth-buffer reads), so fish show in shallows and fade with depth. Swim depth is clamped to 0.2 to 1.5 m in the river and 0.4 to 6 m in the cove, so they never poke through the surface.
- **Glints** are a small instanced quad pool sampled on the water surface, tinted by sun elevation, 200 quads at most.
- **Boats**: up to 6 in view, about 400 triangles each, oars as 8 small quads each, instanced. Crew are real townsfolk (no look-only extras, the Buildings decision).
- **Fishers at the quay** use the normal crowd tiers. Peak is 12 at the quay at 10:30 at 300 people.
- **Shadow maps** are not used in v1 (Forest's decision), so fish and boats cast a blob decal only.

## 9. Save format (engine E4)

A new section `fish`, versioned. A missing section is created with defaults on load. Everything else is regenerated from the seed.

```js
fish: {
  v: 1,
  stock: { R: 0.82, C: 0.71, O: 0.8, D: 0.75 },    // S as a fraction of K0, 4 floats
  index: { fresh: 1.0, smoked: 1.0, salted: 1.0, dried: 1.0 },   // price indices
  cover: { fresh: 0, smoked: 0, salted: 0, dried: 0 },           // processed stocks in fe
  gear:  { nets: 4, netWear: 0.3, pots: 2, tier: { line: 0 } },  // tool tier 0 bronze, 1 iron, 2 steel
  boats: [ { id: 'B1', tier: 1, hull: 0.9, crew: ['p12','p31','p40'], state: 'back', t: 0 } ],
  quay:  { built: true, lv: 1, tillDr: 120, tithePaid: 0 },
  signDay: 412,                                       // last day the Shoal Sign was rolled
  player: { rod: false, tier: 0, seen: [38,41], caught: { 43: 3 }, silverCharm: 0 },
  today: { landed: 0, eaten: 0, spoiled: 0, gull: 0 }  // for the needs panel and the unit test
}
```

About 250 bytes plus 40 bytes a boat. **Not saved:** shoal positions (rebuilt from `rng('fish.shoal.' + zone + '.d' + day)` and `stock`), catches in progress (rebuilt from the agent hash), weather. Determinism: all fish rolls use named streams `fish.shoal`, `fish.catch.<agentId>.d<day>`, `fish.sign.d<day>`, `fish.run`. **Offline return** (8 game day cap): a coarse mode runs the daily stock step and replaces the shift with `crew × yield × mults` per day, with no boats drawn. Migration: bump `fish.v`, keep a pure function `migrateFish(old)`.

## 10. Hooks for other threads

| Thread | Needs from this spec |
| --- | --- |
| Game code | `world/fish.json` tables, the `fish` save section, the fisher schedule template, demand function, stock step, boat state machine, the 16.2b Quay row, needs-panel causes, the Shoal Sign |
| Economy simulator | A fish sector (below) and the Crown tithe lines |
| Modeling | Fish at 3 LODs, boats, pier and quay kit pieces, rods, nets, baskets, drying racks, dish props |
| NPC builder | Fisher garb: oilskin, wide hat, net on the shoulder, wet hem. Treated as a class template |
| Docs and Notion | New ids ANI-38 to 47, CDX-120 to 131, FD-F01 to 10, FM10 to FM13, CR14, fish stall hours, Item Catalogue and Price Tables, Game Bible index |
| Lore | Ten species entries, the Shoal Sign, the Quay, boats, fisher names. Fish canon follows the river canon in 2.4 |
| Buildings and Bazaar | ST05 Fish stall hours "Mornings" become 07:00 to 14:00 (the catch lands at 09:00 and 10:30). LG03 and CR06 now have this chain to feed. HM13 fishers' homes |
| Festivals | F09 hook, the two proposals, Hillback day behaviour |
| Living World | Section 9.2 rows for the 11 species, 6A gull links, 7 water alpha for shoals, 10 budget row |
| World and Terrain | Sea level -12.0 m is set. Still needed: a baked "cove" depth mask for the shoals |
| Audio | Splash, net cast, gulls on the slab, boat creak, oars, the quay bell, bait-ball hiss |
| Map | Quay and Stage markers, a shoal glint overlay is not needed |

## 11. Tests (Node, headless)

| Id | Test | Pass |
| --- | --- | --- |
| FT1 | Zone stock never below 30 percent of `K` over 10 game years, any seed | min `S/K` ≥ 0.30 |
| FT2 | Same seed, same shoals (positions and counts) on two runs | identical |
| FT3 | Fish conservation: landed = eaten + processed + spoiled + gull | error under 0.01 fe a day |
| FT4 | Fish price index step | at most 4 percent a day |
| FT5 | Torrent day: boats and stage not at work, no catch | landed 0 |
| FT6 | No boat beyond 300 m, never inside Hillback's band | always |
| FT7 | A fisher's combined weather and season multiplier | never under 0.4 |
| FT8 | Fish never supplies over 40 percent of one person's food | ≤ 0.4 |
| FT9 | A/B in the econ sim (6.6, 12): bread-short days with fish ≤ without, population at year 3 ≥ without | pass |
| FT10 | Fish crew ≤ 25 percent of the food crew | pass |
| FT11 | Coin conserved including the landing tithe and boat purchases | `ecCheck` clean |
| FT12 | Save and load round trip, missing section default, `migrateFish` | identical |
| FT13 | Shoal count in view on High within the budget (1,200 instances, 60,000 triangles, 8 draw calls) | pass |
| FT14 | Shoal Sign is 80 percent true over 10,000 days | between 78 and 82 percent |
| FT15 | Quay foundational rule: none before eligibility, same seed same order | per 16.2b tests |
| FT16 | Offline return of 8 days gives the same stocks as 8 coarse steps | pass |

## 12. For the economy simulator (check before pricing the Item Catalogue)

Add one `fish` sector to `econ_sim.py`: four zone stocks with the seasonal `K` table, a demand function (6.6), landing price 0.5, the landing tithe, the 40 percent cap, fish crew inside `food_share` capped at 25 percent of it. Run four scenarios, median of 8 seeds, hamlet start: **SF0** fish off, **SF1** fish on as written, **SF2** SF1 with a 10 day boat closure in Thawmere, **SF3** SF1 with the Quay forced at day 150 against the 16.2b chance rule. Expected, to be confirmed or killed: bread-short days fall 10 to 25 percent in the spring gap; population at year 3 within plus or minus 5 percent; Crown income change under 1 percent; bread price index peak falls about 0.1. If bread-short days rise instead, fish is taking food workers: lower the cap in 6.6.2.

The Item Catalogue and Price Tables (Shop Inventory) should take the dish prices only after the economy thread signs off (cost rule 10A.5, the same open item as the other new goods).

## 13. Build order

**Game code (Fable thread), smallest steps first**

| # | Step | Effort | Depends on |
| --- | --- | --- | --- |
| G1 | `world/fish.json` (zones, species, months, dishes), pure stock step and tests FT1 to FT4 | S | none |
| G2 | Fisher class, bank fishing, fresh stock, ST05 stall, fish demand and price index, spoilage, needs-panel causes (hamlet value, river only) | M | G1 |
| G3 | River shoals renderer: instanced fish, vertex-shader swim, scatter on the player, glints (a stand-in procedural fish is fine) | M | M1 |
| G4 | Fishing Stage (FM10), Net Loft (CR14), Smokehouse and Cold Cellar wiring, salt, processed stocks and dishes | M | G2 |
| G5 | Fishers' Quay (FM11) as a 16.2b foundational row, Cove Stair, boats as moving platforms, sea shoals, weather and flow rules | L | G4, M3, M4 |
| G6 | Boat Shed, Lugger, Drying Racks, deep zones, caravan surplus of dried fish | M | G5 |
| G7 | Shoal Sign, Hillback hide, F09 and festival hooks, Codex hooks, barks | S | G3 |
| G8 | Player rod and the cast timing game, Fisher's Notebook | M | G5 |
| G9 | Save `fish` section and offline coarse mode | S | G2 |

**3D modeling thread**

| # | Step | Effort |
| --- | --- | --- |
| M1 | Fish meshes: 3 body variants (slim, round, flat) at LOD0 40, LOD1 14 tris, a spine coordinate attribute, species colour atlas 256. Use Forest's low-poly fish FBX as the base only after the 3D thread has catalogued it and the licence is cleared. If the licence is not clear, build the fish procedurally in the kit style (a lathe body, no outside assets, no licence to record) | S to M |
| M2 | Shoal shadow decal, glint quad and ripple ring textures | S |
| M3 | Fishing kit pieces: stage platform, pier planks and posts, slab, baskets, crates, racks, nets on poles, rods | M |
| M4 | Boats: skiff, cove boat, lugger (about 400 triangles each, oars), plus a dressed variant for festivals | M |
| M5 | Fish dish props (plate, bowl, cone, stick) | S |
| M6 | Fisher garb in the NPC builder (NPC thread) | S |

Forest's low-poly fish FBX is not touched or read in this design. It is being catalogued by the 3D modeling thread.

## 14. Risks and open points

- **Cove water level** settled: sea at y = -12.0 m, pad at -11 (World spec v1.2). The shoal depth mask and swim depths (0.4 to 6 m) are measured from -12.0 m.
- **Stock script is crude**: it only checks the shape. The simulator decides.
- **Fish crew crowding the food crew**: cap in 6.6.2.
- **Salt**: it is not yet catalogued (Shop Inventory conflict list). The salted chain needs it.
- **ST05 hours** must be widened (section 10).
- **Hungry gap before the Quay**: before day 100 only the river feeds fish, about 45 fe a day at most. The hamlet gains little, which is fine: it is a buffer, not the plan.
- **Forest's choices still open:** a fishing rest (closed season) lever for overfished waters (recommend later), fish export as a trade good beyond dried fish (recommend not in v1).

## Change log

- 26 Nov 2026: v1.1 adopts the world thread's sea level (y = -12.0 m) and Quay coordinates, and records the other recommendations as adopted defaults.
- 26 Nov 2026: v1.0. First fishing design: zones and stocks, shoals, eleven species, fisher class and five buildings (Quay foundational), chain with numbers, player, performance, save, tests, build order.
