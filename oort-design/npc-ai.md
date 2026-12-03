> Version 1.0, 26 Nov 2026. Design only, no game code. Written for the game code thread (which owns the live game) and the simulation. Every number marked TG is a tuning guess and belongs in the TUNING table of the Simulation Core Spec (section 11). Effort: S is under a day, M is two to four days, L is a week or more.

Reads with: Design: Simulation Core Spec v1.2 (sections 3, 5, 6, 7.4, 10, 10A), Content: NPC Schedules and Traits, Design: Footpaths and Wayfinding, Content: Dialogue pages (oort-dialogue), and the townsfolk builder notes (oort-characters/npc/NPC-BUILDER.md).

## 0. Summary

Townspeople run on a **schedule-spine utility AI**. The Notion schedule templates (A to D) stay the backbone: they say where a person should be each game hour. On top of that spine a cheap utility scorer lets traits, needs and the day's events nudge the choice (go to the tavern or home, shop now or later, shelter or carry on). Inside each chosen activity a small task state machine does the walking, hauling, working and talking. Behaviour trees are used only where a task has real branching (porter, builder, shopkeeper), not for the whole mind.

Why this shape:

- The spec already fixes the daily skeleton and the economy. A pure behaviour tree would fight it; a pure utility AI would waste thousands of scores a second on choices the schedule already makes.
- Utility scoring is only run **once per game hour per person** (not per tick), and only when the person is Hero or Mid distance or has an interrupt. That keeps 2,000 people inside the 4 ms worker budget.
- Everything that decides an outcome is a pure function of (person, day, hour, world state, seeded hash), so coarse mode (sleep and fast-forward), far-away people and near people all reach the same result. That is what lets level of detail change without the town changing.

Five layers, from slow to fast:

| Layer | Runs | Decides | Cost per person |
| --- | --- | --- | --- |
| 1. Day plan | Dawn, time-sliced over the first 20 ticks | Template, trait shifts, errand list, who they plan to meet | about 10 us (TG) |
| 2. Slot choice | Once per game hour, spread over 80 ticks | Which activity and place this hour: schedule row, interrupts, utility nudge | about 3 us (TG) |
| 3. Task machine | Every agent tick (4 Hz) for Hero and Mid; 1 Hz far | Walk, work, haul, eat, pray, shop, talk, shelter | about 1 to 5 us (TG) |
| 4. Steering and talk | Hero tier only | Crowd separation, facing, conversations, barks | about 20 us (TG) |
| 5. Memory | On events | Relationship with the player, rumours, grudges | negligible |

### Ranked build order

| Rank | Item | Effort | Needs | Why this place |
| --- | --- | --- | --- | --- |
| 1 | A. Compiled schedule data and slot resolver (sections 3, 4) | M | Sim spec section 3.3 | Everything reads it. Turns the Notion tables into JSON and runs them as a pure function. |
| 2 | B. Task enum and state machines for walk, work, eat, pray, rest (section 6) | M | 1 | Gives believable days. Replaces ad hoc agent states. |
| 3 | C. Hourly staggering and the three LOD tiers of AI (section 12) | M | 1, 2 | Must land before the town passes about 500 people. |
| 4 | D. Interrupts and reactions: Torrent, Hunger, Rain, Festival, omens (section 5) | M | 1, 2 | Matches the Notion priority order and makes the river matter. |
| 5 | E. Porter and builder behaviour trees with reservations (section 7) | L | Sim spec 6, 7.4 | The supply chain depends on it. |
| 6 | F. Utility nudge with traits (section 4) | M | 1 | Variety between people. Cheap once slots exist. |
| 7 | G. Shopping and market behaviour (section 8) | M | Money spec 10A.9, shops data | Shop doors become footpaths. |
| 8 | H. Bark and conversation director (section 9) | M | Dialogue data, 1 | Makes people feel alive. Mostly wiring existing lines. |
| 9 | I. Player memory and favour (section 11) | S | Favour ladder in Currency and Barter | Small and high value for named NPCs. |
| 10 | J. NPC to NPC conversations and rumours (section 9.4) | M | H, I | Polish and storytelling. |
| 11 | K. Households, family, apprentice and mentor links (section 13) | L | 1 | Largest scope, so last. Optional. |

If the game code thread wants a first slice, do A, B and D together: a town that follows the schedule, reacts to the river and still costs almost nothing.

## 1. What exists and what this adds

Already decided elsewhere (this page follows it, it does not change it):

- 9 classes, 4 schedule templates (A Standard, B Early, C Split, D Rest or festival), hour tables, 30 traits, 4 mood triggers with priority Torrent, Hunger, Rain, Festival (NPC Schedules and Traits).
- Clocks: agent tick 4 Hz (45 game seconds), game hour 20 s, dawn at 05:00, one day 480 s (spec 3.1). The sim runs in a worker and uses typed arrays (spec 10.1, 10.7).
- Hunger, mood, work rate, steward, haul requests, flow fields, LOD people tiers Hero under 25 m (40), Mid 25 to 90 m (400), Far beyond (spec 5, 6, 7.4, 10.4, 10.6).
- Money, Stations, payday at 17:00, shopping trips from disposable coin (spec 10A).
- Footpaths: NPCs route freely, footsteps seed wear, builders pave (Footpaths page A and B).
- 73 named people with written lines already wired in the game (dialogue.json, `a.pn`, `a.own`).

What this page adds: the decision layer between the schedule and the movement, the data formats, the LOD rules for thinking, the shop and talk and memory behaviour, and the roster rules.

