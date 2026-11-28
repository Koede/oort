# Adopting dressing.js (for the core thread, "Build Quiet House and core features")

Files: `modules/dressing.js` (the overlay) and `modules/dressing.test.js` (46 checks, `node modules/dressing.test.js`, all pass). Written 27 Nov 2026 by the "Dress buildings for seasons and festivals" thread. Forest chose "Full festival dressing": snow on roofs, flower boxes in spring and summer, shutters closed in cold weather, chimney smoke when cold, and banners, lanterns and stalls on festival days. Private build only (it reads nothing from the licensed pack, so it would also run in the shareable build, but Forest wants one private build). It does not touch `build.py` or `src/`.

## Inline order
Inside the game closure before `// ---------- seed the city ----------`, **after** seasons.js, weather.js and festivals.js (it reads `OORT.seasons.u`, `OORT.weather`, `OORT.festival` at frame time) and after exterior.js (it reads `L.anchors`). The file ends with a guarded wiring block (skipped under node) that needs the closure globals `THREE`, `scene`, `cam`, `lots`; do not copy the block elsewhere. Optional globals: `WORLD_SEED`, `BZC` (plaza centre, default 0,-66), `FI.pad` (quay pad, for F17 and F18).

## What it draws (10 InstancedMesh, 10 draw calls)
- **Roof snow:** `OORT.seasons.u.snow` above a per-lot threshold (0.22 to 0.42, hashed) puts a slab on each gable slope (or a cap on domes and cones); it melts 0.1 lower than it caught (hysteresis). Thickness grows with snow.
- **Flower boxes:** Thawmere to Cragharvest (months 2 to 9), growing from sprouts to full bloom by Greenledge, fading in Reedfall and Cragharvest; a district share of windows (whitewash 60%, timber 45%, stone 30%), fewer on upper floors; colours by season. None when snow is above 0.25.
- **Shutters:** closed leaves over 85% of a building's windows when it is cold (below 3 C) at night (before 06:30, from 18:30) or in rain above 0.5; any storm above 0.85 closes them in any season. Open by day.
- **Chimney smoke:** up to 5 drifting puffs per chimney within 90 m of the camera. Heating (cold, mornings and evenings, deep cold all night), plus bakeries, taverns, fishmongers and smithies burn a hearth in the morning, noon and evening in every season. Temples and towers never smoke. Wind follows `OORT.weather.gust`.
- **Festivals** (while `OORT.festival.open`): a lantern each side of every finished door, door banners and eave bunting and eave lamps on buildings within the scope radius of the plaza (or the quay for F17 and F18), and on fair days (F04, F10, F11) up to 14 stalls beside the doors of shops, never across a door. Colours: the festival's kit colour (as festivals.js `KITC`) alternating with the season palette from festivals.json `seasonFeel` (winter pale blue, frost white, pine, copper; spring yellow-green, saffron, blue; summer red, saffron, gold, green; autumn russet, ochre, dark blue). Lanterns light from 16:30, in rain, and at night.
- Scope setting `OORT.dressing.setScope('plaza'|'main'|'all')` (radius 26, 70 m or whole town) is saved in the `dressing` save section (order 64). Default `main`, confirmed by Forest (27 Nov, "Plaza and main streets").

## Anchor contract with the exteriors thread (modules/exterior.js)
At blueprint time each lot may carry `L.anchors = {door:{x,y,z,nx,nz,w,h}, windows:[{x,y,z,nx,nz,w,h}], roof:{kind:'gable'|'dome'|'cone'|'flat', cx,cy,cz, hw,hd, ry, eaveY, ridgeY}, chimney:{x,y,z}|null, wallTop}`, all world coordinates, nx/nz the outward unit normal, window y the sill, door y the threshold. **Ridge runs along the roof's local x axis** (hw half-length of the ridge, hd half-depth, slopes fall toward local +z and -z, `ry` = lot rotation, local to world as in blueprint: x = cx + lx cos(ry) + lz sin(ry), z = cz - lx sin(ry) + lz cos(ry)). Also read: `L.district` ('stone'|'whitewash'|'timber') for flower box share, `L.roofMat` (reserved; not used yet). If `L.anchors` or any field is missing, the module derives it from L.x, z, y, rot, shape, fp, wt, hgt, kind (same maths as enter.js `dims` and `doorOf`), so nothing waits on the exteriors thread. Partial anchors are merged field by field.

## Cost
- Plan 400 dressed lots in winter with a fair: about 12 ms in Node, built only on the hour, on a season, weather or festival event, on `lot.done`-style events if the game emits them, or when the camera has moved 25 m (rebuild at most every 0.25 s). Only lots within 150 m of the camera are dressed.
- Per-frame cost is the smoke only: at most 520 matrix writes. Buffers are capped (snow 900, shutters 2600, flags 3200, lamps 1800, boxes 1400, stalls 48), writes past a cap are dropped.
- Instance colours are sized from `count` at creation (r128): the module calls `setColorAt(0)` before zeroing `count`. Keep that order if anyone edits `visuals()`.
- Checked in headless Chromium with three r128 (the game's version): winter night (snow, shutters, smoke), spring day (flower boxes), F11 evening (bunting, banners, lanterns, stalls). No console errors.

## Known gaps
1. Closed shutters (resolved 27 Nov, exterior.js): exterior's open shutters lie flat beside the opening (about 0.78 m along the wall), so the closed leaves drawn over the 0.94 x 1.44 opening do not overlap them. Glass and shutter state per window are in L.anchors.windows[i].glass and .shutters if a later pass needs them.
2. Not browser-checked inside the real game: only a synthetic village with the game's THREE version. Do a contact sheet (winter dusk, spring noon, F11 at 20:00) after wiring.
3. Weather `dim` and lamp tint are the lamps' only lighting (basic material); no real point lights.
4. No dressing for unfinished lots or the cove shantytown shacks (they have no anchors); the Town Hall and Quiet House are dressed only if their lot objects pass `L.done`.
5. Home-customisation hooks (Forest's home window boxes) are not built; the module just treats the Town Hall as any building.
