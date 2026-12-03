/* Oort models: public API */
const MODELS = {
  MK01: { name: 'Stall Row', tier: 'T0', fn: R.MK01, group: 'recipe' }, HM01: { name: 'Stair Row', tier: 'T4', fn: R.HM01, group: 'recipe' },
  HM06: { name: 'Balcony House', tier: 'T2', fn: R.HM06, group: 'recipe' }, HM07: { name: 'Arch House', tier: 'T2', fn: R.HM07, group: 'recipe' },
  CR01: { name: 'Smithy', tier: 'T2', fn: R.CR01, group: 'recipe' }, HS01: { name: 'Inn', tier: 'T4', fn: R.HS01, group: 'recipe' },
  MK06: { name: 'Covered Arcade', tier: 'T3', fn: R.MK06, group: 'recipe' }, MK08: { name: 'Caravan Gate', tier: 'T4', fn: R.MK08, group: 'recipe' },
  MK05: { name: 'Auction Hall', tier: 'T4', fn: R.MK05, group: 'recipe' }, GD05: { name: "Seers' Chapter House", tier: 'T4', fn: R.GD05, group: 'recipe' },
  HOD: { name: 'Hod', tier: 'prop', fn: P.HOD, group: 'prop' }, HANDCART: { name: 'Handcart', tier: 'prop', fn: P.HANDCART, group: 'prop' }, WAGON: { name: 'Wagon', tier: 'prop', fn: P.WAGON, group: 'prop' },
  SCAFFOLD: { name: 'Scaffold', tier: 'prop', fn: P.SCAFFOLD, group: 'prop' },
  ADIT: { name: 'Quarry Adit', tier: 'prop', fn: MT.ADIT, group: 'mine' }, MINE_SUPPORT: { name: 'Mine Timber Supports', tier: 'prop', fn: MT.MINE_SUPPORT, group: 'mine' },
  RAILS: { name: 'Rails (straight)', tier: 'prop', fn: MT.RAILS, group: 'mine' }, RAILS_CURVE: { name: 'Rails (curve)', tier: 'prop', fn: MT.RAILS_CURVE, group: 'mine' },
  ORECART: { name: 'Ore Cart', tier: 'prop', fn: MT.ORECART, group: 'mine' }, BLOOMERY: { name: 'Bloomery', tier: 'prop', fn: MT.BLOOMERY, group: 'mine' },
  T_COLUMN: { name: 'Temple Column', tier: 'prop', fn: MT.T_COLUMN, group: 'temple' }, T_TYMPANUM: { name: 'Temple Tympanum', tier: 'prop', fn: MT.T_TYMPANUM, group: 'temple' },
  T_ACROTERION: { name: 'Temple Acroterion', tier: 'prop', fn: MT.T_ACROTERION, group: 'temple' }, T_ALTAR: { name: 'Temple Altar and Basin', tier: 'prop', fn: MT.T_ALTAR, group: 'temple' },
  T_DOOR: { name: 'Temple Bronze Door', tier: 'prop', fn: MT.T_DOOR, group: 'temple' }, T_BELLCOTE: { name: 'Temple Bell Cote', tier: 'prop', fn: MT.T_BELLCOTE, group: 'temple' },
  T_HOIST: { name: 'Column Hoist', tier: 'prop', fn: MT.T_HOIST, group: 'temple' },
  PIER: { name: 'Fishing Pier', tier: 'prop', fn: FS.PIER, group: 'fishing' }, BOAT: { name: 'Fishing Boat', tier: 'prop', fn: FS.BOAT, group: 'fishing' },
  NET_RACK: { name: 'Net Drying Rack', tier: 'prop', fn: FS.NET_RACK, group: 'fishing' }, NET_PILE: { name: 'Net Pile', tier: 'prop', fn: FS.NET_PILE, group: 'fishing' },
  FISH_STALL: { name: 'Fish Stall', tier: 'prop', fn: FS.FISH_STALL, group: 'fishing' },
  F_FISH_LOD1: { name: 'Fish LOD1', tier: 'prop', fn: (o) => FS2.FISH(Object.assign({}, o, { lod: 1 })), group: 'fishing' }, F_FISH: { name: 'Fish', tier: 'prop', fn: FS2.FISH, group: 'fishing' }, SKIFF: { name: 'Skiff', tier: 'prop', fn: FS2.SKIFF, group: 'fishing' }, COVE_BOAT: { name: 'Cove Boat', tier: 'prop', fn: FS2.COVE_BOAT, group: 'fishing' }, LUGGER: { name: 'Lugger', tier: 'prop', fn: FS2.LUGGER, group: 'fishing' }, FISH_STAGE: { name: 'Fish Stage', tier: 'prop', fn: FS2.FISH_STAGE, group: 'fishing' }, QUAY_SLAB: { name: 'Quay Slab', tier: 'prop', fn: FS2.QUAY_SLAB, group: 'fishing' }, BASKET: { name: 'Basket', tier: 'prop', fn: FS2.BASKET, group: 'fishing' }, ROD: { name: 'Rod', tier: 'prop', fn: FS2.ROD, group: 'fishing' }, NET_POLES: { name: 'Net Poles', tier: 'prop', fn: FS2.NET_POLES, group: 'fishing' }, DRYING_RACKS: { name: 'Drying Racks', tier: 'prop', fn: FS2.DRYING_RACKS, group: 'fishing' }, SMOKEHOUSE: { name: 'Smokehouse', tier: 'prop', fn: FS2.SMOKEHOUSE, group: 'fishing' }, DISH_PLATE: { name: 'Dish Plate', tier: 'prop', fn: FS2.DISH_PLATE, group: 'fishing' }, DISH_BOWL: { name: 'Dish Bowl', tier: 'prop', fn: FS2.DISH_BOWL, group: 'fishing' }, DISH_CONE: { name: 'Dish Cone', tier: 'prop', fn: FS2.DISH_CONE, group: 'fishing' }, DISH_STICK: { name: 'Dish Stick', tier: 'prop', fn: FS2.DISH_STICK, group: 'fishing' }
};
/* kit sheet: one small model per kit module, for the preview and for tests */
const KIT = {
  wall: b => { K.wall(b, 6, 3.5, 0.5, { cls: 'brick', openings: [{ x: -1.8, w: 1.1, h: 2.1, kind: 'door' }, { x: 1.5, w: 0.9, h: 1.3, y: 1.0, kind: 'window' }] }); },
  'wall+arch': b => { K.wall(b, 6, 4.2, 0.6, { cls: 'ashlar', openings: [{ x: -1.5, w: 2.4, h: 3.0, arch: 'round', kind: 'open' }, { x: 1.7, w: 2.0, h: 2.6, arch: 'seg', kind: 'open' }] }); },
  frame: b => K.frame(b, 6, 3, {}), pilaster: b => { K.wall(b, 4, 3.5, 0.5, { cls: 'brick' }); for (const x of [-2, 0, 2]) b.at(x, 0, 0.25, 0, () => K.pilaster(b, 3.5, {})); },
  'band+quoin': b => { K.wall(b, 4, 3.5, 0.5, { cls: 'brick' }); b.at(0, 1.7, 0.0, 0, () => K.band(b, 4, { kind: 'cornice' })); b.at(2, 0, 0.25, 0, () => K.quoin(b, 3.4)); },
  parapet: b => K.parapet(b, 6, { h: 1.0, crenel: 1 }), vault: b => { b.T(0, 0.0, 0); K.vault(b, 4, 5, {}); },
  gable: b => K.gable(b, 8, 6, {}), hip: b => K.hip(b, 8, 6, {}), leanto: b => K.leanto(b, 8, 4, {}), terrace: b => K.terrace(b, 6, 6, {}),
  dome: b => K.dome(b, 4, { ribs: 8 }), spire: b => K.spire(b, 1.2, 4, {}), stair: b => K.stair(b, 12, { rail: true }), balcony: b => K.balcony(b, { w: 3, d: 1.2 }),
  turret: b => K.turret(b, 1.2, 8, {}), span: b => K.span(b, 6, {}), canopy: b => K.canopy(b, { w: 4, d: 2, y: 2.4 }), stack: b => { K.stack(b, { w: 0.9, h: 2 }); b.T(2, 0, 0); K.stack(b, { shape: 'round', w: 1.4, h: 3 }); },
  bracket: b => { K.bracket(b, 'sign'); b.T(2.5, 0, 0); K.bracket(b, 'lantern'); b.T(1.5, 0, 0); K.bracket(b, 'hoist'); b.T(2, 0, 0); K.bracket(b, 'flag'); },
  mechanism: b => { b.push().T(0, 2, 0); K.waterwheel(b, 1.8, {}); b.pop(); b.T(4, 0, 0); K.hammer(b); b.T(3, 0, 0); K.crane(b); },
  scaffold: b => K.scaffold(b, 6, 4, 2), stilt: b => { K.stilt(b, 6, 4, 2.4); b.boxB('timber', 'timber', 0, 0.3, 0, 6.4, 0.2, 4.4); }, plinth: b => K.plinth(b, 6, 4, {}),
  arch: b => K.arch(b, 3, {}), drum: b => { b.lathe('ashlar', 'ashlar', [[2, 0], [2, 4]], 16); K.dome(b, 2, {}); }
};
function buildKit(name, opts) { const b = new MB((opts && opts.seed) || 1); KIT[name](b); const m = b.finish({ id: 'kit:' + name, name, tier: 'kit', roof: 'none' }); m.id = 'kit:' + name; return finalize(m); }

