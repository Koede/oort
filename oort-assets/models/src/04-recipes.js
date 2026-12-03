/* Oort models: the ten sample recipes (procedural architecture spec, section 9). Pure geometry; no stage data yet. */
const R = {};
const gableZ = (b, wx, dz, o) => { b.push().Ry(PI / 2); const H = K.gable(b, dz, wx, o); b.pop(); return H; };
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
const DOORS = ['indigo', 'rust', 0x3f6a4a, 0x7a5638, 0x8a3a3a];
const ACCENT = ['indigo', 'cloth', 0x2e7a6b, 0xc9a24a, 0x8a4a8a];

/* four walls around a w x d rectangle. S[side] = {cls,col,openings,h,t,fill:{...}} */
function shell(b, w, d, h, t, S, tag) {
  const out = {};
  const sides = { front: [0, d / 2 - t / 2, 0, w], back: [0, -(d / 2 - t / 2), PI, w], right: [w / 2 - t / 2, 0, PI / 2, d - 2 * t], left: [-(w / 2 - t / 2), 0, -PI / 2, d - 2 * t] };
  for (const k in S) { const s = S[k]; if (!s) continue; const g = sides[k], hh = s.h || h;
    b.at(g[0], 0, g[1], g[2], () => { const info = K.wall(b, g[3], hh, t, { cls: s.cls, col: s.col, openings: s.openings, part: (tag || 'wall') + '.' + k }); K.fill(b, info, t, 1, s.fill || {}); out[k] = info; }); }
  return out;
}
const flagFloor = (b, w, d, y) => b.boxB('rough', 0x8a8478, 0, y == null ? -0.04 : y, 0, w, 0.08, d, 'u');

/* ---- MK01 Stall Row ---- */
R.MK01 = (o) => { const b = new MB(o.seed), r = o.r, w = 14, d = 4, lv = o.level || 1, bays = 6, bw = w / bays;
  const accent = pick(r, ACCENT), acc2 = r() < 0.5 ? 'bone' : 0xd8b04a;
  b.part('floor', () => b.boxB('rough', 0x8a8478, 0, -0.06, 0, w + 0.5, 0.12, d + 0.4));
  b.at(0, 0, -d / 2 + 0.2, 0, () => K.wall(b, w, 1.6, 0.4, { cls: 'rough', part: 'wall.rear' }));
  b.part('posts', () => { for (let i = 0; i <= bays; i++) { const x = -w / 2 + i * bw; b.boxB('rough', 'rough', x, 0, d / 2 - 0.15, 0.3, 0.2, 0.3); b.boxB('timber', 'timber', x, 0.2, d / 2 - 0.15, 0.16, 2.2, 0.16, 'sewn'); b.boxB('timber', 'timber', x, 1.6, -d / 2 + 0.2, 0.16, 1.4, 0.16, 'sewn'); b.strut('timber', 'timber', [x, 3.0, -d / 2 + 0.2], [x, 2.4, d / 2 - 0.15], 0.1); }
    b.boxB('timber', 'timber', 0, 2.4, d / 2 - 0.15, w + 0.2, 0.18, 0.2); b.boxB('timber', 'timber', 0, 3.0, -d / 2 + 0.2, w + 0.2, 0.18, 0.2); });
  b.part('counters', () => { for (let i = 0; i < bays; i++) { const x = -w / 2 + (i + 0.5) * bw, ch = 0.9 + r() * 0.1; b.boxB('timber', 'timber', x, 0, d / 2 - 0.9, bw - 0.25, ch, 0.7); b.boxB('timber', 0x9a7448, x, ch, d / 2 - 0.9, bw - 0.15, 0.06, 0.8, 'u'); /* counter top */
      b.boxB('timber', 'timber', x, 1.1, -d / 2 + 0.55, bw - 0.3, 0.06, 0.45); b.boxB('timber', 'timber', x, 1.7, -d / 2 + 0.55, bw - 0.3, 0.06, 0.45); }
    });
  for (let i = 0; i < bays; i++) { const x = -w / 2 + (i + 0.5) * bw; b.at(x, 0, d / 2 - 1.55, 0, () => K.canopy(b, { w: bw - 0.1, d: 1.9, y: 2.4, drop: 0.5, c1: i % 2 ? acc2 : accent, c2: 'bone', posts: false, part: 'canopy' }));
    const p = pick(r, ['crate', 'barrel', 'basket', 'sack']); b.detail(p, x + (r() - 0.5) * 0.5, 0.9, d / 2 - 0.9, r() * 6, 0.8, null); if (r() < 0.6) b.detail(pick(r, ['crate', 'sack', 'basket']), x + (r() - 0.5) * 1.1, 0, -d / 2 + 0.95, r() * 6, 1, null); }
  b.at(0, 2.4, 0, 0, () => K.leanto(b, w + 0.1, d, { pitch: 0.15, cls: lv >= 2 ? 'tile' : 'timber', col: lv >= 2 ? 'tile' : 0x6a5a40, overhang: 0.2 }));
  b.at(w / 2 + 0.05, 2.5, d / 2 - 0.35, PI / 2, () => K.bracket(b, 'sign', { sign: accent }));
  if (lv >= 3) for (let i = 0; i < bays; i++) b.detail('lantern', -w / 2 + (i + 0.5) * bw, 2.0, d / 2 - 0.1, 0, 1, null);
  return b.finish({ w, d, h: 3.2, roof: 'lean', variants: { accent: String(accent) } }); };

