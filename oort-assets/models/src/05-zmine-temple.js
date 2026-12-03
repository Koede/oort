/* Oort models: quarry and mine pieces (original, shareable) and temple hero assets (FT03). Metres, Y up, origin at base centre, +Z front. */
const MT = {};
const rings = (b, cls, col, rs, ys, n, notch) => { /* shaft: stacked polygon rings with optional flute notches; rs[i] radius at ys[i] */
  const c = b.col(col);
  const ring = (r, y) => { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = notch && i % 2 ? notch : 1; pts.push([Math.cos(a) * r * k, y, Math.sin(a) * r * k]); } return pts; };
  for (let j = 0; j < rs.length - 1; j++) { const A = ring(rs[j], ys[j]), B = ring(rs[j + 1], ys[j + 1]);
    for (let i = 0; i < n; i++) { const i2 = (i + 1) % n; b.quad(cls, A[i], B[i], B[i2], A[i2], c); } }
};
/* ---------- quarry and mine ---------- */
MT.ADIT = o => { const b = new MB(o.seed); /* quarry adit entrance, opening faces +z, 2.4 m wide, 2.6 m high, in a rock face */
  b.part('face', () => { b.boxB('rough', 'rough', -2.6, 0, -0.9, 3.0, 4.2, 2.2); b.boxB('rough', 'rough', 2.6, 0, -0.9, 3.0, 4.2, 2.2); b.boxB('rough', 'rough', 0, 3.1, -0.9, 8.4, 1.9, 2.2);
    b.boxB('rough', 0x8d8478, -3.4, 4.1, -1.1, 2.0, 0.9, 1.6); b.boxB('rough', 0x8d8478, 2.8, 4.8, -1.3, 2.6, 0.9, 1.4); });
  b.part('portal', () => { for (const s of [-1, 1]) b.boxB('ashlar', 'ashlar', s * 1.45, 0, 0.1, 0.5, 2.7, 0.7); b.boxB('ashlar', 'ashlar', 0, 2.7, 0.1, 3.4, 0.45, 0.8); b.boxB('ashlar', 'ashlar', 0, 3.15, 0.1, 3.8, 0.2, 0.9); });
  b.part('timbers', () => { for (const s of [-1, 1]) b.boxB('timber', 'timber', s * 1.05, 0, 0.55, 0.22, 2.55, 0.22, 'unsew'); b.boxB('timber', 'timber', 0, 2.45, 0.55, 2.4, 0.22, 0.24); for (const s of [-1, 1]) b.strut('timber', 'timber', [s * 1.05, 1.9, 0.55], [s * 0.55, 2.45, 0.55], 0.14); });
  b.part('dark', () => { b.box('metal', 0x15161c, 0, 1.3, -0.5, 2.1, 2.6, 0.06, 's'); });
  b.part('lamp', () => { b.boxB('metal', 'metal', 1.7, 2.0, 0.55, 0.05, 0.35, 0.05); b.boxB('metal', 'brass', 1.7, 1.8, 0.55, 0.2, 0.2, 0.2); });
  return b.finish({ w: 8.4, d: 3.2, h: 5.0, roof: 'none', tier: 'prop' }); };
MT.MINE_SUPPORT = o => { const b = new MB(o.seed), n = o.n || 2, sp = 1.6; /* n timber frames spaced along z, tunnel 2.2 m wide, 2.4 m high */
  b.part('frames', () => { for (let i = 0; i < n; i++) { const z = i * sp; for (const s of [-1, 1]) b.boxB('timber', 'timber', s * 1.1, 0, z, 0.2, 2.2, 0.2, 'unsew'); b.boxB('timber', 'timber', 0, 2.2, z, 2.7, 0.2, 0.22);
      for (const s of [-1, 1]) b.strut('timber', 'timber', [s * 1.1, 1.7, z], [s * 0.6, 2.2, z], 0.12); } });
  b.part('lagging', () => { for (let i = 0; i < n - 1; i++) b.boxB('timber', 0x6a4a2e, 0, 2.42, i * sp + sp / 2, 2.5, 0.06, sp - 0.15); b.boxB('timber', 'timber', 0, 0, 0, 0.0, 0, 0.0); });
  return b.finish({ w: 2.8, d: (n - 1) * sp + 0.3, h: 2.5, roof: 'none', tier: 'prop' }); };
