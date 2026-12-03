> Version 1.0, 26 Nov 2026. Design only, no game code. Covers the first 30 minutes of the hamlet start, contextual hints, the complexity ramp, the quest log next-step line, the first-time overlay and the returning-player recap. Read with Design: Quality of Life and Synergy (QoL, features 7, 9, 10, 11, 15), Design: Simulation Core Spec v1.2 (SCS, section 10A for money), Dialogue: Selvari (OPEN-S1 to S5, TOUR), Interactions: Prompts and Quests, Design: Buildings and the Great Bazaar, Design: Blacksmith and Resource Sites and Design: Footpaths. Every number marked TG is a tuning guess. Effort: S is under a day, M is 1 to 3 days, L is a week or more.

## 0. Summary

**The idea.** The game never stops to teach. A new player arrives at the Diviners' Gate of a tiny hamlet (builder, quarrier, mason, farmer, baker, porter, three cottages and one house going up) and is shown, in order, how to walk, how to look, how to talk, how to help, and only then how the city works. Each new system is introduced by an event the player can see (a newcomer, a shortage, a first payday), never by a timer. Anything the game teaches once can be found again in the journal.

**Five rules.**
1. **One new thing at a time.** At most one new system is introduced in any 3 game days (about 24 real minutes at x1). Hints for different systems never overlap on screen.
2. **Show, then say.** A hint appears after the player meets the thing, never before. A glow or pin comes first, text second.
3. **Every hint can be ignored, and ignoring costs nothing.** No modal blockers after the first-time overlay. Nothing in the first 30 minutes can fail the city (Gentle failure, QoL 11).
4. **Hints are in the world's voice.** Selvari, the Steward, builders and signs say them, using the Interactions page prompts where they exist. Plain UI text is one short sentence.
5. **The city sets the pace.** Unlocks follow population, built buildings and the player's own acts. The player can also speed time (QoL 7), so no unlock depends on real minutes.

**Pace assumption.** QoL 15 caps away time at 8 game days for about 64 real minutes, so 1 game day is about 8 real minutes at x1. The first 30 minutes are therefore about 3.75 game days at x1 (day 1 dawn to day 4 afternoon). One newcomer arrives each dawn when bread and beds allow (hamlet.js `hmArrive`), so the hamlet is about 6 people at start and about 9 or 10 by minute 30. The first seer arrives at population 10, which makes a good end marker for the first session.

**Ranked build order** (best payoff for effort first):

| Rank | Item | Effort | Why here |
| --- | --- | --- | --- |
| 1 | Hint engine: trigger table, cooldowns, seen flags (section 5) | M | Everything else rides on it |
| 2 | Next-step line in the quest log and on the HUD (section 6) | S | Makes absence safe, tiny change |
| 3 | First-time overlay with 3 cards and a skip (section 7) | S | Needed on day one |
| 4 | Scripted first 30 minutes: Selvari opening, first errand, first newcomer (section 2) | M | Content exists, wiring is the work |
| 5 | Returning-player recap (section 8) | M | Shares the away summary of QoL 15 |
| 6 | Unlock ladder with the "new in town" card (section 4) | S | Mostly flags on existing events |
| 7 | Journal tutorial page ("How Oort works") (section 5.4) | S | Lets a skipped hint be found again |
| 8 | Adaptive hint backoff by player skill (section 9) | M | Polish; do last |

Ranks 1 to 4 are one batch.

## 1. What the player must know, and when

The ladder below says what the player needs to understand and where it is first taught. A concept is "taught" when its hint fires at the right moment and the player does the thing once.

| # | Concept | First taught | By minute | Verb the player does |
| --- | --- | --- | --- | --- |
| 1 | Move, look, sprint, click-to-walk | Gate, before Selvari speaks | 0 to 2 | Walk to the railing |
| 2 | Talk (key, reply choices 1 to 3) | Selvari, OPEN-S3 | 2 to 4 | Answer her question |
| 3 | The river has moods and the pillar tells them | Plaza, TOUR-S2 | 4 to 6 | Hear the pillar once |
| 4 | Bread, stone and planks are the three needs | Baker errand, q02 style first errand | 6 to 12 | Carry a sack to the bakery |
| 5 | Watch a build, carry a hod | Mason's yard | 10 to 16 | Watch a course, help once |
| 6 | Needs overlay (what is short) | First amber cover | 12 to 20 | Open the overlay once |
| 7 | Time controls | First long wait ("the walls wait") | 14 to 22 | Press speed up |
| 8 | Quest log and next step | First errand given | 6 (appears), 20 (reviewed) | Open the log once |
| 9 | Coin: drip, shell, ring; first wage | First payday at 17:00 | 20 to 26 | Collect the first reward or wage |
| 10 | Footpaths wear and fade | First visible tread (tier 1, tread 6) | 24 to 30, or when first seen | Notice the path |
| 11 | A newcomer settles; beds and bread | Second dawn | 8 to 16 | Greet them |
| 12 | The journal and the waypoint pin | First time the player cannot find a person | any | Pin a name |

