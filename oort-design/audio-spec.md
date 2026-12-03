Version 1.0, 26 Nov 2026. Mix plan and Web Audio implementation spec for Kingdom of Oort. Design only: this page does not change the live game. The game code thread adopts it step by step. Read with the Sound and Music Plan, Audio: SFX Cue Sheet (150 cues), Audio: Music Cue Sheet (C01 to C40) and Audio: Voice Direction Sheet. Every number marked (TG) is a tuning guess, not playtested.

## 1. Summary and decisions

- Audio is built in tiers. **Tier 0 is fully procedural** (synthesised in the browser, no files). It ships first, so the game is never silent and the whole system can be tested before a single recording exists. **Tier 1 swaps recorded assets in cue by cue** behind the same cue IDs. Nothing in the game code changes when a recorded asset replaces a synthesised one.
- Recommended answers to the open decisions (each can be reversed without rework):
  1. **Instrumental score with rare choir pads, plus a house theme (C06).** Yes. No sung vocals. The songs on the Songs, Prayers and Proverbs page are spoken or used as choir pads.
  2. **Cave music follows flow thresholds, not the live level.** Crossfades at the four steps (C25 to C28), one live swell only on a Torrent reading (C27), and the Torrent warning (C29) no more than once per 60 s. Ambience (water) does follow the level continuously, because water should feel live and music should not.
  3. **Voice in v1 is text plus a per-character synthesised mumble, plus short barks.** No full voice-over until the cast is final. Barks are the only recorded or TTS voice in v1.
  4. **Music is streamed, not decoded.** Decoded stems are too big (section 6).
- Effort: **L overall**. Ranked build order in section 12. The first useful slice (engine, buses, UI, footsteps, bells, ambience beds) is M.

## 2. Architecture

One module, `OortAudio`, owned by the game thread. It plugs into the engine contract (clock, event hooks, scheduler) from the Engine Plan and never runs inside the sim step. It reads sim state at 10 Hz and listens to events.

```
sources -> voice chain -> BUS -> master chain -> destination

BUS music     (streamed stems, stingers)
BUS ambience  (zone beds, weather, area emitters)
BUS sfx       (positional one-shots and loops)
BUS voice     (barks, mumble, Selvari lines)
BUS ui        (2D)

reverb sends (parallel): R_open, R_stone, R_house, R_cave, R_hall
master chain: bus mix -> gain -> low shelf -> DynamicsCompressor (limiter settings) -> destination
```

- **Context:** one `AudioContext`, default sample rate (usually 48 kHz). Created on load, resumed on the first click of the title screen Start button, suspended when the tab is hidden, resumed on return.
- **Shared noise:** four pre-generated 4 s buffers (white, pink, brown, crackle impulses) created at start. Most procedural sounds loop these with a random start offset, so synthesis costs almost nothing.
- **Voice chain per sound:** `source -> [filter] -> gain -> [panner] -> bus`. Gain nodes and panners come from a pool (no per-sound allocation).
- **Reverb:** five `ConvolverNode` sends, impulse responses generated procedurally at start (decaying stereo noise, low-passed over time). No files. Zone presets are in section 7.
- **Ducking:** done by scheduled gain ramps on the buses (not a true sidechain, which Web Audio lacks). Rules are in section 4.
- **Listener:** updated every frame from the camera using `positionX/Y/Z` and `forwardX/Y/Z` `AudioParam`s, with a feature check and a `setPosition` fallback for older Safari.
- **No AudioWorklet in v1.** Worklets add load complexity in a single-file artifact. Revisit only if the procedural score needs sample-accurate generation.
- **Settings (saved with the game save):** master, music, ambience, effects, voice and interface sliders (0 to 100); mute on focus loss (on); mono downmix (off); reduced intensity (off, lowers music dynamics and the Torrent roar by 6 dB (TG)); subtitles for barks (on).

## 3. Cue model

Every sound is a **cue** with a stable ID from the sheets. A cue entry in the data table holds: ID, bus, kind (one-shot, loop, stem set, procedural), spatial preset, voice group, priority, variants, pitch and volume jitter, cooldown, and a `synth` recipe name for Tier 0. Recorded files are added by ID later.