function proxy(meta, seed) { /* LOD2: box + roof, well under 120 triangles */
  const b = new MB(seed || 1); b.jit = 0; const w = meta.w, d = meta.d, h = meta.h, rh = meta.roof === 'gable' ? Math.min(3.2, d * 0.28) : meta.roof === 'lean' ? 0.8 : 0;
  if (meta.roof === 'dome' || meta.roof === 'cone') { const r = Math.min(w, d) / 2 * (meta.roof === 'dome' ? 0.72 : 0.9); b.lathe('ashlar', 'ashlar', [[r, 0], [r, h * 0.55]], 8, { capTop: false }); b.lathe('tile', meta.roof === 'dome' ? 'indigo' : 'slate', [[r, h * 0.55], [r * 0.7, h * 0.7], [r * 0.35, h * 0.85], [0, h]], 8); }
  else { b.boxB('plaster', 'plaster', 0, 0, 0, w, h - rh, d, 'unsew'); if (meta.roof === 'gable') { b.push().T(0, h - rh, 0); if (meta.ridge !== 'z') b.Ry(PI / 2); const sw = meta.ridge !== 'z' ? d : w, sl = meta.ridge !== 'z' ? w : d; b.prism('tile', 'tile', [[-sw / 2 - 0.3, 0], [sw / 2 + 0.3, 0], [0, rh]], -sl / 2 - 0.3, sl / 2 + 0.3, 'fb'); b.pop(); } else if (meta.roof === 'lean') b.boxB('tile', 'tile', 0, h - rh, 0, w + 0.4, 0.4, d + 0.4); else b.boxB('ashlar', 'ashlar', 0, h - 0.5, 0, w, 0.5, d, 'u'); }
  return b.finish({ ...meta, lod: 2 }); }
