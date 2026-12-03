/* Oort models: core mesh builder. Pure data, no THREE dependency.
   Units: metres. Y up. Origin = footprint centre at pad level. +Z = front (faces the path), -Z = back. */

const CLS = ['brick', 'rough', 'ashlar', 'plaster', 'timber', 'tile', 'slate', 'metal', 'cloth', 'glass'];
const CLS_ID = {}; CLS.forEach((c, i) => CLS_ID[c] = i);
/* Base colours (linear-ish sRGB hex). Texture thread: replace via the atlas, vertex colour multiplies. */
const PAL = {
  brick: 0xa65f48, rough: 0x9a9082, ashlar: 0xd9d0bc, plaster: 0xe7ddc7, timber: 0x7a5638,
  tile: 0xa4503a, slate: 0x5f6775, metal: 0x3b3e45, cloth: 0xb8372f, glass: 0xa9cde0,
  indigo: 0x2f3a78, brass: 0xc9a24a, ember: 0xff7a2a, leaf: 0x5f7f43, bone: 0xefe6d0, rust: 0x7b4a33
};
/* cloth and glass go to the second (double sided, blended) mesh */
const CLS_SECOND = { cloth: 1, glass: 1 };

function mulberry(a) { a >>>= 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hex2rgb(h) { return [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; }
function rgbMul(c, f) { return [Math.min(1, c[0] * f), Math.min(1, c[1] * f), Math.min(1, c[2] * f)]; }

/* 3x3 + translation, row layout [a,b,c, d,e,f, g,h,i, tx,ty,tz] applied as p' = M*p + t */
const I12 = () => [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
function mmul(A, B) { // A*B
  return [
    A[0] * B[0] + A[1] * B[3] + A[2] * B[6], A[0] * B[1] + A[1] * B[4] + A[2] * B[7], A[0] * B[2] + A[1] * B[5] + A[2] * B[8],
    A[3] * B[0] + A[4] * B[3] + A[5] * B[6], A[3] * B[1] + A[4] * B[4] + A[5] * B[7], A[3] * B[2] + A[4] * B[5] + A[5] * B[8],
    A[6] * B[0] + A[7] * B[3] + A[8] * B[6], A[6] * B[1] + A[7] * B[4] + A[8] * B[7], A[6] * B[2] + A[7] * B[5] + A[8] * B[8],
    A[0] * B[9] + A[1] * B[10] + A[2] * B[11] + A[9], A[3] * B[9] + A[4] * B[10] + A[5] * B[11] + A[10], A[6] * B[9] + A[7] * B[10] + A[8] * B[11] + A[11]];
}
const mT = (x, y, z) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z];
const mS = (x, y, z) => [x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 0];
const mRy = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c, 0, 0, 0]; };
const mRx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c, 0, 0, 0]; };
const mRz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1, 0, 0, 0]; };
function mApply(M, p) { return [M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[9], M[3] * p[0] + M[4] * p[1] + M[5] * p[2] + M[10], M[6] * p[0] + M[7] * p[1] + M[8] * p[2] + M[11]]; }
function m16(M) { // column-major 4x4 for THREE / glTF
  return [M[0], M[3], M[6], 0, M[1], M[4], M[7], 0, M[2], M[5], M[8], 0, M[9], M[10], M[11], 1];
}

