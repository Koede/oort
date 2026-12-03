# Design: Accessibility and Localisation Update (v1.1)

> Update to "Design: Accessibility and Settings" v1.0 and "Design: Localisation Plan and Glossary" v1.0, 26 Nov 2026. Design only. Covers everything added on 26 Nov: money, shops and the bazaar, Stations (classes), footpaths, crowds, cutscenes, home customization menus, the build queue, and the quality-of-life features. Every number marked (TG) is a tuning guess. Effort is S, M or L. Each section ends with a checklist the build can tick off. Nothing here edits the live game.

## 0. Summary and ranked build order

The v1.0 pages stay the base. This page adds new settings, new overlays, new controls and a string schema that covers the new content. Most of it is cheap if three plumbing pieces land first: a settings store, a string table function `t(id, params)`, and an HTML UI layer (so menus can be read by assistive tech).

| Rank | Work | Effort | Why this order |
| --- | --- | --- | --- |
| 1 | Settings store with the new keys (section 2), first-run read of OS signals | S | Everything else reads from it. |
| 2 | String table `t()`, `formatMoney()`, plural and name helpers (section 11 to 13) | M | Cheaper to wire before more content is hard-coded. New shop, ledger and home menus should be born using it. |
| 3 | Text scaling and reflow rules for the new panels (section 3) | S | Shops, ledger and home edit are the densest screens added. |
| 4 | Non-colour cues on every overlay: icon, pattern, label (section 4) | M | Needs overlay, footpath wear, price and ghost colours all ship in the next milestones. |
| 5 | Menu focus, keyboard and gamepad navigation for shops, ledger, edit mode (section 7) | M | Doubles as the screen-reader foundation. |
| 6 | Reduced motion for the new motion sources (section 5) | S | Mostly gates on a flag. |
| 7 | Captions for barks, cutscenes, new sounds, plus caption log (section 6) | M | Needs the cutscene and bark systems to exist. |
| 8 | Screen-reader live regions and "describe surroundings" (section 8) | M | After the HTML UI layer is stable. |
| 9 | Low-spec degradations for the new systems (section 9) | S | Follows each system's own budget. |
| 10 | Translation tooling: pseudo-locale, placeholder lint, bundle splitting (section 14) | M | Needed before any real translator touches a string. |
| 11 | Fonts per script, CJK wrapping, right-to-left layout test (section 13) | M to L | Only when the first non-Latin language is chosen. |

## 1. Rules that apply to every new feature

These extend v1.0 section 1.

1. **Never colour alone.** Every state shown by colour also has an icon or pattern and a text label. This covers Station colours, flow steps, shortage, price change, ghost validity and path wear.
2. **Nothing timed without a pause.** Every timed prompt can be paused, extended or turned into a press. Shops, the build queue and the home editor have no timers at all.
3. **Every menu works with keyboard, gamepad and touch.** If it can be done with a mouse, it can be done with the other three, with the same steps.
4. **Text is never clipped.** Panels reflow or scroll. A string over its limit is a content bug, not a layout excuse.
5. **No state is lost by leaving.** Closing any menu, or the app, keeps the last valid state (autosave).
6. **Money has a word.** The symbol `dr` is a short form. Screen readers and captions say the whole word (drip, shell, ring).
7. **No sentence is built from pieces.** Money, names and counts are placeholders inside one whole string.
8. **Read OS signals once.** On first run only: reduced motion, contrast, colour scheme, text size hints, language list. After that the player's choice wins.

## 2. New settings and their keys

Settings are stored under flat keys so they can be saved, exported and defaulted in one table. Menu tab in brackets uses the v1.0 structure.

| Key | Options | Default | Tab |
| --- | --- | --- | --- |
| `a11y.text_scale` | 90, 100, 125, 150, 200, 250 | 100 | Display |
| `a11y.text_scale_world` | S, Standard, L, XL | Standard | Display |
| `a11y.font` | Default, Atkinson Hyperlegible, System | Default | Display |
| `a11y.overlay_pattern` | Auto, Always, Off | Auto (Always if a colourblind palette is on) | Display |
| `a11y.palette` | Standard, Red-green safe, Blue-yellow safe, High separation | Standard | Display |
| `a11y.station_marker` | Colour and numeral, Numeral only | Colour and numeral | Display |
| `a11y.high_contrast_ui` | Off, On | Off (On if OS asks) | Display |
| `motion.reduced` | Off, On | Off (OS) | Comfort |
| `motion.cutscene_camera` | Cinematic, Steady, Static | Cinematic (Steady if reduced) | Comfort |
| `motion.ride_travel` | Ride, Fade | Ride (Fade if reduced) | Comfort |
| `motion.crowd_density_drawn` | Full, Half, Quarter | Full | Comfort |
| `motion.ui_animation` | Full, Reduced, None | Full (Reduced if reduced) | Comfort |
| `cap.mode` | Off, Dialogue, Dialogue and sound | Dialogue and sound | Audio |
| `cap.barks` | Off, Near, All in view | Near | Audio |
| `cap.style` | Classic, Boxed, Outlined | Boxed | Audio |
| `cap.text_colour` | White, Cream, Yellow, Cyan | White | Audio |
| `cap.position` | Bottom, Top | Bottom | Audio |
| `cap.log` | Off, On | On | Audio |
| `cap.direction_marks` | Off, On | On | Audio |
| `ctl.hold_to_confirm` | Off, On | Off | Controls |
| `ctl.quantity_step` | 1, 5, 10 | 1 | Controls |
| `ctl.menu_repeat_ms` | 120 to 600 | 250 | Controls |
| `ctl.skip_hold_ms` | 0 (press), 500 to 2000 | 0 | Controls |
| `sr.mode` | Off, Menus, Menus and world | Off (Menus if the OS screen reader is detected) | Display |
| `sr.verbosity` | Brief, Full | Brief | Display |
| `sr.announce_time` | Off, Dawn and dusk, Hourly | Dawn and dusk | Display |
| `money.format` | Mixed, Drip only | Mixed | Gameplay |
| `perf.low_spec` | Off, On, Suggest | Suggest | Quality |
| `perf.battery_saver` | Off, On | Off | Quality |
| `loc.language` | Language list | From browser language list on first run | Display |
| `loc.numerals` | Locale, Western | Locale | Display |