Not taught in the first 30 minutes: Stations, shops, the bazaar, the blacksmith, home upgrades, pave-soon flags, fast travel, blueprints. Each has its own unlock card (section 4).

## 2. The first 30 minutes, beat by beat

All timings are real minutes at x1 and are tuning guesses. A beat ends when its player verb is done or its soft timeout passes, whichever comes first.

### Minute 0 to 2: The Gate (concept 1)

- **Scene.** Greenledge morning, the opening (full seasons). The player stands on the hamlet green. No HUD except a thin compass tick and the clock. The river hums low.
- **Selvari** (OPEN-S1-01): "You found the green. Most people take the stairs and complain about them." She waits on the first landing, in view, and does not speak again until the player moves.
- **Hint (H-MOVE).** After 4 s of no input: faint text bottom centre, "Move with W A S D. Look with the mouse." Fades the moment the player moves 2 m. On a pad: "Left stick to move, right stick to look."
- **Hint (H-SPRINT).** After the player has walked 25 m without sprinting: "Hold Shift to hurry. It costs nothing." Shown once.
- **Beat ends** at the railing (OPEN-S2-02). Selvari's OPEN-S2 lines play as written.

### Minute 2 to 4: Meet Selvari (concept 2)

- OPEN-S3-01 to S3-05 play. At S3-05 two reply chips appear with the keys 1 and 2 shown on them (OPEN-S3-R1 and R2).
- **Hint (H-TALK).** The first reply chip row carries a small label, "Press 1 or 2, or click." Shown once.
- Whichever reply the player picks, the next beat is the same (OPEN-S4). Only the flavour differs, which is already written.
- If the player ignores her for 20 s she says OPEN-S4-03 and starts walking, so a player who does not know to answer is carried along without a stall.

### Minute 4 to 6: The Plaza and the pillar (concept 3)

- The walk to the plaza is the tutorial for stairs and ladders. The Interactions prompts `stair.up`, `stair.down` and `ladder.climb` appear as normal, no extra text.
- At the plaza Selvari plays TOUR-S2 (the pillar) and the pillar tolls the day's flow. **Hint (H-FLOW):** the clock gains a small flow icon with its word ("Steady") and a sentence, "The river's mood changes what the city can do today." Never more than that on day 1. Torrent never occurs on day 1 to 3 (event draw is gated to day 4 or later in the first run, TG).
- The first-time overlay (section 7) is not shown here. It was shown at minute 0.

### Minute 6 to 12: The first errand (concept 4, 8, 11)

- The baker (OPEN-S5-02) asks for flour. This is the game's first quest (use q02 "Bread for the Fourth Ledge" in the hamlet form: mill sack to the baker, the mill being a small hand quern at the farm until the windmill exists).
- The quest log appears now. **Hint (H-LOG):** the HUD gains a one-line strip at the top left: "Next: carry the flour sack to Marta at the bakery." A pin icon sits beside it. Pressing the pin key lays the waypoint trail (QoL 2). Opening the log is suggested once: "Press J to see all your errands."
- **Hint (H-PICKUP / H-DROP):** the Interactions prompts `item.pickup` and `item.drop` as written.
- On delivery the baker pays 15 drips (q02 reward, converted by the code thread to the v1.2 coin scheme) and Selvari says one line about coin (section 4, U-COIN-1). The player now has a purse for the first time.
- **Second dawn lands in this window.** The first newcomer walks in at the gate. See beat "A newcomer" below.

### Minute 10 to 16: The mason's yard (concept 5)

- Selvari: "Come and watch a course go up. The masons won't mind. Much." This is the Interactions `builder.watch` prompt. Watching for 20 s of play (TG) gives a small "You are learning the trade" tick and unlocks `builder.help`.
- **Hint (H-HOD):** at a site with a short hod, `builder.help`: "Carry a hod. Brick is heavy. Bring a friend." The player carries one hod to the stack. The stack's visible count rises (hmStacks), which shows the player that their act is real.
- Nobody forces this. A player who skips it finds the same hint later when they stand near a site with a short hod for 3 s.

### A newcomer (concept 11), second dawn

