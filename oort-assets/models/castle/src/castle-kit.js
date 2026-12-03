'use strict';
/* Oort castle kit v1.0: original procedural castle modules (no third-party assets, no textures).
   Built on the MB mesh builder of oort-models (dist/oort-models.js), passed in as `MB`.
   Metres, Y up, +Z = front. Spec: oort-design/procedural-architecture.md section 9A and castle.md.
   Ashlar blocks are 1.0 x 0.5 m; only the outer face is laid, the inner side is a plaster skin,
   and the 2.4 m core is one rough mass per run or tower (not counted in the piece budget). */

const PI2 = Math.PI * 2;
const BLOCK = 1.0, COURSE = 0.5, HALF_T = 1.2, REV = 0.6, BAT_H = 2.5, BAT_OUT = 0.44;
const DARK = 0x262a31;
const NORM = [[0, 0, 1], [-1, 0, 0], [0, 0, -1], [1, 0, 0]];   // square tower faces, outward

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const avg = pts => [0, 1, 2].map(i => pts.reduce((s, p) => s + p[i], 0) / pts.length);
const pad2 = n => String(n).padStart(2, '0');
const clamp01 = x => Math.max(0, Math.min(1, x));
const batter = v => v < BAT_H ? BAT_OUT * (1 - v / BAT_H) : 0;

/* Part naming. Staged builds: one node per construction stage (S01_label). Final builds: one node per component. */
function setP(c, n, label, comp) { c.b.setPart(c.staged ? 'S' + pad2(n) + '_' + label : comp); }

/* Quad whose winding makes it face `dir` (outward). */
function Q(b, cls, col, p, dir, jit) {
  let A = p[0], B = p[1], C = p[2], D = p[3];
  if (dot(cross(sub(B, A), sub(C, A)), dir) < 0) { const t = B; B = D; D = t; }
  b.quad(cls, A, B, C, D, b.col(col, jit == null ? 0.035 : jit));
}

/* Ashlar panel on a parametric face. s runs 0..1 across the face, v is height (or length for vaults),
   d is depth inward (0 = outer skin). o.n(v) gives the block count per course; odd courses are offset
   by half a block (running bond). o.openings: [{s0,s1,v0,v1}] cut the course and get reveal faces. */
function panel(c, o) {
  const b = c.b, v0 = o.v0 || 0, V = o.V, ops = o.openings || [], rev = o.rev == null ? REV : o.rev;
  const cls = o.cls || 'ashlar', col = o.col || 'ashlar';
  setP(c, o.stage[0], o.stage[1], o.stage[2]);
  for (let r = Math.floor(v0 / COURSE + 1e-9); r < Math.ceil(V / COURSE - 1e-9); r++) {
    const a = Math.max(v0, r * COURSE), z = Math.min(V, (r + 1) * COURSE);
    if (z - a < 1e-6) continue;
    const vm = (a + z) / 2, live = ops.filter(p => p.v1 > a + 1e-6 && p.v0 < z - 1e-6);
    const n = Math.max(1, Math.round(o.n(vm))), off = r % 2 ? 0.5 : 0;
    const cuts = [0, 1];
    for (let k = 0; k < n; k++) { const s = (k + off) / n; if (s > 1e-9 && s < 1 - 1e-9) cuts.push(s); }
    for (const p of live) cuts.push(clamp01(p.s0), clamp01(p.s1));
    cuts.sort((x, y) => x - y);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const s0 = cuts[i], s1 = cuts[i + 1], sm = (s0 + s1) / 2;
      if (s1 - s0 < 1e-6 || live.some(p => sm > p.s0 && sm < p.s1) || (o.inside && o.inside(sm, vm))) continue;
      Q(b, cls, col, [o.surf(s0, a, 0), o.surf(s1, a, 0), o.surf(s1, z, 0), o.surf(s0, z, 0)], o.dir(sm, vm));
    }
  }
  /* reveals: jambs, sill and head from the skin to depth rev, facing into the opening */
  for (const p of ops) {
    const a = Math.max(v0, p.v0), z = Math.min(V, p.v1);
    if (z - a < 1e-6) continue;
    const centre = o.surf((p.s0 + p.s1) / 2, (a + z) / 2, rev);
    const face = pts => Q(b, cls, col, pts, sub(centre, avg(pts)));
    for (const s of [p.s0, p.s1]) face([o.surf(s, a, 0), o.surf(s, a, rev), o.surf(s, z, rev), o.surf(s, z, 0)]);
    if (p.v0 >= v0 - 1e-6 && p.v0 < V) face([o.surf(p.s0, p.v0, 0), o.surf(p.s1, p.v0, 0), o.surf(p.s1, p.v0, rev), o.surf(p.s0, p.v0, rev)]);
    if (p.v1 <= V + 1e-6 && p.v1 > v0) face([o.surf(p.s0, p.v1, 0), o.surf(p.s0, p.v1, rev), o.surf(p.s1, p.v1, rev), o.surf(p.s1, p.v1, 0)]);
  }
}

