/*
 * Kingdom of Oort · The player's house                    oort-house.js  v1.0
 * ---------------------------------------------------------------------------
 * A self-contained Three.js (r128, global THREE) module that builds the
 * player's house: exterior, interior, procedural painted materials, lights
 * and the 13 interactables from the Game Bible page "Interactions: Player
 * House", including the divining pool and its four flow visions.
 * Style follows the Figma board: Moon Limestone ashlar, round arches,
 * verdigris tiles, brass trim, indigo textiles, a star-painted bath vault.
 *
 * Nothing here touches the game's own globals. It needs only THREE and a
 * scene. All textures are painted on canvases at start-up (about 0.5 s).
 *
 * USAGE
 *   const house = OortHouse.create(THREE, scene, {
 *     renderer: R,                 // optional: enables brass/glass reflections
 *     origin: {x:10, y:0, z:-16},  // world centre of the footprint (default = live game)
 *     rotationY: 0,                // door faces +z when 0 (towards the cliff edge)
 *     hooks: {...}                 // see HOOKS
 *   });
 *   acts.push(...house.actions);   // game format: {x, z, r, lab(), fn()} in world space;
 *                                  // fn() returns the text to show, like the old acts
 *   blk.push(...house.colliders);  // {x0,x1,z0,z1,off} world-space rectangles;
 *                                  // the front door rectangle toggles .off itself
 *   homeL.push(...house.lights);   // PointLights, hide them when the player is far away
 *   // each frame, after picking `cur`:
 *   house.update(dt, {night, dayF, flow, player: PL, focused: cur});
 *
 * STATE passed to update (all optional)
 *   night   0..1    how dark it is (game's `night`)
 *   dayF    0..1    time of day (game's `dayF`); picks dawn / day / night text
 *   flow    0..1    river flow for the divining pool (else hooks.getFlow())
 *   player  {x,y,z} for ambient subtitles while inside
 *   focused the action object under the player's prompt (game's `cur`) to glow
 *   rain, storm     booleans that unlock the rain and wind subtitles
 *
 * HOOKS (all optional)
 *   getFlow()            -> 0..1 river flow (used when state.flow is absent)
 *   poolExtra()          -> string appended to a pool reading (rivers, next site...)
 *   sleep()              -> string|void; the bed calls it at night to pass time
 *   onUse(id)            -> string|void appended to any item's text (wardrobe garb...)
 *   tone(freq,dur,vol,delay) -> plays a note; the game's tone() fits
 *   subtitle(text)       -> ambient sound captions while the player is inside
 *   extras: {ledger, orrery, telescope, chimes, chest, mirror, stones, cards}
 *     each {label, fn}; adds an action on that prop so the old house's
 *     features (ledger of works, chimes, comet shards...) keep working.
 *
 * RETURNS { group, actions, colliders, lights, update, setCutaway, inside,
 *           doorstep, ids, text, dispose }
 */
