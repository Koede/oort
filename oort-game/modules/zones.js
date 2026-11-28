// Zones, plots and the map picker (Forest, 27 Nov 2026): the player marks zones and the builders choose the plot inside them.
// Pure and node-testable: no Three.js, no DOM (drawPicker takes any 2D-like context), no unseeded randomness, no day numbers.
// Under node it is module.exports; in the game closure it declares `const ZONES`.
//
// What it does (see zones.ADOPT.md):
//   - Zones: rectangles the player marks on the map, each with a kind (housing, trade, craft, civic, farm, any).
//   - Plots: spots inside a zone, laid out from the world seed and a stable id, so a save reloads the same plots.
//   - Sites: a builder scores the open plots for a building kind. Zone kind counts, neighbours pull softly
//     (a baker by the mill, a tannery away from houses), the player's stake adds a little, and variety by district adds a little.
//     Nothing is a hard rule: a bad site is only a worse score, never a refusal.
//   - Orders: a build order can be cancelled for free until the first material is used. After that it is refused.
//   - Map picker: world <-> screen maths, grid snapping and a stake check that replaces the fixed 40 m compass offsets.
//   - Variety: a skyline score that rewards a mix of districts, so the town does not turn into one colour.
// Every number is a tuning guess (TG). Units are metres. Saved state is JSON-safe.
const ZONES = (() => {
  'use strict';
  const VERSION = 1;
  const KINDS = ['any', 'housing', 'trade', 'craft', 'civic', 'farm'];
  const DISTRICTS = ['stone', 'whitewash', 'timber'];
  // Soft neighbour preferences. w > 0 attracts, w < 0 repels. L is the falloff length in metres (TG).
  const PREF = {
    baker: [{ near: 'mill', w: 1.2, L: 30 }],
    mason: [{ near: 'quarry', w: 1.0, L: 40 }],
    smith: [{ near: 'charcoal', w: 0.6, L: 25 }, { near: 'house', w: -0.8, L: 12 }],
    tannery: [{ near: 'house', w: -1.5, L: 25 }],
    house: [{ near: 'baker', w: 0.3, L: 20 }],
    inn: [{ near: 'house', w: 0.4, L: 30 }]
  };
  const PREF_REACH = 60; // neighbours further than this are ignored (TG)
  const ORDER_STATES = ['queued', 'materials', 'building', 'done', 'cancelled'];

  // ---------- seeded integer hash (every draw comes from here) ----------
  function hsh(seed, a, b) {
    let h = (seed | 0) ^ Math.imul((a | 0) + 0x7F4A7C15, 0x9E3779B1) ^ Math.imul((b | 0) + 0x632BE5AB, 0x85EBCA77);
    h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D);
    h = Math.imul(h ^ (h >>> 12), 0x297A2D39);
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  // a stream of numbers in [0,1) for one purpose; same seed and stream give the same sequence
  function stream(seed, streamId) {
    let i = 0;
    return () => hsh(seed, streamId, i++);
  }
  // stable small integer from a string id (FNV-1a), so plots and orders key on ids, not array positions
  function idNum(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h | 0;
  }

  // ---------- zones and plots ----------
  // zone: {id, kind, x0, z0, x1, z1} with x0<x1, z0<z1. Returns a new zone object (no mutation).
  function makeZone(id, kind, x0, z0, x1, z1) {
    if (KINDS.indexOf(kind) < 0) kind = 'any';
    return { id: String(id), kind, x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) };
  }
  // polygon zone: pts = [[x,z], ...] (3 or more). Bounding box is kept in x0..z1 so layout and drawing stay simple.
  function makeZonePoly(id, kind, pts) {
    if (!Array.isArray(pts) || pts.length < 3) return null;
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
    const z = makeZone(id, kind, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
    z.poly = pts.map(p => [round2(p[0]), round2(p[1])]);
    return z;
  }
  function pointInPoly(poly, x, z) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  }
  function inZone(zone, x, z) {
    if (zone.poly) return pointInPoly(zone.poly, x, z);
    return x >= zone.x0 && x <= zone.x1 && z >= zone.z0 && z <= zone.z1;
  }
  // Lay out up to `want` plots in a zone. `ground(x,z)` (optional) returns false where the core cannot build.
  // Plots keep at least 2*rad + gap apart. Deterministic for (seed, zone.id, want).
  function layoutPlots(zone, seed, want, opts) {
    opts = opts || {};
    const rad = opts.rad || 5, gap = opts.gap == null ? 2 : opts.gap, ground = opts.ground || (() => true);
    const rnd = stream(seed, idNum('zone:' + zone.id));
    const out = [];
    const tries = Math.max(20, want * 40);
    const m = rad + 1;
    for (let t = 0; t < tries && out.length < want; t++) {
      const x = zone.x0 + m + rnd() * Math.max(0, zone.x1 - zone.x0 - 2 * m);
      const z = zone.z0 + m + rnd() * Math.max(0, zone.z1 - zone.z0 - 2 * m);
      if (!inZone(zone, x, z) || !ground(x, z)) continue;
      if (out.some(p => Math.hypot(p.x - x, p.z - z) < 2 * rad + gap)) continue;
      out.push({ id: zone.id + '.' + out.length, zone: zone.id, kind: zone.kind, x: round2(x), z: round2(z), rot: round2(rnd() * Math.PI * 2), rad, state: 'open' });
    }
    return out;
  }
  function round2(v) { return Math.round(v * 100) / 100; }

  // ---------- neighbour pull ----------
  // Pull of building kind `a` on a site, from one built neighbour of kind `b` at distance d. Signed: + helps, - hurts.
  function pairPull(a, b, d) {
    let w = 0, L = 0;
    for (const p of PREF[a] || []) if (p.near === b) { w += p.w; L = Math.max(L, p.L); }
    for (const p of PREF[b] || []) if (p.near === a) { w += p.w; L = Math.max(L, p.L); }
    if (!w || d > PREF_REACH) return 0;
    return w * Math.exp(-d / (L || 25));
  }
  function neighbourScore(kind, x, z, built) {
    let s = 0;
    for (const b of built) {
      if (!b || !b.kind) continue;
      const d = Math.hypot(b.x - x, b.z - z);
      s += pairPull(kind, b.kind, d);
    }
    return s;
  }

  // ---------- districts and variety ----------
  // counts: {stone, whitewash, timber} numbers of finished buildings. Returns 0..1 (1 = an even mix).
  function varietyScore(counts) {
    const vals = DISTRICTS.map(d => Math.max(0, (counts && counts[d]) || 0));
    const total = vals.reduce((a, b) => a + b, 0);
    if (total <= 0) return 0;
    let H = 0;
    for (const v of vals) if (v > 0) { const p = v / total; H -= p * Math.log(p); }
    return H / Math.log(DISTRICTS.length);
  }
  // A small bonus for putting a new building in the district that is least represented (0..0.6, TG).
  function varietyBonus(counts, district) {
    if (DISTRICTS.indexOf(district) < 0) return 0;
    const vals = DISTRICTS.map(d => Math.max(0, (counts && counts[d]) || 0));
    const total = vals.reduce((a, b) => a + b, 0);
    if (total <= 0) return 0.3;
    const share = vals[DISTRICTS.indexOf(district)] / total;
    return Math.max(-0.3, Math.min(0.3, 0.9 * (1 / 3 - share)));
  }

  // ---------- site choice ----------
  // plots: all plots. built: finished or building buildings {kind,x,z}. opts: {counts, stakeBonus(x,z), district}.
  // Returns the best open plot for `kind`, or null. Ties are broken by the seed, never by unseeded randomness.
  function chooseSite(kind, plots, built, seed, opts) {
    opts = opts || {};
    let best = null, bs = -Infinity;
    for (const p of plots) {
      if (p.state !== 'open') continue;
      // a plot in a zone of the wrong kind is skipped unless opts.loose; a zone of kind 'any' always fits
      const fits = p.kind === 'any' || p.kind === kindZone(kind) || p.kind === kind;
      if (!fits && !opts.loose) continue;
      let s = fits ? 1 : -1;
      s += neighbourScore(kind, p.x, p.z, built);
      if (opts.stakeBonus) s += opts.stakeBonus(p.x, p.z);
      if (opts.district) s += varietyBonus(opts.counts, opts.district);
      s += hsh(seed, idNum(p.id), 7) * 0.01;
      if (s > bs) { bs = s; best = p; }
    }
    return best;
  }
  // which zone kind a building kind wants
  function kindZone(kind) {
    if (kind === 'baker' || kind === 'smith' || kind === 'tannery' || kind === 'mason') return 'craft';
    if (kind === 'house') return 'housing';
    if (kind === 'inn') return 'trade';
    if (kind === 'temple' || kind === 'court') return 'civic';
    if (kind === 'farm' || kind === 'mill') return 'farm';
    return 'any';
  }

  // ---------- build orders ----------
  // An order: {id, kind, plot, state, used}. `used` counts material units already taken out of stores.
  function newOrder(id, kind, plotId) {
    return { id: String(id), kind, plot: plotId, state: 'queued', used: 0, spent: { bricks: 0, planks: 0, other: 0 } };
  }
  // Refund rates on cancel after materials are used: the same as demolish (70% bricks, 90% planks). Other stock: 0 (TG).
  const CANCEL_REFUND = { bricks: 0.7, planks: 0.9, other: 0 };
  // Cancel is free while nothing is used. After materials are used it refunds at CANCEL_REFUND and frees the plot.
  function cancelOrder(order, plots) {
    if (!order || order.state === 'done' || order.state === 'cancelled') return { ok: false, reason: 'nothing to cancel' };
    const spent = order.spent || {};
    const refund = {};
    for (const k of Object.keys(CANCEL_REFUND)) refund[k] = Math.floor((spent[k] || 0) * CANCEL_REFUND[k]);
    order.state = 'cancelled';
    const p = plots && plots.find(q => q.id === order.plot);
    if (p && p.state !== 'open') p.state = 'open';
    return { ok: true, refund, refunded: order.used > 0 };
  }
  // Use materials for an order (the core calls this as stock leaves the store). Moves queued -> materials.
  // mat is 'bricks', 'planks' or 'other' (default), so the refund can use the right rate.
  function useMaterials(order, units, mat) {
    if (!order || order.state === 'cancelled' || order.state === 'done') return false;
    const n = Math.max(0, units | 0);
    const k = CANCEL_REFUND[mat] !== undefined ? mat : 'other';
    order.spent = order.spent || { bricks: 0, planks: 0, other: 0 };
    order.spent[k] = (order.spent[k] || 0) + n;
    order.used += n;
    if (order.state === 'queued') order.state = 'materials';
    return true;
  }

  // ---------- map picker ----------
  // view: {cx, cz, scale} where scale is pixels per metre. Screen y grows southwards, so north (small z) is at the top.
  function worldToPx(view, x, z, W, H) {
    return { px: W / 2 + (x - view.cx) * view.scale, py: H / 2 + (z - view.cz) * view.scale };
  }
  function pxToWorld(view, px, py, W, H) {
    return { x: view.cx + (px - W / 2) / view.scale, z: view.cz + (py - H / 2) / view.scale };
  }
  function snap(x, z, g) {
    g = g || 2;
    return { x: Math.round(x / g) * g, z: Math.round(z / g) * g };
  }
  // A stake may stand on open, buildable ground. env: {inLand(x,z), slope(x,z), solid(x,z), steepMax}
  function checkStake(x, z, env) {
    if (!env.inLand(x, z)) return { ok: false, reason: 'edge' };
    if (env.solid(x, z)) return { ok: false, reason: 'built' };
    const g = env.slope(x, z);
    if (g > (env.steepMax || 2.6)) return { ok: false, reason: 'steep' };
    return { ok: true, reason: 'ok' };
  }
  // Draw the picker onto any 2D-like context (fillRect, beginPath, arc, fill, stroke, fillText, save, restore).
  // items: {zones: [...], plots: [...], stake: {x,z}|null, cursor: {x,z}|null}
  function drawPicker(ctx, view, W, H, items) {
    ctx.fillStyle = '#efe6d2'; ctx.fillRect(0, 0, W, H);
    const colour = { any: 'rgba(120,110,90,.18)', housing: 'rgba(200,150,90,.22)', trade: 'rgba(90,140,180,.22)', craft: 'rgba(170,110,60,.22)', civic: 'rgba(120,90,160,.22)', farm: 'rgba(100,150,80,.22)' };
    for (const z of items.zones || []) {
      const a = worldToPx(view, z.x0, z.z0, W, H), b = worldToPx(view, z.x1, z.z1, W, H);
      ctx.fillStyle = colour[z.kind] || colour.any;
      ctx.fillRect(a.px, a.py, b.px - a.px, b.py - a.py);
    }
    for (const z of items.zones || []) {
      if (!z.poly) continue;
      ctx.beginPath();
      z.poly.forEach((p, i) => { const q = worldToPx(view, p[0], p[1], W, H); if (i) ctx.lineTo(q.px, q.py); else ctx.moveTo(q.px, q.py); });
      ctx.closePath(); ctx.strokeStyle = '#7a6444'; ctx.stroke();
    }
    if (items.draft && items.draft.length) {
      ctx.beginPath();
      items.draft.forEach((p, i) => { const q = worldToPx(view, p[0], p[1], W, H); if (i) ctx.lineTo(q.px, q.py); else ctx.moveTo(q.px, q.py); });
      ctx.strokeStyle = '#3346A8'; ctx.stroke();
    }
    ctx.fillStyle = '#5a4a32';
    for (const p of items.plots || []) {
      const q = worldToPx(view, p.x, p.z, W, H);
      ctx.beginPath(); ctx.arc(q.px, q.py, Math.max(2, p.rad * view.scale * 0.5), 0, Math.PI * 2); ctx.fill();
    }
    if (items.stake) {
      const s = worldToPx(view, items.stake.x, items.stake.z, W, H);
      ctx.beginPath(); ctx.arc(s.px, s.py, 5, 0, Math.PI * 2); ctx.fillStyle = '#3346A8'; ctx.fill();
    }
    if (items.cursor) {
      const c = worldToPx(view, items.cursor.x, items.cursor.z, W, H);
      ctx.beginPath(); ctx.arc(c.px, c.py, 7, 0, Math.PI * 2); ctx.strokeStyle = '#8A6A47'; ctx.stroke();
    }
  }

  // Skyline variety, as one line for a stat tile: "Mix 83%: stone 4, whitewash 3, timber 2".
  function skylineLine(counts) {
    const parts = DISTRICTS.map(d => d + ' ' + ((counts && counts[d]) || 0));
    return 'Mix ' + Math.round(varietyScore(counts) * 100) + '%: ' + parts.join(', ');
  }

  // ---------- save ----------
  // state: {zones, plots, orders, stake}. Returns a JSON-safe section.
  function save(state) {
    return {
      v: VERSION,
      zones: (state.zones || []).map(z => ({ ...z })),
      plots: (state.plots || []).map(p => ({ ...p })),
      orders: (state.orders || []).map(o => ({ ...o })),
      stake: state.stake ? { x: state.stake.x, z: state.stake.z } : null
    };
  }
  // Accepts a missing section, a v1 section, or the older steer section {s:{x,z}, st, n}. Never throws.
  function migrate(sec) {
    const empty = { zones: [], plots: [], orders: [], stake: null };
    if (!sec || typeof sec !== 'object') return empty;
    if (sec.v === VERSION) return { zones: sec.zones || [], plots: sec.plots || [], orders: sec.orders || [], stake: sec.stake || null };
    if (sec.s && typeof sec.s.x === 'number') return { ...empty, stake: { x: sec.s.x, z: sec.s.z } };
    return empty;
  }

  return {
    VERSION, KINDS, DISTRICTS, PREF, ORDER_STATES,
    hsh, stream, idNum,
    makeZone, makeZonePoly, pointInPoly, inZone, layoutPlots, skylineLine,
    pairPull, neighbourScore, varietyScore, varietyBonus, chooseSite, kindZone,
    newOrder, cancelOrder, useMaterials,
    worldToPx, pxToWorld, snap, checkStake, drawPicker,
    save, migrate
  };
})();
if (typeof module !== 'undefined') module.exports = ZONES;