/* Merlon at (x,y,z), base on y, yaw about Y. Shapes: square, swallowtail, rounded. 1.0 wide, 0.9 high, 0.6 deep. */
function merlon(b, shape, x, y, z, yaw) {
  b.at(x, y, z, yaw, () => {
    if (shape === 'swallowtail') {
      b.boxB('ashlar', 'ashlar', -0.3, 0, 0, 0.4, 0.9, 0.6);
      b.boxB('ashlar', 'ashlar', 0.3, 0, 0, 0.4, 0.9, 0.6);
      b.boxB('ashlar', 'ashlar', 0, 0, 0, 0.2, 0.7, 0.6);
    } else if (shape === 'rounded') {
      b.boxB('ashlar', 'ashlar', 0, 0, 0, 1.0, 0.4, 0.6);
      const half = [];
      for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6; half.push([0.5 * Math.cos(a), 0.4 + 0.5 * Math.sin(a)]); }
      b.prism('ashlar', 'ashlar', half, -0.3, 0.3);
    } else {
      b.boxB('ashlar', 'ashlar', 0, 0, 0, 1.0, 0.9, 0.6);
    }
  });
}

/* Arrow loop on the face plane z = 0, recessed into the wall (-z). Origin at slit base. */
function loopGeo(c, kind) {
  const b = c.b;
  setP(c, 1, 'slit', 'slit');
  const slitH = kind === 'keyhole' ? 0.7 : 1.0;
  b.box('slate', DARK, 0, slitH / 2, -0.25, 0.14, slitH, 0.5);
  if (kind === 'cross') b.box('slate', DARK, 0, 0.7, -0.25, 0.6, 0.14, 0.5);
  if (kind === 'keyhole') {
    const oct = [];
    for (let i = 0; i < 8; i++) { const a = PI2 * i / 8; oct.push([0.2 * Math.cos(a), 0.9 + 0.2 * Math.sin(a)]); }
    b.prism('slate', DARK, oct, -0.5, -0.25);
  }
  setP(c, 2, 'surround', 'surround');
  b.box('ashlar', 'ashlar', 0, 1.1, 0.03, 0.5, 0.1, 0.06);
  b.box('ashlar', 'ashlar', 0, -0.05, 0.03, 0.5, 0.1, 0.06);
  b.box('ashlar', 'ashlar', -0.3, 0.5, 0.03, 0.1, 1.2, 0.06);
  b.box('ashlar', 'ashlar', 0.3, 0.5, 0.03, 0.1, 1.2, 0.06);
}

/* Portcullis: iron grid in the plane z = 0, origin at the sill. */
function portcullisGeo(b, w, h) {
  const nv = 12, nh = 6;
  for (let i = 0; i < nv; i++) {
    const x = -w / 2 + i * w / (nv - 1);
    b.box('metal', 'metal', x, h / 2, 0, 0.07, h, 0.1);
    b.cone('metal', 'metal', x, 0, 0, 0.07, 0.2, 6);
  }
  for (let j = 0; j < nh; j++) b.box('metal', 'metal', 0, h * j / (nh - 1), 0, w, 0.08, 0.1);
}

