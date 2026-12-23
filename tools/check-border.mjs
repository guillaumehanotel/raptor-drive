// A border crossed by road in the real game, there and back: node tools/check-border.mjs [seed] [folder]
// Freezes, cost of the mixed ground, same ground on the way back, memory given back. On the real graphics card.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const [seed = '42', dir = 'bench-results/border'] = process.argv.slice(2);
const REACH = 500; // m on each side
await mkdir(dir, { recursive: true });
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const browser = await launchOnCard();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('raptor-drive:zombies', 'off'));
  await page.goto(`${server.resolvedUrls.local[0]}?seed=${seed}&gen=3&hour=10`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 60000 });
  const border = await page.evaluate(async (REACH) => {
    const g = window.__game, { terrain, vehicle } = g, { generator } = terrain, { atlas } = generator;
    g.menu.play(); g.menu.update(0, 0, 10, 10);
    g.controls.poll = () => { g.input.throttle = 0; g.input.handbrake = false; };
    // The first place where a paved road goes from the heart of one desert to another.
    let at = null;
    for (let n = 1; n < 40000 && !at; n++) {
      const r = 400 * Math.sqrt(n), x = r * Math.cos(n * 2.4), z = r * Math.sin(n * 2.4), w = Array.from(generator.biomesAt(x, z)).sort((a, b) => b - a);
      if (w[1] < 0.45) continue;
      const road = atlas.nearest(x, z, 900);
      if (!road || road.kind !== 'main') continue;
      const { lane } = road, here = Array.from(generator.biomesAt(lane.x, lane.z)).sort((a, b) => b - a), ends = [-REACH, REACH].map((d) => atlas.follow(road.kind, road.index, road.at + d)), top = (p) => { const s = Array.from(generator.biomesAt(p.x, p.z)); return s.indexOf(Math.max(...s)); };
      if (here[1] > 0.4 && top(ends[0]) !== top(ends[1])) at = { kind: road.kind, index: road.index, z: road.at };
    }
    const put = (z, dir) => {
      const lane = atlas.follow(at.kind, at.index, z), y = terrain.height(lane.x, lane.z) + 1.1, yaw = lane.yaw + (dir < 0 ? Math.PI : 0);
      vehicle.chassis.setTranslation({ x: lane.x, y, z: lane.z }, true);
      vehicle.chassis.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true);
      vehicle.chassis.setLinvel({ x: Math.sin(yaw) * 45, y: 0, z: Math.cos(yaw) * 45 }, true);
      vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
    };
    window.__border = { at, put };
    put(at.z - REACH, 1);
    const ready = terrain.ready(900), hold = setInterval(() => put(at.z - REACH, 1), 30);
    await ready;
    clearInterval(hold);
    return at;
  }, REACH);
  const leg = (dir, speed) => page.evaluate(([dir, speed, REACH]) => new Promise((done) => {
    const g = window.__game, { at, put } = window.__border, { terrain } = g, gaps = [];
    /** The ground driven on, and its deserts, seen from the border itself: further away it is not as fine yet, or no longer. */
    const ground = () => {
      const out = [];
      for (let d = -200; d <= 200; d += 40) { const lane = terrain.generator.atlas.follow(at.kind, at.index, at.z + d), x = lane.x + 40 * Math.cos(lane.yaw), z = lane.z - 40 * Math.sin(lane.yaw); out.push(terrain.height(x, z), ...terrain.generator.biomesAt(x, z)); }
      return JSON.stringify(out);
    };
    let crossed = null;
    let z = at.z - REACH * dir, last = performance.now(), n = 0;
    const step = (now) => {
      const dt = now - last;
      last = now;
      if (n++ > 30) { gaps.push(dt); z += dir * speed / 1000 * Math.min(dt, 50); }
      put(z, dir);
      if (!crossed && (z - at.z) * dir > 0) crossed = ground();
      if ((z - at.z) * dir < REACH) return requestAnimationFrame(step);
      const { geometries, textures } = g.renderer.info.memory;
      done({ frames: gaps.length, mean: +(gaps.reduce((a, b) => a + b) / gaps.length).toFixed(1), worst: gaps.sort((a, b) => b - a).slice(0, 5).map(Math.round), geometries, textures, programs: g.renderer.info.programs.length, crossed });
    };
    requestAnimationFrame(step);
  }), [dir, speed, REACH]);
  const shots = [], look = () => page.screenshot({ type: 'jpeg', quality: 88, style: 'body > :not(#scene) { visibility: hidden !important }' });
  const reports = [], before = [];
  // The first crossing at the speed of the truck, the others faster.
  for (const [dir, speed] of [[1, 45], [-1, 100], [1, 100], [-1, 100]]) { const { crossed, ...report } = await leg(dir, speed); reports.push(report); before.push(crossed); if (shots.length < 2) shots.push(await look()); }
  // The same picture with the mixed ground, then as if each tile had one desert.
  const cost = await page.evaluate(async () => {
    const g = window.__game, { put, at } = window.__border, { renderer, scene, camera } = g, gl = renderer.getContext(), pixel = new Uint8Array(4), mixed = [];
    const hold = setInterval(() => put(at.z, 1), 16);
    await new Promise((done) => setTimeout(done, 2500));
    clearInterval(hold);
    let whole = null;
    scene.traverse((o) => { const a = o.geometry?.getAttribute('biomeA'); if (!a) return; const { array } = a.data; if (array.length > 8 && array.some((v) => v > 0 && v < 255)) mixed.push(o.geometry); else whole = [a, o.geometry.getAttribute('biomeB')]; });
    const own = mixed.map((q) => [q.getAttribute('biomeA'), q.getAttribute('biomeB')]);
    if (!whole) throw new Error('no tile of a single desert in sight');
    const set = (one) => mixed.forEach((q, n) => { const [a, b] = one ? whole : own[n]; q.setAttribute('biomeA', a).setAttribute('biomeB', b); });
    const draw = (count) => { const from = performance.now(); for (let n = 0; n < count; n++) renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); return (performance.now() - from) / count; };
    renderer.setRenderTarget(null);
    const times = { mixed: [], single: [] };
    for (let n = 0; n < 24; n++) for (const kind of ['mixed', 'single']) { set(kind === 'single'); draw(2); times[kind].push(draw(12)); }
    set(false);
    const middle = (list) => +list.sort((a, b) => a - b)[list.length >> 1].toFixed(2);
    return { tiles: mixed.length, mixed: middle(times.mixed), single: middle(times.single) };
  });
  shots.push(await look());
  for (const r of reports) console.log(JSON.stringify(r));
  console.log(border, cost, `mixed ground +${((cost.mixed / cost.single - 1) * 100).toFixed(1)} %`);
  await sharp({ create: { width: 960, height: 540 * shots.length, channels: 3, background: '#000' } })
    .composite(await Promise.all(shots.map(async (s, n) => ({ input: await sharp(s).resize(960, 540).toBuffer(), left: 0, top: 540 * n })))).jpeg({ quality: 88 }).toFile(`${dir}/border-${seed}.jpg`);
  assert.deepEqual(errors, []);
  assert.ok(before.every((b) => b === before[0]), 'not the same ground on the way back');
  assert.ok(cost.tiles > 0, 'no mixed ground in sight');
  assert.ok(reports[3].geometries < reports[1].geometries * 1.1 && reports[3].programs <= reports[1].programs + 2, 'the memory grows');
  assert.ok(reports[0].worst[0] < 50, `a freeze of ${reports[0].worst[0]} ms at the first border`);
  console.log('Border OK');
} finally {
  await browser.close();
  await server.close();
}