/* ---- HM01 Stair Row ---- */
R.HM01 = (o) => { const b = new MB(o.seed), r = o.r, bays = 4, bw = 4.5, d = 6, w = bays * bw, step = 0.9, wallH = 6.0, t = 0.5;
  const balc = [pick(r, [0, 1]), 2 + pick(r, [0, 1])];
  for (let i = 0; i < bays; i++) { const x = -w / 2 + (i + 0.5) * bw, y0 = i * step - 0.0;
    b.at(x, y0, 0, 0, () => {
      b.part('plinth', () => b.boxB('rough', 'rough', 0, -step - 0.2, 0, bw + 0.1, step + 0.2 + 0.3, d + 0.2));
      const door = (i % 2 ? 0.9 : -0.9), win = { kind: 'window', w: 0.9, h: 1.3, y: 1.0 };
      shell(b, bw, d, wallH, t, {
        front: { cls: 'brick', openings: [{ x: door, w: 1.1, h: 2.1, kind: 'door', style: 'plain' }, { x: -door, w: 0.9, h: 1.3, y: 1.0, kind: 'window' }, { x: door, w: 0.9, h: 1.3, y: 3.6, kind: 'window' }, { x: -door, w: 0.9, h: 1.3, y: 3.6, kind: 'window' }], fill: { door: DOORS[(i + 1) % 5], shutters: true, shutterCol: DOORS[(i + 2) % 5] } },
        back: { cls: 'brick', openings: [{ x: 0, w: 0.9, h: 1.3, y: 1.0, kind: 'window' }, { x: 0, w: 0.9, h: 1.3, y: 3.6, kind: 'window' }] },
        left: { cls: 'brick' }, right: { cls: 'brick' } }, 'wall');
      b.at(0, 3.55, d / 2, 0, () => K.band(b, bw, { kind: 'string' }));
      b.at(0, wallH, 0, 0, () => gableZ(b, bw, d, { pitch: 0.75, overhang: 0.35, ovx: 0.3, endCls: 'brick', endCol: 'brick', rafters: false, part: 'roof' }));
      b.at(bw / 2 - 0.1, wallH + 1.0, -1.0, 0, () => K.stack(b, { w: 0.8, h: 2.2, part: 'stack' }));
      if (balc.includes(i)) b.at(0, 3.5, d / 2 + 0.2, 0, () => K.balcony(b, { w: 2.6, d: 1.0, support: 'timber', rail: 'timber', part: 'balcony' }));
    }); }
  /* outside stair along the front */
  b.at(-w / 2 + 0.6, 0.0, d / 2 + 0.9, 0, () => K.stair(b, 15, { rise: 0.18, run: 0.9, w: 1.1, rail: true, part: 'stair' }));
  b.at(-w / 2 + 2.5, balc[0] * 0 + 3.9, d / 2 + 1.9, 0, () => b.detail('washing', 0, 0, 0, 0, 1.2, null));
  return b.finish({ w, d, h: wallH + 3.3 + 0.9 * 3, roof: 'gable', ridge: 'z', variants: { balconies: balc.join(',') } }); };

/* ---- HM06 Balcony House ---- */
R.HM06 = (o) => { const b = new MB(o.seed), r = o.r, w = 8, d = 8, t = 0.5, h1 = 3.5, h2 = 3.0, dx = pick(r, [-1.8, 0, 1.8]), rail = o.variant === 'timber' ? 'timber' : pick(r, ['iron', 'timber']), sh = pick(r, DOORS);
  K.plinth(b, w, d, { h: 0.5 }); b.at(0, 0, d / 2 - 0.9, 0, () => K.stilt(b, w, 1.8, 2.4));
  const y0 = 0.5, win = xs => xs.map(x => ({ x, w: 0.9, h: 1.3, y: 0.9, kind: 'window' }));
  b.at(0, y0, 0, 0, () => {
    shell(b, w, d, h1, t, { front: { cls: 'rough', openings: [{ x: dx, w: 1.1, h: 2.1, kind: 'door' }, { x: dx > 0 ? -2.2 : 2.2, w: 0.9, h: 1.3, y: 1.0, kind: 'window' }], fill: { door: pick(r, DOORS), shutters: true, shutterCol: sh } }, back: { cls: 'rough' }, left: { cls: 'rough', openings: [{ x: 0, w: 0.9, h: 1.3, y: 1.0, kind: 'window' }] }, right: { cls: 'rough', openings: [{ x: 0, w: 0.9, h: 1.3, y: 1.0, kind: 'window' }] } }, 'ground');
    b.at(0, h1, 0, 0, () => {
      b.part('deck', () => b.boxB('timber', 'timber', 0, -0.2, 0, w, 0.2, d));
      const side = (x, z, ry, L, xs) => b.at(x, 0, z, ry, () => { K.frame(b, L, h2, { bays: 4 }); if (xs) K.fill(b, win(xs), 0.45, 1, { shutters: true, shutterCol: sh }); });
      side(0, d / 2 - 0.25, 0, w, [-2.2, 0, 2.2]); side(0, -d / 2 + 0.25, PI, w, [0]); side(w / 2 - 0.25, 0, PI / 2, d - 0.5, [0]); side(-w / 2 + 0.25, 0, -PI / 2, d - 0.5, [-1.5, 1.5]);
      b.at(0, h2, 0, 0, () => K.gable(b, w, d, { pitch: 0.55, overhang: 0.5, endCls: 'plaster', part: 'roof' }));
      b.at(-w / 2 + 1.4, h2 + 0.6, -d / 4, 0, () => K.stack(b, { w: 0.8, h: 2.0, part: 'stack' }));
    });
    b.at(0, h1, d / 2, 0, () => { K.balcony(b, { w: 3, d: 1.2, support: 'iron', rail, part: 'balcony' }); b.detail(pick(r, ['planter', 'bench']), -0.8, 0, 0.75, 0, 1, null); });
    b.at(-w / 2 - 0.05, 2.4, -1.5, -PI / 2, () => K.bracket(b, 'lantern'));
  });
  return b.finish({ w, d, h: y0 + h1 + h2 + 2.2 + 1.5, roof: 'gable', variants: { door: dx, rail } }); };