/* Gate leaves: two oak leaves with iron straps, origin at the sill centre, leaves in plane z = 0. */
function gateLeavesGeo(b, passage, h) {
  for (const sx of [-1, 1]) {
    const cx = sx * passage / 4;
    b.boxB('timber', 'timber', cx, 0, 0, passage / 2, h, 0.12);
    for (const y of [0.25 * h, 0.5 * h, 0.75 * h]) b.box('metal', 'metal', cx, y, 0.07, passage / 2 - 0.1, 0.08, 0.04);
  }
}

/* Curtain run: ashlar outer face (2 blocks per square metre), optional battered base, rough core,
   top course and inner plaster skin. Stages R1 base, R2 lifts of 2 m, core, cap, skin. */
function curtainRun(c, o) {
  const b = c.b, L = o.L, H = o.H, hx = L / 2, batterOn = o.batter !== false;
  let n = o.n0;
  const x = s => -hx + s * L, nSeg = () => L / BLOCK;
  if (batterOn) {
    panel(c, { V: BAT_H, stage: [n, 'base', 'batter'], surf: (s, v, d) => [x(s), v, HALF_T + batter(v) - d], dir: () => [0, 0.17, 0.98], n: nSeg });
    n++;
  }
  let k = 1;
  for (let v = batterOn ? BAT_H : 0; v < H - 1e-6; v += 2, k++) {
    panel(c, { v0: v, V: Math.min(H, v + 2), stage: [n, 'lift' + pad2(k), 'face'], surf: (s, vv, d) => [x(s), vv, HALF_T - d], dir: () => [0, 0, 1], n: nSeg });
    n++;
  }
  setP(c, n, 'core', 'core');
  b.box('rough', 'rough', 0, H / 2, -REV / 2, L, H, 2 * HALF_T - REV);
  n++;
  setP(c, n, 'cap', 'face');
  Q(b, 'ashlar', 'ashlar', [[-hx, H, HALF_T], [hx, H, HALF_T], [hx, H, -HALF_T], [-hx, H, -HALF_T]], [0, 1, 0]);
  n++;
  setP(c, n, 'inner_skin', 'skin');
  Q(b, 'plaster', 'plaster', [[-hx, 0, -HALF_T - 0.01], [hx, 0, -HALF_T - 0.01], [hx, H, -HALF_T - 0.01], [-hx, H, -HALF_T - 0.01]], [0, 0, -1]);
  return n + 1;
}

/* Wall walk: 1.6 m flags on the top course, inner parapet, outer merlons every 2 m. */
function wallWalk(c, o) {
  const b = c.b, L = o.L, H = o.H, hx = L / 2;
  let n = o.n0;
  const nf = Math.round(L / 1.6), fw = L / nf;
  setP(c, n, 'flags', 'flags');
  for (let i = 0; i < nf; i++) b.box('ashlar', 'ashlar', -hx + fw * (i + 0.5), H + 0.125, 0, fw - 0.03, 0.25, 2 * HALF_T - 0.02);
  n++;
  setP(c, n, 'parapet', 'parapet');
  b.box('ashlar', 'ashlar', 0, H + 0.75, -1.0, L, 1.0, 0.4);
  n++;
  setP(c, n, 'merlons', 'crenels');
  for (let x = -hx + 1; x < hx - 0.5; x += 2) merlon(b, o.merlon || 'square', x, H + 0.25, HALF_T - 0.3, 0);
  return n + 1;
}

/* Round, square or tapered tower. Ashlar face in 2 m lifts, plinth with batter, rough core,
   roof: cone (round), hip (square) or flat parapet with merlons (tapered). Returns next stage number. */
