/* Oort models: fishing pier, fishing boat, nets (original, shareable). Metres, Y up, +Z forward, waterline y=0. */
const FS = {};
FS.PIER = o => { const b = new MB(o.seed), L = o.len || 8, W = 2.2, top = 0.9; /* deck top at y=0.9, runs from z=0 (shore) to z=L (water end); piles reach y=-1.6 */
  b.part('deck', () => { for (let z = 0; z < L; z += 0.38) b.boxB('timber', 'timber', 0, top - 0.08, z + 0.19, W, 0.08, 0.34, 'unsew'); for (const s of [-1, 1]) b.boxB('timber', 'timber', s * (W / 2 - 0.15), top - 0.3, L / 2, 0.14, 0.2, L); });
  b.part('piles', () => { const n = Math.max(2, Math.round(L / 2.2) + 1); for (let i = 0; i < n; i++) { const z = 0.2 + i * (L - 0.4) / (n - 1); for (const s of [-1, 1]) b.cyl('timber', 'timber', s * (W / 2 - 0.1), -1.6, z, 0.13, top + 0.05 + (i % 2 ? 0.0 : 0.45), 6); } });
  b.part('braces', () => { for (let z = 0.2; z < L - 1; z += 2.2) b.strut('timber', 'timber', [-(W / 2 - 0.1), -0.8, z], [W / 2 - 0.1, 0.2, z + 2.2], 0.07); });
  b.part('ladder', () => { for (const s of [-1, 1]) b.boxB('timber', 'timber', s * 0.25, -1.4, L - 0.05, 0.06, top + 1.3, 0.06); for (let y = -1.1; y < top; y += 0.35) b.boxB('timber', 'timber', 0, y, L - 0.05, 0.5, 0.05, 0.06); });
  b.part('bollards', () => { for (const z of [L - 0.6, L * 0.5]) for (const s of [-1, 1]) { b.cyl('timber', 'timber', s * (W / 2 - 0.15), top, z, 0.1, 0.35, 6); } });
  b.part('lantern', () => { b.boxB('timber', 'timber', W / 2 - 0.15, top, L - 0.2, 0.1, 1.8, 0.1); b.boxB('metal', 'brass', W / 2 - 0.15, top + 1.8, L - 0.2, 0.22, 0.28, 0.22); b.box('metal', 'ember', W / 2 - 0.15, top + 1.88, L - 0.2, 0.14, 0.12, 0.14, 's'); });
  return b.finish({ w: W + 0.3, d: L, h: top + 2.1, roof: 'none', tier: 'prop' }); };
FS.BOAT = o => { const b = new MB(o.seed), L = 5.2, hw = 0.85, cat = o.catch == null ? 1 : o.catch; /* clinker-style fishing boat, bow +z, keel y=-0.45, gunwale y=0.6 */
  const st = [[-2.6, 0.55, 0.5], [-2.0, 0.8, 0.7], [-1.0, 0.9, 0.85], [0, 0.95, 0.85], [1.0, 0.9, 0.85], [2.0, 0.6, 0.7], [2.7, 0.0, 0.9]]; /* z, half-beam at gunwale, scale */
  const sec = (z, hb, ky, up) => [[-hb, 0.6 + (up || 0)], [-hb * 0.8, 0.05], [-hb * 0.32, ky], [hb * 0.32, ky], [hb * 0.8, 0.05], [hb, 0.6 + (up || 0)]];
  const S = st.map(([z, hb]) => { const t = z > 2 ? 0.6 + (z - 2) * 0.2 : 0; const ky = z > 2 ? -0.45 + (z - 2) * 0.9 : -0.45 + Math.max(0, -z - 1.8) * 0.45; return sec(z, hb, ky, z > 2 ? 0.2 * (z - 2) : (z < -2 ? 0.08 : 0)); });
  b.part('hull', () => { for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < 5; k++) { const z0 = st[i][0], z1 = st[i + 1][0]; const c = b.col(k % 2 ? 0x5e4a36 : 0x7a5f40);
      b.quad('timber', [S[i][k][0], S[i][k][1], z0], [S[i + 1][k][0], S[i + 1][k][1], z1], [S[i + 1][k + 1][0], S[i + 1][k + 1][1], z1], [S[i][k + 1][0], S[i][k + 1][1], z0], c);
      b.quad('timber', [S[i][k + 1][0], S[i][k + 1][1], z0], [S[i + 1][k + 1][0], S[i + 1][k + 1][1], z1], [S[i + 1][k][0], S[i + 1][k][1], z1], [S[i][k][0], S[i][k][1], z0], c); }
    const A = S[0], c = b.col(0x6a5238); b.quad('timber', [A[0][0], A[0][1], -2.6], [A[1][0], A[1][1], -2.6], [A[4][0], A[4][1], -2.6], [A[5][0], A[5][1], -2.6], c); b.quad('timber', [A[1][0], A[1][1], -2.6], [A[2][0], A[2][1], -2.6], [A[3][0], A[3][1], -2.6], [A[4][0], A[4][1], -2.6], c); });
  b.part('trim', () => { b.boxB('timber', 0x8b6a40, 0, 0.02, 0.0, 0.9, 0.04, 1.2); for (const s of [-1, 1]) b.boxB('timber', 'timber', s * 0.8, 0.52, 0, 0.07, 0.08, 4.4, 'unsew'); });
  b.part('thwarts', () => { for (const z of [-1.1, 0.3, 1.5]) b.boxB('timber', 'timber', 0, 0.15, z, 1.7, 0.07, 0.3); });
  b.part('mast', () => { b.boxB('timber', 'timber', 0, 0.15, 0.9, 0.12, 3.2, 0.12); b.boxB('timber', 'timber', 0, 2.6, 0.9, 2.0, 0.06, 0.06); b.quad('cloth', [-0.95, 2.6, 0.9], [0.95, 2.6, 0.9], [0.4, 1.0, 0.9], [-0.95, 1.0, 0.9], b.col(0xe9e1d0)); b.quad('cloth', [-0.95, 1.0, 0.9], [0.4, 1.0, 0.9], [0.95, 2.6, 0.9], [-0.95, 2.6, 0.9], b.col(0xd8cfb8)); });
  b.part('tiller', () => { b.boxB('timber', 'timber', 0, 0.45, -2.5, 0.07, 0.07, 0.8); b.boxB('timber', 'timber', 0, -0.3, -2.7, 0.04, 0.85, 0.5); });
  b.part('lamp', () => { b.boxB('metal', 'brass', 0, 0.6, 2.2, 0.2, 0.25, 0.2); b.box('metal', 'ember', 0, 0.66, 2.2, 0.13, 0.12, 0.13, 's'); });
  if (cat) { b.part('catch', () => { for (let i = 0; i < 3; i++) b.detail('crate', (i - 1) * 0.5, 0.17, -1.6 + (i % 2) * 0.3, 0.1 * i, 0.9, null); for (let i = 0; i < 5; i++) b.box('cloth', i % 2 ? 0xc3cbd6 : 0x8c86a0, -0.4 + i * 0.2, 0.46, -1.6 + (i % 2) * 0.25, 0.28, 0.07, 0.1, 'u'); }); }
  return b.finish({ w: 2.1, d: 5.4, h: 3.7, roof: 'none', tier: 'prop' }); };
