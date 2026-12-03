Version 1.1, 26 Nov 2026. Decisions in section 1 approved by Forest; Figma palette updated. Written by the art direction and shaders specialist. Design only: nothing here has been added to the live game. Every number is a tuning guess until it is seen in the game on real hardware. Live prototype: https://claude.ai/artifact/Xq1nPQ18tyZHQics7gBguh (file: oort-design/art/oort-look-lab.html). Source art: the Figma Building Style Guide and mood board (file BiThzhL1Ck3whVgJzZg4R8).

## 0. The look in one paragraph

Pale limestone city on a slate cliff, shaded in three flat paint bands that drift to indigo in shadow, with brass and verdigris as the only hard accents. Water is the only thing that glows blue-cyan, and its colour, speed and foam are the readable signal for the river flow. Lamps and windows are the only amber. A thin indigo ink line holds every silhouette. Think painted storybook, not photoreal and not low-poly pastel. Characters follow the anime-adjacent approach in section 4.

Three things the player should read from a mile away: the cliff mass (cool, faceted, dark), the pale band of the city on top (warm, bright, ringed by domes and brass rings), and one glowing blue thread of water leaving a cave.

## 1. Decisions (approved by Forest, 26 Nov 2026)

| # | Decision | My recommendation |
| --- | --- | --- |
| 1 | Add Rust and Terracotta as real swatches in the Figma palette (wording in section 2.3) | Yes. They are already used in garb text and character specs. |
| 2 | Daytime sky colour. The Figma palette says sky is Night Indigo, which only works at night. | Approve a daytime sky derived from Comet Blue lightened and desaturated (section 5). No new swatch. |
| 3 | Fix the stale Figma line "built on a grid so the city can keep growing" and the "1 grid cell = 4 m" kit heading | Reword to "built from modular pieces on organic footpaths". Needs someone with Figma edit rights; I only drafted the wording. |
| 4 | Is a single shadow map (High tier only) worth the cost? | Not for v1. Use baked cliff darkening plus the paint bands. Revisit after the crowd work. |

Status: 1 and 2 approved as recommended. 3 approved and done: the Figma intro, the kit heading and the growth rule now say modular pieces along organic footpaths (the kit heading reads "1 module = 4 m"; the piece labels such as "2 x 2 cells" are unchanged). 4 approved as: no shadow maps in v1, so the shadow map row below stays out of scope.

## 2. Palette

### 2.1 Core swatches (unchanged from Figma)

| Name | Hex | Role | Share of a typical view |
| --- | --- | --- | --- |
| Moon Limestone | #E9E1D0 | Main walls | about 40% |
| Pale Plaster | #F4EFE4 | Highlights, upper floors, arches | about 8% |
| Cliff Slate | #8C86A0 | Rock, foundations, shadow tint | about 25% |
| Night Indigo | #1B2250 | Sky, banners, glazed bands, shadow tint, ink line | about 10% |
| Deep Space | #0E1233 | Darkest sky, void under the cliff, ink line | about 3% |
| Brass | #C79A4B | Trim, rings, rails, instruments only | under 3% |
| Verdigris | #4F9C8E | Domes and roofs | about 5% |
| Comet Blue | #8FB8E8 | Rim light, magic accents, glyphs | rim only |
| Lantern Amber | #FFB85C | Window and lantern light only | lights only |
| Scaffold Timber | #8A6A47 | Construction | under 3% |
| River Cyan, Torrent White | #33C8E8, #EAFBFF | Flowing water and foam only | water only |

The share column is a guide for painting a view, so limestone and slate stay the calm ground and the accents stay rare.

### 2.2 Derived tones (no new swatches, listed so they are not invented twice)

| Name | Hex | Use |
| --- | --- | --- |
| Path Dust | #CFC5AE | Shelf ground and worn paths before paving |
| Worn Plaster | #F1EAD9 | Heavily trodden paths (the footpath system reads this as wear) |
| Flow Still, Steady | #9FB8D8, #2FB5B0 | Already in Figma as flow scale swatches |

### 2.3 Wording fix for Rust and Terracotta

The Figma garb text names both colours but the palette row has no swatch, and the Character Appearance Specs page calls them "proposed". Proposed final wording, to paste into Figma and Notion:

- Rust #A4552E: "Worker trim, tool wear, rope ties and scaffold fixings. Never on stone."
- Terracotta #B5653E: "Merchant and baker cloth patches, awning bands and market pots. Never on roofs (roofs are Verdigris)."

Done in Figma: both swatches were added after Scaffold Timber and the palette row now wraps to a second line. Still to do (docs thread): delete the word "proposed" from the two rows in Content: Character Appearance Specs.

