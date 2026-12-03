// dock.js: Tidewrack boardwalks form one connected dock network, and it grows by need (3 Dec 2026).
// (1) The bay: a short deck that closes the 2.6 m water gap between the Quay pad and the east boardwalk, so the z 13 lane runs
//     unbroken west stub, pad, east stub (the pier root already meets the pad's south edge).
// (2) Need-driven growth: when the shore plots are full and people are still waiting for a bed (overflow gap, or shanty pressure),
//     one dawn adds ONE boardwalk segment (4.4 m, two plots) onto the current outer end of the east or west stub, so every new
//     piece is attached to a finished piece and shacks only ever stand on deck. Cap 3 segments a side; after that the piers
//     (pierhomes.js) take the overflow. Shore plots always fill first.
// Procedural, no Math.random (seeded via twR when present). Everything lives in the factory; the game gets one global: __DK.
// Test: node modules/dock.test.js
const DKmake = function (env) {
  const cfg = { on: true, lane: 13, w: 1.6, deckY: -10.4, bay: { x0: 9.6, x1: 12.8 }, end: { E: 31, W: -30 }, step: 4.4, maxExt: 3,
    rows: [11.2, 15.4], needPressure: .6 };
  const S = { ext: { E: 0, W: 0 }, bay: 0, built: [], seq: 0 };
  const sh = () => env.SHANTY(), plots = () => env.TW_PLOTS(), G = () => env.twG();
  const endOf = side => side === 'E' ? cfg.end.E + S.ext.E * cfg.step : cfg.end.W - S.ext.W * cfg.step;
  // the next segment on a side: deck rect, plus two plots (rows alternate along the lane, like the 18 original plots)
  function nextSeg(side) {
    const e = endOf(side), x0 = side === 'E' ? e : e - cfg.step, x1 = side === 'E' ? e + cfg.step : e,
      z0 = cfg.lane - cfg.w / 2, z1 = cfg.lane + cfg.w / 2, n = S.ext[side], pl = [];
    for (let i = 0; i < 2; i++) {
      const dx = side === 'E' ? 1.1 + i * 2.2 : cfg.step - 1.1 - i * 2.2, k = n * 2 + i;
      pl.push({ id: (side === 'E' ? 'EX' : 'WX') + k, x: Math.round((x0 + dx) * 100) / 100, z: cfg.rows[(k + (side === 'E' ? 0 : 1)) % 2], side: side === 'E' ? 1 : -1, row: (k + (side === 'E' ? 0 : 1)) % 2 });
    }
    return { side, x0, x1, z0, z1, plots: pl };
  }
  function deckBoxes(x0, x1, tag) {                                       // same look as shantytown.js twBoardwalk, one bay at a time
    const g = G(), c = cfg, mx = (x0 + x1) / 2, B = env.twBox, y = c.deckY;
    B(g, mx, y - .1, c.lane, x1 - x0, .12, c.w, 0x6a5640);
    for (let x = x0 + .2; x < x1; x += .9) B(g, x, y - .02, c.lane, .08, .02, c.w + .02, 0x4a3a28);
    for (const x of [x0 + .3, x1 - .3]) for (const dz of [-.55, .55]) B(g, x, y - 1.5, c.lane + dz, .14, 2.8, .14, 0x3b2f26);
    B(g, mx, y + .55, c.lane - c.w / 2 + .03, x1 - x0, .06, .06, 0x3b2f26);
    B(g, mx, y + .55, c.lane + c.w / 2 - .03, x1 - x0, .06, .06, 0x3b2f26);
    if (env.lamp) env.lamp(g, mx, y + 1.1, c.lane + c.w / 2 - .1);
    env.twFlush(g);
  }
  function buildBay() { if (S.bay || !G()) return false; deckBoxes(cfg.bay.x0, cfg.bay.x1); S.bay = 1; return true }
  function buildAll() { buildBay(); if (G()) for (const b of S.built) if (!b.drawn) { deckBoxes(b.x0, b.x1); b.drawn = 1 } }
  function applySeg(seg, mesh) {
    const b = { side: seg.side, x0: seg.x0, x1: seg.x1, drawn: 0 };
    S.ext[seg.side]++; S.built.push(b);
    for (const p of seg.plots) plots().push(p);
    if (mesh && G()) { deckBoxes(seg.x0, seg.x1); b.drawn = 1 }
    return seg;
  }
  // need: people waiting for a bed (overflow gap) or strong shanty pressure; shore plots must all be taken first
  function need(out) {
    const ov = env.OV && env.OV(); let gap = 0;
    if (ov) gap = Math.max(0, ov.want - ov.room - (ov.rising ? ov.rising() : 0));
    return gap > 0 || (out && out.P >= cfg.needPressure);
  }
  function side() {
    if (S.ext.E !== S.ext.W) return S.ext.E < S.ext.W ? 'E' : 'W';
    const r = env.rng ? env.rng('dock.side.' + S.seq)() : .25; return r < .5 ? 'E' : 'W';
  }
  // called after the shanty dawn roll. Returns the segment added, or null.
  function dawn(out) {
    if (!cfg.on || !G()) return null;
    if (out && out.raid) return null;
    const s = sh(); if (!s || s.freePlots().length) return null;             // shore plots first
    if (s.ctx && s.ctx.quay === 0) return null;
    if (!need(out)) return null;
    const sd = side(); if (S.ext[sd] >= cfg.maxExt) { const o = sd === 'E' ? 'W' : 'E'; if (S.ext[o] >= cfg.maxExt) return null; S.seq++; return grow(o) }
    S.seq++; return grow(sd);
  }
  function grow(sd) { const seg = nextSeg(sd); applySeg(seg, true); if (env.log) env.log('The Tidewrack boardwalk is extended along the ' + (sd === 'E' ? 'east' : 'west') + ' shore.'); if (env.post) env.post('dock.grown', { side: sd, x0: seg.x0, x1: seg.x1 }); return seg }
  const save = () => ({ v: 1, E: S.ext.E, W: S.ext.W, order: S.built.map(b => b.side).join('') });
  function load(d) {                                                          // rebuild extension decks and plots before shacks are placed
    if (!d) return;
    const lim = { E: Math.min(cfg.maxExt, d.E | 0), W: Math.min(cfg.maxExt, d.W | 0) };
    for (const sd of String(d.order || '')) if (S.ext[sd] < lim[sd]) applySeg(nextSeg(sd), true);   // same order as it grew, so plot order matches
    for (const sd of ['E', 'W']) while (S.ext[sd] < lim[sd]) applySeg(nextSeg(sd), true)
  }
  function reset() { S.ext.E = S.ext.W = 0; S.built.length = 0; S.seq = 0 }
  // all decks as rects (for tests and collision): pad and pier root come from the caller
  function decks() {
    const z0 = cfg.lane - cfg.w / 2, z1 = cfg.lane + cfg.w / 2, o = [{ n: 'westStub', x0: -30, x1: -8, z0, z1 }, { n: 'eastStub', x0: 12.6, x1: 31, z0, z1 }, { n: 'bay', x0: cfg.bay.x0, x1: cfg.bay.x1, z0, z1 }];
    for (const b of S.built) o.push({ n: b.side + 'Ext' + b.x0, x0: b.x0, x1: b.x1, z0, z1 }); return o;
  }
  return { cfg, S, nextSeg, buildBay, buildAll, applySeg, need, side, dawn, grow, save, load, reset, decks, endOf };
};
if (typeof module !== 'undefined') module.exports = DKmake;