- A new person walks through the gate at dawn. A small caption appears, in the log style the game already uses: "Day 2: Hale Brookmender comes through the Diviners' Gate to settle and works as a farmer." (existing `log()` line).
- **Hint (H-NEWCOMER):** if the player is within 30 m, the newcomer says one line of greeting and the HUD shows a soft tag, "A newcomer. Say hello." Talking to them counts toward the journal card (QoL 8) and adds them to the who's who.
- Selvari or the Steward tells the player why: "One more mouth. One more pair of hands. We keep the bread and the beds ahead of the arrivals, or the arrivals stop." This is the player's first sight of the real rule behind growth.

### Minute 12 to 20: The first shortage (concept 6, 7)

- On day 2 or 3 something is short (usually planks, because there is one cutter and one sawyer, or beds). The existing hud strings fire: `hud.timber_short` "No planks. The scaffold waits." The needs overlay is the answer.
- **Hint (H-OVERLAY):** the first time a need is amber, a small "What is short?" button pulses on the HUD for 6 s. Pressing it opens the needs overlay (QoL 6) and shows only the tab that is short. Other tabs are greyed with a lock and "Not needed yet."
- **Hint (H-SPEED):** the first time the player stands still for 20 s with a site waiting, a toast: "Nothing to do but wait? Press T to let time run faster." The time controls (QoL 7) appear. They stay hidden before that point, so the clock is calm on day 1.
- **Gentle failure is on** (QoL 11). The text near any slowdown names its cause in plain words ("The quarry is slow: not enough hands").

### Minute 20 to 26: First payday (concept 9)

- At 17:00 on day 2 or 3 the first wages are paid (SCS 10A). The player gets a small one-time "welcome wage" from the Steward's Crown Chest, 6 drips (TG, the porter band), so they see the payday sound and the purse number rise even if they did nothing paid.
- **Hint (H-COIN):** the purse shows "6 drips". Hover text: "A drip is the smallest coin. Ten drips make a shell. Ten shells make a ring." Shown once, then it lives in the journal page "How Oort works".
- Nothing can be bought yet. The first shop opens later (section 4). The purse is only to be seen, so the player is not tempted to optimise early.

### Minute 24 to 30: The first trodden path (concept 10)

- When any cell reaches tread tier 1 (SCS 8.2, hysteresis threshold) within the player's view, the existing `hud.path_new` fires: "A footpath is born where many have walked."
- **Hint (H-PATH):** a single sentence under it, "Walking the same way often makes it easier. The builders will pave the ones that matter." Shown once. No instruction, no flag, the pave-soon flag unlocks later (section 4).

### Minute 30: First session end

- No special scene. If the first seer arrives (pop 10), the Steward walks to the player and says one line (U-SEER-1, section 4). The game then autosaves and shows nothing new. The first session ends here by design, because QoL 15 makes a quit safe at any point.

## 3. Flow chart

```mermaid
flowchart TD
  A[Arrive at the Gate] --> B{Player moves within 4 s?}
  B -- no --> B1[H-MOVE hint] --> C
  B -- yes --> C[Selvari opening OPEN-S1 to S2]
  C --> D[OPEN-S3: first reply, H-TALK]
  D --> E{Replied within 20 s?}
  E -- no --> E1[Selvari walks on, OPEN-S4-03] --> F
  E -- yes --> F[Stairs to Plaza, prompts only]
  F --> G[Pillar tolls: H-FLOW, flow icon on clock]
  G --> H[Baker errand, quest log appears: H-LOG, next-step line]
  H --> I[Deliver sack, first drips, U-COIN-1]
  I --> J[Day 2 dawn: first newcomer, H-NEWCOMER]
  J --> K[Mason yard: builder.watch, H-HOD]
  K --> L{Any need amber?}
  L -- yes --> L1[H-OVERLAY, shows the short tab only]
  L -- no --> M
  L1 --> M{Waiting 20 s on a site?}
  M -- yes --> M1[H-SPEED, time controls appear]
  M -- no --> N
  M1 --> N[17:00 first payday: H-COIN]
  N --> O[First tread tier 1: H-PATH]
  O --> P{Pop reaches 10?}
  P -- yes --> Q[First seer arrives, U-SEER-1, autosave]
  P -- no --> R[Free play, hints fire by trigger table]
  Q --> R
  R --> S[Unlock ladder, section 4]
```

For tools that do not render Mermaid, the same chart as a table:

| Step | If | Then |
| --- | --- | --- |
| 1 | Player arrives | Selvari OPEN-S1, H-MOVE after 4 s idle |
| 2 | Reaches railing | OPEN-S2, then OPEN-S3 and reply chips |
| 3 | No reply in 20 s | Selvari walks on (OPEN-S4-03) |
| 4 | Reaches Plaza | TOUR-S2, flow icon on clock |
| 5 | Baker speaks (or 5 s) | First errand, log and next-step line appear |
| 6 | Errand done | Coin line, purse appears |
| 7 | Second dawn | Newcomer arrives |
| 8 | Near a site with a short hod | builder.watch then H-HOD |
| 9 | A need amber | H-OVERLAY (that tab only) |
| 10 | Idle 20 s at a waiting site | H-SPEED |
| 11 | 17:00 on day 2 or 3 | First payday, H-COIN |
| 12 | Tread tier 1 in view | H-PATH |
| 13 | Population 10 | First seer, U-SEER-1, autosave |

