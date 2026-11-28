# Kingdom of Oort: improvement plan

Version 1.0, 26 Nov 2026. Written by the broad-improvement thread (Fable) after reading the specs in oort-design/, the lore, project memory, HANDOFF.md, AUDIT-2026-11-26.md and a fresh build of oort-game/src run in a headless browser.

## 1. What the game was meant to be, and where it falls short

The intent, in one line: a painted storybook city of pale limestone on a slate cliff that you walk through while it builds itself, brick by brick, along paths worn by feet, with seers reading the cave rivers.

What a fresh build looks and feels like today (seed 20261126, day 1, shareable build):

| Area | The design asked for | What is in the game | Gap |
| --- | --- | --- | --- |
| Look | Three flat paint bands, indigo shadows, ink outline, bloom on lamps and water, graded sky by hour (visual-bible.md, approved) | Smooth Lambert shading, one fog colour, no post pass. The bible itself says "nothing here has been added to the live game" | Largest gap. The game does not look like its own Look Lab |
| Ground | Path Dust shelf, worn plaster paths, faceted slate | Flat saturated green hills with a blurry texture | Large |
| Sound | Tier 0 procedural audio so the game is never silent (audio-spec.md) | Silent. No AudioContext use beyond a stub | Large |
| HUD | Quiet brass-on-indigo chrome, icons, short lines (ui-style-guide.md) | A wall of five wrapped text lines top left and a three-line key list bottom right | Medium |
| First minutes | Staged Selvari opening and tour (tutorial-and-onboarding.md) | Not built; opening box never times out | Medium |
| Feel | Weight, footsteps, camera ease, feedback on every action | Head bob only | Medium |
| Nature | Pack kits (private) and original kit (shareable) | Cone trees and procedural bushes in the shareable build; 10 kits unused in the private one | Medium |
| Performance | 2.5M triangle budget, LOD | 300 trees cost 294k triangles with no LOD | Medium, grows with the town |
| Content modules | Castle, temple, grain, ore, fishing, seasons | Written fast by Sonnet threads as modules; an Opus thread is auditing them | Covered elsewhere, see section 5 |

## 2. Principles

1. One look for everything. A single shared light block and shader patch, so a new model or module gets the storybook look for free instead of each thread restyling its own corner.
2. Runtime modules, not edits to src. Each piece is a file in oort-game/modules/ with an ADOPT note and a one-line hook, so the main build thread can adopt, reorder or drop it.
3. The look must survive the Low tier. Bands, fog, sky and windows stay; outline, bloom and grain go.
4. No day-number triggers. Anything that unlocks does so from state (people, stores, omens) and the world seed.
5. Licences are tracked per file. CC0 can enter both builds. Personal-use goes to the private pack only, with source URL and licence in oort-assets/SOURCES.md.
6. Measure before and after: draw calls, triangles and a screenshot pair for every visual change.

## 3. Work, in order

### A. Soft storybook shading (modules/look.js)
Forest chose the soft look on 26 Nov and dropped the sky and sound work.
- Toon patch for every Lambert material: half-Lambert cut into three soft bands, shadows pushed to Night Indigo, comet-blue rim, low-frequency painted noise. Applied by patching the shader chunk once, so baked buildings, terrain, props and pack models all pick it up.
- Glow on lamps, windows and water (half-resolution bloom), a gentle grade and vignette. No ink outline. The existing sky and its hour cycle stay as they are.
- Ground: retint toward Path Dust and muted greens so limestone glows against it.

### B. Sound: dropped
Forest said sound is not important to him (26 Nov). Not planned.

### C. HUD and first minutes (modules/hud.js)
- Collapse the top-left text wall into a compact brass bar (day and hour, people, purse, flow) with the detail on hover or a key.
- Key hints fade after a minute and return on H.
- Selvari's opening box times out and leaves a small prompt.

### D. Feel (modules/feel.js)
- Camera ease on start and stop, landing dip, sprint field-of-view nudge, dust puffs on footsteps, brick-set puff and tick when a builder lays a brick near you, a soft chime and banner when a building completes.