/* LOD1: drop fine parts and most details */
function lod1(m, target) { target = target || 1500;
  const drop = new Set(); m.parts.forEach((p, i) => { if (/\.fine$|^quoin$|^band$|^bracket|^canopy$|^trough$|^dormers$|^rafters/.test(p)) drop.add(i); });
  const area = (k, t) => { const p = k.p, i = t * 9; const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2]; return 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); };
  const wallish = { brick: 1, rough: 1, plaster: 1, ashlar: 1, tile: 1, slate: 1 };
  let thr = 0; let out;
  for (let it = 0; it < 14; it++) {
    out = { meta: { ...m.meta, lod: 1 }, parts: m.parts, classes: {}, details: m.details.filter(d => /^door|^gate|^window_arch$|^lantern$/.test(d.name)) }; let tris = 0;
    for (const c in m.classes) { const k = m.classes[c], keep = []; for (let i = 0; i < k.part.length; i++) { if (drop.has(k.part[i])) continue; if (area(k, i) < (wallish[c] ? thr * 0.4 : thr)) continue; keep.push(i); }
      if (!keep.length) continue;
      const pick = (arr, n) => { const o = new Float32Array(keep.length * 3 * n); keep.forEach((t, j) => { for (let v = 0; v < 3; v++) for (let a = 0; a < n; a++) o[(j * 3 + v) * n + a] = arr[(t * 3 + v) * n + a]; }); return o; };
      out.classes[c] = { p: pick(k.p, 3), n: pick(k.n, 3), c: pick(k.c, 3), u: pick(k.u, 2), part: Uint16Array.from(keep.map(t => k.part[t])) }; tris += keep.length; }
    out.tris = tris; if (tris + 0 <= target || thr > 0.9) break; thr = thr === 0 ? 0.03 : thr * 1.5; }
  out.bbox = m.bbox; return out; }