## 4. The unlock ladder

Each system unlocks on an event in the world, announced by a "New in town" card: a small non-blocking card, bottom left, with a title, one sentence, and a "Show me" button that lays a waypoint trail. The card sits in the journal afterwards. At most one card is on screen at a time and at most one is announced per 3 game days; extra unlocks queue.

| ID | System | Unlock trigger | Earliest | Player-facing line (draft, in voice) | What changes in the UI |
| --- | --- | --- | --- | --- | --- |
| U-COIN-1 | Coin purse | First errand paid | Minute 10 | "Coin is how Oort says thank you. Drips, shells, rings. Keep a few." | Purse appears |
| U-OVERLAY | Needs overlay | First amber cover | Day 2 | "The city keeps a list of what it lacks. Now you can read it." | Overlay button, one tab |
| U-SPEED | Time controls | First 20 s wait | Day 2 | "Some things take days. You may hurry the days." | Clock gains speed buttons |
| U-JOURNAL | Journal, who's who, pins | First named person met | Day 1 | "Names are hard on a steep hill. Write them down, or let the journal." | J key, pin button |
| U-WAGE | Wages and payday | 17:00 payday | Day 2 | "Wages are paid at the evening bell. Everyone is quieter once they've been paid." | Payday chime |
| U-SEER-1 | Seers, omen forecast | Population 10, first seer | Day 4 or later | "A seer has come. Tomorrow's river is something we can ask now." | Forecast icon on clock (QoL 10) |
| U-MERCHANT-1 | First shop and stations | Population 14, first merchant | Day 6 or later | "A merchant has come. Where there is one, there will be a stall. Where there is a stall, you will want a purse." | Shops open, prices visible, Stations explained on the journal page only, not a card (section 4.1) |
| U-WARDEN | Cave paths and wardens | Population 17 | Day 8 | "The wardens keep the lower paths. Ask before you go down." | Cave prompts active |
| U-PAVE | Pave soon or keep wild | First tier 2 path in view and a builder crew free | Day 6 or later | "The builders will pave what many have walked. You may say pave soon, or keep it wild. That is all you may say." | Footpath flag tool (footpaths page) |
| U-BAZAAR | Plaza stage 1, Loafday market | Population 24 and plaza core built | Day 10 or later | "Loafday is when the farmers come up with the bread and the stalls open." | Calendar icon |
| U-SMITH | Blacksmith, tool tiers | Smith arrives (see section 10, conflict C1) | per build | "A smith has come. Iron makes the same hand do more." | Pattern fee dialogue, tool tier shown on hover |
| U-HOME | Home customisation | First house finished and player has a key | Day 5 or later | "That door is yours. What lies behind it is up to you." | House item prompts, re-skin menu |
| U-FAST | Fast travel posts | Player has walked a tier 2 path 5 times (QoL 1) | Day 12 or later | "A lantern post marks a path you have worn. Stand at one and you may ride." | Ride prompt at posts |
| U-QUEUE | Build queue and blueprints | Player places a third site (QoL 4) | late | "You have more plans than hands. Queue them." | Queue panel |
| U-DEMO | Undo and demolish | First time the player cancels a site | any | "Changed your mind? The builders will take it down course by course." | Undo and demolish |

### 4.1 Stations and wages are taught by journal, not by cards

Stations (Hands, Trades, Keepers, Tower and Guild, Court) are the heaviest concept in the money design. A first-time player does not need them to play well. They are explained only on the journal page "How Oort works", section "Who earns what", and by the hover text on a person's journal card ("Trades, 9 drips a day"). The first time the player's own Station-affecting act happens (the first shop licence, 400 dr, buildings page 3.8a), the Steward explains it in dialogue. No card, no popup.

### 4.2 Complexity budget

A new player should never have more than 3 live meters on screen. The ladder keeps to this:

| Phase | Visible HUD | Count |
| --- | --- | --- |
| Day 1, minute 0 to 6 | Clock, compass tick | 1 |
| Day 1 after first errand | + next-step strip, purse | 3 |
| Day 2 | + flow icon, overlay button | 5 (overlay is a button, not a meter) |
| Day 3 and on | + speed buttons, forecast icon | all HUD elements, each hideable (Accessibility page) |

## 5. Contextual hints

### 5.1 Rules for every hint