### E. Models
- Private build: wire the unused pack kits where the audit found placeholders (bushes, rocks, mushrooms, flowers, barrels and crates), with instancing and a far LOD so the triangle count goes down, not up.
- Online, CC0 (both builds): candidates in section 4. Only pieces that fit the pale limestone storybook style after retinting.
- Online, personal-use (private build only): Forest approved this on 26 Nov. Recorded with source and licence, never in the shareable build.

### F. Performance
- Tree LOD: crossed-quad impostors beyond 60 m, baked from the model at load.
- Report draw calls and triangles before and after each module.

## 4. Online model candidates

The cloud sandbox can reach GitHub but not kenney.nl, quaternius.com, Poly Haven or poly.pizza directly, so CC0 packs mirrored on GitHub come first. Nothing has been downloaded yet.

| Pack | Source | Licence | Use | Build |
| --- | --- | --- | --- | --- |
| KayKit Medieval Hexagon Pack | github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0 | CC0 (to confirm from the repo LICENSE before use) | Market props, carts, barrels, crates, banners | Both |
| KayKit City Builder Bits, Furniture Bits | same organisation | CC0 (to confirm) | Hall and house furniture, street props | Both |
| KayKit Adventurers | same organisation | CC0 (to confirm) | Rigged people with clips, as a possible far-crowd body | Both, only if the style can be matched |
| Kenney Nature Kit, Pirate Kit (boats) | kenney.nl | CC0 | Bushes, rocks, boats for the Cove | Both, needs another download route |
| Quaternius nature and animals | quaternius.com | CC0 | Shareable-build animals (the private ones cannot be shared) | Both, needs another download route |
| Poly Haven models | polyhaven.com | CC0 | Hero rocks, barrels | Both, heavy; decimate first |

Style risk: these packs are chunky low-poly cartoon. Oort is pale storybook stone with anime-leaning people. Props survive a retint to the palette; buildings and people mostly will not, so buildings stay procedural brick by brick.

## 5. What other threads own (not duplicated here)

- Main build thread: build.py and src/. It adopts the modules below.
- Model quality thread: whether pack models look right in game.
- Town Hall thread: walkability and furniture.
- Pipeline audit thread: quality of the Sonnet modules (castle, temple, grain, ore, fishing, seasons).
- Ugly-spots thread: modules/polish.js (mesas, wheat, heaps, quarry).

If the audit finds a Sonnet module that is thin or generic, this thread takes the visual rework of it after sections A and B.

## 6. Questions put to Forest (26 Nov)

1. Strength of the storybook look. Answered: soft storybook (bands and glow, no ink lines). Sky rework dropped.
2. Minute-to-minute feel. Answered: light steering.
3. Sound. Answered: not now.
4. Online models. Answered: public-domain plus personal-use.

## 7. Status (26 Nov, 19:30)

| Item | State |
| --- | --- |
| Plan | Written |
| A look.js (soft, no sky, no outline) | Built, adopted by the main build thread in private v17 |
| B audio | Dropped by Forest |
| Ground cover (ground.js), dusty town and meadow beyond | Built, adopted; dust apron update sent |
| C hud.js (almost nothing on screen, H for the full panel) | Built, sent for adoption |
| Quiet, slow first hour | Pacing notes to the main build thread; foundational buildings keep "more luck from the start" (Forest) |
| D feel.js (dust, sprint view, finished-building toast) | Built, sent for adoption |
| E models | 57 CC0 props delivered to oort-assets/cc0 (KayKit, see oort-assets/SOURCES.md); placing and retinting them is the next delegated step |
| F tree LOD | Delegated: Sonnet thread "Make far trees cheap" |

Forest's answers so far: soft storybook; light steering; no sound; no sky rework; public-domain plus personal-use models; dusty town with meadow beyond; almost nothing on screen; quiet and slow first hour.

## 8. Status update (27 Nov)

| Item | State |
| --- | --- |
| hud.js, feel.js, treelod.js, props.js | Adopted by the main build thread (in build.py) |
| Props round 2 (colour fixes, 48 Kenney CC0 files, handcarts, lantern posts, hill rocks and stumps) | Done by the props thread, handed to the main build thread (props.ADOPT.md v2). 31 draw calls, 86k triangles |
| Daily choice: "where the town grows" (Forest) | Built as modules/steer.js, the Founder's Stake. Sent for adoption. Save round trip untested |
| Quaternius CC0 animals for the shareable build | Not fetched yet |
