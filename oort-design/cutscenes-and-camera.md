# Design: Cutscenes, Camera and Photo Mode (v1.0)

26 Nov 2026. Owner: cutscenes and camera specialist. Design only; no live code changed. Reads with: Staged opening and tour (`oort-dialogue/selvari.md` OPEN-S1 to S5, TOUR-S1 to S8), Queen first meeting (`queen-and-court.md` QF_01 to QF_END), QoL and Synergy (items 1, 7, 14, 15, 16), Engine Plan v1.0 (clock, events, scheduler, save). All numbers marked TG are tuning guesses.

## 0. Summary and ranked build order

Today the game has one camera: first person, fov 72, near 0.12, far 2600, eye height 1.68 plus a 0.045 bob (`base.html` lines 61 and 649). Before the game starts it idles with a slow yaw sway. Everything below is a layer on top of that camera, driven by the engine clock and event bus, and none of it touches simulation state. A cutscene can pause the sim clock, hand the camera to a timeline, and give it back.

Design stance: Oort is a walking game, so the player's eyes are the default and cinematics are short, skippable, and mostly "guided looks" that keep the player's body in the world rather than cutting away. Long cuts are reserved for the Queen's court, the time-lapse and the festival opening.

| Rank | Piece | Effort | Payoff | Why this order |
| --- | --- | --- | --- | --- |
| 1 | Camera rig with modes and blends (section 1) | M | High | Everything else needs it |
| 2 | Accessibility: skip, reduced motion, subtitles (section 7) | S | High | Must exist before any scripted camera ships |
| 3 | Timeline player and JSON format (section 3) | M | High | One scheduler plays every scene |
| 4 | Conversation framing (1.3) | S | High | Used constantly; replaces the freeze of the player's view |
| 5 | Opening minute (section 5) | M | Very high | First impression |
| 6 | Selvari's tour paths (2.2) | M | High | Reuses timeline player |
| 7 | Photo mode, capture and filters (section 6) | M | High | Free marketing, cheap on top of the rig |
| 8 | Builder view (1.4) | M | Medium-high | Core fantasy of watching bricks rise |
| 9 | Queen's first meeting (2.3) | S | High | Content exists; shots are simple |
| 10 | Construction time-lapse (2.5) | M | Medium-high | Needs sim snapshots |
| 11 | Festival openers (2.4) | M | Medium | 16 festivals, but 4 reusable templates |
| 12 | Fast-travel ride camera (2.6) | S | Medium | Waits for QoL item 1 |

## 1. Camera rig

One camera object (`cam`), one controller (`OORT.cam`), a small stack of modes. Only one mode owns the camera at a time; changes always blend.

### 1.1 Modes

| Mode | Owner | Input | Notes |
| --- | --- | --- | --- |
| `walk` | player | mouse look, move keys | Today's camera. Fov 72 (TG), eye 1.68 m, bob 0.045 m. Bob scales with the reduced-motion setting. |
| `talk` | conversation | none, optional nudge | Section 1.3. Player body stays in place. |
| `build` | player | orbit, pan, zoom | Section 1.4. Free hover camera over the town. |
| `cine` | timeline | none (skip only) | Section 3. |
| `photo` | player | free fly, tilt, fov | Section 6. Pauses sim or runs it slow. |
| `ride` | fast travel | none (skip) | Section 2.6. |

State machine: `walk` can go to `talk`, `build`, `photo`, `cine`, `ride`. `cine` returns to the mode it came from. `photo` can be entered from `walk` or `build` only, never during `cine` or `talk`. If a scene needs to start while the player is in `build` or `photo`, the rig first blends back to `walk` (0.8 s TG) at the player's body.

### 1.2 Blend rules

