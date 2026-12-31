// =====================================================================================
// Oort NPC builder  ·  v1  ·  seeded anime townsfolk for the Kingdom of Oort
// -------------------------------------------------------------------------------------
// Needs THREE r128 and two data blobs:
//   pack  : the existing character pack (pack.json, the VRoid sample bases A, B, C)
//   atlas : npc-atlas.json (one 2048x2048 texture holding every face, eye, hair and garment tile)
// Usage:
//   await OortNPC.init(pack, atlas)
//   const g = OortNPC.genome(seed, {cls:'scholar'})       // plain JSON, save it or just the seed
//   const C = OortNPC.build(g, {lod:0})                     // C.root goes in the scene
//   OortNPC.pose(C, t, {walk:1})                            // optional idle and walk driver
// Every character is ONE skinned mesh using ONE shared material (two draw calls with the
// soft eye pass, three with the outline). See NPC-BUILDER.md for the whole design.
// =====================================================================================
(function (root) {
'use strict';
const T = THREE, PI = Math.PI;
const NPC = { version: 1, ready: false };

// ---------- deterministic random -------------------------------------------------------
function hash32() {
  let h = 2166136261 >>> 0;
  for (const p of arguments) { const s = String(p); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0 } h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0 }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  f.pick = arr => arr[f() * arr.length | 0];
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.chance = p => f() < p;
  f.n = () => (f() + f() + f() - 1.5) * 1.15;            // roughly normal, sd about 0.5
  f.w = obj => { let s = 0; for (const k in obj) s += obj[k]; let r = f() * s; for (const k in obj) { r -= obj[k]; if (r <= 0) return k } return Object.keys(obj)[0] };
  return f;
}
NPC.hash = hash32;

// ---------- colour helpers ---------------------------------------------------------------
const _c = new T.Color(), _c2 = new T.Color();
const rgb = h => { _c.setHex(h); return [_c.r, _c.g, _c.b] };
const hex = a => (_c.setRGB(Math.min(1, a[0]), Math.min(1, a[1]), Math.min(1, a[2])), _c.getHex());
const mixH = (a, b, t) => { _c.setHex(a); _c2.setHex(b); _c.lerp(_c2, t); return _c.getHex() };
const mulH = (a, k) => { _c.setHex(a); _c.multiplyScalar(k); return _c.getHex() };
function jit(h, r, hue = .015, sat = .06, lum = .05) { _c.setHex(h); _c.offsetHSL((r() - .5) * 2 * hue, (r() - .5) * 2 * sat, (r() - .5) * 2 * lum); return _c.getHex() }

// ---------- palette (Figma Building Style Guide + Character Appearance Specs) -------------
const PAL = NPC.palette = {
  limestone: 0xE9E1D0, plaster: 0xF4EFE4, slate: 0x8C86A0, brass: 0xC79A4B, verdigris: 0x4F9C8E,
  indigo: 0x1B2250, deep: 0x0E1233, comet: 0x8FB8E8, amber: 0xFFB85C, timber: 0x8A6A47,
  cyan: 0x33C8E8, foam: 0xEAFBFF, rust: 0xA4552E, terracotta: 0xB5653E,
  leather: 0x5A3D24, darkLeather: 0x3A2C1C, straw: 0xD9C27A, steel: 0xB8BCC8, flour: 0xF7F3EA
};

// =========================================================================================
// 1. Bases: decode the VRoid sample avatars once
// =========================================================================================
const B = {};            // decoded bases by key
let ATL = null;          // atlas info {w,h,t,tex}
const REG = ['neck', 'torso', 'uarm', 'larm', 'hand', 'uleg', 'lleg', 'foot'];
const FACEGRP = { Face: 1, Mouth: 1, EyeWhite: 1, IrisL: 1, IrisR: 1, Eyeline: 1, Eyelash: 1, Highlight: 1, Brow: 1 };

function decodeBase(k, M) {
  const meta = M.meta, s = atob(M.bin), u8 = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
  const o = meta.o, ta = (n, Ty) => new Ty(u8.buffer, o[n][0], o[n][1]);
  const p = ta('p', Int16Array), n8 = ta('n', Int8Array), u16 = ta('u', Uint16Array), j8 = ta('j', Uint8Array), w8 = ta('w', Uint8Array), idx = ta('i', Uint16Array);
  const nv = p.length / 3, pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), sw = new Float32Array(nv * 4);
  for (let i = 0; i < nv * 3; i++) { pos[i] = p[i] / 16000; nrm[i] = n8[i] / 127 }
  for (let i = 0; i < nv * 2; i++) uv[i] = u16[i] / 65535;
  for (let i = 0; i < nv * 4; i++) sw[i] = w8[i] / 255;
  const bones = meta.bones, bix = {}, W = [];
  bones.forEach((b, i) => { bix[b.n] = i; const q = b.p >= 0 ? W[b.p] : [0, 0, 0]; W.push([q[0] + b.t[0], q[1] + b.t[1], q[2] + b.t[2]]) });
  const groups = meta.groups.map(q => ({ n: meta.mats[q.m].n, s: q.s, c: q.c }));
  const vg = new Int16Array(nv).fill(-1);
  groups.forEach((g, gi) => { for (let i = g.s; i < g.s + g.c; i++) vg[idx[i]] = gi });
  const morph = {};
  for (const nm in meta.morph) { const ix = ta('mi_' + nm, Uint16Array), d = ta('md_' + nm, Int16Array), df = new Float32Array(d.length); for (let i = 0; i < d.length; i++) df[i] = d[i] / 32000; morph[nm] = { ix, d: df } }
  const Bk = { k, meta, nv, pos, nrm, uv, si: j8, sw, idx, groups, vg, morph, bones, bix, W, skin: meta.skin };
  // ---- landmarks in the base's own rest space
  const WN = n => W[bix[n]], vertsOf = name => { const out = new Set; const g = groups.find(q => q.n === name); if (g) for (let i = g.s; i < g.s + g.c; i++) out.add(idx[i]); return [...out] };
  const cent = vs => { const c = [0, 0, 0]; for (const v of vs) for (let a = 0; a < 3; a++) c[a] += pos[v * 3 + a]; return c.map(x => x / Math.max(1, vs.length)) };
  Bk.vof = vertsOf;
  const face = vertsOf('Face'), neck = vertsOf('neck'), mouth = vertsOf('Mouth');
  const eyeL = cent(vertsOf('IrisL')), eyeR = cent(vertsOf('IrisR')), mc = cent(mouth);
  let mz = -9; for (const v of mouth) mz = Math.max(mz, pos[v * 3 + 2]);
  const hd = WN('C_Head');
  let chin = 9, fz = -9, fb = [9, 9, 9, -9, -9, -9];
  for (const v of face) { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; if (Math.abs(x) < .012 && z > hd[2]) chin = Math.min(chin, y); fz = Math.max(fz, z); for (let a = 0; a < 3; a++) { fb[a] = Math.min(fb[a], pos[v * 3 + a]); fb[a + 3] = Math.max(fb[a + 3], pos[v * 3 + a]) } }
  const male = k === 'C';
  Bk.lm = { eyeL, eyeR, eyeY: (eyeL[1] + eyeR[1]) / 2, eyeZ: (eyeL[2] + eyeR[2]) / 2, mouth: [0, mc[1], mz], chin, faceZ: fz, faceBox: fb, head: hd,
    skull: [0, (fb[1] + fb[4]) / 2 + .01, (fb[2] + fb[5]) / 2], skullR: [(fb[3] - fb[0]) / 2, (fb[4] - fb[1]) / 2, (fb[5] - fb[2]) / 2] };
  Bk.L = { hip: WN('C_Hips')[1], ch: WN('C_Chest')[1], uc: WN('C_UpperChest')[1], nk: WN('C_Neck')[1], hd: hd[1], shx: WN('L_UpperArm')[0], shy: WN('L_UpperArm')[1], elx: WN('L_LowerArm')[0], wrx: WN('L_Hand')[0], kn: WN('L_LowerLeg')[1], an: WN('L_Foot')[1], legx: WN('L_UpperLeg')[0], knx: WN('L_LowerLeg')[0], anx: WN('L_Foot')[0], male,
    R: male ? { hip: [.158, .105], wa: [.15, .108], ch: [.168, .118], sh: [.195, .095], nk: [.066, .066], arm: .07 } : { hip: [.142, .105], wa: [.108, .09], ch: [.128, .11], sh: [.14, .085], nk: [.054, .056], arm: .05 } };
  // leg radius profile (measured) for trousers and boots
  const legv = vertsOf('uleg').concat(vertsOf('lleg')), prof = new Float32Array(40);
  for (const v of legv) { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; if (x < 0) continue; const b = Math.min(39, Math.max(0, Math.floor(y / Bk.L.hip * 40))); const t = clamp((Bk.L.hip - y) / (Bk.L.hip - Bk.L.an), 0, 1), cx = lerp(Bk.L.legx, Bk.L.anx, t); prof[b] = Math.max(prof[b], Math.hypot(x - cx, z - .0)) }
  Bk.legR = y => { const b = clamp(y / Bk.L.hip * 40, 0, 39.99) | 0; return Math.max(prof[b], prof[Math.max(0, b - 1)], prof[Math.min(39, b + 1)]) || .05 };
  // distance of every face vertex to the neck seam: face shaping fades to zero there
  Bk.seam = new Float32Array(nv).fill(1);
  for (const v of face) { let d = 9; const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; for (const q of neck) { const e = Math.hypot(x - pos[q * 3], y - pos[q * 3 + 1], z - pos[q * 3 + 2]); if (e < d) d = e } Bk.seam[v] = smooth(.004, .03, d) }
  return Bk;
}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v }
function lerp(a, b, t) { return a + (b - a) * t }
function smooth(e0, e1, x) { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t) }

