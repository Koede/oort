// waterguard.js (27 Nov 2026): one wet mask for the whole world, so footpaths and buildings never form in water.
// Forest: "walkways should be real paths that form dynamically, have NPCs avoid water so a path doesn't form in the water,
// same with where the houses are built".
//
// What it does
//  1. wgMask(env) turns the real water (river, Bend pool, pond from water.js, plus the sea) into a per-cell mask:
//     wet[c]=1 on every cell whose ground is at or under the water surface, near[c]=1 on wet cells and one cell (2 m) around them.
//  2. wgInstall() applies it to the game's own arrays, so nothing else needs to know about water:
//       solid&1  on wet cells except fords, so A* routes never wade (river.js only blocked 60% of the width and not the Bend pool)
//       solid&4  on every near cell, so findSite, pioneer trails, Founder's Stake and the pavers refuse it (any truthy solid refuses)
//       walk()   replaced: no tread, no wear and no paving on wet cells (fords included); crossings are counted instead
//       wgPurge() clears tread, tiers, paved, hold counters and queued PAVE jobs on wet cells (call after pvSeed and after a save resume)
//  3. wgDry(kind,x,z,r) / wgSiteOk(x,z,r): fixed-site lots (startLot 'at') are nudged to the nearest dry ground; waterside kinds
//     (quay, shanty, dock, fishing, pond) are exempt on purpose.
//  4. Ford crossings are tallied in WG.cross (per ford) and a 'wg.crossing' event fires once a ford is used enough; the bridge
//     (builders raise a footbridge) is wired by the core thread once Forest answers the bridge card.
// No day numbers anywhere; every threshold is a tuning number in WG.T.
//
// Reads: hg, solid, tread, lvA, paved, pvHold, PAVE, GW, GH, NC, CI, CJ, wx, wz, dab, grassDab (if present), lots, FORDS (river.js),
//        window.OORT_WATER.level(x,z) (water.js; falls back to the river.js polyline when water.js is absent), OORT.emit (optional).
// Node: require('./waterguard.js') gives { WG, wgMask, wgDry } for tests (waterguard.test.js).

const WG = {
  OX: -169, OZ: -229, CS: 2, SEA: -12,
  T: { slop: .25, nearCells: 1, crossBridge: 400, fordR: 4 },        // slop: ground within .25 m above the surface still counts as wet
  waterside: ['quay', 'shanty', 'shack', 'dock', 'fishing', 'fisher', 'pond', 'boat', 'lantern', 'pier'],
  wet: null, near: null, cross: {}, stats: { wet: 0, near: 0, purged: 0, nudged: 0, refused: 0 }
};

// env: { GW, GH, hg, level(x,z)->number|null, riv:[[x,z]...], rw(x,z)->half width or null, fords:[[x,z]], sea }
function wgMask(env) {
  const GW = env.GW, GH = env.GH, NC = GW * GH, OX = WG.OX, OZ = WG.OZ, CS = WG.CS;
  const wet = new Uint8Array(NC), near = new Uint8Array(NC), ford = new Uint8Array(NC), sea = env.sea == null ? WG.SEA : env.sea;
  const fords = env.fords || [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const c = j * GW + i, x = OX + CS * i, z = OZ + CS * j, h = env.hg[c];
    let w = 0;
    if (h < sea - .05) w = 1;                                     // under the sea
    else if (env.level) { const L = env.level(x, z); if (L != null && h < L + WG.T.slop) w = 1 }
    else if (env.riv && env.rw) { const r = env.rw(x, z); if (r != null) w = 1 }
    if (w) { wet[c] = 1; if (fords.some(f => Math.hypot(f[0] - x, f[1] - z) < WG.T.fordR)) ford[c] = 1 }
  }
  const n = WG.T.nearCells;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    if (!wet[j * GW + i]) continue;
    for (let dj = -n; dj <= n; dj++) for (let di = -n; di <= n; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < GW && b < GH) near[b * GW + a] = 1 }
  }
  return { wet, near, ford };
}

