// Builds the castle kit: node build.mjs
// Reads ../dist/oort-models.js (read only) for the MB builder and exportGLB; writes glb/ and castle.json.
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire(import.meta.url);
const O = req(path.join(here, '..', 'dist', 'oort-models.js'));
const K = req(path.join(here, 'src', 'castle-kit.js'));

const glbDir = path.join(here, 'glb');
fs.mkdirSync(glbDir, { recursive: true });

const rows = [];
for (const id of Object.keys(K.MODULES)) {
  const fin = K.build(O.MB, id, { staged: false });
  const stg = K.build(O.MB, id, { staged: true });
  fs.writeFileSync(path.join(glbDir, id + '.glb'), O.exportGLB(fin));
  fs.writeFileSync(path.join(glbDir, id + '.staged.glb'), O.exportGLB(stg));
  rows.push({
    id,
    note: K.MODULES[id].note,
    file: 'glb/' + id + '.glb',
    staged_file: 'glb/' + id + '.staged.glb',
    dims_m: K.MODULES[id].dims,
    tris: fin.tris,
    draw_calls: Object.keys(fin.classes).length,
    parts: fin.parts,
    stages: stg.parts.filter(p => /^S\d\d_/.test(p)),
  });
  console.log(id.padEnd(20), String(fin.tris).padStart(6), 'tris', String(Object.keys(fin.classes).length).padStart(2), 'draw calls', stg.parts.length, 'staged nodes');
}

const index = {
  kit: 'castle',
  version: '1.0',
  generator: 'castle/src/castle-kit.js (uses oort-models MB and exportGLB, read only)',
  seed: 7,
  units: 'metres, Y up, +Z front, origin at footprint centre (towers, gatehouse) or run centre at the foot (runs, walks, portcullis, leaves)',
  palette: 'oort-models PAL (ashlar, rough, plaster, tile, slate, timber, metal, slate-dark)',
  budgets: { tower_near_tris: 3000, castle_near_tris: 250000, castle_draw_calls: 40 },
  modules: rows,
};
fs.writeFileSync(path.join(here, 'castle.json'), JSON.stringify(index, null, 2) + '\n');
console.log('castle.json and', rows.length * 2, 'GLBs written');

// viewer: template with the oort-models builder and the castle kit inlined (both read only)
const tpl = fs.readFileSync(path.join(here, 'src', 'viewer.template.html'), 'utf8');
const dist = fs.readFileSync(path.join(here, '..', 'dist', 'oort-models.js'), 'utf8');
const kit = fs.readFileSync(path.join(here, 'src', 'castle-kit.js'), 'utf8');
const html = tpl.replace('/*__DIST__*/', () => dist).replace('/*__KIT__*/', () => kit);
fs.writeFileSync(path.join(here, 'viewer.html'), html);
console.log('viewer.html', (html.length / 1024).toFixed(0), 'KB');
