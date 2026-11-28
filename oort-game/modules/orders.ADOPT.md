# orders.js: player-ordered roads and walls (adopt notes, 27 Nov 2026)

Forest: footpaths still form from walking, and the player can also order a road or a wall segment.

## What it does
- **Road** (key R), **cobbled road** (Shift+R), **wall** (key T). Stand on the start and press the key. Walk to the end and press the key again (preview: length, stone cost, stock). Press a third time within 8 s to order. Escape or `ORD.cancel()` drops the order.
- Route: least-cost search on buildable cells inside the box around the two points (orthogonal 1, diagonal 1.414), fixed heap order, so the same inputs always give the same route. Nothing random.
- **Roads** are paid up front (ashlar, 1 per 2 m cell gravel, 2 per cell cobbles) and go into the paver queue as `E.PAVE` entries `{c, tier, o:1}`. Pavers then lay them with the existing `pvTick`, so the work and the wear logic stay where they are. Cells already at that tier or better are skipped.
- **Walls** are paid per cell (2 ashlar) as they go up, at dawn, by an idle builder. Up to 24 cells per dawn. A wall is solid bit 8 (`E.solid[c] |= 8`), which every existing "truthy solid" check already respects, so walkers and A* route around it.
- **Walls never cut a path**: cells with tread 6+ or any paved tier become gates (left open). Diagonal steps get one orthogonal neighbour so a wall line has no holes.
- **Refused**: water (solid bit 1), buildings and any other solid bit except bit 4 (near-water ring), other walls, lots (body plus pad, Town Hall pad), the plaza (0,-60, r 16), fords (5 m), the quay boardwalk (z > quayZ), and anything `E.protect` names. Near-water ground (bit 4) is allowed, so roads can skirt a bank.
- **Demolish**: `ORD.wallDown(cell)` takes a built wall cell down and gives back 70% of its 2 ashlar (1). Roads go through the existing demolish module (they are ordinary paved cells).
- **Save**: section `orders` (`ORD.save()` / `ORD.load(obj)`). Older saves have no section and load as empty (`load(undefined)` returns false, no throw). Loading re-queues unfinished roads and restores the wall bits from the built prefix of each wall.

## Adopt (core thread only)
1. **Inline** `modules/orders.js` after the last `// ---------- seed the city ----------` marker, like waterguard, then in the game script declare the instance once the env exists (step 2). `orders.js` ends with `module.exports` guarded by `typeof module`, so it is inert in the browser.
2. **Instance** (after `paths.js` and `waterguard.js` are in, so `solid` and `lvA` are real):
```js
var ORD=ORDERS.make({
 GW,GH,CI,CJ,wx,wz,tread,lvA,paved,solid,PAVE,
 quayZ:-3.5,
 now:()=>Date.now()/1000,
 lots:()=>lots,
 fords:FORDS,                 // the same [x,z] list river.js and waterguard use
 have:k=>ST[k]||0,            // stock, as demolish.js does
 stock:(k,n)=>{ST[k]=(ST[k]||0)+n},   // n negative to take
 protect:(x,z)=>null          // or the game's protect() hook, if it has one (return a reason string or '')
});
```
   Note `GH` is the grid height (115 in the current build); `tread` is the same array paths.js uses.
3. **Keys**: in the game's keydown handler (same place demolish's X handler lives):
```js
addEventListener('keydown',e=>{if(typeof started!=='undefined'&&started&&!e.repeat){
 let k=null;if(e.code==='KeyR')k=e.shiftKey?'cobble':'road';else if(e.code==='KeyT')k='wall';else if(e.code==='Escape'&&ORD.cancel){const m=ORD.cancel();say('',m);return}
 if(k){const m=ORD.press(k,PL);say('',m)}}});
```
   Check that R and T are not taken by another key (grep the keydown handlers first). `ORD.status()` returns a short string for the HUD while an order is armed.
4. **Dawn**: once per dawn, from the existing dawn hook: `ORD.dawn(idleBuilders)`, where `idleBuilders` is the number of builders with no job (0 skips wall work; roads still re-queue). Returns the number of wall cells skipped (blocked by a building since they were planned).
5. **Save**: add a section `orders` with `ORD.save()` on write and `ORD.load(obj)` on read, after the world is seeded and before the save-resume block. Pick the next free section order number (check src/savefile.js). Old saves load as empty.
6. **Stairs and tier**: roads at tier 2 or better count as paved (`lvA >= 2`) for the stair gate, the same as a worn-and-paved path.
7. **Drawing (optional, not in the module)**: the module calls `E.drawWall(c)` if you pass it in the env, once per wall cell built. Walls currently have no mesh, so the core thread needs to add one (a low stone course, height ~1.2 m, in the procedural style; no licensed models). Roads are drawn by the existing `dab()` the pavers already call.

## Tests
- `node modules/orders.test.js`: 42 checks, all passing. Covers the three-press order, stone paid up front and not before confirm, expiry of the confirm window, route around a block, enclosed target refused, water / ford / plaza / quay refused, not enough stone, walls with gates on worn paths, the per-dawn cap, stone limiting a wall and resuming, demolish refund, save and load (including the older-save case), and deterministic routes.

## Not done
- Wall meshes and any visual for an order preview (only the status text).
- Bridges: a road that must cross a ford is refused; footbridges stay with waterguard.
- Terraces (solid bit 2) are refused, so no roads on the hill terraces yet. Forest may want that; it is one line in `why()`.
- Cost numbers (1 and 2 ashlar per cell) are guesses. Tune in `DEF.cost`.
- The 8 s confirm window and the 160-cell (320 m) limit are knobs in `DEF`.
- The HUD line is not placed; the core thread's `say()` is the message channel.
