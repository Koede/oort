### 16.2b Foundational buildings: a chance on every new building

Forest's rule: other foundational, functional buildings are built progressively. Every new building has a chance of being one of them, and when one is completed it unlocks new functionality for the city and its residents. The conditions in the table of 16.2 are the **eligibility** conditions: they say when a building can appear. This section says how it actually arrives.

| Foundational building | Eligible when (state, TG) | Unlocks for the city | What residents get |
| --- | --- | --- | --- |
| Sawpit | Beam stock under 10 | Beams from logs, carpenters, timber buildings | Sawyer and carpenter jobs |
| Quarry | Dressed stone under 40 and the ledge cannot keep up | Big stone, taller and larger buildings | Quarrier jobs, stone for the mason |
| Windmill and second field | Population above 90 percent of what bread feeds | Flour, more bread, larger population cap | Miller and farmer jobs, less hunger |
| Blacksmith | At least 3 builders and population 40 or more | Tools: builders work about 10 percent faster, repairs, ironwork on gates and lifts | A smith arrives, smith quests, tool trade |
| Artificer's workshop | A blacksmith, one seer, population 120 or more | Windlasses, lift towers, gauge and armillary parts, the engineering for aqueducts (section 13) | Artificer jobs, instrument shop |
| Granary | Population 60 or more and a bread shortfall seen twice | Bread reserve that blunts bad harvests | Fewer hungry days |
| Market Ring (Bazaar circle) | Four workshops or shops, 100 people, the mill working, the Green road at tier 2 | Shops, stalls, coin trade (spec 10A) | Merchants arrive, prices, haggling |
| Seers' tower | A gauge, one seer, reading income | River readings for sale, forecasts a day ahead | Seer jobs, omens in town |
| Archive and college | Population 150 or more and a seers' tower | Scholars, codex, faster learning of trades | Scholar jobs, lectures |
| Wardens' hall | Population 100 or more and a market | Watch, night lanterns, Torrent closures managed | Warden jobs, safer streets |
| Court | Three villas and a working market | Crown road, tithe and laws, Crown Chest funds | Court officers, festivals |
| Great Diviner Tower | Tower Fund full, Court, enough people | The Tower and the largest readings | The city's crown, new quests |

The names come from the existing design and game. The blacksmith and artificer rows need checking against the smith and artificer content already written.

**How the chance works** (all TG):

1. A site is about to start. If at least one foundational building is eligible, roll.
2. The chance is `p = min(1, 6% + 5% × n)`, where `n` is the number of ordinary buildings started since the last foundational one, counting only while something was eligible. Nothing eligible means no roll and no counting.
3. On success, choose one eligible building at random, weighted by how badly it is needed (shortage size times how long it has waited). Reset `n` to 0.
4. **Pity cap:** at `n = 16` the roll is forced to succeed. A prototype of this rule over 20,000 runs gave on average 5.1 ordinary buildings between foundational ones, with the 5th to 95th percentile at 1 to 10 and a longest gap of 16.
5. **Stall guard:** if a needed producer has been missing for 8 days, the building is forced at once and ignores the chance (16.2).
6. A foundational site follows the same siting rules as any other (16.3 to 16.6), in its natural district, and takes the next free builder slot.
7. All rolls use the named seeded stream `foundational`, so the same seed gives the same city and a different seed gives a different order.

No day number appears anywhere. Eligibility comes from city state, and luck decides the moment.

**What the player and residents see** when one is completed:

- The builders ring a bell and a short "New in town" card names the building and says in plain words what changed ("Builders work about 10 percent faster"). It never blocks play.
- A journal entry and a map marker are added.
- The change shows at once: the smithy smokes, the sawpit buzzes, the mill sails turn, lanterns are lit that dusk.
- Residents bark about it for three game days, take new jobs, and new arrivals walk in over the next 5 to 15 days.
- If two complete on the same day, their cards queue. The function still switches on at once. In the opening game the Tutorial and Onboarding pacing (one new system per 3 days) only affects how cards are shown, not when the building works.

**Tests** (add to 16.9): the gap between foundational buildings has mean 4 to 6 and never exceeds 16; none appears before its eligibility holds; the same seed gives the same sequence; no seed leaves an eligible building waiting past 16 ordinary buildings; the order differs between seeds.

