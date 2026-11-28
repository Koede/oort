// Visual review shots. Boots the built game headless, advances the clock, and photographs fixed spots.
//   node qa/shots.js               all spots in qa/shots.config.js
//   node qa/shots.js plaza ledger  only the named spot ids
// Env: OORT_HTML = built game to shoot (default ../kingdom-of-oort.html, as lib.js); SHOT_SCALE = 1 (default) or 2; THREE as lib.js.
// Output (qa/shots/): <id>.png per spot, manifest.json (status per spot: ok | missing | error), index.html and contact-sheet.png.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const CFG = require('./shots.config.js');

const HTML = path.resolve(process.env.OORT_HTML || path.join(__dirname, '../kingdom-of-oort.html'));
const THREE = path.resolve(process.env.THREE || path.join(__dirname, '../test/three.min.js'));
const OUT = path.join(__dirname, 'shots');
const IGN = /ERR_FAILED|Fetch API|URL scheme|fonts\.g|net::/;

const only = process.argv.slice(2);
const spots = CFG.spots.filter(s => !only.length || only.includes(s.id));
if (!spots.length) { console.error('no spot matches ' + only.join(', ')); process.exit(2); }
// stable sort by day so one run only moves forward in time
const ordered = spots.map((s, i) => ({ s, i }))
  .sort((a, b) => ((a.s.days ?? CFG.days) - (b.s.days ?? CFG.days)) || a.i - b.i)
  .map(x => x.s);

// seeded Math.random (mulberry32) so the same spot looks the same each run; runs before any game script
const SEED_JS = `(function(){let a=${CFG.seed >>> 0};Math.random=function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();`;

async function boot() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: CFG.viewport, deviceScaleFactor: +(process.env.SHOT_SCALE || 1) });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await p.addInitScript(SEED_JS);
  // three.js is served locally (no CDN in the sandbox); expose the renderer as window.__R for debugging
  const HOOK = ';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';
  const src = fs.readFileSync(THREE, 'utf8') + HOOK;
  await p.route('**/three.min.js', r => r.fulfill({ body: src, contentType: 'text/javascript' }));
  await p.route('**/fonts.googleapis.com/**', r => r.abort());
  await p.goto('file://' + HTML);
  await p.waitForFunction(() => !!window.__oort, null, { timeout: 90000 });
  await p.evaluate(() => __oort.start());
  await p.waitForTimeout(1500);
  return { b, p, errs };
}

// advance the simulation with the clock frozen (same loop the smoke tests use), to a game day and hour of day
const advanceTo = (p, day, hour) => p.evaluate(([d, h]) => {
  const o = __oort; OORT.clock.paused = true; let n = 0;
  const f = h / 24;
  while ((OORT.clock.day < d || (OORT.clock.day === d && OORT.clock.dayF < f)) && n < 2e6) { o.sim(.25); n++ }
  return { day: OORT.clock.day, hour: +(OORT.clock.dayF * 24).toFixed(1), steps: n };
}, [day, hour]);

// place the camera; returns where it ended up, or {err}
const place = (p, sp) => p.evaluate(sp => {
  const o = __oort;
  const lotAt = q => {
    const L = o.lots.find(l => l.name && l.name.toLowerCase().includes(q.toLowerCase()));
    return L ? [L.x, L.z] : null;
  };
  if (sp.tp != null) o.tp(sp.tp);
  if (sp.at) {
    let x, z;
    if (sp.at.lot) { const c = lotAt(sp.at.lot); if (!c) return { err: 'no lot matching ' + sp.at.lot }; x = c[0] + (sp.at.dx || 0); z = c[1] + (sp.at.dz || 0) }
    else { x = sp.at.x; z = sp.at.z }
    o.PL.x = x; o.PL.z = z; o.PL.y = o.hAt(x, z); o.PL.vy = 0;
  }
  if (sp.look) {
    let lx, lz, ly;
    if (sp.look.lot) { const c = lotAt(sp.look.lot); if (!c) return { err: 'no lot matching ' + sp.look.lot }; [lx, lz] = c }
    else if (sp.look.length === 3) { [lx, ly, lz] = sp.look }
    else [lx, lz] = sp.look;
    if (ly == null) ly = o.hAt(lx, lz) + 1.5;
    const dx = lx - o.PL.x, dz = lz - o.PL.z, eyeY = o.PL.y + 1.68;
    // three.js forward for (pitch, yaw) is (-sin yaw, sin pitch, -cos yaw)
    o.setYaw(Math.atan2(-dx, -dz), Math.atan2(ly - eyeY, Math.hypot(dx, dz) || 1));
  } else if (sp.yaw != null) o.setYaw(sp.yaw, sp.pitch || 0);
  return { x: +o.PL.x.toFixed(1), z: +o.PL.z.toFixed(1), y: +o.PL.y.toFixed(1) };
}, sp);