## 2. Principles

1. **The schedule is the spine.** An AI nudge may shift a slot by up to one hour or swap its place, never delete a work shift for no reason.
2. **Pure and replayable.** Randomness inside decisions comes from `hash(worldSeed, agentId, day, hour, salt)`, not from a shared stream. Whether a person is simulated near or far does not change what they decide.
3. **Think rarely, move cheaply.** Utility runs hourly. Movement uses flow fields (spec 10.4) so a step costs a lookup.
4. **Interrupts are rules, not scores.** The four mood triggers keep their strict Notion priority. Scores only choose among normal options.
5. **Readable.** Every decision stores a short reason code (`why`) so the debug view and the barks can say "going home, rain" instead of guessing.
6. **No one dies, no one is cruel.** Spec decision D3. Bad times show as grumbling, queues, emigration and Slow Days, never violence.
7. **Cheap to author.** Content people edit tables and lines; code reads compiled JSON.

## 3. Data formats

### 3.1 Schedule data (compiled from the Notion tables)

A build script turns the 9 class tables into one JSON. A row is one activity for one hour.

```json
{
  "version": 1,
  "classes": {
    "builder": {
      "A": [
        {"h": [0,5],  "act": "sleep",  "loc": "home"},
        {"h": 6,      "act": "wake",   "loc": "home"},
        {"h": 9,      "act": "lay",    "loc": "site",  "job": "build"},
        {"h": 12,     "act": "meal",   "loc": "tavern", "meal": "lunch"},
        {"h": 18,     "act": "pray",   "loc": "temple"}
      ]
    }
  },
  "acts": {
    "sleep":  {"mode": "stay",  "interruptible": false},
    "lay":    {"mode": "work",  "outdoor": true,  "trade": "builder"},
    "pray":   {"mode": "visit", "dwell": 60, "locFixed": "temple"}
  }
}
```

- `loc` is a location type from NPC Schedules section 2 (home, path, work site, yard, mill, bakery, market, plaza, temple, library, lecture steps, tower, court, cave mouth, gate, tavern, field, workshop). The resolver maps a type to a concrete place for this person: their own `home` and `work` ids, else the nearest of that type by flow field distance.
- `outdoor` marks work that Rain and Torrent stop. `interruptible` marks what a Hunger trigger may delay (sleep is not).
- The compiled file replaces the tables in code. A check script (section 10.3) fails the build if a table row is missing an hour.

### 3.2 Per-person record (static, saved)

Plain JSON in the save file. Crowd people store only the compact form; named people also carry a persona.

```json
{
  "id": 1234,
  "seed": 884211,
  "cls": "builder",
  "age": "adult",
  "sex": "m",
  "tpl": "A",
  "traits": [4, 21],
  "home": 17,
  "work": 3,
  "station": 2,
  "skill": 1,
  "pn": null
}
```

- `seed` is the same seed the townsfolk builder uses (`OortNPC.genome(seed, {cls, age, sex, role})`), so looks and behaviour start from one number. Saved as `a.npcSeed` as NPC-BUILDER.md asks.
- `tpl` is picked at spawn: A 55 percent, B 15, C 20, D 10 (TG), shifted by traits (Early riser favours B, Lazy and Night owl favour C) and by class (Bakers are their own template set).
- `traits` is a bit set in the runtime array (Uint32 as in spec 10.1) and a list in saves.
- `pn` is the named persona id (for example `aurelith_voss`) or null.

### 3.3 Trait definitions as data

The 30 traits become modifier records, so no trait is hand coded. A trait only ever does one of: shift a time, bias a score, change a threshold, switch a dialogue pool.

```json
{
  "id": 4, "name": "Early riser", "excl": [5],
  "time": {"wake": -1, "workStart": -1},
  "score": {},
  "mood": {},
  "pool": "greet.early"
}
{
  "id": 9, "name": "Gossipy", "excl": [],
  "score": {"visit.tavern": 0.25, "visit.market": 0.25, "talk.npc": 0.30},
  "rain": {"bonusTalkHours": 1},
  "pool": "rumour"
}
```

- `time` shifts schedule hours (Early riser wakes an hour earlier, Night owl later, Hard worker adds 2 work hours, Lazy starts late, Pious adds 20 minutes of prayer).
- `score` multiplies the utility of an action (section 4).
- `rain`, `torrent`, `hunger`, `festival` hold the trigger specific effects from the Notion trait table.
- `pool` names the dialogue variant used by the bark director (section 9).

### 3.4 Runtime arrays added to the spec's SoA (section 10.1)

```javascript
// added to A (capacity POP_MAX)
slotAct:  new Uint8Array(N),   // current activity id from the compiled schedule
slotLoc:  new Int32Array(N),   // concrete place id
slotUntil:new Uint16Array(N),  // game minute when this slot ends
why:      new Uint8Array(N),   // reason code (schedule, hunger, rain, torrent, festival, utility, trait)
social:   new Uint8Array(N),   // 0 to 100 social need
purse:    new Int32Array(N),   // tenth-drips, already in the money spec
fam:      new Uint8Array(N),   // familiarity with the player 0 to 255
lastTalkDay: new Uint16Array(N),
tier:     new Uint8Array(N),   // AI level: 0 hero, 1 mid, 2 far
nextThink:new Uint16Array(N),  // tick when this person next decides
```

Named people (about 73 now, a few hundred later) also hold a small object: `{memory: [...], rumours: [...], favour: {...}}` (section 11). Crowd people never do, which keeps memory flat.

