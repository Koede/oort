// Named seeded random streams (ENGINE.md section 5, spec 10.7).
// Every stream is mulberry32, the same generator as the live game's rnd(), so
// rng.legacy(20261126) reproduces today's world exactly.

const hash32 = (str, seed) => {
  // FNV-1a over the name, then a murmur3 finaliser mixed with the world seed.
  let h = 0x811c9dc5 ^ seed;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
};

function stream(state) {
  let s = state | 0;
  const next = () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  next.int = n => Math.floor(next() * n);
  next.range = (a, b) => a + (b - a) * next();
  next.pick = arr => arr[Math.floor(next() * arr.length)];
  next.getState = () => s >>> 0;
  next.setState = v => { s = v | 0; };
  return next;
}

export function createRng(worldSeed = 20261126) {
  const streams = new Map();
  const rng = name => {
    let r = streams.get(name);
    if (!r) { r = stream(hash32(String(name), worldSeed >>> 0)); streams.set(name, r); }
    return r;
  };
  rng.int = (name, n) => rng(name).int(n);
  // Same generator and seed as the live rnd(): `let seed=20261126; const rnd=()=>{...}`.
  rng.legacy = (seed = 20261126) => rng.adopt('legacy', seed);
  // Register a stream with an explicit starting state (used by legacy and by loads).
  rng.adopt = (name, state) => { const r = stream(state); streams.set(name, r); return r; };
  rng.seed = worldSeed >>> 0;
  // Save support: every stream's state, sorted by name so the output is stable.
  rng.save = () => {
    const out = {};
    for (const k of [...streams.keys()].sort()) out[k] = streams.get(k).getState();
    return { seed: worldSeed >>> 0, streams: out };
  };
  rng.load = data => {
    for (const [k, v] of Object.entries(data.streams || {})) {
      const r = streams.get(k);
      if (r) r.setState(v); else rng.adopt(k, v);
    }
  };
  return rng;
}

export { hash32 };
