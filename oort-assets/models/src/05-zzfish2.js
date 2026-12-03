/* Oort models: fishing spec M1, M3, M4, M5 pieces (original, shareable). Metres, Y up, +Z forward, waterline y=0 for boats. */
const FS2 = {};
/* M1 fish bodies. Nose +z, 0.6 m long, origin at body centre. o.variant 0 slim, 1 round, 2 flat; o.lod 1 uses 3 sides. Spine coordinate = z (-0.3 tail .. +0.3 nose) for the swim shader. */
FS2.FISH = o => { const b = new MB(o.seed), v = o.variant || 0, sd = o.lod === 1 ? 3 : 5, L = 0.6;
  const prof = [[0.3, 0.0, 0.0], [0.2, 0.055, 0.06], [0.05, 0.075, 0.085], [-0.12, 0.045, 0.05], [-0.3, 0.012, 0.015]].map(([z, rx, ry]) => [z, rx * [0.8, 1.15, 0.55][v], ry * [0.9, 1.2, 1.5][v]]);
  const ring = (z, rx, ry) => { const r = []; for (let i = 0; i < sd; i++) { const a = i / sd * Math.PI * 2 + Math.PI / 2; r.push([Math.cos(a) * rx, Math.sin(a) * ry, z]); } return r; };
  b.part('body', () => { const c = b.col(0xc3cbd6), c2 = b.col(0xe9e1d0); const R = prof.slice(1, sd === 3 ? 4 : 5).map(p => ring(p[0], p[1], p[2]));
    const nose = [0, 0, prof[0][0]], tail = [0, 0, -L / 2];
    for (let i = 0; i < sd; i++) { const j = (i + 1) % sd; b.tri('cloth', nose, R[0][j], R[0][i], c);
      for (let k = 0; k < R.length - 1; k++) b.quad('cloth', R[k][i], R[k][j], R[k + 1][j], R[k + 1][i], i % 2 ? c2 : c);
      b.tri('cloth', R[R.length - 1][i], R[R.length - 1][j], tail, c); } });
  b.part('fins', () => { const f = b.col(0x8c86a0); b.quad('cloth', [0, 0.01, -0.3], [0, 0.11 * [1, 1.1, 1.5][v], -0.38], [0, -0.1, -0.36], [0, -0.01, -0.3], f); if (sd > 3) b.tri('cloth', [0, 0.07 + 0.02 * v, 0.1], [0, 0.14 + 0.03 * v, -0.08], [0, 0.07, -0.12], f); });
  return b.finish({ w: 0.16, d: 0.68, h: 0.2, roof: 'none', tier: 'prop' }); };
const hullAt = (b, cat) => { const st = [[-2.6, 0.55], [-2.0, 0.8], [-1.0, 0.9], [0, 0.95], [1.0, 0.9], [2.0, 0.6], [2.7, 0.0]];
  const sec = (hb, ky, up) => [[-hb, 0.6 + up], [-hb * 0.8, 0.05], [-hb * 0.32, ky], [hb * 0.32, ky], [hb * 0.8, 0.05], [hb, 0.6 + up]];
  const S = st.map(([z, hb]) => { const ky = z > 2 ? -0.45 + (z - 2) * 0.9 : -0.45 + Math.max(0, -z - 1.8) * 0.45; return sec(hb, ky, z > 2 ? 0.2 * (z - 2) : (z < -2 ? 0.08 : 0)); });
  b.part('hull', () => { for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < 5; k++) { const z0 = st[i][0], z1 = st[i + 1][0], c = b.col(k % 2 ? cat.dark : cat.light);
      b.quad('timber', [S[i][k][0], S[i][k][1], z0], [S[i + 1][k][0], S[i + 1][k][1], z1], [S[i + 1][k + 1][0], S[i + 1][k + 1][1], z1], [S[i][k + 1][0], S[i][k + 1][1], z0], c);
      b.quad('timber', [S[i][k + 1][0], S[i][k + 1][1], z0], [S[i + 1][k + 1][0], S[i + 1][k + 1][1], z1], [S[i + 1][k][0], S[i + 1][k][1], z1], [S[i][k][0], S[i][k][1], z0], c); }
    const A = S[0], c = b.col(0x6a5238); b.quad('timber', [A[0][0], A[0][1], -2.6], [A[1][0], A[1][1], -2.6], [A[4][0], A[4][1], -2.6], [A[5][0], A[5][1], -2.6], c); b.quad('timber', [A[1][0], A[1][1], -2.6], [A[2][0], A[2][1], -2.6], [A[3][0], A[3][1], -2.6], [A[4][0], A[4][1], -2.6], c); });
  b.part('trim', () => { b.boxB('timber', 0x8b6a40, 0, 0.02, 0, 0.9, 0.04, 1.2); for (const s of [-1, 1]) b.boxB('timber', 'timber', s * 0.8, 0.52, 0, 0.07, 0.08, 4.4, 'unsew'); });
  b.part('thwarts', () => { for (const z of [-1.1, 0.3, 1.5]) b.boxB('timber', 'timber', 0, 0.15, z, 1.7, 0.07, 0.3); }); };