## 4. Slot choice: schedule plus utility

### 4.1 Steps each game hour

```text
1. base    = scheduleRow(person.cls, person.tpl, hour)          // compiled table, trait time shifts applied
2. if interrupt(person) then slot = interruptSlot; why = trigger; stop   // Torrent > Hunger > Rain > Festival
3. candidates = [base] + legalAlternatives(base, person)
4. for each candidate: score = u(candidate, person, world)
5. pick the highest score, with commitment bonus and seeded noise
```

`legalAlternatives` is short and authored per activity so choices stay sensible. Examples:

| Base activity | Alternatives |
| --- | --- |
| Social at tavern (20:00) | Social at plaza, quiet bench (Shy), stay home (tired), visit a friend's door |
| Market or Social slot with coin | Shop at a named shop, browse stalls, haggle, window shop |
| Rest at home | Walk the lantern path (Romantic), sit by the river (Melancholic), visit cave mouth (Curious) |
| Lunch | Tavern, field or yard packed meal, bakery counter, home |
| Work | Work, work through lunch (Hard worker), start late (Lazy), shift to a stalled site (steward) |

Work slots are protected: the work alternative gets a floor so it wins unless an interrupt or the steward changes it. Only free slots (Social, Market, Rest, Talk and browse, Walk home) are open to full scoring.

### 4.2 The score

Each candidate is scored by multiplying simple considerations, each a curve from 0 to 1, then by a weight. This is cheap (a handful of multiplies) and easy to tune.

```javascript
u = weight(act, cls) × Π consideration_i(input_i)   // each curve is 0..1
u *= traitMult(person.traits, act)                   // product of trait score entries, default 1
u *= 1 + COMMIT * (act == currentAct)                // commitment bonus, TG 0.15
u += noise(hash(seed, day, hour, act)) * NOISE       // seeded, TG 0.05
```

| Action | Considerations (all 0 to 1 curves) |
| --- | --- |
| visit.tavern | social need, purse (can afford a cup), distance, hunger, friends present (known by hour table), Shy and Gossipy |
| visit.market | purse over a shopping threshold, payday today, items needed from the errand list, distance, rain (stalls shut) |
| visit.temple | piety trait, mood low, festival |
| rest.home | tiredness (hours since waking over 14), mood low, rain |
| walk.scenic | Romantic or Melancholic, dusk, lit path, mood |
| talk.npc | social need, nearby idle people (agent grid), Gossipy, Shy (inverse) |

Curves: use three shapes only (linear, logistic, inverse), each stored as two numbers, so no curve editor is needed. Inputs come from the sim (hunger state, purse, mood, weather, flow step) and are already normalised.

### 4.3 Needs

Only five per person feed utility. None is a second economy.

| Need | Range | Source | Notes |
| --- | --- | --- | --- |
| Hunger | Fed, Peckish, Hungry, Starving | Spec 5.1 | Reads, never duplicates. Glutton makes it faster. |
| Rest | 0 to 100 | Derived from hours awake | No separate simulation; slept hours reset it. Used for Lazy, Night owl and festival tiredness. |
| Purse | tenth-drips | Spec 10A | Controls shopping and tavern choices. |
| Social | 0 to 100 | +4 per hour alone (Shy +2, Gossipy +6), -25 per conversation | Drives Social slots and talk.npc. Capped so no one spirals. |
| Mood | 0 to 100 | Spec 5.3 | Reads. Never writes mood, except by pushing an impulse for a good conversation (+2 to +3, TG). |

Piety is a trait, not a need. Fear is an event reaction (section 10), not a meter.

### 4.4 Class Station, pay and tension

Spec 10A.11 already lowers mood for Stations 1 and 2 when affordability falls or the pay gap grows. The AI shows it in behaviour:

- **Affordability low** (A under 1.5): skip tavern Social, shop less (share p falls, spec 10A.9), more complaint barks, workers choose the cheap loaf stall.
- **Pay day**: at 17:00 crews walk together from work to the market or tavern (Footpaths A1). Wages paid show a short coin sound at the payer; the walk is the visible payday.
- **Slow Day**: people still follow the schedule but linger (task time x1.25, TG), eat in groups at the Plaza, and Grumpy and Sceptical of authority NPCs bark about the Court. The steward announces it. Nothing stops entirely (spec 5.4 floor 0.40).
- **Mobility**: a person who rises a Station changes garb and home slowly: the visible genome changes (`OortNPC.genome(seed, {cls, ...})` with the new class), but the seed stays so the face stays. Falling does the same after the 10 day hysteresis.

## 5. Interrupts and reactions

### 5.1 Triggers (strict priority, from the Notion page)

| Rank | Trigger | Checked | Effect (summary) |
| --- | --- | --- | --- |
| 1 | Torrent warning | Event, plus each hour | Outdoor work stops, cover, seers stay in Tower, wardens to gorge rail, merchants close, others to Temple at 18:00 |
| 2 | Hunger | Hourly | Skip Social, go to bakery or tavern first, work speed -20 percent after 2 hours (spec 5.1 gives the numbers) |
| 3 | Rain or fog | Event | Outdoor work pauses, shelter at tavern or market, stalls shut after 2 hours |
| 4 | Festival | Dawn | Template D, meet at Plaza 20:00, Musical leads songs |

Trait overrides from the table (Superstitious will not build on Torrent days, Brave works under cover, Nervous shelters at once) are applied as a second pass: `traitInterrupt(trait, trigger)` returns replace, extend or ignore.

