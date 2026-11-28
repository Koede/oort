# Adopting ceremonies.js (for the core thread, "Build Quiet House and core features")

Files: `modules/ceremonies.js`, `modules/ceremonies.test.js` (35 checks, `node modules/ceremonies.test.js`, all pass; also a fake-closure smoke of the wiring block). 27 Nov 2026, "Add building-complete ceremonies" thread. Forest chose ceremonies scaled by importance. Private build only. No edits to `build.py` or `src/`.

## What it does
- **quiet** (houses, cottages, anything unclassified): one log line, nothing else.
- **civic** (shops, halls, mill, quay, archive, wardens, shrines such as the Still Pool, Castle Tower, gatehouse and walls): log line and one soft chime. No on-screen card (light HUD).
- **grand** (temples, the castle): a seeded peal (temple 5 to 8 strokes, castle 9 to 12, a little melody), a card via `say()` (7 s), a log line, a crowd of 8 (temple) or 18 (castle) that fades in at the door for 45 s, a banner on two poles for 90 s, and an entry in `CER.S.cards` (saved, for the ledger).
- Seeded: bells, crowd places, colours and heights come from `hash(WORLD_SEED, stable lot id)`. No day numbers.
- Reduced motion (`OORT.settings.get().rm`): crowd and banner appear and vanish with no bob, sway or fade. Bells and log unchanged.
- Cost: nothing when idle. During a ceremony 4 draw calls (bodies, heads, cloth, poles), at most 24 figures. Scan cost: one loop over `lots` four times a second.
- Never replays: lots already done at load or world seed are primed (`save.resumed`, `world.seeded`, first scan), so a loaded save does not ring every bell.

## Inline order
Inside the game closure before `// ---------- seed the city ----------`, after settings.js (reads `OORT.settings`) and after found.js (so `fdAnnounce` exists; see overlap below). The file ends with a guarded wiring block (skipped under node) needing `THREE`, `scene`, `lots`, `OORT`, and the globals `log`, `say`, `tone`, `day` (all guarded with try/catch). Do not copy the block elsewhere. Save section `ceremonies`, order 66 (cosmetic: the card list and tier counts).

## Event
It subscribes to `lot.done` and `lot.built` (payload either the lot or `{lot}`), but it **also polls** `lots[]`, so it works before the event exists. Optional, one line in `complete(L,a,all)` of `src/kingdom-of-oort.html` (line ~4080): `if(window.OORT&&OORT.emit)OORT.emit('lot.done',{lot:L});` (`dressing.js` subscribes to the same name). It emits `ceremony` `{lot,tier,name}` when one runs.

## Overlap to resolve (core thread)
`src/found.js` `fdAnnounce` already logs "the builders ring the bell. New in town" and plays three tones for foundational buildings. Grand ceremonies replace that for temples and the castle. Two ways: (a) cut the log/say/tone from `fdAnnounce` and keep only `FOUND.cards.push`, or (b) leave it and add `CER.E.say=()=>{}` plus `CER.E.log=()=>{}` for foundational ones. Recommend (a). Civic foundational buildings (stall guard, captain's hall and so on) get only the chime and log line from this module.

## Optional hooks
- `CER.E.pull(places, secs, lot)`: if the core can send real townsfolk, receive `[{x,z,y,face}]` here and walk up to N named people to those spots for `secs`. Off by default; the visual crowd works alone.
- `CER.tierOf(L)` is a small regex classifier on `L.kind`, `L.found`, `L.name`, `L.castle`. If the core gets a clean building taxonomy, replace it.
- Door position uses `L.anchors.door` (exterior.js) and falls back to the same derivation as enter.js.

## Known gaps
Not browser-checked in the real game (headless fake closure only). Bell tones are the game's `tone()` beeps, not a recorded bell. Do a contact sheet (temple done, castle done, reduced motion) after wiring.