Rules:
- Presets: one "Accessibility starter" button sets large text (150), High separation palette, pattern Always, Steady cutscene camera, Fade travel and captions Dialogue and sound. It sets values only. Everything stays editable.
- Settings export and import as a short text code, because browser storage can be empty or blocked. Storage reads and writes are wrapped, and the game runs on defaults if storage fails.
- Fix list for v1.0: the Display tab should list sections 3 to 6 and 13, Quality is section 13 (not 12), and the Gameplay tab holds section 12. The tab-to-section table in v1.0 is off by one.

Checklist
- [ ] All keys above in the settings store with defaults and a reset per tab.
- [ ] First-run read of `prefers-reduced-motion`, `prefers-contrast`, `prefers-color-scheme`, `navigator.languages`; never read again.
- [ ] Safe storage wrapper with in-memory fallback and export or import code.
- [ ] "Accessibility starter" preset.
- [ ] Settings screen itself passes the rules in sections 3, 4 and 7.

## 3. Text scaling

Text size already scales UI at 90 to 200 percent. New: 250 percent, and rules for the new dense screens.

| Surface | Rule at 100 percent | At 150 and above |
| --- | --- | --- |
| Shop list | Table: icon, name, stock, price, buy | Becomes cards, one per row, price under the name |
| Ledger and Station panel | Two columns | One column, sections collapse by default |
| Bazaar stall board | Grid of goods | List, 1 column |
| Build queue and blueprints | Side panel | Full-width drawer, items stack |
| Home edit left panel | Tabs plus list plus budget bars | Tabs become a dropdown, bars show numbers as text |
| Price tags in the world | World label size setting | Tag keeps a minimum on-screen height of 14 px (TG) at the chosen world label size, even far away |
| Subtitles and dialogue | Cap 120 characters per bubble | Bubble splits earlier; never shrinks the font |
| Quest "next step" line | One line | Wraps to three lines before it truncates (never truncates quest text) |

Rules:
- Base font size is in rem. No fixed-height text boxes. Buttons grow with their text.
- Money amounts never wrap in the middle of "12 dr". Number and unit are joined by a non-breaking space.
- Touch targets scale with text: a button is at least 48 px and at least 1.2 times its line height (TG).
- The text scale applies to the HUD, tooltips, journals, captions and menus, but not to text drawn in the 3D world (that has its own setting).
- A "Plain" journal mode already exists (v1.0 section 4). It also covers the codex, the quest log and shop flavour text.
- Dyslexia-friendly face: use Atkinson Hyperlegible (open licence, on Google Fonts) instead of a bespoke face. It covers Latin only, so other scripts keep their normal font.

Checklist
- [ ] 250 percent option and card reflow for shop, ledger, bazaar, queue and home panels.
- [ ] No clipped text at 250 percent on a 360 px wide phone and a 1280 px wide window.
- [ ] Non-breaking space between number and unit in every money string.
- [ ] World price tags obey a minimum on-screen size.
- [ ] Font option includes Atkinson Hyperlegible.

## 4. Colour-blind safe overlays and non-colour cues

v1.0 gives the four flow steps a shape and a label. This section does the same for everything else added since. Pattern fills are drawn as 2 px strokes (TG) so they stay visible at 150 percent zoom.

### 4.1 Cue table

| Feature | States | Icon | Pattern | Label |
| --- | --- | --- | --- | --- |
| Stations (class standing) | 1 Hands, 2 Trades, 3 Keepers, 4 Tower and Guild, 5 Court | Numeral I to V in a pip (one, two, three, four, five notches on the pip edge) | None (use the numeral) | Station name beside names on first mention and in journals |
| Needs overlay (QoL 6) | OK, thin, short, none | Check, half circle, bar, cross | Solid, dots, stripes, cross-hatch | OK, THIN, SHORT, NONE |
| Footpath wear overlay | Tier 0 untouched, 1 trodden, 2 worn, 3 packed, 4 gravelled, 5 flagstone | Footprint count 0 to 5 | Empty, dotted line, dashed line, solid line, double line, brick tile | Tier name and number |
| Paving intent | Flagged to pave soon, Keep wild, Builders choosing | Trowel, leaf, hourglass | Solid edge, dotted edge, dashed edge | PAVE SOON, KEEP WILD, PENDING |
| Prices and shortages | Cheap, normal, dear, sold out | Down arrow, dash, up arrow, X | None | Words in the tooltip, not only an arrow |
| Shop access (Station, favour, coin) | Open, needs favour, needs coin, closed | Open door, heart, coin, locked | None | A reason line: "Needs 12 more drip." |
| Build stages | Staked, Bedding, Laying, Finished | 1 to 4 pegs, trowel, brick, flag | Stake, ground, course, solid | Stage word |
| Bazaar crowd level | Quiet, busy, packed | One, two, three figures | None | QUIET, BUSY, PACKED |
| Home edit ghost | Valid, invalid | Check, X | Solid outline, dashed outline | A one-line reason |
| Fair and festival days | Active, tomorrow, none | Flag, hourglass, none | None | Festival name |
| Quest markers | Next step, optional, done | Diamond, circle, tick | Solid, dashed, none | Step text |
| Waypoint trail (QoL 2) | Trail line | Arrow chevrons along the line | Chevrons point the way, spaced 3 m (TG) | Distance in the HUD |

### 4.2 Palettes
- The four v1.0 palettes stay. Add per-feature mapping rules: each palette defines a ramp for flow (4 steps), a pair for good and bad (blue and orange in red-green safe), and a pair for valid and invalid ghosts.
- Station colours (Figma class garb) are not used for UI state. Stations show numeral pips. Class colours only tint names in the Standard palette.
- Wear tiers use lightness steps first, hue second, so the ramp reads in greyscale.
- Pattern mode `Auto` turns patterns on whenever a non-Standard palette is chosen, and `Always` turns them on for everyone.
- High separation palette adds a 2 px dark outline to every overlay shape.

