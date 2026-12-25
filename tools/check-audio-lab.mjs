// The audio lab, used as somebody would. After npm run build: node tools/check-audio-lab.mjs
// DIST=dist  OUT=folder keeps pictures
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

const { DIST = 'dist', OUT } = process.env;
const server = await preview({ logLevel: 'error', build: { outDir: DIST }, preview: { host: '127.0.0.1', port: 0 } });
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } }), errors = [], fetched = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => fetched.push(r.url()));
  await page.goto(`${server.resolvedUrls.local[0]}?audio-lab`);
  await page.waitForURL(/audio-lab\.html/);
  await page.waitForSelector('#drives label');
  const level = () => page.evaluate(() => window.__lab.level), gauge = (id) => page.inputValue(`#${id}`).then(Number);
  const drive = (name) => page.getByRole('radio', { name, exact: true }).check({ force: true });

  await page.getByLabel('Véhicule').selectOption('gti');
  await drive('0 → 100 km/h');
  await page.waitForTimeout(2500);
  assert.ok(await page.evaluate(() => window.__lab.playing));
  const heard = await level(), revs = await gauge('rpm');
  assert.ok(heard > -60, `silent: ${heard}`);
  assert.ok(revs > 1500, `the gauges do not follow: ${revs}`);
  assert.ok(await page.isDisabled('#rpm'));
  if (OUT) await page.screenshot({ path: `${OUT}/lab.png` });

  // Under the sliders: higher revs, then nothing once stopped.
  await drive('À la main');
  await page.waitForTimeout(400);
  assert.ok(!(await page.isDisabled('#rpm')));
  await page.getByRole('slider', { name: 'Régime' }).fill('6500');
  await page.waitForTimeout(500);
  assert.match(await page.textContent('#rpm-value'), /6\s500 tr\/min/);
  assert.ok(await level() > -60);
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await page.waitForTimeout(900);
  assert.ok(await level() < -70, 'still heard once stopped');

  await page.getByRole('button', { name: 'Mesurer' }).click();
  await page.waitForSelector('#copy:not([hidden])', { timeout: 90000 });
  console.log(await page.locator('#costs').innerText());
  assert.ok(await page.locator('#costs tbody tr').count() > 17);
  if (OUT) await page.screenshot({ path: `${OUT}/lab-cost.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 800 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'wider than a phone');
  if (OUT) await page.screenshot({ path: `${OUT}/lab-phone.png`, fullPage: true });
  assert.ok(!fetched.some((url) => /\.glb|three|rapier/.test(url)), 'the lab loads the game');
  assert.deepEqual(errors, []);
  console.log('Labo audio : trajet, réglages à la main, arrêt et mesure corrects.');
} finally {
  await browser.close();
  await server.close();
}