### 2.4 Colour rules

- Warm key, cool fill. Sun and lamps are warm, sky fill and rim are cool. Shadow areas are never grey, they lean Night Indigo.
- Amber appears only where something is lit from inside. Cyan and white appear only on water. This keeps the player's eye on lights and river.
- No pure black and no pure white anywhere. The ink line is #0E1233 to #1B2250.
- Verdigris is the only roof colour. A new building gets variety from window pattern, band colour and ornament, not from new roof colours.

## 3. Materials

One toon shader family covers all of them. Each material below is a mode in the prototype's stone shader. The shared lighting: half-Lambert, cut into three soft paint bands (thresholds about 0.49 and 0.75, edge softness about 0.06), shadow areas pushed toward indigo, a low-frequency painted noise that varies value by about plus or minus 12%, and a comet-blue rim from the sky.

| Material | Colour source | Surface rules |
| --- | --- | --- |
| Limestone | Vertex colour, jittered per face by about 5% | Courses 0.9 m high, blocks 1.8 m, staggered. Seams darken by about 30% with a faint bevel highlight. No photo texture. |
| Cliff slate | Vertex colour from slope and height | Faceted flat faces. Steep faces use strata banding, flat faces use Path Dust. Never smooth shading. |
| Verdigris | Vertex colour | Faceted dome. Top edges lighten by about 30% and shift toward green-white. One narrow toon highlight band. |
| Brass | Vertex colour | Hard single-step specular stripe in the light colour. A touch of warm emissive at night (about 10%). |
| Indigo glazed tile | Vertex colour | Flat band, reflects a little sky tint. Used as a 0.5 m band at two thirds of building height. |
| Timber | Vertex colour | Vertical grain streaks, rough and temporary looking. |
| Windows | Procedural on wall faces | Arched, 3.2 m by 3 m cells. Dark indigo glass by day. Amber at night, each window has its own switch-on time so evening lights up gradually. |
| Lamps | Vertex colour | Unlit, brightness rises with night, plus a soft additive glow sprite. |

Authoring rule: all colour is vertex colour plus at most one small trim atlas. No per-building textures. This matches the 800 triangle per piece budget in the Figma kit and keeps every building mergeable into one draw call per material (the live game already merges finished buildings).

## 4. Toon and outline approach

### 4.1 World (buildings, cliff, props)

- Shading: three paint bands, no smooth gradients, shadow tint to indigo (section 3).
- Outline: a screen-space ink line, drawn in the post pass from the depth buffer using a second-difference (Laplacian) test, so flat or grazing surfaces never produce lines and only silhouettes and creases do. Line colour Deep Space at about 82% opacity. Width about 1 px at 1080p, 1.5 px on a 2x screen. It fades to nothing between about 140 m and 560 m so the far skyline stays soft. Cost: one extra depth read per pixel in the composite pass, no extra geometry.
- Why not inverted-hull for the world: it doubles triangles and breaks on flat-shaded corners. The depth line costs less and handles merged building meshes.

### 4.2 Characters (anime-adjacent, for the character threads)

- Body and clothes: same three-band ramp, but use a two-tone ramp texture (lit and shadow colour per material) so skin and cloth can have warmer shadow than the world.
- Outline: inverted hull, back faces pushed out along smoothed normals, width scaled by distance (about 1.5 cm at 2 m, never thinner than 1 px, never thicker than 3 px). Depth lines miss inner contours such as hair strands and sleeves, which is why characters need the hull.
- Face: no outline on the face plane, a baked shadow threshold map for nose and cheek shapes so shadows keep a clean shape as the head turns, and a comet-blue rim on hair only.
- Hair: one extra highlight band that follows the light, the "angel ring" look, but keep it subtle. Do not copy any specific game's shader or assets.

## 5. Sky and light by hour

The sky is one gradient dome shader (zenith colour, horizon colour, sun disc and glow, moon, stars, one slow comet). The horizon colour is also the fog colour so the world melts into it.

