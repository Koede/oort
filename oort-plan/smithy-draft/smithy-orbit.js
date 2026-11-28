// Orbit burst around the smithy: daytime and dusk frames at several radii and heights, plus inside-the-yard close-ups.
// Usage: OORT_HTML=<built> THREE=<three.min.js> node qa/smithy-orbit.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HTML = path.resolve(process.env.OORT_HTML), THREE = path.resolve(process.env.THREE);
const OUT = path.resolve(__dirname, 'smithy-orbit'); fs.mkdirSync(OUT, { recursive: true });
const SEED_JS = `(function(){let a=20261126>>>0;Math.random=function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)) });
  await p.addInitScript(SEED_JS);await p.addInitScript('window.__QA_SMITHY=1');
  const HOOK = ';(function(){const O=THREE.WebGLRenderer;THREE.WebGLRenderer=function(...a){const r=new O(...a);window.__R=r;return r};THREE.WebGLRenderer.prototype=O.prototype})();';
  const src = fs.readFileSync(THREE, 'utf8') + HOOK;
  await p.route('**/three.min.js', r => r.fulfill({ body: src, contentType: 'text/javascript' }));
  await p.route('**/fonts.googleapis.com/**', r => r.abort());
  await p.goto('file://' + HTML);
  await p.waitForFunction(() => !!window.__oort, null, { timeout: 90000 });
  await p.evaluate(() => __oort.start()); await p.waitForTimeout(1500);
  const adv = (day, hour) => p.evaluate(([d, h]) => { const o = __oort; OORT.clock.paused = true; let n = 0; const f = h / 24;
    while ((OORT.clock.day < d || (OORT.clock.day === d && OORT.clock.dayF < f)) && n < 2e6) { o.sim(.25); n++ } return { day: OORT.clock.day, hour: +(OORT.clock.dayF * 24).toFixed(1) } }, [day, hour]);
  // the smithy centre and whether the smith has arrived
  const info = await p.evaluate(() => { try { return { sx: window.__smy.x, sz: window.__smy.z, arrived: window.__smy.arrived, built: window.__smy.built } } catch (e) { return { err: e.message } } });
  // wait for the QA arrival and the first forge dressing (pkForge runs on the render tick)
  for (let i = 0; i < 60 && !(await p.evaluate(() => !!window.__smy)); i++) { await p.evaluate(() => { for (let k = 0; k < 4; k++) __oort.sim(.25) }); await p.waitForTimeout(400) }
  const info2 = await p.evaluate(() => ({ x: window.__smy && window.__smy.x, z: window.__smy && window.__smy.z, arrived: window.__smy && window.__smy.arrived, built: window.__smy && window.__smy.built }));
  console.log('smithy', JSON.stringify(info2));
  // frame list: [label, eyeOffsetX, eyeOffsetZ(polar), radius, height, look height]
  const frame = (label, r, ang, h, lh) => p.evaluate(([r, ang, h, lh]) => { const o = __oort, S = window.__smy; const x = S.x + Math.cos(ang) * r, z = S.z + Math.sin(ang) * r;
    o.PL.x = x; o.PL.z = z; o.PL.y = o.hAt(x, z); o.PL.vy = 0; const tx = S.x, tz = S.z, ty = o.hAt(tx, tz) + lh, dx = tx - x, dz = tz - z, eyeY = o.PL.y + h;
    o.setYaw(Math.atan2(-dx, -dz), Math.atan2(ty - eyeY, Math.hypot(dx, dz) || 1)); return 1 }, [r, ang, h, lh]);
  const shot = async name => { await p.waitForTimeout(250); await p.screenshot({ path: path.join(OUT, name + '.png') }) };
  const sim = secs => p.evaluate(s => { for (let i = 0; i < s * 4; i++) __oort.sim(.25) }, secs);
  const log = [];
  for (const [tag, day, hour] of [['day', 40, 13], ['dusk', 40, 18.0]]) {
    const a = await adv(day, hour); log.push(tag + ' ' + JSON.stringify(a));
    // about 20 s of game time: 12 angles x 2 radii x 1 height plus an elevated pass; a frame every ~1.5 s
    let k = 0;
    for (const r of [7, 14]) for (let i = 0; i < 6; i++) {
      const ang = i * Math.PI / 3 + (r === 14 ? .5 : 0);
      await frame(tag, r, ang, 1.7, 1.2); await sim(1.5); await shot(`${tag}-r${r}-a${i}`); k++;
    }
    await frame(tag, 22, .3, 9, 1.5); await sim(1.5); await shot(`${tag}-high`); k++;
    await frame(tag, 3.2, 2.6, 1.7, 1.5); await sim(1.5); await shot(`${tag}-close`); k++;
    log.push(`${tag}: ${k} frames`);
  }
  console.log(log.join('\n')); console.log('errors:', errs.slice(0, 8));
  await b.close();
})().catch(e => { console.error(e); process.exit(1) });