### 4.3 Contrast rules for new screens
- Text on Station-coloured panels is at least 4.5 to 1 (7 to 1 in High contrast).
- Price colours never carry meaning alone; the number is always shown.
- The footpath overlay must stay readable over both day and night terrain: it draws a thin dark and a thin light edge together.

### 4.4 Test plan
Run the flow ramp, the wear ramp, the needs ramp, Station pips and ghosts through a colour-vision simulator for deuteranopia, protanopia and tritanopia, plus greyscale. Sign off only if each state is still distinguishable by pattern and icon with colour removed.

Checklist
- [ ] Cue table implemented for all 12 rows with icon, pattern and label.
- [ ] Palette ramps defined for flow, wear, needs, valid and invalid.
- [ ] Pattern setting wired (Auto, Always, Off).
- [ ] Station numerals shown on first mention, in journals and in the ledger.
- [ ] Simulator check done for the four ramps; screenshots saved in QA.
- [ ] High separation palette adds outlines to overlays.

## 5. Reduced motion

Extends v1.0 section 7. `motion.reduced` switches every row below to its Reduced value, and each row can be changed on its own.

| Motion source (new) | Full | Reduced |
| --- | --- | --- |
| Cutscenes (Blister Steel firing, festival openers, Selvari tours) | Cinematic camera, slow pans and push-ins | Steady (slow, no push-ins) or Static (cuts only, no camera move); always skippable |
| Cart and lift fast travel | Ride with camera motion | Fade out, fade in, with a one-line caption of where you arrived |
| Home edit camera lift | Animated lift to three-quarter view | Instant cutaway |
| Footpath wear change | Slow blend of the new tier | Swap at dawn, no blend |
| Builders and scaffold | Normal | Scaffold sway off; crane swing slow (existing) |
| Crowds in the bazaar | Full walk cycles and steering | Same simulation, drawn density cut to the chosen level; no sudden pop-in (fade over 0.5 s) |
| Coin and ledger changes | Count-up animation, coin sparkle | Number changes at once, a single soft highlight |
| Bazaar and festival particles | Confetti, bunting sway, smoke | Reduced count; bunting still |
| Lantern and forge flicker | Flicker 1 to 3 Hz | Constant glow; never above 3 flashes per second in any case |
| Menu transitions | Slide and fade (150 ms, TG) | Cross-fade 80 ms or none |
| Weather and Torrent effects | Shake, spray | Existing rules plus no full-screen pulses |
| Parallax and bobbing UI | On | Off |

Rules:
- Cutscenes can be skipped by press or a hold (`ctl.skip_hold_ms`) and replayed from the journal. Skipping never loses a reward or a flag.
- Any cutscene shows a calm still frame and its caption if the camera setting is Static.
- No flash brighter than 25 percent of screen area changing more than 3 times a second (TG). Festival lights and the forge glow are tested for this.
- Reduced motion never changes the simulation. Same seed, same city.

Checklist
- [ ] Each new row reads the flag and has its own override.
- [ ] Cutscene camera modes: Cinematic, Steady, Static; skip and replay.
- [ ] Fast travel fade variant with arrival caption.
- [ ] Flash test: forge, festival lights, Torrent, bells.
- [ ] Crowd pop-in fades over 0.5 s.
- [ ] Menu transitions respect `motion.ui_animation`.

## 6. Subtitles, captions and caption styles

Extends v1.0 section 3.

### 6.1 What gets captions
| Source | Caption rule |
| --- | --- |
| Conversations | Speaker name, class or Station numeral, line. Shown for the whole line hold time. |
| Cutscenes | Every line, speaker named, with sound tags. Tags: [forge hisses], [bell tolls twice]. |
| Ambient barks | Setting `cap.barks`: Off, Near (nearest 2 speakers within 12 m, TG), All in view (up to 4 lines). Never more than 2 lines at once in Near mode. |
| Shop speech | Greeting and farewell lines get captions; price lists are menu text, not captions. |
| Crowd murmur | One tag per area: [bazaar murmur, packed]. Changes at most once every 10 s (TG). |
| New sounds | Coin clink on trade, hammer and trowel on builds, cart bell, lift creak, quarry blast, forge, auction gavel, loom, festival music. Each has a tag key in `cap.*` (section 12). |
| Omens and flow | Omen title and verse as in v1.0, with the shape cue. |
| System messages | Not repeated as captions; they are already text. |

### 6.2 Styles and layout
- Styles: Classic (text with shadow), Boxed (dim background, default), Outlined (thick outline, no box).
- Text colour options: White, Cream, Yellow, Cyan. Speaker name colour follows the class colour in Standard palette and the palette's name colour otherwise. The class name or Station numeral is also written.
- Size follows `a11y.text_scale`. The caption area never covers the bottom third of the touch controls: touch layouts move captions to the top by default (TG).
- Line length: Narrow, Standard, Wide as in v1.0. For CJK the narrow cap is about 14 characters per line (TG).
- Hold time: 3 to 15 seconds, with extra time per 20 words. A line stays on screen at least as long as 1.2 seconds per 7 words (about 350 words per minute is the limit, TG).
- Direction marks: when a speaker is off screen, a small arrow shows which side. Setting `cap.direction_marks`.
- Overlaps: lines queue, never replace a line being read. Ambient lines yield to conversation and cutscene lines.
- Captions are readable at any quality tier and survive Low-spec mode.

### 6.3 Caption log
A scrolling log (last 50 lines, TG) opened from the pause menu, a key, or a gamepad button. It lists speaker, line and sound tags, newest at the bottom. It reads in the same order as the captions. Useful for missed lines and for screen readers.

### 6.4 Interaction with the dialogue system
- Lines use dialogue ids, so a caption can be rebuilt from the string table when language changes mid-game.
- Dialogue lines have a speaker field and a tone tag (calm, shouting, whisper). Shouted lines can add [shouting]. Whisper lines can add [whispering]. Tone tags come from the content, never inferred.

Checklist
- [ ] Barks setting with Off, Near, All and the 2-line cap.
- [ ] Cutscene lines captioned, skippable, replayable.
- [ ] Sound tag set for the new sounds (section 12 keys).
- [ ] Three styles, four text colours, top or bottom placement.
- [ ] Off-screen direction marks.
- [ ] Caption log, 50 lines.
- [ ] Reading-rate guard (minimum hold per word count).
- [ ] Changing language rebuilds visible captions.