// =========================================================================================
// 2. Shared materials: one toon material reads the atlas and per-vertex colours
// =========================================================================================
// Per-vertex attributes: cA (rgb, stored /2 so it can brighten), cB (rgb + mode in alpha), cC (rgba).
// Modes: 0 image x cA · 1 pattern mask: mix(cA, cB, R), then mix with cC by G, shaded by B
//        2 face: skin x cA, painted hair x cB (atlas alpha = skin) · 3 face detail overlay · 4 unlit glow
const M_IMG = 0, M_MASK = 1, M_FACE = 2, M_OVER = 3, M_GLOW = 4;
const MATS = {};
let GRAD = null;
function toonMat(kind, morph) {
  const key = kind + (morph ? 'm' : '');
  if (MATS[key]) return MATS[key];
  if (!GRAD) { GRAD = new T.DataTexture(new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255, 255, 255, 255, 255]), 4, 1, T.RGBAFormat); GRAD.magFilter = GRAD.minFilter = T.NearestFilter; GRAD.needsUpdate = true }
  let m;
  if (kind === 'line') {
    m = new T.MeshBasicMaterial({ color: 0x241a30, side: T.BackSide, skinning: true, morphTargets: !!morph });
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(objectNormal) * 0.0026;') };
  } else {
    const blend = kind === 'blend';
    m = new T.MeshToonMaterial({ gradientMap: GRAD, map: ATL.tex, skinning: true, morphTargets: !!morph, side: T.DoubleSide, transparent: blend, depthWrite: !blend, alphaTest: blend ? 0.02 : .5, polygonOffset: blend, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    m.extensions = { derivatives: true };
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 cA; attribute vec4 cB; attribute vec4 cC; varying vec3 vA; varying vec4 vB; varying vec4 vC;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n vA = cA * 2.0; vB = cB; vC = cC;');
      const P = ATL.pat, f = x => x.toFixed(1);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vA; varying vec4 vB; varying vec4 vC;\n#define PCOLS ' + f(P.cols) + '\n#define PPITCH ' + f(P.pitch) + '\n#define PPAD ' + f(P.pad) + '\n#define PPS ' + f(P.ps) + '\n#define ATLS vec2(' + f(ATL.w) + ',' + f(ATL.h) + ')')
        .replace('#include <map_fragment>', `
  float md = floor(vB.a * 255.0 + 0.5); vec3 col = vec3(1.0); float al = 1.0; vec3 emi = vec3(0.0); vec4 tx;
  if (md > 0.5 && md < 1.5) {
    // pattern tiles repeat around a garment: vUv is (around x repeats, down); the tile index rides in cC.a
    float ti = floor(vC.a * 255.0 + 0.5); vec2 cell = vec2(mod(ti, PCOLS), floor(ti / PCOLS));
    vec2 org = (cell * PPITCH + PPAD) / ATLS, sz = vec2(PPS) / ATLS;
    vec2 gu = org + vec2(vUv.x, vUv.y) * sz, au = org + vec2(fract(vUv.x), clamp(vUv.y, 0.004, 0.996)) * sz;
    #if __VERSION__ >= 300
      tx = textureGrad(map, au, dFdx(gu), dFdy(gu));
    #else
      tx = texture2D(map, au);
    #endif
    col = mix(mix(vA, vB.rgb, tx.r), vC.rgb, tx.g) * (0.6 + 0.8 * tx.b);
  } else tx = texture2D(map, vUv);
  if (md < 0.5) { col = tx.rgb * vA; al = tx.a; }
  else if (md < 1.5) { }
  else if (md < 2.5) { col = tx.rgb * mix(vB.rgb, vA, tx.a); }
  else if (md < 3.5) { float a1 = tx.r * vB.r, a2 = tx.g * vB.g, a3 = tx.b * vB.b, a4 = (1.0 - tx.a) * vC.a, sm = a1 + a2 + a3 + a4;
    col = (vA * 0.7 * a1 + vA * vec3(0.8, 0.64, 0.52) * a2 + vC.rgb * a3 + vA * vec3(1.12, 0.84, 0.84) * a4) / max(sm, 1e-4); al = clamp(sm, 0.0, 1.0); }
  else { col = tx.rgb * vA; al = tx.a; emi = col * 0.85; }
  diffuseColor.rgb *= col; diffuseColor.a *= al;`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += emi;');
    };
  }
  m.name = 'oortNPC_' + key;
  return MATS[key] = m;
}
const HIDDEN = new T.MeshBasicMaterial({ visible: false });

// =========================================================================================
// 3. Assembler: everything for one character goes into one buffer set
// =========================================================================================
class Asm {
  constructor(base, lod) { this.b = base; this.lod = lod; this.P = []; this.N = []; this.U = []; this.SI = []; this.SW = []; this.A = []; this.Bc = []; this.Cc = []; this.iO = []; this.iB = []; this.iL = []; this.mo = { Blink: [], A: [], Fun: [], Joy: [] }; this.n = 0 }
  // p, n: arrays[3]; uv[2]; si: bone indices[4]; sw[4]; a: rgb (0..2); bc: [r,g,b,mode]; cc: [r,g,b,a]
  v(p, n, uv, si, sw, a, bc, cc) {
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.U.push(uv[0], uv[1]);
    this.SI.push(si[0], si[1], si[2], si[3]); this.SW.push(sw[0], sw[1], sw[2], sw[3]);
    this.A.push(a[0] / 2, a[1] / 2, a[2] / 2); this.Bc.push(bc[0], bc[1], bc[2], bc[3] / 255); this.Cc.push(cc[0], cc[1], cc[2], cc[3]);
    return this.n++;
  }
  tri(a, b, c, pass, line) { (pass === 'B' ? this.iB : this.iO).push(a, b, c); if (line) this.iL.push(a, b, c) }
}
function tileUV(name, u, v) { const t = ATL.t[name]; if (!t) throw new Error('OortNPC: no atlas tile ' + name); return [(t[0] + u * t[2]) / ATL.w, (t[1] + v * t[3]) / ATL.h] }
const ZERO4 = [0, 0, 0, 0], ONE3 = [1, 1, 1];
const pidx = name => { const i = ATL.pat.idx[name]; if (i == null) throw new Error('OortNPC: no pattern ' + name); return i / 255 };
// patterns that may repeat around a garment (the rest carry a front panel, an emblem or a pocket)
const HEMS = { P_hem: .13, P_hemGlyph: .2, P_cuff: .15, P_robeFront: .1, P_robeOpen: .2, P_cloak: .16 }, HEMK = { P_hem: .86, P_hemGlyph: .78, P_cuff: .7, P_robeFront: .9, P_robeOpen: .8, P_cloak: .86 };
const REPEATS = { P_solid: 1, P_hem: 1, P_hemGlyph: 1, P_cuff: 1, P_band: 1, P_glyphBand: 1, P_patches: 1, P_stripes: 1, P_checks: 1, P_belt: 1, P_grain: 1, P_hood: 1 };

// =========================================================================================
// 4. Genome: everything about a person, made from a seed, as plain JSON
// =========================================================================================
// Spec tables: Notion "Content: Character Appearance Specs" v1.0 (body B1-B6, face F1-F6, hair H01-H12,
// eyes E01-E12, accessories A01-A10, layered garb per class, children and elders).
const SPEC = {
  scholar: [['slim', 7.5, 'narrow spectacles', ['H04', 'H06', 'H09']], ['average', 7.5, 'round smile', ['H01', 'H05', 'H11']], ['tallthin', 7.8, 'longjaw sharpbrow', ['H03', 'H08']], ['stooped', 7.3, 'tired', ['H02', 'H10']], ['slim', 7.5, 'keen', ['H07', 'H12']], ['broad', 7.4, 'wide calm', ['H05', 'H09']]],
  seer: [['slim', 7.6, 'hollow', ['H10', 'H12']], ['average', 7.5, 'calm', ['H08', 'H11']], ['tall', 7.9, 'long scars', ['H03', 'H09']], ['elder', 7.2, 'lines veiled', ['H10', 'H12']], ['slim', 7.5, 'pale dreamy', ['H06', 'H07']], ['broad', 7.4, 'strongjaw stern', ['H02', 'H11']]],
  court: [['tallslim', 8.0, 'highcheek calm', ['H10']], ['tallbroad', 7.9, 'strongbrow', ['H08', 'H11']], ['tall', 7.7, 'sharpbrow', ['H06', 'H09']], ['average', 7.5, 'kind', ['H04', 'H05']], ['tall', 7.9, 'lines', ['H12']], ['slim', 7.8, 'sly', ['H07', 'H03']]],
  steward: [['average', 7.5, 'beard precise', ['H02', 'H08']], ['broad', 7.4, 'round smile', ['H05', 'H11']], ['slim', 7.6, 'long serious', ['H06', 'H12']], ['elder', 7.2, 'lines', ['H10', 'H09']], ['tall', 7.8, 'sharp', ['H03', 'H07']], ['average', 7.5, 'young', ['H01', 'H04']]],
  warden: [['broadstrong', 7.6, 'scar', ['H02', 'H05']], ['lean', 7.5, 'narroweyes', ['H07', 'H12']], ['tall', 7.8, 'long stern', ['H03', 'H08']], ['average', 7.5, 'round kind', ['H01', 'H04']], ['stocky', 7.2, 'heavybrow', ['H11', 'H06']], ['slim', 7.6, 'calm', ['H09', 'H10']]],
  builder: [['stockyarms', 7.2, 'dust', ['H01', 'H05']], ['average', 7.4, 'smile', ['H04', 'H07']], ['lean', 7.4, 'squint', ['H02', 'H08']], ['broadold', 7.2, 'stubble scars lines', ['H10', 'H12']], ['average', 7.3, 'round freckles', ['H06', 'H09']], ['tallthin', 7.5, 'calm', ['H03', 'H11']]],
  baker: [['round', 7.3, 'round warm', ['H05', 'H11']], ['average', 7.4, 'smile', ['H01', 'H04']], ['broad', 7.4, 'calm', ['H02', 'H09']], ['elder', 7.2, 'lines kind', ['H10', 'H12']], ['slim', 7.5, 'young', ['H06', 'H07']], ['stocky', 7.2, 'round', ['H08', 'H03']]],
  merchant: [['average', 7.5, 'smile', ['H04', 'H07']], ['round', 7.3, 'round smile', ['H05', 'H11']], ['slim', 7.6, 'sly narroweyes', ['H06', 'H09']], ['tall', 7.8, 'sharp', ['H03', 'H08']], ['elder', 7.2, 'spectacles lines', ['H10', 'H12']], ['average', 7.5, 'freckles', ['H01', 'H02']]],
  artisan: [['lean', 7.5, 'keen', ['H02', 'H07']], ['broadstrong', 7.4, 'scar', ['H01', 'H05']], ['average', 7.5, 'bright', ['H04', 'H09']], ['tall', 7.7, 'calm', ['H06', 'H11']], ['elder', 7.2, 'lines', ['H10', 'H12']], ['stocky', 7.3, 'round smile', ['H03', 'H08']]],
  commoner: [['average', 7.5, 'smile', ['H01', 'H04']], ['slim', 7.5, 'calm', ['H06', 'H07']], ['broad', 7.4, 'round', ['H02', 'H09']], ['round', 7.3, 'kind', ['H05', 'H11']], ['tall', 7.7, 'sharp', ['H03', 'H08']], ['average', 7.4, 'freckles', ['H04', 'H12']]]
};
const ROLES = { builder: ['mason', 'hodman', 'sawyer', 'carpenter'], baker: ['baker', 'miller', 'farmer'], artisan: ['cobbler', 'dyer', 'glassblower', 'chandler'], court: ['courtier', 'herald', 'noble'], merchant: ['trader', 'grocer', 'cloth seller'], scholar: ['scholar', 'archivist', 'gauge reader'], seer: ['seer', 'flow reader'], warden: ['warden', 'lamp warden'], steward: ['steward', 'clerk'], commoner: ['townsfolk'] };
NPC.classes = Object.keys(SPEC);
// game classes -> spec classes
const GAMECLS = { worker: 'builder', ruler: 'court', common: null };
const EYES = { E01: [0x9fb4c8, 'almond'], E02: [0xd89a3a, 'round'], E03: [0x2f9c9c, 'long'], E04: [0x33c8e8, 'round'], E05: [0x2b3270, 'hooded'], E06: [0x6a4428, 'round'], E07: [0x8a7a3a, 'deep'], E08: [0xc8ccd8, 'narrow'], E09: [0x7a6e98, 'hooded'], E10: [0x4f9c8e, 'narrow'], E11: [0xdfe4ea, 'wide'], E12: [0x8fb8e8, 'long'] };
const CLASS_EYES = { scholar: ['E01', 'E01', 'E06', 'E07', 'E09'], seer: ['E03', 'E03', 'E04', 'E11', 'E09'], court: ['E05', 'E08', 'E01', 'E09'], steward: ['E06', 'E01', 'E05', 'E07'], warden: ['E05', 'E05', 'E06', 'E07'], builder: ['E06', 'E06', 'E07', 'E01'], baker: ['E06', 'E06', 'E02', 'E07'], merchant: ['E07', 'E07', 'E06', 'E02'], artisan: ['E10', 'E10', 'E06', 'E07'], commoner: ['E06', 'E07', 'E01', 'E02', 'E09'] };
const HAIRCOL = { H01: [0x3a2a22, 0x14121a, 0x8a8a90], H02: [0x5a3a22, 0x8a3a22], H03: [0x14121a, 0x1c1c34], H04: [0x7a4a26, 0xc8963c], H05: [0x5a3a22, 0xc8a44a], H06: [0x2f7f80, 0x24366e], H07: [0x9a9aa4, 0xc4c6cc], H08: [0x14121a, 0x6a2020], H09: [0x8a3a1c, 0xb05a2a], H10: [0xe8ecf4, 0xa8aab4], H11: [0x5a3a22, 0x2a2a50], H12: [0xeeeeee, 0xa8aab4, 0x8a7a6a] };
// target skin colours, porcelain to deep brown
const SKINS = [[1, .93, .86], [.99, .87, .77], [.96, .8, .69], [.86, .68, .55], [.76, .57, .44], [.62, .44, .33], [.48, .33, .25], [.38, .26, .2]];

function genome(seed, opt = {}) {
  seed = typeof seed === 'number' ? seed >>> 0 : hash32(seed);
  let cls = opt.cls || 'commoner';
  if (cls in GAMECLS) cls = GAMECLS[cls] || null;
  const r = rng(hash32('oort-npc', seed, opt.cls || ''));
  if (!cls || !SPEC[cls]) cls = r.w({ baker: 3, commoner: 4, merchant: 1, artisan: 1 });
  const age = opt.age || r.w({ adult: 72, elder: 15, child: 13 });
  const sex = opt.sex || (r.chance(.5) ? 'f' : 'm');
  const base = sex === 'm' ? 'C' : r.pick(['A', 'B']);
  const role = opt.role || r.pick(ROLES[cls]);
  const id = r() * 6 | 0, row = SPEC[cls][id];
  let build = row[0], heads = row[1], notes = row[2].split(' '), hairIds = row[3];
  if (age === 'elder') { heads = 7.2; if (!/elder|old/.test(build)) build = build === 'slim' ? 'slim' : 'elder' }
  const g = { v: 1, seed, cls, role, age, sex, base, ids: { body: 'B' + (id + 1), face: 'F' + (id + 1) }, notes };
  // ---- body
  const bd = { height: 1, girth: 1, chest: 1, hips: 1, shoulders: 1, armLen: 1, armGirth: 1, legLen: 1, legGirth: 1, neck: 1, head: 1, hand: 1, belly: 0, stoop: 0, scale: 1 };
  const hf = heads / 7.5; bd.legLen = 1 + (hf - 1) * 1.5; bd.height = hf;
  const B_ = { slim: { girth: .9, chest: .92, shoulders: .95, armGirth: .9, legGirth: .92 }, average: {}, tall: { legLen: 1.04 }, tallthin: { legLen: 1.05, girth: .9, armGirth: .9, legGirth: .92 }, tallslim: { legLen: 1.05, girth: .92 }, tallbroad: { legLen: 1.03, girth: 1.1, shoulders: 1.1, armGirth: 1.1 },
    broad: { girth: 1.12, chest: 1.1, shoulders: 1.1, armGirth: 1.12, legGirth: 1.08 }, broadstrong: { girth: 1.12, chest: 1.14, shoulders: 1.14, armGirth: 1.2, legGirth: 1.1, hand: 1.06 }, broadold: { girth: 1.12, shoulders: 1.06, armGirth: 1.1, belly: .02 },
    stocky: { girth: 1.14, chest: 1.1, legGirth: 1.12, armGirth: 1.12, neck: 1.1 }, stockyarms: { girth: 1.12, armGirth: 1.25, shoulders: 1.1, hand: 1.08 }, round: { girth: 1.16, hips: 1.1, belly: .045, armGirth: 1.1, legGirth: 1.1, neck: 1.08 },
    lean: { girth: .93, armGirth: .95, legGirth: .95 }, stooped: { stoop: .1 }, elder: { stoop: .14, shoulders: .96, girth: 1.02 } }[build] || {};
  Object.assign(bd, B_);
  for (const k of ['girth', 'shoulders', 'armGirth', 'legGirth']) bd[k] *= 1 + r.n() * .03;
  bd.legLen *= 1 + r.n() * .02; bd.belly = Math.max(0, bd.belly + (r.chance(.15) ? r.range(.005, .025) : 0));
  if (sex === 'f') bd.hips *= 1 + r.n() * .03;
  bd.scale = (sex === 'f' ? 1.06 : 1) * (1 + r.n() * .025);
  if (age === 'elder') { bd.stoop = Math.max(bd.stoop, .12 + r() * .06); bd.legLen *= .98 }
  if (age === 'child') { const yr = 5 + r() * 7; g.years = yr | 0; const t = (yr - 5) / 7; Object.assign(bd, { legLen: .7 + t * .1, armLen: .8 + t * .08, height: .78, girth: .92, chest: .88, shoulders: .84, hips: .92, head: 1.36 - t * .12, neck: .84, hand: .85, belly: 0, stoop: 0 }); bd.scale = (.66 + t * .14) * (sex === 'f' ? 1.04 : 1) }
  else g.years = age === 'elder' ? 62 + (r() * 22 | 0) : 18 + (r() * 38 | 0);
  g.body = bd;
  // ---- face
  const has = w => notes.includes(w);
  const fc = { jaw: 1, chin: 0, cheek: 0, eyeS: 1, eyeSY: 1, eyeTilt: 0, eyeGap: 0, eyeY: 0, browY: 0, browTilt: 0, mouthW: 1, faceLen: 1, elf: 0, wrinkle: 0, freckle: 0, stubble: 0, scar: 0, blush: 0 };
  fc.jaw = 1 + r.n() * .035; fc.eyeS = 1 + r.n() * .04; fc.eyeSY = 1 + r.n() * .05; fc.eyeTilt = r.n() * .06; fc.eyeGap = r.n() * .002; fc.browY = r.n() * .002; fc.browTilt = r.n() * .05; fc.mouthW = 1 + r.n() * .06; fc.faceLen = 1 + r.n() * .025; fc.chin = r.n() * .003;
  if (has('narrow')) fc.jaw *= .93; if (has('wide') || has('strongjaw')) fc.jaw *= 1.07; if (has('round')) { fc.cheek += .004; fc.jaw *= 1.04 }
  if (has('longjaw') || has('long')) { fc.chin += .005; fc.faceLen *= 1.04 } if (has('sharpbrow') || has('stern') || has('strongbrow') || has('heavybrow')) { fc.browTilt += .12; fc.browY -= .0015 }
  if (has('tired')) { fc.eyeSY *= .9; fc.eyeTilt -= .08 } if (has('keen') || has('narroweyes') || has('squint') || has('sly')) fc.eyeSY *= .84; if (has('kind') || has('calm')) fc.browTilt -= .06;
  if (has('hollow')) fc.cheek -= .003; if (has('highcheek')) fc.cheek += .002; if (has('smile')) fc.mouthW *= 1.06; if (has('young') || has('bright') || has('dreamy')) fc.eyeS *= 1.04;
  if (has('freckles') || r.chance(.12)) fc.freckle = .5 + r() * .5; if (has('scar') || has('scars') || (cls === 'warden' && r.chance(.25))) fc.scar = .8; if (has('lines')) fc.wrinkle = .55;
  if (has('dust')) fc.stubble = .2;
  if (age === 'elder') { fc.wrinkle = .7 + r() * .3; fc.eyeS *= .96; fc.eyeTilt -= .04; fc.jaw *= 1.02; fc.faceLen *= 1.02 }
  if (age === 'child') { fc.eyeS *= 1.16; fc.eyeSY *= 1.05; fc.faceLen *= .9; fc.jaw *= .92; fc.chin = -.004; fc.cheek += .002; fc.wrinkle = 0; fc.scar = 0; fc.blush = .5 }
  if (r.chance(.05) && age !== 'child') fc.elf = .55 + r() * .45;
  g.face = fc;
  // ---- skin, eyes
  const sk = r.chance(.06) ? SKINS[r() * 3 | 0] : SKINS[r() * SKINS.length | 0];
  g.skin = sk.map(v => clamp(v * (1 + r.n() * .03), 0, 1));
  let eid = age === 'child' ? r.pick(['E02', 'E06']) : r.pick(CLASS_EYES[cls]);
  if (age === 'elder' && r.chance(.25)) eid = cls === 'seer' ? 'E11' : 'E05';
  const ec = EYES[eid];
  g.eyes = { id: eid, c: jit(ec[0], r, .01, .05, .05), shape: ec[1], glow: eid === 'E04', iris: eid === 'E11' ? 'cloud' : eid === 'E12' ? 'slit' : r.w({ base: 5, soft: 2, ring: 2 }), line: r.w({ own: 6, A: 1, B: 1, C: 1 }) };
  if (r.chance(.015)) g.eyes.c2 = jit(r.pick([0x6a4428, 0x3a6a9a, 0x4f9c8e, 0xd89a3a]), r);
  const shp = { almond: [1, .92, .06], round: [1.03, 1.08, 0], long: [1.06, .9, .05], hooded: [1, .84, -.03], deep: [.97, .92, 0], narrow: [1, .8, .04], wide: [1.06, 1.04, -.02] }[ec[1]];
  fc.eyeS *= shp[0]; fc.eyeSY *= shp[1]; fc.eyeTilt += shp[2];
  // ---- hair
  let hid = age === 'child' ? r.pick(['H01', 'H04', 'H09']) : r.pick(hairIds);
  if (age === 'elder') hid = r.pick(['H10', 'H12', hid, hid]);
  let hc = jit(r.pick(HAIRCOL[hid]), r, .02, .1, .06);
  if (age === 'elder') hc = jit(r.pick([0xd4d6dc, 0xb8bac2, 0xeeeeee, 0x9a9aa2]), r, .01, .03, .04);
  if (age === 'adult' && g.years > 45 && r.chance(.5)) hc = mixH(hc, 0xb8bac2, .35);
  g.hair = { id: hid, c: hc, bald: sex === 'm' && age === 'elder' && r.chance(.35) ? r.range(.6, 1) : 0, vol: 1 + r.n() * .02 };
  g.brow = { tile: age === 'elder' || has('heavybrow') ? 'Brow_bushy' : sex === 'm' ? (r.chance(.6) ? 'BrowC' : 'Brow_thick') : r.pick(['BrowA', 'BrowB', 'BrowA']), c: mulH(hc, age === 'elder' ? 1 : .8) };
  // ---- beard
  let bs = 'none';
  if (sex === 'm' && age !== 'child') bs = has('beard') ? r.pick(['short', 'goatee', 'full']) : r.w(age === 'elder' ? { none: 3, stubble: 2, short: 2, full: 3, long: 3, mustache: 1 } : { none: 9, stubble: 4, short: 2, goatee: 2, full: 2, mustache: 1 });
  if (has('stubble') && bs === 'none') bs = 'stubble';
  g.beard = { style: bs, c: mulH(hc, age === 'elder' ? .9 : .78), len: r.range(.8, 1.2) };
  if (bs === 'stubble') fc.stubble = Math.max(fc.stubble, .55 + r() * .3); else if (bs !== 'none') fc.stubble = Math.max(fc.stubble, .35);
  // ---- clothes, by class
  g.garb = dress(cls, role, g, r);
  return g;
}

// ---------- garb recipes ------------------------------------------------------------------------
// Pieces use anchors resolved at build: numbers are metres in the base's rest space, ['hip', -.2] is an
// offset from a landmark (hip, ch, uc, nk, kn, an).
function dress(cls, role, g, r) {
  const P = PAL, kid = g.age === 'child', fem = g.sex === 'f', old = g.age === 'elder';
  const J = h => jit(h, r, .012, .05, .045), wear = (h, t) => mixH(h, P.limestone, t);
  const O = { body: {}, pieces: [], props: [], hide: [] };
  const sk = hex(g.skin);
  REG.forEach(k => O.body[k] = sk);
  const piece = (t, o) => (O.pieces.push(Object.assign({ t }, o)), o);
  const prop = (t, o = {}) => O.props.push(Object.assign({ t }, o));
  const trousers = (c, loose = .012, tile = 'P_solid') => { O.body.uleg = O.body.lleg = c; if (r.chance(.6) || loose > .015) piece('trousers', { loose, tile, c: [c, mulH(c, .8), P.brass] }) };
  const boots = (c, h = .12) => { O.body.foot = c; piece('boots', { h, c: [c, mulH(c, .75), P.brass], tile: 'P_band' }) };
  const shirt = (c, longSleeve = true) => { O.body.torso = c; O.body.uarm = c; if (longSleeve) O.body.larm = c };
  const skirtOrTrousers = (c) => { if (fem && r.chance(.55)) piece('gown', { top: 0, hem: ['an', r.range(.01, .12)], flare: .1, tile: r.pick(['P_hem', 'P_solid', 'P_stripes']), c: [c, mulH(c, .78), wear(c, .5)] }); else trousers(c, r.chance(.5) ? .02 : .012) };
  if (kid) {
    const parent = { scholar: P.indigo, seer: P.deep, court: P.indigo, steward: P.indigo, warden: P.slate, builder: P.timber, baker: P.terracotta, merchant: P.verdigris, artisan: P.indigo, commoner: r.pick([P.verdigris, P.terracotta, P.indigo]) }[cls];
    const tun = r.chance(.5) ? J(P.limestone) : J(r.pick([0xcfe0d8, 0xe8c9b0, 0xc9d6ec, P.straw, 0xd8d0e4, 0xb8d4c8])), dress = fem && r.chance(.6);
    shirt(tun, r.chance(.5));
    piece('gown', { hem: dress ? ['kn', r.range(-.14, -.02)] : ['hip', -.16], flare: dress ? .1 : .06, pad: .012, tile: r.pick(['P_hem', 'P_hem', 'P_stripes', 'P_checks']), c: [tun, J(parent), P.brass] });
    if (r.chance(.5)) piece('sleeves', { len: .45, wide: .01, tile: 'P_cuff', c: [tun, J(parent), P.brass] });
    const leg = J(r.pick([0x5a4a3a, 0x4a5488, 0x6b5a48, 0x7a6a5a, 0x3f4560])); O.body.uleg = O.body.lleg = leg;
    if (!dress && r.chance(.4)) O.body.lleg = hex(g.skin);
    boots(J(r.pick([P.darkLeather, P.leather])), .08);
    piece('band', { y: ['hip', .09], pad: .028, h: .035, tile: 'P_solid', c: [J(P.leather), 0, 0] });
    if (r.chance(.2)) prop('lantern', { c: P.brass });
    O.hide.push('torso');
    return O;
  }
  switch (cls) {
    case 'scholar': {
      const blue = J(r.pick([P.indigo, 0x27386f, 0x1f2f6b])), inner = J(P.plaster);
      shirt(inner); trousers(blue); boots(J(P.darkLeather), .1);
      piece('gown', { hem: ['an', r.range(.0, .08)], flare: .13, tile: 'P_hemGlyph', c: [inner, J(P.comet), P.brass] });
      piece('gown', { hem: ['an', r.range(.12, .3)], flare: .15, pad: .028, loose: .02, a0: .5, a1: 2 * PI - .5, tile: 'P_robeOpen', c: [blue, J(P.comet), P.brass] });
      piece('sleeves', { wide: r.range(.03, .055), tile: 'P_cuff', c: [inner, blue, P.brass] });
      piece('band', { y: ['hip', .1], pad: .05, h: .045, tile: 'P_belt', c: [J(P.leather), 0, P.brass] });
      if (r.chance(.65) || g.notes.includes('spectacles')) prop('spectacles', { c: P.brass });
      prop(r.chance(.5) ? 'scrollcase' : 'pouch', { c: J(P.leather) });
      if (r.chance(.3)) prop('cap', { c: blue, c2: P.brass });
      O.hide.push('torso', 'uarm', 'larm', 'uleg', 'lleg');
      break;
    }
    case 'seer': {
      const robe = J(P.deep), under = J(P.limestone), trim = J(P.comet);
      shirt(under); trousers(robe);
      O.body.foot = J(P.darkLeather);
      piece('gown', { hem: ['an', r.range(-.02, .04)], flare: .17, tile: 'P_robeFront', c: [robe, trim, P.brass] });
      piece('sleeves', { wide: r.range(.05, .08), drop: r.range(0, .02), tile: 'P_cuff', c: [robe, trim, P.brass] });
      piece('band', { y: ['hip', .1], pad: .05, h: .05, tile: 'P_glyphBand', c: [J(P.indigo), trim, P.brass] });
      if (r.chance(.6) || g.hair.id === 'H11') { piece('hood', { tile: 'P_hood', c: [robe, trim, P.brass] }); g.hair.hood = 1 }
      if (r.chance(.4)) piece('gown', { hem: ['kn', -.12], flare: .2, back: .12, pad: .04, loose: .045, a0: 1.15, a1: 2 * PI - 1.15, legs: .25, tile: 'P_cloak', c: [J(P.plaster), J(P.indigo), P.brass] });
      prop('collar', { c: P.brass });
      if (r.chance(.5)) { prop('staff', { c: P.brass, orb: P.cyan }); O.hold = 1 } else prop('pouch', { c: J(P.leather) });
      O.hide.push('torso', 'uarm', 'larm', 'uleg', 'lleg');
      break;
    }
    case 'court': {
      const iv = J(P.plaster), ind = J(P.indigo);
      shirt(iv); trousers(ind); boots(P.brass, .06);
      piece('gown', { hem: ['an', -.03], flare: .2, tile: 'P_robeFront', c: [iv, ind, P.brass] });
      piece('gown', { hem: ['an', .02], flare: .26, back: .3, pad: .02, loose: .025, a0: .45, a1: 2 * PI - .45, legs: .3, tile: 'P_robeOpen', c: [ind, J(P.comet), P.brass] });
      piece('sleeves', { wide: .06, tile: 'P_cuff', c: [iv, ind, P.brass] });
      piece('band', { y: ['hip', .1], pad: .05, h: .065, tile: 'P_glyphBand', c: [mulH(P.brass, .8), P.brass, 0xe6c477] });
      prop('collar', { c: P.brass, big: 1 });
      prop(role === 'noble' && r.chance(.5) ? 'sunring' : 'circlet', { c: P.brass, gem: P.cyan });
      if (r.chance(.25)) { prop('staff', { c: P.brass, orb: P.cyan, tall: 1 }); O.hold = 1 }
      O.hide.push('torso', 'uarm', 'larm', 'uleg', 'lleg');
      break;
    }
    case 'steward': {
      const sh = J(P.limestone), coat = J(P.indigo);
      shirt(sh); trousers(J(r.pick([P.indigo, P.slate, 0x2a2438])), .015); boots(J(P.darkLeather), .16);
      piece('gown', { hem: ['hip', -.2], flare: .04, pad: .012, tile: 'P_solid', c: [sh, sh, sh] });
      piece('gown', { hem: ['kn', r.range(.02, .1)], flare: .06, pad: .026, loose: .012, a0: .2, a1: 2 * PI - .2, tile: 'P_coat', c: [coat, mulH(coat, 1.35), P.brass] });
      piece('sleeves', { wide: .015, tile: 'P_cuff', c: [coat, coat, P.brass] });
      piece('band', { y: ['hip', .1], pad: .04, h: .04, tile: 'P_belt', c: [J(P.leather), 0, P.brass] });
      prop('chain', { c: P.brass });
      if (r.chance(.3)) prop('cap', { c: coat, c2: P.brass });
      if (r.chance(.3)) prop('spectacles', { c: P.brass });
      O.hide.push('torso', 'uarm', 'larm', 'uleg', 'lleg');
      break;
    }
    case 'warden': {
      const tun = J(P.slate), cloak = J(P.plaster), ind = J(P.indigo);
      shirt(tun); trousers(ind, .014); boots(J(P.darkLeather), .2);
      piece('gown', { hem: ['hip', -.2], flare: .05, pad: .018, fold: .02, tile: 'P_hem', c: [tun, mulH(tun, .8), P.brass] });
      piece('sleeves', { wide: .012, tile: 'P_cuff', c: [tun, ind, P.brass] });
      piece('gown', { hem: ['an', r.range(.12, .3)], flare: .2, back: .12, pad: .045, loose: .045, a0: 1.15, a1: 2 * PI - 1.15, legs: .25, tile: 'P_cloak', c: [cloak, ind, P.brass] });
      piece('band', { y: ['hip', .1], pad: .045, h: .05, tile: 'P_belt', c: [J(P.leather), 0, P.brass] });
      piece('strap', { tile: 'P_belt', c: [J(P.leather), 0, P.brass] });
      prop('pauldrons', { c: P.brass, c2: P.slate });
      if (r.chance(.45)) prop('helm', { c: P.brass, c2: ind }); else if (r.chance(.5)) prop('band', { c: ind, c2: P.brass });
      if (role === 'lamp warden' || r.chance(.35)) prop('lantern', { c: P.brass, pole: 1 }); else prop('spear', { c: P.timber, c2: P.steel });
      O.hold = 1;
      O.hide.push('torso', 'uarm', 'larm', 'uleg', 'lleg');
      break;
    }
    case 'builder': {
      const tun = wear(J(P.limestone), r() * .2), apron = J(P.timber), tr = wear(J(r.pick([P.indigo, 0x3f4560, 0x5a4a3a])), .25 + r() * .2);
      shirt(tun, false); O.body.larm = hex(g.skin);
      trousers(tr, .016, r.chance(.5) ? 'P_patches' : 'P_solid'); O.pieces[O.pieces.length - 1] && (O.pieces[O.pieces.length - 1].c = [tr, J(P.rust), P.rust]);
      boots(J(P.darkLeather), r.range(.1, .18));
      piece('gown', { hem: ['hip', -.18], flare: .04, fold: .03, pad: .014, tile: r.chance(.5) ? 'P_patches' : 'P_hem', c: [tun, J(P.rust), mulH(tun, .8)] });
      piece('sleeves', { len: .42, wide: .012, tile: 'P_cuff', c: [tun, tun, mulH(tun, .85)] });
      piece('apron', { top: ['uc', 0], hem: ['hip', -.32], tile: 'P_apron', c: [apron, mulH(apron, .75), P.brass] });
      piece('band', { y: ['hip', .09], pad: .034, h: .05, tile: 'P_belt', c: [J(P.darkLeather), 0, P.brass] });
      if (r.chance(.6)) piece('strap', { tile: 'P_solid', c: [J(0xb8a27a), 0, 0], rope: 1 });
      if (role === 'mason' || role === 'hodman') prop('hod', { c: P.timber });
      if (role === 'carpenter' || role === 'sawyer' || r.chance(.3)) prop('toolroll', { c: J(P.leather) });
      prop(r.pick(['cap', 'wrap', 'none', 'none']), { c: J(r.pick([P.limestone, P.rust, P.indigo])), c2: P.timber });
      if (role === 'mason' || g.notes.includes('dust')) g.face.stubble = Math.max(g.face.stubble, 0);
      O.hide.push('torso', 'uarm', 'uleg', 'lleg');
      break;
    }
    case 'baker': {
      const sh = J(P.plaster), apron = J(P.limestone), band = J(P.terracotta);
      if (role === 'farmer') {
        const c = J(r.pick([0x9c8a6a, 0x6f8f84, P.limestone, 0xb39a78]));
        shirt(c, r.chance(.6)); skirtOrTrousers(J(r.pick([0x5a4a3a, 0x6b5a48, 0x4a5488])));
        piece('gown', { hem: ['hip', -.2], flare: .05, pad: .014, tile: r.chance(.5) ? 'P_checks' : 'P_hem', c: [c, mulH(c, .75), band] });
        piece('sleeves', { len: r.chance(.5) ? .45 : 1, wide: .015, col: c, tile: 'P_solid', c: [c, c, c] });
        piece('band', { y: ['hip', .09], pad: .03, h: .04, tile: 'P_solid', c: [J(P.leather), 0, 0] });
        boots(J(P.leather), .12);
        prop('strawhat', { c: J(P.straw), c2: band });
        if (r.chance(.4)) { prop('hoe', { c: P.timber, c2: P.steel }); O.hold = 1 }
      } else {
        shirt(sh, r.chance(.5)); skirtOrTrousers(J(r.pick([0x5a4a3a, P.terracotta, 0x6b5a48])));
        piece('gown', { hem: ['hip', -.18], flare: .04, pad: .013, tile: 'P_solid', c: [sh, sh, sh] });
        piece('sleeves', { len: .5, wide: .012, tile: 'P_cuff', c: [sh, band, sh] });
        piece('apron', { top: r.chance(.6) ? ['uc', 0] : null, hem: ['kn', -.1], tile: 'P_hem', c: [apron, band, mulH(band, .8)], wide: 1.2 });
        boots(J(P.leather), .08);
        if (role === 'baker') { prop(r.chance(.5) ? 'toque' : 'scarf', { c: J(P.flour), c2: band }); if (r.chance(.6)) prop('basket', { c: J(P.straw) }) }
        else { prop(r.chance(.5) ? 'scarf' : 'cap', { c: J(P.flour), c2: band }); prop('sack', { c: J(P.flour) }) }
        g.face.freckle = Math.max(g.face.freckle, 0);
      }
      O.hide.push('torso', 'uarm');
      break;
    }
    case 'merchant': {
      const sh = J(P.plaster), vest = J(r.pick([P.verdigris, 0x3f7f9c, P.verdigris])), terra = J(P.terracotta);
      shirt(sh); skirtOrTrousers(r.chance(.5) ? terra : J(0x4a4460)); boots(J(P.leather), .1);
      piece('gown', { hem: ['hip', -.16], flare: .04, pad: .012, tile: 'P_solid', c: [sh, sh, sh] });
      piece('gown', { hem: ['hip', r.range(-.3, -.05)], flare: .06, pad: .024, loose: .01, a0: .35, a1: 2 * PI - .35, tile: 'P_patches', c: [vest, terra, P.brass] });
      piece('sleeves', { wide: .035, tile: 'P_cuff', c: [sh, terra, P.brass] });
      piece('band', { y: ['hip', .1], pad: .04, h: .06, tile: 'P_stripes', c: [terra, P.limestone, P.brass] });
      piece('strap', { tile: 'P_solid', c: [J(P.leather), 0, 0] });
      prop('satchel', { c: J(P.leather), c2: P.brass });
      if (r.chance(.3) || g.notes.includes('spectacles')) prop('spectacles', { c: P.brass });
      prop(r.pick(['widehat', 'wrap', 'none']), { c: r.pick([terra, vest, J(P.limestone)]), c2: P.brass });
      if (r.chance(.2)) { prop('lantern', { c: P.brass, pole: 1 }); O.hold = 1 }
      O.hide.push('torso', 'uarm', 'larm');
      break;
    }
    case 'artisan': {
      const sh = J(P.limestone), apron = J(P.indigo), tr = J(r.pick([0x4a4460, 0x5a4a3a]));
      shirt(sh, r.chance(.5)); trousers(tr, .014); boots(J(P.darkLeather), .12);
      piece('gown', { hem: ['hip', -.12], flare: .03, pad: .012, tile: 'P_solid', c: [sh, sh, sh] });
      piece('sleeves', { len: r.chance(.5) ? .45 : .85, wide: .012, tile: 'P_cuff', c: [sh, sh, mulH(sh, .85)] });
      piece('apron', { top: ['uc', .02], hem: ['kn', -.12], tile: 'P_patches', c: [apron, J(P.verdigris), P.brass] });
      piece('band', { y: ['hip', .09], pad: .036, h: .04, tile: 'P_belt', c: [J(P.darkLeather), 0, P.brass] });
      if (role === 'glassblower' || r.chance(.5)) prop('goggles', { c: J(P.darkLeather), c2: P.brass, lens: 0x8fb8e8 }); else prop(r.pick(['cap', 'wrap']), { c: J(P.indigo), c2: P.brass });
      prop('toolroll', { c: J(P.leather) });
      if (role === 'dyer') O.body.hand = mixH(hex(g.skin), r.pick([0x3a4aa8, 0x7a3a8a, 0x2f8f8a]), .55);
      O.hide.push('torso', 'uarm', 'uleg', 'lleg');
      break;
    }
    default: {
      const c = J(r.pick([0x8a7f9c, 0x9c8a6a, 0x6f8f84, 0xb07a62, 0x7a86a8, P.verdigris, P.terracotta])), long = fem && r.chance(.6);
      shirt(c, r.chance(.6));
      if (long) piece('gown', { hem: ['an', r.range(.02, .15)], flare: .12, tile: r.pick(['P_hem', 'P_robeFront', 'P_stripes']), c: [c, J(P.limestone), P.brass] });
      else { piece('gown', { hem: ['hip', -.2], flare: .04, pad: .014, tile: 'P_hem', c: [c, J(P.limestone), P.brass] }); trousers(J(r.pick([0x4f4a44, 0x5a4a3a, 0x3f4560])), .014) }
      piece('sleeves', { wide: .02, len: r.chance(.4) ? .5 : 1, tile: 'P_cuff', c: [c, J(P.limestone), P.brass] });
      piece('band', { y: ['hip', .1], pad: .034, h: .04, tile: 'P_solid', c: [J(P.leather), 0, 0] });
      boots(J(P.leather), .1);
      if (r.chance(.3)) prop(r.pick(['scarf', 'cap', 'strawhat']), { c: J(r.pick([P.limestone, P.terracotta, P.indigo, P.straw])), c2: P.brass });
      if (r.chance(.2)) prop('basket', { c: J(P.straw) });
      O.hide.push('torso', 'uarm');
    }
  }
  if (old && !O.props.some(p => p.t === 'spectacles') && r.chance(.45)) prop('spectacles', { c: P.brass });
  if (r.chance(.12) && !kid) prop('earrings', { c: P.brass });
  return O;
}

// =========================================================================================
// 5. Build: genome -> one skinned mesh
// =========================================================================================
const HAIR = {
  H01: { m: [['C', 1]], f: [['C', 1]], vol: .93 },
  H02: { m: [['C', 1]], f: [['C', 1]] },
  H03: { m: [['B', 1], ['B', 2]], f: [['B', 1], ['B', 2]] },
  H04: { m: [['A', 1], ['A', 2], ['A', 3], ['A', 4]], f: [['A', 1], ['A', 2], ['A', 3], ['A', 4]] },
  H05: { m: [['C', 1]], f: [['A', 1], ['A', 2], ['A', 3]], vol: .97, extra: 'crown' },
  H06: { m: [['A', 1], ['A', 2], ['A', 3], ['B', 2]], f: [['A', 1], ['A', 2], ['A', 3], ['B', 2]] },
  H07: { m: [['C', 1]], f: [['A', 1], ['A', 3], ['A', 4]] },
  H08: { m: [['C', 1]], f: [['A', 1], ['A', 2], ['A', 3]], vol: .95, extra: 'topknot' },
  H09: { m: [['A', 1], ['A', 2], ['A', 3], ['A', 4]], f: [['A', 1], ['A', 2], ['A', 3], ['A', 4]], vol: 1.05, stretch: 1.6 },
  H10: { m: [['B', 1], ['B', 2]], f: [['B', 1], ['B', 2]], vol: 1.02 },
  H11: { m: [['C', 1]], f: [['A', 1], ['A', 2], ['A', 3]], vol: .96, extra: 'tie' },
  H12: { m: [['C', 1]], f: [['A', 1], ['A', 2], ['A', 3]], vol: .96, extra: 'braid' }
};
const BANGS = { A1: 1, A2: 1, B1: 1 };

function resolveY(bs, a) { if (a == null) return null; if (typeof a === 'number') return a; return bs.L[a[0]] + (a[1] || 0) }

function build(g, opt = {}) {
  if (!NPC.ready) throw new Error('OortNPC.init() first');
  const lod = opt.lod == null ? 0 : opt.lod;
  if (lod >= 2) return buildProxy(g, opt);
  const bs = B[g.base], L = bs.L, A = new Asm(bs, lod), F = g.face, morph = lod === 0;
  const skin = g.skin, baseSkin = bs.skin.map(v => v / 255), tint = skin.map((v, i) => v / baseSkin[i]);
  const hair = rgb(g.hair.c), skinRGB = skin;
  const cover = new Set(g.garb.hide || []);
  // ---------------------------------------------------------------- body and face from the base mesh
  const map = new Int32Array(bs.nv).fill(-1), fpos = facePositions(bs, F);
  const bodyGroups = [];
  for (const gr of bs.groups) {
    const n = gr.n;
    if (/^Hair/.test(n)) continue;
    let pass = 'O', mode = M_MASK, tile = 'P_solid', a = ONE3, bc = [0, 0, 0, M_MASK], cc = [0, 0, 0, 0], line = true;
    if (REG.includes(n)) { if (cover.has(n)) continue; const c = rgb(g.garb.body[n] != null ? g.garb.body[n] : hex(skin)); a = c; bc = [c[0], c[1], c[2], M_MASK]; cc = [c[0], c[1], c[2], pidx('P_solid')] }
    else if (n === 'Face') { tile = 'Face' + bs.k; a = tint; const hb = g.hair.bald ? skinRGB.map(v => v * .97) : hair; bc = [hb[0], hb[1], hb[2], M_FACE] }
    else if (n === 'Mouth') { if (lod > 0) continue; tile = 'Mouth' + bs.k; a = tint; bc = [0, 0, 0, M_IMG]; line = false }
    else if (n === 'EyeWhite') { tile = 'EyeWhite' + bs.k; a = g.age === 'elder' ? [1, .97, .9] : [1, 1, 1]; bc = [0, 0, 0, M_IMG]; line = false }
    else if (n === 'IrisL' || n === 'IrisR') { tile = g.eyes.iris === 'base' ? 'Iris' + bs.k : 'Iris_' + g.eyes.iris; const c = rgb(n === 'IrisR' && g.eyes.c2 ? g.eyes.c2 : g.eyes.c); a = c.map(v => v * 1.15); bc = [0, 0, 0, g.eyes.glow ? M_GLOW : M_IMG]; line = false }
    else if (n === 'Eyeline') { tile = 'Eyeline' + (g.eyes.line === 'own' ? bs.k : g.eyes.line); a = [1, 1, 1]; bc = [0, 0, 0, M_IMG]; pass = lod ? 'O' : 'B'; line = false }
    else if (n === 'Brow') { tile = g.brow.tile; a = rgb(g.brow.c).map(v => v * 1.1); bc = [0, 0, 0, M_IMG]; pass = lod ? 'O' : 'B'; line = false }
    else if (n === 'Eyelash' || n === 'Highlight') { if (lod > 0) continue; tile = n + bs.k; a = n === 'Eyelash' ? rgb(g.brow.c) : [1, 1, 1]; bc = [0, 0, 0, M_IMG]; pass = 'B'; line = false }
    else continue;
    bodyGroups.push(n);
    const solid = mode === M_MASK && bc[3] === M_MASK;
    for (let i = gr.s; i < gr.s + gr.c; i += 3) {
      const tv = [];
      for (let k = 0; k < 3; k++) {
        const v = bs.idx[i + k];
        if (map[v] < 0) {
          const p = FACEGRP[n] ? [fpos[v * 3], fpos[v * 3 + 1], fpos[v * 3 + 2]] : [bs.pos[v * 3], bs.pos[v * 3 + 1], bs.pos[v * 3 + 2]];
          const uv = solid ? [bs.uv[v * 2], bs.uv[v * 2 + 1]] : tileUV(tile, bs.uv[v * 2], bs.uv[v * 2 + 1]);
          map[v] = A.v(p, [bs.nrm[v * 3], bs.nrm[v * 3 + 1], bs.nrm[v * 3 + 2]], uv, [bs.si[v * 4], bs.si[v * 4 + 1], bs.si[v * 4 + 2], bs.si[v * 4 + 3]], [bs.sw[v * 4], bs.sw[v * 4 + 1], bs.sw[v * 4 + 2], bs.sw[v * 4 + 3]], a, bc, cc);
        }
        tv.push(map[v]);
      }
      A.tri(tv[0], tv[1], tv[2], pass, line);
    }
  }
  if (morph) for (const nm of ['Blink', 'A', 'Fun', 'Joy']) { const M = bs.morph[nm]; if (!M) continue; for (let i = 0; i < M.ix.length; i++) { const v = M.ix[i]; if (map[v] >= 0) A.mo[nm].push([map[v], M.d[i * 3], M.d[i * 3 + 1], M.d[i * 3 + 2]]) } }
  // ---- face detail overlay: wrinkles, freckles, stubble, scars (soft pass, LOD 0 only)
  const ow = [(F.wrinkle || 0) * .8, (F.freckle || 0) * .5, F.stubble || 0, (F.scar || 0) * .8];
  if (lod === 0 && (ow[0] + ow[1] + ow[2] + ow[3]) > 0) {
    const gr = bs.groups.find(q => q.n === 'Face'), om = new Map;
    for (let i = gr.s; i < gr.s + gr.c; i += 3) {
      const tv = [];
      for (let k = 0; k < 3; k++) {
        const v = bs.idx[i + k];
        if (!om.has(v)) {
          const n = [bs.nrm[v * 3], bs.nrm[v * 3 + 1], bs.nrm[v * 3 + 2]], o = .0005;
          const vi = A.v([fpos[v * 3] + n[0] * o, fpos[v * 3 + 1] + n[1] * o, fpos[v * 3 + 2] + n[2] * o], n, tileUV('Detail', bs.uv[v * 2], bs.uv[v * 2 + 1]), [bs.si[v * 4], bs.si[v * 4 + 1], bs.si[v * 4 + 2], bs.si[v * 4 + 3]], [bs.sw[v * 4], bs.sw[v * 4 + 1], bs.sw[v * 4 + 2], bs.sw[v * 4 + 3]], skinRGB, [ow[0], ow[1], ow[2] * .85, M_OVER], [Math.min(hair[0] * .8, skinRGB[0] * .62), Math.min(hair[1] * .8, skinRGB[1] * .6), Math.min(hair[2] * .8, skinRGB[2] * .6), ow[3]]);
          om.set(v, vi);
          if (morph) for (const nm of ['Blink', 'A', 'Fun', 'Joy']) { const M = bs.morph[nm]; const j = M ? M.lookup || (M.lookup = mkLookup(M)) : null; if (j && j.has(v)) { const q = j.get(v); A.mo[nm].push([vi, M.d[q * 3], M.d[q * 3 + 1], M.d[q * 3 + 2]]) } }
        }
        tv.push(om.get(v));
      }
      A.tri(tv[0], tv[1], tv[2], 'B', false);
    }
  }
  // ---------------------------------------------------------------- hair
  const hairBox = addHair(A, g, bs, lod);
  // ---------------------------------------------------------------- beard
  if (g.beard.style !== 'none' && g.beard.style !== 'stubble') addBeard(A, g, bs, fpos, morph);
  // ---------------------------------------------------------------- garments
  const seg = lod === 0 ? 1 : .5;
  for (const p of g.garb.pieces) addPiece(A, bs, p, seg, g);
  if (g.hair.hood) addHood(A, bs, g, hairBox, seg);
  // ---------------------------------------------------------------- reshape the body (retarget the rest pose)
  const R = retarget(bs, g.body);
  applyRetarget(A, bs, R, g.body);
  // ---------------------------------------------------------------- rigid props, made in the final rest space
  const FL = finalLandmarks(bs, R, F, hairBox, g);
  const hold = g.garb.hold ? holdPoint(bs, R) : null;
  for (const p of g.garb.props) addProp(A, bs, R, FL, p, hold, lod);
  if (g.hair.extra) addHairExtra(A, bs, R, FL, g, lod);
  // ---------------------------------------------------------------- geometry, skeleton, mesh
  return finish(A, bs, R, g, lod, opt, FL);
}
function mkLookup(M) { const m = new Map; for (let i = 0; i < M.ix.length; i++) m.set(M.ix[i], i); return m }

// ---------- face shaping in the base's rest space (jaw, chin, cheeks, eyes, brows, mouth, elf ears)
function facePositions(bs, F) {
  const out = new Float32Array(bs.pos), lm = bs.lm, E = [lm.eyeL, lm.eyeR];
  const grp = bs.vg, gname = bs.groups.map(q => q.n), elf = F.elf ? bs.morph.Elf : null;
  if (elf) for (let i = 0; i < elf.ix.length; i++) { const v = elf.ix[i]; for (let a = 0; a < 3; a++) out[v * 3 + a] += elf.d[i * 3 + a] * F.elf }
  const ey = lm.eyeY, my = lm.mouth[1], cy = lm.chin, hz = lm.head[2];
  for (let v = 0; v < bs.nv; v++) {
    const gn = gname[grp[v]]; if (!FACEGRP[gn]) continue;
    let x = out[v * 3], y = out[v * 3 + 1], z = out[v * 3 + 2];
    const seam = gn === 'Face' ? bs.seam[v] : 1, front = smooth(hz - .03, hz + .03, z);
    // eyes: scale, squash, tilt and spacing around each eye centre
    for (let s = 0; s < 2; s++) {
      const c = E[s], dx = x - c[0], dy = y - c[1], dz = z - c[2], sg = s === 0 ? 1 : -1;
      const d = Math.hypot(dx / .034, dy / .024, dz / .05), f = (gn === 'Brow' ? 0 : 1) * (1 - smooth(.85, 1.6, d)) * seam;
      if (f <= 0) continue;
      const sx = 1 + (F.eyeS - 1) * f, sy = 1 + (F.eyeS * F.eyeSY - 1) * f, th = F.eyeTilt * sg * f, ct = Math.cos(th), st = Math.sin(th);
      let nx = dx * sx, ny = dy * sy; const rx = nx * ct - ny * st, ry = nx * st + ny * ct;
      x = c[0] + rx + sg * F.eyeGap * f; y = c[1] + ry + F.eyeY * f; z = c[2] + dz * (1 + (F.eyeS - 1) * .3 * f);
    }
    if (gn === 'Brow') { const sg = x > 0 ? 1 : -1, inner = 1 - clamp(Math.abs(x) / .05, 0, 1); y += F.browY - F.browTilt * .02 * inner + (F.eyeS - 1) * .02; x += sg * F.eyeGap }
    // lower face: jaw width, cheeks, chin, length
    const low = smooth(ey - .005, my, y) * seam * front;
    if (gn !== 'Brow') {
      x *= 1 + (F.jaw - 1) * low;
      const ch = Math.exp(-Math.pow((y - (ey + my) / 2) / .025, 2)) * smooth(.01, .05, Math.abs(x)) * seam;
      x += Math.sign(x) * (F.cheek || 0) * ch;
      const below = smooth(my + .005, cy, y) * seam;
      y -= (F.chin || 0) * below;
      if (y < ey) y = ey + (y - ey) * (1 + (F.faceLen - 1) * seam * front);
      const md = Math.hypot((x) / .03, (y - my) / .015); if (md < 1.6) x *= 1 + (F.mouthW - 1) * (1 - smooth(.8, 1.6, md)) * front;
    }
    out[v * 3] = x; out[v * 3 + 1] = y; out[v * 3 + 2] = z;
  }
  return out;
}

// ---------- hair from any base, moved onto this skeleton
function addHair(A, g, bs, lod) {
  const H = HAIR[g.hair.id], parts = (g.sex === 'm' ? H.m : H.f).filter(([k, i]) => !(g.hair.hood && !BANGS[k + i]));
  const col = rgb(g.hair.c).map(v => v * 1.06), box = [9, 9, 9, -9, -9, -9];
  const vol = (H.vol || 1) * (g.hair.vol || 1), stretch = H.stretch || 1;
  for (const [k, i] of parts) {
    const hb = B[k], gr = hb.groups.find(q => q.n === 'Hair' + i); if (!gr) continue;
    const tile = 'Hair' + i + k, map = new Map;
    // offset from the source base's head to this base's head, and a size ratio
    const hs = hb.lm, ht = bs.lm, ratio = ht.skullR[0] / hs.skullR[0], hcS = hs.skull, hcT = ht.skull;
    const top = hs.faceBox[4], clipY = g.hair.bald ? top - .02 - g.hair.bald * .05 : 9;
    for (let t = gr.s; t < gr.s + gr.c; t += 3) {
      const vs = [hb.idx[t], hb.idx[t + 1], hb.idx[t + 2]];
      if (clipY < 9) { const cyy = (hb.pos[vs[0] * 3 + 1] + hb.pos[vs[1] * 3 + 1] + hb.pos[vs[2] * 3 + 1]) / 3, czz = (hb.pos[vs[0] * 3 + 2] + hb.pos[vs[1] * 3 + 2] + hb.pos[vs[2] * 3 + 2]) / 3; if (cyy > clipY || (cyy > clipY - .05 && czz > hs.head[2] + .02)) continue }
      const tv = [];
      for (const v of vs) {
        if (!map.has(v)) {
          let x = hb.pos[v * 3] - hcS[0], y = hb.pos[v * 3 + 1] - hcS[1], z = hb.pos[v * 3 + 2] - hcS[2];
          const ear = -.025;
          if (stretch !== 1 && y < ear) y = ear + (y - ear) * stretch;
          x *= vol * ratio; z *= vol * ratio; y = y * ratio * (y > 0 ? vol : 1);
          const p = [hcT[0] + x, hcT[1] + y, hcT[2] + z];
          if (p[1] > ht.eyeY - .02) for (let a = 0; a < 3; a++) { box[a] = Math.min(box[a], p[a]); box[a + 3] = Math.max(box[a + 3], p[a]) }
          const si = [], sw = [];
          for (let c = 0; c < 4; c++) { si.push(bs.bix[hb.bones[hb.si[v * 4 + c]].n]); sw.push(hb.sw[v * 4 + c]) }
          map.set(v, A.v(p, [hb.nrm[v * 3], hb.nrm[v * 3 + 1], hb.nrm[v * 3 + 2]], tileUV(tile, hb.uv[v * 2], hb.uv[v * 2 + 1]), si, sw, col, [0, 0, 0, M_IMG], [0, 0, 0, 0]));
        }
        tv.push(map.get(v));
      }
      A.tri(tv[0], tv[1], tv[2], 'O', true);
    }
  }
  if (box[0] > box[3]) { const lm = bs.lm; for (let a = 0; a < 3; a++) { box[a] = lm.faceBox[a]; box[a + 3] = lm.faceBox[a + 3] } }
  return box;
}

// ---------- beards: a shell grown out of the lower face, tapering into the skin at its edges
function addBeard(A, g, bs, fpos, morph) {
  const st = g.beard.style, lm = bs.lm, gr = bs.groups.find(q => q.n === 'Face'), col = rgb(g.beard.c).map(v => v * 1.05);
  const my = lm.mouth[1], mz = lm.mouth[2], hz = lm.head[2], len = g.beard.len || 1, chinY = lm.chin;
  const wt = new Float32Array(bs.nv), drop = new Float32Array(bs.nv);
  const lup = {}; for (const nm of ['A', 'Blink', 'Fun', 'Joy']) { const M = bs.morph[nm]; if (M) lup[nm] = M.lookup || (M.lookup = mkLookup(M)) }
  const verts = new Set; for (let i = gr.s; i < gr.s + gr.c; i++) verts.add(bs.idx[i]);
  for (const v of verts) {
    const x = fpos[v * 3], y = fpos[v * 3 + 1], z = fpos[v * 3 + 2], ax = Math.abs(x);
    if (z < hz - .045) continue;
    const front = smooth(hz - .045, hz + .0, z);
    const dm = Math.hypot(x / .022, (y - my) / .009);           // lips
    let w = 0;
    const jaw = smooth(my + .012, my - .004, y) * front;         // everything below the upper lip line
    const lip = Math.exp(-Math.pow((y - (my + .0075)) / .0045, 2)) * smooth(.034, .012, ax) * front; // moustache band
    if (st === 'full' || st === 'long') w = Math.max(jaw * smooth(.075, .05, ax - 0) * 1, lip);
    else if (st === 'short') w = Math.max(jaw * .8, lip * .9);
    else if (st === 'goatee') w = Math.max(jaw * smooth(.03, .015, ax), lip * .9);
    else if (st === 'mustache') w = lip;
    w *= smooth(.9, 1.5, dm) * bs.seam[v] ** .5;
    if (st === 'mustache' || st === 'goatee') w *= 1;
    if (w < .02) continue;
    wt[v] = w;
    const chin = smooth(my - .005, chinY, y);
    drop[v] = st === 'long' ? .07 * len * chin * w : st === 'full' ? .025 * len * chin * w : st === 'goatee' ? .02 * len * chin * w : 0;
  }
  const th = { full: .008, long: .009, short: .004, goatee: .006, mustache: .004 }[st] * len, map = new Map, tile = 'Hair1B';
  for (let i = gr.s; i < gr.s + gr.c; i += 3) {
    const vs = [bs.idx[i], bs.idx[i + 1], bs.idx[i + 2]]; if (!(wt[vs[0]] > 0 && wt[vs[1]] > 0 && wt[vs[2]] > 0)) continue;
    const tv = [];
    for (const v of vs) {
      if (!map.has(v)) {
        const n = [bs.nrm[v * 3], bs.nrm[v * 3 + 1], bs.nrm[v * 3 + 2]], w = Math.min(1, wt[v] * 1.4), d = th * w + .0012;
        const p = [fpos[v * 3] + n[0] * d, fpos[v * 3 + 1] + n[1] * d - drop[v], fpos[v * 3 + 2] + n[2] * d + drop[v] * .25];
        const ang = Math.atan2(p[0], p[2] - lm.head[2] + .02) / PI * .5 + .5, vv = clamp((my + .02 - p[1]) / .12, 0, 1);
        const vi = A.v(p, n, tileUV(tile, (ang * 3) % 1, .25 + Math.min(1, vv * (st === 'long' ? .9 : 1.3)) * .74), [bs.si[v * 4], bs.si[v * 4 + 1], bs.si[v * 4 + 2], bs.si[v * 4 + 3]], [bs.sw[v * 4], bs.sw[v * 4 + 1], bs.sw[v * 4 + 2], bs.sw[v * 4 + 3]], col, [0, 0, 0, M_IMG], ZERO4);
        map.set(v, vi);
        if (morph) for (const nm in lup) { const q = lup[nm].get(v); if (q != null) { const M = bs.morph[nm]; A.mo[nm].push([vi, M.d[q * 3], M.d[q * 3 + 1], M.d[q * 3 + 2]]) } }
      }
      tv.push(map.get(v));
    }
    A.tri(tv[0], tv[1], tv[2], 'O', true);
  }
}

// ---------- cloth: tubes lofted through rings [cx, cy, cz, ru, rv], skinned by a weight function
const _cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3) };
function loft(A, bs, o) {
  const R = o.rings, U = o.U || [1, 0, 0], V = o.V || [0, 0, 1], seg = Math.max(8, Math.round((o.seg || 40) * (o.q || 1))), sub = Math.max(1, Math.round((o.sub || 5) * (o.q || 1))), a0 = o.a0 || 0, a1 = o.a1 == null ? 2 * PI : o.a1, rows = [];
  for (let i = 0; i < R.length - 1; i++) for (let s = 0; s < (i === R.length - 2 ? sub + 1 : sub); s++) { const t = s / sub, Q = R[Math.max(0, i - 1)], Bq = R[i], D = R[i + 1], E = R[Math.min(R.length - 1, i + 2)]; rows.push(Bq.map((_, c) => _cr(Q[c], Bq[c], D[c], E[c], t))) }
  const nr = rows.length, P = [], base = A.n, c = o.c.map(h => h ? rgb(h) : [0, 0, 0]), tile = o.tile || 'P_solid', ti = pidx(tile);
  let rep = 1; if (REPEATS[tile]) { let rr = 0; for (const q of R) rr = Math.max(rr, (q[3] + q[4]) / 2); rep = Math.max(1, Math.round(rr * (a1 - a0) / (o.span || .5))) }
  for (let r = 0; r < nr; r++) {
    const q = rows[r], v = r / (nr - 1);
    for (let s = 0; s <= seg; s++) {
      const u = s / seg, a = a0 + (a1 - a0) * u, f = 1 + (o.fold || 0) * Math.sin(a * (o.nf || 9)) * v * v, su = Math.sin(a) * q[3] * f, cv = Math.cos(a) * q[4] * f;
      P.push([q[0] + U[0] * su + V[0] * cv, q[1] + U[1] * su + V[1] * cv, q[2] + U[2] * su + V[2] * cv]);
    }
  }
  const W = seg + 1, pt = (r, s) => P[clamp(r, 0, nr - 1) * W + clamp(s, 0, seg)];
  // down-the-garment texture coordinate: hem-type patterns keep their bottom band at a fixed real size
  const dist = [0]; for (let r = 1; r < nr; r++) { const a_ = rows[r - 1], b_ = rows[r]; dist.push(dist[r - 1] + Math.hypot(b_[0] - a_[0], b_[1] - a_[1], b_[2] - a_[2], (b_[3] + b_[4] - a_[3] - a_[4]) / 2)) }
  const LEN = dist[nr - 1] || 1, hemL = HEMS[tile] ? Math.min(LEN * .5, o.hemLen || HEMS[tile]) : 0;
  const tv = r => { if (!hemL) return r / (nr - 1); const d = dist[r], k = HEMK[tile] || .78; return LEN - d < hemL ? k + (1 - k) * (1 - (LEN - d) / hemL) : k * d / (LEN - hemL) };
  for (let r = 0; r < nr; r++) for (let s = 0; s <= seg; s++) {
    const p = pt(r, s), du = sub3(pt(r, s + 1), pt(r, s - 1)), dv = sub3(pt(r + 1, s), pt(r - 1, s));
    let n = cross3(dv, du); const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map(x => x / l);
    const wl = o.w(p[0], p[1], p[2]).filter(q => q[1] > 0).sort((m, k) => k[1] - m[1]).slice(0, 4); let tw = 0; for (const q of wl) tw += q[1];
    const si = [0, 0, 0, 0], sw = [0, 0, 0, 0]; wl.forEach((q, i) => { si[i] = bs.bix[q[0]]; sw[i] = q[1] / tw });
    A.v(p, n, [(o.uf ? o.uf(s / seg) : s / seg) * rep, tv(r)], si, sw, c[0], [c[1][0], c[1][1], c[1][2], M_MASK], [c[2][0], c[2][1], c[2][2], ti]);
  }
  for (let r = 0; r < nr - 1; r++) for (let s = 0; s < seg; s++) { const a = base + r * W + s, b = a + W; A.tri(a, b, a + 1, 'O', true); A.tri(a + 1, b, b + 1, 'O', true) }
}
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function wBody(bs, legs = .55) {
  const W = n => bs.W[bs.bix[n]], ch = ['C_Hips', 'C_Spine', 'C_Chest', 'C_UpperChest', 'C_Neck'], ys = ch.map(n => W(n)[1]);
  return (x, y) => { if (y >= ys[0]) { let i = 0; while (i < 3 && y > ys[i + 1]) i++; const t = clamp((y - ys[i]) / (ys[i + 1] - ys[i]), 0, 1); return [[ch[i], 1 - t], [ch[i + 1], t]] }
    const t = clamp((ys[0] - y) / .3, 0, 1) * legs, l = (1 + clamp(x / .08, -1, 1)) / 2; return [['C_Hips', 1 - t], ['L_UpperLeg', t * l], ['R_UpperLeg', t * (1 - l)]] };
}
function wArm(bs, s) { const L = bs.L, p = s > 0 ? 'L_' : 'R_'; return x => { const ax = Math.abs(x), t = clamp((ax - L.shx + .03) / .07, 0, 1), e = clamp((ax - L.elx + .05) / .1, 0, 1); return [['C_UpperChest', 1 - t], [p + 'UpperArm', t * (1 - e)], [p + 'LowerArm', t * e]] } }
function wLeg(bs, s) { const p = s > 0 ? 'L_' : 'R_', L = bs.L; return (x, y) => { const k = clamp((L.kn + .06 - y) / .12, 0, 1), h = clamp((y - (L.hip - .1)) / .1, 0, 1); return [['C_Hips', h * .6], [p + 'UpperLeg', (1 - k) * (1 - h * .6)], [p + 'LowerLeg', k * (1 - h * .6)]] } }
function addPiece(A, bs, p, q, g) {
  const L = bs.L, R = L.R, ry = a => resolveY(bs, a);
  const lift = g.body.belly || 0;
  if (p.t === 'gown') {
    const pad = p.pad == null ? .012 : p.pad, hem = ry(p.hem), fl = p.flare || .1, bk = p.back || 0, top = p.top == null ? 1 : p.top, loose = (p.loose || 0) + lift * .6, r = [];
    if (top) r.push([0, L.nk + .012, -.01, R.nk[0] + pad, R.nk[1] + pad], [0, L.shy + .038, 0, R.sh[0] * .8 + pad, R.sh[1] * .9 + pad], [0, L.shy - .03, .008, R.sh[0] + pad - .004, R.sh[1] + .012 + pad], [0, L.uc - .03, .022, R.ch[0] + pad - .004, R.ch[1] + pad + .008], [0, L.ch, .026, (R.ch[0] + R.wa[0]) / 2 + pad, (R.ch[1] + R.wa[1]) / 2 + pad]);
    r.push([0, L.hip + .1, .022, R.wa[0] + pad + loose, R.wa[1] + pad + loose], [0, L.hip, .008, R.hip[0] + pad + .012 + loose, R.hip[1] + pad + .014 + loose]);
    const n = hem < L.hip - .25 ? 3 : 2; for (let i = 1; i <= n; i++) { const t = i / n, e = Math.pow(t, 1.25), d = L.hip - hem, fle = fl * Math.min(1, d / .6); r.push([0, L.hip + (hem - L.hip) * t, -bk * e * e, R.hip[0] + .02 + loose + fle * e, R.hip[1] + .02 + loose + fle * e * .9 + bk * e * e * .5]) }
    loft(A, bs, { rings: r, w: wBody(bs, p.legs == null ? .55 : p.legs), tile: p.tile, c: p.c, fold: p.fold == null ? .05 : p.fold, nf: p.nf || 11, a0: p.a0, a1: p.a1, seg: 46, sub: 5, q });
  } else if (p.t === 'sleeves') {
    const ra = R.arm, len = p.len == null ? 1 : p.len, ex = L.shx + (L.wrx - L.shx) * len - .02, w = p.wide || 0, dr = p.drop || 0;
    for (const s of [1, -1]) {
      let r = [[s * (L.shx + .005), L.shy, 0, ra + .022, ra + .02], [s * (L.shx + .09), L.shy, 0, ra + .02, ra + .018]];
      if (len > .5) r.push([s * L.elx, L.shy - .005, 0, ra + .016 + w * .3, ra + .014 + w * .2]);
      r.push([s * (L.elx + (ex - L.elx) * .55), L.shy - .01 - dr * .4, 0, ra + .014 + w * .7, ra + .012 + w * .5], [s * ex, L.shy - .014 - dr, 0, ra + .012 + w + dr, ra + .01 + w * .72]);
      if (len <= .5) r = [[s * (L.shx + .005), L.shy, 0, ra + .024, ra + .022], [s * (L.shx + .07), L.shy, 0, ra + .024, ra + .022], [s * ex, L.shy, 0, ra + .02 + w, ra + .018 + w]];
      loft(A, bs, { rings: r, U: [0, 0, 1], V: [0, -1, 0], w: wArm(bs, s), tile: p.tile, c: p.c, seg: 26, sub: 4, q, uf: u => s > 0 ? u : 1 - u });
    }
  } else if (p.t === 'band') {
    const y = ry(p.y), t = clamp((y - L.hip) / .1, 0, 1), rx = R.hip[0] + (R.wa[0] - R.hip[0]) * t + p.pad + lift * .6, rz = R.hip[1] + (R.wa[1] - R.hip[1]) * t + p.pad + lift * .6;
    loft(A, bs, { rings: [[0, y + p.h / 2, .018, rx, rz], [0, y - p.h / 2, .016, rx + .002, rz + .002]], w: wBody(bs, 0), tile: p.tile, c: p.c, seg: 36, sub: 1, q });
  } else if (p.t === 'trousers') {
    for (const s of [1, -1]) {
      const ys = [L.hip - .02, L.hip - .12, L.hip - .25, L.kn + .04, L.kn - .06, L.an + .14, L.an + .05], r = [];
      for (const y of ys) { const t = clamp((L.hip - y) / (L.hip - L.an), 0, 1), cx = s * lerp(L.legx, L.anx, t) * (y > L.hip - .06 ? .9 : 1), rr = bs.legR(y) + p.loose + (y < L.kn ? p.loose * .6 : 0); r.push([cx, y, 0, rr + .004, rr + .004]) }
      loft(A, bs, { rings: r, w: wLeg(bs, s), tile: p.tile, c: p.c, seg: 22, sub: 3, q, uf: u => s > 0 ? u : 1 - u });
    }
  } else if (p.t === 'boots') {
    for (const s of [1, -1]) {
      // the shaft follows the leg down and closes over the instep, so a boot reads as one piece with the foot and not as a cuff round the shin
      const bare = !g.garb.pieces.some(q => q.t === 'trousers'), f = s > 0 ? 'L_' : 'R_', y1 = L.an + .06 + p.h, ym = L.an + .05, cx = s * L.anx, r0 = clamp(bs.legR(ym) + .01, .047, .058), r1 = Math.min(bare ? .056 : .088, bs.legR(y1) + .014);
      loft(A, bs, { rings: [[cx, y1, -.006, r1 + .004, r1 + .004], [cx, y1 - .014, -.006, r1, r1], [cx, ym, -.008, r0, r0 + .003], [cx, L.an - .005, .004, r0 + .003, r0 + .014], [cx, Math.max(.022, L.an - .045), .016, r0 + .002, r0 + .026]],
        w: (x, y) => { const k = clamp((ym - y) / .05, 0, 1); return [[f + 'LowerLeg', 1 - k], [f + 'Foot', k]] }, tile: p.tile, c: p.c, seg: 20, sub: 2, q });
    }
  } else if (p.t === 'apron') {
    const top = ry(p.top), hem = ry(p.hem), pad = .03 + lift, wd = p.wide || 1, r = [];
    if (top != null) r.push([0, top, .03, R.ch[0] * .7 * wd, R.ch[1] + .03], [0, L.ch, .03, R.ch[0] * .82 * wd, R.ch[1] + pad]);
    r.push([0, L.hip + .1, .03, (R.wa[0] + .03) * wd, R.wa[1] + pad + .004], [0, L.hip, .02, (R.hip[0] + .04) * wd, R.hip[1] + pad + .01], [0, hem, .02, (R.hip[0] + .07) * wd, R.hip[1] + pad + .05]);
    loft(A, bs, { rings: r, a0: -1.05, a1: 1.05, w: wBody(bs, .5), tile: p.tile, c: p.c, seg: 18, sub: 3, q });
  } else if (p.t === 'strap') {
    // a diagonal band from the left shoulder to the right hip
    const cy = (L.shy + L.hip) / 2 + .02, th = .72, U = [Math.cos(th), Math.sin(th), 0], V = [0, 0, 1], rx = (L.shy - L.hip) * .62, rz = R.ch[1] + .045 + lift * .5, w = p.rope ? .016 : .03;
    const rings = [[0, cy, .01, rx, rz], [0, cy, .01, rx + .002, rz + .002]].map((q, i) => [q[0] - Math.sin(th) * w * (i - .5) * 2, q[1] + Math.cos(th) * w * (i - .5) * 2, q[2], q[3], q[4]]);
    loft(A, bs, { rings, U, V, w: wBody(bs, 0), tile: p.tile, c: p.c, seg: 40, sub: 1, q });
  }
}
function addHood(A, bs, g, box, q) {
  const p = g.garb.pieces.find(x => x.t === 'hood') || g.garb.props.find(x => x.t === 'hood') || { tile: 'P_hood', c: [PAL.deep, PAL.comet, PAL.brass] };
  const lm = bs.lm, L = bs.L, cx = 0, cz = (box[2] + box[5]) / 2 - .005, rx = (box[3] - box[0]) / 2 + .022, rz = (box[5] - box[2]) / 2 + .02, top = box[4] + .025, hy = lm.head[1];
  const rings = [[0, L.uc + .04, -.01, L.R.sh[0] * .95, L.R.sh[1] + .04], [0, L.nk + .03, -.01, rx * 1.05, rz * 1.02], [0, lm.eyeY - .01, cz, rx, rz], [0, top - .05, cz - .005, rx * .9, rz * .92], [0, top - .012, cz - .015, rx * .55, rz * .6], [0, top, cz - .02, .004, .004]];
  loft(A, bs, { rings, a0: .78, a1: 2 * PI - .78, w: (x, y) => { const t = clamp((y - L.nk) / (hy + .02 - L.nk), 0, 1); return y < L.nk ? [['C_UpperChest', 1]] : [['C_Neck', 1 - t], ['C_Head', t]] }, tile: p.tile, c: p.c, seg: 36, sub: 4, q, uf: u => u });
}