const oars = (b, n) => b.part('oars', () => { for (let i = 0; i < n; i++) { const z = -0.4 + i * 1.0; for (const s of [-1, 1]) { b.strut('timber', 'timber', [s * 0.9, 0.55, z], [s * 2.0, 0.1, z - 0.35], 0.05); b.boxB('timber', 0x8b6a40, s * 2.0, 0.08, z - 0.35, 0.18, 0.02, 0.5); } } });
const sail = (b, x, h, w, col) => { b.boxB('timber', 'timber', 0, 0.15, x, 0.12, h, 0.12); b.boxB('timber', 'timber', 0, h * 0.8, x, w, 0.05, 0.05); b.quad('cloth', [-w / 2, h * 0.8, x], [w / 2, h * 0.8, x], [w * 0.2, 1.0, x], [-w / 2, 1.0, x], b.col(col)); b.quad('cloth', [-w / 2, 1.0, x], [w * 0.2, 1.0, x], [w / 2, h * 0.8, x], [-w / 2, h * 0.8, x], b.col(col)); };
FS2.SKIFF = o => { const b = new MB(o.seed); b.push().S(0.62, 0.75, 0.62); hullAt(b, { light: 0x7a5f40, dark: 0x5e4a36 }); b.pop(); oars(b, 1); /* 3.3 m */
  b.part('catch', () => { b.box('cloth', 0xc3cbd6, 0, 0.18, -0.6, 0.5, 0.08, 0.3, 'u'); b.box('cloth', 0x8c86a0, 0.15, 0.2, -0.7, 0.3, 0.06, 0.2, 'u'); });
  return b.finish({ w: 1.2, d: 3.4, h: 0.9, roof: 'none', tier: 'prop' }); };
FS2.COVE_BOAT = o => { const b = new MB(o.seed), dress = !!o.dressed; b.push().S(0.9, 0.95, 0.88); hullAt(b, { light: 0x7a5f40, dark: 0x4f9c8e }); b.pop(); oars(b, 2); b.part('sail', () => sail(b, 0.7, 3.0, 2.0, dress ? 0xffb85c : 0xe9e1d0));
  if (dress) b.part('bunting', () => { for (let i = 0; i < 8; i++) b.tri('cloth', [-0.8 + i * 0.22, 2.6 - Math.sin(i / 7 * Math.PI) * 0.15, 0.2 + i * 0.3], [-0.7 + i * 0.22, 2.6 - Math.sin(i / 7 * Math.PI) * 0.15, 0.2 + i * 0.3], [-0.75 + i * 0.22, 2.4 - Math.sin(i / 7 * Math.PI) * 0.15, 0.2 + i * 0.3], i % 2 ? b.col(0x4f9c8e) : b.col(0xffb85c)); });
  b.part('lamp', () => { b.boxB('metal', 'brass', 0, 0.62, 2.1, 0.2, 0.25, 0.2); b.box('metal', 'ember', 0, 0.68, 2.1, 0.13, 0.12, 0.13, 's'); });
  return b.finish({ w: 1.9, d: 4.8, h: 3.4, roof: 'none', tier: 'prop' }); };
