> Version 1.2, 26 Nov 2026. v1.2 expands FT03 into Forest's pillared temple (see Procedural Architecture Kit 9.11). Version 1.1, 26 Nov 2026. v1.1 adds Forest's answers: 46 more building types, 26 more stall kinds (fruit, mechanisms, clockwork, gems, magic tomes and more), the player's own shop, and real townsfolk only in crowds. Design only, no game code. Forest asked for "way more building types" and for the centre circle to become "a big marketplace going on with places to sell stuff and a bazaar", then added "many more building types". This page adds 156 new building types and 6 plaza fixtures (162 entries) on top of the 40 in Content: Building Catalogue, redesigns the centre circle as the Great Bazaar, and ranks the build order. <b>Every number is a tuning guess (TG)</b> and belongs in the TUNING table of the Simulation Core Spec (section 11). Effort: S is under a day, M is two to four days, L is a week or more. Forest may add more types or bazaar pieces; the ID ranges leave room.

Mirrored in Notion as "Design: Buildings and the Great Bazaar" under the Game Bible. Reads with: Design: Simulation Core Spec (v1.2: sections 6, 7.5, 8.4, 10, 10A), Design: Footpaths and Wayfinding, Content: Building Catalogue, Content: Shop and Store Name Bank, Content: Shop Inventory Lists, Content: Item Price Tables, Design: Currency and Barter, Content: Calendar and Festivals, Review: Game Architecture.

## 0. Summary

- <b>Catalogue.</b> 162 new entries in 21 groups: market and trade (12), guild houses (7), hospitality (8), homes (8), crafts (13), storage and logistics (9), civic (8), faith (6), scholars (6), wardens and defence (7), farming (9), water (5), caves and cliffs (8), culture (4), plaza fixtures (6), wonders and curios (14), more food and drink (8), more homes (6), transport and ways (6), arts (6) and gardens (6). Together they add about 350 jobs. Each has footprint, size tier, upgrade levels, cost in dr split into materials and wages, crew time, jobs with the spec's wage bands and Stations, what it feeds, a population unlock and an effort size.
- <b>Kit, not 162 models.</b> All types are built from about 25 shared blueprint modules (wall course, arch, dome, stall frame, awning, chimney, kiln, wheel, hoist and so on). A type is a parameter set plus one to three special props, which is why most entries are S.
- <b>The Great Bazaar.</b> The centre circle becomes a ring market around the Gauge Pillar: a fountain core, a clear festival floor, a stall ring that grows where people walk, and a hall ring of market buildings facing inward. Paths converge on fixed "mouths" that nothing may block. The bazaar grows in three stages with the population, and nothing is demolished.
- <b>Selling.</b> NPC stallkeepers (a new Station 2 role), merchants' outstations, farmers on Loafday, pedlars from caravans and the player all sell. The player can sell to shops, rent a pitch, put lots in the Auction Hall, and later open their own shop. There are 44 stall kinds, from fruit to clockwork, gems and magic tomes.
- <b>Market rhythm.</b> Daily morning market, Loafday Market, Lampday Night Market, Wheelday caravans, auctions on the 10th, 20th and 30th, and festival modes for all 16 festivals.
- <b>Performance.</b> The whole plaza at fair peak fits in 60 draw calls and 700,000 triangles by instancing stalls, goods, sails and lanterns, with a hard cap on simulated walkers. Only real townsfolk fill the crowd.

## 1. How the catalogue works

### 1.1 Cost and crew rules (TG)

Costs follow the spec's derived small house (about 1,380 dr for about 3,000 pieces: 950 materials, 430 wages), so:

- <b>Build cost</b> = 0.46 dr per piece times a material factor (1.0 plain stone and timber; 1.05 to 1.2 for bronze, glass, iron or silk). Split 69 percent materials and 31 percent wages.
- <b>Crew</b> = builders = clamp(ceil(pieces ÷ 550), 2, 12); days = pieces ÷ (builders × 75 laid a day, the spec's 80 less height loss). Crew time matches the catalogue tier days (T1 4 to 6, T2 6 to 8 and so on).
- <b>Size tiers</b> are the catalogue's T1 to T5 by piece count. A new <b>T0 fixture</b> covers anything under 2,300 pieces (stalls, shrines, masts, fields, bridges). Fixtures still go through the site lifecycle (spec 7.5) but skip scaffolds when under 4 m tall.
- <b>Upgrade levels</b> (Lv1 to Lv3): an upgrade is a new site on the same lot, about 40 percent of the base pieces and cost, and adds the listed feature. Lv3 only exists on bigger buildings. Upgrades use the extension rules in Design: Player Home Customization for the player's own home only; for the town, the planner picks them.
- <b>Payer</b> follows spec 10A.6: houses from the Hearth Fund, workshops and shops from the owner's faction chest or the merchant, civic and paving from the Crown works budget, faith and seer buildings from the Tower Fund or the Seers' chest.

### 1.2 Wages and Stations for new roles

New roles take the band of the closest existing trade in spec 10A.4, so the wage table does not grow.

| New role | Band (dr/day) | Station | Closest existing role |
| --- | --- | --- | --- |
| Stall hand, attendant, lamplighter, caretaker, herder, fisher, carter | 6 | 1 | Porter |
| Cook, brewer, weaver, tanner, cooper, dyer, kilnman, roper | 8 | 2 | Baker, sawyer |
| Smith, founder | 9 | 2 | Mason |
| Cave diver | 9 | 2 | Mason (hazard) |
| Stallkeeper (new) | profit, about 8 to 11 | 2 | Below merchant; a stall needs no 400 dr licence |
| Clerk | 8 | 3 | Archive copyist |
| Healer | 10 | 3 | Scholar |
| Teacher | 11 | 3 | Lecturer |
| Reeve | 14 | 3 | Warden captain |
| Innkeeper, auctioneer | profit or commission, about 10 to 18 | 3 | Merchant |
| Guild master | 20 (band 18 to 24) | 4 | Guild master |

The stallkeeper is the one real addition to the ladder. It gives Station 2 people a way to trade without a shop licence, and a stepping stone to Station 3 (a stallkeeper who saves 400 dr and is Known with the Brass Fish can take a shop licence).

### 1.3 How the planner chooses (extends spec 7.5 "What gets built")

1. A type is <b>unlocked</b> at its population in the table (0 means from the start).
2. Each unlocked type has a <b>need score</b> from the sim, for example: inn = unhoused visitors and newcomers; warehouse = stock above cap; cookshop = bread queue length; infirmary = accident days lost; guild hall = workers in that trade over 12; tea house and taps = Station 3 or Station 1 and 2 disposable coin; storage = average porter trip length over 120 m.
3. At dawn the planner takes the highest need score whose client can pay (funded admission, 10A.6), after houses while beds are short by over 5 percent. The existing caps (SITES_MAX, brick cover, pre-stock) still apply.
4. A finished building opens only when the steward can fill its floor jobs. Until then it stands <b>Shuttered</b> (look only, shutters closed, a "Hands wanted" board). Open jobs feed immigration (10A.6), so new buildings pull new people in without forcing the labour budget.
5. Variety damper: no more than 3 of one type in 60 m, unless it is a house or stall row.

### 1.4 New goods the catalogue needs

The crafts produce goods some shops already list but the Item Catalogue and Craft Recipes do not yet hold: iron tools and nails, canvas, leather, casks, cider and mead, smoked fish, paper, lime, bells, lenses, kiln brick, salt, honey, cheese, eggs, herbs and fruit. The docs thread should add them with prices from the 10A.5 cost rule (labour plus inputs, times 1.18). v1.1 adds gears, springs, clocks, music boxes, clockwork toys, crystals, cut gems, jewellery, Ripple Tomes, moving ink, charms, star charts, citrus, grapes and wine, tea, ice, masks and instruments. Several are already flagged as uncatalogued in Content: Shop Inventory Lists (Flour, Rope, Salt, Honey).

## 2. Expanded building catalogue

IDs are new prefixes so they never clash with the 40 existing ones (H, W, F, C, R, L, Q). "St" is Station. Size gives the tier (T0 fixture to T5), piece count and the upgrade levels above Lv1. Cost is materials plus wages, rounded to 10 dr. Crew is builders x days. Jobs: role, count (band in dr a day, or p for profit; S is Station), then the daily wage bill. Pop is the unlock population. Eff is effort.

### A. Market and trade

The bazaar's own buildings. Most sit in the plaza rings described in section 3; the gate and caravan buildings sit at the Cliff Gate Stair and feed the plaza by cart lift and porters.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MK01 | Stall Row | 14 x 4 (6 stalls) | T0, 900 pcs. Lv2 tiled roof and shutters; Lv3 lantern rail | 410 (290 + 130) | Cypress, plank, dyed canvas, rope | 2 x 6.0 d | Stallkeeper 6 (p 8 to 11, S2); Stall hand 3 (6, S1) = 18 dr/day + profit | Sells T1 to T2 goods from shop stock; pitch rent to the Brass Fish chest; footfall to plaza tread | 0 | S |
| MK02 | Weigh House | 8 x 8 | T1, 2,600 pcs. Lv2 second scale and a lock-up | 1,200 (830 + 370) | Stone, cypress, bronze scale | 5 x 6.9 d | Clerk 2 (8, S3); Warden 1 (8, S3); Porter 1 (6, S1) = 30 dr/day | Collects pitch fees and the 10 percent market tithe; settles weight disputes (fewer Grumble events) | 80 | S |
| MK03 | Changing House | 8 x 6 | T2, 3,100 pcs. Lv2 strongroom | 1,640 (1,130 + 510) | Stone, iron bars, brass fittings | 6 x 6.9 d | Merchant 1 (p 10 to 14, S3); Clerk 2 (8, S3); Warden 1 (8, S3) = 24 dr/day + profit | Valve 2: changes valley marks at 70 percent; resolves Currency and Barter open question (separate building, the tavern keeps a small counter) | 120 | M |
| MK04 | Brass Fish Company House | 16 x 12 | T4, 6,200 pcs. Lv2 upper ledger floor; Lv3 sign tower | 3,140 (2,160 + 970) | Stone, cypress, brass, glass | 12 x 6.9 d | Guild master 1 (20, S4); Clerk 3 (8, S3); Merchant 2 (p 10 to 14, S3); Porter 2 (6, S1) = 56 dr/day + profit | Faction chest and shop licences (400 dr); lends stalls; sets the Loafday pitch plan | 200 | M |
| MK05 | Auction Hall | 18 x 14 | T4, 6,800 pcs. Lv2 gallery seats; Lv3 rare-goods vault | 3,130 (2,160 + 970) | Stone pillars, cypress roof, slate | 12 x 7.6 d | Auctioneer 1 (commission, about 12 to 18, S3); Clerk 2 (8, S3); Porter 3 (6, S1); Warden 1 (8, S3) = 42 dr/day + profit | Auction days (10th, 20th, 30th); sells T3 to T5 lots, caravan surplus and player lots; 10 percent commission | 400 | L |
| MK06 | Covered Arcade | 24 x 6 | T3, 4,600 pcs. Lv2 upper walkway; Lv3 glass roof lights | 2,120 (1,460 + 660) | Stone arches, cypress, clay tile | 9 x 6.8 d | Merchant 4 (p 10 to 14, S3); Stall hand 4 (6, S1) = 24 dr/day + profit | Rain-proof trade: T2 to T3 booths keep selling in Rain and Storm | 250 | M |
| MK07 | Factor's Yard | 20 x 14 | T3, 4,200 pcs. Lv2 crane; Lv3 second shed | 1,930 (1,330 + 600) | Stone walls, cypress sheds, rope | 8 x 7.0 d | Merchant 1 (p 10 to 14, S3); Clerk 1 (8, S3); Porter 4 (6, S1); Carter 2 (6, S1) = 44 dr/day + profit | Wholesale hub: buys caravan imports and chain output at 70 percent, restocks stalls each dawn | 200 | M |
| MK08 | Caravan Gate | 12 x 10 arch | T4, 7,400 pcs. Lv2 towers; Lv3 customs loft | 3,740 (2,580 + 1,160) | Cliff stone, cypress doors, iron | 12 x 8.2 d | Warden 3 (8, S3); Sergeant 1 (10, S3); Clerk 1 (8, S3) = 42 dr/day | Gate toll 2 dr; Wheelday caravans enter here; import share (valve 3) shown as mule trains | 150 | M |
| MK09 | Caravanserai | 22 x 18 courtyard | T4, 7,800 pcs. Lv2 rooms over the arcade; Lv3 second court | 3,590 (2,480 + 1,110) | Stone, cypress, clay tile | 12 x 8.7 d | Innkeeper 1 (p 10 to 14, S3); Hand 3 (6, S1); Cook 1 (8, S2); Herder 2 (6, S1) = 38 dr/day + profit | Beds for drovers and traders; pilgrim spending (valve 2); mule stabling | 300 | M |
| MK10 | Crier's Stone | 3 x 3 | T0, 600 pcs. Lv2 notice board roof | 280 (190 + 90) | Stone, plank | 2 x 4.0 d | None | Announces prices, auctions, jobs and quests; a quest-board interactable (no staff, the Herald calls at noon) | 0 | S |
| MK11 | Bazaar Gallery | 20 x 8, two floors | T4, 5,400 pcs. Lv2 balcony shops; Lv3 roof terrace | 2,480 (1,710 + 770) | Stone, cypress, painted shutters | 10 x 7.2 d | Merchant 4 (p 10 to 14, S3); Artisan 2 (p 10 to 14, S3); Stall hand 4 (6, S1) = 24 dr/day + profit | Six shopfronts facing the ring; homes above for Station 3 | 350 | M |
| MK12 | Second-Hand and Pawn House | 8 x 8 | T1, 2,700 pcs. Lv2 back store | 1,240 (860 + 390) | Stone, cypress | 5 x 7.2 d | Merchant 1 (p 10 to 14, S3); Stall hand 1 (6, S1) = 6 dr/day + profit | Buys used goods from NPCs and the player; lends against goods for 10 days (a soft cash floor) | 200 | S |

### B. Guild houses

Each faction from the spec's purse list gets a hall. A guild hall holds the faction chest, trains apprentices, and gives a +10 percent rate bonus (TG) to its trade within 60 m.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GD01 | Masons' Guildhall | 16 x 12 | T4, 6,400 pcs. Lv2 tracing floor; Lv3 carved tower | 3,090 (2,130 + 960) | Dressed stone, cypress, slate | 12 x 7.1 d | Guild master 1 (20, S4); Clerk 1 (8, S3); Mason 2 (9, S2) = 46 dr/day | Masons' Guild chest; apprenticeship (1 to 2 Station step); mason rate +10 percent nearby | 250 | M |
| GD02 | Sawyers' and Millers' Fellowship Hall | 14 x 10 | T4, 5,200 pcs. Lv2 saw-tooth roof | 2,390 (1,650 + 740) | Cypress, stone, plank | 10 x 6.9 d | Guild master 1 (20, S4); Clerk 1 (8, S3); Sawyer 2 (8, S2) = 44 dr/day | Fellowship chest; sells the Satchel purse upgrade; sawyer and miller rate +10 percent | 250 | M |
| GD03 | Deepwell Lodge | 12 x 10, cut into rock | T3, 4,800 pcs. Lv2 rope store; Lv3 diving well | 2,430 (1,680 + 750) | Cut rock, cypress, iron rail | 9 x 7.1 d | Guild master 1 (20, S4); Cave diver 3 (9, S2); Clerk 1 (8, S3) = 55 dr/day | Deepwell chest; cave dives for omens and silver fish; diver training | 300 | M |
| GD04 | Hall of Crafts | 16 x 12 | T4, 5,600 pcs. Lv2 exhibition loft | 2,580 (1,780 + 800) | Stone, cypress, glass | 11 x 6.8 d | Guild master 1 (20, S4); Clerk 1 (8, S3); Artisan 2 (p 10 to 14, S3) = 28 dr/day + profit | Artisans' guild for dyers, glassblowers, cobblers and smaller trades; raises craft quality tiers | 400 | M |
| GD05 | Seers' Chapter House | 14 x 14, domed | T4, 7,600 pcs. Lv2 cloister; Lv3 basin court | 4,200 (2,890 + 1,300) | Pale stone, cypress, cut basin, bronze | 12 x 8.4 d | Seer 2 (14 plus fee share, S4); Guild master 1 (20, S4); Clerk 2 (8, S3) = 64 dr/day | Seers chest; raises FEE_BASE by 5 percent (TG); seer apprenticeships | 500 | L |
| GD06 | Porters' and Carters' Lodge | 12 x 8 | T2, 3,400 pcs. Lv2 bunk loft | 1,560 (1,080 + 480) | Stone, cypress | 7 x 6.5 d | Guild master 1 (20, S4); Porter 2 (6, S1); Clerk 1 (8, S3) = 40 dr/day | Porter dispatch board: haul requests matched 15 percent faster (TG); bunks for Station 1 | 150 | S |
| GD07 | Dyers' and Weavers' Hall | 14 x 10 | T3, 4,600 pcs. Lv2 drying loft | 2,120 (1,460 + 660) | Stone, cypress, dyed cloth | 9 x 6.8 d | Guild master 1 (20, S4); Dyer 1 (8, S2); Weaver 1 (8, S2); Clerk 1 (8, S3) = 44 dr/day | Cloth quality and Dye Day (F10) host; cloth rate +10 percent | 400 | M |

### C. Hospitality and leisure

Where wages and pilgrim coin are spent. These are the biggest sinks for Station 1 and 2 disposable coin and the main pilgrim spend (valve 2).

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HS01 | Inn | 14 x 10, two floors | T4, 5,000 pcs. Lv2 sixteen beds; Lv3 stable yard | 2,300 (1,590 + 710) | Stone, cypress, clay tile | 10 x 6.7 d | Innkeeper 1 (p 10 to 14, S3); Cook 1 (8, S2); Attendant 2 (6, S1) = 20 dr/day + profit | Beds for visitors and unhoused newcomers (removes the -10 unhoused mood term); meals | 150 | S |
| HS02 | Tea House | 10 x 8 | T2, 3,200 pcs. Lv2 garden terrace; Lv3 upper tea loft | 1,470 (1,020 + 460) | Stone, cypress, paper screens | 6 x 7.1 d | Artisan 1 (p 10 to 14, S3); Attendant 2 (6, S1) = 12 dr/day + profit | Social slot venue; +mood for Station 3 and 4; quiet trade talk (rumour hooks) | 120 | S |
| HS03 | Pilgrims' Hostel | 16 x 8 | T3, 4,200 pcs. Lv2 refectory | 1,930 (1,330 + 600) | Stone, cypress, reed | 8 x 7.0 d | Caretaker 2 (6, S1); Cook 1 (8, S2) = 20 dr/day | Cheap beds (3 dr); pilgrim flow +10 percent (TG) when built | 200 | S |
| HS04 | Cider Tap | 8 x 8 | T1, 2,600 pcs. Lv2 cellar | 1,200 (830 + 370) | Stone, cypress, casks | 5 x 6.9 d | Innkeeper 1 (p 10 to 14, S3); Attendant 1 (6, S1) = 6 dr/day + profit | Payday spending for Station 1 and 2; sells cider and mead | 120 | S |
| HS05 | Cookshop | 6 x 6 | T1, 2,300 pcs. Lv2 bench room | 1,060 (730 + 330) | Brick, stone, cypress | 5 x 6.1 d | Cook 1 (8, S2); Hand 1 (6, S1) = 14 dr/day | Hot food for hod carriers (counts as a meal, removes a bread queue trip) | 80 | S |
| HS06 | Guest Lodge | 16 x 12, garden | T4, 6,400 pcs. Lv2 garden; Lv3 frost-country suite | 3,390 (2,340 + 1,050) | Pale stone, cypress, glass, silk | 12 x 7.1 d | Innkeeper 1 (p 10 to 14, S3); Attendant 3 (6, S1); Cook 1 (8, S2) = 26 dr/day + profit | Lodging for lowland clients and court guests; raises FEE_BASE by 3 percent (TG) | 500 | M |
| HS07 | Song Loft | 12 x 10 | T3, 4,000 pcs. Lv2 stage and gallery | 1,840 (1,270 + 570) | Stone, cypress, rope | 8 x 6.7 d | Artisan 2 (p 10 to 14, S3); Attendant 1 (6, S1) = 6 dr/day + profit | Music venue; evening mood +3 for all Stations; music cue hooks | 250 | S |
| HS08 | Games Court | 14 x 8 open | T0, 1,800 pcs. Lv2 shaded benches | 830 (570 + 260) | Stone flags, cypress benches | 4 x 6.0 d | Caretaker 1 (6, S1) = 6 dr/day | Stones and dice games; children and Restday use; small wagers (no house edge) | 100 | S |

### D. Homes

More housing types so the terraces look varied and sort by Station on their own (spec 10A.9). Beds use the spec numbers: small 4, large 8.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HM01 | Stair Row | 4 homes, 18 x 6 stepped | T4, 5,200 pcs. Lv2 add a fifth up the slope | 2,390 (1,650 + 740) | Brick, cypress, clay tile | 10 x 6.9 d | None | 16 Station 1 to 2 beds on slopes too steep for a single house | 60 | M |
| HM02 | Courtyard House | 14 x 14 | T3, 4,800 pcs. Lv2 fountain court | 2,210 (1,520 + 680) | Stone, cypress, slate | 9 x 7.1 d | None | 8 Station 3 beds; +mood for scholars and merchants | 200 | S |
| HM03 | Tower-ward House | 12 x 10, three floors | T4, 6,000 pcs. Lv2 roof terrace | 3,040 (2,090 + 940) | Pale stone, cypress, glass | 11 x 7.3 d | None | 8 Station 4 beds near the Tower and Archive | 300 | S |
| HM04 | Apprentices' Dormitory | 16 x 8 | T3, 4,000 pcs. Lv2 24 bunks | 1,840 (1,270 + 570) | Brick, cypress | 8 x 6.7 d | Caretaker 1 (6, S1) = 6 dr/day | Cheap Station 1 beds near guild halls; supports apprenticeships | 150 | S |
| HM05 | Elders' Rest | 12 x 10 | T3, 3,800 pcs. Lv2 sun porch | 1,750 (1,210 + 540) | Stone, cypress, lime | 7 x 7.2 d | Attendant 2 (6, S1); Cook 1 (8, S2) = 20 dr/day | Elders live here; gossip and memory quest hooks; morale for families | 200 | S |
| HM06 | Balcony House | 8 x 8 plus balcony | T2, 3,300 pcs. Lv2 hanging balcony over the cliff | 1,590 (1,100 + 490) | Stone, cypress, iron brackets | 6 x 7.3 d | None | 4 beds on narrow cliff ledges; skyline variety | 100 | S |
| HM07 | Arch House | 8 x 6 over a 4 m arch | T2, 3,600 pcs. Lv2 second floor | 1,740 (1,200 + 540) | Stone, cypress | 7 x 6.9 d | None | 4 beds built over a paved path without blocking it (arch clear 3 m); only on tier 3 or higher paths | 300 | M |
| HM08 | Cave Dwelling | 10 x 8 cut into the cliff | T1, 2,600 pcs. Lv2 carved facade | 1,080 (740 + 330) | Cut rock, cypress door | 5 x 6.9 d | None | 4 cheap beds at the cliff foot; no bricks, so it never starves the yard | 100 | M |

### E. Crafts and industry

New trades that turn existing goods into the items the shop lists already sell. Each new trade joins the steward's table in spec 6.1 with the band of the closest existing trade.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CR01 | Smithy | 10 x 8 | T2, 3,400 pcs. Lv2 second hearth; Lv3 trip hammer (water wheel) | 1,640 (1,130 + 510) | Fire brick, stone, iron | 7 x 6.5 d | Smith 2 (9, S2); Hand 1 (6, S1) = 24 dr/day | Iron tools, nails, brackets and lantern frames from imported iron | 100 | M |
| CR02 | Loom House | 12 x 8 | T2, 3,200 pcs. Lv2 four looms | 1,470 (1,020 + 460) | Stone, cypress, glass | 6 x 7.1 d | Weaver 3 (8, S2) = 24 dr/day | Wool cloth (CL-002) and canvas for awnings | 150 | S |
| CR03 | Tannery | 14 x 8 by water | T2, 3,000 pcs. Lv2 drying racks | 1,380 (950 + 430) | Stone, cypress, clay | 6 x 6.7 d | Tanner 2 (8, S2); Hand 1 (6, S1) = 22 dr/day | Leather for cobblers, aprons and purses; smell lowers nearby house siting score | 150 | S |
| CR04 | Cooperage | 10 x 8 | T1, 2,800 pcs. Lv2 steam box | 1,290 (890 + 400) | Stone, cypress | 6 x 6.2 d | Cooper 2 (8, S2) = 16 dr/day | Casks for cider, fish and oil; needed by the Brewery and Oil Depot | 150 | S |
| CR05 | Brewery and Cider Press | 14 x 10 | T3, 4,400 pcs. Lv2 brew house; Lv3 cellar | 2,020 (1,400 + 630) | Brick, stone, cypress, copper | 8 x 7.3 d | Brewer 2 (8, S2); Hand 1 (6, S1) = 22 dr/day | Cider and mead for taps and inns, from orchard fruit and honey | 200 | M |
| CR06 | Smokehouse | 6 x 6 | T1, 2,300 pcs. Lv2 second room | 1,060 (730 + 330) | Brick, stone | 5 x 6.1 d | Cook 1 (8, S2) = 8 dr/day | Smoked eel and fish from the Fishing Stage; Edda's Eel Smoke supplier | 100 | S |
| CR07 | Wheelwright and Cartwright | 12 x 8 | T2, 3,000 pcs. Lv2 cart shed | 1,380 (950 + 430) | Stone, cypress, iron | 6 x 6.7 d | Carpenter 2 (9, S2) = 18 dr/day | Carts and wheels; porters' cart capacity +1 load (TG) at Lv2 | 150 | S |
| CR08 | Paper and Ink Works | 12 x 8 by water | T2, 3,400 pcs. Lv2 drying loft | 1,560 (1,080 + 480) | Stone, cypress, vats | 7 x 6.5 d | Artisan 1 (p 10 to 14, S3); Hand 2 (6, S1) = 12 dr/day + profit | Paper and scroll ink for the Archive and Scriptorium | 250 | S |
| CR09 | Lime Kiln | 8 x 8 | T1, 2,500 pcs. Lv2 slaking shed | 1,150 (790 + 360) | Fire brick, stone | 5 x 6.7 d | Kilnman 2 (8, S2) = 16 dr/day | Lime for mortar and plaster (the S9 Lime and lamps stage) | 80 | S |
| CR10 | Bell Foundry | 12 x 10 | T3, 4,800 pcs. Lv2 crane; Lv3 tuning loft | 2,430 (1,680 + 750) | Fire brick, stone, bronze | 9 x 7.1 d | Founder 2 (9, S2); Hand 2 (6, S1) = 30 dr/day | Bells for towers, the gauge and festivals; needed for the Great Tower's Bell and lantern stage | 500 | M |
| CR11 | Lens Grinder's Shop | 6 x 6 | T1, 2,300 pcs. Lv2 polishing wheel | 1,060 (730 + 330) | Stone, glass | 5 x 6.1 d | Artisan 1 (p 10 to 14, S3) = profit only | Ground lenses (T4) for the Observatory and scholars | 400 | S |
| CR12 | Joinery | 12 x 8 | T2, 3,200 pcs. Lv2 timber loft | 1,470 (1,020 + 460) | Stone, cypress, plank | 6 x 7.1 d | Carpenter 3 (9, S2) = 27 dr/day | Furniture, doors and shutters; supplies player home re-skins | 150 | S |
| CR13 | Clay Pit and Brick Kiln | 16 x 12 plus pit | T3, 3,800 pcs. Lv2 kiln; Lv3 second kiln | 1,750 (1,210 + 540) | Fire brick, stone, cypress | 7 x 7.2 d | Kilnman 3 (8, S2); Hand 2 (6, S1) = 36 dr/day | Kiln bricks as the second, coloured brick (decision D1); eases stone brick demand | 400 | M |

### F. Storage and logistics

Buildings that let more goods sit closer to where they are needed. They raise stock caps and shorten porter trips, which matters once the city spreads up the hill.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LG01 | Bonded Warehouse | 18 x 12 | T4, 5,600 pcs. Lv2 loft and hoist; Lv3 second bay | 2,580 (1,780 + 800) | Stone, cypress, slate | 11 x 6.8 d | Clerk 1 (8, S3); Porter 4 (6, S1) = 32 dr/day | Holds caravan imports and festival stock; raises stock cap for imported goods by 400 lots (TG) | 200 | S |
| LG02 | Timber Store | 16 x 8 open sided | T2, 3,000 pcs. Lv2 roof | 1,380 (950 + 430) | Cypress, stone posts | 6 x 6.7 d | Porter 2 (6, S1) = 12 dr/day | Plank and log buffer near high sites; cuts porter distance | 150 | S |
| LG03 | Cold Cellar | 8 x 8 dug in | T1, 2,400 pcs. Lv2 ice room | 1,100 (760 + 340) | Stone, clay | 5 x 6.4 d | Porter 1 (6, S1) = 6 dr/day | Keeps fish, cheese and fruit; spoilage halved (TG) | 150 | S |
| LG04 | Stone Depot | 14 x 10 | T1, 2,600 pcs. Lv2 hoist | 1,200 (830 + 370) | Rough stone, cypress | 5 x 6.9 d | Porter 2 (6, S1) = 12 dr/day | Block and brick buffer on upper terraces; feeds Tower stockpiles | 200 | S |
| LG05 | Carters' Depot | 16 x 10 | T2, 3,200 pcs. Lv2 workshop bay | 1,470 (1,020 + 460) | Stone, cypress | 6 x 7.1 d | Carter 4 (6, S1); Carpenter 1 (9, S2) = 33 dr/day | Cart pool for long hauls; carts move 3 lots per trip (spec deposit weight 3) | 150 | S |
| LG06 | Cart Lift Station | 6 x 6 top and bottom | T3, 3,800 pcs. Lv2 counterweight; Lv3 water-driven | 1,920 (1,330 + 600) | Stone, cypress, rope, iron | 7 x 7.2 d | Porter 2 (6, S1); Carpenter 1 (9, S2) = 21 dr/day | QoL fast travel (cart or lift) and goods lift between terraces | 150 | M |
| LG07 | Mule Lines | 20 x 8 | T1, 2,400 pcs. Lv2 hay barn | 1,100 (760 + 340) | Cypress, rope, stone | 5 x 6.4 d | Herder 2 (6, S1) = 12 dr/day | Stables caravan mules; caravan size can grow | 200 | S |
| LG08 | Oil Depot | 8 x 8 | T1, 2,600 pcs. Lv2 cooling vault | 1,260 (870 + 390) | Stone, clay jars, iron | 5 x 6.9 d | Clerk 1 (8, S3); Porter 1 (6, S1) = 14 dr/day | Lamp oil stock buffer, so Torrent price spikes hurt less (holds 6 days of lamps, TG) | 200 | S |
| LG09 | Cliff Hoist | 6 x 4 on a cliff edge | T2, 3,000 pcs. Lv2 geared crane | 1,520 (1,050 + 470) | Cypress, rope, iron | 6 x 6.7 d | Porter 2 (6, S1) = 12 dr/day | Lifts loads from the lower path to the shelf; shortens the stair haul | 150 | M |

### G. Civic and services

Buildings that make the gentle-failure rules visible on the map.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CV01 | Infirmary | 14 x 10 | T3, 4,600 pcs. Lv2 herb garden; Lv3 second ward | 2,120 (1,460 + 660) | Stone, lime, cypress | 9 x 6.8 d | Healer 2 (10, S3); Attendant 2 (6, S1) = 32 dr/day | Accident days off cut from rest of day to half a day (TG) | 200 | M |
| CV02 | Schoolhouse | 12 x 8 | T2, 3,400 pcs. Lv2 yard | 1,560 (1,080 + 480) | Stone, cypress, slate | 7 x 6.5 d | Teacher 1 (11, S3); Clerk 1 (8, S3) = 19 dr/day | Children's day slot; newcomers' children start as Apprentice-ready; children's dialogue hooks | 150 | S |
| CV03 | Reeve's Hall | 14 x 10 | T4, 5,000 pcs. Lv2 records room | 2,300 (1,590 + 710) | Stone, cypress, slate | 10 x 6.7 d | Reeve 1 (14, S3); Clerk 2 (8, S3); Warden 1 (8, S3) = 38 dr/day | Settles disputes and stall quarrels; quest hooks; trims the Slow Day mood threshold by 2 points (TG) | 300 | M |
| CV04 | Post House | 8 x 8 | T1, 2,600 pcs. Lv2 runner loft | 1,200 (830 + 370) | Stone, cypress | 5 x 6.9 d | Clerk 1 (8, S3); Porter 2 (6, S1) = 20 dr/day | Letters and readings to lowland clients; FEE_BASE +2 percent (TG) | 200 | S |
| CV05 | Almshouse | 12 x 8 | T2, 3,200 pcs. Lv2 dormitory | 1,470 (1,020 + 460) | Brick, stone, cypress | 6 x 7.1 d | Cook 1 (8, S2); Attendant 1 (6, S1) = 14 dr/day | Serves the alms loaf (10A.13) as a place; beds for people who fell a Station | 150 | S |
| CV06 | Washhouse | 10 x 6 by water | T1, 2,400 pcs. Lv2 drying lines | 1,100 (760 + 340) | Stone, lime | 5 x 6.4 d | Attendant 1 (6, S1) = 6 dr/day | Laundry, gossip spot, ambient barks | 100 | S |
| CV07 | Steward's Works Office | 10 x 8 | T2, 3,200 pcs. Lv2 job board wall | 1,470 (1,020 + 460) | Stone, cypress, slate | 6 x 7.1 d | Clerk 2 (8, S3) = 16 dr/day | Shows the job board and paving queue in the world; player "pave soon" flags are filed here | 100 | S |
| CV08 | Fire Watch | 6 x 6 with bell frame | T1, 2,500 pcs. Lv2 bell | 1,150 (790 + 360) | Stone, cypress, bronze | 5 x 6.7 d | Warden 1 (8, S3) = 8 dr/day | Fire event damper: fire events end 50 percent faster nearby (TG) | 150 | S |

### H. Faith

Shrines and halls around the river and the Still Pool.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FT01 | Wayside Basin | 3 x 3 | T0, 500 pcs. Lv2 roof | 230 (160 + 70) | Stone, lamp | 2 x 3.3 d | None | Small shrine for path bends; mood +1 for walkers | 0 | S |
| FT02 | Lamp Wall of the Lost | 10 x 2 wall | T0, 1,600 pcs. Lv2 lamp niches for every lost diver | 740 (510 + 230) | Stone, lamp oil | 3 x 7.1 d | Caretaker 1 (6, S1) = 6 dr/day | Night of Lamps (F03) site; oil use 0.1 flask a night | 100 | S |
| FT03 | Temple of the Rising Water | 18 x 14 | T4, 7,600 pcs. Lv2 bell; Lv3 water stair | 3,850 (2,650 + 1,190) | Pale stone, cypress, bronze | 12 x 8.4 d | Seer 1 (14 plus fee share, S4); Caretaker 2 (6, S1) = 26 dr/day | Sleeping place for the unhoused; offerings (valve 4 sink); festival processions. v1.2: the pillared temple (colonnade, pediment, cella, oculus or gable), three seed-picked variants, Rite of the Rising Water each Loafday, a foundational building (one per city, Tower Fund). Recipe and stages in Design: Procedural Architecture Kit 9.11 | 300 | M |
| FT04 | Pilgrim Steps | Linear, 6 small stations | T1, 2,400 pcs. Lv2 six stations | 1,100 (760 + 340) | Stone, lamp oil | 5 x 6.4 d | Caretaker 1 (6, S1) = 6 dr/day | Pilgrim route that seeds a footpath on purpose; pilgrim spend +5 percent (TG) | 250 | S |
| FT05 | Bowl at the Edge | 4 x 4 on the cliff lip | T0, 900 pcs. Lv2 rail and lamps | 410 (290 + 130) | Cut stone, bronze bowl | 2 x 6.0 d | None | The 0.5 percent offering sink (valve 4) made visible | 0 | S |
| FT06 | Readers' Hall | 14 x 10 | T4, 5,400 pcs. Lv2 private booths; Lv3 caravan desk | 2,860 (1,970 + 890) | Pale stone, cypress, glass | 10 x 7.2 d | Seer 2 (14 plus fee share, S4); Clerk 2 (8, S3) = 44 dr/day | Where readings are sold to lowland clients (valve 1); lets more seers be on duty, raising fee income | 250 | M |

### I. Scholars and learning

More homes for the Archive's work.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC01 | Lecture Hall | 14 x 10 | T3, 4,400 pcs. Lv2 tiered seats | 2,020 (1,400 + 630) | Stone, cypress | 8 x 7.3 d | Lecturer 2 (11, S3) = 22 dr/day | Scholar skill gain doubled (TG); public lecture events | 300 | S |
| SC02 | Map House | 8 x 8 | T1, 2,600 pcs. Lv2 map tower | 1,200 (830 + 370) | Stone, glass | 5 x 6.9 d | Artisan 1 (p 10 to 14, S3); Scholar 1 (10, S3) = 10 dr/day + profit | Sells maps; unlocks the player map overlay for districts and signposts | 200 | S |
| SC03 | Flow Gauge Annex | 6 x 6 at the river | T1, 2,400 pcs. Lv2 tide marks | 1,210 (840 + 380) | Dark stone, bronze | 5 x 6.4 d | Scholar 1 (10, S3) = 10 dr/day | Readings one hour earlier at dawn (TG); flow history display | 200 | S |
| SC04 | Lower Path Reading Room | 10 x 8 | T2, 3,000 pcs. Lv2 lamp loft | 1,380 (950 + 430) | Stone, cypress, glass | 6 x 6.7 d | Clerk 1 (8, S3) = 8 dr/day | Public library for Station 1 and 2; mobility 1 to 2 waiting time cut by 2 days (TG) | 250 | S |
| SC05 | Specimen House | 10 x 8 | T2, 3,200 pcs. Lv2 glass cases | 1,470 (1,020 + 460) | Stone, glass | 6 x 7.1 d | Scholar 1 (10, S3) = 10 dr/day | Creatures and plants codex collection; quest hooks | 350 | S |
| SC06 | Translators' House | 8 x 8 | T1, 2,600 pcs. Lv2 guest room | 1,200 (830 + 370) | Stone, cypress | 5 x 6.9 d | Scholar 2 (10, S3) = 20 dr/day | Caravan trade bonus: import prices -3 percent (TG); visitor dialogue | 300 | S |

### J. Wardens and defence

Oort has no war. "Defence" means the river, the caves, the cliff and the crowds.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DF01 | Watch Tower | 6 x 6, 14 m tall | T3, 4,200 pcs. Lv2 lamp crown | 1,930 (1,330 + 600) | Stone, cypress | 8 x 7.0 d | Warden 2 (8, S3) = 16 dr/day | Spots fires, jams and Torrent rises; jam markers show earlier | 150 | S |
| DF02 | Rail Station | 8 x 6 by the gorge | T1, 2,400 pcs. Lv2 bell | 1,100 (760 + 340) | Stone, cypress, rope, sandbags | 5 x 6.4 d | Warden 2 (8, S3) = 16 dr/day | Gorge Watch (F14) gear; scaffold collapse on untold Torrent becomes a near miss nearby (TG) | 150 | S |
| DF03 | Gate Barbican | 14 x 10 on the Cliff Gate Stair | T4, 6,600 pcs. Lv2 towers | 3,340 (2,300 + 1,040) | Cliff stone, iron, cypress | 12 x 7.3 d | Sergeant 1 (10, S3); Warden 4 (8, S3) = 42 dr/day | Controls the stair; gate toll; crowd control on festival days | 300 | M |
| DF04 | Warden Barracks | 16 x 10 | T4, 5,200 pcs. Lv2 drill yard | 2,390 (1,650 + 740) | Stone, cypress | 10 x 6.9 d | Captain 1 (14, S3); Warden 2 (8, S3); Cook 1 (8, S2) = 38 dr/day | Station 3 beds for wardens; supports more posts | 300 | S |
| DF05 | Signal Beacon | 4 x 4 on a high point | T0, 1,500 pcs. Lv2 roofed | 690 (480 + 210) | Stone, iron | 3 x 6.7 d | Warden 1 (8, S3) = 8 dr/day | Night Torrent warning reaches the whole city; the tell-the-town rule counts as told | 200 | S |
| DF06 | Flood Wall | Linear, 2 m thick | T2, 3,000 pcs. Lv2 raised with sluice gaps | 1,380 (950 + 430) | Stone, lime | 6 x 6.7 d | None | Protects the lower path on Torrent; stops Torrent stock losses at the Fishing Stage | 250 | M |
| DF07 | Cave Rescue Post | 8 x 6 at a cave mouth | T1, 2,400 pcs. Lv2 rope winch | 1,100 (760 + 340) | Cut rock, rope, iron | 5 x 6.4 d | Warden 1 (8, S3); Cave diver 1 (9, S2) = 17 dr/day | Diver accidents become rescues; quest hooks | 300 | S |

### K. Farming and food

More food sources so bread is not the only meal and the hill looks farmed.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FM01 | Wheat Terrace | 24 x 8 stepped field | T0, 800 pcs. Lv2 retaining wall; Lv3 irrigation | 370 (250 + 110) | Rough stone, soil | 2 x 5.3 d | Farmer 2 (6, S1) = 12 dr/day | Wheat sheaves (spec 6.1); harvest tithe in kind | 0 | S |
| FM02 | Orchard Terrace | 24 x 10 | T0, 900 pcs. Lv2 mature (after 30 days) | 410 (290 + 130) | Stone, saplings | 2 x 6.0 d | Farmer 1 (6, S1) = 6 dr/day | Fruit for cider, dried fruit and pies | 150 | S |
| FM03 | Goat Fold | 12 x 10 | T0, 1,400 pcs. Lv2 shed | 640 (440 + 200) | Stone, cypress | 3 x 6.2 d | Herder 1 (6, S1) = 6 dr/day | Milk to the Dairy; goats wander and seed paths on slopes | 100 | S |
| FM04 | Bee Shelf | 6 x 2 on a cliff ledge | T0, 400 pcs. Lv2 twelve | 180 (130 + 60) | Clay hives, cypress | 2 x 2.7 d | Farmer 1 (6, S1) = 6 dr/day | Honey and beeswax (Ilse Honeycomb, candles) | 150 | S |
| FM05 | Dovecote | 4 x 4 round, 8 m tall | T0, 1,800 pcs. Lv2 messenger loft | 830 (570 + 260) | Stone, clay | 4 x 6.0 d | Caretaker 1 (6, S1) = 6 dr/day | Eggs, manure for terraces; message birds to the Post House | 150 | S |
| FM06 | Herb Garden | 12 x 8 | T0, 500 pcs. Lv2 drying shed | 230 (160 + 70) | Stone edging, soil | 2 x 3.3 d | Farmer 1 (6, S1) = 6 dr/day | Herbs for the Infirmary and Mother Yarrow's Simples | 150 | S |
| FM07 | Fish Weir | Linear across the channel | T0, 1,200 pcs. Lv2 trap pools | 550 (380 + 170) | Stone, cypress stakes | 3 x 5.3 d | Fisher 2 (6, S1) = 12 dr/day | Fish without a stage; catch varies with flow | 100 | S |
| FM08 | Threshing Floor | 10 x 10 open | T0, 700 pcs. Lv2 shelter | 320 (220 + 100) | Stone flags | 2 x 4.7 d | Farmer 1 (6, S1) = 6 dr/day | Wheat to grain step before the mill; Bread Blessing (F04) site | 100 | S |
| FM09 | Dairy | 10 x 8 | T1, 2,800 pcs. Lv2 cheese cave | 1,290 (890 + 400) | Stone, cypress | 6 x 6.2 d | Artisan 1 (p 10 to 14, S3); Hand 1 (6, S1) = 6 dr/day + profit | Cheese and curds (Ottilie's Cheese) | 150 | S |

### L. Water

Water stays off as a need in v1 (spec 5.1), so these work as supply, power and looks.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WT01 | Water Stair | Linear bucket chain | T0, 1,600 pcs. Lv2 wheel and chain | 740 (510 + 230) | Stone, rope, cypress | 3 x 7.1 d | Porter 1 (6, S1) = 6 dr/day | Water to the Cistern House; Ivo's Water job | 100 | S |
| WT02 | Aqueduct Run | Linear arches, 4 m high | T3, 4,000 pcs. Lv2 covered | 1,840 (1,270 + 570) | Stone, lime | 8 x 6.7 d | None | Feeds fountains and the Bathhouse without porters; path passes under arches | 400 | M |
| WT03 | Well Court | 8 x 8 | T0, 1,400 pcs. Lv2 roofed | 640 (440 + 200) | Stone, rope, bucket | 3 x 6.2 d | None | Gathering spot; ambient barks; plaza fixture variant | 0 | S |
| WT04 | Water Wheel | 6 x 4 on the channel | T1, 2,600 pcs. Lv2 geared shaft | 1,260 (870 + 390) | Cypress, iron, stone | 5 x 6.9 d | Miller 1 (8, S2) = 8 dr/day | Power: second milling line and smithy trip hammer; output varies with flow | 250 | M |
| WT05 | Sluice House | 8 x 6 on the channel | T1, 2,800 pcs. Lv2 winch house | 1,350 (930 + 420) | Stone, cypress, iron | 6 x 6.2 d | Warden 1 (8, S3) = 8 dr/day | Lowers Torrent damage on the lower path; shown on the gauge | 300 | M |

### M. Caves and cliffs

Building on and into the cliff. Each one lets the city climb or dig further.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CC01 | Cave Mouth Gatehouse | 8 x 6 at a cave mouth | T1, 2,800 pcs. Lv2 lamp chamber | 1,350 (930 + 420) | Cut rock, iron, lamp oil | 6 x 6.2 d | Warden 1 (8, S3) = 8 dr/day | Marks a cave as safe; diver traffic seeds a path to it | 200 | S |
| CC02 | Divers' Rest | 10 x 6 cut in | T1, 2,400 pcs. Lv2 drying room | 1,100 (760 + 340) | Cut rock, cypress | 5 x 6.4 d | Attendant 1 (6, S1) = 6 dr/day | Divers recover faster; tea and gossip | 250 | S |
| CC03 | Rope Bridge | Span up to 20 m | T0, 1,200 pcs. Lv2 plank deck; Lv3 stone bridge (rebuild) | 550 (380 + 170) | Rope, cypress, iron pins | 3 x 5.3 d | None | Shortcut across a gap (Footpaths item 5) | 150 | M |
| CC04 | Stair Landing | 6 x 6 on a cliff stair | T0, 1,400 pcs. Lv2 bench and lamp | 640 (440 + 200) | Stone, cypress | 3 x 6.2 d | None | Rest point every 10 steps; small stall spot | 0 | S |
| CC05 | Echo Chamber | 10 x 10 cut in | T1, 2,600 pcs. Lv2 carved listening seats | 1,320 (910 + 410) | Cut rock, bronze | 5 x 6.9 d | Seer 1 (14 plus fee share, S4) = 14 dr/day | Cave listening for readings; Vivid reading chance +5 percent for the player (TG) | 400 | M |
| CC06 | Cave Salt Workings | 12 x 8 cut in | T1, 2,600 pcs. Lv2 drying floor | 1,200 (830 + 370) | Cut rock, cypress | 5 x 6.9 d | Quarrier 2 (7, S1) = 14 dr/day | Salt for the Spice-and-Salt Store and the Smokehouse | 300 | S |
| CC07 | Great Lift | 8 x 8 top and bottom, 30 m | T4, 6,200 pcs. Lv2 counterweight; Lv3 water wheel | 3,420 (2,360 + 1,060) | Stone, cypress, iron, rope | 12 x 6.9 d | Porter 2 (6, S1); Carpenter 1 (9, S2) = 21 dr/day | Big goods lift to upper terraces; QoL fast travel | 500 | L |
| CC08 | Hanging Garden | 12 x 6 on a cliff ledge | T0, 1,600 pcs. Lv2 trellis | 740 (510 + 230) | Stone, soil, rope | 3 x 7.1 d | Farmer 1 (6, S1) = 6 dr/day | Herbs and flowers; mood +2 for homes within 20 m | 300 | S |

### N. Culture and gathering

Public places for events and the life of the city.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CU01 | Moot House | 16 x 12 | T4, 5,400 pcs. Lv2 gallery | 2,480 (1,710 + 770) | Stone, cypress | 10 x 7.2 d | Clerk 1 (8, S3) = 8 dr/day | Town meetings; Steward's Review announced here; class tension events play out here | 300 | M |
| CU02 | Theatre Steps | 20 x 14 open, stepped | T2, 3,000 pcs. Lv2 stage house | 1,380 (950 + 430) | Stone | 6 x 6.7 d | Artisan 2 (p 10 to 14, S3) = profit only | Plays and readings on festival evenings | 400 | S |
| CU03 | Festival Pavilion | 14 x 10 open frame | T0, 1,400 pcs. Lv2 painted canopy | 640 (440 + 200) | Cypress, canvas, rope | 3 x 6.2 d | None | Shade and seats for festivals; reused across F01 to F16 | 150 | S |
| CU04 | Statue Court | 8 x 8 | T0, 1,800 pcs. Lv2 statue (from an achievement or quest) | 870 (600 + 270) | Stone, bronze | 4 x 6.0 d | None | Shows achievements and finished landmarks; pilgrim pull | 300 | S |

### O. Plaza and bazaar fixtures

Fixed pieces of the centre circle overhaul (section 3). Built once by the Crown as a works project, in stages.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PZ01 | Fountain of the Four Flows | 10 m round basin | T0, 2,200 pcs. Lv2 four spouts lit in the flow colours | 1,110 (770 + 350) | Pale stone, bronze, glass | 4 x 7.3 d | Caretaker 1 (6, S1) = 6 dr/day | Shows the day's flow in colour; meeting point; plaza core | 0 | M |
| PZ02 | Bazaar Canopy | Sails over 8 x 8 bays | T0, 600 pcs. Lv2 dyed sails (Dye Day colours) | 280 (190 + 90) | Canvas, rope, cypress | 2 x 4.0 d | None | Rain cover for 40 percent of the stall ring (stalls under it keep selling in Rain) | 0 | S |
| PZ03 | Festival Stage | 12 x 8 raised | T0, 1,600 pcs. Lv2 roof and banners | 740 (510 + 230) | Stone, cypress | 3 x 7.1 d | None | Herald, plays, Queen's audience on Torrent (F05), auctions overflow | 0 | S |
| PZ04 | Lantern Masts | Mast every 12 m around the ring | T0, 300 pcs. Lv2 brass caps | 140 (100 + 40) | Cypress, rope, lanterns | 2 x 2.0 d | Lamplighter 1 (6, S1) = 6 dr/day | Rope-and-lantern look; Night Market lighting | 0 | S |
| PZ05 | Shade Ring | Cypress planters and benches on the outer edge | T0, 400 pcs. Lv2 grown trees | 180 (130 + 60) | Stone, soil, cypress | 2 x 2.7 d | None | Benches for resting NPCs; softens the edge; birds | 0 | S |
| PZ06 | Market Bell | 3 x 3 frame | T0, 500 pcs. Lv2 cast bell (Bell Foundry) | 230 (160 + 70) | Cypress, bronze | 2 x 3.3 d | None | Opens and closes market hours; heard across the plaza | 0 | S |

### P. Wonders and curios

Forest asked for clockwork, mechanisms, gems and magic tomes. Lore proposals for the docs thread: clockwork grew out of the gauge, mill cogs and bell frames (Corvin's Cogs, Ambry Clockwork); gems are cave crystals that the Deepwell divers bring up, clearer on Still days; magic tomes are Ripple Tomes, books of readings whose ink shifts with the day's flow.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WD01 | Clockmaker's Workshop | 10 x 8 | T2, 3,400 pcs. Lv2 clock tower face; Lv3 public clock | 1,720 (1,190 + 530) | Stone, cypress, brass, glass | 7 x 6.5 d | Clockmaker 2 (9, S2); Hand 1 (6, S1) = 24 dr/day | Clocks, watches, springs; Ambry Clockwork supplier; a public clock lets NPCs keep schedules tighter (fewer late arrivals, TG) | 250 | M |
| WD02 | Mechanist's Hall | 16 x 12 | T4, 5,600 pcs. Lv2 gantry crane; Lv3 testing yard | 2,830 (1,960 + 880) | Stone, cypress, iron, brass | 11 x 6.8 d | Guild master 1 (20, S4); Smith 2 (9, S2); Clockmaker 2 (9, S2) = 56 dr/day | Gears, winches, pulleys and lift parts; cart lifts and the Great Lift get +1 level of speed (TG); mechanisms stalls | 400 | M |
| WD03 | Automaton Workshop | 12 x 10 | T3, 4,400 pcs. Lv2 display window; Lv3 automaton stage | 2,330 (1,610 + 720) | Stone, cypress, brass, glass | 8 x 7.3 d | Artisan 1 (p 10 to 14, S3); Clockmaker 2 (9, S2) = 18 dr/day + profit | Clockwork birds, wind-up figures and the moving figures for the Great Tower bell; automaton show stall | 500 | M |
| WD04 | Orrery House | 12 x 12, domed | T4, 5,200 pcs. Lv2 public gallery | 2,870 (1,980 + 890) | Pale stone, bronze, glass | 10 x 6.9 d | Scholar 2 (10, S3) = 20 dr/day | Teaching and pilgrim sight; star charts; Observatory readings +10 percent accurate (TG) | 500 | M |
| WD05 | Crystal Seam Working | 14 x 8 cut into a cave | T1, 2,800 pcs. Lv2 lamp rails; Lv3 deep gallery | 1,290 (890 + 400) | Cut rock, cypress props, iron | 6 x 6.2 d | Cave diver 2 (9, S2); Quarrier 2 (7, S1) = 32 dr/day | Rough crystals and gems; yield higher on Still days, closed on Torrent | 300 | M |
| WD06 | Lapidary | 8 x 8 | T1, 2,700 pcs. Lv2 polishing loft | 1,370 (940 + 420) | Stone, glass, iron | 5 x 7.2 d | Gem cutter 2 (9, S2) = 18 dr/day | Cuts rough crystals into gems; gem stalls | 300 | S |
| WD07 | Jeweller's House | 10 x 8, two floors | T2, 3,600 pcs. Lv2 strongroom | 1,990 (1,370 + 620) | Pale stone, brass, glass | 7 x 6.9 d | Artisan 1 (p 10 to 14, S3); Gem cutter 1 (9, S2) = 9 dr/day + profit | Rings, clasps, court jewellery (T3 to T5); Court and Station 4 spending sink | 400 | S |
| WD08 | Tome Bindery | 12 x 8 | T2, 3,600 pcs. Lv2 gilding loft | 1,740 (1,200 + 540) | Stone, cypress, glass | 7 x 6.9 d | Tome binder 2 (8, S2); Clerk 1 (8, S3) = 24 dr/day | Binds Ripple Tomes and ledgers from paper and moving ink; Brindle Bookbinder supplier | 350 | S |
| WD09 | The Locked Shelves | 14 x 10 | T4, 5,000 pcs. Lv2 locked stacks; Lv3 lamp gallery | 2,640 (1,830 + 820) | Pale stone, cypress, iron grilles | 10 x 6.7 d | Scholar 2 (10, S3); Warden 1 (8, S3) = 28 dr/day | Rare-tome library and shop: sells and lends magic tomes (T3 to T5); quest hooks | 500 | M |
| WD10 | Ink Alchemist | 6 x 6 | T1, 2,300 pcs. Lv2 vat cellar | 1,110 (770 + 340) | Brick, stone, glass | 5 x 6.1 d | Artisan 1 (p 10 to 14, S3) = profit only | Moving ink from vat water and cave crystal dust; needed by the Tome Bindery; Casting Quill supplier | 300 | S |
| WD11 | Charm Maker's Booth House | 6 x 6 | T1, 2,300 pcs. Lv2 drying line of charms | 1,060 (730 + 330) | Stone, cypress, cord | 5 x 6.1 d | Artisan 1 (p 10 to 14, S3) = profit only | Omen charms and knots; scrolls and charms stall | 150 | S |
| WD12 | Lantern Wright | 8 x 8 | T1, 2,600 pcs. Lv2 glass kiln | 1,260 (870 + 390) | Stone, glass, brass | 5 x 6.9 d | Artisan 1 (p 10 to 14, S3); Hand 1 (6, S1) = 6 dr/day + profit | Coloured flow lanterns and lens lanterns; plaza masts and Night Market | 200 | S |
| WD13 | Music Box Maker | 6 x 6 | T1, 2,300 pcs. Lv2 window display | 1,110 (770 + 340) | Stone, cypress, brass | 5 x 6.1 d | Clockmaker 1 (9, S2) = 9 dr/day | Music boxes that play festival tunes; music box stall | 300 | S |
| WD14 | Curio Cabinet House | 10 x 8 | T2, 3,200 pcs. Lv2 upper gallery | 1,470 (1,020 + 460) | Stone, cypress, glass | 6 x 7.1 d | Merchant 1 (p 10 to 14, S3) = profit only | Small museum and shop of odd things; buys odd finds from the player | 250 | S |

### Q. More food and drink

More fruit and more things to eat and drink, so the market has colour all year.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FD01 | Fruit Hall | 16 x 10, open sides | T2, 3,600 pcs. Lv2 cool cellar | 1,660 (1,140 + 510) | Stone pillars, cypress roof | 7 x 6.9 d | Stallkeeper 6 (p 8 to 11, S2); Porter 2 (6, S1) = 12 dr/day + profit | Covered fruit market; Fruit Row anchor; fruit spoils slower here (TG) | 200 | S |
| FD02 | Sun Glasshouse | 14 x 8 | T2, 3,400 pcs. Lv2 heated floor | 1,800 (1,240 + 560) | Glass, stone, iron frames | 7 x 6.5 d | Gardener 2 (6, S1) = 12 dr/day | Warm fruit grown on the cliff: lemons, figs, sunberries | 350 | M |
| FD03 | Vineyard Terrace and Press | 24 x 10 plus press house | T1, 2,600 pcs. Lv2 press house; Lv3 wine cellar | 1,200 (830 + 370) | Stone, cypress, soil | 5 x 6.9 d | Farmer 2 (6, S1); Brewer 1 (8, S2) = 20 dr/day | Grapes and wine for the Court and the taps | 300 | S |
| FD04 | Spice Mill | 8 x 8 | T1, 2,500 pcs. Lv2 drying loft | 1,150 (790 + 360) | Stone, cypress | 5 x 6.7 d | Miller 1 (8, S2) = 8 dr/day | Ground spice from caravan imports; spice stall | 200 | S |
| FD05 | Tea Garden Terrace | 16 x 8 | T0, 900 pcs. Lv2 picking shed | 410 (290 + 130) | Stone, soil | 2 x 6.0 d | Farmer 1 (6, S1) = 6 dr/day | Tea leaves for Tea Houses and tea stalls | 150 | S |
| FD06 | Steam Bun House | 8 x 6 | T1, 2,400 pcs. Lv2 upstairs room | 1,100 (760 + 340) | Brick, stone, cypress | 5 x 6.4 d | Cook 2 (8, S2) = 16 dr/day | Buns and dumplings; quick meals for porters (counts as a meal) | 120 | S |
| FD07 | Confectioner's Kitchen | 8 x 6 | T1, 2,300 pcs. Lv2 sugar loft | 1,060 (730 + 330) | Brick, stone | 5 x 6.1 d | Cook 1 (8, S2); Hand 1 (6, S1) = 14 dr/day | Sweets and glass sweets; Lune's Sweets supplier; children's mood | 150 | S |
| FD08 | Ice House | 8 x 8 dug in | T1, 2,600 pcs. Lv2 sorbet counter | 1,200 (830 + 370) | Stone, straw, clay | 5 x 6.9 d | Porter 1 (6, S1); Cook 1 (8, S2) = 14 dr/day | Cave ice keeps food; sorbets for summer and the Ice Queen's Court (F05) | 250 | S |

### R. More homes

Extra house shapes so streets of the same class never look stamped out.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HM09 | Merchant's Townhouse | 8 x 10, three floors | T3, 4,400 pcs. Lv2 roof terrace | 2,130 (1,470 + 660) | Stone, cypress, painted shutters | 8 x 7.3 d | None | 8 Station 3 beds over a shopfront facing the path | 250 | S |
| HM10 | Twin House | 12 x 8 | T2, 3,600 pcs. Lv2 shared yard | 1,660 (1,140 + 510) | Brick, cypress, clay tile | 7 x 6.9 d | None | 8 Station 2 beds; cheap per bed | 80 | S |
| HM11 | Lantern Loft | Rooms on an existing roof | T0, 1,400 pcs. Lv2 two rooms | 640 (440 + 200) | Cypress, plank, clay tile | 3 x 6.2 d | None | 2 beds added on top of a finished building; skyline grows without new land | 200 | M |
| HM12 | Garden Villa | 16 x 14 plus garden | T4, 6,400 pcs. Lv2 garden walls; Lv3 pavilion | 3,240 (2,230 + 1,000) | Pale stone, cypress, slate | 12 x 7.1 d | Attendant 2 (6, S1) = 12 dr/day | 8 Station 4 beds; terraced garden | 400 | S |
| HM13 | Stilt House | 8 x 6 on stilts over the channel | T1, 2,800 pcs. Lv2 fishing deck | 1,350 (930 + 420) | Cypress, stone piers | 6 x 6.2 d | None | 4 beds over water; fishers' homes | 150 | M |
| HM14 | Court Annex | 14 x 10 | T4, 5,600 pcs. Lv2 covered bridge to the Queen's Hall | 2,960 (2,040 + 920) | Pale stone, silver thread, glass | 11 x 6.8 d | Attendant 2 (6, S1) = 12 dr/day | 8 Station 5 beds for court officers | 500 | S |

### S. Transport and ways

Ways to move people and goods up a city that keeps climbing.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TR01 | Covered Stair | Linear, roofed | T1, 2,400 pcs. Lv2 lamps and benches | 1,100 (760 + 340) | Stone, cypress, clay tile | 5 x 6.4 d | None | Rain no longer slows walkers on that stair; a stall spot at each landing | 150 | S |
| TR02 | Ferry Landing | 8 x 4 on the cave river | T0, 1,200 pcs. Lv2 second boat | 550 (380 + 170) | Cypress, rope, stone | 3 x 5.3 d | Fisher 1 (6, S1) = 6 dr/day | Boat trips along the cave river; pilgrim sight; closed on Torrent | 250 | M |
| TR03 | Sedan Chair Stand | 4 x 4 | T0, 800 pcs. Lv2 shelter | 370 (250 + 110) | Cypress, cloth | 2 x 5.3 d | Porter 2 (6, S1) = 12 dr/day | Paid short hops for Station 4 and 5 and for the player (QoL) | 300 | S |
| TR04 | Signal Mast Line | Mast on each terrace | T0, 700 pcs. Lv2 lamp signals | 320 (220 + 100) | Cypress, rope, cloth | 2 x 4.7 d | Warden 1 (8, S3) = 8 dr/day | Messages up the terraces in minutes; Torrent warnings count as told | 200 | S |
| TR05 | Rope Tramway | Two stations, span up to 60 m | T3, 4,400 pcs. Lv2 two cars; Lv3 water-driven | 2,330 (1,610 + 720) | Stone, iron, rope, cypress | 8 x 7.3 d | Porter 2 (6, S1); Carpenter 1 (9, S2) = 21 dr/day | Cable car between terraces; QoL fast travel and a skyline landmark | 600 | L |
| TR06 | Waystation | 8 x 6 on a long stair | T1, 2,400 pcs. Lv2 tea hatch | 1,100 (760 + 340) | Stone, cypress | 5 x 6.4 d | Attendant 1 (6, S1) = 6 dr/day | Rest and water on long climbs; small stall spot | 150 | S |

### T. Arts and making

Workshops that make the town look loved and feed festivals.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AR01 | Painters' Studio | 8 x 8 | T1, 2,600 pcs. Lv2 roof light | 1,200 (830 + 370) | Stone, glass | 5 x 6.9 d | Artisan 2 (p 10 to 14, S3) = profit only | Murals on walls over time; painted signs; paintings for player homes | 250 | S |
| AR02 | Sculptor's Yard | 12 x 10 open | T0, 1,800 pcs. Lv2 shed | 830 (570 + 260) | Stone, cypress | 4 x 6.0 d | Artisan 1 (p 10 to 14, S3); Mason 1 (9, S2) = 9 dr/day + profit | Statues for the Statue Court and landmarks | 350 | S |
| AR03 | Mask and Costume Maker | 8 x 6 | T1, 2,400 pcs. Lv2 fitting room | 1,100 (760 + 340) | Stone, cypress, cloth | 5 x 6.4 d | Artisan 1 (p 10 to 14, S3); Weaver 1 (8, S2) = 8 dr/day + profit | Festival masks and costumes; masks stall | 200 | S |
| AR04 | Instrument Maker | 8 x 8 | T1, 2,600 pcs. Lv2 tuning loft | 1,200 (830 + 370) | Stone, cypress | 5 x 6.9 d | Carpenter 1 (9, S2); Artisan 1 (p 10 to 14, S3) = 9 dr/day + profit | Lutes, pipes and drums for the Song Loft and festivals | 250 | S |
| AR05 | Printing House | 12 x 8 | T2, 3,400 pcs. Lv2 second press | 1,640 (1,130 + 510) | Stone, cypress, iron | 7 x 6.5 d | Artisan 1 (p 10 to 14, S3); Hand 2 (6, S1) = 12 dr/day + profit | Broadsheets for the Crier's Stone; price sheets; cheap tomes | 350 | S |
| AR06 | Puppet Theatre | 8 x 6 booth | T0, 1,600 pcs. Lv2 roofed seats | 740 (510 + 230) | Cypress, cloth | 3 x 7.1 d | Artisan 1 (p 10 to 14, S3) = profit only | Children's shows on market days; plaza or festival floor | 150 | S |

### U. Gardens and nature

Green places between the stone, which also slow paths and give rest stops.

| ID | Name | Footprint m | Size, upgrades | Cost dr (mat + wages) | Materials | Crew | Jobs | Feeds | Pop | Eff |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GN01 | Public Garden | 20 x 16 | T0, 1,400 pcs. Lv2 pergola | 640 (440 + 200) | Stone, soil, cypress | 3 x 6.2 d | Gardener 2 (6, S1) = 12 dr/day | Rest spot; mood +2 within 30 m; walkers wear paths through it (allowed) | 200 | S |
| GN02 | Cypress Grove (planted) | 30 x 20 | T0, 600 pcs. Lv2 grown (after 60 days) | 280 (190 + 90) | Saplings, soil | 2 x 4.0 d | Gardener 1 (6, S1) = 6 dr/day | Future logs for cutters; shade; Tobbin's Saplings link | 150 | S |
| GN03 | Bird Garden | 12 x 10 | T0, 1,600 pcs. Lv2 aviary dome | 740 (510 + 230) | Iron, cypress, soil | 3 x 7.1 d | Caretaker 1 (6, S1) = 6 dr/day | The Quiet Cage birds; birdsong ambience; canaries as sentries | 250 | S |
| GN04 | Moss Steps | Linear terrace steps | T0, 600 pcs. Lv2 water runnel | 280 (190 + 90) | Stone, moss | 2 x 4.0 d | None | Decor on old stairs; Greenledge look | 100 | S |
| GN05 | Silver Fish Pond | 10 m round | T0, 1,200 pcs. Lv2 bridge and lanterns | 550 (380 + 170) | Stone, water, bronze | 3 x 5.3 d | Caretaker 1 (6, S1) = 6 dr/day | Pilgrim sight; children feed fish; F09 Silver Fish Run start | 200 | S |
| GN06 | Lookout Terrace | 10 x 6 on a cliff edge | T0, 1,200 pcs. Lv2 viewing scope | 550 (380 + 170) | Stone, iron, brass | 3 x 5.3 d | None | Viewpoint over the gorge; photo-mode spot; pilgrim pull | 100 | S |


## 3. The centre circle: the Great Bazaar

### 3.1 Principle

The plaza is the one place in Oort that is laid out on purpose, because it existed before the city and the Gauge Pillar stands in it. Everything else in it still follows Forest's rule: <b>stalls and halls go where people walk, and paths are never drawn</b>. The design fixes only three things: the pillar and fountain core, a clear festival floor, and the mouths where paths enter. The rest grows.

### 3.2 Size and staged growth

The live plaza's measured radius should be checked by the code thread; the numbers below assume the circle can grow to 40 m (TG). The circle is reserved now (spec 8.4 reserved bit), so no house is ever sited inside it, and the bazaar grows outward into the reserved ground. Nothing is demolished.

| Stage | Population | Circle radius | What appears | Stall cap (permanent plus temporary) |
| --- | --- | --- | --- | --- |
| 1. Market Ring | under 150 | 24 m | Fountain, festival floor, 4 Stall Rows, Crier's Stone, Market Bell, Weigh House at 80 people | 24 plus 16 |
| 2. Bazaar | 150 to 600 | 32 m | Canopy, Lantern Masts, Changing House, Factor's Yard, Arcade, Tea House, Inn, Brass Fish Company House, a second Rope-and-Lantern Market hall (C05 type) built to anchor the uphill side (the Market Steps hall stays) | 60 plus 60 |
| 3. Great Bazaar | over 600 | 40 m | Auction Hall, Bazaar Gallery, Festival Stage, guild halls on the edge, Shade Ring | 120 plus 120 |

### 3.3 Layout: four rings (distances from the Gauge Pillar)

The rings are bands, not lines. Stall rows bend with the worn tracks, so no two plazas in two saves look the same.

| Ring | Radius (Stage 3) | Contents | Rules |
| --- | --- | --- | --- |
| Core | 0 to 9 m | Gauge Pillar and Bell (C03), Fountain of the Four Flows (PZ01) at its foot, Market Bell (PZ06) | Fixed. The fountain spouts show the day's flow colour. |
| Festival floor | 9 to 18 m | Open flagstone, Festival Stage (PZ03) on the uphill edge, Crier's Stone (MK10) | Reserved. Paved by the Crown as a works job in Stage 1 (flagstone, tier 3). Temporary stalls may pop up here only on market days, and fold away for festivals. |
| Stall ring | 18 to 30 m | Stall Rows (MK01), Weigh House (MK02), Changing House (MK03), Second-Hand House (MK12), Canopy sails (PZ02) between Lantern Masts (PZ04) | Sited by the score in 3.5. Lanes between rows are at least 4 m (2 cells). |
| Hall ring | 30 to 40 m and the ground just outside | Rope-and-Lantern Market (C05), Auction Hall (MK05), Brass Fish Company House (MK04), Covered Arcade (MK06), Bazaar Gallery (MK11), Tea House, Inn, Cookshops, Cider Tap, guild halls, Shade Ring (PZ05) | Buildings face inward to the plaza and outward to their own path. Normal siting (spec 8.4) with a +15 bonus for facing the ring. |

The Factor's Yard (MK07) and Bonded Warehouse (LG01) sit just outside the hall ring on the side toward the Cliff Gate Stair, so carts never cross the floor.

### 3.4 Rows that sort themselves

Stalls of the same trade get a siting bonus of +6 within 10 m (TG), and the Brass Fish Company's pitch plan assigns temporary pitches by trade. Over a few weeks the ring sorts into rows on its own, named on signposts when a row has 4 or more stalls of one kind:

Food Row, Cloth Row, Lamp Row, Metal Row, Scribe Row, Curio Row, Sweet Row, Herb Row.

### 3.5 Stall siting score (adds to spec 8.4)

```javascript
stallScore = 0.30 × min(frontTread, 160)     // busy lane in front
           + 6 × sameTradeWithin10m          // rows form
           + 8 × underCanopy                 // rain cover
           + 4 × nearMouth (within 12 m)     // first stall people see
           - 10 × blocksMouthOrLane          // never placed if it blocks (hard rule below)
           + noise(0 to 6)
```

Hard rules: a stall never sits on a mouth cell, on a lane narrower than 4 m, or on a desire line with crucial score 25 or more (Footpaths item 2). Temporary stalls are re-sited every market day. A permanent stall in the way of a new desire line is moved at its lease renewal (each season, 90 days), so the bazaar follows its people.

### 3.6 Stall types and who runs them

| ID | Stall | Goods (shop list classes) | Run by | Pitch | Hours |
| --- | --- | --- | --- | --- | --- |
| ST01 | Bread and buns | Daily loaf, buns (A) | Bakery outstation: stall hand (St1), stock from The Daily Loaf and Ondine's Pastry | Permanent | 05:00 until sold out |
| ST02 | Hot food | Pies, broth, smoked eel (A) | Cookshop or stallkeeper (St2) | Permanent | 07:00 to 20:00 |
| ST03 | Produce | Fruit, herbs, eggs, honey (S) | Farmers on Loafday (St1, keep 90 percent after tithe) | Temporary | Loafday mornings |
| ST04 | Cheese and dairy | Cheese, curds (A) | Dairy outstation | Permanent | Mornings |
| ST05 | Fish | Fresh and smoked fish (F, more on Swift) | Fishers or Smokehouse | Permanent | Mornings |
| ST06 | Cloth and dye | Wool cloth, dyed cloth (A, S) | Merchant outstation (St3) with stall hand | Permanent | Day |
| ST07 | Pots and jugs | Kiln House goods (A) | Artisan (St3) | Permanent | Day |
| ST08 | Hardware | Nails, tools, rope, lashings (A) | Smithy, Odo's Lashings | Permanent | Day |
| ST09 | Lamps and oil | Hand lanterns, lamp oil, wicks (A, F) | Lanternkeepers' Hall or Candlewick and Daughters | Permanent | Day and Night Market |
| ST10 | Scribe goods | Quills, ink, paper, ledgers (A) | Linnet's Quills, Casting Quill, Lemuel's Ledgers | Permanent | Day |
| ST11 | Herbs and simples | Remedies (A) | Mother Yarrow's Simples, Infirmary | Permanent | Day |
| ST12 | Sweets and drinks | Sugar sticks, mead, cider (A, C) | Lune's Sweets, Bramble's Mead | Permanent | Day and Night Market |
| ST13 | Toys and curios | Spinning tops, combs, buttons (X) | Stallkeeper (St2) | Temporary | Market days |
| ST14 | Omen stall | Small omens, sealed readings (S) | Seer apprentice (St2, sells for the Seers' chest) | Temporary | Market days, Last Bell |
| ST15 | Pedlar's cart | Imported spice, glass, cloth (C) | Caravan pedlar (visitor; the sale is an import, valve 3) | Temporary | Wheelday |
| ST16 | Second-hand | Used goods (X) | Second-Hand House outstation | Permanent | Day |
| ST17 | Water and tea | Water skin, tea (A) | Ivo's Water, Tea House | Mobile tray | Day |
| ST18 | Player's pitch | What the player brings | The player | Temporary | Market days |

Class letters follow Content: Shop Inventory Lists (A always, S season, F flow, C Loafday cart, X rare roll, O made to order). Every shop name above is from the Shop and Store Name Bank. Both a shop and its stall may sell the same goods (no overlap rule).

### 3.6b More stall kinds (v1.1)

Forest asked for all sorts of stalls: fruit, mechanisms, clockwork objects, gems and magic tomes. These 26 add to ST01 to ST18. Each is supplied by a building in the catalogue, so a stall kind appears in the bazaar only once its supplier exists (or a caravan brings the goods).

| ID | Stall | Goods | Supplied by | Run by | Pitch |
| --- | --- | --- | --- | --- | --- |
| ST19 | Orchard fruit | Apples, pears, plums, cherries (S) | Orchard Terrace, Fruit Hall | Farmer or stallkeeper (S1 to S2) | Permanent in the Fruit Hall, temporary on Loafday |
| ST20 | Sun fruit | Lemons, figs, sunberries, grapes (S) | Sun Glasshouse, Vineyard Terrace | Stallkeeper (S2) | Permanent |
| ST21 | Far fruit | Dates, dried fruit, nuts (C) | Caravans, Mabb's Dried Fruit | Pedlar or merchant (S3) | Temporary, Wheelday |
| ST22 | Juice and sorbet | Fruit juice, cave-ice sorbet (S) | Ice House, Fruit Hall | Stallkeeper (S2) | Permanent, summer months |
| ST23 | Gears and springs | Cogs, springs, pins, pulleys (A) | Mechanist's Hall, Corvin's Cogs | Artisan (S3) with stall hand | Permanent |
| ST24 | Mechanisms | Winches, locks, small lifts, latches (A, O) | Mechanist's Hall, Hob and Hinge | Artisan (S3) | Permanent |
| ST25 | Clockwork toys | Wind-up birds, walking figures, tops (X) | Automaton Workshop, Piper's Toys | Stallkeeper (S2) | Permanent |
| ST26 | Clocks and watches | Pocket watches, wall clocks (A, O) | Clockmaker's Workshop, Ambry Clockwork | Artisan (S3) | Permanent |
| ST27 | Music boxes | Music boxes with festival tunes (X) | Music Box Maker | Artisan (S3) | Permanent |
| ST28 | Automaton show | A clockwork figure performs; 1 dr to watch | Automaton Workshop | Artisan (S3) | Temporary, market days and fairs |
| ST29 | Rough crystals | Raw cave crystals by weight (F, more on Still) | Crystal Seam Working | Cave diver (S2) | Temporary, Loafday |
| ST30 | Cut gems | Cut gems T2 to T4 (A, X) | Lapidary | Gem cutter (S2) | Permanent |
| ST31 | Jewellery | Rings, clasps, pendants T3 to T5 (O) | Jeweller's House | Artisan (S3) | Permanent, in the Arcade |
| ST32 | Gem appraiser | Buys gems and crystals from the player and divers | Lapidary | Gem cutter (S2) | Permanent |
| ST33 | Ripple Tomes | Magic tomes whose ink moves with the flow, T3 to T5 (X, O) | Tome Bindery, The Locked Shelves | Scholar (S3) | Permanent, Tome Row |
| ST34 | Scrolls and charms | Omen scrolls, knot charms, wards (A) | Charm Maker, Seers' Chapter House | Seer apprentice (S2) | Permanent |
| ST35 | Moving inks and pens | Inks that shift colour, quills (A) | Ink Alchemist, Casting Quill | Artisan (S3) | Permanent |
| ST36 | Star charts and orreries | Charts, small brass orrery models (X) | Orrery House, Observatory | Scholar (S3) | Permanent |
| ST37 | Spices | Ground spice, salt (A, C) | Spice Mill, Spice-and-Salt Store | Merchant (S3) | Permanent |
| ST38 | Teas | Leaf tea, tea cakes (A) | Tea Garden Terrace, Tea House | Stallkeeper (S2) | Permanent |
| ST39 | Perfumes and oils | Scented oils, soap (A) | Tallowby's Soap, caravans | Merchant (S3) | Permanent |
| ST40 | Glass and lenses | Glassware, lenses, flow lanterns (A) | Glasshouse, Lantern Wright, Glint and Grind | Artisan (S3) | Permanent |
| ST41 | Silks and rugs | Silk, rugs, cushions (C, O) | Caravans, Loom House | Merchant (S3) | Permanent, in the Arcade |
| ST42 | Masks and costumes | Festival masks, costumes (S) | Mask and Costume Maker | Artisan (S3) | Temporary, before festivals |
| ST43 | Instruments | Pipes, lutes, drums (A, O) | Instrument Maker | Artisan (S3) | Permanent |
| ST44 | Birds and plants | Canaries, saplings, seeds (A) | Bird Garden, Tobbin's Saplings | Stallkeeper (S2) | Permanent |

New rows form from these by the same same-trade bonus: Fruit Row, Clockwork Row, Gem Row and Tome Row join the eight rows in 3.4.

**Magic tomes in play (approved by Forest; numbers TG).** A Ripple Tome is a book item. Reading one at home shows a hint about the next day's flow (one step either way, right 70 percent of the time), or unlocks a codex page and a quest hook. Tomes do not give combat or stat powers, which keeps the game calm. Gems and clockwork are mostly home decor (Home Customization re-skins), gifts that raise favour, and trade goods.

### 3.7 Stall economics (TG)

- <b>Who builds stalls.</b> The Brass Fish Company pays for Stall Rows (about 410 dr for six stalls) and rents pitches. Its chest gets the rent and pays faction dues of 8 percent to the Crown (10A.8).
- <b>Pitch rent.</b> Permanent: 60 dr a season (90 days). Temporary: 2 dr a market day, 4 on fair days. Collected by the Weigh House. Before the Weigh House exists, the Herald collects at the Crier's Stone.
- <b>Market tithe.</b> 10 percent of takings to the Crown, plus the Torrent levy, as spec 10A.8.
- <b>Margins.</b> Stallkeepers buy from the Factor's Yard at wholesale (70 percent of base) and sell at base plus their margin (Honest 0, most 8, Greedy 15 percent). A stall whose takings stay under its rent for 20 days closes, like a shop (10A.12).
- <b>Stock.</b> Each stall carries 6 to 12 lots, restocked at dawn by porters from the Factor's Yard. A sold-out stall shows empty baskets and a "Back tomorrow" board.

### 3.8 Player selling rules

The player is not on the ladder and pays market prices but no tithe (10A.3, 10A.8). Four ways to sell, from simplest to richest:

1. <b>Sell to a shop or stall.</b> Any seller buys goods of its own categories at 60 percent of base, times its scarcity multiplier capped at 1.2 (TG). Favour adds 5 points per rank above Known, as in Currency and Barter, but the total never goes above 72 percent of base. Each seller buys at most 50 dr a day from the player. Because buying is never below 75 percent of base, there is no buy-and-sell-back loop.
2. <b>Rent a player's pitch (ST18).</b> At the Weigh House, 3 dr a market day, 5 on fairs. Up to 12 lots on the counter. The player sets prices between 70 and 130 percent of base. Each NPC shopping trip that passes within 6 m compares the player's price with the nearest seller of the same good; a cheaper or equal price wins the sale with 60 percent chance, dearer prices lose a share by how much dearer (TG). The player can stand at the stall (talk lines, haggling) or leave it, and the takings wait in the stall till.
3. <b>Auction lots.</b> One lot per auction day in the Auction Hall, with a reserve price. NPC bidders are Station 3 to 5 people and guests whose purse is above their Station cap (10A.9), so auctions also burn hoards. Commission 10 percent.
4. <b>Tier limits.</b> T1 and T2 goods freely; T3 needs Known with the Brass Fish; T4 needs Trusted; T5 needs Sworn, and Court or Seer goods at T4 and up only go through the Auction Hall.

Forest decided the player can open their own shop: see 3.8a.

### 3.8a The player's own shop (decided by Forest, v1.1)

Forest decided the player can open their own shop at some point. Rules (TG):

- **Unlock.** Known favour with the Brass Fish Company and 300 dr of total sales through pitches or auctions. Then the player buys a shop licence for 400 dr, the same as any merchant (10A.6). Hearth Debt cannot pay for a licence.
- **Where.** Three choices, which can be held together: (a) a **shopfront on the player's home**, a Home Customization extension with a counter facing the path; (b) a **rented unit** in the Bazaar Gallery (MK11) or the Covered Arcade (MK06), 3 dr a day; (c) later, a **shop building commissioned from the builders** on a lot the planner offers beside a busy path, paid as stage payments like home upgrades (10A.11).
- **Stock.** Bought wholesale at the Factor's Yard at 70 percent of base (licence holders only), commissioned from artisans (made to order), found (cave crystals, fish, odd finds), or won at auction. No crafting by the player yet, in line with the home customization decision.
- **Prices.** The player sets them, from 70 to 150 percent of base. NPC shoppers choose shops by distance, price, stock and renown, the same rule as every other shop.
- **Staff.** The player can hire a shop hand (6 dr a day, Station 1) or a stallkeeper to sell while the player is away. They sell at the player's prices and are paid at the 17:00 payday from the shop till.
- **Market tithe.** A licensed shop pays the 10 percent market tithe like every merchant. The player still pays no wage tithe.
- **Renown.** Rises with fair prices, full shelves and variety, and falls slowly when shelves are empty. Renown sets the shop's share of passing shoppers (up to +25 percent, TG).
- **Paths.** Customers' footsteps seed wear like any shopping trip, so a good shop wears its own path to the door, and builders may pave it once it is crucial.
- **Upgrades.** Lv1 counter with 12 stock slots; Lv2 display cases, awning and a named sign, 24 slots; Lv3 second counter and a back store, 40 slots.
- **Gentle failure.** A shop never goes bankrupt. If takings stay under rent for 20 days, it "rests": the shutters close until the player restocks, with no debt and no penalty.
- **Ledger.** A shop ledger shows takings by day, best sellers and what ran out.

Effort: M for the home shopfront and rented unit, L for a commissioned shop building.

### 3.9 Market days

| Market | When | What changes | Sim effect |
| --- | --- | --- | --- |
| Morning market | Every day except Restday, 07:00 to 12:00 | Permanent stalls only; temporary pitches empty | Base shopping trips |
| Loafday Market (W01) | Loafday | Temporary pitches fill (farmers, curios, omen stall); Market Steps overflow | Shopping-trip share +30 percent (TG); farmers sell surplus |
| Lampday Night Market | Lampday, 18:00 to 23:00 | Lantern Masts lit, food, lamps and sweets; Song Loft opens | Oil use 0.1 flask per lit lantern; evening mood +2 |
| Wheelday Caravan | Wheelday | Caravan at the Caravan Gate at 10:00; pedlar carts on the floor by 14:00 | Imports arrive (valve 3). Still: half train. Swift: plus 25 percent. Torrent: no caravan, and the next one is double |
| Auction day | 10th, 20th and 30th | Auction Hall opens 14:00 to 17:00 | Rare goods; hoard sink |
| Restday Hush (W02) | Restday | Stalls shut; tea, taps and cookshops open | No trade, more social slots |

### 3.10 Festival hooks

Each festival puts the plaza into one of four modes. Festival days pay every worker an extra day's wage (10A.10), so plaza demand is multiplied by 1.5 on fair and gathering days (TG).

| Mode | Festivals | Plaza use |
| --- | --- | --- |
| Fair | F10 Dye Day, F11 Rope-and-Lantern Fair, F04 Bread Blessing (overflow from the Fourth Ledge) | Temporary stall cap doubles for the day, stalls on the festival floor, Canopy sails in Dye Day colours, all-day Night Market from 17:00 |
| Gathering | F01 New Reading, F05 Ice Queen's Court on Torrent, F13 Gauge Tolling, F16 Last Bell, F07 Mirror Pool Day | Temporary stalls fold away by noon, festival floor kept clear for the crowd, Stage in use, food stalls on the ring edge only |
| Quiet | F02 Held Breath Vigil, F03 Night of Lamps, F14 Gorge Watch | Market closed or half open; lanterns dim; stalls give lamp oil at cost on F03 |
| Elsewhere | F06 First Cut, F08 Topping Out, F09 Silver Fish Run, F12 Wardens' Oath, F15 Candle and Ink | Normal market plus a themed stall (saw-cut toys, silver thread, candles) |

Flow overrides from the Calendar still win. F11 on Torrent: the fair moves to the Tower steps and stall prices double, so the bazaar is empty that day except the fountain crowd. F11 on Still: prices fall by a tenth.

### 3.11 Footpaths converging on the plaza

- <b>Mouths.</b> Where paths reach the circle edge with tread 40 or more, the edge cells become a mouth and get the reserved bit. Mouths are at least 4 m wide, 6 m for the main mouth toward the Cliff Gate Stair. No stall or hall may be sited on a mouth. New mouths form from new desire lines; a mouth whose tread stays under 25 for 30 days is released.
- <b>Plaza is a key place</b> (Footpaths B1), so segments linking it count double, and the approach paths are paved first. Inside the ring, lanes between stalls wear and pave like any other path; the festival floor is paved from the start.
- <b>Expect 5 to 8 mouths</b> by Stage 3, set by where the city grew. The signposts (Footpaths item 10) at each mouth name the rows inside.
- <b>Payday surge.</b> The 17:00 payday sends crews to the plaza and taps. Stagger crews by trade in 5 to 10 minute offsets (TG) so the mouths do not jam.

### 3.12 Traffic and crowd limits (TG)

- <b>Walkable area</b> at Stage 3 is about 2,500 m² (circle area about 5,000 m², minus stalls, halls and the fountain).
- <b>Simulated walkers inside the circle:</b> soft cap 250 on ordinary days, 400 on market days, 600 on fairs. Above the cap, new shopping trips wait 30 game minutes ("Too crowded. Later.") rather than being lost.
- <b>Stall queues:</b> up to 5 people a stall. A sixth picks the next stall selling the same good if its route cost is within 20 percent (Footpaths item 8 rule), otherwise waits.
- <b>Speed by density:</b> v = v0 × clamp(1 - 0.25 × (ρ - 0.5), 0.35, 1), where ρ is people per m² in the agent's 8 m bucket. Jams are marked by the existing rule (over 6 walkers within 3 m for 10 seconds).
- <b>Mouth flow:</b> about 1.3 people per metre per second at worst, so a 6 m mouth passes about 8 a second. Enough for the 600 cap to empty in under 2 minutes.
- <b>Carts</b> are banned from the floor and stall ring from 08:00 to 18:00. Stalls restock before 08:00 by hod or through the hall ring's service side.
- <b>Real townsfolk only (decided by Forest).</b> No look-only extras. Everyone in the plaza is a simulated townsperson or visitor. If a fair needs to feel fuller, raise the fair walker cap within the performance budget instead.

### 3.13 Performance budget for the bazaar

Target: the player standing in the plaza at fair peak keeps the spec's frame budget (under 400 draw calls and 2.5 million triangles for the whole frame). The plaza's share:

| Item | How | Draw calls | Triangles (worst case) |
| --- | --- | --- | --- |
| Stalls (up to 240) | 3 InstancedMeshes (frame, counter, awning) sharing one atlas; awning colour as an instance attribute. LOD0 900 tris under 40 m, LOD1 250 tris to 120 m, then baked into the plaza chunk | 3 to 6 | 216,000 |
| Goods on counters | One InstancedMesh per prop shape (about 10 shapes: loaf, basket, jar, bolt, lantern, box and so on) using one 2048 atlas; only within 30 m; at most 30 props a stall, 3,000 total | 10 | 180,000 |
| Canopy sails | One instanced cloth quad set with a sway vertex shader | 1 | 8,000 |
| Lantern masts, ropes, lanterns | Masts and ropes merged per stage; lanterns one emissive InstancedMesh with halo sprites; the plaza gets 4 of the global real-light pool (review finding 5) | 3 | 30,000 |
| Signs and row names | One glyph atlas for all shop names; text as instanced quads | 1 | 4,000 |
| Halls and fixtures | Fused buildings and the plaza's LOD2 chunk (spec 10.3) | 25 | 200,000 |
| People | Hero 40 and Mid 400 are the global caps (spec 10.6); the plaza may use up to 300 Mid; Far-tier townsfolk are billboards in 1 call | 10 | 60,000 |
| <b>Plaza total</b> | | <b>under 60</b> | <b>under 700,000</b> |

CPU: stall stock and queues tick at 1 Hz in the worker (under 0.3 ms); crowd steering uses the 8 m agent grid (under 1.2 ms in the worker at 600 walkers); prices update once at dawn. Flow fields: one per stall-row cluster plus the core and each hall, capped at 14 for the plaza (about 1.1 MB), inside the spec's 25 to 40 field budget once raised to 50. Walkers use the cluster field and then steer locally for the last 10 m.

Mobile tier: stall LOD distances halved, goods props only within 15 m, sails static.

Prerequisites from Review: Game Architecture: step 6 (chunked baking with LOD) and step 8 (crowd LOD) must land before Stage 3; step 1 quick fixes and the fixed-pool limits (halos, windows, banners fill at 200 to 400 buildings) must be raised before the catalogue's extra types roll out, or the new buildings will silently lose windows and banners.

### 3.14 Feedback loops to add to spec section 9

| Loop | Risk | Damper |
| --- | --- | --- |
| Busy mouth, more stalls near it, busier mouth | Everyone crowds one side | Lane and mouth hard rules, stall cap per stage, re-siting temporary stalls each market day |
| More stalls, more shopping, more coin to merchants, more stalls | Merchant class inflates | Station 3 quota of 25 percent (10A.9), pitch rent, the 20-day closing rule |
| Fair demand spike, price spike | Bread or oil price jumps | Price moves at most 4 percent a day (10A.5); Oil Depot buffer; Daily Loaf Grant |
| Player sells cheap, NPC stalls close | Player bankrupts a row | Player pitch limited to 12 lots and market days; 50 dr a day shop buy cap |

## 4. Effort and ranked build order

Ranked by value for effort and by what unblocks what. "Needs" names the spec or review step that must land first.

| Rank | Work | Effort | Needs | Why here |
| --- | --- | --- | --- | --- |
| 1 | Blueprint kit: about 25 shared modules and a type table read from data | L | Review steps 1 and 3 | Turns every catalogue entry into data. Without it each type is hand-made. |
| 2 | Raise the fixed pools and add the T0 fixture path (no scaffold under 4 m) | S | Review step 1 | Stops silent failures as building counts rise. |
| 3 | Bazaar Stage 1: reserve the circle, fountain, festival floor, mouths, Stall Rows, Crier's Stone, Market Bell | M | Footpaths A and item 1 | The most visible change Forest asked for, on a small budget. |
| 4 | Stall sim: stock, queues, stallkeeper role, pitch rent, market tithe, morning and Loafday markets | M | Spec 10A.5 to 10A.12 | Makes the bazaar a real market. |
| 5 | Planner need scores, unlocks and Shuttered state (section 1.3) | M | Spec 7.5, 10A.6 | Lets the city pick from 162 types on its own. |
| 6 | Group S types in waves: homes (D), hospitality (C), storage (F), farming (K), faith fixtures (H) | M per wave | Ranks 1 and 5 | Cheap variety. About 60 types, mostly parameter sets. |
| 7 | Player selling: sell to shops and the player's pitch | M | Rank 4 | The first way for the player to earn from trade. |
| 8 | Bazaar Stage 2: Canopy, Lantern Masts, Weigh, Changing and Company houses, Arcade, Night Market, Wheelday caravans, Caravan Gate and Factor's Yard | L | Ranks 3 and 4; lamp oil economy | The bazaar look and weekly rhythm. |
| 9 | Crafts (E) and new goods with recipes | L | Docs thread adds goods (1.4) | Feeds the stalls with real products. |
| 10 | Performance pass for the plaza (3.13) | M | Review steps 6 and 8 | Needed before the fair crowds and Stage 3. |
| 11 | Festival modes for the plaza (3.10) | M | Rank 8 | Uses the 16 festivals already written. |
| 12 | Guild houses (B), civic (G), scholars (I), wardens (J) | M per group | Rank 5 | Faction chests in the world and their bonuses. |
| 13 | Bazaar Stage 3: Auction Hall and auctions, Bazaar Gallery, Festival Stage, Shade Ring | L | Ranks 8 and 10 | The big-city plaza. |
| 14 | Water (L) and caves and cliffs (M), including the Great Lift and bridges | L | Footpaths items 3 and 5 | Terrain edits and new routes are the riskiest. |
| 15 | Wonders and curios (P) and their stalls: clockwork, gems, Ripple Tomes | M per wave | Ranks 1, 4 and 9 | The stalls Forest named; needs the new goods. |
| 16 | Player's own shop (3.8a) | M, or L for a commissioned building | Rank 7 | Forest wants it at some point; builds on the pitch rules. |
| 17 | Groups Q to U (food, homes, ways, arts, gardens) | M per wave | Rank 6 | More variety. The Rope Tramway is L. |

## 5. Hand-offs

- <b>Docs thread:</b> add the 162 entries to Content: Building Catalogue (or link this page), add the new goods in 1.4 to the Item Catalogue, Craft Recipes and Item Price Tables, write stall barks and chatter for the stall types and market days, the lore for clockwork, cave gems and Ripple Tomes, and the construction stage names for new types.
- <b>Game code thread:</b> ranks 1 to 5 first; follow the migration steps in spec section 14.
- <b>Spec owner:</b> add the stallkeeper role, the stall siting score, the plaza walker caps and the loops in 3.14 to the spec's tables.

## 6. Decisions and open questions

Decided by Forest, 26 Nov 2026: the player can open their own shop (3.8a); real townsfolk only, with no look-only crowd fill; many more building types (v1.1 adds 46) and all sorts of stalls (v1.1 adds 26, including fruit, mechanisms, clockwork, gems and magic tomes).

Also decided by Forest, 26 Nov 2026: the 40 m plaza is the right scale, and Ripple Tomes work as flow hints and codex pages (3.6b).

Still open:

1. Still more types or stalls? The IDs leave room.

## 7. Change log

- 26 Nov 2026: v1.0. 116 new types (110 buildings, 6 plaza fixtures), the Great Bazaar, build order.
- 26 Nov 2026: v1.1. Forest's answers: 46 more types (groups P to U, 162 entries in all), 26 more stall kinds (3.6b), the player's own shop (3.8a), real townsfolk only.
- 26 Nov 2026: v1.2. FT03 Temple of the Rising Water becomes the pillared temple (Forest): colonnade variants, rite, foundational building. Stats unchanged.