FS.NET_RACK = o => { const b = new MB(o.seed), W = o.w || 3.2; /* drying rack with a hanging net; face +z */
  b.part('frame', () => { for (const s of [-1, 1]) b.boxB('timber', 'timber', s * W / 2, 0, 0, 0.12, 2.2, 0.12, 'unsew'); b.boxB('timber', 'timber', 0, 2.1, 0, W + 0.3, 0.1, 0.1); for (const s of [-1, 1]) b.strut('timber', 'timber', [s * W / 2, 0, 0.5], [s * W / 2, 1.9, 0.02], 0.06); });
  b.part('net', () => { const c = b.col(0xb7a07a), nx = 8, ny = 6, x0 = -W / 2 + 0.2, dx = (W - 0.4) / nx; for (let i = 0; i <= nx; i++) b.boxB('cloth', 0xb7a07a, x0 + i * dx, 0.5 + (i % 2) * 0.1, 0.03, 0.02, 1.55 - (i % 2) * 0.1, 0.02); for (let j = 0; j <= ny; j++) b.boxB('cloth', 0xb7a07a, 0, 0.5 + j * 0.27, 0.03, W - 0.4, 0.02, 0.02); });
  b.part('floats', () => { for (let i = 0; i < 5; i++) b.cyl('cloth', i % 2 ? 0xc79a4b : 0xa4552e, -W / 2 + 0.4 + i * (W - 0.8) / 4, 1.95, 0.08, 0.07, 0.14, 6); });
  return b.finish({ w: W + 0.4, d: 0.7, h: 2.3, roof: 'none', tier: 'prop' }); };
FS.NET_PILE = o => { const b = new MB(o.seed); /* heaped net on the ground with floats, plus two fish crates */
  b.part('heap', () => { b.lathe('cloth', 0xb7a07a, [[0.0, 0.5], [0.4, 0.42], [0.8, 0.2], [0.95, 0.0]], 9, { capTop: true, capBottom: false }); });
  b.part('floats', () => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.cyl('cloth', i % 2 ? 0xc79a4b : 0xa4552e, Math.cos(a) * 0.7, 0.05 + (i % 3) * 0.03, Math.sin(a) * 0.7, 0.08, 0.16, 6); } });
  b.part('crates', () => { b.detail('crate', 1.4, 0, 0.1, 0.2, 1.0, null); b.detail('crate', 1.45, 0.35, 0.05, -0.15, 0.9, null); });
  return b.finish({ w: 2.2, d: 2.0, h: 0.9, roof: 'none', tier: 'prop' }); };
FS.FISH_STALL = o => { const b = new MB(o.seed); /* market counter with sloped display, awning, hanging fish; front +z */
  b.part('counter', () => { b.boxB('timber', 'timber', 0, 0, 0, 2.4, 0.95, 0.9); b.boxB('timber', 0x8b6a40, 0, 0.95, 0, 2.6, 0.06, 1.0); b.boxB('metal', 'slate', 0, 1.0, 0.1, 2.0, 0.1, 0.6); });
  b.part('fish', () => { for (let i = 0; i < 7; i++) b.box('cloth', [0xc3cbd6, 0x8c86a0, 0xb5653e][i % 3], -0.85 + i * 0.28, 1.1 + (i % 2) * 0.05, 0.1 + (i % 3) * 0.1, 0.22, 0.07, 0.38, 'u'); });
  b.part('posts', () => { for (const s of [-1, 1]) b.boxB('timber', 'timber', s * 1.2, 0, -0.4, 0.1, 2.5, 0.1); b.boxB('timber', 'timber', 0, 2.4, -0.4, 2.5, 0.08, 0.08); });
  b.part('awning', () => { b.quad('cloth', [-1.45, 2.5, -0.45], [1.45, 2.5, -0.45], [1.45, 1.95, 0.95], [-1.45, 1.95, 0.95], b.col(0x4f9c8e)); b.quad('cloth', [-1.45, 1.95, 0.95], [1.45, 1.95, 0.95], [1.45, 2.5, -0.45], [-1.45, 2.5, -0.45], b.col(0x3f8274)); });
  return b.finish({ w: 3.0, d: 1.5, h: 2.6, roof: 'none', tier: 'prop' }); };
