// ---------- steward.js (27 Nov 2026): the Steward teaches the systems in character after the opening ----------
// Forest chose: the Steward (Halvard Oake) teaches systems in his own voice after the opening; the 12 step Selvari tour stays optional
// from the menu. Pure state machine, no DOM, no Three.js, no Math.random, no day numbers. Every tip is unlocked by STATE (a snapshot the
// game passes each frame, plus events), shown once, one at a time, in parchment dialogue. Wiring and steps: steward.ADOPT.md.
// Under node it is module.exports; in the game closure it declares `const STEW`.
const STEW = (() => {
  const D = typeof STWD !== 'undefined' ? STWD : require('./steward.data.js');
  const hsh = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296 };
  const KEYS = { key_ledger: 'L', key_log: 'J', key_speed: '.', key_pin: 'P' };
  const OPS = { '>=': (a, b) => a >= b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '<': (a, b) => a < b, '==': (a, b) => a === b, '!=': (a, b) => a !== b };
  const BYID = new Map(D.tips.map(t => [t.id, t]));

  function create(ctx) {
    ctx = ctx || {};
    const seed = () => (typeof ctx.seed === 'function' ? ctx.seed() | 0 : Number.isFinite(ctx.seed) ? ctx.seed | 0 : 20261127);
    const S = { seen: {}, ev: {}, clock: 0, quiet: 0, last: -1e9, gap: 0, level: 'full', log: [] };
    let snap = {}, out = [], cur = null, lastSeen = [];
    const keyName = k => (ctx.keys && ctx.keys[k]) || KEYS[k] || k;
    const phrase = t => { const v = t.text[Math.floor(hsh(seed() + ':' + t.id) * t.text.length) % t.text.length]; return v.replace(/\{(key_\w+)\}/g, (m, k) => keyName(k)) };
    const val = k => { if (k.slice(0, 3) === 'ev.') return S.ev[k.slice(3)] || 0; return snap[k] };
    const rhs = v => (typeof v === 'string' && v in snap && typeof snap[v] === 'number') ? snap[v] : v;
    const test = c => { const a = val(c[0]); if (a === undefined || a === null) return false; return OPS[c[1]](a, rhs(c[2])) };
    const all = cs => cs.length > 0 && cs.every(test);
    const gapNow = () => D.pace.gapMin + hsh(seed() + ':gap:' + Object.keys(S.seen).length) * D.pace.gapJit;
    const blocked = () => snap.openingActive || snap.inDialogue || snap.torrent || snap.ride || snap.scene || snap.paused || S.level === 'off';

    // events from other modules: STEW.on('raidWarning'), on('death'), on('shopOpened'), on('haggled'), on('ledger') ...
    function on(name, p) { S.ev[name] = (S.ev[name] || 0) + 1; return S.ev[name] }

    function pick() {
      let best = null;
      for (const t of D.tips) {
        if (S.seen[t.id]) continue;
        if (S.level === 'light' && t.pri > 2) continue;
        if (t.done.length && all(t.done)) { S.seen[t.id] = -1; continue } // the player already knows: retire silently
        if (!all(t.when)) continue;
        if (!best || t.pri < best.pri) best = t; // stable: first listed wins a tie
      }
      return best;
    }

    function show(t, why) {
      S.seen[t.id] = Math.floor(S.clock) || 1; S.last = S.clock; S.gap = gapNow(); cur = { id: t.id, t: 0 };
      const text = phrase(t), near = !!snap.stewardNear;
      S.log.push(t.id); lastSeen.push(t.id); if (lastSeen.length > D.pace.recall) lastSeen.shift();
      out.push({ k: near ? 'say' : 'note', id: t.id, topic: t.topic, title: t.title, from: D.voice.name, text, why: why || 'state', ms: D.pace.showFor * 1000 });
      out.push({ k: 'journal', id: t.id, topic: t.topic, text });
    }

    function tick(dt, s) {
      snap = s || snap; S.clock += dt; out = [];
      if (cur) { cur.t += dt; if (cur.t >= D.pace.showFor) { out.push({ k: 'hide', id: cur.id }); cur = null } }
      if (blocked()) { S.quiet = 0; return out } // quiet clock only counts free time, so the opening never crowds the first tip
      S.quiet += dt;
      if (cur) return out;
      if (S.quiet < D.pace.firstDelay) return out;
      if (S.clock - S.last < S.gap) return out;
      const t = pick();
      if (t) show(t);
      return out;
    }

    // "Ask the Steward" (talking to him, or the ledger's Remind me button): a short recap of what he last said, or the best open tip
    function ask(s) {
      snap = s || snap; out = [];
      if (lastSeen.length) { for (const id of lastSeen) { const t = BYID.get(id); out.push({ k: 'say', id, topic: t.topic, title: t.title, from: D.voice.name, text: phrase(t), why: 'ask' }) } return out }
      const l = D.ask.none; out.push({ k: 'say', id: 'ASK-NONE', topic: 'Steward', title: '', from: D.voice.name, text: l[Math.floor(hsh(seed() + ':ask') * l.length) % l.length], why: 'ask' });
      return out;
    }

    const setLevel = l => { if (l === 'full' || l === 'light' || l === 'off') S.level = l };
    // the journal page "How Oort works": every tip seen so far, by topic
    const book = () => { const g = {}; for (const id of Object.keys(S.seen)) { if (S.seen[id] < 0) continue; const t = BYID.get(id); if (!t) continue; (g[t.topic] = g[t.topic] || []).push({ id, title: t.title, text: phrase(t) }) } return g };
    const reset = () => { S.seen = {}; S.log = []; lastSeen = []; S.last = -1e9 };
    const state = () => ({ v: 1, seen: S.seen, ev: S.ev, clock: S.clock, last: S.last, level: S.level });
    const load = v => { if (!v || typeof v !== 'object') return; const n = o => o && typeof o === 'object' ? o : {};
      S.seen = {}; for (const [k, x] of Object.entries(n(v.seen))) if (BYID.has(k) && Number.isFinite(x)) S.seen[k] = x;
      S.ev = {}; for (const [k, x] of Object.entries(n(v.ev))) if (/^\w+$/.test(k) && Number.isFinite(x) && x >= 0) S.ev[k] = Math.min(x | 0, 9999);
      S.clock = Number.isFinite(v.clock) ? Math.max(0, v.clock) : 0; S.last = Number.isFinite(v.last) ? Math.min(v.last, S.clock) : -1e9; S.quiet = D.pace.firstDelay; if (['full', 'light', 'off'].includes(v.level)) S.level = v.level };
    return { S, tick, on, ask, setLevel, book, reset, state, load, pick: () => pick(), tips: D.tips };
  }
  const api = { create, TIPS: D.tips };
  return api;
})();
if (typeof module !== 'undefined') module.exports = STEW;
