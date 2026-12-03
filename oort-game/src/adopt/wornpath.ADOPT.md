# wornpath.py: adoption note (worn paths that sink and pave)

Adopt file: `oort-game/src/adopt/wornpath.py`. build.py runs it after `footsink.py` (sorted order), and it needs footsink in the build.
It is listed in `src/adopt/HOLD.txt` until core takes it: remove the line to adopt.

Test, in a scratch copy of src (see src/adopt/README.md):

    OORT_ADOPT=./adopt python3 build.py
    node qa/check.js <built.html>
    OORT_HTML=<built.html> node qa/wornpath/wornpath-test.js       # 7 checks
    OORT_HTML=<built.html> node qa/wornpath/wornpath-review.js     # visual review frames into qa/wornpath/shots/

## What Forest asked for
- Paths follow the line that was walked, one continuous curving track, never per-tile patches or texture splats.
- Wear is progressive: grass thins, bare earth shows, then the ground sinks into a rut that deepens with traffic.
- Paving fills the rut and sets stones until the surface is level with the grass again.
- Real geometry: a terrain that sinks, grass tufts and pebbles along the edges, modelled stones.
- Decision cards (3 Dec): baked depth in the rut (no top-down camera, no shadow maps); builders pave by need and cost.

## What it does
- **Walked edges.** Every person and the player who steps from one 2 m cell into a neighbour adds wear to that edge
  (saturating like tread, relaxing at dawn by the same DECAY as tread). At start and after a resume, worn and paved cells are
  joined to their two best worn neighbours, so the old streets and loaded games have lines too. Nothing is saved.
- **Curves.** Each cell's edges become quadratic curves through a per-game jittered control point (footsink's per-game salt,
  no new random stream, so paths look different each game and stay stable within one).
- **Distance field (metres).** Half width 0.26 to 0.72 m, rut depth up to 15 cm, bare earth, trampled grass, fill and cobble
  share; ported from the swept-path draft (Saturn, dnd-textures/mesh/b-sweptpath), without its 15 x 9 tile assumption.
- **Rut mesh.** 0.25 m patch mesh only on cells a curve reaches, in chunks of 12 x 12 cells. The terrain shader discards those
  cells through a 170 x 115 cover texture (four samples per fragment, so no hairline at the seam), and every patch side that meets
  plain terrain has a 7 cm skirt. The patch sits exactly on the terrain's own triangles at its edge. It uses the terrain's material
  chain (map, detail map, ground.js detail) plus dirt, fill and cobble colours and baked cavity shade (vertex AO).
- **Real meshes.** Grass tufts along the edges and thinning inside young tracks, pebbles in dirt and gravel on fill
  (instanced, within 56 m of the player, 2 draw calls). Modelled stones: a world-space jittered grid cut into Voronoi slabs with
  thin grout, set flush (top 6 to 12 mm above the fill), merged per chunk, shown within about 78 m; further out the shader draws the
  same kind of cobble pattern.
- **Paving.** Unchanged rules (paths.js): cells worn long enough queue for the pavers; tier 3 costs rough stone; player road
  orders go through orders.js as before. When a cell is paved the rut fills to grass level over about 12 s of game time; tier 2
  stays packed gravel, tier 3 then gets its stones one by one. A demolished pavement opens the rut again.
- **Feet.** hAt follows the rut (people step down into it). Height tie-breaks that footsink moved to FShAt0 keep using the
  untrodden ground.
- **Footsink.** Its stage and lamp logic stay. Its coarse 4.5 cm vertex sink (`FSD_MAX`) and its painted strips (`FScell`) are
  switched off, since this module replaces both.

## Anchors (all must match once)
- footsink text: `const FSD_MAX=.045,`, `function FScell(c){`, `function hAt(x,z){return FShAt0(x,z)-FSdip(x,z)}`,
  `FSmesh=new THREE.Mesh(g,tm);scene.add(FSmesh);FSvmap(g)}`, `OORT.on('tick','footsink',FStick,{order:46});`

## Cost (swiftshader, headless)
- Chunk rebuild mean 3.6 ms, max about 20 to 43 ms on the first busy chunks; at most one chunk every 90 ms, nearest first,
  only when a quantised wear or paving stage changes. A real GPU machine is several times faster on the CPU side.
- Sim step: +0.02 ms (agent edge tracking plus a pave scan every 0.5 s of game time).
- Review strip of 9 stages: 31 rut meshes, about 103k triangles, 6.6k stone triangles, 600 tufts, 600 pebbles.

## Not done, or for core
- ground.js and this module both run on MeshLambertMaterial, which in three r128 does not upload `cameraPosition`; this module
  uses its own camera uniform. ground.js's distance fade in the terrain detail (`length(vGqW-cameraPosition)`) therefore reads
  the camera as the origin. Owner: ground.js.
- The cover texture marks whole 2 m cells; a cell touched by a path edge is drawn by the patch mesh even where it is plain grass.
  The patch reproduces the terrain colour there, so it does not show.