Spatial presets come straight from the SFX sheet: S-FOOT (ref 1 m, max 15 m, inverse), S-LOCAL (3 m, 25 m, inverse), S-LARGE (8 m, 60 m, linear), S-BED (2D bed, 3 s crossfade), 2D. All one-shots get plus or minus 5 percent pitch and volume jitter. Voice group caps from the sheet stay: 6 footsteps, 4 bricks and tools, 2 caves and water.

**Hard limits (TG):** 40 simultaneous sources total, 16 with an HRTF panner (the nearest), the rest `equalpower`. When the cap is hit, steal the lowest-priority, farthest, oldest voice. UI and voice are never stolen by world sounds.

**Priority bands:** 1 voice and warnings, 2 UI, 3 bells and music stingers, 4 player actions, 5 nearby work, 6 distant work, 7 ambient detail.

## 4. Mix plan and loudness budget

Targets are for headphones and laptop speakers in a browser. All levels are tuning guesses until a human plays it.

| Item | Target |
| --- | --- |
| Overall programme loudness (typical play, short-term) | about -18 LUFS (TG) |
| Loudest moments (Torrent, topping out, bells) | up to -12 LUFS short-term (TG) |
| True-peak ceiling | -1 dBFS, enforced by the master limiter |
| Quiet floor (night, house, Still cave) | about -30 LUFS (TG) |

**Bus starting levels** (relative to master, dB, TG): music -6, ambience -9, effects -4, voice 0, interface -8.

**Mastering rule for assets:** each music stem is mastered so that a full stem set sums to no more than -3 dBFS peak. Individual SFX peak at -6 dBFS or below. Every file is trimmed of silence, DC-free and normalised by loudness within its group, not to peak. Reverb returns sit 10 to 14 dB below the dry signal (TG).

**Ducking rules**

| Trigger | Music | Ambience | World SFX | Timing |
| --- | --- | --- | --- | --- |
| Dialogue line playing | -4 dB (from the Music Cue Sheet) | -3 dB | -3 dB beyond 6 m | 150 ms down, 1 s back after the line |
| Stinger (C18, C19, C35, C36) | -6 dB, never cut (from the sheet) | none | none | 100 ms down, stinger length plus 400 ms |
| Torrent warning (C29) | -8 dB | -4 dB | none | 80 ms down, 3 s back |
| Bell strike (BEL-01 to BEL-03) | -3 dB | none | none | hold for the first 1.5 s |
| Player inside the house | pad only (C06) | -12 dB, low-passed | outdoor sounds low-passed | 400 ms |
| Pause menu | -6 dB and 1.2 kHz low-pass | -6 dB, low-pass | muted except loops fade | 250 ms |

**Frequency lanes:** music holds the 200 Hz to 4 kHz middle with its choir and string pads. Ambience stays low and wide. Bell and chime high partials own the top. Voice gets a 2 to 4 kHz presence slot: music and ambience have a gentle -2 dB dip there while a line plays.

**Headroom checks (automated, section 11):** an offline render of the worst case (Torrent cave with C24 plus CAV-07 plus bell plus footsteps) must stay under -1 dBFS with the limiter bypassed minus 3 dB. If it does not, lower the bus defaults, not individual assets.

## 5. Adaptive music

### 5.1 State vector

The music system reads this once per 100 ms from the sim. Everything is a plain value so it can be logged and unit-tested.

| Field | Values |
| --- | --- |
| place | plaza, hill, market, house, gate, yard, sawpit, fields, bakery, site, cave, cave_mouth, tower, court, title |
| clock band | dawn 05:00 to 08:00, day 08:00 to 17:00, dusk 17:00 to 19:00, night 19:00 to 05:00 |
| flow step | still, steady, swift, torrent (caves only) |
| omen | none, frost (2 days out), torrent_rising, torrent_warning |
| activity | active sites, builders on ladders, crane lifts, carts moving |
| growth | finished buildings (10, 25), tower foundations laid, tower topped out |
| scene | none, selvari, ysmeine, quest, choice, festival, dialogue |
| weather | clear, rain, heavy rain, storm |

