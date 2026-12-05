# Trades: artisans, artificers and divinators (design v0.1, 5 Dec 2026)

Forest: "other professions and artisans, including artificers and divinators", each with buildings, supplies, role in society and customer base. Every trade is a small chain: **supplier -> workshop -> product -> customer**, wired into the existing economy (pay() only, Chest, EC.till), the crafting item table (modules/crafting.data.js ids) and the market vendors (stalls carry the trade's goods; a trade with 2+ workers counts as a specialist vendor).

## Rules for all trades
- Opens on need: a trade opens when its *customer demand* is unmet (population, a count of households/shops/builders that want its product, Chest able to fund the shell), never on a day number.
- Lot: seeded (hash of WORLD_SEED, trade, index), beside a footpath, near its supplier (e.g. dyer near water, glassblower near the cove sand), clear of other lots. Same chooser as modules/workshop.js.
- Several of a kind when the town grows: one more workshop per extra `perHouses` households (cap per trade), each with its own seeded name and worker.
- Worker: free adult, seeded by hash(seed,name); wage = base + 2 per skill level; skill +1 per 20 days worked; short till leaves wage OWED. Apprentices are a later follow-up.
- Each dawn: buy inputs (from the named supplier at 55 percent of market price; money via pay()), make 1 to 3 units, sell to customers by seeded chance with haggling; leftovers go to the trade's market stall stock.
- No Math.random; seeded variation; magic is overt.

## Chains
| Trade | Building | Inputs (supplier) | Products (item ids) | Role in society | Customers | Opens when |
|---|---|---|---|---|---|---|
| **Artificer** (Ulf Brassanvil, others later) | Winding House (4 levels, gears in the windows) | brass ore + tin (Bloomery/smith), fuel, glass (glassblower), flax cord | handbell BG-004, gauge needle BG-005, brass lamp BG-003, brass pin BG-001, clockwork parts; later hodling/mule automatons (artificer design page) | Makes the machines that move bricks and measure the river; town's tinkers | Builders (machines), the Tower (gauges, clocks), households (lamps), Court (clockwork gifts), market brass stall | pop 120 + smithy open + 5 days of Chest |
| **Lensgrinder** | Lens Loft (north light, bench with wheels) | glass blanks (glassblower), sand, brass ring (artificer) | ground lens BG-008, star glass DT-009, spectacles | Eyes of the Tower and the seers | Divinators, Tower desk, scholars, Court | pop 200 + a glassblower |
| **Bellfounder** | Bell Foundry (pit, tall furnace shed) | brass ore + tin, fuel, clay mould (potter) | handbell BG-004, bronze tongue DT-007, temple and public bells | Sounds the hours and warnings | Temple/shrine, Tower public bell, caravans, Court | pop 160 + shrine open |
| **Gemcutter and jeweller** | Gem Bench (small shopfront, locked) | imported silver, river pebble, cave sand, tin | glass bead BG-007, brass fish charm BG-002, silver thread CL-003, rings, Celestial stone cuts | Luxury and charms | Court, wealthy houses, divinators (divining coins DT-003), festivals | pop 250 + Court present |
| **Divinator (seer)** | Scrying House (pool courtyard, bowls, a bell) next to the Tower pool; second house for each extra 200 pop | scrying bowl (potter), divining coin (gemcutter), seer's veil (weaver), candle (chandler), cave water | readings (the divine.js card), omen tellings, forecast sales; sells scrying bowl DT-001, cave lamp DT-010 | Reads the river, warns the town; magic is overt | Everyone: households (readings), farmers (harvest), builders (Torrent warnings), the Court (tell 25 dr), the Tower | pop 60, Quiet-House-style: opens when a Murmur reading has been asked 3 times (need) |
| **Potter** | Pottery (kiln, clay yard, drying racks) | river clay, pale clay (clay pit), fuel | clay roof tile TI-001, glazed tile TI-003, bowls, jars, scrying bowl DT-001, moulds | Everyday vessels; tiles for roofs | Households, builders (tiles), bakers, divinators, bellfounder | pop 40 |
| **Weaver** | Weaving Shed (looms, flax racks) | flax, wool, hemp (terrace farms), dye (dyer) | undyed linen CL-001, wool cloth CL-002, work apron CL-009, grey cloak CL-005, seer's veil CL-011 | Clothes the town | Households, tailor/robe orders, divinators, Court (mantle CL-012 needs silver thread) | pop 30 |
| **Dyer** | Dye Works (vats beside water, colour-stained walls) | blue dye, red madder, water, wool/linen (weaver) | blue linen CL-004, still-blue robe CL-006, torrent-red cape CL-008 | Colours of the districts and of the river rites | Weavers (trade), temple, Court, households | pop 60 + a weaver |
| **Cooper** | Cooperage (staves in stacks, hoop fire) | cypress planks (Mill), offcuts, iron hoops (smith), rope | barrels, buckets, casks, small ale casks | Holds the town's water, ale and flour | Inn/tavern, bakers, fishers, caravans, households | pop 50 |
| **Glassblower** | Glasshouse (furnace, glowing at dusk) | cave sand, fuel, brass ore (flux) | river glass pane BG-006, blue glass bottle BG-009, glass bead BG-007 | Windows and bottles | Builders (panes), inn, divinators, lensgrinder, gemcutter | pop 120 + sand node |
| **Bookbinder and scribe** | Scriptorium (north window, press) | leather/offcuts, linen thread, paper (later), ink (dyer) | ledger books, Seers' Book copies, Ripple Tomes (hint book) | Records the town's days and the river | Tower, Court, divinators, temple, rich households | pop 150 |
| **Chandler** | Chandlery (tallow pots) | tallow, wax, wicks | tallow candle BG-010, wax candle BG-011 | Light for dusk and rites | Households, temple, divinators, inn | pop 40 |
| **Tanner / saddler** (later batch) | Tannery (downwind, near water) | hides (herders), bark | leather, aprons, bags, harness | Leather for carts and tools | Cartwrights, builders, caravans | pop 120 |
| **Ropewalker** (later batch) | Rope Walk (long shed) | hemp, flax | rope, nets, hod cords | Rope for building and boats | Builders, fishers, docks | pop 70 |

## Trade-to-trade links (inputs bought from other trades first, imports otherwise)
glassblower -> lensgrinder, gemcutter; potter -> bellfounder (moulds), divinator (bowls), cooper? no; weaver <-> dyer; smith -> artificer, cooper; chandler -> divinator, temple; artificer -> divinator (gauges), Tower, builders.
If a supplier trade does not exist yet the input is *imported* at 1.3x market price from the caravans; a trade that cannot buy inputs idles and reports "waiting on <supplier>" in its ledger.

## Build plan (groups)
1. `modules/trades.js` engine (one generic workshop: lot, building from a kit shape, worker, dawn loop, sales, save) + `src/adopt/trades.py` glue.
2. `modules/trades.artificers.js` data (artificer, lensgrinder, bellfounder, gemcutter).
3. `modules/trades.divinators.js` data (Scrying House, ties into divine.js tellings and desk).
4. `modules/trades.artisans.js` data (potter, weaver, dyer, cooper, glassblower, bookbinder, chandler).
Each data file adds `TRADES.add({...})`; tests node-run per group.
