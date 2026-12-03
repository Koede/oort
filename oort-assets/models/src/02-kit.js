/* Oort models: kit modules (procedural architecture spec, section 3.1). Each takes the builder first. */
const K = {};
const PI = Math.PI;

/* ---------- Foundation ---------- */
K.plinth = (b, w, d, o) => { o = o || {}; const h = o.h || 0.45, st = o.step == null ? 0.12 : o.step, cls = o.cls || 'rough', col = o.col || 'rough';
  b.part(o.part || 'plinth', () => { b.boxB(cls, col, 0, -0.15, 0, w + st * 2, h + 0.15, d + st * 2); b.boxB('ashlar', 'ashlar', 0, h, 0, w + st * 2.4, 0.07, d + st * 2.4); }); };
K.stilt = (b, w, d, h, o) => { o = o || {}; const sp = o.spacing || 2.2, nx = Math.max(2, Math.round(w / sp) + 1), nz = Math.max(2, Math.round(d / sp) + 1);
  b.part('stilt', () => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -w / 2 + i * w / (nx - 1), z = -d / 2 + j * d / (nz - 1);
      b.boxB('rough', 'rough', x, -h, z, 0.55, h, 0.55, 'unsew'); }
    for (let j = 0; j < nz; j++) b.boxB('timber', 'timber', 0, 0, -d / 2 + j * d / (nz - 1), w + 0.3, 0.3, 0.3);
    for (let i = 0; i < nx; i++) b.boxB('timber', 'timber', -w / 2 + i * w / (nx - 1), 0.0, 0, 0.3, 0.25, d + 0.3); }); };

/* ---------- Walls ---------- */
/* wall along X, centred, y 0..h, thickness t centred on z=0. Openings: {x,w,h,y,arch:'round'|'seg',kind:'door'|'window'|'open'|'shop',style}.
   Returns info per opening (world-local) so recipes can place details. */