const closePanels = async p => {
  await p.keyboard.press('Escape');
  await p.evaluate(() => { const q = document.getElementById('qp'); if (q) q.hidden = true });
};

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const { b, p, errs } = await boot();
  const worldSeed = await p.evaluate(() => OORT.save.snapshot().sections.world.data.worldSeed);
  const manifest = { build: path.basename(HTML), builtAt: fs.statSync(HTML).mtime.toISOString(), when: new Date().toISOString(), worldSeed, spots: [] };
  for (const sp of ordered) {
    const entry = { id: sp.id, title: sp.title, status: 'ok', notes: [], file: sp.id + '.png' };
    try {
      await closePanels(p);
      const adv = await advanceTo(p, sp.days ?? CFG.days, sp.hour ?? CFG.hour);
      entry.day = adv.day; entry.hour = adv.hour;
      const pos = await place(p, sp);
      if (pos.err) { entry.status = 'missing'; entry.notes.push(pos.err) }
      else entry.pos = pos;
      for (const k of sp.keys || []) { await p.keyboard.press(k); await p.waitForTimeout(150) }
      if (sp.click) {
        try { await p.click(sp.click, { timeout: 1500 }); await p.waitForTimeout(300) }
        catch (e) { entry.status = 'missing'; entry.notes.push('no element for click ' + sp.click) }
      }
      if (sp.js) {
        try { await p.evaluate(src => { (0, eval)(src) }, sp.js) }
        catch (e) { entry.status = 'error'; entry.notes.push('js: ' + e.message.slice(0, 200)) }
      }
      await p.waitForTimeout(sp.wait ?? 600);
      await p.screenshot({ path: path.join(OUT, sp.id + '.png') });
    } catch (e) {
      entry.status = 'error'; entry.notes.push(e.message.slice(0, 300));
    }
    const pageErrs = errs.splice(0).filter(e => !IGN.test(e));
    if (pageErrs.length) { entry.notes.push('page errors: ' + pageErrs.slice(0, 3).join(' | ')); if (entry.status === 'ok') entry.status = 'error' }
    manifest.spots.push(entry);
    console.log(`${entry.status.padEnd(7)} ${sp.id} day ${entry.day ?? '?'} ${entry.hour ?? '?'}h${entry.notes.length ? ' :: ' + entry.notes.join(' ; ') : ''}`);
  }
  // the lots that exist in this run, so a spot can name them (lot names are seeded, so they repeat)
  manifest.lots = await p.evaluate(() => __oort.lots.map(l => ({ name: l.name || l.kind, kind: l.kind, x: Math.round(l.x), z: Math.round(l.z), done: !!l.done })));
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
  await contactSheet(b, manifest);
  await b.close();
  console.log(`wrote ${manifest.spots.length} shot(s) and contact-sheet.png to ${OUT}`);
}

// contact sheet: a plain HTML grid of the shots with captions, rendered to one PNG (no image tools needed)
async function contactSheet(b, manifest) {
  const cell = s => `<figure class="${s.status}"><img src="${s.file}" alt=""><figcaption><b>${s.id}</b> · day ${s.day ?? '?'} ${s.hour != null ? Math.floor(s.hour) + ':00' : ''} · ${s.status}<br>${s.title}${s.notes.length ? '<br><i>' + s.notes.join(' ; ').replace(/</g, '&lt;') + '</i>' : ''}</figcaption></figure>`;
  const html = `<!doctype html><meta charset="utf-8"><title>Contact sheet</title><style>
  body{margin:0;padding:16px;background:#1b1d22;color:#eee;font:14px/1.35 system-ui,sans-serif}
  h1{font-size:16px;margin:0 0 12px;font-weight:600}
  .g{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
  figure{margin:0;background:#262930;border-radius:6px;overflow:hidden}
  figure.missing{outline:2px solid #c9a227}figure.error{outline:2px solid #d9534f}
  img{display:block;width:100%;height:auto}
  figcaption{padding:8px 10px;font-size:12px}
  </style><h1>${manifest.build} · built ${manifest.builtAt.slice(0, 16).replace('T', ' ')} · seed ${manifest.worldSeed}</h1><div class="g">${manifest.spots.map(cell).join('')}</div>`;
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  await pg.goto('file://' + path.join(OUT, 'index.html'));
  await pg.waitForLoadState('load');
  await pg.evaluate(() => Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r }))));
  await pg.screenshot({ path: path.join(OUT, 'contact-sheet.png'), fullPage: true });
  await pg.close();
}

main().catch(e => { console.error('shots failed: ' + e.message); process.exit(1) });