### 5.2 Stimulus events (omens, flow steps, weather, town events)

The sim already knows these. They are broadcast as **stimuli**, not as per-person checks:

```json
{"ev": "flow.step", "to": "torrent", "cave": "gauge", "pos": [x,z], "radius": 9999, "tags": ["flow","danger"]}
{"ev": "omen.read",  "seer": 12, "text": "ripples cross", "pos": [x,z], "radius": 60}
{"ev": "bell.ring",  "strokes": 3, "pos": [x,z], "radius": 140}
{"ev": "paving.done", "district": "Market Steps", "tier": 2, "pos": [x,z], "radius": 40}
{"ev": "player.gift", "to": 12, "item": "ink", "pos": [x,z], "radius": 8}
```

Every stimulus has a position and radius. Each hour or tick, only people inside the radius (agent grid, spec 10.5) check a **reaction table** keyed by class, trait and stimulus tag. A person reacts at most once per stimulus.

Reaction examples (all TG):

| Stimulus | Class or trait | Reaction |
| --- | --- | --- |
| Torrent forecast at dawn | Warden | Go to gorge rail, shout the warning bark |
| Torrent forecast | Cynical | Mocks it (bark), still obeys the schedule |
| Torrent forecast | Curious | Walks to the cave mouth to watch |
| Bell rings | Everyone within 140 m | Look toward the Gauge Pillar for 2 s, Merchants stop selling for the stroke |
| Comet in sky | All outdoors at night | Stop, face the comet, a bark, then continue (30 s) |
| Seer reading posted | Gossipy, Scholars | Add a rumour (section 11), walk to the Plaza board |
| Festival day | All | Template D, hum (Musical), dress with a sash (cosmetic) |
| New house finished | Neighbours, builders | Builders cheer (once), neighbours walk by to look |
| Paving finished | People using that route | Mud bark stops; Nervous walkers use it more |
| Player gives a gift | Receiver, witnesses within 8 m | Receiver warms (section 11), witnesses add a small familiarity |

Reactions are authored as data rows (stimulus tag, filter, action, bark tag). They cost nothing except when a stimulus fires.

### 5.3 Weather and time of day

- **Rain** does not need a trigger per person: the schedule resolver reads `weather` each hour and applies the outdoor flag from the compiled acts (3.1).
- **Night:** dark paths slow walkers 15 percent (Footpaths item 6), lit paths pull Romantic walkers, wardens carry a lantern prop (builder prop `lantern pole`).
- **Seasons:** festivals change template D frequency; Calendar and Festivals page supplies the dates.

## 6. Task state machines

An activity (from the slot) starts one task. A task is a small state machine with a fixed shape: `enter, steps[], exit, abort`.

| Task | Steps | Notes |
| --- | --- | --- |
| walk | request route (flow field or A*), follow, arrive | Deposits tread (Footpaths A2). Speed from ground tier, hunger, load, night. |
| work | stand at station, loop animation, add to batch (spec 7.2) | Work rate from spec 5.4. Visuals owned by the worksite module. |
| lay | climb ladder, take brick from hod, lay (spec 7.5) | Builder behaviour tree, section 7. |
| haul | reserve, go, load, carry, unload | Porter behaviour tree, section 7. |
| eat | go to meal place, queue sample, eat, mood bump | Bread is resolved as numbers (spec 5.2); the walk is cosmetic for a sample. |
| pray | go to Still Pool at 18:00, kneel (Pious +20 minutes) | Torrent day: all-day prayer for Pious. |
| shop | go to shop, queue, buy or haggle, leave | Section 8. |
| talk | face partner, alternate lines, end | Section 9.4. |
| idle | stand, sit, look, hum | Selected by trait. |
| shelter | go to nearest cover, wait | Rain and Torrent. |
| sleep | go home, hide inside | Interior hidden. |

State machine rules:

- **Dwell** and **timeout.** Every task has a timeout so no one stands forever (stuck guard: if progress is zero for 20 ticks, abort, reroute, log).
- **Abort codes.** `blocked`, `no route`, `no stock`, `interrupt`, `owner gone`. The slot resolver reacts: reroute, wait, try the alternative, or skip and apologise (Forgetful NPCs apologise).
- **No teleporting.** Hero and Mid tiers walk. Far tier moves analytically (position from time along the cached route), and enters Mid tier at the correct place. The stuck guard for far tier is: if a person has been far for more than their route time, place them at the destination.

## 7. Jobs, hauling and building

The steward's dawn rebalancing (spec 6.3) assigns trades. This page defines how each worker behaves between those assignments. Rates and stock rules remain in the spec.

### 7.1 Porter behaviour tree

```text
Selector
  Sequence [has load]        -> deliver: route to dest, unload, release reservation
  Sequence [request exists]  -> take best request (priority from spec 7.4), reserve, go to source, load
  Sequence [paving job open] -> carry gravel or blocks to the paver
  Action   wait at busiest yard (idle animation, bark "no hods today")
```

Rules:

- The reservation is written with a timestamp. After 2 game hours it is released (spec 7.4).
- Priority ties are broken by `hash(agentId, request id)`, so two porters never fight and the result is deterministic.
- A cart needs gravel or cobble paths or a ramp; a porter chooses hod when the route has a ladder (spec 7.4).
- Load and unload times are short animations at the yard and the site, so the site shows deliveries.

### 7.2 Builder behaviour tree

