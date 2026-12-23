// Lights at night, from near to far: node tools/check-glare.mjs <picture.jpg> [close]
// Prints how much of each picture is burnt out (nearly white). Uses the graphics card and the built game.
import sharp from 'sharp';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const out = process.argv[2] ?? 'bench-results/glare.jpg', close = process.argv.includes('close');
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const browser = await launchOnCard();
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 740 } });
  page.on('pageerror', (e) => { console.log('ERR', e.message); process.exitCode = 1; });
  await page.addInitScript(() => { localStorage.setItem('raptor-drive:zombies', 'off'); localStorage.setItem('raptor-drive:events', 'on'); });
  await page.goto(`${server.resolvedUrls.local[0]}?seed=2&hour=23`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 60000 });
  const tiles = [];
  for (const [kind, away, traffic, from, to] of [['fuel', 350, 0], ['fuel', 32, 0], ['base', 900, 0], ['fuel', 350, 900], ['fuel', 350, 250], ['fuel', 350, 45], ['fuel', 0, 0, [-34, 20, 5], [-4, 0, 4]], ['depot', 0, 0, [8, 14, 4], [32, 0, 4]], ['wind', 0, 0, [-30, 10, 8], [36, 48, 30]], ['base', 0, 0, [-75, 5, 6], [-30, 10, 6]]]) {
    if (close !== !!from) continue;
    const name = from ? `${kind}, close` : `${kind} ${away} m${traffic ? `, trucks ${traffic} m` : ''}`;
    const found = await page.evaluate(async ({ kind, away, traffic, from, to }) => {
      const g = window.__game, { terrain, vehicle, events } = g, { land } = events.director.schedule;
      g.menu.play(); g.menu.update(0, 0, 23, 10); g.daylight.hour = 23;
      g.controls.poll = () => { g.input.throttle = 0; g.input.handbrake = true; };
      events.director.schedule.update = () => []; events.clear();
      const site = land.sites(0, 0, 30000).filter((s) => s.kind === kind && events.places.lit(s))[0];
      if (!site) return false;
      const lane = land.lane(site.x, site.z, 900)?.lane, yaw = lane ? lane.yaw : 0;
      if (from) away = 45;
      let x = site.x - Math.sin(yaw) * away, z = site.z - Math.cos(yaw) * away;
      const here = kind === 'fuel' && land.lane(x, z, 300)?.lane;
      if (here && !from) { x = here.x; z = here.z; }
      const heading = kind === 'fuel' && here ? Math.atan2(site.x - x, site.z - z) : yaw;
      const move = () => {
        vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.4, z }, true);
        vehicle.chassis.setRotation({ x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) }, true);
        vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
      };
      move(); const ready = terrain.ready(500), hold = setInterval(move, 50); await ready; clearInterval(hold); move(); vehicle.reset();
      // Five trucks in a row, facing us, put there by the game's own drawing.
      const { field } = events, plain = window.__fire ??= events.places.update.bind(events.places);
      events.places.update = (...args) => {
        plain(...args);
        if (traffic) for (let n = 0; n < 5; n++) { const d = traffic + n * 22, px = x + Math.sin(heading) * d, pz = z + Math.cos(heading) * d; field.lamps('pickup70', field.laid(px, pz, heading + Math.PI), 1); }
      };
      if (from) { // the eye and what it looks at, in the axes of the place
        const c = Math.cos(site.yaw), s = Math.sin(site.yaw), at = ([u, v, high]) => [site.x + c * u + s * v, site.y + high, site.z - s * u + c * v];
        g.follow.update = () => { g.camera.position.set(...at(from)); g.camera.lookAt(...at(to)); };
      } else delete g.follow.update;
      return true;
    }, { kind, away, traffic, from, to });
    if (!found) { console.log('no', name); continue; }
    await page.waitForTimeout(2500);
    const picture = await page.screenshot({ type: 'png', style: 'body > :not(#scene) { visibility: hidden !important }' });
    const { data, info } = await sharp(picture).extract({ left: 0, top: 0, width: 1600, height: 420 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let burnt = 0;
    for (let i = 0; i < data.length; i += info.channels) if (Math.min(data[i], data[i + 1], data[i + 2]) > 225) burnt++;
    console.log(name.padEnd(30), 'burnt pixels', burnt);
    tiles.push(await sharp(picture).extract(from ? { left: 200, top: 100, width: 1200, height: 540 } : { left: 200, top: 130, width: 1200, height: 380 }).composite([{ input: Buffer.from(`<svg width="420" height="30"><text x="8" y="22" fill="#fff" font-family="sans-serif" font-size="18">${name}</text></svg>`), left: 0, top: 0 }]).png().toBuffer());
  }
  await sharp({ create: { width: 1200, height: (close ? 540 : 380) * tiles.length, channels: 3, background: '#000' } }).composite(tiles.map((input, k) => ({ input, left: 0, top: (close ? 540 : 380) * k }))).jpeg({ quality: 90 }).toFile(out);
} finally { await browser.close(); await server.close(); }