### 5.2 Priority resolver

Highest priority that is true picks the **primary cue**. Lower ones supply **layers** (section 5.3).

1. Title (C40). 2. Choice card (C37). 3. Omen: frost (C39) replaces the field and plaza beds but not scenes. 4. Scene: queen (C33 or C34), Selvari (C31 or C32). 5. Cave (C21 to C24 by step, C30 on entry). 6. Festival (C38, with C07 on top at the stalls). 7. Place work cue (C09 to C14, C16, C17). 8. Place cue (C01 to C08, C15). 9. Clock default.

One-shots (C08, C18, C19, C20, C25 to C30, C35, C36) are **stingers**: they play over the bed, they never become the primary cue, and the bed is ducked, not cut.

### 5.3 Layers and stems

Stem sets share length and tempo, so layers are just gain targets ramped over 2 s (TG).

| Layer | Condition | Stems |
| --- | --- | --- |
| L1 Hearth | in the city | pad, hour bell |
| L2 Work | any builder, cart or saw active | frame drum, dulcimer ostinato |
| L3 Song | 10 finished buildings, second layer at 25 | harp melody, Selvari motif (day only) |
| L4 Choir | tower foundations laid | choir pad |
| L5 Crown | tower topped out | strings and bells, queen motif on festival days |

Build Rush (C17) replaces L2 when three or more sites are active or a deadline is within a day (from the sheet). It keeps the pulse and drops the melody.

### 5.4 Transitions

- **Quantised to the bar.** A change waits for the next bar line of the playing cue, up to 2 bars (TG). If the wait would exceed 6 s, crossfade now instead.
- **Crossfade times** come from the sheet: 3 s default, 6 s for flow steps, 20 s for plaza dusk and night, 15 s for hill night, 10 s into the bakery, 5 s into the market, 4 s for Build Rush, 2 s for plank decks.
- **Key rule:** a crossfade between cues whose keys are not related (same, relative, fifth or Dorian and Mixolydian neighbours) must wait for the bar line and use an equal-power fade of at least 3 s. A transition table (`keyOk[from][to]`) is generated from the cue sheet at build time. Cave cues all sit in D or A minor, so they cross cleanly.
- **Hysteresis:** a place change must hold for 6 s (TG) before it can switch the primary cue, and a cue must play 20 s (TG) before it can be replaced by anything below scene priority. This stops flicker when the player walks along a boundary.
- **Cave flow:** the step cue changes only at a step threshold, using the transition stingers C25 to C28 as the crossfade. C27 plays on a Torrent reading, then hands to C24. C28 hands back to C23. C29 has a 60 s cooldown. C30 plays on entry and hands to C21 or C22.
- **Leitmotif quote:** Selvari's motif may be quoted once inside the court scene (C34). The resolver allows one quote per scene.
- **Dawn bell (C20):** the bell is a clock event at 05:00. It plays four strikes then the pad enters on the fifth, then crossfades to C16 or C01 over 15 s.
- **Dialogue:** the bed drops 4 dB while a line plays and returns over 1 s.

### 5.5 Music playback engine (streamed)

Decoded stems are too large (a two-minute stereo stem decodes to about 46 MB). Music therefore **streams**:

- Each stem is an `HTMLAudioElement` routed through `MediaElementAudioSourceNode`, so it uses the browser decoder and holds almost no decoded memory.
- **Gapless looping** uses two elements per stem that overlap by 60 ms (TG) with an equal-power fade at the loop point. This works for any codec and avoids the audible gap that the `loop` attribute can have in some browsers.
- **Beat clock:** the cue's bpm and bar length give a bar clock from `audioContext.currentTime` plus the element's start offset. The resolver uses this for quantised changes. Stems in a set are started on the same context time and re-aligned if drift passes 20 ms (TG).
- **Resident:** the current cue's stems plus the next likely cue's stems (preloaded as media elements, volume 0). At most 8 elements active (TG).
- **Stingers and one-shots under 15 s** are decoded into buffers, so they fire at exact times. They are the C08, C18, C19, C20, C25 to C30, C35, C36 set, about 100 s in total, about 18 MB decoded at 48 kHz mono-summed or about 36 MB stereo. Use mono for the bell-only stingers.