## 7. Controls: remappable keys, gamepad and touch for the new menus

### 7.1 New actions
Defaults extend the v1.0 tables. Actions are names, not key codes.

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Confirm or buy | Enter or E | A | Tap button |
| Back or close | Esc or Backspace | B | Back button |
| Switch tab left, right | Q, E in menus (Z, X outside edit mode) | LB, RB | Swipe tab bar |
| Quantity down, up | Left, Right arrow; Shift for x10 | Left, Right on D-pad; LT, RT for x10 | Stepper buttons |
| Buy or sell toggle | Tab | X | Toggle |
| Item details | I | Y | Long press |
| Max or all | M | Right stick click | "Max" button |
| Flag path: pave soon | F | D-pad up when a path is highlighted | Button on path card |
| Flag path: keep wild | G | D-pad down when a path is highlighted | Button on path card |
| Demolish path | Delete | Hold X | Long press then confirm |
| Fast travel menu | T | D-pad left (in map) | Map button |
| Open ledger | L | LB plus Y | Menu icon |
| Open build queue | B | LB plus X | Menu icon |
| Edit mode: pick up, place | Enter | A | Tap, tap |
| Edit mode: rotate left, right | Q, E | LT, RT | Rotate buttons |
| Edit mode: nudge | Arrow keys | D-pad | On-screen arrows |
| Edit mode: store | Delete | Y | Button |
| Edit mode: undo, redo | Ctrl-Z, Ctrl-Y | LB, RB (hold) | Buttons |
| Edit mode: Make it fit | F | X | Button |
| Edit mode: category next | Tab | RB | Tabs |
| Skip cutscene | Hold Space or press (setting) | Hold Start | Tap, then confirm |
| Caption log | C | Select plus Y | Button |
| Time speed down, up, pause | Comma, period, P | LB plus D-pad left, right, down | On-screen bar |
| Describe surroundings | V | Hold Y | Button |
| Repeat last announcement | Shift-V | Hold X | Button |
| Waypoint trail toggle | N | D-pad right | Button |
| Needs overlay toggle | O | RB plus Y | Button |
| Quest log | K | RB plus X | Menu icon |
| Who's who journal | J (tab inside Journal) | Y (tab inside Journal) | Journal tab |

Rules (extend v1.0 section 8):
- Every action above is rebindable, with two bindings, conflict warnings and a swap offer. Pause and Cancel cannot be unbound.
- Menu navigation uses arrow keys, D-pad and left stick, plus Tab and Shift-Tab. Focus always shows a visible ring (2 px, 3 to 1 contrast against both sides, TG).
- No action needs a mouse drag. Where a drag exists (resize, move item), a key or button route exists too.
- No action needs two hands on the keyboard at once. Chords (LB plus Y) can be replaced by single buttons in the rebinding screen.
- Hold-to-confirm (`ctl.hold_to_confirm`): costly actions (demolish, big purchases over 100 dr, TG) ask for a confirmation. Default is a dialog that starts on Cancel. Hold-to-confirm is an optional alternative. Neither is a timer.
- Repeat rate when holding a direction in menus is `ctl.menu_repeat_ms`.
- Quantity stepping starts at 1, and `ctl.quantity_step` changes the step.
- Shops, the ledger and home edit never need fine aiming; selection is by list.
- Gamepad prompts follow the controller family, as in v1.0.
- Touch: all 48 px minimum; long press has a visible alternative; no multi-finger gesture is required except the optional two-finger zoom, which also has a zoom button.

Checklist
- [ ] New actions in the rebinding table with two bindings each.
- [ ] Menus navigable with keyboard only, gamepad only, touch only (three test passes).
- [ ] Focus ring visible and consistent.
- [ ] Hold-to-confirm and dialog variants for costly actions.
- [ ] No mouse-drag-only action anywhere.
- [ ] Chords have single-button alternatives.
- [ ] Controller glyph set per family for new prompts.

## 8. Screen-reader notes for menus

The game world is a canvas, so it cannot be read directly. The promise: every menu, panel, journal and message is complete and usable with a screen reader. World movement is assisted, not guaranteed (see 8.4 and the open questions).

### 8.1 Structure
- All menus, the HUD text, the dialogue box, shops, ledger, journal, settings and the home editor are real HTML elements layered over the canvas, with correct roles. The canvas is `aria-hidden` while a modal menu is open.
- Landmarks: main (game), navigation (menu bar), complementary (HUD summary), dialog (modals).
- Opening a modal moves focus to its heading. Closing returns focus to the control that opened it. Focus is trapped inside modals.
- Tab order follows reading order. Arrow keys move inside lists and tab groups.
- Every icon-only button has an accessible name from its string key. Decorative icons are `aria-hidden`.
- The settings screen is the first to be built this way, so it can be reached by a screen-reader user on a first run.

### 8.2 Patterns for the new screens
| Screen | Role and reading order | Spoken row example (Brief) |
| --- | --- | --- |
| Shop list | Table with column headers; one row per good | "Cut stone. 3 drip. 40 in stock. You have 12." |
| Shop buy panel | Group with a spin-button for quantity, then Buy | "Quantity 4 of 40, total 12 drip. Buy." |
| Ledger | Heading per section; Station, wage, reserve as a definition list | "Station 2, Trades. Wage 9 drip a day." |
| Money balance | Always read as words | "You have 2 rings, 3 shells and 4 drip, 234 drip in all." (Full); "234 drip." (Brief) |
| Build queue | List of items with status | "Mason's Yard. Stage 2 of 4, Bedding. 6 days left." |
| Footpath card | Group with two buttons | "Lantern Row path, tier 2 worn, busy. Flag to pave soon. Keep wild." |
| Home editor | Tabs, then item listbox ordered by category then tier; status live region | "Cypress bed. Tier 1. Bed would block the wardrobe." |
| Quest log | Tree or list; "Next step" first | "Next step: bring 20 rough stone to the quarry." |
| Who's who | List of people with Station and role | "Ilvene Marrowmere. Scholar. Station 3, Keepers." |
| Caption log | Log role, newest last | "Nasir: Hold the tongs. [forge hisses]" |

