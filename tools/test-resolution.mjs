// The automatic resolution on machines that do not exist. Run with node tools/test-resolution.mjs. No GPU or browser required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

globalThis.location = new URL('http://localhost/');
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.window = { devicePixelRatio: 1 };
globalThis.document = { hidden: false };
const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { Resolution } = await server.ssrLoadModule('/src/resolution.ts');

  /**
   * Two minutes of driving. ms per frame: `processor`, and for the graphics card a `fixed` part and `pixels` for the full size.
   * `heavy` tells how many times more pixels cost at a given second. `tells`: whether the browser knows the times of the card.
   */
  const drive = ({ processor, fixed, pixels, heavy = () => 1, tells = true, seconds = 120 }) => {
    let scale = 1, state = 7;
    const changes = [], times = [], noise = () => 1 + 0.16 * ((state = (state * 48271) % 2147483647) / 2147483647 - 0.5);
    const resolution = new Resolution({ setPixelRatio: (ratio) => { scale = ratio; } });
    for (let t = 0, before = scale; t < seconds;) {
      const card = (fixed + pixels * scale * scale * heavy(t)) * noise(), frame = Math.max(1000 / 60, processor * noise(), card + 1);
      times.push([card, scale]);
      if (tells && times.length > 3) resolution.drawn(times[times.length - 4][0] / 1000); // the answer comes three frames later
      resolution.update(frame / 1000);
      t += frame / 1000;
      if (scale !== before) { changes.push([Math.round(t), scale]); before = scale; }
    }
    return { scale, changes, fps: 1000 / Math.max(1000 / 60, processor, fixed + pixels * scale * scale * heavy(seconds) + 1) };
  };
  const say = (name, { scale, changes, fps }) => console.log(`${name}: ${Math.round(scale * 100)} % at the end, ${fps.toFixed(0)} images/s, changes ${changes.map(([t, s]) => `${s} at ${t} s`).join(', ') || 'none'}`);
  const check = (name, machine, verify) => { const result = drive(machine); say(name, result); verify(result); };

  check('a slow processor with a fast card', { processor: 40, fixed: 2, pixels: 5 }, ({ changes }) => assert.equal(changes.length, 0, 'fewer pixels for nothing'));
  check('a slow processor with a card in the middle', { processor: 30, fixed: 4, pixels: 11 }, ({ changes }) => assert.equal(changes.length, 0, 'fewer pixels for nothing'));
  check('a card in the middle', { processor: 9, fixed: 5, pixels: 23 }, ({ scale, changes }) => { assert.equal(scale, 0.7); assert.equal(changes.length, 1); });
  check('a small card', { processor: 12, fixed: 7, pixels: 45 }, ({ scale, changes }) => { assert.equal(scale, 0.5); assert.ok(changes.length <= 2); });
  check('a card far too small', { processor: 12, fixed: 20, pixels: 80 }, ({ scale, changes }) => { assert.equal(scale, 0.5); assert.equal(changes.length, 1); });
  check('a heavy place, then a light one', { processor: 9, fixed: 5, pixels: 11, heavy: (t) => (t < 40 ? 2.6 : 0.8) }, ({ scale, changes }) => { assert.equal(scale, 1); assert.ok(changes.length <= 4); });
  check('places that change all the time', { processor: 9, fixed: 5, pixels: 20, heavy: (t) => 1 + 0.35 * Math.sin(t / 5) }, ({ changes }) => assert.ok(changes.length <= 8, `${changes.length} changes in two minutes`));
  check('a small card that says nothing', { processor: 12, fixed: 7, pixels: 45, tells: false }, ({ scale }) => assert.ok(scale <= 0.6));
  check('a fast machine that says nothing', { processor: 9, fixed: 2, pixels: 5, tells: false }, ({ changes }) => assert.equal(changes.length, 0));
  console.log('Resolution OK');
} finally {
  await server.close();
}