/* ---- HM07 Arch House ---- */
R.HM07 = (o) => { const b = new MB(o.seed), r = o.r, w = 8, d = 6, t = 0.6, span = 3.0, seg = false, H = 4.6;
  const archTop = 3.4;
  K.plinth(b, w, d, { h: 0.3 });
  const pw = (w - span) / 2, y0 = 0.3;
  b.at(0, y0, 0, 0, () => {
    for (const s of [-1, 1]) b.at(s * (span / 2 + pw / 2), 0, 0, 0, () => { b.part('pier', () => { b.boxB('rough', 'rough', 0, 0, 0, pw, H, d, 'unsew'); b.boxB('ashlar', 'ashlar', 0, 0, 0, pw + 0.12, 0.35, d + 0.12, 'unsew'); }); });
    for (const s of [1, -1]) b.at(0, 0, s * (d / 2 - t / 2), s > 0 ? 0 : PI, () => { const info = K.wall(b, span + 0.001, H, t, { cls: 'rough', openings: [{ x: 0, w: span, h: archTop, arch: seg ? 'seg' : 'round', kind: 'open' }], part: 'arch.' + (s > 0 ? 'front' : 'back') }); });
    b.at(0, archTop - span / 2, 0, 0, () => K.vault(b, span, d - 0.2, { thick: 0.35, part: 'vault' }));
    b.at(0, H, 0, 0, () => { b.part('deck', () => b.boxB('timber', 'timber', 0, -0.25, 0, w, 0.25, d));
      shell(b, w, d, 3.0, 0.45, { front: { cls: 'plaster', openings: [{ x: -2, w: 0.9, h: 1.3, y: 0.9, kind: 'window' }, { x: 2, w: 0.9, h: 1.3, y: 0.9, kind: 'window' }], fill: { shutters: true, shutterCol: pick(r, DOORS) } }, back: { cls: 'plaster', openings: [{ x: 0, w: 0.9, h: 1.3, y: 0.9, kind: 'window' }] }, left: { cls: 'plaster', openings: [{ x: 0, w: 0.9, h: 1.3, y: 0.9, kind: 'window' }] }, right: { cls: 'plaster', openings: [{ x: 0, w: 1.0, h: 2.0, kind: 'door' }], fill: { door: pick(r, DOORS) } } }, 'room');
      b.at(0, 3.0, 0, 0, () => gableZ(b, w, d, { pitch: 0.7, overhang: 0.4, ovx: 0.3, endCls: 'plaster', part: 'roof' }));
      b.at(w / 2 - 1.0, 3.5, 0, 0, () => K.stack(b, { w: 0.8, h: 1.8, part: 'stack' })); });
    b.at(w / 2 + 0.8, 0, 7.5, PI / 2, () => K.stair(b, 24, { rise: 0.18, run: 0.31, w: 1.0, part: 'stair', rail: true })); b.part('stair', () => b.boxB('timber', 'timber', w / 2 + 0.8, 0, 0, 1.2, 4.35, 1.4, 'u'));
    b.detail('lantern', 0, 2.5, 0, 0, 1.2, null);
  });
  return b.finish({ w, d, h: y0 + H + 3.0 + 2.6, roof: 'gable', ridge: 'z', variants: { arch: 'round' } }); };