K.wall = (b, L, h, t, o) => {
  o = o || {}; const cls = o.cls || 'brick', col = o.col || cls, ops = (o.openings || []).slice().sort((a, c) => a.x - c.x || (a.y || 0) - (c.y || 0));
  const info = []; let cur = -L / 2;
  const seg = (x0, x1, y0, y1) => { if (x1 - x0 > 1e-3 && y1 - y0 > 1e-3) b.boxB(cls, col, (x0 + x1) / 2, y0, 0, x1 - x0, y1 - y0, t); };
  /* group openings that share a column (stacked door, window) */
  const groups = []; for (const p of ops) { const g = groups[groups.length - 1]; if (g && Math.abs(g.x - p.x) < 0.05) { g.list.push(p); g.x0 = Math.min(g.x0, p.x - p.w / 2); g.x1 = Math.max(g.x1, p.x + p.w / 2); } else groups.push({ x: p.x, x0: p.x - p.w / 2, x1: p.x + p.w / 2, list: [p] }); }
  b.part(o.part || 'wall', () => {
    for (const g of groups) {
      seg(cur, g.x0, 0, h); let yc = 0;
      g.list.sort((a, c) => (a.y || 0) - (c.y || 0));
      g.list.forEach((p, gi) => {
        const x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, sill = p.y || 0, top = sill + p.h, next = g.list[gi + 1] ? (g.list[gi + 1].y || 0) : h;
        seg(g.x0, g.x1, yc, sill); seg(g.x0, x0, sill, top); seg(x1, g.x1, sill, top);
        if (!p.arch) { seg(x0, x1, top, next); b.boxB('ashlar', 'ashlar', p.x, top - 0.02, 0, p.w + 0.3, 0.16, t + 0.08); yc = top; if (gi === g.list.length - 1) yc = top; }
        else {
          const rise = p.arch === 'seg' ? p.w * 0.28 : p.w / 2, R = (p.w * p.w / 4 + rise * rise) / (2 * rise), spring = top - rise, yc0 = spring + rise - R;
          const N = Math.max(6, Math.round(p.w / 0.3)); const sw = p.w / N;
          for (let i = 0; i < N; i++) { const xc = -p.w / 2 + sw * (i + 0.5), y = yc0 + Math.sqrt(Math.max(0, R * R - xc * xc)); seg(p.x + xc - sw / 2, p.x + xc + sw / 2, y, next); }
          const half = Math.asin(Math.min(1, p.w / 2 / R)), nv = Math.max(7, (Math.round(p.w * 2.2) | 1)), rw = o.ring || 0.3;
          for (let i = 0; i < nv; i++) {
            const a0 = -half + 2 * half * i / nv, a1 = -half + 2 * half * (i + 1) / nv;
            const P = (a, r) => [p.x + Math.sin(a) * r, yc0 + Math.cos(a) * r];
            b.prism('ashlar', i === (nv >> 1) ? 'brass' : 'ashlar', [P(a0, R), P(a1, R), P(a1, R + rw), P(a0, R + rw)].reverse(), -t / 2 - 0.04, t / 2 + 0.04);
          }
          yc = next;
        }
        info.push({ x: p.x, y: sill, w: p.w, h: p.h, arch: p.arch, kind: p.kind, style: p.style, top, spring: p.arch ? top - (p.arch === 'seg' ? p.w * 0.28 : p.w / 2) : top });
      });
      seg(g.x0, g.x1, yc, h); cur = g.x1;
    }
    seg(cur, L / 2, 0, h);
  });
  return info;
};
/* place details into wall openings. face=+1 front (z=+t/2), -1 back. wallT thickness */
K.fill = (b, info, t, face, o) => { o = o || {};
  for (const p of info) {
    const z = face * (t / 2 - 0.1), ry = face > 0 ? 0 : PI;
    const x = p.x * face; // mirrored when yawed by PI (caller already applies the yaw to the wall frame)
    const px = face > 0 ? p.x : -p.x;
    if (p.kind === 'door') b.detail(p.arch ? 'door_arched' : (p.style === 'double' ? 'door_double' : p.style === 'studded' ? 'door_studded' : 'door_plain'), px, p.y, z, ry, [p.w, p.h, 1], o.door || null);
    else if (p.kind === 'window') {
      b.detail(p.arch ? 'window_arch' : 'window_rect', px, p.y, z, ry, [p.w, p.h, 1], null);
      if (o.shutters) { b.detail('shutter', px - p.w / 2 - p.w * 0.25, p.y, z + face * 0.02, ry, [p.w / 2, p.h, 1], o.shutterCol || null); b.detail('shutter', px + p.w / 2 + p.w * 0.25, p.y, z + face * 0.02, ry, [p.w / 2, p.h, 1], o.shutterCol || null); }
    }
    else if (p.kind === 'shop') b.detail('shopfront', px, p.y, z, ry, [p.w, p.h, 1], o.door || null);
  }
};
K.pilaster = (b, h, o) => { o = o || {}; const w = o.w || 0.5, dp = o.depth || 0.3, bt = o.batter || 0.0, cls = o.cls || 'ashlar';
  b.part('pilaster', () => { b.push();
    b.prism(cls, cls, [[-w / 2 - bt, 0], [w / 2 + bt, 0], [w / 2, h], [-w / 2, h]], 0, dp, 'fb');
    b.boxB(cls, cls, 0, h, dp / 2 - 0.02, w + 0.14, 0.18, dp + 0.08); b.pop(); }); };
K.band = (b, L, o) => { o = o || {}; const kind = o.kind || 'string', c = o.col || (kind === 'cornice' ? 'brass' : 'ashlar'), t = o.t || 0.5;
  b.part('band', () => { if (kind === 'string') b.boxB('ashlar', c, 0, 0, 0, L, 0.14, t + 0.1);
    else if (kind === 'cornice') { b.boxB('ashlar', 'indigo', 0, 0, 0, L, 0.16, t + 0.18); b.boxB('metal', 'brass', 0, 0.16, 0, L, 0.06, t + 0.24); b.boxB('ashlar', 'ashlar', 0, 0.22, 0, L, 0.12, t + 0.3); }
    else { for (let x = -L / 2 + 0.3; x <= L / 2 - 0.2; x += 0.6) b.boxB('ashlar', c, x, 0, 0, 0.3, 0.22, t + 0.22); b.boxB('ashlar', c, 0, 0.22, 0, L, 0.1, t + 0.3); } }); };