MT.RAILS = o => { const b = new MB(o.seed), L = o.len || 4; /* straight track along z, gauge 0.8 m, centred */
  b.part('sleepers', () => { for (let z = -L / 2 + 0.2; z < L / 2; z += 0.45) b.boxB('timber', 'timber', 0, 0, z, 1.2, 0.09, 0.14); });
  b.part('rails', () => { for (const s of [-1, 1]) b.boxB('metal', 'metal', s * 0.4, 0.09, 0, 0.06, 0.07, L); });
  return b.finish({ w: 1.3, d: L, h: 0.2, roof: 'none', tier: 'prop' }); };
MT.RAILS_CURVE = o => { const b = new MB(o.seed), R = o.r || 4, seg = 8; /* 90 degree curve, centre of arc at (R,0,0)... starts at origin heading +z, turns to +x */
  const P = a => [R - Math.cos(a) * R, 0, Math.sin(a) * R];
  b.part('sleepers', () => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI / 2, p = P(a); b.push().T(p[0], 0, p[2]).Ry(-a).boxB('timber', 'timber', 0, 0, 0, 1.2, 0.09, 0.14).pop(); } });
  b.part('rails', () => { for (const s of [-1, 1]) for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI / 2, a1 = (i + 1) / seg * Math.PI / 2, r = R + s * 0.4;
      const p0 = [R - Math.cos(a0) * r, 0.12, Math.sin(a0) * r], p1 = [R - Math.cos(a1) * r, 0.12, Math.sin(a1) * r]; b.strut('metal', 'metal', p0, p1, 0.06); } });
  return b.finish({ w: R + 0.7, d: R + 0.2, h: 0.2, roof: 'none', tier: 'prop' }); };
MT.ORECART = o => { const b = new MB(o.seed), load = o.load == null ? 1 : o.load; /* mine cart, runs along z on 0.8 m gauge, origin at rail level centre */
  b.part('body', () => { b.boxB('metal', 'metal', 0, 0.28, 0, 0.9, 0.06, 1.3); for (const s of [-1, 1]) { b.push().T(s * 0.5, 0.28, 0).Rz(-s * 0.12).boxB('metal', 'rust', 0, 0, 0, 0.05, 0.5, 1.4, 'unsew').pop(); b.push().T(0, 0.28, s * 0.68).Rx(s * 0.1).boxB('metal', 'rust', 0, 0, 0, 0.95, 0.5, 0.05, 'unsew').pop(); }
    for (const z of [-0.45, 0.45]) b.boxB('metal', 'metal', 0, 0.22, z, 1.0, 0.04, 0.06); });
  for (const s of [-1, 1]) for (const z of [-0.4, 0.4]) b.detail('wheel', s * 0.4, 0.12, z, Math.PI / 2, 0.24, 0x3b3e45);
  b.part('hitch', () => { for (const s of [-1, 1]) b.boxB('metal', 'metal', 0, 0.3, s * 0.8, 0.06, 0.06, 0.2); });
  if (load) b.part('ore', () => { b.box('rough', 0x6f4b2a, 0, 0.75, 0, 0.8, 0.3, 1.15, 'u'); for (let i = 0; i < 6; i++) b.box('rough', i % 2 ? 0xa4553a : 0x8c86a0, (i % 3 - 1) * 0.22, 0.86, (i % 2 ? 0.25 : -0.25) + (i > 3 ? 0.1 : 0), 0.28, 0.2, 0.3, 'unsew'); });
  return b.finish({ w: 1.2, d: 1.7, h: 1.1, roof: 'none', tier: 'prop' }); };
MT.BLOOMERY = o => { const b = new MB(o.seed); /* clay bloom furnace with chimney and bellows; mouth faces +z; ember glow */
  b.part('hearth', () => { b.boxB('rough', 'rough', 0, 0, 0, 2.2, 0.35, 2.0); b.boxB('rough', 0x8d8478, 0, 0.35, -0.1, 1.7, 0.2, 1.5); });
  b.part('stack', () => { b.lathe('ashlar', 0xb7a58c, [[0.85, 0.55], [0.72, 1.3], [0.52, 2.2], [0.42, 3.2]], 10, { capBottom: false }); b.lathe('metal', 'metal', [[0.46, 3.2], [0.5, 3.35], [0.42, 3.35]], 10); });
  b.part('mouth', () => { b.boxB('ashlar', 'ashlar', 0, 0.55, 0.72, 0.6, 0.12, 0.2); b.box('metal', 0x15161c, 0, 0.9, 0.8, 0.4, 0.36, 0.06, 's'); b.box('metal', 'ember', 0, 0.78, 0.83, 0.3, 0.12, 0.03, 's'); });
  b.part('bellows', () => { b.boxB('timber', 'timber', -1.3, 0.35, 0.1, 0.9, 0.12, 1.1); b.prism('cloth', 0x6a4a2e, [[-0.45, 0], [0.45, 0], [0.2, 0.6]], -0.25, 0.25).T(0, 0, 0); b.strut('timber', 'timber', [-1.3, 0.8, 0.5], [-1.3, 1.3, 0.5], 0.06); b.strut('metal', 'metal', [-0.85, 0.55, 0.15], [-0.45, 0.65, 0.1], 0.07); });
  b.part('charcoal', () => { for (let i = 0; i < 7; i++) b.box('rough', 0x2a2a30, 1.3 + (i % 3) * 0.14, 0.1 + Math.floor(i / 3) * 0.08, -0.2 + (i % 2) * 0.2, 0.2, 0.14, 0.2, 'unsew'); });
  return b.finish({ w: 4.0, d: 2.4, h: 3.4, roof: 'none', tier: 'prop' }); };
