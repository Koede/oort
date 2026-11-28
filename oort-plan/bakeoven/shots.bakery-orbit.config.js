// orbit burst round and under the Daily Loaf shed (BK = 30,-42): ~1.7 s apart, daytime first, dusk last
const spots = [];
const cx = 31, cz = -42, look = [30, 1.3, -42];
for (let i = 0; i < 8; i++) {
  const a = i * Math.PI / 4;
  spots.push({ id: 'orb' + i, title: 'orbit ' + (i * 45) + ' deg', at: { x: +(cx + 7 * Math.sin(a)).toFixed(2), z: +(cz + 7 * Math.cos(a)).toFixed(2) }, look, wait: i ? 1700 : 2200 });
}
spots.push(
  { id: 'cl-left', title: 'close, front left', at: { x: 27.6, z: -38.4 }, look: [30, 1.2, -42], wait: 1700 },
  { id: 'cl-fire', title: 'close, the mouth and fire', at: { x: 30, z: -39.2 }, look: [30, 1.25, -42], wait: 1700 },
  { id: 'cl-table', title: 'close, table and bread', at: { x: 35.2, z: -39.2 }, look: [32.7, 0.9, -41.3], wait: 1700 },
  { id: 'in-left', title: 'under the roof, tool rack side', at: { x: 26.6, z: -40.2 }, look: [30, 1.1, -41.5], wait: 1700 },
  { id: 'in-right', title: 'under the roof, table side looking at the dome', at: { x: 35.6, z: -41.8 }, look: [30, 1.5, -42], wait: 1700 },
  { id: 'in-back', title: 'behind the oven, chimney and dome', at: { x: 31, z: -45.2 }, look: [30, 1.6, -42], wait: 1700 },
  { id: 'dusk-front', title: 'dusk, front', at: { x: 31, z: -34.5 }, look: [31, 1.3, -42], hour: 19.6, wait: 1700 },
  { id: 'dusk-fire', title: 'dusk, the fire', at: { x: 30, z: -39.2 }, look: [30, 1.25, -42], hour: 19.6, wait: 1700 }
);
module.exports = { seed: 20261126, days: 3, hour: 11, viewport: { width: 1280, height: 720 }, spots };