K.quoin = (b, h, o) => { o = o || {}; const c = o.col || 'ashlar'; b.part('quoin', () => { let y = 0, i = 0; while (y < h - 0.05) { const hh = 0.3; const long = i++ % 2; b.boxB('ashlar', c, long ? 0.12 : 0.0, y, long ? 0.12 : 0.0, long ? 0.6 : 0.4, hh - 0.03, long ? 0.4 : 0.6); y += hh; } }); };
K.parapet = (b, L, o) => { o = o || {}; const h = o.h || 0.9, t = o.t || 0.4, cren = o.crenel || 0, cls = o.cls || 'ashlar';
  b.part('parapet', () => { if (!cren) b.boxB(cls, cls, 0, 0, 0, L, h, t); else { b.boxB(cls, cls, 0, 0, 0, L, h * 0.6, t); const n = Math.max(2, Math.floor(L / 1.0)); for (let i = 0; i < n; i++) b.boxB(cls, cls, -L / 2 + (i + 0.5) * L / n, h * 0.6, 0, L / n * 0.55, h * 0.4, t); } b.boxB('ashlar', 'ashlar', 0, h, 0, L + 0.06, 0.06, t + 0.08, 'u'); }); };
K.frame = (b, L, h, o) => { o = o || {}; const bays = o.bays || Math.max(1, Math.round(L / 2.2)), t = o.t || 0.45, bw = L / bays;
  b.part('frame', () => {
    b.boxB('plaster', 'plaster', 0, 0.2, 0, L, h - 0.4, t * 0.6); /* infill */
    for (let i = 0; i <= bays; i++) b.boxB('timber', 'timber', -L / 2 + i * bw, 0, 0, 0.18, h, t, 'unsew');
    b.boxB('timber', 'timber', 0, 0, 0, L, 0.2, t); b.boxB('timber', 'timber', 0, h - 0.2, 0, L, 0.2, t); b.boxB('timber', 'timber', 0, h / 2 - 0.08, 0, L, 0.14, t * 1.02);
    for (let i = 0; i < bays; i++) { const x = -L / 2 + (i + 0.5) * bw; if (!o.noBrace) { b.strut('timber', 'timber', [x - bw / 2 + 0.1, 0.2, t / 2 + 0.01], [x, h / 2 - 0.1, t / 2 + 0.01], 0.12); b.strut('timber', 'timber', [x + bw / 2 - 0.1, 0.2, t / 2 + 0.01], [x, h / 2 - 0.1, t / 2 + 0.01], 0.12); } } }); };
K.lintel = (b, span, o) => { o = o || {}; b.boxB(o.cls || 'ashlar', o.col || 'ashlar', 0, 0, 0, span + 0.5, 0.25, o.t || 0.6); };

/* ---------- Spans ---------- */
/* barrel vault along Z; centre of the springing line at origin. Returns inner radius */
K.vault = (b, span, len, o) => { o = o || {}; const th = o.thick || 0.4, r = span / 2, R = r + th, n = o.seg || 10, cls = o.cls || 'ashlar', col = o.col || cls;
  b.part(o.part || 'vault', () => { for (let i = 0; i < n; i++) { const a0 = PI * i / n, a1 = PI * (i + 1) / n; const P = (a, rr) => [Math.cos(a) * rr, Math.sin(a) * rr];
      b.prism(cls, col, [P(a0, r), P(a1, r), P(a1, R), P(a0, R)].reverse(), -len / 2, len / 2, 'fb'); } }); return r; };
/* free standing arch (rings only), springing at y=0 */
K.arch = (b, span, o) => { o = o || {}; const rise = o.rise == null ? span / 2 : o.rise, t = o.t || 0.5, rw = o.ring || 0.3;
  const R = (span * span / 4 + rise * rise) / (2 * rise), yc = rise - R, half = Math.asin(Math.min(1, span / 2 / R)), nv = Math.max(7, (Math.round(span * 2.2) | 1));
  b.part(o.part || 'arch', () => { for (let i = 0; i < nv; i++) { const a0 = -half + 2 * half * i / nv, a1 = -half + 2 * half * (i + 1) / nv; const P = (a, r) => [Math.sin(a) * r, yc + Math.cos(a) * r];
      b.prism('ashlar', i === (nv >> 1) ? 'brass' : 'ashlar', [P(a0, R), P(a1, R), P(a1, R + rw), P(a0, R + rw)].reverse(), -t / 2, t / 2); } }); return { R, yc, top: rise + rw }; };

