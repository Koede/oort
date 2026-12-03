# Body style test v2 (26 Nov 2026)

One original adult woman (Selvari colours: pink hair, black dress, elf ears), 6.5 heads, contract bucket `adult_f`, built three ways. Sheet: `style-compare-v2.png`. Single renders in `renders/`.

## How it is made (all scripted, cloud, no pack mesh copied)
1. `scripts/body.py <style> <outdir>` sculpts body, hand, head, hair, dress and boots as signed distance fields (ellipsoids, round cones, smooth unions) around the contract joints in A40 bind, then marching cubes. Style knobs: limb thickness, face kind, smoothing.
2. `scripts/build.py <style> full` (bpy 5.3): voxel clean, QuadriFlow quad remesh (anime/painterly) or low quad + triangulate (chunky), face decals projected onto the head (`scripts/tex.py` makes the eye, brow and mouth textures), armature with all 38 contract bones + 11 sockets (A40, roll so local X is the hinge), bone-heat skinning (max 4, normalised), skirt weights blended hips to legs by height (contract 6.2 rule 8), head/hair rigid to C_Head. Renders front, three-quarter, side, face and one posed rig check. Exports `glb/woman_<style>.glb` (49 joints) and `.blend`.
3. `scripts/sheet.py` composes the sheet.

## Triangles (body + hands / head / whole figure)
- Anime: 6.3k / 2.9k / 20.9k (incl. 5.8k of face decal grids, which would be 100 or so in game)
- Chunky: 2.0k / 0.8k / 4.7k
- Painterly: 6.4k / 2.5k / 19.4k

## Known rough edges
- Painterly face is the weakest (plain eyes, soft forms); it would need a proper face pass if chosen.
- Dress neckline and cap sleeve edges are a bit ragged after remesh; boots show small skin pokes at the ankle.
- Decals use dense 24x24 grids for the test; production would use a few quads or a face atlas.
- Eye bones sit at the modelled eyes (slightly lower than the contract numbers).