| Hour | Zenith | Horizon | Key light | Fill (sky) | Fill (ground) | Night factor |
| --- | --- | --- | --- | --- | --- | --- |
| 00:00 | #070A22 | #1B2250 | #5C7CC0 moon | #3A4E9A | #1A2250 | 1.0 |
| 05:00 | #121A4A | #5A5486 | #7A8CC8 | #4A5CA8 | #242858 | 0.85 |
| 06:24 sunrise | #45609E | #F0A47C | #FFC08A | #8A9CD0 | #5A4A6E | 0.3 |
| 08:30 | #5F94D6 | #D6E2EE | #FFF0D8 | #A6C2EA | #8D88A0 | 0 |
| 12:30 | #6A9FD8 | #DFE9F0 | #FFF6E6 | #B4CDEE | #9A96AA | 0 |
| 16:30 | #5A88CC | #ECD9BC | #FFE2B0 | #A4B8E0 | #8A8098 | 0 |
| 18:12 golden | #3A5594 | #FF9A62 | #FFA862 | #7C82BC | #5A4668 | 0.25 |
| 19:36 dusk | #232E6C | #9A5E8C | #B09AD4 | #4C5CA0 | #2C2C5A | 0.7 |
| 21:12 | #0C1038 | #26306E | #6A8AD0 | #3C50A0 | #1A2250 | 1.0 |

Notes:
- Colours between keys are linear blends. These are guesses, grade them in game.
- Sun path: a half circle over the sea side, light slightly toward the viewer so building fronts stay lit. The moon sits opposite the sun and is the key light at night.
- Only the night factor drives windows, lamps, stars, moon and rim strength, so one number controls the whole evening.
- The daytime blues are derived from Comet Blue (decision 2, approved). They are deliberately pale so limestone glows against them.
- Known issue seen in the prototype: at golden hour, slate plus amber light reads pink-mauve. It looks good in screenshots but is the first thing to grade if it feels too sweet.

## 6. Cave water and the flow scale

One water shader with one input: a continuous flow value from 0 to 3 (Still, Steady, Swift, Torrent), so a river can ease between steps. The simulation owns the number, the shader only reads it.

| Step | Colour | Speed (x of Still) | Chop | Foam | Glow | Extras |
| --- | --- | --- | --- | --- | --- | --- |
| Still | #9FB8D8 | 1 | low | edge only | 0.45 | Ribbon about 40% of channel width. Long soft reflections. |
| Steady | #2FB5B0 | about 2.5 | medium | light | 0.8 | Full width, even ripples. |
| Swift | #33C8E8 | about 5 | high | broken, spray starts | 1.15 | Spray at the fall base, brighter cave mouth. |
| Torrent | #EAFBFF | about 9 | very high | mostly foam | 1.9 | Heavy spray, white pool glare at the sea, bell. |

Pieces:
- River strip and waterfall sheet: hard-edged mask (width shrinks at low flow), two-octave painted noise with a faked normal, foam from noise ridge plus an edge term, one toon specular glint. Opaque, so it writes depth and gets an ink line.
- Cave interior: unlit gradient glow in the flow colour with moving ripple light on the walls and a bright floor.
- Sea: dark indigo to horizon-fog gradient by view angle, painted swell, a sparkle path in the key light, foam line at the cliff base, and the river colour pooling around the fall.
- Spray: 200 to 500 soft points rising from the fall base, count and height scale with flow.
- Gauge pillar: four brass notches that light in order as the flow passes each step, matching the sound and bell design.
- Still to design (not in the prototype): lantern sway in Torrent, caustics on the shrine ceiling, and an underground variant where the river runs through a tunnel.

## 7. Cliff skyline

Rules for any shot of the city from the sea or from a terrace:

- The silhouette test: reduced to 128 px wide and filled black, the city must still read as towers, domes and rings, not a flat block. Keep at least one vertical accent every 20 to 30 m of skyline.
- One hero per building (dome, spire or ring), and one hero for the whole city: the Great Diviner Tower with its brass armillary rings, always the tallest, always on the crown.
- Rhythm: three plain walls, one window wall, one hero piece. Heights vary by about 2x, never repeating the same height twice in a row.
- Ground stays organic. Buildings sit at angles to each other and to the cliff lip, footpaths show as lighter worn ground, lamps follow paths on one side only. No visible grid.
- The cliff is faceted slate with stair cuts and terrace ledges. The shelf edge is a clean bright line against the dark rock, which is what makes the city glow.
- Scaffolds (timber, amber work lamp) must be visible in every skyline so growth reads at a glance. Aim for one visible site per 10 buildings.
- Cave mouths are tall pointed arches with a lit threshold, a plaster frame, an indigo band and a brass keystone, so they pop against the dark rock.

## 8. Fog and haze

- Distance fog: 1 - exp(-(d * density)^1.4), density about 0.0042 (a little lower at night). Colour is the sky horizon colour, so fog and sky always match.
- Height fog: a thin layer that hugs the sea and lower cliff, about 0.045 per metre falloff, thickest at the waterline. It gives mist at the waterfall base without a particle system.
- Fog is applied in every material shader so no extra pass is needed.
- Cave interiors: haze is the flow colour at low density, which doubles as the light shaft effect.
- Not yet covered: weather (rain, storm for Torrent days), volumetric light shafts. Both are later, High tier only.

