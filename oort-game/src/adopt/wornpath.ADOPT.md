# wornpath.py: adoption note (worn paths that sink and pave)

Adopt file: `oort-game/src/adopt/wornpath.py`. build.py runs it after `footsink.py` (sorted order), and it needs footsink in the build.
It is listed in `src/adopt/HOLD.txt` until core takes it: remove the line to adopt.

Test, in a scratch copy of src (see src/adopt/README.md):

    OORT_ADOPT=./adopt python3 build.py
    node qa/check.js <built.html>
    OORT_HTML=<built.html> node qa/wornpath/wornpath-test.js       # 11 checks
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

## Round 2 (3 Dec): refinements and bridges
- **Soil lip.** A low 2 cm berm of pushed-out soil along each rut edge, so the edge reads as dug, not painted.
- **Cart ruts.** Traffic from carts and mounts (`a.cart||a.mounted||a.mount`) is counted per edge (`ct`); busy cart edges get
  two wheel grooves about 0.9 m apart in the rut floor.
- **Soil colour.** Low-frequency world-space variation from warm brown to grey loam, so long paths are not one flat colour.
- **Weather.** Rain (`OORT.weather.wet`) darkens earth and gravel and fills the deepest parts of ruts with patchy puddles
  that have a bright rim. Snow (`SZ.u.snow`) settles in hollows first; trodden and paved lines stay as grey compacted snow
  with mud showing through.
- **Regrowth.** Each edge remembers its peak wear (`pk`, slow decay). When traffic drops, grass and moss come back over the old
  rut, with tufts and a few wild flowers; the shallow trough stays as a faint line. It reopens if people use it again.
- **Paved roads.** Tier 3 has a slight crown (1.4 cm), kerb stones raised 2 cm along the edges, and moss in some outer joints.
- **LOD.** Each patch has a half-resolution index used beyond 70 m. Stones within 78 m, tufts and pebbles within 56 m.

### Bridge to path connectors
Where a path meets a bridge end, the rut eases up into a landing apron at deck height, with a stone abutment and worn
threshold slabs (stone bridges) or a timber sleeper and posts (timber), and the path continues with no gap or step.
- Public hook for any present or future bridge: `WPbridge({id, x, z, y, dx, dz, w, kind})`. `x,z` is the deck end, `y` the
  deck top, `dx,dz` points away from the deck onto land, `w` the half width, `kind` `'stone'|'timber'|'hl'`. Calling it again
  with the same id moves it. It is picked up within 4 s (or at once via `__wornpath.flush()`).
- Found automatically every 4 s: `WG.bridges` ends, uwlinks/uwconn deck ends and stair feet in `UPW.conns`.
- hill.js bridges call the hook from `hlBridge` (one rep, below) with kind `'hl'`: threshold stones only, no apron, since those
  decks already meet the ground.

### Extra anchor (round 2)
- hill.js: `for(let k=0;k<=n;k++){const s=S[b.a+k],t=k/n;T.push({x:s.x,z:s.z,nx:s.nx,nz:s.nz,y:deck(t)})}`

### Round 2 cost (swiftshader)
- Chunk rebuild mean 3.3 ms, max 11.5 ms in the test; review strip 79k triangles, 31 meshes. Sim step unchanged in kind
  (one counter per cell step; pave scan every 0.5 s).

## Round 3 (3 Dec): walkers prefer paths
Forest: walkers prefer existing paths with some variance, and stick to them more as the tier rises; on dirt they can still
deviate. On a paved road they follow it to about where their goal lies off to the side and then leave it (any angle).
- Only townsperson and player routes (`route()`, the calls that carry an agent) are affected. Seeding, builders and quest arrows
  keep the old ground table, so existing layouts and tests do not move.
- Each route gets a path tolerance `tau` in [0,1]: 60% fixed per person (`npcSeed` hash) and 40% per trip (destination cell and
  day hash). No new random stream and no wobble while walking; variance comes from who walks and where to.
- Cost of a path cell of tier t is `GND[0]*(1-S[t]*(1-V[t]*tau))`, with `S=[0,.7,.72,.75]`, `V=[0,.55,.35,.1]` (retuned after Forest worried about stray cow paths): dirt still pulls hard
  (about one in ten cuts across the grass), gravel pulls most people, cobbles pull everyone. A mild extra cost (`diag`=.2)
  on diagonal steps between road and non-road makes walkers join and leave a road cleanly instead of sawtoothing.
- Tuning: `__wppref.cfg` (S, V, trip, diag). Probe `qa/wornpath/pref-probe.js` (share of route on the road per tier) and
  `pref-trace.js` (draws 8 walkers' routes per tier into a png). In a 24 m detour test the share of walkers who stay on the road
  was dirt 71% of the route on the road with about one walker in eight cutting across, gravel 95%, cobbles 100%; the straight-line route used 8%.
- Extra anchors: `function route(a,tx,tz,ty){RB=`, `RB=0;PATHW.dual(`, `const pwk=PATHW.cfg.kappa,pwm=PATHW.mu,pwt=PATHW.cfg.turn;`,
  `gc=GND[lvA[c]]`, `(GND[lvA[n]]+gc)`, `const dh=Math.abs(hg[n]-hc),L=PQ_L[d],tr=tread[n]/140,`, `ng=g+(dh>2.3?280+L:L*(GNDw[lvA[n]]+gc)`
  (the last relies on the two before it having run first).

## Round 3b (3 Dec): slower paving, and wear in the town square
- **Paving pace** (Forest: "paving may be happening too fast"). The pave queue in paths.js asked for gravel at tread 40 held 3
  dawns and cobbles at tread 140 held 5. Now gravel needs tread 90 held 6 dawns and cobbles tread 260 held 9 (the hold counter
  caps at 9). Knobs: `window.__wppave = {g, c, hg, hc}`. Start-of-game seeding of old streets (`pvSeed`) is unchanged. In a 20-day
  probe (qa/wornpath/pace-probe.js) gravel cells were 143 against 214 before and cobbles 0 against 54.
- **Town square.** The plaza (radius 27 at 0,-66) is marked as reserved ground (`solid` bit 2, "nobody builds here"), and bit 1
  is blocked. wornpath and the paver queue tested `solid[c]` as a whole, so nothing was ever worn or paved there. They now test
  `solid[c]&1`, so people wear and pave the square like anywhere else, except under the central basin (blocked).
- Extra anchors: `const want=l<=1&&t>=40?2:l===2&&t>=140?3:0;`, `pvHold[c]>=(want===2?3:5)`, `if(want&&!solid[c]){pvHold[c]`.
- Tests: `wornpath-test.js` now 11 checks (WP11: plaza cells are covered by the rut mesh).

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
