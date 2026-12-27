// The sound in the real game, driven for a few seconds with each vehicle, then heard from the wheel and on foot, then every way back to RawCommit,
// on the graphics card. After npm run build:
//   node tools/check-sound.mjs [motor…]
// DIST=dist  WAYS=0: only the vehicles, or some of the names below  EARS=0: not from elsewhere
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const { DIST = 'dist', WAYS = '1', EARS = '1' } = process.env, motors = process.argv.slice(2).length ? process.argv.slice(2) : ['ranger', 'sv650', 'landcruiser', 'impala', 'forklift', 'verona'];
const SIMULATED = [.../NAMES\[\] = \{([^}]*)\}/.exec(readFileSync('native/engine/motors.hpp', 'utf8'))[1].matchAll(/"(\w+)"/g)].map((m) => m[1]);
/** In the page: the clock of the audio thread gains 3 ms each time it is read. */
const slow = () => {
  const { addModule } = AudioWorklet.prototype, clock = 'const now = Date.now; let late = 0; Date.now = () => now() + (late += 3);';
  AudioWorklet.prototype.addModule = async function (url) {
    const code = await (await fetch(url)).text();
    return addModule.call(this, URL.createObjectURL(new Blob([`{ ${clock} }\n${code}`], { type: 'text/javascript' })));
  };
};
/** What goes wrong, and how the engine is made then. */
const ways = {
  'nothing': { engine: /^simulated$/ },
  'asked by its address': { query: '&engine=raw', engine: /^raw : demandé/ },
  'no file': { route: [/engine-.*\.wasm/, (route) => route.abort()], engine: /^raw : Failed to fetch/ },
  'a file the browser cannot run': { route: [/engine-.*\.wasm/, (route) => route.fulfill({ body: 'unknown instructions' })], engine: /^raw : .*WebAssembly/ },
  'too slow for the test': { route: [/trial\.worker-.*\.js/, (route) => route.fulfill({ contentType: 'text/javascript', body: 'onmessage = () => postMessage(5000);' })], engine: /^raw : 5000 µs/ },
  'too slow in the game': { script: slow, engine: /^raw : \d+ % du temps/ },
  'too slow but asked by its address': { script: slow, query: '&engine=simulated', engine: /^simulated$/ },
};
const server = await preview({ logLevel: 'error', build: { outDir: DIST }, preview: { host: '127.0.0.1', port: 0 } });
const browser = await launchOnCard();
let bad = 0;

async function open(motor, { query = '', route, script } = {}) {
  const context = await browser.newContext({ viewport: { width: 480, height: 270 } }), page = await context.newPage(), errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/radio|Radio|GL Driver|net::/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  if (route) await context.route(...route);
  if (script) await page.addInitScript(script);
  await page.addInitScript((car) => { localStorage.setItem('raptor-drive:car', car); localStorage.setItem('raptor-drive:events', 'off'); }, motor);
  await page.goto(`${server.resolvedUrls.local[0]}?seed=3&gen=4&hour=10${query}`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 240000 });
  return { context, page, errors };
}

/** Several pages at once, but not all: they share one graphics card. */
async function each(list, run) {
  const queue = [...list];
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) await run(queue.shift()); }));
}

