# Oort NPC builder (v1)

Seeded, deterministic anime townsfolk for the Kingdom of Oort, built on the same VRoid bases as Selvari and the Queen (A girl bob, B girl long hair, C boy). One seed gives one person, always the same.

Preview (separate page, the live game is untouched): https://claude.ai/artifact/LKk8k984RmEdf2ZmGun9FV

## Files in this folder

| File | What it is |
|---|---|
| `oort-npc.js` | The module. Plain script, needs THREE r128 loaded first. Exposes `window.OortNPC`. |
| `npc-atlas.json` | One 2048×2048 WebP atlas (about 330 KB) with every face, iris, brow, hair, mouth, wrinkle/freckle/stubble/scar overlay and 19 garment pattern masks. |
| `preview.html` | Source of the preview page. It fetches `oort-npc.js`, `npc-atlas.json` and `pack.json` from beside itself. |
| `atlas.py`, `extract_tex.py` | Rebuild the atlas: `python3 extract_tex.py && python3 atlas.py` (numpy, Pillow). Deterministic. |

The base meshes come from the existing `../pack.json`; nothing new is needed there.

## API

```js
await OortNPC.init(pack, atlas);                 // pack = the parsed pack.json (same object the game calls MDL)
const g = OortNPC.genome(seed, {cls, age, sex, role});  // plain JSON, about 2 KB; every field optional except seed
const C = OortNPC.build(g, {lod: 0, outline: false});   // scene.add(C.root)
OortNPC.pose(C, timeSeconds, {walk: 0..1, look, talk, smile});  // optional idle/walk driver for previews
OortNPC.forAgent(agent, {lod});                  // the game adapter, see below
OortNPC.describe(g);  // "Baker · 26 · B3/F3 H02 E06"
OortNPC.classes;      // scholar, seer, court, steward, warden, builder, baker, merchant, artisan, commoner
C.dispose();
```

`build` only reads the genome, so a saved genome (or just its seed and options) rebuilds the same person. `C` carries `root, mesh, outline, b` (bones by name), `skel, M.mi` (`Blink, A, Fun, Joy`), `hold, stoop, blink, genome, lod, stats {verts, tris, calls}`.

## What varies

- **Body**: height, girth, shoulders, chest, hips, arm and leg length and girth, belly, head and hand size, elder stoop. Done by retargeting the base skeleton's rest pose per bone, so it animates with the same bones.
- **Face**: eye size, squash, tilt and spacing, brow height and tilt, jaw, cheeks, chin, face length, mouth width, elf ears. Morph targets (blink, talk, smile) are kept and scaled.
- **Skin, eyes, hair**: wide skin range; iris styles (base, soft, ring, slit, cloud; seers can have the pale E11 glow); hair from any base on any head (H01 to H12), colours from the spec palette, greys for elders, balding.
- **Ages**: children (5 heads tall, rounder faces, short tunics, dresses or leggings, no adult props), adults, elders (wrinkles, grey, stoop, spectacles).
- **Detail**: beards (stubble, short, full, long) grown from the face mesh, freckles, scars, blush.
- **Class garb** following the Notion "Character Appearance Specs" and the Figma style guide: layered gowns, tabards, aprons, sashes, collars, hem bands with the comet glyphs, hats and helms, and held props (staff, spear, hoe, lantern pole, scroll case). Palette is the ivory, indigo, brass and cyan set plus the proposed rust and terracotta.

## Cost

| LOD | Use | Triangles | Draw calls |
|---|---|---|---|
| 0 | close up (talking range) | 22k to 35k | 2 (3 with outline) |
| 1 | mid range: no morphs, coarser cloth, no lashes | 19k to 23k | 1 |
| 2 | far: primitive proxy on the same skeleton | about 3.2k | 1 |

The old `hiPerson` used about 30 draw calls per person. Every NPC now shares one atlas texture and one material set. The Notion spec's 3,000-triangle budget only fits LOD2. The VRoid bases are high mesh by Forest's request, so LOD0 and LOD1 are well over it. The preview crowd of 40 runs at roughly 45 to 55 draw calls.

## Wiring it into the game (for the Fable thread)

1. In `build.py`, inject `npc-atlas.json` as `<script type="application/json" id="npcatlas">` and `oort-npc.js` after three.js and before `chars.js`.
2. At startup, before agents spawn: `OortNPC.init(MDL, JSON.parse(document.getElementById('npcatlas').textContent))`. It returns a Promise (the atlas image decodes async). Until `OortNPC.ready`, keep the old `hiPerson` as a fallback.
3. Replace the body of `hiPerson(a)` with `return OortNPC.forAgent(a, {lod: 0});`.
   - The seed is `a.npcSeed` if set, otherwise a hash of name, class and spawn position. Save `a.npcSeed` (or `a.npcGenome`) in the save game so people stay the same between sessions.
   - `a.kid` makes a child and `a.old` an elder. Game classes map as worker → builder and ruler → court, and common picks a random everyday class.
   - `forAgent` divides out the agent group's scale (kids are scaled 0.7 there), so the height comes from the genome.
4. `hiPose` works unchanged: it uses `C.b`, `C.hold`, `C.stoop`, `C.blink`, `C.M.mi` and `C.mesh.morphTargetInfluences`. Props are built into the mesh, so the `C.staff` and `C.glow` branches are skipped. LOD1 and LOD2 carry a dummy influences array, so they are safe there too.
5. Optional next step: use LOD1 or LOD2 from `forAgent` for the mid-distance crowd instead of the primitive bodies, swapping by distance as the preview does.

## Caveats

- **Licence**: the bases are the VRoid sample avatars. They are not CC0, and Forest has not yet confirmed their conditions (vroid.pixiv.help article 4402394424089).
- Beards are shells grown from the face, so they read best at mid range. Close up they can look a little like a mask.
- Adult trousers can look tube-like on wide builds.
- Tested in headless Chromium (SwiftShader) only. Not yet profiled on a real GPU or phone.
