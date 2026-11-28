# dockhoist: adoption note (redo the lift in the docks, 27 Nov 2026)

Forest: "redo the lift in the docks". Files: modules/dockhoist.js (game code, names DH, dh*), modules/dockhoist.py (build hook), modules/dockhoist.test.js, qa/dockhoist-ride.js, shots/dockhoist/ (before_* and after_*). Private build only.

## What was wrong with the old Cliff Hoist (cliffhoist.js)
Audit shots shots/dockhoist/before_*.png. Flat brown boxes with no texture; a bare four-post frame with no bracing; a platform with a rail across the jetty entrance and nothing at the exit; constant speed with hard starts and stops; ropes to nowhere (the drum on top did all the work); baskets that were pure decoration; no gates, so the shaft was open at both ends; no call point for a car that was away; no person running it; landing slabs were bare cream boxes. The posts also stood on the jetty walkway.

## What it is now
- Counterweighted car: four braced guide posts (X braces, iron caps), headframe with two spoked sheaves, double rope over them to a stone counterweight that runs the opposite way on its own rails (cw y = -8.6 minus car y, so it is always opposite), a gabled slate roof, a hanging lantern and call bell on the car, a lever inside.
- Motion: ramps at 1 m/s2, top speed 2.4 m/s, brakes into the stop, small settle bounce; 11 m takes about 9 s. Sheaves turn with the car, the lever and the liftman's arm move.
- Fold-down gates at both car ends. Closed while moving; only the end at the car's floor is open (lies flat onto the jetty or landing). Closed gates are a null strip in the walk surface, so a rider cannot step off a moving car and nobody walks into the open shaft. A barrier chain shows at the jetty end and the landing end when the car is away.
- Surfaces (dhGround, chained into ground()): jetty x 9.45..12.55 z -1.4..5 y 0; car x 9.8..12.2 z 5..7.4 at car y; foot landing x 9.4..12.6 z 7.4..14 y -11; catwalk x 7..9.4 z 10..12 y -11 (same footprints the shantytown and Quay links use).
- Controls: E on the jetty or landing walks you in (0.8 s) and starts the ride; E where the car is away calls it (bell); the lever inside sends it to the other end; calls made while it moves are queued.
- Liftman 06 to 19 h at the lever stand on the jetty (talk act). The Quay haul cycle: while FI.quay stands and no one rides, the car goes down empty after 14 s and back with 2..4 baskets after 12 s; DH.hauled counts baskets, hook DH.hook.onHaul(n) and DH.hook.onRide(from,to) are for the economy or ledger. No saved state.
- Foot landing rebuilt: planked deck over piles, rails, lamps, bell post, fish boxes, bollards.
- Planks are one 128 px canvas texture, no files. 268 meshes, no lights, no shadows.

## Wire (all in dockhoist.py, exec it right AFTER cliffhoist.py)
Add to src/build.py after the cliffhoist line:
`exec(open('/mnt/project-files/oort-game/modules/dockhoist.py',encoding='utf8').read())`
It inlines dockhoist.js before OORT.init (after fishing.js: needs FI, fiHour, tone, AC, acts, PL, scene, THREE), calls dhInit() after OORT.init, dhFrame(dt) after chFrame(dt), and chains dhGround after chGround. Three rep() lines, each matches once. Verified with the full current build.

## cliffhoist.js changed
It no longer draws the hoist (old posts, jetty, landing and acts are gone). It keeps the daily stair walkers (CSW) and a compat facade `CH` with the API hoistcarry.js already uses: CH.y, CH.goal= (-11 or 0 sends the lift), CH.atEnd(end), CH.onPlat(), CH.step(dt), CH.cargo (baskets on the car), CH.real and CH.sim. With CH.real set (hoistcarry) the decorative haul cycle is off and dhFrame stops ticking the lift itself, because hoistcarry steps it in sim time. cliffhoist.py is unchanged. cliffhoist.ADOPT.md describes the old hoist: this note replaces that section.

## Tests
`node modules/dockhoist.test.js` (31 checks: surfaces, gates, speed and acceleration limits, queued calls, walk-in, rider follows floor, liftman hours, quay haul, CH facade). Browser: `OORT_HTML=<built html> node qa/dockhoist-ride.js` (11 checks with real keys: jetty, E, ride, cannot walk off, walk off at the bottom, call and ride back, no page errors). Both pass on the full build.

## Not done
- NPCs other than hoistcarry's fishers do not use the lift (astar ignores ground() on z>0). The ride API for people is the CH facade.
- No fare (DH.fare was left out on purpose, see the decision card).
- No night glow halo on the lamps, no sound beyond a bell and clank through tone().