## 9. Post-processing stack

Order and cost (tuning guesses, at 1080p):

| Pass | What it does | Resolution | Tier |
| --- | --- | --- | --- |
| Scene plus depth | Renders the world into a target with a 24-bit depth texture | Full | Medium and up |
| Bright pass | Keeps pixels above luminance about 0.82 | Half | Medium and up |
| Blur | 9-tap separable Gaussian, 1 round (Medium) or 2 (High) | Half | Medium and up |
| Composite | Ink outline, add bloom, grade, vignette, grain, one shoulder tone curve | Full | Medium and up |

Grade: shadows lean indigo, highlights lean warm by day, slight saturation lift (about 10%), soft shoulder above 0.85 so lamps and foam glow without clipping, vignette about 0.85 strength, grain about 1.4%. Bloom strength about 0.38 by day and 0.68 at night. All of it is one fullscreen pass, so the whole stack is about four fullscreen draws.

Left out on purpose: SSAO (the paint bands and baked cliff darkening do the job), depth of field, motion blur, and screen-space reflections.

## 10. Quality tiers

| Tier | Target | Pixel ratio | Post stack | Ink outline | Bloom | Water | Spray | Auto-pick rule |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| High | Desktop and recent phones | up to 2.0 | Full | Yes, 1.5 px on 2x | 2 blur rounds | 2-octave noise, faked normals | 500 | Start here |
| Medium | Laptops, mid phones | up to 1.25 | Full | Yes | 1 blur round | 2-octave | 200 | Drop from High after 2.5 s above 36 ms frame time |
| Low | Old phones, weak GPUs | 1.0 | None, direct render | No | No | 1-octave, no normals | 0 | Drop from Medium on the same rule |

- Auto only ever steps down. Stepping up needs the player to choose it, so the game never flickers between tiers.
- The tier is a single integer, read by shaders as a uniform and by the engine for the resolution and passes. The engine plan's perf overlay (step E0) is the right place to show it.
- Low keeps all the colour, bands, fog, sky and windows. It loses the outline, bloom, vignette and grain, and that is why the look must survive without them. The prototype Low button shows exactly that.
- WebGL1 fallback: no depth texture, so Low only.
- Note on measurement: the prototype was only run in a software renderer here, so no frame rates are claimed. First task after integration is to measure on a real phone.

## 11. Build order for the game code thread

| Rank | Task | Effort | Notes |
| --- | --- | --- | --- |
| 1 | Shared light block and time-of-day table (setHour) feeding every material through one uniform set | S | Needs the game's hour as a float. Ties to the engine clock in ENGINE.md. |
| 2 | Sky dome shader replacing the current sky | S | Self-contained. Includes stars, moon, comet. |
| 3 | Toon stone shader family (limestone, slate, verdigris, brass, timber, windows, lamps) | M | Replaces materials on baked meshes. Keep vertex colour. |
| 4 | Fog (distance plus height) inside the same shaders | S | A few lines in the shared chunk. |
| 5 | Water shader family driven by the simulation's flow value | M | Needs one float per shrine from the sim. Spec in section 6. |
| 6 | Post stack and the three tiers, with auto step-down | M | Depth texture and half-res targets. Rebuild targets on resize or tier change. |
| 7 | Lamp glow sprites and staggered window switch-on | S | Use the same night factor. |
| 8 | Character toon shader and inverted-hull outline | M | Do with the character threads, not before. |
| 9 | Baked cliff darkening. No shadow maps in v1 (decision 4). | L | Later, only if the look needs it. |
| 10 | Weather and light shafts | L | Later. |

Hooks the game needs to expose: game hour (float), flow value (float per shrine, eased), quality tier (integer), and a list of lamp positions.

## 12. What the prototype proves and what it does not

Proves: the palette works as a toon system, the paint-band plus indigo shadow look holds from sunrise to deep night, the depth-based ink line works on merged meshes, the flow scale reads clearly at four steps, and Low tier still looks like the same game.

Does not cover: characters (section 4.2 is a spec, not built), shadows, weather, interiors, real hardware performance, and the real city layout (the prototype uses a stand-in cliff and 40 random buildings).

## 13. Open questions

- Decision 1 to 3 in section 1.
- Should the sea be darker and calmer at night, so the cave water is the only bright thing below the cliff? I lean yes and have it that way in the prototype.
- Do cave shrines get their own interior lighting set (lantern amber plus flow colour), or share the world light block? I recommend their own, a small separate uniform set, as it costs nothing.