/* ---------- Roofs. All roofs sit with eaves at y=0 above the wall top, footprint w (x) by d (z). ---------- */
const roofSlab = (b, cls, col, x, y, z, sx, sz, ang, axis, tk) => { // slab rotated about X (axis 'x') by ang
  b.push().T(x, y, z); if (axis === 'x') b.Rx(ang); b.box(cls, col, 0, tk / 2 * -1, 0, sx, tk, sz, 'udnsew'); b.pop(); };
K.gable = (b, w, d, o) => { o = o || {}; const pitch = o.pitch || 0.6, ov = o.overhang == null ? 0.45 : o.overhang, tk = 0.16, cls = o.cls || 'tile', col = o.col || cls;
  const H = (d / 2) * pitch, ang = Math.atan(pitch), Ls = Math.hypot(d / 2 + ov, H + ov * pitch), ovx = o.ovx == null ? ov : o.ovx;
  b.part(o.part || 'roof', () => { b.push();
    for (const s of [1, -1]) { b.push(); if (s < 0) b.Ry(PI); b.T(0, -ov * pitch, d / 2 + ov); b.Rx(ang); b.box(cls, col, 0, tk / 2, -Ls / 2, w + ovx * 2, tk, Ls, 'udnsew'); b.pop(); }
    b.boxB('timber', 'timber', 0, H + 0.02, 0, w + ovx * 2 + 0.1, 0.12, 0.3); b.boxB(cls, cls, 0, H + 0.1, 0, w + ovx * 2 + 0.1, 0.1, 0.45); /* ridge */
    if (o.gableEnds !== false) for (const s of [1, -1]) { b.push().Ry(s * PI / 2); b.prism(o.endCls || 'plaster', o.endCol || 'plaster', [[-d / 2, 0], [d / 2, 0], [0, H]], w / 2 - 0.32, w / 2, 'f'); b.pop(); }
    if (o.rafters !== false) b.part('rafters.fine', () => { const n = Math.max(3, Math.floor(w / 0.9)); for (let i = 0; i < n; i++) for (const s of [1, -1]) b.boxB('timber', 'timber', -w / 2 + 0.3 + i * (w - 0.6) / (n - 1), -0.18, s * (d / 2 + ov * 0.55), 0.1, 0.16, 0.5, 'unsew'); });
    b.pop(); }); return H; };
K.leanto = (b, w, d, o) => { o = o || {}; const pitch = o.pitch || 0.35, ov = o.overhang == null ? 0.35 : o.overhang, cls = o.cls || 'tile', rise = d * pitch, ang = Math.atan(pitch), Ls = Math.hypot(d + ov * 2, rise + ov * 2 * pitch);
  b.part(o.part || 'roof', () => { b.push().T(0, rise + ov * pitch, -d / 2 - ov).Rx(ang); b.box(cls, o.col || cls, 0, 0.08, Ls / 2, w + ov * 2, 0.16, Ls, 'udnsew'); b.pop(); }); return rise + ov * pitch; };
K.hip = (b, w, d, o) => { o = o || {}; const pitch = o.pitch || 0.6, ov = o.overhang == null ? 0.4 : o.overhang, cls = o.cls || 'tile', col = o.col || cls;
  const hw = w / 2 + ov, hd = d / 2 + ov, H = Math.min(w, d) / 2 * pitch, rl = Math.max(0, (w - d) / 2); /* ridge half length along x if w>d */
  const ey = -ov * pitch, c = b.col(col);
  b.part(o.part || 'roof', () => {
    const A = [-hw, ey, hd], B = [hw, ey, hd], C = [hw, ey, -hd], D = [-hw, ey, -hd], R1 = [-rl, H, 0], R2 = [rl, H, 0];
    b.quad(cls, A, B, R2, R1, c); b.quad(cls, C, D, R1, R2, c); b.tri(cls, B, C, R2, c); b.tri(cls, D, A, R1, c);
    b.quad('timber', A, D, C, B, b.col('timber')); /* soffit */
    b.boxB('timber', 'timber', 0, H, 0, Math.max(0.3, rl * 2) , 0.1, 0.2); }); return H; };