- A hint is one sentence, 12 words or fewer when possible, maximum 20.
- A hint has an ID, a trigger, a cooldown and a seen flag. Once a hint is seen it never fires again, unless the player resets hints in settings.
- A hint shows for at most 6 s (TG), and dismisses on the player doing the taught thing. Reduced-motion players get a static label instead of a fade.
- Hint text follows the key rebinding: `{key}` is replaced by the bound key or button (Interactions page).
- A hint never fires during a conversation, a scripted scene, a ride, or a Torrent warning.
- Two hints never show together. The one with higher priority shows, the other waits 10 s.
- The `Hints` setting has three values: Full (default), Light (only the first 6 hints), Off. Off still lets the journal page be read.

### 5.2 Hint trigger table

Priority: 1 is highest. Cooldown is real seconds after the hint is first seen before any other hint of the same group may fire. Seen means never again.

| ID | Group | Trigger | Text (draft) | Pri | Cooldown | Retire when |
| --- | --- | --- | --- | --- | --- | --- |
| H-MOVE | Basics | Day 1, 4 s no input | Move with {key_move}. Look with the mouse. | 1 | 10 | Player moves 2 m |
| H-SPRINT | Basics | 25 m walked, never sprinted | Hold {key_sprint} to hurry. It costs nothing. | 3 | 30 | Sprint used |
| H-CLICK | Basics | 60 m walked, never click-walked | Click a door or the ground to walk there on your own. | 4 | 60 | Click-walk used |
| H-TALK | Talk | First reply chips shown | Press 1 or 2, or click. | 1 | 10 | A reply chosen |
| H-INTERACT | Talk | First time within 2.5 m of a person | {key} to speak. | 2 | 20 | First talk |
| H-FLOW | River | First pillar toll heard | The river's mood changes what the city can do today. | 2 | 30 | Flow icon hovered |
| H-LOG | Quests | First quest given | Press {key_log} to see your errands. | 2 | 20 | Log opened |
| H-PIN | Quests | First time the player is more than 60 m from the next step for 15 s | Pin it. A light will lead you. | 3 | 60 | A pin placed |
| H-PICKUP | Items | First loose item within 1.5 m | {key} to take. | 2 | 15 | Item taken |
| H-DROP | Items | First holding an item for 20 s without a target in view | {key} to set it down. | 4 | 30 | Item dropped or delivered |
| H-HOD | Building | Within 2 m of a short-hod site | Carry a hod. Brick is heavy. Bring a friend. | 3 | 30 | First hod carried |
| H-WATCH | Building | Within 4 m of a builder at work | {key} to watch. Watching lets you learn the trade. | 3 | 30 | Watched once |
| H-NEWCOMER | People | A newcomer arrives within 30 m | A newcomer. Say hello. | 2 | 20 | Newcomer spoken to |
| H-OVERLAY | City | First amber need | What is short? (button pulse) | 2 | 60 | Overlay opened |
| H-SPEED | City | 20 s idle with a site waiting | Nothing to do but wait? Press {key_speed} to let time run faster. | 3 | 120 | Speed changed |
| H-COIN | Money | First purse increase | A drip is the smallest coin. Ten make a shell. | 3 | 30 | Purse hovered |
| H-PATH | Paths | First tread tier 1 in view | Walking the same way often makes it easier. | 4 | 60 | Seen once |
| H-LADDER | Building | First ladder foot | Hold {key}. Keep three points of contact. | 2 | 20 | First climb |
| H-HUNGER | City | First red bread cover | The city is hungry. Bread is short. | 1 | 60 | Bread cover above 1 day |
| H-NIGHT | World | First dusk | Lanterns are lit. The streets are quiet, not empty. | 5 | 120 | Seen once |
| H-LOST | Navigation | Player walks in circles (path length 3 times displacement) for 20 s | Lost? Press {key_pin} to pin a place. | 3 | 90 | A pin placed |
| H-SAVE | Comfort | First autosave (dawn 2) | The city saves itself at dawn. | 5 | 120 | Seen once |
| H-PAUSE | Comfort | Player opens settings | You can pause time here without losing your place. | 5 | 60 | Seen once |
| H-FORECAST | River | Seer arrives | Ask a seer what tomorrow's river will be. | 3 | 90 | Forecast opened |
| H-SHOP | Money | First shop opens | Stalls sell what the water allows. {key} to browse. | 3 | 60 | Shop opened |
| H-HAGGLE | Money | First time within 2.5 m of a stall | {key} to bargain. Prices move with the water. | 4 | 60 | A bargain made |
| H-STEWARD | City | Day 5, no "Needs" overlay yet opened | The Steward keeps a list of what the city lacks. | 4 | 120 | Overlay opened |

