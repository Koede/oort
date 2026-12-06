// Guide facing probe: puts the player 5 m from the guide on four sides, lets the real frame loop run,
// and reports whether the guide's body (rotation.y, lerped in pose()) turns to face the player.
// Run from oort-game: OORT_HTML=<built game> node qa/guide-face-probe.js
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
  await p.goto('file://' + HTML);
  await p.waitForFunction(() => !!window.__oort, null, { timeout: 90000 });
  await p.evaluate(() => __oort.start());
  await p.waitForTimeout(1500);
  const cases = [['player +Z of guide', 0, 5], ['player -Z of guide', 0, -5], ['player +X of guide', 5, 0], ['player -X of guide', -5, 0]];
  const res = [];
  for (const [name, dx, dz] of cases) {
    await p.evaluate(([dx, dz]) => { const o = __oort, g = o.el; o.PL.x = g.x + dx; o.PL.z = g.z + dz; o.PL.y = o.hAt(o.PL.x, o.PL.z); o.PL.vy = 0; }, [dx, dz]);
    await p.waitForTimeout(2500);
    res.push(await p.evaluate(name => {
      const o = __oort, g = o.el, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
      const want = Math.atan2(o.PL.x - g.x, o.PL.z - g.z);
      return { name, mode: g.mode, guide: [+g.x.toFixed(1), +g.z.toFixed(1)], face: +g.face.toFixed(3), rotY: +g.g.rotation.y.toFixed(3), wantFacePlayer: +want.toFixed(3), errRad: +wrap(g.g.rotation.y - want).toFixed(3), pk: !!g.pk, hi: !!g.hi };
    }, name));
  }
  const bad = res.filter(r => Math.abs(r.errRad) > 0.35);
  for (const r of res) console.log(`${Math.abs(r.errRad) > 0.35 ? 'FAIL' : 'ok  '} GF-01 ${r.name}: body ${r.rotY} vs player bearing ${r.wantFacePlayer} (err ${r.errRad} rad)`);
  console.log('page errors:', errs.slice(0, 5));
  await b.close();
  process.exit(bad.length || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