(function (global) {
'use strict';
const PI = Math.PI, TAU = PI * 2;

/* ------------------------------------------------------------------ text */
// Copied from the Notion Game Bible, "Interactions: Player House" (26 Nov 2026).
const TEXT = {
 HALL_01: { prompt: 'Read the ledger' },
 HALL_02: { prompt: 'Read the petition board' },
 HALL_04: { prompt: 'Speak to your secretary', promptEmpty: "Look over the secretary's desk", empty: 'The secretary has gone home for the night: the quill is capped and the ledger squared to the edge of the desk.' },
 HALL_05: { prompt: 'Look up the loft stair' },
 HALL_06: { prompt: 'Ring the hall bell' },
 HALL_07: { prompt: 'Turn the hall sign' },
 HOUSE_01: { prompt: 'Open door',
  dawn: 'Home, as much as anywhere on a cliff. The bolt is cold with dew.',
  day: 'Home, as much as anywhere on a cliff. Bread smell drifts out past the rope.',
  night: 'Home, as much as anywhere on a cliff. Someone has left a bowl of water on the sill.',
  rare: 'Behind the door, the river has already drawn the shape of your hand.' },
 HOUSE_02: { prompt: 'Warm hands',
  dawn: 'You warm your hands. The stone remembers every fire. Ash lies grey and cool, waiting for bread.',
  day: 'You warm your hands. The stone remembers every fire. A kettle hums over the coals.',
  night: 'You warm your hands. The stone remembers every fire. Embers settle in the shape of a river.',
  rare: 'Some nights the stone is warm before any fire has been lit.' },
 HOUSE_03: { prompt: 'Lie down',
  dawn: 'Rest until dawn, or until the river wakes you. Grey light on the ceiling, a cup of cold water.',
  day: 'Too bright for sleep. The sheets smell of rope and river salt.',
  night: 'You sleep. Somewhere below, the water turns over once.',
  rare: 'Your name is written on the pillow in wet ink, and you do not remember writing it.' },
 HOUSE_04: { prompt: 'Sit and write',
  dawn: 'A blank page, an inkpot, a window on the gorge. The ink is still warm from the night.',
  day: 'The gorge glares at noon. Your pen scratches like a gull on stone.',
  night: 'Lamp oil, a dry nib, and the river below, reading itself aloud.',
  rare: 'The page is already full of your handwriting, written in a language you have not yet learned.' },
 HOUSE_05: { prompt: 'Read the Archive',
  dawn: 'Readings from the Archive, copied by someone with beautiful handwriting. The first page still smells of river damp.',
  day: 'Readings from the Archive, copied by someone with beautiful handwriting. Someone has underlined the word "rain" twice.',
  night: 'Readings from the Archive, copied by someone with beautiful handwriting. The lamp is lit, though no one is here to read.',
  rare: 'Tucked behind the spines is a reading dated next spring, in handwriting that looks like yours.' },
 HOUSE_06: { prompt: 'Sit at the table',
  dawn: "Bread, cheese, and a view of other people's roofs. The bread is still warm from the oven below.",
  day: "Bread, cheese, and a view of other people's roofs. Someone has left a cup of river water, still rippling.",
  night: "Bread, cheese, and a view of other people's roofs. Lamps go out one by one, and the table is set for four.",
  rare: 'Under the cheese board, a breadcrumb has been arranged to point toward the river.' },
 HOUSE_07: { prompt: 'Sit by window',
  dawn: 'The whole city, and all of it a little crooked. Mist lies on the river, pale as unrisen bread.',
  day: 'Gulls ride the wind past the washing lines. Still crooked, still yours to look at.',
  night: 'Lamps burn along the stone steps below. The river holds more of them than anyone lit.',
  rare: 'Some mornings the river below has already read your face and is waiting to tell you what it saw.' },
 HOUSE_08: { prompt: 'Open wardrobe',
  dawn: 'Class garb for every occasion, and one very sensible cloak. Wet wool smells of rope and river.',
  day: 'Hooks sway a little, as if someone just left. The cloak is always the one on top.',
  night: 'Something in the wardrobe is still warm. The grey cloak is damp at the hem.',
  rare: 'Behind the coats hangs a second cloak, folded wet, its hood still tilted toward the door.' },
 HOUSE_09: { prompt: 'Inspect lantern',
  dawn: 'The wick is still warm from the night. Enough to read the river by.',
  day: 'Soot on the glass. The keeper trims it at noon, before the bread.',
  night: 'Lit all night. Down the cliff, someone is always reading the river.',
  rare: "Under the soot, someone has etched the river's level for tomorrow, in small neat marks." },
 HOUSE_10: { prompt: 'Examine rug',
  dawn: 'Dew on the threads. The pattern has moved toward the door overnight.',
  day: 'Wet footprints cross the pattern. The river has already dried around them.',
  night: 'Dark wool, cool underfoot. The lines all point uphill tonight.',
  rare: 'Stitched into one corner is a figure standing in the water, its face turned toward your door.' },
 HOUSE_11: { prompt: 'Lower basket',
  dawn: 'Lowers a basket to the lower path. The rope is still wet with dew.',
  day: 'Basket goes down the cliff. Someone below has already left a loaf in it.',
  night: 'The rope creaks once in the dark. The basket is heavier than it was.',
  rare: 'The basket comes back up with a folded note in river-blue ink, and the handwriting is your own.' },
 HOUSE_12: { prompt: 'Wash hands',
  dawn: 'Cold, clear, and not yet read. Steam lifts off the surface like breath.',
  day: 'Cold water, clear as glass. Your face sits a little wobbly in it.',
  night: 'The basin is still. A candle floats in it, though no one lit one.',
  rare: 'Press a palm to the water and it pushes back, as if it read you first.' },
 HOUSE_13: { prompt: 'Read the pool',
  base: 'The water is Still, or Steady, or Swift, or Torrent. It tells you which, then it tells you why.',
  Still: 'The water lies flat as slate. Nothing in it moves, not even your face in the reflection. In the next room the bread goes soft on the sill, and still the pool does not stir. Stillness is not empty, it is held. Who in this house has stopped breathing long enough to hear it?',
  StillWeak: 'The water looks almost flat, though a leaf may have crossed it, or it may not.',
  Steady: 'The water runs, but only just, the way a rope pays out through a patient hand. Each ripple arrives on time and leaves on time. The stones at the bottom show through, the same at morning as at night. Steady water keeps its word. Count three ripples from the lip of the pool, and tell the water what you carried up the cliff.',
  SteadyWeak: 'The water seems to move evenly, though it may only be the light moving on it.',
  Swift: "The water runs quick and bright, like a hand pulling rope through a fist. It does not spill, but it does not wait either. Under the surface the stones of the old weir are still there, and the current leans around each one as if it knows their names. Someone upriver has dropped a loaf in, and you can watch it race the bridge and lose by a finger's width. Say aloud what you would carry across before the dark.",
  SwiftWeak: 'Something below is hurrying, though it may be the river and it may only be your own pulse.',
  Torrent: 'The water is not moving now, it is falling, pouring white over the lip of the old stone. You feel the roar in your teeth before you hear it. Someone has tied a rope to the iron ring on the bank, and the river is working the knots loose one by one. Below the bridge the bread-boats are turning back, and the bakers are shutting their shutters early. Stand back from the edge and count three breaths, then ask the roar what it is trying to wash away.',
  TorrentWeak: 'The water seems to be running hard somewhere below, though the sound may only be wind in the pipes.' },
 AMB: [
  { id: 'AMB_01', when: 'night', t: '[A floorboard creaks under no weight.]' },
  { id: 'AMB_02', when: 'any', t: '[The candle flame leans, then stands straight again.]' },
  { id: 'AMB_03', when: 'dusk', t: '[A bell rings far off, across the water.]' },
  { id: 'AMB_04', when: 'any', t: '[Under the floor, the river turns over in its sleep.]' },
  { id: 'AMB_05', when: 'storm', t: '[Wind worries the shutters, one latch at a time.]' },
  { id: 'AMB_06', when: 'night', t: '[A dog barks somewhere down the cliff, then stops.]' },
  { id: 'AMB_07', when: 'stair', t: '[Footsteps climb the stair. Yours, or almost yours.]' },
  { id: 'AMB_08', when: 'rain', t: '[A drip falls into the basin. Then another, slower.]' },
  { id: 'AMB_09', when: 'any', t: '[A tile settles in the roof with a small wooden sigh.]' },
  { id: 'AMB_10', when: 'late', t: '[Beneath the boards, something almost hums a word. Not quite yours.]' }]
};
// Sound captions shown before each item's line (the sounds-as-text layer).
const SFX = {
 HALL_01: '[The ledger page turns with a dry whisper.]', HALL_02: '[Pinned paper flutters on the board.]', HALL_04: '[The clerk\'s quill stops mid-line.]', HALL_06: '[The bell rings out over the roofs.]',
 HOUSE_01: '[The bolt slides back and the hinges sigh.]', HOUSE_01c: '[The door settles into its frame.]',
 HOUSE_02: '[The fire cracks and throws a spray of sparks.]',
 HOUSE_03: '[The rope bed creaks as it takes your weight.]',
 HOUSE_04: '[The quill scratches across the page.]',
 HOUSE_05: '[A spine creaks as a book slides from the shelf.]',
 HOUSE_06: '[A chair scrapes on the flagstones.]',
 HOUSE_07: '[The casement swings open. Wind, and gulls far off.]', HOUSE_07c: '[You latch the casement.]',
 HOUSE_08: '[The wardrobe doors swing wide on brass hinges.]', HOUSE_08c: '[The wardrobe doors click shut.]',
 HOUSE_09: '[The lantern sways and its chain ticks against the hook.]',
 HOUSE_10: '[Wool whispers under your fingers.]',
 HOUSE_11: '[The pulley squeals as the rope pays out.]',
 HOUSE_12: '[Water laps against the bowl.]',
 Still: '[Not a sound. The water holds its breath.]', Steady: '[A soft, even lapping, like counting.]',
 Swift: '[The spout chatters and the water hisses at the rim.]', Torrent: '[A roar fills the room. The lanterns shake on their hooks.]'
};
const STEPS = ['Still', 'Steady', 'Swift', 'Torrent'];
const FLOWC = [0x9fb8d8, 0x2fb5b0, 0x33c8e8, 0xeafbff];

/* --------------------------------------------------------------- helpers */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
// periodic value noise, so every painted texture tiles without seams
function pnoise(x, y, Px, Py, s) {
 const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
 const x0 = ((xi % Px) + Px) % Px, x1 = (x0 + 1) % Px, y0 = ((yi % Py) + Py) % Py, y1 = (y0 + 1) % Py;
 const a = hash2(x0, y0, s), b = hash2(x1, y0, s), c = hash2(x0, y1, s), d = hash2(x1, y1, s);
 return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(u, v, Pu, Pv, oct, s) { let sum = 0, amp = .5, nm = 0, pu = Pu, pv = Pv; for (let o = 0; o < oct; o++) { sum += amp * pnoise(u * pu, v * pv, pu, pv, s + o * 17); nm += amp; amp *= .5; pu *= 2; pv *= 2; } return sum / nm; }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function create(THREE, scene, opts) {
 opts = opts || {};
 const hooks = Object.assign({}, opts.hooks);
 const extras = hooks.extras || {};
 const O = Object.assign({ x: 10, y: 0, z: -16 }, opts.origin);
 const ROT = opts.rotationY || 0, CR = Math.cos(ROT), SR = Math.sin(ROT);
 const R = mulberry32(opts.seed || 20261126);
 const toW = (x, z) => ({ x: O.x + x * CR + z * SR, z: O.z - x * SR + z * CR });
 const renderer = opts.renderer || null;
 const ANISO = renderer && renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
 const disposables = [];

 const root = new THREE.Group(); root.name = 'OortHouse';
 root.position.set(O.x, O.y, O.z); root.rotation.y = ROT; scene.add(root);
 const roofG = new THREE.Group(); roofG.name = 'roof'; root.add(roofG);
 const ceilG = new THREE.Group(); ceilG.name = 'ceiling'; root.add(ceilG);

 /* ----------------------------------------------------- painted textures */
 function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
 function ctex(c, Su, Sv) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / Su, 1 / (Sv || Su)); t.anisotropy = ANISO; disposables.push(t); return t; }

 // Ashlar / flagstone painter: courses of bevelled blocks, painted top-left light
 function paintBlocks(o) {
  const N = o.px, S = o.S, ppm = N / S, rnd = mulberry32(o.seed);
  const c = canvas(N, N), g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
  const bc = canvas(N, N), bg = bc.getContext('2d'), bi = bg.createImageData(N, N), bd = bi.data;
  let ys = [0]; while (ys[ys.length - 1] < S) ys.push(ys[ys.length - 1] + o.rows[0] + rnd() * (o.rows[1] - o.rows[0]));
  const ky = S / ys[ys.length - 1]; ys = ys.map(v => v * ky);
  const rows = [];
  for (let i = 0; i < ys.length - 1; i++) {
   let xs = [0]; while (xs[xs.length - 1] < S) xs.push(xs[xs.length - 1] + o.wid[0] + rnd() * (o.wid[1] - o.wid[0]));
   const kx = S / xs[xs.length - 1]; xs = xs.map(v => v * kx);
   rows.push({ y0: ys[i], y1: ys[i + 1], xs, off: rnd() * S, t: xs.map(() => ({ v: (rnd() - .5) * o.vary, h: (rnd() - .5) * o.hue })) });
  }
  for (let py = 0; py < N; py++) {
   const y = (py + .5) / ppm; let ri = 0; while (ri < rows.length - 1 && y >= rows[ri].y1) ri++; const Rw = rows[ri];
   for (let px = 0; px < N; px++) {
    const x = ((px + .5) / ppm + Rw.off) % S; let k = 0; while (k < Rw.xs.length - 2 && x >= Rw.xs[k + 1]) k++;
    const dl = x - Rw.xs[k], dr = Rw.xs[k + 1] - x, dt = y - Rw.y0, db = Rw.y1 - y, e = Math.min(dl, dr, dt, db);
    const n = fbm(px / N, py / N, o.nf, o.nf, 3, o.seed), n2 = fbm(px / N, py / N, o.nf * 6, o.nf * 6, 2, o.seed + 5);
    const i4 = (py * N + px) * 4; let r, gg, b, h;
    if (e < o.seam) { const m = .86 + .24 * n2; r = o.mortar[0] * m; gg = o.mortar[1] * m; b = o.mortar[2] * m; h = 0; }
    else {
     const T = Rw.t[k], be = Math.min(1, (e - o.seam) / o.bevel); let s = 1 + T.v + (n - .5) * o.mottle + (n2 - .5) * .07;
     if (be < 1) s += (e === dt || e === dl) ? .08 * (1 - be) : -.17 * (1 - be);
     if (hash2(px, py, o.seed) < o.pits) s -= .2;
     r = o.base[0] * s * (1 + T.h); gg = o.base[1] * s; b = o.base[2] * s * (1 - T.h); h = (.5 + .5 * be) * (.75 + .25 * n2);
    }
    d[i4] = r; d[i4 + 1] = gg; d[i4 + 2] = b; d[i4 + 3] = 255; bd[i4] = bd[i4 + 1] = bd[i4 + 2] = h * 255; bd[i4 + 3] = 255;
   }
  }
  g.putImageData(im, 0, 0); bg.putImageData(bi, 0, 0);
  return { map: ctex(c, S), bump: ctex(bc, S) };
 }
 // Wood: grain runs along u. Boards: planks across v with butt joints.
 function paintWood(o) {
  const N = o.px, c = canvas(N, N), g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
  const bc = canvas(N, N), bg = bc.getContext('2d'), bi = bg.createImageData(N, N), bd = bi.data, rnd = mulberry32(o.seed);
  const np = o.planks || 1, joints = [], tones = [];
  for (let p = 0; p < np; p++) { joints.push([rnd(), rnd() < .6 ? rnd() : -9]); tones.push(1 + (rnd() - .5) * o.vary); }
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
   const u = px / N, v = py / N, p = Math.floor(v * np), lv = v * np - p;
   const w = fbm(u, v, 3, 3, 3, o.seed), st = fbm(u, v, 2, 90, 2, o.seed + 9);
   const ring = .5 + .5 * Math.sin(TAU * (v * o.rings + w * 2.4 + p * .37));
   let s = tones[p] * (.8 + .16 * (1 - ring * ring * ring) + (st - .5) * .32 + (w - .5) * .12), hgt = .6 + (st - .5) * .5 + ring * .12;
   if (hash2(px, py, o.seed) < .012 && ring > .55) s -= .14;
   if (np > 1) {
    const edge = Math.min(lv, 1 - lv) * o.S / np; let dj = 9; for (const j of joints[p]) if (j >= 0) { const dd = Math.abs(u - j); dj = Math.min(dj, Math.min(dd, 1 - dd) * o.S); }
    if (edge < .0035 || dj < .0025) { s *= .32; hgt = 0; } else if (edge < .012) { s *= .86 + .14 * edge / .012; hgt *= .7; }
    if (dj < .06 && dj > .03 && Math.abs(lv - .5) > .25 && Math.abs(lv - .5) < .33) { s *= .45; }
   }
   const i4 = (py * N + px) * 4; d[i4] = o.base[0] * s; d[i4 + 1] = o.base[1] * s; d[i4 + 2] = o.base[2] * s; d[i4 + 3] = 255;
   bd[i4] = bd[i4 + 1] = bd[i4 + 2] = clamp(hgt, 0, 1) * 255; bd[i4 + 3] = 255;
  }
  g.putImageData(im, 0, 0); bg.putImageData(bi, 0, 0);
  return { map: ctex(c, o.S), bump: ctex(bc, o.S), canvas: c, bumpCanvas: bc };
 }
 // Verdigris roof tiles: one course, five barrel tiles across 1.2 m
 function paintRoof() {
  const W = 512, H = 128, c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, n = 5, tw = W / n, rnd = mulberry32(5);
  const tone = []; for (let i = 0; i < n; i++) tone.push([.9 + rnd() * .2, (rnd() - .5) * .12]);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
   const i = Math.floor(px / tw), lx = (px % tw) / tw, ly = py / H, cx = Math.abs(lx - .5) * 2;
   const bottom = 1 - .26 * Math.pow(cx, 2.6), inT = ly < bottom && cx < .95;
   const nz = fbm(px / W, py / H, 12, 3, 3, 7), i4 = (py * W + px) * 4;
   if (!inT) { d[i4] = 22; d[i4 + 1] = 48; d[i4 + 2] = 46; }
   else {
    let s = tone[i][0] * (.7 + .3 * Math.sin(PI * lx)) + (nz - .5) * .25 + .14 * smooth(.62, 1, ly / bottom) - .3 * (1 - smooth(0, .3, ly));
    const pat = smooth(.55, .8, fbm(px / W, py / H, 20, 5, 2, 9)) * .35;
    d[i4] = (72 + 80 * pat) * s * (1 + tone[i][1]); d[i4 + 1] = (150 + 60 * pat) * s; d[i4 + 2] = (134 + 50 * pat) * s * (1 - tone[i][1]);
   }
   d[i4 + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = ctex(c, 1.2, 1); return t;
 }
 function eye(g, cx, cy, k) {
  g.strokeStyle = '#c79a4b'; g.lineWidth = 2 * k; for (const a of [-.42, .42]) { g.beginPath(); g.ellipse(cx, cy, 108 * k, 60 * k, a, 0, 7); g.stroke(); }
  g.lineWidth = 7 * k; g.fillStyle = '#1b2250'; g.beginPath(); g.moveTo(cx - 92 * k, cy); g.quadraticCurveTo(cx, cy - 76 * k, cx + 92 * k, cy); g.quadraticCurveTo(cx, cy + 76 * k, cx - 92 * k, cy); g.fill(); g.stroke();
  g.fillStyle = '#eafbff'; g.beginPath(); g.moveTo(cx + 12 * k, cy - 22 * k); g.quadraticCurveTo(cx + 62 * k, cy - 58 * k, cx + 88 * k, cy - 72 * k); g.quadraticCurveTo(cx + 54 * k, cy - 30 * k, cx + 24 * k, cy - 4 * k); g.fill();
  g.fillStyle = '#33c8e8'; g.beginPath(); g.arc(cx, cy, 24 * k, 0, 7); g.fill(); g.fillStyle = '#eafbff'; g.beginPath(); g.arc(cx, cy, 10 * k, 0, 7); g.fill();
 }
 function star(g, cx, cy, r1, r2, n, rot) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + i * PI / n; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); }
 function speckle(g, W, H, n, a) { for (let k = 0; k < n; k++) { g.fillStyle = k & 1 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * .7})`; g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5); } }
 function paintBath() {
  const N = 512, c = canvas(N, N), g = c.getContext('2d'), bc = canvas(N, N), bg = bc.getContext('2d'), t = N / 4;
  g.fillStyle = '#d6ccb6'; g.fillRect(0, 0, N, N); bg.fillStyle = '#000'; bg.fillRect(0, 0, N, N);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
   const x = i * t, y = j * t, gr = g.createRadialGradient(x + t * .4, y + t * .35, 4, x + t / 2, y + t / 2, t * .75);
   gr.addColorStop(0, '#3b5bb6'); gr.addColorStop(.7, '#24368a'); gr.addColorStop(1, '#18245f'); g.fillStyle = gr; g.fillRect(x + 3, y + 3, t - 6, t - 6);
   const cx = x + t / 2, cy = y + t / 2;
   if ((i + j) % 2 === 0) { g.strokeStyle = '#d2a453'; g.lineWidth = 4; star(g, cx, cy, t * .36, t * .16, 8, 0); g.stroke(); g.fillStyle = '#e8c070'; g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill(); }
   else { g.strokeStyle = '#7f9be0'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { const a = k * PI / 2; g.beginPath(); g.arc(cx + Math.cos(a) * t * .17, cy + Math.sin(a) * t * .17, t * .15, 0, 7); g.stroke(); } }
   g.strokeStyle = 'rgba(210,164,83,.55)'; g.lineWidth = 2; g.strokeRect(x + 9, y + 9, t - 18, t - 18);
   g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 6, y + 6, t - 12, 10);
   const bgr = bg.createLinearGradient(x, y, x + t, y + t); bgr.addColorStop(0, '#d8d8d8'); bgr.addColorStop(1, '#bbb'); bg.fillStyle = bgr; bg.fillRect(x + 3, y + 3, t - 6, t - 6);
  }
  speckle(g, N, N, 6000, .05);
  return { map: ctex(c, .8), bump: ctex(bc, .8) };
 }
 function paintStars(w, h) {
  const c = canvas(w, h), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#22306e'); gr.addColorStop(1, '#121a48'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(199,154,75,.55)'; g.lineWidth = 2;
  for (const f of [.25, .5, .75]) { g.beginPath(); g.moveTo(0, h * f); g.lineTo(w, h * f); g.stroke(); }
  for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(k * w / 12, 0); g.lineTo(k * w / 12, h); g.stroke(); }
  const rnd = mulberry32(3);
  for (let k = 0; k < 1300; k++) { const x = rnd() * w, y = rnd() * h, r = rnd() < .04 ? 2.6 : .5 + rnd() * 1.3; g.fillStyle = `rgba(${220 + rnd() * 35},${225 + rnd() * 30},255,${.5 + rnd() * .5})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (r > 2) { g.strokeStyle = 'rgba(234,251,255,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.moveTo(x, y - 9); g.lineTo(x, y + 9); g.stroke(); } }
  g.strokeStyle = 'rgba(232,192,112,.7)'; g.lineWidth = 1.4;
  for (let k = 0; k < 14; k++) { let x = rnd() * w, y = rnd() * h * .9; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (rnd() - .5) * 90; y += (rnd() - .5) * 60; g.lineTo(x, y); } g.stroke(); }
  return c;
 }
 function paintRug() {
  const N = 1024, c = canvas(N, N), g = c.getContext('2d'), C = N / 2;
  g.save(); g.beginPath(); g.arc(C, C, 500, 0, 7); g.clip();
  g.fillStyle = '#1f2a66'; g.fillRect(0, 0, N, N);
  for (let k = 0; k < 26000; k++) { g.fillStyle = k & 1 ? 'rgba(10,14,40,.16)' : 'rgba(80,100,180,.10)'; g.fillRect(Math.random() * N, Math.random() * N, 2, 1); }
  g.fillStyle = '#8f4330'; g.beginPath(); g.arc(C, C, 500, 0, 7); g.arc(C, C, 452, 0, 7, true); g.fill();
  g.fillStyle = '#d7a14e'; for (let k = 0; k < 64; k++) { const a = k / 64 * TAU; star(g, C + Math.cos(a) * 476, C + Math.sin(a) * 476, 12, 5, 4, a); g.fill(); }
  g.strokeStyle = '#d7a14e'; g.lineWidth = 5; for (const r of [452, 440, 260, 130]) { g.beginPath(); g.arc(C, C, r, 0, 7); g.stroke(); }
  g.lineWidth = 2; for (let k = 0; k < 32; k++) { const a = k / 32 * TAU, r0 = k % 4 ? 410 : 380; g.beginPath(); g.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); g.lineTo(C + Math.cos(a) * 440, C + Math.sin(a) * 440); g.stroke(); }
  g.fillStyle = '#d7a14e'; star(g, C, C, 125, 28, 8, -PI / 2); g.fill(); g.fillStyle = '#efc777'; star(g, C, C, 80, 18, 4, -PI / 2); g.fill();
  g.fillStyle = '#1f2a66'; g.beginPath(); g.arc(C, C, 20, 0, 7); g.fill(); g.fillStyle = '#33c8e8'; g.beginPath(); g.arc(C, C, 11, 0, 7); g.fill();
  g.restore();
  g.strokeStyle = '#e9dcc0'; g.lineWidth = 2; for (let k = 0; k < 220; k++) { const a = k / 220 * TAU; g.beginPath(); g.moveTo(C + Math.cos(a) * 498, C + Math.sin(a) * 498); g.lineTo(C + Math.cos(a) * 511, C + Math.sin(a) * 511); g.stroke(); }
  const t = ctex(c, 1, 1); return t;
 }
 function paintRugTop() {
  const N = 1024, c = canvas(N, N), g = c.getContext('2d'), C = N / 2, rnd = mulberry32(44);
  g.strokeStyle = 'rgba(233,220,192,.8)'; g.fillStyle = '#eadfc4'; g.lineWidth = 2.5;
  for (let k = 0; k < 9; k++) { const a0 = k / 9 * TAU + rnd() * .3, pts = []; for (let s = 0; s < 4; s++) { const a = a0 + s * .13 + rnd() * .08, r = 280 + rnd() * 140; pts.push([C + Math.cos(a) * r, C + Math.sin(a) * r]); }
   g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); for (const p of pts) { g.beginPath(); g.arc(p[0], p[1], 6, 0, 7); g.fill(); } }
  g.strokeStyle = 'rgba(51,200,232,.85)'; g.lineWidth = 6; g.beginPath();
  for (let s = 0; s <= 80; s++) { const a = s / 80 * TAU, r = 196 + Math.sin(a * 5) * 26; g[s ? 'lineTo' : 'moveTo'](C + Math.cos(a) * r, C + Math.sin(a) * r); } g.stroke();
  g.fillStyle = '#eafbff'; g.beginPath(); g.arc(C + 330, C - 140, 14, 0, 7); g.fill(); g.strokeStyle = 'rgba(234,251,255,.7)'; g.lineWidth = 7; g.beginPath(); g.moveTo(C + 330, C - 140); g.lineTo(C + 250, C - 60); g.stroke();
  // the stitched figure in the water (HOUSE_10 rare line)
  g.fillStyle = '#eadfc4'; g.beginPath(); g.arc(C - 300, C + 240, 9, 0, 7); g.fill(); g.fillRect(C - 304, C + 249, 8, 26);
  g.strokeStyle = 'rgba(51,200,232,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(C - 325, C + 272); g.quadraticCurveTo(C - 300, C + 262, C - 275, C + 272); g.stroke();
  return ctex(c, 1, 1);
 }
 function paintQuilt() {
  const N = 512, c = canvas(N, N), g = c.getContext('2d'); g.fillStyle = '#25337a'; g.fillRect(0, 0, N, N); speckle(g, N, N, 12000, .06);
  for (let k = -8; k < 16; k++) for (const s of [1, -1]) {
   g.strokeStyle = 'rgba(8,12,40,.55)'; g.lineWidth = 6; g.beginPath(); g.moveTo(k * 64, s > 0 ? 0 : N); g.lineTo(k * 64 + N, s > 0 ? N : 0); g.stroke();
   g.strokeStyle = 'rgba(214,170,92,.85)'; g.lineWidth = 1.5; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(k * 64, s > 0 ? 0 : N); g.lineTo(k * 64 + N, s > 0 ? N : 0); g.stroke(); g.setLineDash([]);
  }
  g.fillStyle = '#d6aa5c'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { star(g, i * 64 + 32, j * 64, 9, 3.5, 4, 0); g.fill(); }
  const gr = g.createLinearGradient(0, 0, N, N); gr.addColorStop(0, 'rgba(255,255,255,.06)'); gr.addColorStop(1, 'rgba(0,0,0,.08)'); g.fillStyle = gr; g.fillRect(0, 0, N, N);
  return ctex(c, .8);
 }
 function paintWeave() { const N = 128, c = canvas(N, N), g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const w = ((x >> 1) % 2) ^ ((y >> 1) % 2), v = 205 + w * 30 + (hash2(x, y, 3) - .5) * 30, i = (y * N + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  g.putImageData(im, 0, 0); return ctex(c, .12); }
 function paintTapestry() {
  const c = canvas(256, 512), g = c.getContext('2d'); g.fillStyle = '#1e2766'; g.fillRect(0, 0, 256, 512); speckle(g, 256, 512, 5000, .07);
  g.strokeStyle = '#c79a4b'; g.lineWidth = 8; g.strokeRect(10, 10, 236, 492); g.lineWidth = 2; g.strokeRect(24, 24, 208, 464);
  eye(g, 128, 150, .82);
  g.strokeStyle = '#eafbff'; g.lineWidth = 3; g.beginPath(); g.moveTo(70, 380); g.quadraticCurveTo(130, 300, 200, 270); g.stroke(); g.fillStyle = '#eafbff'; g.beginPath(); g.arc(200, 270, 9, 0, 7); g.fill();
  g.fillStyle = '#d7a14e'; for (const p of [[60, 300], [90, 420], [170, 400], [200, 460], [120, 470], [50, 450]]) { star(g, p[0], p[1], 7, 2.5, 4, 0); g.fill(); }
  return ctex(c, 1, 1);
 }
 function paintLead() {
  const N = 256, c = canvas(N, N), g = c.getContext('2d'), s = 64, rnd = mulberry32(9);
  for (let i = -1; i <= 4; i++) for (let j = -1; j <= 4; j++) { const cx = i * s + (j % 2 ? s / 2 : 0), cy = j * s / 2 * 2 / 2 + j * s / 2;
   g.fillStyle = `rgba(${200 + rnd() * 40},${214 + rnd() * 30},${226 + rnd() * 25},${.26 + rnd() * .14})`;
   g.beginPath(); g.moveTo(cx, cy - s / 2); g.lineTo(cx + s / 2, cy); g.lineTo(cx, cy + s / 2); g.lineTo(cx - s / 2, cy); g.closePath(); g.fill(); }
  g.strokeStyle = 'rgba(46,42,38,1)'; g.lineWidth = 5;
  for (let k = -4; k <= 8; k++) { g.beginPath(); g.moveTo(k * s, 0); g.lineTo(k * s + N, N); g.stroke(); g.beginPath(); g.moveTo(k * s, N); g.lineTo(k * s + N, 0); g.stroke(); }
  return ctex(c, .45);
 }
 function paintFlame() { const c = canvas(64, 128), g = c.getContext('2d'), im = g.createImageData(64, 128), d = im.data;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const dx = (x - 32) / 24, dy = (y - 88) / (y < 88 ? 82 : 34), r = Math.sqrt(dx * dx + dy * dy), v = clamp(1 - r, 0, 1), i = (y * 64 + x) * 4;
   d[i] = 255; d[i + 1] = 120 + 135 * Math.pow(v, .6); d[i + 2] = 40 + 200 * Math.pow(v, 3); d[i + 3] = 255 * Math.pow(v, 1.4); }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); disposables.push(t); return t; }
 function paintRadial(stops) { const c = canvas(64, 64), g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(s => r.addColorStop(s[0], s[1])); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); disposables.push(t); return t; }
 function paintPierced() { const c = canvas(256, 128), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#000';
  for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { const x = i * 21.3 + (j % 2 ? 10 : 0) + 5, y = j * 22 + 20; star(g, x, y, 7, 3, 4, PI / 4); g.fill(); }
  const t = new THREE.CanvasTexture(c); disposables.push(t); return t; }
 const paper = (function () { const c = canvas(256, 320), g = c.getContext('2d'); g.fillStyle = '#efe5cc'; g.fillRect(0, 0, 256, 320); speckle(g, 256, 320, 2500, .04);
  g.strokeStyle = 'rgba(120,140,190,.25)'; g.lineWidth = 1; for (let y = 40; y < 310; y += 22) { g.beginPath(); g.moveTo(16, y); g.lineTo(240, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); disposables.push(t); let line = 0;
  return { tex: t, write() { if (line > 11) { g.fillStyle = '#efe5cc'; g.fillRect(0, 0, 256, 320); g.strokeStyle = 'rgba(120,140,190,.25)'; for (let y = 40; y < 310; y += 22) { g.beginPath(); g.moveTo(16, y); g.lineTo(240, y); g.stroke(); } line = 0; }
    const y = 36 + line * 22; g.strokeStyle = '#1e1b30'; g.lineWidth = 1.6; g.beginPath(); let x = 20 + (line ? 0 : 20); g.moveTo(x, y);
    while (x < 230 - Math.random() * 40) { const w = 4 + Math.random() * 6; g.bezierCurveTo(x + w * .3, y - 7 * Math.random(), x + w * .6, y + 4, x + w, y - 1); x += w; if (Math.random() < .14) { x += 6; g.moveTo(x, y); } }
    g.stroke(); line++; t.needsUpdate = true; } };
 })();

 const tLime = paintBlocks({ px: 1024, S: 3, rows: [.36, .52], wid: [.55, 1.2], base: [222, 212, 192], vary: .1, hue: .035, mortar: [190, 180, 160], seam: .011, bevel: .035, nf: 6, mottle: .14, pits: .0012, seed: 11 });
 const tFlag = paintBlocks({ px: 512, S: 3, rows: [.55, .85], wid: [.55, .95], base: [178, 166, 146], vary: .13, hue: .05, mortar: [112, 102, 88], seam: .009, bevel: .02, nf: 5, mottle: .18, pits: .003, seed: 23 });
 const tSlate = paintBlocks({ px: 512, S: 2, rows: [.22, .32], wid: [.35, .7], base: [140, 133, 158], vary: .16, hue: .03, mortar: [92, 88, 104], seam: .01, bevel: .02, nf: 6, mottle: .2, pits: .004, seed: 31 });
 const tWood = paintWood({ px: 512, S: 1, rings: 26, base: [104, 68, 44], vary: 0, seed: 4 });
 const tBoards = paintWood({ px: 512, S: 2, planks: 11, rings: 33, base: [150, 106, 66], vary: .16, seed: 8 });
 const tRoof = paintRoof(), tBath = paintBath(), tRug = paintRug(), tRugTop = paintRugTop(), tQuilt = paintQuilt(), tWeave = paintWeave(), tTap = paintTapestry(), tLead = paintLead();
 const starC = paintStars(1024, 512), tStarsDome = (() => { const t = new THREE.CanvasTexture(starC); disposables.push(t); return t; })(), tStarsFlat = ctex(starC, 4, 2);
 const tFlame = paintFlame(), tHalo = paintRadial([[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]);
 const tBlob = paintRadial([[0, 'rgba(0,0,0,.62)'], [.55, 'rgba(0,0,0,.32)'], [1, 'rgba(0,0,0,0)']]), tPierced = paintPierced();
 // vertical-grain copy of the boards for the door and wardrobe panels
 const tBoardsV = tBoards.map.clone(); tBoardsV.needsUpdate = true; tBoardsV.rotation = PI / 2; disposables.push(tBoardsV);

 /* ------------------------------------------------------------- env map */
 let ENV = null;
 if (renderer && THREE.PMREMGenerator) {
  try {
   const es = new THREE.Scene(), sm = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){vec3 d=normalize(p);float h=d.y;vec3 c=mix(vec3(.09,.07,.06),vec3(.5,.42,.33),smoothstep(-.35,.15,h));c=mix(c,vec3(.62,.7,.9),smoothstep(.15,.9,h));c+=vec3(1.,.72,.42)*pow(max(0.,dot(d,normalize(vec3(-.7,.05,.3)))),10.)*2.2;c+=vec3(.6,.85,1.)*pow(max(0.,dot(d,normalize(vec3(.5,.4,-.6)))),16.)*1.6;gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' });
   es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), sm));
   const pm = new THREE.PMREMGenerator(renderer); ENV = pm.fromScene(es, .02).texture; pm.dispose(); sm.dispose(); disposables.push(ENV);
  } catch (e) { ENV = null; }
 }

 /* ----------------------------------------------------------- materials */
 const mats = [];
 function std(p) { for (const k in p) if (p[k] === undefined) delete p[k]; if (p.metalness > .3 && !ENV) { p.metalness = .3; p.roughness = Math.max(p.roughness || .5, .45); } if (!ENV) delete p.envMap; else if (p.envMap === true) p.envMap = ENV; const m = new THREE.MeshStandardMaterial(p); mats.push(m); return m; }
 const plainCache = {};
 const plain = (hex, r = .8, m = 0, extra) => { const k = hex + '|' + r + '|' + m; return plainCache[k] || (plainCache[k] = std(Object.assign({ color: hex, roughness: r, metalness: m, envMap: m > .2 ? true : undefined }, extra))); };
 const M = {
  lime: std({ map: tLime.map, bumpMap: tLime.bump, bumpScale: .035, roughness: .9 }),
  flag: std({ map: tFlag.map, bumpMap: tFlag.bump, bumpScale: .025, roughness: .8, envMap: true, envMapIntensity: .08 }),
  slate: std({ map: tSlate.map, bumpMap: tSlate.bump, bumpScale: .03, roughness: .85 }),
  wood: std({ map: tWood.map, bumpMap: tWood.bump, bumpScale: .008, roughness: .55, envMap: true, envMapIntensity: .22 }),
  beam: std({ map: tWood.map, bumpMap: tWood.bump, bumpScale: .015, color: 0x9a8676, roughness: .8 }),
  boards: std({ map: tBoards.map, bumpMap: tBoards.bump, bumpScale: .012, roughness: .65, envMap: true, envMapIntensity: .15 }),
  ceiling: std({ map: tBoards.map, bumpMap: tBoards.bump, bumpScale: .012, color: 0x8f7c6c, roughness: .85 }),
  doorWood: std({ map: tBoardsV, color: 0x9a7f66, roughness: .7 }),
  roof: std({ map: tRoof, color: 0xb4c8c0, roughness: .55, metalness: .1, envMap: true, envMapIntensity: .3 }),
  roofEdge: std({ color: 0x2c625a, roughness: .6, metalness: .2, envMap: true }),
  copper: std({ color: 0x55a294, roughness: .42, metalness: .35, envMap: true }),
  brass: std({ color: 0xd9a64e, metalness: .88, roughness: .3, envMap: true, envMapIntensity: 1 }),
  brassOld: std({ color: 0xa98243, metalness: .75, roughness: .48, envMap: true }),
  iron: std({ color: 0x2c2825, metalness: .6, roughness: .55, envMap: true, envMapIntensity: .4 }),
  soot: std({ color: 0x15110e, roughness: 1 }),
  bath: std({ map: tBath.map, bumpMap: tBath.bump, bumpScale: .012, roughness: .22, envMap: true, envMapIntensity: .7 }),
  starDome: std({ map: tStarsDome, emissiveMap: tStarsDome, emissive: 0xffffff, emissiveIntensity: .45, roughness: .9, side: THREE.DoubleSide }),
  starFlat: std({ map: tStarsFlat, emissiveMap: tStarsFlat, emissive: 0xffffff, emissiveIntensity: .45, roughness: .9 }),
  velvet: std({ map: tWeave, color: 0x2b3a86, roughness: .88 }),
  linen: std({ map: tWeave, color: 0xefe6d2, roughness: .95 }),
  cloth: std({ map: tWeave, color: 0xd8cbb0, roughness: .95 }),
  quilt: std({ map: tQuilt, roughness: .9 }),
  rug: std({ map: tRug, alphaTest: .5, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  rugTop: std({ map: tRugTop, transparent: true, roughness: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
  tapestry: std({ map: tTap, roughness: .9, side: THREE.DoubleSide }),
  glassOut: std({ map: tLead, transparent: true, roughness: .06, metalness: 0, envMap: true, envMapIntensity: 1.3, emissive: 0xffb85c, emissiveMap: tLead, emissiveIntensity: 0, depthWrite: false }),
  glassIn: new THREE.MeshBasicMaterial({ map: tLead, transparent: true, color: 0xcfe4ff, depthWrite: false }),
  lampGlass: new THREE.MeshBasicMaterial({ color: 0xffc47a }),
  ember: new THREE.MeshBasicMaterial({ color: 0xff5a18 }),
  gemOff: plain(0x1a2030, .4),
  wax: std({ color: 0xf2e4c4, roughness: .55, emissive: 0x6a3a10, emissiveIntensity: .25 }),
  mirror: std({ color: 0xe6eef6, metalness: 1, roughness: .04, envMap: true, envMapIntensity: 1.2 }),
  paper: std({ map: paper.tex, roughness: .95 }),
  wicker: std({ map: tWeave, color: 0xa6814b, roughness: .95, side: THREE.DoubleSide }),
  rope: plain(0xb79a6c, 1), bark: plain(0x3a2a1e, .95), logEnd: plain(0xb08a5e, .9),
  leaf: std({ color: 0x5b7f4a, roughness: .75, flatShading: true }), leafDark: std({ color: 0x3f6440, roughness: .8, flatShading: true }),
  bread: plain(0xc4864a, .8), cheese: plain(0xe9c766, .6), apple: plain(0xb8432f, .4), pear: plain(0xb9b04a, .45), grape: plain(0x4b2a5e, .35),
  terra: plain(0xb4603f, .75),
  cerTeal: std({ color: 0x3f8f86, roughness: .28, envMap: true, envMapIntensity: .7 }), cerCream: std({ color: 0xe7dcc2, roughness: .3, envMap: true, envMapIntensity: .6 }),
  cerIndigo: std({ color: 0x2b3b84, roughness: .28, envMap: true, envMapIntensity: .7 }), cerTerra: std({ color: 0xb25a3a, roughness: .35, envMap: true, envMapIntensity: .5 }),
  books: [0x26306a, 0x6e2a24, 0x2f6d63, 0x9a6a3a, 0xd5c7a8, 0x2a2522, 0x51346a].map(c => std({ color: c, roughness: .75 })),
  cloaks: [0x8a8f96, 0xe6dcc4, 0x2f8f8a, 0xf1ead8, 0x5f3d2a].map(c => std({ map: tWeave, color: c, roughness: .95 })),
  blob: new THREE.MeshBasicMaterial({ map: tBlob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })
 };
 mats.push(M.glassIn, M.lampGlass, M.ember, M.blob);
 const spriteMat = (map, color, add = true) => { const m = new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }); mats.push(m); return m; };
 const flameMat = spriteMat(tFlame, 0xffffff), haloAmber = spriteMat(tHalo, 0xffb060), haloCyan = spriteMat(tHalo, 0x55d8f0), sparkMat = spriteMat(tHalo, 0xff9a40);
 const smokeMat = spriteMat(tHalo, 0x8a8478, false); smokeMat.opacity = .25;

 /* ------------------------------------------------------ geometry tools */
 const _o = new THREE.Object3D();
 function T(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz, 'YXZ'); _o.scale.set(sx, sy, sz); _o.updateMatrix(); return _o.matrix.clone(); }
 // Box with UVs in metres (textures repeat per metre); `grain` names the axis the wood grain follows.
 function boxG(w, h, d, grain) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], ax = [['z', 'y'], ['z', 'y'], ['x', 'z'], ['x', 'z'], ['x', 'y'], ['x', 'y']], ou = R() * 7, ov = R() * 7;
  for (let f = 0; f < 6; f++) { const a = dims[f][0], b = dims[f][1], sw = grain && ax[f][1] === grain; for (let k = 0; k < 4; k++) { const i = f * 4 + k; let u = uv.getX(i) * a, v = uv.getY(i) * b; if (sw) { const t = u; u = v; v = t; } uv.setXY(i, u + ou, v + ov); } }
  return g;
 }
 function scaleUV(g, su, sv, ou = 0, ov = 0) { const uv = g.attributes.uv; if (!uv) return g; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su + ou, uv.getY(i) * sv + ov); return g; }
 const cylG = (rt, rb, h, seg = 12, open = false, ts = 0, tl = TAU) => scaleUV(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open, ts, tl), TAU * Math.max(rt, rb), h, R() * 5, R() * 5);
 const sphG = (r, ws = 14, hs = 10, ps = 0, pl = TAU, ts = 0, tl = PI) => scaleUV(new THREE.SphereGeometry(r, ws, hs, ps, pl, ts, tl), TAU * r, PI * r);
 const latheG = (pts, seg = 18, ps = 0, pl = TAU) => { const v = pts.map(p => new THREE.Vector2(p[0], p[1])); let L = 0; for (let i = 1; i < v.length; i++) L += v[i].distanceTo(v[i - 1]); let mr = 0; for (const p of v) mr = Math.max(mr, p.x); return scaleUV(new THREE.LatheGeometry(v, seg, ps, pl), TAU * mr * pl / TAU, L); };
 const torG = (Rr, r, rs = 8, ts = 24, arc = TAU) => new THREE.TorusGeometry(Rr, r, rs, ts, arc);

 function Kit() { this.lists = new Map(); }
 Kit.prototype.add = function (geo, mat, m) { let L = this.lists.get(mat); if (!L) { L = []; this.lists.set(mat, L); } const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); L.push(g); geo.dispose(); return this; };
 Kit.prototype.build = function (parent, clone) {
  const out = [];
  for (const [mat, L] of this.lists) {
   let n = 0; for (const g of L) n += g.attributes.position.count;
   const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
   for (const g of L) { if (!g.attributes.normal) g.computeVertexNormals(); const c = g.attributes.position.count; P.set(g.attributes.position.array.subarray(0, c * 3), o * 3); N.set(g.attributes.normal.array.subarray(0, c * 3), o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array.subarray(0, c * 2), o * 2); o += c; g.dispose(); }
   const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.computeBoundingSphere();
   const mm = clone ? mat.clone() : mat; if (clone) mats.push(mm);
   const mesh = new THREE.Mesh(geo, mm); mesh.castShadow = !mat.transparent && mat !== M.blob && !(mat.isMeshBasicMaterial); mesh.receiveShadow = !mat.transparent;
   if (mat === M.blob) mesh.renderOrder = 1; if (mat.transparent) mesh.renderOrder = 2;
   parent.add(mesh); out.push(mesh); disposables.push(geo);
  }
  this.lists.clear(); return out;
 };
 // builder: every primitive is placed through an optional parent matrix
 function bld(kit, P) {
  P = P || new THREE.Matrix4();
  const mm = (x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) => P.clone().multiply(T(x, y, z, rx, ry, rz, sx, sy, sz));
  return {
   kit, P,
   box(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, grain) { kit.add(boxG(w, h, d, grain), mat, mm(x, y, z, rx, ry, rz)); return this; },
   cyl(mat, rt, rb, h, x, y, z, rx = 0, ry = 0, rz = 0, seg = 12, open = false, ts, tl) { kit.add(cylG(rt, rb, h, seg, open, ts, tl), mat, mm(x, y, z, rx, ry, rz)); return this; },
   sph(mat, r, x, y, z, sx = 1, sy = 1, sz = 1, ws = 14, hs = 10) { kit.add(sphG(r, ws, hs), mat, mm(x, y, z, 0, 0, 0, sx, sy, sz)); return this; },
   lathe(mat, pts, x, y, z, s = 1, seg = 18) { kit.add(latheG(pts, seg), mat, mm(x, y, z, 0, 0, 0, s, s, s)); return this; },
   tor(mat, Rr, r, x, y, z, rx = 0, ry = 0, rz = 0, arc = TAU, rs = 8, ts = 28) { kit.add(torG(Rr, r, rs, ts, arc), mat, mm(x, y, z, rx, ry, rz)); return this; },
   geo(g, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { kit.add(g, mat, mm(x, y, z, rx, ry, rz, sx, sy, sz)); return this; },
   sub(x, y, z, ry = 0, rx = 0, rz = 0) { return bld(kit, mm(x, y, z, rx, ry, rz)); }
  };
 }
 function pivot(x, y, z, ry = 0, parent) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; (parent || root).add(g); return g; }

 const S = new Kit(), sb = bld(S);           // static house
 const RK = new Kit(), rb = bld(RK);         // roof (hidden in cutaway)
 const CK = new Kit(), cb = bld(CK);         // ceilings (hidden in cutaway)
 const BK = new Kit(), blob = (x, z, w, d, y = .062) => BK.add(new THREE.PlaneGeometry(w, d), M.blob, T(x, y, z, -PI / 2));
 const colliders = [], lights = [], flames = [], actions = [], anims = []; let loftLamp = null, officeLamp = null;
 let cLv = 0;
 const coll = (x0, x1, z0, z1) => { const a = toW(x0, z0), b = toW(x1, z1), r = { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), off: false, lv: cLv }; colliders.push(r); return r; };
 const lcoll = (...a) => { cLv = 1; const r = coll(...a); cLv = 0; return r; };
 // Furniture slots (v2.1). Each piece of furniture has a slot: where it stands (x, y, z, ry in house space), its size in
 // the model's own frame (w along x, h up, d along z, front facing +z) and the procedural groups that stand in for it.
 // The private build's pack fills a slot with Forest's model scaled to fit the box and hides the stand-ins; the shareable
 // build keeps the stand-ins. The slot makes the collider, so the walking room is the same either way.
 const slots = [];
 function slot(name, o) {
  const s = Object.assign({ name, y: 0, ry: 0, hide: [], top: [] }, o); slots.push(s);
  if (!s.nc) { const c = Math.abs(Math.cos(s.ry)), n = Math.abs(Math.sin(s.ry)), pad = s.pad || 0, hx = (s.w * c + s.d * n) / 2 + pad, hz = (s.w * n + s.d * c) / 2 + pad;
   cLv = s.y > 1.5 ? 1 : s.y < -1 ? -1 : 0; s.col = coll(s.x - hx, s.x + hx, s.z - hz, s.z + hz); cLv = 0; }
  return s;
 }
 // a stand-in builder in its own group (house-space coordinates, like bld(S, T(...))), so a slot can hide it
 function fbk(x, y, z, ry = 0) { const g = pivot(0, 0, 0), k = new Kit(), b = bld(k, T(x, y, z, 0, ry, 0)); b.g = g; b.done = () => { k.build(g); return g; }; return b; }
 function light(col, I, dist, x, y, z) { const l = new THREE.PointLight(col, I, dist, 1.6); l.position.set(x, y, z); root.add(l); lights.push(l); return l; }
 function flame(x, y, z, s = 1, par, halo = true) {
  const p = par || root, sp = new THREE.Sprite(flameMat); sp.position.set(x, y + .045 * s, z); sp.scale.set(.05 * s, .11 * s, 1); p.add(sp);
  let h = null; if (halo) { h = new THREE.Sprite(haloAmber); h.position.set(x, y + .04 * s, z); h.scale.setScalar(.32 * s); h.material = haloAmber; p.add(h); }
  const f = { sp, h, s, ph: R() * 9, on: 1 }; flames.push(f); return f;
 }
 function candle(b, x, y, z, h = .16, par) { b.cyl(M.wax, .018, .02, h, x, y + h / 2, z, 0, 0, 0, 10); b.cyl(M.brass, .045, .05, .015, x, y + .008, z, 0, 0, 0, 14); return flame(0, 0, 0, 1, null, true) && reposition(flames[flames.length - 1], b, x, y + h, z, par); }
 function reposition(f, b, x, y, z, par) { const v = new THREE.Vector3(x, y, z).applyMatrix4(b.P); if (par) { par.add(f.sp); if (f.h) par.add(f.h); } f.sp.position.set(v.x, v.y + .05, v.z); if (f.h) f.h.position.set(v.x, v.y + .04, v.z); return f; }

 /* -------------------------------------------------------------- layout */
 // Footprint 12 x 10 m, centred on the origin. Door faces +z (the cliff edge).
 // Main hall x -6..1 (hearth, Archive, dining), bedroom x 1..6 z 0..5, bath x 1..6 z -5..0.
 // v2.1 (walkability pass): the outer walls rise 1 m above the loft deck (knee walls), so the loft has 2 m of
 // headroom out to |z| 4.15 instead of 2.6, and every room keeps a clear walking route (player radius .35).
 const HW = 6, HD = 5, WT = .4, IW = .24, KNEE = 1.0, WH = 3.4 + KNEE, CEIL = 3.2, FL = .06;
 const XI0 = -HW + WT / 2, XI1 = HW - WT / 2, ZI0 = -HD + WT / 2, ZI1 = HD - WT / 2;
 const WALLS = { front: { axis: 'x', c: HD, o: 1, a0: -HW - WT / 2, a1: HW + WT / 2 }, back: { axis: 'x', c: -HD, o: -1, a0: -HW - WT / 2, a1: HW + WT / 2 },
  west: { axis: 'z', c: -HW, o: -1, a0: -HD + WT / 2, a1: HD - WT / 2 }, east: { axis: 'z', c: HW, o: 1, a0: -HD + WT / 2, a1: HD - WT / 2 } };
 const IWALL = { axis: 'z', c: 1, o: 1, a0: ZI0, a1: ZI1 }, IWALL2 = { axis: 'x', c: 0, o: -1, a0: 1 + IW / 2, a1: XI1 };
 const DOOR = { wall: 'front', a: -3.0, b: -1.6, top: 2.5 };