### 5.3 Rules for repeats

- A hint that fires twice and is ignored both times is retired (the player knows and does not want it).
- A hint whose "retire when" condition is met before it ever fires is marked seen silently.
- Hints are written to the journal's "How Oort works" page when seen, so the player can reread them.

### 5.4 The journal page "How Oort works"

One page in the journal, written once, with short blocks that fill as hints are seen. Sections: Moving and climbing; Talking; The river and the pillar; Needs (bread, stone, planks); Building and helping; Coin and wages (with Stations in a plain table); Footpaths; Seers and omens; Shops and the bazaar; Time and saving. Blocks not yet unlocked show a locked tag with a one-line clue. This is the only place the full rules live in words, so every hint can stay short.

## 6. Quest log "next step" line

This is QoL 9, applied to the tutorial. The tutorial adds the following rules on top.

### 6.1 Where the line appears

1. **HUD strip.** Top left, under the clock, one line: "Next: carry the flour sack to Marta at the bakery." Only the first active quest, or the pinned one if one is pinned. Fades to 40 percent opacity after 8 s of no change and returns to full on any change or on hover.
2. **Log head.** The same sentence at the top of each quest in the log.
3. **Away summary.** After a return, the first line after the recap is the next step of the pinned quest (QoL 15).

### 6.2 How the line is written

- Format: "Next:" then a verb, then the thing, then the place or person. 14 words or fewer. Always names the person with their trade ("Marta the baker") if the player has not met them yet, and by first name only after.
- If the next step depends on the city, the line says how long: "Next: wait for the bakery to finish, about 3 days. Press T to hurry."
- If the target is not in the world (person asleep, shop closed), the line says so and when: "Next: Marta opens at dawn."
- If a step has failed in a recoverable way (an item was dropped), the line points to the fix: "Next: the flour sack is by the well. Take it again."
- The line changes the instant the world changes, never after a delay.

### 6.3 Draft next-step strings for the tutorial quests

| Quest | Step | Line |
| --- | --- | --- |
| Opening (Selvari) | Walk to the Plaza | Next: follow Selvari to the plaza. |
| First errand (q02, hamlet form) | Talk to the baker | Next: speak to Marta the baker at the plaza. |
| | Pick up the sack | Next: take the flour sack from the farm. |
| | Deliver | Next: carry the sack to Marta the baker. |
| | Done | Done. Marta thanks you. (log only) |
| First build (mason errand) | Watch a course | Next: watch the masons at the yard. |
| | Carry a hod | Next: carry one hod to the stack. |
| q01 The Stair That Shifted | Inspect the stair | Next: look at the third stair. |
| | Bring plank | Next: take a cypress plank to the third stair. |
| q04 Warden's Lantern (after pop 17) | Light the lantern | Next: light the third lantern on the cave path. |

These are drafts for the writers to confirm against the style guide. Each quest author must supply one line per step and one per waiting state, as already required by QoL 9.

## 7. First-time overlay

### 7.1 What it is

A single non-blocking overlay shown once, before the first scene, on a new game. Three cards, each a picture and a sentence. It can be skipped at any time with Esc or a "Skip" link and never returns unless the player resets it in settings.

### 7.2 The three cards

| Card | Picture | Text (draft) |
| --- | --- | --- |
| 1 Walk | Silhouette on a stair with W A S D keys, a pad icon, a hand on a mouse | Walk and look around. Shift hurries. Click a door to walk there. |
| 2 Listen | The pillar with its brass throat, three small flow marks | The river sets the day. Listen to the pillar. Nothing here can be lost for good. |
| 3 Help | A hod, a loaf, a pin | Help where you like. A light shows the next step. Time moves on without you, gently. |

Final line under card 3, with the Begin button: "The city is waiting. It is patient."

### 7.3 Behaviour

- Shown once per save slot, on first load of a new game. Skipped if the player has any save.
- Controls are shown for the detected input (keyboard, gamepad, touch); the cards swap icons.
- The cards honour Accessibility settings: text size, reduced motion (no card slide), subtitles for the audio-only pillar.
- A "Hints" choice appears on card 3 as a quiet link: "Hints: Full (default), Light, Off". Defaults to Full. Gentle failure is the default difficulty (QoL 11); no choice is asked here.
- The overlay fits on 16:9, 4:3 and phone widths, 3 cards with big touch targets.
- The overlay never mentions Stations, coin, shops or the bazaar.

## 8. Returning-player recap

### 8.1 When it shows

On Resume after any absence of 1 game day or more (QoL 15 away summary), or after 3 real days away (any amount of game time). It never shows after a quick reload in the same session.

### 8.2 Layout

A single card over the Resume picture, in this order:

