// The one save format (E4, ENGINE.md section 6).
//
// Envelope: { magic:'OORT', fmt, game, seed, savedAt, day, meta, sections:{ key:{ v, data } } }
// Each system owns one section through register(key, { version, save, load, order, migrate }).
//   save() returns plain data (use OORT.save.codec.encode for live objects);
//   load(data, env) restores it; sections load in ascending order;
//   migrate: { 1: data => data_v2, ... } upgrades old section data step by step.
// Bytes: JSON, gzip-compressed with CompressionStream where the browser has it, stored as base64
// in browser storage. A small uncompressed meta record per slot lets the game read the seed and
// the away summary synchronously at boot, before anything is built.

import { createCodec, b64enc, b64dec } from './codec.js';

export const FMT = 1;
const KEY = 'oort.save.';

const memStore = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m }; };
const pickStore = () => { try { const s = globalThis.localStorage; const k = KEY + 'probe'; s.setItem(k, '1'); s.removeItem(k); return s; } catch (e) { return memStore(); } };

async function gzip(str) {
  if (typeof CompressionStream === 'undefined') return null;
  const s = new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
async function gunzip(u8) {
  const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(s).text();
}
// FNV-1a over a string, as 8 hex digits
export function hashStr(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); }

export function createSave({ engine, events, storage, now = () => Date.now(), warn = console.warn } = {}) {
  // clock and rng are read from the engine each time, since init() may replace the rng
  const E = engine || {};
  const sections = new Map();
  const codec = createCodec();
  let store = storage || null;
  let game = 'dev', metaFn = null, busy = null;
  const S = () => (store || (store = pickStore()));

  const api = {
    FMT, codec, resuming: null, lastError: null,
    setGame(v) { game = String(v); },
    // meta(fn): fn() returns a small summary saved beside each slot (day, pop, coin...) for the away summary
    meta(fn) { metaFn = fn; },

    register(key, { version = 1, save, load, order = 50, migrate = {} }) {
      if (typeof save !== 'function' || typeof load !== 'function') throw new Error(`save.register ${key}: needs save and load`);
      sections.set(key, { key, version, save, load, order, migrate });
    },
    sections: () => [...sections.values()].sort((a, b) => a.order - b.order).map(s => s.key),

    // Build an envelope of the whole game now (synchronous, no I/O).
    snapshot(extraMeta) {
      codec.begin();
      const env = { magic: 'OORT', fmt: FMT, game, seed: E.rng ? E.rng.seed : 0, savedAt: now(), day: E.clock ? E.clock.day : 0, sections: {} };
      try {
        if (E.clock) env.sections.clock = { v: 1, data: E.clock.save() };
        if (E.rng) env.sections.rng = { v: 1, data: E.rng.save() };
        for (const s of [...sections.values()].sort((a, b) => a.order - b.order)) env.sections[s.key] = { v: s.version, data: s.save() };
        env.meta = { ...(metaFn ? metaFn() : {}), ...(extraMeta || {}) };
      } finally { codec.end(); }
      return env;
    },
    // State hash of an envelope: sections only, so the time of saving does not change it.
    hash(env) { return hashStr(JSON.stringify(env.sections)); },

    async encode(env) {
      const json = JSON.stringify(env);
      const z = await gzip(json);
      return z ? 'z:' + b64enc(z) : 'j:' + json;
    },
    async decode(text) {
      if (typeof text !== 'string') text = new TextDecoder().decode(text);
      const env = text.startsWith('z:') ? JSON.parse(await gunzip(b64dec(text.slice(2)))) : JSON.parse(text.startsWith('j:') ? text.slice(2) : text);
      if (env.magic !== 'OORT') throw new Error('not an Oort save');
      if (env.fmt > FMT) throw new Error(`save format ${env.fmt} is newer than this game (${FMT})`);
      return env;
    },

    // Write a slot. slot 'auto' rotates auto1 -> auto2 -> auto3 (keep newest 3).
    async write(slot, env, { keep = 3 } = {}) {
      const st = S();
      if (slot === 'auto') {
        for (let i = keep; i > 1; i--) {
          const prev = st.getItem(KEY + 'auto' + (i - 1)), pm = st.getItem(KEY + 'auto' + (i - 1) + '.meta');
          if (prev != null) { st.setItem(KEY + 'auto' + i, prev); st.setItem(KEY + 'auto' + i + '.meta', pm); }
        }
        slot = 'auto1';
      }
      const text = await api.encode(env);
      const meta = { slot, game: env.game, seed: env.seed, savedAt: env.savedAt, day: env.day, bytes: text.length, hash: api.hash(env), ...env.meta };
      try { st.setItem(KEY + slot, text); st.setItem(KEY + slot + '.meta', JSON.stringify(meta)); }
      catch (e) { api.lastError = e; warn('[OORT save] could not write', slot, e); throw e; }
      if (events) events.emit('save.done', meta);
      return meta;
    },
    async now(slot = 'auto', extraMeta) {
      // one save at a time: a save asked for while another is writing waits its turn, then
      // snapshots the game as it is then (an autosave asked for while one is pending is dropped)
      if (busy && slot === 'auto' && busy.slot === 'auto') return busy;
      const prev = busy, me = (async () => { if (prev) await prev.catch(() => {}); try { return await api.write(slot, api.snapshot(extraMeta)); } finally { if (busy === me) busy = null; } })();
      me.slot = slot; busy = me;
      return me;
    },
    peek(slot) { try { const m = S().getItem(KEY + slot + '.meta'); return m ? JSON.parse(m) : null; } catch (e) { return null; } },
    list() {
      const out = [];
      for (const s of ['auto1', 'auto2', 'auto3', 'manual', 'import']) { const m = api.peek(s); if (m) out.push(m); }
      return out.sort((a, b) => b.savedAt - a.savedAt);
    },
    latest() { return api.list()[0] || null; },
    remove(slot) { const st = S(); st.removeItem(KEY + slot); st.removeItem(KEY + slot + '.meta'); },

    // Boot: decide synchronously whether this page load resumes a save, so the game can pick the
    // world seed and skip seeding. URL ?new starts fresh, ?resume=<slot> picks a slot, a pending
    // resume (set by resumeNext before a reload) wins, else the newest save when auto is on.
    bootResume({ auto = true, search = (typeof location !== 'undefined' ? location.search : '') } = {}) {
      const q = new URLSearchParams(search || '');
      let slot = null;
      try { slot = (globalThis.sessionStorage && sessionStorage.getItem(KEY + 'next')) || null; if (slot) sessionStorage.removeItem(KEY + 'next'); } catch (e) {}
      if (q.has('new')) slot = null;
      else if (q.get('resume')) slot = q.get('resume');
      else if (!slot && auto) { const m = api.latest(); slot = m && m.slot; }
      const meta = slot ? api.peek(slot) : null;
      api.resuming = meta ? { slot, meta } : null;
      return meta;
    },
    // Ask the next page load to resume a slot (then the game reloads the page).
    resumeNext(slot) { try { sessionStorage.setItem(KEY + 'next', slot); } catch (e) {} },

    // Read and restore a slot (default: the one bootResume chose). Pauses the clock while loading.
    async restore(slot) {
      slot = slot || (api.resuming && api.resuming.slot);
      if (!slot) return null;
      const text = S().getItem(KEY + slot);
      if (!text) throw new Error('no save in slot ' + slot);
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
          if (!rec) continue;                                   // a section newer than the save: keep its fresh state
          let data = rec.data;
          for (let v = rec.v; v < s.version; v++) {
            if (!s.migrate[v]) throw new Error(`save section ${s.key}: no migration from v${v}`);
            data = s.migrate[v](data);
          }
          if (rec.v > s.version) warn(`[OORT save] section ${s.key} v${rec.v} is newer than the game (v${s.version}); loading as is`);
          s.load(data, env);
        }
        if (E.clock && env.sections.clock) E.clock.load(env.sections.clock.data);
      } finally { codec.end(); if (E.clock) E.clock.paused = wasPaused; }
      if (events) events.emit('save.loaded', { game: env.game, day: env.day, savedAt: env.savedAt });
      return env;
    },

    // Export a slot as a .oort file (browser only). Import writes slot 'import'.
    exportFile(slot = 'auto1', name) {
      const text = S().getItem(KEY + slot); if (!text) return false;
      const m = api.peek(slot) || {};
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' }));
      a.download = name || `oort-day${m.day || 0}-${m.seed || 0}.oort`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      return true;
    },
    async importFile(file) {
      const text = typeof file === 'string' ? file : await file.text();
      const env = await api.decode(text);                    // validates
      return api.write('import', env);
    },

    // Autosave: at each dawn (after the dawn systems) queue a save as a background job,
    // so the dawn step itself stays fast. Also on page hide when possible.
    autosave({ on = true, order = 999, onHide = true } = {}) {
      api._auto = on;
      if (!api._autoReg && api._on) {
        api._autoReg = true;
        api._on('dawn', 'autosave', () => { if (api._auto && !api._pending && !(E.clock && E.clock.paused)) { api._pending = true; api._job('autosave', function* () { yield; api._pending = false; api.now('auto'); }); } }, { order });
        if (onHide && typeof addEventListener !== 'undefined')
          addEventListener('visibilitychange', () => { if (api._auto && document.visibilityState === 'hidden') api.now('auto'); });
      }
    },
  };
  return api;
}