### 8.3 Live regions (announcements)
- Polite region: new quest step, a shop delivery, a stall opening, Station change, a path becoming paved, dawn and dusk (per `sr.announce_time`).
- Assertive region: Torrent warning, a scaffold collapse near you, a failed purchase reason, a save failure. Used rarely (at most once every 5 s, TG).
- All announcements come from string ids in the `sr.` prefix so they are translated.
- Repeat key replays the last three announcements.
- Spinners and counters never announce every tick; they announce on key release or after 800 ms idle (TG).

### 8.4 World assistance (`sr.mode` Menus and world)
- "Describe surroundings": reads the nearest 5 points of interest with direction (clock position) and distance in metres, then the ground type and path tier underfoot. Example: "Mason's Yard, 12 metres, at 2 o'clock. Third Stair, 20 metres, behind you. On a worn path."
- Audio waypoint cues: a soft ping that pans toward the active quest target and gets faster as you near it. A key toggles it.
- Collision and edge feedback: a short tone when blocked, a different one at a cliff edge (ladders and edges are the dangerous places).
- Sprint and click-to-walk (QoL 3) are available so a user can ask the game to walk to a named place from a list (a "Go to" menu of known places). This is the main route for blind players and is also a general QoL feature.
- None of this changes the simulation.

### 8.5 What must be tested
- NVDA with Firefox and Chrome, VoiceOver on macOS Safari and iOS Safari, TalkBack on Android. Each shop, ledger and home screen is walked end to end.
- Check that an assertive announcement never interrupts a dialogue line being read.

Checklist
- [ ] All menus are HTML with roles, names and focus management.
- [ ] Money always read as words, with full breakdown in Full verbosity.
- [ ] Live regions with polite and assertive channels, rate limited.
- [ ] Every announcement is a `sr.` string key.
- [ ] Describe surroundings, repeat last, waypoint ping, blocked and edge tones.
- [ ] "Go to" menu using known places.
- [ ] Tested in NVDA, VoiceOver, TalkBack.

## 9. Low-spec mode for the new systems

Extends QoL 16. Low-spec only changes looks. The same seed gives the same city. Order of drops, from first to last:

| Order | System | Low-spec rule (TG) |
| --- | --- | --- |
| 1 | Shadows | Single cascade, then off |
| 2 | Particles | Bazaar, forge and festival effects off; waterfalls and spray reduced |
| 3 | Crowds drawn | Up to 150 people drawn (QoL 16); bazaar simulated walkers stay at the sim cap but drawn walkers fall to 60 and the rest become an instanced crowd shimmer |
| 4 | Footpath wear | Wear texture at 512 px per chunk, blend swap at dawn only |
| 5 | Home customization | Dynamic shadows off; instance cap on furnishings reduced by 30 percent; fabric and rug normal maps off |
| 6 | Cutscenes | Post effects off, depth of field off, hair and cloth simulation off |
| 7 | Price tags and world labels | Drawn within 25 m only (TG) |
| 8 | Lights | Lantern lights capped at 6 (the Low quality preset) |
| 9 | Pixel ratio | Capped at 1 |
| 10 | Frame cap | 30 fps (and Battery saver option) |

Rules:
- Overlays, warnings, captions and menus keep working in Low-spec.
- UI animation drops to 0 to 80 ms.
- Automatic suggestion after the frame rate stays under 30 for 20 seconds, and a "Don't suggest again" choice.
- Settings keep one line of plain text explaining each drop, so players know what changed.
- Memory: locale bundles load on demand so a second language does not raise the baseline.

Checklist
- [ ] Each row implemented with a plain-text description.
- [ ] Sim output identical with low-spec on and off (seed test).
- [ ] Suggestion prompt can be dismissed forever.
- [ ] Battery saver (30 fps cap, particles off).
- [ ] Locale bundles lazy-loaded.

## 10. Home customization menus: accessibility additions

Home customization section 8 is accurate. Add these to match the rest of this page.
- Edit mode panels follow the card reflow rules (section 3).
- Ghost validity uses the cue table (section 4): check and solid outline, X and dashed outline.
- Swatches show name and a short pattern chip. Pattern chips are optional.
- Home upgrade and extension screens show costs as full money words and as a number, per `money.format`.
- The Hearth Debt line (the soft gate) reads as a sentence: "You owe 120 drip, repaid slowly. Nothing is taken from you." The plain statement matters for anxious players.
- Selvari's menu follows the dialogue rules (captions, skip, replay).
- Visit view and Revert are both reachable without the mouse.

Checklist
- [ ] Swatch names and chips.
- [ ] Ghost cues per section 4.
- [ ] Debt text as a plain sentence.
- [ ] Panels reflow at 250 percent.

## 11. Localisation: what changes in the string schema

The v1.0 plan holds. These are additions and clarifications for the content added today.

### 11.1 New prefixes
Add these to the v1.0 prefix table before any string uses them.

| Prefix | Source | Examples | Notes |
| --- | --- | --- | --- |
| `econ.` | Money, ledger, wages, prices, Crown Chest | `econ.unit.drip.label`, `econ.ledger.wage.label`, `econ.msg.need_more.text` | Money wording and messages. |
| `stn.` | Stations 1 to 5 | `stn.1.name`, `stn.4.desc` | Station names and short descriptions. |
| `shop.` | Shop and stall UI and flavour | `shop.buy.label`, `shop.stall.fruit.name`, `shop.access.favour.tip` | Dialogue stays under `dlg.` |
| `mkt.` | Bazaar, auction, fair | `mkt.auction.gavel.label`, `mkt.fair.f11.name` | Bazaar-only text. |
| `fp.` | Footpaths, wear tiers, intent | `fp.tier.3.name`, `fp.flag.pave.label` | Includes the path card text. |
| `site.` | Resource sites and build stages | `site.stage.bedding.label` | Quarry, sawpit, forge sites. |
| `cut.` | Cutscene lines and stage directions | `cut.blister_steel.04.text` | Stage directions are not shipped as text. |
| `home.` | Home customization UI and item names | `home.item.cypress_bed.label`, `home.cat.lights` | Item names under `home.item.`; Selvari lines stay under `dlg.selvari`. |
| `set.` | Settings screen | `set.text_scale.label`, `set.text_scale.desc` | Every setting has `label` and `desc`. |
| `sr.` | Screen-reader announcements and names | `sr.announce.torrent.text` | Never shown on screen; strict style rules in 11.5. |
| `cap.` | Sound tags and caption markers | `cap.tag.forge_hiss`, `cap.dir.left` | Square brackets are added by the game, not the string. |
| `a11y.` | Accessibility notes and help text | `a11y.pattern.stripes.label` | Short labels and help text. |

