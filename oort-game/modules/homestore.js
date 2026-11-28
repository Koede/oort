// ---------- home store: carry into a home chest, choose a home, upgrade it, and furnish it with pieces you can move (see homestore.ADOPT.md) ----------
// Forest, 27 Nov 2026: weight-limited carrying with a home chest; the player can choose, upgrade and furnish a home, with furniture to arrange.
// Grid: 0.25 m snap, footprints in metres, pieces placed by centre with a quarter-turn rot (0..3). Rooms start at tier 0 and grow with the upgrade.
// No Math.random. Prices are TG placeholders: callers pass pay(price) which takes the coin and returns true or false.
// Saves migrate. Pieces that do not fit a new site go into storage (owned), never lost.
(function (root) {
  'use strict';
  const VER = 1;
  const TIERS = [
    { name: 'Cottage', w: 4, d: 4, chest: 200, cost: 0 },
    { name: 'Kept House', w: 5, d: 4, chest: 400, cost: 140 },
    { name: 'Fine House', w: 6, d: 5, chest: 700, cost: 420 },
    { name: 'Manor Loft', w: 7, d: 6, chest: 1000, cost: 1100 }
  ];
  const KINDS = {
    bed: { w: 2, d: 1, price: 60, block: true },
    table: { w: 1.2, d: 0.8, price: 25, block: true },
    chair: { w: 0.5, d: 0.5, price: 8, block: true },
    chest: { w: 1, d: 0.6, price: 30, block: true },
    shelf: { w: 1, d: 0.35, price: 20, block: true },
    desk: { w: 1.2, d: 0.6, price: 35, block: true },
    wardrobe: { w: 1.2, d: 0.6, price: 50, block: true },
    stove: { w: 1, d: 0.7, price: 45, block: true },
    lamp: { w: 0.4, d: 0.4, price: 10, block: true },
    rug: { w: 1.6, d: 1.2, price: 12, block: false }   // rugs lie under furniture, so they never block
  };
  const SNAP = 0.25;
  const snap = v => Math.round(v / SNAP) * SNAP;
  const blank = () => ({ tier: 0, site: null, owned: {}, pieces: [], chest: {}, nextId: 1 });
  let H = blank();

  function room() { const t = TIERS[H.tier]; return { w: t.w, d: t.d }; }
  function foot(kind, rot) {
    const k = KINDS[kind]; const odd = (rot & 1) === 1;
    return odd ? { w: k.d, d: k.w } : { w: k.w, d: k.d };
  }
  // A piece fits when its whole footprint lies inside the room and no blocking piece touches it (rugs ignored).
  function fits(kind, x, z, rot, skipId) {
    const f = foot(kind, rot), R = room();
    const x0 = x - f.w / 2, x1 = x + f.w / 2, z0 = z - f.d / 2, z1 = z + f.d / 2;
    if (x0 < -1e-9 || z0 < -1e-9 || x1 > R.w + 1e-9 || z1 > R.d + 1e-9) return { ok: false, why: 'outside the room' };
    if (!KINDS[kind].block) return { ok: true };
    for (const p of H.pieces) {
      if (p.id === skipId || !KINDS[p.kind].block) continue;
      const pf = foot(p.kind, p.rot);
      const ox = Math.min(x1, p.x + pf.w / 2) - Math.max(x0, p.x - pf.w / 2);
      const oz = Math.min(z1, p.z + pf.d / 2) - Math.max(z0, p.z - pf.d / 2);
      if (ox > 1e-9 && oz > 1e-9) return { ok: false, why: 'overlaps ' + p.kind };
    }
    return { ok: true };
  }
  const placedOf = kind => H.pieces.filter(p => p.kind === kind).length;
  const inStock = kind => (H.owned[kind] || 0) - placedOf(kind);

  // Buy one piece into storage. pay(price) must take the coin and return true.
  function buy(kind, pay) {
    if (!KINDS[kind]) return { ok: false, why: 'no such piece' };
    if (typeof pay !== 'function' || !pay(KINDS[kind].price)) return { ok: false, why: 'not enough coin' };
    H.owned[kind] = (H.owned[kind] || 0) + 1;
    return { ok: true, price: KINDS[kind].price };
  }
  // Put a piece from storage into the room at a snapped point.
  function place(kind, x, z, rot) {
    if (!KINDS[kind]) return { ok: false, why: 'no such piece' };
    if (inStock(kind) <= 0) return { ok: false, why: 'none in storage' };
    rot = ((+rot || 0) % 4 + 4) % 4;
    x = snap(+x); z = snap(+z);
    const f = fits(kind, x, z, rot, null);
    if (!f.ok) return f;
    const id = H.nextId++;
    H.pieces.push({ id, kind, x, z, rot });
    return { ok: true, id };
  }
  function find(id) { return H.pieces.find(p => p.id === id) || null; }
  // Move a placed piece. Same checks as place, the piece itself does not count.
  function move(id, x, z, rot) {
    const p = find(id); if (!p) return { ok: false, why: 'no such piece' };
    rot = ((rot == null || isNaN(+rot) ? p.rot : +rot) % 4 + 4) % 4;
    x = snap(+x); z = snap(+z);
    const f = fits(p.kind, x, z, rot, id);
    if (!f.ok) return f;
    p.x = x; p.z = z; p.rot = rot;
    return { ok: true };
  }
  // Take a piece back into storage (it is not refunded: it stays yours).
  function pick(id) {
    const i = H.pieces.findIndex(p => p.id === id); if (i < 0) return { ok: false, why: 'no such piece' };
    H.pieces.splice(i, 1);
    return { ok: true };
  }
  // Next tier: grows the room, keeps every piece. pay(price) takes the coin.
  function upgrade(pay) {
    if (H.tier >= TIERS.length - 1) return { ok: false, why: 'already the top tier' };
    const next = TIERS[H.tier + 1];
    if (typeof pay !== 'function' || !pay(next.cost)) return { ok: false, why: 'not enough coin' };
    H.tier++;
    return { ok: true, tier: H.tier, name: next.name };
  }
  // Choose a home from the sites the player may use. Pieces that no longer fit are kept in storage.
  // Choosing a site keeps the room and every piece; the site only sets where the home stands.
  function choose(siteId, available) {
    if (!siteId || !Array.isArray(available) || !available.includes(siteId)) return { ok: false, why: 'site not available' };
    H.site = siteId;
    return { ok: true, site: siteId };
  }
  function chestKg(kgOf) { let w = 0; for (const id in H.chest) w += H.chest[id] * (kgOf(id) || 0); return w; }
  // Put items into the home chest up to its weight limit. Returns the number that went in.
  function stash(id, n, kgOf) {
    const k = kgOf(id); if (!(n > 0) || !(k > 0)) return 0;
    const room = Math.floor((TIERS[H.tier].chest - chestKg(kgOf)) / k + 1e-9);
    const put = Math.max(0, Math.min(Math.floor(n), room));
    if (put > 0) H.chest[id] = (H.chest[id] || 0) + put;
    return put;
  }
  // Take items out of the chest. Returns the number that came out.
  function fetch(id, n) {
    const have = H.chest[id] || 0; const take = Math.max(0, Math.min(Math.floor(n), have));
    if (take <= 0) return 0;
    if (take === have) delete H.chest[id]; else H.chest[id] = have - take;
    return take;
  }
  const chestCap = () => TIERS[H.tier].chest;
  // Carry limit for the player: the base (crafting's capacity) plus the perk effect. base comes from the caller.
  function carryCap(baseKg, perkKg) { return (+baseKg || 0) + (+perkKg || 0); }

  function save() {
    return { v: VER, tier: H.tier, site: H.site, owned: Object.assign({}, H.owned),
      pieces: H.pieces.map(p => ({ id: p.id, kind: p.kind, x: p.x, z: p.z, rot: p.rot })),
      chest: Object.assign({}, H.chest), nextId: H.nextId };
  }
  function load(d) {
    H = blank();
    if (!d || typeof d !== 'object') return false;
    const mig = migrate[+d.v || 0] || migrate[0];
    const x = mig(d);
    if (!x) return false;
    H.tier = Math.max(0, Math.min(TIERS.length - 1, Math.floor(+x.tier) || 0));
    H.site = typeof x.site === 'string' ? x.site : null;
    for (const k in (x.owned || {})) if (KINDS[k] && +x.owned[k] > 0) H.owned[k] = Math.floor(+x.owned[k]);
    for (const k in (x.chest || {})) if (+x.chest[k] > 0) H.chest[k] = Math.floor(+x.chest[k]);
    let maxId = 0;
    for (const p of (x.pieces || [])) {
      if (!p || !KINDS[p.kind] || !Number.isFinite(+p.id) || !Number.isFinite(+p.x) || !Number.isFinite(+p.z)) continue;
      const rot = ((Math.floor(+p.rot) || 0) % 4 + 4) % 4;
      const id = Math.floor(+p.id);
      maxId = Math.max(maxId, id);
      if (H.pieces.some(q => q.id === id)) continue;
      const f = fits(p.kind, +p.x, +p.z, rot, null);
      // owned already counts every piece, placed or not, so a piece that no longer fits just stays in storage
      if (f.ok) H.pieces.push({ id, kind: p.kind, x: snap(+p.x), z: snap(+p.z), rot });
    }
    H.nextId = Math.max(maxId + 1, Math.floor(+x.nextId) || 1);
    return true;
  }
  const migrate = {
    0: () => ({ tier: 0, site: null, owned: {}, pieces: [], chest: {}, nextId: 1 }),
    1: d => d
  };
  function reset() { H = blank(); }

  const API = { VER, TIERS, KINDS, SNAP, snap, room, foot, fits, buy, place, move, pick, find, upgrade, choose,
    stash, fetch, chestKg, chestCap, carryCap, inStock, placedOf, save, load, migrate, reset,
    get state() { return H; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.HOME = API;
})(typeof window !== 'undefined' ? window : globalThis);