- Every change of owner is a blend: position and rotation interpolate with smoothstep, fov separately, default 0.8 s (TG). Hard cuts are only allowed inside a timeline and only when the shot says `cut`.
- Rotation blends by quaternion slerp, never by Euler angles, so pitch and yaw never swing the long way round.
- The player's yaw and pitch are kept. When a scene ends, `walk` resumes from the player's own yaw and pitch (not the scene's), except for the opening and the tour where the last shot ends on the player's own forward direction so there is no jump.
- Camera collision (build, photo, ride): a sphere of 0.35 m (TG) pushes out of terrain and finished building meshes, using the same height lookup the walk mode uses. No ray-casting against bricks.
- Near plane stays 0.12 in walk and talk. In photo and build it rises to 0.4 to reduce z-fighting at distance.

### 1.3 Conversation framing

Goal: when the player talks to a named person, the camera eases into a comfortable over-the-shoulder two-shot without taking control away from the player's body, and eases back on close.

- On `dialogue.open(person)`: compute the midpoint between player and speaker. Place the camera 1.6 m (TG) behind and 0.45 m to the side of the player, eye height 1.55, aimed at the speaker's chest-to-face line (a point at 1.45 m on the speaker). Fov narrows 72 to 54 (TG) to give a portrait look. Blend 0.6 s.
- The speaker's head bone looks at the camera when it speaks and at the player when the player replies (uses the existing `L_Hand`-style bone access in `chars.js`; a `lookAt` target is all that is needed).
- Child speakers: lower the camera to 1.2 m. Seated speakers: aim at 1.1 m. The Queen and her court use the dedicated 2.3 framing.
- Crowded space: if a body or building blocks the line (a short sphere cast on the 8 m spatial hash, not on meshes), try the other shoulder, then fall back to straight-on at 1.2 m.
- Depth of field is photo-mode only; conversations use a very light vignette (0.15, TG) that follows the speaker's pill colour.
- Player can still tap a key to peek: holding Alt returns look control to the player while the dialogue box stays open (a gentle accessibility and comfort option).
- Closing the dialogue blends back to `walk` in 0.5 s.

### 1.4 Builder view

A town-scale hover camera for watching construction and planning, entered with a key (B, TG) from `walk`.

- Orbit around a focus point. Focus starts on the nearest active site or, if none, the player's feet. Zoom 6 to 220 m (TG), pitch 10 to 80 degrees. Pan with right mouse or edge scroll. Fov 45.
- The focus follows terrain height so it never dives under a hillside. At 8 active sites a "next site" key cycles between them.
- Roofs of finished buildings fade to 40 percent opacity within 18 m of the focus (TG) when the pitch is above 55 degrees, so you can see people and scaffolds inside. This is a shader alpha only, no remesh.
- The player body is hidden in `build` and a small ground ring marks where it stands. Pressing Esc or B drops the camera back to the player.
- Time controls (QoL item 7) stay available here, and the engine perf overlay is unaffected.
- Needs overlay (QoL item 6) and the waypoint trail (item 2) are most useful here.

### 1.5 Settings the rig reads

Field of view (60 to 90), head bob (off, light, normal), camera shake (off, light, normal), mouse smoothing, invert Y, hold-to-peek or toggle, camera-relative or character-relative movement. All stored in settings, none in the save of the world.

## 2. Scripted sequences

All sequences are timelines (section 3) and use the same skip rules (section 7). Shots below name the **camera move**, **length (TG)** and **what the player still sees**. The camera moves are tuned to feel like a held lens: low-amplitude handheld drift (0.01 m, 0.3 Hz, off with reduced motion), never whip pans.

### 2.1 Opening (summary; shot list in section 5)

OPEN-S1 to S5 start the player on the hamlet green (Greenledge, full seasons) and take them to the Plaza. The camera is `cine` for the first 30 seconds, then hands over to `walk` at the edge of the green and never leaves the player's eyes again; Selvari's lines continue as `talk` barks without framing, so walking is never interrupted.

### 2.2 Selvari's tour

The tour has 8 stops and a closing (TOUR-S1 to S8, plus CLOSE). Design rule: the tour is walked, not watched. Each stop gets a short "stop reveal" (about 6 s, TG) when the player enters its trigger radius, then returns to walk. The reveal frames what Selvari is talking about with a slow dolly, while the player's body keeps walking at a gentle slow-down (speed x0.4, TG) so they never feel frozen.

| Stop | Reveal framing | Length | Beat |
| --- | --- | --- | --- |
| 1 Cliff Gate | Look up to the keystone lamp hook, then tilt down the third wet step | 6 s | "Mind the third step" lands on the tilt |
| 2 Plaza and Gauge Pillar | Slow orbit 90 degrees around the pillar; cut the music for 2 s at the toll (Still means silence) | 7 s | Silence reads loudest |
| 3 Mason's Yard | Rack from the banker to the nearest ladder climber and up the scaffold | 6 s | Shows bricks laid by hand |
| 4 Sawpit | Low shot from the lower sawyer's side, sawdust in the foreground | 5 s | Rhythm of the saw |
| 5 Windmill and Bakery | Pan from the turning sails down the flour chute to the bakery chimney smoke | 7 s | Wheat, flour, bread chain in one move |
| 6 Market Steps | Parallax up the steps, stalls passing the lens | 6 s | Prices follow the water |
| 7 and 8 | Per the tour script; reuse "look up" and "river view" templates in section 3.5 | 6 s each | |
| Closing | Pull back wide as Selvari leaves frame; hold on the player's view of the whole town for 3 s | 6 s | Hand-over to free play |

If the opening ran, skip Stop 1's reveal (the script already says to start at Stop 2). If the player is silent, TOUR-S*-SILENT plays and the reveal is shortened by 2 s.

### 2.3 The Queen's first meeting (QF_01 to QF_END)

A short staged scene with real framing, because it is the first time the player sees the ruler.

1. Enter: the player is guided to the "light spot" on the audience floor (QF_01 says "Stand where the light falls"). Camera starts wide on the hall, ice-pale light shaft on the floor, Queen small on her dais. 3 s (TG).
2. Push in slowly to a medium shot of Ysmeine at eye level, slightly low angle (camera 1.2 m, aimed at 1.55 m). QF_01 to QF_04. 14 s.
3. QF_04 asks the player's name: cut to an over-the-shoulder from behind the Queen, so the player's face (never shown, first person) is replaced by the player's silhouette in the light. The name prompt appears. 4 s.
4. QF_05 and QF_CHOICE: back to medium. Choice buttons show; camera holds still (no motion while the player reads and chooses).
5. QF_06A to C: reaction close-up on Ysmeine, 3 s, with a different small gesture per branch (A: a dismissive finger, B: a tilt of the head, C: a half-smile).
6. QF_07 and QF_END: slow pull back to wide; the Queen's guard steps aside. Control returns in `walk` with the player facing the door, yaw set so the first step is forward.
- Sets flags `Q_MET` and `Q_STONE_VIEW` as written; the scene adds none.
- The Queen's ice breath and snow motes are a particle system tied to her bone, off with reduced motion.

### 2.4 Festival openers

16 festivals, 4 camera templates. Each festival points at a template and gives a list of anchor names; no unique shot per festival is needed.

| Template | Used for | Move | Length |
| --- | --- | --- | --- |
| Rise | Dawn festivals (lamp, bread, spring) | Start on the first sun hitting the Gauge Pillar, tilt down to banners rising, then pan across stalls opening | 12 s |
| Procession | Temple of the Rising Water, bell festivals | Follow-camera 6 m ahead of the procession on a spline, showing faces | 14 s |
| Stage | F05 (Queen's audience on Torrent), auctions, plays | Wide to the Festival Stage, cut to the Herald, then the Queen's balcony | 12 s |
| Night lights | Lampday Night Market, lantern festivals | Overhead descent from the cliff top through lanterns to the plaza | 14 s |

- A festival opener plays only if the player is within 120 m of the festival's anchor or has opted into "always show". Otherwise a one-line banner announces it (QoL item 14's end-of-festival summary stays as is).
- It never plays while a need is red (item 14 rule) or while the player is in a conversation.
- No fast flashes: lantern light never blinks above 2 Hz (TG).

### 2.5 Construction time-lapse

For one lot: the player selects a site and chooses "Watch it rise". The engine replays the lot's stored build timeline, not a recording of the world.

- Data: the lot already saves `kind, x, z, rot, y, seed, placed, startDay, doneDay, builders` and the blueprint regenerates from its seed (Engine Plan section 6). So the time-lapse re-simulates the placement order of pieces on a throwaway instance pool, sped up, with no extra save data.
- Camera: a three-pass spline. Pass 1 wide orbit at 40 m, pass 2 closer at 18 m following the highest course, pass 3 a close pass of the finished facade at 6 m. Fov 40.
- Length: fixed 20 s (TG) however long the build took. Course placement speed is scaled to fit; builder figures are replaced by dust puffs and the sun runs fast, so day and night flicker is smoothed: no blink faster than 2 Hz, brightness changes are eased over at least 0.4 s.
- Triggers: manual, or automatically offered when a building the player sponsored or entered finishes ("Watch the House of X rise?", dismissible and never repeated more than once per building).
- Photo mode can start from the last frame.
- Needs the engine's chunk and pool modules (E3 and E5) to be adopted first. Until then it is not built.

### 2.6 Fast travel ride

QoL item 1: cart or hoist between lantern posts with a skip. The ride camera is a smooth follow shot: 3rd person, 4 m behind and 2 m above the cart along the footpath spline, fov 62, with a 0.5 s fade at both ends. Skip jumps to the arrival frame. In a lift, the camera stays inside looking up the shaft. Disabled during `cine` and during quest items that must be walked, per item 1.

## 3. Cinematic tool format

A cutscene is one JSON file, a **timeline**. A single scheduler plays any timeline. The scheduler is small: a sorted list of cues, a clock source, and a set of handlers.

### 3.1 Concepts

- **Timeline**: named scene with length, entry conditions, and tracks.
- **Track**: one kind of cue stream: `camera`, `actors`, `dialogue`, `audio`, `fx`, `sim`, `ui`, `flags`.
- **Cue**: `{ t, ... }` at time `t` seconds from the scene start; `dur` for ones that last.
- **Anchor**: a named world point or actor (`@gate_keystone`, `@selvari`, `@pillar`). Anchors are resolved at play time so scenes survive layout growth: nothing hard-codes world coordinates, because the town is organic and keeps changing.
- **Clock source**: `real` (default) uses wall time and is unaffected by the sim scale; `sim` uses the game clock, only for time-lapses.

### 3.2 Schema

```json
{
  "id": "OPENING_MINUTE",
  "version": 1,
  "length": 64,
  "skippable": true,
  "skipTo": "end",
  "when": { "once": true, "flagsNot": ["OPEN_DONE"] },
  "sim": { "pause": false, "scale": 1 },
  "controls": { "movement": "locked", "look": "locked" },
  "cameraMode": "cine",
  "tracks": {
    "camera": [
      { "t": 0,  "shot": "set",   "pos": "@gate_far_low", "target": "@gate_arch", "fov": 62 },
      { "t": 0,  "move": "dolly", "to": "@gate_arch_close", "dur": 9, "ease": "inOutSine" },
      { "t": 9,  "move": "tilt",  "toTarget": "@cliff_face", "dur": 5, "ease": "inOutSine" },
      { "t": 14, "shot": "cut",   "pos": "@selvari_shoulder", "target": "@selvari_face", "fov": 50 },
      { "t": 30, "handoff": "walk", "blend": 1.2 }
    ],
    "actors": [
      { "t": 0,  "who": "@selvari", "do": "stand", "at": "@gate_arch_left", "facing": "@player_spawn" },
      { "t": 14, "who": "@selvari", "do": "gesture", "name": "turnHalf" },
      { "t": 30, "who": "@selvari", "do": "walk", "to": "@first_landing", "speed": 0.9 }
    ],
    "dialogue": [
      { "t": 4,  "line": "OPEN-S1-01" },
      { "t": 14, "line": "OPEN-S2-01", "onPlayerTrigger": "gate_arch" }
    ],
    "audio": [
      { "t": 0, "cue": "wind_gate", "fadeIn": 2 },
      { "t": 9, "cue": "river_hum_far", "fadeIn": 4 }
    ],
    "fx": [
      { "t": 0, "name": "fade", "from": 1, "to": 0, "dur": 2 },
      { "t": 4, "name": "mist", "density": 0.4, "dur": 20 }
    ],
    "flags": [
      { "t": 30, "set": "OPEN_S2_SEEN" }
    ]
  },
  "end": { "set": ["OPEN_DONE"], "emit": "scene.done" },
  "skipEnd": { "teleportPlayerTo": "@plaza_arrival", "setFlags": ["OPEN_DONE"], "seedDialogue": "OPEN-S5-03" }
}
```

### 3.3 Cue vocabulary

| Track | Cue | Meaning |
| --- | --- | --- |
| camera | `shot: set / cut` | Place the camera immediately (`cut` marks a deliberate hard cut) |
| camera | `move: dolly / orbit / tilt / pan / crane / follow / spline` | Animate with `to`, `dur`, `ease`; `orbit` takes `center`, `degrees`; `spline` takes anchor list |
| camera | `fov`, `dof`, `roll` | Lens changes; roll is off under reduced motion |
| camera | `shake` | `amp`, `hz`, `dur`; ignored under reduced motion |
| camera | `handoff` | Give the camera to `walk`, `talk`, or `build` with a blend |
| actors | `stand / walk / gesture / lookAt / emote / hide / show` | Uses the person's existing animation set; `lookAt` drives the head bone |
| dialogue | `line` | Plays a dialogue row by id (the dialogue engine already holds the ids), with subtitle and optional `onPlayerTrigger` wait |
| dialogue | `choice` | Opens a choice node and waits for the player; the timeline pauses until resolved |
| audio | `cue`, `music`, `duck` | Named sound events, music layers, ducking |
| fx | `fade`, `mist`, `snow`, `lightShaft`, `colorGrade`, `vignette` | Screen and world effects; each declares `reducedMotion: "off"` or `"static"` |
| sim | `pause`, `scale`, `snapshot`, `restore` | For the time-lapse only; scenes never write sim state otherwise |
| ui | `hideHud`, `banner`, `letterbox` | Letterbox bars 0 to 8 percent height, never above 8 |
| flags | `set`, `clear` | Writes narrative flags (same as dialogue flags) |
| any | `waitFor` | `{event, timeout}`: hold the timeline until a bus event or timeout |
| any | `if` | `{flag or cond, then:[...], else:[...]}` small inline branch |

### 3.4 Playback rules

- Cues are sorted at load. The scheduler advances by real dt and fires each cue once (no re-fire after skip or seek).
- `waitFor` and `choice` stop the timeline clock; the camera keeps its last frame, with its handheld drift still running (so frozen frames never look dead).
- Scenes emit the bus events `scene.start`, `scene.cue`, `scene.skip`, `scene.done`, and each owns one save key (`cine`) storing `seen: { id: version }` and the last timeline id. A scene replays only if `once: false` or its version number is raised.
- Authoring: JSON files live in `oort-game/cine/*.json`, loaded and inlined by `build.py` like dialogue. A lint script checks that every `line` id exists in `dialogue.json`, every anchor name is declared, all tracks are in order, and `length` equals the last cue time or more. A debug key (F4) opens a scrubber overlay: play, pause, step cue, jump to time, and free fly to inspect a shot.
- Pausing: Esc during `cine` shows the pause menu (the timeline pauses, audio ducks). Skip lives in that menu and on a hold-key.
- Interaction with the sim: by default `sim.pause` is false, so the town keeps living behind the scene. The Queen's scene pauses the sim clock (it is a closed room) and the time-lapse scales it.

### 3.5 Shot templates

Reusable macros so scene authors write less. A template expands to normal cues.

| Template | Parameters | Expansion |
| --- | --- | --- |
| `lookUp` | target, dur | Tilt from eye height to the target, 0.2 s hold |
| `riverView` | target, dur | Slow pan along the river channel to the gauge |
| `rack` | a, b, dur | Re-aim from anchor a to anchor b with fov narrowing 8 degrees |
| `orbit90` | center, radius, dur | Quarter orbit with eased ends |
| `reveal` | target, dur | Dolly back 3 m while panning to include the target |
| `reaction` | who, dur | Close-up on a face, fov 38 |
| `establish` | anchor, dur | Wide, high 25 m, fov 55 |

### 3.6 Engine hooks

Implementation fits the engine plan without new patches: `OORT.cine` registers one `frame` system and subscribes to bus events (`dialogue.open`, `lot.done`, `day.dawn`). Timelines need anchors from `OORT.anchors.register(name, () => Vector3)`; the game registers named points (gate arch, pillar, bakery, plaza centre, Queen's dais) and uses sim data for dynamic ones (nearest active site, procession leader). Camera writes go only through `OORT.cam`, never `cam.position` directly.

## 4. Camera feel guidelines (for whoever tunes it)

- Ease every move; no linear motion. Default `inOutSine`; use `outCubic` for arrivals.
- One idea per shot; at most 14 s per shot, usually 4 to 8.
- The player's eye height (1.68 m) is the reference; all cinematic heights are justified against it (low shots 0.8 to 1.2 m, high establishing shots 20 to 40 m).
- Keep the town's colour language: cool pale light for the Queen, warm lantern light for the plaza, river blue only at the cave mouths (Figma Building Style Guide).
- Avoid dutch angles and roll except for a Torrent moment (max 3 degrees, off under reduced motion).
- Sound leads picture by 0.3 s on cuts.

## 5. Shot list: the opening minute (64 s, TG)

Scene id `OPENING_MINUTE`. First 30 seconds are `cine`; then `walk` takes over on the player's own feet. Lines are OPEN-S1 to S3 from `selvari.md`.

| # | Time | Shot | Camera | Sound and line |
| --- | --- | --- | --- | --- |
| 1 | 0 to 3 s | Black fades up on the hamlet green at ground level, spring light and a lantern swaying | Static low, fov 60. Fade from black 2 s | Wind over the grass, creak of the lamp hook |
| 2 | 3 to 12 s | One-shot dolly forward across the green toward the stairs; the light blooms | Slow dolly 9 s, handheld drift on | OPEN-S1-01 (Selvari off-camera: "You found the green...") |
| 3 | 12 to 17 s | Reverse on Selvari at the edge of the green; she half turns, the stairs and the drop behind her | Shoulder shot, fov 50, 0.9 m high | OPEN-S1-02 ("Turn around slowly...") |
| 4 | 17 to 24 s | Player's view releases here (the camera blends to eye height); the cliff drop opens | Blend into player's eye, 1.2 s. Slow tilt down the stairs and cliff, then up to the terraces | OPEN-S2-01. Music enters: low strings and the river hum |
| 5 | 24 to 30 s | Control returns at the railing; a small "move" prompt appears | Hand-off to `walk`, blend 1.2 s | OPEN-S2-02 (river thinking) |
| 6 | 30 to 38 s | Free walking: Selvari at the railing. A soft light pulse points at the Plaza; far towers of the Queen glow | `walk` with a 3 s optional "look at" assist toward the Queen's towers when OPEN-S3-03 plays (the camera drifts 15 degrees over 2 s and releases, off under reduced motion) | OPEN-S2-03 |
| 7 | 38 to 44 s | Baker calls up the stairs; a spot of warm light and smoke from the bakery stall | `walk`; if the player is within earshot, a tiny pan toward the baker (10 degrees) | OPEN-S2-04, OPEN-S2-05 |
| 8 | 44 to 54 s | Selvari steps close and introduces herself; `talk` framing (1.3) | Over-the-shoulder, fov 54, blend 0.6 s | OPEN-S3-01 to S3-05, with reply choices |
| 9 | 54 to 64 s | After the reply, she walks ahead; camera releases to `walk` as she goes down the first stairs | Release blend 0.5 s | OPEN-S4-01 or S4-02; the tour begins and OPEN-S5 plays at the Plaza |

Notes:
- Shots 1 to 4 and 8 are timeline `cine`/`talk`; shots 5 to 7 and 9 are free movement with timed cues, so the opening is mostly the player's own view.
- Skip: holding the skip key during shots 1 to 4 jumps to the railing (shot 5) in 0.6 s with a fade. Skip in shots 6 to 9 fast-forwards lines, does not remove the first Plaza arrival.
- Weather: opening is always golden early morning, flow Steady, so a good lighting shot is guaranteed; the Queen's towers are visible from the railing.

## 6. Photo mode

Goal: a calm way to take lovely pictures of the city that look good at 4K, without clutter. Cheap, because it reuses the rig and the renderer.

### 6.1 Entering and leaving

- Key P (TG) or a button in the pause menu. Allowed from `walk` or `build`; blocked in `cine`, `talk`, and quest-critical moments (it says why).
- The sim pauses, or runs at x0.1 with a toggle "Keep the city moving" (default on; people keep walking slowly so photos have life). Audio continues; music ducks 6 dB.
- The HUD and prompts hide. The player body is visible or hidden (toggle) for selfies with Selvari.
- On exit, the camera blends back to the player's eyes.

### 6.2 Controls

| Control | Range | Notes |
| --- | --- | --- |
| Free fly | WASD, Q and E for down and up, shift speed | Collision sphere per 1.2; limit to 120 m from the player and above ground by 0.3 m |
| Look and tilt | Mouse, roll slider -20 to 20 degrees | Roll defaults to 0 |
| Field of view | 20 to 100 degrees | Wheel; 35 degrees default for portraits |
| Depth of field | Off or on; focus by clicking; aperture 1.4 to 16 | Single pass bokeh; off at low spec |
| Time of day | Slider across the day | Visual only: applies a sky and light override and never alters the game clock |
| Weather and flow | Clear, mist, light snow at the Queen's court; river step cosmetic | Cosmetic only; the real flow keeps running |
| Characters | Pose Selvari or the nearest named person: 6 poses, expressions, look at camera | Only named persons with detailed models; limited to 3 in frame |
| Frame | Rule of thirds, centre, golden ratio guides; aspect 16:9, 3:2, 1:1, 9:16, 21:9 | Guides are overlay only |
| Stickers | A small set of comet-eye emblems and the Oort wordmark | Off by default |
| Hide people | Toggle for empty streets | Hides crowd tiers except posed persons |

### 6.3 Filters (post-process)

All filters are one lightweight full-screen pass (colour matrix and curve, vignette, grain, bloom threshold). Nothing changes the world.

| Filter | Look |
| --- | --- |
| Natural | No grade (default) |
| Golden hour | Warm gold, soft bloom |
| Pale Court | Cool, desaturated, ice highlights, matches the Queen's look |
| Lantern Night | Dark blue shadows, amber highlights, strong bloom |
| Storm | Higher contrast, green-grey cast, light rain streaks |
| Inkwash | Soft monochrome with a single accent colour of the picked class garb |
| Vintage | Faded film, warm grain, rounded vignette |
| Anime | Slight cel edge and flatter shading, which matches the character style (cheap to do as a post-pass edge detect on depth) |

Each filter has an intensity slider 0 to 100, plus separate sliders for exposure, contrast, saturation, warmth, vignette, grain and bloom.

### 6.4 Capture and export

- Capture key (Enter or the shutter button) renders one frame at the chosen size. Sizes: Screen, 1080p, 1440p, 4K (3840 by 2160), and Print (up to 8192 on the long side, device permitting). Supersampling: renders at up to 2x then downsamples, capped by GPU max texture size and checked memory; falls back and says so.
- Method: render to an offscreen target (`WebGLRenderTarget`), tile for sizes above the max texture size (tiled render with camera frustum offset via `setViewOffset`), then composite into a canvas. Export as PNG (default) or JPEG (quality 0.92). Filename `oort_day{D}_{HHMM}_{n}.png`. An export of the city's day and season goes in PNG text metadata (tEXt chunk) so a photo knows when it was taken.
- Delivery: a download link (the page can save a file), copy to clipboard where allowed, and an in-game gallery of the last 12 shots kept in browser storage as small thumbnails (never the full images). The whole thing never blocks play if storage fails.
- Watermark: off by default; an option adds a small "Kingdom of Oort" wordmark in the corner.
- Privacy: no network upload; nothing leaves the player's device unless they save it.
- Frame budget: capture is a one-off job on the engine's job queue; the live viewfinder runs the filter at screen size and holds the budget of section 7 of the Engine Plan.
- No GIF or video in v1. A later idea is a 6 second clip capture; it is parked.

### 6.5 Rules

- Photo mode is a view, never a state change. It cannot spawn, move or hide anything that the sim holds; poses and hidden people are visual overrides that vanish on exit.
- It cannot be used to see through the fog of unbuilt terrain; fly limits keep it inside the world bounds (400 by 320 m).
- Photo mode obeys reduced motion: no camera smoothing glide beyond 0.2 s.

## 7. Accessibility and comfort

Must ship with the first scripted scene. Matches QoL item 16 and the Accessibility and Settings page.

| Setting | Behaviour |
| --- | --- |
| Skip | Every scene is skippable. Hold a key (default Space or Esc, 0.6 s fill ring) or use the pause menu "Skip scene". Skip jumps to `skipEnd`, applies every flag and teleport, and plays a 0.4 s fade. Nothing important is lost: flags set in a skipped scene are set by `skipEnd`. |
| Skip once seen | A scene played before shows a "Skip" hint at the start and defaults to a short version if the setting "Short versions of scenes I have seen" is on |
| Reduced motion | Removes head bob, handheld drift, shake, roll, parallax, lens breathing and camera swings. Camera moves become fast fades or short dissolves (0.4 s) between still shots. Assist pans (look toward the Queen's towers) are off. Particles (snow, dust) become static textures. Time-lapse plays as a slideshow of 6 stills. |
| Photosensitivity | No flash above 3 per second; brightness change limited to 25 percent in 0.4 s; the time-lapse smooths day and night; lightning in storm filters is off by default |
| Motion comfort | Field of view slider, head bob off, a fixed reticle during `talk`, vignette off, and "Keep horizon level" (roll lock) |
| Subtitles | On by default for all spoken lines and scene captions, with speaker names, size 100 to 200 percent, background opacity, and a colour per speaker pill |
| Narration pace | Lines wait for the player when set to "Wait for me" (each line needs a key press); default timed with a read-speed of 180 words per minute |
| Pause everywhere | Esc pauses any scene including the timeline clock, audio ducked; no timed prompt in a scene may expire without the player |
| Controls | All scene keys can be rebound; controller support follows the same actions (skip is a held button) |
| Audio | Separate sliders for music, voice, effects; a "subtitle sound cues" option gives short text for non-voice cues such as the river tone |
| Colour vision | Camera filters never encode information by colour alone; photo filters keep the Colour-blind overlay setting honoured in the HUD |
| Language and text | Scene captions use the dialogue system's text size and font settings |
| Low-spec | Photo depth of field off, filters limited to Natural, Golden hour, Pale Court; letterbox and fog effects simplified; time-lapse replaced by 6 stills |

## 8. Risks and open questions

- **Skip must never lose state.** Mitigation: every scene declares a `skipEnd` block, and a lint script checks it sets the same flags as the final cue.
- **Dynamic town, static anchors.** Anchors resolve at play time; if a named anchor is missing (building not built yet), the scene falls back to a declared alternate or skips that shot, never fails.
- **First person means the player has no face in shots.** Queen scene uses a silhouette. Open question for Forest: should the player body ever be shown (a visible hands-only rig in `walk`)? Recommendation: hands only in house interactions, otherwise no body.
- **Time-lapse cost.** Depends on engine pools and chunking (E3, E5). Recommendation: ship the stills version first.
- **Filter on r128.** Post-processing is available (`EffectComposer` is an addon, not in the base bundle); the game uses a single hand-written full-screen pass so no addon is needed.
- **Voice.** Vocal lines versus instrumental is an open decision in the project; the timeline treats voice as optional, so subtitles carry the lines either way.
- **Testing.** Headless tests can verify cue order, skip results and flags, and compare screenshots at fixed times; the feel of the moves needs Forest's eyes, so each delivery names one scene to watch by eye.

## 9. Decisions to confirm

1. Player body: no body shown except hands in house interactions (recommended).
2. Photo mode default: city keeps moving at x0.1 (recommended) versus a full pause.
3. Cutscene skip default: hold Space (recommended), with the "short versions of scenes I have seen" option on.
4. Time-lapse: ship stills first, motion after engine step E5.

## 10. Change log

- v1.0 (26 Nov 2026): first version.
