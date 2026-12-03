# Design: Blacksmith and Working Resource Sites

Version 1.2, 26 Nov 2026 (v1.2 records Forest's decisions in section 12; v1.1 adds section 13, the quarry ore and smelting chain). Design only, no game code. Every number marked TG is a tuning guess that nobody has playtested. Rates come from the Simulation Core Spec v1.2 (SCS) section 6.1, wages and prices from SCS 10A, item IDs from Content: Item Catalogue. Where this page and the SCS disagree, the SCS wins until the SCS is updated.

Forest's asks:

1. A blacksmith who unlocks better tools for the town's workers, so quarrying (and other work) gets faster.
2. The quarry, the forest and loggers' den, and every similar site rendered as a real place, so the player can walk over and watch people working, and watch rock and logs become bricks and planks in real time.

## 0. Summary

- **The blacksmith** is Nasir Anvilbridge (Name Bank MER-23, "Loud, loyal, bangs things for fun"). He arrives when the town is big enough and short of stone, works from a handcart anvil until his smithy is built, then sells three tool tiers: **Bronze** (what everyone starts with), **Iron** and **Steel**.
- **Tools multiply a worker's base rate** before the SCS clamp. Iron picks lift a quarrier from 14 to 17.5 blocks a day (TG), steel to 21 (TG).
- **Two-part cost.** The player pays a one-time **pattern fee** to unlock a tier for one tool line (this is the player's lever). Then the smith forges the tools one by one over days, and each workplace buys them from its own till. The rollout is visible: worker by worker, picks change from bronze to dark iron to bright steel.
- **Every resource site is a stage.** Each one has a work face, a haul path, stock piles that grow and shrink with the real stock, and workers whose animations are driven by the sim's batch progress, so what you see is the economy.
- **Rendering stays cheap.** Animation phases are stretched to fit sim time (the sim never waits for animation). Piles are instanced from precomputed slot layouts. Carried goods are baked into vertex-animation clips for mid-distance workers. Each site has a draw-call and particle budget.
- **Hover any site, pile or worker** to see output per day, stock, workers, tool tier and the bottleneck in plain words.

## 1. The blacksmith

### 1.1 Who he is

| Field | Value |
| --- | --- |
| Name | Nasir Anvilbridge (MER-23, Merchants and Artisans, Brassworkers pool) |
| Title | Master Smith of Oort |
| Station | 3 (artisan, own till, SCS 10A.3) |
| Personality | Loud, loyal, bangs things for fun. Treats every broken pick as a personal insult. Hates waste, and buys back scrap. |
| Look | Leather apron over a short sleeveless work coat in soot grey and brass-orange trim (artisan garb from the Figma style guide), heavy gloves on his belt, forearm burn scars, goggles of smoked river glass pushed up into his hair. Built with the townsfolk builder (NPC-BUILDER.md) on a broad base body. |
| Apprentice | Scrap Hoofmarch (CHD-16, "Loud, quick, bad at listening"), who runs finished tools to the work sites. This gives the rollout a face. |
| Shop | The Smithy (new shop). The existing Brightbrass Forge stays the brass shop; Nasir buys brass fittings from it. If the shop roster already gives Nasir to Brightbrass Forge, swap him for Gisela Hammerhollow (MER-22). |

### 1.2 Arrival trigger

All of these must hold at dawn (TG):

- Population is 90 or more.
- The quarry has worked at least 10 days.
- At least one site stalled for stone (SCS 7.4 urgency 3) in the last 5 days.
- The town has a free lot beside a worn path between the quarry and the Mason's Yard (siting rules, SCS 8.4).

He comes in through the Diviners' Gate pulling a handcart with an anvil on it. If the Visitors page caravan smith (Dialogue: Visitors and Pilgrims, the scrap iron visitor) has already been met and the player said yes, he arrives 3 days earlier and the player gets a favour point with him.

**Before the smithy is built** he works under a canvas awning beside the quarry track. He can sharpen tools and make Iron tools at half speed. This turns his building into a visible project at once.

**Smithy building** (TG): footprint 8 m by 10 m, 1,800 bricks, 40 planks, 12 rough stone for the hearth. That is about 6 build days with the normal crew. Open front with a stone forge and brick chimney, a leather bellows, an anvil on an ironwood stump, a quench trough, a treadle grindstone, and wall racks where tools hang in their tier colours. There is a hanging sign of a pick crossed with a hammer. A later **Steel Shed** extension (900 bricks) holds the cementation chest needed for Steel.

### 1.3 Tool tiers and effects

Tools multiply base rate. The SCS 5.4 formula becomes:

```
rate = base_rate(trade, skill) × tool_mult(trade, tier) × hunger_mult × morale_mult × flow_mult × weather_mult × trait_mult
rate = clamp(rate, 0.40 × base × tool_mult, 1.40 × base × tool_mult)
```

The clamp scales with the tool, so a good tool raises the floor and the ceiling together. This needs a one-line SCS change (see section 9).

| Trade | Tool line (catalogue link) | Bronze (start) | Iron | Steel | Notes |
| --- | --- | --- | --- | --- | --- |
| Quarrier | Pick, wedges and feathers (new TL-013) | 14 blocks a day (×1.00) | 17.5 (×1.25) | 21 (×1.50) | Forest's headline upgrade |
| Mason | Chisel set (TL-005) and banker saw | 120 bricks (×1.00) | 138 (×1.15) | 156 (×1.30) | Smaller gain, since D2 already set masons high |
| Cutter | Felling axe (new TL-014) | 3 logs (×1.00) | 4 (×1.33) | 5 (×1.67) | Cutters are the slowest trade, so they gain most |
| Sawyer | Pit saw (new TL-015), shared by the pair | 6 planks per pair (×1.00) | 7.5 (×1.25) | 9 (×1.50) |  |
| Builder | Trowel (TL-001) and lump hammer | 80 bricks (×1.00) | 88 (×1.10) | 96 (×1.20) | Laying is limited by the climb, not the trowel |
| Farmer | Sickle, then scythe (new TL-016) | 10 sheaves (×1.00) | 12 (×1.20) | 14 (×1.40) | Iron gives the scythe; the animation changes |
| Paver | Tamper and pick (new TL-017) | 6 cells (×1.00) | 7 (×1.15) | 8 (×1.30) |  |
| Porter | Cart (SCS 7.4) | Spec cart: 48 bricks, 12 planks or 6 sacks | Iron-tyred cart: same load, +20 percent speed on gravel and cobble, and can use tier 2 dirt paths in dry weather | Steel-axle cart: 64 bricks, 16 planks or 8 sacks | Hod loads do not change. Wagons, automatons and mechs belong to the artificer (section 8) |

All multipliers are TG. Miller and baker are left out on purpose. Their limits are the mill sails and the oven, which could become artificer upgrades.

**Labour effect** (SCS 12 check, TG). With Iron on quarrier, mason and cutter lines, a small house needs about 4.2 quarriers instead of 5.2, and with Steel about 3.5. Across the whole chain Steel saves about 2 workers per active site. At 300 people that is roughly 16 workers freed for paving, stockpiling and towers.

### 1.4 Gates

| Tier | Needs |
| --- | --- |
| Bronze | Available from the start. These are the tools the town already has. |
| Iron | Nasir has arrived. The awning works at half speed; the built smithy works at full speed. |
| Steel | Smithy built, the Steel Shed built, the Bloomery built (section 13.3), population 180 or more, and the quest "Blister Steel" done (section 1.7). |

### 1.5 Costs (dr, all TG)

**Pattern fee.** The player pays this once per tool line per tier, from the player's purse, at the smithy counter. It unlocks the line for the whole town. The Steward's works fund (SCS 10A.6) also pays a pattern fee on its own only when the Crown Chest holds 8 days of payroll, or if the trade's cover sits under 0.75 for 5 dawns. The player is never hard-blocked.

| Tool line | Iron pattern | Steel pattern |
| --- | --- | --- |
| Pick | 120 | 400 |
| Chisel set | 80 | 260 |
| Felling axe | 100 | 320 |
| Pit saw | 140 | 450 |
| Trowel and hammer | 60 | 200 |
| Sickle or scythe | 80 | 260 |
| Tamper | 60 | 200 |
| Cart | 200 | 600 |

**Tool price.** The workplace till pays this to the smith for each tool, in the 10A.5 cost-plus way. Inputs are iron bar (imported, about 3 dr), charcoal (about 0.5 dr a sack) and smith time at a wage of about 12 dr a day.

| Tool | Iron price | Steel price | Life (work days, TG): Bronze 20, Iron 40, Steel 80 |
| --- | --- | --- | --- |
| Pick | 36 | 90 |  |
| Chisel set | 24 | 60 |  |
| Felling axe | 30 | 80 |  |
| Pit saw (one per pair) | 60 | 150 |  |
| Trowel and hammer | 12 | 30 |  |
| Sickle or scythe | 20 | 50 |  |
| Tamper | 15 | 40 |  |
| Cart refit | 80 | 200 |  |

**Payback check.** An iron pick adds 3.5 blocks a day, about a quarter of a quarrier's day, worth about 1.75 dr a day at a wage of 7. It pays back in about 3 weeks. A steel pick pays back in about 2 months. Tills buy a tool only when they hold more than 8 days of wages (the SCS RESERVE rule), so poor workplaces upgrade last. That is a visible class story.

**Wear.** Past its life a tool is "worn" and gives −10 percent until it is sharpened. Sharpening takes a quarter of a smith-hour and costs 1 dr. A worker walks to the smithy at shift end to get it done, so you see a queue of quarriers with picks over their shoulders at 17:00. Scrap from a broken tool returns 30 percent of its price to the till. Nasir loves this.

### 1.6 Smith production (TG)

| Job | Inputs | Time | Rate per smith a day |
| --- | --- | --- | --- |
| Forge an Iron tool | 1 iron bar, 2 charcoal | 3.3 game hours | 3 |
| Forge a Steel tool | 2 iron bars, 4 charcoal, cementation chest charge | 6.6 game hours | 1.5 |
| Cart refit, Iron | 4 bars, 6 charcoal | 1 day | 1 |
| Sharpen | none | 0.25 game hours | 40 |
| Artificer parts (section 8) | per recipe | per recipe | per recipe |

One smith and an apprentice keep up with wear for about 200 tools. A rollout of 30 iron picks takes about 10 days, which reads well as a slow wave. A second smith from the Brassworkers pool is hired when the town has more than 260 tools. The steward never moves smiths (artisan class).

**Iron.** At first, iron bars are bought from traders at the Diviners' Gate. This is an import, so coin leaves through the IMPORT_SHARE valve (SCS 10A.7). Once the Bloomery stands (section 13), bars come from quarry ore and the import is only a fallback. The "Red Seam" event is now part of section 13.1.

**Charcoal.** This is a new small chain. One **collier** (a cutter sub-role) burns a turf-covered **charcoal clamp** at the edge of the grove. One log becomes 3 sacks in a 1-day burn. The clamp smokes all day and glows at night, which makes a lovely landmark.

### 1.7 Dialogue hooks

These are seeds for the docs thread. Voice follows the Writers' Style Guide: short, concrete, dry.

- **Arrival:** "Heard your picks were snapping. Heard right. Who sharpens them, a goat?"
- **Awning idle:** "Give me a roof and I'll give you iron. Give me no roof and I'll give you opinions."
- **Pattern offer (Iron):** "Bronze bends. Iron argues back. Pay for the pattern and every quarrier in town gets one, in turn."
- **Pattern offer (cannot afford):** "Come back with the coin. The stone isn't going anywhere. That's the problem."
- **Rollout bark (to a quarrier):** "Swing it like you mean it. It will."
- **Sharpening queue bark:** "Line up. Blunt first. Sulking second."
- **Scrap:** "Don't bin that. Nothing's broken till I say it is."
- **Quest "Blister Steel"** (unlocks Steel). Nasir needs a sealed chest to bake iron in charcoal for 3 days. Steps: bring 20 rough stone for the chest lining from the quarry face (watch it cut), commission the Steel Shed (a build), then sit through the first firing with him at night (cutscene by the glow). Reward: the Steel tier and Nasir's own steel trowel for the player's house wall rack.
- **Artificer reaction** (when the artificer arrives): "So he builds the walking ones. Who do you think makes his rivets?"
- **Torrent day:** "River's loud. So am I. Work on."

## 2. Shared rules for every working site

### 2.1 What a site is

A **working site** is a workplace from SCS 7.2 drawn as a small stage. Every site has the same five parts:

1. **Work face.** Where the raw thing is taken: the cliff bench, the standing trees, the wheat terrace.
2. **Haul path.** A worn path (SCS 8) from the face to the yard. Carts need gravel or better (SCS 7.4), so haul paths are prime "builders pave crucial paths" candidates.
3. **Raw stack.** The output bay of the face and the input bay of the yard.
4. **Works.** Where raw becomes product: the banker shed, the sawpit, the mill, the oven, the forge.
5. **Product stack.** The output bay, where porters load.

### 2.2 Sim drives the picture, never the other way

- The sim (worker thread, 4 Hz) owns stock and **batch progress 0 to 1** for each workplace and each worker job (SCS 7.2).
- The renderer reads progress and maps it to **animation phases** (tables below). Each phase has a share of the cycle, not a fixed length. If today's rate is slower (hunger, Torrent, worn tool), every phase stretches. The work just looks slower and heavier.
- A stack changes only when the sim moves stock. A block appears on the face stack at the exact tick the sim adds it.
- When the player is far away, nothing is animated and the sim runs as normal (SCS 10.6: off-screen agents move analytically).

### 2.3 Real-time conversion

The SCS clock: 1 game hour is 20 real seconds, a day is 480 s, and a work day is about 10 game hours, or 200 real seconds. So:

| Rate (per worker, work day) | Real seconds per unit at Steady, Journeyman |
| --- | --- |
| Quarrier, 14 blocks | 14.3 s a block (Iron 11.4, Steel 9.5) |
| Mason, 120 bricks (30 blocks) | 6.7 s a block, 1.7 s a brick |
| Cutter, 3 logs | 67 s a log (Iron 50, Steel 40) |
| Sawyer pair, 6 planks | 33 s a plank, 67 s a log |
| Builder, 80 bricks | 2.5 s a brick at ground level |
| Farmer, 10 sheaves | 20 s a sheaf |
| Miller pair, 24 sacks | 8.3 s a sack |
| Baker, 30 loaves | 6.7 s a loaf |

### 2.4 Stock piles that grow and shrink

- Each pile has a **slot layout**, a precomputed list of positions and rotations that looks hand-stacked (blocks in staggered courses, logs in a pyramid with chocks, planks in stickered layers, bricks on pallets of 48).
- **Visual units:** 1 per block up to 64. Then one "slab" mesh stands for 8 blocks, so a full yard of 400 blocks is still about 60 instances.
- Pile count = ceil(stock ÷ unit size). It changes on stock events only, never per frame.
- **Reserved stock** (SCS 7.4) gets a chalk mark or a rope tie, so you can see that a porter has claimed it.
- **A full pile shows idle crew** (SCS 7.2: a full output bay stops production). This is the visible "too much, not enough porters" signal.

### 2.5 Carried goods

| Good | How carried | Hero tier | Mid tier |
| --- | --- | --- | --- |
| Rough stone block | On the shoulder; on a sledge if over 2 | Prop on hand bone | Baked "carry_block" clip |
| Brick | Hod of 12 | Hod prop with brick instances | Baked "carry_hod" clip |
| Log | Dragged by a rope sling or on a skid | Rope IK to the log end | Baked "drag_log" clip; the log is its own instance following the worker |
| Plank | Shoulder bundle of 4 | Prop | Baked "carry_planks" clip |
| Sheaf, sack, loaf basket | Arms or head | Prop | Baked clips |
| Cart load | Cart with load instances | Cart mesh plus stacked instances | Cart instance with a "full/half/empty" variant |
| Tools | Pick, axe, saw on the shoulder when walking | Prop, tier tinted | Tier colour in a per-instance attribute |

### 2.6 Idle states that explain shortages

A worker with nothing to do is never frozen. They pick an idle that tells the story:

| Reason (from sim) | Visible idle |
| --- | --- |
| No input (yard waiting for blocks) | Sits on an empty pallet, looks up the haul path |
| Output full | Leans on the full stack, chats, points at it when a porter arrives |
| Tool worn | Turns the tool over, tests the edge with a thumb, sighs |
| Hungry | Slower walk, hand on stomach, glances toward the bakery |
| Torrent day | Glances at the gorge, rope tied off |
| Night or rest | Tools racked, lantern on the yard post |

## 3. The quarry and Mason's Yard

**Look.** A pale cliff cut into stepped benches, about 3 m high each, with fresh-cut faces lighter than weathered rock. There is a winch and ramp down to a stone yard, then a covered **banker shed** (the Mason's Yard) where blocks are dressed into bricks. Spoil and chips form a scree slope that slowly grows. Gravel (CR-005) comes from that spoil.

**Visible progress.** The cut face really moves back. Every 500 blocks (TG) a bench advances by one row of a precomputed carve sequence. Over a long game the quarry visibly bites into the hill. The art cost is a swapped mesh segment, not real-time CSG.

### 3.1 Roles and animation states

| Role | States, in cycle order | Share of cycle | Props |
| --- | --- | --- | --- |
| Quarrier | Mark line with chalk; drill feather holes with pick; tap wedges in a row; split (crack, block shifts); lever free with bar; carry to face stack | 8 / 22 / 25 / 5 / 15 / 25 percent | Pick, wedges, bar, block |
| Mason | Set block on banker; score; saw or split into 4 (four strokes or strikes, one per brick); dress faces with chisel; stack bricks on the pallet | 10 / 10 / 45 / 25 / 10 percent | Chisel set, mallet, banker saw |
| Porter (yard) | Load cart from pallet (one brick-stack at a time); push to site; unload; return | by distance | Cart or hod |
| Winchman (a quarrier role, optional) | Turn windlass; swing block onto sledge | as needed | Windlass |

### 3.2 Real-time chain, stone to wall (Bronze, Steady, TG)

1. The quarrier cuts a block in about 14 s and carries it to the face stack.
2. When the face stack holds 12 blocks (one cart), a porter or quarrier carts them down the haul path to the yard input: about 30 to 60 s on gravel at 50 to 100 m.
3. A mason dresses one block into 4 bricks in about 6.7 s. A pallet of 48 bricks fills in about 80 s with one mason, or 40 s with two.
4. A porter loads a hod of 12 or a cart of 48 and walks to the site.
5. A builder lays 1 brick about every 2.5 s at ground level, slower up the scaffold.

**One stone from cliff to wall takes about 2 to 4 game hours, or 40 to 80 real seconds,** plus waiting in stacks. That is short enough to follow on foot (see "Follow this stone", section 7.3).

### 3.3 Sound cues

Chalk scrape; pick ring on stone (pitch rises with tier: bronze dull, iron bright, steel very bright); wedge taps in a rising rhythm; the split (a deep crack, then a grit fall); bar creak; block thud on the stack; banker saw rasp; chisel tick; mallet knock; winch ratchet; cart wheel creak on gravel, rumble on cobble; quarrier work-song barks. All are positional within 40 m. Beyond that a "quarry bed" loop plays, scaled by the number of active workers.

## 4. The cypress grove, loggers' den and sawpit

**Look.** A cypress grove on the slope, with marked trees (a white paint ring) ready to fell. Then a skid trail, a **log yard** of logs on chocks, and the **loggers' den**, a timber hut with a tool rack, a whetstone, a bench and a smoking chimney. Beside it is the **sawpit**: a trestle frame over a pit, where a top sawyer stands on the log and a pit sawyer stands below in the sawdust. Plank stacks are stickered to dry. An offcut pile feeds shingles and the charcoal clamp.

### 4.1 Trees as state

Each tree is an instance with a state: **Standing**, **Marked**, **Falling** (animated only within hero distance; otherwise it snaps), **Fallen** (being limbed), **Stump**, **Sapling**, **Young** and then Standing again. Regrowth follows SCS 7.3: after 3 days, 30 percent per stump per day, and never more than 40 percent of the grove felled. The grove never looks clear-cut.

### 4.2 Roles and animation states

| Role | States, in cycle order | Share of cycle | Props |
| --- | --- | --- | --- |
| Cutter | Walk to marked tree; notch cut (axe from the felling side); back cut; call "Timber!" and step back; tree falls (canned fall with a bounce and dust); limb branches; buck to length; rope sling; drag to the log yard | 10 / 20 / 20 / 3 / 4 / 15 / 8 / 5 / 15 percent | Felling axe, rope |
| Sawyer, top | Roll log onto the trestle with a peavey; chalk line; saw strokes (up); flip the plank off; next cut | 8 / 4 / 80 / 8 percent | Pit saw, top handle |
| Sawyer, pit | Mirrors the top sawyer; down strokes; sawdust falls on them | in sync | Pit saw, box handle |
| Collier | Stack logs into a cone; cover with turf; light; tend at intervals; break open after 1 day; bag charcoal | one batch a day | Rake, sacks |

### 4.3 Real-time chain, tree to plank (Bronze, Steady, TG)

A cutter fells and drags one log in about 67 s, or 40 s with Steel. A sawyer pair turns one log into 2 planks in about 67 s, at about 1 saw stroke a second with sawdust puffs on each down stroke. The plank stack is collected by porters in bundles of 4 by hod, or 12 by cart. Planks go to scaffolds, floors, roofs and ladders.

### 4.4 Sound cues

Axe chops with a two-tone notch and back cut; the crack of the hinge; the call "Timber!" (bark line); the fall's whoosh and ground thump (felt as a small camera shake within 15 m); branch snaps; log drag scrape; peavey clank; the pit saw rhythm (in-out rasp); plank clatter; the den chimney crackle; whetstone hiss when a cutter sharpens at shift end; collier clamp hiss and pop.

## 5. Clay pit and kiln (phase 2)

SCS decision D1 makes bricks from quarry stone now and kiln brick later. The Item Catalogue already lists kiln bricks (BR-001 to BR-004), clay tiles and lime mortar. This section is ready for when D1 flips. It is not in the first build. The unlock rule is in section 12, item 3.

- **Clay pit** at the river bank: diggers with spades; clay into barrows; a puddling trough where a worker treads clay with water.
- **Moulding table:** a moulder slaps clay into a wooden mould, strikes it off and turns out a green brick.
- **Drying racks:** rows of green bricks under thatched hacks. Racks fill visibly over a day.
- **Kiln:** a beehive brick kiln, loaded through an arched door, sealed, fired for 1 game day. Smoke by day, orange glow at night (a strong night landmark). Then it is unloaded hot (heat shimmer).
- **Lime kiln** for mortar, run by the Lime-burners pool (WRK-24 to 27: "bakes potatoes in the kiln"; give them that idle).
- **Rate sketch** (TG): moulder 400 green bricks a day; kiln batch 3,000; loss 5 percent. The rate table goes into the SCS when D1 changes.

## 6. Farms, windmill and bakery (as working sites)

These already exist in the game's chain. They get the same treatment so the bread chain is watchable.

| Site | Roles and states | Visible stock | Sound |
| --- | --- | --- | --- |
| Wheat terraces | Farmer: walk the row; sickle (Bronze) or scythe swing (Iron and up); gather; bind sheaf; stook. Stooks appear in rows; a cart takes them | Standing wheat height by growth stage; stooks; stubble after harvest | Swish, binding twist, birds |
| Windmill | Miller pair: hoist a sack up by the sack hoist; tip into the hopper; mill; bag flour; lower. Sail speed follows the day's wind or weather | Sheaf stack outside; flour sacks inside the door | Sail creak, stones' rumble, hoist chain |
| Bakery | Baker: knead; shape; peel into the oven; peel out; rack. Starts 03:00, with a glowing oven mouth in the dark | Loaves on the counter (SCS 5.2 bread queue) | Dough slap, oven door clank, crackle, queue chatter |

## 7. Player-facing readouts

### 7.1 Hover card

Hover with the mouse, or look at something and hold the interact key. On touch, tap and hold. Cards are about 6 lines. Numbers come from the sim's rolling day.

**Site card** (hover a sign or a works):

- **The Quarry**: 168 blocks a day (12 quarriers, Iron picks)
- Face stack 34 of 120. Yard input 210 of 400.
- Today: 92 so far. Yesterday: 171.
- Bottleneck: **Porters**. Blocks are waiting at the face. (Plain words, from the sim's limiting factor.)
- Pick tier: Iron 9 of 12, Steel 0. Worn: 2.
- Small sparkline of the last 8 days.

**Pile card** (hover a stack): good, count, cap, reserved, and the next pickup ("Peder Barrowgate's cart, about 1 hour").

**Worker card** (hover a person): name, trade, current state ("Splitting a block, 60 percent"), tool and tier with wear bar, mood, hunger, and wage today.

### 7.2 Chain view overlay

Toggle it from the ledger or with a key. It draws soft animated ribbons along the actual haul paths from face to yard to site. Ribbon width is the units per day, and the number is shown at midpoints. A red pulse marks the step that limits the chain. This links to the QoL page's ledger and omen forecast.

### 7.3 Follow this stone

Optional, effort S. On the face stack's hover card, pick "Follow". The sim tags one unit as a sample (a single id carried through reservations and batches), and the camera follows it from the face to the yard, through the banker (it splits into 4, and you follow one brick), into a hod, up the ladder, into the wall. A small toast names each person who touched it. It rewards walking over to the quarry, which is what Forest asked for.

## 8. The blacksmith and the artificer

The artificer has its own design page ("Design the artificer and automatons"). The artificer arrives when the town is big enough and brings giant automatons, mechs and wagons that carry many bricks at once. The split proposed here (sent to that design thread):

- **The blacksmith makes hand tools and carts up to the steel-axle cart.** The artificer makes everything beyond: wagons, automatons and mechs.
- **Gate:** the artificer's arrival needs the smithy built and the Steel tier unlocked.
- **Supply link:** wagons and automatons use smithy parts as recipe inputs: iron tyres, steel plate, rivets and springs (new items, TG prices). The forge stays busy in the late game. Nasir's rivalry and friendship with the artificer is a dialogue thread.
- **No double counting:** tool multipliers apply to hand workers only. Automatons have their own carry and speed numbers.
- **Powered tools** (a water-driven trip-hammer for the Mason's Yard, a water saw for the sawpit) belong to the artificer as a late Winding House tier. This page does not cover them.
- The artificer is Ulf Brassanvil (MER-21), so MER-21 is not used here. Artificer page: https://app.notion.com/p/424cdca3772a81378d2af772d27baac3 (agreed 26 Nov 2026).

## 9. Changes needed in other pages

| Page | Change |
| --- | --- |
| Simulation Core Spec | 5.4: add tool_mult and scale the clamp by it. 6.1: add Smith and Collier trades. 7.1: add iron bar, charcoal and tools as goods. 11: add TOOL_MULT, TOOL_LIFE, PATTERN_FEE and SMITH_RATE keys. 7.3: add the charcoal chain. |
| Economy Balance Sheet v0 and 10A.4 | Smith wage band (about 12 dr, Station 3, own till); collier 6 dr. Iron bar as an import. |
| Item Catalogue | New TL-013 to TL-017 (pick, felling axe, pit saw, scythe, tamper), IR-001 iron bar, FU-001 charcoal. Note: TL-001 trowel says "steel blade"; change it to bronze so the tiers read right. |
| Shop roster and Shop Inventory | Add The Smithy (Nasir Anvilbridge). |
| Dialogue: Merchants and Artisans | Nasir's lines (section 1.7). Scrap Hoofmarch delivery barks. |
| Quests: Building and Economy | Add "Blister Steel" as the next free quest id. |
| Sound Effects Cue Sheet | Cues in sections 3.3, 4.4, 5 and 6. |
| Construction chatter | Quarrier and cutter work barks. |
| Organic City Layout 16.2b and the SCS | Add the Bloomery and charcoal clamp rows (13.3). SCS 6.1: miner, smelter and stoker trades. 7.1: goods ore_iron, ore_cu, flux, bar_iron, ingot_cu, scrap. 11: ORE_R, ORE_PEND, VEIN_SIZE, SMELT_RATE, MINER_CAP keys. 10A.4: miner 8, smelter 9, stoker 6. |
| Simulation Core Spec (open, shared with the artificer page) | A hod is 12 bricks in 7.4 and 10 in 10A.5. This page uses 12 until the SCS settles it. |

## 10. Level of detail and performance

These follow SCS 10.6 (Hero under 25 m, Mid 25 to 90 m, Far beyond) and the architecture review's budget (rendering is the bottleneck).

| Rule | Detail |
| --- | --- |
| Site LOD rings | **Near** (under 60 m): all props, piles at per-unit detail, particles, positional audio. **Mid** (60 to 150 m): piles as slabs, no particles, workers as Mid VAT instances, one ambience bed per site. **Far** (over 150 m): baked site mesh plus pile height only; workers as Far dots. |
| Workers | Hero gets bone animation with props on sockets. Mid uses vertex-animation clips with the carried good baked in (carry_block, carry_hod, drag_log, saw_top, saw_pit, swing_pick, swing_axe and others). Tool tier is a per-instance colour. Far is a billboard or dot. |
| Piles | One InstancedMesh per good type, per site. Updated on stock events only. A hard cap of 64 visual units, then slab meshes. |
| Trees | One InstancedMesh per grove with a per-instance state. Fall animation only in the Near ring. A stump and a sapling are separate instance pools. |
| Moving goods | A cart is one instance plus a load variant. A dragged log is one instance pinned to the worker's path position. |
| Particles | One shared pool, 2,000 max. Dust, sparks, sawdust and smoke only in the Near ring. Smoke columns (charcoal, kiln, forge) are cheap billboards visible from any ring. |
| Audio | At most 6 positional work loops at once, the nearest first. Strikes sync to animation events (a pick ring on the impact frame). Beyond 60 m, one mixed bed per site with volume by active workers. |
| Budget per site | 25 draw calls or fewer in the Near ring and 4 or fewer in the Far ring. All sites together take 1.5 ms of the frame or less (TG, within the SCS 10.8 budget). |
| Off-screen | Nothing animates. The sim runs analytically and piles update when the site comes back into view. |
| Mobile tier | Near ring 35 m, no tree falls (snap), 800 particles, 3 audio loops. |

**Scale check** (TG). At 300 people about 60 workers are at resource sites. A player standing at the quarry sees about 15 Hero and about 25 Mid workers. That is about 15 × 9 draw calls for Hero bodies (an SCS figure to be cut by the crowd LOD refactor) plus about 10 instanced batches for all the rest.

## 11. Effort and build order

| Order | Item | Effort | Why this order |
| --- | --- | --- | --- |
| 1 | Work-cycle driver (sim progress to animation phase) and the pile renderer (slot layouts, instancing, events) | M | Every site uses it |
| 2 | Quarry and Mason's Yard as a working site, with sounds | M | Forest's headline ask |
| 3 | Hover cards for sites, piles and workers | S | Makes 2 readable at once |
| 4 | Grove, loggers' den and sawpit, with tree states and regrowth | M | Second headline site |
| 5 | Nasir's arrival, the awning, the tool tier sim (tool_mult, patterns, tills, wear) and tier tints | M | The blacksmith ask, on top of visible sites |
| 6 | The smithy building, forge animations and sharpening queue, Scrap's delivery runs | S | Makes the rollout visible |
| 7 | Charcoal clamp and iron import | S | Feeds the forge |
| 8 | Chain view overlay | S | Shows the whole economy at a glance |
| 9 | Farms, windmill and bakery as working sites | M | Completes the bread chain |
| 10 | Steel tier, Steel Shed and the "Blister Steel" quest | M | Late-game goal and the artificer gate |
| 11 | LOD rings, audio beds and mobile tier polish | M | Keeps dozens of workers fast |
| 12 | Follow this stone | S | Delight feature |
| 13 | Clay pit, brick kiln and lime kiln | L | Waits for D1 to switch to kiln brick |

S is about a day of code-thread work, M is 2 to 4 days, and L is a week or more (TG).

## 12. Decisions (Forest, 26 Nov 2026)

1. **Pattern fee comes from the player's purse.** The Steward's fallback in 1.5 stays, so the town is never stuck.
2. **Nasir Anvilbridge is the smith.**
3. **Kiln brick** (Forest asked Claude to choose). Kiln brick does not replace cut-stone brick. Kiln brick is added as the common brick, and cut-stone brick stays for footings, towers and proud walls. There is no day-number trigger. The clay pit and kiln unlock when all of these hold at dawn:
   - Population is 150 or more.
   - Brick cover (SCS 6.2) has been under 1.0 on 3 of the last 5 dawns, so the town really needs more bricks.
   - A clay bank exists. Each game seeds one to three clay banks along the river edge, so their place changes every game. A worker who walks past one reports it at dawn.

   When all three hold, an elder from the Old Masons pool (ELD-01 to 04) comes to the player. The player pays to open the clay pit, and the kiln is then built like any other building. After that, the steward splits brick work: kiln bricks go to ordinary walls, and cut-stone bricks go to footings and the Tower. This takes pressure off the quarry, so its stone and ore last longer. Tuning guesses: kiln brick costs 0.25 dr and cut-stone brick 0.3 dr.

## 13. Quarry ore, smelting and tool issue (v1.1)

Forest's ask: ore deposits in the quarry are mined, smelted and forged into tools that builders and other residents use for work. This section closes the loop that section 1.6 left as an import. Tool tiers, prices and wear stay as in section 1. All numbers are TG. Names for the sim: goods `ore_iron`, `ore_cu`, `flux`, `bar_iron`, `ingot_cu`, `scrap`; trades `miner`, `smelter`; building `Bloomery` (the smelter).

### 13.1 Ores and where veins appear

| Ore | Look | Makes | Used for |
| --- | --- | --- | --- |
| Iron ore | Rust-red (#A4552E) streaks and nodules in the pale rock | Iron bar | Iron and Steel tools, cart refits, gate and lift ironwork, nails and hinges |
| Copper ore | Green-streaked (verdigris) | Copper ingot | Bronze replacement tools, brass fittings for Brightbrass Forge, copper roofs and domes, artificer wire |
| Flux | The quarry's own limestone, 0.1 block per bar | none | Smelting flux, so the quarry feeds the smelter twice |

**Seeded and varying.** All rolls use a named stream `ore` from the game seed (tests pin 20261126).

- **Start.** One small iron vein is exposed on the lowest bench at game start, so the quarry already reads as "rock with something in it". It cannot be mined until the Bloomery chain opens (13.3). Size 300 to 900 ore, drawn at world creation.
- **Richness.** Each game draws `R` from 0.5 to 1.8. A lean game (R 0.5) has to lean on imports and the Deep Seam. A rich game (R 1.8) is ore-flush.
- **New veins come with the cut.** Every time a bench advances (every 500 blocks, section 3) the stream rolls: iron vein with chance `0.25 × R`, copper vein with chance `0.12 × R`. Size is 400 to 1,200 ore, log-normal. At the 300-person quarry (168 blocks a day) that is a bench every 3 days, so about 70 ore a day arrives at R 1.
- **Deep Seam.** Opens when the first Steel pick exists. Twice the size, in the next bench down. This is the late-game reward and the reason Steel matters to ore.
- **Red Seam event** (from 1.6): after a Torrent day with the river over its banks, the wash exposes one rich iron vein of 2,000 to 3,000 ore. Odds 15 percent per Torrent, once a game, never before day 60.
- **Never a dead end.** Bars can always be imported (at 1.2 times base). A poor seed slows the local chain, it never blocks tools.

**Shrinking rock.** Each vein is one to three boulders from `quarry.rocks.glb`, which already has five mining stages `s0` full to `s4` stub, plus rubble chips. The vein stage is `floor(5 × (1 − left ÷ size))`, swapped on stock events only (same rule as piles, 2.4). Rust or green tint comes from vertex colour on the ore faces. Chips fall around the pit as it shrinks. An exhausted vein stays as an `s4` stub and a bench scar. Hover shows "Iron vein, about 340 ore left".

### 13.2 The chain

| Step | Who and where | Inputs | Output | Rate, Bronze and Steady |
| --- | --- | --- | --- | --- |
| Mine | **Miner** (a quarrier sub-role, like the collier) at the vein face, with a pick | none | ore baskets to the vein stack | 21 ore a day. An ore basket is a small unit, so a miner beats the quarrier's 14 blocks. About 9.5 real seconds a basket. |
| Haul | Quarry porters, same haul path as stone | ore | ore stack at the Bloomery | cart 48 baskets |
| Charcoal | **Collier** at the clamp (1.6, 4.2). Burns offcuts first, then logs | 1 log or offcut bundle | 3 sacks | 1 batch a day, 36 sacks at the grove scale |
| Smelt | **Smelter** and **stoker** at the **Bloomery** | 3 iron ore, 2 charcoal, 0.1 flux block | 1 iron bar | One furnace: 12 bars a day (a 1-day burn of 36 ore). Copper: 3 ore and 1 charcoal for 1 ingot, 12 a day |
| Forge | Nasir and Scrap (1.6) | 1 bar and 2 charcoal per Iron tool. Steel: 2 bars, 4 charcoal, cementation charge | tools | as 1.6 |
| Issue | Scrap, then the worker (13.5) | tool | worker with a tier | as 1.5 |
| Scrap | Worn out or broken tools return to the smith | scrap | 0.5 bar of scrap per iron tool (0.8 per steel), re-smelted at 1 scrap to 1 bar-fraction with no ore | within the smelt batch |

Charcoal and flux are the chain's links to the other sites: loggers and cutters feed the clamp, the quarry feeds the flux. No new tick rules are needed. Every step is a SCS 7.2 workplace with batch progress.

**Real time.** A smelt batch of 36 ore burns a full game day (480 real seconds). The player sees the stack light at dawn, a glowing stack and sparks at dusk, and the bars (12 ingots on a pallet) pulled out the next morning. One ore basket from face to a bar takes about 2 game days. One bar to a tool in a worker's hand takes 3.3 game hours at the forge plus Scrap's run.

### 13.3 The smelter is a foundational building (organic layout spec 16.2b)

Add two rows to the 16.2b table. The Bloomery is the one that unlocks tools in depth. The charcoal clamp is a small T0 fixture and follows ordinary siting.

| Foundational building | Eligible when (state, TG) | Unlocks for the city | What residents get |
| --- | --- | --- | --- |
| Bloomery (smelter) | Nasir has arrived (or the awning stands), the Iron pattern is paid for at least one tool line or 15 bars have been imported in 10 days, an iron vein is exposed, a charcoal clamp exists or can be built, and the quarry stone cover is at least 1.0 day | Local iron and copper, no import trips for bars, **Steel tier** (needs the bloomery's blister bars), copper and bronze goods, ironwork on gates and lifts | Miner, smelter and stoker jobs, the smith never runs dry |
| Charcoal clamp | Logs or offcuts over 6 days of plank demand, or Bloomery eligible | Charcoal, which also warms the forge | Collier job |

It follows the standard 16.2b rules: the chance is `p = min(1, 6% + 5% × n)` with the pity cap at 16, weighted by need, rolled from the seeded `foundational` stream. The foundational rule does not change; the Bloomery only joins the pool.

**Stall guard (16.2 rule 5, specific to ore).** Force the Bloomery at once, ignoring the chance, if any of these holds for 8 days:

- the forge has had no bars, or
- bars were imported on at least 6 of the last 8 days, or
- an Iron tool line has a worn-out tool and no spare bar in the smithy.

The Bloomery site follows normal siting (16.3 to 16.6): beside the quarry track, downwind of houses, on the worn path between the quarry and the yard. Foot print about 12 m by 12 m, 2,400 bricks and 60 planks (TG), about 8 build days. It looks like a bloomery: a stone stack with a clay shaft, bellows house, a bar yard, an ore bay and a flux bay. Two stages: the clay shaft first (iron), then a second furnace (copper, Steel blisters).

**What it unlocks** (shown as the "New in town" card): "Iron comes out of the quarry now" and the Steel gate in 1.4 changes to *Smithy, Steel Shed, Bloomery, population 180, quest "Blister Steel"*.

### 13.4 Who works where, and wages

All wages are cost-derived from SCS 10A.4 bands (6 to 20 dr). A new worker row is added to the trade table (6.1).

| Role | Wage (dr a day) | Station | Paid by | At 300 people |
| --- | --- | --- | --- | --- |
| Miner | 8 (quarrier 7 plus 1 for dark, close work) | 1 | Quarry till | 2 |
| Smelter | 9 (mason band) | 2 | Bloomery till | 1 |
| Stoker and bar porter | 6 | 1 | Bloomery till | 1 |
| Collier | 6 | 1 | Charcoal till | 1 |
| Cutters feeding the clamp | 7 | 1 | Grove till | about 3 |
| Smith | 12 | 3, own till | Smithy till | 1 |
| Smith's apprentice | 6 | 1 | Smithy till | 1 |

About 7 more workers at 300 people (35 to 55 dr a day) against about 36 dr a day that leave the city as bar imports. Miners come out of the existing quarrier pool by the steward's normal dead band (SCS 5.5), capped at 25 percent of quarriers (one when there are fewer than 12), never when stone cover is below 1.0 day. This is also the first real craft and service sector for the idle construction labour in the economy report (finding 5).

### 13.5 Tools issued to builders and residents

- **Who gets what.** The Iron and Steel tiers and the multipliers in 1.3 do not change. The smith forges for the worker with the best `gain ÷ price`, ties broken by trade cover under 0.75 first. Scrap runs finished tools out and hands each to a named worker, so the rollout still reads as a slow wave of dark iron.
- **Builders.** A foundational site (the Bloomery itself, then any other) gets its trowels first, so the crew that builds the smelter is the first to use its iron.
- **Other residents.** Iron goods for homes are new, small sinks for bars: hinges (0.2 bar a door), nails (0.05 bar a house level), gate and lift ironwork (2 to 6 bars). Shopkeepers, scholars and seers have no tool line.
- **Wear and replacement.** Life Bronze 20, Iron 40, Steel 80 work days, as 1.5. A worn tool gives −10 percent until sharpened. At twice its life a tool **breaks** and returns scrap. A broken tool is replaced at the same tier from the till if the till holds 8 days of wages, otherwise from a spare.
- **Bronze replacements.** Once the Bloomery has a copper ingot, replacing a Bronze tool costs about 6 dr (1 ingot plus smith time) instead of the till's old price, so Bronze never runs out.

**Residents without tools.** Three cases, none of them a hard stop:

| Case | What happens | What you see |
| --- | --- | --- |
| New hire, no tool yet | Borrows a spare Bronze tool from the till rack (one spare per 6 workers). If none, works at 0.5 times base until Scrap brings one | Shares a pick with a mate, swaps every few minutes |
| Tool broken and no replacement | Works at 0.5 times base, queues at the smithy at shift end | Walks to the forge with a split handle, sits on the sharpening bench |
| A job that needs a tier | Miners can cut iron ore with a Bronze pick at 0.6 times rate. The Deep Seam needs a Steel pick | Slow, grinding bites at the face until the iron pick arrives |

Nobody is ever idle for lack of a tool, so tools can never stall the hamlet.

### 13.6 Prices and the 4 percent step cap

Every price follows SCS 10A.5: cost-plus on first listing, then cover-driven, with `PRICE_STEP` of 4 percent a day.

| Good | Cost-derived wholesale (dr) | Cover target | Notes |
| --- | --- | --- | --- |
| Iron ore | 0.40 (miner 8 ÷ 21) plus 15 percent margin = 0.46 | 5 days at the Bloomery | Cheap and bulky, never shown in shops |
| Copper ore | 0.55 | 5 days | Rarer, a little dearer |
| Flux | 0.05 | none | Priced at quarry wholesale, 85 percent of base stone (economy report #9) |
| Iron bar | about 3.4 (3 ore 1.4, 2 charcoal 1.0, smelter labour 1.25, flux 0.05, less scrap credit) | 8 days at the Smithy | Import ceiling is 1.2 times base 3.0 = 3.6 |
| Copper ingot | 2.8 | 8 days | Brightbrass Forge buys it |
| Charcoal | 0.5 | 6 days | As 1.5 |

- **First listing.** A new good starts at its cost-plus price. Only after that does the 4 percent step cap apply. Opening the Bloomery moves the bar price from 3.6 (import) to 3.4 over about 2 days, a 6 percent change, so the cap is the only thing that governs the move.
- **No price spirals.** The price formula uses the same clamp as the bread price (0.75 to 1.5 of base), so ore and bar prices cannot run away. The smith buys the cheaper of the import price and the local price each dawn.
- **Money stays in town.** Each local bar moves about 3.4 dr from the IMPORT_SHARE valve (SCS 10A.7) to wages, which keeps coin per head from sliding the other way.

### 13.7 Economy check (against oort-game/econ/REPORT.md)

- **Hamlet start is untouched.** At 12 people nothing here runs. Nasir arrives at 90 people (day 350 to 505 in the report), the Bloomery needs the Iron pattern paid or 15 imported bars, so the first wage goes out only when the town can afford it. The Steward still pays patterns only when the Crown Chest holds 8 days of payroll (report item 14), and the 2,000 dr starting Chest still stands.
- **Scale at 300 people.** About 10 bars a day (about 200 tools on a 40-day average life, plus ironwork) means 30 ore, 20 charcoal for smelting and 14 for forging. That is 34 sacks, about 8.5 logs a day after offcuts supply a quarter. This is the largest number here: wood, not ore, is the bottleneck, and the cutters are the slowest trade (3 logs a day at Bronze). The plank cover rule below protects building.
- **Cost to the Crown.** 35 to 55 dr a day of wages from tills (about 5 percent of the 764 dr public payroll), but they are earned, not subsidised. The import it replaces is about 36 dr a day. Net effect on the city's treasury is under 1 percent, inside the noise of the simulator.
- **Tools still help only in the long run** (report finding 11). The ore chain does not change that. Its value is independence, wages and the Steel gate. Do not size anything around it.
- **Rerun.** Add `ore`, `smelt` and `charcoal` goods to `econ_sim.py` and rerun scenarios D and F. Pass if hamlet population at day 365 stays within 5 percent of the current figure, relief days do not rise, and coin per head stays inside the band. This has not been run. The numbers above are hand arithmetic from the report, not simulator output.

### 13.8 Stall and fairness guards

1. Stone first: miners stop when stone cover is under 1.0 day.
2. Planks first: the clamp takes logs only when plank cover is at least 1.0 day. It always takes offcuts.
3. Every missing link falls back to import (bars at 1.2 times base, charcoal never).
4. The Bloomery is forced after 8 days of stall (13.3).
5. Tool-less workers still work at 0.5 times (13.5).
6. Tills buy tools only above 8 days of wages, as in 1.5.
7. If the Bloomery runs dry for 4 days, the stoker and smelter walk to the quarry to help the miners, and the steward moves one quarrier to mining for 2 days.
8. Test: no seed starves bread, planks or stone because of the ore chain.

### 13.9 Hover cards and readouts

- **Vein card:** "Iron vein, about 340 ore left. 2 miners, 21 a day each. Stage s2 of 4."
- **Bloomery card:** ore, flux and charcoal stock, bars today, the limiting input in words ("Waiting for charcoal"), and furnace progress.
- **Chain view** (7.2): add the ribbons ore to Bloomery to Smithy to the worker, with the red pulse on the limiting step.
- **Worker card:** tool and tier already shown; add "tool made from ore of the Red Seam" as a flavour line when the batch was local.

### 13.10 Minimal build order for the game code thread

The live `smith.js` already holds Nasir, tool tiers and patterns. These steps extend it without changing the shipped behaviour first.

1. **Goods and tills.** Add `ore_iron`, `flux`, `bar_iron`, `scrap` as goods, a `bloomery` till and the import-bar fallback as a default so the existing forge keeps working. Effort S.
2. **Vein generator.** Stream `ore`, `R` per game, one start vein, and a roll on each bench advance. Tint and stage swap of the existing boulder models. Hover card. Effort S.
3. **Miner and the vein stack.** A quarrier sub-role with the caps in 13.4, plus the Bronze rate penalty in 13.5. Effort S.
4. **Charcoal clamp and collier** (1.6, 4.2). Effort S.
5. **Bloomery building and smelt batch**, with the 16.2b row, the eligibility test and the stall guard. Effort M.
6. **Forge reads local bars first**, import second. Scrap return and breakage. Effort S.
7. **Tool issue and tool-less rules** (13.5). Effort S.
8. **Prices** (13.6) and the economy rerun (13.7). Effort S.
9. **Copper and ingot uses**, Steel gate change, Deep Seam, Red Seam event. Effort M.
10. **Chain view ribbons.** Effort S.

Tests (add to the SCS list): the same seed gives the same veins; ore never goes negative; 10 seeds, 1,000 days, no seed starves stone, planks or bread because of ore; the smelter appears before day 1,000 in every seed; stall guard fires within 8 days; vein stage matches remaining ore; prices never move more than 4 percent a day.

### 13.11 Decisions (adopted as defaults 26 Nov 2026)

1. Iron veins are finite and gone for good once mined out. New veins come from quarry cuts (13.1).
2. Steel requires the Bloomery (13.3 and 1.4).
3. Wood (charcoal) is the only fuel for now. Coal is not in scope.

Forest can still change any of these.

## Change log

- 26 Nov 2026: v1.0. Blacksmith, tool tiers and costs, the artificer link, working sites for quarry, grove and sawpit, kiln (phase 2), farms, mill and bakery, readouts, LOD and build order.
- 26 Nov 2026: v1.1. Section 13 decisions recorded (finite veins, Steel needs the Bloomery, wood fuel only). Added section 13: quarry ore veins, the Bloomery, tool issue and wear, prices, economy check and build order. Steel gate in 1.4 now needs the Bloomery.
- 26 Nov 2026: v1.0.1. Powered tools handed to the artificer's Winding House tier; artificer is Ulf Brassanvil (MER-21); hod size mismatch noted.
- 26 Nov 2026: v1.2. Forest's decisions recorded in section 12: the pattern fee comes from the player's purse, Nasir is the smith, and kiln brick unlocks on a seeded clay bank once the town is large enough and short of bricks.