// ---------- body reshaping: each bone scales its own region, children follow its scaled offsets
function retarget(bs, bd) {
  const S = bs.bones.map(() => [1, 1, 1]), set = (n, s) => { const i = bs.bix[n]; if (i != null) S[i] = s };
  const G = bd.girth, Gc = bd.chest * G, T_ = 1 + (bd.height - 1) * .8;
  set('C_Hips', [bd.hips * G, 1, G]); set('C_Spine', [G, T_, G]); set('C_Chest', [Gc, T_, Gc]); set('C_UpperChest', [Gc, T_, Gc]);
  set('L_Shoulder', [bd.shoulders, 1, 1]); set('R_Shoulder', [bd.shoulders, 1, 1]); set('C_Neck', [bd.neck, bd.neck * (bd.height < 1 ? .9 : 1), bd.neck]);
  const hd = bd.head; set('C_Head', [hd, hd, hd]); set('L_FaceEye', [hd, hd, hd]); set('R_FaceEye', [hd, hd, hd]);
  for (const s of ['L_', 'R_']) {
    set(s + 'UpperArm', [bd.armLen, bd.armGirth, bd.armGirth]); set(s + 'LowerArm', [bd.armLen, bd.armGirth * .96 + .04, bd.armGirth * .96 + .04]);
    set(s + 'UpperLeg', [bd.legGirth, bd.legLen, bd.legGirth]); set(s + 'LowerLeg', [bd.legGirth * .95 + .05, bd.legLen, bd.legGirth * .95 + .05]);
    set(s + 'Hand', [bd.hand, bd.hand, bd.hand]);
    for (const f of ['Index', 'Middle', 'Ring', 'Little', 'Thumb']) for (let i = 1; i < 4; i++) set(s + f + i, [bd.hand, bd.hand, bd.hand]);
  }
  const Wp = bs.W.map(w => w.slice()), calc = dy => { bs.bones.forEach((b, i) => { if (b.p < 0) { Wp[i] = bs.W[i].slice(); return } const p = b.p, o = sub3(bs.W[i], bs.W[p]), s = S[p]; Wp[i] = [Wp[p][0] + o[0] * s[0], Wp[p][1] + o[1] * s[1] + (b.n === 'C_Hips' ? dy : 0), Wp[p][2] + o[2] * s[2]] }) };
  calc(0); const fi = bs.bix.L_Foot, dy = bs.W[fi][1] - Wp[fi][1]; calc(dy);
  return { S, W: bs.W, Wp, dy };
}
function applyRetarget(A, bs, R, bd) {
  const P = A.P, N = A.N, SI = A.SI, SW = A.SW, n = A.n, S = R.S, W = R.W, Wp = R.Wp, belly = bd.belly || 0, hipY = bs.L.hip;
  const bellyBones = new Set(['C_Hips', 'C_Spine', 'C_Chest'].map(x => bs.bix[x]));
  for (let v = 0; v < n; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    if (belly > 0) { let bw = 0; for (let c = 0; c < 4; c++) if (bellyBones.has(SI[v * 4 + c])) bw += SW[v * 4 + c]; if (bw > 0) { const f = Math.exp(-Math.pow((y - (hipY + .1)) / .11, 2)) * bw * smooth(-.02, .06, z) * (1 - smooth(.06, .2, Math.abs(x))); z += belly * f; x *= 1 + belly * 1.2 * Math.exp(-Math.pow((y - (hipY + .08)) / .14, 2)) * bw } }
    let ox = 0, oy = 0, oz = 0, nx = 0, ny = 0, nz = 0;
    for (let c = 0; c < 4; c++) {
      const w = SW[v * 4 + c]; if (!w) continue; const i = SI[v * 4 + c], s = S[i], a = W[i], b = Wp[i];
      ox += w * (b[0] + s[0] * (x - a[0])); oy += w * (b[1] + s[1] * (y - a[1])); oz += w * (b[2] + s[2] * (z - a[2]));
      nx += w * N[v * 3] / s[0]; ny += w * N[v * 3 + 1] / s[1]; nz += w * N[v * 3 + 2] / s[2];
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    P[v * 3] = ox; P[v * 3 + 1] = oy; P[v * 3 + 2] = oz; N[v * 3] = nx / l; N[v * 3 + 1] = ny / l; N[v * 3 + 2] = nz / l;
  }
  const hs = S[bs.bix.C_Head][0];
  for (const k in A.mo) for (const m of A.mo[k]) { m[1] *= hs; m[2] *= hs; m[3] *= hs }
}
// map a point in the base rest space through the head bone (for head-mounted props)
function headPt(bs, R, p) { const i = bs.bix.C_Head, s = R.S[i], a = R.W[i], b = R.Wp[i]; return [b[0] + s[0] * (p[0] - a[0]), b[1] + s[1] * (p[1] - a[1]), b[2] + s[2] * (p[2] - a[2])] }
function finalLandmarks(bs, R, F, box, g) {
  const lm = bs.lm, hs = R.S[bs.bix.C_Head][0];
  const eL = headPt(bs, R, [lm.eyeL[0] + F.eyeGap, lm.eyeL[1] + F.eyeY, lm.eyeL[2]]), eR = headPt(bs, R, [lm.eyeR[0] - F.eyeGap, lm.eyeR[1] + F.eyeY, lm.eyeR[2]]);
  const hb0 = headPt(bs, R, [box[0], box[1], box[2]]), hb1 = headPt(bs, R, [box[3], box[4], box[5]]);
  const fb0 = headPt(bs, R, lm.faceBox.slice(0, 3)), fb1 = headPt(bs, R, lm.faceBox.slice(3));
  const W = n => R.Wp[bs.bix[n]];
  // the cap: where hats and crowns sit (the hair box, but never wider or taller than a snug head)
  const top = Math.min(hb1[1], fb1[1] + .035 * hs), rx = Math.min((hb1[0] - hb0[0]) / 2, (fb1[0] - fb0[0]) / 2 * 1.02 + .012 * hs), rz = Math.min((hb1[2] - hb0[2]) / 2, (fb1[2] - fb0[2]) / 2 * 1.05 + .014 * hs), cz = (fb0[2] + fb1[2]) / 2 - .004;
  const cap = [-rx, hb0[1], cz - rz, rx, top, cz + rz];
  return { eL, eR, hs, cap, hair: [...hb0, ...hb1], face: [...fb0, ...fb1], head: W('C_Head'), W, faceZ: headPt(bs, R, [0, 0, lm.faceZ])[2] * F.eyeS, mouth: headPt(bs, R, lm.mouth), ear: headPt(bs, R, [lm.faceBox[3] - .008, lm.eyeY - .012, lm.head[2] - .005]) };
}
// where the right hand ends up when the game's hold pose is applied (armPose with swing -0.5, flex -1.15)
function holdPoint(bs, R) {
  const bones = bs.bones.map((b, i) => { const q = new T.Bone; q.name = b.n; const p = b.p >= 0 ? R.Wp[b.p] : [0, 0, 0]; q.position.set(R.Wp[i][0] - p[0], R.Wp[i][1] - p[1], R.Wp[i][2] - p[2]); return q });
  bs.bones.forEach((b, i) => { if (b.p >= 0) bones[b.p].add(bones[i]) });
  const up = bones[bs.bix.R_UpperArm], lo = bones[bs.bix.R_LowerArm], th = 1.3;
  up.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), -.5).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), th));
  lo.quaternion.setFromAxisAngle(new T.Vector3(Math.cos(th), -Math.sin(th), 0), -1.15);
  bones[0].updateMatrixWorld(true);
  const h = bones[bs.bix.R_Hand].getWorldPosition(new T.Vector3()), m = bones[bs.bix.R_Middle1].getWorldPosition(new T.Vector3());
  return [(h.x + m.x) / 2, (h.y + m.y) / 2, (h.z + m.z) / 2 + .01];
}