function finalize(m) { m.stats = stats(m); return m; }
function stats(m) {
  const uniq = {}; let dTris = 0; for (const d of m.details) { uniq[d.name] = (uniq[d.name] || 0) + 1; }
  const per = {}; for (const n in uniq) { per[n] = detailGeo(n).tris; dTris += per[n] * uniq[n]; }
  const second = ['cloth', 'glass'].some(c => m.classes[c]);
  const opaque = Object.keys(m.classes).some(c => !CLS_SECOND[c]);
  const kinds = Object.keys(uniq).length;
  const verts = m.tris * 3;
  return { structureTris: m.tris, detailTris: dTris, totalTris: m.tris + dTris, detailInstances: m.details.length, detailKinds: kinds, drawCalls: (opaque ? 1 : 0) + (second ? 1 : 0) + kinds, vertices: verts, bytesRaw: verts * 44, bytesQuantised: verts * 16, parts: m.parts.length };
}
function build(id, opts) { opts = opts || {}; const spec = MODELS[id]; if (!spec) throw new Error('unknown model ' + id);
  const seed = opts.seed == null ? 1 : opts.seed, r = mulberry(seed * 7919 + 13);
  let m = spec.fn({ seed, r, level: opts.level, variant: opts.variant, load: opts.load, cover: opts.cover, w: opts.w, d: opts.d, levels: opts.levels });
  m.id = id; m.name = spec.name; m.tier = spec.tier; m.seed = seed;
  if (opts.lod === 2) { const p = proxy(m.meta, seed); p.id = id; p.name = spec.name; p.tier = spec.tier; p.seed = seed; return finalize(p); }
  if (opts.lod === 1) { const p = lod1(m); p.id = id; p.name = spec.name; p.tier = spec.tier; p.seed = seed; return finalize(p); }
  return finalize(m); }