// v2.1 (26 Nov): furniture slots that the private pack fills, rooms re-laid with 1 m aisles, loft knee walls raised 1 m, every
// use spot walk-tested (test: oort-game test/an.js style flood fill). Outside footprint unchanged (Forest chose this).
 // v2.0 Town Hall: the loft is the attic floor (the old ceiling slab, top at LY). A stone stair climbs the hall's east wall.
 const LY = CEIL + .1;
 const STAIR = { x0: -.08, x1: .84, zb: 3.55, zt: -.25, n: 18 }; STAIR.run = (STAIR.zb - STAIR.zt) / STAIR.n; STAIR.rise = LY / STAIR.n; STAIR.zh = 2.05;
 const LOFT = { zmax: 4.15, z0: 4.15, xmin: -5.45, xmax: 5.45 };
 const WIN = {
  hall: { wall: 'front', a: -5.15, b: -4.05, y0: .95, top: 2.5 },
  desk: { wall: 'front', a: 3.45, b: 4.55, y0: .95, top: 2.5 },
  dine: { wall: 'back', a: -2.3, b: -.9, y0: .95, top: 2.55 },
  bath: { wall: 'back', a: 3.1, b: 4.4, y0: 1.2, top: 2.6 },
  seat: { wall: 'east', a: 1.6, b: 3.4, y0: .55, top: 2.65 }
 };
 const IDOORS = [{ a: -1.65, b: -.4, top: 2.45 }, { a: 3.58, b: 4.72, top: 2.45 }];
 // wall-space (u along the wall, y up, n across it) to house space
 const wp = (W, u, y, n) => W.axis === 'x' ? [u, y, W.c + n] : [W.c + n, y, u];
 const wry = W => W.axis === 'x' ? 0 : -PI / 2;
 const wallM = (W, n, flip) => { const m = T(...wp(W, 0, 0, n), 0, wry(W), 0); if (flip) m.multiply(new THREE.Matrix4().makeScale(1, 1, -1)); return m; };

 function archShape(a, b, y0, top, fromFloor) {
  const r = (b - a) / 2, sp = top - r, s = new THREE.Shape(); s.moveTo(a, y0); s.lineTo(b, y0); s.lineTo(b, sp); s.absarc(a + r, sp, r, 0, PI, false); s.lineTo(a, y0); return s;
 }
 function wallShape(a0, a1, h, doors, holes) {
  const s = new THREE.Shape(); s.moveTo(a0, 0);
  for (const d of doors.slice().sort((p, q) => p.a - q.a)) { const r = (d.b - d.a) / 2, sp = d.top - r; s.lineTo(d.a, 0); s.lineTo(d.a, sp); s.absarc(d.a + r, sp, r, PI, 0, true); s.lineTo(d.b, 0); }
  s.lineTo(a1, 0); s.lineTo(a1, h); s.lineTo(a0, h); s.lineTo(a0, 0);
  for (const w of holes) { const r = (w.b - w.a) / 2, sp = w.top - r, p = new THREE.Path(); p.moveTo(w.a, w.y0); p.lineTo(w.b, w.y0); p.lineTo(w.b, sp); p.absarc(w.a + r, sp, r, 0, PI, false); p.lineTo(w.a, w.y0); s.holes.push(p); }
  return s;
 }
 function buildWall(W, h, thick, doors, holes, mat) {
  const g = new THREE.ExtrudeGeometry(wallShape(W.a0, W.a1, h, doors, holes), { depth: thick, bevelEnabled: false, curveSegments: 18 });
  g.translate(0, 0, -thick / 2); S.add(g, mat, T(...wp(W, 0, 0, 0), 0, wry(W), 0));
  // colliders: the full wall minus door gaps
  let p = W.a0; const segs = []; for (const d of doors.slice().sort((x, y) => x.a - y.a)) { segs.push([p, d.a]); p = d.b; } segs.push([p, W.a1]);
  for (const [u0, u1] of segs) if (u1 - u0 > .01) { if (W.axis === 'x') coll(u0, u1, W.c - thick / 2, W.c + thick / 2); else coll(W.c - thick / 2, W.c + thick / 2, u0, u1); }
 }
 // voussoirs, keystone and jamb stones around an arched opening, on one face
 function archTrim(W, o, face, n0, mat, deep = .06, wide = .2) {
  const r = (o.b - o.a) / 2, sp = o.top - r, cx = o.a + r, N = r > .6 ? 11 : 9, ry = wry(W);
  const nn = (dep) => face * (n0 + dep / 2);
  for (let k = 0; k < N; k++) {
   const a = PI * (k + .5) / N, key = k === (N - 1) / 2, rad = key ? wide * 1.45 : wide, dep = key ? deep * 1.6 : deep, rm = r + rad / 2;
   const len = (PI * (r + wide / 2) / N) * .94 * (key ? 1.15 : 1);
   const pos = wp(W, cx + Math.cos(a) * rm, sp + Math.sin(a) * rm, nn(dep));
   sb.box(mat, len, rad, dep, pos[0], pos[1], pos[2], 0, ry, a - PI / 2);
  }
  const y0 = o.y0 || 0; let y = y0, alt = 0;
  while (y < sp - .05) { const hh = Math.min(.32, sp - y), wv = alt ? .3 : .2; for (const s of [-1, 1]) { const u = s < 0 ? o.a - wv / 2 + .02 : o.b + wv / 2 - .02, pos = wp(W, u, y + hh / 2, nn(deep)); sb.box(mat, wv, hh - .02, deep, pos[0], pos[1], pos[2], 0, ry, 0); } y += hh; alt ^= 1; }
 }
 function glassPane(W, o, n = 0) {
  const outward = W.axis === 'x' ? W.o > 0 : W.o < 0;
  const gS = new THREE.ShapeGeometry(archShape(o.a, o.b, o.y0, o.top), 16), gI = gS.clone();
  S.add(gS, M.glassOut, wallM(W, n, !outward)); S.add(gI, M.glassIn, wallM(W, n, outward));
  const fr = new THREE.ExtrudeGeometry((() => { const s = archShape(o.a - .05, o.b + .05, o.y0 - .03, o.top + .05); s.holes.push(archShape(o.a, o.b, o.y0, o.top)); return s; })(), { depth: .07, bevelEnabled: false, curveSegments: 16 });
  fr.translate(0, 0, -.035); S.add(fr, M.wood, wallM(W, n));
 }

 /* ---------------------------------------------------------------- walls */
 const holesOf = w => Object.values(WIN).filter(o => o.wall === w);
 for (const k in WALLS) {
  const W = WALLS[k], h = WH; buildWall(W, h, WT, k === 'front' ? [DOOR] : [], holesOf(k), M.lime);
 }
 buildWall(IWALL, CEIL, IW, IDOORS, [], M.lime);
 buildWall(IWALL2, CEIL, IW, [], [], M.lime);
 // gables (east and west), with an oculus in the east gable
 const ROOF_A = .66, TA = Math.tan(ROOF_A), EAVE = 5.6, Y0 = WH - .31, yU = az => Y0 + (EAVE - Math.abs(az)) * TA, RIDGE = yU(0);
 for (const k of ['west', 'east']) {
  const W = WALLS[k], s = new THREE.Shape(); s.moveTo(-HD - WT / 2, WH - .001); s.lineTo(HD + WT / 2, WH - .001); s.lineTo(0, RIDGE - .02); s.lineTo(-HD - WT / 2, WH - .001);
  if (k === 'east') { const p = new THREE.Path(); p.absarc(0, 5.15, .38, 0, TAU, true); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: WT, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -WT / 2); RK.add(g, M.lime, T(W.c, 0, 0, 0, -PI / 2, 0));
 }
 { // east oculus: brass ring, glowing glass, comet-eye boss
  const W = WALLS.east, n = W.o * (WT / 2 + .03); const p = wp(W, 0, 5.15, n);
  rb.tor(M.brass, .41, .045, p[0], p[1], p[2], 0, PI / 2, 0, TAU, 8, 32);
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, q = wp(W, Math.cos(a) * .55, 5.15 + Math.sin(a) * .55, W.o * (WT / 2 + .03)); rb.box(M.lime, .26, .16, .06, q[0], q[1], q[2], 0, -PI / 2, a + PI / 2); }
  const gq = new THREE.CircleGeometry(.38, 24); RK.add(gq, M.glassOut, T(...wp(W, 0, 5.15, 0), 0, PI / 2, 0));
 }
 // exterior plinth, accent bands, quoins
 for (const k in WALLS) {
  const W = WALLS[k], ext = W.axis === 'x' ? HW + WT / 2 + .03 : HD + WT / 2 + .03, segs = k === 'front' ? [[-ext, DOOR.a - .05], [DOOR.b + .05, ext]] : [[-ext, ext]];
  for (const [u0, u1] of segs) { const p = wp(W, (u0 + u1) / 2, .26, W.o * (WT / 2 + .035)); sb.box(M.slate, W.axis === 'x' ? u1 - u0 : .07, .52, W.axis === 'x' ? .07 : u1 - u0, p[0], p[1], p[2]); const q = wp(W, (u0 + u1) / 2, .54, W.o * (WT / 2 + .05)); sb.box(M.slate, W.axis === 'x' ? u1 - u0 : .1, .06, W.axis === 'x' ? .1 : u1 - u0, q[0], q[1], q[2]); }
  const p = wp(W, 0, 3.12, W.o * (WT / 2 + .02)), q = wp(W, 0, 3.27, W.o * (WT / 2 + .03)), L = 2 * ext;
  sb.box(M.cerIndigo, W.axis === 'x' ? L : .04, .2, W.axis === 'x' ? .04 : L, p[0], p[1], p[2]);
  sb.box(M.brass, W.axis === 'x' ? L : .06, .05, W.axis === 'x' ? .06 : L, q[0], q[1], q[2]);
  const c = wp(W, 0, WH - .12, W.o * (WT / 2 + .04)); sb.box(M.slate, W.axis === 'x' ? L : .08, .14, W.axis === 'x' ? .08 : L, c[0], c[1], c[2]);
 }
 for (const sx of [-1, 1]) for (const sz of [-1, 1]) { let y = .6, alt = 0; while (y < WH - .45) { const h = .3, a = alt ? .55 : .32, b = alt ? .32 : .55;
  sb.box(M.lime, a, h - .02, .05, sx * (HW + WT / 2 - a / 2 + .02), y + h / 2, sz * (HD + WT / 2 + .025)); sb.box(M.lime, .05, h - .02, b, sx * (HW + WT / 2 + .025), y + h / 2, sz * (HD + WT / 2 - b / 2 + .02)); y += h; alt ^= 1; } }
 // openings: trims, sills, glass
 for (const key in WIN) {
  const o = WIN[key], W = WALLS[o.wall];
  archTrim(W, o, W.o, WT / 2, M.lime, .06, .2); archTrim(W, o, -W.o, WT / 2, M.lime, .03, .15);
  { const p = wp(W, (o.a + o.b) / 2, o.y0 - .05, W.o * (WT / 2 + .06)); sb.box(M.slate, W.axis === 'x' ? o.b - o.a + .34 : .26, .1, W.axis === 'x' ? .26 : o.b - o.a + .34, p[0], p[1], p[2]); }
  if (key !== 'seat') { const p = wp(W, (o.a + o.b) / 2, o.y0 - .03, -W.o * (WT / 2 - .02)); sb.box(M.lime, W.axis === 'x' ? o.b - o.a + .12 : .2, .06, W.axis === 'x' ? .2 : o.b - o.a + .12, p[0], p[1], p[2]); }
  glassPane(W, o, 0);
 }
 archTrim(WALLS.front, DOOR, 1, WT / 2, M.lime, .07, .22); archTrim(WALLS.front, DOOR, -1, WT / 2, M.lime, .03, .16);
 for (const d of IDOORS) { archTrim(IWALL, d, 1, IW / 2, M.lime, .03, .15); archTrim(IWALL, d, -1, IW / 2, M.lime, .03, .15); }

 /* ---------------------------------------------------- floors & ceilings */
 sb.box(M.flag, 1 - XI0, FL, ZI1 - ZI0, (XI0 + 1) / 2, FL / 2, 0);
 sb.box(M.boards, XI1 - 1, FL, ZI1, (1 + XI1) / 2, FL / 2, ZI1 / 2);
 sb.box(M.bath, XI1 - 1, FL, -ZI0, (1 + XI1) / 2, FL / 2, ZI0 / 2);
 sb.box(M.slate, 1.5, .08, .5, (DOOR.a + DOOR.b) / 2, .04, HD - .02); // threshold
 for (const d of IDOORS) sb.box(M.lime, IW + .04, .07, d.b - d.a, 1, .035, (d.a + d.b) / 2);
 { const S0 = STAIR.x0, S1 = STAIR.x1, zt = STAIR.zt, zh = STAIR.zh;
  cb.box(M.ceiling, S0 - XI0, .1, ZI1 - ZI0, (XI0 + S0) / 2, CEIL + .05, 0);
  cb.box(M.ceiling, 1 - S0, .1, zt - ZI0, (S0 + 1) / 2, CEIL + .05, (ZI0 + zt) / 2);
  cb.box(M.ceiling, 1 - S0, .1, ZI1 - zh, (S0 + 1) / 2, CEIL + .05, (zh + ZI1) / 2);
  cb.box(M.ceiling, 1 - S1, .1, zh - zt, (S1 + 1) / 2, CEIL + .05, (zt + zh) / 2); }
 cb.box(M.ceiling, XI1 - 1, .1, ZI1, (1 + XI1) / 2, CEIL + .05, ZI1 / 2);
 for (const x of [-4.55, -2.3, -.05]) { cb.box(M.beam, .22, .28, ZI1 - ZI0, x, CEIL - .14, 0, 0, 0, 0, 'z'); for (const s of [-1, 1]) cb.box(M.lime, .3, .22, .3, x, CEIL - .4, s * (ZI1 - .15)); }
 for (const x of [2.35, 4.6]) cb.box(M.beam, .2, .26, ZI1 - .12, x, CEIL - .13, ZI1 / 2 + .06, 0, 0, 0, 'z');
 cb.box(M.beam, STAIR.x0 - XI0, .2, .2, (XI0 + STAIR.x0) / 2, CEIL - .3, 0, 0, 0, 0, 'x');
 // bath: star-painted ceiling with a shallow star vault over the pool
 const POOL = { x: 3.75, z: -2.55 };
 {
  const s = new THREE.Shape(); s.moveTo(1, -.12 - IW / 2 + .12); s.lineTo(XI1, -.12); s.lineTo(XI1, ZI0); s.lineTo(1, ZI0); s.lineTo(1, -.12);
  const p = new THREE.Path(); p.absarc(POOL.x, POOL.z, 2.0, 0, TAU, true); s.holes.push(p);
  const g = new THREE.ShapeGeometry(s, 40); CK.add(g, M.starFlat, T(0, CEIL, 0, PI / 2, 0, 0));
  const d = new THREE.SphereGeometry(2.0, 40, 12, 0, TAU, 0, PI / 2); CK.add(d, M.starDome, T(POOL.x, CEIL - .01, POOL.z, 0, 0, 0, 1, .55, 1));
  cb.tor(M.brass, 2.0, .04, POOL.x, CEIL - .02, POOL.z, PI / 2, 0, 0, TAU, 8, 64);
 }
 // bath wainscot of indigo tiles with a brass cap
 const wains = (x0, x1, z0, z1, axis) => { const L = axis === 'x' ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; sb.box(M.bath, axis === 'x' ? L : .012, 1.1, axis === 'x' ? .012 : L, cx, .55 + FL / 2, cz); sb.box(M.brass, axis === 'x' ? L : .03, .035, axis === 'x' ? .03 : L, cx, 1.13, cz); };
 wains(1 + IW / 2, XI1, ZI0 + .006, ZI0 + .006, 'x'); wains(1 + IW / 2, XI1, -.12 - .006, -.12 - .006, 'x');
 wains(XI1 - .006, XI1 - .006, ZI0, -2.95, 'z'); wains(XI1 - .006, XI1 - .006, -2.15, -.12, 'z');
 wains(1 + IW / 2 + .006, 1 + IW / 2 + .006, ZI0, IDOORS[0].a, 'z'); wains(1 + IW / 2 + .006, 1 + IW / 2 + .006, IDOORS[0].b, -.12, 'z');

 /* ------------------------------------------------------------------ roof */
 {
  const a = ROOF_A, ca = Math.cos(a), sa = Math.sin(a), Ls = EAVE / ca, th = .16, XR = 6.55;
  const slope = (b, M4, hole) => {  // one slope (front); the back is the same rotated by PI
   const pl = (x, y, z, rx, w, h, d, mat, grain) => RK.add(boxG(w, h, d, grain), mat, M4.clone().multiply(T(x, y, z, rx)));
   const mid = EAVE / 2;
   const seg = (x0, x1, s0, s1) => { const sc = (s0 + s1) / 2, z = EAVE - sc * ca; pl((x0 + x1) / 2, yU(z) + (th / 2) * ca, z + (th / 2) * sa, a, x1 - x0, th, s1 - s0, M.ceiling, 'x'); };
   if (!hole) pl(0, yU(mid) + (th / 2) * ca, mid + (th / 2) * sa, a, 2 * XR, th, Ls, M.ceiling, 'x');
   else { seg(-XR, hole.x0, 0, Ls); seg(hole.x1, XR, 0, Ls); seg(hole.x0, hole.x1, 0, hole.s0); seg(hole.x0, hole.x1, hole.s1, Ls); }
   const E = new THREE.Vector3(0, yU(EAVE) + th * ca, EAVE + th * sa), U = new THREE.Vector3(0, sa, -ca), Nn = new THREE.Vector3(0, ca, sa);
   const st = .27, Lc = .33, n = Math.ceil((Ls - .1) / st), d = .065;
   for (let k = 0; k < n; k++) {
    const sC = k * st + Lc / 2, c = E.clone().addScaledVector(U, sC).addScaledVector(Nn, .03);
    const lip = E.clone().addScaledVector(U, k * st + .012).addScaledVector(Nn, .03 + Lc / 2 * Math.sin(d) - .012);
    const row = (x0, x1) => { const w = x1 - x0, g = new THREE.PlaneGeometry(w, Lc), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w + (x0 + XR) + (k % 2) * .12);
     RK.add(g, M.roof, M4.clone().multiply(T(c.x + (x0 + x1) / 2, c.y, c.z, (a - d) - PI / 2))); pl(lip.x + (x0 + x1) / 2, lip.y, lip.z, a - d, w, .035, .03, M.roofEdge); };
    if (hole && sC + Lc / 2 > hole.s0 && sC - Lc / 2 < hole.s1) { row(-XR, hole.x0); row(hole.x1, XR); } else row(-XR, XR);
   }
   if (hole) { // the roof window over the writing desk: frame, mullions and glass in the slope plane
    const cx = (hole.x0 + hole.x1) / 2, w = hole.x1 - hole.x0, sl = hole.s1 - hole.s0, sc = (hole.s0 + hole.s1) / 2, zc = EAVE - sc * ca, yc = yU(zc) + (th / 2) * ca, zz = zc + (th / 2) * sa;
    const at = s => { const z = EAVE - s * ca; return [yU(z) + (th / 2) * ca, z + (th / 2) * sa]; };
    for (const s of [hole.s0, hole.s1]) { const [y, z] = at(s); pl(cx, y, z, a, w + .2, .2, .1, M.beam, 'x'); }
    for (const x of [hole.x0, hole.x1]) pl(x, yc, zz, a, .1, .2, sl, M.beam, 'z');
    pl(cx, yc, zz, a, .05, .16, sl, M.beam, 'z'); { const [y, z] = at(sc); pl(cx, y, z, a, w, .16, .05, M.beam, 'x'); }
    RK.add(new THREE.PlaneGeometry(w, sl), M.glassOut, M4.clone().multiply(T(cx, yc + .01, zz, a - PI / 2)));
    RK.add(new THREE.PlaneGeometry(w, sl), M.glassIn, M4.clone().multiply(T(cx, yc - .01, zz, a + PI / 2)));
   }
   // fascia, rafter tails, barge boards
   pl(0, yU(EAVE) - .02, EAVE + .02, 0, 2 * XR + .1, .2, .05, M.beam, 'x');
   for (let x = -5.9; x <= 5.91; x += .59) pl(x, yU(5.35) - .1, 5.35, a, .08, .14, .55, M.beam, 'z');
   for (const s of [-1, 1]) pl(s * (XR + .02), yU(mid) - .02, mid, a, .06, .3, Ls + .05, M.beam, 'z');
  };
  slope(rb, new THREE.Matrix4(), { x0: 2.0, x1: 3.4, s0: 2.9, s1: 4.3 }); slope(rb, T(0, 0, 0, 0, PI, 0));
  const top = RIDGE + th / ca + .06;
  rb.cyl(M.copper, .15, .15, 2 * XR + .1, 0, top, 0, 0, 0, PI / 2, 12);
  for (let x = -6; x <= 6.01; x += 1.5) rb.tor(M.brass, .155, .025, x, top, 0, 0, PI / 2, 0, TAU, 6, 20);
  for (const s of [-1, 1]) { rb.sph(M.brass, .14, s * (XR + .1), top, 0); rb.cyl(M.brass, .02, .02, .4, s * (XR + .1), top + .3, 0, 0, 0, 0, 6); rb.sph(M.brass, .05, s * (XR + .1), top + .52, 0); }
  // cupola: the house's hero silhouette (drum, verdigris dome, armillary finial)
  const cx = 3.4, cy = top - .2;
  rb.cyl(M.lime, .62, .68, 1.1, cx, cy + .55, 0, 0, 0, 0, 8);
  rb.cyl(M.brass, .7, .7, .06, cx, cy + .02, 0, 0, 0, 0, 8); rb.cyl(M.brass, .67, .67, .06, cx, cy + 1.1, 0, 0, 0, 0, 8);
  for (let k = 0; k < 8; k += 2) { const an = (k + .5) / 8 * TAU; rb.box(M.lampGlass, .32, .55, .06, cx + Math.sin(an) * .6, cy + .55, Math.cos(an) * .6, 0, an); }
  rb.geo(sphG(.74, 24, 10, 0, TAU, 0, PI / 2), M.copper, cx, cy + 1.12, 0, 0, 0, 0, 1, 1.15, 1);
  for (let k = 0; k < 8; k++) rb.tor(M.brass, .745, .018, cx, cy + 1.12, 0, 0, k / 8 * TAU, PI / 2, PI / 2 * 1.0, 4, 16);
  rb.cyl(M.brass, .025, .025, .5, cx, cy + 2.1, 0, 0, 0, 0, 6);
  rb.tor(M.brass, .17, .014, cx, cy + 2.38, 0, 0, 0, PI / 2, TAU, 6, 24); rb.tor(M.brass, .17, .014, cx, cy + 2.38, 0, 0, PI / 2, PI / 2, TAU, 6, 24); rb.tor(M.brass, .2, .012, cx, cy + 2.38, 0, PI / 2, 0, 0, TAU, 6, 24);
  const gem = new THREE.Mesh(new THREE.SphereGeometry(.065, 12, 8), new THREE.MeshBasicMaterial({ color: 0x33c8e8 })); gem.position.set(cx, cy + 2.38, 0); roofG.add(gem); mats.push(gem.material);
  // chimney stack above the hearth
  const chx = -5.45; rb.box(M.slate, 1.0, RIDGE + 1.3 - WH, 1.1, chx, (WH + RIDGE + 1.3) / 2, 0);
  rb.box(M.brass, 1.06, .07, 1.16, chx, RIDGE + .95, 0); rb.box(M.slate, 1.16, .12, 1.26, chx, RIDGE + 1.36, 0);
  for (const z of [-.24, .24]) rb.cyl(M.terra, .1, .13, .42, chx, RIDGE + 1.63, z, 0, 0, 0, 10);
 }

 /* ------------------------------------------------ loft: stair, rails, lamp */
 {
  const { x0, x1, zb, zt, n, run, rise, zh } = STAIR, w = x1 - x0, cx = (x0 + x1) / 2;
  for (let k = 0; k < n; k++) {
   const top = (k + 1) * rise, zc = zb - (k + .5) * run;
   sb.box(M.lime, w, top - .04, run, cx, (top - .04) / 2, zc);
   sb.box(M.wood, w + .02, .045, run + .03, cx, top - .022, zc, 0, 0, 0, 'x');
  }
  // sloped handrail on the open (west) side, with posts
  const yA = rise + .9, yB = LY + .9, zA = zb - run * .5, zB = zt + run * .5, L = Math.hypot(zA - zB, yB - yA), ang = Math.atan2(yB - yA, zA - zB);
  sb.box(M.wood, .07, .07, L, x0, (yA + yB) / 2, (zA + zB) / 2, ang, 0, 0, 'z');
  for (let k = 0; k < n; k += 3) { const top = (k + 1) * rise, zc = zb - (k + .5) * run; sb.box(M.wood, .05, .9, .05, x0, top + .45, zc, 0, 0, 0, 'y'); }
  sb.sph(M.brass, .05, x0, yA, zA); sb.sph(M.brass, .05, x0, yB, zB);
  // loft rails: round the stair well, and round the open bath well
  const rail = (xa, za, xb, zb2) => {
   const len = Math.hypot(xb - xa, zb2 - za), m = Math.max(1, Math.ceil(len / .7)), ry = Math.atan2(xb - xa, zb2 - za);
   sb.box(M.wood, .06, .06, len, (xa + xb) / 2, LY + .95, (za + zb2) / 2, 0, ry, 0, 'z');
   sb.box(M.wood, .04, .04, len, (xa + xb) / 2, LY + .55, (za + zb2) / 2, 0, ry, 0, 'z');
   for (let i = 0; i <= m; i++) { const t = i / m; sb.box(M.wood, .05, .95, .05, xa + (xb - xa) * t, LY + .475, za + (zb2 - za) * t, 0, 0, 0, 'y'); }
  };
  rail(x0, zt, x0, zh); rail(x0, zh, x1, zh);
  lcoll(x0 - .03, x0 + .03, zt, zh); lcoll(x0, x1, zh - .03, zh + .03);
  rail(1.14, .03, XI1 - .05, .03); rail(1.1, ZI0 + .05, 1.1, .03);
  lcoll(1.07, 1.16, ZI0, .06); lcoll(1.07, XI1, -.01, .07);
  // chimney breast through the loft, and the lamp that hangs from the rafters
  sb.box(M.slate, 1.0, .5, 1.1, -5.45, LY, 0);
  lcoll(-5.95, -4.95, -.6, .6);
  { const lb = bld(S, T(-1.2, LY + 2.5, -.2)); lb.cyl(M.iron, .01, .01, .9, 0, .45, 0, 0, 0, 0, 5); const ls = lb.sub(0, -.1, 0); lanternBody(ls, .8); }
  loftLamp = light(0xffc47a, .8, 9, -1.2, LY + 2.3, -.2);
 }

 /* ------------------------------------------------------- exterior props */
 {
  // porch hood over the door on brass brackets, with two wall lanterns
  const dx = (DOOR.a + DOOR.b) / 2, pz = HD + WT / 2;
  sb.box(M.ceiling, 2.3, .08, 1.0, dx, 2.95, pz + .45, .32, 0, 0, 'x');
  for (let k = 0; k < 4; k++) { const g = new THREE.PlaneGeometry(2.4, .3); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 2.4 + (k % 2) * .12); S.add(g, M.roof, T(dx, 3.0 + .07 - k * .085, pz + .12 + k * .25, .32 - .05 - PI / 2)); }
  for (const s of [-1, 1]) { sb.box(M.brass, .05, .5, .05, dx + s * 1.05, 2.68, pz + .05); sb.box(M.brass, .05, .05, .85, dx + s * 1.05, 2.86, pz + .45, .32); sb.box(M.brass, .04, .5, .04, dx + s * 1.05, 2.62, pz + .3, -.8); }
  for (const s of [-1, 1]) { const lx = dx + s * 1.25, lz = pz + .2; sb.box(M.brass, .05, .05, .24, lx, 2.28, pz + .1); sb.box(M.brass, .2, .03, .2, lx, 2.36, lz); sb.cyl(M.brass, .02, .12, .1, lx, 2.42, lz, 0, 0, 0, 4); sb.box(M.lampGlass, .14, .2, .14, lx, 2.22, lz); sb.box(M.brass, .18, .03, .18, lx, 2.1, lz);
   const h = new THREE.Sprite(haloAmber); h.position.set(lx, 2.22, lz); h.scale.setScalar(.9); root.add(h); flames.push({ sp: null, h, s: 3, ph: R() * 9, on: 1, ext: 1 }); }
  // comet-eye banner beside the door
  const bg = new THREE.PlaneGeometry(.75, 1.5); S.add(bg, M.tapestry, T(.15, 1.75, pz + .02)); sb.cyl(M.brass, .02, .02, .9, .15, 2.52, pz + .05, 0, 0, PI / 2, 6);
  // doorstep and stepping stones down the garden
  sb.box(M.slate, 1.9, .14, .7, dx, .07, pz + .38);
  for (let k = 0; k < 7; k++) { const z = pz + 1.15 + k * .78, x = dx + .4 + Math.sin(k * .9) * .45; sb.box(M.lime, .78 + R() * .2, .07, .55 + R() * .15, x, .035, z, 0, (R() - .5) * .5); }
  // planters under the front windows, potted olive trees, a bench, woodpile and water barrel
  for (const key of ['hall', 'desk']) { const o = WIN[key], x = (o.a + o.b) / 2; sb.box(M.terra, o.b - o.a + .2, .22, .26, x, o.y0 - .22, pz + .16);
   for (let k = 0; k < 9; k++) { const fx = o.a - .05 + k * (o.b - o.a + .1) / 8; sb.sph(k % 2 ? M.leaf : M.leafDark, .08, fx, o.y0 - .05, pz + .16, 1, .8, 1, 6, 4); sb.sph(plain([0xd94a6a, 0xf2c14e, 0xf4efe4, 0xc86ad8][k % 4], .6), .035, fx + .02, o.y0 + .01, pz + .2, 1, 1, 1, 6, 4); } }
  const olive = (b, x, z, s) => { b.lathe(M.terra, [[0, 0], [.2, 0], [.24, .05], [.27, .42], [.31, .46], [.29, .5], [0, .5]], x, 0, z, s); b.cyl(M.bark, .03 * s, .045 * s, 1.0 * s, x, .9 * s, z, 0, 0, .08, 6);
   for (let k = 0; k < 14; k++) { const a = k * 2.4, r = .1 + (k % 4) * .08; b.geo(new THREE.IcosahedronGeometry(.13 * s, 0), k % 3 ? M.leaf : M.leafDark, x + Math.cos(a) * r * s, (1.25 + (k % 5) * .1) * s, z + Math.sin(a) * r * s, a, a, 0, 1.2, .8, 1); } };
  olive(sb, dx - 1.25, pz + .65, 1); olive(sb, dx + 1.25, pz + .65, 1); coll(dx - 1.6, dx - .9, pz + .3, pz + 1.0); coll(dx + .9, dx + 1.6, pz + .3, pz + 1.0);
  const bx = 1.95; sb.box(M.wood, 1.3, .07, .38, bx, .45, pz + .3, 0, 0, 0, 'x'); for (const s of [-1, 1]) sb.box(M.lime, .12, .42, .34, bx + s * .55, .21, pz + .3); coll(bx - .7, bx + .7, pz + .1, pz + .5); blob(bx, pz + .3, 1.5, .6, .01);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 7 - (r % 2); k++) { const z = 1.6 + k * .22 + (r % 2) * .11, y = .12 + r * .2; sb.cyl(M.bark, .1, .1, .7, -HW - WT / 2 - .4, y, z, 0, 0, PI / 2, 8); sb.cyl(M.logEnd, .085, .085, .705, -HW - WT / 2 - .4, y, z, 0, 0, PI / 2, 8); }
  sb.box(M.ceiling, .9, .06, 1.9, -HW - WT / 2 - .42, .9, 2.25, 0, 0, -.25); coll(-HW - 1.1, -HW - .2, 1.4, 3.2);
  sb.cyl(M.wood, .36, .32, .9, HW + .7, .45, -HD + .55, 0, 0, 0, 16); for (const y of [.15, .45, .75]) sb.tor(M.iron, .35, .02, HW + .7, y, -HD + .55, PI / 2, 0, 0, TAU, 6, 24); sb.cyl(plain(0x16263a, .1, 0, { envMap: ENV || null }), .33, .33, .02, HW + .7, .86, -HD + .55, 0, 0, 0, 16); coll(HW + .3, HW + 1.1, -HD + .15, -HD + .95);
  for (const [x, z] of [[dx - 1.25, pz + .65], [dx + 1.25, pz + .65], [HW + .7, -HD + .55]]) blob(x, z, 1.1, 1.1, .01);
  sb.box(M.slate, .9, .08, .9, -HW - .1, .04, -HD - .1, 0, .3); // a stone at the back corner
 }

 /* --------------------------------------------------- furniture builders */
 function chair(b, cushion) {
  const W = M.wood;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(W, .045, .46, .045, sx * .19, .23, sz * .19, 0, 0, 0, 'y');
  b.box(W, .46, .05, .46, 0, .47, 0, 0, 0, 0, 'x'); b.box(cushion, .4, .06, .4, 0, .525, .02);
  for (const sx of [-1, 1]) b.box(W, .05, .62, .05, sx * .19, .8, -.2, 0, 0, 0, 'y');
  b.box(W, .44, .08, .045, 0, 1.08, -.2, 0, 0, 0, 'x'); b.box(W, .38, .05, .035, 0, .64, -.2, 0, 0, 0, 'x'); b.box(W, .2, .2, .03, 0, .86, -.2, 0, 0, PI / 4);
  b.box(M.brass, .05, .05, .035, 0, .86, -.183, 0, 0, PI / 4);
  for (const sz of [-1, 1]) b.box(W, .38, .03, .03, 0, .14, sz * .19, 0, 0, 0, 'x');
 }
 function armchair(b) {
  const V = M.velvet, W = M.wood;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(W, .07, .22, .07, sx * .34, .11, sz * .28, 0, 0, 0, 'y');
  b.box(V, .76, .24, .66, 0, .33, 0); b.box(V, .62, .14, .56, 0, .5, .04);
  b.box(V, .76, .66, .16, 0, .78, -.28, -.12); b.box(V, .6, .2, .14, 0, 1.08, -.22, -.3);
  for (const sx of [-1, 1]) { b.box(V, .12, .26, .62, sx * .35, .58, .0); b.box(W, .13, .05, .68, sx * .35, .73, .02, 0, 0, 0, 'z'); b.box(W, .07, .08, .07, sx * .35, .7, .34); }
  b.box(M.linen, .32, .26, .1, .1, .7, -.13, -.25, .2, 0);
 }
 function bookcase(b, len, h, books) {   // spans z (len), depth along x, books face +x
  const W = M.wood, d = .4, sh = 5;
  for (const s of [-1, 1]) b.box(W, d, h, .05, d / 2, h / 2, s * (len / 2 - .025), 0, 0, 0, 'y');
  b.box(W, d + .06, .08, len + .06, d / 2 + .01, h + .04, 0, 0, 0, 0, 'z'); b.box(W, d + .04, .1, len, d / 2 + .02, .05, 0, 0, 0, 0, 'z');
  b.box(M.beam, .02, h, len, .01, h / 2, 0);
  for (let i = 1; i < sh; i++) b.box(W, d - .02, .035, len - .1, d / 2, .1 + i * (h - .14) / sh, 0, 0, 0, 0, 'z');
  for (let i = 0; i < sh; i++) {
   const y0 = .1 + i * (h - .14) / sh + .02, sp = (h - .14) / sh - .05; let z = -len / 2 + .07;
   while (z < len / 2 - .1) {
    const r = R();
    if (r < .07) { const c = M.books[(R() * 7) | 0]; for (let k = 0; k < 3; k++) b.box(c, .26, .045, .2, d / 2 + .04, y0 + .023 + k * .046, z + .1, 0, R() * .3); z += .24; continue; }
    if (r < .12) { b.cyl(M.linen, .03, .03, .3, d / 2 + .02, y0 + .03, z + .03, PI / 2, 0, 0, 8); b.cyl(M.linen, .03, .03, .3, d / 2 + .02, y0 + .09, z + .05, PI / 2, 0, 0, 8); z += .12; continue; }
    if (r < .15) { b.lathe(M.cerTeal, [[0, 0], [.05, 0], [.06, .08], [.03, .14], [.035, .16], [0, .16]], d / 2, y0, z + .06); z += .14; continue; }
    if (r < .17) { b.sph(M.brass, .05, d / 2, y0 + .09, z + .06); b.cyl(M.wood, .03, .04, .04, d / 2, y0 + .02, z + .06); z += .14; continue; }
    const w = .025 + R() * .045, hh = Math.min(sp - .01, .17 + R() * .13), lean = R() < .08 ? .2 : 0;
    const bk = books ? books(b, d, y0, z, w, hh, lean) : false;
    if (!bk) b.box(M.books[(R() * 7) | 0], .24 + R() * .06, hh, w - .004, d / 2 + .03, y0 + hh / 2, z + w / 2, lean, 0, 0);
    z += w + (lean ? .05 : 0) + (R() < .05 ? .08 : 0);
   }
  }
 }
 function lanternBody(b, s = 1) {   // pierced brass globe lantern
  b.cyl(M.brass, .05 * s, .1 * s, .08 * s, 0, .22 * s, 0, 0, 0, 0, 8); b.sph(M.brass, .03 * s, 0, .28 * s, 0);
  b.tor(M.brass, .03 * s, .008 * s, 0, .32 * s, 0, PI / 2, 0, 0, TAU, 6, 12);
  b.cyl(M.brass, .06 * s, .02 * s, .1 * s, 0, -.22 * s, 0, 0, 0, 0, 8); b.sph(M.brass, .025 * s, 0, -.29 * s, 0);
  for (let k = 0; k < 6; k++) b.tor(M.brass, .2 * s, .01 * s, 0, 0, 0, 0, k / 6 * PI, 0, PI, 6, 18);
 }
 const piercedMat = std({ color: 0xd9a64e, metalness: .85, roughness: .32, envMap: true, alphaMap: tPierced, alphaTest: .5, side: THREE.DoubleSide });

 /* ----------------------------------------------------------- actions */
 const phaseOf = st => { if (st.phase) return st.phase; const f = st.dayF; if (f == null) return (st.night || 0) > .5 ? 'night' : 'day'; if (f >= .19 && f < .31) return 'dawn'; if (f >= .31 && f < .74) return 'day'; return 'night'; };
 let lastState = {};
 const RARE = opts.rareChance != null ? opts.rareChance : .07;
 function line(id) { const t = TEXT[id]; if (Math.random() < RARE) return t.rare; return t[phaseOf(lastState)]; }
 function tone(...a) { try { if (hooks.tone) hooks.tone(...a); } catch (e) { } }
 function finish(id, text) { let x = ''; try { x = hooks.onUse ? hooks.onUse(id) || '' : ''; } catch (e) { } return text + (x ? ' ' + x : ''); }
 function addAction(spec) {
  const w = toW(spec.x, spec.z), st = spec.stand ? toW(spec.stand[0], spec.stand[1]) : null;
  const a = { id: spec.id, x: w.x, z: w.z, r: spec.r, y: spec.y || 0, dy: 2.2, stand: st, look: spec.look, hi: 0, meshes: [], spec,
   lab: () => typeof spec.label === 'function' ? spec.label() : spec.label, fn: () => spec.use() };
  actions.push(a); return a;
 }
 function glowable(a, meshes) { for (const m of meshes) { const mt = m.material; if (!mt || !mt.emissive) continue; a.meshes.push({ mt, e: mt.emissive.clone(), i: mt.emissiveIntensity }); } }
 // builds an interactable: returns {a, part(x,y,z,ry) -> {g, b}, done()}
 function item(spec) {
  const a = addAction(spec), kits = [];
  const part = (x, y, z, ry = 0, parent) => { const g = pivot(x, y, z, ry, parent), k = new Kit(), b = bld(k); kits.push([k, g]); return { g, b }; };
  const done = () => { for (const [k, g] of kits) glowable(a, k.build(g, true)); };
  return { a, part, done };
 }

 /* ===================================================== 1 · HOUSE_01 door */
 const door = { open: 0 }, hallBell = { sw: 0, g: null };
 {
  const it = item({ id: 'HOUSE_01', x: (DOOR.a + DOOR.b) / 2, z: HD, r: 2.3, stand: [(DOOR.a + DOOR.b) / 2, HD + 1.8], look: [(DOOR.a + DOOR.b) / 2, 1.5, HD],
   label: () => door.open ? 'Close door' : TEXT.HOUSE_01.prompt,
   use() { door.open ^= 1; door.col.off = !!door.open; door.leaf.off = !door.open; tone(door.open ? 196 : 147, .5, .06); return door.open ? finish('HOUSE_01', SFX.HOUSE_01 + ' ' + line('HOUSE_01')) : SFX.HOUSE_01c; } });
  const w = DOOR.b - DOOR.a, { g, b } = it.part(DOOR.a + .02, 0, HD, 0);
  const leaf = new THREE.ExtrudeGeometry(archShape(0, w - .04, .02, DOOR.top - .03), { depth: .08, bevelEnabled: false, curveSegments: 18 }); leaf.translate(0, 0, -.04);
  b.geo(leaf, M.doorWood);
  for (const s of [-1, 1]) {
   const z = s * .045;
   for (const y of [.45, 1.25, 1.95]) { b.box(M.iron, .95, .07, .012, .5, y, z); b.sph(M.iron, .03, .95, y, z, 1, 1, .4); }
   for (let k = 0; k < 6; k++) for (const y of [.45, 1.25, 1.95]) b.sph(M.brass, .014, .12 + k * .2, y + .055, z, 1, 1, .5, 6, 4);
   b.tor(M.brass, .07, .012, w - .3, 1.05, z + s * .02, 0, 0, 0, TAU, 6, 18); b.cyl(M.brass, .025, .025, .03, w - .3, 1.12, z, PI / 2, 0, 0, 8);
  }
  b.cyl(M.brass, .11, .11, .02, w / 2, 1.62, .05, PI / 2, 0, 0, 20); b.sph(plain(0x33c8e8, .2, 0, { emissive: 0x33c8e8, emissiveIntensity: .6 }), .035, w / 2, 1.62, .065);
  b.tor(M.brass, .1, .012, w / 2, 1.5, .07, 0, 0, 0, PI, 6, 16);
  door.g = g; door.col = coll(DOOR.a, DOOR.b, HD - .06, HD + .06); door.leaf = coll(DOOR.a - .3, DOOR.a + .08, HD - 1.4, HD - .1); door.leaf.off = true;
  it.done(); door.a = it.a;
 }

 /* ================================================== 2 · HOUSE_02 hearth */
 const hearth = { flare: 0 };
 {
  const it = item({ id: 'HOUSE_02', x: -4.25, z: 0, r: 2.1, stand: [-2.85, .35], look: [-5.3, .8, 0], label: TEXT.HOUSE_02.prompt,
   use() { hearth.flare = 1; hearth.sparks = 1; tone(110, .35, .05); return finish('HOUSE_02', SFX.HOUSE_02 + ' ' + line('HOUSE_02')); } });
  const { b } = it.part(0, 0, 0);
  const s = new THREE.Shape(); const hw = 1.45, op = .78, sp = .9, H = 1.78;
  s.moveTo(-hw, 0); s.lineTo(-op, 0); s.lineTo(-op, sp); s.absarc(0, sp, op, PI, 0, true); s.lineTo(op, 0); s.lineTo(hw, 0); s.lineTo(hw, H); s.lineTo(-hw, H); s.lineTo(-hw, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: .9, bevelEnabled: false, curveSegments: 20 });
  b.geo(g, M.lime, -4.9, 0, 0, 0, -PI / 2, 0);   // front face at x = -4.9, depth to the wall
  // dressed surround: voussoirs and a keystone in brass-capped limestone
  for (let k = 0; k < 11; k++) { const a = PI * (k + .5) / 11, key = k === 5, rm = op + .12; b.box(M.lime, .26 * (key ? 1.2 : 1), key ? .3 : .22, .06, -4.87, sp + Math.sin(a) * rm, Math.cos(a) * rm, 0, -PI / 2, a - PI / 2); }
  b.box(M.lime, .26, 1.86, .1, -4.83, .93, -hw + .05); b.box(M.lime, .26, 1.86, .1, -4.83, .93, hw - .05);
  b.box(M.lime, 1.18, .12, 3.25, -5.2, H + .06, 0); b.box(M.brass, .03, .05, 3.25, -4.6, H + .06, 0); b.box(M.lime, 1.1, .08, 3.15, -5.22, H - .03, 0);
  b.box(M.lime, .8, CEIL - H - .12, 2.4, -5.4, (CEIL + H + .12) / 2, 0); b.box(M.brass, .82, .05, 2.42, -5.4, 2.6, 0);
  // firebox: soot lining, ash bed, iron fire-dogs, logs, embers, brass hood, kettle on a crane
  b.box(M.soot, .02, 1.6, 1.6, -5.79, .8, 0); for (const sz of [-1, 1]) b.box(M.soot, .88, 1.5, .02, -5.35, .75, sz * (op - .012));
  b.box(M.soot, .88, .02, 1.56, -5.35, 1.66, 0);
  b.box(M.slate, 1.5, .1, 3.2, -5.05, .05, 0); b.box(plain(0x4a4440, 1), .85, .04, 1.4, -5.35, .1, 0);
  for (const sz of [-.42, .42]) { b.box(M.iron, .5, .05, .05, -5.25, .2, sz); b.box(M.iron, .05, .35, .05, -5.0, .3, sz); b.sph(M.brass, .045, -5.0, .5, sz); }
  b.cyl(M.bark, .08, .09, .85, -5.35, .3, -.02, PI / 2, .1, 0, 8); b.cyl(M.bark, .07, .08, .8, -5.42, .37, .08, PI / 2, -.15, .2, 8); b.cyl(M.bark, .065, .07, .7, -5.3, .43, -.05, PI / 2, .3, -.3, 8);
  b.geo(new THREE.CylinderGeometry(.18, .62, .42, 20, 1, true, 0, PI), M.brass, -5.62, 1.38, 0);
  b.box(M.iron, .04, 1.3, .04, -5.72, .8, -.6); b.box(M.iron, .55, .04, .04, -5.45, 1.3, -.6, 0, -.6); b.box(M.iron, .02, .25, .02, -5.25, 1.17, -.42);
  b.lathe(M.iron, [[0, 0], [.09, .01], [.13, .07], [.12, .15], [.07, .19], [.03, .2], [0, .21]], -5.25, .88, -.42); b.cyl(M.iron, .02, .012, .14, -5.15, 1.0, -.42, 0, 0, -.9, 6); b.tor(M.iron, .09, .008, -5.25, 1.09, -.42, 0, 0, 0, PI, 6, 12);
  // mantel: candlesticks, jars, an hourglass
  for (const z of [-1.2, 1.2]) { b.lathe(M.brass, [[0, 0], [.06, 0], [.05, .02], [.015, .05], [.02, .16], [.035, .18], [0, .18]], -5.0, H + .12, z); candle(b, -5.0, H + .3, z, .14); }
  b.lathe(M.cerTeal, [[0, 0], [.07, 0], [.09, .1], [.05, .2], [.06, .24], [0, .24]], -5.05, H + .12, -.75); b.lathe(M.cerTerra, [[0, 0], [.06, 0], [.08, .08], [.04, .16], [0, .16]], -5.0, H + .12, .8);
  b.cyl(M.wood, .07, .07, .02, -5.0, H + .13, .45, 0, 0, 0, 10); b.cyl(M.wood, .07, .07, .02, -5.0, H + .33, .45, 0, 0, 0, 10); b.lathe(plain(0xe6eef5, .05, 0, { transparent: true, opacity: .45 }), [[0, 0], [.05, .01], [.01, .1], [.05, .19], [0, .2]], -5.0, H + .13, .45);
  const emb = new THREE.Mesh(new THREE.BoxGeometry(.6, .04, 1.0), M.ember); emb.position.set(-5.35, .14, 0); root.add(emb); hearth.emb = emb;
  hearth.light = light(0xff8a3c, 1.6, 11, -4.85, .8, 0);
  hearth.fl = []; for (let k = 0; k < 5; k++) { const sp2 = new THREE.Sprite(flameMat); sp2.position.set(-5.35 + (k % 2) * .08, .48, -.3 + k * .15); root.add(sp2); hearth.fl.push({ sp: sp2, ph: R() * 9, s: .9 + R() * .5 }); }
  hearth.halo = new THREE.Sprite(haloAmber); hearth.halo.position.set(-5.1, .6, 0); hearth.halo.scale.setScalar(1.8); root.add(hearth.halo);
  hearth.sp = []; for (let k = 0; k < 14; k++) { const s2 = new THREE.Sprite(sparkMat); s2.scale.setScalar(.04); s2.visible = false; root.add(s2); hearth.sp.push({ s: s2, t: 9, v: new THREE.Vector3() }); }
  coll(-5.8, -4.55, -1.6, 1.6); it.done(); hearth.a = it.a;
 }
 // chimney smoke
 const smoke = []; for (let k = 0; k < 9; k++) { const s = new THREE.Sprite(smokeMat.clone()); mats.push(s.material); s.position.set(-5.45, RIDGE + 1.9, 0); roofG.add(s); smoke.push({ s, t: k / 9 }); }

 /* ============================================ 3 · HOUSE_05 Archive shelf */
 const archive = { t: 0 };
 {
  const it = item({ id: 'HOUSE_05', x: -4.75, z: 3.0, r: 1.7, stand: [-3.6, 3.0], look: [-5.6, 1.3, 3.0], label: TEXT.HOUSE_05.prompt,
   use() { archive.t = 3.2; tone(330, .3, .03); return finish('HOUSE_05', SFX.HOUSE_05 + ' ' + line('HOUSE_05')); } });
  const { b, g: ag } = it.part(XI0, 0, 3.0); let picked = false;
  bookcase(b, 2.5, 2.55, (bb, d, y0, z, w, hh) => { if (!picked && y0 > 1.0 && y0 < 1.5 && Math.abs(z) < .3) { picked = true; archive.z = z + .04; archive.y = y0 + .14; return true; } return false; });
  const bp = it.part(XI0 + .2 + .03, archive.y || 1.2, 3.0 + (archive.z || 0));
  bp.b.box(M.books[0], .28, .28, .07, 0, 0, 0); bp.b.box(M.brass, .282, .02, .072, 0, .09, 0); bp.b.box(M.brass, .282, .02, .072, 0, -.09, 0); bp.b.box(plain(0xefe5cc, .9), .26, .26, .072, -.012, 0, 0);
  archive.book = bp.g; archive.x0 = bp.g.position.x;
  slot('hall.archive', { x: XI0 + .38, z: 3.0, ry: PI / 2, w: 2.3, d: .74, h: 2.39, hide: [ag] }); it.done(); archive.a = it.a;
 }

 /* ========================================= 4 · HOUSE_10 star-chart rug */
 const rug = { rot: 0, target: 0, uses: 0, slide: 0, slideT: 0 }, bsmt = { found: 0, k: 0, lid: null, pit: null };
 {
  const it = item({ id: 'HOUSE_10', x: -2.45, z: -.55, r: .95, stand: [-1.65, -.3], look: [-3.4, 0, -.2], label: TEXT.HOUSE_10.prompt,
   use() { rug.target += .5; tone(262, .4, .02); if (!bsmt.found && ++rug.uses >= 3) { bsmt.found = 1; rug.slideT = 2.2; tone(110, .6, .05); return 'The rug will not lie flat. You drag it aside: an iron ring set into the flagstones, and a square seam around it.'; } return finish('HOUSE_10', SFX.HOUSE_10 + ' ' + line('HOUSE_10')); } });
  const { b, g: bg } = it.part(-3.6, FL + .004, 0); rug.base = bg;
  b.geo(new THREE.CircleGeometry(1.5, 72), M.rug, 0, 0, 0, -PI / 2);
  const top = it.part(-3.6, FL + .008, 0); top.b.geo(new THREE.CircleGeometry(1.42, 72), M.rugTop, 0, 0, 0, -PI / 2); rug.top = top.g;
  it.done(); rug.a = it.a;
 }
 // fireside: a chair and the Keeper's chair turned to the hearth, and a low side table
 for (const s of [-1, 1]) { const x = -3.45, z = s * .78, ry = -PI / 2 + s * .45, b = fbk(x, 0, z, ry); armchair(b); b.done(); blob(x, z, 1.0, 1.0);
  slot(s < 0 ? 'hall.fireChair' : 'hall.keeperChair', { x, z, ry, w: .8, d: .72, h: 1.35, hide: [b.g] }); }
 {
  const b = fbk(-3.5, 0, 2.15); b.lathe(M.wood, [[0, 0], [.22, 0], [.22, .03], [.04, .06], [.03, .3], [.05, .5], [.03, .56], [.28, .58], [.28, .62], [0, .62]], 0, 0, 0);
  b.cyl(M.linen, .02, .02, .3, .05, .65, -.05, PI / 2, .4, 0, 8); b.cyl(M.linen, .02, .02, .28, -.04, .65, .06, PI / 2, -.7, 0, 8);
  b.lathe(M.cerCream, [[0, 0], [.03, 0], [.045, .05], [.04, .06], [0, .06]], .1, .62, .08); blob(-3.5, 2.15, .8, .8); b.done();
  slot('hall.sideTable', { x: -3.5, z: 2.15, w: .56, d: .6, h: .62, hide: [b.g] });
 }

 /* =============================================== 5 · HOUSE_09 lantern */
 const lantern = { sw: 0, v: 0, flare: 0 };
 {
  const LX = -2.25, LZ = 2.75;
  const it = item({ id: 'HOUSE_09', x: LX, z: LZ, r: 1.5, stand: [LX + .3, LZ - 1.3], look: [LX, 2.2, LZ], label: TEXT.HOUSE_09.prompt,
   use() { lantern.v += 1.4; lantern.flare = 1; tone(880, .25, .03); tone(1320, .2, .02, .08); return finish('HOUSE_09', SFX.HOUSE_09 + ' ' + line('HOUSE_09')); } });
  const p = it.part(LX, CEIL - .02, LZ); const b = p.b;
  b.cyl(M.iron, .06, .06, .03, 0, 0, 0, 0, 0, 0, 10);
  for (let k = 0; k < 9; k++) b.tor(M.iron, .022, .005, 0, -.05 - k * .07, 0, 0, (k % 2) * PI / 2, 0, TAU, 4, 10);
  const body = b.sub(0, -.95, 0); lanternBody(body, 1.05);
  b.geo(sphG(.205, 20, 12), piercedMat, 0, -.95, 0);
  b.sph(M.lampGlass, .1, 0, -.95, 0); lantern.g = p.g;
  const f = flame(0, -.95 - .03, 0, 1.2, p.g, false); lantern.flame = f;
  const h = new THREE.Sprite(haloAmber); h.position.set(0, -.95, 0); h.scale.setScalar(1.1); p.g.add(h); lantern.halo = h;
  lantern.light = light(0xffb060, 1.0, 9, LX, CEIL - 1.0, LZ); p.g.attach ? 0 : 0;
  it.done(); lantern.a = it.a;
 }

 /* ===================================== 6 · HOUSE_06 dining table, set for four */
 const table = { t: 0 };
 {
  const TX = -2.2, TZ = -3.3;
  const it = item({ id: 'HOUSE_06', x: TX, z: TZ + 1.3, r: 1.7, stand: [TX, TZ + 1.75], look: [TX, .8, TZ], label: TEXT.HOUSE_06.prompt,
   use() { table.t = 3.4; table.ripple = 1; tone(392, .3, .03); return finish('HOUSE_06', SFX.HOUSE_06 + ' ' + line('HOUSE_06')); } });
  const tbody = it.part(TX, 0, TZ, PI / 2), tb = tbody.b;
  tb.box(M.wood, 1.0, .07, 2.6, 0, .76, 0, 0, 0, 0, 'z'); tb.box(M.wood, .86, .12, 2.44, 0, .66, 0, 0, 0, 0, 'z');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tb.lathe(M.wood, [[0, 0], [.045, 0], [.04, .08], [.028, .14], [.05, .3], [.03, .46], [.042, .52], [.04, .62], [0, .62]], sx * .41, 0, sz * 1.15, 1, 10);
  tb.box(M.wood, .05, .05, 2.2, 0, .14, 0, 0, 0, 0, 'z');
  const ttop = it.part(TX, 0, TZ, PI / 2), b = ttop.b;
  b.box(M.velvet, .36, .006, 1.94, 0, .797, 0); for (const sz of [-1, 1]) { b.box(M.velvet, .36, .22, .006, 0, .69, sz * .975); b.box(M.brass, .36, .015, .008, 0, .575, sz * .977); }
  // candelabra
  b.lathe(M.brass, [[0, 0], [.08, 0], [.07, .02], [.02, .05], [.015, .3], [.03, .32], [0, .33]], 0, .8, 0);
  for (const s of [-1, 1]) { b.tor(M.brass, .11, .01, s * .0, 1.1, s * .11 * 0, 0, PI / 2 * 0, 0, 0); }
  b.box(M.brass, .018, .018, .36, 0, 1.08, 0); for (const z of [-.18, 0, .18]) { b.cyl(M.brass, .03, .02, .04, 0, 1.1 + (z ? 0 : .06), z, 0, 0, 0, 8); candle(b, 0, 1.12 + (z ? 0 : .06), z, .16); }
  // bread board, cheese, fruit bowl, jug
  b.box(M.wood, .3, .025, .42, -.06, .81, .5, 0, .2, 0, 'x'); b.sph(M.bread, .11, -.06, .87, .5, 1.5, .62, .9, 12, 8);
  for (let k = 0; k < 4; k++) b.box(M.bread, .02, .1, .13, .06 + k * .025, .87, .38 + k * .01, 0, .2, 0);
  b.geo(new THREE.CylinderGeometry(.1, .1, .07, 12, 1, false, 0, 1.3), M.cheese, .05, .86, .66, 0, .5, 0);
  b.lathe(M.cerTeal, [[0, 0], [.06, 0], [.14, .06], [.15, .09], [.13, .08], [.05, .02], [0, .02]], .05, .8, -.5);
  for (let k = 0; k < 7; k++) { const a = k * 2.1, r = k ? .07 : 0; b.sph([M.apple, M.pear, M.grape][k % 3], k % 3 === 2 ? .03 : .045, .05 + Math.cos(a) * r, .88 + (k ? 0 : .03), -.5 + Math.sin(a) * r); }
  b.lathe(M.cerCream, [[0, 0], [.06, 0], [.08, .08], [.06, .17], [.035, .22], [.05, .25], [0, .25]], -.3, .8, -.15); b.tor(M.cerCream, .05, .01, -.37, .97, -.15, 0, 0, PI / 2, PI * 1.2, 4, 10);
  // four places: plates, cups (one holds river water)
  for (const [px, pz, ry] of [[-.33, -.45, 0], [-.33, .45, 0], [.33, -.45, 0], [.33, .45, 0]]) {
   b.cyl(M.cerCream, .11, .085, .015, px, .805, pz, 0, ry, 0, 20); b.tor(M.cerIndigo, .1, .006, px, .815, pz, PI / 2, 0, 0, TAU, 4, 24);
   b.lathe(M.brassOld, [[0, 0], [.03, 0], [.012, .02], [.012, .07], [.04, .09], [.042, .14], [0, .14]], px + Math.sign(px) * .13 * -1 + .0, .8, pz + .14 * Math.sign(pz));
  }
  const cup = new THREE.Mesh(new THREE.CircleGeometry(.036, 16), new THREE.MeshBasicMaterial({ color: 0x5fb8c8 })); cup.rotation.x = -PI / 2; cup.position.set(TX + .45 + .14, .935, TZ + .33 - .13); root.add(cup); table.cup = cup; mats.push(cup.material);
  // four chairs; the near one slides out when you sit
  const seats = [[-.6, .85, PI], [.6, .85, PI], [-.6, -.85, 0], [.6, -.85, 0]];   // north pair face south, south pair face north
  seats.forEach(([x, z, ry], i) => { const p = it.part(TX + x, 0, TZ + z, ry), c = it.part(0, 0, 0, 0, p.g); chair(c.b, M.velvet); if (i === 1) table.chair = p.g; blob(TX + x, TZ + z, .7, .7);
   slot('hall.seat' + i, { x: 0, z: 0, parent: p.g, w: .55, d: .62, h: 1.08, nc: 1, hide: [c.g] }); });
  table.chairZ = table.chair.position.z;
  slot('hall.table', { x: TX, z: TZ, ry: PI / 2, w: .98, d: 2.68, h: .8, nc: 1, hide: [tbody.g], top: [ttop.g] });
  blob(TX, TZ, 3.0, 1.6); coll(TX - 1.36, TX + 1.36, TZ - 1.17, TZ + 1.17); it.done(); table.a = it.a;
  // dining candle light
  table.light = light(0xffb468, .7, 7, TX, 1.6, TZ);
 }

 /* ------------------------------------- kitchen dresser and hanging herbs */
 {
  const b = fbk(XI0 + .27, 0, -3.75, PI / 2);
  b.box(M.wood, 2.0, .86, .5, 0, .43, 0, 0, 0, 0, 'x'); b.box(M.wood, 2.1, .05, .56, 0, .885, .02, 0, 0, 0, 'x');
  for (let k = 0; k < 3; k++) { b.box(M.wood, .58, .62, .02, -.64 + k * .64, .42, .255, 0, 0, 0, 'y'); b.box(M.beam, .5, .54, .01, -.64 + k * .64, .42, .262, 0, 0, 0, 'y'); b.sph(M.brass, .02, -.42 + k * .64, .48, .27); }
  b.box(M.wood, 1.9, .04, .24, 0, 1.6, -.13, 0, 0, 0, 'x'); b.box(M.wood, 1.9, .04, .24, 0, 2.05, -.13, 0, 0, 0, 'x');
  for (let k = 0; k < 6; k++) { b.cyl(k % 2 ? M.cerIndigo : M.cerCream, .13, .13, .015, -.8 + k * .32, 1.75, -.19, -1.35, 0, 0, 20); b.tor(M.brassOld, .125, .006, -.8 + k * .32, 1.75, -.185, -1.35 + PI / 2, 0, 0, TAU, 4, 24); }
  for (let k = 0; k < 5; k++) b.lathe([M.cerTeal, M.cerTerra, M.cerCream][k % 3], [[0, 0], [.05, 0], [.07, .07], [.05, .16], [.035, .2], [.045, .22], [0, .22]], -.8 + k * .4, 2.07, -.13, .9 + (k % 2) * .3);
  b.lathe(M.cerTeal, [[0, 0], [.1, 0], [.17, .14], [.15, .3], [.08, .4], [.1, .45], [0, .45]], -.7, .91, 0); b.lathe(M.cerTerra, [[0, 0], [.08, 0], [.12, .1], [.07, .25], [0, .25]], .2, .91, .02);
  b.lathe(M.wood, [[0, 0], [.18, 0], [.2, .05], [.19, .07], [0, .02]], .7, .91, 0); for (let k = 0; k < 3; k++) b.sph(M.bread, .06, .65 + k * .06, .97, -.02 + (k % 2) * .05, 1.3, .7, 1);
  for (let k = 0; k < 5; k++) { b.cyl(M.rope, .004, .004, .25, -.8 + k * .4, 2.5, .05, 0, 0, 0, 4); b.cyl(k % 2 ? M.leaf : M.leafDark, .06, .015, .28, -.8 + k * .4, 2.24, .05, PI, 0, 0, 6); }
  b.box(M.wood, 1.9, .04, .04, 0, 2.63, .05, 0, 0, 0, 'x');
  b.done(); blob(XI0 + .3, -3.75, .7, 2.2);
  slot('hall.kitchen', { x: XI0 + .38, z: -3.75, ry: PI / 2, w: 2.0, d: .74, h: 2.39, hide: [b.g] });
  // big water jar and a stool by the dresser
  const j = fbk(-5.4, 0, -2.3); j.lathe(M.cerTerra, [[0, 0], [.14, 0], [.24, .2], [.22, .5], [.13, .62], [.15, .66], [0, .66]], 0, 0, 0); j.done(); blob(-5.4, -2.3, .6, .6);
  slot('hall.water', { x: -5.4, z: -2.3, w: .66, d: .59, h: .82, hide: [j.g] });
 }
 // comet-eye tapestry on the interior wall above the dining table end
 S.add(new THREE.PlaneGeometry(.85, 1.7), M.tapestry, T(1 - IW / 2 - .01, 1.95, -2.5, 0, -PI / 2, 0));

 /* =========================================== 7 · HOUSE_11 basket hoist */
 const basket = { t: -1 };
 {
  const o = WIN.hall, X = (o.a + o.b) / 2, Zo = HD + WT / 2 + .85;
  const it = item({ id: 'HOUSE_11', x: X, z: ZI1 - .2, r: 1.5, stand: [X + .7, ZI1 - 1.1], look: [X, 1.4, HD + .5], label: TEXT.HOUSE_11.prompt,
   use() { if (basket.t >= 0) return 'The rope is still paying out.'; basket.t = 0; basket.load = lastPhase() === 'night' || R() < .3; tone(520, .5, .03); tone(470, .6, .02, .25); return finish('HOUSE_11', SFX.HOUSE_11 + ' ' + line('HOUSE_11')); } });
  // davit arm, brace and pulley outside, rope coil inside
  sb.box(M.beam, .14, .16, 1.05, X, 2.9, HD + WT / 2 + .45, 0, 0, 0, 'z'); sb.box(M.beam, .1, .1, .9, X, 2.6, HD + WT / 2 + .3, .75, 0, 0, 'z');
  sb.box(M.iron, .2, .2, .03, X, 2.9, HD + WT / 2 + .02);
  sb.tor(M.brass, .09, .02, X, 2.76, Zo, 0, PI / 2, 0, TAU, 6, 20); sb.cyl(M.brass, .015, .015, .16, X, 2.76, Zo, 0, 0, PI / 2, 6); sb.box(M.iron, .14, .14, .02, X, 2.8, Zo, 0, PI / 2);
  sb.tor(M.rope, .12, .02, X + .82, 1.45, ZI1 - .03, 0, 0, 0, TAU, 6, 18); sb.tor(M.rope, .1, .02, X + .82, 1.42, ZI1 - .05, .3, 0, 0, TAU, 6, 18); sb.box(M.iron, .06, .16, .04, X + .82, 1.6, ZI1 - .02);
  coll(X - .25, X + .25, Zo - .25, Zo + .25);   // the hanging basket is at head height: walk round it
  const p = it.part(X, 1.35, Zo); const b = p.b;
  b.lathe(M.wicker, [[.17, 0], [.2, .02], [.23, .26], [.24, .28]], 0, 0, 0, 1, 16); b.cyl(M.wicker, .17, .17, .01, 0, .005, 0, 0, 0, 0, 16);
  b.tor(M.wicker, .2, .012, 0, .27, 0, 0, 0, 0, PI, 6, 14); for (let k = 0; k < 5; k++) b.tor(M.rope, .235 - .007 * k, .006, 0, .05 + k * .05, 0, PI / 2, 0, 0, TAU, 4, 24);
  const loaf = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), M.bread); loaf.scale.set(1.4, .7, .9); loaf.position.y = .1; p.g.add(loaf); basket.loaf = loaf; loaf.visible = false;
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 1, 5), M.rope); rope.position.set(X, 0, Zo); root.add(rope); basket.rope = rope;
  basket.g = p.g; basket.y0 = 1.35; basket.top = 2.7; it.done(); basket.a = it.a;
 }

 /* ======================================================== BEDROOM */
 const BX = -3.0, BZ = -4.62;
 /* ================================================= 8 · HOUSE_03 bed */
 const bed = { dent: 0 };
 {
  const it = item({ id: 'HOUSE_03', x: BX, z: BZ + 1.3, y: LY, r: 1.75, stand: [BX - 1.3, BZ + 1.6], look: [BX, LY + .6, BZ + .9], label: TEXT.HOUSE_03.prompt,
   use() { bed.dent = 1; const ph = lastPhase(); let extra = ''; if (ph === 'night' && hooks.sleep) { try { extra = hooks.sleep() || ''; } catch (e) { } }
    tone(98, .6, .03); return finish('HOUSE_03', SFX.HOUSE_03 + ' ' + line('HOUSE_03') + (extra && ph === 'night' ? ' ' + extra : '')); } });
  const { b, g: bedG } = it.part(BX, LY, BZ);
  const W = M.wood, bw = 1.6, bl = 2.15;
  for (const sx of [-1, 1]) { b.box(W, .1, 1.3, .1, sx * (bw / 2 - .05), .65, .05, 0, 0, 0, 'y'); b.sph(M.brass, .06, sx * (bw / 2 - .05), 1.35, .05); b.box(W, .1, .78, .1, sx * (bw / 2 - .05), .39, bl - .05, 0, 0, 0, 'y'); b.sph(M.brass, .05, sx * (bw / 2 - .05), .83, bl - .05); }
  b.box(W, bw, .26, .06, 0, 1.13, .06, 0, 0, 0, 'x'); b.box(M.velvet, bw - .2, .5, .06, 0, .78, .07);
  { const st = new THREE.Shape(); for (let i = 0; i < 16; i++) { const r = i % 2 ? .07 : .2, a = i * PI / 8 - PI / 2; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } b.geo(new THREE.ShapeGeometry(st), M.brass, 0, .8, .102); }
  b.box(W, bw, .22, .06, 0, .5, bl - .05, 0, 0, 0, 'x'); for (const sx of [-1, 1]) b.box(W, .06, .2, bl - .1, sx * (bw / 2 - .05), .32, bl / 2, 0, 0, 0, 'z');
  b.box(M.linen, bw - .12, .2, bl - .14, 0, .5, bl / 2);
  b.box(M.quilt, bw - .02, .07, bl - .55, 0, .63, bl / 2 + .25);
  for (const sx of [-1, 1]) b.box(M.quilt, .05, .32, bl - .55, sx * (bw / 2 - .01), .45, bl / 2 + .25);
  b.box(M.quilt, bw - .02, .3, .05, 0, .46, bl - .07);
  b.box(M.linen, bw - .04, .075, .2, 0, .64, .55);
  const pil = it.part(BX, LY, BZ); bed.pil = pil.g;
  for (const sx of [-.36, .36]) pil.b.sph(M.linen, .17, sx, .7, .3, 1.35, .45, .85); pil.b.sph(M.velvet, .12, 0, .72, .5, 1.3, .45, .55);
  blob(BX, BZ + 1.08, 2.1, 2.7, LY + .062); slot('loft.bed', { x: BX, y: LY, z: BZ + 1.1, w: 1.62, d: 2.22, h: 1.0, hide: [bedG, pil.g] }); it.done(); bed.a = it.a;
  // bedside table with candle, astrolabe and a cup of water
  const t = fbk(BX + 1.3, LY, BZ + .4);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.box(M.wood, .04, .55, .04, sx * .2, .275, sz * .17, 0, 0, 0, 'y');
  t.box(M.wood, .48, .2, .4, 0, .48, 0, 0, 0, 0, 'x'); t.box(M.wood, .52, .03, .44, 0, .595, 0, 0, 0, 0, 'x'); t.sph(M.brass, .018, 0, .48, .205);
  t.lathe(M.brass, [[0, 0], [.06, 0], [.05, .015], [.02, .03], [.02, .05], [0, .05]], -.1, .61, -.05); bed.cf = candle(t, -.1, .66, -.05, .14);
  t.lathe(M.brassOld, [[0, 0], [.03, 0], [.035, .09], [0, .09]], .12, .61, .1);
  t.tor(M.brass, .07, .006, .1, .74, -.08, 0, 0, 0, TAU, 4, 24); t.tor(M.brass, .07, .006, .1, .74, -.08, 0, PI / 2, 0, TAU, 4, 24); t.tor(M.brass, .08, .006, .1, .74, -.08, PI / 2, 0, .4, TAU, 4, 24); t.cyl(M.brass, .006, .006, .12, .1, .66, -.08, 0, 0, 0, 4);
  t.done(); bed.light = light(0xffb468, .55, 6, BX + 1.2, LY + .95, BZ + .4); blob(BX + 1.3, BZ + .4, .7, .6, LY + .062);
  slot('loft.bedside', { x: BX + 1.3, y: LY, z: BZ + .4, w: .56, d: .6, h: .62, hide: [t.g, bed.cf.sp, bed.cf.h] });
  // chest at the foot of the bed (an extra prop: comet shards in the old game)
  const c = fbk(BX, LY, BZ + 2.62);
  c.box(M.wood, 1.1, .42, .46, 0, .21, 0, 0, 0, 0, 'x'); c.geo(new THREE.CylinderGeometry(.23, .23, 1.1, 14, 1, false, 0, PI), M.wood, 0, .42, 0, 0, 0, PI / 2);
  for (const x of [-.35, .35]) { c.box(M.brass, .04, .44, .47, x, .21, 0); c.geo(new THREE.CylinderGeometry(.235, .235, .04, 14, 1, true, 0, PI), M.brass, x, .42, 0, 0, 0, PI / 2); }
  c.box(M.brass, .1, .1, .02, 0, .35, .235); c.done(); blob(BX, BZ + 2.62, 1.3, .7, LY + .062);
  slot('loft.chest', { x: BX, y: LY, z: BZ + 2.62, w: 1.2, d: .55, h: .7, hide: [c.g] });
 }

 /* ============================================ 9 · HOUSE_08 wardrobe */
 const ward = { open: 0, k: 0 };
 {
  const WX = XI0, WZ = 2.35, L = 1.13, WZ0 = WZ - L / 2, WZ1 = WZ + L / 2, D = .62, H = 2.3;
  const it = item({ id: 'HOUSE_08', x: WX + D + .4, z: WZ, y: LY, r: 1.7, stand: [WX + 2.0, WZ], look: [WX + .3, LY + 1.3, WZ], label: () => ward.open ? 'Close wardrobe' : TEXT.HOUSE_08.prompt,
   use() { ward.open ^= 1; tone(ward.open ? 220 : 180, .4, .03); return ward.open ? finish('HOUSE_08', SFX.HOUSE_08 + ' ' + line('HOUSE_08')) : SFX.HOUSE_08c; } });
  const wg = pivot(WX, LY, WZ, 0), { b, g: wbody } = it.part(0, 0, 0, 0, wg);
  b.box(M.wood, D, H, .05, D / 2, H / 2, -L / 2 + .025, 0, 0, 0, 'y'); b.box(M.wood, D, H, .05, D / 2, H / 2, L / 2 - .025, 0, 0, 0, 'y');
  b.box(M.beam, .03, H, L, .015, H / 2, 0); b.box(M.wood, D, .06, L, D / 2, .14, 0); b.box(M.wood, D, .05, L, D / 2, H - .03, 0);
  b.box(M.wood, D + .1, .12, L + .12, D / 2 + .03, H + .06, 0, 0, 0, 0, 'z'); b.box(M.wood, D + .14, .05, L + .16, D / 2 + .04, H + .14, 0, 0, 0, 0, 'z');
  b.box(M.wood, D + .04, .12, L + .04, D / 2 + .01, .06, 0, 0, 0, 0, 'z');
  b.cyl(M.brass, .015, .015, L - .1, D / 2, H - .25, 0, PI / 2, 0, 0, 8);
  // cloaks on hangers: the grey cloak always on top
  M.cloaks.forEach((m, i) => { const z = -L / 2 + .18 + i * .19; b.box(M.wood, .02, .02, .3, D / 2, H - .28, z, 0, PI / 2, 0); b.box(m, .1, 1.2 - (i % 2) * .25, .34, D / 2 + (i === 0 ? .06 : 0), H - .92 + (i % 2) * .12, z, 0, PI / 2 + (i - 2) * .04, 0); b.sph(m, .1, D / 2, H - .36, z, 1, .6, 1.6); });
  for (const s of [-1, 1]) {
   const dp = it.part(D, 0, s * (L / 2 - .01), 0, wg); const db = dp.b, w = L / 2 - .02;
   db.box(M.doorWood, .04, H - .2, w, .02, (H - .2) / 2 + .1, -s * w / 2); db.box(M.wood, .02, H - .7, w - .14, .045, H / 2, -s * w / 2);
   db.box(M.brass, .02, .02, w - .2, .058, H * .73, -s * w / 2); db.box(M.brass, .02, .02, w - .2, .058, H * .3, -s * w / 2);
   { const st = new THREE.Shape(); for (let i = 0; i < 16; i++) { const r = i % 2 ? .035 : .1, a = i * PI / 8; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } db.geo(new THREE.ShapeGeometry(st), M.brass, .057, H * .52, -s * w / 2, 0, PI / 2, 0); }
   db.sph(M.brass, .025, .07, 1.15, -s * (w - .07));
   if (s < 0) ward.d0 = dp.g; else ward.d1 = dp.g; ward.hide = (ward.hide || [wbody]).concat(dp.g);
  }
  blob(WX + .45, WZ, .9, 2.0, LY + .062); slot('loft.wardrobe', { x: WX + .47, y: LY, z: WZ, ry: PI / 2, w: 2.0, d: .94, h: 2.25, hide: ward.hide }); it.done(); ward.a = it.a;
 }

 /* ==== 10 · HOUSE_04 writing desk (loft) and HALL_04 the Steward's desk (Records Room) ==== */
 function makeDesk(id, DX, DZ, Y, spec) {
  const st = { t: 0 }, ry = spec.ry || 0, fx = Math.sin(ry), fz = Math.cos(ry);   // (fx, fz): the way the writer faces
  const it = item({ id, x: DX - fx * .5, z: DZ - fz * .5, y: Y, r: 1.5, stand: [DX - fx * 1.5, DZ - fz * 1.5], look: [DX, Y + .9, DZ], label: spec.label, use() { return spec.use(st); } });
  const body = it.part(DX, Y, DZ, ry), { b, g: dg } = it.part(DX, Y, DZ, ry), bb = body.b;
  bb.box(M.wood, 1.35, .05, .6, 0, .76, 0, 0, 0, 0, 'x'); bb.box(M.wood, 1.25, .14, .52, 0, .665, 0, 0, 0, 0, 'x');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bb.lathe(M.wood, [[0, 0], [.03, 0], [.025, .06], [.035, .3], [.022, .6], [.03, .64], [0, .64]], sx * .6, 0, sz * .24, 1, 8);
  for (let k = 0; k < 3; k++) bb.sph(M.brass, .015, -.4 + k * .4, .665, -.265);
  b.geo(new THREE.PlaneGeometry(.26, .33), M.paper, -.05, .787, -.05, -PI / 2, 0, .12);
  b.cyl(M.cerIndigo, .03, .035, .05, .22, .81, .05, 0, 0, 0, 12); b.cyl(plain(0x101018, .2), .02, .02, .002, .22, .836, .05, 0, 0, 0, 10);
  // closed books, open ledger (extra prop), a small astrolabe
  for (let k = 0; k < 3; k++) b.box(M.books[k + 1], .22, .05, .3, .48, .81 + k * .05, .1, 0, k * .2);
  b.box(M.books[0], .36, .02, .26, -.42, .795, .05, 0, -.15); b.box(plain(0xefe5cc, .9), .34, .022, .24, -.42, .805, .05, 0, -.15);
  b.cyl(M.brass, .1, .1, .008, .36, .79, -.17, 0, 0, 0, 24); b.tor(M.brass, .1, .006, .36, .795, -.17, PI / 2, 0, 0, TAU, 4, 24); b.box(M.brass, .18, .005, .01, .36, .8, -.17, 0, .7);
  b.lathe(M.brass, [[0, 0], [.045, 0], [.04, .012], [.015, .03], [.015, .04], [0, .04]], .52, .785, -.05); st.cf = candle(b, .52, .825, -.05, .1, dg);
  const qp = it.part(DX + .2 * fz + .02 * fx, Y + .82, DZ - .2 * fx + .02 * fz, ry); qp.b.geo(new THREE.ConeGeometry(.012, .28, 6), plain(0xf4efe4, .8), 0, .1, 0, 0, 0, -.5); qp.b.cyl(M.brass, .004, .002, .05, -.07, -.03, 0, 0, 0, -.5, 4); st.quill = qp.g; st.qx = qp.g.position.x;
  // desk chair
  const W = spec.w || 1.35, Dd = spec.d || .6;
  if (!spec.noChair) { const cx = DX - fx * .62, cz = DZ - fz * .62, cp = fbk(cx, Y, cz, ry); chair(cp, M.velvet); cp.done(); blob(cx, cz, .7, .7, Y + .062);
   st.chair = slot(spec.name + 'Chair', { x: cx, y: Y, z: cz, ry, w: .55, d: .62, h: 1.08, hide: [cp.g] }); }
  blob(DX, DZ, Math.abs(fz) * W + Math.abs(fx) * Dd + .15, Math.abs(fx) * W + Math.abs(fz) * Dd + .15, Y + .062);
  st.slot = slot(spec.name, { x: DX, y: Y, z: DZ, ry: ry + (spec.my || 0), w: spec.mw || W, d: spec.md || Dd, h: .78, hide: [body.g], top: [dg, qp.g] });
  it.done(); st.a = it.a;
  return st;
 }
 const desk = makeDesk('HOUSE_04', 2.7, 3.25, LY, { name: 'loft.desk', mw: 1.0, md: 1.2, label: TEXT.HOUSE_04.prompt, use(st) { st.t = 2.5; paper.write(); return finish('HOUSE_04', SFX.HOUSE_04 + ' ' + line('HOUSE_04')); } });
 const hall = { closed: 0, prevPh: null, sign: null };
 const hh = () => hooks.hall || {};
 const sdesk = makeDesk('HALL_04', 4.5, 2.4, 0, { name: 'office.desk', ry: -PI / 2, noChair: 1, w: 1.6, d: .7, mw: .98, md: 2.0, my: PI / 2, label: () => hh().steward && hh().steward() ? TEXT.HALL_04.prompt : TEXT.HALL_04.promptEmpty,
  use(st) { st.t = 2.5; tone(330, .25, .03); let r = null; try { r = hh().steward ? hh().steward() : null; } catch (e) { } return r ? SFX.HALL_04 + ' ' + r : TEXT.HALL_04.empty; } });

 /* ============================================= 11 · HOUSE_07 window seat (loft, under the east oculus) */
 const seat = { open: 0, k: 0 };
 {
  const o = WIN.seat, SZg = (o.a + o.b) / 2, SX = 5.45, SZ = .66;
  sb.box(M.lime, WT + .06, o.y0, o.b - o.a + .02, HW, o.y0 / 2, SZg);   // the ground window keeps its sill block
  const it = item({ id: 'HOUSE_07', x: SX - .2, z: SZ, y: LY, r: 1.5, stand: [SX - 1.4, SZ], look: [HW, LY + 1.85, 0], label: () => seat.open ? 'Close the window' : TEXT.HOUSE_07.prompt,
   use() { seat.open ^= 1; tone(seat.open ? 660 : 440, .3, .02); return seat.open ? finish('HOUSE_07', SFX.HOUSE_07 + ' ' + line('HOUSE_07')) : SFX.HOUSE_07c; } });
  const { b } = it.part(0, LY, 0);
  b.box(M.wood, .62, .06, 1.12, SX, .42, SZ, 0, 0, 0, 'z');
  for (const sz of [-.5, .5]) b.box(M.wood, .58, .4, .05, SX, .2, SZ + sz, 0, 0, 0, 'y');
  b.box(M.velvet, .56, .1, 1.0, SX, .5, SZ);
  b.sph(M.velvet, .2, XI1 - .08, .75, SZ - .3, .5, .9, 1.0); b.sph(M.linen, .18, XI1 - .08, .73, SZ + .28, .5, .9, 1.0); b.sph(M.quilt, .15, SX - .1, .62, SZ + .05, 1.2, .5, 1);
  // casement: a round glazed leaf in the oculus, hinged at its north rim, opening inward
  const cp = it.part(XI1 + .02, 5.15, -.38, 0), cg = new THREE.CircleGeometry(.38, 24); cg.translate(.38, 0, 0); const cg2 = cg.clone();
  cp.b.geo(cg, M.glassOut, 0, 0, 0, 0, -PI / 2, 0); cp.b.geo(cg2, M.glassIn, 0, 0, 0, 0, PI / 2, 0, -1, 1, 1);
  cp.b.tor(M.brass, .38, .022, 0, 0, .38, 0, PI / 2, 0, TAU, 6, 28); cp.b.sph(M.brass, .028, 0, 0, .72);
  seat.leaf = cp.g;
  // brass telescope on a tripod beside the roof window (an extra prop)
  const tb = bld(S, T(3.75, LY, 3.55));
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; tb.box(M.wood, .03, 1.15, .03, Math.cos(a) * .18, .55, Math.sin(a) * .18, 0, -a, .17, 'y'); }
  tb.cyl(M.brass, .045, .035, .85, 0, 1.18, 0, 0, .9, 1.2, 14); tb.cyl(M.brass, .055, .055, .05, -.33, 1.31, .26, 0, .9, 1.2, 14); tb.sph(M.brass, .04, 0, 1.12, 0);
  lcoll(3.5, 4.0, 3.3, 3.8);
  lcoll(SX - .34, XI1, SZ - .6, SZ + .6);
  it.done(); seat.a = it.a;
 }

 /* =========================================================== BATH */
 /* ======================================== 12 · HOUSE_12 wash basin */
 const basin = { rip: 0 };
 const waterU = (f) => ({ uTime: { value: 0 }, uFlow: { value: f }, uVision: { value: 0 }, uHi: { value: 0 }, uNight: { value: 0 }, uCol: { value: new THREE.Color(FLOWC[1]) } });
 const WATER_V = `uniform float uTime,uFlow,uVision;varying vec2 vP;varying float vH;
void main(){vP=position.xy;float r=length(vP);float amp=.003+.02*uFlow*uFlow+.02*uVision;
float h=sin(r*18.-uTime*(2.+5.*uFlow))*amp*(1.-r)+sin(vP.x*9.+uTime*(1.+3.*uFlow))*amp*.6*uFlow+sin(vP.y*13.-uTime*4.)*amp*.4*uFlow*uFlow;
vec3 p=position;p.z+=h;vH=h/(amp+1e-4);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
 const WATER_F = `uniform float uTime,uFlow,uVision,uHi,uNight;uniform vec3 uCol;varying vec2 vP;varying float vH;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hs(i),hs(i+vec2(1,0)),u.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),u.x),u.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+1.7;a*=.5;}return s;}
