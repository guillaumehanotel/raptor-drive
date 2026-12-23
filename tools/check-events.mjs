// Forces events one by one in the real game and shows them: node tools/check-events.mjs [folder] type… | all | scale:micro | family:birds
// [--zoom 3] looks from the truck at what flies, that many times closer.
// Three pictures each: from the truck, close, later. [--hour 15] forces the hour, [--seed 5] the desert, [--gen 3] the version of the worlds, [--ages 2,5,12] the moments, [--near 20] the distance.
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const hour = flag('hour', ''), ages = flag('ages', '2,5,11').split(',').map(Number), near = Number(flag('near', '0')), only = flag('seed', ''), gen = flag('gen', '1'), zombies = flag('zombies', 'on'), high = Number(flag('high', '0')), back = Number(flag('back', '0')), zoom = Number(flag('zoom', '0')), beside = Number(flag('beside', '0')), sand = Number(flag('sand', '0')), rain = Number(flag('rain', '0')), start = flag('start', '').split(',').filter(Boolean); // --start go: as if the truck had just set it off
const dir = args.shift() ?? 'bench-results/events';
await mkdir(dir, { recursive: true });
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const browser = await launchOnCard();
const failures = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  let errors = new Set();
  page.on('pageerror', (e) => errors.add('ERR ' + e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GL Driver|GPU stall|AudioContext|radio|Radio|deprecated|net::|preload/i.test(m.text())) errors.add(m.type() + ' ' + m.text().slice(0, 500)); });
  await page.addInitScript((z) => { localStorage.setItem('raptor-drive:zombies', z); localStorage.setItem('raptor-drive:events', 'on'); }, zombies);
  await page.goto(`${server.resolvedUrls.local[0]}?seed=${only || 1}&gen=${gen}&hour=${hour || 11}`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 90000 });
  const kinds = await page.evaluate(() => {
    const g = window.__game;
    g.menu.play(); g.menu.update(0, 0, g.daylight.hour, 10);
    g.controls.poll = () => { g.input.throttle = 0; g.input.handbrake = true; };
    g.events.director.schedule.update = () => []; // only what is asked for
    return [...g.events.director.schedule.kinds.values()].map(({ type, family, scale }) => ({ type, family, scale }));
  });
  const wanted = kinds.filter((k) => args.some((a) => a === 'all' || a === k.type || a === `scale:${k.scale}` || a === `family:${k.family}`));
  const tiles = [];
  for (const [row, { type, scale }] of wanted.entries()) {
    errors = new Set();
    const found = await page.evaluate(async ({ type, hour, only, far, start, beside, sand, rain }) => {
      const g = window.__game, { terrain, vehicle, events } = g, seeds = only ? [Number(only)] : [terrain.generator.seed, 1, 2, 3, 4, 5, 0];
      delete g.follow.update;
      for (const seed of seeds) {
        if (terrain.generator.seed !== seed) { terrain.change(seed, 1); // one desert per seed
          g.props.reset(); g.leftovers.clear(); }
        events.clear(); g.zombies.clear();
        events.director.schedule.update = () => [];
        const { schedule } = events.director, { land } = schedule, kind = schedule.kinds.get(type);
        const hours = hour ? [Number(hour)] : [11, 16, 8.5, 18.6, 6, 22, 1];
        let best = null;
        let places = null; // farther away, only the places: some events want one of them
        for (let n = 0; !(best && n > 120); n++) {
          if (n === 420) places = land.sites(0, 0, 15000);
          if (places && n - 420 >= places.length) break;
          const r = 60 * Math.sqrt(n) * 2, a = n * 2.399, x = Math.cos(a) * r, z = Math.sin(a) * r, spots = [{ x, z, y: 0, yaw: a }];
          const lane = land.lane(x, z, 900); // half of the tries on a road
          if (lane && n % 3) spots[0] = { x: lane.lane.x, z: lane.lane.z, y: lane.lane.y, yaw: lane.lane.yaw };
          if (n % 5 === 4) { const s = land.sites(x, z, 900)[0]; if (s) spots[0] = { x: s.x + 6, z: s.z + 6, y: s.y, yaw: s.yaw }; }
          if (places) { const s = places[n - 420]; spots[0] = { x: s.x + 6, z: s.z + 6, y: s.y, yaw: s.yaw }; }
          for (const spot of spots) for (const h of hours) {
            const c = land.context(spot.x, spot.z, { hour: h, clock: 900, wind: 1, sand, rain, speed: 20, zombies: true, truck: { x: spot.x, z: spot.z, heading: 0 } });
            const w = kind.weight(c) || (kind.every === 0 ? 0.01 : 0); // what only follows something else has no chance of its own
            if (w <= 0 || (best && w <= best.w)) continue;
            if (kind.place && !kind.place(c, spot, (k) => land.roll(k, n, 9), land)) continue;
            best = { w, h, spot };
          }
        }
        if (!best) continue;
        const { spot, h } = best, back = far || { micro: 14, local: 120, encounter: 60, regional: 500, exceptional: 200 }[kind.scale];
        g.daylight.hour = h;
        let x = spot.x - Math.sin(spot.yaw) * back, z = spot.z - Math.cos(spot.yaw) * back;
        const lane = land.lane(x, z, 200);
        if (lane) { x = lane.lane.x; z = lane.lane.z; }
        const heading = Math.atan2(spot.x - x, spot.z - z);
        const move = () => {
          vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.4, z }, true);
          vehicle.chassis.setRotation({ x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) }, true);
          vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
        };
        move();
        const ready = terrain.ready(500), hold = setInterval(move, 50);
        await ready; clearInterval(hold); move(); vehicle.reset();
        await new Promise((done) => setTimeout(done, 500));
        const made = schedule.force(type, { ...events.now, speed: 20, clock: events.director.clock }, spot);
        if (!made) continue;
        if (beside) { // --beside 40: the truck is taken 40 m from it, or from the rails it will pass on
          const moving = made.data.from !== undefined, tx = moving ? x : made.x - Math.sin(made.yaw) * beside, tz = moving ? made.z + beside : made.z - Math.cos(made.yaw) * beside;
          x = tx; z = tz; move();
          const there = terrain.ready(500), still = setInterval(move, 50);
          await there; clearInterval(still); move(); vehicle.reset();
        }
        for (const key of start) made.data[key] = events.field.time + 0.01;
        window.__one = made;
        window.__slow = [];
        let last = performance.now();
        const watch = (now) => { window.__slow.push(now - last); last = now; window.__watch = requestAnimationFrame(watch); };
        cancelAnimationFrame(window.__watch); window.__watch = requestAnimationFrame(watch);
        return { seed, hour: h, form: land.form(spot.x, spot.z), weight: +best.w.toFixed(2) };
      }
      return null;
    }, { type, hour, only, far: back, start, beside, sand, rain });
    if (!found) { console.log('NOT FOUND', type); failures.push(type); continue; }
    let now = 0;
    const cells = [];
    for (const [k, at] of ages.entries()) {
      // Time goes faster for the event alone, then normally for the last second.
      await page.evaluate(async ({ k, by, scale, near, high, zoom }) => {
        const g = window.__game, { events, camera, terrain } = g, h = window.__one;
        for (let n = 0; n < by * 30; n++) {
          events.update(1 / 30, g.vehicle, camera, true, false);
          if (n % 45 === 44) await new Promise(requestAnimationFrame); // in one go, the graphics card sometimes gave up
        }
        if (zoom) {
          const { focus, truck } = events.field, high = camera.position.clone();
          g.follow.update = () => { camera.zoom = k ? zoom : 1; camera.updateProjectionMatrix(); camera.position.set(truck.x + 5, truck.y + 2.5, truck.z - 5); if (k || focus.y > high.y + 40) camera.lookAt(focus.x, focus.y, focus.z); };
        } else if (k) {
          const d = near || { micro: 7, local: 60, encounter: 19, regional: 420, exceptional: 130 }[scale], a = (h.yaw || 0) + (k === 1 ? 0.9 : 2.2);
          g.follow.update = () => {
            const x = h.at.x + Math.sin(a) * d, z = h.at.z + Math.cos(a) * d, ground = terrain.height(h.at.x, h.at.z);
            camera.position.set(x, Math.max(terrain.height(x, z), ground) + (high || Math.max(1.6, d * 0.16)), z);
            camera.lookAt(h.at.x, ground + Math.max(1, d * 0.1), h.at.z);
          };
        }
      }, { k, by: Math.max(0, at - now - 1), scale, near, high, zoom });
      await page.waitForTimeout(k ? 700 : 1000);
      now = at;
      cells.push(await page.screenshot({ type: 'jpeg', quality: 88, style: 'body > :not(#scene) { visibility: hidden !important }' }));
    }
    const report = await page.evaluate(() => { const sorted = window.__slow.slice(2).sort((a, b) => b - a), { events, renderer } = window.__game; return { worst: sorted.slice(0, 3).map(Math.round), calls: renderer.info.render.calls, ...events.debug() }; });
    console.log(row, type, JSON.stringify({ ...found, ...report }));
    for (const e of errors) { console.log('   ', e); failures.push(type); }
    for (const [column, input] of cells.entries()) tiles.push({ input: await sharp(input).resize(640, 360).composite([{ input: Buffer.from(`<svg width="640" height="24"><rect width="${type.length * 9 + 12}" height="24" fill="#000a"/><text x="6" y="17" fill="#fff" font-family="sans-serif" font-size="15">${type}</text></svg>`), left: 0, top: 0 }]).toBuffer(), column, row });
  }
  const PER = 5;
  for (let s = 0; s * PER < wanted.length; s++) {
    const some = tiles.filter((t) => Math.floor(t.row / PER) === s), rows = Math.min(PER, wanted.length - s * PER);
    await sharp({ create: { width: 640 * ages.length, height: 360 * rows, channels: 3, background: '#000' } }).composite(some.map(({ input, column, row }) => ({ input, left: column * 640, top: (row % PER) * 360 }))).jpeg({ quality: 86 }).toFile(`${dir}/events-${s}.jpg`);
    console.log(`${dir}/events-${s}.jpg`);
  }
} finally {
  await browser.close();
  await server.close();
}
if (failures.length) { console.log('FAILED', [...new Set(failures)].join(' ')); process.exitCode = 1; }