// ---------- rigid props: primitives placed in the final rest space, each bound fully to one bone
const PRIM = {};
function prim(kind) {
  if (PRIM[kind]) return PRIM[kind];
  const gg = { sph: () => new T.SphereGeometry(1, 14, 10), hemi: () => new T.SphereGeometry(1, 14, 7, 0, 2 * PI, 0, PI / 2), cyl: () => new T.CylinderGeometry(1, 1, 1, 14, 1), cylo: () => new T.CylinderGeometry(1, 1, 1, 18, 1, true), cone: () => new T.ConeGeometry(1, 1, 10), tor: () => new T.TorusGeometry(1, .12, 6, 22), torf: () => new T.TorusGeometry(1, .3, 8, 22), box: () => new T.BoxGeometry(1, 1, 1), cap: () => new T.SphereGeometry(1, 10, 8) }[kind]();
  const ni = gg.index ? gg.index.array : null;
  return PRIM[kind] = { p: gg.attributes.position.array, n: gg.attributes.normal.array, uv: gg.attributes.uv.array, i: ni };
}
const _m4 = new T.Matrix4, _n3 = new T.Matrix3, _v = new T.Vector3, _e = new T.Euler, _q = new T.Quaternion, _sv = new T.Vector3;
function addPrim(A, bs, kind, bone, pos, scl, rot, col, o = {}) {
  const G = prim(kind), bi = typeof bone === 'number' ? bone : bs.bix[bone];
  _e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0, 'YXZ'); _q.setFromEuler(_e); _m4.compose(_v.set(pos[0], pos[1], pos[2]), _q, _sv.set(scl[0], scl[1], scl[2])); _n3.getNormalMatrix(_m4);
  const c = rgb(col), c2 = o.c2 != null ? rgb(o.c2) : c, c3 = o.c3 != null ? rgb(o.c3) : c, mode = o.glow ? M_GLOW : M_MASK, tile = o.tile || 'P_solid', base = A.n, nv = G.p.length / 3;
  for (let i = 0; i < nv; i++) {
    const p = new T.Vector3(G.p[i * 3], G.p[i * 3 + 1], G.p[i * 3 + 2]).applyMatrix4(_m4), n = new T.Vector3(G.n[i * 3], G.n[i * 3 + 1], G.n[i * 3 + 2]).applyMatrix3(_n3).normalize();
    const uv = o.glow ? tileUV('Detail', .02, .02) : [G.uv[i * 2] * (o.rep || 1), .05 + (1 - G.uv[i * 2 + 1]) * .9];
    A.v([p.x, p.y, p.z], [n.x, n.y, n.z], uv, [bi, 0, 0, 0], [1, 0, 0, 0], c, [c2[0], c2[1], c2[2], mode], [c3[0], c3[1], c3[2], o.glow ? 0 : pidx(tile)]);
  }
  if (G.i) for (let i = 0; i < G.i.length; i += 3) A.tri(base + G.i[i], base + G.i[i + 1], base + G.i[i + 2], 'O', !o.glow); else for (let i = 0; i < nv; i += 3) A.tri(base + i, base + i + 1, base + i + 2, 'O', !o.glow);
}
function addProp(A, bs, R, FL, p, hold, lod) {
  const W = FL.W, h = FL.cap, hc = [(h[0] + h[3]) / 2, h[4], (h[2] + h[5]) / 2], hrx = (h[3] - h[0]) / 2, hrz = (h[5] - h[2]) / 2, hs = FL.hs, B = (k, pos, s, r, c, o) => addPrim(A, bs, k, 'C_Head', pos, s, r, c, o);
  const c = p.c != null ? p.c : PAL.brass, c2 = p.c2 != null ? p.c2 : PAL.brass;
  switch (p.t) {
    case 'spectacles': { const z = Math.max(FL.eL[2], FL.eR[2]) + .022 * hs, r = .021 * hs; for (const e of [FL.eL, FL.eR]) { B('tor', [e[0], e[1] - .002, z], [r, r * .8, r * .6], null, c); B('tor', [e[0] + Math.sign(e[0]) * .03 * hs, e[1], z - .055 * hs], [.003, .003, .06 * hs], [0, 0, 0], c, { }) } B('cyl', [0, FL.eL[1] + .002, z + .002], [.003, .022 * hs, .003], [0, 0, PI / 2], c); for (const e of [FL.eL, FL.eR]) B('cyl', [Math.sign(e[0]) * (Math.abs(e[0]) + .024 * hs), e[1], z - .05 * hs], [.0025, .1 * hs, .0025], [PI / 2, 0, 0], c); break }
    case 'goggles': { const y = h[4] - .045 * hs, z = hc[2] + hrz * .82; B('torf', [0, y - .005, hc[2]], [hrx * 1.02, hrz * 1.04, .07], [PI / 2, 0, 0], c); for (const s of [-1, 1]) { B('cyl', [s * .033 * hs, y + .01, z + .01], [.022 * hs, .02 * hs, .022 * hs], [PI / 2 - .5, 0, 0], c2); B('sph', [s * .033 * hs, y + .019, z + .02], [.018 * hs, .006, .018 * hs], [-.5, 0, 0], p.lens || PAL.comet) } break }
    case 'cap': { const y = h[4] - .03 * hs; B('hemi', [hc[0], y - .012, hc[2]], [hrx * 1.0, .05 * hs, hrz * 1.02], null, c); B('cyl', [hc[0], y - .014, hc[2] + hrz * .5], [hrx * .9, .006, hrz * .9], null, c2 || c); break }
    case 'wrap': { const y = h[4] - .045 * hs; B('torf', [hc[0], y, hc[2]], [hrx * .98, hrz * 1.0, .16], [PI / 2, 0, 0], c); B('hemi', [hc[0], y, hc[2]], [hrx * .95, .06 * hs, hrz * .95], null, c); B('sph', [hc[0], y + .01, hc[2] - hrz * .9], [.03 * hs, .025 * hs, .025 * hs], null, c); break }
    case 'scarf': { const y = h[4] - .05 * hs; B('hemi', [hc[0], y - .005, hc[2] - .005], [hrx * 1.06, .085 * hs, hrz * 1.08], null, c); B('torf', [hc[0], y - .008, hc[2]], [hrx * 1.04, hrz * 1.05, .1], [PI / 2, 0, 0], c2 || c); B('sph', [hc[0], y - .03, hc[2] - hrz * 1.05], [.028 * hs, .035 * hs, .02 * hs], null, c); break }
    case 'toque': { const y = h[4] - .04 * hs; B('cyl', [hc[0], y + .01, hc[2]], [hrx * .98, .05 * hs, hrz * .98], null, c2 || c); B('cyl', [hc[0], y + .07 * hs, hc[2]], [hrx * 1.0, .1 * hs, hrz * 1.0], null, c); B('sph', [hc[0], y + .13 * hs, hc[2]], [hrx * 1.12, .06 * hs, hrz * 1.12], null, c); break }
    case 'strawhat': { const y = h[4] - .035 * hs; B('cyl', [hc[0], y - .01, hc[2]], [hrx * 2.3, .008, hrz * 2.3], null, c, { tile: 'P_grain' }); B('cyl', [hc[0], y + .02 * hs, hc[2]], [hrx * .98, .07 * hs, hrz * .98], null, c, { tile: 'P_grain' }); B('cyl', [hc[0], y + .003, hc[2]], [hrx * 1.0, .018 * hs, hrz * 1.0], null, c2); break }
    case 'widehat': { const y = h[4] - .03 * hs; B('cyl', [hc[0], y - .01, hc[2]], [hrx * 1.9, .007, hrz * 1.9], null, c); B('hemi', [hc[0], y - .01, hc[2]], [hrx * 1.0, .09 * hs, hrz * 1.0], null, c); B('cyl', [hc[0], y + .003, hc[2]], [hrx * 1.01, .016 * hs, hrz * 1.01], null, c2); break }
    case 'helm': { const y = h[4] - .055 * hs; B('hemi', [hc[0], y - .01, hc[2]], [hrx * 1.06, hrx * .95, hrz * 1.06], null, c); B('cyl', [hc[0], y - .01, hc[2]], [hrx * 1.09, .018, hrz * 1.09], null, c2); B('cone', [hc[0], y + hrx * .9, hc[2]], [.012, .05, .012], null, c); break }
    case 'band': { B('torf', [hc[0], h[4] - .06 * hs, hc[2]], [hrx * .99, hrz * 1.0, .07], [PI / 2 + .08, 0, 0], c); B('sph', [0, h[4] - .06 * hs + .004, hc[2] + hrz * .99], [.012, .012, .008], null, c2); break }
    case 'circlet': { const y = h[4] - .05 * hs; B('tor', [hc[0], y, hc[2]], [hrx * 1.0, hrz * 1.02, .1], [PI / 2 + .1, 0, 0], c); B('sph', [0, y + .006, hc[2] + hrz * 1.0], [.011, .015, .008], null, p.gem || PAL.cyan, { glow: 1 }); break }
    case 'sunring': { const cy = h[4] - .01, cz = hc[2] - hrz * .7, r = .16 * hs; B('tor', [0, cy, cz], [r, r, r * .5], null, c); B('tor', [0, cy, cz], [r * .8, r * .8, r * .4], null, mixH(c, 0xffffff, .2)); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; if (Math.cos(a) < -.6) continue; const l = i % 2 ? .05 : .1; B('cone', [Math.sin(a) * (r + l / 2), cy + Math.cos(a) * (r + l / 2), cz], [.016, l, .009], [0, 0, -a], c) } break }
    case 'earrings': { for (const s of [-1, 1]) addPrim(A, bs, 'sph', 'C_Head', [s * Math.abs(FL.ear[0]), FL.ear[1] - .02, FL.ear[2]], [.007, .01, .007], null, c); break }
    case 'collar': { const y = W('C_Neck')[1] - .012, big = p.big ? 1.15 : 1, r = .118 * big; addPrim(A, bs, 'tor', 'C_UpperChest', [0, y, -.005], [r, r, r * .9], [PI / 2 - .16, 0, 0], c); addPrim(A, bs, 'tor', 'C_UpperChest', [0, y - .004, -.005], [r * .78, r * .78, r * .7], [PI / 2 - .16, 0, 0], mixH(c, 0xffffff, .25)); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; addPrim(A, bs, 'box', 'C_UpperChest', [Math.sin(a) * r * .9, y - Math.cos(a) * .016, Math.cos(a) * r * .9 - .005], [.01, .01, .045], [0, a, 0], c) } addPrim(A, bs, 'sph', 'C_UpperChest', [0, y - .045, r + .02], [.02, .026, .012], null, PAL.cyan, { glow: 1 }); break }
    case 'chain': { const y = W('C_Neck')[1] - .02; for (let i = 0; i < 22; i++) { const a = (i / 21 - .5) * 2.6, rr = .105; addPrim(A, bs, 'sph', 'C_UpperChest', [Math.sin(a) * rr, y - Math.cos(a) * .06 - (1 - Math.abs(a) / 1.3) * .03, Math.cos(a) * rr * .95 + .025], [.009, .009, .009], null, c) } addPrim(A, bs, 'cyl', 'C_UpperChest', [0, y - .12, .128], [.026, .008, .026], [PI / 2 - .2, 0, 0], c); break }
    case 'pauldrons': { for (const s of [-1, 1]) { const sh = W(s > 0 ? 'L_UpperArm' : 'R_UpperArm'); addPrim(A, bs, 'hemi', s > 0 ? 'L_UpperArm' : 'R_UpperArm', [sh[0] + s * .03, sh[1] + .012, sh[2]], [.085, .06, .085], [0, 0, -s * .35], c); addPrim(A, bs, 'tor', s > 0 ? 'L_UpperArm' : 'R_UpperArm', [sh[0] + s * .03, sh[1] + .012, sh[2]], [.085, .085, .1], [PI / 2, 0, -s * .35], c2) } break }
    case 'scrollcase': { const uc = W('C_UpperChest'); addPrim(A, bs, 'cyl', 'C_UpperChest', [.0, uc[1] + .0, uc[2] - .135], [.04, .5, .04], [0, 0, -.5], c, { tile: 'P_grain' }); for (const k of [-1, 1]) addPrim(A, bs, 'cyl', 'C_UpperChest', [.0 - Math.sin(.5) * .25 * k, uc[1] + .0 + Math.cos(.5) * .25 * k, uc[2] - .135], [.045, .03, .045], [0, 0, -.5], PAL.brass); break }
    case 'pouch': case 'satchel': { const hp = W('C_Hips'), s = p.t === 'satchel'; addPrim(A, bs, 'box', 'C_Hips', [-.17 * (s ? 1.05 : 1), hp[1] - .06, .03], s ? [.06, .17, .2] : [.05, .09, .08], [0, .4, .05], c, { tile: 'P_grain' }); if (s) addPrim(A, bs, 'box', 'C_Hips', [-.205, hp[1] - .02, .03], [.02, .05, .05], [0, .4, 0], c2); break }
    case 'toolroll': { const hp = W('C_Hips'); addPrim(A, bs, 'cyl', 'C_Hips', [.16, hp[1] - .04, -.03], [.045, .2, .045], [0, 0, .1], c, { tile: 'P_grain' }); for (let i = 0; i < 4; i++) addPrim(A, bs, 'cyl', 'C_Hips', [.16, hp[1] + .08 + i * .004, -.06 + i * .02], [.006, .07, .006], null, i % 2 ? PAL.steel : PAL.timber); break }
    case 'hod': { const uc = W('C_UpperChest'), z = uc[2] - .2; addPrim(A, bs, 'box', 'C_UpperChest', [0, uc[1] - .02, z], [.05, .7, .05], [0, 0, 0], c, { tile: 'P_grain' }); for (const s of [-1, 1]) addPrim(A, bs, 'box', 'C_UpperChest', [s * .09, uc[1] + .25, z - .06], [.02, .2, .18], [s * .5, 0, 0], c, { tile: 'P_grain' }); addPrim(A, bs, 'box', 'C_UpperChest', [0, uc[1] + .18, z - .07], [.2, .02, .16], [0, 0, 0], c, { tile: 'P_grain' }); for (let i = 0; i < 3; i++) addPrim(A, bs, 'box', 'C_UpperChest', [(i - 1) * .06, uc[1] + .21, z - .07], [.055, .028, .11], null, 0xb5653e); break }
    case 'basket': { const hd = W('L_Hand'); addPrim(A, bs, 'hemi', 'L_Hand', [hd[0] + .07, hd[1] - .12, hd[2]], [.11, -.08, .08], null, c, { tile: 'P_grain' }); addPrim(A, bs, 'tor', 'L_Hand', [hd[0] + .07, hd[1] - .12, hd[2]], [.11, .08, .25], [PI / 2, 0, 0], mulH(c, .8)); addPrim(A, bs, 'tor', 'L_Hand', [hd[0] + .07, hd[1] - .07, hd[2]], [.06, .06, .12], [0, PI / 2, 0], mulH(c, .8)); for (let i = 0; i < 3; i++) addPrim(A, bs, 'cap', 'L_Hand', [hd[0] + .04 + i * .03, hd[1] - .11, hd[2] + (i - 1) * .025], [.045, .02, .022], [0, .4 * i, 0], 0xc8843a); break }
    case 'sack': { const sh = W('R_Shoulder'); addPrim(A, bs, 'sph', 'R_Shoulder', [sh[0] - .05, sh[1] + .08, sh[2] - .04], [.12, .09, .1], [0, 0, .5], c); break }
    case 'lantern': case 'staff': case 'spear': case 'hoe': {
      if (!hold) { if (p.t === 'lantern') { const hd = W('L_Hand'); addPrim(A, bs, 'cyl', 'L_Hand', [hd[0] + .07, hd[1] - .14, hd[2]], [.035, .08, .035], null, c); addPrim(A, bs, 'cyl', 'L_Hand', [hd[0] + .07, hd[1] - .14, hd[2]], [.026, .07, .026], null, PAL.amber, { glow: 1 }); addPrim(A, bs, 'tor', 'L_Hand', [hd[0] + .07, hd[1] - .07, hd[2]], [.025, .025, .15], [0, PI / 2, 0], c) } break }
      const [x, y, z] = hold, Hh = p.tall ? 2.15 : p.t === 'hoe' ? 1.5 : p.t === 'lantern' ? 1.9 : 2.0, top = Hh, col = p.t === 'staff' ? c : p.c || PAL.timber, rb = 0;
      addPrim(A, bs, 'cyl', rb, [x, top / 2, z], [.017, top, .017], null, col, { tile: p.t === 'staff' ? 'P_solid' : 'P_grain' });
      if (p.t === 'staff') { addPrim(A, bs, 'tor', rb, [x, top + .1, z], [.1, .1, .4], null, c); addPrim(A, bs, 'sph', rb, [x, top + .1, z], [.042, .042, .042], null, p.orb || PAL.cyan, { glow: 1 }); for (const yy of [.4, top - .3]) addPrim(A, bs, 'cyl', rb, [x, yy, z], [.026, .02, .026], null, mixH(c, 0xffffff, .2)) }
      else if (p.t === 'spear') { addPrim(A, bs, 'cone', rb, [x, top + .1, z], [.03, .22, .012], null, p.c2 || PAL.steel); addPrim(A, bs, 'box', rb, [x, top - .02, z], [.12, .02, .02], null, PAL.brass) }
      else if (p.t === 'hoe') { addPrim(A, bs, 'box', rb, [x, top - .02, z + .07], [.1, .03, .16], [.3, 0, 0], p.c2 || PAL.steel) }
      else { const ax = x - .2; addPrim(A, bs, 'cyl', rb, [x - .1, top - .02, z], [.012, .22, .012], [0, 0, PI / 2], PAL.timber, { tile: 'P_grain' }); addPrim(A, bs, 'cyl', rb, [ax, top - .08, z], [.003, .12, .003], null, c); const ly = top - .22; addPrim(A, bs, 'cyl', rb, [ax, ly, z], [.042, .12, .042], null, c); addPrim(A, bs, 'cyl', rb, [ax, ly, z], [.034, .1, .034], null, PAL.amber, { glow: 1 }); addPrim(A, bs, 'cone', rb, [ax, ly + .09, z], [.052, .06, .052], null, c); addPrim(A, bs, 'cyl', rb, [ax, ly - .065, z], [.046, .012, .046], null, c) }
      break;
    }
  }
}
function addHairExtra(A, bs, R, FL, g, lod) {
  const h = FL.cap, hs = FL.hs, hc = [(h[0] + h[3]) / 2, h[4], (h[2] + h[5]) / 2], hrx = (h[3] - h[0]) / 2, hrz = (h[5] - h[2]) / 2, col = mulH(g.hair.c, 1.0), B = (k, p, s, r, c, o) => addPrim(A, bs, k, 'C_Head', p, s, r, c, Object.assign({ tile: 'P_grain' }, o || {}));
  const ex = HAIR[g.hair.id].extra;
  if (ex === 'crown') { const y = h[4] - .045 * hs; for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI; B('sph', [hc[0] + Math.sin(a) * hrx * .9, y + Math.cos(a) * .012 - (Math.cos(a) > 0 ? .012 : 0), hc[2] + Math.cos(a) * hrz * .92], [.03 * hs, .024 * hs, .026 * hs], [0, a, .5], col) } }
  if (ex === 'topknot') { const y = h[4] - .005; B('sph', [hc[0], y + .02 * hs, hc[2] - hrz * .15], [.05 * hs, .045 * hs, .05 * hs], null, col); B('tor', [hc[0], y - .005, hc[2] - hrz * .15], [.04 * hs, .04 * hs, .2], [PI / 2, 0, 0], col); for (const s of [-1, 1]) B('cyl', [hc[0] + s * .02, y + .03 * hs, hc[2] - hrz * .15], [.004, .14 * hs, .004], [0, 0, s * 1.2], PAL.brass, { tile: 'P_solid' }) }
  if (ex === 'tie') { B('sph', [hc[0], h[1] + (h[4] - h[1]) * .35, h[2] - .01], [.035 * hs, .045 * hs, .03 * hs], null, col); B('tor', [hc[0], h[1] + (h[4] - h[1]) * .35 + .03, h[2] - .005], [.022, .022, .15], [PI / 2, 0, 0], PAL.leather, { tile: 'P_solid' }) }
  if (ex === 'braid') {
    const y0 = h[1] + (h[4] - h[1]) * .3, z0 = h[2] + .005, n = 9, uc = FL.W('C_UpperChest'), sp = FL.W('C_Spine');
    for (let i = 0; i < n; i++) { const y = y0 - i * .05 * hs, z = z0 - .02 - Math.min(.06, i * .012), bone = y > FL.W('C_Neck')[1] ? 'C_Head' : y > uc[1] ? 'C_UpperChest' : 'C_Chest', s = (1 - i / n * .45) * hs; addPrim(A, bs, 'sph', bone, [(i % 2 ? .008 : -.008), y, z], [.03 * s, .036 * s, .026 * s], [0, 0, i % 2 ? .4 : -.4], col, { tile: 'P_grain' }) }
    addPrim(A, bs, 'cyl', 'C_Chest', [0, y0 - n * .05 * hs + .01, z0 - .07], [.016, .025, .016], null, PAL.brass);
  }
}

