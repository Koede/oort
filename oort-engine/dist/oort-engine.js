/* Kingdom of Oort engine 0.3.0, built 2026-11-26. Source: oort-engine/src. Do not edit. */
(() => {
  // src/core/rng.js
  var hash32 = (str, seed) => {
    let h = 2166136261 ^ seed;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h ^= h >>> 16;
    h = Math.imul(h, 2246822507);
    h ^= h >>> 13;
    h = Math.imul(h, 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
  function stream(state) {
    let s = state | 0;
    const next = () => {
      s = s + 1831565813 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    next.int = (n) => Math.floor(next() * n);
    next.range = (a, b) => a + (b - a) * next();
    next.pick = (arr) => arr[Math.floor(next() * arr.length)];
    next.getState = () => s >>> 0;
    next.setState = (v) => {
      s = v | 0;
    };
    return next;
  }
  function createRng(worldSeed = 20261126) {
    const streams = /* @__PURE__ */ new Map();
    const rng = (name) => {
      let r = streams.get(name);
      if (!r) {
        r = stream(hash32(String(name), worldSeed >>> 0));
        streams.set(name, r);
      }
      return r;
    };
    rng.int = (name, n) => rng(name).int(n);
    rng.legacy = (seed = 20261126) => rng.adopt("legacy", seed);
    rng.adopt = (name, state) => {
      const r = stream(state);
      streams.set(name, r);
      return r;
    };
    rng.seed = worldSeed >>> 0;
    rng.save = () => {
      const out = {};
      for (const k of [...streams.keys()].sort()) out[k] = streams.get(k).getState();
      return { seed: worldSeed >>> 0, streams: out };
    };
    rng.load = (data) => {
      for (const [k, v] of Object.entries(data.streams || {})) {
        const r = streams.get(k);
        if (r) r.setState(v);
        else rng.adopt(k, v);
      }
    };
    return rng;
  }

  // src/core/events.js
  function createEvents({ onError } = {}) {
    const subs = /* @__PURE__ */ new Map();
    let queue = [], flushing = false;
    const deliver = (type, payload) => {
      const list = subs.get(type);
      if (list) for (const fn of list.slice()) {
        try {
          fn(payload, type);
        } catch (e) {
          if (onError) onError(e, type);
          else throw e;
        }
      }
      const any = subs.get("*");
      if (any) for (const fn of any.slice()) fn(payload, type);
    };
    return {
      sub(type, fn) {
        if (!subs.has(type)) subs.set(type, []);
        subs.get(type).push(fn);
        return () => {
          const l = subs.get(type);
          const i = l ? l.indexOf(fn) : -1;
          if (i >= 0) l.splice(i, 1);
        };
      },
      emit: deliver,
      post(type, payload) {
        queue.push(type, payload);
      },
      flush() {
        if (flushing) return;
        flushing = true;
        try {
          while (queue.length) {
            const q = queue;
            queue = [];
            for (let i = 0; i < q.length; i += 2) deliver(q[i], q[i + 1]);
          }
        } finally {
          flushing = false;
        }
      },
      pending: () => queue.length / 2
    };
  }

  // src/core/scheduler.js
  var PHASES = ["pre", "dawn", "hour", "tick", "season", "frame"];
  function createScheduler({ perf, now = () => performance.now() } = {}) {
    const lists = Object.fromEntries(PHASES.map((p) => [p, []]));
    let seq = 0;
    const jobs = [];
    function on(phase, name, fn, opts = {}) {
      var _a;
      if (!lists[phase]) throw new Error(`OORT.on: unknown phase "${phase}"`);
      if (typeof fn !== "function") throw new Error(`OORT.on: ${name} needs a function`);
      off(phase, name);
      lists[phase].push({ name, fn, order: (_a = opts.order) != null ? _a : 50, at: opts.at, seq: seq++ });
      lists[phase].sort((a, b) => a.order - b.order || a.seq - b.seq);
      return () => off(phase, name);
    }
    function off(phase, name) {
      const l = lists[phase];
      const i = l.findIndex((s) => s.name === name);
      if (i >= 0) l.splice(i, 1);
    }
    function run(phase, arg, ctx) {
      for (const s of lists[phase]) {
        if (s.at != null && s.at !== arg) continue;
        if (perf) perf.begin(phase + ":" + s.name);
        s.fn(arg, ctx);
        if (perf) perf.end(phase + ":" + s.name);
      }
    }
    function job(name, gen, { budgetMs = 1.5, priority = 0 } = {}) {
      const it = typeof gen === "function" ? gen() : gen;
      let done, fail;
      const promise = new Promise((res, rej) => {
        done = res;
        fail = rej;
      });
      jobs.push({ name, it, budgetMs, priority, done, fail });
      jobs.sort((a, b) => b.priority - a.priority);
      return promise;
    }
    function runJobs(totalMs = 1.5) {
      const t0 = now();
      while (jobs.length && now() - t0 < totalMs) {
        const j = jobs[0];
        const tj = now();
        try {
          let r;
          do {
            r = j.it.next();
          } while (!r.done && now() - tj < Math.min(j.budgetMs, totalMs));
          if (r.done) {
            jobs.shift();
            j.done(r.value);
          } else {
            jobs.push(jobs.shift());
          }
        } catch (e) {
          jobs.shift();
          j.fail(e);
        }
      }
      return now() - t0;
    }
    function drainJobs() {
      while (jobs.length) runJobs(1e9);
    }
    return { on, off, run, job, runJobs, drainJobs, list: (p) => lists[p].map((s) => s.name), jobCount: () => jobs.length };
  }

  // src/core/clock.js
  function createClock({
    scheduler,
    events,
    TICK = 0.1,
    DAY = 480,
    T0 = 0.655,
    dawnAt = 0,
    seasonDays = 21,
    maxSteps = 32,
    maxFrameDt = 0.25,
    guardRandom = false,
    warn = console.warn
  } = {}) {
    let base = T0, steps = 0, acc = 0, stepDt = TICK;
    let T = T0, inStep = false, randomWarned = false;
    const dayOf = (t) => Math.floor(t - dawnAt) + 1;
    const hourOf = (t) => Math.floor((t % 1 + 1) % 1 * 24);
    const c = {
      TICK,
      DAY,
      scale: 1,
      alpha: 0,
      maxSteps,
      guardRandom,
      paused: false,
      get T() {
        return T;
      },
      get day() {
        return dayOf(T);
      },
      get dayF() {
        return (T % 1 + 1) % 1;
      },
      get hour() {
        return hourOf(T);
      },
      get steps() {
        return steps;
      },
      get inStep() {
        return inStep;
      },
      get dt() {
        return stepDt;
      }
    };
    const ctx = { dt: TICK, T: 0, day: 0, dayF: 0, hour: 0, headless: false, coarse: false };
    function step(dt, headless) {
      const t0 = T;
      if (dt !== TICK) {
        base = T + dt / DAY;
        steps = 0;
        T = base;
      } else {
        steps++;
        T = base + steps * (TICK / DAY);
      }
      stepDt = dt;
      ctx.dt = dt;
      ctx.T = T;
      ctx.day = dayOf(T);
      ctx.dayF = c.dayF;
      ctx.hour = hourOf(T);
      ctx.headless = headless;
      ctx.coarse = dt !== TICK;
      inStep = true;
      let mr;
      if (c.guardRandom) {
        mr = Math.random;
        Math.random = guarded(mr);
      }
      try {
        scheduler.run("pre", dt, ctx);
        const d0 = dayOf(t0), d1 = dayOf(T);
        for (let d = d0 + 1; d <= d1; d++) {
          scheduler.run("dawn", d, ctx);
          if (events) events.emit("day.dawn", { day: d });
          if (seasonDays > 0 && (d - 1) % seasonDays === 0 && d > 1) scheduler.run("season", (d - 1) / seasonDays, ctx);
        }
        const h0 = Math.floor(t0 * 24), h1 = Math.floor(T * 24);
        for (let h = h0 + 1; h <= h1; h++) scheduler.run("hour", (h % 24 + 24) % 24, ctx);
        scheduler.run("tick", dt, ctx);
      } finally {
        if (mr) Math.random = mr;
        inStep = false;
      }
      if (events) events.flush();
    }
    function guarded(orig) {
      return function() {
        if (!randomWarned) {
          randomWarned = true;
          warn("[OORT] Math.random called inside a sim step; use OORT.rng(name). Stack:", new Error().stack);
        }
        return orig();
      };
    }
    c.advance = (realDt) => {
      if (c.paused) {
        c.alpha = 0;
        return 0;
      }
      acc += Math.min(Math.max(realDt, 0), maxFrameDt) * c.scale;
      let n = 0;
      while (acc >= TICK && n < c.maxSteps) {
        step(TICK, false);
        acc -= TICK;
        n++;
      }
      if (n === c.maxSteps && acc >= TICK) acc = 0;
      c.alpha = acc / TICK;
      return n;
    };
    c.run = (seconds, { step: dt = TICK } = {}) => {
      const n = Math.round(seconds / dt);
      for (let i = 0; i < n; i++) step(dt, true);
      return n;
    };
    c.runUntil = (pred, { step: dt = TICK, max = 1e6 } = {}) => {
      let n = 0;
      while (!pred(c) && n < max) {
        step(dt, true);
        n++;
      }
      return n;
    };
    c.runSliced = function* (seconds, { step: dt = TICK, perSlice = 200 } = {}) {
      const n = Math.round(seconds / dt);
      for (let i = 0; i < n; i++) {
        step(dt, true);
        if (i % perSlice === perSlice - 1) yield i + 1;
      }
      return n;
    };
    c.save = () => ({ v: 1, base, steps, TICK });
    c.load = (d) => {
      if (d.TICK === TICK) {
        base = d.base;
        steps = d.steps;
      } else {
        base = d.base + d.steps * (d.TICK / DAY);
        steps = 0;
      }
      T = base + steps * (TICK / DAY);
      acc = 0;
    };
    c.setT = (t) => {
      base = t;
      steps = 0;
      T = t;
      acc = 0;
    };
    return c;
  }

  // src/perf/perf.js
  var BUDGET = {
    frame: 16.7,
    sim: 2,
    jobs: 1.5,
    crowd: 1.5,
    chunks: 1.5,
    upload: 0.5,
    hud: 0.3,
    calls: 400,
    tris: 25e5,
    callsLow: 150,
    trisLow: 3e5
  };
  function createPerf({ now = () => performance.now(), doc = typeof document !== "undefined" ? document : null } = {}) {
    const stat = /* @__PURE__ */ new Map();
    let frameT0 = 0, frameMs = 0, worst = 0, overlayEl = null, shown = false, refreshT = 0;
    const r = { calls: 0, tris: 0, geos: 0, tex: 0, progs: 0 };
    const fpsHist = new Float32Array(120);
    let fpsI = 0;
    const get = (n) => {
      let s = stat.get(n);
      if (!s) {
        s = { ms: 0, last: 0, open: 0, acc: 0 };
        stat.set(n, s);
      }
      return s;
    };
    const p = {
      BUDGET,
      tier: "high",
      begin(n) {
        get(n).open = now();
      },
      end(n) {
        const s = get(n);
        s.acc += now() - s.open;
      },
      time(n, fn) {
        p.begin(n);
        try {
          return fn();
        } finally {
          p.end(n);
        }
      },
      // Call at the very start of each frame: closes the previous frame's sums.
      frame() {
        const t = now();
        if (frameT0) {
          frameMs = t - frameT0;
          fpsHist[fpsI++ % fpsHist.length] = frameMs;
          worst = Math.max(worst * 0.995, frameMs);
        }
        frameT0 = t;
        for (const s of stat.values()) {
          s.last = s.acc;
          s.ms += (s.acc - s.ms) * 0.1;
          s.acc = 0;
        }
      },
      sample(renderer) {
        if (!renderer || !renderer.info) return;
        const i = renderer.info;
        r.calls = i.render.calls;
        r.tris = i.render.triangles;
        r.geos = i.memory.geometries;
        r.tex = i.memory.textures;
        r.progs = i.programs ? i.programs.length : 0;
      },
      get render() {
        return r;
      },
      get frameMs() {
        return frameMs;
      },
      // Median frame time over the last 120 frames, used to pick a quality tier.
      median() {
        const a = Array.from(fpsHist).filter(Boolean).sort((x, y) => x - y);
        return a.length ? a[a.length >> 1] : 0;
      },
      pickTier() {
        const m = p.median();
        p.tier = !m ? p.tier : m > 28 ? "low" : m > 19 ? "mid" : "high";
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
          overlayEl = doc.createElement("pre");
          overlayEl.style.cssText = "position:fixed;right:8px;top:58px;z-index:99;margin:0;padding:6px 8px;font:11px/1.35 ui-monospace,monospace;color:#e8e4d8;background:rgba(10,12,20,.78);border-radius:6px;pointer-events:none;white-space:pre";
          doc.body.appendChild(overlayEl);
        }
        overlayEl.hidden = !on;
      },
      // Call once per frame after rendering; redraws the overlay 4 times a second.
      draw(dt) {
        if (!shown || !overlayEl || (refreshT -= dt) > 0) return;
        refreshT = 0.25;
        const low = p.tier === "low";
        const flag = (v, b) => v > b ? " !" : "";
        const lines = [
          `frame ${frameMs.toFixed(1)} ms  worst ${worst.toFixed(1)}  tier ${p.tier}`,
          `calls ${r.calls}${flag(r.calls, low ? BUDGET.callsLow : BUDGET.calls)}  tris ${(r.tris / 1e3).toFixed(0)}k${flag(r.tris, low ? BUDGET.trisLow : BUDGET.tris)}`,
          `geos ${r.geos}  tex ${r.tex}  progs ${r.progs}`
        ];
        const rows = [...stat].sort((a, b) => b[1].ms - a[1].ms).slice(0, 12);
        for (const [k, s] of rows) {
          const key = k.split(":")[0], b = BUDGET[key];
          lines.push(`${k.padEnd(22).slice(0, 22)} ${s.ms.toFixed(2).padStart(6)} ms${b && s.ms > b ? " !" : ""}`);
        }
        overlayEl.textContent = lines.join("\n");
      }
    };
    return p;
  }

  // src/core/hooks.js
  function createHooks() {
    const filters = /* @__PURE__ */ new Map(), handlers = /* @__PURE__ */ new Map();
    let seq = 0;
    const add = (table, point, name, fn, opts = {}) => {
      var _a;
      if (typeof fn !== "function") throw new Error(`OORT hook ${point}/${name} needs a function`);
      let l = table.get(point);
      if (!l) {
        l = [];
        table.set(point, l);
      }
      const i = l.findIndex((h) => h.name === name);
      if (i >= 0) l.splice(i, 1);
      l.push({ name, fn, order: (_a = opts.order) != null ? _a : 50, seq: seq++ });
      l.sort((a, b) => a.order - b.order || a.seq - b.seq);
      return () => {
        const j = l.findIndex((h) => h.fn === fn);
        if (j >= 0) l.splice(j, 1);
      };
    };
    return {
      filter: (point, name, fn, opts) => add(filters, point, name, fn, opts),
      handle: (point, name, fn, opts) => add(handlers, point, name, fn, opts),
      apply(point, value, a, b, c) {
        const l = filters.get(point);
        if (l) for (let i = 0; i < l.length; i++) value = l[i].fn(value, a, b, c);
        return value;
      },
      first(point, a, b, c) {
        const l = handlers.get(point);
        if (l) for (let i = 0; i < l.length; i++) {
          const r = l[i].fn(a, b, c);
          if (r !== void 0) return r;
        }
        return void 0;
      },
      // For the overlay and tests: what is registered where.
      list() {
        const out = {};
        for (const [p, l] of filters) out["filter:" + p] = l.map((h) => h.name);
        for (const [p, l] of handlers) out["handle:" + p] = l.map((h) => h.name);
        return out;
      }
    };
  }

  // src/save/codec.js
  var TA = { Float32Array, Float64Array, Int8Array, Int16Array, Int32Array, Uint8Array, Uint16Array, Uint32Array, Uint8ClampedArray };
  var SKIP = Symbol("skip");
  var isPlain = (o) => {
    const p = Object.getPrototypeOf(o);
    return p === Object.prototype || p === null;
  };
  var taName = (o) => {
    for (const k in TA) if (o instanceof TA[k]) return k;
    return null;
  };
  var b64enc = (u8) => {
    if (typeof Buffer !== "undefined") return Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength).toString("base64");
    let s = "";
    for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
    return btoa(s);
  };
  var b64dec = (s) => {
    if (typeof Buffer !== "undefined") {
      const b = Buffer.from(s, "base64");
      return new Uint8Array(b.buffer, b.byteOffset, b.length);
    }
    const bin = atob(s), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  };
  function createCodec({ maxDepth = 10 } = {}) {
    const tables = /* @__PURE__ */ new Map();
    let index = null;
    const stats = { skipped: /* @__PURE__ */ new Map() };
    function buildIndex() {
      index = /* @__PURE__ */ new Map();
      for (const [name, get] of tables) {
        const arr = get() || [];
        for (let i = 0; i < arr.length; i++) {
          const o = arr[i];
          if (o && typeof o === "object" && !index.has(o)) index.set(o, [name, i]);
        }
      }
    }
    const noteSkip = (path) => stats.skipped.set(path, (stats.skipped.get(path) || 0) + 1);
    function enc(v, depth, seen, path) {
      if (v === null || v === void 0) return v;
      const t = typeof v;
      if (t === "number") return Number.isFinite(v) ? v : { $n: String(v) };
      if (t === "string" || t === "boolean") return v;
      if (t === "bigint") return { $big: String(v) };
      if (t !== "object") return SKIP;
      const ref = index && index.get(v);
      if (ref && depth > 0) return { $r: ref };
      if (depth > maxDepth || seen.has(v)) {
        noteSkip(path);
        return SKIP;
      }
      const ta = taName(v);
      if (ta) return { $ta: ta, b: b64enc(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) };
      seen.add(v);
      try {
        if (Array.isArray(v)) {
          const out2 = new Array(v.length);
          for (let i = 0; i < v.length; i++) {
            const e = enc(v[i], depth + 1, seen, path + "[]");
            if (e === SKIP) {
              noteSkip(path);
              return SKIP;
            }
            out2[i] = e;
          }
          return out2;
        }
        if (v instanceof Set) {
          const out2 = [];
          for (const e of v) {
            const x = enc(e, depth + 1, seen, path + "{}");
            if (x === SKIP) {
              noteSkip(path);
              return SKIP;
            }
            out2.push(x);
          }
          return { $set: out2 };
        }
        if (v instanceof Map) {
          const out2 = [];
          for (const [k, e] of v) {
            const a = enc(k, depth + 1, seen, path), b = enc(e, depth + 1, seen, path);
            if (a === SKIP || b === SKIP) {
              noteSkip(path);
              return SKIP;
            }
            out2.push([a, b]);
          }
          return { $map: out2 };
        }
        if (!isPlain(v)) {
          noteSkip(path);
          return SKIP;
        }
        const out = {};
        for (const k of Object.keys(v)) {
          const e = enc(v[k], depth + 1, seen, path + "." + k);
          if (e === SKIP) {
            if (depth > 0 && v[k] && typeof v[k] === "object" && !isPlain(v[k]) && !Array.isArray(v[k]) && !taName(v[k])) {
              noteSkip(path);
              return SKIP;
            }
            continue;
          }
          if (e !== void 0) out[k] = e;
        }
        return out;
      } finally {
        seen.delete(v);
      }
    }
    function dec(d) {
      if (d === null || typeof d !== "object") return d;
      if (Array.isArray(d)) return d.map(dec);
      if (d.$r) {
        const get = tables.get(d.$r[0]);
        const arr = get && get();
        return arr ? arr[d.$r[1]] : void 0;
      }
      if (d.$ta) {
        const u8 = b64dec(d.b), C = TA[d.$ta];
        const copy = new Uint8Array(u8.length);
        copy.set(u8);
        return new C(copy.buffer);
      }
      if (d.$n) return Number(d.$n);
      if (d.$big) return BigInt(d.$big);
      if (d.$set) return new Set(d.$set.map(dec));
      if (d.$map) return new Map(d.$map.map(([k, v]) => [dec(k), dec(v)]));
      const out = {};
      for (const k of Object.keys(d)) out[k] = dec(d[k]);
      return out;
    }
    const isSpecial = (d) => d && typeof d === "object" && !Array.isArray(d) && (d.$r || d.$ta || d.$n || d.$big || d.$set || d.$map);
    function decodeInto(target, data, skip) {
      for (const k of Object.keys(data)) {
        if (skip && skip.includes(k)) continue;
        const d = data[k], cur = target[k];
        if (d && typeof d === "object" && !Array.isArray(d) && !isSpecial(d) && cur && typeof cur === "object" && isPlain(cur)) decodeInto(cur, d);
        else if (d && d.$ta && cur && taName(cur) === d.$ta && cur.length * cur.BYTES_PER_ELEMENT === b64dec(d.b).length) cur.set(dec(d));
        else if (d && d.$set && cur instanceof Set) {
          cur.clear();
          for (const e of dec(d)) cur.add(e);
        } else target[k] = dec(d);
      }
      return target;
    }
    return {
      table(name, get) {
        tables.set(name, get);
        index = null;
      },
      begin() {
        buildIndex();
        stats.skipped.clear();
      },
      end() {
        index = null;
      },
      // Encode one value. For an entity root (an agent, a lot) pass `exclude` keys; root-level
      // view keys are dropped quietly, nested view-bearing objects are dropped whole.
      encode(v, exclude) {
        if (!index) buildIndex();
        if (exclude && v && typeof v === "object" && isPlain(v)) {
          const out = {};
          for (const k of Object.keys(v)) {
            if (exclude.includes(k)) continue;
            const e2 = enc(v[k], 1, /* @__PURE__ */ new Set([v]), k);
            if (e2 !== SKIP && e2 !== void 0) out[k] = e2;
          }
          return out;
        }
        const e = enc(v, 0, /* @__PURE__ */ new Set(), "");
        return e === SKIP ? void 0 : e;
      },
      decode: dec,
      decodeInto,
      stats
    };
  }

  // src/save/save.js
  var FMT = 1;
  var KEY = "oort.save.";
  var memStore = () => {
    const m = /* @__PURE__ */ new Map();
    return { getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
  };
  var pickStore = () => {
    try {
      const s = globalThis.localStorage;
      const k = KEY + "probe";
      s.setItem(k, "1");
      s.removeItem(k);
      return s;
    } catch (e) {
      return memStore();
    }
  };
  async function gzip(str) {
    if (typeof CompressionStream === "undefined") return null;
    const s = new Blob([str]).stream().pipeThrough(new CompressionStream("gzip"));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function gunzip(u8) {
    const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"));
    return await new Response(s).text();
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }
  function createSave({ engine, events, storage, now = () => Date.now(), warn = console.warn } = {}) {
    const E = engine || {};
    const sections = /* @__PURE__ */ new Map();
    const codec = createCodec();
    let store = storage || null;
    let game = "dev", metaFn = null, busy = null;
    const S = () => store || (store = pickStore());
    const api = {
      FMT,
      codec,
      resuming: null,
      lastError: null,
      setGame(v) {
        game = String(v);
      },
      // meta(fn): fn() returns a small summary saved beside each slot (day, pop, coin...) for the away summary
      meta(fn) {
        metaFn = fn;
      },
      register(key, { version = 1, save, load, order = 50, migrate = {} }) {
        if (typeof save !== "function" || typeof load !== "function") throw new Error(`save.register ${key}: needs save and load`);
        sections.set(key, { key, version, save, load, order, migrate });
      },
      sections: () => [...sections.values()].sort((a, b) => a.order - b.order).map((s) => s.key),
      // Build an envelope of the whole game now (synchronous, no I/O).
      snapshot(extraMeta) {
        codec.begin();
        const env = { magic: "OORT", fmt: FMT, game, seed: E.rng ? E.rng.seed : 0, savedAt: now(), day: E.clock ? E.clock.day : 0, sections: {} };
        try {
          if (E.clock) env.sections.clock = { v: 1, data: E.clock.save() };
          if (E.rng) env.sections.rng = { v: 1, data: E.rng.save() };
          for (const s of [...sections.values()].sort((a, b) => a.order - b.order)) env.sections[s.key] = { v: s.version, data: s.save() };
          env.meta = { ...metaFn ? metaFn() : {}, ...extraMeta || {} };
        } finally {
          codec.end();
        }
        return env;
      },
      // State hash of an envelope: sections only, so the time of saving does not change it.
      hash(env) {
        return hashStr(JSON.stringify(env.sections));
      },
      async encode(env) {
        const json = JSON.stringify(env);
        const z = await gzip(json);
        return z ? "z:" + b64enc(z) : "j:" + json;
      },
      async decode(text) {
        if (typeof text !== "string") text = new TextDecoder().decode(text);
        const env = text.startsWith("z:") ? JSON.parse(await gunzip(b64dec(text.slice(2)))) : JSON.parse(text.startsWith("j:") ? text.slice(2) : text);
        if (env.magic !== "OORT") throw new Error("not an Oort save");
        if (env.fmt > FMT) throw new Error(`save format ${env.fmt} is newer than this game (${FMT})`);
        return env;
      },
      // Write a slot. slot 'auto' rotates auto1 -> auto2 -> auto3 (keep newest 3).
      async write(slot, env, { keep = 3 } = {}) {
        const st = S();
        if (slot === "auto") {
          for (let i = keep; i > 1; i--) {
            const prev = st.getItem(KEY + "auto" + (i - 1)), pm = st.getItem(KEY + "auto" + (i - 1) + ".meta");
            if (prev != null) {
              st.setItem(KEY + "auto" + i, prev);
              st.setItem(KEY + "auto" + i + ".meta", pm);
            }
          }
          slot = "auto1";
        }
        const text = await api.encode(env);
        const meta = { slot, game: env.game, seed: env.seed, savedAt: env.savedAt, day: env.day, bytes: text.length, hash: api.hash(env), ...env.meta };
        try {
          st.setItem(KEY + slot, text);
          st.setItem(KEY + slot + ".meta", JSON.stringify(meta));
        } catch (e) {
          api.lastError = e;
          warn("[OORT save] could not write", slot, e);
          throw e;
        }
        if (events) events.emit("save.done", meta);
        return meta;
      },
      async now(slot = "auto", extraMeta) {
        if (busy && slot === "auto" && busy.slot === "auto") return busy;
        const prev = busy, me = (async () => {
          if (prev) await prev.catch(() => {
          });
          try {
            return await api.write(slot, api.snapshot(extraMeta));
          } finally {
            if (busy === me) busy = null;
          }
        })();
        me.slot = slot;
        busy = me;
        return me;
      },
      peek(slot) {
        try {
          const m = S().getItem(KEY + slot + ".meta");
          return m ? JSON.parse(m) : null;
        } catch (e) {
          return null;
        }
      },
      list() {
        const out = [];
        for (const s of ["auto1", "auto2", "auto3", "manual", "import"]) {
          const m = api.peek(s);
          if (m) out.push(m);
        }
        return out.sort((a, b) => b.savedAt - a.savedAt);
      },
      latest() {
        return api.list()[0] || null;
      },
      remove(slot) {
        const st = S();
        st.removeItem(KEY + slot);
        st.removeItem(KEY + slot + ".meta");
      },
      // Boot: decide synchronously whether this page load resumes a save, so the game can pick the
      // world seed and skip seeding. URL ?new starts fresh, ?resume=<slot> picks a slot, a pending
      // resume (set by resumeNext before a reload) wins, else the newest save when auto is on.
      bootResume({ auto = true, search = typeof location !== "undefined" ? location.search : "" } = {}) {
        const q = new URLSearchParams(search || "");
        let slot = null;
        try {
          slot = globalThis.sessionStorage && sessionStorage.getItem(KEY + "next") || null;
          if (slot) sessionStorage.removeItem(KEY + "next");
        } catch (e) {
        }
        if (q.has("new")) slot = null;
        else if (q.get("resume")) slot = q.get("resume");
        else if (!slot && auto) {
          const m = api.latest();
          slot = m && m.slot;
        }
        const meta = slot ? api.peek(slot) : null;
        api.resuming = meta ? { slot, meta } : null;
        return meta;
      },
      // Ask the next page load to resume a slot (then the game reloads the page).
      resumeNext(slot) {
        try {
          sessionStorage.setItem(KEY + "next", slot);
        } catch (e) {
        }
      },
      // Read and restore a slot (default: the one bootResume chose). Pauses the clock while loading.
      async restore(slot) {
        slot = slot || api.resuming && api.resuming.slot;
        if (!slot) return null;
        const text = S().getItem(KEY + slot);
        if (!text) throw new Error("no save in slot " + slot);
        return api.apply(await api.decode(text));
      },
      // Apply a decoded envelope to the running game.
      apply(env) {
        const wasPaused = E.clock ? E.clock.paused : false;
        if (E.clock) E.clock.paused = true;
        codec.begin();
        try {
          if (E.rng && env.sections.rng) E.rng.load(env.sections.rng.data);
          for (const s of [...sections.values()].sort((a, b) => a.order - b.order)) {
            const rec = env.sections[s.key];
            if (!rec) continue;
            let data = rec.data;
            for (let v = rec.v; v < s.version; v++) {
              if (!s.migrate[v]) throw new Error(`save section ${s.key}: no migration from v${v}`);
              data = s.migrate[v](data);
            }
            if (rec.v > s.version) warn(`[OORT save] section ${s.key} v${rec.v} is newer than the game (v${s.version}); loading as is`);
            s.load(data, env);
          }
          if (E.clock && env.sections.clock) E.clock.load(env.sections.clock.data);
        } finally {
          codec.end();
          if (E.clock) E.clock.paused = wasPaused;
        }
        if (events) events.emit("save.loaded", { game: env.game, day: env.day, savedAt: env.savedAt });
        return env;
      },
      // Export a slot as a .oort file (browser only). Import writes slot 'import'.
      exportFile(slot = "auto1", name) {
        const text = S().getItem(KEY + slot);
        if (!text) return false;
        const m = api.peek(slot) || {};
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([text], { type: "application/octet-stream" }));
        a.download = name || `oort-day${m.day || 0}-${m.seed || 0}.oort`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          URL.revokeObjectURL(a.href);
          a.remove();
        }, 1e3);
        return true;
      },
      async importFile(file) {
        const text = typeof file === "string" ? file : await file.text();
        const env = await api.decode(text);
        return api.write("import", env);
      },
      // Autosave: at each dawn (after the dawn systems) queue a save as a background job,
      // so the dawn step itself stays fast. Also on page hide when possible.
      autosave({ on = true, order = 999, onHide = true } = {}) {
        api._auto = on;
        if (!api._autoReg && api._on) {
          api._autoReg = true;
          api._on("dawn", "autosave", () => {
            if (api._auto && !api._pending && !(E.clock && E.clock.paused)) {
              api._pending = true;
              api._job("autosave", function* () {
                yield;
                api._pending = false;
                api.now("auto");
              });
            }
          }, { order });
          if (onHide && typeof addEventListener !== "undefined")
            addEventListener("visibilitychange", () => {
              if (api._auto && document.visibilityState === "hidden") api.now("auto");
            });
        }
      }
    };
    return api;
  }

  // src/index.js
  var VERSION = "0.3.0";
  function createEngine(opts = {}) {
    var _a;
    const perf = createPerf(opts);
    const events = createEvents({ onError: opts.onError });
    const scheduler = createScheduler({ perf: opts.timeSystems === false ? null : perf, now: opts.now });
    const hooks = createHooks();
    const E = {
      version: VERSION,
      BUDGET,
      perf,
      events,
      THREE: null,
      renderer: null,
      scene: null,
      camera: null,
      debug: false,
      rng: createRng((_a = opts.worldSeed) != null ? _a : 20261126),
      clock: null,
      on: scheduler.on,
      off: scheduler.off,
      job: scheduler.job,
      scheduler,
      emit: events.emit,
      post: events.post,
      sub: events.sub,
      hooks,
      filter: hooks.filter,
      apply: hooks.apply,
      handle: hooks.handle,
      first: hooks.first
    };
    E.clock = createClock({ scheduler, events, ...opts.clock });
    E.save = createSave({ engine: E, events, storage: opts.storage, now: opts.wallNow, warn: opts.warn });
    E.save._on = E.on;
    E.save._job = E.job;
    E.init = ({ THREE, renderer, scene, camera, worldSeed, debug = false } = {}) => {
      Object.assign(E, { THREE, renderer, scene, camera, debug });
      if (worldSeed != null && worldSeed !== E.rng.seed) E.rng = createRng(worldSeed);
      E.clock.guardRandom = debug;
      if (typeof addEventListener !== "undefined" && !E._keys) {
        E._keys = true;
        addEventListener("keydown", (e) => {
          if (e.code === "F3") {
            e.preventDefault();
            perf.overlay();
          }
        });
      }
      return E;
    };
    E.frame = (realDt) => {
      perf.frame();
      perf.begin("sim");
      const n = E.clock.advance(realDt);
      perf.end("sim");
      scheduler.run("frame", realDt, { alpha: E.clock.alpha, steps: n });
      perf.begin("jobs");
      scheduler.runJobs(BUDGET.jobs);
      perf.end("jobs");
      return n;
    };
    E.afterRender = (realDt) => {
      perf.sample(E.renderer);
      perf.draw(realDt);
    };
    return E;
  }
  var OORT = createEngine();
  var src_default = OORT;

  // src/bundle.js
  src_default.createEngine = createEngine;
  globalThis.OORT = src_default;
})();