```text
Selector
  Sequence [site admitted, bricks in hod] -> climb, lay next piece, repeat until hod empty
  Sequence [site admitted, no bricks]     -> fetch from yard (hod run) or ask for haul
  Sequence [stalled half a day]           -> become temporary porter for this site (Balance Sheet 7)
  Sequence [no site]                      -> go to Mason's Yard, idle, tell the steward
```

- Weather and Torrent come first via the slot interrupts, so the tree never has to think about them.
- Brave works on the highest scaffold, Nervous hates ladders: both only change which piece list index a builder prefers, not the code path.
- Lay speed comes from the spec 5.4 combined work rate plus the blacksmith's tool tier (smith module).

### 7.3 Other work roles

| Role | Behaviour in one line |
| --- | --- |
| Quarrier, cutter, sawyer | Work at the yard slot; every batch adds stock; sawyers pair up (a partner is found by hash among free sawyers). |
| Farmer, miller | Field and mill slots; carry sacks on a Path slot; Hunger never drops them below 0.85. |
| Baker | Bakery slots before dawn; counter opens at 07:00; queue count shown (spec 5.2). |
| Paver | Takes paving jobs from the board (Footpaths B); one builder per 15 workers cap; stages staked, bedding, surfacing. |
| Seer | Descends at the listed hours, reads the flow, posts the reading (stimulus), teaches apprentices. |
| Warden | Patrol is a list of waypoints per district; the order is a seeded shuffle each day; they stop to talk to the player. |
| Scholar | Library, tower, lecture steps; records readings; lectures use the NPC to NPC talk task with an audience of up to 6 (children and curious people). |
| Court | Fixed places; hold audiences; the Queen and Herald are authored (not part of crowd AI). |
| Merchant and artisan | Stall open and close times; haggling (section 8); workshop output feeds goods stock. |

## 8. Shopping, market and money behaviour

### 8.1 Shopping trip

A shopping trip is the Market or Social slot after payday (spec 10A.9). A person with disposable coin picks **one** shop per trip.

```javascript
shopScore(shop) = need(shop.category, person.cls)            // what this class buys (ink for scholars, lamps for wardens, wine cups for Court)
                × access(shop.tier, person.station)           // tier gates from 10A.9
                × priceFit(shop.price, person.purse × p)      // can I afford a useful thing
                × distanceCurve(flowDistance(person, shop))   // near is better, 150 m is half value (TG)
                × (1 + 0.1 × footfall(shop))                  // busy shops attract, capped at +30 percent
                × traitMult(person, "shop")                   // Greedy likes bargains, Sly distrusts dear stalls
```

The chosen shop becomes a **destination for the flow field**, which means busy shops start their own footpaths (Footpaths A1). The walk is the main visible effect; the purchase is a number.

### 8.2 At the counter