function tower(c, o) {
  const b = c.b, H = o.H, R0 = o.R, taper = o.taper || 0, cx = o.x || 0, cz = o.z || 0, square = o.shape === 'square';
  let n = o.n0;
  const Rv = v => R0 - taper * v / H + batter(v);
  let faces;
  if (!square) {
    faces = [{
      surf: (s, v, d) => { const t = PI2 * s, r = Rv(v) - d; return [cx + r * Math.cos(t), v, cz + r * Math.sin(t)]; },
      dir: s => [Math.cos(PI2 * s), 0, Math.sin(PI2 * s)],
      n: v => PI2 * Rv(v) / BLOCK,
    }];
  } else {
    faces = NORM.map((nrm, i) => ({
      surf: (s, v, d) => {
        const A = Rv(v), cs = [[A, A], [-A, A], [-A, -A], [A, -A]];
        const P = cs[i], P2 = cs[(i + 1) % 4];
        return [cx + P[0] + (P2[0] - P[0]) * s - nrm[0] * d, v, cz + P[1] + (P2[1] - P[1]) * s - nrm[2] * d];
      },
      dir: () => nrm,
      n: v => 2 * Rv(v) / BLOCK,
    }));
  }
  /* loops (round only): each {th, v} cuts a 0.14 m slit, 1.0 m tall, into the face */
  const openings = [];
  if (!square) for (const L of (o.loops || [])) {
    const ws = 0.14 / (PI2 * R0), s0 = L.th / PI2 - ws / 2;
    openings.push({ s0, s1: s0 + ws, v0: L.v, v1: L.v + 1.0 });
  }
  const drawLift = (v0, V, stage, ops) => faces.forEach(f => panel(c, { v0, V, stage, surf: f.surf, dir: f.dir, n: f.n, openings: ops }));
  drawLift(0, BAT_H, [n, 'plinth', 'base'], []); n++;
  let k = 1;
  for (let v = BAT_H; v < H - 1e-6; v += 2, k++) { drawLift(v, Math.min(H, v + 2), [n, 'lift' + pad2(k), 'shell'], openings); n++; }
  setP(c, n, 'core', 'core');
  if (square) b.box('rough', 'rough', cx, H / 2, cz, 2 * (R0 - REV), H, 2 * (R0 - REV));
  else b.at(cx, 0, cz, 0, () => b.lathe('rough', 'rough', [[Rv(0) - REV, 0], [Rv(H) - REV, H]], 24, { capTop: true, capBottom: false }));
  n++;
  setP(c, n, 'roof', 'roof');
  if (o.crown === 'hip') {
    const A = Rv(H), apex = [cx, H + 4.5, cz];
    const cs = [[A, A], [-A, A], [-A, -A], [A, -A]];
    for (let i = 0; i < 4; i++) {
      const P = cs[i], P2 = cs[(i + 1) % 4], nrm = NORM[i];
      Q(b, 'slate', 'slate', [[cx + P[0], H, cz + P[1]], [cx + P2[0], H, cz + P2[1]], apex, apex], [nrm[0], 0.6, nrm[2]]);
    }
  } else if (o.crown === 'cone') {
    b.at(cx, H, cz, 0, () => b.cone('tile', 'tile', 0, 0, 0, Rv(H) + 0.6, 6.0, 20));
  } else if (o.crown === 'parapet') {
    const rOut = Rv(H), rIn = rOut - REV, seg = 24;
    for (let i = 0; i < seg; i++) {
      const a0 = PI2 * i / seg, a1 = PI2 * (i + 1) / seg;
      const P = (r, a) => [cx + r * Math.cos(a), H, cz + r * Math.sin(a)];
      Q(b, 'ashlar', 'ashlar', [P(rIn, a0), P(rOut, a0), P(rOut, a1), P(rIn, a1)], [0, 1, 0]);
    }
  }
  n++;
  if (o.crown === 'parapet') {
    setP(c, n, 'parapet', 'crenels');
    const Rt = Rv(H) - 0.3, N = Math.round(PI2 * Rt / 2);
    for (let i = 0; i < N; i++) { const a = PI2 * i / N; merlon(b, o.merlon || 'square', cx + Rt * Math.cos(a), H, cz + Rt * Math.sin(a), a + Math.PI / 2); }
    n++;
  }
  return n;
}