/* ---------- Temple of the Rising Water (FT03) hero assets ---------- */
MT.T_COLUMN = o => { const b = new MB(o.seed), st = o.variant || 0, R = 0.45, H = 7; /* variant 0 plain, 1 leaf, 2 water-leaf; shaft 12 flutes with slight belly */
  b.part('base', () => { b.lathe('ashlar', 'ashlar', [[0.6, 0], [0.6, 0.14], [0.5, 0.2], [0.5, 0.3]], 12, { capTop: false, capBottom: false }); b.lathe('ashlar', 'ashlar', [[0.5, 0.3], [0.46, 0.34]], 12, { capTop: true }); });
  const y0 = 0.3, y1 = 6.22, ys = [0, 0.25, 0.5, 0.75, 1].map(t => y0 + (y1 - y0) * t);
  b.part('shaft', () => rings(b, 'ashlar', 'plaster', [0.45, 0.465, 0.46, 0.43, 0.40], ys, 24, 0.93)); /* entasis: monotone swell then taper, top meets capital radius 0.40 */
  b.part('capital', () => { b.lathe('ashlar', 'ashlar', [[0.4, 6.2], [0.42, 6.3], [0.58, 6.62]], 12, { capBottom: true, capTop: true });
    b.boxB('ashlar', 'ashlar', 0, 6.6, 0, 1.3, 0.3, 1.3);
    if (st >= 1) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.push().T(Math.cos(a) * 0.5, 6.3, Math.sin(a) * 0.5).Ry(-a); b.prism('ashlar', 'ashlar', [[-0.07, 0], [0.07, 0], [0.0, 0.4]], -0.03, 0.03); b.pop(); }
    if (st === 2) { b.lathe('metal', 'brass', [[0.43, 6.55], [0.5, 6.55], [0.5, 6.6]], 12, { capTop: true }); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; b.box('metal', 'brass', Math.cos(a) * 0.62, 6.5, Math.sin(a) * 0.62, 0.12, 0.12, 0.12); } } });
  return b.finish({ w: 1.3, d: 1.3, h: H, roof: 'none', tier: 'prop' }); };