- Queue length shows when 3 or more people choose a shop in the same hour. Each person waits up to 40 game seconds (TG), then leaves if the line is long (Proud people leave sooner).
- Purchases are numbers: coin moves via `pay()` (the money module's conserving function), stock is reduced, the keeper's till rises. No item is carried home in v1, except food at meal time.
- A shop with no stock shows a closed sign and the keeper's idle bark. People who arrive and find it closed record `no stock` (abort code) and try an alternative from the same list, once.

### 8.3 Shopkeepers

| Behaviour | Rule |
| --- | --- |
| Open and close | From the shop data (shops.md): open hours, closing time. Rain shuts stalls after 2 hours; Torrent shuts all. |
| Haggling | Greedy margin 15 percent, Sly 8, Honest 0 (spec 10A.5). With the player, haggling is a dialogue choice; with NPCs it is a seeded number, no animation. |
| Restocking | The keeper posts haul requests for their goods (spec 7.4). A shop out of goods for 20 days closes (10A.12). |
| Greeting | A keeper greets anyone within 4 m of the door once per visit, and the player each time they come from afar. |
| Gossip | Keepers hold rumours for longer (section 11). |

### 8.4 Food and the bakery

Follow the spec: bread resolved as numbers, a sample of people walk to the counter at meal time. The AI adds the sample selection rule: pick people near the bakery first, then people whose Hunger is Peckish or worse, up to the queue cap (14).

## 9. Conversations and barks

### 9.1 Line selection (extends Notion section 7)

The Notion rules stay. The bark director follows them and adds anti-repeat and distance:

1. Pick the line pool for the person: named persona lines (`dialogue.json` npcs), else class pool (`DFILE` mapping in `dlg.js`), else `visitors`.
2. If a mood trigger is active, use its variant and stop.
3. Else if the situation matches a trait pool, use it with 50 percent chance.
4. Else use the situation tag line (`flow:*`, `time:*`, `weather:*`, `hunger`, shortage, new house) then the idle line.
5. Never the same line twice within 10 minutes of real time, and never two trait lines in a row (Notion rule).
6. Shy people give one line per approach and leave. Boastful and Gossipy may chain two.

The tag vocabulary used by the data today (`idle`, `flow:still`, `flow:torrent`, `time:dusk`, `weather:rain`, hunger and shortage tags, and the `amb:*` ambient triggers) stays as the interface. New tags (paving.*, reputation:*, rumour:*) are added by the docs thread; the director ignores a tag it has no lines for.

### 9.2 Ambient barks (not the player)

- Barks play only for **Hero tier** people and only when the player is within 18 m (TG). At most 2 speech bubbles are visible at a time and at least 6 s apart (TG).
- Each hour a Hero tier person within range has a 12 percent chance (TG) to bark a trigger line (dawn, noon, dusk, night, rain, mist, comet, bell, passing player) from `ambient-barks` or their persona.
- The "passing player" bark fires when the player passes within 4 m of an idle person, with a cooldown per person of 3 game hours.
- Work barks (construction chatter) fire on task events: lay a course, run out of bricks, finish a site, start paving.

### 9.3 Player conversations

Unchanged: key press or click, a greeting, 1 to 3 reply choices, and node graphs for authored people. The AI adds three things:

- **Availability:** a person can refuse a conversation in a few states: asleep (not at all), at prayer (a short line), working at a dangerous task (a short line and they stay at it), Shy (one line). The reason comes from `why`.
- **Context:** the first line uses the situation tag and the person's memory of the player (section 11), for example "You came back."
- **Lead in:** when the player approaches, the person turns to face them within 0.5 s and the schedule pauses for the length of the talk, never more than 90 s (TG), then resumes.

### 9.4 NPC to NPC conversations

A visible conversation happens only at Hero tier. It is a task that pairs two people.

- **Pairing:** at a Social, Talk and browse or lunch slot, two idle people within 6 m (agent grid) with `social` over 40 may start. A friend pair (known acquaintance list of 4 to 8 ids per named person, derived from home district and class) gets a bonus. Shy people join only when the other is a friend.
- **Script:** 2 to 4 lines, alternating, drawn from the situation pools (not one authored script per pair), each as a small speech bubble. The speaker's lines come from their persona; the listener nods or gives a short reaction (animation only).
- **Effect:** both lose 25 social, gain a mood impulse (+2), and a rumour may pass (section 11).
- **Mid and Far tier:** conversations are not shown. Their effect (social reset, rumour passing) is applied as a number each hour to named people only.
- **Budget:** at most 6 visible conversations at once (TG), nearest to the player first.

## 10. Roster and builder consistency

### 10.1 Two class vocabularies

The schedule page uses 9 classes. The character builder uses 10 look classes. The mapping is fixed so the look follows the job.

| Schedule class | Builder look class (`OortNPC.classes`) | Gap and note |
| --- | --- | --- |
| Scholars | scholar | none |
| Builders | builder | none |
| Quarriers and Sawyers | builder | Looks the same as builders; add `role: quarrier` or `sawyer` prop variants (S) |
| Farmers and Millers | builder (worker) | No farm garb yet; hoe prop exists. Add `role: farmer` straw hat and apron (S to M) |
| Bakers | baker | none |
| Seers | seer | none |
| Court | court (steward for Steward, court for the rest) | none |
| Wardens | warden | none |
| Merchants and Artisans | merchant, artisan | Pick by shop data: artisan for workshop trades |
| Porters, pavers, unhoused, visitors, newcomers | commoner | Child and elder variants from `age` |

The game adapter already maps worker to builder and ruler to court (NPC-BUILDER.md). This page asks for two small additions in the builder, owned by the builder thread: farmer and quarrier role variants (props and hat), so the Notion class list is visible in the crowd.

### 10.2 Roster file

One roster file lists every named NPC and is the source for dialogue, builder and sim. It lives next to the dialogue data and is generated from it plus a hand-edited sheet.

```json
{
  "id": "aurelith_voss",
  "name": "Aurelith Voss",
  "schedCls": "seer",
  "look": {"cls": "seer", "age": "elder", "sex": "f", "seed": 120331, "role": "high seer"},
  "tpl": "A",
  "traits": [3, 10],
  "home": "seers_row_2",
  "work": "tower",
  "station": 4,
  "persona": "seers",
  "pinned": true
}
```

- `persona` points to the dialogue file (`file` in `dialogue.json`); `name` and `trade` already exist there for the 73 people.
- `pinned: true` means this person is never put in Far tier AI while the player is within 150 m and never auto-removed by emigration, so quests that need them always work.
- Traits must obey the rules: Early riser and Night owl cannot combine; 2 or 3 traits; a trait that forces a place (Pious, Romantic) must have that place in the town.
- Crowd people get `seed`, `cls`, `age`, `sex`, traits and a home and work assignment from the sim, and are not listed in the file.

### 10.3 Checks

A script `npc/roster-check` (S) fails the build when: a named person has no look seed, a persona file is missing, traits clash, a class has no template, or a `home` or `work` id does not exist. It also prints a coverage table (named people per class) so Forest can see where the town is thin.

## 11. Relationships and memory

### 11.1 What an NPC remembers about the player

Named people have a small record. Crowd people have one byte.

```json
{
  "fam": 40,
  "favour": {"faction": "seers", "level": "Known"},
  "lastSeen": {"day": 12, "place": "tavern"},
  "memory": [
    {"day": 9,  "kind": "gift",   "item": "ink",  "weight": 2},
    {"day": 11, "kind": "snub",   "weight": -1},
    {"day": 12, "kind": "helped", "what": "bread to the site", "weight": 3}
  ],
  "promises": [{"id": "q_lamp", "dueDay": 15}]
}
```

- **Familiarity** (0 to 255) rises by 1 per conversation (max once per game hour), 2 for a gift, 3 for a helped event, and falls by 1 every 3 days of not meeting (floor at a third of its peak). Crowd NPCs store only `fam`.
- **Favour** uses the existing ladder (Known, Trusted, Sworn) from Currency and Barter and the shop tier gates from spec 10A.9. The AI never invents a second ladder; it only moves the player along it through memory events.
- **Memory** is a ring buffer of 6 entries (TG). Each has a kind (`gift`, `help`, `snub`, `promise kept`, `promise broken`, `saw you build`, `saw you pay`), a day and a weight. Old entries fade after 20 days.
- **Effects:** greeting variants (stranger, known, friend), a discount hint from favour, a line that refers to the latest memory, and quest hooks.
- **Negative memory is mild.** A snub or a broken promise lowers lines to "cooler" variants and removes a small discount. There is no hatred, no violence and no refusing the player basic service.

### 11.2 Town opinion

The player's reputation per faction (the sim already keeps `reputation`, spec 10.7). Crowd NPCs read it, not store it. Class barks about the player use the faction's reputation tier ("the builders say you pay on time").

### 11.3 Rumours (named people only)

A rumour is a small record: `{topic, source, strength, born, truth}`. Topics come from stimuli (a reading, a house finished, a gift, a shortage, a wage change) and from the player's actions.

- Spread rule, per game hour: two named people who talked (9.4) pass one rumour, chosen by strength times a trait weight (Gossipy x2, Shy x0.3). Strength falls 15 percent per hop and 10 percent per day (TG). Rumours below 10 are dropped.
- Cost: at most 300 named people times 8 rumours each; spread is per pair, not per person, so it costs less than 1 ms an hour.
- Use: the dialogue director can quote a rumour once ("They say the pool was quiet at the third bell"). Keep authored rumour lines short, one per topic, and add them to the Dialogue pages as `rumour:*` tags.

## 12. Scale and level of detail

### 12.1 Three AI tiers

The thinking tier follows the spec's people tiers (section 10.6) and adds one rule: every named and pinned person is at least Mid near the player.

| Tier | When | Slot choice | Tasks | Steering and talk |
| --- | --- | --- | --- | --- |
| 0 Hero | Under 25 m (40) | Full: schedule, interrupts, utility | Every tick, full state machine | Yes: separation, facing, conversations, barks |
| 1 Mid | 25 to 90 m (400) | Schedule and interrupts, utility only at free slots | Every tick, no steering | No (animation pairs only) |
| 2 Far | Over 90 m, off screen, or coarse mode | Schedule and interrupts, no utility (uses the base row and a seeded alternative hash) | Position and wear computed analytically at 1 Hz | No |

A person moves between tiers without a jump: the same slot, the same route, the same position (`position = f(route, time)`). Utility only ever changes a slot at the **start** of the hour, so a far person who has no utility still lands at the same place as a near person within a few cells, because the alternative choice is a pure function of the hash and the world values. The only difference is that a Far person skips alternatives that need a nearby partner (talk) and uses the base row.

### 12.2 Staggering

- A person decides on tick `hourStart + (id % 80)`, so each hour boundary spreads over 20 real seconds instead of a spike.
- Day plans run over the first 20 ticks of the day, `id % 20`.
- Far tier ticks at `(tick + id) % 4 == 0` (1 Hz).
- Conversation pairing runs once every 8 ticks for Hero people only, using the 8 m agent grid.

### 12.3 Budget (all TG, to measure with the spec's harness)

| Work | Count | Per person | Per tick or hour | Where |
| --- | --- | --- | --- | --- |
| Hero tasks and steering | 40 | 25 us | 1.0 ms per tick | Worker |
| Mid tasks | 400 | 4 us | 1.6 ms per tick | Worker |
| Far tasks | 1,560 | 0.5 us (1 in 4 ticks) | 0.2 ms per tick | Worker |
| Slot choice | 2,000 / 80 ticks | 3 us | 0.08 ms per tick | Worker |
| Day plan | 2,000 / 20 ticks | 10 us | 1.0 ms per tick for 5 s | Worker |
| Stimuli | Up to 30 per hour | 40 us each | negligible | Worker |
| **Total typical** | | | about 3 ms per tick | Under the 4 ms in spec 10.8 |

If the budget is exceeded, the order of shedding is: reduce Hero count (40 to 24), then Mid (400 to 250), then skip utility for Mid, then pause conversations. Never reduce the schedule or the work output, because the economy depends on them.

### 12.4 Coarse mode and offline

The slot resolver is a pure function, so coarse mode (spec 3.4) simply asks it for each hour and applies `rate × hours`. Path wear along the day's usual routes is added from the cached route per person. The 8 game day offline cap (QoL decision) applies. Test S11 (coarse and fine agree within 5 percent) must include the NPC layer.

### 12.5 Determinism

- Decision noise is `hash(worldSeed, agentId, day, hour, salt)`. It never uses a stream with order dependence.
- Agent iteration order is index order (spec 3.3).
- Saves hold: per-person static record, `slotAct`, `slotLoc`, `slotUntil`, `social`, `fam`, named memory and rumours, and the hash seed. Restoring and running 10 days gives the same state hash (test S9).

## 13. Households and ties (optional, last)

Small, but worth planning so ids are ready:

- A **household** is 1 to 5 people sharing a home id. Children (age child) follow a household member in the morning, go to the lecture steps or play on stairs (children dialogue), and walk home at 19:00.
- **Mentor and apprentice** link: the steward's dawn move prefers an apprentice's mentor workplace (Loyal trait). The apprentice carries a tool and walks behind the mentor on Path slots.
- **Friends**: 4 to 8 ids per named person, derived once from district and class and then changed by conversation counts. Used by pairing (9.4) and favoured shops.
- **Elders** rest more (Rest slot twice in the day), sit on benches, and give older-line pools (elders dialogue).
- No marriage, birth or death system in v1 (decision D3). The household file is data only.

## 14. Tuning table (all TG)

| Key | Value | Range | Meaning |
| --- | --- | --- | --- |
| TPL_MIX | A 55, B 15, C 20, D 10 | Any | Template mix at spawn |
| COMMIT | 0.15 | 0 to 0.4 | Commitment bonus to stop dithering |
| NOISE | 0.05 | 0 to 0.15 | Utility noise |
| THINK_SPREAD | 80 ticks | 20 to 160 | Hourly decision stagger |
| HERO_MAX | 40 | 16 to 60 | Hero AI count |
| MID_MAX | 400 | 200 to 600 | Mid AI count |
| BARK_RANGE | 18 m | 10 to 30 | Barks only near the player |
| BARK_CHANCE | 0.12 per hour | 0.05 to 0.3 | Ambient bark rate |
| BARK_GAP | 6 s | 3 to 15 | Gap between bubbles |
| CONV_MAX | 6 | 2 to 10 | Visible conversations |
| SOCIAL_GAIN | 4 per hour | 2 to 8 | Social need rise |
| SOCIAL_RESET | 25 | 15 to 40 | Reset after a chat |
| TALK_MAX_S | 90 | 30 to 180 | Longest player conversation before the schedule resumes |
| SHOP_DIST_HALF | 150 m | 80 to 300 | Distance where shop value is half |
| QUEUE_PATIENCE | 40 s | 20 to 90 | How long a shopper waits |
| MEM_SIZE | 6 | 4 to 10 | Memory entries per named NPC |
| MEM_FADE | 20 days | 10 to 40 | Memory fade |
| RUMOUR_HOP | 0.85 | 0.7 to 0.95 | Strength kept per hop |
| FAM_GAIN | 1, 2, 3 | Any | Familiarity gain for talk, gift, help |
| STUCK_TICKS | 20 | 10 to 60 | Stuck guard before reroute |
| SLOW_DAY_LINGER | 1.25 | 1.0 to 1.5 | Task time multiplier on a Slow Day |

## 15. Tests (extend the spec's test plan, section 13)

Headless in Node, as for the spec.

| Id | Test | Pass |
| --- | --- | --- |
| N1 | Schedule coverage: every class, template and hour has a row | No gaps, 24 hours per template |
| N2 | A standard builder, 3 days, no events | At site 08:00 to 17:00, prayer at 18:00, in bed by 23:00 for every person |
| N3 | Torrent day | Outdoor work stops within 1 hour, seers on the Tower, wardens at the rail, all at Temple 18:00 |
| N4 | Hunger trigger | Skip Social, go to bakery, work -20 percent after 2 hours |
| N5 | Determinism | Same seed and same events give the same slot hash for all 2,000 over 10 days, near or far |
| N6 | LOD parity | Move the camera away and back; positions of the same 100 people agree within 3 m |
| N7 | Coarse and fine agree | Stocks and bricks within 5 percent after 1 day (spec S11 extended) |
| N8 | Budget | 2,000 people, mean AI under 3 ms per tick, worst tick under 6 ms |
| N9 | Stuck guard | Block a stair mid route; the walker reroutes within 20 ticks and no one stays stuck over 60 s |
| N10 | Reservation | Two porters, one pile; only one reserves; stale reservation clears after 2 hours |
| N11 | Shopping | After payday, spend matches 10A.9 share and `ecCheck` stays conserved |
| N12 | Barks | Never more than 2 bubbles, no repeat within 10 minutes, none beyond 18 m |
| N13 | Memory | A gift raises `fam` once per hour at most; the next greeting changes; save and load keeps it |
| N14 | Roster check | Fails on a missing seed, clashing traits or unknown persona |
| N15 | Footpath link | Shop doors and the 17:00 payday route become tier 1 within 5 days of normal play |

## 16. Decisions and open points

Defaults the design uses (change any and the page follows):

- Schedule-spine utility AI rather than a full behaviour tree for the whole mind (section 0).
- Utility runs hourly only, at free slots (section 4.1).
- Named people get memory and rumours; the crowd gets one familiarity byte (section 11).
- No death, no violence, no refusal of basic service (spec D3).

Open questions for Forest:

- **Farm and quarry garb.** Should the townsfolk builder get farmer and quarrier looks now (S to M), or wait until the crowd is wired in? Default: add after the first wiring.
- **Households.** Do you want family units visible (children walking with parents, shared homes) in v1, or is a single person per home fine for now? Default: data only, no visible families until step K.
- **Player visibility of AI.** A small hover card on a person showing "going to the bakery, hungry" would make the AI readable (it already has `why`). Default: yes, as a debug option first, a player option later.

## 17. Hand-off notes for the game code thread

- Add the arrays in 3.4 beside the spec's SoA; do not add a second agent system.
- Replace the ad hoc job and state code in `base.html` step by step: first the compiled schedule and slot resolver (rank 1), then tasks (rank 2). The current `a.pn` and `a.own` stay.
- The bark director reuses `dlg.js` (`DFILE`, persona lines) and `dialogue.json` (`npcs`, `barks`, `react`). It adds anti-repeat and distance limits, nothing else.
- `a.npcSeed` must be saved; `OortNPC.forAgent(a, {lod})` takes the look class from the mapping in 10.1.
- Keep every number in the TUNING table so the debug panel can change it live.

## Change log

- 26 Nov 2026: v1.0 created by the NPC and AI specialist. First design page; not yet synced into the Simulation Core Spec tuning table (the spec thread owns that edit).