// nearest dry, non-near ground for a lot of radius r around (x,z); null if none within 40 m
function wgDry(env, kind, x, z, r) {
  const M = env.mask, GW = env.GW, GH = env.GH, ok = (px, pz) => {
    for (let a = 0; a < 12; a++) for (const f of [0, .5, 1]) {
      const qx = px + Math.cos(a / 12 * 6.2832) * (r + .6) * f, qz = pz + Math.sin(a / 12 * 6.2832) * (r + .6) * f;
      const i = Math.round((qx - WG.OX) / WG.CS), j = Math.round((qz - WG.OZ) / WG.CS);
      if (i < 0 || j < 0 || i >= GW || j >= GH) return false;
      if (M.near[j * GW + i]) return false;
    } return true };
  if (WG.waterside.some(k => String(kind || '').toLowerCase().includes(k))) return { x, z, moved: 0 };
  if (ok(x, z)) return { x, z, moved: 0 };
  for (let d = 2; d <= 40; d += 2) for (let a = 0; a < 16; a++) {
    const th = a / 16 * 6.2832 + d * .37, px = x + Math.cos(th) * d, pz = z + Math.sin(th) * d;
    if (ok(px, pz)) return { x: px, z: pz, moved: d };
  }
  return null;
}

// ---------------------------------------------------------------- detour bridges (Forest, 27 Nov: "pinch of thread")
// A path that winds a long way round the water while its two ends sit close across it: builders notice and bridge it.
// env: { GW, GH, wet, near, tr(c) tread, link(c) true on ford or bridge cells (walkable though wet), occ(c) true when a house, terrace or
//        other solid is there, hg, level(x,z), lots:[{x,z,rad}], seed }. Pure (no globals), so node can test it.
WG.T.minTread = 6;        // a cell is "path" from tread 6 (tier 1)
WG.T.maxSpan = 22;        // widest crossing builders will bridge (m, bank to bank)
WG.T.minSpan = 3; WG.T.bankR = 3;   // a path within 3 cells (6 m) of the water counts as bank
WG.T.ratio = 3;           // walking distance / straight distance needed (jittered per pair by the seed, 0.8x to 1.3x)
WG.T.saved = 120;         // metres saved at least (a ford within about 50 m already serves the crossing)
WG.T.traffic = 20;        // both bank cells need this much tread (traffic weight)
WG.T.maxWalk = 600;       // search cap for the path distance; a pair not joined within it counts as this far
WG.T.dh = 1.6;            // banks may differ by this much in height
WG.T.maxBridges = 8; WG.T.cooldown = 3; WG.T.perM = 3.6;   // total detour bridges, dawns between them, beams per metre (min WG.T.beams)
function wgHash(seed, a, b) { let h = 2166136261 ^ (seed | 0); for (const v of [a, b]) { h ^= v & 0xffff; h = Math.imul(h, 16777619); h ^= (v >>> 16) & 0xffff; h = Math.imul(h, 16777619) } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296 }
function wgDijkstra(env, src, cap) {   // distance over path cells (8-way), ford and bridge cells count as walkable
  const GW = env.GW, GH = env.GH, CS = WG.CS, T = WG.T, d = new Map([[src, 0]]), heap = [[0, src]];
  const pass = c => env.link(c) || (!env.wet[c] && env.tr(c) >= T.minTread);
  const push = it => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m } } return top };
  while (heap.length) {
    const [dc, c] = pop(); if (dc > d.get(c)) continue; if (dc > cap) break;
    const ci = c % GW, cj = (c / GW) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const a = ci + di, b = cj + dj; if (a < 0 || b < 0 || a >= GW || b >= GH) continue;
      const n = b * GW + a; if (!pass(n)) continue; const nd = dc + (di && dj ? 1.4142 : 1) * CS;
      if (nd < (d.has(n) ? d.get(n) : 1e9)) { d.set(n, nd); push([nd, n]) }
    }
  }
  return d;
}
// returns the best bridge plan or null; plans: all qualifying pairs when env.all is set
function wgDetour(env) {
  const GW = env.GW, GH = env.GH, CS = WG.CS, T = WG.T, OX = WG.OX, OZ = WG.OZ, wet = env.wet, seed = env.seed | 0;
  const maxSteps = Math.ceil(T.maxSpan / CS) + 2, pairs = [];
  for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) {
    const a = j * GW + i; if (wet[a] || env.link(a) || env.tr(a) < T.minTread) continue;
    // a bank cell has water within bankR cells (the path need not hug the water)
    let any = false; for (let dj = -T.bankR; dj <= T.bankR && !any; dj++) for (let di = -T.bankR; di <= T.bankR; di++) { const jj = j + dj, ii = i + di; if (ii >= 0 && jj >= 0 && ii < GW && jj < GH && wet[jj * GW + ii]) { any = true; break } }
    if (!any) continue;
    for (let k = 0; k < 16; k++) {
      const th = k / 16 * 6.2832, dx = Math.cos(th), dz = Math.sin(th); let nw = 0, hit = -1, bad = false, dryBefore = 0, dryAfter = 0;
      for (let s = 1; s <= maxSteps; s++) {
        const ii = Math.round(i + dx * s), jj = Math.round(j + dz * s); if (ii < 0 || jj < 0 || ii >= GW || jj >= GH) { bad = true; break }
        const c = jj * GW + ii; if (env.link(c)) { bad = true; break }
        if (wet[c]) { if (dryAfter) { bad = true; break } nw++; continue }
        if (nw === 0) { if (++dryBefore > T.bankR) { bad = true; break } continue }   // dry shore before the water
        if (env.tr(c) >= T.minTread) { hit = c; break }                              // a worn cell on the far shore
        if (++dryAfter > T.bankR) { bad = true; break }
      }
      if (bad || hit < 0 || hit < a) continue;
      const bx = hit % GW, bz = (hit / GW) | 0, span = Math.hypot(bx - i, bz - j) * CS;
      if (span < T.minSpan || span > T.maxSpan) continue;
      pairs.push({ a, b: hit, span, ax: OX + CS * i, az: OZ + CS * j, bx: OX + CS * bx, bz: OZ + CS * bz });
    }
  }
  // seeded order, then cap the number of searches
  const srcs = [...new Set(pairs.map(p => p.a))].sort((p, q) => wgHash(seed, p, 7) - wgHash(seed, q, 7)).slice(0, env.maxSearch || 80);
  const dist = new Map(); for (const a of srcs) dist.set(a, wgDijkstra(env, a, T.maxWalk));
  const plans = [];
  for (const p of pairs) {
    const D = dist.get(p.a); if (!D) continue;
    const far = !D.has(p.b), pd = far ? T.maxWalk : D.get(p.b), ratio = pd / (p.span + 2), saved = pd - p.span;
    const traffic = Math.min(env.tr(p.a), env.tr(p.b)), need = T.ratio * (.8 + .5 * wgHash(seed, p.a, p.b));
    if (ratio < need || saved < T.saved || traffic < T.traffic) continue;
    const g = wgPlan(env, p); if (!g) continue;
    plans.push(Object.assign(g, { pd, ratio, saved, traffic, far, score: saved * Math.sqrt(traffic) / (p.span + 10) }));
  }
  plans.sort((p, q) => q.score - p.score || p.a - q.a);
  return env.all ? plans : (plans[0] || null);
}
// geometry check for one pair: dry landings, level banks, no house, no ridge, no other bridge in the way
function wgPlan(env, p) {
  const T = WG.T, CS = WG.CS, GW = env.GW, GH = env.GH, L = p.span + 2, dx = (p.bx - p.ax) / p.span, dz = (p.bz - p.az) / p.span;
  const hA = env.hg[p.a], hB = env.hg[p.b]; if (Math.abs(hA - hB) > T.dh) return null;
  const cx = (p.ax + p.bx) / 2, cz = (p.az + p.bz) / 2, lv = env.level ? env.level(cx, cz) : null;
  const y = Math.max(hA, hB, lv == null ? -1e9 : lv) + .3, nx = dx, nz = dz, tx = nz, tz = -nx, cells = [];
  for (let s = -L / 2; s <= L / 2 + 1e-6; s += 1) for (let w = -T.deckW / 2 - 1; w <= T.deckW / 2 + 1; w += 1) {
    const px = cx + nx * s + tx * w, pz = cz + nz * s + tz * w, i = Math.round((px - WG.OX) / CS), j = Math.round((pz - WG.OZ) / CS);
    if (i < 0 || j < 0 || i >= GW || j >= GH) return null; const c = j * GW + i;
    if (env.link(c) || env.occ(c)) return null;                 // another bridge, or a house or terrace there
    if (env.hg[c] > y + .4) return null;                        // a ridge under the deck
    if (cells.indexOf(c) < 0) cells.push(c);
  }
  for (const l of env.lots || []) { const r = (l.rad || 4) + 1.5; if (Math.hypot(l.x - cx, l.z - cz) < r + L / 2) { for (let s = -L / 2; s <= L / 2; s += 1) if (Math.hypot(l.x - (cx + nx * s), l.z - (cz + nz * s)) < r) return null } }
  return { a: p.a, b: p.b, span: p.span, x: cx, z: cz, nx, nz, L, y, cells };
}