/* ---- CR01 Smithy ---- */
R.CR01 = (o) => { const b = new MB(o.seed), r = o.r, w = 10, d = 8, t = 0.55, h = 4.0, lv = o.level || 1, forge = o.variant || pick(r, ['right', 'left']), fs = forge === 'left' ? -1 : 1;
  K.plinth(b, w, d, { h: 0.3 }); const y0 = 0.3;
  b.at(0, y0, 0, 0, () => {
    flagFloor(b, w - 1, d - 1, 0.01);
    shell(b, w, d, h, t, {
      front: { cls: 'brick', col: 0x8f4a38, openings: [{ x: -fs * 1.2, w: 2.0, h: 2.6, kind: 'door', style: 'double' }, { x: fs * 2.6, w: 0.9, h: 1.0, y: 1.2, kind: 'window' }], fill: { door: 'rust' } },
      back: { cls: 'rough', openings: [{ x: 0, w: 0.9, h: 1.0, y: 1.2, kind: 'window' }] },
      [forge === 'left' ? 'left' : 'right']: { cls: 'rough', openings: [{ x: 0, w: 3.6, h: 3.2, arch: 'round', kind: 'open' }] },
      [forge === 'left' ? 'right' : 'left']: { cls: 'rough', openings: [{ x: 0, w: 0.9, h: 1.0, y: 1.2, kind: 'window' }] } }, 'wall');
    b.at(0, h, 0, 0, () => { b.part('roof', () => { }); K.gable(b, w, d, { pitch: 0.55, overhang: 0.5, endCls: 'rough', endCol: 'rough', part: 'roof' }); });
    /* hearth and stack inside the forge bay */
    b.at(fs * (w / 2 - 1.6), 0, -d / 2 + 2.0, 0, () => { b.part('hearth', () => { b.boxB('brick', 'brick', 0, 0, 0, 2.0, 1.0, 1.6); b.boxB('metal', 0x201814, 0, 1.0, 0.0, 1.6, 0.06, 1.2, 'u'); b.boxB('brick', 'brick', 0, 1.1, -0.6, 2.0, 2.8, 0.4); }); b.detail('ember', 0, 1.01, 0, 0, [1.2, 1, 0.9], null); b.detail('anvil', -fs * 1.8, 0, 1.3, 0.4, 1.0, null); });
    b.at(fs * (w / 2 - 1.6), h + 1.0, -d / 2 + 1.9, 0, () => K.stack(b, { w: 1.6, h: 3.4, shape: 'round', part: 'stack' }));
    if (lv >= 2) b.at(fs * (w / 2 - 1.6), h + 1.0, d / 2 - 2.0, 0, () => K.stack(b, { w: 1.2, h: 2.6, shape: 'round', part: 'stack2' }));
    b.detail('anvil', fs * 3.2 * -1, 0, d / 2 + 1.3, 0.3, 1.2, null);
    b.detail('barrel', -fs * 4.2, 0, d / 2 + 0.7, 0, 1, null); b.detail('barrel', -fs * 4.2 + 0.7, 0, d / 2 + 0.6, 0, 1, null); b.detail('rack', -fs * 3.8, 0, -d / 2 + 0.4, 0, 1.2, null);
    b.part('trough', () => { b.boxB('timber', 'timber', fs * 1.0, 0, d / 2 + 1.2, 0.5, 0.5, 1.6, 'unsew'); b.quad('glass', [fs * 1.0 - 0.2, 0.45, d / 2 + 0.45], [fs * 1.0 - 0.2, 0.45, d / 2 + 1.95], [fs * 1.0 + 0.2, 0.45, d / 2 + 1.95], [fs * 1.0 + 0.2, 0.45, d / 2 + 0.45], b.col('glass')); });
    if (lv >= 3) b.at(fs * (w / 2 + 1.2), 0.0, 0, PI / 2 * fs, () => { b.push().T(0, 1.9, 0.9).Ry(PI / 2); K.waterwheel(b, 1.8, { w: 0.9 }); b.pop(); b.T(0, 0, -3); K.hammer(b); });
  });
  return b.finish({ w, d, h: y0 + h + 3.4 + 1.6, roof: 'gable', variants: { forge } }); };