void main(){float r=length(vP);if(r>1.)discard;float t=uTime,f=uFlow;
float tw=uVision*3.2*(1.-r);float c=cos(tw),s=sin(tw);vec2 q=mat2(c,-s,s,c)*vP;
vec2 adv=vec2(t*(.02+.8*f),0.);
float n=fb(q*3.+adv),n2=fb(q*7.+adv*1.7+3.1);
float rip=sin(r*26.-t*(1.8+3.*f))*(.15+.6*smoothstep(.15,.45,f))*(1.-.5*smoothstep(.7,1.,f));
float ca=pow(1.-abs(sin(n*7.+n2*5.+t*(.4+f))),7.);
vec3 deep=uCol*.16+vec3(.01,.02,.05);
vec3 col=mix(deep,uCol,.32+.38*n+.12*rip+.1*vH);
col+=ca*uCol*.4*(1.-.5*f);
float fo=smoothstep(.72-.3*f,.9-.2*f,n2*.7+n*.5+.08*rip)*smoothstep(.35,.85,f);
float sp=smoothstep(.55,0.,length(vP-vec2(.8,0.)))*f;fo=max(fo,sp*smoothstep(.35,.8,n2+f*.3));
col=mix(col,vec3(.93,.98,1.),clamp(fo,0.,1.)*(.45+.55*f));
float rf=smoothstep(.6,0.,length(vP-vec2(-.2,.15)+vec2(n-.5,n2-.5)*.3*f))*(1.-f)*.5;
col+=rf*mix(vec3(.75,.85,1.),vec3(.35,.45,.8),uNight);
col*=.55+.45*smoothstep(1.,.72,r);
float wave=.5+.5*sin(r*14.-t*6.);
col+=uVision*(uCol*1.1*wave*(1.-r)+vec3(.9,1.,1.)*smoothstep(.3,0.,r)*(.6+.4*sin(t*4.)));
col+=uHi*.1*vec3(1.,.85,.6);
float a=mix(.8,.95,f)*smoothstep(1.,.97,r);
gl_FragColor=vec4(col,a);}`;
 function water(rad, uni) { const m = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: WATER_V, fragmentShader: WATER_F, transparent: true, depthWrite: false }); mats.push(m); const g = new THREE.PlaneGeometry(2, 2, 40, 40); disposables.push(g); const me = new THREE.Mesh(g, m); me.scale.set(rad, rad, 1); me.rotation.x = -PI / 2; me.renderOrder = 3; return me; }
 {
  const BXX = 3.0, BZ = -.12 - IW / 2 - .3;
  const it = item({ id: 'HOUSE_12', x: BXX, z: BZ - .3, r: 1.25, stand: [BXX + .2, BZ - 1.4], look: [BXX, .9, BZ], label: TEXT.HOUSE_12.prompt,
   use() { basin.rip = 1; tone(784, .4, .02); return finish('HOUSE_12', SFX.HOUSE_12 + ' ' + line('HOUSE_12')); } });
  const { b } = it.part(BXX, 0, BZ);
  b.lathe(M.lime, [[0, 0], [.2, 0], [.2, .06], [.12, .1], [.09, .3], [.08, .6], [.14, .7], [0, .7]], 0, 0, 0, 1, 16);
  b.lathe(M.cerCream, [[0, 0], [.1, 0], [.22, .06], [.27, .14], [.28, .17], [.25, .17], [.21, .1], [.08, .05], [0, .05]], 0, .68, 0, 1, 24);
  b.tor(M.brass, .275, .012, 0, .855, 0, PI / 2, 0, 0, TAU, 6, 32);
  b.cyl(M.brass, .015, .015, .2, 0, 1.02, .2, PI / 2, 0, 0, 8); b.cyl(M.brass, .018, .012, .08, 0, .98, .1, 0, 0, 0, 8); b.sph(M.brass, .03, 0, 1.06, .28);
  basin.u = waterU(.08); const w = water(.24, basin.u); w.position.set(BXX, .82, BZ); root.add(w);
  // mirror (an extra prop), towel rail with a striped towel, soap dish
  const mr = new THREE.ShapeGeometry(archShape(-.3, .3, 1.25, 2.15), 16); b.geo(mr, M.mirror, 0, 0, .28);
  const mf = new THREE.ExtrudeGeometry((() => { const s = archShape(-.36, .36, 1.2, 2.21); s.holes.push(archShape(-.3, .3, 1.25, 2.15)); return s; })(), { depth: .03, bevelEnabled: false, curveSegments: 16 }); b.geo(mf, M.brass, 0, 0, .265);
  sb.cyl(M.brass, .012, .012, .55, BXX + .7, 1.0, -.12 - IW / 2 - .08, 0, 0, PI / 2, 6); sb.box(M.linen, .45, .5, .02, BXX + .7, .76, -.12 - IW / 2 - .1); sb.box(M.cerIndigo, .45, .04, .021, BXX + .7, .64, -.12 - IW / 2 - .1);
  coll(BXX - .3, BXX + .3, BZ - .3, -.12); it.done(); basin.a = it.a;
 }

 /* ===================================== 13 · HOUSE_13 the divining pool */
 const pool = { vis: 0, vt: 0, flow: .4, step: 1 };
 {
  const PX = POOL.x, PZ = POOL.z, RO = 1.35, RI = 1.05;
  const it = item({ id: 'HOUSE_13', x: PX, z: PZ, r: 2.25, stand: [1.8, -3.1], look: [PX, .3, PZ], label: TEXT.HOUSE_13.prompt,
   use() {
    const f = pool.flowNow(), s = Math.min(3, Math.floor(f * 4)), within = f * 4 - s, weak = s === 0 ? within > .7 : within < .3, nm = STEPS[s];
    pool.vt = 7.5; pool.readStep = s;
    const base = [262, 330, 392, 523][s]; tone(base, 2.4, .05); tone(base * 1.5, 2, .03, .3); tone(base * 2, 1.6, .02, .6);
    let extra = ''; try { extra = hooks.poolExtra ? hooks.poolExtra() || '' : ''; } catch (e) { }
    return finish('HOUSE_13', SFX[nm] + ' The water is ' + nm + '. ' + TEXT.HOUSE_13[weak ? nm + 'Weak' : nm] + (extra ? ' ' + extra : ''));
   } });
  const { b } = it.part(PX, 0, PZ);
  b.lathe(M.lime, [[RI, .07], [RI, .33], [RI + .03, .38], [RI + .1, .41], [RO - .06, .41], [RO, .37], [RO + .02, .06], [RO + .06, .0]], 0, 0, 0, 1, 64);
  b.tor(M.brass, RI + .035, .022, 0, .395, 0, PI / 2, 0, 0, TAU, 8, 72);
  b.tor(M.brass, RO + .015, .018, 0, .22, 0, PI / 2, 0, 0, TAU, 8, 72);
  b.geo(new THREE.CircleGeometry(RI, 48), M.bath, 0, .075, 0, -PI / 2);
  for (const [r0, r1, y] of [[.72, RI, .2], [.85, RI, .3]]) b.geo(latheG([[r0, .07], [r0, y], [r1, y], [r1, .07]], 24, PI * .75, PI * .5), M.bath, 0, 0, 0);
  // four brass notch plates with gem lights: Still, Steady, Swift, Torrent
  pool.gems = [];
  for (let k = 0; k < 4; k++) {
   const a = PI * .25 + k * PI * .5 * .55 - .2, x = Math.cos(a) * (RI + .17), z = Math.sin(a) * (RI + .17);
   b.box(M.brass, .14, .02, .1, x, .415, z, 0, -a, 0); for (let n = 0; n <= k; n++) b.box(M.iron, .012, .022, .06, x + Math.cos(a + PI / 2) * (n - k / 2) * .025, .425, z + Math.sin(a + PI / 2) * (n - k / 2) * .025, 0, -a, 0);
   const gm = new THREE.Mesh(new THREE.SphereGeometry(.028, 10, 8), new THREE.MeshBasicMaterial({ color: 0x1a2030 })); gm.position.set(PX + Math.cos(a) * (RI + .26), .43, PZ + Math.sin(a) * (RI + .26)); root.add(gm); mats.push(gm.material); pool.gems.push(gm);
  }
  pool.u = waterU(.4); pool.w = water(RI, pool.u); pool.w.position.set(PX, .33, PZ); root.add(pool.w);
  // fountain pillar on the east wall with the brass comet-eye spout
  const FX = XI1, FZ = PZ;
  sb.box(M.lime, .36, 1.75, .8, FX - .18, .875, FZ); sb.box(M.lime, .42, .12, .88, FX - .21, 1.8, FZ); sb.box(M.brass, .43, .03, .89, FX - .21, 1.73, FZ);
  sb.geo(new THREE.ShapeGeometry(archShape(-.22, .22, .55, 1.55), 12), M.bath, FX - .362, 0, FZ, 0, -PI / 2, 0);
  sb.cyl(M.brass, .1, .1, .03, FX - .37, 1.15, FZ, 0, 0, PI / 2, 18); sb.cyl(M.brass, .035, .025, .3, FX - .5, 1.1, FZ, 0, 0, PI / 2 + .25, 10);
  sb.sph(plain(0x33c8e8, .2, 0, { emissive: 0x33c8e8, emissiveIntensity: .8 }), .03, FX - .39, 1.15, FZ);
  coll(FX - .4, FX, FZ - .45, FZ + .45);
  // falling stream from spout to pool (a curved ribbon with flowing water)
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector3(FX - .64 - t * .55, 1.05 - t * t * .72, 0)); }
  const n = pts.length, pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = [];
  pts.forEach((p, i) => { for (let s = 0; s < 2; s++) { pos.set([p.x, p.y, s ? .5 : -.5], (i * 2 + s) * 3); uv.set([s, i / (n - 1)], (i * 2 + s) * 2); } if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); sg.setIndex(idx); disposables.push(sg);
  const sm = new THREE.ShaderMaterial({ uniforms: pool.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader: `uniform float uTime,uFlow,uVision;uniform vec3 uCol;varying vec2 vU;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hs(i),hs(i+vec2(1,0)),u.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),u.x),u.y);}
