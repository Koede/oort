// cliffside.js: Tidewrack skirts the sea cliff and climbs it (5 Dec 2026).
// Forest, 5 Dec: the shantytown was "too linear and just sticking to the inlet". "Have it skirt around the ocean it's on a cliffside of."
// "Vertically too." So the two straight 18-plot boardwalks at z 13 are replaced by a seeded, organic layout:
//  * a lane (trunk) runs out from each side of the Quay pad along the foot of the sea cliff, jogging in toward the rock as it goes,
//    with shacks on both sides of it (seaward row door facing the lane, landward row door facing the lane too);
//  * past the first stretch, one stair-street a side climbs the cliff face: a connector, a ship-stair up 3 m, a landing with shacks,
//    another stair up 3 m, a second landing with shacks (decks at y -10.4, -7.4, -4.4; the promenade is y 0), all on posts to the sea;
//  * decks appear only as shacks need them (every plot lists the decks that serve it, and each deck's parent chain), so the boardwalk
//    grows by need and every shack stands on or beside a finished deck. Upper tiers open as the town of shacks grows (counts, never days).
// Pure layout plus walking surface (ground), a deck graph for walkers (route) and meshes built from the game's shantytown.js helpers.
// Procedural, seeded (SHANTY.seed), no Math.random, no day numbers. Test: node modules/cliffside.test.js
// The game wiring (src/adopt/tidewrack.py) hands in the environment; everything here is inside the factory, one global __CLF for QA.
const CLmake = function (env) {
  const cfg = {
    on: true, Y: -10.4, sea: -12.7, rise: 3, face: 1.0,
    maxE: 60, maxW: -66, watergateX: 108.2,                       // how far the lanes run along the cliff (the east Watergate stair starts at x 68)
    pitch: 4.3, skip: .05, zMin: 6.7, zMax: 13.6, laneHW: .8,
    seaRow: 2.35, landRow: 2.35,               // plot centre offset from the lane centre (the shantytown row offsets were 2.2 and 2.4)
    fpX: 2.0, fpZ: 1.9,                         // plot footprint half sizes used for the fit checks (largest shack is 3.8 x 3.2)
    streetZ: 3.8, landHW: 2.0, landLen: 9, flight: 5,   // stair-street: landing centre z, landing half depth, landing length, flight length
    streets: { W: { a: -17, dir: -1, w0: 13, w1: 19 }, E: { a: 36, dir: 1, w0: 33, w1: 39 } },   // joint window along the coast (|x|)
    openT: [0, 6, 11],                          // built shacks needed before the tier opens (tier 1, tier 2)
    spurLen: [6.6, 9.6], spurMax: 20.8, spurP: .8, spurGap: 8, spurPitch: 4.0, spurOff: 2.5,   // finger jetties off the lanes (seaward)
    clump: .8, near: .12                        // score weights
  };
  const S = { seed: null, decks: [], plots: [], byId: {}, shown: {}, nodes: [], adj: [], ready: 0, count: 0 };
  // keep-clear rectangles (pad, Cove Stair, hoist tower, balconies for the upper tiers): x0 x1 z0 z1 [upper only]
  const EX = [{ x0: -10.8, x1: 10.8, z0: 7.6, z1: 24 }, { x0: -14, x1: 3, z0: -3, z1: 8.6 }, { x0: 6.5, x1: 15.4, z0: -2, z1: 12.4 },
    { x0: 22, x1: 38, z0: -2, z1: 8, up: 1 }, { x0: -63, x1: -47, z0: -2, z1: 8, up: 1 }];
  // seeded streams (same hash and generator as shantytown.js twRng, so no Math.random)
  function mk(name, seed) {
    let s = (2166136261 ^ ((seed == null ? S.seed : seed) | 0)) >>> 0;
    for (let i = 0; i < name.length; i++) { s ^= name.charCodeAt(i); s = Math.imul(s, 16777619) >>> 0 }
    return function () { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  }
  const r2 = v => Math.round(v * 100) / 100;
  const dRect = d => {                                   // plan rectangle of a deck (axis aligned)
    const hw = d.hw, ax = d.a[0], az = d.a[1], bx = d.b[0], bz = d.b[1];
    return Math.abs(bx - ax) >= Math.abs(bz - az)
      ? { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: az - hw, z1: az + hw } : { x0: ax - hw, x1: ax + hw, z0: Math.min(az, bz), z1: Math.max(az, bz) };
  };
  const hit = (p, q, m) => p.x0 < q.x1 + (m || 0) && p.x1 > q.x0 - (m || 0) && p.z0 < q.z1 + (m || 0) && p.z1 > q.z0 - (m || 0);
  const fp = (x, z, hx, hz) => ({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz });

  // ---------- layout ----------
  function layout(seed) {
    S.seed = seed | 0; S.decks = []; S.plots = []; S.byId = {}; S.shown = {}; S.count = 0; S.padD = null;
    const Y = cfg.Y; let nd = 0;
    const add = o => { o.id = o.id || 'D' + (nd++); o.hw = o.hw || cfg.laneHW; S.decks.push(o); return o };
    // pad links and the bay (graph and walking; the pad and the bay's own planks come from fishing.js and dock.js)
    add({ id: 'padC', a: [-7.2, 13.1, -11], b: [7.2, 13.1, -11], kind: 'link', base: 1 });                  // across the Quay pad (its own surface, see ground)
    add({ id: 'padW', a: [-7.2, 13.1, Y], b: [-9.8, 13.1, Y], hw: .8, kind: 'walk', base: 1, par: 'padC' });  // planks from the pad edge to the lane
    add({ id: 'padE', a: [7.2, 13.1, Y], b: [9.6, 13.1, Y], hw: .8, kind: 'walk', base: 1, par: 'padC' });
    add({ id: 'bay', a: [9.6, 13.1, Y], b: [12.8, 13.1, Y], hw: .8, kind: 'walk', base: 1, nomesh: 1, par: 'padE' });   // drawn by dock.js
    const legsAll = [], streets = [];
    function trunk(sd) {
      const R = mk('cl.trunk' + sd), lim = sd > 0 ? cfg.maxE : cfg.maxW, st = cfg.streets[sd > 0 ? 'E' : 'W'];
      let x = sd > 0 ? 12.8 : -9.8, z = 13.1, i = 0, prev = sd > 0 ? 'bay' : 'padW', anchor = null;
      const legs = [];
      while (Math.abs(x) < Math.abs(lim) - 3.5 && i < 14) {
        let Lx = i === 0 ? (sd > 0 ? 9 : 7.2) : 8 + R() * 6;
        if (!anchor && Math.abs(x) < st.w0 && Math.abs(x) + Lx > st.w1) Lx = Math.max(3, (st.w0 + st.w1) / 2 - Math.abs(x));
        if (Math.abs(x + sd * Lx) > Math.abs(lim)) Lx = Math.abs(lim) - Math.abs(x);
        if (Lx < 3) break;
        const leg = add({ a: [r2(x), r2(z), Y], b: [r2(x + sd * Lx), r2(z), Y], kind: 'walk', par: prev, tier: 0, side: sd, lane: 1 });
        legs.push(leg); legsAll.push(leg); prev = leg.id; x = r2(x + sd * Lx);
        if (!anchor && Math.abs(x) >= st.w0 && Math.abs(x) <= st.w1) anchor = { x, z, leg }; // street joint is the end of this leg's jog
        if (Math.abs(x) >= Math.abs(lim) - 3.5) break;
        let zt = i === 0 ? 10.1 : i === 1 ? 8.3 : cfg.zMin + .8 + R() * 3.2;
        if (Math.abs(x) >= st.w0 - 4 && !anchor) zt = 7.6;
        let dz = Math.max(-3.3, Math.min(2.2, zt - z)); if (Math.abs(dz) < .9) dz = 0;
        if (z + dz < cfg.zMin) dz = cfg.zMin - z;
        if (dz) {
          const jog = add({ a: [x, r2(z), Y], b: [x, r2(z + dz), Y], kind: 'walk', hw: .7, par: prev, tier: 0, side: sd, jog: 1 });
          prev = jog.id; z = r2(z + dz);
        }
        if (anchor && !anchor.set) { anchor.z = z; anchor.deck = prev; anchor.set = 1 }
        i++;
      }
      if (anchor && anchor.set && anchor.z >= 6.5) streets.push(street(sd, anchor));
      return legs;
    }
    function street(sd, an) {                              // connector, stair, landing, stair, landing
      const dir = st => st.dir, d = cfg.streets[sd > 0 ? 'E' : 'W'].dir, zs = cfg.streetZ, Y = cfg.Y, rise = cfg.rise, fl = cfg.flight, ll = cfg.landLen, ds = [];
      const c = add({ a: [an.x, an.z, Y], b: [an.x, zs, Y], kind: 'walk', hw: .7, par: an.deck, tier: 0, side: sd, conn: 1 }); ds.push(c);
      const f1 = add({ a: [an.x, zs, Y], b: [r2(an.x + d * fl), zs, Y + rise], kind: 'stair', hw: .75, par: c.id, tier: 1, side: sd }); ds.push(f1);
      const L1 = add({ a: [f1.b[0], zs, Y + rise], b: [r2(f1.b[0] + d * ll), zs, Y + rise], kind: 'land', hw: cfg.landHW, par: f1.id, tier: 1, side: sd }); ds.push(L1);
      const f2 = add({ a: [L1.b[0], zs, Y + rise], b: [r2(L1.b[0] + d * fl), zs, Y + 2 * rise], kind: 'stair', hw: .75, par: L1.id, tier: 2, side: sd }); ds.push(f2);
      const L2 = add({ a: [f2.b[0], zs, Y + 2 * rise], b: [r2(f2.b[0] + d * ll), zs, Y + 2 * rise], kind: 'land', hw: cfg.landHW, par: f2.id, tier: 2, side: sd }); ds.push(L2);
      return { sd, dir: d, decks: ds, L: [L1, L2] };
    }
    const west = trunk(-1), east = trunk(1);
    // Watergate Walk (Forest 10 Dec: every dock joins one network): the east lane carries straight on along the cliff foot to the Watergate Stair jetty
    // (covestair2 WGS.jet, x 108..111, y -11). The spine from the bay to the jetty is shown at once, so the Quay and the Watergate dock are joined from the
    // day the Quay stands; shacks still arrive by need (plot openness does not depend on which decks are shown).
    const el = east[east.length - 1];
    if (el && el.b[0] > 40) {
      const wz = el.b[1], X1 = cfg.watergateX;
      let prevW = el.id, xw = el.b[0];
      while (xw < X1 - .01) {
        const nx = Math.min(X1, xw + 12);
        const w = add({ a: [r2(xw), wz, Y], b: [r2(nx), wz, Y], kind: 'walk', par: prevW, tier: 0, side: 1, wgw: 1, hw: .8 });
        prevW = w.id; xw = nx;
      }
      S.wgw = prevW;
      let q = prevW; const byId0 = {}; for (const d of S.decks) byId0[d.id] = d;
      for (; q; q = byId0[q] && byId0[q].par) { if (byId0[q]) byId0[q].base = 1; if (q === 'bay') break }   // the whole spine from the bay out
    }
    // finger jetties: seeded spurs run seaward off the lane legs, plots on both flanks and at the tip (so the coast branches, not a strip)
    const spurs = [];
    function fingers(sd, legs) {
      const R = mk('cl.finger' + sd), wl = legs[legs.length - 1];
      for (let li = 1; li < legs.length; li++) {
        const leg = legs[li], len = Math.abs(leg.b[0] - leg.a[0]), L = leg.a[1], xs = [];
        if (len < 9) continue;
        const tries = len > 12 ? 2 : 1;
        for (let t = 0; t < tries; t++) {
          if (R() > cfg.spurP) continue;
          const off = 3.6 + R() * Math.max(0, len - 7.2), x = r2(leg.a[0] + sd * off), Ls = r2(cfg.spurLen[0] + R() * (cfg.spurLen[1] - cfg.spurLen[0])), ze = r2(Math.min(L + Ls, cfg.spurMax));
          if (ze - L < 5.6 || xs.some(q => Math.abs(q - x) < cfg.spurGap)) continue;
          if (leg === wl && sd < 0 && Math.abs(x - leg.b[0]) < 8) continue;               // keep the lantern's end clear
          const r = { x0: x - .8, x1: x + .8, z0: L, z1: ze };
          const bad = S.decks.some(d => d.kind !== 'link' && d.id !== leg.id && hit(r, dRect(d), 1.4)) || EX.some(e => !e.up && hit(r, e, 1.2));
          if (bad) continue;
          xs.push(x);
          spurs.push(add({ a: [x, L, Y], b: [x, ze, Y], kind: 'walk', hw: .8, par: leg.id, tier: 0, side: sd, spur: 1 }));
        }
      }
    }
    fingers(-1, west.filter(l => l.lane)); fingers(1, east.filter(l => l.lane));
    // plot candidates
    const dRects = S.decks.filter(d => d.kind !== 'link').map(d => ({ id: d.id, r: dRect(d), d }));
    let nSea = { '-1': 0, '1': 0 }, nLand = { '-1': 0, '1': 0 };
    const placed = [];
    function fits(x, z, hx, hz, own, up) {
      const f = fp(x, z, hx, hz);
      const why = r => { S.why = S.why || {}; const k = r; S.why[k] = (S.why[k] || 0) + 1; return false };
      if (f.z0 < cfg.face + 1.1) return why('face');
      for (const e of EX) if ((!e.up || up) && hit(f, e, 0)) return why('ex');
      for (const q of dRects) if (q.id !== own && hit(f, q.r, .15)) return why('deck:' + q.d.kind + (q.d.jog ? 'jog' : q.d.conn ? 'conn' : q.d.lane ? 'lane' : ''));
      for (const q of placed) if (hit(f, q, .05)) return why('plot');
      return true;
    }
    function addPlot(o, up) {
      const f = fp(o.x, o.z, o.hx || cfg.fpX, o.hz || cfg.fpZ); placed.push(f);
      const p = Object.assign({ y: cfg.Y, tier: 0, cl: 1, row: o.row, yaw: o.yaw }, o); S.plots.push(p); S.byId[p.id] = p; return p;
    }
    // the Red Lantern: the far end of the west lane, on the seaward row, larger footprint (reserved before the ordinary plots)
    const wlast = west[west.length - 1];
    function lantern() {
      if (!wlast) return;
      const x = wlast.b[0] + 1.5, L = wlast.b[1];                                // just beyond the last leg's end, seaward of the lane's end
      for (const dx of [0, 1.2, 2.4, -1.2]) {
        const xx = r2(wlast.b[0] + dx - 0.3), z = r2(L + 2.9);
        if (fits(xx, z, 2.7, 2.2, wlast.id, 0)) { addPlot({ id: 'W900', x: xx, z, side: -1, row: 'S', yaw: Math.PI, deck: wlast.id, lz: L, nz: -1, lan: 1, hx: 2.7, hz: 2.2 }, 0); return }
      }
    }
    // ordinary lane plots (nearest the pad first so ids run outward)
    function lanePlots(sd, legs) {
      const R = mk('cl.plots' + sd);
      let first = true;
      for (const leg of legs) {
        const L = leg.a[1], xs0 = leg.a[0];
        const len = Math.abs(leg.b[0] - leg.a[0]);
        for (let i = 0; 2.0 + cfg.pitch * i <= len - 1.7; i++) {
          const x = r2(xs0 + sd * (2.0 + cfg.pitch * i));
          if (R() > cfg.skip || first) {
            const z = r2(L + cfg.seaRow);
            if (fits(x, z, cfg.fpX, cfg.fpZ, leg.id, 0)) { addPlot({ id: (sd < 0 ? 'W' : 'E') + (2 * nSea[sd]++), x, z, side: sd, row: 'S', yaw: Math.PI, deck: leg.id, lz: L, nz: -1 }, 0); first = false }
          }
          const x2 = r2(x + sd * cfg.pitch / 2);
          if (2.0 + cfg.pitch * i + cfg.pitch / 2 <= len - 1.7 && R() > cfg.skip) {
            const z = r2(L - cfg.landRow);
            if (fits(x2, z, cfg.fpX, cfg.fpZ, leg.id, 0)) addPlot({ id: (sd < 0 ? 'W' : 'E') + (2 * nLand[sd]++ + 1), x: x2, z, side: sd, row: 'N', yaw: 0, deck: leg.id, lz: L, nz: 1 }, 0);
          }
        }
      }
    }
    lantern();
    // the stair-streets reserve their rectangles first (decks are in dRects already), then plots on their landings
    let uq = 1;
    for (const stt of streets) for (const L of stt.L) {
      const sd = stt.dir, x0 = L.a[0];
      for (let i = 0; i < 2; i++) {
        const x = r2(x0 + sd * (2.4 + 4.5 * i)), z = r2(cfg.streetZ - .25);
        addPlot({ id: 'Q' + (stt.sd < 0 ? uq : 100 + uq), x, z, side: stt.sd, row: 'N', yaw: 0, deck: L.id, lz: cfg.streetZ + 1.75, nz: 1, tier: L.tier, y: L.a[2], upper: 1, hx: 2.0, hz: 1.6 }, 1), uq += 2;
      }
    }
    // plots along each finger: doors face the spur (east flank yaw -90, west flank yaw +90), one at the tip facing back to the lane
    let nj = 0;
    for (const sp of spurs) {
      const x = sp.a[0], L = sp.a[1], ze = sp.b[1];
      for (let z = L + 3.4; z + 1.9 <= ze + 1.2; z = r2(z + cfg.spurPitch + .1)) {
        for (const s of [1, -1]) {
          const xx = r2(x + s * cfg.spurOff), zz = r2(z + (s > 0 ? 0 : cfg.spurPitch / 2));
          if (zz + 1.9 > ze + 1.4) continue;
          if (fits(xx, zz, 1.7, 2.0, sp.id, 0)) addPlot({ id: 'J' + nj++, x: xx, z: zz, side: sp.side, row: 'J', yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2, deck: sp.id, lz: zz, nz: 0, hx: 1.7, hz: 2.0, fx: x, fz: zz, spur: 1 }, 0);
        }
      }
      const tz = r2(ze + 1.7);
      if (tz < 22.4 && fits(x, tz, 1.9, 1.7, sp.id, 0)) addPlot({ id: 'J' + nj++, x, z: tz, side: sp.side, row: 'J', yaw: Math.PI, deck: sp.id, lz: ze, nz: -1, hx: 1.9, hz: 1.7, fx: x, fz: ze, spur: 1, tip: 1 }, 0);
    }
    lanePlots(-1, west.filter(l => l.lane)); lanePlots(1, east.filter(l => l.lane));
    // front points (where a person stands at the door) and the decks each plot needs shown
    const byDeck = {}; for (const d of S.decks) byDeck[d.id] = d;
    for (const p of S.plots) {
      if (p.fx == null) { p.fx = p.x; p.fz = p.upper ? r2(p.z + 1.6 + .5) : r2(p.lz + 0) }
      p.need = []; for (let d = byDeck[p.deck]; d; d = d.par && byDeck[d.par]) p.need.push(d.id);
    }
    buildGraph();
    for (const p of S.plots) p.dist = nodeDist(p);
    S.ready = 1; return S;
  }

  // ---------- deck graph (walkers, scoring) ----------
  function buildGraph() {
    const key = (x, z, y) => r2(x) + ',' + r2(z), idx = {}; S.nodes = []; S.adj = [];
    const node = (x, z, y) => { const k = key(x, z); if (idx[k] == null) { idx[k] = S.nodes.length; S.nodes.push({ x, z, y }); S.adj.push([]) } return idx[k] };
    for (const d of S.decks) {
      const a = node(d.a[0], d.a[1], d.a[2]), b = node(d.b[0], d.b[1], d.b[2]);
      const len = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1], d.b[2] - d.a[2]);
      d.na = a; d.nb = b; d.len = len;
      // junctions where fingers leave this deck split it into segments (so a walker turns into the finger, not at the lane end)
      const js = S.decks.filter(q => q.spur && q.par === d.id).map(q => ({ t: Math.hypot(q.a[0] - d.a[0], q.a[1] - d.a[1]), n: node(q.a[0], q.a[1], q.a[2]) })).sort((p, q) => p.t - q.t);
      const chain = [{ t: 0, n: a }].concat(js, [{ t: len, n: b }]); d.nodes = chain;
      for (let i = 1; i < chain.length; i++) { const u = chain[i - 1], v = chain[i], w = Math.abs(v.t - u.t) * (len ? 1 : 1); S.adj[u.n].push({ to: v.n, w, d }); S.adj[v.n].push({ to: u.n, w, d }) }
    }
  }
  function dijkstra(src) {                                  // src: array of {n, w}
    const dist = new Array(S.nodes.length).fill(1e9), prev = new Array(S.nodes.length).fill(-1), done = {};
    for (const s of src) if (s.w < dist[s.n]) dist[s.n] = s.w;
    for (;;) {
      let u = -1, best = 1e9; for (let i = 0; i < dist.length; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i }
      if (u < 0) break; done[u] = 1;
      for (const e of S.adj[u]) if (dist[u] + e.w < dist[e.to]) { dist[e.to] = dist[u] + e.w; prev[e.to] = u }
    }
    return { dist, prev };
  }
  function nodeDist(p) {
    if (!S.padD) { const c = S.decks.find(d => d.id === 'padC'); S.padD = dijkstra([{ n: c.na, w: 0 }, { n: c.nb, w: 0 }]) }
    const d = S.decks.find(q => q.id === p.deck); if (!d) return 99;
    const lane = Math.min(S.padD.dist[d.na], S.padD.dist[d.nb]);
    return lane + Math.abs(p.z - (p.lz || p.z));
  }
  // nearest point on a deck's centre line to (x,z): returns {d, x, z, y, t, off}
  function snap(x, z, onlyShown) {
    let best = null;
    for (const d of S.decks) {
      if (d.kind === 'link' && !onlyShown) { }
      const ax = d.a[0], az = d.a[1], bx = d.b[0], bz = d.b[1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), px = ax + dx * t, pz = az + dz * t, off = Math.hypot(x - px, z - pz);
      if (!best || off < best.off) best = { d, x: px, z: pz, y: d.a[2] + (d.b[2] - d.a[2]) * t, t, off };
    }
    return best;
  }
  // route from (ax,az) to (bx,bz) along the deck graph: array of [x, z, y]
  function route(ax, az, bx, bz) {
    if (!S.ready) return null;
    const A = snap(ax, az), B = snap(bx, bz); if (!A || !B) return null;
    const pts = [[A.x, A.z, A.y]];
    if (A.d === B.d) { pts.push([B.x, B.z, B.y]); return pts }
    const srcs = A.d.nodes.map(q => ({ n: q.n, w: Math.hypot(S.nodes[q.n].x - A.x, S.nodes[q.n].z - A.z) }));
    const R = dijkstra(srcs);
    const cands = B.d.nodes.map(q => ({ n: q.n, c: R.dist[q.n] + Math.hypot(S.nodes[q.n].x - B.x, S.nodes[q.n].z - B.z) }));
    cands.sort((p, q) => p.c - q.c); let n = cands[0].n;
    if (R.dist[n] >= 1e8) return null;
    const mid = []; for (let u = n; u >= 0; u = R.prev[u]) mid.push(u);
    mid.reverse();
    for (const u of mid) pts.push([S.nodes[u].x, S.nodes[u].z, S.nodes[u].y]);
    pts.push([B.x, B.z, B.y]);
    // drop a doubled first step (the first node is behind us when the snap sits past it)
    return pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > .05);
  }

  // ---------- reveal (decks appear as plots need them) ----------
  function showDeck(id) {
    if (S.shown[id]) return false; const d = S.decks.find(q => q.id === id); if (!d) return false; S.shown[id] = 1;
    if (env.G && env.G() && !d.nomesh && d.kind !== 'link') build(d); return true;
  }
  function reveal(plot) { let n = 0; if (plot) for (const id of plot.need) if (showDeck(id)) n++; return n }
  function showBase() { for (const d of S.decks) if (d.base) showDeck(d.id); const f = S.decks.find(d => d.lane && d.side < 0), g = S.decks.find(d => d.lane && d.side > 0); if (f) showDeck(f.id); if (g) showDeck(g.id) }
  function built() { return env.SHANTY().shacks.filter(k => k.cliff).length }
  const open = p => !p.cl || (!p.lan && (!p.tier || built() >= cfg.openT[p.tier]));
  function drawAll() { if (!(env.G && env.G())) return; for (const d of S.decks) if (S.shown[d.id] && !d.mesh && !d.nomesh && d.kind !== 'link') build(d) }
  function score(p) {
    let s = 3 - (p.dist || 0) * cfg.near - (p.tier || 0) * .6;
    let n = 0; for (const k of env.SHANTY().shacks) if (k.cliff && Math.hypot(k.x - p.x, k.z - p.z) < 7.5) n++;
    s += Math.min(2, n) * cfg.clump;
    s += env.rng('shanty.plots.jit')() * 1.2;
    return s;
  }
  // ---------- walking surface ----------
  function ground(x, z, t) {
    if (!S.ready || z > 34.2 || z < 1 || x > 112 || x < -72) return;
    if (z > 12.2 && z < 21.8 && x > -7.2 && x < 7.2 && env.quay && env.quay()) t(-11);
    // the Quay pier root (covestair2 deck -1.5..1.5 x 22..34 at -11): the walk surface used to end at the pad, so the pier pieces (pierworks, from z 34) floated
    if (z >= 21.8 && z <= 34.2 && x >= -1.5 && x <= 1.5 && env.quay && env.quay()) t(-11);       // the Quay pad (the Cove Stair landing alone was walkable before)
    for (const d of S.decks) {
      if (d.kind === 'link' || !S.shown[d.id]) continue;
      const hw = d.hw, ax = d.a[0], az = d.a[1], bx = d.b[0], bz = d.b[1];
      if (Math.abs(bx - ax) >= Math.abs(bz - az)) {
        const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx);
        if (x < x0 || x > x1 || Math.abs(z - az) > hw) continue;
        t(d.a[2] + (d.b[2] - d.a[2]) * (x - ax) / (bx - ax));
      } else {
        const z0 = Math.min(az, bz), z1 = Math.max(az, bz);
        if (z < z0 || z > z1 || Math.abs(x - ax) > hw) continue;
        t(d.a[2] + (d.b[2] - d.a[2]) * (z - az) / (bz - az));
      }
    }
  }
  // ---------- meshes ----------
  function shade(c, f) { return env.shade ? env.shade(c, f) : c }
  function build(d) {
    const g = env.G(), q = [], lamps = [], B = (...a) => q.push(a), R = mk('cl.mesh.' + d.id);
    const ax = d.a[0], az = d.a[1], bx = d.b[0], bz = d.b[1], ay = d.a[2], by = d.b[2], hw = d.hw, alongX = Math.abs(bx - ax) >= Math.abs(bz - az);
    const len = alongX ? Math.abs(bx - ax) : Math.abs(bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, my = (ay + by) / 2, sea = cfg.sea;
    const sg = alongX ? Math.sign(bx - ax) || 1 : Math.sign(bz - az) || 1;
    const WOOD = 0x6a5640, POST = 0x3b2f26, EDGE = 0x4a3a28, RAILC = 0x3b2f26;
    const post = (x, z, ytop) => { const h = ytop - sea; B(.2, h, .2, x + (R() - .5) * .04, ytop - h / 2, z + (R() - .5) * .04, POST, (R() - .5) * .04, 0, (R() - .5) * .04) };
    // y of the deck centre line at a distance u along it
    const yAt = u => ay + (by - ay) * (len ? u / len : 0);
    if (d.kind === 'stair') {                                 // a ship-stair: sloped planks with cleats, stringers, posts and rails
      const L = Math.hypot(len, by - ay);
      if (alongX) {
        const th = Math.atan2(by - ay, len) * sg;
        B(L, .1, hw * 2, mx, my - .06, mz, shade(WOOD, .95), 0, 0, th);
        for (let u = .3; u < len - .1; u += .42) { const xx = ax + sg * u; B(.1, .08, hw * 2 + .1, xx, yAt(u) + .02, mz, shade(EDGE, .9 + R() * .2), 0, 0, th * .0) }
        for (const s of [-1, 1]) { B(L, .16, .12, mx, my - .18, mz + s * (hw - .04), POST, 0, 0, th); B(L, .06, .06, mx, my + .95, mz + s * (hw - .04), RAILC, 0, 0, th) }
        for (let u = 0; u <= len + .01; u += len / 2) for (const s of [-1, 1]) { const xx = ax + sg * u, yy = yAt(u); B(.08, 1, .08, xx, yy + .45, mz + s * (hw - .04), RAILC); post(xx, mz + s * (hw - .06), yy - .1) }
      } else {
        const th = -Math.atan2(by - ay, len) * sg;
        B(hw * 2, .1, L, mx, my - .06, mz, shade(WOOD, .95), th, 0, 0);
        for (let u = .3; u < len - .1; u += .42) { const zz = az + sg * u; B(hw * 2 + .1, .08, .1, mx, yAt(u) + .02, zz, shade(EDGE, .9 + R() * .2)) }
        for (const s of [-1, 1]) B(.12, .16, L, mx + s * (hw - .04), my - .18, mz, POST, th, 0, 0);
        for (let u = 0; u <= len + .01; u += len / 2) for (const s of [-1, 1]) { const zz = az + sg * u, yy = yAt(u); post(mx + s * (hw - .06), zz, yy - .1) }
      }
    } else {                                                   // flat deck: planks across, stringers, posts both edges, rail on the sea edge of upper decks
      const y = ay, up = y > cfg.Y + .5;
      if (alongX) {
        for (let u = .16; u < len; u += .32) B(.3, .08, hw * 2 + .2, ax + sg * u, y - .05, az, shade(WOOD, .8 + R() * .36), 0, 0, (R() - .5) * .03);
        for (const s of [-1, 1]) B(len, .12, .12, mx, y - .2, az + s * (hw - .06), POST);
        const nP = Math.max(1, Math.round(len / 3));
        for (let i = 0; i <= nP; i++) { const xx = ax + sg * len * i / nP; for (const s of [-1, 1]) post(xx, az + s * (hw - .08), y - .1);
          if (i < nP) { const xx2 = ax + sg * len * (i + .5) / nP; B(len / nP * 1.1, .07, .07, xx2, y - 1.3, az + hw, shade(POST, 1.2), 0, 0, 0) } }
        if (up) { B(len, .07, .07, mx, y + .95, az + hw - .04, RAILC); for (let i = 0; i <= nP * 2; i++) B(.07, 1, .07, ax + sg * len * i / (nP * 2), y + .45, az + hw - .04, RAILC) }
        else if (d.lane || d.wgw) for (let u = 2; u < len; u += 6) { B(.08, 1.2, .08, ax + sg * u, y + .5, az + hw - .05, POST); lamps.push([ax + sg * u, y + 1.15, az + hw - .05]) }
      } else {
        if (d.spur) { B(.08, 1.2, .08, ax + hw - .05, y + .5, bz - sg * .2, POST); lamps.push([ax + hw - .05, y + 1.15, bz - sg * .2]) }
        for (let u = .16; u < len; u += .32) B(hw * 2 + .2, .08, .3, ax, y - .05, az + sg * u, shade(WOOD, .8 + R() * .36), 0, 0, 0);
        for (const s of [-1, 1]) B(.12, .12, len, ax + s * (hw - .06), y - .2, mz, POST);
        const nP = Math.max(1, Math.round(len / 3)); for (let i = 0; i <= nP; i++) for (const s of [-1, 1]) post(ax + s * (hw - .08), az + sg * len * i / nP, y - .1);
      }
    }
    // the far end of a landing gets a rail; landings get a rear brace into the rock
    if (d.kind === 'land' && d.tier === 2) B(.14, 1, hw * 2, bx, ay + .45, az, RAILC);
    if (d.kind === 'land') for (let u = 1; u < len; u += 3) B(.16, .16, 1.6, ax + sg * u, ay - .35, az - hw + .0, POST);
    const m = new THREE.Mesh(env.merge(q), env.mat()); m.userData.cl = d.id; g.add(m); d.mesh = m;
    if (lamps.length) {
      const lq = lamps.map(l => [.2, .2, .2, l[0], l[1], l[2], 0xffc86a]);
      const lm = new THREE.Mesh(env.merge(lq), new THREE.MeshBasicMaterial({ vertexColors: true })); g.add(lm); d.lamp = lm;
    }
  }
  // ---------- door points and walking helpers ----------
  const doorPoint = k => { const p = S.byId[k.id]; return p ? { x: p.fx, z: p.fz, y: p.y } : { x: k.x, z: 13 } };
  const pathTo = (a, k) => { const p = S.byId[k.id]; if (!p) return null; const r = route(a.x, a.z, p.fx, p.fz); return r ? r.map(q => [q[0], q[1], q[2]]) : null };
  const place = k => { if (k && k.cliff && k.g) { k.g.position.set(k.x, k.y, k.z); k.g.rotation.y = k.yaw || 0 } };
  const install = () => { const PL = env.TW_PLOTS(); PL.length = 0; for (const p of S.plots) PL.push(p); S.installed = 1 };
  function ensure() { const sd = env.seed(); if (!S.ready || (sd !== S.seed && !env.SHANTY().shacks.length)) { layout(sd); install(); showBase() } return S }
  return { cfg, S, EX, drawAll, layout, route, snap, ground, reveal, showDeck, showBase, open, score, doorPoint, pathTo, place, install, ensure, built, mk, dijkstra, buildGraph };
};
if (typeof module !== 'undefined') module.exports = CLmake;