await each(motors, async (motor) => {
  const { context, page, errors } = await open(motor);
  const drive = await page.evaluate(async () => {
    const g = window.__game, { ears, audio, vehicle, input } = g, heard = [], listen = ears.listen.bind(ears);
    ears.listen = (...a) => { const said = listen(...a); heard.push({ ...said.telemetry, t: performance.now() }); return said; };
    audio.wake();
    g.menu.play();
    await new Promise((done) => { const wait = () => (g.controls.enabled ? done() : setTimeout(wait, 50)); wait(); });
    const steps = [[1000, 0], [6000, 1], [1500, 0]];
    // The first look at the pedals after the menu lets the handbrake go.
    await new Promise((done) => setTimeout(done, 200));
    g.controls.poll = () => {};
    for (const [ms, throttle] of steps) { input.throttle = throttle; await new Promise((done) => setTimeout(done, ms)); }
    return { car: vehicle.car, heard, engine: audio.engine, context: audio.context?.state, images: heard.length };
  });
  const { heard } = drive, driving = heard.filter((t) => t.speed > 3), range = (key, list = heard) => [Math.min(...list.map((t) => t[key])), Math.max(...list.map((t) => t[key]))];
  const [lowRpm, highRpm] = range('rpm'), [lowLoad, highLoad] = range('load', driving), gears = new Set(heard.map((t) => t.gear)).size;
  console.log(motor.padEnd(12), `${drive.images} images, up to ${Math.round(range('speed')[1] * 3.6)} km/h, ${Math.round(lowRpm)}-${Math.round(highRpm)} rpm, load ${lowLoad.toFixed(2)}-${highLoad.toFixed(2)}, ${gears} gears, ${drive.engine}`);
  try {
    assert.equal(drive.car, motor);
    assert.equal(drive.engine, 'simulated');
    assert.equal(drive.context, 'running');
    assert.deepEqual(errors, []);
    assert.ok(heard.every((t) => Object.values(t).every((v) => typeof v !== 'number' || Number.isFinite(v))), 'a measure is not a number');
    assert.ok(range('speed')[1] > 3, 'it did not move');
    if (motor !== 'verona') assert.ok(highRpm > lowRpm * 1.5 && highLoad > 0.6, 'the engine did not work');
  } catch (e) { bad++; console.error(`  ${motor}: ${e.message}`); }
  await context.close();
});
if (EARS !== '0') {
  const { context, page, errors } = await open('ranger'), heard = () => page.evaluate(() => window.heard);
  await page.evaluate(() => {
    const g = window.__game, { ears } = g, listen = ears.listen.bind(ears);
    ears.listen = (...a) => { const said = listen(...a); window.heard = said.telemetry; return said; };
    g.audio.wake();
    g.menu.play();
  });
  await page.waitForFunction(() => window.__game.controls.enabled && window.__game.hero);
  await page.waitForTimeout(1500);
  const behind = await heard();
  await page.evaluate(() => window.__game.follow.toggle());
  await page.waitForTimeout(700);
  const wheel = await heard();
  await page.evaluate(() => window.__game.follow.toggle());
  await page.waitForTimeout(700);
  await page.keyboard.press('KeyX');
  await page.waitForFunction(() => window.__game.hero.state === 'walking');
  // He looks away: the engine goes to one side, then to the other. It is kept running, against the clock of the parked vehicle.
  const [left, right] = await page.evaluate(async () => {
    const { hero, ears } = window.__game, sides = [];
    ears.drivetrain.start();
    for (const turn of [-1.2, 1.2]) {
      const { position } = window.__game.vehicle.body;
      hero.camera.yaw = Math.atan2(position.x - hero.position.x, position.z - hero.position.z) + turn;
      await new Promise((done) => setTimeout(done, 700));
      sides.push(window.heard);
    }
    return sides;
  });
  // What hides the engine, against the relief itself. Too close to call: not counted.
  const sight = await page.evaluate(() => {
    const { ears, terrain, vehicle, camera } = window.__game, { x, y, z } = vehicle.body.position, at = camera.position.clone(), count = { hidden: 0, seen: 0, wrong: 0 };
    for (let k = 0; k < 64; k++) for (const far of [12, 25, 40, 60]) {
      const [cx, cz] = [x + Math.cos(k / 64 * 2 * Math.PI) * far, z + Math.sin(k / 64 * 2 * Math.PI) * far], cy = terrain.height(cx, cz) + 1.7;
      let clear = Infinity;
      for (let s = 0.02; s < 1 - 2 / far; s += 0.01) clear = Math.min(clear, cy + (y + 0.6 - cy) * s - terrain.height(cx + (x - cx) * s, cz + (z - cz) * s));
      const hidden = ears.screened(at.set(cx, cy, cz));
      if (Math.abs(clear) < 0.4) continue;
      count[hidden ? 'hidden' : 'seen']++;
      if (hidden !== clear < 0) count.wrong++;
    }
    return count;
  });
  console.log(`from behind ${behind.distance.toFixed(1)} m, at the wheel cabin ${wheel.cabin}, on foot ${left.pan.toFixed(2)} then ${right.pan.toFixed(2)} at ${left.distance.toFixed(1)} m, sight ${JSON.stringify(sight)}`);
  try {
    assert.ok(behind.cabin === 0 && behind.pan === 0 && behind.hidden === 0 && behind.front < 0.3, 'behind');
    assert.ok(wheel.cabin > 0.5 && wheel.distance < 3, 'at the wheel');
    assert.ok(left.pan * right.pan < 0 && Math.min(Math.abs(left.pan), Math.abs(right.pan)) > 0.1 && left.cabin === 0, 'on foot');
    assert.ok(sight.hidden > 5 && sight.seen > 5 && sight.wrong <= 0.05 * (sight.hidden + sight.seen), 'sight');
    assert.deepEqual(errors, []);
  } catch (e) { bad++; console.error(`  ears: ${e.message}`); }
  await context.close();
}
await each(Object.entries(ways).filter(([name]) => WAYS === '1' || WAYS.split(',').includes(name)), async ([name, way]) => {
  const { context, page, errors } = await open(SIMULATED[0], way);
  await page.evaluate(() => { window.__game.audio.wake(); window.__game.menu.play(); });
  await page.waitForFunction(() => window.__game.ears.drivetrain.running);
  await page.waitForTimeout(4000);
  const engine = await page.evaluate(() => window.__game.audio.engine);
  console.log(name.padEnd(36), engine);
  try {
    assert.match(engine, way.engine);
    assert.deepEqual(errors, []);
  } catch (e) { bad++; console.error(`  ${name}: ${e.message}`); }
  await context.close();
});
await browser.close();
await server.close();
if (bad) process.exit(1);
