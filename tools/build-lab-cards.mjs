// Pictures of the laboratories which are not in labs.html, for the settings and the portal. Start Vite first.
//
//   node tools/build-lab-cards.mjs [http://…] [names…]
import sharp from 'sharp';
import { launchOnCard } from './gpu.mjs';

const OUT = new URL('../public/labs/', import.meta.url).pathname;
const game = async (page) => { await page.waitForFunction(() => window.__game?.zombies.loaded && (window.__game.menu.canChoose || window.__game.menu.started)); };
const drive = async (page) => { await page.click('#play'); await page.waitForFunction(() => window.__game.menu.progress >= 1); };
const PAGES = {
  'creature-lab': { query: 'creature-lab.html?bank=spider:4', ready: (page) => page.waitForFunction(() => window.lab?.shown.length) },
  'audio-lab': { query: 'audio-lab.html', ready: (page) => page.waitForSelector('#drives label') },
  bestiary: { query: '?bestiary&seed=123&hour=16.5&event=none', ready: async (page) => { await game(page); await drive(page); }, bare: true },
  'environment-lab': { query: '?environment-lab&seed=123&hour=18.6&event=none', ready: game },
};
const args = process.argv.slice(2), address = args.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5173/', names = args.filter((arg) => PAGES[arg]);
const browser = await launchOnCard();
try {
  await Promise.all((names.length ? names : Object.keys(PAGES)).map(async (name) => {
    const { query, ready, bare } = PAGES[name], page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1200, height: 675 } });
    page.setDefaultTimeout(45000);
    page.on('pageerror', (e) => console.error(name, e.message));
    await page.goto(address + query);
    await ready(page);
    await page.waitForTimeout(4000); // the ground gets finer
    const { size } = await sharp(await page.screenshot(bare ? { style: 'body > :not(#scene) { visibility: hidden !important }' } : {})).resize(960, 540).webp({ quality: 80 }).toFile(`${OUT}${name}.webp`);
    console.log(name, size, 'octets');
  }));
} finally { await browser.close(); }