MT.T_TYMPANUM = o => { const b = new MB(o.seed), W = o.w || 8, Hh = 1.4, T = 0.3; /* relief panel, front +z, centred on the pediment base */
  b.part('panel', () => { b.prism('ashlar', 'ashlar', [[-W / 2, 0], [W / 2, 0], [0, Hh]], -T / 2, T / 2); b.prism('ashlar', 0xd4cab4, [[-W / 2 + 0.35, 0.15], [W / 2 - 0.35, 0.15], [0, Hh - 0.35]], T / 2, T / 2 + 0.04, 'f'); });
  const cy = 0.62, z = T / 2 + 0.05, n = 12, ew = 1.5, eh = 0.55;
  b.part('eye', () => { const up = [], dn = []; for (let i = 0; i <= n; i++) { const t = i / n, x = (t * 2 - 1) * ew, h = eh * Math.sin(Math.PI * t); up.push([x, cy + h]); dn.push([x, cy - h * 0.8]); }
    for (let i = 0; i < n; i++) { b.quad('metal', 'brass', [up[i][0], up[i][1], z + 0.04], [up[i + 1][0], up[i + 1][1], z + 0.04], [up[i + 1][0], up[i + 1][1] - 0.07, z + 0.04], [up[i][0], up[i][1] - 0.07, z + 0.04], b.col('brass'));
      b.quad('metal', 'brass', [dn[i][0], dn[i][1] + 0.07, z + 0.04], [dn[i + 1][0], dn[i + 1][1] + 0.07, z + 0.04], [dn[i + 1][0], dn[i + 1][1], z + 0.04], [dn[i][0], dn[i][1], z + 0.04], b.col('brass'));
      b.quad('plaster', 'indigo', [up[i][0], up[i][1] - 0.07, z + 0.02], [up[i + 1][0], up[i + 1][1] - 0.07, z + 0.02], [dn[i + 1][0], dn[i + 1][1] + 0.07, z + 0.02], [dn[i][0], dn[i][1] + 0.07, z + 0.02], b.col('indigo')); } });
  b.part('pupil', () => { b.push().T(0.12, cy, z + 0.05).Rx(Math.PI / 2).lathe('metal', 'brass', [[0.0, 0.0], [0.2, 0.0]], 10, { capTop: false }).pop(); b.prism('metal', 'brass', [[-0.1, 0.1], [-0.7, 0.35], [-0.12, -0.05]], z + 0.05, z + 0.08); });
  b.part('orbits', () => { for (const k of [1, 2]) { const rx = ew * (0.7 + 0.45 * k) , ry = 0.38 + 0.2 * k; for (let i = 0; i < 20; i++) { const a0 = i / 20 * Math.PI * 2, a1 = (i + 1) / 20 * Math.PI * 2; if (Math.sin(a0) < -0.2 && Math.sin(a1) < -0.2) continue; if (Math.sin(a0) > 0.75 * (Hh - 0.35) / ry) continue;
        const p0 = [Math.cos(a0) * rx, cy + Math.sin(a0) * ry * 0.5, z + 0.04], p1 = [Math.cos(a1) * rx, cy + Math.sin(a1) * ry * 0.5, z + 0.04]; b.strut('metal', 'brass', p0, p1, 0.045); } } });
  return b.finish({ w: W, d: T + 0.1, h: Hh, roof: 'none', tier: 'prop' }); };
MT.T_ACROTERION = o => { const b = new MB(o.seed), st = o.variant || 0; /* brass finial, 2 styles, origin at base centre */
  b.part('plinth', () => { b.boxB('ashlar', 'ashlar', 0, 0, 0, 0.5, 0.2, 0.25); });
  b.part('finial', () => { if (st === 0) { for (let i = -2; i <= 2; i++) { b.push().T(i * 0.14, 0.2, 0).Rz(-i * 0.28); b.prism('metal', 'brass', [[-0.07, 0], [0.07, 0], [0.0, 0.62 - Math.abs(i) * 0.1]], -0.03, 0.03); b.pop(); } b.lathe('metal', 'brass', [[0.0, 0.2], [0.1, 0.24], [0.12, 0.34], [0.0, 0.42]], 6, {}); }
    else { b.lathe('metal', 'brass', [[0.0, 0.2], [0.16, 0.26], [0.2, 0.42], [0.14, 0.58], [0.0, 0.64]], 8, {}); b.cone('metal', 'brass', 0, 0.64, 0, 0.06, 0.3, 6); b.lathe('metal', 'brass', [[0.2, 0.34], [0.26, 0.38], [0.2, 0.42]], 8, {}); } });
  return b.finish({ w: 0.5, d: 0.3, h: 1.0, roof: 'none', tier: 'prop' }); };
MT.T_ALTAR = o => { const b = new MB(o.seed); /* altar with cut basin; the oculus rim hangs 6 m above, the rim ring is part 'oculus' for the roof kit to align */
  b.part('steps', () => { b.boxB('ashlar', 'ashlar', 0, 0, 0, 2.6, 0.18, 2.6); b.boxB('ashlar', 'ashlar', 0, 0.18, 0, 2.2, 0.18, 2.2); });
  b.part('altar', () => { b.lathe('ashlar', 'ashlar', [[0.9, 0.36], [0.8, 0.5], [0.7, 0.9], [0.9, 1.05]], 12, { capBottom: false }); b.lathe('ashlar', 'plaster', [[0.9, 1.05], [0.9, 1.15], [0.62, 1.15]], 12, {}); });
  b.part('basin', () => { b.lathe('ashlar', 'slate', [[0.62, 1.15], [0.5, 1.0], [0.3, 0.9]], 12, { capBottom: true }); b.lathe('glass', 'glass', [[0.55, 1.08], [0.0, 1.08]], 12, {}); });
  b.part('oculus', () => { b.lathe('ashlar', 'ashlar', [[1.4, 6.0], [1.6, 6.0], [1.6, 6.4], [1.4, 6.4]], 16, {}); b.lathe('ashlar', 'ashlar', [[1.4, 6.0], [1.4, 6.4]], 16, {}); b.lathe('ashlar', 'ashlar', [[1.6, 6.4], [1.4, 6.4]], 16, {}); b.lathe('ashlar', 'ashlar', [[1.4, 6.0], [1.6, 6.0]], 16, {}); });
  return b.finish({ w: 3.2, d: 3.2, h: 6.4, roof: 'none', tier: 'prop' }); };
