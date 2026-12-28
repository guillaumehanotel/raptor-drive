// Pictures of the laboratories, for the settings and the portal. Start Vite first.
//
//   node tools/build-lab-cards.mjs [http://…] [names…]
import sharp from 'sharp';
import { launchOnCard } from './gpu.mjs';

const OUT = new URL('../public/labs/', import.meta.url).pathname;
const game = async (page) => { await page.waitForFunction(() => window.__game?.zombies.loaded && (window.__game.menu.canChoose || window.__game.menu.started)); };
const drive = async (page) => { await page.click('#play'); await page.waitForFunction(() => window.__game.menu.progress >= 1); };
const lab = async (page) => { await page.waitForFunction(() => window.__lab?.stage && document.getElementById('lab-loading')?.hidden); };
const PAGES = {
  'first-delivery': { query: 'labs.html?first-delivery&step=relay&hour=17.4', ready: lab, bare: true, wait: 7000 },
  'canton-lab': { query: 'labs.html?canton-lab&place=corolle&mode=drive&hour=17.4', ready: lab, bare: true },
  'quarter-lab': { query: 'labs.html?quarter-lab&house=street&mode=walk&hour=16', ready: lab, bare: true },
  'cliff-lab': { query: 'labs.html?cliff-lab&mode=orbit&place=arrival', ready: lab, bare: true },
  'harbour-lab': { query: 'labs.html?harbour-lab&mode=orbit&view=quay', ready: lab, bare: true },
  'restoration-lab': { query: 'labs.html?restoration-lab&state=3&view=picture&hour=17', ready: lab, bare: true },
  'garage-lab': { query: 'labs.html?garage-lab&mode=orbit&state=2&view=face', ready: lab, bare: true },
  'architecture-lab': { query: 'labs.html?architecture-lab&type=post&compare=plan&hour=16&bare', ready: lab, bare: true, wait: 9000 },
  'adventure-lab': { query: 'labs.html?adventure-lab&at=pompe', ready: lab, bare: true },
  'folk-lab': { query: 'labs.html?folk-lab', ready: lab, bare: true },
  'vehicles-lab': { query: 'labs.html?vehicles-lab&see=corner', ready: lab, bare: true },
  'materials-lab': { query: 'labs.html?materials-lab', ready: lab, bare: true },
  'clay-lab': { query: 'labs.html?clay-lab', ready: lab, bare: true },
  'atlas-lab': { query: 'labs.html?atlas-lab', ready: (page) => page.waitForFunction(() => document.getElementById('lab-loading')?.hidden) },
  'gallery-lab': { query: 'labs.html?gallery-lab&place=corolla', ready: (page) => page.waitForFunction(() => document.getElementById('lab-loading')?.hidden) },
  'creature-lab': { query: 'creature-lab.html?bank=spider:4', ready: (page) => page.waitForFunction(() => window.lab?.shown.length) },
  'audio-lab': { query: 'audio-lab.html', ready: (page) => page.waitForSelector('#drives label') },
  bestiary: { query: '?bestiary&seed=123&hour=16.5&event=none', ready: async (page) => { await game(page); await drive(page); }, bare: true },
  'environment-lab': { query: '?environment-lab&seed=123&hour=18.6&event=none', ready: game },
};
const args = process.argv.slice(2), address = args.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5173/', names = args.filter((arg) => PAGES[arg]);
if (args.some((arg) => !arg.startsWith('http') && !PAGES[arg])) throw new Error('Laboratoire inconnu');
const browser = await launchOnCard();
try {
  await Promise.all((names.length ? names : Object.keys(PAGES)).map(async (name) => {
    const { query, ready, bare, wait = 4000 } = PAGES[name], page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1200, height: 675 } });
    page.setDefaultTimeout(45000);
    page.on('pageerror', (e) => console.error(name, e.message));
    await page.goto(address + query);
    await ready(page);
    await page.waitForTimeout(wait); // the ground gets finer
    const { size } = await sharp(await page.screenshot(bare ? { style: 'body > :not(#scene) { visibility: hidden !important }' } : {})).resize(960, 540).webp({ quality: 80 }).toFile(`${OUT}${name}.webp`);
    console.log(name, size, 'octets');
  }));
} finally { await browser.close(); }