/* ---- HS01 Inn ---- */
R.HS01 = (o) => { const b = new MB(o.seed), r = o.r, w = 14, d = 10, t = 0.55, h1 = 3.5, h2 = 3.0, mz = 2.0, md = 6, door = pick(r, DOORS), sign = pick(r, ACCENT);
  K.plinth(b, w, d, { h: 0.3 }); const y0 = 0.3;
  const block = (cx, cz, bw, bd, openingsFront, tag, ridgeX) => b.at(cx, y0, cz, 0, () => {
    shell(b, bw, bd, h1, t, { front: { cls: 'rough', openings: openingsFront, fill: { door, shutters: true, shutterCol: sign } }, back: { cls: 'rough', openings: [{ x: 0, w: 0.9, h: 1.3, y: 1.0, kind: 'window' }] }, left: { cls: 'rough', openings: [{ x: 0, w: 0.9, h: 1.3, y: 1.0, kind: 'window' }] }, right: { cls: 'rough', openings: [{ x: 0, w: 0.9, h: 1.3, y: 1.0, kind: 'window' }] } }, tag);
    b.at(0, h1, 0, 0, () => { b.part(tag + '.deck', () => b.boxB('timber', 'timber', 0, -0.25, 0, bw, 0.25, bd));
      const fw = (x, z, ry, L, xs) => b.at(x, 0, z, ry, () => { K.frame(b, L, h2, { bays: Math.max(2, Math.round(L / 2.2)) }); K.fill(b, xs.map(x => ({ x, w: 0.9, h: 1.3, y: 0.9, kind: 'window' })), 0.45, 1, { shutters: true, shutterCol: sign }); });
      const nfx = Math.max(1, Math.floor(bw / 3)); const xs = []; for (let i = 0; i < nfx; i++) xs.push(-bw / 2 + (i + 0.5) * bw / nfx);
      fw(0, bd / 2 - 0.25, 0, bw, xs); fw(0, -bd / 2 + 0.25, PI, bw, xs); fw(bw / 2 - 0.25, 0, PI / 2, bd - 0.5, [0]); fw(-bw / 2 + 0.25, 0, -PI / 2, bd - 0.5, [0]);
      b.at(0, h2, 0, 0, () => ridgeX ? K.gable(b, bw, bd, { pitch: 0.65, overhang: 0.5, endCls: 'plaster', part: tag + '.roof' }) : gableZ(b, bw, bd, { pitch: 0.65, overhang: 0.5, ovx: 0.5, endCls: 'plaster', part: tag + '.roof' })); }); });
  block(0, 2, 14, 6, [{ x: -3.5, w: 1.3, h: 2.2, kind: 'door', style: 'studded' }, { x: -0.5, w: 1.1, h: 1.3, y: 1.0, kind: 'window' }, { x: 2.0, w: 1.1, h: 1.3, y: 1.0, kind: 'window' }, { x: 4.5, w: 1.1, h: 1.3, y: 1.0, kind: 'window' }], 'main', true);
  block(-4, -3, 6, 4, [{ x: 0, w: 1.0, h: 2.0, kind: 'door' }], 'wing', false);
  /* dormers on the front roof */
  b.at(0, y0 + h1 + h2, 2, 0, () => b.part('dormers', () => { for (const x of [-4.5, -0.5, 3.5]) { b.boxB('plaster', 'plaster', x, 0.6, 1.2, 1.5, 1.2, 0.9); b.push().T(x, 1.8, 1.2).Ry(0); b.prism('tile', 'tile', [[-0.95, 0], [0.95, 0], [0, 0.7]], -0.55, 0.55, 'fb'); b.pop(); b.detail('window_rect', x, 0.55, 1.67, 0, [0.8, 0.8, 1], null); } }));
  /* gallery to the yard, with a stair */
  b.at(3.5, y0 + h1, -1 + 0.0, PI, () => K.balcony(b, { w: 6, d: 1.4, support: 'timber', rail: 'timber', part: 'gallery' }));
  b.at(1.4, y0 + h1, -3.0, -PI / 2, () => K.balcony(b, { w: 4, d: 1.3, support: 'timber', rail: 'timber', part: 'gallery' }));
  b.at(6.2, y0, -2.2, PI / 2, () => K.stair(b, 20, { rise: 0.175, run: 0.28, w: 1.0, rail: true, part: 'stair' }));
  b.at(-6.8, y0 + h1 + h2 + 2.0, 3, 0, () => K.stack(b, { w: 0.9, h: 2.4, part: 'stack' })); b.at(6.0, y0 + h1 + h2 + 1.8, 2.2, 0, () => K.stack(b, { w: 0.9, h: 2.4, part: 'stack2' }));
  b.at(w / 2 - 0.1, y0 + 3.0, d / 2 - 0.1, 0, () => K.bracket(b, 'sign', { sign })); b.at(-4.9, y0 + 2.6, d / 2 - 2.0 + 0.8, 0, () => K.bracket(b, 'lantern'));
  b.detail('barrel', 6.2, y0, -4.2, 0, 1, null); b.detail('barrel', 6.9, y0, -3.9, 0, 1, null); b.detail('crate', 5.4, y0, -4.4, 0.3, 1, null);
  return b.finish({ w, d, h: y0 + h1 + h2 + 4.8, roof: 'gable', variants: { sign: String(sign) } }); };

/* ---- MK06 Covered Arcade ---- */
R.MK06 = (o) => { const b = new MB(o.seed), r = o.r, n = o.variant ? +o.variant : pick(r, [6, 8, 8, 10]), bay = 3.0, w = n * bay, d = 6, t = 0.7, hf = 4.0, hb = 5.0, ar = pick(r, ['round', 'seg']), accent = [pick(r, ACCENT), pick(r, ACCENT)];
  K.plinth(b, w, d, { h: 0.25 }); const y0 = 0.25;
  b.at(0, y0, 0, 0, () => {
    flagFloor(b, w, d - 0.4, 0.01);
    const ops = []; for (let i = 0; i < n; i++) ops.push({ x: -w / 2 + (i + 0.5) * bay, w: 2.5, h: ar === 'round' ? 3.5 : 3.2, arch: ar, kind: 'open' });
    b.at(0, 0, d / 2 - t / 2, 0, () => K.wall(b, w, hf, t, { cls: 'ashlar', openings: ops, part: 'arcade' }));
    b.at(0, hf, d / 2 - t / 2, 0, () => K.band(b, w, { kind: 'cornice', t: t }));
    for (let i = 0; i <= n; i++) b.at(-w / 2 + i * bay, 0, d / 2 - t / 2, 0, () => K.pilaster(b, hf, { w: 0.5, depth: 0.2 }));
    const bops = []; for (let i = 0; i < n; i++) bops.push({ x: -w / 2 + (i + 0.5) * bay, w: 2.3, h: 2.2, kind: 'shop' });
    b.at(0, 0, -d / 2 + 0.3, PI, () => { const info = K.wall(b, w, hb, 0.6, { cls: 'brick', openings: bops, part: 'wall.back' }); K.fill(b, info, 0.6, 1, { door: null }); });
    for (const s of [-1, 1]) b.at(s * (w / 2 - 0.25), 0, 0, s * PI / 2, () => K.wall(b, d - 1.2, hb - 0.4, 0.5, { cls: 'brick', part: 'wall.end' }));
    b.part('ceiling', () => b.boxB('timber', 0x6a5a40, 0, hf - 0.1, -0.3, w, 0.1, d - 1.2, 'd'));
    b.at(0, hf + 0.0, 0, 0, () => K.leanto(b, w + 0.4, d, { pitch: 0.12, cls: 'tile', overhang: 0.3 }));
    for (let i = 0; i < n; i++) b.detail('lantern', -w / 2 + (i + 0.5) * bay, 2.6, d / 2 - 1.2, 0, 1, null);
  });
  return b.finish({ w, d, h: y0 + hb + 0.8, roof: 'lean', variants: { arches: n, arch: ar } }); };