FS2.LUGGER = o => { const b = new MB(o.seed), dress = !!o.dressed; b.push().S(1.15, 1.2, 1.6); hullAt(b, { light: 0x6a5238, dark: 0x1b2250 }); b.pop(); oars(b, 3);
  b.part('masts', () => { sail(b, 1.6, 4.6, 3.2, dress ? 0xc79a4b : 0xd8cfb8); sail(b, -1.4, 3.8, 2.6, dress ? 0xffb85c : 0xe9e1d0); b.boxB('timber', 'timber', 0, 0.9, 3.8, 0.1, 0.1, 2.4); b.quad('cloth', [0, 1.0, 3.9], [0, 2.4, 3.9], [0, 1.1, 5.0], [0, 1.0, 5.0], b.col(0xd8cfb8)); });
  b.part('deckhouse', () => { b.boxB('timber', 'timber', 0, 0.1, -2.2, 1.6, 1.0, 1.2); b.boxB('timber', 0x4a3a2a, 0, 1.1, -2.2, 1.8, 0.1, 1.4); });
  b.part('hold', () => { for (let i = 0; i < 4; i++) b.detail('crate', (i % 2 - 0.5) * 0.7, 0.2, 0.2 + Math.floor(i / 2) * 0.6, 0.1 * i, 0.9, null); });
  return b.finish({ w: 3.2, d: 8.6, h: 6.0, roof: 'none', tier: 'prop' }); };
/* M3 pieces */
FS2.FISH_STAGE = o => { const b = new MB(o.seed), W = 6, D = 4; /* 6 x 4 stakes platform, deck top y=0.8, front (water) +z */
  b.part('deck', () => { for (let z = 0; z < D; z += 0.4) b.boxB('timber', 'timber', 0, 0.7, z - D / 2 + 0.2, W, 0.08, 0.36, 'unsew'); for (const z of [-D / 2 + 0.2, D / 2 - 0.2]) b.boxB('timber', 'timber', 0, 0.5, z, W, 0.2, 0.15); });
  b.part('stakes', () => { for (let x = -W / 2 + 0.2; x < W / 2; x += 1.9) for (const z of [-D / 2 + 0.25, D / 2 - 0.25]) b.cyl('timber', 'timber', x, -1.5, z, 0.12, 2.4, 6); });
  b.part('rails', () => { for (const s of [-1, 1]) { b.boxB('timber', 'timber', s * (W / 2 - 0.05), 0.78, 0, 0.08, 0.9, D); } b.boxB('timber', 'timber', 0, 1.3, -D / 2, W, 0.07, 0.07); });
  b.part('pots', () => { for (let i = 0; i < 3; i++) b.cyl('cloth', 0xb7a07a, -1.8 + i * 0.6, 0.78, 1.0, 0.2, 0.5, 8); });
  return b.finish({ w: W + 0.3, d: D + 0.3, h: 1.8, roof: 'none', tier: 'prop' }); };
