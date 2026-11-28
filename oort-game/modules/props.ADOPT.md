# props.js: CC0 props, retinted (ADOPT notes)

**v2 (27 Nov, follow-up to props.REVIEW.md):** adds a second `props.py` hook and 9 Kenney types, so re-adopt props.py (it now has 3 reps).

**What:** 29 KayKit CC0 prop types dress the town through InstancedMesh (one draw call per type, measured 17 calls and about 51k triangles in the first minutes; hard caps 40 and 150k enforced in prAdd). Retinted at load to the visual-bible palette: the atlas is read per vertex and mapped by hue and lightness to timber, limestone, slate, rust, terracotta, dust, verdigris; no channel over .94, no brass.

**Dresses:** barrels, crates, sacks, barrow, pallets at the bakery, mason's yard, sawpit and mill (skipped when PK.ok, pack.js does those); lumber and stone stacks, crate, barrel and sack at each ACTIVE site (appear when `L.active`, removed when `L.done`); well, bucket and 3-4 benches on the Green (BZC); wood fence with a gate round every wheat plot; food crates on Market Ring stall counters and a barrel or sack beside each stall (skipped when PK.ok).

**Rules kept:** seeded from WORLD_SEED plus each lot, yard, plot or stall position (prR), never the day; nothing on lvA, tread > 3 or solid&1 cells, blocked(), the river, or the promenade; a prop whose cell later wears to a path (tread > 7 or lvA) is retired (stall counter goods and the Green are exempt). No sim state, no saves, no colliders.

**Adopt (main build thread):**
1. `exec(open('/mnt/project-files/oort-game/modules/props.py',encoding='utf8').read())` in build.py after ground.py. It inlines props.js before the OORT.init anchor, adds `prInit();` after it and `prTick(dt);` after `OORT.frame(dt);qlFps(dt);`. No other edits. Tested in a scratch copy of src with props.py exec'd after ground.py: 0 page errors.
2. Ship the files in BOTH builds (CC0): `python3 modules/mkprops.py <dir>/cc0/props` writes 29 `<name>.glb.json` files (about 1.5 MB base64 together). The page fetches `cc0/props/<name>.glb` first, then `.glb.json`, so it works from a plain folder or the artifact host. Publish them with `files` like pack/*.json. Missing files make the module inert (PR.why says so), the game is unaffected.
3. Local tests: route `http://oort.test/cc0/**` from /mnt/project-files/oort-assets/cc0/. The first load is parallel; dressing starts after about 3 real seconds.

**Debug:** `__props.stats()`, `__props.PR`, `__props.tint(r,g,b)`. `PR.on=0` hides nothing already placed; delete the exec line to remove.

**Known:** food-crate models are heavy (1k to 3k tris) so only 1-2 per stall counter; stalls' own box goods overlap the crates slightly; the mill yard sits at ML in case the grain thread moves the windmill (it reads ML at placement time only). Shots: shots/props-contact-sheet.png, props-bakery.png, props-green.png, props-site.png, props-fields.png.

## v2 changes
- **Colour:** barrel, bucket, bench, barrow bands and legs are dark iron (#4A4860); the well stone is Moon Limestone with slate only on the lower course; the well roof is Verdigris; B crates are darker timber, not lavender; hill stones are a slate and limestone mix; the cart is timber; the lantern post is iron.
- **Grounding:** each prop sits on the lowest of nine ground samples under its footprint (3 cm sunk); fence runs tilt to the slope at both ends.
- **Kenney CC0 (curated into oort-assets/cc0/props as kenney.*; SOURCES.md has the table):** handcart (mason's yard and every active site), lantern posts (paved path edge, only where no `lamp()` stands within 12 m and no other post within 14 m, seeded per path cell, max 26), and hills: boulders, tall stones, small stones, stumps, logs and bushes on a seeded 11 m hash, only more than 30 m from any building, lot, field, plaza or yard, retired if a building later comes within 30 m. Boats were NOT added: the fishing module already draws SKIFF and COVE_BOAT at the quay. The Kenney rowing boats, sail boats and dock pieces are curated in cc0 if wanted later.
- **New hook (props.py):** `function lamp(x,z){` gets `prLamp(x,z);` so existing lamps are remembered. It asserts one match; it holds in the current build.
- **Caps:** `PR.act` counts instanced types in use and prAdd refuses a 41st; triangles checked in prAdd too. Measured after 24 game days with the Market Ring forced: 31 draw calls, 86k triangles, 208 props, 0 page errors.
- **Ship:** `python3 modules/mkprops.py <dir>/cc0/props` now writes 38 `.glb.json` files (about 1.8 MB).
- Shots: shots/props2-contact-sheet.png, props2-mason.png (handcart, iron hoops), props2-lantern.png (post on a paved edge), props2-site.png, props2-hills2.png, props2-green.png.