/* ---- MK08 Caravan Gate ---- */
R.MK08 = (o) => { const b = new MB(o.seed), r = o.r, w = 12, d = 10, pass = 5.6, tw = (w - pass) / 2, th = 10, round = o.variant ? o.variant === 'round' : r() < 0.5, spanH = 7.2, t = 1.0;
  K.plinth(b, w, d, { h: 0.35, cls: 'ashlar', col: 'ashlar' }); const y0 = 0.35;
  b.at(0, y0, 0, 0, () => {
    b.part('paving', () => { b.boxB('rough', 0x84796a, 0, -0.1, 0, pass, 0.12, d, 'u'); for (let i = 0; i < 4; i++) b.boxB('rough', 'rough', 0, 0, d / 2 + 0.3 + i * 0.32 - 0.3, pass + 0.2 - i * 0.2, 0.0 + 0.1 * (3 - i), 0.3, 'usew'); });
    for (const s of [-1, 1]) b.at(s * (pass / 2 + tw / 2), 0, 0, 0, () => {
      if (round) { b.part('tower', () => { b.lathe('ashlar', 'ashlar', [[tw * 0.62, 0], [tw * 0.58, th]], 14); });
        b.push().T(0, th, 0); b.part('tower.cap', () => { b.lathe('ashlar', 'ashlar', [[tw * 0.7, 0], [tw * 0.7, 0.4], [tw * 0.6, 0.4]], 14); }); b.cone('tile', 'slate', 0, 0.4, 0, tw * 0.72, 3.0, 14); b.pop();
        for (let i = 0; i < 3; i++) b.detail('slit', Math.sin(i - 1) * tw * 0.6, 3 + i * 2.2, Math.cos(i - 1) * tw * 0.6, i - 1, 1, null); }
      else { b.part('tower', () => b.boxB('ashlar', 'ashlar', 0, 0, 0, tw, th, d - 2.0, 'unsew'));
        b.at(0, th, 0, 0, () => { K.parapet(b, tw + 0.2, { h: 0.9, t: 0.3, crenel: 1 }); b.part('tower.roof', () => b.boxB('slate', 'slate', 0, 0, 0, tw - 0.4, 0.2, d - 2.4)); });
        b.at(0, th, -(d - 2.0) / 2 + 0.1, 0, () => { b.push().Ry(PI / 2); K.parapet(b, d - 2.0, { h: 0.9, t: 0.3, crenel: 1 }); b.pop(); });
        b.at(0, th, (d - 2.0) / 2 - 0.1, 0, () => { b.push().Ry(PI / 2); K.parapet(b, d - 2.0, { h: 0.9, t: 0.3, crenel: 1 }); b.pop(); });
        for (let i = 0; i < 3; i++) b.detail('slit', 0, 3.2 + i * 2.2, (d - 2.0) / 2, 0, 1, null); }
      b.at(0, th + (round ? 3.4 : 0.2), 0, 0, () => K.bracket(b, 'flag', { cloth: pick(r, ACCENT) })); });
    for (const s of [1, -1]) b.at(0, 0, s * (d / 2 - t / 2), s > 0 ? 0 : PI, () => { b.at(0, 0, 0, 0, () => K.wall(b, pass + 0.01, spanH, t, { cls: 'ashlar', openings: [{ x: 0, w: pass, h: 5.2, arch: 'round', kind: 'open' }], part: 'portal.' + (s > 0 ? 'front' : 'back') }));
      b.at(0, spanH, 0, 0, () => K.parapet(b, pass + 0.4, { h: 0.9, t: t, crenel: 1 })); });
    b.at(0, 5.2 - pass / 2, 0, 0, () => K.vault(b, pass, d - 0.6, { thick: 0.5, part: 'vault' }));
    b.at(0, spanH - 0.05, 0, 0, () => b.part('span.roof', () => b.boxB('ashlar', 'ashlar', 0, 0, 0, pass + 0.4, 0.25, d - 0.2, 'u')));
    for (const s of [-1, 1]) { b.at(s * pass / 2 * 0.62, 0, d / 2 - 0.9, 0, () => b.detail('gate_leaf', 0, 0, 0, 0, [pass / 2 - 0.2, 4.4, 1], null)); b.detail('lantern', s * (pass / 2 - 0.8), 3.6, d / 2 - 1.2, 0, 1.4, null); }
  });
  return b.finish({ w, d, h: y0 + th + 4.4, roof: round ? 'cone' : 'flat', variants: { towers: round ? 'round' : 'square' } }); };

