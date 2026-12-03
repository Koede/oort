/* Oort models: hauling props and the scaffold model */
const P = {};
P.HOD = (o) => { const b = new MB(o.seed), n = o.load == null ? 6 : o.load; /* origin at foot of the pole, trough on top, open side faces +z */
  b.part('pole', () => { b.boxB('timber', 'timber', 0, 0, 0, 0.07, 1.15, 0.07, 'unsew'); b.boxB('timber', 'timber', 0, 0.55, 0.0, 0.07, 0.07, 0.34); });
  b.at(0, 1.15, 0, 0, () => { b.part('trough', () => { b.strut('timber', 0x8b6a40, [-0.17, 0.3, 0.0], [0, 0, 0], 0.0);
      b.push().T(0, 0.12, 0).Rz(0.65); b.box('timber', 0x8b6a40, -0.12, 0.0, 0, 0.36, 0.035, 0.36, 'udnsew'); b.pop(); b.push().T(0, 0.12, 0).Rz(-0.65); b.box('timber', 0x8b6a40, 0.12, 0.0, 0, 0.36, 0.035, 0.36, 'udnsew'); b.pop();
      b.boxB('timber', 'timber', 0, 0, -0.19, 0.5, 0.3, 0.03); b.boxB('timber', 'timber', 0, 0, 0.19, 0.5, 0.3, 0.03); });
    b.part('load', () => { for (let i = 0; i < n; i++) b.boxB('brick', 'brick', ((i % 3) - 1) * 0.13, 0.12 + Math.floor(i / 3) * 0.08, (i % 2 ? 0.07 : -0.07), 0.2, 0.07, 0.1); }); });
  return b.finish({ w: 0.6, d: 0.45, h: 1.55, roof: 'none', tier: 'prop' }); };
const wheelAt = (b, x, y, z, r) => b.detail('wheel', x, y, z, PI / 2, r * 2, null);
P.HANDCART = (o) => { const b = new MB(o.seed), load = o.load == null ? 1 : o.load; /* facing +z (handles at the back, -z), origin at ground under the axle */
  const r = 0.4;
  b.part('bed', () => { b.boxB('timber', 'timber', 0, r - 0.04, -0.1, 0.85, 0.07, 1.3); for (const s of [-1, 1]) b.boxB('timber', 'timber', s * 0.42, r + 0.03, -0.1, 0.05, 0.3, 1.3, 'unsew'); b.boxB('timber', 'timber', 0, r + 0.03, 0.55, 0.85, 0.3, 0.05, 'unsew'); b.boxB('timber', 'timber', 0, r + 0.03, -0.75, 0.85, 0.3, 0.05, 'unsew'); b.boxB('timber', 'timber', 0, r - 0.1, 0, 1.0, 0.07, 0.08); });
  b.part('handles', () => { for (const s of [-1, 1]) { b.strut('timber', 'timber', [s * 0.34, r - 0.02, 0.4], [s * 0.34, r + 0.08, -1.55], 0.07); b.boxB('timber', 'timber', s * 0.34, 0, -1.2, 0.05, r + 0.1, 0.05); } b.boxB('timber', 'timber', 0, r + 0.06, -1.55, 0.7, 0.05, 0.05); });
  wheelAt(b, -0.5, r, 0.05, r); wheelAt(b, 0.5, r, 0.05, r);
  if (load) b.part('load', () => { for (let i = 0; i < 3; i++) b.detail('sack', -0.2 + i * 0.22, r + 0.04, 0.2 - (i % 2) * 0.2, 0.4 * i, 1, null); b.detail('crate', 0.1, r + 0.04, -0.35, 0.2, 0.8, null); });
  return b.finish({ w: 1.2, d: 2.4, h: 1.0, roof: 'none', tier: 'prop' }); };
P.WAGON = (o) => { const b = new MB(o.seed), cover = o.cover == null ? true : o.cover, rr = 0.55, fr = 0.42, L = 3.4, W = 1.5; /* origin under the bed centre, forward +z */
  b.part('bed', () => { b.boxB('timber', 'timber', 0, 0.62, 0, W, 0.1, L); for (const s of [-1, 1]) b.boxB('timber', 'timber', s * (W / 2 - 0.03), 0.72, 0, 0.06, 0.55, L, 'unsew'); b.boxB('timber', 'timber', 0, 0.72, -L / 2 + 0.03, W, 0.55, 0.06, 'unsew'); b.boxB('timber', 'timber', 0, 0.72, L / 2 - 0.03, W, 0.32, 0.06, 'unsew'); for (const z of [-0.9, 0.9]) b.boxB('timber', 'timber', 0, 0.55, z, W + 0.3, 0.1, 0.12); });
  b.part('axles', () => { b.boxB('timber', 'metal', 0, rr - 0.04, -1.0, W + 0.5, 0.08, 0.08); b.boxB('timber', 'metal', 0, fr - 0.04, 1.2, W + 0.4, 0.08, 0.08); });
  b.part('draw', () => { b.strut('timber', 'timber', [0, 0.6, L / 2], [0, 0.45, L / 2 + 2.0], 0.1); b.boxB('timber', 'timber', 0, 0.45, L / 2 + 2.0, 1.1, 0.06, 0.06); b.boxB('timber', 'timber', 0, 0.98, L / 2 - 0.9, 1.1, 0.08, 0.4, 'unsew'); });
  for (const s of [-1, 1]) { wheelAt(b, s * (W / 2 + 0.22), rr, -1.0, rr); wheelAt(b, s * (W / 2 + 0.12), fr, 1.2, fr); }
  if (cover) { b.part('cover', () => { for (let i = 0; i < 4; i++) b.detail('hoop', 0, 1.05, -1.2 + i * 0.8, PI / 2, [1.5, 1.2, 1], null);
      const c = b.col(0xd8cfb8); const z0 = -L / 2 + 0.1, z1 = 0.9; b.quad('cloth', [-0.75, 1.0, z0], [-0.75, 1.0, z1], [0, 1.62, z1], [0, 1.62, z0], c); b.quad('cloth', [0, 1.62, z0], [0, 1.62, z1], [0.75, 1.0, z1], [0.75, 1.0, z0], c); b.quad('cloth', [-0.75, 1.0, z0], [0, 1.62, z0], [0.75, 1.0, z0], [0.75, 1.0, z0], c);
      b.quad('cloth', [-0.75, 1.0, z1], [-0.75, 1.0, z0], [0, 1.62, z0], [0, 1.62, z1], b.col(0xcfc4aa)); b.quad('cloth', [0, 1.62, z1], [0, 1.62, z0], [0.75, 1.0, z0], [0.75, 1.0, z1], b.col(0xcfc4aa)); }); }
  else b.part('load', () => { b.detail('barrel', -0.35, 0.67, -0.5, 0, 1, null); b.detail('barrel', 0.35, 0.67, -0.5, 0, 1, null); b.detail('crate', 0, 0.67, 0.6, 0.1, 1.1, null); b.detail('sack', -0.4, 0.67, 1.1, 0, 1.1, null); });
  return b.finish({ w: 2.2, d: 5.8, h: 1.7, roof: 'none', tier: 'prop' }); };
P.SCAFFOLD = (o) => { const b = new MB(o.seed), w = o.w || 8, d = o.d || 6, lv = o.levels || 2; K.scaffold(b, w, d, lv); return b.finish({ w: w + 1.5, d: d + 1.5, h: lv * 1.9 + 1, roof: 'none', tier: 'prop' }); };