### 11.2 Format on disk
- One flat JSON file per language: `loc/en.json`, `loc/de.json`. Each entry: `"id": {"t": "text", "m": {"max": 24, "tag": "g=f", "ph": ["name"], "note": "Shown on the pillar"}}`. In non-English files `m` is omitted and read from English.
- Strings are split into bundles by prefix group so the first load stays small: Core (`ui`, `set`, `econ`, `stn`, `cap`, `sr`, `a11y`, `fp`, `site`), Dialogue by area (`dlg.<area>`), Content (`item`, `bld`, `lore`, `lit`, `codex`, `quest`, `cut`, `home`, `mkt`, `shop`, `place`, `rumour`, `creat`, `ach`, `cal`, `atmo`).
- In the artifact build, bundles are supporting files fetched on demand. Only English is inlined, so the base page stays well under the size limit.
- Fallback chain: exact locale, then language, then English. A missing string shows English and logs its id in the debug panel.
- Dialogue and content files carry ids, not text. During migration, the English text can stay inline and be mirrored into `en.json` by a script (the Fable code thread chooses the order).
- Ids are lowercase and match `^[a-z0-9_]+(\.[a-z0-9_]+)*$`. A lint script rejects anything else.

### 11.3 Placeholder rules, additions
- New closed-list placeholders: `{station}` (I to V name), `{tier}` (path tier name), `{stage}` (build stage), `{price}` and `{amount}` (formatted money, see section 12), `{place}` (a Places and Street Names entry), `{day}` and `{month}` (in-game calendar names), `{trade}`.
- Money is always passed as an already formatted `{price}` or `{amount}`. A translator can move it, but never edits it.
- Selectable words (flow, station, tier) are passed as keys and translated by the game from `stn.` or `fp.` ids. A language that needs a different case after a placeholder gets a whole-sentence string per value (v1.0 section 4).

### 11.4 Plurals and ordinals
- All counts use ICU plural syntax. New count strings: bricks, courses, days, workers, stalls, goods, rings, shells, drip, buildings, visitors.
- Ordinals use `selectordinal`: Third Stair, Fourth Ledge, Station numbers. Station and tier names are lookups, not ordinals.
- Zero forms: "no stone left", "nothing for sale" are their own strings, not a plural fallback.
- Fractions are never spelled; counts are whole numbers. Wage and price decimals use the number formatter (section 12).

### 11.5 Screen-reader and caption string rules
- `sr.` strings are written to be heard: no symbols, no abbreviations (write "drip", not "dr"; "metres", not "m"), no icons.
- They should be shorter than the on-screen text where possible. Brief and Full versions are two ids: `sr.shop.row.brief` and `sr.shop.row.full`.
- `cap.` tag strings are lowercase, sentence-like and a few words long (limit 24 characters, TG). The game adds brackets.
- Caption lines are the same ids as the dialogue; there is no second copy.

### 11.6 Text limits for the new elements (English, soft and hard, characters)

| Element | Soft | Hard |
| --- | --- | --- |
| Setting label | 28 | 40 |
| Setting description | 110 | 160 |
| Shop row name | 24 | 32 |
| Price line | 18 | 26 |
| Station name | 16 | 22 |
| Path tier name | 14 | 20 |
| Build stage | 12 | 16 |
| Ledger line | 40 | 60 |
| Home item name | 28 | 36 |
| Home item tooltip | 60 | 90 |
| Cutscene line | 120 | 180 |
| Sound tag | 24 | 32 |
| Screen-reader announcement | 80 | 120 |
| Selvari home line | 120 | 180 |

Plan for German and Finnish at about 35 percent longer (v1.0). Translators see the limit beside each string, and CJK strings are also checked for height.

Checklist
- [ ] New prefixes added to the prefix table.
- [ ] Flat JSON per language with `t` and `m` fields, English as the metadata source.
- [ ] Bundles split by prefix group, lazy loaded.
- [ ] Fallback chain and missing-id log.
- [ ] Id lint, placeholder lint, ICU syntax lint in the build.
- [ ] `sr.` and `cap.` style rules in the translator brief.
- [ ] Limits table in the translator tool.

## 12. Currency formatting: drip, shell, ring

Decided in the economy spec: drip (dr) is the base coin, shell is 10 drip, ring is 100 drip. Prices include fractions (a brick is 0.3 dr, a log 2.3 dr, TG).

### 12.1 Storage
- Store money as an integer in tenths of a drip (1 unit = 0.1 dr). A brick is 3, a loaf 10, a ring 1,000. This avoids rounding errors and keeps saves identical across machines.
- Open question for the code thread: if any price needs a finer step, move to hundredths in one place (`MONEY_SCALE`).

### 12.2 Display rules
| Mode | Rule | Example (English) |
| --- | --- | --- |
| Drip only (`money.format`) | Amount in drip, up to 1 decimal place; no decimals if whole | "12 dr", "0.3 dr", "2.3 dr" |
| Mixed (default) | Breaks an amount of 10 dr or more into rings, shells and drip; zero parts are dropped; prices under 10 dr stay in drip | "2 rings 3 shells 4 dr" for 234 dr |
| Short ledger totals | Large totals show in rings with one decimal over 1,000 dr | "12.4 rings" |
| Prices on goods | Always drip with decimals, whatever the mode | "0.3 dr" |
| Prices in shops | Mixed mode may also show the drip total in brackets on request | "1 shell 2 dr (12 dr)" |