/* ---------- THREE adapter (works with r128) ---------- */
function geoFromClasses(THREE, classes, pick) {
  let n = 0; const cs = Object.keys(classes).filter(pick); cs.forEach(c => n += classes[c].part.length * 3);
  if (!n) return null;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2), M = new Float32Array(n); let o = 0;
  for (const c of cs) { const k = classes[c], m = k.part.length * 3; P.set(k.p, o * 3); N.set(k.n, o * 3); C.set(k.c, o * 3); U.set(k.u, o * 2); M.fill(CLS_ID[c], o, o + m); o += m; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('mat', new THREE.BufferAttribute(M, 1));
  g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
/* opts: {materials:{opaque,second,detail}} to plug in the texture thread's materials. Returns THREE.Group. */
function toThree(THREE, m, opts) { opts = opts || {};
  const mats = opts.materials || {};
  const mo = mats.opaque || new THREE.MeshLambertMaterial({ vertexColors: true }), ms = mats.second || new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), md = mats.detail || new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const g = new THREE.Group(); g.name = m.id || 'oort-model';
  const go = geoFromClasses(THREE, m.classes, c => !CLS_SECOND[c]); if (go) { const me = new THREE.Mesh(go, mo); me.name = 'structure.opaque'; me.castShadow = me.receiveShadow = true; g.add(me); }
  const gs = geoFromClasses(THREE, m.classes, c => CLS_SECOND[c]); if (gs) { const me = new THREE.Mesh(gs, ms); me.name = 'structure.cloth'; g.add(me); }
  const by = {}; for (const d of m.details) (by[d.name] = by[d.name] || []).push(d);
  const tmp = new THREE.Matrix4(), col = new THREE.Color();
  for (const name in by) { const dg = detailGeo(name), geo = geoFromClasses(THREE, dg.classes, () => true); const im = new THREE.InstancedMesh(geo, md, by[name].length); im.name = 'detail:' + name; im.castShadow = true;
    by[name].forEach((d, i) => { tmp.fromArray(m16(d.m)); im.setMatrixAt(i, tmp); col.setRGB(d.color ? d.color[0] : 1, d.color ? d.color[1] : 1, d.color ? d.color[2] : 1); im.setColorAt(i, col); }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; g.add(im); }
  return g; }

/* ---------- GLB export (no dependencies): one node per named part, one primitive per material class; details as shared meshes + instance nodes ---------- */
function exportGLB(m) {
  const chunks = [], views = [], acc = [], meshes = [], nodes = [], mats = [], matIdx = {};
  let off = 0; const push = (arr) => { const u8 = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); const pad = (4 - u8.length % 4) % 4; chunks.push(u8); if (pad) chunks.push(new Uint8Array(pad)); const v = { buffer: 0, byteOffset: off, byteLength: u8.length }; off += u8.length + pad; views.push(v); return views.length - 1; };
  const addAcc = (arr, type, count, minmax) => { const a = { bufferView: push(arr), componentType: 5126, count, type }; if (minmax) { a.min = minmax[0]; a.max = minmax[1]; } acc.push(a); return acc.length - 1; };
  CLS.forEach((c, i) => { matIdx[c] = i; const col = hex2rgb(PAL[c]); const mt = { name: 'oort_' + c, pbrMetallicRoughness: { baseColorFactor: [col[0], col[1], col[2], 1], metallicFactor: c === 'metal' ? 0.5 : 0, roughnessFactor: 0.9 }, extras: { materialClass: c } }; if (c === 'glass') mt.alphaMode = 'BLEND', mt.pbrMetallicRoughness.baseColorFactor[3] = 0.55; if (CLS_SECOND[c]) mt.doubleSided = true; mats.push(mt); });
  const prims = (classes, filterPart) => { const ps = [];
    for (const c in classes) { const k = classes[c]; const idx = []; for (let i = 0; i < k.part.length; i++) if (filterPart == null || k.part[i] === filterPart) idx.push(i); if (!idx.length) continue;
      const take = (arr, n) => { const o = new Float32Array(idx.length * 3 * n); idx.forEach((t, j) => { for (let v = 0; v < 3; v++) for (let a = 0; a < n; a++) o[(j * 3 + v) * n + a] = arr[(t * 3 + v) * n + a]; }); return o; };
      const P = take(k.p, 3), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], P[i + a]); mx[a] = Math.max(mx[a], P[i + a]); }
      const cnt = idx.length * 3; ps.push({ attributes: { POSITION: addAcc(P, 'VEC3', cnt, [mn, mx]), NORMAL: addAcc(take(k.n, 3), 'VEC3', cnt), COLOR_0: addAcc(take(k.c, 3), 'VEC3', cnt), TEXCOORD_0: addAcc(take(k.u, 2), 'VEC2', cnt) }, material: matIdx[c], mode: 4 }); }
    return ps; };
  const root = { name: m.id || 'model', children: [], extras: { meta: m.meta, stats: m.stats } }; nodes.push(root);
  m.parts.forEach((pn, pi) => { const ps = prims(m.classes, pi); if (!ps.length) return; meshes.push({ name: pn, primitives: ps }); nodes.push({ name: pn, mesh: meshes.length - 1 }); root.children.push(nodes.length - 1); });
  const dm = {}; for (const d of m.details) { if (dm[d.name] == null) { const dg = detailGeo(d.name); meshes.push({ name: 'detail_' + d.name, primitives: prims(dg.classes, null) }); dm[d.name] = meshes.length - 1; }
    nodes.push({ name: 'detail:' + d.name, mesh: dm[d.name], matrix: m16(d.m), extras: d.color ? { color: d.color } : undefined }); root.children.push(nodes.length - 1); }
  const json = { asset: { version: '2.0', generator: 'oort-models' }, scene: 0, scenes: [{ nodes: [0] }], nodes, meshes, materials: mats, accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] };
  let js = JSON.stringify(json); while (js.length % 4) js += ' '; const jb = new TextEncoder().encode(js);
  const total = 12 + 8 + jb.length + 8 + off, out = new Uint8Array(total), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true); dv.setUint32(12, jb.length, true); dv.setUint32(16, 0x4E4F534A, true); out.set(jb, 20);
  let p = 20 + jb.length; dv.setUint32(p, off, true); dv.setUint32(p + 4, 0x004E4942, true); p += 8; for (const c of chunks) { out.set(c, p); p += c.length; }
  return out; }

/* suggested construction stage (spec section 6.1) for a part name or detail name. Advisory: the code thread may remap. */
function stageOf(n) {
  if (/^(door|gate|window|shutter|shopfront|lantern|sign_board|slit)/.test(n)) return 'S11';
  if (/^(plinth|stilt|paving|floor|trough$)/.test(n)) return 'S2'; if (/scaffold/.test(n)) return 'S3';
  if (/^(arch|vault|portal)/.test(n)) return 'S5'; if (/deck/.test(n)) return 'S6'; if (/^(band|quoin|cornice|parapet)/.test(n)) return 'S7';
  if (/rafters|clerestory/.test(n)) return 'S8'; if (/roof|dome|spire|tower\.cap/.test(n)) return 'S9';
  if (/^(stack|bracket|balcony|gallery|canopy|stair|steps|turret|bell|hearth|waterwheel|hammer|crane|span|dormers)/.test(n)) return 'S10';
  if (/^(load|props)/.test(n)) return 'S13'; return 'S4'; }
const API = { stageOf, build, buildKit, toThree, exportGLB, stats, detailGeo, lod1, proxy, MODELS, KIT, K, MB, CLS, PAL, DET, version: '1.0' };
