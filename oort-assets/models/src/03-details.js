/* Oort models: instanced detail library. Each detail is a tiny mesh in a unit frame, base at y=0, facing +z,
   placed per instance with a matrix and optional colour. The game builds ONE InstancedMesh per detail name. */
const DET = {};
const arcPts = (cx, cy, r, n, a0, a1) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };

DET.door_plain = b => { b.boxB('ashlar', 'ashlar', 0, 0, 0.02, 1.14, 1.06, 0.1, 'unsew'); b.boxB('timber', 'timber', 0, 0.0, 0.04, 0.9, 0.97, 0.08); b.boxB('metal', 'metal', 0.3, 0.45, 0.1, 0.06, 0.06, 0.04); b.boxB('ashlar', 'ashlar', 0, -0.0, 0.1, 1.3, 0.05, 0.22, 'u'); };
DET.door_studded = b => { DET.door_plain(b); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) b.boxB('metal', 'metal', -0.3 + i * 0.3, 0.15 + j * 0.22, 0.1, 0.05, 0.05, 0.03); };
DET.door_double = b => { b.boxB('ashlar', 'ashlar', 0, 0, 0.02, 1.14, 1.06, 0.1, 'unsew'); b.boxB('timber', 'timber', -0.225, 0, 0.04, 0.44, 0.97, 0.08); b.boxB('timber', 'timber', 0.225, 0, 0.04, 0.44, 0.97, 0.08); b.boxB('metal', 'metal', -0.05, 0.45, 0.1, 0.04, 0.12, 0.03); b.boxB('metal', 'metal', 0.05, 0.45, 0.1, 0.04, 0.12, 0.03); };
DET.door_arched = b => { const r = 0.5, pts = [[-0.5, 0]].concat([[0.5, 0]], arcPts(0, 0.5, r, 8, 0, PI).slice().reverse().reverse()); /* [-.5,0],[.5,0], arc from (0.5,.5) to (-.5,.5) */
  const outer = [[-0.5, 0], [0.5, 0]].concat(arcPts(0, 0.5, 0.5, 8, 0, PI)); b.prism('timber', 'timber', outer, 0.0, 0.08, 'f'); b.boxB('metal', 'metal', 0.3, 0.4, 0.1, 0.06, 0.06, 0.04); b.boxB('metal', 'metal', 0, 0.2, 0.09, 0.9, 0.04, 0.02); b.boxB('metal', 'metal', 0, 0.62, 0.09, 0.9, 0.04, 0.02); };
DET.gate_leaf = b => { b.boxB('timber', 'timber', 0, 0, 0, 1, 1, 0.12, 'unsew'); for (let i = 0; i < 5; i++) b.boxB('metal', 'metal', 0, 0.1 + i * 0.2, 0.07, 1, 0.05, 0.02); for (let i = 0; i < 4; i++) b.boxB('metal', 'metal', -0.4 + i * 0.27, 0, 0.07, 0.05, 1, 0.02); };
DET.window_rect = b => { b.boxB('ashlar', 'ashlar', 0, -0.06, 0.02, 1.2, 0.08, 0.14, 'usew'); b.boxB('timber', 'timber', 0, 0, 0.0, 1.04, 1.0, 0.06, 's'); b.quad('glass', [-0.46, 0.05, 0.05], [0.46, 0.05, 0.05], [0.46, 0.95, 0.05], [-0.46, 0.95, 0.05], b.col('glass', 0)); b.boxB('timber', 'timber', 0, 0, 0.06, 0.06, 1.0, 0.03); b.boxB('timber', 'timber', 0, 0.5, 0.06, 1.04, 0.06, 0.03); };
DET.window_arch = b => { const outer = [[-0.5, 0], [0.5, 0]].concat(arcPts(0, 0.5, 0.5, 8, 0, PI)); b.prism('timber', 'timber', outer, 0.0, 0.05, 'f');
  const inner = [[-0.42, 0.04], [0.42, 0.04]].concat(arcPts(0, 0.5, 0.42, 8, 0, PI).map(p => [p[0], p[1] - 0.04])); b.push().T(0, 0, 0.055); const c = b.col('glass', 0); for (let i = 1; i < inner.length - 1; i++) b.tri('glass', [inner[0][0], inner[0][1], 0], [inner[i][0], inner[i][1], 0], [inner[i + 1][0], inner[i + 1][1], 0], c); b.pop(); b.boxB('timber', 'timber', 0, 0, 0.06, 0.06, 0.92, 0.03); b.boxB('ashlar', 'ashlar', 0, -0.05, 0.03, 1.15, 0.07, 0.14, 'unsew'); };