K.terrace = (b, w, d, o) => { o = o || {}; b.part(o.part || 'roof', () => { b.boxB('ashlar', 'ashlar', 0, 0, 0, w + 0.3, 0.3, d + 0.3); K.parapet(b, w, { h: o.parapet || 0.9, t: 0.35 }); }); };
K.dome = (b, r, o) => { o = o || {}; const rings = o.rings || 7, col = o.col || 'indigo', seg = o.seg || 20, prof = [];
  for (let i = 0; i <= rings; i++) { const a = (PI / 2) * i / rings; prof.push([Math.cos(a) * r, Math.sin(a) * r * (o.squash || 0.95)]); }
  b.part(o.part || 'dome', () => { b.lathe('tile', col, prof, seg, { band: true });
    for (let i = 1; i < rings; i += 2) { const a0 = (PI / 2) * i / rings, a1 = (PI / 2) * (i + 1) / rings; b.lathe('tile', o.col2 || 'bone', [[Math.cos(a0) * r * 1.01, Math.sin(a0) * r * 0.96], [Math.cos(a1) * r * 1.01, Math.sin(a1) * r * 0.96]], seg); }
    if (o.ribs) for (let i = 0; i < o.ribs; i++) { const a = PI * 2 * i / o.ribs; b.strut('metal', 'brass', [Math.cos(a) * r * 1.0, 0.1, Math.sin(a) * r * 1.0], [Math.cos(a) * 0.1, r * 0.96, Math.sin(a) * 0.1], 0.09); }
    b.cyl('metal', 'brass', 0, r * 0.95, 0, 0.9, 0.2, 10); /* lantern base */
    b.cyl('plaster', 'bone', 0, r * 0.95 + 0.2, 0, 0.7, 0.9, 10); b.cone('tile', col, 0, r * 0.95 + 1.1, 0, 0.9, 0.9, 10); }); return r * 0.95 + 2.0; };
K.spire = (b, r, h, o) => { o = o || {}; b.part(o.part || 'spire', () => { b.cone('slate', o.col || 'slate', 0, 0, 0, r, h, o.seg || 8); b.cyl('metal', 'brass', 0, h, 0, 0.05, 0.6, 5); b.boxB('metal', 'brass', 0, h + 0.3, 0, 0.3, 0.05, 0.05); }); };

/* ---------- Circulation ---------- */
/* straight stair climbing towards +x, bottom tread at x=0,y=0. */
K.stair = (b, steps, o) => { o = o || {}; const rise = o.rise || 0.18, run = o.run || 0.32, w = o.w || 1.1, cls = o.cls || 'rough';
  b.part(o.part || 'stair', () => { for (let i = 0; i < steps; i++) b.boxB(cls, cls, i * run + run / 2, 0, 0, run, (i + 1) * rise, w, 'unsew');
    b.setPart((o.part || 'stair') + '.rail.fine');
    if (o.rail) { const L = steps * run, H = steps * rise; for (const z of [-w / 2 + 0.03, w / 2 - 0.03]) { b.strut('timber', 'timber', [0, 0.95, z], [L, H + 0.95, z], 0.07); for (let i = 0; i <= steps; i += 3) b.boxB('timber', 'timber', Math.min(i, steps) * run, Math.min(i, steps) * rise, z, 0.06, 0.95, 0.06); } } });
  return { len: steps * run, rise: steps * rise }; };