/* ---- MK05 Auction Hall ---- */
R.MK05 = (o) => { const b = new MB(o.seed), r = o.r, w = 18, d = 14, t = 0.7, h = 7.0, hd = 11, cn = o.variant ? +o.variant : pick(r, [3, 5, 5, 7]), pd = 3.0, bellLeft = r() < 0.5;
  K.plinth(b, w, d, { h: 0.4 }); const y0 = 0.4;
  b.at(0, y0, -pd / 2, 0, () => {
    flagFloor(b, w - 0.6, hd - 0.6, 0.01);
    shell(b, w, hd, h, t, { front: { cls: 'ashlar', openings: [{ x: 0, w: 2.2, h: 3.4, arch: 'round', kind: 'door', style: 'double' }, { x: -5, w: 1.1, h: 2.4, y: 2.6, kind: 'window', arch: 'round' }, { x: 5, w: 1.1, h: 2.4, y: 2.6, kind: 'window', arch: 'round' }], fill: { door: 'indigo' } }, back: { cls: 'ashlar', openings: [{ x: 0, w: 1.4, h: 2.4, kind: 'door' }] }, left: { cls: 'ashlar' }, right: { cls: 'ashlar' } }, 'hall');
    for (let i = 0; i < 6; i++) { const z = -hd / 2 + 0.5 + i * (hd - 1.0) / 5; for (const s of [-1, 1]) b.at(s * (w / 2 - t / 2 + 0.02), 0, z, s * PI / 2 - PI / 2 + PI / 2 * (1 - 0), () => { }); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -hd / 2 + 1 + i * (hd - 2) / 5; b.at(s * (w / 2 + 0.0), 0, z, s * PI / 2, () => K.pilaster(b, h - 0.4, { w: 0.7, depth: 0.45 })); if (i % 2 == 0) b.detail('window_arch', s * (w / 2 - t / 2 + 0.05) , 2.6, z + (hd - 2) / 10, s * PI / 2, [1.1, 2.6, 1], null); }
    b.at(0, h, 0, 0, () => { K.band(b, w, { kind: 'cornice', t: t }); b.at(0, 0.3, 0, 0, () => { K.gable(b, w, hd, { pitch: 0.42, overhang: 0.7, cls: 'slate', endCls: 'ashlar', endCol: 'ashlar', part: 'roof' });
      b.part('clerestory', () => { b.boxB('plaster', 'plaster', 0, 1.7, 0, 8, 0.9, 1.6); b.push().T(0, 2.6, 0); b.prism('slate', 'slate', [[-1.2, 0], [1.2, 0], [0, 0.7]], -4.2, 4.2, 'fb'); b.pop(); b.quad('glass', [-3.9, 1.85, 0.81], [3.9, 1.85, 0.81], [3.9, 2.5, 0.81], [-3.9, 2.5, 0.81], b.col('glass')); b.quad('glass', [3.9, 1.85, -0.81], [-3.9, 1.85, -0.81], [-3.9, 2.5, -0.81], [3.9, 2.5, -0.81], b.col('glass')); }); }); });
  });
  /* colonnade */
  b.at(0, y0, hd / 2 - pd / 2 - pd / 2 + 0, 0, () => { });
  b.at(0, y0, d / 2 - 0.5, 0, () => { const L = cn * 3.2; const ops = []; for (let i = 0; i < cn; i++) ops.push({ x: -L / 2 + (i + 0.5) * 3.2, w: 2.6, h: 4.2, arch: 'round', kind: 'open' });
    K.wall(b, L, 5.2, 0.7, { cls: 'ashlar', openings: ops, part: 'colonnade' });
    for (let i = 0; i <= cn; i++) b.at(-L / 2 + i * 3.2, 0, 0, 0, () => K.pilaster(b, 5.2, { w: 0.6, depth: 0.25 }));
    b.at(0, 5.2, 0, 0, () => K.band(b, L, { kind: 'cornice', t: 0.7 }));
    for (const s of [-1, 1]) b.at(s * L / 2, 0, -pd / 2 + 0.3, s * PI / 2, () => K.wall(b, pd - 0.7, 5.2, 0.5, { cls: 'ashlar', part: 'colonnade.end' }));
    b.at(0, 5.1, -pd / 2 + 0.1, 0, () => K.leanto(b, L + 0.6, pd - 0.3, { pitch: 0.25, cls: 'slate', overhang: 0.3 })); });
  /* bell turret over the door */
  b.at(bellLeft ? -3.0 : 3.0, y0 + h + 2.55, d / 2 - 3.2 - 2.0, 0, () => { b.part('bell', () => { b.boxB('timber', 'timber', 0, 0, 0, 1.6, 1.2, 1.6, 'unsew'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.boxB('ashlar', 'ashlar', sx * 0.7, 1.2, sz * 0.7, 0.2, 1.4, 0.2, 'unsew'); b.cone('slate', 'slate', 0, 2.6, 0, 1.3, 1.8, 4); }); b.detail('bell', 0, 1.3, 0, 0, 1.4, null); });
  return b.finish({ w, d, h: y0 + h + 4.4 + 4.8, roof: 'gable', variants: { arches: cn, bell: bellLeft ? 'left' : 'right' } }); };

/* ---- GD05 Seers' Chapter House ---- */
R.GD05 = (o) => { const b = new MB(o.seed), r = o.r, w = 14, d = 14, R0 = 5.0, h = 7.5, nw = o.variant ? +o.variant : pick(r, [8, 12]), tile = pick(r, ['indigo', 0x2e7a6b, 0x6b3f7a]);
  b.at(0, 0, 0, 0, () => { b.part('plinth', () => { b.lathe('rough', 'rough', [[R0 + 0.8, -0.3], [R0 + 0.8, 0.5]], 20, { capTop: false }); b.lathe('ashlar', 'ashlar', [[R0 + 0.8, 0.5], [R0 + 0.5, 0.5]], 20); }); });
  const y0 = 0.5;
  b.at(0, y0, 0, 0, () => {
    /* drum: bands with pillars between windows */
    const sill = 1.8, wt = 3.2, seg = nw;
    b.part('drum', () => { b.lathe('ashlar', 0xe3dac4, [[R0, 0], [R0, sill]], 24, { band: true }); b.lathe('ashlar', 0xe3dac4, [[R0, sill + wt], [R0, h]], 24, { band: true });
      for (let i = 0; i < seg; i++) { const a0 = 2 * PI * (i + 0.18) / seg, a1 = 2 * PI * (i + 1 - 0.18) / seg; b.lathe('ashlar', 0xe3dac4, [[R0, sill], [R0, sill + wt]], 3, { a0, a1 }); }
      b.lathe('plaster', 0x7a6a58, [[R0 - 0.4, h], [R0 - 0.4, 0]], 24); /* inner shell, faces inward */ });
    for (let i = 0; i < seg; i++) { const a = 2 * PI * (i + 0.5) / seg; if (i === Math.floor(seg / 4)) continue; b.detail('window_arch', Math.sin(a) * (R0 - 0.02), sill, Math.cos(a) * (R0 - 0.02), a, [1.4 * (seg === 8 ? 1.4 : 1), wt, 1], null); }
    b.at(0, h - 0.7, 0, 0, () => b.part('band', () => { b.lathe('metal', 'brass', [[R0 + 0.1, 0], [R0 + 0.1, 0.18]], 24); b.lathe('ashlar', 'ashlar', [[R0 + 0.2, 0.18], [R0 + 0.2, 0.5]], 24); }));
    b.part('cornice', () => b.lathe('ashlar', 'ashlar', [[R0 + 0.25, h], [R0 + 0.5, h], [R0 + 0.5, h + 0.2], [R0, h + 0.5]], 24));
    for (let i = 0; i < 8; i++) { const a = 2 * PI * i / 8; b.at(Math.sin(a) * (R0 + 0.15), 0, Math.cos(a) * (R0 + 0.15), a, () => K.pilaster(b, h, { w: 0.5, depth: 0.28 })); }
    /* door portal on front */
    b.at(0, 0, R0 + 0.1, 0, () => { b.detail('door_arched', 0, 0, 0.0, 0, [1.8, 3.4, 1], 'indigo'); K.arch(b, 1.8, { t: 0.3 }); });
    b.at(0, 0, R0 + 0.6, 0, () => K.stair(b, 4, { rise: 0.17, run: 0.3, w: 3, part: 'steps' }) ); 
    /* dome */
    b.at(0, h + 0.4, 0, 0, () => { const top = K.dome(b, R0 + 0.25, { col: tile, ribs: 8, seg: 24 }); b.detail('armillary', 0, top + 0.2, 0, 0, 1.8, null); });
    /* wings */
    for (const [x, z, ry] of [[R0 + 2.4, 0, PI / 2], [-(R0 + 2.4), 0, -PI / 2], [0, -(R0 + 2.4), PI]]) b.at(x, 0, z, ry, () => { shell(b, 5.0, 6.0, 4.5, 0.5, { front: { cls: 'ashlar', col: 0xe3dac4, openings: [{ x: 0, w: 1.0, h: 2.0, kind: 'door' }] }, back: { cls: 'ashlar', col: 0xe3dac4 }, left: { cls: 'ashlar', col: 0xe3dac4, openings: [{ x: 0, w: 0.9, h: 1.6, y: 1.2, kind: 'window', arch: 'round' }] }, right: { cls: 'ashlar', col: 0xe3dac4, openings: [{ x: 0, w: 0.9, h: 1.6, y: 1.2, kind: 'window', arch: 'round' }] } }, 'wing'); b.at(0, 4.5, 0, 0, () => gableZ(b, 5.0, 6.0, { pitch: 0.55, overhang: 0.35, ovx: 0.3, cls: 'tile', col: tile, endCls: 'ashlar', endCol: 'ashlar', rafters: false, part: 'wing.roof' })); });
    /* stair turret */
    b.at(R0 * 0.75, 0, -R0 * 0.75 - 1.6, 0, () => K.turret(b, 1.3, 10.0, { roof: tile, rh: 3.0 }));
  });
  return b.finish({ w, d, h: y0 + h + 0.4 + 6.0, roof: 'dome', variants: { windows: nw } }); };