1. **Header line.** "Day 14, Summer. You were away 3 days." (If the cap of 8 game days applies: "The city rested while you were away.")
2. **While you were away.** QoL 15's summary: buildings finished, people arrived or left, events, any red need still open. Maximum 6 lines, then "More" opens the log.
3. **Where you left off.** The pinned quest's next-step line (section 6) with a Pin on it.
4. **What the city needs now.** At most one line from the needs overlay if any need is red or amber ("Planks are thin. The sawpit is working on it.").
5. **A tip.** One hint the player has not yet seen and that fits the present state, chosen from the trigger table by priority. If the player has seen every relevant hint, no tip is shown.

Buttons: "Continue" (default) and "Journal". Esc is Continue.

### 8.3 Rules

- The recap is derived from the same snapshot diff as the away summary (no second bookkeeping).
- It never shows more than 6 lines at once. Long absences compress to counts ("11 people settled, 4 buildings finished").
- It never lists failures as blame. It names causes plainly (Visible cause rule, SCS 2).
- After a long absence (5 game days or more) the Steward walks up on the player's first minute in the world and says one line in the Steward's voice summarising the same thing. The recap card and the Steward do not both fire in full. The card is the source of truth, the Steward's line is flavour and a shortened echo.
- On a first return after the first session, the recap leans on reassurance: "Nothing was lost. The city kept its own counsel."

### 8.4 Draft recap line bank

| Case | Line |
| --- | --- |
| Quiet return | The river ran Steady. Bread held. The bakery kept its hours. |
| A building finished | The scaffold came down on the mason's cottage. Someone has already hung a coat. |
| A newcomer | Two more came through the gate. One of them is looking for you. |
| A red need | Bread ran short on the second night. It is steadier now. |
| A Torrent | The river ran Torrent twice. The upper stairs got wet. Nobody was hurt. |
| Cap reached | The city rested while you were away. It will be glad of you. |

## 9. Difficulty and complexity ramp

### 9.1 Principles

- **Gentle by default** (QoL 11). Hard floors: no building destroyed by a bad day, nobody leaves while cover is above 0.
- **Teach through the first shortage, not before it.** The first amber need is a lesson, so it must happen early (day 2 or 3) and be small. The game ensures it: if no need has gone amber by day 3 at the start of dusk, a planks or bed amber is allowed to appear naturally by easing the pre-stock rule for that day only (TG, a one-time tutorial nudge).
- **First Torrent is gated** to day 4 or later, and is announced a day ahead by the seer, or by the pillar's warning if no seer has arrived yet (QoL 10). The Steward gives one tip with it.
- **Catch-up grace** (QoL 11): after 3 consecutive red days, the next 2 dawns ease bad events. This is silent in the first 10 days (no text) and announced afterward.
- **Complexity unlocks are monotonic.** Once a system unlocks it stays unlocked, even if the population drops.

### 9.2 Ramp table

| Phase | Game days | Population | Systems live | New concepts | Player risk |
| --- | --- | --- | --- | --- | --- |
| 1 Arrival | 1 to 2 | 6 to 7 | Walk, talk, errands, bread, stone, planks | 1 to 5 | None |
| 2 Hamlet | 3 to 5 | 7 to 10 | Needs overlay, time controls, purse, first payday, paths | 6 to 10 | Small shortages, never red |
| 3 Village | 6 to 10 | 10 to 17 | Seers, first merchants, shops, journal, pave flags | Omens, shops | First red need possible, eased by grace |
| 4 Town | 10 to 25 | 17 to 40 | Wardens, bazaar stage 1, house upgrades, fast travel | Stations, Loafday, cave paths | Torrent, caravans |
| 5 City | 25 and on | 40 and up | Smith, guilds, auctions, own shop, blueprints | The full economy | Full |

Day ranges assume one arrival a dawn and are guesses; the unlocks themselves are event-driven (section 4), not day-driven.

### 9.3 Adaptive hint backoff (late, effort M)

If the player does a taught thing before its hint (for example pins a place before H-PIN fires), the matching hint is retired and the hint rate drops by TG 20 percent for the session. If the player triggers the same failure 3 times (for example drops items 3 times without delivering), a clearer hint is shown, once, with a pin. Nothing else is adaptive; the rest of the game is not.

## 10. Conflicts and open decisions