// ---------- finish: typed arrays, the skeleton, and the mesh
function finish(A, bs, R, g, lod, opt, FL) {
  const geo = new T.BufferGeometry(), n = A.n;
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(A.P), 3));
  geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(A.N), 3));
  geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(A.U), 2));
  geo.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(A.SI), 4));
  geo.setAttribute('skinWeight', new T.BufferAttribute(new Float32Array(A.SW), 4));
  const u8 = (arr, k) => { const o = new Uint8Array(arr.length); for (let i = 0; i < arr.length; i++) o[i] = clamp(Math.round(arr[i] * 255), 0, 255); return new T.BufferAttribute(o, k, true) };
  geo.setAttribute('cA', u8(A.A, 3)); geo.setAttribute('cB', u8(A.Bc, 4)); geo.setAttribute('cC', u8(A.Cc, 4));
  const idx = A.iO.concat(A.iB, A.iL), I = n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx);
  geo.setIndex(new T.BufferAttribute(I, 1));
  geo.addGroup(0, A.iO.length, 0); if (A.iB.length) geo.addGroup(A.iO.length, A.iB.length, 1); geo.addGroup(A.iO.length + A.iB.length, A.iL.length, 2);
  const morph = lod === 0, mi = { Blink: 0, A: 1, Fun: 2, Joy: 3 };
  if (morph) { geo.morphAttributes.position = []; geo.morphTargetsRelative = true; for (const nm of ['Blink', 'A', 'Fun', 'Joy']) { const a = new Float32Array(n * 3); for (const m of A.mo[nm]) { a[m[0] * 3] = m[1]; a[m[0] * 3 + 1] = m[2]; a[m[0] * 3 + 2] = m[3] } geo.morphAttributes.position.push(new T.BufferAttribute(a, 3)) } }
  geo.computeBoundingSphere();
  const root = new T.Group, bones = bs.bones.map((b, i) => { const q = new T.Bone; q.name = b.n; const p = b.p >= 0 ? R.Wp[b.p] : [0, 0, 0]; q.position.set(R.Wp[i][0] - p[0], R.Wp[i][1] - p[1], R.Wp[i][2] - p[2]); return q }), b = {};
  bs.bones.forEach((q, i) => { b[q.n] = bones[i]; if (q.p >= 0) bones[q.p].add(bones[i]); else root.add(bones[i]) });
  const skel = new T.Skeleton(bones, R.Wp.map(w => new T.Matrix4().makeTranslation(-w[0], -w[1], -w[2])));
  const mats = [toonMat('solid', morph), toonMat('blend', morph), HIDDEN], mesh = new T.SkinnedMesh(geo, mats);
  root.add(mesh); mesh.bind(skel, new T.Matrix4()); mesh.frustumCulled = false;
  if (!morph) mesh.morphTargetInfluences = [0, 0, 0, 0];
  let outline = null;
  if (opt.outline && lod === 0) { outline = new T.SkinnedMesh(geo, [HIDDEN, HIDDEN, toonMat('line', morph)]); root.add(outline); outline.bind(skel, new T.Matrix4()); outline.frustumCulled = false; outline.morphTargetInfluences = mesh.morphTargetInfluences }
  for (const s of ['L', 'R']) for (const f of ['Index', 'Middle', 'Ring', 'Little']) for (let i = 1; i < 4; i++) { const q = b[s + '_' + f + i]; if (q) q.rotation.z = (s === 'L' ? -1 : 1) * (.22 + i * .1) }
  root.scale.setScalar(g.body.scale);
  root.name = 'npc:' + g.cls + ':' + g.seed;
  const C = { root, mesh, outline, b, skel, M: { mi }, genome: g, lod, hold: g.garb.hold ? 1 : 0, stoop: g.body.stoop || 0, blink: 1 + (g.seed % 400) / 100,
    stats: { verts: n, tris: (A.iO.length + A.iB.length) / 3, calls: 1 + (A.iB.length ? 1 : 0) + (outline ? 1 : 0) },
    dispose() { geo.dispose(); root.parent && root.parent.remove(root) } };
  return C;
}