/* Polygon outline of a D-shaped tower (CCW in x,z): a flat front at z = f and a round back of radius R0.
   Returns nArc+1 points; the edge from the last point back to the first is the flat front. */
function dOutline(R0, f, nArc) {
  const phi = Math.asin(f / R0), pts = [];
  for (let i = 0; i <= nArc; i++) { const t = (Math.PI - phi) + (Math.PI + 2 * phi) * i / nArc; pts.push([R0 * Math.cos(t), R0 * Math.sin(t)]); }
  return pts;
}

/* Extrude a convex CCW polygon (x,z) from y0 to y1, with a flat top. */
function extrudeY(b, cls, col, pts, y0, y1) {
  const n = pts.length;
  for (let k = 0; k < n; k++) {
    const p = pts[k], q = pts[(k + 1) % n], ex = q[0] - p[0], ez = q[1] - p[1], L = Math.hypot(ex, ez);
    const nx = ez / L, nz = -ex / L;
    Q(b, cls, col, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [nx, 0, nz]);
  }
  for (let k = 0; k < n; k++) {
    const p = pts[k], q = pts[(k + 1) % n];
    Q(b, cls, col, [[0, y1, 0], [p[0], y1, p[1]], [q[0], y1, q[1]], [q[0], y1, q[1]]], [0, 1, 0]);
  }
}

/* D-shaped tower: panels on each outline edge, rough core, flat top with merlons on the edges.
   Optional machicolations: a corbel every 1.5 m just below the parapet. Returns next stage number. */
function towerD(c, o) {
  const b = c.b, H = o.H, R0 = o.R, cx = o.x || 0, cz = o.z || 0, f = 0.6 * R0, nArc = 12;
  let n = o.n0;
  const P0 = dOutline(R0, f, nArc), m = P0.length;
  const kf = v => (R0 + batter(v)) / R0;
  const pt = (k, v) => { const p = P0[k % m]; return [cx + p[0] * kf(v), cz + p[1] * kf(v)]; };
  const nrm = k => { const p = P0[k], q = P0[(k + 1) % m], ex = q[0] - p[0], ez = q[1] - p[1], L = Math.hypot(ex, ez); return [ez / L, -ex / L]; };
  const faces = P0.map((_, k) => ({
    surf: (s, v, d) => { const p = pt(k, v), q = pt(k + 1, v), nn = nrm(k); return [p[0] + (q[0] - p[0]) * s - nn[0] * d, v, p[1] + (q[1] - p[1]) * s - nn[1] * d]; },
    dir: () => { const nn = nrm(k); return [nn[0], 0, nn[1]]; },
    n: v => { const p = pt(k, v), q = pt(k + 1, v); return Math.hypot(q[0] - p[0], q[1] - p[1]) / BLOCK; },
  }));
  const drawLift = (v0, V, stage) => faces.forEach(fc => panel(c, { v0, V, stage, surf: fc.surf, dir: fc.dir, n: fc.n }));
  drawLift(0, BAT_H, [n, 'plinth', 'base']); n++;
  let k = 1;
  for (let v = BAT_H; v < H - 1e-6; v += 2, k++) { drawLift(v, Math.min(H, v + 2), [n, 'lift' + pad2(k), 'shell']); n++; }
  setP(c, n, 'core', 'core');
  const si = kf(H) - REV / R0;
  extrudeY(c.b, 'rough', 'rough', P0.map(p => [cx + p[0] * si, cz + p[1] * si]), 0, H);
  n++;
  setP(c, n, 'roof', 'roof');
  for (let e = 0; e < m; e++) {
    const o0 = pt(e, H), o1 = pt(e + 1, H);
    const i0 = [cx + P0[e][0] * si, cz + P0[e][1] * si], i1 = [cx + P0[(e + 1) % m][0] * si, cz + P0[(e + 1) % m][1] * si];
    Q(b, 'ashlar', 'ashlar', [[o0[0], H, o0[1]], [o1[0], H, o1[1]], [i1[0], H, i1[1]], [i0[0], H, i0[1]]], [0, 1, 0]);
  }
  n++;
  setP(c, n, 'parapet', 'crenels');
  for (let e = 0; e < m; e++) {
    const p = pt(e, H), q = pt(e + 1, H), nn = nrm(e), L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const cnt = Math.max(1, Math.round(L / 2)), ex = (q[0] - p[0]) / L, ez = (q[1] - p[1]) / L;
    for (let j = 0; j < cnt; j++) {
      const t = (j + 0.5) / cnt, x = p[0] + (q[0] - p[0]) * t - nn[0] * 0.3, z = p[1] + (q[1] - p[1]) * t - nn[1] * 0.3;
      merlon(b, 'square', x, H, z, Math.atan2(-ez, ex));
    }
  }
  n++;
  if (o.machic) {
    setP(c, n, 'machicolations', 'corbels');
    for (let e = 0; e < m; e++) {
      const p = pt(e, H), q = pt(e + 1, H), nn = nrm(e), L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const cnt = Math.max(1, Math.round(L / 1.5)), ex = (q[0] - p[0]) / L, ez = (q[1] - p[1]) / L;
      for (let j = 0; j < cnt; j++) {
        const t = (j + 0.5) / cnt, x = p[0] + (q[0] - p[0]) * t + nn[0] * 0.2, z = p[1] + (q[1] - p[1]) * t + nn[1] * 0.2;
        b.at(x, H - 0.7, z, Math.atan2(-ez, ex), () => b.boxB('ashlar', 'ashlar', 0, 0, 0, 0.5, 0.7, 0.5));
      }
    }
    n++;
  }
  return n;
}

