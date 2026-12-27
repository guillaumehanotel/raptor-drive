import { launchOnCard } from './gpu.mjs';
import assert from 'node:assert/strict';
import { GARAGE } from './garage.mjs';

const browser = await launchOnCard();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 660, height: 420 } });
  page.setDefaultTimeout(90000);
  const errors = [];
  const loads = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e); });
  page.on('request', r => { if (/\/(ranger|peugeot|landcruiser|tuktuk|verona|vw|teemto|multipla|batmobile|impala|sandshark|hopper|delorean|citroen|sv650|gti|nissan|forklift|boomlift)\.glb$/.test(r.url())) loads.push(r.url()); });
  await page.goto(process.argv[2] ?? 'http://localhost:5173/');
  await page.waitForSelector('#garage', { timeout: 180000 });
  await page.evaluate(() => {
    const { world, terrain, hud, vehicle } = window.__game;
    hud.mission.suggest(true);
    window.initial = { world, terrain, hud, vehicle };
  });
  for (const name of ['Ford Ranger Raptor', 'Peugeot 308', 'Tuk-tuk', 'Ardis Verona 28″', 'VW Van', 'Teemto Podracer', 'Fiat Multipla', 'Batmobile', 'Chevrolet Impala 1967',
    ...[['sandshark', 'Sandshark'], ['hopper', 'Dune Hopper'], ['delorean', 'DeLorean'], ['citroen', 'Citroën 2CV Charleston'], ['sv650', 'Suzuki SV650'], ['gti', 'Peugeot 205 GTI'], ['nissan', 'Nissan 200SX S13'], ['forklift', 'Chariot élévateur'], ['boomlift', 'Nacelle Manitou']].filter(([id]) => GARAGE.includes(id)).map(([, name]) => name), 'Toyota Land Cruiser Troop Carrier', 'Ford Ranger Raptor']) {
    await page.evaluate(() => document.getElementById('play').click());
    await page.waitForFunction(() => window.__game.controls.enabled);
    // A worker looks for the destination: a few seconds on the laptop.
    await page.waitForFunction(() => window.__game.hud.mission.target, null, { timeout: 60000 });
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => window.__game.vehicle.speed > 2);
    await page.keyboard.up('ArrowUp');
    await page.keyboard.press('Escape');
    await page.evaluate(() => document.getElementById('pause-home').click());
    await page.waitForSelector('#garage');
    await page.waitForFunction(() => Math.abs(window.__game.vehicle.speed) < 0.3);
    await page.evaluate(() => {
      const { vehicle, hud } = window.__game;
      window.before = { vehicle, position: vehicle.chassis.translation(), target: hud.mission.target };
      document.getElementById('garage-next').click();
    });
    await page.waitForFunction(() => !window.__game.menu.switching);
    await page.waitForFunction(() => window.__game.vehicle.chassis.mass() > 0, null, { timeout: 30000 });
    assert.equal(await page.textContent('#car-name'), name);
    const result = await page.evaluate(() => {
      const g = window.__game;
      const { initial, before } = window;
      const pos = g.vehicle.chassis.translation();
      return {
        sameWorld: initial.world === g.world && initial.terrain === g.terrain,
        sameMission: initial.hud === g.hud && !!before.target && before.target === g.hud.mission.target,
        active: g.vehicle.chassis.isEnabled() && g.vehicle.body.parent === g.scene && g.ears.vehicle === g.vehicle,
        parked: !before.vehicle.chassis.isEnabled() && !before.vehicle.body.parent,
        weighs: g.vehicle.chassis.mass() > 0 && Number.isFinite(g.vehicle.speed),
        position: Math.hypot(pos.x - before.position.x, pos.z - before.position.z) < 1,
      };
    });
    console.log(name, result);
    assert.ok(Object.values(result).every(Boolean));
  }
  assert.equal(loads.length, GARAGE.length);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