// ---------- LOD 2: a few hundred triangles, same skeleton and colours, for crowds far away
function buildProxy(g, opt) {
  const bs = B[g.base], A = new Asm(bs, 2), R = retarget(bs, g.body), W = n => R.Wp[bs.bix[n]], sk = hex(g.skin);
  const pieces = g.garb.pieces, gown = pieces.filter(p => p.t === 'gown'), outer = gown.length ? gown[gown.length - 1] : null, body = g.garb.body;
  const top = body.torso, legs = body.uleg, arm = body.uarm, larm = body.larm, foot = body.foot;
  const seg = (k, a, bb, r, c, bone) => { const p = W(a), q = W(bb), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], d = sub3(q, p), l = Math.hypot(d[0], d[1], d[2]); const rot = Math.abs(d[0]) > Math.abs(d[1]) ? [0, 0, PI / 2] : [0, 0, 0]; addPrim(A, bs, k, bone || a, m, [r, l + r, r], rot, c) };
  const P = (k, bone, p, s, c, o) => addPrim(A, bs, k, bone, p, s, null, c, o);
  // trunk and skirt
  const hp = W('C_Hips'), uc = W('C_UpperChest'), nk = W('C_Neck'), hd = W('C_Head'), gs = g.body.girth;
  P('cap', 'C_Chest', [0, (hp[1] + nk[1]) / 2, .005], [.13 * gs, (nk[1] - hp[1]) / 2 + .03, .095 * gs], top);
  for (const s of ['L_', 'R_']) { seg('cap', s + 'UpperArm', s + 'LowerArm', .042 * g.body.armGirth, arm); seg('cap', s + 'LowerArm', s + 'Hand', .036, larm); P('sph', s + 'Hand', W(s + 'Hand').map((v, i) => i === 0 ? v + Math.sign(v) * .04 : v), [.045, .03, .04], body.hand); seg('cap', s + 'UpperLeg', s + 'LowerLeg', .065 * g.body.legGirth, legs); seg('cap', s + 'LowerLeg', s + 'Foot', .05, legs); P('box', s + 'Foot', [W(s + 'Foot')[0], .04, W(s + 'Foot')[2] + .04], [.08, .07, .2], foot) }
  if (outer) { const hem = resolveY(bs, outer.hem), c = rgb(outer.c[0]); const top_ = outer.top === 0 ? hp[1] + .05 : uc[1]; const yy = (top_ + hem) / 2; addPrim(A, bs, 'cone', 'C_Hips', [0, yy, .0], [.2 + (outer.flare || .1) * .6, top_ - hem, .16 + (outer.flare || .1) * .5], [0, 0, 0], outer.c[0]); addPrim(A, bs, 'cyl', 'C_Hips', [0, hem + .02, 0], [.2 + (outer.flare || .1) * .6 * .98, .04, .16 + (outer.flare || .1) * .5], null, outer.c[1] || outer.c[0]) }
  P('sph', 'C_Neck', [0, (nk[1] + hd[1]) / 2, -.005], [.04, .05, .04], sk);
  const hs = g.body.head, hy = hd[1] + .09 * hs;
  P('sph', 'C_Head', [0, hy, .01], [.085 * hs, .1 * hs, .09 * hs], sk);
  if (!g.hair.hood) { P('sph', 'C_Head', [0, hy + .03 * hs, -.008], [.095 * hs, .095 * hs, .1 * hs], g.hair.c); if (/H03|H06|H10/.test(g.hair.id)) P('box', 'C_Head', [0, hy - .2, -.07], [.17 * hs, .4, .05], g.hair.c) }
  else P('sph', 'C_Head', [0, hy + .02, -.012], [.11 * hs, .12 * hs, .11 * hs], (pieces.find(p => p.t === 'hood') || { c: [PAL.deep] }).c[0]);
  for (const e of [-1, 1]) P('sph', 'C_Head', [e * .032 * hs, hy - .005, .085 * hs], [.012, .016, .006], g.eyes.c);
  const hat = g.garb.props.find(p => /hat|cap|toque|helm|scarf|wrap/.test(p.t)); if (hat) P('cyl', 'C_Head', [0, hy + .1 * hs, 0], [.11 * hs, .05, .11 * hs], hat.c);
  const C = finish(A, bs, R, g, 2, {}, null);
  C.proxy = 1;
  return C;
}

