// Pictures of the hostile creatures for the settings, taken in the game itself, in the same desert. Start Vite first.
//
//   node tools/build-creature-cards.mjs [http://…]
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { launchOnCard } from './gpu.mjs';

const OUT = new URL('../public/creatures/', import.meta.url).pathname;
const [WIDTH, HEIGHT] = [480, 270];
/** Who stands there: [band, which one, m to the right, m away]. Band -1: the common ones. */
const FAMILIES = {
  chiendent: [[-1, 0, -1.9, 6.2], [0, 0, -0.5, 5.4], [1, 0, 1, 6.4], [2, 0, 2.5, 7.4]],
  bestiary: [[-1, 0, -2.9, 7.4], [0, 1, -1.8, 6], [1, 0, -0.5, 7.2], [1, 1, 0.75, 6.2], [0, 2, 1.7, 7.4], [-1, 1, 2.5, 6.4]],
  classic: [[-1, 0, -1.3, 5.2], [0, 0, 0.3, 5.4], [1, 0, 1.8, 6]],
  none: [],
};
const address = process.argv.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5173/';
await mkdir(OUT, { recursive: true });
const browser = await launchOnCard();
try {
  for (const [name, figures] of Object.entries(FAMILIES)) {
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 });
    page.setDefaultTimeout(90000);
    page.on('pageerror', (e) => console.error(e));
    await page.goto(`${address}?seed=123&hour=16.5&event=none&render=full-detail${name === 'none' ? '' : `&hostiles=${name}`}`);
    await page.waitForFunction((alone) => window.__game?.menu.canChoose && (alone || window.__game.zombies.loaded), name === 'none');
    await page.waitForTimeout(3000); // the ground gets finer
    await page.evaluate((figures) => {
      const g = window.__game, z = g.zombies, V = g.camera.position.constructor, car = g.vehicle.body.position;
      g.renderer.setAnimationLoop(null);
      g.menu.play();
      g.menu.update(0, 0, g.daylight.hour, 10);
      g.vehicle.body.visible = false;
      z.clear();
      // Away from the vehicle, looking at the sun's side of them.
      const eye = new V(car.x + 14, 0, car.z + 14), sun = 2.3, ahead = new V(Math.sin(sun), 0, Math.cos(sun)), side = new V(-ahead.z, 0, ahead.x);
      const ground = (p) => g.terrain.height(p.x, p.z);
      eye.y = ground(eye) + 1.25;
      for (const [uruk, who, right, away] of figures) {
        const at = eye.clone().addScaledVector(ahead, away).addScaledVector(side, right);
        at.y = ground(at);
        z.summon(at, { uruk, who, yaw: sun + Math.PI + right * 0.12, still: true });
      }
      g.camera.fov = 38;
      g.camera.position.copy(eye);
      g.camera.lookAt(eye.x + ahead.x * 7, ground(eye.clone().addScaledVector(ahead, 7)) + 1.05, eye.z + ahead.z * 7);
      g.camera.updateProjectionMatrix();
      g.camera.updateMatrixWorld();
      z.group.visible = true;
      for (let i = 0; i < 20; i++) z.draw(g.camera, 1 / 60);
      g.renderer.render(g.scene, g.camera);
    }, figures);
    const { size } = await sharp(await page.screenshot({ style: 'body > :not(#scene) { visibility: hidden !important }' })).resize(WIDTH, HEIGHT).webp({ quality: 80 }).toFile(`${OUT}${name}.webp`);
    console.log(name, size, 'octets');
    await page.close();
  }
} finally { await browser.close(); }
