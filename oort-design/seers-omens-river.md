> Version 1.0, 26 Nov 2026. Design only, nothing here edits the live game. Builds on the Game Design Document sections 3, 3A and 3B, the Omen Library v1.0, Cave Shrines, the Simulation Core Spec v1.2 (sections 4 and 10A.7) and Buildings and the Great Bazaar (Ripple Tomes). All numbers are tuning guesses (TG). Effort uses S, M, L.

## 0. Summary and recommendations

The river already decides the town's day (Sim Core 4). This spec makes the river **a game the player plays**, in four moves: read the water, learn what it says about tomorrow, tell the right people, sell what you saw. The player is never tricked. Reading well means noticing four signals. Reading badly means missing detail, never being lied to.

Recommendations, each one can be reversed in the data without code changes:

1. **Sixteen omens per flow step, 64 in all.** The Omen Library is already built that way (four yes/no signals give 16 patterns, one omen each), and the pattern is the clue that makes the system learnable. The 16 Content Bible omens (4 per step) stay as **Named Omens** for set pieces only (first reading, festivals, seer rituals). This settles Style Guide conflict 1.
2. **The signals are the forecast.** A signal reads "one band off" (N) more often when the river is about to change. Count the N signals and you can forecast without any text. Vivid readings simply say it in words.
3. **The sim is the only truth.** Omens never change the sim except a small, capped colour effect (section 3.4). The forecast line and every HUD number come straight from the sim.
4. **One reading, one telling.** After a reading the player tells one class (GDD 3B). Telling is the player's real choice and it trades off against coin (section 5.2).
5. **Readings earn modest coin.** A desk in the Tower posts fixed-price requests from lowland clients. Without the Court bonus the player earns about one porter wage a day, with it about two to three (section 6).
6. **Home is the gentle layer.** The divining pool gives a free daily verse. A Ripple Tome gives a hint that is right 70 percent of the time and is labelled "give or take a step" (section 8).

Decisions for Forest, with my defaults:

| # | Question | Default if no answer |
| --- | --- | --- |
| D1 | Court tell fee, Sim Core 10A.7 said 40 dr a day | **Decided by Forest, 26 Nov 2026: 25 dr.** Sim Core 10A.7 needs the same change |
| D2 | Do Named Omens (4 per step) replace pattern omens on scripted days | Yes, scripted days only. Effects copy the nearest pattern omen |
| D3 | Can a player skip the ritual after many readings (quick read gives Clear, not Vivid) | Yes, after 10 full readings, as an option in Settings |
| D4 | Tomes: can a hint be told to a class | No. Only a true reading (or the warden's warning) can be told |
| D5 | Seer rank gates (section 4.5) | Soft gates through Seers favour, no new currency |

## 1. The loop in one page

1. **Dawn.** The sim rolls each cave: today's step is yesterday's `next`, then rolls a new `next`, then a 4-signal pattern for today, then the omen from that pattern. The bell at the Gauge Pillar rings the town step (Murmur cave).
2. **The player reads.** At a cave they look at four signals. Each noticed signal fills one Clarity pip. Listening rings the bell. The omen card shows as much as Clarity allows.
3. **They learn.** The signals tell today's step and hint at tomorrow. A Vivid reading names tomorrow's step and flood or bounty outright.
4. **They tell.** One class acts on it at the next dawn (Workers, Scholars, Rulers and seers, Wardens, Merchants and artisans). The Court pays coin for a Vivid reading.
5. **They sell.** The Tower desk pays for readings of specific caves at set prices.
6. **The town shows it.** Windmill, fog, bakery queue, scaffold sway, a steward line at dawn, prices on the shop boards.
7. **Tomorrow's river rolls on.** The coin the town earns from the lowlands pays for building, which is the "ever-growing" loop.

## 2. The river and the Gauge Pillar

### 2.1 What each pillar shows

Every cave shrine has a Gauge Pillar with brass notches, a bell and a paddle wheel (Cave Shrines). The four signals are the pillar's four readouts.

| Signal | Where the player looks | Still | Steady | Swift | Torrent |
| --- | --- | --- | --- | --- | --- |
| Level (L) | Water against the brass notches | below notch 1 | notch 1 to 2 | notch 3 | at the brim |
| Speed (S) | Surface and paddle wheel | glassy | even ripples | visible chop | spray |
| Sound (So) | Listening, positional audio | hush | low toll | rush | roar |
| Light (Li) | Glow colour on walls | #9FB8D8 | #2FB5B0 | #33C8E8 | #EAFBFF |

A signal is **Y** when it reads as today's step and **N** when it reads one band off. N points up for Still and Steady, down for Swift and Torrent (Omen Library section 1).

### 2.2 How the signals are made (new rule, S)

Signals are rolled at dawn, after `next`, from the stream `omen.c`:

```javascript
function rollPattern(cave, rng, lastOmenId, floodToday) {
  const changing = cave.next !== cave.step;
  const pN = changing ? 0.50 : 0.20;        // TG: chance each signal reads off
  for (let tries = 0; tries < 4; tries++) {
    const pat = [0,1,2,3].map(() => rng() < pN ? 'N' : 'Y').join('');
    const id = OMEN_BY_PATTERN[cave.step][pat];
    if (id === lastOmenId) continue;                    // never twice in a row
    if (cave.step === 3 && !torrentAgrees(id, floodToday)) continue; // 4.3 below
    return pat;
  }
  return flipLastSignal(pat);                            // safety net
}
```

Why this works: an unsettled river disagrees with itself. The player can learn the pattern without ever being told.

**Rule of thumb the game teaches (probability tomorrow differs, given N signals noticed out of four, TG, checked with the Markov rows in Sim Core 4.2):**

| Today | 0 N | 1 N | 2 N | 3 N | 4 N |
| --- | --- | --- | --- | --- | --- |
| Still | 11% | 33% | 67% | 89% | 97% |
| Steady | 9% | 29% | 62% | 87% | 96% |
| Swift | 16% | 43% | 75% | 92% | 98% |
| Torrent | 22% | 53% | 82% | 95% | 99% |

The tell is good, not perfect. 0 N does not promise calm, and that is on purpose: a Vivid reading is worth buying because the tell can miss.

### 2.3 Where the Gauge Pillar sits in the town

- **Town step** is the Murmur cave's step. The plaza Gauge Pillar rings it at dawn (Silent, 1 toll, 2 tolls, rolling peal). This is free and public.
- **Other caves** have their own chains (Sim Core 4.2). They matter to the player for fees, shrine secrets, local closures and quests, not for the town's modifiers.
- **Dusk ease.** In the last three game hours the level eases toward `next`'s band (Sim Core 4.2). A patient player at dusk sees tomorrow in the water for free.

## 3. Omens: 16 per step

### 3.1 Recommendation: sixteen

| Option | For | Against |
| --- | --- | --- |
| 4 per step (Content Bible) | Easy to write and remember | Repeats within a week, no pattern to learn, the no-repeat rule bites every other day |
| **16 per step (Omen Library)** | Matches four binary signals exactly, learnable, rarely repeats, 64 distinct moods | More text, but it is already written |
| 20 per step | Style Guide mention only | No clean mapping to signals |

Sixteen it is. Each pattern maps to exactly one omen, so a Faint reader who noticed the right signals can guess the title.

### 3.2 Pattern to omen id

Within each step the id number follows this order (use as a constant):

```javascript
const PATTERN_ORDER = ['YYYY','NYYY','YNYY','YYNY','YYYN','NNYY','NYNY','NYYN',
                       'YNNY','YNYN','YYNN','NNNY','NNYN','NYNN','YNNN','NNNN'];
// OM-ST-01 is YYYY ... OM-ST-16 is NNNN. Same for OM-SD, OM-SW, OM-TR.
```

### 3.3 The Content Bible omens (Named Omens)

Keep all 16. They appear only on **scripted days**: the first reading in the tutorial, Tolling Highsun 3, and seer ritual dialogue (Dialogue: Seers draws "from that step's four omens"). The docs thread maps each Named Omen to its nearest pattern omen so its effects are known. Never play a Named Omen on a normal day.

### 3.4 What an omen does to the sim (small, capped, honest)

The Nudge column (H harvest, W weather, B build, M mood) in the Omen Library can lie if applied carelessly. The rules:

- **H and B are applied as variance, not as extra effect.** Day modifier = Sim Core 4.5 table value for the step, plus `clamp(nudge minus step mean, -5, +5)` percentage points. Step means are Still H -7.8, B -7.2; Steady H +0.9, B +5.0; Swift H +10.9, B +11.6; Torrent B -19.7. The average over a long run equals the table, so the economy does not move.
- **Torrent H is ignored.** The flood or bounty coin decides it. Torrent omens must agree with the coin (the roll above rejects patterns that do not). Flood coin allows omens with H at or below 0: TR-01, 02, 03, 04, 05, 06, 07, 09, 12, 13, 15, 16. Bounty allows H at or above 0: TR-03, 05, 07, 08, 10, 11, 13, 14, 15, 16.
- **W (weather word) is a weight.** Multiply the matching weather states by 3 in the Sim Core 4.4 table, then renormalise. Words map: mist to Mist, calm and fair to Clear, breeze to Breeze, wind to Wind, bright cloud to Clear, storm to Storm, spray to Rain. Forecasts say "likely", never "will".
- **M (mood) is tone.** It selects ambient barks and a mood tag. It never claims a fact about stocks or shortages.
- **Plain meanings are the seer's gloss.** Fiction rule: the verse is the river's, the meaning is the seer's best guess. Only the forecast line is a promise. Five meanings make a concrete claim the sim does not back; the docs thread should soften them or the build adds a hook: ST-07 (hoists idle), ST-10 (stone slow), TR-12 (bakery shut for days), TR-16 (gorge closed, true only on the rail), SW-03 (scaffold accident, true, keep).

## 4. Readings (the player at the cave)

### 4.1 Clarity pips

Four signals, one pip each (GDD 3A). Extra pips pre-fill a signal with a soft halo so the player can see which one:

| Source | Pips | Notes |
| --- | --- | --- |
| Notice a signal (look 0.8 s) | 1 each | The core skill |
| Scholars told yesterday | +1 free | Per cave, GDD 3B |
| Flow gauge DT-005 (notched rod) | +1 free on Level | Item Catalogue |
| Vivid reading lamp on Lowhollow calcite | tide table, see 4.3 | Cave Shrines secret 3 |
| Shrine gifts (Nerienne's glove, a lost lamp) | one Clear pip | Cave Shrines secrets |
| Silver Fish Grotto bonus | +1 at next reading | Cave Shrines secret 5 |

Pips never exceed 4. Free pips cannot be stacked on one signal.

### 4.2 What each Clarity shows

| Clarity | Card shows | New in this spec |
| --- | --- | --- |
| Faint (0 to 1) | Title and verse | The player still hears the bell, so they know today's step |
| Clear (2 to 3) | Verse and plain meaning | They have seen at least two raw signals, so they can count N themselves |
| Vivid (4) | All of it plus a **Forecast line** | Tomorrow's step, flood or bounty (Torrent only), likely weather |

The forecast line is built from `cave.next`, `flood.tomorrow` and the weather table with the omen weight. Example: "Tomorrow: Torrent. A bounty on the fields. Rain likely. The gorge rail will close."

### 4.3 The ritual (unchanged, tightened)

Hold E at the pillar, look at signals in any order, hold to listen for 3 seconds, the bell rings the step. 60 to 90 seconds. An offering goes in the bowl (1 dr or a river glass bead) and is the ritual's only cost.

### 4.4 Torrent gate

Torrent closes cave mouths to the careless (GDD 3A). A warden lets the player through only with a Clear or better reading from the day before. Because Vivid tells you Torrent is coming, the player can earn their own pass.

### 4.5 Seer rank (soft, D5)

| Rank | Seers favour | What opens |
| --- | --- | --- |
| Hearer | Stranger | Public bell, home pool |
| Reader | Known | Tower desk, Clear readings sell |
| Gauge-keeper | Trusted | Ring the bell (public telling, see 6.2), desk fees +10 percent, shrine visits with a seer |
| Roll-seer | Trusted plus 20 Vivid readings | Their name on the Seers' Roll, a seer shares a reading with you at the Shrine room (Home Customization) |

Ranks cost nothing and nothing is taken away. Favour moves by quests and tellings already in the game.

## 5. Consequences: weather, prices, events

### 5.1 What the river does by itself (Sim Core 4.5, restated)

Harvest, windmill, build pace, quarry output, scaffold accident chance and mood are already specified by step with a 0.60, 0.25, 0.15 drift. This spec adds nothing to those except the capped omen variance in 3.4.

### 5.2 Telling (GDD 3B, made concrete)

| Class told | Effect at next dawn | Cost or catch |
| --- | --- | --- |
| Workers | Torrent exposed-work penalty from x0.75 to x0.875, no scaffold accident | Replaces the Court tell that day |
| Scholars | +1 free pip on that cave, one day | Pays nothing |
| Rulers and seers | Court fee (COURT_TELL_FEE, 25 dr, D1). After Swift or Torrent, a tower commission joins the queue (Sim Core 6) | Once a day |
| Wardens | Close or open cave mouths and the gorge rail a day early | Needs a Clear or better reading |
| Merchants and artisans | They stock up. After Still they discount bread, after Torrent lamp oil rises (5.3) | A merchant remembers who told them |

Only a **true reading or the warden's dusk warning** can be told. A Tome hint cannot (D4). This keeps fairness: the player can never mislead a class by accident.

Ignoring a Torrent: if no one is told and no warden warning ran, the visible damage in GDD 3B happens. The warden's dusk warning (Sim Core 4.3) means the town is never blindsided without the player.

### 5.3 Prices (new hooks, S, TG)

Shop boards show a small arrow and a line from the steward. Index values multiply the 10A.5 base price.

| Trigger | Bread | Lamp oil | Lasts |
| --- | --- | --- | --- |
| Flood Torrent | x1.08 each day, cap x1.32 (Sim Core coarse check) | x1.2 | Bread 3 days after the harvest roll |
| Bounty Torrent | x0.94 each day, floor x0.85 | x1.2 | 3 days |
| Still day | x0.95 next day (merchants discount, GDD 3B) | x1.0 | 1 day |
| Swift day | x1.0 | x1.0 | A mule train joins the Cliff Gate (flavour, no effect) |

The player sees the arrow before the price moves, because a Vivid reading's forecast also lists "Bread: dearer in two days" when a flood is rolled.

### 5.4 Events (hooks into Content: Town Events)

| Trigger | Event | Effect (TG) |
| --- | --- | --- |
| 3 Still days in a row | **Slow Day** | Market tithe -10 percent, scholars hold a lecture |
| 2 Swift or Torrent days in a row | **Reading windfall** | Desk fees x1.25 for the next day |
| Torrent day 2 or later | **Torrent levy** | Crown asks 1 dr a head from stations 3 and above |
| 5 days with at least one Vivid reading by anyone | **Seers' Fair** (cosmetic) | Barks and a brass-band cue |

## 6. Selling readings to the lowlands

Anchored to Sim Core 10A.7, valve 1.

### 6.1 The Tower desk (new, M)

A Clerk behind the Tower desk posts up to **3 requests** a day, each for a **different cave the player has visited**. A request shows the cave, the minimum Clarity, and the fixed price. No haggling, no hidden modifiers.

```
fee = DESK_BASE(6) x clarityMult x flowFactor
clarityMult: Faint 0.5, Clear 1.0, Vivid 2.0
flowFactor:  Still 0.6, Steady 1.0, Swift 1.4, Torrent 1.6   (the cave's step, same as 10A.7)
```

So a Vivid Steady reading pays 12 dr, a Clear Swift reading about 8 dr. A reading can fill one request per cave per day. The posted fee is exactly what the player is paid. The lowland client pays the desk a little more, and the difference goes to the Seers' chest, so coin circulates.

### 6.2 Other pay

- **Court tell:** 25 dr, once a day, for a Vivid reading told to the Court (10A.7, see D1).
- **Public telling by bell** (Gauge-keeper): free, but moves Wardens' and Workers' favour.
- **Pilgrims** and town fees are unchanged.

### 6.3 Keeping it small (balance)

- A porter earns 6 dr, a seer 14 dr plus a 30 percent share of fees. A full week of play in the worked example earns the player 102 dr, 52 dr without the Court tell.
- Daily cap: 3 desk requests plus 1 Court tell. At the very most 36 to 50 dr plus 25, but that needs three Vivid caves.
- Sinks: offering 1 dr a reading, rope hire 2 dr for deep caves, lamp oil for the reading lamp 1 dr a night.
- The player's coin never touches M\_STAR checks (45,000 dr in circulation at 300 people).

### 6.4 The reputation lever (S)

Each week count distinct caves read at Clear or better by anyone. If the count is at least 5, **FEE\_BASE rises 2 percent**, up to +10 percent. It drops 2 percent a week below 3. This is the only way the player moves the town's fee income, so the loop reads: read widely, the lowlands trust Oort, builds speed up a little.

## 7. The home: pool, Tomes and extensions

- **Divining pool (HOUSE\_13).** Free daily verse and meaning from `town.step` (the four existing flow lines). It never forecasts. Pool plates (Home Customization) re-skin only.
- **Ripple Tome (ST33, T3 to T5).** Shows a hint for tomorrow once a day at home. The tome is bound to one cave at the Tome Bindery. The hint is a step plus a faded neighbour: it is **always within one step, and exactly right 70 percent of the time (T3), 80 (T4), 90 (T5)** (TG, matches the approved 70). T5 also shows the likely weather word. Labelled "give or take a step" on screen, always.

```javascript
function tomeHint(truth, accuracy, rng) {       // truth is cave.next, 0 to 3
  if (rng() < accuracy) return truth;
  const off = rng() < 0.5 ? -1 : 1;
  const g = truth + off;
  return g < 0 || g > 3 ? truth - off : g;        // never leaves the band
}
```

- **Cellar listening well** shows the step in sound. **Study** copies an omen tablet into the Archive (DT-011). **Shrine** shows the day's step and lets a seer read with you. All three unlock from Home Customization and change no numbers here.

## 8. Fair and understandable

1. **Truth.** Anything marked Forecast comes from the sim. The verse and gloss are interpretation and are labelled so.
2. **No random punishment.** The player is never hurt by a coin flip they could not see. The worst a Tome can do is nudge a personal choice, and the card says "give or take".
3. **Always learnable.** The Seers' Book (journal) records each reading as pattern, omen and what happened next, and shows the table in 2.2 once the player has seen 10 readings.
4. **Always a free path.** The public bell and the pool are free, so the player is never blind.
5. **Colour is never the only cue.** Every signal has a sound or shape. Settings can raise brass notch contrast and subtitle the roar (Design: Accessibility and Settings).
6. **No grind.** Quick read after 10 full readings gives Clear (D3). Desk requests never expire in a way that costs the player coin.
7. **Mercy.** A missed Torrent window is reported by the steward the next dawn with the exact reading that would have helped. The first one in a save is forgiven (no damage).

## 9. UI hooks

New ids follow the UI and Tutorial Text page (HUD\_FLOW and HUD\_CLARITY exist).

| Id | What | Data |
| --- | --- | --- |
| HUD\_FLOW | River: {flow} | `town.step` |
| HUD\_CLARITY | Pip row on the cave card | pips 0 to 4 |
| HUD\_FORECAST (new) | One line under the flow, only after a Vivid reading today | forecast object (section 10.4) |
| HUD\_PRICEBOARD (new) | Bread and lamp oil arrows on shop boards | price index per good |
| CARD\_OMEN (new) | Title, verse, gloss, Forecast line, pip row, "Tell someone" button | reading record |
| CARD\_TELL (new) | The five class buttons with their effect, greyed when not available | `canTell(class)` |
| JOURNAL\_SEERS\_BOOK (new) | List of readings, pattern, what happened next | `readings[]` |
| TOWER\_DESK (new) | The three requests, one button per request | `desk.requests[]` |
| TOME\_PANEL (new) | Hint with faded neighbour step | `tomeHint` |
| STEWARD\_DAWN (new) | A one-line dawn message | event id |

Sim to UI events (names for the worker): `flow.dawn`, `flow.forecast.ready`, `reading.done`, `tell.done`, `desk.posted`, `desk.sold`, `price.changed`, `event.fired`, `rank.up`. Barks trigger on `flow.still`, `flow.swift`, `flow.torrent` as already in Dialogue: Seers.

## 10. Data format

### 10.1 omens.json (64 rows, ordered by the pattern order above)

```json
{ "id": "OM-SW-04", "step": 2, "pattern": "YYNY",
  "title": "Unlatched Door",
  "verse": "Fast water rattles every unlatched door.",
  "gloss": "An opportunity with a price.",
  "nudge": { "h": 15, "w": ["wind"], "b": 10, "m": "merchants bargain" },
  "named": false }
```

The build derives `hDelta` and `bDelta` at load from the step means in 3.4 and clamps to plus or minus 5.

### 10.2 cave day state (extends Sim Core 4.1)

```json
{ "cave": "plc_cave_01", "day": 1042, "step": 1, "next": 1,
  "pattern": "NYYY", "omenId": "OM-SD-02", "flood": null }
```

### 10.3 reading record

```json
{ "cave": "plc_cave_01", "day": 1042, "pips": 3, "noticed": ["L","So","Li"],
  "step": 1, "omenId": "OM-SD-02", "clarity": "clear",
  "told": "scholars", "sold": { "requestId": "D1042-1", "dr": 6 } }
```

### 10.4 forecast, desk request, tome

```json
{ "forecast": { "cave":"plc_cave_01", "tomorrow":"swift", "flood":null,
                "weather":["wind","clear"], "price":{"bread":1.0} } }
{ "desk": { "day":1042, "requests":[
   { "id":"D1042-1", "cave":"plc_cave_01", "minClarity":"clear", "fee":6, "open":true } ] } }
{ "tome": { "item":"ST33", "tier":3, "cave":"plc_cave_01", "accuracy":0.70 } }
```

### 10.5 save fields

`seer: { rank, vividCount, readings[], lastPatternByCave{}, tellToday, courtPaidToday, deskDay }`, `feeBaseBonus` (0 to 0.10), `tutorial: { firstReadingDone }`. All derive from the seeded stream `omen.c`, so replays are exact.

## 11. Worked example: one week (Murmur and Lowhollow, 300 people, rank Reader)

Steps and patterns were rolled with the rules above (seeded, so repeatable). Build pace is the town's drifted modifier, with the omen variance of 3.4 applied.

| Day | Murmur step, omen (pattern) | What the player does | Town result | Coin |
| --- | --- | --- | --- | --- |
| Mon | Steady, Half Notch Up (NYYY) | Reads pool at home. Murmur at Clear (Level and Sound). Tells Scholars. Lowhollow shows 3 N (NNYN, Brighter Teal): "it will go Still". Sells Clear to the desk | Build x1.05, fair weather | +6 desk, -2 offerings |
| Tue | Steady, Honest Weights (YYYY) | Scholars' free pip makes Vivid. Forecast: "Tomorrow: Swift, wind likely." Tells the Court. Lowhollow is Still (as predicted) | Build x1.05. Nothing wrong with 0 N: the signals missed the change, only Vivid caught it | +25 Court, -1 |
| Wed | Swift, Unlatched Door (YYNY) | Clear at Murmur. Evening: Tome says Swift, right. Sells Lowhollow Clear | Build x1.10, windmill fast | +6, -2 |
| Thu | Swift, Cyan Noon (YYYN) | Vivid at Murmur: "Tomorrow: Torrent, bounty, rain likely, rail closes." Tells **Workers** instead of the Court. Warden dusk warning sounds. Lowhollow Vivid sells | Build x1.15 | +12, -2 |
| Fri | Torrent, Sharp Shower on the Fields (YNYN) | Warden lets the player pass (Clear from yesterday). Murmur Vivid, sells to desk (Torrent factor 1.6). Tells the Court | Exposed work x0.92 (told) against x0.80 (untold). Bounty: harvest +30 percent, bread x0.94 | +19 desk, +25 Court, -1 |
| Sat | Swift, Almost Over the Notch (NYYY) | Murmur Clear (Swift 1.4), Lowhollow Clear. Evening Tome says Swift but tomorrow is Steady, off by one | Build x1.09 | +8 and +6, -2 |
| Sun | Steady, Second Rope Slack (NYNY) | Lowhollow Clear. Reads pool | Build x1.02 | +6, -1 |

Week total: **+102 dr** (52 dr if the Court tell is dropped). On Thursday the player gave up the Court's 25 dr to protect the workers' Friday, which is the intended trade. On Tuesday the 0 N signals gave no warning, which shows why Vivid is worth earning.

## 12. Tuning table

| Name | Value (TG) | Where |
| --- | --- | --- |
| pN changing, pN same | 0.50, 0.20 | 2.2 |
| Omen variance clamp | plus or minus 5 pts | 3.4 |
| Weather weight for omen word | x3 | 3.4 |
| DESK\_BASE and clarityMult | 6; 0.5, 1, 2 | 6.1 |
| Gauge-keeper fee bonus | +10 percent | 4.5 |
| Requests per day | 3 | 6.1 |
| COURT\_TELL\_FEE | 25 (Forest, 26 Nov 2026) | 6.2 |
| Tome accuracy T3, T4, T5 | 0.70, 0.80, 0.90 | 7 |
| FEE\_BASE bonus | plus or minus 2 percent a week, cap +10 | 6.4 |
| Quick read unlock | 10 full readings | 8 |

## 13. Tests (for the sim harness)

1. Same seed, same patterns, omens and desk across runs.
2. An omen never repeats back to back in the same cave over 10,000 days.
3. Torrent omens always agree with the flood coin.
4. N-count calibration: P(next differs) within 3 points of the table in 2.2 over 100,000 days.
5. A Vivid forecast equals the next day's real step, every time.
6. Tome hints: within one step always, exact 70 percent over 100,000 hints.
7. Omen variance averages to zero per step, so long-run build pace is unchanged.
8. Desk and Court income never exceed the daily cap, and coin never goes negative.
9. Total player reading income across a 60-day soak stays under 4 dr per hour of real play on average (a watch, not a gate).
10. No Torrent day passes without a warden warning the dusk before.

## 14. Build order and effort

| Rank | Piece | Effort |
| --- | --- | --- |
| 1 | omens.json plus pattern roll, no-repeat, flood agreement (sim) | S |
| 2 | Reading card with pips, Forecast line from the sim, journal | M |
| 3 | Steward dawn line and bell tie to `town.step` | S |
| 4 | Telling (five classes) and next-dawn effects | M |
| 5 | Omen variance and weather weight into the sim | S |
| 6 | Torrent gate and warden warning | S |
| 7 | Tower desk and fees, offering sink | M |
| 8 | Price hooks and event hooks | S |
| 9 | Ripple Tome item and home panel | S |
| 10 | Seer rank, quick read, FEE\_BASE reputation | M |

Total about L. Ranks 1 to 4 give a playable loop. Everything after adds income, depth and polish.

## 15. Notes for the docs thread

- Omen Library: add the `named` flag, the two flood lists in 3.4, and the five glosses to soften. Content Bible section 2 and the Style Guide: record that 16 per step is the rule and the 16 Content Bible omens are Named Omens.
- Sim Core: add `omen.pattern` and `omen.id` to 4.1, replace "weighted" in 4.3 with the pattern roll, add the weather weight in 4.4, add the price and event hooks, and note D1 for 10A.7.
- Item Catalogue: Ripple Tome tiers T3 to T5 with accuracy.
- UI and Tutorial Text: the new ids in section 9.

## 16. Change log

- 26 Nov 2026: v1.0 first pass.
