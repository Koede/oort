// Frame-time budgets and the F3 overlay (ENGINE.md sections 5 and 7).
// perf.begin/end (or perf.time) measure named sections; values are smoothed and
// compared against BUDGET. sample(renderer) reads draw calls and triangles.

export const BUDGET = {
  frame: 16.7, sim: 2.0, jobs: 1.5, crowd: 1.5, chunks: 1.5, upload: 0.5, hud: 0.3,
  calls: 400, tris: 2.5e6, callsLow: 150, trisLow: 3e5,
};

export function createPerf({ now = () => performance.now(), doc = typeof document !== 'undefined' ? document : null } = {}) {
  const stat = new Map();   // name -> { ms (smoothed), last, open, n }
  let frameT0 = 0, frameMs = 0, worst = 0, overlayEl = null, shown = false, refreshT = 0;
  const r = { calls: 0, tris: 0, geos: 0, tex: 0, progs: 0 };
  const fpsHist = new Float32Array(120); let fpsI = 0;

  const get = n => { let s = stat.get(n); if (!s) { s = { ms: 0, last: 0, open: 0, acc: 0 }; stat.set(n, s); } return s; };
  const p = {
    BUDGET, tier: 'high',
    begin(n) { get(n).open = now(); },
    end(n) { const s = get(n); s.acc += now() - s.open; },
    time(n, fn) { p.begin(n); try { return fn(); } finally { p.end(n); } },
    // Call at the very start of each frame: closes the previous frame's sums.
    frame() {
      const t = now();
      if (frameT0) { frameMs = t - frameT0; fpsHist[fpsI++ % fpsHist.length] = frameMs; worst = Math.max(worst * 0.995, frameMs); }
      frameT0 = t;
      for (const s of stat.values()) { s.last = s.acc; s.ms += (s.acc - s.ms) * 0.1; s.acc = 0; }
    },
    sample(renderer) {
      if (!renderer || !renderer.info) return;
      const i = renderer.info;
      r.calls = i.render.calls; r.tris = i.render.triangles;
      r.geos = i.memory.geometries; r.tex = i.memory.textures; r.progs = i.programs ? i.programs.length : 0;
    },
    get render() { return r; },
    get frameMs() { return frameMs; },
    // Median frame time over the last 120 frames, used to pick a quality tier.
    median() { const a = Array.from(fpsHist).filter(Boolean).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; },
    pickTier() {
      const m = p.median();
      p.tier = !m ? p.tier : m > 28 ? 'low' : m > 19 ? 'mid' : 'high';
      return p.tier;
    },
    report() {
      const out = {};
      for (const [k, s] of stat) out[k] = +s.ms.toFixed(3);
      return { frameMs: +frameMs.toFixed(2), worstMs: +worst.toFixed(2), ...r, sections: out };
    },
    overlay(on = !shown) {
      shown = on;
      if (!doc) return;
      if (!overlayEl) {
        overlayEl = doc.createElement('pre');
        overlayEl.style.cssText = 'position:fixed;right:8px;top:58px;z-index:99;margin:0;padding:6px 8px;font:11px/1.35 ui-monospace,monospace;color:#e8e4d8;background:rgba(10,12,20,.78);border-radius:6px;pointer-events:none;white-space:pre';
        doc.body.appendChild(overlayEl);
      }
      overlayEl.hidden = !on;
    },
    // Call once per frame after rendering; redraws the overlay 4 times a second.
    draw(dt) {
      if (!shown || !overlayEl || (refreshT -= dt) > 0) return;
      refreshT = 0.25;
      const low = p.tier === 'low';
      const flag = (v, b) => v > b ? ' !' : '';
      const lines = [
        `frame ${frameMs.toFixed(1)} ms  worst ${worst.toFixed(1)}  tier ${p.tier}`,
        `calls ${r.calls}${flag(r.calls, low ? BUDGET.callsLow : BUDGET.calls)}  tris ${(r.tris / 1e3).toFixed(0)}k${flag(r.tris, low ? BUDGET.trisLow : BUDGET.tris)}`,
        `geos ${r.geos}  tex ${r.tex}  progs ${r.progs}`,
      ];
      const rows = [...stat].sort((a, b) => b[1].ms - a[1].ms).slice(0, 12);
      for (const [k, s] of rows) {
        const key = k.split(':')[0], b = BUDGET[key];
        lines.push(`${k.padEnd(22).slice(0, 22)} ${s.ms.toFixed(2).padStart(6)} ms${b && s.ms > b ? ' !' : ''}`);
      }
      overlayEl.textContent = lines.join('\n');
    },
  };
  return p;
}
