// The sound in the real game, driven for a few seconds with each vehicle, on the graphics card. After npm run build:
//   node tools/check-sound.mjs [motor…]
// DIST=dist
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const { DIST = 'dist' } = process.env, motors = process.argv.slice(2).length ? process.argv.slice(2) : ['ranger', 'sv650', 'landcruiser', 'impala', 'forklift', 'verona'];
const server = await preview({ logLevel: 'error', build: { outDir: DIST }, preview: { host: '127.0.0.1', port: 0 } });
const browser = await launchOnCard();
let bad = 0;
for (const motor of motors) {
  const context = await browser.newContext({ viewport: { width: 480, height: 270 } }), page = await context.newPage(), errors = [];
  page.setDefaultTimeout(40000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/radio|Radio|GL Driver|net::/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  await page.addInitScript((car) => { localStorage.setItem('raptor-drive:car', car); localStorage.setItem('raptor-drive:events', 'off'); }, motor);
  await page.goto(`${server.resolvedUrls.local[0]}?seed=3&gen=4&hour=10`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'));
  const drive = await page.evaluate(async () => {
    const g = window.__game, { ears, audio, vehicle, input } = g, heard = [], listen = ears.listen.bind(ears);
    ears.listen = (...a) => { const said = listen(...a); heard.push({ ...said.telemetry, t: performance.now() }); return said; };
    g.menu.play();
    await new Promise((done) => { const wait = () => (g.controls.enabled ? done() : setTimeout(wait, 50)); wait(); });
    const steps = [[1000, 0], [6000, 1], [1500, 0]];
    g.controls.poll = () => {};
    for (const [ms, throttle] of steps) { input.throttle = throttle; await new Promise((done) => setTimeout(done, ms)); }
    return { car: vehicle.car, heard, context: audio.context?.state, images: heard.length };
  });
  const { heard } = drive, driving = heard.filter((t) => t.speed > 3), range = (key, list = heard) => [Math.min(...list.map((t) => t[key])), Math.max(...list.map((t) => t[key]))];
  const [lowRpm, highRpm] = range('rpm'), [lowLoad, highLoad] = range('load', driving), gears = new Set(heard.map((t) => t.gear)).size;
  console.log(motor.padEnd(12), `${drive.images} images, up to ${Math.round(range('speed')[1] * 3.6)} km/h, ${Math.round(lowRpm)}-${Math.round(highRpm)} rpm, load ${lowLoad.toFixed(2)}-${highLoad.toFixed(2)}, ${gears} gears`);
  try {
    assert.equal(drive.car, motor);
    assert.deepEqual(errors, []);
    assert.ok(heard.every((t) => Object.values(t).every((v) => typeof v !== 'number' || Number.isFinite(v))), 'a measure is not a number');
    assert.ok(range('speed')[1] > 3, 'it did not move');
    if (motor !== 'verona') assert.ok(highRpm > lowRpm * 1.5 && highLoad > 0.6, 'the engine did not work');
  } catch (e) { bad++; console.error(`  ${motor}: ${e.message}`); }
  await context.close();
}
await browser.close();
await server.close();
if (bad) process.exit(1);
