// Pictures of the vehicles for the title screen, taken in the game itself. Start Vite first.
//
//   node tools/build-thumbnails.mjs [vehicle…]
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { GARAGE } from './garage.mjs';
import { launchOnCard } from './gpu.mjs';

const OUT = new URL('../public/thumbnails/', import.meta.url).pathname;
const [WIDTH, HEIGHT, MARGIN] = [320, 160, 6];
const wanted = process.argv.slice(2);
await mkdir(OUT, { recursive: true });
const browser = await launchOnCard();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 640, height: 400 } });
  page.setDefaultTimeout(60000);
  page.on('pageerror', (e) => console.error(e));
  await page.goto('http://localhost:5173/?seed=123&hour=12&render=no-shadows,no-aa');
  await page.waitForFunction(() => window.__game?.menu.canChoose);
  for (const car of GARAGE.filter((id) => !wanted.length || wanted.includes(id))) {
    await page.evaluate((id) => document.querySelector(`[data-car=${id}]`).click(), car);
    await page.waitForFunction((id) => window.__game.vehicle.car === id && !window.__game.menu.switching, car);
    await page.waitForTimeout(1200); // settled on its wheels
    const url = await page.evaluate(async () => (await import('/tools/thumbnails.ts')).photograph(window.__game));
    const cut = await sharp(Buffer.from(url.split(',')[1], 'base64')).trim({ background: '#00000000', threshold: 8 })
      .resize({ width: WIDTH - 2 * MARGIN, height: HEIGHT - 2 * MARGIN, fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
    const left = Math.floor((WIDTH - cut.info.width) / 2), top = HEIGHT - MARGIN - cut.info.height;
    const { size } = await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 4, background: '#00000000' } })
      .composite([{ input: cut.data, left, top }]).webp({ quality: 82 }).toFile(`${OUT}${car}.webp`);
    const extent = await page.evaluate(() => { const { min, max } = window.__game.vehicle.extent; return [min, max].map((p) => p.toArray().map((n) => n.toFixed(2)).join(' ')); });
    console.log(car, size, 'octets', extent.join(' → '));
  }
} finally { await browser.close(); }