FS2.QUAY_SLAB = o => { const b = new MB(o.seed); /* 14 x 10 landing slab, top y=0.5, water edge +z, price board and bollards, ice room door on -z side */
  b.part('slab', () => { b.boxB('ashlar', 'ashlar', 0, 0, 0, 14, 0.5, 10); for (let i = -3; i <= 3; i++) b.boxB('ashlar', 0xd4cab4, i * 1.9, 0.5, 0, 0.04, 0.02, 10); });
  b.part('kerb', () => { b.boxB('ashlar', 'ashlar', 0, 0.5, 5.0, 14, 0.3, 0.4); });
  b.part('bollards', () => { for (let x = -5; x <= 5; x += 2.5) b.cyl('metal', 'metal', x, 0.5, 4.6, 0.12, 0.4, 6); });
  b.part('board', () => { for (const s of [-1, 1]) b.boxB('timber', 'timber', s * 0.8, 0.5, -3.2, 0.1, 2.0, 0.1); b.boxB('timber', 0x4a3a2a, 0, 1.2, -3.2, 1.8, 1.0, 0.08); for (let i = 0; i < 4; i++) b.box('cloth', 0xe9e1d0, 0, 1.45 + i * 0.2, -3.15, 1.4, 0.05, 0.02, 's'); });
  b.part('lamp', () => { b.boxB('timber', 'timber', 6.6, 0.5, 4.0, 0.1, 2.0, 0.1); b.boxB('metal', 'brass', 6.6, 2.5, 4.0, 0.22, 0.28, 0.22); b.box('metal', 'ember', 6.6, 2.58, 4.0, 0.14, 0.12, 0.14, 's'); });
  return b.finish({ w: 14, d: 10, h: 3.0, roof: 'none', tier: 'prop' }); };
FS2.BASKET = o => { const b = new MB(o.seed); b.lathe('cloth', 0xb7a07a, [[0.18, 0.0], [0.25, 0.3], [0.27, 0.32], [0.24, 0.3]], 9, { capBottom: true }); b.part('fish', () => { for (let i = 0; i < 3; i++) b.box('cloth', i % 2 ? 0xc3cbd6 : 0x8c86a0, (i - 1) * 0.1, 0.3, (i % 2) * 0.06, 0.08, 0.05, 0.3, 'u'); });
  return b.finish({ w: 0.55, d: 0.55, h: 0.4, roof: 'none', tier: 'prop' }); };
FS2.ROD = o => { const b = new MB(o.seed); b.strut('timber', 0x6a4a2e, [0, 0, 0], [0.4, 2.2, 0.2], 0.03); b.strut('cloth', 0xe9e1d0, [0.4, 2.2, 0.2], [0.55, 0.9, 0.35], 0.006); b.box('cloth', 0xa4552e, 0.55, 0.85, 0.35, 0.03, 0.06, 0.03, 'u'); return b.finish({ w: 0.7, d: 0.5, h: 2.3, roof: 'none', tier: 'prop' }); };
FS2.NET_POLES = o => { const b = new MB(o.seed), n = o.n || 3; /* nets on poles for drying, along x */
  b.part('poles', () => { for (let i = 0; i <= n; i++) b.boxB('timber', 'timber', i * 1.6, 0, 0, 0.1, 2.4, 0.1); b.boxB('timber', 'timber', n * 0.8, 2.3, 0, n * 1.6 + 0.2, 0.06, 0.06); });
  b.part('nets', () => { for (let i = 0; i < n; i++) { b.quad('cloth', [i * 1.6 + 0.1, 2.3, 0], [(i + 1) * 1.6 - 0.1, 2.3, 0], [(i + 1) * 1.6 - 0.2, 1.0, 0.1], [i * 1.6 + 0.2, 0.9, 0.1], b.col(0xb7a07a)); b.quad('cloth', [i * 1.6 + 0.2, 0.9, 0.1], [(i + 1) * 1.6 - 0.2, 1.0, 0.1], [(i + 1) * 1.6 - 0.1, 2.3, 0], [i * 1.6 + 0.1, 2.3, 0], b.col(0xa89268)); } });
  return b.finish({ w: n * 1.6 + 0.3, d: 0.4, h: 2.5, roof: 'none', tier: 'prop' }); };
