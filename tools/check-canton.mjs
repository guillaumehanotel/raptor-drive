// The first canton, driven with the real keys: from the garage of Pete to Les Trois-Gouttes, then into La Corolle.
//   node tools/check-canton.mjs [http://address/] [leg…] [--shots=dir] [--fast]      legs: relay town
// Without an address, builds the laboratories in a temporary folder and serves them. Numbers; one picture every 500 m with --shots.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2), given = args.find((a) => a.startsWith('http')), shots = args.find((a) => a.startsWith('--shots='))?.slice(8), fast = args.includes('--fast'), only = args.filter((a) => !a.startsWith('http') && !a.startsWith('--'));
let outDir = null, server = null;
if (!given) {
  outDir = await mkdtemp(join(tmpdir(), 'raptor-canton-'));
  await build({ logLevel: 'error', build: { outDir, emptyOutDir: true, rolldownOptions: { input: ['labs.html'] } } });
  server = await preview({ logLevel: 'error', build: { outDir }, preview: { host: '127.0.0.1', port: 0, strictPort: false } });
}
if (shots) await mkdir(shots, { recursive: true });
const base = given ?? server.resolvedUrls.local[0], browser = await launchOnCard(), errors = [];
let failed = 0;

/** What a driver would do at 125 km/h, or as fast as it goes with --fast: m/s, and the pull a bend may take. */
const CRUISE = fast ? 90 : 35, PULL = fast ? 9 : 6.5;
// The end of each leg on the main road, m from its start; the town goes on straight, under the viaduct.
const LEGS = { relay: { from: 'garage', to: 10330 }, town: { from: 10330, to: Infinity }, balcons: { route: 'balcons' }, port: { route: 'port' } };

