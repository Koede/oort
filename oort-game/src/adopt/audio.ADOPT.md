# audio: procedural soundscape (issues #165, #135, #136)

One adopt module: `src/adopt/audio.py` (group prefix `OAUD`, a single `const`). It inlines the whole sound engine, so there is no new asset, no network and no sample file.
Nothing here is recorded: every sound is Web Audio synthesis, and a later sample bank can replace single voices by name (harp, flute, marimba, glass, bell, step surfaces).

## What the player gets
- **Music per district**, instrumental: market (D dorian, harp), harbour (A aeolian, flute), farm and mill (G mixolydian, harp), works (E dorian, marimba), heights and the Crown (C lydian, flute plus a choir pad), caves (phrygian, sparse glass plucks).
  Each theme has its own chord walk and a short signature melody that returns in different chords. Chords overlap, so the pad breathes.
- **It reacts.** Time of day (pad brightness, dawn arpeggio, bell voices at night, flute turns to harp in rain), weather (rain slows and darkens it, a storm leaves only the pad, fog adds reverb), and the town's mood from `OORT.cityMood`
  (grief: minor and slow, feast: major, faster, with a soft hand drum, strain: phrygian colour).
- **First hour quiet and slow.** Melody gaps and loudness depend on population (`agents.length`) and on the first five minutes of each session, never on a day number. A young town gets a faint pad and one phrase every half minute or so.
- **Ambience:** wind (louder with height and gusts, whistle in a gale), sea (swell, wave crashes, direction pan, louder near the edge and on the piers), rain (roof filter indoors), thunder in storms, mill-race water (panned toward the mill),
  crowd murmur (counts people within 22 m, plus vowel-like blips), birds (dawn chorus, three phrase types, thinner in grief), gulls near the sea, crickets on warm nights, owls late at night, cave air and drips, a dusk bell (three strikes) and a dawn bell (one).
- **Footsteps** locked to the camera bob, by surface: grass, dirt, gravel, stone (paved), wood (piers, boardwalk, floors, bridges), snow, sand, rug, water; wet ground adds a splash tick; running is louder.
- **Old `tone()` beeps** now sound like chimes, mallets, tool taps and thuds by pitch and length. Tool taps from `wsSound` pan left or right toward the work.
- **Indoors and under water:** the world bus is low-passed (indoors about 1.4 kHz, under water about 420 Hz), reverb rises indoors and in caves.
- **Settings (O) > Sound:** master, music, ambience, effects and voices sliders, a mute box, saved in `localStorage` (`oort.audio.v1`). Key **0** mutes. Browser read-aloud volume follows the voices slider.
- `OORT.audio`: `cfg`, `set(bus,value)`, `mute()`, `state`, `debug()`.

## Reps (all anchors match once)
1. `function tone(...)` gets the engine prepended and calls `OAUD.tone(f,d,v,t0)` first (falls back to the old oscillator when the engine is not up).
2. The AudioContext creation line also calls `OAUD.init(AC,NG)`. `init` shadows `AC.destination` with the effects bus, so the older direct connections (cave noise, worksite taps, smith, gulls) are mixed too, and re-routes the cave noise gain onto the ambience bus.
3. The frame loop calls `OAUD.frame(dt)` after `wsTick(dt)` (footsteps, camera right vector).
4. `wsSound` is split in two so tool taps know where they happened.

## Cost
Persistent graph: about 40 nodes (six noise beds, a few oscillators, one convolver). Per note and per footstep: 3 to 9 short-lived nodes. State is read at 4 Hz and the camera vector per frame; no allocation in the frame hook.
The context suspends when the tab is hidden or muted.

## Test
- Build and smoke: `OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js`.
- Offline audio checks (no speakers needed): `node qa/audio-offline.js [outDir]` renders 16 scenes with an OfflineAudioContext in headless Chromium and checks level (RMS dBFS), 3 dB of headroom, no clipping or NaN, melody and bird counts, muffling indoors and under water, footstep count,
  that the music ends in the expected theme after a district walk, and that mute is silent. It also writes one WAV per scene to `qa/results/audio`.

## What was NOT verified by ear
Nothing here was listened to: the sandbox has no speakers. Levels, spectrum balance and behaviour are measured, but taste (melodies, timbres, how loud the sea sits against the music, whether the harp or flute are pleasant) needs a human ear.
Every number is a tuning constant at the top of each section in `audio.py` (`THEMES`, bus gains in `update`, per-layer levels).
Not built: NPC footsteps, per-building tavern murmur, recorded voices, a world-space HRTF panner (panning is equal-power left/right), and an in-game audio test button.