DET.window_round = b => { const pts = arcPts(0, 0.5, 0.5, 10, 0, 2 * PI).slice(0, -1); b.prism('ashlar', 'ashlar', pts, 0, 0.06, 'f'); b.push().T(0, 0, 0.065); const c = b.col('glass', 0); const q = arcPts(0, 0.5, 0.38, 10, 0, 2 * PI).slice(0, -1); for (let i = 1; i < q.length - 1; i++) b.tri('glass', [q[0][0], q[0][1], 0], [q[i][0], q[i][1], 0], [q[i + 1][0], q[i + 1][1], 0], c); b.pop(); };
DET.shutter = b => { b.boxB('timber', 'timber', 0, 0, 0, 0.94, 1, 0.05, 'sew'); for (let i = 0; i < 2; i++) b.boxB('timber', 0x5a4028, 0, 0.25 + i * 0.4, 0.03, 0.88, 0.05, 0.02, 's'); };
DET.shopfront = b => { b.boxB('timber', 'timber', 0, 0.0, 0.25, 1.0, 0.1, 0.5, 'unsew'); b.boxB('timber', 'timber', 0, 0.0, 0.25, 1.0, 0.9 * 0.5, 0.06, 'sew'); b.push().T(0, 1.02, 0.06).Rx(-0.9); b.boxB('timber', 'timber', 0, -0.4, 0.3, 1.0, 0.05, 0.6, 'udnsew'); b.pop(); b.boxB('timber', 'timber', -0.48, 0, 0.1, 0.06, 1.0, 0.12, 'unsew'); b.boxB('timber', 'timber', 0.48, 0, 0.1, 0.06, 1.0, 0.12, 'unsew'); };
DET.slit = b => { b.boxB('metal', 0x111114, 0, 0, 0.03, 0.12, 0.7, 0.04, 'sew'.replace('s', 's')); };
DET.barrel = b => { b.lathe('timber', 'timber', [[0.28, 0], [0.36, 0.25], [0.38, 0.45], [0.36, 0.65], [0.28, 0.9]], 10, { capTop: true }); for (const y of [0.15, 0.75]) b.lathe('metal', 'metal', [[0.31 + (y < 0.4 ? 0.0 : 0), y], [0.31, y + 0.04]], 10); b.lathe('metal', 'metal', [[0.385, 0.42], [0.385, 0.48]], 10); };
DET.crate = b => { b.boxB('timber', 'timber', 0, 0, 0, 0.7, 0.55, 0.7); b.boxB('timber', 0x5a4028, 0, 0.0, 0.0, 0.74, 0.08, 0.74, 'sewn'.replace('n', 'n')); b.boxB('timber', 0x5a4028, 0, 0.47, 0.0, 0.74, 0.08, 0.74, 'sewn'); };
DET.sack = b => { b.lathe('cloth', 0xc8b78a, [[0.26, 0], [0.3, 0.12], [0.26, 0.4], [0.14, 0.55], [0.0, 0.58]], 8, { capBottom: true }); };
DET.basket = b => { b.lathe('timber', 0xa8824a, [[0.2, 0], [0.32, 0.3]], 8, { capBottom: true }); b.lathe('cloth', 0xd2a038, [[0.3, 0.3], [0.22, 0.42], [0, 0.46]], 8); };
DET.lantern = b => { b.boxB('metal', 'brass', 0, 0, 0, 0.2, 0.04, 0.2); b.boxB('glass', 'ember', 0, 0.04, 0, 0.16, 0.26, 0.16, 'unsewd'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.boxB('metal', 'brass', sx * 0.09, 0.04, sz * 0.09, 0.03, 0.26, 0.03, 'sewn'); b.boxB('metal', 'brass', 0, 0.3, 0, 0.24, 0.04, 0.24); b.cone('metal', 'brass', 0, 0.34, 0, 0.12, 0.12, 4); };
DET.sign_board = b => { b.boxB('timber', 'timber', 0, 0, 0, 0.07, 0.6, 0.8, 'unsew'); b.boxB('cloth', 'brass', 0.04, 0.12, 0, 0.01, 0.34, 0.5, 'e'); b.boxB('cloth', 'brass', -0.04, 0.12, 0, 0.01, 0.34, 0.5, 'w'); };
DET.anvil = b => { b.boxB('timber', 'timber', 0, 0, 0, 0.5, 0.45, 0.5, 'unsew'); b.boxB('metal', 'metal', 0, 0.45, 0, 0.22, 0.12, 0.5, 'unsew'); b.boxB('metal', 'metal', 0, 0.57, 0, 0.3, 0.14, 0.62); b.boxB('metal', 'metal', 0.28, 0.62, 0, 0.3, 0.07, 0.14); };
DET.planter = b => { b.boxB('timber', 'timber', 0, 0, 0, 0.8, 0.28, 0.28); b.boxB('cloth', 'leaf', 0, 0.28, 0, 0.74, 0.22, 0.22, 'unsew'); };
DET.bench = b => { b.boxB('timber', 'timber', 0, 0.42, 0, 1.2, 0.06, 0.36); for (const sx of [-1, 1]) b.boxB('timber', 'timber', sx * 0.5, 0, 0, 0.08, 0.42, 0.32, 'sew'); };
DET.bell = b => { b.lathe('metal', 'brass', [[0.3, 0], [0.22, 0.18], [0.14, 0.4], [0.06, 0.48]], 10, { capTop: true }); };
DET.ember = b => { b.boxB('metal', 'ember', 0, 0, 0, 1, 0.1, 1, 'u'); };
DET.washing = b => { b.strut('metal', 'rust', [-1, 0.0, 0], [1, 0.0, 0], 0.02); for (let i = 0; i < 3; i++) { b.quad('cloth', [-0.7 + i * 0.6, 0, 0], [-0.4 + i * 0.6, 0, 0], [-0.4 + i * 0.6, -0.55, 0], [-0.7 + i * 0.6, -0.55, 0], b.col(['bone', 'cloth', 'indigo'][i])); b.quad('cloth', [-0.7 + i * 0.6, 0, 0], [-0.7 + i * 0.6, -0.55, 0], [-0.4 + i * 0.6, -0.55, 0], [-0.4 + i * 0.6, 0, 0], b.col(['bone', 'cloth', 'indigo'][i])); } };
DET.rack = b => { b.boxB('timber', 'timber', -0.5, 0, 0, 0.08, 1.2, 0.08, 'unsew'); b.boxB('timber', 'timber', 0.5, 0, 0, 0.08, 1.2, 0.08, 'unsew'); b.boxB('timber', 'timber', 0, 1.0, 0, 1.08, 0.06, 0.06); b.boxB('timber', 'timber', 0, 0.55, 0, 1.08, 0.06, 0.06); for (let i = 0; i < 4; i++) b.strut('metal', 'metal', [-0.35 + i * 0.23, 0.45, 0.02], [-0.35 + i * 0.23, 1.0, 0.02], 0.04); };
DET.armillary = b => { /* brass rings: three struts-built rings */
  const ring = (rot) => { b.push(); rot(); const n = 14; for (let i = 0; i < n; i++) { const a = 2 * PI * i / n, a2 = 2 * PI * (i + 1) / n; b.strut('metal', 'brass', [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0], [Math.cos(a2) * 0.5, Math.sin(a2) * 0.5, 0], 0.045); } b.pop(); };
  ring(() => { }); ring(() => b.Ry(PI / 2)); ring(() => b.Rx(PI / 2)); b.boxB('metal', 'brass', 0, -0.07, 0, 0.12, 0.14, 0.12); };
DET.hoop = b => { const n = 12; for (let i = 0; i < n; i++) { const a = PI * i / n, a2 = PI * (i + 1) / n; b.strut('timber', 'timber', [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0], [Math.cos(a2) * 0.5, Math.sin(a2) * 0.5, 0], 0.04); } };

DET.wheel = b => { /* disk in XY, axis Z, radius 0.5 */
  const n = 8; b.cylZ('timber', 'timber', 0, 0, 0, 0.08, 0.16, 6);
  for (let i = 0; i < n; i++) { const a = 2 * PI * i / n, a2 = 2 * PI * (i + 1) / n; b.strut('metal', 'metal', [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0], [Math.cos(a2) * 0.5, Math.sin(a2) * 0.5, 0], 0.07); if (i % 2 === 0) b.strut('timber', 'timber', [0, 0, 0], [Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0], 0.05); } };
/* build the shared geometry for a detail (cached) */
const _detCache = {};
function detailGeo(name) {
  if (_detCache[name]) return _detCache[name];
  const b = new MB(7); b.jit = 0; DET[name](b); return _detCache[name] = b.finish({ detail: name });
}
