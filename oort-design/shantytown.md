# Tidewrack: the cove shantytown and dock (design v0.1)

> 26 Nov 2026. Design only. Forest's ask: "a dock/shantytown down there with some merchants and an unofficial brothel". Every number is a tuning guess (TG). Tone and Court handling are on decision cards; this page builds on the recommended options (warm, rough, a little roguish; the wardens look away for a fee) and says where a different answer would change things.
> Reads with: fishing.md (Fishers' Quay, cove at x=0, z 12..22, sea y=-12, pad y=-11, Cove Stair, Cliff Hoist), the terrain spec v1.2 section 6.4, 16.2b (foundational roll), econ/REPORT.md, narrative-and-quests.md.

## 0. Summary

- **Name.** Locals call it **Tidewrack**: the shacks that wash up along the cove foot beside the Fishers' Quay. The Court's maps do not show it.
- **Where.** A boardwalk and stilt-house strip along the sea cliff foot either side of the Quay landing: west run x -30..-8, east run x +12.6..+31 (joins the Cliff Hoist foot landing), z 9..21, floors at y -10.4 (1.6 m over the sea at -12), so the tide never reaches them. The Quay pad (x -7..7, y -11) and its pier stay official. Tidewrack grows around them, never on the pad.
- **Reached by.** The Cove Stair (36 steps, lands at the pad), the Cliff Hoist (baskets and, for a coin, passengers), and the river-access path the "river access" thread is building (a rope-and-plank walk along the cliff foot from the east, so Tidewrack has a back door the wardens do not watch).
- **How it grows.** Informal. Outside the town's building roll and outside 16.2b: nobody votes for a shanty. Plots are driven by state, never by a day number (section 2).
- **Who.** Fishers who did not get Quay jobs, boat-less hands, smugglers, off-book traders, travelling merchants who want no tithe, a ferryman, a net-mender, children who run messages (as errand-runners and gulls-chasers only, never in the brothel or its trade), and the household of the Lantern.
- **The unofficial brothel.** "The Red Lantern", a lantern-lit house of ill repute the town does not acknowledge. Implied only: a building with a red lantern, patrons who come and go after dark, a madam with worldly talk. Section 6 holds the content rules.
- **Economy.** A shadow market beside the official one: cheaper goods, no tithe, small risk. It takes some trade from the Market Ring and the Quay, pays a small "dock fee" to the Court's quiet purse (or does not, per the card), and feeds the player a few unusual goods and quests (section 5).

## 1. Placement and shape

```
         Promenade gate (0,4)           Cliff Hoist (+10, 8)
 y 0  ===============+==================+=========================
                    |  Cove Stair (36 steps, A west, B east, C south)
 cliff face         |
 y -11   W run  ----[ Quay pad x -7..7, z 12..22 ]----  E run
        x -30..-8   |  pier to z 34                    x 8..28
        stilts, boardwalk w 1.6 m, ladders, rope lines
 sea y -12
```

- **Spine.** A boardwalk at y -10.4 along the cliff foot on each side of the pad, 1.6 m wide, joined to the Quay slab by two ramps. Side lanes (planks, 1.2 m) run out over the water to individual stilt shacks. Everything is wood, rope, tarred canvas and salvaged stone.
- **Plots.** 18 plot slots (10 west, 8 east), each 3 to 5 m wide, picked from a seeded stream `shanty.plots`. The order they fill is not left to right: each new shack picks the free slot with the best score (nearest the pad and the stair, near water, near an existing neighbour, far from the Quay's pier swing).
- **Floating bits.** One moored hulk (an old lugger turned shop), a drying-rack row, a net pile and a lantern line between posts. Reuse the shareable kit where it fits: BOAT, SKIFF, NET_RACK, NET_PILE, DRYING_RACKS, FISH_STALL, BASKET, SCAFFOLD, PIER, QUAY_SLAB (oort-assets/models/dist/oort-models.js).
- **Light.** Warm lantern line at night. The brothel's lantern is red and the only red in the cove.
- **Never blocks.** The Quay pad, the stair landing and the hoist are kept clear by a 3 m exclusion strip. The terrain thread's water meshes (pond and river-bed thread) are untouched; Tidewrack only reads the sea level.

## 2. Growth: no day numbers

Tidewrack is a small state machine driven by what the city reports through `SHANTY.setContext`. Nothing reads the date.

| Input | From | Meaning |
| --- | --- | --- |
| `pop` | agents count | People in the city |
| `quay` | Fishers' Quay stands | Boats and cargo reach the cove |
| `trade` | Market Ring stalls, Bazaar opened | Official trade is worth dodging |
| `tithe` | Crown tithe rate and Chest need | Pressure to avoid duties |
| `wardenLax` | warden count per head, patrol hours | Fewer wardens, more shanties |
| `stairTier` | Cove Stair, footpath wear to the cove | Foot traffic down the cliff |

**Shanty pressure** `P = 0.3*min(1, pop/200) + 0.25*quay + 0.2*min(1, trade) + 0.15*min(1, tithe) + 0.1*wardenLax` (TG), clipped 0..1.

- **Before the Quay stands** there is nothing but a lone net-mender's lean-to on a plot, if pop is 60 or more (P under .3).
- At each **dawn** the module rolls once with `rng('shanty.dawn')`: `p = clamp(P^2 * 0.45, 0, 0.35)`. On success one shack is built (a three-step ghost frame, a day for each, built by the residents themselves, no Crown workers, no brick). A stall guard of 10 dawns with `P >= .5` forces one.
- **Type of shack** is picked by weights from what is missing and who has arrived: a seeded draw from `shanty.type`. Ids: S1 lean-to (home), S2 stilt shack (home), S3 net and rope shack, S4 smugglers' store, S5 fence's stall (buys, no questions), S6 tavern shed, S7 ferryman's shed, S8 curio table, S9 travelling merchant's wagon-boat, S10 the Lantern (once, see 6), S11 charm-seller (seers' fakes).
- **The Lantern** may only appear when pop >= 150, at least 6 shacks stand and the quay has stood a while (a state test: 10 completed landings). Its chance per eligible dawn is 12% (TG), forced when 14 shacks stand and no Lantern exists. One per city.
- **Decay.** Storms (the omen and weather feed) can wash a lean-to away; it rebuilds in one to three dawns. Raids (if the Court card picks that) close stalls for a few days.
- **Seeded variation.** Plot order, shack types, colours, signs and who lives in each come from `shanty.*` streams off the world seed, so every game's Tidewrack is different.

## 3. Who lives there

| Id | Person | What they do | Where in the day |
| --- | --- | --- | --- |
| TW-01 | **Pell Ottersby**, ferryman | Rows people across the cove and to the river-mouth steps for 1 shell | Dawn to dusk at the boat steps |
| TW-02 | **Madam Ysolde Marrow** | Keeps the Red Lantern, trades in news and favours | Afternoon to late night |
| TW-03 | **Dunmow the Fence** | Buys and sells goods with no questions | Mornings and evenings |
| TW-04 | **Old Sprat**, net-mender | Gossip, folk forecasts (also the first shack) | All day |
| TW-05 | **Corvin Tallow**, smuggler skipper | Off-book cargo, favours for coin or silence | Night, boat in the cove |
| TW-06 | **Sister Wen**, charm-seller | Fake seer trinkets, an accidental truth now and then | Noon |
| TW-07 | **Tick**, message-runner (a teenager, 15, runs errands only) | Carries notes between shacks, the stair and the Market | Daytime |

Seeded extras (3 to 8 townsfolk) live in the shacks as home slots with the usual routine system. Names for extras come from the existing name pool.

## 4. Merchants

Shacks S3 to S9 give a seeded list of **shadow stalls** (1 to 3 goods each). Prices are 70 to 90% of official ones; goods carry no tithe and no Court seal. Stocks are small and change each dawn.

| Trade | Goods (examples) | Edge |
| --- | --- | --- |
| Smuggler's store | Salt-free spirits, foreign tea, pepper, unsealed cloth | Cheaper luxuries, light risk of confiscation |
| Fence | Second-hand tools, salvaged fittings, lost-and-found items | Sells the player's looted/odd items without questions, pays 60% |
| Travelling merchant | Seeds, seasonal rarities, one-off recipes | Stays 3 to 6 days then leaves (seeded stay), a different one comes |
| Net and rope | Rope, nets, fishing tackle | Undercuts the Quay roper |
| Curio table | Shells, trinkets, maps of the river | Cheap flavour items and a map hint |
| Charm-seller | Fake omen charms | Funny dialogue; one in twenty reads true |
| Tavern shed | Cheap fish stew, rough cider | Warmth and rumours; night-time crowd |

The **dock** is the Quay pad, official; Tidewrack's unofficial landing is a second pair of mooring posts at the east run's end, used by Corvin's boat after dusk.

## 5. Effects

**Economy** (numbers are TG; use econ_sim after adoption).
- Shadow trade takes a fraction `s = 0.04 * P` of the Market Ring's retail volume (about 4 percent at full pressure), mostly luxuries and rope or tackle, never bread or grain.
- Lost tithe: `tithe * s`, a few drips a day, shown in the ledger as "dock leakage".
- With the Court card on "look away for a fee": a dock fee of 1 dr per shack per dawn goes to the Court's quiet purse, which cannot be spent on payroll (it pays for the wardens' "winter bonus" and the Queen's small luxuries). If the player does nothing, the fee stays small and the leak is a visible, harmless line in the ledger.
- Sensible cap: the shadow share never takes the Market Ring below its stall counts. It cannot cause a food shortage.

**Court and wardens** (per decision card; default "look away for a fee").
- Wardens patrol the pad and the stair, and stop at the boardwalk's start. One warden (seeded) is the "friendly sergeant" the madam pays.
- The player may **expose** it (to the Queen or the Steward): raid for 3 days, stalls close, goods confiscated, the dock fee ends, reputation with the shacks drops and Tidewrack rebuilds slower. Or **protect** it (take the fee themselves). Or **tax** it formally by registering stalls (stalls then pay a small licence and move onto the Quay roll).
- Raids never remove homes or people, never harm anyone on screen.

**The Fishers' Quay.** The Quay is the official landing and keeps its fish tithe. Tidewrack takes the odd catch off the books (a small share, 3% of landings, TG) and sells it from the net shed and the tavern shed. Quay fishers without jobs drift to Tidewrack, so the pressure feeds both ways: a good Quay lowers `P` slightly (less idle labour), a bad season raises it.

**Skies and sea.** Lantern lines, gull flocks on the net racks and smoke from the tavern shed.

## 6. The Red Lantern (content rules)

**What it is.** A tall stilt house at the end of the west run with a red paper lantern on a pole, a curtained door, a brass bell, a few chairs on a deck. The town says it is "Marrow's boarding house". Everyone knows. It is a place for company, music, cards, gossip and favours. That is all that is ever shown.

**Hard rules for this module and everything that touches it.**
1. No nudity. No sexual acts. No explicit sexual content or sexual dialogue.
2. No one is shown coerced, trafficked, threatened or harmed. Everyone shown is an adult with their own choices and the right to leave.
3. No minors, ever, near it or in its trade. Tick and other young characters never enter the Lantern, never speak of it beyond "not for me", and the game keeps them away (a hard door check by age flag).
4. Implied, not shown: lamps in the upper windows, patrons arriving at night and leaving before dawn, laughter and a lute, the madam's tact.
5. The madam's dialogue is worldly and warm, never lewd. Jokes stay about money, gossip, hats and bad manners.

**Patrons.** After dusk (19:00 to 03:00) 1 to 4 patrons walk in and out: seeded townsfolk, travelling merchants and some Court clerks in cloaks. They keep their heads down, a few wave. The player can see them but cannot follow inside (door closed; the madam speaks on the deck).

**Madam Ysolde Marrow (TW-02).** Tall, rings on three fingers, a ledger she never lets anyone read. Voice: dry, unhurried, polite as a closed door.

Sample lines (data in oort-game/modules/shantytown.js `SHANTY_DLG`):
- First meeting: "You look lost, dear. The Quay is that way, the stair is behind you, and everything between is mine to mind. What can I do for you?"
- About the wardens: "Sergeant Hale takes his tea here every sixth day. He sees a great many things from my window. He remembers very few of them."
- Rumour sale (5 dr): she sells one true rumour about the city, a hint at the seers' omens or a shortage.
- Decline: "I run a house for people with long evenings. I do not run a confessional. Ask the seers."

**Quests** (all state-gated, none timed by day).
- **Q-TW1, A Quiet Word (rumours).** The madam wants a rumour checked at the Market Ring (a stall owner is shorting coin); bring back a name. Reward: 40 dr and a favour token.
- **Q-TW2, Protection money.** A rough crew from upriver (named hands who sneak onto the boardwalk) is leaning on shacks for "protection". The player can talk them down, pay them off from the Chest or bring the wardens, whichever the player chooses. Outcome moves Tidewrack's trust and the dock fee.
- **Q-TW3, Looking the other way.** The madam asks the player to speak to the Steward so the wardens keep not seeing her. Options: lie, tell the truth, or ask for the Court's licence (Tidewrack goes official, fees up, raids off).
- **Q-TW4, The Boat in the Fog.** Corvin's skipper has cargo that includes a seer's lost book. Bring it back to the Seers (reward) or sell it to the Fence (cash). Ties to the omens page.
- **Q-TW5, Lamp oil.** A storm eats a lean-to and the shacks need lamp oil and planks: a small build-help quest; the reward is the cheapest ferry rides and a free rumour a day.

**Coordination with the Court (the decision card).** "Look away for a fee" is the default. If Forest picks "raided now and then" the module's `raid()` event fires seeded on state (the Court's patience and the dock's visibility), and the madam gives a "we know the weather" warning.

## 7. Tone

Warm and rough, a little roguish. Dry jokes. People are practical, not victims. The trouble is petty: fees, rumours, favours, one stolen book. Nobody is in danger on screen. Swap in a harder or sillier mood by changing the dialogue file only; the model does not change.

## 8. Models

- **Shareable build.** Procedural: the module builds boxes and planks. It can use the CC0 kit props (barrel, crate, lantern) where the game's loader allows.
- **Private build.** Pack models: oort-assets/private-pack/index.json (props, characters, village kits), plus cc0/index.json. A `SHANTY.skin` table maps shack parts to pack ids; if a id is missing the procedural part stays. Forest's rule: enterable buildings use his furniture and props (home interior slots for the Lantern and the tavern shed, later).
- **Characters.** Townsfolk use the character builder. Wardens stay Hoplite Chan.

## 9. Build order

1. S1 plot grid, boardwalk, ramps (module, procedural). Done in `shantytown.js` v0.1.
2. S2 growth roll and shack types (module). Done.
3. S3 the Red Lantern building and patron figures (module). Done.
4. S4 dialogue and quest data (module). Data done, wiring to dlg and qst is for the core thread.
5. S5 economy hooks: shadow stalls, dock fee, leakage (econ thread).
6. S6 pack skin and furniture slots (private build).
7. S7 raid and expose/protect/tax flows (after the Court card).
8. S8 tests: plot picking, growth without day triggers, no overlap with the pad, save and load.

## 10. Open

- Tone and Court handling cards (decision cards posted).
- Name of the shantytown and the madam (placeholders).
- Whether the brothel's interior is ever enterable (recommend no; the deck only).
- Raids: on or off.
