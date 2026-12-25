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

  // The same drive in the other voice: heard at once, and one of the two is turned down.
  const lab = () => page.evaluate(() => ({ voice: window.__lab.voice, balance: window.__lab.balance }));
  await page.getByLabel('Véhicule').selectOption('ranger');
  await drive('0 → 200 km/h');
  await page.waitForTimeout(3500);
  const simulated = await level();
  await page.getByRole('radio', { name: 'Ancien', exact: true }).check({ force: true });
  await page.waitForTimeout(400);
  const old = await level(), { voice, balance } = await lab();
  console.log(`Ranger : simulé ${simulated.toFixed(1)} dB, ancien ${old.toFixed(1)} dB, corrections ${JSON.stringify(balance)}`);
  assert.equal(voice, 'raw');
  assert.ok(simulated > -60 && old > -60);
  assert.ok(Math.max(balance.simulated, balance.raw) === 1 && Math.min(balance.simulated, balance.raw) > 0.5);
  await page.getByRole('radio', { name: 'Simulé', exact: true }).check({ force: true });

  // From everywhere: as loud from the wheel, much fainter behind a dune.
  const from = {};
  for (const spot of ['Derrière', 'Devant', 'Au volant', 'À pied', 'Derrière une dune']) {
    await page.getByRole('radio', { name: spot, exact: true }).check({ force: true });
    await drive('Ralenti');
    await page.waitForTimeout(900);
    from[spot] = Math.round(await level());
  }
  console.log('Ralenti du Ranger, dB :', JSON.stringify(from));
  assert.ok(from['Derrière une dune'] < from['Derrière'] - 5 && Math.abs(from['Au volant'] - from['Derrière']) < 9);
  await page.getByRole('radio', { name: 'Derrière', exact: true }).check({ force: true });

  // Under the sliders: higher revs, then nothing once stopped.
  await drive('À la main');
  await page.waitForTimeout(400);
  assert.ok(!(await page.isDisabled('#rpm')));
  await page.getByRole('slider', { name: 'Régime' }).fill('5500');
  await page.waitForTimeout(500);
  assert.match(await page.textContent('#rpm-value'), /5\s500 tr\/min/);
  assert.ok(await level() > -60);
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await page.waitForTimeout(900);
  assert.ok(await level() < -70, 'still heard once stopped');

  // The engine of another vehicle, with its own revs, then without its silencer: louder at once. Back to its own with the vehicle.
  const swap = page.locator('#swap'), silencer = page.getByRole('slider', { name: 'Silencieux' }), restore = page.getByRole('button', { name: 'Remettre d’origine' });
  await page.getByLabel('Véhicule').selectOption('gti');
  await swap.selectOption('impala');
  assert.equal(await page.getAttribute('#rpm', 'max'), '5637');
  assert.ok(await restore.isDisabled());
  await page.getByRole('button', { name: 'Lire' }).click();
  await page.waitForTimeout(900);
  /** The mean of a while, in dB. */
  const steady = async () => { let sum = 0; for (let i = 0; i < 8; i++) { sum += 10 ** (await level() / 10); await page.waitForTimeout(120); } return 10 * Math.log10(sum / 8); };
  const muffled = await steady();
  await silencer.fill('0');
  await silencer.dispatchEvent('change');
  await page.waitForTimeout(500);
  const open = await steady();
  console.log(`205 GTI au moteur d'Impala : ${muffled.toFixed(1)} dB, sans silencieux ${open.toFixed(1)} dB`);
  assert.ok(open > muffled + 3, 'no louder without a silencer');
  assert.equal((await page.textContent('#silencer-value')).trim(), '0 %');
  if (OUT) await page.screenshot({ path: `${OUT}/lab-exhaust.png`, fullPage: true });
  await page.getByRole('radio', { name: 'Ancien', exact: true }).check({ force: true });
  assert.ok(!(await page.isVisible('#exhaust')), 'the old engine has no pipes');
  await page.getByRole('radio', { name: 'Simulé', exact: true }).check({ force: true });
  await page.getByRole('radio', { name: 'Deux', exact: true }).check({ force: true });
  await restore.click();
  assert.ok(await restore.isDisabled() && await silencer.inputValue() === '1' && await page.getByRole('radio', { name: 'D’origine', exact: true }).isChecked());
  await page.getByLabel('Véhicule').selectOption('teemto');
  assert.ok(await swap.inputValue() === '' && await swap.isDisabled());
  await page.getByLabel('Véhicule').selectOption('ranger');
  await page.getByRole('button', { name: 'Arrêter' }).click();

  // Blind: neither the name of the voice nor another vehicle until the end, then the results.
  await page.getByRole('button', { name: 'Commencer' }).click();
  await page.waitForTimeout(1200);
  assert.ok(!(await page.isVisible('#voices')) && await page.isDisabled('#motor'));
  const rounds = Number((await page.textContent('#round-count')).split('/')[1]), voices = new Set();
  for (let i = 0; i < rounds; i++) {
    voices.add((await lab()).voice);
    await page.getByRole('radio', { name: '2', exact: true }).check({ force: true });
    voices.add((await lab()).voice);
    if (!i) { assert.equal(voices.size, 2); if (OUT) await page.screenshot({ path: `${OUT}/lab-blind.png`, fullPage: true }); }
    await page.getByRole('button', { name: ['Je préfère 1', 'Je préfère 2', 'Pareil'][i % 3] }).click();
    await page.waitForTimeout(100);
  }
  console.log((await page.textContent('#total')), `(${rounds} véhicules)`);
  assert.equal(await page.locator('#verdicts tbody tr').count(), rounds);
  assert.ok(await page.isVisible('#voices') && !(await page.isDisabled('#motor')));
  await page.waitForTimeout(700);
  assert.ok(await level() < -70, 'still heard after the blind test');
  if (OUT) await page.screenshot({ path: `${OUT}/lab-verdict.png`, fullPage: true });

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