K.landing = (b, w, d, h, o) => { o = o || {}; b.part('stair', () => { b.boxB(o.cls || 'rough', o.cls || 'rough', 0, 0, 0, w, h, d); }); };
K.balcony = (b, o) => { o = o || {}; const w = o.w || 3, d = o.d || 1.2, rail = o.rail || 'iron', sup = o.support || 'iron', rh = 1.0;
  b.part(o.part || 'balcony', () => {
    b.boxB(sup === 'corbel' ? 'ashlar' : 'timber', sup === 'corbel' ? 'ashlar' : 'timber', 0, -0.14, d / 2, w, 0.14, d);
    const nb = Math.max(2, Math.round(w / 1.2) + 1);
    for (let i = 0; i < nb; i++) { const x = -w / 2 + 0.15 + i * (w - 0.3) / (nb - 1);
      if (sup === 'iron') { b.strut('metal', 'metal', [x, -0.14, 0.02], [x, -0.9, 0.02 + d * 0.0], 0.05); b.strut('metal', 'metal', [x, -0.9, 0.02], [x, -0.14, d - 0.05], 0.06); }
      else if (sup === 'corbel') b.boxB('ashlar', 'ashlar', x, -0.7, 0.2, 0.25, 0.56, 0.4); else b.strut('timber', 'timber', [x, -0.9, 0.05], [x, -0.14, d - 0.05], 0.1); }
    b.setPart('balcony.rail.fine');
    const rc = rail === 'iron' ? 'metal' : 'timber', rcol = rail === 'iron' ? 'metal' : 'timber';
    b.boxB(rc, rcol, 0, rh, d - 0.04, w, 0.06, 0.06); b.boxB(rc, rcol, -w / 2 + 0.03, rh, d / 2, 0.06, 0.06, d); b.boxB(rc, rcol, w / 2 - 0.03, rh, d / 2, 0.06, 0.06, d);
    const nbal = Math.round(w / (rail === 'iron' ? 0.28 : 0.4));
    for (let i = 0; i <= nbal; i++) b.boxB(rc, rcol, -w / 2 + 0.03 + i * (w - 0.06) / nbal, 0, d - 0.04, 0.035, rh, 0.035, 'sew');
    for (const sx of [-1, 1]) for (let i = 1; i < 4; i++) b.boxB(rc, rcol, sx * (w / 2 - 0.03), 0, i * d / 4, 0.035, rh, 0.035, 'sew'); }); };
K.turret = (b, r, h, o) => { o = o || {}; b.part(o.part || 'turret', () => { b.lathe('rough', o.col || 'ashlar', [[r, 0], [r, h]], o.seg || 12, { capBottom: false });
    b.lathe('ashlar', 'ashlar', [[r + 0.12, h - 0.2], [r + 0.2, h - 0.2], [r + 0.2, h]], 12); /* corbel ring */
    const n = Math.floor(h / 2.0); for (let i = 0; i < n; i++) b.detail('slit', Math.cos(i * 2.1) * (r - 0.0), 1.0 + i * 2.0, Math.sin(i * 2.1) * r, -(i * 2.1) + PI / 2, 1);
    b.cone('tile', o.roof || 'indigo', 0, h, 0, r + 0.4, o.rh || r * 2, o.seg || 12); b.cyl('metal', 'brass', 0, h + (o.rh || r * 2), 0, 0.05, 0.6, 5); }); };
K.span = (b, L, o) => { o = o || {}; b.part('span', () => { b.boxB('timber', 'timber', 0, 0, 0, L, 0.2, o.w || 1.4); for (const z of [-1, 1]) { b.boxB('timber', 'timber', 0, 0.2, z * ((o.w || 1.4) / 2 - 0.04), L, 0.07, 0.07); b.boxB('timber', 'timber', 0, 1.0, z * ((o.w || 1.4) / 2 - 0.04), L, 0.07, 0.07); for (let x = -L / 2; x <= L / 2 + 0.01; x += 0.5) b.boxB('timber', 'timber', x, 0.2, z * ((o.w || 1.4) / 2 - 0.04), 0.06, 0.85, 0.06, 'sew'); } }); };

/* ---------- Fixtures ---------- */
K.stack = (b, o) => { o = o || {}; const w = o.w || 0.9, h = o.h || 2.0, shape = o.shape || 'box'; b.part(o.part || 'stack', () => {
  if (shape === 'round') { b.lathe('brick', o.col || 'brick', [[w * 0.62, 0], [w * 0.5, h], [w * 0.58, h + 0.15]], 10, { band: true }); b.cyl('metal', 'metal', 0, h + 0.15, 0, w * 0.38, 0.05, 10); }
  else { b.prism('brick', o.col || 'brick', [[-w / 2 - 0.08, 0], [w / 2 + 0.08, 0], [w / 2, h], [-w / 2, h]], -w / 2 - 0.08, w / 2 + 0.08, 'fb');
    b.boxB('ashlar', 'ashlar', 0, h, 0, w + 0.24, 0.12, w + 0.24); b.boxB('metal', 'metal', 0, h + 0.12, 0, w * 0.5, 0.35, w * 0.5, 'unsew'); } }); };