void main(){float e=1.-abs(vU.x*2.-1.);float n=ns(vec2(vU.x*5.,vU.y*9.-uTime*(2.+7.*uFlow)))*.6+ns(vec2(vU.x*11.,vU.y*20.-uTime*(3.+9.*uFlow)))*.4;
vec3 c=mix(uCol*.8,vec3(.95,1.,1.),smoothstep(.55,.9,n)*(.3+.7*uFlow)+uVision*.3);float a=smoothstep(0.,.35,e)*(.35+.5*uFlow+.2*uVision)*(.6+.4*n);gl_FragColor=vec4(c,a);}` });
  mats.push(sm); pool.stream = new THREE.Mesh(sg, sm); pool.stream.position.set(0, 0, FZ); pool.stream.renderOrder = 4; root.add(pool.stream);
  pool.splash = new THREE.Sprite(haloCyan); pool.splash.position.set(FX - 1.19, .4, FZ); root.add(pool.splash);
  // motes that rise during a vision
  const mg = new THREE.BufferGeometry(), mp = new Float32Array(90 * 3); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); disposables.push(mg);
  const mm = new THREE.PointsMaterial({ map: tHalo, color: 0x9fe8ff, size: .09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }); mats.push(mm);
  pool.motes = new THREE.Points(mg, mm); pool.motes.position.set(PX, 0, PZ); pool.motes.frustumCulled = false; root.add(pool.motes);
  pool.mseed = Array.from({ length: 90 }, () => [R() * TAU, R(), .2 + R() * .8]);
  pool.light = light(0x33c8e8, .9, 7, PX, 1.1, PZ);
  pool.halo = new THREE.Sprite(haloCyan); pool.halo.position.set(PX, .5, PZ); pool.halo.scale.setScalar(3.2); root.add(pool.halo);
  coll(PX - RO + .15, PX + RO - .15, PZ - RO + .15, PZ + RO - .15);
  it.done(); pool.a = it.a;
  pool.flowNow = () => { if (lastState.flow != null) return clamp(lastState.flow, 0, 1); try { if (hooks.getFlow) return clamp(+hooks.getFlow() || 0, 0, 1); } catch (e) { } return .4; };
 }
 // bath furnishings: towel bench, olive in the corner, a wall lantern, tall jar
 {
  const b = fbk(1.95, 0, ZI0 + .27);
  b.box(M.wood, 1.2, .06, .4, 0, .45, 0, 0, 0, 0, 'x'); for (const s of [-1, 1]) b.box(M.wood, .06, .42, .36, s * .52, .21, 0, 0, 0, 0, 'y'); b.box(M.wood, 1.1, .03, .3, 0, .12, 0, 0, 0, 0, 'x');
  for (let k = 0; k < 3; k++) { b.box(M.linen, .34, .07, .26, -.32, .52 + k * .07, 0, 0, k * .1); b.box(M.cerIndigo, .345, .015, .26, -.32, .52 + k * .07, 0, 0, k * .1); }
  b.box(M.velvet, .4, .06, .3, .22, .51, 0); b.done(); blob(1.95, ZI0 + .27, 1.4, .6); slot('bath.bench', { x: 1.95, z: ZI0 + .3, ry: PI / 2, w: .5, d: 1.36, h: .5, hide: [b.g] });
  const ol = bld(S); ol.lathe(M.cerIndigo, [[0, 0], [.16, 0], [.22, .1], [.24, .4], [.2, .5], [.22, .54], [0, .54]], XI1 - .35, 0, ZI0 + .35); ol.cyl(M.bark, .025, .04, .9, XI1 - .35, .9, ZI0 + .35, 0, 0, .06, 6);
  for (let k = 0; k < 12; k++) { const a = k * 2.4, r = .08 + (k % 4) * .07; ol.geo(new THREE.IcosahedronGeometry(.12, 0), k % 3 ? M.leaf : M.leafDark, XI1 - .35 + Math.cos(a) * r, 1.2 + (k % 5) * .09, ZI0 + .35 + Math.sin(a) * r, a, a, 0, 1.2, .8, 1); }
  coll(XI1 - .6, XI1, ZI0, ZI0 + .6);
  const lb = bld(S, T(1 + IW / 2 + .12, 1.75, -3.4, 0, PI / 2, 0)); lb.box(M.brass, .05, .05, .2, 0, 0, -.06); const lsub = lb.sub(0, -.25, .06); lanternBody(lsub, .7); lsub.sph(M.lampGlass, .07, 0, 0, 0); lsub.geo(sphG(.14, 16, 10), piercedMat, 0, 0, 0);
  const lh = new THREE.Sprite(haloAmber); lh.position.copy(new THREE.Vector3(0, -.25, .06).applyMatrix4(lb.P)); lh.scale.setScalar(.8); root.add(lh); flames.push({ sp: null, h: lh, s: 2.5, ph: 3, on: 1 });
  const jb = fbk(5.35, 0, -.6); jb.lathe(M.cerTeal, [[0, 0], [.12, 0], [.2, .25], [.17, .6], [.09, .75], [.11, .8], [0, .8]], 0, 0, 0); jb.done();
  blob(5.35, -.6, .55, .55); slot('bath.vase', { x: 5.35, z: -.6, w: .45, d: .45, h: 1.0, hide: [jb.g] });
 }

 /* ============================================== Town Hall: HALL_01 .. HALL_07 */
 const hallLedger = { t: 0 };
 {
  const LXp = .5, LZp = -2.15;
  const it = item({ id: 'HALL_01', x: LXp - .6, z: LZp, r: 1.6, stand: [LXp - 1.2, LZp], look: [LXp, 1.1, LZp], label: TEXT.HALL_01.prompt,
   use() { hallLedger.t = 2; tone(300, .3, .03); let r = ''; try { r = hh().ledger ? hh().ledger() : (extras.ledger ? extras.ledger.fn() : ''); } catch (e) { } return SFX.HALL_01 + ' ' + (r || 'The Crown Chest, the Hearth Fund, the Tower Fund, the Granary Reserve: the columns are still being ruled.'); } });
  const { b } = it.part(LXp, 0, LZp, -PI / 2);
  b.cyl(M.wood, .07, .1, 1.0, 0, .5, 0, 0, 0, 0, 8); b.cyl(M.wood, .2, .24, .08, 0, .04, 0, 0, 0, 0, 12);
  b.box(M.wood, .8, .05, .6, 0, 1.04, .05, -.45, 0, 0, 'x'); b.box(M.wood, .8, .06, .05, 0, .98, .3, 0, 0, 0, 'x');
  b.box(M.books[0], .62, .045, .44, 0, 1.08, .05, -.45, 0, 0); b.box(plain(0xefe5cc, .9), .56, .02, .4, 0, 1.105, .045, -.45, 0, 0);
  b.sph(M.brass, .03, -.38, 1.12, -.2); b.tor(M.brass, .05, .008, .3, .9, .12, 0, PI / 2, 0, TAU, 4, 12);
  coll(LXp - .3, LXp + .3, LZp - .4, LZp + .4); blob(LXp, LZp, .9, 1.0);
  it.done(); hallLedger.a = it.a;
 }
 {
  const BXp = -.2, BZp = ZI0 + .08;
  const it = item({ id: 'HALL_02', x: BXp, z: BZp + 1.0, r: 1.8, stand: [BXp, BZp + 1.6], look: [BXp, 1.6, BZp], label: TEXT.HALL_02.prompt,
   use() { tone(392, .25, .03); let r = ''; try { r = hh().petitions ? hh().petitions() : ''; } catch (e) { } return SFX.HALL_02 + ' ' + (r || 'Three slots on the board, all empty. The town has not yet learned to ask.'); } });
  const { b } = it.part(BXp, 0, BZp, 0);
  b.box(M.wood, 1.5, 1.2, .06, 0, 1.55, 0, 0, 0, 0, 'x'); b.box(M.brass, 1.58, .05, .08, 0, 2.18, 0); b.box(M.brass, 1.58, .05, .08, 0, .93, 0);
  for (let k = 0; k < 3; k++) { b.box(plain(0xefe5cc, .9), .38, .5, .01, -.5 + k * .5, 1.55, .04, 0, 0, (k - 1) * .06); b.sph(M.brass, .018, -.5 + k * .5, 1.78, .055); }
  b.box(M.brass, .5, .08, .02, 0, 2.05, .05);
  it.done();
  const bb = fbk(BXp, 0, ZI0 + .3, PI / 2); bb.box(M.wood, .4, .06, 1.3, 0, .44, 0, 0, 0, 0, 'z'); for (const z of [-.55, .55]) bb.box(M.wood, .36, .42, .07, 0, .21, z, 0, 0, 0, 'y'); bb.done();
  slot('hall.bench', { x: BXp, z: ZI0 + .3, ry: PI / 2, w: .5, d: 1.36, h: .45, hide: [bb.g] });
 }
 {
  const BXp = -.9, BZp = HD + WT / 2 + .12;
  const it = item({ id: 'HALL_06', x: BXp, z: HD + .6, r: 2.0, stand: [BXp, HD + 1.4], look: [BXp, 2.2, BZp], label: TEXT.HALL_06.prompt,
   use() { hallBell.sw = 1; tone(659, 1.1, .06); tone(988, 1.3, .03, .12); let r = ''; try { r = hh().bell ? hh().bell() : ''; } catch (e) { } return SFX.HALL_06 + ' ' + (r || 'It carries to the plaza and down the stair. Heads turn.'); } });
  const { g, b } = it.part(BXp, 2.55, BZp, 0);
  b.box(M.brass, .05, .05, .5, 0, .1, .22); b.box(M.brass, .05, .3, .05, 0, -.05, 0);
  const bp = it.part(BXp, 2.4, BZp + .35, 0); bp.b.lathe(M.brass, [[0, .3], [.05, .28], [.1, .2], [.16, .08], [.2, 0], [.17, 0], [0, .02]], 0, -.3, 0); bp.b.sph(M.brassOld, .035, 0, -.32, 0);
  hallBell.g = bp.g; it.done();
 }
 {
  const SXp = -1.0, SZp = ZI1 - .02;
  const mk = txt => { const c = canvas(128, 64), g = c.getContext('2d'); g.fillStyle = txt === 'OPEN' ? '#6c8a4a' : '#7a3a2a'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#e3c27a'; g.lineWidth = 4; g.strokeRect(3, 3, 122, 58); g.fillStyle = '#f4e6c0'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText(txt, 64, 42); const t = new THREE.CanvasTexture(c); disposables.push(t); return t; };
  hall.tOpen = mk('OPEN'); hall.tShut = mk('CLOSED');
  const sm = new THREE.MeshBasicMaterial({ map: hall.tOpen }); mats.push(sm); hall.sign = sm;
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(.5, .25), sm); sg.rotation.y = PI; sg.position.set(SXp, 1.9, SZp - .03); root.add(sg);
  const it = item({ id: 'HALL_07', x: SXp, z: SZp - .8, r: 1.5, stand: [SXp, SZp - 1.4], look: [SXp, 1.9, SZp], label: () => hall.closed ? 'Open the hall to the town' : 'Close the hall for now',
   use() { hall.closed ^= 1; if (hall.closed) setDoor(0); else setDoor(1); tone(hall.closed ? 180 : 260, .3, .04); return hall.closed ? 'You turn the sign. Petitions and visitors will wait; nothing is lost.' : 'You turn the sign to OPEN. The door stands free for the town.'; } });
  const { b } = it.part(SXp, 0, SZp, 0); b.box(M.brass, .05, .05, .1, 0, 2.05, -.05); b.box(M.wood, .54, .29, .02, 0, 1.9, -.01); it.done();
 }
 { // HALL_05: the stair
  const it = item({ id: 'HALL_05', x: .4, z: STAIR.zb + .5, r: 1.3, stand: [.4, STAIR.zb + 1], look: [.4, 2, 1], label: TEXT.HALL_05.prompt,
   use() { return 'A stone stair, worn in the middle, climbs the east wall to your loft: bed, wardrobe, writing desk and the window under the round eye. It is private; the hall is not.'; } });
  it.done();
 }
 const setDoor = v => { door.open = v; door.col.off = !!v; door.leaf.off = !v; };

 /* ============================================== Records Room: the secretary's office */
 {
  const sh = (x0, x1, name) => { const xc = (x0 + x1) / 2, L = x1 - x0, sb = fbk(0, 0, 0);
   sb.box(M.wood, L, 2.3, .5, xc, 1.15, .4); for (let r = 0; r < 5; r++) { sb.box(M.beam, L - .06, .04, .46, xc, .3 + r * .45, .42); for (let k = 0; k < 7; k++) sb.box(M.books[(k + r) % M.books.length], .09, .3 + (k % 3) * .04, .2, x0 + .12 + k * ((L - .24) / 6), .46 + r * .45, .45, 0, 0, 0); }
   sb.done(); blob(xc, .5, L + .2, 1.1); slot(name, { x: xc, z: .12 + .37, w: L, d: .74, h: 2.39, hide: [sb.g] }); };
  sh(1.45, 3.75, 'office.shelfA'); sh(3.95, 5.4, 'office.shelfB');
  { const b = fbk(3.05, 0, 4.48, 0); b.box(M.wood, 1.3, .08, .4, 0, .46, 0, 0, 0, 0, 'x'); for (const x of [-.55, .55]) b.box(M.wood, .08, .45, .36, x, .22, 0, 0, 0, 0, 'y'); b.done(); blob(3.05, 4.48, 1.5, .6);
   slot('office.bench', { x: 3.05, z: 4.48, ry: PI / 2, w: .5, d: 1.36, h: .45, hide: [b.g] }); }
  { const b = fbk(1.5, 0, 1.75, PI / 2); b.box(M.wood, 1.1, .42, .46, 0, .21, 0, 0, 0, 0, 'x'); b.geo(new THREE.CylinderGeometry(.23, .23, 1.1, 14, 1, false, 0, PI), M.wood, 0, .42, 0, 0, 0, PI / 2);
   for (const x of [-.35, .35]) b.box(M.brass, .04, .44, .47, x, .21, 0); b.done(); blob(1.5, 1.75, .7, 1.3);
   slot('office.chest', { x: 1.5, z: 1.75, ry: PI / 2, w: 1.3, d: .75, h: .75, hide: [b.g] }); }
  slot('office.lamp', { x: 5.35, z: 4.35, w: .5, d: .5, h: 2.0 });
  slot('office.stool', { x: 5.3, z: 3.35, w: .45, d: .45, h: .45 });
  officeLamp = light(0xffcf90, .7, 8, 3.6, 2.5, 2.4);
 }

 /* ============================================== the secret cellar (found under the rug) */
 const BY = -3.2, BR = { x0: -5.6, x1: -1.4, z0: -3.2, z1: 2.2 };
 const bcoll = (...a) => { cLv = -1; const r = coll(...a); cLv = 0; return r; };
 {
  // hatch: pit, lid and ring, hidden until the rug is moved
  const pit = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshBasicMaterial({ color: 0x050403 })); pit.rotation.x = -PI / 2; pit.position.set(-3.6, FL + .01, 0); pit.visible = false; root.add(pit); mats.push(pit.material); bsmt.pit = pit;
  const lp = pivot(-4.0, FL + .02, 0), lk = new Kit(), lb = bld(lk);
  lb.box(M.doorWood, .8, .05, .8, .4, 0, 0, 0, 0, 0, 'x'); lb.box(M.iron, .8, .02, .05, .4, .03, .25); lb.box(M.iron, .8, .02, .05, .4, .03, -.25); lb.tor(M.brass, .07, .01, .55, .06, 0, PI / 2, 0, 0, TAU, 5, 16);
  lk.build(lp); lp.visible = false; bsmt.lid = lp;
  // the room: stone walls, flagged floor, barrels, racks, a chart table, a lantern
  const w = (x0, x1, z0, z1) => sb.box(M.lime, x1 - x0, 3.2, z1 - z0, (x0 + x1) / 2, BY + 1.6, (z0 + z1) / 2);
  w(BR.x0 - .3, BR.x1 + .3, BR.z0 - .3, BR.z0); w(BR.x0 - .3, BR.x1 + .3, BR.z1, BR.z1 + .3); w(BR.x0 - .3, BR.x0, BR.z0, BR.z1); w(BR.x1, BR.x1 + .3, BR.z0, BR.z1);
  sb.box(M.flag, BR.x1 - BR.x0, .1, BR.z1 - BR.z0, (BR.x0 + BR.x1) / 2, BY - .05, (BR.z0 + BR.z1) / 2);
  for (const x of [-4.2, -2.8]) sb.box(M.beam, .22, .24, BR.z1 - BR.z0, x, BY + 3.08, (BR.z0 + BR.z1) / 2, 0, 0, 0, 'z');
  for (let k = 0; k < 4; k++) { const bx = BR.x0 + .5 + k * .75, bz = BR.z1 - .5, sb = fbk(0, 0, 0); sb.cyl(M.wood, .3, .3, .8, bx, BY + .4, bz, 0, 0, 0, 12); sb.tor(M.iron, .3, .02, bx, BY + .2, bz, PI / 2, 0, 0, TAU, 4, 16); sb.tor(M.iron, .3, .02, bx, BY + .6, bz, PI / 2, 0, 0, TAU, 4, 16); sb.done(); slot('cellar.barrel' + k, { x: bx, y: BY, z: bz, w: .66, d: .66, h: .85, hide: [sb.g] }); }
  slot('cellar.crate', { x: -2.0, y: BY, z: BR.z1 - .5, ry: .2, w: .88, d: .64, h: .8 });
  { const r = fbk(0, 0, 0); r.box(M.wood, .5, 2.0, 2.4, BR.x0 + .35, BY + 1.0, -1.7); for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) r.cyl(M.cerTeal, .045, .045, .3, BR.x0 + .6, BY + .35 + k * .38, -2.6 + j * .55, PI / 2, 0, 0, 6); r.done();
   slot('cellar.rack', { x: BR.x0 + .37, y: BY, z: -1.7, ry: PI / 2, w: 2.3, d: .74, h: 2.39, hide: [r.g] }); }
  { const t = fbk(0, 0, 0); t.box(M.wood, 1.7, .08, .9, -2.4, BY + .85, -2.2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.box(M.wood, .08, .85, .08, -2.4 + sx * .75, BY + .42, -2.2 + sz * .35, 0, 0, 0, 'y'); t.done();
   const tp = fbk(0, 0, 0); tp.box(plain(0xe6d8b0, .9), 1.3, .015, .7, -2.4, BY + .9, -2.2, 0, .1, 0); tp.done();
   slot('cellar.table', { x: -2.4, y: BY, z: -2.2, ry: PI / 2, w: .95, d: 1.75, h: .88, hide: [t.g], top: [tp.g] }); }
  bcoll(BR.x0 - .3, BR.x1 + .3, BR.z0 - .3, BR.z0); bcoll(BR.x0 - .3, BR.x1 + .3, BR.z1, BR.z1 + .3); bcoll(BR.x0 - .3, BR.x0, BR.z0, BR.z1); bcoll(BR.x1, BR.x1 + .3, BR.z0, BR.z1);
  bcoll(-3.95, -3.25, .3, .55);
  { const lb2 = bld(S, T(-2.4, BY + 3.0, -2.2)); lb2.cyl(M.iron, .01, .01, .5, 0, .25, 0, 0, 0, 0, 5); lanternBody(lb2.sub(0, -.1, 0), .7); }
  bsmt.light = light(0xffb468, 1.1, 8, -2.4, BY + 2.6, -2.2);
  // ladder up
  sb.box(M.wood, .06, 3.2, .06, -3.9, BY + 1.6, .42); sb.box(M.wood, .06, 3.2, .06, -3.3, BY + 1.6, .42); for (let k = 0; k < 9; k++) sb.box(M.wood, .6, .04, .05, -3.6, BY + .3 + k * .33, .42);
  const goto = (x, y, z) => { const p = lastState.player; if (!p) return; const o = toW(x, z); p.x = o.x; p.z = o.z; p.y = O.y + y; if (p.vy != null) p.vy = 0; };
  const dn = item({ id: 'HALL_B0', x: -3.6, z: 0, y: 9999, r: 1.3, stand: [-3.6, 1], look: [-3.6, 0, 0], label: 'Lift the hatch and climb down', use() { goto(-3.6, BY + .06, .9); tone(130, .5, .04); return 'You lift the lid and climb down the ladder into cool, still air. Somebody built this long before the hall.'; } });
  dn.done(); bsmt.dn = dn.a;
  const up = item({ id: 'HALL_B1', x: -3.6, z: .9, y: BY, r: 1.5, stand: [-3.6, 1.2], look: [-3.6, BY + 2, .4], label: 'Climb up to the hall', use() { goto(-3.6, .06, -1.1); tone(196, .4, .04); return 'You climb back into the lamplight of the hall.'; } });
  up.done();
  const tb = item({ id: 'HALL_B2', x: -2.4, z: -1.5, y: BY, r: 1.5, stand: [-2.4, -1.2], look: [-2.4, BY + .9, -2.2], label: 'Study the old chart', use() { return 'A chart of the cliff drawn in a hand older than the town: the Murmur and the Deep Roar marked, and a third line of water running below where you stand, never named. (Lore thread: rewrite.)'; } });
  tb.done();
 }


 /* ======================================================= Keeper's upgrades and civic stages
  * Each is a group that stays hidden until the game calls setExt(id, stage): 0 none, 1 scaffold, 2 built.
  * garden, floor2 (proper second storey), tower (quarters at the top), turret (bell turret),
  * h1 (Moot loggia), h2 (forecourt and gallery), h3 (side halls: Readings Desk, Chancery). */
 const EXT = {}, gy = (x, z) => { if (!hooks.groundY) return 0; const w = toW(x, z); try { const h = hooks.groundY(w.x, w.z); return h == null ? 0 : h - O.y; } catch (e) { return 0; } };
 function ext(id, parent) {
  const e = { id, stage: 0, k: new Kit(), sk: new Kit(), g: new THREE.Group(), sg: new THREE.Group(), cols: [], acts: [] };
  e.b = bld(e.k); e.sb = bld(e.sk); (parent || root).add(e.g); (parent || root).add(e.sg); e.g.visible = e.sg.visible = false; EXT[id] = e; return e;
 }
 const ecoll = (e, x0, x1, z0, z1, lv) => { const r = coll(x0, x1, z0, z1); r.lv = lv === undefined ? 0 : lv; r.off = true; e.cols.push(r); return r; };
 const eact = (e, spec) => { const it = item(spec); it.done(); it.a.y0 = it.a.y; it.a.y = 9999; e.acts.push(it.a); return it.a; };
 const scaffold = (e, x0, x1, z0, z1, h, y0 = 0) => { const sbb = e.sb; for (let x = x0; x <= x1 + .01; x += Math.max(1.2, (x1 - x0) / Math.ceil((x1 - x0) / 2))) for (const z of [z0, z1]) sbb.box(M.wood, .08, h, .08, x, y0 + h / 2, z, 0, 0, 0, 'y');
  for (let z = z0; z <= z1 + .01; z += Math.max(1.2, (z1 - z0) / Math.ceil((z1 - z0) / 2))) for (const x of [x0, x1]) sbb.box(M.wood, .08, h, .08, x, y0 + h / 2, z, 0, 0, 0, 'y');
  for (let y = 1.6; y < h; y += 1.8) { sbb.box(M.wood, x1 - x0, .06, .3, (x0 + x1) / 2, y0 + y, z0); sbb.box(M.wood, x1 - x0, .06, .3, (x0 + x1) / 2, y0 + y, z1); sbb.box(M.wood, .3, .06, z1 - z0, x0, y0 + y, (z0 + z1) / 2); sbb.box(M.wood, .3, .06, z1 - z0, x1, y0 + y, (z0 + z1) / 2); } };

 // --- Second storey: walls rise 3.2 m, the roof, gables and cupola lift, the loft becomes a full floor
 const F2 = 3.2;
 {
  const e = ext('floor2'), k = e.k, b = e.b, WIN2 = { front: [[-5.15, -4.05], [2.15, 3.25]], back: [[-2.3, -.9], [3.1, 4.4]], east: [[-.55, .55]], west: [] };
  for (const key of ['front', 'back', 'east', 'west']) {
   const W = WALLS[key], holes = WIN2[key].map(([a, bb]) => ({ a, b: bb, y0: .8, top: 2.5 }));
   const g = new THREE.ExtrudeGeometry(wallShape(W.a0, W.a1, F2, [], holes), { depth: WT, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -WT / 2);
   k.add(g, M.lime, T(...wp(W, 0, WH, 0), 0, wry(W), 0));
   const outward = W.axis === 'x' ? W.o > 0 : W.o < 0, up = new THREE.Matrix4().makeTranslation(0, WH, 0);
   for (const o of holes) { const gS = new THREE.ShapeGeometry(archShape(o.a, o.b, o.y0, o.top), 12), gI = gS.clone(); k.add(gS, M.glassOut, up.clone().multiply(wallM(W, 0, !outward))); k.add(gI, M.glassIn, up.clone().multiply(wallM(W, 0, outward)));
    const p = wp(W, (o.a + o.b) / 2, WH + o.y0 - .05, W.o * (WT / 2 + .06)); b.box(M.slate, W.axis === 'x' ? o.b - o.a + .3 : .24, .09, W.axis === 'x' ? .24 : o.b - o.a + .3, p[0], p[1], p[2]); }
  }
  for (const key of ['front', 'back']) { const W = WALLS[key]; b.box(M.slate, 2 * HW + WT + .14, .14, .1, 0, WH + .02, W.c + W.o * (WT / 2 + .04)); }
  for (const key of ['east', 'west']) { const W = WALLS[key]; b.box(M.slate, .1, .14, 2 * HD + WT + .14, W.c + W.o * (WT / 2 + .04), WH + .02, 0); }
  b.box(M.slate, 1.0, F2, 1.1, -5.45, WH + F2 / 2, 0);
  scaffold(e, -HW - .9, HW + .9, -HD - .9, HD + .9, WH + F2 + 1.2);
 }

 // --- Bell turret on the ridge, over the hall (rides on the roof)
 {
  const e = ext('turret', roofG), b = e.b, x = -2.0, y = RIDGE + .1;
  b.box(M.lime, 1.1, .9, 1.1, x, y + .3, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(M.lime, .16, 1.3, .16, x + sx * .45, y + 1.4, sz * .45, 0, 0, 0, 'y');
  b.box(M.lime, 1.2, .14, 1.2, x, y + 2.1, 0); b.geo(new THREE.ConeGeometry(.95, 1.4, 4), M.copper, x, y + 2.85, 0, 0, PI / 4, 0);
  b.sph(M.brass, .06, x, y + 3.6, 0); b.lathe(M.brass, [[0, .5], [.08, .48], [.18, .35], [.28, .12], [.34, 0], [.3, 0], [0, .03]], x, y + .85, 0); b.sph(M.iron, .05, x, y + .86, 0);
  e.sb.box(M.wood, .06, 3.6, .06, x - .8, y + 1.2, .8, 0, 0, 0, 'y'); e.sb.box(M.wood, .06, 3.6, .06, x + .8, y + 1.2, -.8, 0, 0, 0, 'y'); e.sb.box(M.wood, 1.8, .06, .3, x, y + 1.8, .8);
 }

 // --- Great Garden behind the hall: wall, beds, orchard, pond, pergola, skeps, glasshouse
 {
  const e = ext('garden'), b = e.b, X0 = -6.6, X1 = 6.6, Z0 = -15.0, Z1 = -5.4;
  const wallRun = (xa, za, xb, zb2) => { const L = Math.hypot(xb - xa, zb2 - za), n = Math.max(1, Math.round(L / 1.6)); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, x = xa + (xb - xa) * (t0 + t1) / 2, z = za + (zb2 - za) * (t0 + t1) / 2, y = gy(x, z), ax = Math.abs(xb - xa) > Math.abs(zb2 - za);
    b.box(M.lime, ax ? L / n + .02 : .4, 1.0, ax ? .4 : L / n + .02, x, y + .4, z); b.box(M.slate, ax ? L / n + .04 : .5, .08, ax ? .5 : L / n + .04, x, y + .94, z); } };
  wallRun(X0, Z0, X1, Z0); wallRun(X0, Z0, X0, -10.9); wallRun(X0, -9.5, X0, Z1); wallRun(X1, Z0, X1, -10.9); wallRun(X1, -9.5, X1, Z1);
  ecoll(e, X0, X1, Z0 - .2, Z0 + .2); ecoll(e, X0 - .2, X0 + .2, Z0, -10.9); ecoll(e, X0 - .2, X0 + .2, -9.5, Z1); ecoll(e, X1 - .2, X1 + .2, Z0, -10.9); ecoll(e, X1 - .2, X1 + .2, -9.5, Z1);
  const soil = plain(0x4a3424, .95);
  for (const [cx, cz] of [[-4.2, -7.0], [-1.4, -7.0], [1.4, -7.0], [4.2, -7.0]]) { const y = gy(cx, cz); b.box(M.wood, 2.2, .3, 1.1, cx, y + .15, cz); b.box(soil, 2.0, .06, .9, cx, y + .3, cz);
   for (let i = 0; i < 6; i++) b.geo(new THREE.ConeGeometry(.12, .34, 5), i % 2 ? M.leaf : M.leafDark, cx - .8 + i * .32, y + .48, cz + (i % 2 ? .2 : -.2)); ecoll(e, cx - 1.1, cx + 1.1, cz - .55, cz + .55); }
  for (let i = 0; i < 5; i++) { const x = -5 + i * 2.5, z = -13.6, y = gy(x, z); b.cyl(M.bark, .1, .14, 1.6, x, y + .8, z, 0, 0, 0, 7); b.sph(i % 2 ? M.leaf : M.leafDark, .9, x, y + 2.1, z, 1, .8, 1, 10, 8);
   for (let k = 0; k < 4; k++) b.sph(plain(0xd8a23a, .6), .07, x + Math.cos(k * 1.7) * .7, y + 1.9 + (k % 2) * .3, z + Math.sin(k * 1.7) * .7, 1, 1, 1, 6, 4); ecoll(e, x - .2, x + .2, z - .2, z + .2); }
  // the garden pond is the big pond outside the east gate (oort-game/modules/water.js, OORT_WATER 'garden')
  { const x = -3.2, z = -10.2, y = gy(x, z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.box(M.wood, .12, 2.4, .12, x + sx * 1.1, y + 1.2, z + sz * .9, 0, 0, 0, 'y'); ecoll(e, x + sx * 1.1 - .1, x + sx * 1.1 + .1, z + sz * .9 - .1, z + sz * .9 + .1); }
   for (const sz of [-1, 1]) b.box(M.wood, 2.6, .1, .12, x, y + 2.4, z + sz * .9); for (let k = 0; k < 6; k++) b.box(M.wood, .08, .08, 2.1, x - 1.1 + k * .44, y + 2.5, z);
   for (let k = 0; k < 10; k++) b.sph(k % 2 ? M.leaf : M.leafDark, .25, x - 1.1 + (k * .37) % 2.2, y + 2.55, z - .8 + (k * .53) % 1.6, 1, .5, 1, 6, 4);
   b.box(M.wood, 1.5, .08, .4, x, y + .45, z); for (const sx of [-.65, .65]) b.box(M.wood, .08, .45, .35, x + sx, y + .22, z, 0, 0, 0, 'y'); }
  for (const [x, z] of [[5.6, -6.6], [5.6, -7.6]]) { const y = gy(x, z); b.box(M.wood, .5, .5, .5, x, y + .25, z); b.geo(new THREE.ConeGeometry(.28, .5, 10), plain(0xc9a35a, .9), x, y + .75, z); }
  { const x = 4.6, z = -13.0, y = gy(x, z), w = 2.4, d = 1.6, h = 1.8; for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(M.brass, .05, h, .05, x + sx * w / 2, y + h / 2, z + sz * d / 2, 0, 0, 0, 'y');
   b.geo(new THREE.BoxGeometry(w, h, d), M.glassIn, x, y + h / 2, z); b.geo(new THREE.ConeGeometry(Math.hypot(w, d) / 2, .7, 4), M.glassIn, x, y + h + .35, z, 0, PI / 4, 0, 1, 1, d / w); ecoll(e, x - w / 2, x + w / 2, z - d / 2, z + d / 2); }
  eact(e, { id: 'HALL_G1', x: 0, z: -10.2, y: gy(0, -10.2), r: 2.4, stand: [0, -9], look: [0, 1, -12], label: 'Walk in the garden', use() { tone(523, .4, .02); return 'Thyme and fennel by the path, pears ripening on the orchard row, bees busy at the skeps. The pond holds the sky.' + (hooks.gardenExtra ? ' ' + (hooks.gardenExtra() || '') : ''); } });
  scaffold(e, X0, X1, Z0, Z1, 1.8, gy(0, -10));
 }

 // --- Quarters tower beside the east gable: spiral stair, private room at the top, balcony
 const TW = { x: 8.6, z: 1.0, r: 2.2, top: 9.0, pitch: 3.0, y0: 0 };
 {
  const e = ext('tower'), b = e.b, k = e.k; TW.y0 = gy(TW.x, TW.z); const y0 = TW.y0, H = TW.top + 3.2;
  const wm = M.lime.clone(); wm.side = THREE.DoubleSide; mats.push(wm);
  const door = .42; // radians either side of +z left open at the foot
  k.add(new THREE.CylinderGeometry(TW.r, TW.r + .1, 2.5, 28, 1, true, door, TAU - 2 * door), wm, T(TW.x, y0 + 1.25, TW.z));
  k.add(new THREE.CylinderGeometry(TW.r, TW.r, H - 2.5, 28, 1, true), wm, T(TW.x, y0 + 2.5 + (H - 2.5) / 2, TW.z));
  b.cyl(M.slate, TW.r + .18, TW.r + .18, .16, TW.x, y0 + H, TW.z, 0, 0, 0, 28); b.geo(new THREE.ConeGeometry(TW.r + .45, 3.6, 28), M.copper, TW.x, y0 + H + 1.9, TW.z);
  b.sph(M.brass, .12, TW.x, y0 + H + 3.8, TW.z); b.cyl(M.brass, .025, .025, .7, TW.x, y0 + H + 4.1, TW.z, 0, 0, 0, 6);
  b.box(M.lime, .9, .3, .5, TW.x, y0 + 2.6, TW.z + TW.r);
  // spiral stair and newel
  b.cyl(M.lime, .42, .42, TW.top, TW.x, y0 + TW.top / 2, TW.z, 0, 0, 0, 12);
  const steps = Math.round(TW.top / TW.pitch * 14);
  for (let i = 0; i < steps; i++) { const th = (i + .5) / 14 * TAU, h = (i + 1) / 14 * TW.pitch; b.box(M.wood, .5, .1, 1.5, TW.x + Math.sin(th) * 1.2, y0 + h - .05, TW.z + Math.cos(th) * 1.2, 0, th, 0, 'z'); }
  // the room at the top: floor (open over the last quarter turn), bed, chest, desk, rug, windows
  k.add(new THREE.CircleGeometry(TW.r - .02, 32, PI / 2, 1.5 * PI), M.boards, T(TW.x, y0 + TW.top, TW.z, -PI / 2, 0, 0));
  { const x = TW.x + .9, z = TW.z - .2, y = y0 + TW.top; b.box(M.wood, 1.0, .35, 1.9, x, y + .2, z); b.box(M.quilt, .95, .12, 1.4, x, y + .43, z + .2); b.sph(M.linen, .25, x, y + .48, z - .6, 1.3, .4, .8); b.box(M.wood, 1.0, .8, .08, x, y + .55, z - .95); }
  { const x = TW.x - 1.0, z = TW.z - .9, y = y0 + TW.top; b.box(M.wood, .9, .06, .5, x, y + .76, z, 0, .6, 0, 'x'); b.box(M.wood, .8, .7, .06, x, y + .38, z, 0, .6, 0); b.box(M.books[1], .2, .05, .28, x, y + .82, z, 0, .2); }
  b.geo(new THREE.CircleGeometry(.9, 24), M.rugTop, TW.x - .3, y0 + TW.top + .02, TW.z + .3, -PI / 2);
  for (let i = 0; i < 6; i++) { const th = i / 6 * TAU + .3, rr = TW.r - .03; b.geo(new THREE.PlaneGeometry(.6, 1.1), M.glassIn, TW.x + Math.sin(th) * rr, y0 + TW.top + 1.5, TW.z + Math.cos(th) * rr, 0, th + PI, 0); b.geo(new THREE.PlaneGeometry(.6, 1.1), M.glassOut, TW.x + Math.sin(th) * (TW.r + .02), y0 + TW.top + 1.5, TW.z + Math.cos(th) * (TW.r + .02), 0, th, 0); }
  for (let i = 0; i < 4; i++) { const th = i / 4 * TAU + 1.2; b.geo(new THREE.PlaneGeometry(.18, .7), M.glassOut, TW.x + Math.sin(th) * (TW.r + .02), y0 + 2 + i * 2, TW.z + Math.cos(th) * (TW.r + .02), 0, th, 0); }
  // balcony ring
  b.tor(M.slate, TW.r + .6, .3, TW.x, y0 + TW.top - .1, TW.z, PI / 2, 0, 0, TAU, 4, 40); b.tor(M.brass, TW.r + .85, .03, TW.x, y0 + TW.top + .95, TW.z, PI / 2, 0, 0, TAU, 4, 40);
  for (let i = 0; i < 24; i++) { const th = i / 24 * TAU; b.box(M.brass, .03, 1.0, .03, TW.x + Math.sin(th) * (TW.r + .85), y0 + TW.top + .45, TW.z + Math.cos(th) * (TW.r + .85), 0, 0, 0, 'y'); }
  // walls as colliders (all levels): a ring of short rectangles, the door left open
  for (let i = 0; i < 24; i++) { const th = (i + .5) / 24 * TAU; if (th < door + .05 || th > TAU - door - .05) continue; const cx = TW.x + Math.sin(th) * (TW.r + .12), cz = TW.z + Math.cos(th) * (TW.r + .12); const r = ecoll(e, cx - .3, cx + .3, cz - .3, cz + .3); r.lv = null; }
  e.light = light(0xffc47a, 0, 7, TW.x, y0 + TW.top + 2.2, TW.z);
  eact(e, { id: 'HALL_T1', x: TW.x + .9, z: TW.z - .2, y: y0 + TW.top, r: 1.6, stand: [TW.x, TW.z], look: [TW.x + .9, y0 + TW.top + .4, TW.z], label: 'Lie down in the tower bed',
   use() { tone(98, .6, .03); let x = ''; if (lastPhase() === 'night' && hooks.sleep) { try { x = hooks.sleep() || ''; } catch (er) { } } return 'The bed is high and the wind goes round the tower like a slow hand.' + (x ? ' ' + x : ''); } });
  eact(e, { id: 'HALL_T2', x: TW.x - .6, z: TW.z + 1.2, y: y0 + TW.top, r: 1.6, stand: [TW.x, TW.z], look: [TW.x, y0 + TW.top + 1.5, TW.z + 3], label: 'Look out from the tower',
   use() { return (hooks.towerView ? hooks.towerView() : '') || 'The whole cliff spreads below: roofs, smoke, the river\'s white mouth, the sea.'; } });
  scaffold(e, TW.x - TW.r - .6, TW.x + TW.r + .6, TW.z - TW.r - .6, TW.z + TW.r + .6, H + 1, y0);
 }

 // --- H1 Moot loggia: an arcaded porch hall before the door
 const LG = { x0: -3.9, x1: 3.9, z0: HD + WT / 2, z1: HD + 5.2 };
 {
  const e = ext('h1'), b = e.b, y = gy(0, HD + 2.6), hgt = 3.4;
  b.box(M.flag, LG.x1 - LG.x0, .1, LG.z1 - LG.z0, 0, y + .05, (LG.z0 + LG.z1) / 2);
  for (let i = 0; i < 6; i++) { const x = LG.x0 + .2 + i * (LG.x1 - LG.x0 - .4) / 5; b.cyl(M.lime, .17, .2, hgt, x, y + hgt / 2, LG.z1 - .2, 0, 0, 0, 12); b.box(M.lime, .5, .2, .5, x, y + hgt, LG.z1 - .2); b.box(M.lime, .5, .12, .5, x, y + .06, LG.z1 - .2); ecoll(e, x - .22, x + .22, LG.z1 - .42, LG.z1 + .02); }
  for (const x of [LG.x0 + .2, LG.x1 - .2]) b.box(M.lime, .4, hgt, .4, x, y + hgt / 2, LG.z0 + .3);
  b.box(M.beam, LG.x1 - LG.x0 + .3, .35, .4, 0, y + hgt + .25, LG.z1 - .2, 0, 0, 0, 'x');
  b.box(M.ceiling, LG.x1 - LG.x0 + .4, .12, LG.z1 - LG.z0 + .3, 0, y + hgt + .5, (LG.z0 + LG.z1) / 2 + .1, -.06, 0, 0, 'x');
  { const g = new THREE.PlaneGeometry(LG.x1 - LG.x0 + .5, LG.z1 - LG.z0 + .5); e.k.add(g, M.roof, T(0, y + hgt + .58, (LG.z0 + LG.z1) / 2 + .1, -PI / 2 - .06, 0, 0)); }
  for (const sx of [-1, 1]) { const x = sx * (LG.x1 - .55); b.box(M.wood, .45, .08, 3.2, x, y + .46, (LG.z0 + LG.z1) / 2 + .2); for (const dz of [-1.3, 1.3]) b.box(M.wood, .4, .45, .08, x, y + .22, (LG.z0 + LG.z1) / 2 + .2 + dz, 0, 0, 0, 'y'); ecoll(e, x - .25, x + .25, LG.z0 + 1, LG.z1 - 1); }
  { const x = 2.2, z = LG.z0 + 1.6; b.cyl(M.wood, .07, .1, 1.0, x, y + .5, z, 0, 0, 0, 8); b.box(M.wood, .7, .05, .5, x, y + 1.05, z, -.45, 0, 0, 'x'); b.box(M.books[2], .55, .04, .38, x, y + 1.09, z, -.45, 0, 0); ecoll(e, x - .3, x + .3, z - .25, z + .25); }
  eact(e, { id: 'HALL_H1', x: 2.2, z: LG.z0 + 2.3, y, r: 1.5, stand: [2.2, LG.z0 + 2.9], look: [2.2, 1.1, LG.z0 + 1.6], label: 'Read the moot roll', use() { return (hooks.moot ? hooks.moot() : '') || 'The moot roll lists who spoke at the last meeting and what was agreed.'; } });
  scaffold(e, LG.x0 - .3, LG.x1 + .3, LG.z0, LG.z1 + .3, hgt + 1.2, y);
 }
 // --- H2 Forecourt and gallery: paving with three mouths, lamps, a balustraded gallery on the loggia roof
 {
  const e = ext('h2'), b = e.b, z0 = LG.z1 + .1, z1 = LG.z1 + 4.5, x0 = -7.0, x1 = 7.0;
  for (let x = x0; x < x1 - .01; x += 1.0) for (let z = z0; z < z1 - .01; z += 1.0) { const y = gy(x + .5, z + .5); b.box(((x + z) | 0) % 2 ? M.flag : M.slate, .98, .08, .98, x + .5, y + .04, z + .5); }
  for (const [x, z] of [[x0 + .4, z0 + .4], [x1 - .4, z0 + .4], [x0 + .4, z1 - .4], [x1 - .4, z1 - .4]]) { const y = gy(x, z); b.cyl(M.iron, .05, .07, 2.6, x, y + 1.3, z, 0, 0, 0, 8); const l = b.sub(x, y + 2.7, z); lanternBody(l, .7); ecoll(e, x - .12, x + .12, z - .12, z + .12); }
  const yg = gy(0, HD + 2.6) + 3.4 + .64;
  b.box(M.wood, LG.x1 - LG.x0 + .3, .07, .07, 0, yg + .9, LG.z1 + .05, 0, 0, 0, 'x'); for (let i = 0; i <= 14; i++) b.box(M.wood, .05, .9, .05, LG.x0 - .1 + i * (LG.x1 - LG.x0 + .2) / 14, yg + .45, LG.z1 + .05, 0, 0, 0, 'y');
  for (const sx of [-1, 1]) b.box(M.wood, .07, .07, LG.z1 - LG.z0, sx * (LG.x1 + .1), yg + .9, (LG.z0 + LG.z1) / 2, 0, 0, 0, 'z');
  { const x = .65, z = HD + WT / 2 + .02; b.box(M.iron, .7, .7, .05, x, 1.6, z); for (let i = 0; i < 5; i++) b.box(M.iron, .03, .7, .07, x - .28 + i * .14, 1.6, z + .02, 0, 0, 0, 'y'); }
  scaffold(e, x0, x1, z0, z1, 1.0, gy(0, (z0 + z1) / 2));
 }
 // --- H3 Side halls flanking the loggia: Readings Desk (west) and Chancery (east)
 {
  const e = ext('h3'), b = e.b;
  const pav = (cx, id, label, text) => { const w = 3.6, d = 4.6, z0 = HD + WT / 2 + .2, cz = z0 + d / 2, y = gy(cx, cz), h = 3.2;
   b.box(M.flag, w, .1, d, cx, y + .05, cz); b.box(M.lime, w, h, .3, cx, y + h / 2, z0 + .15); for (const sx of [-1, 1]) b.box(M.lime, .3, h, d, cx + sx * (w / 2 - .15), y + h / 2, cz);
   for (const sx of [-1, 1]) b.box(M.lime, .9, h, .3, cx + sx * (w / 2 - .45), y + h / 2, z0 + d - .15); b.box(M.lime, w, .9, .3, cx, y + h - .45, z0 + d - .15);
   b.box(M.ceiling, w + .3, .12, d + .3, cx, y + h + .06, cz); b.geo(new THREE.ConeGeometry(Math.hypot(w, d) / 2 + .3, 1.6, 4), M.roof, cx, y + h + .9, cz, 0, PI / 4, 0, w / Math.hypot(w, d) * 1.4, 1, d / Math.hypot(w, d) * 1.4);
   b.box(M.wood, 1.4, .06, .7, cx, y + .78, cz - .6); for (const sx of [-1, 1]) b.box(M.wood, .06, .75, .6, cx + sx * .6, y + .38, cz - .6, 0, 0, 0, 'y'); b.box(M.books[3], .3, .05, .4, cx - .3, y + .84, cz - .6); b.box(plain(0xefe5cc, .9), .45, .01, .32, cx + .2, y + .82, cz - .6);
   ecoll(e, cx - w / 2, cx + w / 2, z0, z0 + .3); ecoll(e, cx - w / 2, cx - w / 2 + .3, z0, z0 + d); ecoll(e, cx + w / 2 - .3, cx + w / 2, z0, z0 + d); ecoll(e, cx - w / 2, cx - w / 2 + .9, z0 + d - .3, z0 + d); ecoll(e, cx + w / 2 - .9, cx + w / 2, z0 + d - .3, z0 + d); ecoll(e, cx - .75, cx + .75, cz - .95, cz - .25);
   eact(e, { id, x: cx, z: cz + .3, y, r: 1.6, stand: [cx, cz + 1], look: [cx, y + .9, cz - .6], label, use: () => (hooks[id] ? hooks[id]() : '') || text });
   scaffold(e, cx - w / 2 - .3, cx + w / 2 + .3, z0, z0 + d + .3, h + 1.6, y); };
  pav(-6.2, 'HALL_10', 'Sit at the Readings Desk', 'River readings are copied here for the lowland buyers, each sealed with the comet eye.');
  pav(6.4, 'HALL_11', 'Visit the Chancery', 'The Chancellor\'s clerks keep the charters, the seals and the Court\'s letters.');
 }
 function setExt(id, stage) {
  const e = EXT[id]; if (!e) return; e.stage = stage; e.g.visible = stage === 2; e.sg.visible = stage === 1;
  for (const c of e.cols) c.off = stage !== 2; for (const a of e.acts) a.y = stage === 2 ? a.y0 : 9999;
  if (id === 'floor2') { const up = stage === 2 ? F2 : 0; roofG.position.y = up; seat.leaf.position.y = 5.15 + up; LOFT.zmax = stage === 2 ? 4.5 : LOFT.z0; }
  if (id === 'tower' && e.light) e.light.intensity = stage === 2 ? .7 : 0;
 }

 /* ----------------------------------------------------- optional extras */
 const EXTRA_AT = { ledger: [2.2, 2.6, LY], orrery: [-4.2, 0], telescope: [3.75, 3.0, LY], chimes: [-2.3, 4.2], chest: [BX, BZ + 3.1, LY], mirror: [3.0, -.9], stones: [-1.6, -1.2], cards: [-1.1, -1.4] };
 // an orrery on the mantel and star chimes by the door, built always for decoration
 const orr = pivot(-5.0, 1.78 + .32, 0); { const ok = new Kit(), b = bld(ok); b.lathe(M.wood, [[0, 0], [.1, 0], [.1, .03], [.02, .05], [.015, .2], [0, .2]], 0, -.32, 0); for (const [r, i] of [[.16, 0], [.12, 1], [.08, 2]]) b.tor(M.brass, r, .006, 0, 0, 0, i, i * .8, 0, TAU, 4, 32); ok.build(orr); const cg = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), new THREE.MeshBasicMaterial({ color: 0x33c8e8 })); orr.add(cg); mats.push(cg.material); }
 { const b = bld(S, T(-.95, 0, ZI1 - .12)); b.box(M.brass, .04, .04, .5, 0, 2.45, -.25, 0, 0, 0); b.box(M.brass, .42, .03, .03, 0, 2.43, -.48); for (let k = 0; k < 5; k++) { b.cyl(M.rope, .002, .002, .1, -.17 + k * .085, 2.37, -.48, 0, 0, 0, 3); b.cyl(M.brass, .012, .012, .3 + k * .06, -.17 + k * .085, 2.15 - k * .03, -.48, 0, 0, 0, 8); } }
 for (const key in extras) {
  const e = extras[key], at = EXTRA_AT[key]; if (!e || !at || typeof e.fn !== 'function') continue;
  addAction({ id: 'EXTRA_' + key, x: at[0], z: at[1], y: at[2] || 0, r: key === 'orrery' ? 1.95 : 1.2, label: e.label || key, use: () => e.fn() });
 }

 /* --------------------------------------------------------------- build */
 S.build(root); RK.build(roofG); CK.build(ceilG); BK.build(root);
 for (const id in EXT) { const e = EXT[id]; e.k.build(e.g); e.sk.build(e.sg); }
 root.traverse(o => { if (o.isMesh) o.matrixAutoUpdate = true; });

 /* --------------------------------------------------------------- update */
 const HI = new THREE.Color(0xffc98a), FLC = FLOWC.map(c => new THREE.Color(c)), tmpC = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);
 const flowCol = (f, out) => { const x = clamp(f, 0, 1) * 3, i = Math.min(2, x | 0); return out.copy(FLC[i]).lerp(FLC[i + 1], x - i); };
 let clock = 0, ambT = 25 + Math.random() * 25, lastAmb = '';
 const lastPhase = () => phaseOf(lastState);
 const insideLocal = (x, z) => x > -HW && x < HW && z > -HD && z < HD;
 const toL = (x, z) => { const dx = x - O.x, dz = z - O.z; return { x: dx * CR - dz * SR, z: dx * SR + dz * CR }; };
 function update(dt, st) {
  st = st || {}; lastState = st; dt = Math.min(dt || 0, .1); clock += dt;
  const night = clamp(st.night || 0, 0, 1);
  // highlight the item under the player's prompt
  for (const a of actions) { const on = st.focused === a || st.focused === a.id ? 1 : 0; a.hi += (on - a.hi) * Math.min(1, dt * 8);
   if (a.meshes.length && (a.hi > .002 || a._hiOn)) { const k = a.hi * (.16 + .08 * Math.sin(clock * 5)); for (const m of a.meshes) { m.mt.emissive.copy(m.e).multiplyScalar(m.i).lerp(HI, Math.min(1, k * 2.2)); m.mt.emissiveIntensity = 1; } a._hiOn = a.hi > .002; } }
  // hall hours: the door opens at dawn and closes at dusk unless the Keeper turned the sign
  { const ph = phaseOf(st); if (ph !== hall.prevPh) { if (ph === 'dawn' || (hall.prevPh === null && ph === 'day')) { hall.closed = 0; setDoor(1); } else if (ph === 'night' && hall.prevPh !== null) setDoor(0); hall.prevPh = ph; }
   hall.sign.map = hall.closed || !door.open ? hall.tShut : hall.tOpen;
   hallBell.sw = Math.max(0, hallBell.sw - dt * .5); hallBell.g.rotation.z = Math.sin(clock * 9) * .25 * hallBell.sw; hallLedger.t = Math.max(0, hallLedger.t - dt); }
  // door
  door.g.rotation.y += ((door.open ? 1.75 : 0) - door.g.rotation.y) * Math.min(1, dt * 4.5);
  // hearth: flicker, flare, sparks, smoke
  hearth.flare = Math.max(0, hearth.flare - dt * .6);
  const fl = .85 + Math.sin(clock * 9.1) * .07 + Math.sin(clock * 23.7) * .05 + Math.sin(clock * 4.3) * .05 + hearth.flare * .6;
  hearth.light.intensity = 1.05 * fl; hearth.halo.material.opacity = .5 + .2 * fl; hearth.emb.material.color.setRGB(1, .3 + .1 * Math.sin(clock * 3), .08);
  hearth.fl.forEach((f, i) => { const s = f.s * (1 + hearth.flare * .5); f.sp.scale.set(.32 * s * (1 + .12 * Math.sin(clock * 11 + f.ph)), .62 * s * (1 + .18 * Math.sin(clock * 13 + f.ph * 2)), 1); f.sp.position.y = .3 + .3 * s * .62 * .5 + .02 * Math.sin(clock * 7 + i); });
  if (hearth.sparks) { hearth.sparks = 0; for (const s of hearth.sp) { s.t = 0; s.s.position.set(-5.3, .55, (R() - .5) * .5); s.v.set(.4 + R() * .8, 1.2 + R() * 1.6, (R() - .5) * .8); s.s.visible = true; } }
  for (const s of hearth.sp) if (s.t < 1.6) { s.t += dt; s.v.y -= dt * .8; s.s.position.addScaledVector(s.v, dt); s.s.material.opacity = 1 - s.t / 1.6; if (s.t >= 1.6 || s.s.position.y > 1.6) s.s.visible = false; }
  for (const s of smoke) { s.t = (s.t + dt * .09) % 1; const t = s.t; s.s.position.set(-5.45 + t * 1.6, RIDGE + 1.9 + t * 4, t * .8 * Math.sin(clock * .3 + t * 3)); s.s.scale.setScalar(.5 + t * 2.4); s.s.material.opacity = .32 * Math.sin(PI * t) * (1 - night * .5); }
  // candles and lanterns
  for (const f of flames) { const w = 1 + .1 * Math.sin(clock * 12 + f.ph) + .06 * Math.sin(clock * 27 + f.ph * 3); if (f.sp) f.sp.scale.set(.05 * f.s * w, .11 * f.s * (2 - w), 1); if (f.h) f.h.material.opacity = f.ext ? .35 + .65 * night : .8; }
  // lantern swing
  lantern.v += -lantern.sw * 9 * dt - lantern.v * .6 * dt; lantern.sw += lantern.v * dt; lantern.g.rotation.z = lantern.sw * .25; lantern.g.rotation.x = lantern.sw * .12;
  lantern.flare = Math.max(0, lantern.flare - dt * .5); lantern.light.intensity = (.85 + .1 * Math.sin(clock * 8)) * (1 + lantern.flare * .8);
  lantern.light.position.set(-2.25 + Math.sin(lantern.g.rotation.z) * .9, CEIL - 1.0, 2.75 - Math.sin(lantern.g.rotation.x) * .9);
  table.light.intensity = .6 + .05 * Math.sin(clock * 10); bed.light.intensity = .5 + .05 * Math.sin(clock * 11 + 2);
  // rug overlay turns, archive book slides, chair pulls out, quill dips, pillows press
  rug.rot += (rug.target - rug.rot) * Math.min(1, dt * .9); rug.top.rotation.y = rug.rot;
  if (rug.slideT > 0) { const d = Math.min(rug.slideT, dt * 1.2); rug.slideT -= d; rug.slide += d; rug.top.position.x = -3.6 + rug.slide; rug.base.position.x = -3.6 + rug.slide; }
  if (bsmt.found) { bsmt.pit.visible = true; bsmt.lid.visible = true; bsmt.k += (1 - bsmt.k) * Math.min(1, dt * 2); bsmt.lid.rotation.z = bsmt.k * 1.7; bsmt.dn.y = 0; }
  else bsmt.dn.y = 9999;
  if (archive.t > 0) archive.t -= dt; const bo = archive.t > 0 ? smooth(3.2, 2.7, archive.t) * smooth(0, .5, archive.t) : 0; archive.book.position.x = archive.x0 + bo * .2;
  if (table.t > 0) table.t -= dt; const co = table.t > 0 ? smooth(3.4, 2.9, table.t) * smooth(0, .6, table.t) : 0; table.chair.position.z = table.chairZ + co * .35;
  table.ripple = Math.max(0, (table.ripple || 0) - dt * .4); table.cup.scale.setScalar(1 + .15 * table.ripple * Math.sin(clock * 30)); table.cup.material.color.copy(tmpC.set(0x5fb8c8).lerp(WHITE, .3 * table.ripple));
  for (const d of [desk, sdesk]) { if (d.t > 0) d.t -= dt; d.quill.rotation.z = d.t > 0 ? Math.sin(clock * 14) * .12 : 0; d.quill.position.x = d.qx + (d.t > 0 ? Math.sin(clock * 3) * .05 : 0); }
  bed.dent = Math.max(0, bed.dent - dt * .5); bed.pil.scale.y = 1 - .15 * Math.sin(Math.min(1, bed.dent) * PI);
  // wardrobe doors and casement
  ward.k += ((ward.open ? 1 : 0) - ward.k) * Math.min(1, dt * 4); ward.d0.rotation.y = ward.k * 1.6; ward.d1.rotation.y = -ward.k * 1.6;
  seat.k += ((seat.open ? 1 : 0) - seat.k) * Math.min(1, dt * 3); seat.leaf.rotation.y = -seat.k * 1.3;
  // basket hoist: lower to the path, wait, haul back up
  if (basket.t >= 0) { basket.t += dt; const t = basket.t; let y; if (t < 2.2) y = basket.y0 - (basket.y0 - .12) * smooth(0, 2.2, t); else if (t < 3.4) { y = .12; if (basket.load) basket.loaf.visible = true; } else if (t < 5.6) y = .12 + (basket.y0 - .12) * smooth(3.4, 5.6, t); else { y = basket.y0; basket.t = -1; }
   basket.g.position.y = y; basket.g.rotation.y = Math.sin(t * 2) * .2; } else if (basket.loaf.visible && Math.random() < dt * .02) basket.loaf.visible = false;
  { const yb = basket.g.position.y + .28, L = basket.top - yb; basket.rope.scale.y = Math.max(.01, L); basket.rope.position.y = yb + L / 2; }
  // basin
  basin.rip = Math.max(0, basin.rip - dt * .35); basin.u.uTime.value += dt; basin.u.uVision.value = basin.rip * .6; basin.u.uFlow.value = .05 + .25 * basin.rip; basin.u.uCol.value.set(0x8fc8d8); basin.u.uNight.value = night;
  // divining pool: flow, vision, gems, motes, stream, light
  const f = pool.flowNow(); pool.flow += (f - pool.flow) * Math.min(1, dt * 1.5); const fl2 = pool.flow, stp = Math.min(3, Math.floor(fl2 * 4));
  if (pool.vt > 0) pool.vt -= dt; const v = pool.vt > 0 ? smooth(7.5, 6.6, pool.vt) * smooth(0, 1.6, pool.vt) : 0; pool.vis = v;
  const U = pool.u; U.uTime.value += dt * (1 + v * .6); U.uFlow.value = fl2; U.uVision.value = v; U.uNight.value = night; U.uHi.value = pool.a.hi; flowCol(fl2, U.uCol.value);
  pool.light.color.copy(U.uCol.value); pool.light.intensity = (.55 + .9 * fl2 + 1.6 * v) * (stp === 3 ? 1 + .15 * Math.sin(clock * 30) : 1);
  pool.halo.material.opacity = .25 + .35 * fl2 + .5 * v; pool.halo.scale.setScalar(2.8 + v * 1.5);
  pool.gems.forEach((g, k) => { if (k <= stp) { g.material.color.copy(FLC[k]); if (k === stp) g.material.color.multiplyScalar(.75 + .25 * Math.sin(clock * 4) + v * .5); } else g.material.color.set(0x1a2030); });
  pool.stream.scale.z = .05 + .14 * fl2 + .06 * v; pool.stream.visible = fl2 > .02; pool.splash.scale.setScalar(.3 + .9 * fl2); pool.splash.material.opacity = .3 + .5 * fl2;
  const mp = pool.motes.geometry.attributes.position; pool.motes.material.opacity = v * .95;
  if (v > 0) { pool.mseed.forEach((m, i) => { const t = (m[1] + clock * .18 * m[2]) % 1, r = .15 + .85 * m[2] * (1 - t * .6), a = m[0] + clock * (.8 + m[2]) + t * 3; mp.setXYZ(i, Math.cos(a) * r, .35 + t * 2.4, Math.sin(a) * r); }); mp.needsUpdate = true; }
  // lights shake in a Torrent reading
  if (stp === 3) { lantern.v += Math.sin(clock * 17) * dt * .6; }
  // windows: amber from outside at night, sky-tinted from inside
  M.glassOut.emissiveIntensity = night * 1.2; M.glassOut.opacity = 1 + night * 1.6;
  M.glassIn.color.copy(tmpC.set(0xcfe4ff).lerp(new THREE.Color(0x2c3a78), night)); M.lampGlass.color.copy(tmpC.set(0xd9b27a).lerp(new THREE.Color(0xffc47a), .3 + .7 * night));
  M.starDome.emissiveIntensity = M.starFlat.emissiveIntensity = .3 + .3 * night;
  // spinning orrery
  orr.children.forEach((c, i) => { if (c.isMesh && i === 0) { } }); orr.rotation.y += dt * .3;
  // ambient subtitles while the player is inside
  if (st.player && (hooks.subtitle)) { const l = toL(st.player.x, st.player.z);
   if (insideLocal(l.x, l.z) && (st.player.y == null || Math.abs(st.player.y - O.y) < 3)) { ambT -= dt; if (ambT <= 0) { ambT = 45 + Math.random() * 40; const ph = phaseOf(st), d = st.dayF; const ok = TEXT.AMB.filter(x => x.when === 'any' || (x.when === 'night' && ph === 'night') || (x.when === 'dusk' && d != null && d > .72 && d < .82) || (x.when === 'late' && d != null && (d > .92 || d < .08)) || (x.when === 'rain' && st.rain) || (x.when === 'storm' && st.storm)).filter(x => x.t !== lastAmb);
     if (ok.length) { const x = ok[(Math.random() * ok.length) | 0]; lastAmb = x.t; try { hooks.subtitle(x.t); } catch (e) { } } } } }
 }

 function setCutaway(on) { roofG.visible = !on; ceilG.visible = !on; }
 function inside(x, z) { const l = toL(x, z); return insideLocal(l.x, l.z); }
 function dispose() { scene.remove(root); for (const d of disposables) try { d.dispose(); } catch (e) { } for (const m of mats) try { m.dispose(); } catch (e) { } root.traverse(o => { if (o.geometry) try { o.geometry.dispose(); } catch (e) { } }); }
 const ds = toW((DOOR.a + DOOR.b) / 2, HD + 1.6);
 // level surfaces for the game's ground(): the stair ramp and the loft deck
 function floor(x, z, t) {
  const l = toL(x, z), lx = l.x, lz = l.z;
  if (EXT.tower && EXT.tower.stage === 2) { const dx = lx - TW.x, dz = lz - TW.z, r = Math.hypot(dx, dz); if (r < TW.r - .1) { let th = Math.atan2(dx, dz); if (th < 0) th += TAU; const f = th / TAU;
   if (r > .5) for (let k = 0; k < 3; k++) { const h = (f + k) * TW.pitch; if (h > .05 && h <= TW.top + .001) t(O.y + TW.y0 + h); }
   if (!(f > .75)) t(O.y + TW.y0 + TW.top); } }
  if (lx < -HW || lx > HW || lz < -HD || lz > HD) return;
  if (lx > BR.x0 + .1 && lx < BR.x1 - .1 && lz > BR.z0 + .1 && lz < BR.z1 - .1) t(O.y + BY);
  const S = STAIR; if (lx > S.x0 && lx < S.x1 && lz <= S.zb && lz >= S.zt - .1) t(O.y + Math.min(LY, (S.zb - lz) / S.run * S.rise));
  if (Math.abs(lz) <= LOFT.zmax && lx > LOFT.xmin && lx < LOFT.xmax && !(lx > 1.12 && lz < .03) && !(lx > S.x0 && lx < S.x1 + .04 && lz > S.zt - .02 && lz < S.zh)) t(O.y + LY);
 }
 return { group: root, actions, colliders, lights, update, setCutaway, inside, floor, office: toW(5.25, 2.4), officeRy: ROT - PI / 2, slots, loftY: O.y + LY, hall: { isOpen: () => !hall.closed && !!door.open }, setExt, ext: () => { const o = {}; for (const k in EXT) o[k] = EXT[k].stage; return o; }, doorstep: ds, text: TEXT, ids: actions.map(a => a.id), dispose, pool: { flow: () => pool.flow, read: () => pool.a.fn() } };
}

global.OortHouse = { create, TEXT, version: '2.0' };
})(typeof window !== 'undefined' ? window : this);