// ---------------------------------------------------------------- browser glue (skipped under node)
// top level on purpose: the game inlines this into its one classic script, and the walk() below must replace the one in paths.js
function wgEnv() {
  const W = window.OORT_WATER;
  const env = { GW, GH, hg, fords: typeof FORDS !== 'undefined' ? FORDS : [], sea: WG.SEA };
  if (W && W.level) env.level = (x, z) => W.level(x, z);
  else if (typeof RIV !== 'undefined') {
    // no water.js: the river.js polyline, half width 2.2 to 4.4 m, plus the Swallow disc
    env.riv = RIV; env.rw = (x, z) => { let best = null; for (let i = 0; i < RIV.length - 1; i++) { const a = RIV[i], b = RIV[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); const d = Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t)); if (d < 3.4) best = 1 } return best };
  }
  return env;
}
function wgInstall() {
  const M = wgMask(wgEnv()); WG.wet = M.wet; WG.near = M.near; WG.ford = M.ford; WG.stats.wet = 0; WG.stats.near = 0;
  for (let c = 0; c < NC; c++) {
    if (M.near[c]) { solid[c] |= 4; WG.stats.near++ }
    if (M.wet[c]) { WG.stats.wet++; if (!M.ford[c]) solid[c] |= 1 }
  }
  wgPurge();
  // something else writes tread directly (seeded routes, old saves): sweep again once seeded and every dawn
  if (typeof OORT !== 'undefined') { if (OORT.sub) OORT.sub('world.seeded', () => wgPurge()); if (OORT.on) OORT.on('dawn', 'waterguard', () => { wgPurge(); wgBridgeDawn() }) }
  return M;
}
// keep wear, paving and queued jobs off the water; repaint any dirt that was already dabbed there
function wgPurge() {
  if (!WG.wet) return 0; let n = 0;
  for (let c = 0; c < NC; c++) if (WG.wet[c] && (tread[c] > 0 || lvA[c] || paved[c] || pvHold[c])) {
    if (lvA[c] && typeof grassDab === 'function') grassDab(c);
    tread[c] = 0; lvA[c] = 0; paved[c] = 0; pvHold[c] = 0; n++
  }
  if (typeof PAVE !== 'undefined') for (let i = PAVE.length - 1; i >= 0; i--) if (WG.wet[PAVE[i].c]) PAVE.splice(i, 1);
  WG.stats.purged += n; return n;
}
// replaces paths.js walk() (a later function declaration in the same script wins): same body, plus the water rule
function walk(x, z, amt) {
  if (z > -1.5) return; const c = CJ(z) * GW + CI(x);
  if (WG.wet && WG.wet[c]) {                                      // water: no wear. At a ford the crossing is only counted.
    if (WG.ford[c]) { const k = wgFordAt(x, z); if (k >= 0) { WG.cross[k] = (WG.cross[k] || 0) + amt; if (WG.cross[k] >= WG.T.crossBridge && !WG['sig' + k]) { WG['sig' + k] = 1; if (typeof OORT !== 'undefined' && OORT.emit) OORT.emit('wg.crossing', { ford: k, x: FORDS[k][0], z: FORDS[k][1], n: WG.cross[k] }) } } }
    return
  }
  tread[c] += amt * (1 - tread[c] / 400); if (lvA[c] === 0 && tread[c] >= 6) { lvA[c] = 1; dab(c, 1) }
}
function wgFordAt(x, z) { if (typeof FORDS === 'undefined') return -1; for (let k = 0; k < FORDS.length; k++) if (Math.hypot(FORDS[k][0] - x, FORDS[k][1] - z) < WG.T.fordR + 2) return k; return -1 }
function wgSiteOk(x, z, r) { return !!wgDry({ mask: { near: WG.near }, GW, GH }, 'house', x, z, r) && wgDry({ mask: { near: WG.near }, GW, GH }, 'house', x, z, r).moved === 0 }
// startLot hook: at = {x,z,rot}; returns a dry copy (or the same object when it was already dry, or a waterside kind)
function wgNudge(kind, at, r) {
  if (!at || !WG.near) return at;
  const d = wgDry({ mask: { near: WG.near }, GW, GH }, kind, at.x, at.z, r || 4);
  if (!d) { WG.stats.refused++; return null }
  if (d.moved) { WG.stats.nudged++; return Object.assign({}, at, { x: d.x, z: d.z }) }
  return at;
}
// a quick self check for QA: how many lots and worn cells touch water right now
function wgReport() {
  let tw = 0, pw = 0; for (let c = 0; c < NC; c++) if (WG.wet[c]) { if (tread[c] >= 6 || lvA[c]) tw++; if (lvA[c] >= 2 || paved[c]) pw++ }
  const lw = []; for (const L of lots) { const d = wgDry({ mask: { near: WG.near }, GW, GH }, L.kind || L.k, L.x, L.z, L.rad || 4); if (d && d.moved) lw.push({ k: L.kind || L.k, x: Math.round(L.x), z: Math.round(L.z) }) }
  return { wornWet: tw, pavedWet: pw, lotsWet: lw, cross: WG.cross, stats: WG.stats };
}
// ---------------------------------------------------------------- footbridges (Forest, 27 Nov: builders raise a footbridge)
// 1. A ford that has carried WG.T.crossBridge wear points sends a 'wg.crossing' event. The next dawn, if the town has a builder and
//    the beams, one footbridge goes up at that ford (timber deck laid across the river along its flow direction).
// 2. Detour bridges (Forest, 27 Nov, "pinch of thread"): each dawn builders also check wgDetour(): two worn path ends on opposite
//    banks, close across the water, that the path joins only by a long way round. The best one gets a deck bank to bank.
// Deck cells become dry ground: solid cleared, wear and paving allowed, and wgFloor(x,z) gives the deck height for ground().
WG.bridges = []; WG.queue = []; WG.dawns = 0; WG.lastDetour = -99; WG.detours = 0; WG.cfg = { detour: true };
WG.T.beams = 40; WG.T.deckW = 2.4; WG.T.deckL = 11;
function wgFlowDir(x, z) { // unit tangent of the river polyline nearest (x,z)
  const R = typeof RIV !== 'undefined' ? RIV : null; if (!R) return [0, 1]; let b = 1e9, t = [0, 1];
  for (let i = 0; i < R.length - 1; i++) { const a = R[i], q = R[i + 1], dx = q[0] - a[0], dz = q[1] - a[1], L2 = dx * dx + dz * dz, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)), d = Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u); if (d < b) { b = d; const l = Math.sqrt(L2); t = [dx / l, dz / l] } }
  return t;
}
function wgDeckInstall(B) {   // B: { x, z, nx, nz, y, L }; clears solid and wet under the deck and builds the mesh
  const L = B.L || WG.T.deckL, tx = B.nz, tz = -B.nx; B.cells = B.cells || [];
  for (let s = -L / 2; s <= L / 2; s += 1) for (let w = -WG.T.deckW / 2 - 1; w <= WG.T.deckW / 2 + 1; w += 1) {
    const px = B.x + B.nx * s + tx * w, pz = B.z + B.nz * s + tz * w, c = CJ(pz) * GW + CI(px);
    solid[c] &= ~5; WG.wet[c] = 0; WG.ford && (WG.ford[c] = 0); (B.cells.indexOf(c) < 0) && B.cells.push(c)
  }
  WG.bridges.push(B); wgBridgeMesh(B); return B;
}
function wgBridgeBuild(k) {
  const f = FORDS[k], x = f[0], z = f[1], t = wgFlowDir(x, z), nx = -t[1], nz = t[0];   // deck runs along the normal (across the river)
  const W = window.OORT_WATER, lv = W && W.level ? W.level(x, z) : null, y = Math.max(lv == null ? hAt(x, z) : lv, hAt(x, z)) + .35;
  return wgDeckInstall({ k, x, z, nx, nz, y, L: WG.T.deckL });
}
function wgBridgeMesh(B) {
  if (typeof THREE === 'undefined' || typeof scene === 'undefined') return;
  const g = new THREE.Group(), wood = new THREE.MeshLambertMaterial({ color: 0x8a6a45 }), dark = new THREE.MeshLambertMaterial({ color: 0x5e4630 }), L = B.L || WG.T.deckL, W = WG.T.deckW, np = Math.max(2, Math.round((L - 1) / (L / Math.round(L / .4))));
  for (let i = 0; i < L / .4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(W, .08, .34), wood); p.position.set(0, 0, -L / 2 + .2 + i * .4); g.add(p) }
  const posts = Math.max(4, Math.round(L / 2.75));
  for (const sd of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.1, .08, L), dark); r.position.set(sd * W / 2, .0, 0); g.add(r); const h = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, L), dark); h.position.set(sd * W / 2, .9, 0); g.add(h);
    for (let i = 0; i <= posts; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.09, .9, .09), dark); p.position.set(sd * W / 2, .45, -L / 2 + 1 + i * (L - 2) / posts); g.add(p) } }
  g.position.set(B.x, B.y, B.z); g.rotation.y = Math.atan2(B.nx, B.nz); scene.add(g); B.mesh = g;
}
function wgFloor(x, z) {   // deck height under (x,z) or null; the core thread calls this from ground() like wtFloor
  for (const B of WG.bridges) { const dx = x - B.x, dz = z - B.z, u = dx * B.nx + dz * B.nz, v = -dx * B.nz + dz * B.nx; if (Math.abs(u) <= (B.L || WG.T.deckL) / 2 && Math.abs(v) <= WG.T.deckW / 2) return B.y + .06 }
  return null;
}
function wgDetourEnv() {
  const W = window.OORT_WATER, cells = new Set(); for (const B of WG.bridges) for (const c of B.cells) cells.add(c);
  return { GW, GH, hg, wet: WG.wet, seed: typeof WORLD_SEED !== 'undefined' ? WORLD_SEED : 1, lots: typeof lots !== 'undefined' ? lots : [],
    level: W && W.level ? (x, z) => W.level(x, z) : null, tr: c => tread[c], link: c => !!WG.ford[c] || cells.has(c), occ: c => (solid[c] & ~5) !== 0 };
}
function wgDetourScan() { return wgDetour(wgDetourEnv()) }      // QA: the plan that would be built now (or null)
function wgBridgeDawn() {
  WG.dawns++;
  if (WG.cfg.detour && !WG.queue.length && WG.detours < WG.T.maxBridges && WG.dawns - WG.lastDetour >= WG.T.cooldown && WG.wet) {
    const p = wgDetourScan(); if (p) { WG.queue.push(p); WG.lastDetour = WG.dawns }
  }
  while (WG.queue.length) {
    const q = WG.queue[0], det = typeof q === 'object';
    if (!det && WG.bridges.some(b => b.k === q)) { WG.queue.shift(); continue }
    const builders = typeof agents !== 'undefined' ? agents.filter(a => a.cls === 'worker' && !a.job).length : 0, beams = typeof ST !== 'undefined' ? ST.beam : 0;
    const cost = det ? Math.max(WG.T.beams, Math.ceil(WG.T.perM * q.L)) : WG.T.beams;
    if (builders < 1 || beams < cost) return;                       // wait for a builder and timber; try again next dawn
    ST.beam -= cost; WG.queue.shift();
    if (det) { WG.detours++; wgDeckInstall({ x: q.x, z: q.z, nx: q.nx, nz: q.nz, y: q.y, L: q.L }); if (typeof OORT !== 'undefined' && OORT.emit) OORT.emit('wg.detour', { x: q.x, z: q.z, span: q.span, saved: q.saved }) }
    else wgBridgeBuild(q);
    if (typeof log === 'function' && !(typeof fast !== 'undefined' && fast)) log(det ? 'Day ' + day + ': the path winds a long way round the water; builders raise a footbridge across it and save about ' + Math.round(q.saved) + ' m of walking.' : 'Day ' + day + ': builders raise a footbridge at the ford, where the path crosses the Murmur.');
  }
}
function wgBridgeSave() { return WG.bridges.map(b => b.k != null ? b.k : { x: b.x, z: b.z, nx: b.nx, nz: b.nz, y: b.y, L: b.L }) }
function wgBridgeLoad(a) { for (const k of (a || [])) { if (typeof k === 'number') { if (!WG.bridges.some(b => b.k === k) && FORDS[k]) wgBridgeBuild(k) } else if (k && !WG.bridges.some(b => b.k == null && Math.hypot(b.x - k.x, b.z - k.z) < 1)) { WG.detours++; wgDeckInstall({ x: k.x, z: k.z, nx: k.nx, nz: k.nz, y: k.y, L: k.L }) } } }
if (typeof OORT !== 'undefined' && OORT.sub) OORT.sub('wg.crossing', e => { if (!WG.queue.includes(e.ford)) WG.queue.push(e.ford) });
if (typeof window !== 'undefined') window.OORT_WG = { WG, install: wgInstall, purge: wgPurge, nudge: wgNudge, siteOk: wgSiteOk, report: wgReport, floor: wgFloor, bridgeSave: wgBridgeSave, bridgeLoad: wgBridgeLoad, bridgeDawn: wgBridgeDawn, queue: () => WG.queue, detourScan: wgDetourScan };
if (typeof module !== 'undefined') module.exports = { WG, wgMask, wgDry, wgDetour, wgHash };
