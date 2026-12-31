# Oort character models: how they are built

Base models: the three VRoid Studio sample avatars AvatarSample_A (girl, bob), AvatarSample_B (girl, long hair) and AvatarSample_C (boy), fetched from github.com/madjin/vrm-samples (vroid/stable). Their VRM metadata says: author VRoid, allowed users Everyone, commercial use Allow, licence "Other". They are not CC0, see "Licence" below.

**Make the data files again:** `sh oort-characters/rebuild.sh` downloads the three samples, checks them, and writes `pack.json` and `npc-atlas.json` to `oort-characters/private/` (ignored by git). `OORT_PACK=$PWD/oort-characters/private sh oort-game/qa/headless.sh` then builds and checks the game with the real people. Without it the build uses plain stand-ins.

## Licence

Read on 30 Dec 2026: https://vroid.pixiv.help/hc/en-us/articles/4402394424089-VRoidPreset-A-Z (VRoidPreset A to C are the AvatarSample A to C used here).
- Allowed for anyone, commercial or not, without credit: using the characters, and changing them.
- Not allowed: passing the models off as CC0, giving out the model or image data for a fee, building a character-creation service from the data, suggesting that pixiv endorses the game, and illegal or discriminatory uses.
- That is why the model data is not in this public repository, only the script that makes it. The built game contains the data, so do not sell the built file as a model pack.
This is a summary and not legal advice; read the page itself before selling the game.

Pipeline (`rebuild.sh` runs all of it):
1. `conv2.js <A|B|C>` reads the .vrm (a glb) and writes `X2.json` + `X2.bin`: one merged skinned mesh (about 15,000 vertices, 20,000 triangles, 55 bones named like `C_Head`, `L_UpperArm`), modern clothes dropped, the body split into colourable regions (neck, torso, uarm, larm, hand, uleg, lleg, foot), irises split left and right, hair parts Hair1..n, face morphs (Blink, A, O, Joy, Fun, Sorrow, Angry) and an added `Elf` ear morph.
2. `pack.py` resizes textures to WebP, turns hair, brow and iris textures grey so they can be tinted, samples the skin colour, and writes `pack.json` (2.1 MB). `build.py` embeds it in the page as `<script type="application/json" id="mdl">`.

Runtime (`chars.js`, injected into the game by `build.py`; edit `base.html` and `chars.js`, never the built file):
- `mkChar(key, opts)` makes one character: `skin` [r,g,b] multiplier, `hair`, `iris`/`irisL`/`irisR` colours, `cols` {region: colour} for tight clothing, `hide` ['B:Hair6'], `hairFrom` to wear another base's hairstyle, `elf`, `s` scale, `outline`. Returns `{root, mesh, b (bones by name), L (joint landmarks), meshes}`. Materials are MeshToonMaterial with a 3-step ramp.
- Cloth: `loft(C, {rings, w, tex})` sweeps a tube through rings and skins it; `gown`, `sleeves`, `ringBand`, `cuffs` are built on it and measure from the model's own joints. `gtex(key, draw)` paints a cached canvas texture with the `PT` painters (bands, trims, water glyphs, flow lines).
- Props: `prop(C, boneName, Bd => ...)` builds rigid pieces in a bone's space; `staff`, `wheel`, `ring` are helpers.
- `hiElf()`, `hiQueen()` are the two leads; `hiPerson(agent)` is a first pass per class and is the part a character builder should replace.
- `hiPose(agent, dt)` swaps the far model for the detailed one near the player (radius adapts to keep about 12 on screen), drives the bones with the shared poses (`oort-game/modules/charpose.js`), and adds blinking, speech, head look and breathing.

Known gaps: each character costs about 30 draw calls (regions and garments are separate meshes; merging same-colour regions would help), faces come from only three bases, and there is no beard, child or elder face yet (children are scaled adults with larger heads).

## Update 26 Nov 2026: dialogue and house module

- `build.py` now also needs `dlg.js` (dialogue engine), `dialogue.json` (made by `python3 dlg/conv.py /mnt/project-files/oort-dialogue/ dialogue.json`) and `/mnt/project-files/house/oort-house.js` (the player's house, called once from `base.html`).
- `dlg.js` gives each agent `a.pn` (a written persona) and `a.own` (1 when the agent is that named person). A character builder can read `a.pn.id` / `a.name` to pick a look for a named person.
- Not yet wired from the pages: node-graph exchanges (queen, court, farmers, merchants, seers, Selvari's staged opening and tour), shops, HUD prompts and quests.
- V9: the NPC builder (`npc/`) is live in the game. `hiPerson(a)` in `chars.js` calls `OortNPC.forAgent`; the old body is kept as `hiPerson0` for fallback. Each person gets `a.npcSeed` at creation (a counter hash, set in `build.py`'s `person()` patch); save that to keep people the same. The game's daylight is about twice the preview's, so `hiPerson` darkens the builder's toon ramp and material colour once (`m.dim`). The house module's materials are dimmed the same way in `base.html`.