| ID | Conflict | Recommendation |
| --- | --- | --- |
| C1 | The blacksmith design has Nasir Anvilbridge arriving at population 90 after stone stalls, but smith.js (V14) has him arrive on day 2 and the hamlet start has no smithy yet. Teaching "iron tools" on day 2 would break the one-thing-at-a-time rule. | Gate U-SMITH to population 40 for the player's first run; the game code thread should keep his arrival at the design's population or start his awning later. Decision for Forest. |
| C2 | The first errand quest q02 uses a windmill; the hamlet has no windmill. | Use a hand quern at the farm for the hamlet; the windmill returns the quest in its original form later. Content owner to confirm. |
| C3 | The Interactions page pays quest rewards in "divining coins"; spec v1.2 uses drips, shells and rings. | Convert all rewards with the economy thread's table (15 divining coins about 15 drips). Docs thread to update. |
| C4 | The existing game tour (`guideE`, `guideNext`) is not the same as Selvari's OPEN and TOUR pages. | Replace `guideE` with the OPEN pages and tour stops as specified here (code thread). |
| C5 | The player's name and pronouns are never asked. | Leave it out; addressed as "traveller" in the first-time lines. Revisit only if the dialogue pages add a name. |

Open for Forest: C1 (smith timing). Everything else is a recommendation the owners can accept.

## 11. Playtest checklist

Run on a fresh save, no hints seen, with a person who has not played. Time each step with a stopwatch from the Gate. Pass means the player did it without the tester speaking.

### 11.1 First 30 minutes

- [ ] The player moves within 10 s of the first frame (H-MOVE or on their own).
- [ ] The player reaches the railing without being told where to go.
- [ ] The player answers Selvari's question with a reply chip (by 1 or 2, or click), or Selvari carries them on without stalling.
- [ ] The player can say, unprompted, what the pillar is for.
- [ ] The first errand is delivered without the tester's help.
- [ ] The player opens the log or uses the next-step line to find the next target at least once.
- [ ] The player carries a hod or watches a course by minute 16.
- [ ] The player sees a newcomer arrive and greets them or at least notices.
- [ ] The player opens the needs overlay after the first amber, or ignores it with no harm.
- [ ] The player finds the speed control by minute 22 or chooses not to use it.
- [ ] The player sees the purse and can say what a drip is.
- [ ] The player never reports a hint as "in the way".
- [ ] No more than one hint is on screen at any moment (check captures).
- [ ] The player is not blocked or lost for more than 60 s at any time.
- [ ] The game feels calm: no red HUD, no alarm sound in the first 30 minutes.

### 11.2 Hint engine

- [ ] Every hint in section 5.2 fires at its trigger and only once.
- [ ] A hint retires the moment its taught act is done.
- [ ] No hint fires during a conversation, a scene, a ride or a Torrent warning.
- [ ] Hints show the rebound key after a rebind.
- [ ] Hints Off and Light behave as described and the journal page stays readable.
- [ ] Reduced-motion players see a static label with no fade.
- [ ] A hint that was ignored twice is retired.

### 11.3 Ramp and unlocks

- [ ] No unlock card appears before its trigger.
- [ ] At most one card per 3 game days; extras queue.
- [ ] At x16 speed no hint or card is skipped past or doubled.
- [ ] Torrent does not occur before day 4 of the first run.
- [ ] If no need is amber by dusk of day 3 the tutorial nudge fires once.
- [ ] Stations and the bazaar are never explained by a popup before their unlock.

### 11.4 Return and recap

- [ ] Quit after 20 minutes, return the next day: the recap shows 6 lines or fewer.
- [ ] Return after 3 real days: the recap says the city rested, with the 8-day cap.
- [ ] The next-step line in the recap matches the log.
- [ ] No blame wording appears in any recap line.
- [ ] The recap tip is a hint the player has not yet seen.
- [ ] Storage blocked (private window): the game warns once and plays.

### 11.5 Accessibility and devices

- [ ] The first-time overlay is readable at large text size and on a phone width.
- [ ] Every card and hint has a text form; the audio-only pillar has a visual toll.
- [ ] Colour-blind overlay still shows the short tab by icon and pattern.
- [ ] A gamepad player finishes the first 30 minutes without the keyboard.
- [ ] Low-spec mode keeps every hint and card working.

## 12. Hand-off notes for the game code thread

- Hints, cards and the recap are all data (tables above). Store them as one JSON file, keyed by ID, so the writers can edit text without code. Keep IDs stable.
- Seen flags and the unlocked set save with the city (QoL 15). Add `hints.seen`, `hints.mode` (Full, Light or Off), `unlocks`, `overlay.shown`.
- The hint engine reads existing state only: the player controller, the quest step pointer, the needs overlay's cover numbers, the clock, the wage tick and the `hmArrive` log. No new simulation state, so determinism holds.
- `guideE` and `guideNext` in `base.html` are replaced by the OPEN and TOUR scripts from the Selvari page; the tour continues to run, but is optional after the opening.
- Use the existing prompt strings in the Interactions page. This page adds only hints for things that page does not already prompt.

## 13. Change log

- 1.0, 26 Nov 2026: first version.