MT.T_DOOR = o => { const b = new MB(o.seed); /* double bronze door, leaves closed, 3 m high, 2.6 m wide, front +z */
  const bronze = 0x8a6a3a, dark = 0x6f5430;
  b.part('leaves', () => { for (const s of [-1, 1]) { const x = s * 0.65; b.boxB('metal', bronze, x, 0, 0, 1.28, 3.0, 0.1);
      for (let r = 0; r < 3; r++) b.boxB('metal', dark, x, 0.22 + r * 0.9, 0.06, 0.95, 0.7, 0.03, 'sn' + 'ue'); b.boxB('metal', 'brass', x - s * 0.55, 1.2, 0.07, 0.05, 1.0, 0.03); } });
  b.part('studs', () => { for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) b.cone('metal', 'brass', s * 0.65 + (c - 1) * 0.28, 0.0, 0.0, 0.04, 0.04, 5).T(0, 0, 0); });
  b.part('handles', () => { for (const s of [-1, 1]) b.push().T(s * 0.08, 1.35, 0.1).Rx(Math.PI / 2).lathe('metal', 'brass', [[0.13, 0.0], [0.13, 0.04]], 8, {}).pop(); });
  b.part('frame', () => { for (const s of [-1, 1]) b.boxB('ashlar', 'ashlar', s * 1.4, 0, 0, 0.2, 3.1, 0.3); b.boxB('ashlar', 'ashlar', 0, 3.0, 0, 3.0, 0.25, 0.3); });
  return b.finish({ w: 3.0, d: 0.3, h: 3.25, roof: 'none', tier: 'prop' }); };
MT.T_BELLCOTE = o => { const b = new MB(o.seed); /* small bell cote with gable, bell hangs between two posts */
  b.part('posts', () => { for (const s of [-1, 1]) b.boxB('ashlar', 'ashlar', s * 0.6, 0, 0, 0.3, 2.0, 0.3); b.boxB('ashlar', 'ashlar', 0, 2.0, 0, 1.5, 0.22, 0.4); });
  b.part('roof', () => { b.prism('tile', 'indigo', [[-0.95, 2.22], [0.95, 2.22], [0, 3.0]], -0.35, 0.35); });
  b.part('bell', () => { b.lathe('metal', 'brass', [[0.05, 1.95], [0.1, 1.8], [0.2, 1.45], [0.32, 1.1], [0.36, 1.0]], 10, { capBottom: false }); b.boxB('metal', 'metal', 0, 1.95, 0, 0.06, 0.06, 0.6); b.cone('metal', 'metal', 0, 1.0, 0, 0.06, 0.1, 5); });
  return b.finish({ w: 1.6, d: 0.8, h: 3.0, roof: 'none', tier: 'prop' }); };
MT.T_HOIST = o => { const b = new MB(o.seed); /* sheerlegs: three timber poles meeting at the top, pulley and rope; construction only */
  const top = [0, 5.6, 0]; b.part('poles', () => { for (const [x, z] of [[-1.5, 1.3], [1.5, 1.3], [0, -1.9]]) b.strut('timber', 'timber', [x, 0, z], top, 0.2); b.boxB('timber', 'timber', 0, 0, 1.3, 3.4, 0.1, 0.1); });
  b.part('pulley', () => { b.cylZ('metal', 'metal', 0, 5.3, 0.2, 0.22, 0.15, 8); b.strut('metal', 'metal', [0, 5.6, 0], [0, 5.3, 0.2], 0.05); });
  b.part('rope', () => { b.strut('cloth', 0xb7a07a, [0, 5.3, 0.4], [0, 0.6, 0.45], 0.04); b.boxB('metal', 'metal', 0, 0.5, 0.45, 0.2, 0.2, 0.2); });
  return b.finish({ w: 3.6, d: 3.5, h: 5.8, roof: 'none', tier: 'prop' }); };
