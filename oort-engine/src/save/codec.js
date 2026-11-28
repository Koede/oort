// Save codec (E4): turns live game objects into compact JSON and back.
//
// Data is: primitives, plain objects, arrays, typed arrays, Set and Map.
// Anything else (Three.js meshes, materials, colours, DOM nodes, class instances, functions)
// is view state: a key holding it is left out, and a nested object or array that holds any
// is left out whole, so a half-saved view object can never come back as plain data.
//
// Objects listed in ref tables (agents, lots, trees, ...) are saved as references
// { $r: [table, index] } and resolve to the live object of that index on load.
//
// decodeInto(target, data) merges: plain objects merge key by key, typed arrays of the same
// type and length are copied in place, everything else is replaced. Merging keeps the identity
// of objects other code still points at (a lot's blocker in blk, a const store like ST).

const TA = { Float32Array, Float64Array, Int8Array, Int16Array, Int32Array, Uint8Array, Uint16Array, Uint32Array, Uint8ClampedArray };
const SKIP = Symbol('skip');
const isPlain = o => { const p = Object.getPrototypeOf(o); return p === Object.prototype || p === null; };
const taName = o => { for (const k in TA) if (o instanceof TA[k]) return k; return null; };

// base64 that works in browsers and Node
const b64enc = u8 => {
  if (typeof Buffer !== 'undefined') return Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength).toString('base64');
  let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
};
const b64dec = s => {
  if (typeof Buffer !== 'undefined') { const b = Buffer.from(s, 'base64'); return new Uint8Array(b.buffer, b.byteOffset, b.length); }
  const bin = atob(s), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8;
};

export function createCodec({ maxDepth = 10 } = {}) {
  const tables = new Map();          // name -> () => array
  let index = null;                  // object -> [table, i], built per encode session
  const stats = { skipped: new Map() };

  function buildIndex() {
    index = new Map();
    for (const [name, get] of tables) {
      const arr = get() || [];
      for (let i = 0; i < arr.length; i++) { const o = arr[i]; if (o && typeof o === 'object' && !index.has(o)) index.set(o, [name, i]); }
    }
  }
  const noteSkip = path => stats.skipped.set(path, (stats.skipped.get(path) || 0) + 1);

  function enc(v, depth, seen, path) {
    if (v === null || v === undefined) return v;
    const t = typeof v;
    if (t === 'number') return Number.isFinite(v) ? v : { $n: String(v) };
    if (t === 'string' || t === 'boolean') return v;
    if (t === 'bigint') return { $big: String(v) };
    if (t !== 'object') return SKIP;                        // function, symbol
    const ref = index && index.get(v);
    if (ref && depth > 0) return { $r: ref };
    if (depth > maxDepth || seen.has(v)) { noteSkip(path); return SKIP; }
    const ta = taName(v);
    if (ta) return { $ta: ta, b: b64enc(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) };
    seen.add(v);
    try {
      if (Array.isArray(v)) {
        const out = new Array(v.length);
        for (let i = 0; i < v.length; i++) { const e = enc(v[i], depth + 1, seen, path + '[]'); if (e === SKIP) { noteSkip(path); return SKIP; } out[i] = e; }
        return out;
      }
      if (v instanceof Set) {
        const out = []; for (const e of v) { const x = enc(e, depth + 1, seen, path + '{}'); if (x === SKIP) { noteSkip(path); return SKIP; } out.push(x); }
        return { $set: out };
      }
      if (v instanceof Map) {
        const out = []; for (const [k, e] of v) { const a = enc(k, depth + 1, seen, path), b = enc(e, depth + 1, seen, path); if (a === SKIP || b === SKIP) { noteSkip(path); return SKIP; } out.push([a, b]); }
        return { $map: out };
      }
      if (!isPlain(v)) { noteSkip(path); return SKIP; }    // view or class instance
      const out = {};
      for (const k of Object.keys(v)) {
        const e = enc(v[k], depth + 1, seen, path + '.' + k);
        if (e === SKIP) { if (depth > 0 && v[k] && typeof v[k] === 'object' && !isPlain(v[k]) && !Array.isArray(v[k]) && !taName(v[k])) { noteSkip(path); return SKIP; } continue; }
        if (e !== undefined) out[k] = e;
      }
      return out;
    } finally { seen.delete(v); }
  }

  function dec(d) {
    if (d === null || typeof d !== 'object') return d;
    if (Array.isArray(d)) return d.map(dec);
    if (d.$r) { const get = tables.get(d.$r[0]); const arr = get && get(); return arr ? arr[d.$r[1]] : undefined; }
    if (d.$ta) { const u8 = b64dec(d.b), C = TA[d.$ta]; const copy = new Uint8Array(u8.length); copy.set(u8); return new C(copy.buffer); }
    if (d.$n) return Number(d.$n);
    if (d.$big) return BigInt(d.$big);
    if (d.$set) return new Set(d.$set.map(dec));
    if (d.$map) return new Map(d.$map.map(([k, v]) => [dec(k), dec(v)]));
    const out = {}; for (const k of Object.keys(d)) out[k] = dec(d[k]); return out;
  }
  const isSpecial = d => d && typeof d === 'object' && !Array.isArray(d) && (d.$r || d.$ta || d.$n || d.$big || d.$set || d.$map);

  // Merge saved data into a live object. `skip` lists keys to leave alone.
  function decodeInto(target, data, skip) {
    for (const k of Object.keys(data)) {
      if (skip && skip.includes(k)) continue;
      const d = data[k], cur = target[k];
      if (d && typeof d === 'object' && !Array.isArray(d) && !isSpecial(d) && cur && typeof cur === 'object' && isPlain(cur)) decodeInto(cur, d);
      else if (d && d.$ta && cur && taName(cur) === d.$ta && cur.length * cur.BYTES_PER_ELEMENT === b64dec(d.b).length) cur.set(dec(d));
      else if (d && d.$set && cur instanceof Set) { cur.clear(); for (const e of dec(d)) cur.add(e); }
      else target[k] = dec(d);
    }
    return target;
  }

  return {
    table(name, get) { tables.set(name, get); index = null; },
    begin() { buildIndex(); stats.skipped.clear(); },
    end() { index = null; },
    // Encode one value. For an entity root (an agent, a lot) pass `exclude` keys; root-level
    // view keys are dropped quietly, nested view-bearing objects are dropped whole.
    encode(v, exclude) {
      if (!index) buildIndex();
      if (exclude && v && typeof v === 'object' && isPlain(v)) {
        const out = {};
        for (const k of Object.keys(v)) {
          if (exclude.includes(k)) continue;
          const e = enc(v[k], 1, new Set([v]), k);
          if (e !== SKIP && e !== undefined) out[k] = e;
        }
        return out;
      }
      const e = enc(v, 0, new Set(), '');
      return e === SKIP ? undefined : e;
    },
    decode: dec, decodeInto, stats,
  };
}

export { b64enc, b64dec };
