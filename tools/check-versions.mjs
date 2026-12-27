// Start Vite first. The version on the title screen, the list behind it, and creatures asked for by the address when the player had turned them off.
// node tools/check-versions.mjs [http://…] [shots=dir]
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2);
const address = args.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5173/';
const shots = args.find((arg) => arg.startsWith('shots='))?.slice(6);
const numbers = [...(await readFile(new URL('../CHANGELOG.md', import.meta.url), 'utf8')).matchAll(/^## (\d+) — (\d{4}-\d\d-\d\d)$/gm)].map((found) => Number(found[1]));
assert.ok(numbers.length > 0);
assert.deepEqual(numbers, numbers.map((_, i) => numbers[0] - i), 'les numéros se suivent, du plus récent au plus ancien');

const browser = await launchOnCard();
async function open(query, options, before) {
  const page = await (await browser.newContext({ reducedMotion: 'reduce', ...options })).newPage(), errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  if (before) await page.addInitScript(before);
  await page.goto(`${address}?seed=123&hour=12&render=no-shadows,no-aa${query}`);
  await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 45000 }).catch((error) => { throw new Error([error.message, ...errors].join('\n')); });
  return { page, errors };
}
const checks = [['ordinateur', { viewport: { width: 1280, height: 720 } }], ['téléphone', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }]].map(([name, options]) => async () => {
  const { page, errors } = await open('', options), shot = async (part) => { if (shots) { await page.waitForTimeout(1500); await page.screenshot({ path: `${shots}/versions-${name}-${part}.png` }); } };
  const button = page.locator('#open-versions');
  assert.equal(await button.textContent(), `Version ${numbers[0]}`);
  const box = await button.boundingBox(), strip = await page.locator('#garage').boundingBox();
  assert.ok(box && box.y >= 0 && box.y + box.height <= strip.y + 1, `le numéro est visible au-dessus du garage (${JSON.stringify([box, strip])})`);
  await shot('accueil');
  const press = (target) => options.hasTouch ? target.tap() : target.click();
  await press(button);
  assert.equal(await page.locator('#release-list h2').count(), numbers.length);
  assert.equal(await page.locator('#versions').isVisible(), true);
  await shot('liste');
  const back = page.locator('#versions .back'), { height } = page.viewportSize(), at = await back.boundingBox();
  assert.ok(at.y + at.height <= height, 'le bouton Retour est visible sans défiler');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement.querySelector('h2')?.textContent), `Version ${numbers[2]}`);
  await press(back);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'open-versions');
  assert.deepEqual(errors, []);
  console.log(`ok    ${name}`);
});
const asked = async () => {
  const { page } = await open('&hostiles=bestiary', {}, () => localStorage.setItem('raptor-drive:zombies', 'off'));
  assert.deepEqual(await page.evaluate(() => [window.__game.zombies.enabled, window.__game.zombies.kind]), [true, 'bestiary']);
  console.log('ok    ?hostiles= passe avant le réglage « Aucune »');
};
// Against a build only (`npx vite preview`): the page online names another script, the button shows up and reloads the game.
const update = async () => {
  for (const options of [{ viewport: { width: 1280, height: 720 } }, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }]) {
    const { page } = await open('', options), button = page.locator('#update');
    await page.waitForTimeout(500);
    if (await page.locator('script[src^="/@vite"]').count()) return console.log('--    mise à jour : à lancer sur un build');
    assert.equal(await button.isVisible(), false, 'rien à mettre à jour');
    const back = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.route((url) => url.pathname === new URL(address).pathname, async (route) => {
      if (route.request().isNavigationRequest()) return route.continue();
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replace(/(<script type="module"[^>]*src=")[^"]+/, '$1./assets/other.js') });
    });
    await back();
    await button.waitFor({ timeout: 5000 });
    const box = await button.boundingBox(), strip = await page.locator('#garage').boundingBox(), { width } = page.viewportSize();
    assert.ok(box.x >= 0 && box.x + box.width <= width && box.y + box.height <= strip.y + 1, `le bouton tient à l’écran (${JSON.stringify([box, strip])})`);
    if (shots) await page.screenshot({ path: `${shots}/update-${width}.png` });
    await page.evaluate(() => { window.before = true; });
    await Promise.all([page.waitForEvent('load', { timeout: 30000 }), options.hasTouch ? button.tap() : button.click()]);
    assert.equal(await page.evaluate(() => window.before), undefined);
  }
  console.log('ok    mise à jour');
};
const results = await Promise.allSettled([...checks, asked, update].map((check) => check()));
await browser.close();
for (const { reason } of results) if (reason) console.error('ÉCHEC', reason.message);
process.exit(results.some(({ reason }) => reason) ? 1 : 0);
