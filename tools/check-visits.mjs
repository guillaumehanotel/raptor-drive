// The visit counter: node tools/check-visits.mjs [url] [picture of the settings.png]. Start the preview first.
// Nothing leaves this machine: the page believes it is on the real address, and its messages are kept here.
import assert from 'node:assert/strict';
import { launchOnCard } from './gpu.mjs';

const url = process.argv[2] ?? 'http://localhost:4173/', picture = process.argv[3], SITE = 'https://guillaumehanotel.github.io/raptor-drive/';
const browser = await launchOnCard();

async function open({ site = SITE, person = true, storage = {} } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage();
  await page.route(`${SITE}**`, async (route) => route.fulfill({ response: await route.fetch({ url: route.request().url().replace(SITE, url) }) }));
  await page.addInitScript(({ person, storage }) => {
    window.sent = [];
    navigator.sendBeacon = (to, body) => { window.sent.push({ to, body: JSON.parse(body) }); return true; };
    if (person) Object.defineProperty(navigator, 'webdriver', { get: () => false });
    for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
  }, { person, storage });
  await page.goto(site);
  await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 60000 });
  return page;
}
const sent = (page) => page.evaluate(() => window.sent);
const drive = async (page, ms) => { await page.click('#play'); await page.waitForTimeout(3000); await page.keyboard.down('ArrowUp'); await page.waitForTimeout(ms); await page.keyboard.up('ArrowUp'); };
const hide = (page) => page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });

const checks = {
  async 'a visit: menu, departure, end'() {
    const page = await open();
    const [menu, ...others] = await sent(page);
    assert.equal(others.length, 0);
    assert.equal(menu.to, 'https://radio.guiguihub.ovh/play');
    assert.ok(menu.body.loaded > 0 && menu.body.gpu && menu.body.cores > 0);
    assert.deepEqual([menu.body.returning, menu.body.drives, menu.body.driving, menu.body.fps], [false, 0, 0, null]);
    await drive(page, 4000);
    await hide(page);
    const all = await sent(page), last = all.at(-1).body;
    assert.equal(all.length, 3);
    assert.equal(last.id, menu.body.id);
    assert.equal(last.drives, 1);
    assert.ok(last.driving >= 3 && last.driving < 12, `${last.driving} s`);
    assert.deepEqual(last.cars, { landcruiser: last.driving });
    assert.ok(last.fps >= last.slow && last.slow > 0);
    assert.ok(JSON.stringify(last).length < 1000);
    await page.reload();
    await page.waitForFunction(() => window.sent.length);
    const again = (await sent(page))[0].body;
    assert.equal(again.returning, true);
    assert.notEqual(again.id, last.id);
    console.log('      ', JSON.stringify(last));
  },
  async '« Non » sends nothing, and stays'() {
    const page = await open();
    await page.click('#open-settings');
    await page.locator('input[name="statistics"][value="off"]').evaluate((radio) => radio.click());
    if (picture) await page.screenshot({ path: picture });
    await page.click('#settings .back');
    await drive(page, 500);
    await hide(page);
    assert.equal((await sent(page)).length, 1, 'only the one of the menu');
    await page.reload();
    await page.waitForFunction(() => window.__game?.menu.canChoose, null, { timeout: 60000 });
    assert.equal((await sent(page)).length, 0);
  },
  async 'nothing from a copy of the game, nor from an automated browser'() {
    for (const [name, options] of [['copy', { site: url }], ['robot', { person: false }]]) assert.equal((await sent(await open(options))).length, 0, name);
  },
};
try {
  for (const [name, check] of Object.entries(checks)) {
    try { await check(); console.log('ok    ', name); } catch (error) { console.log('FAILED', name, '\n', error.message); process.exitCode = 1; }
  }
} finally { await browser.close(); }