/* Main gatehouse: two round flanking towers, gate block with a true round-headed passage (soffit
   on both faces), barrel vault, rough masses, merlons and machicolations over the front and back.
   Default: 4.4 m passage, portcullis (closed) and leaves. Seers' Gate (o.seers): 2.8 m passage, no
   portcullis or leaves, a bell in a timber frame on the roof. Stages S01 onward. */
function gatehouse(c, o) {
  o = o || {};
  const b = c.b, seers = !!o.seers;
  const PW = seers ? 1.4 : 2.2, RT = seers ? 2.2 : 3.2, HT = seers ? 10 : 14, H = seers ? 7 : 9;
  const OPEN = seers ? 3.2 : 5.0, HZ = seers ? 2.6 : 3.2;
  const HX = PW + RT - 0.2, VAULT = OPEN + PW;
  const sx = x => (x + HX) / (2 * HX);
  const ops = [{ s0: sx(-PW), s1: sx(PW), v0: 0, v1: OPEN }];
  const inside = (s, v) => { if (v <= OPEN) return false; const x = -HX + 2 * HX * s, y = v - OPEN; return x * x + y * y <= PW * PW; };
  let n = 1;
  for (const tx of [-HX, HX]) n = tower(c, { shape: 'round', R: RT, H: HT, x: tx, z: 0, crown: 'cone', n0: 1 });
  for (const sg of [1, -1]) panel(c, {
    V: H, stage: [n, 'gate_walls', 'shell'], n: () => 2 * HX, openings: ops, inside,
    surf: (s, v, d) => [-HX + 2 * HX * s, v, sg * (HZ - d)], dir: () => [0, 0, sg],
  });
  n++;
  setP(c, n, 'arch', 'shell');
  for (const sg of [1, -1]) for (let i = 0; i < 12; i++) {
    const t1 = Math.PI * i / 12, t2 = Math.PI * (i + 1) / 12, tm = (t1 + t2) / 2;
    const pt = (t, d) => [-PW * Math.cos(t), OPEN + PW * Math.sin(t), sg * (HZ - d)];
    Q(b, 'ashlar', 'ashlar', [pt(t1, 0), pt(t2, 0), pt(t2, REV), pt(t1, REV)], [Math.cos(tm), -Math.sin(tm), 0]);
  }
  n++;
  setP(c, n, 'gate_core', 'core');
  const zd = 2 * (HZ - REV);
  b.box('rough', 'rough', -(HX + PW) / 2, H / 2, 0, HX - PW, H, zd);
  b.box('rough', 'rough', (HX + PW) / 2, H / 2, 0, HX - PW, H, zd);
  b.box('rough', 'rough', 0, (VAULT + H) / 2, 0, 2 * PW, H - VAULT, zd);
  n++;
  panel(c, {
    V: 2 * HZ, stage: [n, 'vault', 'vault'], n: () => Math.round(Math.PI * PW),
    surf: (s, v, d) => { const t = Math.PI * s, r = PW - d; return [-r * Math.cos(t), OPEN + r * Math.sin(t), -HZ + v]; },
    dir: s => { const t = Math.PI * s; return [Math.cos(t), -Math.sin(t), 0]; },
  });
  n++;
  setP(c, n, 'gate_top', 'roof');
  Q(b, 'ashlar', 'ashlar', [[-HX, H, HZ], [HX, H, HZ], [HX, H, -HZ], [-HX, H, -HZ]], [0, 1, 0]);
  n++;
  setP(c, n, 'parapet', 'crenels');
  for (let x = -(HX - 0.4); x <= HX - 0.39; x += 2) for (const sg of [1, -1]) merlon(b, 'square', x, H, sg * (HZ - 0.3), 0);
  n++;
  setP(c, n, 'machicolations', 'corbels');
  for (let x = -(HX - 1); x <= HX - 0.99; x += 1.5) for (const sg of [1, -1]) b.at(x, H - 0.7, sg * (HZ + 0.2), 0, () => b.boxB('ashlar', 'ashlar', 0, 0, 0, 0.5, 0.7, 0.5));
  n++;
  if (!seers) {
    setP(c, n, 'portcullis', 'portcullis');
    b.at(0, 0, HZ - 0.6, 0, () => portcullisGeo(b, 2 * PW - 0.4, Math.min(OPEN - 0.4, 4.6)));
    n++;
    setP(c, n, 'leaves', 'leaves');
    b.at(0, 0, -(HZ - 0.6), 0, () => gateLeavesGeo(b, 2 * PW, 4.4));
    n++;
  } else {
    setP(c, n, 'belfry', 'bell');
    b.at(0, H, 0, 0, () => {
      for (const x of [-0.9, 0.9]) for (const z of [-0.8, 0.8]) b.boxB('timber', 'timber', x, 0, z, 0.14, 2.0, 0.14);
      b.boxB('timber', 'timber', 0, 1.9, 0, 2.2, 0.16, 0.14);
      b.at(0, 1.0, 0, 0, () => b.lathe('metal', 0xc9a24a, [[0.02, 0.0], [0.3, 0.0], [0.36, 0.25], [0.25, 0.6], [0.08, 0.75], [0.02, 0.8]], 14, { capBottom: false }));
    });
    n++;
  }
  return n + 1;
}