// =========================================================================================
// 6. Pose driver (preview and anything outside the game; the game keeps its own hiPose)
// =========================================================================================
const _ax = new T.Vector3, _q1 = new T.Quaternion, _q2 = new T.Quaternion, _ex = new T.Vector3(1, 0, 0), _ez = new T.Vector3(0, 0, 1);
function armPose(up, lo, sw, rz, fx, s) { const th = -s * 1.3 + rz; up.quaternion.copy(_q1.setFromAxisAngle(_ex, sw)).multiply(_q2.setFromAxisAngle(_ez, th)); lo.quaternion.setFromAxisAngle(_ax.set(Math.cos(th), -Math.sin(th), 0), fx) }
function pose(C, t, o = {}) {
  const b = C.b, w = o.walk || 0, ph = t * (o.cadence || 7.2) + (C.genome.seed % 100) * .1, s = Math.sin(ph), c = Math.cos(ph);
  const lsw = C.hold ? -.5 : -s * .45 * w, lfx = C.hold ? -1.15 : -(.15 + Math.max(0, -s) * .35 * w);
  armPose(b.R_UpperArm, b.R_LowerArm, lsw, 0, lfx, -1); armPose(b.L_UpperArm, b.L_LowerArm, s * .45 * w, 0, -(.15 + Math.max(0, s) * .35 * w), 1);
  b.R_UpperLeg.rotation.x = s * .5 * w; b.L_UpperLeg.rotation.x = -s * .5 * w; b.R_LowerLeg.rotation.x = Math.max(0, c) * .8 * w; b.L_LowerLeg.rotation.x = Math.max(0, -c) * .8 * w;
  b.C_Hips.position.y = b.C_Hips.userData.y0 == null ? (b.C_Hips.userData.y0 = b.C_Hips.position.y) : b.C_Hips.userData.y0 - Math.abs(c) * .02 * w;
  const look = o.look == null ? Math.sin(t * .45 + C.genome.seed) * .3 : o.look;
  b.C_Head.rotation.set(-.03 + Math.sin(t * .7) * .03, look * .65, Math.sin(t * .37) * .03); b.C_Neck.rotation.y = look * .35;
  const br = Math.sin(t * 1.7); b.C_UpperChest.scale.set(1 + br * .008, 1 + br * .004, 1 + br * .018); b.C_Spine.rotation.x = (C.stoop || 0) + w * .04;
  const inf = C.mesh.morphTargetInfluences; if (C.lod === 0 && inf) { const bl = (t + C.blink) % 4.2; inf[0] = bl < .13 ? 1 : 0; inf[1] = o.talk ? Math.max(0, Math.sin(t * 14) * .55 + Math.sin(t * 31) * .3) : 0; inf[2] = o.smile == null ? .35 : o.smile }
}