FS2.DRYING_RACKS = o => { const b = new MB(o.seed); /* 12 x 4 open racks with hanging fish, front +z */
  b.part('frames', () => { for (let x = -6; x <= 6; x += 2) for (const z of [-1.8, 1.8]) b.boxB('timber', 'timber', x, 0, z, 0.1, 2.2, 0.1); for (const z of [-1.8, 1.8]) for (const y of [1.2, 2.1]) b.boxB('timber', 'timber', 0, y, z, 12.2, 0.07, 0.07); });
  b.part('fish', () => { for (let i = 0; i < 24; i++) { const x = -5.8 + i * 0.5, z = i % 2 ? 1.8 : -1.8; b.box('cloth', i % 3 ? 0xc3cbd6 : 0xb5653e, x, 1.0, z, 0.09, 0.4, 0.04, 'u'); } });
  return b.finish({ w: 12.4, d: 4.0, h: 2.3, roof: 'none', tier: 'prop' }); };
FS2.SMOKEHOUSE = o => { const b = new MB(o.seed); /* small timber smokehouse with brick stack, door +z */
  b.part('walls', () => { b.boxB('timber', 'timber', 0, 0, 0, 3.0, 2.4, 2.6); b.boxB('ashlar', 'ashlar', 0, 0, 0, 3.2, 0.3, 2.8); });
  b.part('roof', () => { b.prism('tile', 'slate', [[-1.8, 2.4], [1.8, 2.4], [0, 3.3]], -1.5, 1.5); });
  b.part('door', () => { b.box('timber', 0x4a3a2a, 0, 0.9, 1.31, 0.8, 1.8, 0.05, 's'); b.box('metal', 'ember', 0, 2.0, 1.32, 0.5, 0.1, 0.02, 's'); });
  b.part('stack', () => { b.boxB('brick', 'brick', 1.0, 2.4, -0.6, 0.7, 2.0, 0.7); b.boxB('brick', 'brick', 1.0, 4.4, -0.6, 0.85, 0.15, 0.85); });
  b.part('smoke', () => { b.lathe('cloth', 0xc3cbd6, [[0.0, 4.55], [0.3, 4.8], [0.4, 5.2], [0.2, 5.5]], 6, {}).T(1.0, 0, -0.6); });
  return b.finish({ w: 3.4, d: 3.0, h: 5.6, roof: 'none', tier: 'prop' }); };
/* M5 dish props */
FS2.DISH_PLATE = o => { const b = new MB(o.seed); b.lathe('ashlar', 0xe9e1d0, [[0.0, 0.0], [0.11, 0.0], [0.14, 0.02], [0.12, 0.02], [0.0, 0.015]], 10, {}); b.box('cloth', 0xc3cbd6, 0, 0.03, 0, 0.14, 0.03, 0.06, 'u'); return b.finish({ w: 0.3, d: 0.3, h: 0.07, roof: 'none', tier: 'prop' }); };
FS2.DISH_BOWL = o => { const b = new MB(o.seed); b.lathe('ashlar', 0xd8cfb8, [[0.0, 0.0], [0.07, 0.0], [0.11, 0.07], [0.12, 0.08], [0.1, 0.075], [0.0, 0.03]], 10, {}); b.lathe('cloth', 0xb5653e, [[0.0, 0.05], [0.095, 0.06]], 10, {}); return b.finish({ w: 0.25, d: 0.25, h: 0.09, roof: 'none', tier: 'prop' }); };
FS2.DISH_CONE = o => { const b = new MB(o.seed); b.lathe('cloth', 0xe9e1d0, [[0.0, 0.0], [0.07, 0.2], [0.07, 0.22]], 7, { capTop: false }); for (let i = 0; i < 4; i++) b.box('cloth', 0xc79a4b, (i - 1.5) * 0.03, 0.22, 0, 0.04, 0.04, 0.05, 'u'); return b.finish({ w: 0.16, d: 0.16, h: 0.26, roof: 'none', tier: 'prop' }); };
FS2.DISH_STICK = o => { const b = new MB(o.seed); b.strut('timber', 0x8b6a40, [0, 0, 0], [0, 0.3, 0.02], 0.012); for (let i = 0; i < 3; i++) b.box('cloth', 0xe9a46c, 0, 0.15 + i * 0.05, 0.01, 0.04, 0.03, 0.03, 'u'); return b.finish({ w: 0.08, d: 0.08, h: 0.32, roof: 'none', tier: 'prop' }); };