const MODULES = {
  crenel_square:      { note: 'Merlon, square. Instanced every 2 m on the walk and roof edges.', dims: [1.0, 0.9, 0.6], make: c => { setP(c, 1, 'merlon', 'merlon'); merlon(c.b, 'square', 0, 0, 0, 0); } },
  crenel_swallowtail: { note: 'Merlon with a swallowtail notch (Courtly).', dims: [1.0, 0.9, 0.6], make: c => { setP(c, 1, 'merlon', 'merlon'); merlon(c.b, 'swallowtail', 0, 0, 0, 0); } },
  crenel_rounded:     { note: 'Merlon, rounded top (Devout).', dims: [1.0, 0.9, 0.6], make: c => { setP(c, 1, 'merlon', 'merlon'); merlon(c.b, 'rounded', 0, 0, 0, 0); } },
  loop_plain:         { note: 'Arrow slit, plain. Instanced; sits on the face plane z = 0.', dims: [0.5, 1.2, 0.5], make: c => loopGeo(c, 'plain') },
  loop_cross:         { note: 'Arrow slit, cross bar.', dims: [0.6, 1.2, 0.5], make: c => loopGeo(c, 'cross') },
  loop_keyhole:       { note: 'Arrow slit with a keyhole head.', dims: [0.5, 1.3, 0.5], make: c => loopGeo(c, 'keyhole') },
  battered_base:      { note: 'Battered plinth, 2.5 m, 0.44 m out at ground (about 10 degrees). Same frame as curtain_run.', dims: [8, 2.5, 0.44], make: c => panel(c, { V: BAT_H, stage: [1, 'batter', 'batter'], n: () => 8, dir: () => [0, 0.17, 0.98], surf: (s, v, d) => [-4 + 8 * s, v, HALF_T + batter(v) - d] }) },
  portcullis:         { note: 'Portcullis grid, 4.0 x 4.6 m, origin at sill. Animated by gate state.', dims: [4.0, 4.6, 0.1], make: c => { setP(c, 1, 'bars', 'bars'); portcullisGeo(c.b, 4.0, 4.6); } },
  gate_leaves:        { note: 'Two oak gate leaves with iron straps, 4.4 x 4.4 m passage.', dims: [4.4, 4.4, 0.12], make: c => { setP(c, 1, 'leaves', 'leaves'); gateLeavesGeo(c.b, 4.4, 4.4); } },
  curtain_run:        { note: 'Curtain run, 8 m long, 10 m high, 2.4 m thick. Batter, ashlar face, core, top course, inner skin.', dims: [8, 10, 2.4], make: c => curtainRun(c, { L: 8, H: 10, n0: 1 }) },
  wall_walk:          { note: 'Wall walk, 8 m: 1.6 m flags, inner parapet, merlons every 2 m. Sits on top of curtain_run.', dims: [8, 1.25, 2.4], make: c => wallWalk(c, { L: 8, H: 10, n0: 1 }) },
  tower_round:        { note: 'Round tower, radius 4.2 m, 17 m high, cone roof. Loops instanced.', dims: [8.4, 17, 8.4], make: c => tower(c, { shape: 'round', R: 4.2, H: 17, crown: 'cone', n0: 1 }) },
  tower_square:       { note: 'Square tower, 8 m side, 17 m high, hip roof.', dims: [8, 17, 8], make: c => tower(c, { shape: 'square', R: 4.0, H: 17, crown: 'hip', n0: 1 }) },
  tower_tapered:      { note: 'Tapered round tower, 10 m base narrowing 1.6 m, 17 m high, flat parapet with merlons.', dims: [10, 17, 10], make: c => tower(c, { shape: 'round', R: 5.0, taper: 1.6, H: 17, crown: 'parapet', n0: 1 }) },
  gatehouse:          { note: 'Main gatehouse, two round flanking towers 14 m, gate block 9 m, round-headed 4.4 m passage, machicolations, portcullis and leaves.', dims: [16.8, 14, 6.4], make: c => gatehouse(c) },
  gate_seers:         { note: "Seers' Gate: 2.8 m round-headed passage in a smaller gate block, no portcullis or leaves, a bell in a timber frame.", dims: [11.2, 10, 4.8], make: c => gatehouse(c, { seers: true }) },
  tower_d:            { note: 'D-shaped tower, radius 4.2 m, flat front, 17 m high, merlon crown and machicolations.', dims: [6.7, 17, 6.7], make: c => towerD(c, { R: 4.2, H: 17, n0: 1, machic: true }) },
};

function build(MB, id, opts) {
  const staged = !!(opts && opts.staged);
  const b = new MB(7);
  b.jit = 0.04;
  MODULES[id].make({ b, staged });
  const m = b.finish({ id: 'castle:' + id, name: id, staged, dims: MODULES[id].dims, note: MODULES[id].note });
  return m;
}

const API = { MODULES, build, BLOCK, COURSE, HALF_T, REV, BAT_H, DARK: DARK, version: '1.0' };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else (typeof window !== 'undefined' ? window : globalThis).CastleKit = API;