// =========================================================================================
// 7. Init, game adapter, descriptions
// =========================================================================================
NPC.init = function (pack, atlas) {
  for (const k of ['A', 'B', 'C']) if (!B[k]) B[k] = decodeBase(k, pack[k]);
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => { const tex = new T.Texture(im); tex.flipY = false; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter; tex.needsUpdate = true; ATL = { w: atlas.w, h: atlas.h, t: atlas.t, pat: atlas.pat, tex }; NPC.ready = true; res(NPC) };
    im.onerror = rej; im.src = atlas.img;
  });
};
NPC.genome = genome;
NPC.build = build;
NPC.pose = pose;
NPC.armPose = armPose;
// one call for the game: a deterministic person for an agent, same seed -> same person
NPC.forAgent = function (a, opt = {}) {
  const seed = a.npcSeed != null ? a.npcSeed : hash32(a.name || '', a.cls, Math.round(a.x0 != null ? a.x0 : a.x), Math.round(a.z0 != null ? a.z0 : a.z));
  const g = a.npcGenome || (a.npcGenome = genome(seed, { cls: a.cls, age: a.kid ? 'child' : a.old ? 'elder' : 'adult' }));
  const C = build(g, opt);
  const ps = a.g && a.g.scale ? a.g.scale.x : 1; if (ps && ps !== 1) C.root.scale.multiplyScalar(1 / ps);
  return C;
};
NPC.describe = function (g) {
  const cap = s => s[0].toUpperCase() + s.slice(1), bits = [];
  bits.push(cap(g.role) + (g.role !== g.cls ? ' (' + g.cls + ')' : ''));
  bits.push(g.age === 'child' ? 'child, ' + g.years : g.age === 'elder' ? 'elder, ' + g.years : g.years + '');
  bits.push(g.ids.body + '/' + g.ids.face + ' ' + g.hair.id + ' ' + g.eyes.id);
  if (g.beard.style !== 'none') bits.push(g.beard.style + ' beard');
  if (g.face.elf) bits.push('elf-eared');
  if (g.hair.bald) bits.push('balding');
  return bits.join(' · ');
};
NPC.sampleTris = function () { return Object.fromEntries(Object.entries(B).map(([k, b]) => [k, b.idx.length / 3])) };
root.OortNPC = NPC;
})(typeof window !== 'undefined' ? window : globalThis);
