// The loading screen: nothing technical on it, a bar that never goes back, an error that can be read. Start Vite first.
//
//   node tools/check-loading.mjs [url] [shots=<dir>]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2);
const dir = args.find((a) => a.startsWith('shots='))?.slice(6);
const base = args.find((a) => !a.includes('=') || a.startsWith('http')) ?? 'http://localhost:5173/';
if (dir) mkdirSync(dir, { recursive: true });
const TECHNICAL = /\bMo\b|Décor|Terrain|Matières|affichage|Zombies|Land Cruiser|compil|zones|objets/i;

const browser = await launchOnCard();
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const times = [];
/** Records what the screen says all along, and stops the fade halfway when asked. */
const open = async ({ query = '', halfway = false, prepare = async () => {} } = {}) => {
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  await page.addInitScript((halfway) => {
    const seen = window.seen = { figures: [], lines: [], texts: new Set() };
    const start = () => {
      const loading = document.getElementById('loading');
      const look = () => {
        const figure = parseInt(document.getElementById('loading-percent').textContent), line = document.getElementById('loading-text').textContent;
        if (seen.figures.at(-1) !== figure) seen.figures.push(figure);
        if (seen.lines.at(-1) !== line) seen.lines.push(line);
        if (!loading.classList.contains('hidden')) seen.texts.add(loading.innerText);
      };
      new MutationObserver(look).observe(loading, { subtree: true, childList: true, characterData: true });
      new MutationObserver(() => {
        if (!loading.classList.contains('hidden')) return;
        seen.atMenu = document.getElementById('loading-percent').textContent;
        seen.ms = Math.round(performance.now());
        if (halfway) requestAnimationFrame(() => {
          window.halted = document.getAnimations().filter((a) => a.effect.getTiming().iterations === 1);
          for (const a of window.halted) { a.pause(); a.currentTime = 250; }
        });
      }).observe(loading, { attributes: true, attributeFilter: ['class'] });
    };
    document.addEventListener('DOMContentLoaded', start);
  }, halfway);
  await prepare(page);
  await page.goto(`${base}?seed=123&hour=12${query}`, { waitUntil: 'domcontentloaded' });
  return page;
};
const shot = (page, name) => dir && page.screenshot({ path: `${dir}/${name}.png` });
const ready = (page) => page.waitForFunction(() => window.__game?.menu?.opened);
const report = (page) => page.evaluate(() => ({ ...window.seen, texts: [...window.seen.texts] }));
const verify = ({ figures, texts, atMenu, ms }) => {
  assert.ok(figures.every((f, i) => !i || f > figures[i - 1]), `the figure goes back: ${figures}`);
  assert.equal(atMenu, '100 %');
  assert.ok(figures.length > 8, `few steps: ${figures}`);
  for (const text of texts) assert.doesNotMatch(text, TECHNICAL);
  times.push(ms);
};

try {
  // First visit, the vehicle arriving late: the line has time to change.
  const first = await open({
    halfway: true,
    prepare: (page) => page.route('**/landcruiser.glb*', async (route) => { await new Promise((r) => setTimeout(r, 7000)); await route.continue(); }),
  });
  await first.waitForTimeout(3000);
  for (const [width, height] of [[1024, 500], [1366, 768], [1920, 1080]]) {
    await first.setViewportSize({ width, height });
    await shot(first, `loading-${height}`);
    const boxes = await first.evaluate(() => ['logo', 'motto', 'loading-text', 'loading-percent'].map((id) => document.getElementById(id).getBoundingClientRect().toJSON()));
    for (const box of boxes) assert.ok(box.left >= 0 && box.right <= width && box.top >= 0 && box.bottom <= height, `out of the screen at ${width}×${height}`);
    assert.ok(boxes[1].bottom < boxes[2].top, 'the title touches the line');
    const middle = (boxes[0].top + boxes[1].bottom) / 2;
    assert.ok(Math.abs(middle - height / 2) < 12, `title off the middle: ${middle} of ${height}`);
  }
  await ready(first);
  await first.waitForFunction(() => window.halted);
  await shot(first, 'halfway');
  await first.evaluate(() => window.halted.forEach((a) => a.finish()));
  await first.waitForTimeout(300);
  await shot(first, 'menu');
  const slow = await report(first);
  verify(slow);
  times.length = 0; // held back on purpose
  assert.ok(slow.lines.length >= 2, `one line only: ${slow.lines}`);
  // Waiting marks: a vehicle, the button, another desert.
  await first.evaluate(() => { document.querySelector('#garage-strip button:nth-child(2)').ariaBusy = 'true'; document.getElementById('play').ariaBusy = 'true'; });
  await first.waitForTimeout(400);
  await shot(first, 'waiting');
  await first.evaluate(() => { for (const b of document.querySelectorAll('#menu [aria-busy]')) b.ariaBusy = 'false'; __game.menu.play(); });
  await first.waitForFunction(() => __game.menu.started);
  await first.keyboard.press('n');
  await first.waitForFunction(() => !document.getElementById('crossing').hidden);
  await first.waitForTimeout(700);
  await shot(first, 'crossing');
  await first.waitForFunction(() => document.getElementById('crossing').hidden);
  await first.close();

  for (let run = 0; run < 4; run++) { // the models are kept by the browser
    const page = await open();
    await ready(page);
    const seen = await report(page);
    verify(seen);
    if (!run) console.log('figures', seen.figures.join(' '));
    await page.close();
  }

  const measured = await open({ query: '&perf' });
  await ready(measured);
  assert.match((await report(measured)).texts.at(-1), /Mo[\s\S]*Terrain[\s\S]*Matières/);
  await measured.close();

  const broken = await open({ prepare: (page) => page.addInitScript(() => { Object.defineProperty(window, 'WebAssembly', { value: undefined }); }) });
  await broken.waitForFunction(() => document.getElementById('loading-text').textContent.startsWith('Erreur'));
  await broken.waitForTimeout(300);
  await shot(broken, 'error');
  await broken.close();
  console.log(`Loading: all good, ${times.join(' ')} ms with the models kept`);
} finally {
  await browser.close();
}