K.canopy = (b, o) => { o = o || {}; const w = o.w || 2.3, d = o.d || 1.5, y = o.y || 2.4, drop = o.drop || 0.55, n = o.stripes || 6, c1 = o.c1 || 'cloth', c2 = o.c2 || 'bone';
  b.part(o.part || 'canopy', () => {
    for (let i = 0; i < n; i++) { const x0 = -w / 2 + i * w / n, x1 = x0 + w / n, c = b.col(i % 2 ? c2 : c1);
      b.quad('cloth', [x0, y, 0], [x0, y - drop, d], [x1, y - drop, d], [x1, y, 0], c); b.quad('cloth', [x0, y, 0], [x1, y, 0], [x1, y - drop, d], [x0, y - drop, d], c);
      b.tri('cloth', [x0, y - drop, d], [x0 + w / n / 2, y - drop - 0.18, d], [x1, y - drop, d], c); }
    if (o.posts !== false) for (const sx of [-1, 1]) b.boxB('timber', 'timber', sx * (w / 2 - 0.05), 0, d - 0.05, 0.1, y - drop, 0.1, 'sew'); }); };
K.bracket = (b, kind, o) => { o = o || {}; b.part(o.part || 'bracket', () => {
  if (kind === 'sign') { b.boxB('timber', 'timber', 0, 0, 0, 0.12, 0.2, 0.12); b.boxB('timber', 'timber', 0, 0, 0.6, 0.1, 0.1, 1.2); b.strut('timber', 'timber', [0, 0.0, 0.05], [0, 0.55, 0.0], 0.0); b.strut('metal', 'metal', [0, -0.5, 0], [0, 0.0, 0.9], 0.05); b.detail('sign_board', 0, -0.55, 1.05, PI / 2, 1, o.sign || null); }
  else if (kind === 'lantern') { b.strut('metal', 'metal', [0, 0, 0], [0, 0, 0.55], 0.05); b.strut('metal', 'metal', [0, -0.35, 0], [0, 0.0, 0.5], 0.04); b.detail('lantern', 0, -0.42, 0.55, 0, 1, null); }
  else if (kind === 'flag') { b.cyl('timber', 'timber', 0, 0, 0, 0.05, 3.2, 5, false); b.quad('cloth', [0, 3.1, 0], [0.9, 2.95, 0], [0.9, 2.45, 0], [0, 2.55, 0], b.col(o.cloth || 'indigo')); b.quad('cloth', [0, 3.1, 0], [0, 2.55, 0], [0.9, 2.45, 0], [0.9, 2.95, 0], b.col(o.cloth || 'indigo')); }
  else if (kind === 'hoist') { b.boxB('timber', 'timber', 0, 0, 0, 0.18, 0.18, 1.6); b.strut('timber', 'timber', [0, -0.7, -0.1], [0, 0, 1.0], 0.12); b.cyl('metal', 'metal', 0, -0.35, 1.5, 0.02, 0.35, 4); b.boxB('metal', 'metal', 0, -0.52, 1.5, 0.12, 0.1, 0.12); }
  else if (kind === 'bell') { b.boxB('timber', 'timber', 0, 0, 0, 0.14, 1.2, 0.14); b.boxB('timber', 'timber', 0, 1.2, 0, 1.1, 0.12, 0.14); b.detail('bell', 0, 0.5, 0, 0, 1, null); } }); };

/* ---------- Mechanisms ---------- */
K.waterwheel = (b, r, o) => { o = o || {}; const wd = o.w || 0.9, n = o.paddles || 12; b.part(o.part || 'waterwheel', () => {
  for (const z of [-wd / 2, wd / 2]) { for (let i = 0; i < n; i++) { const a = 2 * PI * i / n, a2 = 2 * PI * (i + 0.5) / n; b.strut('timber', 'timber', [0, 0, z], [Math.cos(a) * r, Math.sin(a) * r, z], 0.1); b.strut('timber', 'timber', [Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(a2 + PI / n * 1) * r, Math.sin(a2 + PI / n) * r, z], 0.1); } }
  for (let i = 0; i < n; i++) { const a = 2 * PI * i / n; b.push().T(Math.cos(a) * r, Math.sin(a) * r, 0).Rz(a); b.box('timber', 'timber', 0, 0, 0, 0.5, 0.08, wd, 'unsew'); b.pop(); }
  b.cylZ('timber', 'timber', 0, 0, 0, 0.22, wd + 0.8, 8); }); };
