// The automatic resolution on machines that do not exist. Run with node tools/test-resolution.mjs. No GPU or browser required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

globalThis.location = new URL('http://localhost/');
const settings = new Map();
globalThis.localStorage = { getItem: k => settings.get(k) ?? null, setItem: (k, value) => settings.set(k, value) };
globalThis.window = { devicePixelRatio: 1 };
globalThis.document = { hidden: false, querySelectorAll: () => [] };
const modules = () => createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
const server = await modules();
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
  const { Landscape } = await server.ssrLoadModule('/src/landscape.ts');
  const { render } = await server.ssrLoadModule('/src/benchmark.ts');
  const defaults = { ...render };
  const machine = (placed = {}) => {
    settings.clear();
    Object.assign(render, defaults, placed);
    const landscape = new Landscape(), resolution = new Resolution({ setPixelRatio() {} }, undefined, landscape);
    const run = (seconds, card, frame = Math.max(1000 / 60, card + 1)) => {
      for (let ms = 0; ms < seconds * 1000; ms += frame) {
        resolution.drawn(card / 1000);
        resolution.update(frame / 1000);
      }
    };
    return { landscape, resolution, run };
  };
  {
    const { landscape, resolution, run } = machine({ mist: false });
    let bare = 0;
    landscape.onBare = () => { bare++; };
    run(4, 8, 41);
    assert.equal(landscape.reduced, 0, 'a slow processor must not cost us the sky');
    run(1.3, 30);
    assert.equal(landscape.reduced, 1);
    assert.ok(!render.plumes && !render.mist && !render.creep && render.cumulus && render.cloudShade && render.grade);
    assert.equal(resolution.scale, 1);
    run(1.5, 30);
    assert.equal(landscape.reduced, 2);
    assert.ok(!render.cumulus && !render.cloudShade && render.stones && render.grade);
    assert.equal(resolution.scale, 1);
    assert.equal(bare, 0, 'no shader is asked for before it is needed');
    run(1.5, 30);
    assert.equal(landscape.reduced, 3);
    assert.ok(!render.stones && bare > 0);
    assert.equal(resolution.scale, 1);
    run(2, 30);
    assert.ok(resolution.scale < 1);
    run(90, 4);
    assert.equal(resolution.scale, 1);
    assert.ok(landscape.full && render.plumes && render.creep && render.cumulus && render.cloudShade && render.stones);
    assert.equal(render.mist, false, 'a flag that the address left off must stay off');
    assert.equal(settings.size, 0, 'automatic limits are temporary');
  }
  {
    const { landscape, resolution, run } = machine();
    run(3.2, 28);
    assert.equal(landscape.reduced, 1);
    resolution.set('0.75');
    run(5, 30);
    assert.ok(landscape.full && render.creep && render.mist && render.plumes);
    assert.equal(resolution.scale, 0.75);
    resolution.set('auto');
    landscape.set('full');
    run(12, 38);
    assert.ok(landscape.full && render.mist && resolution.scale < 1);
    landscape.set('light');
    run(90, 3);
    assert.ok(!render.plumes && !render.mist && !render.creep && !render.cumulus && !render.cloudShade && !render.stones);
    assert.equal(settings.get('raptor-drive:landscape'), 'light');
  }
  {
    const { resolution, run } = machine();
    run(3.3, 95);
    assert.equal(resolution.scale, 0.5, 'no extra waiting on a severely overloaded card');
    assert.ok(!render.plumes && !render.cumulus && !render.stones);
  }
  Object.assign(render, defaults);
  globalThis.location = new URL('http://localhost/?environment-lab');
  const LabLandscape = (await server.ssrLoadModule('/src/landscape.ts?lab')).Landscape;
  assert.equal(new LabLandscape().limit(2), false, 'a lab comparison must not depend on frame time');
  // The benchmark reads its address at module load. Give it a fresh module graph, as on a new visit.
  globalThis.location = new URL('http://localhost/?bench=ride&scale=auto&render=no-mist');
  settings.set('raptor-drive:landscape', 'light');
  const ride = await modules();
  try {
    const { Landscape } = await ride.ssrLoadModule('/src/landscape.ts');
    const { render } = await ride.ssrLoadModule('/src/benchmark.ts');
    const measured = new Landscape();
    assert.equal(measured.limit(2), false);
    assert.ok(measured.full && render.plumes && render.creep && !render.mist && render.cumulus);
  } finally {
    await ride.close();
  }
  console.log('Resolution OK');
} finally {
  await server.close();
}
