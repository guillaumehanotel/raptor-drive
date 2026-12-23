// The real game, driven from here: node tools/live.mjs [folder] --spots "1:238,-766,140 …" [--hour 10] [--gas 1] [--shots 1,4,8] [--query "events&event=train"] [--gen 1]
// A spot is seed:x,z,heading. One contact sheet, and for each spot the slowest images, so that a freeze shows.
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const spots = flag('spots', '1:0,0,0').trim().split(/\s+/), hour = flag('hour', '10'), gas = Number(flag('gas', '1')), query = flag('query', '');
const gen = Number(flag('gen', '2')), shots = flag('shots', '1,4,8').split(',').map(Number), look = flag('look', ''), hud = flag('hud', ''), zombies = flag('zombies', 'off'), dir = args[0] ?? 'bench-results/live';
await mkdir(dir, { recursive: true });
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const browser = await launchOnCard();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = new Set();
  page.on('pageerror', (e) => errors.add('ERR ' + e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GL Driver|GPU stall|AudioContext|radio|Radio|deprecated|net::|preload/i.test(m.text())) errors.add(m.type() + ' ' + m.text().slice(0, 400)); });
  await page.addInitScript((zombies) => localStorage.setItem('raptor-drive:zombies', zombies), zombies);
  const [first] = spots[0].split(':');
  await page.goto(`${server.resolvedUrls.local[0]}?seed=${first}&gen=${gen}&hour=${hour}&${query}`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 90000 });
  await page.evaluate(() => { const g = window.__game; g.menu.play(); g.menu.update(0, 0, g.daylight.hour, 10); });
  const tiles = [];
  for (const [row, spot] of spots.entries()) {
    const [seed, place] = spot.split(':'), [x, z, heading = 0] = place.split(',').map(Number);
    await page.evaluate(async ({ seed, gen, x, z, heading, hour, gas, look }) => {
      const g = window.__game, { terrain, vehicle } = g;
      if (terrain.generator.seed !== seed) { terrain.change(seed, gen); g.props.reset(); g.leftovers.clear(); g.events?.clear?.(); }
      const move = () => {
        const a = heading * Math.PI / 180;
        vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.6, z }, true);
        vehicle.chassis.setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }, true);
        vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
        vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
      };
      move();
      const ready = terrain.ready(900);
      const hold = setInterval(move, 50);
      await ready;
      clearInterval(hold);
      move();
      vehicle.reset();
      g.daylight.hour = hour;
      await new Promise((done) => setTimeout(done, 700));
      window.__slow = [];
      let last = performance.now();
      const watch = (now) => { window.__slow.push(now - last); last = now; window.__watch = requestAnimationFrame(watch); };
      cancelAnimationFrame(window.__watch);
      window.__watch = requestAnimationFrame(watch);
      g.controls.poll = () => { g.input.throttle = gas; g.input.handbrake = !gas; };
      if (look) Function('g', look)(g);
    }, { seed: Number(seed), gen, x, z, heading, hour: Number(hour), gas, look });
    let done = 0;
    const cells = [];
    for (const at of shots) {
      await page.waitForTimeout((at - done) * 1000);
      done = at;
      cells.push(await page.screenshot({ type: 'jpeg', quality: 88, style: hud ? '' : 'body > :not(#scene) { visibility: hidden !important }' }));
    }
    const report = await page.evaluate(() => {
      const g = window.__game, times = window.__slow.slice(2), { x, z } = g.vehicle.body.position;
      const sorted = [...times].sort((a, b) => b - a);
      return { mean: +(times.reduce((a, b) => a + b, 0) / times.length).toFixed(1), worst: sorted.slice(0, 4).map(Math.round), at: [x, z].map(Math.round), speed: Math.round(g.vehicle.speed * 3.6), calls: g.renderer.info.render.calls, events: g.events?.debug?.() };
    });
    console.log(spot, JSON.stringify(report));
    for (const [column, input] of cells.entries()) {
      await sharp(input).toFile(`${dir}/${row}-${column}.jpg`);
      tiles.push({ input: await sharp(input).resize(640, 360).toBuffer(), left: column * 640, top: row * 360 });
    }
  }
  await sharp({ create: { width: 640 * shots.length, height: 360 * spots.length, channels: 3, background: '#000' } }).composite(tiles).jpeg({ quality: 88 }).toFile(`${dir}/live.jpg`);
  for (const e of errors) console.log(e);
  console.log(`${dir}/live.jpg`);
} finally {
  await browser.close();
  await server.close();
}
