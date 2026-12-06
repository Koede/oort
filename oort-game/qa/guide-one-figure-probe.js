// GF-02: the guide shows one figure at a time. Counts visible figures of the guide (the close-up root and the pack model)
// near and far, and checks the pack's hidden body parts stay hidden while the pack model is on.
// Run from oort-game: OORT_HTML=<built game> node qa/guide-one-figure-probe.js   (OORT_URL overrides file:// if the pack is served)
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HTML = path.resolve(process.env.OORT_HTML || path.join(__dirname, '../kingdom-of-oort.html'));
const THREE = path.resolve(path.join(__dirname, '../test/three.min.js'));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  const HOOK = ';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';
  await p.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(THREE, 'utf8') + HOOK, contentType: 'text/javascript' }));
  await p.route('**/fonts.googleapis.com/**', r => r.abort());
  await p.goto(process.env.OORT_URL || ('file://' + HTML));
  await p.waitForFunction(() => !!window.__oort, null, { timeout: 90000 });
  await p.evaluate(() => __oort.start());
  await p.waitForTimeout(1500);
  const cases = [['near, 5 m', 5], ['far, 60 m', 60], ['near again, 5 m', 5]];
  const results = [];
  for (const [name, dist] of cases) {
    await p.evaluate(dist => { const o = __oort, g = o.el; o.PL.x = g.x; o.PL.z = g.z + dist; o.PL.y = o.hAt(o.PL.x, o.PL.z); o.PL.vy = 0; }, dist);
    await p.waitForTimeout(2500);
    results.push(await p.evaluate(name => {
      const g = __oort.el;
      const hiVis = !!(g.hi && g.hi.root.visible);
      const pkVis = !!(g.pk && g.pk.w.visible);
      const hidden = g.pk ? (g.pkHid || []).filter(c => c.visible).length : 0;
      return { name, hiVis, pkVis, pkHiddenPartsVisible: hidden, figures: (hiVis ? 1 : 0) + (pkVis ? 1 : 0) };
    }, name));
  }
  let bad = 0;
  for (const r of results) {
    const ok = r.figures <= 1 && r.pkHiddenPartsVisible === 0;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} GF-02 ${r.name}: close-up ${r.hiVis}, pack ${r.pkVis}, pack-hidden parts visible ${r.pkHiddenPartsVisible}`);
  }
  console.log('page errors:', errs.slice(0, 5));
  await b.close();
  process.exit(bad || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