/** The game waits meanwhile: a picture takes half a second, and nobody holds the wheel. (Frame times only count without --shots.) */
async function picture(page, name) {
  await page.evaluate(() => __lab.stage.renderer.setAnimationLoop(null));
  await writeFile(join(shots, `${name}.png`), await page.screenshot());
  await page.evaluate(() => { window.log.frames = 0; window.log.last = performance.now(); __lab.stage.run(); });
}
async function drive(page, name, { from, to, route = null }) {
  if (route) await page.evaluate(async (route) => { const { routes, go } = window.__lab, [[x, z], , , [x1, z1]] = routes[route](); await go(x, z, Math.atan2(x1 - x, z1 - z)); }, route);
  await page.evaluate(async ({ from, to, route, cruise, pull }) => {
    const { stage, canton, land } = window.__lab, road = land.roads.line('grande-route'), way = route ? window.__lab.routes[route]().map(([x, z, most], k) => ({ x, z, most, s: k * 4 })) : [];
    if (from === 'garage') {
      // The way past his door is a loop: the end that is the farther along the main road.
      const own = land.roads.line('chemin-du-garage'), at = stage.vehicle.body.position, join = (s) => { const q = own.at(s); let best = Infinity, n = 0; for (let k = 0; k < road.long; k += 4) { const p = road.at(k), d = Math.hypot(p.x - q.x, p.z - q.z); if (d < best) { best = d; n = k; } } return n; };
      let here = 0, best = Infinity;
      for (let s = 0; s < own.long; s += 2) { const p = own.at(s), d = Math.hypot(p.x - at.x, p.z - at.z); if (d < best) { best = d; here = s; } }
      const on = join(own.long) > join(0), end = on ? own.long : 0;
      for (let s = here + (on ? 8 : -8); on ? s < end - 9 : s > 9; s += on ? 4 : -4) way.push(own.at(s));
      from = join(end) + 12;
    }
    if (!route) for (let s = from; s < Math.min(to, road.long); s += 4) way.push({ ...road.at(s), s });
    const gate = way.length;
    // Down the street of the Clock, as far as the foot of its stairs.
    if (to > road.long) for (let s = 0; s < 116; s += 4) way.push({ ...window.__lab.street.at(s), s: road.long + s });
    // (On the right-hand side, like everybody.)
    const line = way.map((p, k) => { const a = way[Math.max(0, k - 1)], b = way[Math.min(way.length - 1, k + 1)], long = Math.hypot(b.x - a.x, b.z - a.z) || 1; const side = route ? (p.most > 10 ? 2 : 0) : k < gate - 6 ? 2 : 0; return { x: p.x - ((b.z - a.z) / long) * side, z: p.z + ((b.x - a.x) / long) * side, s: p.s, most: p.most }; });
    const log = window.log = { k: 0, line, run: 0, last: performance.now(), longest: 0, at: null, over25: 0, over33: 0, over50: 0, frames: 0, shown: 0, triangles: 0, calls: 0, falls: 0, wide: 0, still: 0, top: 0, list: [], js: 0, on: true, stops: [], v: 0, want: 0, turn: 0 };
    let was = null, down = false;
    const watch = (now) => {
      if (!log.on) return;
      requestAnimationFrame(watch);
      const gone = now - log.last, { position: p } = stage.vehicle.body, info = stage.renderer.info.render;
      log.last = now; log.frames++; log.shown++; log.js = Math.max(log.js, stage.pace.ms);
      if (log.frames > 5) { if (gone > log.longest) { log.longest = gone; log.at = [Math.round(p.x), Math.round(p.z)]; } if (gone > 25) log.over25++; if (gone > 33.4) { log.over33++; log.list.push([Math.round(gone), Math.round(p.x), Math.round(p.z)]); } if (gone > 50) log.over50++; }
      log.triangles = Math.max(log.triangles, info.triangles); log.calls = Math.max(log.calls, info.calls);
      if (was) log.run += Math.hypot(p.x - was.x, p.z - was.z);
      was = { x: p.x, z: p.z };
      // Under the road it should be on, or under the land.
      const on = land.roads.nearest(p.x, p.z), under = on && Math.hypot(on.x - p.x, on.z - p.z) < 5 && Math.hypot(p.x, p.z) > 262 ? p.y < on.y - 2.5 : p.y < land.height(p.x, p.z) - 2.5;
      if (under && !down) log.falls++;
      down = under;
      if (!wheel(now)) log.on = false;
    };
    // The keys go down and up from the page itself, at each image: over the wire they came half a second late whenever the machine was busy, and the car was in the sand.
    const held = new Set(), hold = (code, on) => { if (on === held.has(code)) return; held[on ? 'add' : 'delete'](code); window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true })); };
    let still = performance.now() + 2000, back = 0;
    const wheel = (now) => {
      const { position: p } = stage.vehicle.body, v = Math.abs(stage.vehicle.speed);
      let best = Infinity;
      for (let k = log.k; k < Math.min(line.length, log.k + 40); k++) { const d = Math.hypot(line[k].x - p.x, line[k].z - p.z); if (d < best) { best = d; log.k = k; } }
      const eye = line[Math.min(line.length - 1, log.k + Math.round((7 + v * 0.5) / 4))], off = Math.atan2(eye.x - p.x, eye.z - p.z) - stage.vehicle.drawnHeading, turn = Math.atan2(Math.sin(off), Math.cos(off));
      // The slowest bend within reach of the brakes.
      let speed = cruise;
      for (let k = log.k; k < Math.min(line.length - 9, log.k + 45); k += 2) { const a = line[k], b = line[k + 4], c = line[k + 8], bend = Math.abs(Math.atan2(Math.sin(Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z)), Math.cos(Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z)))) / 16; speed = Math.min(speed, Math.sqrt(pull / Math.max(1e-4, bend) + 2 * 5 * (k - log.k) * 4)); }
      speed = Math.min(speed, line[Math.min(line.length - 1, log.k + 4)].most ?? 99);
      { const r = Math.hypot(p.x, p.z); if (r < 262) speed = Math.min(speed, 6); else if (r < 420) speed = Math.min(speed, 14); }
      if (log.k > 20) log.wide = Math.max(log.wide, best);
      log.top = Math.max(log.top, v); log.v = v; log.want = speed; log.turn = turn;
      const over = log.k >= line.length - 3 || log.stops.length > 6;
      if (over) { for (const code of [...held]) hold(code, false); return false; }
      if (now < back) { hold('KeyW', false); hold('KeyS', true); hold('KeyA', turn < 0); hold('KeyD', turn > 0); return true; }
      hold('KeyS', v > speed * 1.12); hold('KeyW', v < speed); hold('KeyA', turn > 0.03); hold('KeyD', turn < -0.03);
      if (v > 1.2) still = now; else if (now - still > 3500) { log.stops.push([Math.round(p.x), Math.round(p.y * 10) / 10, Math.round(p.z)]); still = now + 1800; back = now + 1800; }
      return true;
    };
    if (!stage.camera) return;
    canton.ground.slowest = 0;
    // Who held the longest images back.
    log.why = [];
    new PerformanceObserver((all) => { if (log.on) for (const one of all.getEntries()) log.why.push([Math.round(one.duration), one.scripts.map((s) => `${s.sourceFunctionName || s.invoker}:${s.duration.toFixed(0)}${s.forcedStyleAndLayoutDuration > 1 ? 'L' : ''}`).join(' '), Math.round(stage.vehicle.body.position.x), Math.round(stage.vehicle.body.position.z)]); }).observe({ type: 'long-animation-frame' });
    requestAnimationFrame(watch);
  }, { from, to, route, cruise: CRUISE, pull: PULL });
  const start = Date.now();
  let next = 0, told = 0, said = 0;
  for (;;) {
    const now = await page.evaluate(() => { const { on, run, v, want, turn, stops } = window.log; return { on, run, v, want, turn, stops }; });
    for (; told < now.stops.length; told++) { console.log(`        arrêté en ${now.stops[told].join(', ')}`); if (shots) await picture(page, `${name}-stop${told + 1}`); }
    if (!now.on) break;
    if (Date.now() - start > 900000) { await page.evaluate(() => { window.log.on = false; }); throw new Error('pas arrivé en 15 minutes'); }
    if (shots && now.run >= next) { next += 500; await picture(page, `${name}-${String(Math.round(now.run)).padStart(5, '0')}`); }
    if (Date.now() - said > (process.env.TALK > 1 ? 2000 : 30000)) { said = Date.now(); console.log(`        ${(now.run / 1000).toFixed(1)} km, ${(now.v * 3.6).toFixed(0)} km/h`, process.env.TALK > 1 ? [now.want.toFixed(1), now.turn.toFixed(2)] : ''); }
    await page.waitForTimeout(120);
  }
  const log = await page.evaluate(() => { const { list, line, on, ...log } = window.log; window.log.on = false; void line; void on; return { ...log, list: list.sort((a, b) => b[0] - a[0]).slice(0, 8), ground: window.__lab.canton.ground.slowest, lost: [...window.__lab.canton.sites.list].map(({ id }) => id).length }; }), time = (Date.now() - start) / 1000;
  console.log(`${name} : ${(log.run / 1000).toFixed(2)} km en ${Math.floor(time / 60)} min ${Math.round(time % 60)} s, ${((log.run / time) * 3.6).toFixed(0)} km/h de moyenne, ${(log.top * 3.6).toFixed(0)} au plus`);
  console.log(`        ${log.shown} images, ${(log.shown / time).toFixed(0)} par seconde ; la plus longue ${log.longest.toFixed(0)} ms en ${log.at} ; ${log.over25} au-delà de 25 ms, ${log.over33} au-delà de 33 ms, ${log.over50} au-delà de 50 ms`);
  if (log.list.length) console.log(`        les pires (ms, x, z) : ${log.list.map((one) => one.join(' ')).join(' | ')}`);
  if (process.env.TALK) for (const one of log.why.sort((a, b) => b[0] - a[0]).slice(0, 14)) console.log('        ', one.join('  '));
  console.log(`        JS ${log.js.toFixed(1)} ms au plus en moyenne glissante ; pose d’un carreau de sol ${log.ground.toFixed(1)} ms au plus ; ${(log.triangles / 1e6).toFixed(2)} M triangles et ${log.calls} dessins au plus, ombres comprises`);
  console.log(`        chutes ${log.falls}, blocages ${log.stops.length}, écart à la route ${log.wide.toFixed(1)} m au plus`);
  assert.equal(log.falls, 0, 'fell through'); assert.equal(log.stops.length, 0, 'stopped by something');
}

try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  const opened = Date.now();
  await page.goto(`${base}labs.html?canton-lab&hour=16.4`);
  await page.waitForFunction(() => window.__lab && document.getElementById('lab-loading')?.hidden, null, { timeout: 120000 });
  console.log(`ouvert en ${((Date.now() - opened) / 1000).toFixed(1)} s`);
  await page.evaluate(() => document.getElementById('panel').classList.add('folded'));
  const town = () => page.evaluate(async (s) => { const { land, go } = window.__lab, p = land.roads.line('grande-route').at(s); await go(p.x, p.z, p.heading, p.y); }, LEGS.town.from);
  let there = false;
  await page.waitForTimeout(1500);
  for (const [name, leg] of Object.entries(LEGS)) if (!only.length || only.includes(name)) { try { if (name === 'town' && !there) await town(); await drive(page, name, leg); there = true; console.log('ok     ', name); } catch (error) { failed++; console.log('FAILED ', name, error.message.split('\n')[0]); } }
  assert.deepEqual(errors, []);
} catch (error) { failed++; console.log('FAILED ', error.message.split('\n').slice(0, 6).join(' ')); } finally {
  await browser.close();
  if (server) await new Promise((done) => server.httpServer.close(done));
  if (outDir) await rm(outDir, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