- Negative amounts (Hearth Debt, IOUs) use a word, not a minus sign: "owes 12 dr" and "in debt 12 dr". The word is a string.
- Prices have a unit pattern per language so the unit can go before or after the number: `econ.unit.drip.short` = `{amount} dr`. Separate patterns exist for shell (`sh`) and ring (`rg`) (TG abbreviations, to be confirmed by the writers).
- Full names: `econ.unit.drip.label` has ICU plural forms in every language. English: `{n, plural, one {# drip} other {# drip}}`, `{n, plural, one {# shell} other {# shells}}`, `{n, plural, one {# ring} other {# rings}}`.
- Number formatting uses the browser's number formatter for the language (grouping and decimal separators): "1,234" and "1.234" or "1 234", and "0.3" and "0,3". The unit is attached by pattern, never by the currency formatter, because drip, shell and ring are not ISO currencies.
- Numeral system follows `loc.numerals` (locale numerals for Arabic and similar, Western by default for the game's own rules).
- Number and unit stay together with a non-breaking space and never wrap. In right-to-left text, the amount is wrapped in a bidi isolate so digits and the unit do not flip.
- The unit is never shown by colour. A coin icon may sit beside the text and is not the only carrier.
- Screen readers and captions get the full words (section 8), through the `sr.` strings.
- Glossary policy: drip, shell and ring are Translate (they are everyday words in the game's voice). Abbreviations are Transcreate and need a target-language short form no longer than 3 characters (TG).

### 12.3 Helper the code thread should provide
`formatMoney(tenths, {mode, style, locale})` where style is `short`, `long` or `sr`. All money strings go through it. A unit test covers 0, 3, 10, 99, 100, 1000, 12345, negatives, and a locale with comma decimals.

Checklist
- [ ] Integer tenths storage and `MONEY_SCALE` constant.
- [ ] `formatMoney()` with short, long and sr styles.
- [ ] Plural forms for drip, shell, ring in every shipped language.
- [ ] Unit pattern strings (before or after the number).
- [ ] Negative and debt wording as strings.
- [ ] Non-breaking space and bidi isolate.
- [ ] Unit tests listed above.
- [ ] Glossary entries for drip, shell, ring, abbreviations.

## 13. Names, order, scripts and layout

### 13.1 Name order and patterns
Character names in the game are a given name plus a house name (Ilvene Marrowmere). The game never concatenates them in code. It calls `fmtName(person, style, locale)` which picks a pattern string:

| Style | English pattern | Use |
| --- | --- | --- |
| `full` | `{given} {house}` | First mention, journals, ledger |
| `short` | `{given}` | Dialogue, captions |
| `formal` | `{title} {house}` | The Pale Court, wardens |
| `vocative` | `{given}` | NPC addressing the player |
| `list` | `{house}, {given}` | Sorted lists (Who's who) |

- Patterns live as strings: `name.pattern.full`, `name.pattern.short`, and so on. A translator may reorder, for example to put the house name first, which some languages prefer.
- Sorting in lists uses the locale's collation (`Intl.Collator`), not byte order.
- Queen Ysmeine, Selvari, Oort are Keep names. Titles (Queen, High Seer, Steward) are translated and attached by the `formal` pattern.
- The player's name: given name only, with an optional house name. No gender and no required family name. The player is addressed with neutral forms (v1.0 section 4). If a language requires gender, a `player.address` string has the neutral wording.
- Speaker gender for grammar is a tag on the id (`m: {tag: "g=f"}`), not a runtime switch (v1.0).

### 13.2 Calendar and dates
The in-game calendar is not Gregorian (Loafday, Torrent Day, festivals). Dates and weekday names use `cal.` strings with a pattern: `cal.date.pattern` = `{weekday}, {day} {month}`. Do not use the browser's date formatter. Real-world timestamps in save slots use the browser's date formatter for the locale.

### 13.3 Scripts, fonts and wrapping
- Font stacks per script, loaded from Google Fonts on demand: Latin (default and Atkinson Hyperlegible), Noto Sans JP, KR, SC, TC, Noto Sans Arabic, Hebrew, Thai, Devanagari. Serif caption font is optional and falls back to the same families.
- Line breaking uses `Intl.Segmenter` for languages without spaces (Chinese, Japanese, Thai). CJK caption lines are shorter in characters (section 6) and taller in line height (about 1.5, TG).
- Bold and italic are not assumed to exist. Omen verse is "italic" in English; other scripts use a lighter weight or a different marker, set by a per-language style flag.
- Capitals in omen titles are a style choice, not a typed property: a per-language flag turns upper-casing on or off.
- Right-to-left: layout mirrors (menus, tabs, HUD) but not the world, the minimap compass or directional arrows. Numbers and money stay left-to-right inside isolates. Gamepad and key prompts do not mirror.
- Text expansion: the layout tests use a pseudo-locale (section 14), not just real languages.

### 13.4 Input and units
- Keyboard layouts differ: the key picker shows the character the player's layout actually produces (the browser's layout map where available). Defaults like WASD fall back to the physical key code so AZERTY users get ZQSD from the layout map.
- Distances stay in metres (the world is in metres). The unit string is `ui.unit.m`.
- Time uses the in-game clock. A 24-hour clock is the default; a 12-hour option follows the language convention.

Checklist
- [ ] `fmtName()` with five styles and pattern strings.
- [ ] Locale-aware sorting in lists.
- [ ] Calendar patterns as strings, not date formatters.
- [ ] Font stacks per script and lazy loading.
- [ ] `Intl.Segmenter` wrapping for CJK and Thai.
- [ ] RTL layout pass (menus mirror, world does not, numbers isolate).
- [ ] Per-language flags for capitals and italics.
- [ ] Key picker uses the layout map; default movement works on AZERTY.

## 14. Glossary additions and translator tooling

### 14.1 New glossary terms (numbering continues at 81)

| # | Term | Policy | Note |
| --- | --- | --- | --- |
| 81 | drip | Translate | Base coin. Everyday word; plural forms needed. |
| 82 | shell | Translate | Worth 10 drip. Keep the idea of a small hard coin. |
| 83 | ring | Translate | Worth 100 drip. Keep the idea of a metal ring. |
| 84 | Station | Translate | A class's standing on the money ladder. Not "class" (that is the diviner class). |
| 85 | Hands | Translate | Station 1. |
| 86 | Trades | Translate | Station 2. |
| 87 | Keepers | Translate | Station 3. |
| 88 | Tower and Guild | Translate | Station 4. |
| 89 | Court | Translate | Station 5. |
| 90 | Crown Chest | Translate | The city's works budget. Keep Crown. |
| 91 | Reserve | Translate | Savings held in the chest. |
| 92 | Jubilee | Translate | A festival payout. Choose a festive word. |
| 93 | Hearth Debt | Translate | Soft debt for home upgrades. Keep it gentle in tone. |
| 94 | alms loaf | Translate | Free bread for people who fell a Station. |
| 95 | Slow Day | Translate | The only strike. Calm, not angry. |
| 96 | stallkeeper | Translate | Runs a bazaar stall. |
| 97 | Bazaar | Translate | The market area. Keep it a plain market word. |
| 98 | Auction Hall | Translate | Where lots are sold. |
| 99 | Loafday | Transcreate | Day farmers sell bread. A pun on loaf and day. |
| 100 | flagstone | Translate | Tier 5 paving. |
| 101 | trodden, worn, packed, gravelled | Translate | Path tiers 1 to 4. Keep them as a graded set. |
| 102 | pave soon / keep wild | Translate | The player's path flags. Short, as button text. |
| 103 | edit mode | Translate | The home rearranging mode. |
| 104 | Make it fit | Transcreate | Button that nudges an item to a valid spot. Friendly tone. |
| 105 | Visit view | Translate | Walk-through preview. |
| 106 | Revert | Translate | Return to the earlier home state. |
| 107 | blueprint | Translate | A saved building plan. |
| 108 | fast travel (cart, lift) | Translate | Use "cart" and "lift" as real vehicles. |
| 109 | waypoint trail | Translate | The line showing the way. |
| 110 | caption log | Translate | List of past captions. |

The docs thread owns adding these to the Localisation page and the glossary table.

### 14.2 Tooling
- **Pseudo-locale** `pseudo`: wraps each string in brackets, swaps letters for accented ones, and pads by 35 percent. A `?lang=pseudo` switch shows overflow and hard-coded text at once.
- **Lints in the build**: every `t()` id exists in English; every placeholder in English exists in each translation; ICU syntax compiles; plural categories complete for the language; length within the hard limit; no string ends up in the code that is not behind an id.
- **Hard-coded text scan**: a script finds quoted text in UI code (the `ui` and `shop` files) that has no id.
- **Translator pack**: English file with metadata, glossary, style note (v1.0 section 8), limits table, screenshot list for each screen.
- **Language order**: ship English first. Pick the first extra language by who plays (open question below). Recommendation: pick one non-Latin, long-text language early (for example Japanese) because it surfaces layout, font and wrapping problems before many strings exist.

Checklist
- [ ] Pseudo-locale.
- [ ] Five lints plus hard-coded text scan.
- [ ] Glossary 81 to 110 added to the Localisation page.
- [ ] Translator pack template.
- [ ] First extra language chosen.

## 15. Feature checklist index

For the build, here is each feature as one line with its section, so the code thread can pick them up one at a time.

| Feature | Section | Effort |
| --- | --- | --- |
| Settings keys, storage, export | 2 | S |
| Text scaling 250 and reflow | 3 | S |
| Pattern and icon cues for overlays | 4 | M |
| Colour-blind ramps and simulator QA | 4 | S |
| Reduced motion for new sources | 5 | S |
| Cutscene camera modes, skip, replay | 5 | S |
| Captions for barks, cutscenes, new sounds | 6 | M |
| Caption log | 6 | S |
| Menu navigation for keyboard, pad, touch | 7 | M |
| Rebinding for new actions | 7 | S |
| HTML UI layer with roles | 8 | M |
| Live regions, describe surroundings, Go to menu | 8 | M |
| Low-spec for new systems | 9 | S |
| Home editor accessibility | 10 | S |
| String schema, bundles, fallback | 11 | M |
| `formatMoney`, plurals, unit patterns | 12 | S |
| Name patterns, calendar patterns | 13 | S |
| Fonts per script, wrapping, RTL | 13 | M to L |
| Pseudo-locale and lints | 14 | M |

## 16. Open questions and decisions needed

1. **Screen-reader world navigation.** The promise here is complete menus plus assisted movement (describe, ping, Go to). Is that the right target, or should the game stay "menus only" for screen readers? Recommended: ship it as written; it also helps everyone with a "Go to" menu.
2. **Money storage.** Tenths of a drip is recommended. Confirm no price needs finer than 0.1 dr.
3. **Abbreviations.** `dr` is confirmed. `sh` and `rg` are guesses; the writers should confirm.
4. **First extra language.** Pick one non-Latin language early (recommended Japanese or Simplified Chinese) to expose font, wrapping and length issues.
5. **Vocals.** Sound plan is still open (vocals or instrumental). If vocals are added, captions must also tag languages and speakers who are off screen. The caption design works either way.
6. **Hold or confirm for costly actions.** Recommended default is a dialog starting on Cancel. Hold-to-confirm is the optional alternative.
7. **Relaxed town pace and auto-raise time speed** (carried from v1.0): still open. Recommended: Relaxed changes shortages and hunger only, and Auto-raise stays off by default.
8. **Bark caption default.** Near (nearest 2 within 12 m) is recommended; some players will want All.
9. **Fonts.** Loading Google Fonts needs network. Confirm the artifact can load them, or bundle a subset of Atkinson Hyperlegible inline (a small Latin subset is about 30 KB, TG).

## 17. Change log

- 26 Nov 2026: v1.1 update drafted by the accessibility and localisation thread. Adds new settings keys, overlay cue table, reduced-motion rows, caption rules for barks and cutscenes, controls for the new menus, screen-reader patterns, low-spec rules for the new systems, localisation prefixes, money formatting for drip, shell and ring, name patterns, glossary terms 81 to 110, and tooling.
