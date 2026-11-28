// Headless look inside a bakery room: forces entry to a fake lot of kind bakery and shoots the oven from several sides.
// node qa/interior.js  (env OORT_HTML, THREE as shots.js)
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HTML = path.resolve(process.env.OORT_HTML || 'kingdom-of-oort.html');
const THREE = path.resolve(process.env.THREE || 'test/three.min.js');
const OUT = path.join(__dirname, 'shots');
const SEED_JS = `(function(){let a=20261126;Math.random=function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--disable-web-security'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)) });
  await p.addInitScript(SEED_JS);
  const src = fs.readFileSync(THREE, 'utf8');
  await p.route('**/three.min.js', r => r.fulfill({ body: src, contentType: 'text/javascript' }));
  await p.route('**/fonts.googleapis.com/**', r => r.abort());
  await p.goto('file://' + HTML);
  await p.waitForFunction(() => !!window.__oort, null, { timeout: 90000 });
  await p.evaluate(() => __oort.start());
  await p.waitForTimeout(2500);
  await p.evaluate(() => { const o = __oort; OORT.clock.paused = true; let n = 0; while ((OORT.clock.day < 3 || (OORT.clock.day === 3 && OORT.clock.dayF < 11 / 24)) && n < 2e6) { o.sim(.25); n++ } });
  // force the entry the way the doorstep does: copy a finished lot, call it a bakery, start the fade
  const r = await p.evaluate(() => {
    const o = __oort, base = o.lots.find(l => l.done && !l.own) || o.lots[0];
    const L = Object.assign({}, base, { name: 'The Daily Loaf Bakery', kind: 'bakery', done: true, own: false, noEnter: false });
    OORT.clock.paused = false; const EN = window.__EN; EN.target = L; EN.lot = null; EN.state = 'fadeout'; EN.t = 0; return { base: base && base.name, state: EN.state };
  });
  console.log('entry', JSON.stringify(r));
  await p.evaluate(() => { for (let i = 0; i < 30; i++) __oort.enFrame(.1) });
  await p.waitForTimeout(1500);
  const info = await p.evaluate(() => { const EN = window.__EN; const lay = EN.lay; return { state: EN.state, kind: EN.room && EN.room.kind, items: lay ? lay.items.filter(i => /oven|table|counter|shelf/.test(i.key)).map(i => ({ key: i.key, x: +i.x.toFixed(2), z: +i.z.toFixed(2), ry: +i.ry.toFixed(3), y: i.y })) : null, spawn: EN.sh && EN.sh.spawn }; });
  console.log(JSON.stringify(info));
  const shot = async (id, fn) => {
    await p.evaluate(fn); await p.waitForTimeout(1200); console.log(id, JSON.stringify(await p.evaluate(() => ({ st: __EN.state, x: +__oort.PL.x.toFixed(2), y: +__oort.PL.y.toFixed(2), z: +__oort.PL.z.toFixed(2) }))));
    await p.screenshot({ path: path.join(OUT, id + '.png') }); console.log('shot', id);
  };
  const look = (eye, tgt) => `(()=>{const o=__oort,P=o.PL;P.x=${eye[0]};P.z=${eye[1]};P.vy=0;const dx=${tgt[0]}-P.x,dz=${tgt[1]}-P.z,ey=P.y+1.68;o.setYaw(Math.atan2(-dx,-dz),Math.atan2(P.y+${tgt[2]}-ey,Math.hypot(dx,dz)||1))})()`;
  await shot('int-spawn', '(()=>{})()');
  const ov = (info.items || []).find(i => i.key === 'oven_s');
  if (ov) {
    const f = ov.ry + Math.PI / 2, fx = Math.sin(f), fz = Math.cos(f);
    const at = (d, side) => [ov.x + fx * d + fz * side, ov.z + fz * d - fx * side];
    await shot('int-oven-front', look(at(2.5, 0), [ov.x, ov.z, 1.1]));
    await shot('int-oven-close', look(at(1.7, 0), [ov.x, ov.z, 1.2]));
    await shot('int-oven-left', look(at(2.0, -1.8), [ov.x, ov.z, 1.1]));
    await shot('int-oven-right', look(at(2.0, 1.8), [ov.x, ov.z, 1.1]));
  } else console.log('NO OVEN ITEM');
  console.log('errors', JSON.stringify(errs.filter(e => !/ERR_FAILED|net::|fonts/.test(e)).slice(0, 5)));
  await b.close();
})().catch(e => { console.error('failed', e.message); process.exit(1) });