### 5.6 Tier 0: procedural score

Until recorded stems exist, a small generative engine plays the same cue IDs from the cue table (key, mode, bpm, instruments, motif).

- **Voices:** pad (two detuned saws through a slow low-pass), plucked harp and dulcimer (short noise burst into a tuned feedback delay, or a decaying triangle with a fast attack), flute (sine with breath noise and light vibrato), bowed bass and cello (filtered saw with slow attack), frame drum (noise burst plus a falling sine), bell (inharmonic partials at 1, 2.0, 2.76, 5.4, 8.9 times the fundamental with long decays, bronze for the big bell, small brass for the gauge bell), choir pad (formant-filtered saw stack with slow attack).
- **Scheduler:** a look-ahead scheduler (25 ms tick, 120 ms look-ahead, TG) places notes on the bar clock. Each cue is a small data pattern: scale degrees per bar, rhythm cells, density per layer. Motifs are hard-coded: Selvari D F# A G# E (D Lydian, 3/4), Ysmeine E down to B, held two bars, step up to C (E Phrygian, 4/4).
- **Variation:** seeded from the engine's named RNG stream so a save replays the same music, with small note-choice variation per loop.
- **Scope for v0 (effort L):** C01 to C03, C06, C20, C21 to C30, C09, C17, C18, C19, C31, C33, C35, C36, C40. The rest fall back to the nearest cue in the table (for example C04 uses C01's pad with a flute) until recorded.
- This is a placeholder score, not the final one. It exists to prove the adaptive logic and to fill the game with believable pads, bells and pulse.

## 6. Memory, decode and download budget (all TG)

| Pool | Format on disk | Decoded or live | Budget |
| --- | --- | --- | --- |
| Music stems (streamed) | Opus, 96 kbps stereo (about 0.7 MB per minute) | media elements, about 2 MB each | disk 30 min, 20 MB total |
| Music stingers (buffers) | Opus | decoded, 48 kHz | 24 MB resident |
| SFX | Opus, 48 kbps mono, 44.1 or 48 kHz | decoded mono float32 (176 KB per second) | 48 MB resident, 6 MB on disk |
| Voice barks | Opus, 32 kbps mono, 24 kHz | decoded 24 kHz mono (96 KB per second) | 24 MB resident LRU, 4 MB on disk |
| Procedural (noise, IRs) | none | 4 noise buffers and 5 IRs | about 6 MB |
| **Total** | | | **about 100 MB decoded (TG), about 30 MB on disk** |

Basis: 150 effects with about 2 variants each is about 300 clips, about 175 s of one-shots and about 220 s of loops, about 400 s in all, which would be about 70 MB decoded if everything were resident. So SFX load in **packs** instead:

- **Always:** UI, footsteps, doors, house items, bell (about 22 MB).
- **By zone, loaded when the player is within 150 m of the first emitter and freed 30 s after leaving:** build and trades pack (bricks, ladders, saws, hammer, mason), mills and bakery pack, cave and water pack, ambience beds pack.
- **Mobile or low memory** (`navigator.deviceMemory` of 4 or less, or a touch device): halve every budget, drop second variants, skip HRTF (use `equalpower`), cap total voices at 24.

**Where files live:** the single HTML artifact is about 3 MB now, so audio is **not** inlined. Packs are published as supporting files next to the page (the Artifact tool allows 16 MB per file and 256 MB per artifact) and fetched on demand with a progress and retry path. A missing pack never breaks the game: the loader marks the cue as procedural and moves on.

**Codec risk:** Opus in WebM or Ogg plays in Chrome and Firefox. Safari support depends on version. The loader tests `canPlayType` at start. If Safari fails in QA, add an AAC (m4a) copy of each pack (about 1.5 times the size). Decide after the first Safari test, not before.

## 7. Positional audio, zones and emitters

### 7.1 Emitter types

| Type | Behaviour | Used for |
| --- | --- | --- |
| Point | fixed position | bell, oven, hearth, mill, crane |
| Moving point | follows an NPC or cart | worker actions, carts, footsteps |
| Line | plays from the nearest point on a polyline to the listener | cave river, stream, waterfall base, aqueduct |
| Area | plays from the nearest point on a polygon edge, full level inside | quarry floor, bazaar, mason's yard, sawpit, fields |
| Bed | 2D, no position, level set by zone weight | plaza, hill, wind, rain |

Line and area emitters are cheap: one `PannerNode` whose position is updated at 10 Hz to the nearest point.

### 7.2 Work sounds come from animation, not timers

A hit sound plays when the animation reaches its hit frame (brick set, nail strike, chisel tap, saw stroke), through an event hook. This keeps sound and picture tied and means paused or slowed work is silent or slow too.

**Distance levels of detail (TG):**
- 0 to 12 m: individual hits, full variants, HRTF (up to 16).
- 12 to 40 m: individual hits, `equalpower`, one variant, voice cap halved.
- Beyond 40 m: individual hits stop. The site's **loop** plays instead (HAM-10 for build sites, MAS-06 for the yard), with gain scaled by the number of workers active there: `gain = min(1, 0.25 + 0.15 * activeWorkers)`.
- A site's loop fades out when its last worker stops. Sites that are visible but silent feel dead, so the loop never drops below 0.25 while any work is active.

### 7.3 Named places

- **Quarry and resource sites** (from the Blacksmith and Resource Sites design): an area emitter over the working floor. Per-worker pick and drill hits use MAS-01 to MAS-05 variants until site-specific cues exist (gap list, section 9). A cart on rollers uses MAS-05 and a new cart rumble loop. Echo: the quarry is a bowl in the cliff, so it uses `R_stone` with a longer pre-delay of 40 ms (TG) for a slap-back off the far wall.
- **Bazaar:** area emitter for the market crowd. Crowd murmur (AMB-01) is one 2D bed whose level follows NPC count within 20 m (`gain = 0.2 + 0.8 * min(1, count / 25)`), plus up to three point emitters for stall chatter and haggle barks at the nearest stalls. C07 replaces C01 inside the area over 5 s. Coin and cloth sounds are new cues (gap list).
- **Caves:** the river is a **line emitter** along its polyline. The bed cue follows the flow step (CAV-02, 03, 05, 07), crossfaded over 3 s, with the flow level also driving a low-pass on the bed so Still is dark and quiet and Torrent is bright and wide. Spot sounds (drips, splashes, impacts) are random one-shots near the listener, rate by step: Still 1 drip per 3 to 6 s, Steady ripples every 2 to 4 s, Swift splashes every 1 to 2 s, Torrent impacts every 4 to 9 s (TG). Gauge pillar tones (CAV-10, CAV-11) are 2D and play **only on a step change**, never per frame, as the sheet requires.
- **Gorge rail:** the Torrent roar is loudest here. Keep the master limiter headroom for it (section 4).
- **Great Diviner Tower:** `R_hall` reverb inside, bell loudest at the top.

### 7.4 Reverb zones (impulse lengths are TG)

| Zone | Preset | Decay | Notes |
| --- | --- | --- | --- |
| Open hill, fields | R_open | 0.4 s | wet 8 percent |
| Plaza, stairs, yard | R_stone | 1.0 s | wet 14 percent |
| Player house, shops | R_house | 0.5 s | wet 10 percent, soft |
| Cave | R_cave | 3.0 s Still, 2.2 s Steady, 1.6 s Swift, 1.2 s Torrent | the roar masks the tail, so shorten it as the flow rises |
| Tower hall | R_hall | 2.2 s | wet 18 percent |

Zones are volumes in the world. Entering one crossfades the sends over 400 ms. Zone data comes from the same districts the engine already holds.

### 7.5 Occlusion

No raycasts. A simple **zone matrix**: sounds in another zone get a low-pass and a gain cut, with the doors in `open` or `closed` state changing the cut.

| Source and listener | Low-pass | Gain |
| --- | --- | --- |
| Same zone | none | 0 dB |
| Outside to inside, door open | 3.5 kHz | -4 dB |
| Outside to inside, door closed | 1.2 kHz | -12 dB |
| Cave to outside | 900 Hz | -14 dB |
| Behind a cliff face (hill to plaza across the drop) | 2.5 kHz | -6 dB |

### 7.6 Height and wind

Wind loudness and brightness rise with the player's height on the cliff (AMB-04, AMB-07, AMB-08 blended by altitude), and fall in the lee of walls. The climb from the gate to the tower is long, so the sound should change as the town drops away. Gulls (AMB-06) appear above a height threshold (TG).

## 8. Ambience and weather

- **Beds** (S-BED, 3 s crossfade): plaza day (AMB-01), plaza dusk (AMB-02), night wind (AMB-04), hill wind (AMB-07), grass (AMB-08), birds (AMB-10), crickets (AMB-11), wheat (AMB-12), night by water (AMB-17), rain (AMB-13, AMB-14). Beds are weighted by place and clock, and blended with weights that sum to about 1.2 at most.
- **Random one-shots** use a Poisson scheduler with per-cue rate, a minimum gap and a random direction at 8 to 30 m: pigeons, gulls, goat bells, owls, thunder, drips. No one-shot repeats the same variant twice in a row.
- **Clock events:** dawn, noon and dusk bells (BEL-01 to BEL-03) at 05:00, 12:00, 18:00; night toll (BEL-08) at 22:00 (TG). Each is a point emitter at the bell tower, heard across the whole city at S-LARGE falloff.
- **Weather:** light rain fades in over 20 s, heavy rain adds roof patter and drops the music by 2 dB. Thunder is a random one-shot only in heavy rain or a storm. Inside the house, rain is low-passed to 700 Hz with the roof patter kept. Rain on the water or the cave mouth adds a quiet hiss.
- **Lanterns:** AMB-03 is a point emitter per lantern, but only the nearest 4 play. They fade in at dusk with the lamplighting.

## 9. SFX by event, footsteps and gap list

### 9.1 Footsteps

Footsteps are driven by the walk animation's foot-plant frames, for the player and for NPCs within 12 m (TG).

| Surface (from the path wear tier) | Walk | Run |
| --- | --- | --- |
| Grass, untouched | FOOT-01 | FOOT-02 |
| Packed dirt, worn trail | FOOT-09 | FOOT-09 at +10 percent pitch |
| Gravel, tier 1 | FOOT-03 | FOOT-04 |
| Cobbles | FOOT-05 | FOOT-06 |
| Flagstone, tier 5 | FOOT-11 | FOOT-11 harder |
| Plank deck | FOOT-07 | FOOT-08 |
| Mud, after rain | FOOT-10 | FOOT-10 |
| Stubble or straw | FOOT-12 | FOOT-12 |
| Shallow water | WAT-06 then WAT-07 loop | same |
| Wet cave rock | CAV-13 | CAV-13 |

Level scales with speed and body size (children +2 semitones and -3 dB, heavy porters -2 semitones, TG). Only the nearest 6 footsteps play. The surface is read from the path wear field under the foot, so a path the town wears in changes what the player hears underfoot. That is a quiet reward for the footpath system.

### 9.2 Event to cue map (summary)

| Game event | Cue |
| --- | --- |
| Brick set, tap, course finished | BRK-03, BRK-04, BRK-08 |
| Mortar scoop and spread | BRK-01, BRK-02 |
| Ladder climb, load, hod lift and set down | LAD-01, LAD-02, LAD-04, LAD-06 |
| Plank deck work | LAD-08 loop |
| Saw stroke, log drop | SAW-01 or SAW-02 loop, SAW-06 |
| Nail, peg, lash | HAM-01, HAM-02, HAM-04 |
| Crane lift and lower | HAM-06 loop, HAM-07 |
| Chisel, mallet, block set down | MAS-01, MAS-02, MAS-04 |
| Mill running | MIL-01, MIL-02, MIL-03 loops |
| Oven burning, bread in, loaf checked | OVN-01 loop, OVN-03, OVN-04 |
| Gauge step up or down | CAV-10, CAV-11, with BEL-07 |
| Door, chest, lantern, divining pool | DOR-02, HOU-01, HOU-03, WAT-08 |
| Quest start, complete, choice | C35, C36 with UI-05, C37 |
| UI | UI-01 to UI-16 |
| Build finished | C19 with BRK-08 and a settle puff |

### 9.3 Gaps the cue sheet does not cover (proposed new cues, Tier 0 recipe)

These come from systems added after the sheet: shops, blacksmith, resource sites, paths, QoL, money.

| ID (proposed) | Need | Tier 0 recipe |
| --- | --- | --- |
| SMI-01 to 06 | Blacksmith: anvil strike (by tool tier), bellows, quench hiss, forge roar loop, tongs clank, tool crafted chime | Bronze: bandpassed noise click plus a 2.5 kHz sine ring; iron lower; steel brighter. Hiss: filtered noise burst. |
| QRY-01 to 05 | Quarry: pick strike, wedge and feather, rubble slide, cart rumble loop, rock settle | Impulse plus resonant band; noise gates; low brown-noise rumble |
| FRM-01 to 04 | Fields: scythe swish, sheaf thump, planting, harvest chime | Shaped noise sweeps; thump |
| SHP-01 to 06 | Shops and bazaar: stall cloth flap, coin handover, purse jingle, scales, haggle murmur, awning flap | Metal partials; filtered noise |
| ECO-01 to 04 | Money: drip, shell and ring coin sounds (10 drips to a shell, 100 to a ring), buy, sell | Detuned bell partials, pitch rises per denomination |
| PTH-01 to 03 | Paths: flag laid, paving laid, paving complete | Mallet knock; stone set |
| TRV-01 to 04 | Cart and lift fast travel: wheels, creak, rope winch, arrival chime | Noise and sine modulation |
| OFF-01 | Offline progress summary (8 day cap) | Warm rise plus UI-03 |
| WLK-01 | Stair step on stone steps (a distinct hollow tap for the long climb) | FOOT-11 variants at lower pitch |
| NPC-xx | Mumble blips per character (section 10) | Formant synth |

Effort to write these: S for Tier 0. For recorded versions they go on the audio generation list with the other prompts.

## 10. Voice and barks

### 10.1 Dialogue voice

- **v1: text with a per-character mumble.** While a line types or shows, a short formant blip plays at a rate matched to the text speed. Pitch, formant and rhythm come from the Voice Direction Sheet (age, register, pace). Example: Brannoc low and slow, Ilun high and quick, Ysolt very slow and hushed. Blips are quiet (-24 dB, TG), have a hard cap of 8 per second and never play for ambient chatter.
- **v2: recorded or synthesised full lines for key scenes** (Selvari tour, Queen Ysmeine scenes, quest completions). The 25-character sheet is ready for this. This needs the open decision on voice talent or a TTS tool. Not in v1.
- Subtitles are always on screen for any voiced line.

### 10.2 Barks

A bark is a short line (1 to 4 s) an NPC says in the world. The dialogue pages already have bark lines (for example `rhosyn.bark.cave.01`, `pell.bark.cave.02`, `bark_haggle_odalys`).

- **Rate limits (TG):** each NPC 45 s cooldown, each character type 20 s, global no more than 1 bark per 4 s within 15 m, and none during dialogue.
- **Triggers:** player proximity (greeting, once per 5 minutes per NPC), flow step change (wardens and seers), work milestone, weather, dusk, festival, haggle at stalls.
- **Priority:** warning barks (Torrent) beat ordinary ones and may duck the music by 4 dB.
- **Playback:** positional (S-LOCAL, max 25 m), with the zone reverb and occlusion. Subtitles show only within 10 m and in line of sight.
- **Asset plan:** about 12 barks for each of the 25 characters, about 3 s each, about 900 s in all (about 4 MB Opus, about 86 MB if all decoded). Decode on demand: LRU of 6 characters (about 21 MB resident). Without recorded barks, a bark shows as a speech bubble plus the mumble.
- **Never explain the magic in voice.** Play the river as weather, as the sheet says.

## 11. Testing and tooling

- **Debug panel** (inside the engine's performance overlay, E0): voices by group, bus meters, current primary cue, active layers, next quantised change, memory used per pool, last 10 events.
- **State simulator:** a console command to set the state vector (`audio.set({place:'cave', flow:'swift', clock:'night'})`) so every row of the resolver can be played without playing the game.
- **Offline loudness test:** render N seconds of a scripted state sequence with `OfflineAudioContext`, measure short-term LUFS and true peak in Node or headless Chromium, and fail the build if the targets in section 4 are missed. This works with Tier 0 sounds, so the mix is verified before any recordings.
- **Loop test:** every loop asset plays twice end to end in the offline renderer. The seam must differ by less than 3 dB in a 50 ms window (TG).
- **Transition matrix test:** for every pair of cues the resolver may switch between, assert a legal transition exists (key rule, bar quantisation, crossfade time) so no switch is a hard cut.
- **Cap and leak test:** run the debug state simulator for 10 minutes; node count and decoded memory must return to the budget.
- **Real listening pass** is still needed from a human. Automated tests cannot judge taste.

## 12. Build order (ranked, with effort)

| # | Step | Effort | Delivers |
| --- | --- | --- | --- |
| 1 | `OortAudio` core: context, buses, master limiter, resume on click, settings and save, voice pool, debug panel | S | Silence becomes controllable; sliders work |
| 2 | Procedural SFX kit and cue table: UI, footsteps by surface, bell, doors, house, water, build tools | M | First audible game, no files |
| 3 | Zones, reverb IRs, emitters (point, line, area), distance LOD and occlusion matrix | M | Quarry, bazaar and caves sound placed |
| 4 | Ambience beds, clock events, weather, random one-shots, height and wind | M | The city has a day |
| 5 | Music resolver and Tier 0 procedural score for the core cue set | L | Adaptive music by place, time, flow and omen |
| 6 | Cave flow audio (beds, spot rates, gauge tones, C25 to C30 logic) | S | Torrent feels dangerous |
| 7 | Barks, mumble synth, subtitles | M | NPCs speak |
| 8 | Pack loader, streamed music engine, LRU, Tier 1 asset swap | M | Recorded audio can replace any cue |
| 9 | Automated mix and loop tests | S | A loudness safety net |
| 10 | Recorded music stems and full-scene voice | L (content) | Final score and voice |

Steps 1 to 4 can ship in the first two game builds. Steps 5 to 7 follow. Step 8 only matters once recorded files exist.

## 13. Integration contract for the game thread

The audio module needs these from the game or engine, and gives back one small API.

**Needs:** game clock and day; the district or zone at a position; flow step per cave river; wear tier under a foot; animation hit and foot-plant events; per-site active worker counts; NPC counts near a point; quest, dialogue and festival state; weather state; omen state; camera pose; the named RNG stream.

**Gives:** `OortAudio.init(OORT)`, `.resume()`, `.update(dt)` (cheap), `.set(stateOverrides)` for tests, `.emit(cueId, {pos, gain, pitch})`, `.bark(npcId, kind)`, `.setZone(id)`, `.settings`, `.debug()`.

**Rules:** no audio code runs in the sim step; events are fire-and-forget; a missing cue or asset must degrade to its procedural recipe or silence, never throw; audio failure must never stop the game.

## 14. Open questions for Forest

- **Recorded assets:** where do they come from? Options are the audio generation prompts already in the sheets, an openly licensed library, or a composer. Procedural stays as the fallback in every case. Licences must allow commercial use.
- **Voice:** accept v1 (text plus mumble, barks only), or commission full voice-over for the main cast?
- **Safari support:** how important is it? It decides whether to ship an AAC copy of every pack.
- **Mobile:** is a phone version a target? It changes the budgets in section 6.
- **Reference playlist:** the Spotify playlist in the Sound and Music Plan is a mood reference only. No tracks are copied.

## Change log

- 26 Nov 2026: v1.0 drafted from the Sound and Music Plan and the three audio sheets.