class MB {
  constructor(seed) {
    this.rng = mulberry(seed || 1);
    this.cls = {}; CLS.forEach(c => this.cls[c] = { p: [], n: [], c: [], u: [], part: [] });
    this.M = I12(); this.stack = [];
    this.parts = []; this.partIdx = 0; this.partStack = [];
    this.details = [];
    this.jit = 0.05;
    this.setPart('body');
  }
  /* --- parts --- */
  setPart(name) { let i = this.parts.indexOf(name); if (i < 0) { i = this.parts.length; this.parts.push(name); } this.partIdx = i; }
  part(name, fn) { this.partStack.push(this.partIdx); this.setPart(name); fn(); this.partIdx = this.partStack.pop(); }
  /* --- transforms --- */
  push() { this.stack.push(this.M); return this; }
  pop() { this.M = this.stack.pop(); return this; }
  T(x, y, z) { this.M = mmul(this.M, mT(x, y, z)); return this; }
  Ry(a) { this.M = mmul(this.M, mRy(a)); return this; }
  Rx(a) { this.M = mmul(this.M, mRx(a)); return this; }
  Rz(a) { this.M = mmul(this.M, mRz(a)); return this; }
  S(x, y, z) { this.M = mmul(this.M, mS(x, y == null ? x : y, z == null ? x : z)); return this; }
  at(x, y, z, ry, fn) { this.push().T(x, y, z); if (ry) this.Ry(ry); fn(); return this.pop(); }
  /* --- colour --- */
  col(c, j) { // c: palette key | hex | [r,g,b]; apply per-piece jitter
    const b = typeof c === 'string' ? hex2rgb(PAL[c]) : typeof c === 'number' ? hex2rgb(c) : c;
    const f = 1 + (this.rng() * 2 - 1) * (j == null ? this.jit : j);
    return rgbMul(b, f);
  }
  /* --- raw triangle --- */
  tri(cls, a, b, c, col) {
    const A = mApply(this.M, a), B = mApply(this.M, b), C = mApply(this.M, c);
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    const k = this.cls[cls]; if (!k) throw new Error('bad class ' + cls);
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    for (const P of [A, B, C]) {
      k.p.push(P[0], P[1], P[2]); k.n.push(nx, ny, nz); k.c.push(col[0], col[1], col[2]);
      /* box-projected UV in metres so a tiling texture per class just works */
      if (ay >= ax && ay >= az) k.u.push(P[0], P[2]); else if (ax >= az) k.u.push(P[2], P[1]); else k.u.push(P[0], P[1]);
    }
    k.part.push(this.partIdx);
  }
  quad(cls, a, b, c, d, col) { this.tri(cls, a, b, c, col); this.tri(cls, a, c, d, col); }
  /* --- primitives --- */
  /* axis aligned box centred at (x,y,z); faces string subset of 'udnsew' (up down north(-z) south(+z) east(+x) west(-x)); default all but down */
  box(cls, col, x, y, z, sx, sy, sz, faces) {
    faces = faces || 'unsew';
    const c = this.col(col), hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const x0 = x - hx, x1 = x + hx, y0 = y - hy, y1 = y + hy, z0 = z - hz, z1 = z + hz;
    if (faces.includes('s')) this.quad(cls, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c);
    if (faces.includes('n')) this.quad(cls, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c);
    if (faces.includes('e')) this.quad(cls, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c);
    if (faces.includes('w')) this.quad(cls, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c);
    if (faces.includes('u')) this.quad(cls, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], c);
    if (faces.includes('d')) this.quad(cls, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c);
    return this;
  }
  /* box from base: y is the bottom */
  boxB(cls, col, x, y, z, sx, sy, sz, faces) { return this.box(cls, col, x, y + sy / 2, z, sx, sy, sz, faces); }
  /* convex polygon pts (x,y) CCW seen from +z, extruded z0..z1 */
  prism(cls, col, pts, z0, z1, caps) {
    const c = this.col(col), n = pts.length; caps = caps || 'fb';
    if (caps.includes('f')) for (let i = 1; i < n - 1; i++) this.tri(cls, [pts[0][0], pts[0][1], z1], [pts[i][0], pts[i][1], z1], [pts[i + 1][0], pts[i + 1][1], z1], c);
    if (caps.includes('b')) for (let i = 1; i < n - 1; i++) this.tri(cls, [pts[0][0], pts[0][1], z0], [pts[i + 1][0], pts[i + 1][1], z0], [pts[i][0], pts[i][1], z0], c);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      this.quad(cls, [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], c);
    }
    return this;
  }
  /* surface of revolution about Y. profile [[r,y],...] bottom to top. */
  lathe(cls, col, profile, seg, opts) {
    opts = opts || {}; const c = this.col(col); seg = seg || 12; const a0 = opts.a0 || 0, a1 = opts.a1 == null ? Math.PI * 2 : opts.a1;
    for (let i = 0; i < profile.length - 1; i++) {
      const [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
      for (let s = 0; s < seg; s++) {
        const t0 = a0 + (a1 - a0) * s / seg, t1 = a0 + (a1 - a0) * (s + 1) / seg;
        const p00 = [Math.cos(t0) * r0, y0, Math.sin(t0) * r0], p10 = [Math.cos(t1) * r0, y0, Math.sin(t1) * r0];
        const p01 = [Math.cos(t0) * r1, y1, Math.sin(t0) * r1], p11 = [Math.cos(t1) * r1, y1, Math.sin(t1) * r1];
        const cc = opts.band ? this.col(col, 0.03) : c;
        if (r0 < 1e-6) this.tri(cls, p00, p01, p11, cc);
        else if (r1 < 1e-6) this.tri(cls, p00, p11, p10, cc);
        else this.quad(cls, p00, p01, p11, p10, cc);
      }
    }
    if (opts.capBottom) { const [r, y] = profile[0]; for (let s = 0; s < seg; s++) { const t0 = a0 + (a1 - a0) * s / seg, t1 = a0 + (a1 - a0) * (s + 1) / seg; this.tri(cls, [0, y, 0], [Math.cos(t0) * r, y, Math.sin(t0) * r], [Math.cos(t1) * r, y, Math.sin(t1) * r], c); } }
    if (opts.capTop) { const [r, y] = profile[profile.length - 1]; for (let s = 0; s < seg; s++) { const t0 = a0 + (a1 - a0) * s / seg, t1 = a0 + (a1 - a0) * (s + 1) / seg; this.tri(cls, [0, y, 0], [Math.cos(t1) * r, y, Math.sin(t1) * r], [Math.cos(t0) * r, y, Math.sin(t0) * r], c); } }
    return this;
  }
  cyl(cls, col, x, y0, z, r, h, seg, caps) { return this.push().T(x, 0, z).lathe(cls, col, [[r, y0], [r, y0 + h]], seg || 8, { capTop: caps !== false, capBottom: false }).pop(); }
  /* cylinder lying along Z (wheels, barrels) centred at (x,y,z) */
  cylZ(cls, col, x, y, z, r, len, seg, rx) {
    this.push().T(x, y, z).Rx(Math.PI / 2 * (rx == null ? 1 : rx)); // lathe Y axis -> Z axis
    this.lathe(cls, col, [[r, -len / 2], [r, len / 2]], seg || 10, { capTop: true, capBottom: true });
    return this.pop();
  }
  cone(cls, col, x, y0, z, r, h, seg) { return this.push().T(x, 0, z).lathe(cls, col, [[r, y0], [0, y0 + h]], seg || 8, { capBottom: false }).pop(); }
  /* a thin strut between two points, square section t */
  strut(cls, col, a, b, t) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); if (L < 1e-6) return this;
    this.push().T((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    const yaw = Math.atan2(dx, dz), pit = -Math.asin(dy / L);
    this.Ry(yaw).Rx(pit); this.box(cls, col, 0, 0, 0, t, t, L, 'unsewd'); return this.pop();
  }
  /* --- detail instance (shared geometry, instanced by the game) --- */
  detail(name, x, y, z, ry, s, color) {
    const sv = Array.isArray(s) ? s : [s || 1, s || 1, s || 1];
    const M = mmul(this.M, mmul(mT(x, y, z), mmul(mRy(ry || 0), mS(sv[0], sv[1], sv[2]))));
    this.details.push({ name, m: M, color: color == null ? null : (typeof color === 'string' ? hex2rgb(PAL[color]) : typeof color === 'number' ? hex2rgb(color) : color) }); return this;
  }
  /* --- result --- */
  finish(meta) {
    const out = { meta: meta || {}, parts: this.parts.slice(), classes: {}, details: this.details.slice() };
    let tris = 0;
    for (const c of CLS) { const k = this.cls[c]; if (!k.p.length) continue; out.classes[c] = { p: new Float32Array(k.p), n: new Float32Array(k.n), c: new Float32Array(k.c), u: new Float32Array(k.u), part: new Uint16Array(k.part) }; tris += k.part.length; }
    out.tris = tris;
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const c in out.classes) { const p = out.classes[c].p; for (let i = 0; i < p.length; i += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[i + a]); hi[a] = Math.max(hi[a], p[i + a]); } }
    out.bbox = { min: lo, max: hi };
    return out;
  }
}