K.hammer = (b, o) => { b.part('hammer', () => { b.boxB('timber', 'timber', -0.7, 0, 0, 0.2, 1.8, 0.2); b.boxB('timber', 'timber', 0.7, 0, 0, 0.2, 1.8, 0.2); b.boxB('timber', 'timber', 0, 1.7, 0, 1.6, 0.2, 0.2); b.strut('timber', 'timber', [0.3, 1.0, 0], [-0.9, 1.6, 0], 0.14); b.boxB('metal', 'metal', -0.95, 1.35, 0, 0.35, 0.3, 0.3); b.boxB('metal', 'metal', -0.95, 0.5, 0, 0.7, 0.45, 0.5, 'unsew'); }); };
K.crane = (b, o) => { o = o || {}; const h = o.h || 4; b.part('crane', () => { b.boxB('timber', 'timber', 0, 0, 0, 0.25, h, 0.25); b.strut('timber', 'timber', [0, h * 0.9, 0], [2.2, h - 0.2, 0], 0.18); b.strut('timber', 'timber', [0, h * 0.5, 0], [1.6, h - 0.15, 0], 0.12); b.strut('metal', 'metal', [2.2, h - 0.2, 0], [2.2, h - 1.8, 0], 0.03); b.boxB('metal', 'metal', 2.2, h - 2.0, 0, 0.25, 0.2, 0.25); b.boxB('timber', 'timber', 0, 0, 0, 1.3, 0.25, 1.3); }); };

/* ---------- Scaffold (separate model, strike with the building) ---------- */
K.scaffold = (b, w, d, levels, o) => { o = o || {}; const lh = 1.9, off = 0.75, W = w + off * 2, D = d + off * 2, sp = 2.4, nx = Math.max(2, Math.ceil(W / sp) + 1), nz = Math.max(2, Math.ceil(D / sp) + 1), H = levels * lh + 1.0;
  b.part('scaffold', () => {
    const post = (x, z) => b.boxB('timber', 'timber', x, 0, z, 0.1, H, 0.1, 'sewn');
    for (let i = 0; i < nx; i++) { const x = -W / 2 + i * W / (nx - 1); post(x, D / 2); post(x, -D / 2); }
    for (let j = 1; j < nz - 1; j++) { const z = -D / 2 + j * D / (nz - 1); post(-W / 2, z); post(W / 2, z); }
    for (let l = 1; l <= levels; l++) { const y = l * lh;
      b.boxB('timber', 'timber', 0, y - 0.06, D / 2, W, 0.08, 0.08); b.boxB('timber', 'timber', 0, y - 0.06, -D / 2, W, 0.08, 0.08); b.boxB('timber', 'timber', -W / 2, y - 0.06, 0, 0.08, 0.08, D); b.boxB('timber', 'timber', W / 2, y - 0.06, 0, 0.08, 0.08, D);
      b.boxB('timber', 'timber', 0, y + 0.55, D / 2, W, 0.06, 0.06); b.boxB('timber', 'timber', 0, y + 0.55, -D / 2, W, 0.06, 0.06);
      /* planks (a deck strip along the front and back) */
      b.boxB('timber', 0x9a7448, 0, y - 0.02, D / 2 - 0.35, W, 0.05, 0.7); b.boxB('timber', 0x9a7448, 0, y - 0.02, -D / 2 + 0.35, W, 0.05, 0.7);
      b.boxB('timber', 0x9a7448, -W / 2 + 0.35, y - 0.02, 0, 0.7, 0.05, D - 1.4); b.boxB('timber', 0x9a7448, W / 2 - 0.35, y - 0.02, 0, 0.7, 0.05, D - 1.4);
      b.strut('timber', 'timber', [-W / 2, y - lh, D / 2], [-W / 2 + sp, y, D / 2], 0.07); }
    /* ladder on the front, right end */
    const lx = W / 2 - 0.8; for (const dx of [-0.2, 0.2]) b.strut('timber', 'timber', [lx + dx, 0, D / 2 + 0.55], [lx + dx, H - 0.2, D / 2 + 0.05], 0.06);
    for (let y = 0.3; y < H - 0.3; y += 0.3) b.boxB('timber', 'timber', lx, y, D / 2 + 0.55 - (y / H) * 0.5, 0.46, 0.04, 0.05); }); };
